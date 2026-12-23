// Päckli-Stand anzeigen, übertragen, tauschen, korrigieren. Bestätigte Übergaben nach Minispielen.
import { daten } from './speicher.js';
import { effekt } from './audio.js';
import { h, knopf, absatz, eingabe, zaehler, personWahl, frage, meldung, bild } from './kern.js';
import { summe, extrem, uebertrage, tausche, korrigiere, kreis, rueckgaengig, verfolgt, links, rechts } from './paeckli.js';

const S = () => daten.spiel;
const mitStand = (i) => `${daten.namen[i]} (${S().stand[i]})`;
function wahl(titel, wert, beiWahl) {
  const e = personWahl(titel, wert, beiWahl), sel = e.querySelector('select');
  [...sel.options].forEach((o, i) => { o.textContent = mitStand(i); });
  return e;
}

export function plakette(i, x = extrem()) {
  const n = S().stand[i], t = [];
  if (n === 0) t.push(['keine', 'Kein Päckli']);
  if (!x.gleich && n === x.max) t.push(['meiste', 'Meiste']);
  if (!x.gleich && n === x.min) t.push(['wenigste', 'Wenigste']);
  return h('span', { className: 'plaketten' }, t.map(([k, w]) => h('small', { className: k }, w)));
}

export function standTafel(nachher = () => {}) {
  const gitter = h('div', { className: 'spieler stand' }), kopf = h('p', { className: 'gesamt', role: 'status' }), letzte = h('p', { className: 'klein mitte' });
  const zur = knopf('Rückgängig', () => { const t = rueckgaengig(); if (!t) return; effekt('zurueck'); male(); meldung(`Rückgängig gemacht: ${t}.`); nachher(); }, 'leise klein');
  const male = () => {
    const sp = S(), x = extrem();
    kopf.textContent = sp.phase === 1 ? `${sp.gesamt} Päckli, davon ${sp.mitte} in der Mitte` : `${summe()} Päckli im Spiel`;
    gitter.replaceChildren(...daten.namen.map((n, i) => h('button', { type: 'button', 'aria-label': `${n}: ${sp.stand[i]} Päckli. Übertragen`, className: `spielerknopf ${sp.stand[i] ? '' : 'leer'}`, klick: () => { effekt('tipp'); uebertragen(i); } },
      h('span', { className: 'n' }, n, plakette(i, x)), h('span', { className: 'z' }, h('span', { svg: bild.paeckli(i) }), String(sp.stand[i])))));
    const v = sp.verlauf.at(-1); letzte.textContent = v ? `Zuletzt: ${v.text}.` : ''; zur.disabled = !v;
  };
  const geaendert = (ok) => { if (ok) { effekt('paeckli'); male(); nachher(); } };

  const uebertragen = async (start) => {
    const x = extrem(); let von = start ?? x.meiste[0], an = links(von), n = 1;
    const z = zaehler(1, 1, () => Math.max(1, S().stand[von]), (w) => { n = w; }, 'Anzahl');
    geaendert(await eingabe({
      titel: 'Päckli übertragen', ja: 'Übertragen',
      inhalt: [wahl('Wer gibt ab?', von, (v) => { von = v; z.pruefe(); }), wahl('Wer bekommt?', an, (v) => { an = v; }), h('div', { className: 'zeile-zaehler' }, h('span', {}, 'Wie viele?'), z)],
      beiJa: () => (von === an ? 'Wähle zwei verschiedene Personen.' : S().stand[von] < n ? `${daten.namen[von]} hat nur ${S().stand[von]} Päckli. Die Übergabe entfällt.` : uebertrage(von, an, n) || 'Das geht so nicht.'),
    }));
  };
  const tauschen = async () => {
    let a = S().amZug, b = links(a), x = 1, y = 1;
    const za = zaehler(1, 0, () => Math.max(1, S().stand[a]), (w) => { x = w; }, 'Erste Person gibt'), zb = zaehler(1, 0, () => Math.max(1, S().stand[b]), (w) => { y = w; }, 'Zweite Person gibt');
    geaendert(await eingabe({
      titel: 'Päckli tauschen', ja: 'Tauschen',
      inhalt: [wahl('Erste Person', a, (v) => { a = v; za.pruefe(); }), h('div', { className: 'zeile-zaehler' }, h('span', {}, 'gibt'), za), wahl('Zweite Person', b, (v) => { b = v; zb.pruefe(); }), h('div', { className: 'zeile-zaehler' }, h('span', {}, 'gibt'), zb), absatz('Beim Tausch eins gegen eins bleibt die Anzahl gleich.', 'klein')],
      beiJa: () => {
        if (a === b) return 'Wähle zwei verschiedene Personen.';
        for (const [p, n] of [[a, x], [b, y]]) if (S().stand[p] < n) return `${daten.namen[p]} hat nur ${S().stand[p]} Päckli.`;
        return tausche(a, b, x, y) || 'Mindestens eine Person muss etwas geben.';
      },
    }));
  };
  const korrigieren = async () => geaendert(await korrekturDialog());

  male();
  const e = h('section', { className: 'block' }, h('h2', {}, 'Päckli-Stand'), kopf, gitter,
    h('div', { className: 'zweier' }, knopf('Übertragen', () => uebertragen(), 'gold klein'), knopf('Tauschen', tauschen, 'gold klein'), knopf('Korrigieren', korrigieren, 'leise klein'), zur), letzte,
    absatz('Das Nachführen ist freiwillig. Vor dem Auspacken könnt ihr alles prüfen und korrigieren.', 'klein mitte'));
  e.male = male; return e;
}

