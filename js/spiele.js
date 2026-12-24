// Die zehn Minispiele. Jedes erhält einen Bereich (s) und eine Bühne (b).
import { daten, sichern, zufall, zufallZwischen, waehle, mische, zieheNeu } from './speicher.js';
import { effekt, entsperren, ladeKlang, spieleKlang, alleToeneStoppen } from './audio.js';
import { mitLies, h, knopf, absatz, figur, gehe, meldung, personWahl, amZug, konfetti, bild } from './kern.js';
import { verfolgt, extrem, links, rechts, geschuetzte } from './paeckli.js';
import { uebergabe, kreisBuchung } from './tafel.js';
import { SPIELE, DUELLE, RAD, TUEREN, TUER_ART, PANTOMIME, GERAEUSCHE } from './inhalte.js';

const anim = () => daten.einst.animation;
const laeuftSpiel = () => Boolean(daten.spiel);
const vorhang = (b, ...k) => { b.replaceChildren(...k.flat().filter(Boolean)); scrollTo(0, 0); };

function weiter(nochmals, text = 'Nochmals spielen') {
  return h('div', { className: 'stapel' },
    knopf(text, nochmals, 'gruen'),
    laeuftSpiel() ? knopf('Zurück zum Spiel', () => gehe('start'), 'leise') : knopf('Alle Minispiele', () => gehe('minispiele'), 'leise'));
}
function ergebnis(art, titel, ...rest) {
  return h('div', { className: `ergebnis ${art}`, role: 'status' }, h('h2', {}, titel), ...rest);
}
function intro(b, spiel, text, start, startText, ...extra) {
  vorhang(b, figur(bild.symbole[spiel], 'gross'), h('div', { className: 'anleitung' }, h('h2', {}, 'Spielregeln'), text.map((t) => absatz(t))), extra,
    h('div', { className: 'stapel' }, knopf(startText, start, 'rot riesig')));
}
// Beim Sperren oder App-Wechsel: Runde sauber abbrechen statt im Hintergrund weiterlaufen
function unterbrechbar(r, neu) {
  r.beiUnterbruch = () => { r.ende(); alleToeneStoppen(); neu(); meldung('Die Runde wurde unterbrochen. Startet sie einfach neu.'); };
}

// ---- Gemeinsames für Duelle ----
let duell = { a: 0, b: 1 };
function duellVorbereiten() {
  const n = daten.namen.length;
  duell = { a: amZug(), b: (amZug() + 1) % n };
}
function duellWahl() {
  return h('div', { className: 'gegner' },
    personWahl('Person 1', duell.a, (v) => { duell.a = v; }), h('span', { className: 'gegen' }, 'gegen'),
    personWahl('Person 2', duell.b, (v) => { duell.b = v; }));
}
function duellOk() {
  if (duell.a === duell.b) { meldung('Wählt zwei verschiedene Personen.', 'fehler'); return false; }
  return true;
}
const N = (seite) => daten.namen[duell[seite]];

function duellSieg(bereich, sieger, nochmals, ...details) {
  const verlierer = sieger === 'a' ? 'b' : 'a';
  effekt('gut'); konfetti(bereich);
  return [mitLies(`${N(sieger)} gewinnt! Das Päckli kommt von ${N(verlierer)}.`, ergebnis('gut', `${N(sieger)} gewinnt!`, ...details,
    absatz(`${N(sieger)} darf ein Päckli von ${N(verlierer)} nehmen. Hat ${N(verlierer)} keines, bleibt es beim Ruhm.`))),
    uebergabe({ von: duell[verlierer], an: duell[sieger] }), weiter(nochmals, 'Neues Duell')].filter(Boolean);
}

