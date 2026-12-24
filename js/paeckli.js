// Regeln rund um den Päckli-Stand. Reine Logik, keine Anzeige.
// Grundsatz: Übertragungen verschieben nur. Die Gesamtzahl ändert sich ausschliesslich durch eine bestätigte Korrektur.
import { daten, sichern } from './speicher.js';

export const karten = () => daten.einst.karten; // in den Einstellungen änderbar
export const FINALKARTEN = 5;

const sp = () => daten.spiel;
const zahlen = () => daten.namen.length;
export const verfolgt = () => Boolean(daten.spiel && (daten.spiel.phase === 2 || daten.spiel.phase === 3));
export const summe = (l = sp().stand) => l.reduce((a, x) => a + x, 0);
// Reihenfolge der Namen = im Uhrzeigersinn. Wer als Nächstes drankommt, sitzt links.
export const links = (i) => (i + 1) % zahlen();
export const rechts = (i) => (i - 1 + zahlen()) % zahlen();

export function extrem(l = sp().stand) {
  const max = Math.max(...l), min = Math.min(...l);
  const mit = (w) => l.flatMap((x, i) => (x === w ? [i] : []));
  return { max, min, gleich: max === min, meiste: mit(max), wenigste: mit(min) };
}

// Geschützt ist, wer am wenigsten hat, auch bei Gleichstand. Haben alle gleich viele, ist niemand geschützt.
export function geschuetzte() { const x = extrem(); return x.gleich ? [] : x.wenigste; }

function merke(text) {
  const s = sp();
  s.verlauf.push({ text, stand: [...s.stand], mitte: s.mitte, gesamt: s.gesamt, amZug: s.phase === 1 ? s.amZug : null });
  if (s.verlauf.length > 60) s.verlauf.shift();
}
export function rueckgaengig() {
  const s = sp(), v = s?.verlauf.pop();
  if (!v) return null;
  s.stand = [...v.stand]; s.mitte = v.mitte; s.gesamt = v.gesamt;
  if (v.amZug !== null) s.amZug = v.amZug;
  sichern(); return v.text;
}

const ganz = (n) => Number.isInteger(n) && n >= 0;
export function uebertrage(von, an, n = 1) {
  const s = sp();
  if (!s || von === an || !ganz(n) || n < 1 || !(s.stand[von] >= n) || s.stand[an] === undefined) return false;
  merke(`${daten.namen[von]} gibt ${daten.namen[an]} ${n} Päckli`);
  s.stand[von] -= n; s.stand[an] += n; sichern(); return true;
}
export function tausche(a, b, x = 1, y = 1) {
  const s = sp();
  if (!s || a === b || !ganz(x) || !ganz(y) || x + y < 1 || !(s.stand[a] >= x) || !(s.stand[b] >= y)) return false;
  merke(`${daten.namen[a]} und ${daten.namen[b]} tauschen ${x} gegen ${y}`);
  s.stand[a] += y - x; s.stand[b] += x - y; sichern(); return true;
}
// Alle, die etwas haben, geben gleichzeitig eines weiter
export function kreis(nachbar) {
  const s = sp(); if (!s) return false;
  const gibt = s.stand.map((x) => x > 0);
  merke('Alle geben eines weiter');
  s.stand = s.stand.map((x, i) => x - (gibt[i] ? 1 : 0));
  gibt.forEach((g, i) => { if (g) s.stand[nachbar(i)]++; });
  sichern(); return true;
}
export function korrigiere(neu) {
  const s = sp(), t = summe(neu);
  if (!s || neu.length !== s.stand.length || !neu.every(ganz)) return false;
  if (s.phase === 1 && t > s.gesamt) return false;
  merke('Stand korrigiert');
  s.stand = [...neu];
  if (s.phase === 1) s.mitte = s.gesamt - t; else s.gesamt = t;
  sichern(); return true;
}

// ---- Phase 1 ----
export function wurf(sechs) {
  const s = sp();
  if (!s || s.phase !== 1 || s.mitte < 1) return false;
  merke(sechs ? `${daten.namen[s.amZug]} nimmt ein Päckli` : `${daten.namen[s.amZug]} hat keine Sechs`);
  if (sechs) { s.mitte--; s.stand[s.amZug]++; }
  s.amZug = links(s.amZug); sichern(); return true;
}

// ---- Päckli-Garantie ----
export function garantie() {
  const s = sp(), n = s.stand.length, t = summe(), wunsch = daten.einst.mindest;
  // Reicht es nicht für alle, gilt die höchste erreichbare Zahl. Unter einem pro Person: so viele wie möglich erhalten eines.
  const ziel = Math.max(1, Math.min(wunsch, Math.floor(t / n)));
  const e = extrem();
  const offen = s.stand.flatMap((x, i) => (x < ziel ? [i] : [])).sort((a, b) => s.stand[a] - s.stand[b] || a - b);
  const moeglich = e.max > ziel;
  return { wunsch, ziel, summe: t, reicht: t >= n * wunsch, fuerAlle: t >= n * ziel, offen, empfaenger: offen.length && moeglich ? offen[0] : null, geber: e.meiste, fertig: !offen.length || !moeglich };
}
