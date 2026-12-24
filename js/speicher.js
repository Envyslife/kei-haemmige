// Einstellungen und Spielstand, lokal auf dem Gerät gespeichert.
const SCHLUESSEL = 'kei-haemmige-v1';

// Unsere Runde, im Uhrzeigersinn. Unter «Wer spielt mit?» jederzeit änderbar.
const RUNDE = ['Isi', 'Raquel', 'Linus', 'Robin', 'Nick', 'Annette Christina Marlene', 'Erich'];

const standard = () => ({
  v: 2,
  einst: { karten: 59, tonweg: 'normal', stimme: 'ki', mindest: 2, laut: 80, animation: !matchMedia('(prefers-reduced-motion: reduce)').matches, basis: '', vorlesen: false },
  namen: [...RUNDE],
  geschenke: 28,
  // phase: 1 Päcklijagd, 2 Kei Hämmige, 3 Finale, 4 Päckli-Garantie, 5 Abschluss
  spiel: null,      // { phase, gesamt, mitte, stand[], amZug, karten, finale, geprueft, verlauf[] }
  benutzt: { pantomime: [], geraeusch: [] },
  roulette: { aus: [], nurMit: false },
});

export let daten = standard();
let speicherGeht = true;

const kartenzahl = (x) => (Number.isInteger(x) && x >= 5 && x <= 200 ? x : 59);
function pruefe(d) {
  const s = standard();
  if (!d || typeof d !== 'object') return s;
  let namen = Array.isArray(d.namen) && d.namen.length >= 2 ? d.namen.map(String) : s.namen;
  // Wer noch nie Namen eingegeben hat, bekommt die Runde. Eigene Namen bleiben.
  if (namen.length === RUNDE.length && namen.every((n, i) => n === `Spieler ${i + 1}`)) namen = s.namen;
  let spiel = d.spiel;
  if (!spiel || !Array.isArray(spiel.stand) || spiel.stand.length !== namen.length) spiel = null;
  else {
    // Spielstände der ersten Fassung übernehmen: dort war 4 = beendet
    if (d.v !== 2) { if (spiel.phase === 4) spiel = null; else spiel = { ...spiel, verlauf: [] }; }
    if (spiel) {
      const z = (x) => (Number.isInteger(x) && x > 0 ? x : 0), stand = spiel.stand.map(z), mitte = z(spiel.mitte);
      spiel = {
        phase: [1, 2, 3, 4, 5].includes(spiel.phase) ? spiel.phase : 2, stand, mitte,
        gesamt: stand.reduce((a, x) => a + x, 0) + mitte, amZug: z(spiel.amZug) % namen.length,
        karten: Math.min(kartenzahl(d.einst?.karten), z(spiel.karten)), finale: Math.min(5, z(spiel.finale)), geprueft: Boolean(spiel.geprueft),
        verlauf: Array.isArray(spiel.verlauf) ? spiel.verlauf.filter((x) => Array.isArray(x?.stand) && x.stand.length === stand.length) : [],
      };
    }
  }
  return {
    v: 2,
    einst: { ...s.einst, ...d.einst, mindest: d.einst?.mindest === 1 ? 1 : 2, karten: kartenzahl(d.einst?.karten) },
    namen,
    geschenke: Number.isInteger(d.geschenke) && d.geschenke > 0 ? d.geschenke : s.geschenke,
    spiel,
    benutzt: { ...s.benutzt, ...d.benutzt },
    roulette: { ...s.roulette, ...d.roulette },
  };
}

let zuletzt = null;
export function laden() {
  try {
    const roh = localStorage.getItem(SCHLUESSEL); zuletzt = roh;
    daten = pruefe(roh ? JSON.parse(roh) : null);
  } catch {
    daten = standard();
    try { localStorage.setItem(SCHLUESSEL, JSON.stringify(daten)); } catch { speicherGeht = false; }
  }
  return speicherGeht;
}

export function sichern() {
  try { const roh = JSON.stringify(daten); localStorage.setItem(SCHLUESSEL, roh); zuletzt = roh; speicherGeht = true; }
  catch { speicherGeht = false; }
  return speicherGeht;
}

export const speicherOk = () => speicherGeht;

export function allesLoeschen() {
  daten = standard();
  try { localStorage.removeItem(SCHLUESSEL); } catch { /* nichts zu tun */ }
}

// iOS friert Tabs im Hintergrund ein. Beim Zurückkehren den neusten Stand holen, damit nichts Altes gespeichert wird.
export function auffrischen() {
  try { if (localStorage.getItem(SCHLUESSEL) === zuletzt || !speicherGeht) return false; } catch { return false; }
  laden(); return true;
}

// Spielstand als Text, um ihn zwischen Safari und der App auf dem Home-Bildschirm zu übertragen
export const alsCode = () => `KH2:${btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({ ...daten, spiel: daten.spiel && { ...daten.spiel, verlauf: [] } }))))}`;
export function ausCode(text) {
  const m = /KH2:([A-Za-z0-9+/=]+)/.exec(text.replace(/\s/g, ''));
  if (!m) return false;
  try {
    const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0))));
    if (d.v !== 2 || !Array.isArray(d.namen)) return false;
    daten = pruefe(d); return sichern();
  } catch { return false; }
}

// Ein zweiter Tab (z. B. nach dem Scannen eines QR-Codes) hat etwas geändert.
export function beiFremderAenderung(fn) {
  addEventListener('storage', (e) => { if (e.key === SCHLUESSEL || e.key === null) { laden(); fn(); } });
}

export function neuesSpiel() {
  daten.spiel = {
    phase: 1, gesamt: daten.geschenke, mitte: daten.geschenke, stand: daten.namen.map(() => 0),
    amZug: 0, karten: 0, finale: 0, geprueft: false, verlauf: [],
  };
  daten.benutzt = { pantomime: [], geraeusch: [] };
  daten.roulette.aus = [];
  sichern();
}

// ---- Zufall ----
export function zufall(n) { // gleichverteilt 0..n-1
  const grenze = Math.floor(0x100000000 / n) * n;
  const a = new Uint32Array(1);
  do crypto.getRandomValues(a); while (a[0] >= grenze);
  return a[0] % n;
}
export const zufallZwischen = (a, b) => a + (zufall(1000001) / 1000000) * (b - a);
export const waehle = (liste) => liste[zufall(liste.length)];
export function mische(liste) {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) { const j = zufall(i + 1); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}

// Zieht einen Eintrag, der in diesem Spiel noch nicht dran war. null = alle verbraucht.
export function zieheNeu(art, ids) {
  const frei = ids.filter((id) => !daten.benutzt[art].includes(id));
  if (!frei.length) return null;
  const id = waehle(frei);
  daten.benutzt[art].push(id);
  sichern();
  return id;
}