// ==== Glücksrad ====
function rad(s, b) {
  const felder = [...RAD, ...RAD], n = felder.length, w = 360 / n;
  let winkel = zufall(360), dreht = false;
  const scheibe = h('div', { className: 'rad-scheibe', svg: bild.rad(felder) });
  const setze = () => { scheibe.style.transform = `rotate(${winkel}deg)`; };
  setze();
  const zeiger = h('div', { className: 'rad-zeiger' });
  const unten = h('div', { className: 'stapel' });
  const los = async () => {
    if (dreht) return;
    dreht = true; entsperren();
    const r = s.runde(); unterbrechbar(r, () => { dreht = false; start(); });
    unten.replaceChildren(absatz('Das Rad dreht …', 'mitte'));
    const von = winkel, weg = 360 * (anim() ? 4 + zufall(3) : 0) + zufallZwischen(0, 360), dauer = anim() ? 5200 : 500;
    // nie genau auf der Trennlinie stehen bleiben
    let ziel = von + weg; const lage = (((ziel + w / 2) % w) + w) % w;
    if (lage < 2) ziel += 2.5; if (lage > w - 2) ziel -= 2.5;
    let t0 = null, feld = Math.floor((von + w / 2) / w);
    r.bilder((t) => {
      t0 ??= t; const p = Math.min(1, (t - t0) / dauer);
      winkel = von + (ziel - von) * (1 - Math.pow(1 - p, 3.2)); setze();
      const f = Math.floor((winkel + w / 2) / w);
      if (f !== feld) { feld = f; effekt('klack'); if (anim()) { zeiger.classList.remove('schlag'); void zeiger.offsetWidth; zeiger.classList.add('schlag'); } }
      if (p < 1) return true;
      winkel = ((ziel % 360) + 360) % 360; setze();
      const treffer = felder[Math.round((((360 - winkel) % 360) + 360) % 360 / w) % n];
      dreht = false; r.beiUnterbruch = null; zeige(r, treffer);
      return false;
    });
  };
  const zeige = (r, e) => {
    effekt(e.ton);
    if (e.ton === 'gut') konfetti(r, 2000);
    const extra = h('div', { className: 'stapel' });
    if (e.id === 'tausch') {
      const andere = daten.namen.map((_, i) => i).filter((i) => i !== amZug());
      const k = knopf('Person auslosen', () => {
        const p = waehle(andere); effekt('gut');
        extra.replaceChildren(h('p', { className: 'gross-name', role: 'status' }, daten.namen[p]));
      }, 'gold');
      extra.append(...[!laeuftSpiel() && personWahl('Wer hat gedreht?', amZug(), (v) => { andere.splice(0, andere.length, ...daten.namen.map((_, i) => i).filter((i) => i !== v)); }), k].filter(Boolean));
    }
    if (e.id === 'duell') {
      extra.append(h('div', { className: 'zweier' }, DUELLE.map((d) => knopf(SPIELE[d].name, () => gehe(d), 'leise klein', bild.symbole[d]))));
    }
    const hin = ['links', 'zwei', 'tausch'].includes(e.id) ? absatz('Kein Päckli zum Hergeben? Dann passiert nichts.', 'klein') : null;
    const buch = e.id === 'klauen' ? uebergabe({ an: amZug() }) : e.id === 'links' ? uebergabe({ von: amZug(), an: links(amZug()), titel: 'Nach links weitergeben' }) : null;
    unten.replaceChildren(...[ergebnis(e.ton, e.titel, absatz(e.text), extra, hin), buch, weiter(() => los(), 'Nochmals drehen')].filter(Boolean));
    unten.scrollIntoView({ behavior: anim() ? 'smooth' : 'auto', block: 'nearest' });
  };
  const start = () => unten.replaceChildren(knopf('Rad drehen', los, 'rot riesig'));
  vorhang(b, h('div', { className: 'rad' }, scheibe, zeiger), unten);
  start();
}

// ==== Mystery-Türen ====
function tuerBuchung(art) {
  if (!art || !verfolgt()) return null;
  const ich = amZug(), [was, wer] = art.split('-'), x = extrem();
  if (was === 'kreis') return kreisBuchung(wer);
  const fest = wer === 'links' ? links(ich) : wer === 'rechts' ? rechts(ich) : null;
  if (was === 'nimm') return uebergabe({ an: ich, von: fest });
  return uebergabe({ von: ich, an: fest, vorschlagAn: wer === 'wenigste' ? x.wenigste.find((i) => i !== ich) ?? links(ich) : links(ich) });
}
function mystery(s, b) {
  const neu = () => {
    const r = s.runde();
    const arten = mische(['gut', 'schlecht', 'neutral']);
    const inhalt = arten.map((a) => { const t = waehle(TUEREN[a]); return { art: a, text: [].concat(t)[0], buch: Array.isArray(t) ? t[1] : '' }; });
    let gewaehlt = false;
    const unten = h('div', { className: 'stapel' }, absatz('Wähle eine Tür. Was dahinter ist, wird jede Runde neu gemischt.', 'mitte'));
    const tueren = inhalt.map((x, i) => {
      const t = h('button', {
        type: 'button', className: 'tuer', 'aria-label': `Tür ${i + 1}`, klick: () => {
          if (gewaehlt) return;
          gewaehlt = true; effekt('tuer');
          tueren.forEach((y, j) => { y.disabled = true; if (j !== i) y.classList.add('blass'); });
          t.classList.add('offen', 'gewaehlt');
          unten.replaceChildren(absatz('Die Tür geht auf …', 'mitte'));
          r.timeout(() => {
            effekt(x.art === 'gut' ? 'gut' : x.art); if (x.art === 'gut') konfetti(r);
            unten.replaceChildren(ergebnis(x.art, TUER_ART[x.art], absatz(x.text), x.art === 'gut' ? null : absatz('Kein Päckli zum Hergeben? Dann passiert nichts.', 'klein')), ...[tuerBuchung(x.buch)].filter(Boolean), weiter(neu, 'Türen neu mischen'));
            tueren.forEach((y) => y.classList.add('offen'));
          }, anim() ? 1000 : 150);
        },
      },
      h('span', { className: `tuer-innen ${x.art}` }, h('span', { svg: { gut: bild.stern, schlecht: bild.symbole.bombe, neutral: bild.flocke }[x.art] }), h('small', {}, TUER_ART[x.art])),
      h('span', { className: 'tuer-blatt', svg: bild.tuerblatt(i) }));
      return t;
    });
    vorhang(b, h('div', { className: 'tueren' }, tueren), unten);
  };
  neu();
}

