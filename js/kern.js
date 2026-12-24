// Bausteine: DOM-Helfer, Timer-Verwaltung, Dialoge, Navigation.
import { daten } from './speicher.js';
import { alleToeneStoppen, effekt } from './audio.js';
import * as bild from './bilder.js';

export function h(tag, attr = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'svg') e.innerHTML = v;                       // nur für eigene Illustrationen
    else if (k === 'klick') e.addEventListener('click', v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && k !== 'list' && k !== 'form') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kinder.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}

// ---- Bereich: besitzt alle Timer einer Ansicht. ende() stoppt garantiert alles. ----
export class Bereich {
  constructor() { this.auf = new Set(); this.tot = false; this.unter = null; this.beiUnterbruch = null; }
  frei(fn) { this.auf.add(fn); return () => { if (this.auf.delete(fn)) fn(); }; }
  timeout(fn, ms) {
    if (this.tot) return () => {};
    let stopp;
    const id = setTimeout(() => { this.auf.delete(aus); fn(); }, ms);
    const aus = () => clearTimeout(id);
    this.auf.add(aus);
    stopp = () => { this.auf.delete(aus); aus(); };
    return stopp;
  }
  interval(fn, ms) { if (this.tot) return () => {}; const id = setInterval(fn, ms); return this.frei(() => clearInterval(id)); }
  bilder(fn) { // Animationsschleife, bis fn false liefert
    if (this.tot) return () => {};
    let id, an = true;
    const lauf = (t) => { if (!an) return; if (fn(t) === false) { an = false; return; } id = requestAnimationFrame(lauf); };
    id = requestAnimationFrame(lauf);
    return this.frei(() => { an = false; cancelAnimationFrame(id); });
  }
  warte(ms) { return new Promise((ok) => this.timeout(ok, ms)); } // löst nach ende() nie mehr auf
  // Countdown nach echter Uhrzeit, nicht nach gezählten Ticks
  countdown({ ms, sekunde, fortschritt, fertig }) {
    const ende = performance.now() + ms;
    let letzte = Math.ceil(ms / 1000) + 1;
    const schritt = () => {
      const rest = ende - performance.now();
      if (rest <= 0) { stopp(); fortschritt?.(0); fertig(); return; }
      fortschritt?.(rest / ms);
      const s = Math.ceil(rest / 1000);
      if (s !== letzte) { letzte = s; sekunde?.(s); }
    };
    const stopp = this.interval(schritt, 50);
    schritt();
    return stopp;
  }
  // Neue Runde: beendet die vorherige samt Timern und Tönen
  runde() { this.unter?.ende(); alleToeneStoppen(); this.unter = new Bereich(); return this.unter; }
  unterbrechen() { this.unter?.unterbrechen(); const f = this.beiUnterbruch; this.beiUnterbruch = null; f?.(); }
  ende() {
    if (this.tot) return;
    this.tot = true; this.unter?.ende();
    for (const fn of [...this.auf]) fn();
    this.auf.clear();
  }
}

// ---- Navigation ----
let geheFn = () => {};
export const setzeNavigation = (fn) => { geheFn = fn; };
export const gehe = (ziel, optionen) => geheFn(ziel, optionen);

// ---- Bausteine ----
export function knopf(text, klick, art = '', symbol = null) {
  return h('button', { type: 'button', className: `knopf ${art}`, klick: (e) => { effekt('tipp'); klick(e); } },
    symbol && h('span', { className: 'knopf-bild', svg: symbol }), h('span', {}, text));
}
export const mitLies = (text, e) => { e.dataset.lies = text; return e; }; // eigener Wortlaut fürs Vorlesen
export const absatz = (t, k = '') => h('p', { className: k }, t);
export const figur = (s, k = '') => h('div', { className: `figur ${k}`, svg: s });

export function meldung(text, art = '') {
  const alt = document.querySelector('.toast'); alt?.remove();
  const t = h('div', { className: `toast ${art}`, role: 'status' }, text);
  document.body.append(t);
  setTimeout(() => t.remove(), 4200);
}

export function frage({ titel, text, ja = 'Ja', nein = 'Abbrechen', gefahr = false }) {
  return new Promise((ok) => {
    let antwort = false;
    const d = h('dialog', { className: 'dialog' },
      h('h2', {}, titel), absatz(text),
      h('div', { className: 'reihe' },
        knopf(nein, () => d.close(), 'leise'),
        knopf(ja, () => { antwort = true; d.close(); }, gefahr ? 'rot' : 'gruen')));
    d.addEventListener('close', () => { d.remove(); ok(antwort); });
    document.body.append(d);
    d.showModal();
  });
}

