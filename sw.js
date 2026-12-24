// Offline-Speicher. Nach Änderungen an HTML, CSS, JS oder Ton: VERSION erhöhen.
const VERSION = 'v8';
const SPEICHER = `kei-haemmige-${VERSION}`;
const DATEIEN = [
  './',
  'audio/applaus.mp3',
  'audio/baby.mp3',
  'audio/feuerwerk.mp3',
  'audio/frosch.mp3',
  'audio/gewitter.mp3',
  'audio/glas.mp3',
  'audio/grillen.mp3',
  'audio/hahn.mp3',
  'audio/handsaege.mp3',
  'audio/helikopter.mp3',
  'audio/huhn.mp3',
  'audio/hund.mp3',
  'audio/hupe.mp3',
  'audio/husten.mp3',
  'audio/insekt.mp3',
  'audio/jingle.mp3',
  'audio/katze.mp3',
  'audio/kettensaege.mp3',
  'audio/kirchenglocken.mp3',
  'audio/klopfen.mp3',
  'audio/kraehe.mp3',
  'audio/kuh.mp3',
  'audio/meer.mp3',
  'audio/niesen.mp3',
  'audio/schaf.mp3',
  'audio/schlitten.mp3',
  'audio/schnarchen.mp3',
  'audio/schwein.mp3',
  'audio/sirene.mp3',
  'audio/staubsauger.mp3',
  'audio/stillenacht.mp3',
  'audio/tannenbaum.mp3',
  'audio/tastatur.mp3',
  'audio/uhr.mp3',
  'audio/vogel.mp3',
  'audio/wc.mp3',
  'audio/wecker.mp3',
  'audio/zug.mp3',
  'bilder/apple-touch-icon.png',
  'bilder/chloe.png',
  'bilder/icon-192.png',
  'bilder/icon-512.png',
  'bilder/icon-maskable-512.png',
  'bilder/logo.png',
  'css/stil.css',
  'fonts/grandstander-latin-800-normal.woff2',
  'fonts/nunito-latin-600-normal.woff2',
  'fonts/nunito-latin-800-normal.woff2',
  'index.html',
  'js/app.js',
  'js/audio.js',
  'js/bilder.js',
  'js/inhalte.js',
  'js/kern.js',
  'js/paeckli.js',
  'js/qr.js',
  'js/seiten.js',
  'js/speicher.js',
  'js/spielbrett.js',
  'js/spiele.js',
  'js/tafel.js',
  'js/vorlesen.js',
  'lib/jsQR.js',
  'lib/qrcode.js',
  'manifest.webmanifest',
  'stimme/stimme.json',
  'stimme/stimme.mp3',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SPEICHER)
    .then((c) => c.addAll(DATEIEN.filter((d) => !d.startsWith('stimme/')).map((d) => new Request(d, { cache: 'reload' })))
      // Die grosse Stimmdatei darf fehlen, sie wird sonst beim ersten Vorlesen nachgeladen
      .then(() => c.addAll(DATEIEN.filter((d) => d.startsWith('stimme/'))).catch(() => {})))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((k) => Promise.all(k.filter((n) => n.startsWith('kei-haemmige-') && n !== SPEICHER).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const speicher = await caches.open(SPEICHER);
    // Jede ?spiel=-Adresse wird von derselben Startdatei bedient
    const treffer = await speicher.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true });
    if (treffer) {
      // Bilder im Hintergrund erneuern, damit ein ausgetauschtes Logo ohne neue VERSION ankommt
      if (url.pathname.includes('/bilder/')) {
        e.waitUntil(fetch(url.href, { cache: 'no-cache' }).then((a) => (a.ok ? speicher.put(url.href, a) : undefined)).catch(() => {}));
      }
      return treffer;
    }
    const antwort = await fetch(request);
    if (antwort.status === 200 && url.pathname.includes('/stimme/')) { const kopie = antwort.clone(); e.waitUntil(speicher.put(url.href, kopie)); }
    return antwort;
  })());
});