// ---- Runder Countdown ----
function uhr() {
  const U = 2 * Math.PI * 54;
  const e = h('div', { className: 'uhr', svg: `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" class="uhr-grund"/><circle cx="60" cy="60" r="54" class="uhr-lauf" stroke-dasharray="${U}" transform="rotate(-90 60 60)"/></svg>` });
  const zahl = h('strong', { role: 'timer' }, '30'), lauf = e.querySelector('.uhr-lauf');
  e.append(zahl);
  return { e, zeige(sek) { zahl.textContent = sek; e.classList.toggle('knapp', sek <= 5); }, anteil(p) { lauf.style.strokeDashoffset = U * (1 - p); } };
}
function alleGebraucht(b, art, text, neu) {
  vorhang(b, figur(bild.symbole[art], 'gross'), ergebnis('neutral', 'Alles schon gespielt', absatz(text)),
    h('div', { className: 'stapel' }, knopf('Von vorne beginnen', () => { daten.benutzt[art] = []; sichern(); neu(); }, 'gruen'), knopf('Alle Minispiele', () => gehe('minispiele'), 'leise')));
}

// ==== Pantomime ====
function pantomime(s, b) {
  let person = amZug();
  const start = () => {
    s.runde();
    intro(b, 'pantomime', ['Nur wer darstellt, sieht den Begriff. Nach drei Sekunden Vorbereitung laufen 30 Sekunden.', 'Sprechen und Geräusche sind verboten!',
      'Erraten: Wer dargestellt und wer zuerst richtig geraten hat, darf je ein Päckli klauen. Nicht erraten: Es passiert nichts.'],
    verdeckt, 'Begriff ansehen', personWahl('Wer stellt dar?', person, (v) => { person = v; }));
  };
  const verdeckt = () => {
    const r = s.runde();
    vorhang(b, figur(bild.symbole.pantomime, 'gross'), h('h2', { className: 'mitte' }, `Nur für ${daten.namen[person]}`),
      absatz('Alle anderen schauen kurz weg.', 'mitte'),
      h('div', { className: 'stapel' }, knopf('Ich bin allein, zeig den Begriff', () => {
        const i = zieheNeu('pantomime', PANTOMIME.map((_, k) => k));
        if (i === null) alleGebraucht(b, 'pantomime', 'In diesem Spiel kamen alle Begriffe bereits vor.', start); else begriff(PANTOMIME[i]);
      }, 'rot')));
    r.beiUnterbruch = null;
  };
  const begriff = (wort) => {
    const r = s.runde(); unterbrechbar(r, start);
    vorhang(b, absatz('Dein Begriff', 'mitte'), h('div', { className: 'geheim' }, wort), absatz('Merken, Gerät hinlegen, loslegen.', 'mitte'),
      h('div', { className: 'stapel' }, knopf('Verstecken und starten', () => vorlauf(wort), 'rot riesig')));
  };
  const vorlauf = (wort) => {
    const r = s.runde(); unterbrechbar(r, start); entsperren();
    const z = h('div', { className: 'vorlauf', role: 'timer' }, '3');
    vorhang(b, absatz(`${daten.namen[person]}, mach dich bereit!`, 'mitte gross-text'), z);
    r.countdown({ ms: 3000, sekunde: (n) => { z.textContent = n; z.classList.remove('puls'); void z.offsetWidth; z.classList.add('puls'); effekt('piep'); }, fertig: () => spielen(wort) });
  };
  const spielen = (wort) => {
    const r = s.runde(); unterbrechbar(r, start); effekt('los');
    const u = uhr();
    const hinweis = absatz('Los! Sprechen und Geräusche sind verboten.', 'mitte gross-text');
    vorhang(b, hinweis, u.e, h('div', { className: 'zweier' }, knopf('Erraten', () => fertig(wort, true), 'gruen riesig'), knopf('Nicht erraten', () => fertig(wort, false), 'rot riesig')));
    r.countdown({
      ms: 30000, sekunde: (n) => { u.zeige(n); if (n <= 5) effekt('piep'); }, fortschritt: (p) => u.anteil(p),
      fertig: () => { u.zeige(0); r.beiUnterbruch = null; effekt('schluss'); hinweis.textContent = 'Die Zeit ist um! Wurde der Begriff erraten?'; },
    });
  };
  const fertig = (wort, ja) => {
    const r = s.runde(); effekt(ja ? 'gut' : 'neutral'); if (ja) konfetti(r);
    vorhang(b, figur(bild.symbole.pantomime, 'gross'), ja
      ? mitLies(`Erraten! Es war: ${wort}. ${daten.namen[person]} und die Person, die es erraten hat, dürfen je ein Päckli klauen.`, ergebnis('gut', 'Erraten!', absatz(`Es war: ${wort}`, 'fett'), absatz(`${daten.namen[person]} und die Person, die es erraten hat, dürfen je ein Päckli von einer anderen Person klauen.`)))
      : ergebnis('neutral', 'Nicht erraten', absatz(`Es wäre gewesen: ${wort}`, 'fett'), absatz('Es passiert nichts. Alle Päckli bleiben, wo sie sind.')),
    ja && uebergabe({ an: person, titel: `Päckli für ${daten.namen[person]}` }), ja && uebergabe({ titel: 'Päckli für die Person, die es erraten hat', vorschlagAn: links(person) }), weiter(start));
  };
  start();
}

