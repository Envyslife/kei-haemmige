// Sämtlicher Ton läuft über einen einzigen AudioContext.
// iOS erlaubt Ton erst nach einer Berührung: entsperren() hängt deshalb an jeder Berührung.
//
// Bekannte Fehler in iOS, die hier umgangen werden:
//  - Nach dem Hintergrund meldet der AudioContext «running», bleibt aber stumm. Darum wird er
//    beim Zurückkehren weggeworfen und bei der nächsten Berührung neu gebaut.
//  - Der Stummschalter schaltet Web-Ton aus. Dagegen: audioSession «playback» oder, auf älteren
//    Geräten, ein lautlos mitlaufendes Audio-Element.
//  - Hilft beides nicht, leitet der Ersatzweg den Ton über ein Audio-Element (Einstellungen).
import { daten } from './speicher.js';
import { vorleseStopp } from './vorlesen.js';

let ctx = null, summe = null, erneuern = false, rauschPuffer = null;
let ersatzTon = null, stummTon = null;
const puffer = new Map();      // Name -> AudioBuffer
const aktiv = new Set();       // laufende Quellen
export const istIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function stilleDatei() { // 0.5 s Stille als WAV
  const n = 4000, b = new DataView(new ArrayBuffer(44 + n)), t = (o, x) => [...x].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  t(0, 'RIFF'); b.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); t(36, 'data'); b.setUint32(40, n, true);
  for (let i = 0; i < n; i++) b.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }));
}
function tonElement() { const a = document.createElement('audio'); a.setAttribute('playsinline', ''); a.setAttribute('x-webkit-airplay', 'deny'); a.preload = 'auto'; return a; }

function erstelle() {
  if (ctx && !erneuern) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  erneuern = false;
  const alt = ctx;
  aktiv.clear();
  try { if (navigator.audioSession) { navigator.audioSession.type = 'auto'; navigator.audioSession.type = 'playback'; } } catch { /* älteres iOS */ }
  ctx = new AC();
  if (alt) { try { alt.close().catch(() => {}); } catch { /* schon zu */ } }
  rauschPuffer = null;
  summe = ctx.createGain();
  const begrenzer = ctx.createDynamicsCompressor();
  summe.connect(begrenzer);
  if (daten.einst.tonweg === 'ersatz' && ctx.createMediaStreamDestination) {
    const ziel = ctx.createMediaStreamDestination();
    begrenzer.connect(ziel);
    ersatzTon ??= tonElement();
    ersatzTon.srcObject = ziel.stream;
  } else {
    if (ersatzTon) { ersatzTon.pause(); ersatzTon.srcObject = null; }
    begrenzer.connect(ctx.destination);
  }
  lautstaerke();
  return ctx;
}

export function lautstaerke() {
  if (summe) summe.gain.value = Math.pow(daten.einst.laut / 100, 1.5) * 1.1;
}

export function entsperren() {
  const c = erstelle();
  if (!c) return Promise.resolve(false);
  if (ersatzTon?.srcObject && ersatzTon.paused) ersatzTon.play().catch(() => {});
  if (istIOS && !navigator.audioSession) {
    if (!stummTon) { stummTon = tonElement(); stummTon.loop = true; stummTon.src = stilleDatei(); }
    if (stummTon.paused) stummTon.play().catch(() => {});
  }
  if (c.state === 'running') { pruefeUhr(c); return Promise.resolve(true); }
  // iOS meldet nach Anrufen oder Sperrbildschirm «interrupted» statt «suspended».
  const stumm = c.createBufferSource();
  stumm.buffer = c.createBuffer(1, 1, 22050);
  stumm.connect(c.destination);
  stumm.start(0);
  return Promise.race([
    c.resume().then(() => c.state === 'running', () => false),
    new Promise((ok) => setTimeout(() => ok(c.state === 'running'), 1500)),
  ]).then((ok) => { if (ok) pruefeUhr(c); else if (c === ctx) erneuern = true; return ok; });
}
// Läuft die Uhr des AudioContext nicht, hängt er: bei der nächsten Berührung neu bauen
let uhrPrueft = false;
function pruefeUhr(c) {
  if (uhrPrueft) return;
  uhrPrueft = true; const t = c.currentTime;
  setTimeout(() => { uhrPrueft = false; if (c === ctx && c.state === 'running' && document.visibilityState === 'visible' && c.currentTime === t) erneuern = true; }, 400);
}

