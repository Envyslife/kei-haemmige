// Startseite, Einrichtung, Spielbrett, Finale, Regeln und Einstellungen.
import { daten, sichern, neuesSpiel, allesLoeschen, alsCode, ausCode } from './speicher.js';
import { effekt, lautstaerke, entsperren, tonwegSetzen, istIOS } from './audio.js';
import { kannVorlesen, vorlesen, vorleseStopp, ohneAufnahme } from './vorlesen.js';
import { h, knopf, absatz, figur, gehe, frage, meldung, eingabe, zaehler, bild } from './kern.js';
import { SPIELE } from './inhalte.js';
import { brett, finaleLink, phasenText } from './spielbrett.js';

// ==== Startseite ====
function heim(s, b) {
  const offen = daten.spiel, stand = offen ? `${phasenText(offen)}, am Zug: ${daten.namen[offen.amZug]}` : null;
  const zeile = (symbol, text, wert, ziel) => h('button', { type: 'button', className: 'zeile', klick: () => { effekt('tipp'); gehe(ziel); } },
    h('span', { className: 'zeile-bild', svg: symbol }), h('span', { className: 'zeile-text' }, text), wert && h('span', { className: 'zeile-wert' }, wert));
  b.append(h('div', { className: 'heim' },
    h('header', { className: 'heim-logo' },
      h('img', { src: 'bilder/logo.png', alt: 'Kei Hämmige am Päcklitisch, mit Familienhund Chloé, Würfeln und einem Päckli', width: 1254, height: 1254 }),
      h('p', { className: 'untertitel' }, 'Was dis isch, isch Glii Mis ;)')),
    h('div', { className: 'heim-aktion' },
      h('div', { className: 'stapel' },
        offen && knopf('Spiel fortsetzen', () => gehe('start'), 'gruen riesig'),
        stand && absatz(stand, 'klein mitte'),
        knopf('Neues Spiel starten', () => starteNeu(), offen ? 'leise' : 'rot riesig')),
      h('nav', { className: 'liste', 'aria-label': 'Menü' },
        zeile(bild.symbole.personen, 'Spielernamen', String(daten.namen.length), 'namen'),
        zeile(bild.symbole.start, 'Anzahl Geschenke', String(daten.spiel?.gesamt || daten.geschenke), 'geschenke'),
        zeile(bild.symbole.rad, 'Minispiele', null, 'minispiele'),
        zeile(bild.symbole.scan, 'Karte scannen', null, 'scan'),
        zeile(bild.symbole.regeln, 'Spielregeln', null, 'regeln'),
        zeile(bild.symbole.einstellungen, 'Einstellungen', null, 'einstellungen')))));
}
async function starteNeu() {
  if (daten.spiel && !(await frage({ titel: 'Neues Spiel starten?', text: `Das laufende Spiel (${phasenText(daten.spiel)}) mit dem ganzen Päckli-Stand wird gelöscht.`, ja: 'Neu starten', gefahr: true }))) return;
  if (daten.spiel) { daten.spiel = null; sichern(); }
  gehe('start');
}