// ==== Geräuscheraten ====
function geraeusch(s, b) {
  const start = () => {
    s.runde();
    intro(b, 'geraeusch', ['Alle hören zu und rufen die Lösung laut heraus. Ihr habt 30 Sekunden und dürft das Geräusch mehrmals abspielen.',
      'Wer zuerst richtig rät, darf ein Päckli klauen. Errät es niemand, passiert nichts.'], spielen, 'Geräusch abspielen');
  };
  const spielen = async () => {
    const r = s.runde();
    const id = zieheNeu('geraeusch', Object.keys(GERAEUSCHE));
    if (id === null) { alleGebraucht(b, 'geraeusch', 'In diesem Spiel kamen alle Geräusche bereits vor.', start); return; }
    const zurueckgeben = () => { daten.benutzt.geraeusch = daten.benutzt.geraeusch.filter((x) => x !== id); sichern(); };
    vorhang(b, figur(bild.symbole.geraeusch, 'gross'), absatz('Geräusch wird geladen …', 'mitte'));
    let klang;
    try {
      const an = await entsperren();
      klang = await ladeKlang(id);
      if (r.tot) { zurueckgeben(); return; }
      if (!an) throw new Error('Der Ton ist noch gesperrt. Tippe nochmals auf «Erneut versuchen».');
    } catch (e) {
      zurueckgeben();
      if (r.tot) return;
      vorhang(b, figur(bild.symbole.geraeusch, 'gross'), ergebnis('schlecht', 'Kein Ton', absatz(e.message)), h('div', { className: 'stapel' }, knopf('Erneut versuchen', spielen, 'rot'), knopf('Alle Minispiele', () => gehe('minispiele'), 'leise')));
      return;
    }
    unterbrechbar(r, start);
    const u = uhr(), hinweis = absatz('Was hört ihr?', 'mitte gross-text');
    let laufend = null;
    const spiele = () => { laufend?.stop(); laufend = spieleKlang(klang); };
    const nochmal = knopf('Nochmals abspielen', spiele, 'gold', bild.tonAn);
    vorhang(b, hinweis, u.e, h('div', { className: 'stapel' }, nochmal, knopf('Lösung anzeigen', () => loesung(id, klang), 'rot')));
    if (daten.einst.laut === 0) meldung('Die Lautstärke steht auf null. Du kannst sie oben rechts einschalten.', 'fehler');
    spiele();
    r.countdown({
      ms: 30000, sekunde: (n) => { u.zeige(n); if (n <= 5) effekt('piep'); }, fortschritt: (p) => u.anteil(p),
      fertig: () => { u.zeige(0); laufend?.stop(); r.beiUnterbruch = null; effekt('schluss'); hinweis.textContent = 'Die Zeit ist um! Ab jetzt zählt kein Tipp mehr.'; },
    });
  };
  const loesung = (id, klang) => {
    s.runde(); effekt('neutral');
    let l = null;
    vorhang(b, figur(bild.symbole.geraeusch, 'gross'), ergebnis('gut', GERAEUSCHE[id], absatz('Wer das zuerst richtig gesagt hat, darf ein Päckli von einer anderen Person klauen. Lag niemand richtig, passiert nichts.')), uebergabe({ titel: 'Hat es jemand erraten?', vorschlagAn: amZug() }),
      h('div', { className: 'stapel' }, knopf('Nochmals anhören', () => { l?.stop(); l = spieleKlang(klang); }, 'gold', bild.tonAn)), weiter(start, 'Nächstes Geräusch'));
  };
  start();
}

