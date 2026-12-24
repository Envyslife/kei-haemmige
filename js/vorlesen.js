// Vorlesen mit einer KI-Stimme. Alle Sätze sind fertig aufgenommen und liegen in /stimme:
// stimme.mp3 enthält die Aufnahmen hintereinander, stimme.json sagt, wo welcher Satz steht.
// Namen und Zahlen werden eingesetzt. Fehlt etwas, springt für diesen Satz die Gerätestimme ein.
import { daten } from './speicher.js';
import { spieleFolge, entschluessle } from './audio.js';

const synth = window.speechSynthesis;
const kannGeraet = Boolean(synth && window.SpeechSynthesisUtterance);
export const kannVorlesen = Boolean(kannGeraet || window.AudioContext || window.webkitAudioContext);
let lauf = 0, stoppe = null, wartet = null, beiEnde = null;

// ---- Aufnahmen ----
let paket = null;
const clips = new Map();
function lade() {
  paket ??= Promise.all([fetch('stimme/stimme.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error('fehlt')))), fetch('stimme/stimme.mp3').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('fehlt'))))])
    .then(([index, roh]) => ({ index, roh })).catch((e) => { paket = null; throw e; });
  return paket;
}
async function clip(p, k) {
  if (!clips.has(k)) {
    if (clips.size > 120) clips.delete(clips.keys().next().value);
    const [von, laenge] = p.index[k];
    clips.set(k, await entschluessle(p.roh.slice(von, von + laenge)));
  }
  return clips.get(k);
}

export const saetze = (text) => text.replace(/[«»]/g, '').replace(/(\d) ms\b/g, '$1 Millisekunden').replace(/(\S[.!?…]|[^\d\s]:)\s+/g, '$1\u0001').split('\u0001').map((x) => x.trim()).filter(Boolean);
const klein = (n) => n.trim().toLocaleLowerCase('de-CH');
const nameTeile = (index, name) => {
  if (index[`n:${klein(name)}`]) return [`n:${klein(name)}`];
  const t = klein(name).split(/[\s-]+/).map((x) => `n:${x}`);
  return t.length > 1 && t.every((k) => index[k]) ? t : null;
};
const zahlTeile = (index, n) => {
  if (index[`z:${n}`]) return [`z:${n}`];
  if (n > 100 && n < 1000) { const t = [`z:${Math.floor(n / 100) * 100}`]; if (n % 100) t.push(`z:${n % 100}`); return t.every((k) => index[k]) ? t : null; }
  return null;
};
// Zerlegt einen Satz in vorhandene Aufnahmen. null = nicht vollständig vorhanden
export function zerlege(index, satz, namen = daten.namen) {
  if (index[satz]) return [satz];
  const nackt = satz.replace(/[.!?…:,]+$/, '');
  if (index[nackt]) return [nackt];
  // Namen und Zahlen als ganze Wörter herauslösen: [Text, Einsatz, Text, Einsatz, …]
  const flucht = [...namen].filter(Boolean).sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const wort = /[\p{L}\d]/u, teile = [''], aus = []; let ab = 0;
  for (const m of satz.matchAll(new RegExp([...flucht, '\\d+'].join('|'), 'g'))) {
    const ende = m.index + m[0].length;
    if (m.index < ab || wort.test(satz[m.index - 1] || ' ') || wort.test(satz[ende] || ' ')) continue;
    teile[teile.length - 1] = satz.slice(ab, m.index); teile.push(m[0], ''); ab = ende;
  }
  teile[teile.length - 1] = satz.slice(ab);
  if (teile.length < 2) return null;
  for (let i = 0; i < teile.length; i++) {
    const t = teile[i].trim();
    if (!t || /^[.,!?…:]+$/.test(t)) continue;
    if (i % 2) { const k = namen.includes(t) ? nameTeile(index, t) : zahlTeile(index, Number(t)); if (!k) return null; aus.push(...k); continue; }
    const x = [t, t.replace(/^[,.\s]+/, ''), t.replace(/[.,:]+$/, '')].find((y) => index[y]); if (!x) return null; aus.push(x);
  }
  return aus.length ? aus : null;
}
export async function ohneAufnahme(namen) { const { index } = await lade(); return namen.filter((n) => !nameTeile(index, n)); }

// ---- Gerätestimme ----
function stimme() {
  const de = synth.getVoices().filter((v) => /^de/i.test(v.lang)), lokal = (l) => l.find((v) => v.localService) || l[0];
  return lokal(de.filter((v) => /CH/i.test(v.lang))) || lokal(de.filter((v) => /DE/i.test(v.lang))) || de[0] || null;
}
if (kannGeraet) synth.getVoices(); // stösst das Laden der Stimmen an
let satzRef = null; // iOS verliert sonst das Ende-Ereignis
function geraet(text) {
  return new Promise((ok, nein) => {
    if (!kannGeraet) { nein(new Error('Dieser Browser kann nicht vorlesen.')); return; }
    const v = stimme();
    if (!v && synth.getVoices().length) { nein(new Error('Auf diesem Gerät ist keine deutsche Stimme installiert.')); return; }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = v?.lang || 'de-DE'; if (v) u.voice = v;
    u.volume = Math.max(0.05, daten.einst.laut / 100);
    satzRef = u; u.onend = () => ok();
    u.onerror = (e) => (['interrupted', 'canceled'].includes(e.error) ? ok() : nein(new Error('Das Vorlesen hat nicht geklappt. Tippe nochmals.')));
    stoppe = () => synth.cancel();
    synth.speak(u);
  });
}

// ---- Steuerung ----
export function vorleseStopp() {
  clearTimeout(wartet); wartet = null; lauf++;
  const s = stoppe, f = beiEnde; stoppe = null; beiEnde = null; satzRef = null;
  s?.(); f?.();
}

export async function vorlesen(text, { fertig = null, fehler = null } = {}) {
  vorleseStopp();
  const ich = lauf; beiEnde = fertig;
  try {
    const liste = saetze(text);
    let p = null;
    if (daten.einst.stimme !== 'geraet') { try { p = await lade(); } catch { /* dann Gerätestimme */ } }
    if (ich !== lauf) return;
    if (!p) await geraet(liste.join(' '));
    else {
      const plan = []; // aufeinanderfolgende Aufnahmen bilden einen Block
      for (const s of liste) {
        const k = zerlege(p.index, s);
        if (!k) { plan.push({ geraet: s }); continue; }
        if (!plan.at(-1)?.clips) plan.push({ clips: [] });
        k.forEach((x, i) => plan.at(-1).clips.push([x, i < k.length - 1 ? 0.03 : s.endsWith(':') ? 0.16 : 0.3]));
      }
      for (const b of plan) {
        if (ich !== lauf) return;
        if (b.geraet) { await geraet(b.geraet); continue; }
        const teile = await Promise.all(b.clips.map(async ([k, pause]) => ({ puffer: await clip(p, k), pause })));
        if (ich !== lauf) return;
        await new Promise((ok, nein) => { spieleFolge(teile, ok).then((st) => { if (!st) nein(new Error('Der Ton ist noch gesperrt. Tippe nochmals.')); else if (ich !== lauf) { st(); ok(); } else stoppe = st; }); });
      }
    }
    if (ich === lauf) { beiEnde = null; stoppe = null; fertig?.(); }
  } catch (e) { if (ich === lauf) { beiEnde = null; stoppe = null; fertig?.(); fehler?.(e.message); } }
}

export function vorlesenGleich(text, ms) {
  vorleseStopp();
  if (daten.einst.laut === 0) return;
  wartet = setTimeout(() => vorlesen(text), ms);
}

export function vorleseStart() {
  addEventListener('pagehide', vorleseStopp);
  if (daten.einst.vorlesen) setTimeout(() => lade().catch(() => {}), 1200); // schon bereitlegen
}