// ==== Namen und Geschenke ====
function namenPruefen() {
  daten.namen = daten.namen.map((n, i) => n.trim() || `Spieler ${i + 1}`);
  const klein = daten.namen.map((n) => n.toLocaleLowerCase('de-CH'));
  const doppelt = klein.findIndex((n, i) => klein.indexOf(n) !== i);
  if (doppelt >= 0) { meldung(`«${daten.namen[doppelt]}» kommt zweimal vor. Gib jeder Person einen eigenen Namen.`, 'fehler'); return false; }
  sichern(); return true;
}
function namenEditor() {
  const liste = h('div', { className: 'namen' });
  const aktiv = () => daten.spiel;
  const male = (fokus = -1) => {
    liste.replaceChildren(...daten.namen.map((n, i) => {
      const e = h('input', { type: 'text', value: n, maxLength: 30, autocomplete: 'off', autocapitalize: 'words', spellcheck: false, 'aria-label': `Name ${i + 1}`,
        onfocus: () => { if (/^Spieler \d+$/.test(e.value)) e.select(); },
        oninput: () => { daten.namen[i] = e.value; sichern(); },
        onkeydown: (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); const alle = [...liste.querySelectorAll('input')]; (alle[i + 1] || e).focus(); if (!alle[i + 1]) e.blur(); } } });
      return h('div', { className: 'name' }, e, h('button', { type: 'button', className: 'weg', 'aria-label': `${n} entfernen`, klick: () => {
        if (daten.namen.length <= 2) { meldung('Es braucht mindestens zwei Personen.', 'fehler'); return; }
        if (aktiv() && daten.spiel.stand[i] > 0) { meldung(`${n} hat noch Päckli. Verschiebe sie zuerst im Päckli-Stand.`, 'fehler'); return; }
        daten.namen.splice(i, 1);
        if (daten.spiel) { const sp = daten.spiel; sp.stand.splice(i, 1); sp.verlauf = []; if (sp.amZug > i) sp.amZug--; sp.amZug %= daten.namen.length; }
        daten.roulette.aus = []; sichern(); effekt('zurueck'); male();
      } }, '×'));
    }));
    if (fokus >= 0) liste.querySelectorAll('input')[fokus]?.focus();
  };
  male();
  return h('section', { className: 'block' }, h('h2', {}, 'Wer spielt mit?'), absatz('Im Uhrzeigersinn, so wie ihr am Tisch sitzt.', 'klein'), liste,
    knopf('Person hinzufügen', () => {
      if (daten.namen.length >= 20) { meldung('Mehr als 20 Personen passen nicht an den Tisch.', 'fehler'); return; }
      let k = daten.namen.length + 1; while (daten.namen.includes(`Spieler ${k}`)) k++;
      daten.namen.push(`Spieler ${k}`); if (daten.spiel) { daten.spiel.stand.push(0); daten.spiel.verlauf = []; }
      sichern(); male(daten.namen.length - 1);
    }, 'leise'));
}
function geschenkEditor() {
  const sp = daten.spiel, laufend = sp, vergeben = laufend ? sp.stand.reduce((a, x) => a + x, 0) : 0;
  const gesperrt = laufend && sp.phase > 1, min = Math.max(1, vergeben);
  const setze = (v) => {
    const n = Math.min(200, Math.max(min, Math.round(v) || min));
    daten.geschenke = n; e.value = n;
    if (laufend) { sp.gesamt = n; sp.mitte = n - vergeben; sp.verlauf = []; }
    sichern();
  };
  const e = h('input', { type: 'text', inputMode: 'numeric', value: laufend ? sp.gesamt : daten.geschenke, maxLength: 3, 'aria-label': 'Anzahl Geschenke', disabled: gesperrt, onchange: () => {
    const v = parseInt(e.value, 10);
    if (!(v >= min && v <= 200)) meldung(`Möglich sind ${min} bis 200 Geschenke.`, 'fehler');
    setze(v);
  } });
  const pm = (t, d, l) => h('button', { type: 'button', className: 'knopf gold rund', 'aria-label': l, disabled: gesperrt, klick: () => { effekt('tipp'); setze((laufend ? sp.gesamt : daten.geschenke) + d); } }, t);
  return h('section', { className: 'block' }, h('h2', {}, 'Wie viele Geschenke?'), h('div', { className: 'zaehler' }, pm('−', -1, 'Eines weniger'), e, pm('+', 1, 'Eines mehr')),
    gesperrt ? absatz('Die Tischmitte ist leer. Fehlt oder überzählt ein Päckli, passt ihr das im Päckli-Stand unter «Korrigieren» an.', 'klein mitte') : laufend ? absatz(`${vergeben} davon sind schon vergeben.`, 'klein mitte') : null);
}
const fertigKnopf = () => h('div', { className: 'stapel' }, knopf('Fertig', () => { if (namenPruefen()) gehe(daten.spiel ? 'start' : 'heim'); }, 'gruen'));
function namen(s, b) { b.append(...[namenEditor(), daten.spiel?.phase === 1 && geschenkEditor(), fertigKnopf()].filter(Boolean)); s.frei(() => { daten.namen = daten.namen.map((n, i) => n.trim() || `Spieler ${i + 1}`); sichern(); }); }
function geschenke(s, b) { b.append(geschenkEditor(), fertigKnopf()); }

