// Das laufende Spiel: Päcklijagd, Kei Hämmige, Finale, Päckli-Garantie, Abschluss.
import { daten, sichern, neuesSpiel } from './speicher.js';
import { effekt } from './audio.js';
import { h, knopf, absatz, figur, gehe, frage, meldung, konfetti, bild } from './kern.js';
import { karten, FINALKARTEN, wurf, links, rueckgaengig, uebertrage, garantie } from './paeckli.js';
import { mitLies } from './kern.js';
import { standTafel, korrekturListe, korrekturUebernehmen, plakette } from './tafel.js';

const anim = () => daten.einst.animation;
const nochmal = () => gehe('start', { ersetzen: true });

export function phasenText(sp) {
  return { 1: `Päcklijagd, noch ${sp.mitte} in der Mitte`, 2: `Aufgabe ${Math.min(karten(), sp.karten + 1)} von ${karten()}`, 3: `Finale ${Math.min(FINALKARTEN, sp.finale + 1)} von ${FINALKARTEN}`, 4: 'Päckli-Garantie', 5: 'Zeit zum Auspacken' }[sp.phase];
}

function fortschritt(text, wert, max) {
  const phase = Math.min(3, daten.spiel?.phase ?? 3);
  return h('div', { className: 'fortschritt' },
    h('ol', {}, ['Päcklijagd', 'Kei Hämmige', 'Finale'].map((t, i) => h('li', { className: i + 1 === phase ? 'jetzt' : i + 1 < phase ? 'fertig' : '', 'aria-current': i + 1 === phase ? 'step' : null }, t))),
    h('div', { className: 'balken', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': max, 'aria-valuenow': wert, 'aria-label': text }, h('i', { style: `width:${max ? (wert / max) * 100 : 0}%` })),
    h('strong', {}, text));
}
function dranKarte(info) {
  const sp = daten.spiel, jetzt = daten.namen[sp.amZug], danach = daten.namen[links(sp.amZug)];
  const e = h('div', { className: 'dran' }, absatz('Am Zug ist'), h('strong', { role: 'status' }, jetzt), absatz(info), h('p', { className: 'danach' }, `Danach: ${danach}`));
  e.dataset.lies = `${jetzt} ist am Zug. ${info}`;
  return e;
}
// Schützt vor versehentlichem Doppeltippen
let gesperrtBis = 0;
const einmal = (fn, ms = 450) => (...a) => { const t = performance.now(); if (t < gesperrtBis) return; gesperrtBis = t + ms; fn(...a); };

function uebergang(s, titel, text, weiter, { ton = 'phase', art = '', knopfText = 'Los gehts' } = {}) {
  effekt(ton);
  const o = h('div', { className: `uebergang ${art} ${anim() ? 'an' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': titel },
    h('div', { className: 'regen', 'aria-hidden': 'true' }, Array.from({ length: 14 }, (_, i) => h('span', { svg: art ? bild.stern : bild.paeckli(i), style: `left:${(i * 37) % 96}%;animation-delay:${(i % 7) * 0.16}s;--d:${(i % 2 ? 1 : -1) * (200 + i * 20)}deg` }))),
    h('div', { className: 'uebergang-text' }, h('h2', {}, titel), absatz(text), knopf(knopfText, () => { weg(); weiter(); }, 'gold riesig')));
  const weg = s.frei(() => o.remove());
  document.body.append(o); o.querySelector('button').focus({ preventScroll: true });
}

const hilfen = () => h('div', { className: 'zweier' }, knopf('Karte scannen', () => gehe('scan'), 'gold', bild.symbole.scan), knopf('Minispiele', () => gehe('minispiele'), 'gold', bild.symbole.rad));

export function brett(s, b, titel) {
  const p = daten.spiel.phase;
  if (p >= 3) { document.body.classList.add('festlich'); s.frei(() => document.body.classList.remove('festlich')); }
  [null, jagd, tisch, finale, garantieAnsicht, abschluss][p](s, b, titel);
}

// ==== Phase 1 ====
function jagd(s, b, titel) {
  titel('Päcklijagd');
  const sp = daten.spiel;
  const oben = h('div', {}), dran = h('div', { className: 'huelle' }), haufen = h('div', { className: 'haufen', 'aria-hidden': 'true' }), zahl = h('strong', { className: 'haufen-zahl', role: 'status' });
  const knoepfe = h('div', { className: 'stapel' }), spieler = h('div', { className: 'spieler' });
  const zur = knopf('Letzten Wurf zurücknehmen', () => { if (!rueckgaengig()) return; effekt('zurueck'); nochmal(); }, 'leise klein');
  const male = () => {
    oben.replaceChildren(fortschritt(`${sp.gesamt - sp.mitte} von ${sp.gesamt} Päckli verteilt`, sp.gesamt - sp.mitte, sp.gesamt));
    const n = Math.min(sp.mitte, 40);
    haufen.style.setProperty('--gr', `${n > 28 ? 11 : n > 14 ? 13 : n > 6 ? 17 : 22}%`);
    haufen.replaceChildren(...Array.from({ length: n }, (_, i) => h('span', { svg: bild.paeckli(i), style: `--dreh:${((i * 47) % 17) - 8}deg` })));
    zahl.textContent = sp.mitte ? `${sp.mitte} in der Mitte` : 'Die Mitte ist leer';
    spieler.replaceChildren(...daten.namen.map((name, i) => h('button', { type: 'button', disabled: !sp.mitte, className: `spielerknopf ${i === sp.amZug && sp.mitte ? 'gewaehlt' : ''}`, 'aria-label': `${name}, ${sp.stand[i]} Päckli. An die Reihe nehmen`, klick: () => { if (i === sp.amZug) return; sp.amZug = i; sichern(); effekt('tipp'); male(); } },
      h('span', { className: 'n' }, name), h('span', { className: 'z' }, h('span', { svg: bild.paeckli(i) }), String(sp.stand[i])))));
    zur.disabled = !sp.verlauf.length;
    if (sp.mitte) {
      dran.replaceChildren(dranKarte('Würfle mit dem echten Würfel.'));
      if (!knoepfe.children.length) knoepfe.replaceChildren(knopf('Sechs! Päckli nehmen', einmal(() => wirf(true), 450), 'rot riesig'), knopf('Keine Sechs, weiter', einmal(() => wirf(false), 300), 'gruen riesig'));
    } else {
      dran.replaceChildren(h('div', { className: 'ergebnis gut', role: 'status' }, h('h2', {}, 'Alle Päckli sind verteilt!'), absatz('Jetzt ist Schluss mit nett. Mischt die normalen Spielkarten. Die Finalkarten bleiben in ihrer Reihenfolge.')));
      knoepfe.replaceChildren(knopf('Phase 2 starten', wechsel, 'rot riesig'));
    }
  };
  const wirf = (sechs) => {
    const wer = sp.amZug, letztes = haufen.lastElementChild;
    if (!wurf(sechs)) return;
    if (sechs && anim() && letztes?.animate) {
      const el = spieler.children[wer], a = letztes.getBoundingClientRect(), z = el.getBoundingClientRect(), f = letztes.cloneNode(true);
      f.className = 'flieger'; f.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`;
      document.body.append(f);
      const weg = s.frei(() => f.remove()), dx = z.left + z.width / 2 - a.left - a.width / 2, dy = z.top + z.height / 2 - a.top - a.height / 2;
      f.animate([{ transform: 'none' }, { transform: `translate(${dx / 2}px,${dy / 2 - 60}px) rotate(-14deg) scale(1.3)` }, { transform: `translate(${dx}px,${dy}px) scale(.5)`, opacity: 0.6 }], { duration: 480, easing: 'ease-in-out' }).onfinish = weg;
    }
    effekt(sechs ? 'paeckli' : 'tipp'); male();
    if (!sp.mitte) scrollTo({ top: 0, behavior: anim() ? 'smooth' : 'auto' });
  };
  const wechsel = einmal(() => {
    if (sp.mitte) return;
    sp.phase = 2; sp.verlauf = []; sp.karten = 0; sichern();
    uebergang(s, 'Kei Hämmige!', `Phase 2 beginnt mit ${daten.namen[sp.amZug]}. Zieht reihum im Uhrzeigersinn je eine Karte.`, nochmal);
  });
  male();
  b.append(oben, h('div', { className: 'brett' }, h('div', { className: 'spalte' }, dran, knoepfe), h('div', { className: 'spalte' }, h('div', { className: 'mitte-tisch' }, haufen, zahl), spieler, absatz('Reihenfolge falsch? Tippe die Person an, die dran ist.', 'klein mitte'), zur, knopf('Namen oder Anzahl ändern', () => gehe('namen'), 'leise klein'))));
}

// ==== Phase 2 ====
function tisch(s, b, titel) {
  titel('Kei Hämmige');
  const sp = daten.spiel, voll = sp.karten >= karten();
  const zurueck = knopf('Letzten Zug zurücknehmen', einmal(() => { if (sp.karten < 1) return; sp.karten--; sp.amZug = (sp.amZug - 1 + daten.namen.length) % daten.namen.length; sichern(); effekt('zurueck'); nochmal(); }), 'leise klein');
  zurueck.disabled = sp.karten < 1;
  const weiter = einmal(() => {
    if (sp.karten >= karten()) return;
    sp.karten++; sp.amZug = links(sp.amZug); sichern(); effekt(sp.karten === karten() ? 'phase' : 'karte'); nochmal();
  });
  b.append(fortschritt(voll ? `Alle ${karten()} Aufgaben gespielt` : `Aufgabe ${sp.karten + 1} von ${karten()}`, sp.karten, karten()), h('div', { className: 'brett' },
    h('div', { className: 'spalte' }, voll
      ? [h('div', { className: 'ergebnis gut', role: 'status' }, h('h2', {}, `Alle ${karten()} Karten gespielt!`), absatz('Haltet eure Päckli fest. Jetzt kommen die fünf Finalkarten.')), knopf('Das grosse Finale starten', () => finaleStarten(s), 'rot riesig')]
      : [dranKarte('Zieh eine Karte, lies sie laut vor und führ sie aus.'), knopf('Aufgabe erledigt', weiter, 'gruen riesig'), absatz('Nicht ausführbar? Dann überspringen und trotzdem hier abschliessen.', 'klein mitte'), hilfen()], zurueck),
    h('div', { className: 'spalte' }, standTafel(), !voll && knopf('Finale vorzeitig starten', () => finaleStarten(s), 'leise klein'), knopf('Namen ändern', () => gehe('namen'), 'leise klein'))));
}

async function finaleStarten(s) {
  const sp = daten.spiel;
  if (!sp || sp.phase !== 2) return;
  const offen = karten() - sp.karten;
  if (offen > 0 && !(await frage({ titel: 'Finale jetzt schon starten?', text: `Es ${offen === 1 ? 'ist noch 1 Aufgabenkarte' : `sind noch ${offen} Aufgabenkarten`} offen. Diese werden dann nicht mehr gespielt.`, ja: 'Finale starten', nein: 'Weiterspielen', gefahr: true }))) return;
  if (s.tot) return;
  sp.phase = 3; sp.finale = 0; sichern();
  uebergang(s, 'Das grosse Finale', 'Nur noch fünf Karten. Legt die Finalkarten in die Mitte, nicht mischen: Sie kommen der Reihe nach.', () => gehe('start'), { ton: 'finale', art: 'nacht', knopfText: 'Finale eröffnen' });
}

// ==== Phase 3 ====
function finale(s, b, titel) {
  titel('Das grosse Finale');
  const sp = daten.spiel, fertig = sp.finale >= FINALKARTEN;
  const zurueck = knopf('Letzte Finalkarte zurücknehmen', einmal(() => { if (sp.finale < 1) return; sp.finale--; sp.amZug = (sp.amZug - 1 + daten.namen.length) % daten.namen.length; sichern(); effekt('zurueck'); nochmal(); }), 'leise klein');
  zurueck.disabled = sp.finale < 1;
  const weiter = einmal(() => { if (sp.finale >= FINALKARTEN) return; sp.finale++; sp.amZug = links(sp.amZug); sichern(); effekt('finale'); nochmal(); });
  const nummer = karten() + 2 + sp.finale; // Startkarte 1, dann Spielkarten, dann Finale in fester Reihenfolge
  const karte = h('div', { className: 'finalkarte dran-finale' }, h('div', { className: 'schritte', 'aria-hidden': 'true' }, Array.from({ length: FINALKARTEN }, (_, i) => h('span', { className: i < sp.finale + 1 ? 'voll' : '', svg: bild.stern }))),
    absatz(`Finale ${sp.finale + 1} von ${FINALKARTEN}`), h('h2', {}, daten.namen[sp.amZug]), absatz(`Nimm Karte ${nummer}, lies sie laut vor und führ sie aus.`), h('p', { className: 'klein' }, `Danach: ${sp.finale + 1 < FINALKARTEN ? daten.namen[links(sp.amZug)] : 'Päckli-Garantie'}`));
  karte.dataset.lies = `Finale ${sp.finale + 1} von ${FINALKARTEN}. ${daten.namen[sp.amZug]} ist am Zug. Nimm Karte ${nummer}, lies sie laut vor und führ sie aus.`;
  b.append(fortschritt(fertig ? 'Alle 5 Finalkarten gespielt' : `Finale ${sp.finale + 1} von ${FINALKARTEN}`, sp.finale, FINALKARTEN), h('div', { className: 'brett' },
    h('div', { className: 'spalte' }, fertig
      ? [h('div', { className: 'ergebnis gut', role: 'status' }, h('h2', {}, 'Das Finale ist gespielt!'), absatz('Noch nicht auspacken! Zuerst sorgt die Päckli-Garantie dafür, dass niemand leer ausgeht.')), knopf('Zur Päckli-Garantie', einmal(() => { sp.phase = 4; sp.geprueft = false; sichern(); effekt('phase'); nochmal(); }), 'rot riesig')]
      : [karte, knopf(`Finalkarte ${sp.finale + 1} erledigt`, weiter, 'gold riesig'), hilfen(), knopf('Chloé entscheidet (Karte 62)', () => gehe('chloe'), 'leise', bild.symbole.chloe)], zurueck),
    h('div', { className: 'spalte' }, standTafel())));
}

// ==== Päckli-Garantie ====
function garantieAnsicht(s, b, titel) {
  titel('Päckli-Garantie');
  const sp = daten.spiel, wort = (n) => (n === 1 ? 'ein Päckli' : `${n === 2 ? 'zwei' : n} Päckli`);
  if (!sp.geprueft) {
    const k = korrekturListe();
    b.append(h('div', { className: 'ergebnis neutral' }, h('h2', {}, 'Zuerst nachzählen'), absatz('Zählt die Päckli, die wirklich vor euch liegen, und passt die Zahlen an.')),
      h('section', { className: 'block' }, k.e), h('div', { className: 'stapel' }, knopf('Stand stimmt', einmal(async () => {
        if (!(await korrekturUebernehmen(k.neu)) || s.tot) return;
        if (!sp.gesamt) { meldung('Tragt zuerst ein, wer wie viele Päckli hat.', 'fehler'); return; }
        sp.geprueft = true; sp.verlauf = []; sichern(); effekt('gut'); nochmal();
      }), 'gruen riesig'), knopf('Zurück zu den Finalkarten', () => { sp.phase = 3; sichern(); nochmal(); }, 'leise klein')));
    return;
  }
  const g = garantie(), teile = [];
  if (!g.reicht) {
    teile.push(mitLies(`Es reicht nicht für alle. Darum gilt: ${g.fuerAlle ? 'Alle erhalten mindestens ein Päckli.' : 'Möglichst viele erhalten eines, ein paar gehen leider leer aus.'}`, h('div', { className: 'ergebnis schlecht' }, h('h2', {}, 'Es reicht nicht für alle'),
      absatz(g.fuerAlle ? `Für ${wort(g.wunsch)} pro Person bräuchte es ${sp.stand.length * g.wunsch}, ihr habt ${g.summe}. Darum gilt: Alle erhalten mindestens ${wort(g.ziel)}.` : `Ihr habt ${g.summe} Päckli für ${sp.stand.length} Personen. Darum gilt: Möglichst viele erhalten eines, ein paar gehen leider leer aus.`))));
  }
  if (g.empfaenger !== null) {
    const e = g.empfaenger, wahlNoetig = g.geber.length > 1;
    let geber = wahlNoetig ? null : g.geber[0];
    const satz = h('p', { className: 'fett' });
    const ok = knopf('Übergabe bestätigen', einmal(() => { if (geber === null || !uebertrage(geber, e, 1)) return; effekt('paeckli'); nochmal(); }), 'rot riesig');
    const male = () => { ok.disabled = geber === null; satz.textContent = geber === null ? `Gleichstand mit je ${sp.stand[g.geber[0]]} Päckli. ${daten.namen[e]} wählt, bei wem.` : `${daten.namen[e]} sucht sich bei ${daten.namen[geber]} ein Päckli aus.`; auswahl.querySelectorAll('button').forEach((x, i) => x.classList.toggle('gewaehlt', g.geber[i] === geber)); };
    const auswahl = h('div', { className: 'spieler' }, wahlNoetig ? g.geber.map((i) => h('button', { type: 'button', className: 'spielerknopf', klick: () => { geber = i; effekt('tipp'); male(); } }, h('span', { className: 'n' }, daten.namen[i]), h('span', { className: 'z' }, h('span', { svg: bild.paeckli(i) }), String(sp.stand[i])))) : []);
    const karte = h('div', { className: 'finalkarte' }, h('h2', {}, daten.namen[e]), absatz(`hat ${sp.stand[e] === 0 ? 'kein Päckli' : wort(sp.stand[e])}, garantiert ${g.ziel === 1 ? 'ist' : 'sind'} ${wort(g.ziel)}.`), satz);
    karte.dataset.lies = `${daten.namen[e]} hat ${sp.stand[e] === 0 ? 'kein Päckli' : wort(sp.stand[e])}. ${wahlNoetig ? 'Am meisten haben mehrere gleich viele. Wähle, bei wem du dir eines aussuchst.' : `Such dir eines aus bei ${daten.namen[geber]}.`}`;
    male();
    teile.push(karte, wahlNoetig ? auswahl : null, h('div', { className: 'stapel' }, ok));
  } else {
    teile.push(h('div', { className: 'ergebnis gut', role: 'status' }, h('h2', {}, g.offen.length ? 'Mehr geht nicht' : 'Garantie erfüllt!'), absatz(g.offen.length ? `Ohne Päckli bleiben: ${g.offen.map((i) => daten.namen[i]).join(', ')}. Vielleicht teilt ja jemand freiwillig?` : `Alle haben mindestens ${wort(g.ziel)}. Die übrigen bleiben, wo sie sind.`)),
      h('div', { className: 'stapel' }, knopf('Zur Bescherung', einmal(() => { sp.phase = 5; sichern(); nochmal(); }), 'rot riesig')));
  }
  b.append(...[...teile, h('section', { className: 'block' }, h('h2', {}, g.offen.length ? `Noch unter ${wort(g.ziel)}: ${g.offen.length}` : 'Schlussstand'), standListe(g)),
    h('div', { className: 'stapel' }, sp.verlauf.length > 0 && knopf('Letzte Übergabe zurücknehmen', einmal(() => { rueckgaengig(); effekt('zurueck'); nochmal(); }), 'leise klein'), knopf('Nochmals nachzählen', () => { sp.geprueft = false; sichern(); nochmal(); }, 'leise klein'))].filter(Boolean));
}
const standListe = (g) => h('div', { className: 'spieler stand' }, daten.namen.map((n, i) => h('div', { className: `spielerknopf ${g?.offen.includes(i) ? 'leer' : ''}` }, h('span', { className: 'n' }, n, plakette(i)), h('span', { className: 'z' }, h('span', { svg: bild.paeckli(i) }), String(daten.spiel.stand[i])))));

// ==== Abschluss ====
function abschluss(s, b, titel) {
  titel('Bescherung');
  const feiern = () => { const r = s.runde(); effekt('fanfare'); konfetti(r, 4200); if (anim()) r.timeout(() => konfetti(r, 3600), 1900); };
  b.append(h('div', { className: `bescherung ${anim() ? 'an' : ''}`, 'aria-hidden': 'true' }, h('span', { svg: bild.paeckli(1) }), h('span', { svg: bild.paeckli(0) }), h('span', { svg: bild.paeckli(2) })),
    h('div', { className: 'ergebnis gut' }, h('h2', {}, 'Frohi Wiehnachte!'), absatz('Das Spiel ist aus. Was vor dir liegt, gehört dir. Jetzt wird gemeinsam ausgepackt!')),
    h('section', { className: 'block' }, h('h2', {}, 'Schlussstand'), standListe()),
    h('div', { className: 'stapel' }, knopf('Nochmals feiern', feiern, 'gold'), knopf('Zurück zur Garantie', () => { daten.spiel.phase = 4; sichern(); nochmal(); }, 'leise klein'), knopf('Spiel beenden', async () => {
      if (!(await frage({ titel: 'Spiel beenden?', text: 'Der Spielstand wird gelöscht. Namen und Einstellungen bleiben erhalten.', ja: 'Beenden', gefahr: true }))) return;
      daten.spiel = null; sichern(); gehe('heim');
    }, 'leise')));
  feiern();
}

// ==== Direktlink zum Finale ====
export function finaleLink(s, b, titel) {
  const sp = daten.spiel;
  if (sp && sp.phase >= 3) { brett(s, b, titel); return; }
  titel('Das grosse Finale');
  const bildchen = figur(bild.symbole.finale, 'gross');
  if (!sp) {
    b.append(bildchen, h('div', { className: 'anleitung' }, absatz('Hier läuft kein Spiel. Du kannst das Finale trotzdem starten: Vor der Päckli-Garantie tragt ihr ein, wer wie viele Päckli hat.')),
      h('div', { className: 'stapel' }, knopf('Finale hier starten', () => { neuesSpiel(); Object.assign(daten.spiel, { phase: 3, mitte: 0, gesamt: 0, karten: karten() }); sichern(); effekt('finale'); gehe('start', { ersetzen: true }); }, 'rot riesig'), knopf('Namen prüfen', () => gehe('namen'), 'leise')));
  } else if (sp.phase === 1) {
    b.append(bildchen, h('div', { className: 'ergebnis neutral' }, h('h2', {}, 'Noch nicht ganz'), absatz(`In der Tischmitte liegen noch ${sp.mitte} Päckli. Zuerst kommt die Päcklijagd, dann Phase 2, dann das Finale.`)), h('div', { className: 'stapel' }, knopf('Zurück zum Spiel', () => gehe('start'), 'gruen')));
  } else {
    b.append(bildchen, h('div', { className: 'anleitung' }, absatz(sp.karten >= karten() ? `Alle ${karten()} Aufgaben sind gespielt. Bereit für die fünf Finalkarten?` : `Gespielt sind ${sp.karten} von ${karten()} Aufgaben. Eigentlich kommt das Finale erst danach.`)),
      h('div', { className: 'stapel' }, knopf('Finale starten', () => finaleStarten(s), 'rot riesig'), knopf('Zurück zum Spiel', () => gehe('start'), 'gruen')));
  }
}