// ==== Reaktionsduell ====
function reaktion(s, b) {
  duellVorbereiten();
  let zeiten;
  const start = () => {
    s.runde();
    intro(b, 'reaktion', ['Ihr spielt nacheinander. Sobald das Feld grün wird, so schnell wie möglich darauf tippen.',
      'Zu früh getippt ist ein Fehlstart. Beim zweiten Fehlstart ist der Versuch verloren.'], () => { if (duellOk()) { zeiten = {}; bereit('a', 0); } }, 'Duell starten', duellWahl());
  };
  const bereit = (wer, fehl) => {
    s.runde();
    vorhang(b, figur(bild.symbole.reaktion, 'gross'), h('h2', { className: 'mitte' }, `${N(wer)} ist dran`),
      absatz(fehl ? 'Fehlstart! Du hast noch einen Versuch.' : 'Finger bereit? Das Signal kommt nach ein paar Sekunden.', 'mitte'),
      h('div', { className: 'stapel' }, knopf('Ich bin bereit', () => messen(wer, fehl), 'rot riesig')));
  };
  const messen = (wer, fehl) => {
    const r = s.runde(); unterbrechbar(r, start); entsperren();
    let t0 = null, vorbei = false;
    const text = h('strong', {}, 'Warten …');
    const feld = h('button', { type: 'button', className: 'reaktionsfeld' }, text);
    const tipp = (e) => {
      if (vorbei) return;
      e.preventDefault(); vorbei = true;
      if (t0 === null) {
        r.ende();
        if (fehl) { zeiten[wer] = Infinity; danach(wer); } else bereit(wer, 1);
        effekt('schlecht');
        return;
      }
      const jetzt = performance.now(), z = e.timeStamp > t0 && e.timeStamp <= jetzt ? e.timeStamp : jetzt;
      zeiten[wer] = Math.max(1, Math.round(z - t0)); r.ende(); danach(wer);
    };
    feld.addEventListener('pointerdown', tipp);
    feld.addEventListener('keydown', (e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) tipp(e); });
    vorhang(b, feld); feld.focus({ preventScroll: true });
    r.timeout(() => { feld.classList.add('los'); text.textContent = 'JETZT!'; effekt('los'); r.bilder(() => { if (!vorbei) t0 = performance.now(); return false; }); }, zufallZwischen(1500, 5500));
  };
  const ms = (x) => (x === Infinity ? '2 Fehlstarts' : `${x} ms`);
  const danach = (wer) => {
    const r = s.runde();
    if (wer === 'a') {
      if (zeiten.a !== Infinity) effekt('gut');
      vorhang(b, figur(bild.symbole.reaktion, 'gross'), mitLies(`${ms(zeiten.a)}. Gib das Gerät weiter an ${N('b')}.`, ergebnis('neutral', ms(zeiten.a), absatz(`Das war der Versuch von ${N('a')}. Gib das Gerät an ${N('b')} weiter.`))), h('div', { className: 'stapel' }, knopf(`Weiter zu ${N('b')}`, () => bereit('b', 0), 'rot')));
      return;
    }
    const tafel = h('div', { className: 'tafel' }, ['a', 'b'].map((x) => h('div', {}, h('span', {}, N(x)), h('strong', {}, ms(zeiten[x])))));
    if (zeiten.a === zeiten.b) {
      effekt('neutral');
      vorhang(b, tafel, ergebnis('neutral', 'Gleichstand!', absatz('Das Duell wird wiederholt.')), h('div', { className: 'stapel' }, knopf('Duell wiederholen', () => { zeiten = {}; bereit('a', 0); }, 'rot')));
      return;
    }
    vorhang(b, tafel, duellSieg(r, zeiten.a < zeiten.b ? 'a' : 'b', start));
  };
  start();
}

// ==== Päckli-Bombe ====
function bombe(s, b) {
  let von = daten.spiel ? extrem().meiste[0] : 0;
  const start = () => {
    s.runde();
    intro(b, 'bombe', ['Wählt ein Päckli aus, das zur Bombe wird, zum Beispiel von der Person mit den meisten. Es wandert im Uhrzeigersinn von Hand zu Hand.',
      'Wer es beim Knall in der Hand hält, darf es behalten. Wann es knallt, weiss niemand.'], los, 'Bombe scharf machen', verfolgt() && personWahl('Wem gehört das Päckli bisher?', von, (v) => { von = v; }));
  };
  const los = async () => {
    const r = s.runde(); unterbrechbar(r, start); entsperren();
    vorhang(b, h('div', { className: `figur bombe ${anim() ? 'an' : ''}`, svg: bild.symbole.bombe }), h('h2', { className: 'mitte' }, 'Weitergeben!'),
      absatz('Nicht werfen, nicht festhalten.', 'mitte'), h('div', { className: 'stapel' }, knopf('Abbrechen', start, 'leise')));
    let tick = false;
    effekt('tick');
    r.interval(() => { effekt(tick ? 'tick' : 'tack'); tick = !tick; }, 480);
    r.countdown({ ms: Math.round(zufallZwischen(8000, 25000)), fertig: knall });
  };
  const knall = () => {
    const r = s.runde(); effekt('boom'); konfetti(r);
    vorhang(b, h('div', { className: 'figur gross knall', svg: bild.explosion }), ergebnis('gut', 'Boom!', absatz('Wer das Päckli jetzt in der Hand hält, darf es behalten.')), uebergabe({ von, vorschlagAn: links(von), gleichErlaubt: true, titel: 'Wer hält das Päckli?' }), weiter(start, 'Neue Bombe'));
  };
  start();
}