// ==== Spiel ====
function start(s, b, titel) {
  if (daten.spiel) { brett(s, b, titel); return; }
  titel('Neues Spiel');
  b.append(namenEditor(), geschenkEditor(), h('div', { className: 'stapel' }, knopf('Päcklijagd starten', () => {
    if (!namenPruefen()) return;
    entsperren(); neuesSpiel(); effekt('phase'); gehe('start');
  }, 'rot riesig')));
}

// ==== Minispiele, Regeln, Einstellungen ====
function minispiele(s, b) {
  b.append(h('div', { className: 'kacheln' }, Object.entries(SPIELE).map(([k, v], i) => h('button', { type: 'button', className: `kachel f${i % 4}`, klick: () => { effekt('tipp'); gehe(k); } },
    h('span', { className: 'kachel-bild', svg: bild.symbole[k] }), h('span', { className: 'kachel-text' }, h('strong', {}, v.name), h('small', {}, v.kurz))))));
}

function regeln(s, b) {
  const phase = (symbol, t, ...p) => h('section', { className: 'regel' }, figur(symbol), h('div', {}, h('h2', {}, t), p.map((x) => absatz(x))));
  const m = daten.einst.mindest === 1 ? 'ein Päckli' : 'zwei Päckli';
  b.append(
    phase(bild.symbole.personen, 'Vorbereitung', `Gedacht für sieben Personen, möglich sind 2 bis 20. Ihr braucht einen Würfel und die ${daten.einst.karten + 6} Karten.`, `Karte 1 ist die Startkarte. Die ${daten.einst.karten} normalen Spielkarten, Nummer 2 bis ${daten.einst.karten + 1}, werden gemischt. Die fünf Finalkarten, Nummer ${daten.einst.karten + 2} bis ${daten.einst.karten + 6}, legt ihr separat bereit und mischt sie nicht.`, 'Alle Geschenke liegen eingepackt in der Tischmitte und bleiben bis zum Spielende zu. Tragt die Namen im Uhrzeigersinn ein, so wie ihr sitzt. Alle bleiben während des ganzen Spiels am Tisch.', 'Plant ungefähr 2 bis 3 Stunden ein, inklusive Auspacken.'),
    phase(bild.symbole.wuerfel, 'Phase 1: Päcklijagd', 'Würfelt reihum im Uhrzeigersinn. Wer eine Sechs würfelt, nimmt ein Päckli aus der Mitte. Danach ist in jedem Fall die nächste Person dran.', 'Ist die Mitte leer, bestätigt ihr in der App den Wechsel zu Phase 2.'),
    phase(bild.symbole.tausch, 'Phase 2: Kei Hämmige', `Zieht reihum je eine Karte, lest sie laut vor und führt sie aus. Alle ${daten.einst.karten} Karten werden gespielt, ohne Zeitlimit. Mit «Aufgabe erledigt» schliesst ihr den Zug ab.`, 'Hat die Karte einen QR-Code, scannt ihn oder öffnet das Minispiel von Hand.', 'Eine vollständige Neuverteilung aller Geschenke gibt es nie. In die Tischmitte kommt nichts zurück, ausser ein Päckli wird ausdrücklich für ein Duell eingesetzt.'),
    phase(bild.symbole.finale, 'Phase 3: Das grosse Finale', 'Sind alle normalen Spielkarten gespielt, folgen die fünf Finalkarten in ihrer festen Reihenfolge, ohne Zeitlimit. Auf Karte 62 entscheidet Chloé: Sie erschnüffelt eine Person, und diese nimmt sich ein beliebiges Päckli von jemand anderem. Wer am wenigsten Päckli hat, ist dabei geschützt.'),
    phase(bild.symbole.pantomime, 'Pantomime, Karten 42 bis 46', 'Nur wer darstellt, sieht den Begriff. Nach drei Sekunden Vorbereitung laufen 30 Sekunden. Sprechen und Geräusche sind verboten.', 'Wird er erraten, dürfen beide je ein Päckli klauen: wer dargestellt und wer zuerst richtig geraten hat. Sonst passiert nichts.'),
    phase(bild.symbole.geraeusch, 'Geräuscheraten, Karten 47 bis 51', 'Ihr habt 30 Sekunden und dürft das Geräusch mehrmals abspielen. Wer zuerst richtig rät, darf ein Päckli klauen. Errät es niemand, passiert nichts.'),
    phase(bild.symbole.bombe, 'Päckli-Bombe, Karten 36 und 57 bis 60', 'Die Bombe geht fünfmal hoch. Startet sie bei jeder dieser Karten neu: Die Zeit wird jedes Mal frisch ausgelost und bleibt geheim.', 'Ein Päckli wandert im Uhrzeigersinn von Hand zu Hand. Wer es beim Knall hält, darf es behalten.'),
    phase(bild.symbole.start, 'Päckli-Garantie', `Erst nach dem Finale wird nachgezählt. Wer weniger als ${m} hat, sucht sich bei der Person mit den meisten eines aus, bis alle mindestens ${m} haben. Haben mehrere gleich viele, wählt die Person, die das Päckli bekommt.`, 'Alle übrigen Päckli bleiben, wo sie sind, auch wenn sie ungleich verteilt sind. Erst danach wird gemeinsam ausgepackt.'),
    phase(bild.stern, 'Wenn etwas unklar ist', 'Wer kein Päckli hat, spielt trotzdem weiter und kann sich wieder welche holen. Wer eines abgeben müsste und keines hat, gibt nichts ab.', 'Ist eine Aufgabe nicht ausführbar, wird sie übersprungen und der Zug abgeschlossen.', 'Passen mehrere Personen auf eine Aufgabe, entscheidet, wer die Karte gezogen hat, sofern die Karte nichts anderes sagt.', 'Bei Gleichstand in einem Duell wird das Duell wiederholt.', 'Links ist immer die Person, die nach dir an der Reihe ist.'));
}