// Liste mit Plus und Minus für alle
export function korrekturListe(beiWahl) {
  const neu = [...S().stand], info = h('p', { className: 'gesamt', role: 'status' });
  const male = () => {
    const sp = S(), t = summe(neu), d = t - sp.gesamt;
    info.textContent = sp.phase === 1 ? `${t} verteilt, ${sp.gesamt - t} in der Mitte` : d === 0 ? `${t} Päckli, das stimmt überein` : `${t} statt ${sp.gesamt} Päckli (${d > 0 ? `${d} zu viel` : `${-d} zu wenig`})`;
    info.classList.toggle('achtung', sp.phase === 1 ? t > sp.gesamt : d !== 0); beiWahl?.(neu);
  };
  const liste = h('div', { className: 'korrektur' }, daten.namen.map((n, i) => h('div', { className: 'zeile-zaehler' }, h('span', {}, n), zaehler(neu[i], 0, () => 200, (w) => { neu[i] = w; male(); }, n))));
  male();
  return { e: h('div', { className: 'stapel' }, liste, info), neu };
}
async function korrekturDialog() {
  const k = korrekturListe(), sp = S(); let rest = false;
  const ok = await eingabe({
    titel: 'Stand korrigieren', ja: 'Übernehmen', inhalt: [absatz('Zählt nach und stellt ein, was wirklich vor euch liegt.'), k.e],
    beiJa: () => { if (sp.phase === 1 && summe(k.neu) > sp.gesamt) return `Es gibt nur ${sp.gesamt} Päckli.`; rest = true; return true; },
  });
  if (!ok || !rest) return false;
  return korrekturUebernehmen(k.neu);
}
export async function korrekturUebernehmen(neu) {
  const sp = S(), t = summe(neu);
  if (sp.phase !== 1 && t !== sp.gesamt && !(await frage({ titel: 'Gesamtzahl ändern?', text: `Bisher waren es ${sp.gesamt} Päckli, neu sind es ${t}. Habt ihr richtig gezählt?`, ja: 'Ja, stimmt so' }))) return false;
  return neu.every((x, i) => x === sp.stand[i]) ? true : korrigiere(neu);
}