// ==== Spieler-Roulette ====
function roulette(s, b) {
  const aus = new Set(daten.roulette.aus.filter((i) => i < daten.namen.length));
  let ohne = laeuftSpiel(), aktuell = amZug(), laeuft = false;
  const chips = daten.namen.map((n, i) => h('button', { type: 'button', className: 'chip', klick: () => {
    if (laeuft) return; effekt('tipp');
    if (aus.has(i)) aus.delete(i); else aus.add(i);
    daten.roulette.aus = [...aus]; sichern(); male();
  } }, n));
  const zaehlt = verfolgt(); let nurMit = zaehlt && daten.roulette.nurMit;
  const dabei = (i) => !aus.has(i) && !(ohne && i === aktuell) && !(nurMit && daten.spiel.stand[i] < 1);
  const male = () => chips.forEach((c, i) => { c.classList.toggle('aus', !dabei(i)); c.classList.remove('licht', 'sieg'); c.setAttribute('aria-pressed', String(dabei(i))); });
  const unten = h('div', { className: 'stapel' });
  const haken = h('input', { type: 'checkbox', checked: ohne, onchange: () => { ohne = haken.checked; male(); } });
  const mitHaken = h('input', { type: 'checkbox', checked: nurMit, onchange: () => { nurMit = daten.roulette.nurMit = mitHaken.checked; sichern(); male(); } });
  const optionen = h('fieldset', { className: 'optionen' }, personWahl('Wer ist am Zug?', aktuell, (v) => { aktuell = v; male(); }), h('label', { className: 'haken' }, haken, h('span', {}, 'Diese Person nicht auslosen')), zaehlt && h('label', { className: 'haken' }, mitHaken, h('span', {}, 'Nur Personen mit mindestens einem Päckli')));
  const los = () => {
    if (laeuft) return;
    const kandidaten = chips.map((_, i) => i).filter(dabei);
    if (!kandidaten.length) { meldung('Es ist niemand mehr zum Auslosen übrig. Tippe einen Namen an, um ihn wieder mitzunehmen.', 'fehler'); return; }
    const r = s.runde(); entsperren(); laeuft = true; optionen.disabled = true; male();
    unterbrechbar(r, () => { laeuft = false; optionen.disabled = false; male(); start(); });
    unten.replaceChildren(absatz('Wen trifft es?', 'mitte'));
    const ziel = zufall(kandidaten.length), k = kandidaten.length;
    const mind = anim() ? 26 : 0, schritte = mind + (((ziel - mind) % k) + k) % k;
    let j = 0;
    const schritt = () => {
      chips.forEach((c) => c.classList.remove('licht'));
      chips[kandidaten[j % k]].classList.add('licht'); effekt('klack');
      if (j === schritte) { r.timeout(() => fertig(r, kandidaten[ziel]), anim() ? 500 : 50); return; }
      j++; r.timeout(schritt, 55 + 330 * Math.pow(j / schritte, 3.2));
    };
    schritt();
  };
  const fertig = (r, i) => {
    laeuft = false; optionen.disabled = false; r.beiUnterbruch = null;
    chips[i].classList.replace('licht', 'sieg'); effekt('gut'); konfetti(r, 1800);
    unten.replaceChildren(ergebnis('gut', daten.namen[i], absatz('Das Los hat entschieden.')), weiter(los, 'Nochmals auslosen'));
  };
  const start = () => unten.replaceChildren(knopf('Auslosen', los, 'rot riesig'));
  vorhang(b, h('div', { className: 'chips' }, chips), absatz('Tippe Namen an, um sie aus- oder einzuschliessen.', 'klein mitte'), optionen, unten);
  male(); start();
}

// ==== Zahlen-Duell ====
function zahl(s, b) {
  duellVorbereiten();
  const start = () => {
    s.runde();
    intro(b, 'zahl', ['Die App denkt sich eine Zahl zwischen 1 und 100. Beide nennen ihren Tipp.', 'Wer näher dran liegt, gewinnt.'], () => { if (duellOk()) tippen(); }, 'Duell starten', duellWahl());
  };
  const tippen = () => {
    const r = s.runde(), geheim = 1 + zufall(100);
    const feld = (x) => h('input', { type: 'text', inputMode: 'numeric', pattern: '[0-9]*', maxLength: 3, autocomplete: 'off', id: `tipp-${x}`, className: 'zahlfeld' });
    const fa = feld('a'), fb = feld('b'), fehler = h('p', { className: 'fehlertext', role: 'alert' });
    const lies = (f) => (/^\d{1,3}$/.test(f.value.trim()) && +f.value >= 1 && +f.value <= 100 ? +f.value : null);
    const form = h('form', { className: 'stapel', noValidate: true, onsubmit: (e) => {
      e.preventDefault(); const a = lies(fa), c = lies(fb);
      if (a === null || c === null) { fehler.textContent = 'Gebt für beide eine ganze Zahl zwischen 1 und 100 ein.'; (a === null ? fa : fb).focus(); effekt('zurueck'); return; }
      if (a === c) { fehler.textContent = 'Diese Zahl ist schon vergeben. Wählt zwei verschiedene.'; fb.focus(); effekt('zurueck'); return; }
      document.activeElement?.blur(); enthuellen(geheim, a, c);
    } },
    h('div', { className: 'zweier' }, h('div', { className: 'feld' }, h('label', { htmlFor: 'tipp-a' }, N('a')), fa), h('div', { className: 'feld' }, h('label', { htmlFor: 'tipp-b' }, N('b')), fb)),
    fehler, h('button', { type: 'submit', className: 'knopf rot riesig' }, 'Zahl enthüllen'));
    vorhang(b, h('div', { className: 'zahlkarte' }, '?'), absatz('Die Zahl steht fest. Was sind eure Tipps?', 'mitte'), form);
    r.beiUnterbruch = null;
  };
  const enthuellen = (g, a, c) => {
    const r = s.runde(); entsperren();
    const karte = h('div', { className: 'zahlkarte' }, '?');
    vorhang(b, karte, h('div', { className: 'tafel' }, [['a', a], ['b', c]].map(([x, z]) => h('div', {}, h('span', {}, N(x)), h('strong', {}, String(z))))));
    let i = 0; const n = anim() ? 20 : 1;
    const roll = () => {
      if (i++ < n) { karte.textContent = 1 + zufall(100); effekt('klack'); r.timeout(roll, 50 + i * 8); return; }
      karte.textContent = g; karte.classList.add('fertig');
      const da = Math.abs(g - a), dc = Math.abs(g - c);
      if (da === dc) {
        effekt('neutral');
        b.append(mitLies('Gleich weit weg! Es gibt eine neue Zahl.', ergebnis('neutral', 'Gleich weit weg!', absatz(`Beide liegen ${da} daneben. Es gibt eine neue Zahl.`))), h('div', { className: 'stapel' }, knopf('Nochmals tippen', tippen, 'rot')));
      } else b.append(...duellSieg(r, da < dc ? 'a' : 'b', start, absatz(Math.min(da, dc) === 0 ? 'Volltreffer!' : `Nur ${Math.min(da, dc)} daneben, gegen ${Math.max(da, dc)}.`)));
    };
    roll();
  };
  start();
}