export function audioStart() {
  for (const art of ['pointerup', 'touchend', 'click', 'keydown']) {
    document.addEventListener(art, () => { if (!ctx || erneuern || ctx.state !== 'running' || ersatzTon?.srcObject && ersatzTon.paused) entsperren(); }, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { stummTon?.pause(); if (istIOS && ctx) erneuern = true; }
  });
  addEventListener('pageshow', (e) => { if (e.persisted && ctx) erneuern = true; });
}
export function tonwegSetzen(weg) { daten.einst.tonweg = weg; if (ctx) erneuern = true; return entsperren(); }

export const audioStatus = () => (ctx ? ctx.state : 'aus');

function merke(q) { aktiv.add(q); q.addEventListener('ended', () => aktiv.delete(q)); return q; }

export function alleToeneStoppen() {
  vorleseStopp();
  for (const q of aktiv) { try { q.stop(); } catch { /* bereits zu Ende */ } }
  aktiv.clear();
}

// ---- Audiodateien ----
export async function ladeKlang(name) {
  if (puffer.has(name)) return puffer.get(name);
  const c = erstelle();
  if (!c) throw new Error('Dieser Browser kann keinen Ton abspielen.');
  let antwort;
  try { antwort = await fetch(`audio/${name}.mp3`); } catch { throw new Error('Das Geräusch konnte nicht geladen werden. Öffne die App einmal mit Internet, danach geht es auch offline.'); }
  if (!antwort.ok) throw new Error('Diese Audiodatei fehlt auf dem Server.');
  const roh = await antwort.arrayBuffer();
  const b = await new Promise((ok, nein) => {
    const p = c.decodeAudioData(roh, ok, nein);
    if (p && p.catch) p.catch(nein);
  }).catch(() => { throw new Error('Die Audiodatei konnte nicht gelesen werden.'); });
  puffer.set(name, b);
  return b;
}

// Spielt mehrere Aufnahmen lückenlos geplant nacheinander: [{ puffer, pause }]
export async function spieleFolge(teile, beiEnde) {
  if (!(await entsperren())) return null;
  let t = ctx.currentTime + 0.05; const q = [];
  for (const { puffer: b, pause } of teile) {
    const x = merke(ctx.createBufferSource()); x.buffer = b; x.connect(summe); x.start(t); t += b.duration + pause; q.push(x);
  }
  q.at(-1).addEventListener('ended', beiEnde);
  return () => { for (const x of q) { try { x.stop(); } catch { /* zu Ende */ } } };
}
export function entschluessle(roh) {
  const c = erstelle();
  if (!c) return Promise.reject(new Error('Kein Ton'));
  return new Promise((ok, nein) => { const p = c.decodeAudioData(roh, ok, nein); if (p?.catch) p.catch(nein); });
}

export function spieleKlang(b, beiEnde) {
  const q = merke(ctx.createBufferSource());
  q.buffer = b;
  q.connect(summe);
  if (beiEnde) q.addEventListener('ended', beiEnde);
  q.start();
  return { stop() { try { q.stop(); } catch { /* zu Ende */ } } };
}

