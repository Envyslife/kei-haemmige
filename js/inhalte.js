// Alle Spielinhalte. Texte dürfen hier frei angepasst werden.

export const SPIELE = {
  rad:       { name: 'Glücksrad', kurz: 'Drehen und hoffen' },
  mystery:   { name: 'Mystery-Türen', kurz: 'Eine von drei Türen' },
  pantomime: { name: 'Pantomime', kurz: '30 Sekunden ohne Worte' },
  geraeusch: { name: 'Geräuscheraten', kurz: 'Wer hört es zuerst?' },
  reaktion:  { name: 'Reaktionsduell', kurz: 'Der schnellere Finger' },
  bombe:     { name: 'Päckli-Bombe', kurz: 'Weitergeben, bis es knallt' },
  roulette:  { name: 'Spieler-Roulette', kurz: 'Wen trifft es?' },
  zahl:      { name: 'Zahlen-Duell', kurz: 'Näher dran gewinnt' },
  schere:    { name: 'Schere, Stein, Papier', kurz: 'Auf zwei Siege' },
  wuerfel:   { name: 'Würfelduell', kurz: 'Die höhere Zahl gewinnt' },
  chloe:      { name: 'Chloé entscheidet', kurz: 'Finalkarte 62' },
};
export const DUELLE = ['reaktion', 'zahl', 'schere', 'wuerfel'];

// Reihenfolge der QR-Codes
// Kennung und Adresse sind fest: Sie stehen auf gedruckten Karten. Neues kommt immer ans Ende.
const { chloe, ...ZEHN } = SPIELE;
// Druckversion mit 65 Karten: 1 Startkarte, 2 bis 60 Spielkarten, 61 bis 65 Finale
const AUF_KARTEN = { start: '1', bombe: '36 und 57 bis 60', pantomime: '42 bis 46', geraeusch: '47 bis 51', chloe: '62' };
export const QR_LISTE = [['start', 'Startkarte'], ...Object.entries(ZEHN).map(([k, v]) => [k, v.name]), ['finale', 'Finale'], ['chloe', chloe.name]]
  .map(([id, name], i) => ({ id, name, karten: AUF_KARTEN[id] || '', kennung: `KH-${String(i).padStart(2, '0')}-${id.toUpperCase()}` }));

export const RAD = [
  { id: 'klauen', kurz: 'Klauen', farbe: 'rot', titel: 'Klauen!', text: 'Klaue ein Päckli deiner Wahl.', ton: 'gut' },
  { id: 'tausch', kurz: 'Tauschen', farbe: 'gold', titel: 'Tauschen', text: 'Tausche ein Päckli mit einer zufälligen Person.', ton: 'neutral' },
  { id: 'links', kurz: 'Nach links', farbe: 'gruen', titel: 'Nach links', text: 'Gib ein Päckli nach links.', ton: 'schlecht' },
  { id: 'zwei', kurz: 'Zwei tauschen', farbe: 'creme', titel: 'Du bestimmst', text: 'Bestimme zwei Personen, die je ein Päckli tauschen.', ton: 'neutral' },
  { id: 'duell', kurz: 'Duell', farbe: 'rot', titel: 'Duell!', text: 'Fordere eine Person heraus. Wer gewinnt, nimmt der anderen Person ein Päckli weg.', ton: 'neutral' },
  { id: 'glueck', kurz: 'Glück', farbe: 'gold', titel: 'Glück gehabt', text: 'Du darfst ein Päckli behalten, ohne etwas abzugeben.', ton: 'gut' },
];

// Zweiter Wert: was sich dadurch am Päckli-Stand ändert
export const TUEREN = {
  gut: [
    ['Nimm ein Päckli von einer Person deiner Wahl.', 'nimm'],
    ['Nimm ein Päckli von der Person mit den meisten Päckli.', 'nimm-meiste'],
    ['Nimm der Person links von dir ein Päckli weg.', 'nimm-links'],
    ['Nimm der Person rechts von dir ein Päckli weg.', 'nimm-rechts'],
    'Tausche eines deiner Päckli gegen ein Päckli deiner Wahl.',
    ['Alle halten ein Päckli hoch. Du darfst dir eines davon aussuchen.', 'nimm'],
    'Du bist bis zu deinem nächsten Zug geschützt: Niemand darf dir ein Päckli wegnehmen.',
    ['Wähle eine Person. Sie schenkt dir ein Päckli und sagt dazu etwas Nettes.', 'nimm'],
  ],
  schlecht: [
    ['Gib der Person links von dir ein Päckli.', 'gib-links'],
    ['Gib der Person rechts von dir ein Päckli.', 'gib-rechts'],
    ['Schenke der Person mit den wenigsten Päckli eines von deinen.', 'gib-wenigste'],
    ['Die Person gegenüber darf sich ein Päckli von dir aussuchen.', 'gib'],
    ['Schliess die Augen. Die Person rechts von dir nimmt dir ein Päckli weg.', 'gib-rechts'],
    'Tausche dein grösstes Päckli gegen das kleinste am Tisch.',
    ['Schenke ein Päckli der Person, die zuletzt gelacht hat.', 'gib'],
    ['Die jüngste Person am Tisch darf dir ein Päckli wegnehmen.', 'gib'],
  ],
  neutral: [
    'Bestimme zwei Personen, die je ein Päckli tauschen.',
    ['Alle mit Päckli geben gleichzeitig eines nach links weiter.', 'kreis-links'],
    ['Alle mit Päckli geben gleichzeitig eines nach rechts weiter.', 'kreis-rechts'],
    'Die älteste und die jüngste Person tauschen je ein Päckli.',
    'Hinter dieser Tür ist nur kalte Luft. Es passiert nichts.',
    'Stimmt zusammen ein Weihnachtslied an. Alle Päckli bleiben, wo sie sind.',
    'Schüttle ein beliebiges Päckli und rate, was drin ist. Danach geht es zurück.',
    'Tausche den Sitzplatz mit einer Person deiner Wahl. Eure Päckli nehmt ihr mit.',
  ],
};
export const TUER_ART = { gut: 'Glückstür', schlecht: 'Pechtür', neutral: 'Wundertüte' };