// ==== Schere, Stein, Papier ====
function schere(s, b) {
  duellVorbereiten();
  const start = () => {
    s.runde();
    intro(b, 'schere', ['Ihr spielt mit den Händen am Tisch, die App zählt die Punkte.', 'Wer zuerst zwei Runden gewinnt, gewinnt das Duell.'], () => { if (duellOk()) spielen(); }, 'Duell starten', duellWahl());
  };
  const spielen = () => {
    const p = { a: 0, b: 0 }, verlauf = []; let runde = 1;
    const r = s.runde();
    const ruf = h('div', { className: 'ruf', role: 'status' }), tafel = h('div', { className: 'tafel' }), titel = h('h2', { className: 'mitte' });
    const zurueck = knopf('Letzten Punkt zurücknehmen', () => { const x = verlauf.pop(); if (!x) return; if (x !== '=') p[x]--; runde--; male(); }, 'leise klein');
    const male = () => {
      titel.textContent = `Runde ${runde}`; zurueck.disabled = !verlauf.length; ruf.textContent = 'Bereit?';
      tafel.replaceChildren(...['a', 'b'].map((x) => h('div', {}, h('span', {}, N(x)), h('strong', { 'aria-label': `${p[x]} Punkte` }, h('i', { className: p[x] > 0 ? 'voll' : '' }), h('i', { className: p[x] > 1 ? 'voll' : '' })))));
    };
    const punkt = (x) => {
      zaehlt?.(); zaehlt = null;
      verlauf.push(x); if (x !== '=') p[x]++; runde++;
      if (p[x] === 2) { male(); const r2 = s.runde(); vorhang(b, tafel, duellSieg(r2, x, start)); return; }
      effekt(x === '=' ? 'neutral' : 'gut'); male();
    };
    let zaehlt = null;
    const anzaehlen = () => {
      zaehlt?.(); entsperren();
      const w = ['Schere', 'Stein', 'Papier', 'Zeigen!']; let i = 0;
      const schritt = () => { ruf.textContent = w[i]; ruf.classList.remove('puls'); void ruf.offsetWidth; ruf.classList.add('puls'); effekt(i === 3 ? 'los' : 'piep'); if (++i > 3) { zaehlt?.(); zaehlt = null; } };
      zaehlt = r.interval(schritt, 620); schritt();
    };
    male();
    vorhang(b, titel, tafel, ruf, h('div', { className: 'stapel' }, knopf('Anzählen', anzaehlen, 'gold')), absatz('Wer hat die Runde gewonnen?', 'mitte fett'),
      h('div', { className: 'zweier' }, knopf(N('a'), () => punkt('a'), 'gruen'), knopf(N('b'), () => punkt('b'), 'gruen')),
      h('div', { className: 'stapel' }, knopf('Unentschieden', () => punkt('='), 'leise'), zurueck));
  };
  start();
}