export function personWahl(beschriftung, wert, beiWahl) {
  const id = `w${Math.random().toString(36).slice(2, 8)}`;
  const s = h('select', { id, onchange: () => beiWahl(Number(s.value)) },
    daten.namen.map((n, i) => h('option', { value: i, selected: i === wert }, n)));
  s.value = String(wert);
  return h('div', { className: 'feld' }, h('label', { htmlFor: id }, beschriftung), s);
}

export const amZug = () => (daten.spiel ? daten.spiel.amZug : 0) % daten.namen.length;

// Konfetti auf einer Zeichenfläche, endet von selbst
export function konfetti(bereich, dauer = 2600) {
  if (!daten.einst.animation) return;
  const c = h('canvas', { className: 'konfetti', 'aria-hidden': 'true' });
  document.body.append(c);
  const weg = bereich.frei(() => c.remove());
  const dpr = Math.min(devicePixelRatio || 1, 2), b = innerWidth, hh = innerHeight, x = c.getContext('2d');
  c.width = b * dpr; c.height = hh * dpr; x.scale(dpr, dpr);
  const f = ['#C01A1C', '#0A4F18', '#F6BC22', '#FFF9EC'];
  const teile = Array.from({ length: Math.min(150, b / 4) }, () => ({
    x: b / 2 + (Math.random() - 0.5) * b * 0.3, y: hh * 0.42, vx: (Math.random() - 0.5) * b * 1.3, vy: -hh * (0.35 + Math.random() * 0.9),
    r: 5 + Math.random() * 6, w: Math.random() * 6, dw: (Math.random() - 0.5) * 12, f: f[(Math.random() * 4) | 0],
  }));
  let start = null, vor = null;
  bereich.bilder((t) => {
    start ??= t; const dt = Math.min(0.04, (t - (vor ?? t)) / 1000); vor = t;
    const alter = t - start;
    x.clearRect(0, 0, b, hh);
    x.globalAlpha = Math.min(1, Math.max(0, (dauer - alter) / 500));
    x.strokeStyle = '#201A17'; x.lineWidth = 1.5;
    for (const p of teile) {
      p.vy += hh * 1.5 * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt; p.w += p.dw * dt;
      x.save(); x.translate(p.x, p.y); x.rotate(p.w); x.scale(1, Math.abs(Math.cos(p.w * 1.7)) * 0.8 + 0.2);
      x.fillStyle = p.f; x.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2); x.strokeRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2); x.restore();
    }
    if (alter > dauer) { weg(); return false; }
  });
}

// Bildschirm während eines Spiels wach halten (iOS ab 16.4)
export function wachBleiben(bereich) {
  if (!navigator.wakeLock) return;
  let sperre = null;
  const hole = async () => {
    if (bereich.tot || document.visibilityState !== 'visible') return;
    try { sperre = await navigator.wakeLock.request('screen'); if (bereich.tot) sperre.release().catch(() => {}); } catch { /* Energiesparmodus */ }
  };
  hole();
  document.addEventListener('visibilitychange', hole);
  bereich.frei(() => { document.removeEventListener('visibilitychange', hole); sperre?.release().catch(() => {}); });
}

export { bild };

// ---- Eingabedialog: ja() liefert true zum Schliessen oder einen Fehlertext ----
export function eingabe({ titel, inhalt, ja, beiJa }) {
  return new Promise((ok) => {
    let fertig = false;
    const fehler = h('p', { className: 'fehlertext', role: 'alert' });
    const d = h('dialog', { className: 'dialog' }, h('h2', {}, titel), h('div', { className: 'dialog-inhalt' }, inhalt), fehler,
      h('div', { className: 'reihe' }, knopf('Abbrechen', () => d.close(), 'leise'),
        knopf(ja, () => {
          if (fertig) return;
          const r = beiJa(); if (r === true) { fertig = true; d.close(); } else { fehler.textContent = r; }
        }, 'gruen')));
    d.addEventListener('close', () => { d.remove(); ok(fertig); });
    document.body.append(d); d.showModal();
  });
}

// Zahl mit Minus und Plus
export function zaehler(wert, min, max, beiWahl, name) {
  let w = wert;
  const z = h('output', {}, String(w));
  const setze = (n) => { w = Math.min(max(), Math.max(min, n)); z.textContent = String(w); minus.disabled = w <= min; plus.disabled = w >= max(); beiWahl(w); };
  const minus = h('button', { type: 'button', 'aria-label': `${name}: eines weniger`, klick: () => { effekt('tipp'); setze(w - 1); } }, '−');
  const plus = h('button', { type: 'button', 'aria-label': `${name}: eines mehr`, klick: () => { effekt('tipp'); setze(w + 1); } }, '+');
  const e = h('div', { className: 'mini-zaehler' }, minus, z, plus);
  e.pruefe = () => setze(w); minus.disabled = w <= min; plus.disabled = w >= max();
  return e;
}