// ---- Erzeugte Effekte ----
function ton(f, t0, dauer, { art = 'triangle', laut = 0.3, bis = null } = {}) {
  const t = ctx.currentTime + t0;
  const o = merke(ctx.createOscillator()), g = ctx.createGain();
  o.type = art;
  o.frequency.setValueAtTime(f, t);
  if (bis) o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(laut, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  o.connect(g).connect(summe);
  o.start(t); o.stop(t + dauer + 0.03);
}
function rauschen(t0, dauer, { von = 800, bis = 800, q = 0.8, laut = 0.3, art = 'bandpass' } = {}) {
  if (!rauschPuffer) {
    rauschPuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = rauschPuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + t0;
  const s = merke(ctx.createBufferSource()), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = rauschPuffer; s.loop = true;
  f.type = art; f.Q.value = q;
  f.frequency.setValueAtTime(von, t);
  f.frequency.exponentialRampToValueAtTime(bis, t + dauer);
  g.gain.setValueAtTime(laut, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  s.connect(f).connect(g).connect(summe);
  s.start(t); s.stop(t + dauer + 0.03);
}

const effekte = {
  tipp: () => ton(520, 0, 0.07, { laut: 0.12 }),
  klack: () => { ton(1500, 0, 0.035, { art: 'square', laut: 0.09 }); rauschen(0, 0.03, { von: 3000, bis: 2000, laut: 0.15 }); },
  tick: () => { ton(1050, 0, 0.05, { art: 'square', laut: 0.13 }); rauschen(0, 0.03, { von: 4000, bis: 2500, laut: 0.2 }); },
  tack: () => { ton(780, 0, 0.05, { art: 'square', laut: 0.13 }); rauschen(0, 0.03, { von: 2600, bis: 1800, laut: 0.2 }); },
  piep: () => ton(880, 0, 0.16, { art: 'square', laut: 0.2 }),
  los: () => { ton(1320, 0, 0.35, { art: 'square', laut: 0.2 }); ton(660, 0, 0.35, { laut: 0.3 }); },
  schluss: () => { for (const t of [0, 0.28, 0.56]) { ton(392, t, 0.24, { art: 'sawtooth', laut: 0.3 }); ton(523, t, 0.24, { art: 'square', laut: 0.16 }); } ton(262, 0.84, 0.8, { art: 'sawtooth', laut: 0.34 }); },
  gut: () => [523, 659, 784, 1047].forEach((f, i) => ton(f, i * 0.09, 0.35, { laut: 0.3 })),
  neutral: () => { ton(523, 0, 0.2); ton(523, 0.16, 0.3); },
  schlecht: () => [392, 370, 349, 311].forEach((f, i) => ton(f, i * 0.2, i === 3 ? 0.7 : 0.22, { art: 'sawtooth', laut: 0.16 })),
  tuer: () => { ton(130, 0, 0.5, { art: 'sawtooth', laut: 0.08, bis: 240 }); rauschen(0.02, 0.45, { von: 500, bis: 1500, q: 6, laut: 0.22 }); },
  paeckli: () => { rauschen(0, 0.16, { von: 1200, bis: 4500, laut: 0.25 }); ton(660, 0.05, 0.12, { bis: 990 }); },
  zurueck: () => ton(600, 0, 0.16, { bis: 380 }),
  wuerfel: () => { for (let i = 0; i < 7; i++) rauschen(i * 0.085 + Math.random() * 0.03, 0.04, { von: 1800 + Math.random() * 1400, bis: 900, q: 3, laut: 0.4 }); },
  boom: () => {
    rauschen(0, 1.4, { von: 2600, bis: 60, laut: 1.1, art: 'lowpass', q: 0.5 });
    ton(150, 0, 0.9, { art: 'sine', laut: 0.9, bis: 32 });
    for (const t of [0.35, 0.6, 0.85]) { ton(988, t, 0.2, { art: 'square', laut: 0.24 }); ton(740, t, 0.2, { art: 'square', laut: 0.2 }); }
  },
  fanfare: () => {
    [[523, 0], [523, 0.15], [523, 0.3], [698, 0.45], [880, 0.75], [698, 0.98], [1047, 1.15]].forEach(([f, t], i) => {
      const d = i === 6 ? 1.3 : 0.24; ton(f, t, d, { art: 'sawtooth', laut: 0.15 }); ton(f / 2, t, d, { laut: 0.22 });
    });
  },
  schnueffeln: () => { rauschen(0, 0.07, { von: 1500, bis: 2600, q: 2.5, laut: 0.3 }); rauschen(0.09, 0.06, { von: 1700, bis: 3000, q: 2.5, laut: 0.22 }); },
  karte: () => { rauschen(0, 0.22, { von: 900, bis: 3800, q: 1.2, laut: 0.3 }); ton(784, 0.14, 0.2, { laut: 0.22 }); ton(988, 0.24, 0.3, { laut: 0.22 }); },
  finale: () => { [[196, 0], [196, 0.32], [196, 0.64], [311, 0.96]].forEach(([f, t], i) => { ton(f, t, i === 3 ? 1.3 : 0.26, { art: 'sawtooth', laut: 0.24 }); ton(f / 2, t, i === 3 ? 1.3 : 0.26, { laut: 0.34 }); }); [1245, 1568, 1865, 2489].forEach((f, i) => ton(f, 1.1 + i * 0.1, 0.7, { art: 'sine', laut: 0.13 })); },
  phase: () => { rauschen(0, 0.9, { von: 300, bis: 6000, q: 1.5, laut: 0.4 }); setzeFanfare(0.55); },
};
function setzeFanfare(v) { [[392, 0], [523, 0.13], [659, 0.26], [784, 0.39], [1047, 0.6]].forEach(([f, t]) => { ton(f, v + t, 0.5, { art: 'sawtooth', laut: 0.13 }); ton(f / 2, v + t, 0.5, { laut: 0.2 }); }); }

export function effekt(name) {
  if (daten.einst.laut === 0) return;
  if (ctx && !erneuern && ctx.state === 'running') { effekte[name](); return; }
  if (!ctx) return; // noch keine Berührung
  const t = performance.now();
  entsperren().then((ok) => { if (ok && performance.now() - t < 700) effekte[name](); });
}
