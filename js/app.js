// Einstieg: liest die Adresse, zeigt die passende Ansicht, räumt die vorherige auf.
import { daten, laden, sichern, beiFremderAenderung, auffrischen, speicherOk } from './speicher.js';
import { audioStart, alleToeneStoppen, lautstaerke, effekt } from './audio.js';
import { h, Bereich, setzeNavigation, gehe, meldung, wachBleiben, bild } from './kern.js';
import { SPIELE } from './inhalte.js';
import { minispiele } from './spiele.js';
import { seiten } from './seiten.js';
import { kannVorlesen, vorlesen, vorlesenGleich, vorleseStopp, vorleseStart } from './vorlesen.js';
import { qrSeite, scanSeite } from './qr.js';

const NAMEN = { namen: 'Spielernamen', geschenke: 'Geschenke', minispiele: 'Minispiele', regeln: 'Spielregeln', einstellungen: 'Einstellungen', qr: 'QR-Codes', scan: 'Karte scannen', start: 'Spiel', finale: 'Finale' };
const ansichten = { ...seiten, qr: qrSeite, scan: scanSeite, ...minispiele };
const SPIELLINKS = ['start', 'finale', ...Object.keys(minispiele)];

let bereich = null, jetzt = null;
const laufend = () => Boolean(daten.spiel);

function zielAusAdresse() {
  const p = new URLSearchParams(location.search);
  const spiel = p.get('spiel')?.trim().toLowerCase().replace(/^(cloe|chloé)$/, 'chloe'); // frühere Schreibweise weiter annehmen
  if (spiel) {
    if (SPIELLINKS.includes(spiel)) return spiel;
    setTimeout(() => meldung(`Das Spiel «${spiel.slice(0, 20)}» gibt es nicht. Wähle eines aus der Liste.`, 'fehler'), 50);
    return 'minispiele';
  }
  const seite = p.get('seite');
  return seite && Object.hasOwn(NAMEN, seite) && Object.hasOwn(ansichten, seite) ? seite : 'heim';
}
const adresse = (ziel) => location.pathname + (ziel === 'heim' ? '' : SPIELLINKS.includes(ziel) ? `?spiel=${ziel}` : `?seite=${ziel}`);
function elternteil(ziel) {
  if (minispiele[ziel]) return laufend() ? 'start' : 'minispiele';
  if (ziel === 'qr') return 'einstellungen';
  if (ziel === 'finale') return laufend() && daten.spiel.phase < 3 ? 'start' : 'heim';
  if (['minispiele', 'scan', 'namen', 'geschenke'].includes(ziel)) return laufend() ? 'start' : 'heim';
  return 'heim';
}

// ---- Vorlesen: jede Textkarte erhält einen Knopf, auf Wunsch wird sie von selbst gelesen ----
// Der geheime Pantomime-Begriff (.geheim) gehört bewusst nicht dazu.
const KARTEN = '.ergebnis, .anleitung, .finalkarte, .dran, .regel';
const kartenText = (k) => k.dataset.lies || [...k.querySelectorAll('h2, p, strong')].filter((e) => !e.closest('button') && !e.parentElement.closest('p')).map((e) => e.textContent.trim()).filter(Boolean).map((t) => (/[.!?…:]$/.test(t) ? t : `${t}.`)).join(' ');
function vorleseKnopf(k) {
  const text = h('span', {}, 'Vorlesen');
  const b = h('button', { type: 'button', className: 'vorlesen', klick: () => {
    if (b.classList.contains('an')) { vorleseStopp(); return; }
    if (daten.einst.laut === 0) { meldung('Die Lautstärke steht auf null. Du kannst sie oben rechts einschalten.', 'fehler'); return; }
    const aus = () => { b.classList.remove('an'); text.textContent = 'Vorlesen'; };
    vorlesen(kartenText(k), { fertig: aus, fehler: (t) => { aus(); meldung(t, 'fehler'); } });
    if (speechSynthesis.speaking || speechSynthesis.pending) { b.classList.add('an'); text.textContent = 'Stopp'; }
  } }, h('span', { className: 'vorlesen-bild', svg: bild.tonAn }), text);
  return b;
}
function vorleseWache(ber, buehne, ziel) {
  if (!kannVorlesen) return;
  const pruefe = () => {
    let neu = null;
    for (const k of buehne.querySelectorAll(KARTEN)) {
      if (k.querySelector('.vorlesen')) continue;
      const t = kartenText(k); if (!t) continue;
      (k.classList.contains('regel') ? k.lastElementChild : k).append(vorleseKnopf(k));
      if (!k.classList.contains('regel')) neu = [t, k.classList.contains('ergebnis') ? 1100 : 350];
    }
    const name = buehne.querySelector('.gross-name:not([data-gelesen])');
    if (name) { name.dataset.gelesen = '1'; neu = [name.textContent, 700]; }
    if (neu && daten.einst.vorlesen && ziel !== 'scan' && ziel !== 'qr') vorlesenGleich(...neu);
  };
  const w = new MutationObserver(pruefe);
  w.observe(buehne, { childList: true, subtree: true });
  ber.frei(() => w.disconnect());
}