// ---- Übergabe nach einem Minispiel: wird erst nach Bestätigung und nur einmal gebucht ----
// von/an: feste Person oder null = auswählbar
// schutz: Personen, denen hier nichts weggenommen werden darf
export function uebergabe({ von = null, an = null, titel = 'Päckli übergeben', vorschlagVon = null, vorschlagAn = null, gleichErlaubt = false, schutz = [] }) {
  if (!verfolgt()) return null;
  const st = S().stand, x = extrem();
  let v = von ?? vorschlagVon ?? x.meiste.find((i) => i !== an) ?? x.meiste[0], a = an ?? vorschlagAn ?? (v === S().amZug ? links(v) : S().amZug);
  if (v === a && von === null && vorschlagVon === null) v = st.reduce((m, y, i) => (i !== a && (m < 0 || y > st[m]) ? i : m), -1);
  if (schutz.length) {
    const frei = st.flatMap((y, i) => (i !== a && y > 0 && !schutz.includes(i) ? [i] : []));
    if (!frei.length) return h('section', { className: 'block buchung' }, h('h3', {}, titel), absatz('Laut Päckli-Stand sind alle anderen geschützt. Die Übergabe entfällt.'));
    v = frei.reduce((m, i) => (st[i] > st[m] ? i : m));
  }
  const text = h('p', { role: 'status' });
  let gebucht = false;
  const pruefe = () => {
    if (gebucht) return;
    const sp = S(), gleich = v === a;
    k.disabled = schutz.includes(v) || (gleich && !gleichErlaubt) || (!gleich && sp.stand[v] < 1);
    text.textContent = !gleich && schutz.includes(v) ? `${daten.namen[v]} hat am wenigsten Päckli und ist geschützt.` : gleich ? (gleichErlaubt ? `${daten.namen[a]} behält das eigene Päckli. Der Stand bleibt gleich.` : 'Wähle zwei verschiedene Personen.')
      : sp.stand[v] < 1 ? `${daten.namen[v]} hat laut Päckli-Stand keines. Die Übergabe entfällt.` : `${daten.namen[a]} bekommt ein Päckli von ${daten.namen[v]}.`;
  };
  const felder = h('fieldset', { className: 'zweier ohne-rand' }, von === null && wahl('Von wem?', v, (w) => { v = w; pruefe(); }), an === null && wahl('Für wen?', a, (w) => { a = w; pruefe(); }));
  if (felder.children.length === 1) felder.classList.add('einer');
  if (schutz.length && von === null) [...felder.querySelector('select').options].forEach((o, i) => { if (schutz.includes(i)) { o.disabled = true; o.textContent += ', geschützt'; } });
  const k = knopf('Übergabe bestätigen', () => {
    if (gebucht) return;
    if (schutz.includes(v)) { pruefe(); return; }
    if (v !== a && !uebertrage(v, a, 1)) { pruefe(); return; }
    gebucht = true; k.disabled = true; felder.disabled = true; k.lastChild.textContent = 'Eingetragen'; effekt('paeckli');
    text.textContent = v === a ? 'Der Stand bleibt gleich.' : `Eingetragen: ${mitStand(v)}, ${mitStand(a)}.`;
  }, 'gold klein');
  pruefe();
  return h('section', { className: 'block buchung' }, h('h3', {}, titel), felder.children.length ? felder : null, text, k);
}
export function kreisBuchung(nach) {
  if (!verfolgt()) return null;
  let gebucht = false;
  const k = knopf('Weitergabe bestätigen', () => { if (gebucht) return; gebucht = kreis(nach === 'links' ? links : rechts); k.disabled = true; k.lastChild.textContent = 'Eingetragen'; effekt('paeckli'); }, 'gold klein');
  return h('section', { className: 'block buchung' }, h('h3', {}, 'Päckli-Stand nachführen'), absatz(`Alle mit mindestens einem Päckli geben eines nach ${nach}.`), k);
}