// ==== Würfelduell ====
function wuerfel(s, b) {
  duellVorbereiten();
  let digital = true;
  const start = () => {
    s.runde();
    const art = h('fieldset', { className: 'umschalter' }, h('legend', {}, 'Womit würfelt ihr?'),
      [[true, 'In der App'], [false, 'Echter Würfel']].map(([w, t]) => h('label', {}, h('input', { type: 'radio', name: 'art', checked: digital === w, onchange: () => { digital = w; } }), h('span', {}, t))));
    intro(b, 'wuerfel', ['Beide würfeln einmal. Die höhere Augenzahl gewinnt.', 'Bei Gleichstand wird erneut gewürfelt.'], () => { if (duellOk()) spielen(); }, 'Duell starten', duellWahl(), art);
  };
  const spielen = (gleich = false) => {
    const r = s.runde(), w = {}; let rollt = false;
    const unten = h('div', { className: 'stapel' });
    const seiten = {};
    for (const x of ['a', 'b']) seiten[x] = h('div', { className: 'wurf' }, h('span', { className: 'wurf-name' }, N(x)), h('div', { className: 'wurf-bild leer', svg: bild.wuerfel(0) }));
    const setze = (x, n) => { const e = seiten[x].lastChild; e.innerHTML = bild.wuerfel(n, x === 'a' ? '#C01A1C' : '#0A4F18'); e.classList.remove('leer'); e.setAttribute('aria-label', String(n)); };
    const fertig = (x, n) => {
      rollt = false; w[x] = n; setze(x, n);
      if (x === 'a') { dran('b'); return; }
      if (w.a === w.b) {
        effekt('neutral');
        unten.replaceChildren(ergebnis('neutral', 'Gleichstand!', absatz('Beide würfeln nochmals.')), knopf('Erneut würfeln', () => spielen(true), 'rot'));
      } else unten.replaceChildren(...duellSieg(r, w.a > w.b ? 'a' : 'b', start));
    };
    const dran = (x) => {
      if (digital) {
        unten.replaceChildren(knopf(`${N(x)} würfelt`, () => {
          if (rollt) return; rollt = true; entsperren(); effekt('wuerfel');
          const e = seiten[x].lastChild; if (anim()) e.classList.add('rollt');
          unten.replaceChildren(absatz('Der Würfel rollt …', 'mitte'));
          const stopp = r.interval(() => setze(x, 1 + zufall(6)), 90);
          r.timeout(() => { stopp(); e.classList.remove('rollt'); effekt('klack'); fertig(x, 1 + zufall(6)); }, anim() ? 950 : 150);
        }, 'rot riesig'));
      } else {
        unten.replaceChildren(absatz(`Was hat ${N(x)} gewürfelt?`, 'mitte fett'), h('div', { className: 'augenwahl' }, [1, 2, 3, 4, 5, 6].map((n) => h('button', { type: 'button', 'aria-label': String(n), svg: bild.wuerfel(n), klick: () => { effekt('klack'); fertig(x, n); } }))));
      }
    };
    vorhang(b, gleich && absatz('Neuer Versuch nach dem Gleichstand', 'mitte'), h('div', { className: 'wuerfe' }, seiten.a, seiten.b), unten);
    dran('a');
  };
  start();
}

// ==== Chloé entscheidet (Finalkarte 62) ====
// Alle Eingetragenen sind dabei und haben dieselbe Chance. Das Ergebnis steht vor der Animation fest.
function chloe(s, b) {
  const start = () => {
    s.runde();
    intro(b, 'chloe', ['Alle sind automatisch dabei und haben dieselbe Chance. Chloé schnüffelt sich von Name zu Name und bleibt bei einer Person stehen.',
      'Diese Person darf sich ein beliebiges Päckli von jemand anderem nehmen, ohne eines abzugeben.', 'Geschützt ist, wer am wenigsten Päckli hat. Dort darf nichts geklaut werden.'], los, 'Chloé, such!');
    ladeKlang('hund').catch(() => { /* dann ohne Bellen */ });
  };
  const los = () => {
    const r = s.runde(); unterbrechbar(r, start); entsperren();
    const n = daten.namen.length, ziel = zufall(n), mind = anim() ? 20 : 0, schritte = mind + (((ziel - mind) % n) + n) % n;
    const chips = daten.namen.map((x) => h('div', { className: 'chip' }, h('span', {}, x)));
    const hund = h('div', { className: 'chloe-lauf', svg: bild.symbole.chloe });
    const feld = h('div', { className: 'chips chloe-feld' }, chips, hund);
    vorhang(b, h('h2', { className: 'mitte hell' }, 'Chloé schnüffelt …'), feld);
    let j = 0;
    const schritt = () => {
      const c = chips[j % n];
      hund.style.transform = `translate(${c.offsetLeft + c.offsetWidth - 74}px, ${c.offsetTop - 34}px)`;
      chips.forEach((x) => x.classList.remove('licht')); c.classList.add('licht');
      if (!c.querySelector('.pfote')) c.append(h('i', { className: 'pfote', svg: bild.pfote }));
      if (j === schritte) { r.timeout(() => fertig(ziel), anim() ? 900 : 50); return; }
      effekt('schnueffeln');
      j++; r.timeout(schritt, 130 + 420 * Math.pow(j / Math.max(1, schritte), 3));
    };
    r.timeout(schritt, 60);
  };
  const fertig = (i) => {
    const r = s.runde(); effekt('gut'); konfetti(r, 3000);
    const schutz = verfolgt() ? geschuetzte() : [], andere = schutz.filter((x) => x !== i).map((x) => daten.namen[x]);
    ladeKlang('hund').then((k) => { if (r.tot) return; const l = spieleKlang(k); r.timeout(() => l.stop(), 1700); }).catch(() => {});
    vorhang(b, h('div', { className: `figur gross chloe-sieg ${anim() ? 'an' : ''}`, svg: bild.symbole.chloe }),
      h('div', { className: 'ergebnis gut', role: 'status' }, absatz('Chloé hat entschieden:'), h('h2', { className: 'sieger' }, daten.namen[i]), absatz('Du darfst dir ein beliebiges Päckli von einer anderen Person nehmen. Abgeben musst du keines.'),
        absatz(andere.length ? `Geschützt, weil am wenigsten Päckli: ${andere.join(', ')}.` : 'Geschützt ist, wer am wenigsten Päckli hat.', 'fett')),
      uebergabe({ an: i, schutz }), weiter(start, 'Chloé nochmals fragen'));
  };
  start();
}

export const minispiele = { rad, mystery, pantomime, geraeusch, reaktion, bombe, roulette, zahl, schere, wuerfel, chloe };