function zeige(ziel) {
  bereich?.ende(); alleToeneStoppen();
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  bereich = new Bereich(); jetzt = ziel;
  const wurzel = document.getElementById('app');
  const buehne = h('main', { className: `buehne b-${ziel}`, id: 'buehne' });
  if (ziel === 'heim') {
    wurzel.replaceChildren(buehne); document.title = 'Kei Hämmige am Päcklitisch';
  } else {
    const t = h('h1', { tabIndex: -1 }, SPIELE[ziel]?.name || NAMEN[ziel]);
    const ton = h('button', { type: 'button', className: 'kopfknopf' });
    const maleTon = () => { const aus = daten.einst.laut === 0; ton.innerHTML = aus ? bild.tonAus : bild.tonAn; ton.setAttribute('aria-label', aus ? 'Ton einschalten' : 'Ton ausschalten'); };
    ton.addEventListener('click', () => {
      const e = daten.einst;
      if (e.laut) { e.vorher = e.laut; e.laut = 0; } else e.laut = e.vorher || 80;
      lautstaerke(); sichern(); maleTon(); effekt('tipp');
      const r = document.getElementById('laut'); if (r) { r.value = e.laut; r.previousElementSibling.querySelector('output').textContent = `${e.laut} %`; }
    });
    maleTon(); addEventListener('laut', maleTon); bereich.frei(() => removeEventListener('laut', maleTon));
    wurzel.replaceChildren(h('header', { className: 'kopf kein-druck' }, h('button', { type: 'button', className: 'kopfknopf', 'aria-label': 'Zurück', svg: bild.pfeilZurueck, klick: () => { effekt('zurueck'); gehe(elternteil(ziel)); } }), t, ton), buehne);
    const titel = (x) => { t.textContent = x; document.title = `${x} · Kei Hämmige`; };
    titel(t.textContent);
    if (SPIELLINKS.includes(ziel)) wachBleiben(bereich);
    if (ziel === 'chloe') { document.body.classList.add('festlich'); bereich.frei(() => document.body.classList.remove('festlich')); }
    vorleseWache(bereich, buehne, ziel);
    ansichten[ziel](bereich, buehne, titel);
    scrollTo(0, 0); t.focus({ preventScroll: true });
    return;
  }
  ansichten.heim(bereich, buehne); scrollTo(0, 0);
}

setzeNavigation((ziel, { ersetzen = false } = {}) => {
  const a = adresse(ziel), gleich = a === location.pathname + location.search;
  history[ersetzen || gleich ? 'replaceState' : 'pushState'](null, '', a);
  zeige(ziel);
});

laden();
document.documentElement.classList.toggle('ruhig', !daten.einst.animation);
audioStart();
vorleseStart();
addEventListener('popstate', () => zeige(zielAusAdresse()));
const NEU_ZEICHNEN = ['heim', 'start', 'finale', 'namen', 'geschenke', 'einstellungen', 'minispiele'];
const nachladen = () => { if (auffrischen() && NEU_ZEICHNEN.includes(jetzt)) { lautstaerke(); zeige(jetzt); } };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { bereich?.unterbrechen(); alleToeneStoppen(); } else nachladen(); });
addEventListener('pageshow', nachladen); addEventListener('focus', nachladen);
addEventListener('pagehide', () => { bereich?.unterbrechen(); alleToeneStoppen(); });
// Änderungen aus einem anderen Tab nur dort neu zeichnen, wo nichts läuft oder getippt wird
beiFremderAenderung(() => { lautstaerke(); if (NEU_ZEICHNEN.includes(jetzt) && document.activeElement?.tagName !== 'INPUT') zeige(jetzt); });
zeige(zielAusAdresse());
// iOS: Die Kamera öffnet Links in Safari, die App auf dem Home-Bildschirm hat einen eigenen Speicher.
const istIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const alsApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (istIOS && !alsApp && !daten.spiel && SPIELLINKS.includes(jetzt) && jetzt !== 'start') {
  const w = h('aside', { className: 'hinweis' }, h('p', {}, 'Läuft euer Spiel in der App auf dem Home-Bildschirm? Dann tippt dort auf «Karte scannen». Hier in Safari könnt ihr das Minispiel spielen, aber ohne euren Spielstand.'), h('button', { type: 'button', 'aria-label': 'Hinweis schliessen', klick: () => w.remove() }, '×'));
  document.querySelector('.kopf')?.after(w);
}
if (!speicherOk()) meldung('Dieser Browser speichert nichts, vermutlich wegen des privaten Modus. Der Spielstand geht beim Schliessen verloren.', 'fehler');

try { sessionStorage.removeItem('ladeversuch'); } catch { /* ohne Speicher */ }

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => { /* ohne Offline-Modus weiterspielen */ });
}