function einstellungen(s, b) {
  const e = daten.einst;
  const wert = h('output', {}, `${e.laut} %`);
  const regler = h('input', { type: 'range', min: 0, max: 100, step: 5, id: 'laut', oninput: () => { e.laut = Number(regler.value); wert.textContent = `${e.laut} %`; lautstaerke(); sichern(); dispatchEvent(new Event('laut')); }, onchange: () => effekt('gut') });
  regler.value = e.laut;
  const an = h('input', { type: 'checkbox', role: 'switch', checked: e.animation, onchange: () => { e.animation = an.checked; document.documentElement.classList.toggle('ruhig', !e.animation); sichern(); } });
  const namenHinweis = h('p', { className: 'klein' });
  ohneAufnahme(daten.namen).then((l) => { if (l.length) namenHinweis.textContent = `Diese Namen kennt die KI-Stimme nicht, dort springt die Gerätestimme ein: ${l.join(', ')}.`; }).catch(() => {});
  const tonHilfe = h('div', { className: 'stapel', hidden: true });
  const tonTest = async () => {
    if (!e.laut) { meldung('Die Lautstärke steht auf null.', 'fehler'); return; }
    if (!(await entsperren())) meldung('Der Ton ist noch gesperrt. Tippe nochmals.', 'fehler');
    effekt('fanfare');
    tonHilfe.hidden = false;
    tonHilfe.replaceChildren(h('p', { className: 'fett mitte' }, 'Hörst du die Fanfare?'), h('div', { className: 'zweier' },
      knopf('Ja', () => { tonHilfe.hidden = true; meldung('Prima, dann ist alles bereit.'); }, 'gruen klein'),
      knopf('Nein', async () => {
        await tonwegSetzen(e.tonweg === 'ersatz' ? 'normal' : 'ersatz'); sichern(); effekt('fanfare');
        tonHilfe.replaceChildren(h('p', { className: 'fett mitte' }, 'Und jetzt? Die App nutzt einen anderen Tonweg.'), h('div', { className: 'zweier' },
          knopf('Ja, jetzt', () => { tonHilfe.hidden = true; meldung('Gespeichert. Die App bleibt bei diesem Tonweg.'); }, 'gruen klein'), knopf('Immer noch nicht', () => {
            tonHilfe.replaceChildren(...['Stell das Gerät mit den Tasten an der Seite lauter, während die Fanfare läuft.', istIOS && 'Schalte den Stumm-Modus aus: mit dem Schalter an der Seite oder im Kontrollzentrum mit der Glocke.', 'Trenne Bluetooth-Kopfhörer und Lautsprecher.', 'Schliesse die App ganz und öffne sie neu.'].filter(Boolean).map((t) => absatz(t, 'klein')), knopf('Nochmals testen', tonTest, 'gold klein'));
          }, 'leise klein')));
      }, 'leise klein')));
  };
  const lesen = h('input', { type: 'checkbox', role: 'switch', checked: Boolean(e.vorlesen), disabled: !kannVorlesen, onchange: () => {
    e.vorlesen = lesen.checked; sichern();
    if (!e.vorlesen) { vorleseStopp(); return; }
    if (!e.laut) { meldung('Die Lautstärke steht auf null.', 'fehler'); return; }
    vorlesen('Ich lese euch ab jetzt alles vor. Haltet eure Päckli gut fest!', { fehler: (t) => meldung(t, 'fehler') });
  } });
  const netz = h('p', { className: 'klein' }, 'Wird geprüft …');
  const pruefe = async () => {
    if (!('serviceWorker' in navigator)) { netz.textContent = 'Dieser Browser unterstützt keine Offline-Nutzung.'; return; }
    const reg = await navigator.serviceWorker.getRegistration();
    if (s.tot) return;
    netz.textContent = reg?.active ? 'Alles gespeichert. Die App funktioniert auch ohne Internet.' : 'Noch nicht bereit. Lass die App mit Internet kurz geöffnet.';
    if (!reg?.active) s.timeout(pruefe, 1500);
  };
  pruefe();
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  b.append(
    h('section', { className: 'block' }, h('div', { className: 'feldkopf' }, h('label', { htmlFor: 'laut' }, 'Lautstärke'), wert), regler, knopf('Ton testen', tonTest, 'gold'), tonHilfe),
    h('section', { className: 'block' }, h('label', { className: 'haken' }, an, h('span', {}, 'Animationen'))),
    h('section', { className: 'block' }, h('label', { className: 'haken' }, lesen, h('span', {}, 'Automatisch vorlesen')),
      absatz(kannVorlesen ? 'Aufgaben, Ergebnisse und wer am Zug ist. Geheime Begriffe werden nie vorgelesen. Ohne Automatik tippst du bei einem Text auf «Vorlesen».' : 'Dieser Browser kann nicht vorlesen.', 'klein'),
      h('fieldset', { className: 'umschalter' }, h('legend', {}, 'Stimme'), [['ki', 'KI-Stimme'], ['geraet', 'Gerätestimme']].map(([w, t]) => h('label', {}, h('input', { type: 'radio', name: 'stimme', checked: e.stimme === w, onchange: () => { e.stimme = w; sichern(); if (e.laut) vorlesen('Ich lese euch ab jetzt alles vor. Haltet eure Päckli gut fest!', { fehler: (x) => meldung(x, 'fehler') }); } }), h('span', {}, t)))),
      namenHinweis),
    h('section', { className: 'block' }, h('div', { className: 'zeile-zaehler' }, h('span', {}, 'Normale Spielkarten'), zaehler(e.karten, Math.max(5, daten.spiel?.phase === 2 ? daten.spiel.karten : 5), () => 200, (w) => { e.karten = w; sichern(); }, 'Aufgabenkarten')), absatz('Druckversion: 59, also die Karten 2 bis 60. Startkarte und Finalkarten zählen hier nicht mit.', 'klein')),
    h('section', { className: 'block' }, h('fieldset', { className: 'umschalter' }, h('legend', {}, 'Päckli-Garantie: mindestens'), [1, 2].map((n) => h('label', {}, h('input', { type: 'radio', name: 'mindest', checked: e.mindest === n, onchange: () => { e.mindest = n; sichern(); effekt('tipp'); } }), h('span', {}, n === 1 ? '1 Päckli' : '2 Päckli')))), absatz('So viele soll jede Person nach dem Finale haben, sofern es reicht.', 'klein')),
    h('section', { className: 'block' }, h('h2', {}, 'QR-Codes'), absatz('Alle Codes für die Spielkarten als PNG und SVG herunterladen oder drucken.'), knopf('QR-Codes erstellen', () => gehe('qr'), 'gold')),
    h('section', { className: 'block' }, h('h2', {}, 'Spielstand übertragen'), absatz('Safari und die App auf dem Home-Bildschirm haben getrennte Spielstände. Kopiere ihn hier und füge ihn am anderen Ort ein. Das taugt auch als Sicherung.', 'klein'),
      h('div', { className: 'zweier' }, knopf('Kopieren', async () => {
        const c = alsCode();
        try { await navigator.clipboard.writeText(c); meldung('Spielstand kopiert. Füge ihn am anderen Ort unter Einstellungen ein.'); } catch {
          const f = h('textarea', { readOnly: true, value: c, rows: 5, 'aria-label': 'Spielstand' });
          eingabe({ titel: 'Spielstand kopieren', inhalt: [absatz('Markiere den Text und kopiere ihn.'), f], ja: 'Fertig', beiJa: () => true }); f.select();
        }
      }, 'gold klein'), knopf('Einfügen', async () => {
        const f = h('textarea', { rows: 5, placeholder: 'KH2:…', autocapitalize: 'off', spellcheck: false, 'aria-label': 'Kopierter Spielstand' });
        if (await eingabe({ titel: 'Spielstand einfügen', inhalt: [absatz('Der Spielstand auf diesem Gerät wird ersetzt.'), f], ja: 'Übernehmen', beiJa: () => ausCode(f.value) || 'Das ist kein vollständiger Spielstand. Kopiere ihn nochmals.' })) { meldung('Spielstand übernommen.'); gehe('heim'); }
      }, 'leise klein'))),
    h('section', { className: 'block' }, h('h2', {}, 'Offline'), netz,
      !app && absatz('Auf dem iPhone in Safari: Teilen antippen, dann «Zum Home-Bildschirm».', 'klein')),
    h('section', { className: 'block' }, h('h2', {}, 'Quellen'), h('p', { className: 'klein' }, 'Die Geräusche stammen aus freien Sammlungen (CC0, CC BY, MIT). Die Vorlesestimme ist künstlich erzeugt (KI). ', h('a', { href: 'audio/QUELLEN.md', target: '_blank', rel: 'noopener' }, 'Alle Urheberinnen und Urheber'))),
    h('section', { className: 'block' }, h('h2', {}, 'Zurücksetzen'), absatz('Löscht Namen, Spielstand und Einstellungen auf diesem Gerät.', 'klein'), knopf('Alles löschen', async () => {
      if (!(await frage({ titel: 'Alles löschen?', text: 'Namen, Spielstand und Einstellungen gehen verloren. Das lässt sich nicht rückgängig machen.', ja: 'Alles löschen', gefahr: true }))) return;
      allesLoeschen(); location.assign(location.pathname);
    }, 'rot')));
}

export const seiten = { heim, namen, geschenke, start, finale: finaleLink, minispiele, regeln, einstellungen };