export const PANTOMIME = [
  'Christbaum schmücken', 'Lichterkette entwirren', 'Den Stern auf die Baumspitze setzen', 'Christbaum nach Hause schleppen',
  'Der Christbaum fällt um', 'Christbaumkugel fällt herunter', 'Tannennadeln vom Boden aufwischen', 'Kerzen am Baum anzünden',
  'Kerzen auspusten', 'Guetzli ausstechen', 'Guetzliteig heimlich naschen', 'Verbrannte Guetzli aus dem Ofen holen',
  'Lebkuchenhaus bauen', 'Grittibänz backen', 'Nüsse knacken', 'Mandarine schälen',
  'Heisser Glühwein', 'Fondue essen und das Brot verlieren', 'Raclette-Käse schaben', 'Truthahn in den Ofen schieben',
  'Zu viel gegessen und den Hosenknopf öffnen', 'Verdauungsschläfchen auf dem Sofa', 'Samichlaus steckt im Kamin fest', 'Samichlaus verliert den Bart',
  'Schmutzli mit schwerem Sack', 'Ein Kind sagt dem Samichlaus ein Versli auf', 'Rentier beim Landeanflug', 'Rentierschlitten lenken',
  'Rentier mit roter Nase', 'Esel, der den Samichlaus nicht tragen will', 'Engel mit Flügeln', 'Die Heiligen Drei Könige auf dem Kamel',
  'Hirte mit Schafen', 'Krippenfiguren aufstellen', 'Schneemann bauen', 'Schneemann schmilzt in der Sonne',
  'Schneeballschlacht', 'Schneeengel machen', 'Schnee schaufeln und Rückenschmerzen bekommen', 'Auf Glatteis ausrutschen',
  'Schlittschuhlaufen zum ersten Mal', 'Skifahren und hinfallen', 'Skischuhe ausziehen', 'Skilift verpassen',
  'Schlitten den Berg hochziehen', 'Eiskalte Füsse aufwärmen', 'Mit der Zunge am Eiszapfen kleben', 'Zu enge Mütze aufsetzen',
  'Autoscheibe freikratzen', 'Pinguin im Schneesturm', 'Eisbär beim Fischen', 'Geschenk ohne Klebeband einpacken',
  'Klebeband klebt an den Fingern', 'Riesiges Päckli tragen', 'Heimlich am Päckli schütteln', 'Päckli verstecken',
  'Ungeliebtes Geschenk auspacken und lächeln', 'Socken geschenkt bekommen', 'Weihnachtspulli, der furchtbar kratzt', 'Geschenkband mit den Zähnen aufreissen',
  'Etwas ohne Anleitung zusammenbauen', 'Batterien fehlen im neuen Spielzeug', 'Päckli von der Nachbarin klauen', 'Weihnachtslied dirigieren',
  'Blockflöte unter dem Baum spielen', 'Glockenläuten in der Kirche', 'Beim Krippenspiel den Text vergessen', 'Hund klaut das Weihnachtsessen',
  'Hund im Weihnachtskostüm', 'Katze klettert auf den Christbaum', 'Familienfoto mit Selbstauslöser', 'Eingeschlafener Onkel am Weihnachtstisch',
  'Tante, die allen Küsse verteilt', 'Adventskalender: alle Türchen auf einmal öffnen', 'Letzte Geschenke kurz vor Ladenschluss kaufen', 'Päckli-Bote mit viel zu vielen Paketen',
  'Wunschzettel schreiben', 'Auf das Christkind warten und einschlafen', 'Tanz um den Christbaum', 'Silvesterrakete anzünden',
];

// Dateiname in /audio und Lösung
export const GERAEUSCHE = {
  hund: 'Hund', katze: 'Katze', kuh: 'Kuh', hahn: 'Hahn (Güggel)', schwein: 'Schwein (Säuli)', schaf: 'Schaf', huhn: 'Huhn',
  frosch: 'Frosch', kraehe: 'Krähe', kirchenglocken: 'Kirchenglocken', wc: 'WC-Spülung', baby: 'Weinendes Baby', niesen: 'Niesen',
  schnarchen: 'Schnarchen', klopfen: 'Klopfen an der Tür', tastatur: 'Tippen auf der Tastatur',
  wecker: 'Wecker', staubsauger: 'Staubsauger', glas: 'Zerbrechendes Glas', helikopter: 'Helikopter', kettensaege: 'Kettensäge',
  sirene: 'Sirene', hupe: 'Autohupe', zug: 'Zug', gewitter: 'Gewitter mit Donner', applaus: 'Applaus', feuerwerk: 'Feuerwerk',
  handsaege: 'Handsäge', husten: 'Husten',
  vogel: 'Vogelgezwitscher', uhr: 'Tickende Uhr', meer: 'Meeresrauschen', grillen: 'Grillenzirpen', insekt: 'Summendes Insekt (Biene oder Fliege)', schlitten: 'Schlittenglöckli', jingle: 'Lied: Jingle Bells',
  tannenbaum: 'Lied: O Tannenbaum', stillenacht: 'Lied: Stille Nacht',
};
