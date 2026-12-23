// QR-Codes erstellen (PNG, SVG, ZIP, Druck) und Karten mit der Kamera lesen.
import { daten, sichern } from './speicher.js';
import { effekt } from './audio.js';
import { h, knopf, absatz, gehe, meldung, bild } from './kern.js';
import { QR_LISTE } from './inhalte.js';

const geladen = new Map();
function bibliothek(name) {
  if (!geladen.has(name)) {
    geladen.set(name, new Promise((ok, nein) => {
      const x = document.createElement('script'); x.src = `lib/${name}.js`;
      x.onload = ok; x.onerror = () => { geladen.delete(name); x.remove(); nein(new Error('Ein Teil der App fehlt noch. Öffne sie einmal mit Internet.')); };
      document.head.append(x);
    }));
  }
  return geladen.get(name);
}

const eigene = () => new URL('./', location.href.split(/[?#]/)[0]).href;
export function basisPruefen(roh) {
  let t = roh.trim();
  if (!t) throw new Error('Gib die Adresse deiner App ein.');
  if (!/^[a-z]+:\/\//i.test(t)) t = `https://${t}`;
  let u; try { u = new URL(t); } catch { throw new Error('Das ist keine gültige Adresse. Beispiel: https://name.github.io/kei-haemmige/'); }
  if (!/^https?:$/.test(u.protocol)) throw new Error('Die Adresse muss mit https:// beginnen.');
  if (/^(www\.)?github\.com$/i.test(u.hostname)) throw new Error('Das ist die Adresse des Repositorys. Gesucht ist die Adresse der Website, sie endet auf github.io.');
  if (!u.hostname.includes('.') && u.hostname !== 'localhost') throw new Error('Das ist keine gültige Adresse. Beispiel: https://name.github.io/kei-haemmige/');
  let p = u.pathname.replace(/index\.html$/i, ''); if (!p.endsWith('/')) p += '/';
  if (u.protocol !== 'https:' || /^(localhost|127\.|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)|\.local$/.test(u.hostname) || /(^|\.)(claude\.ai|claude\.site|claudeusercontent\.com|anthropic\.com|githubpreview\.dev|github\.dev|ngrok[\w-]*\.\w+)$/i.test(u.hostname)) throw new Error('Das ist eine Test- oder Vorschau-Adresse. Trage die endgültige Adresse von GitHub Pages ein, zum Beispiel https://name.github.io/kei-haemmige/');
  return { url: u.origin + p };
}

// Eigene Adresse nur vorschlagen, wenn sie keine Vorschau ist
const endgueltig = () => { try { return basisPruefen(eigene()).url; } catch { return ''; } };

function matrix(text) { const q = window.qrcode(0, 'M'); q.addData(text); q.make(); return q; }
function alsSvg(q, titel) {
  const n = q.getModuleCount(), r = 4; let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) { let b = 1; while (x + b < n && q.isDark(y, x + b)) b++; d += `M${x + r} ${y + r}h${b}v1h-${b}z`; x += b - 1; }
  const g = n + 2 * r;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g} ${g}" width="1000" height="1000" shape-rendering="crispEdges"><title>${titel}</title><path fill="#fff" d="M0 0h${g}v${g}H0z"/><path fill="#000" d="${d}"/></svg>`;
}
function alsPng(q) {
  const n = q.getModuleCount(), g = n + 8, k = Math.ceil(1000 / g), c = document.createElement('canvas');
  c.width = c.height = g * k; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
  for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) if (q.isDark(y, i)) x.fillRect((i + 4) * k, (y + 4) * k, k, k);
  const roh = atob(c.toDataURL('image/png').split(',')[1]);
  return Uint8Array.from(roh, (z) => z.charCodeAt(0));
}

// Kleines ZIP ohne Kompression
const crcTab = Array.from({ length: 256 }, (_, i) => { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (d) => { let c = 0xFFFFFFFF; for (const x of d) c = crcTab[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(dateien) {
  const teile = [], verz = []; let pos = 0;
  const t = new Date(), zeit = (t.getHours() << 11) | (t.getMinutes() << 5) | (t.getSeconds() >> 1), tag = ((t.getFullYear() - 1980) << 9) | ((t.getMonth() + 1) << 5) | t.getDate();
  const kopf = (len, f) => { const b = new DataView(new ArrayBuffer(len)); f(b); return new Uint8Array(b.buffer); };
  for (const [name, d] of dateien) {
    const nb = new TextEncoder().encode(name), c = crc(d), start = pos;
    const gemeinsam = (b, o) => { b.setUint16(o, 20, true); b.setUint16(o + 2, 0x800, true); b.setUint16(o + 6, zeit, true); b.setUint16(o + 8, tag, true); b.setUint32(o + 10, c, true); b.setUint32(o + 14, d.length, true); b.setUint32(o + 18, d.length, true); b.setUint16(o + 22, nb.length, true); };
    const lokal = kopf(30, (b) => { b.setUint32(0, 0x04034b50, true); gemeinsam(b, 4); });
    teile.push(lokal, nb, d); pos += 30 + nb.length + d.length;
    verz.push(kopf(46, (b) => { b.setUint32(0, 0x02014b50, true); b.setUint16(4, 20, true); gemeinsam(b, 6); b.setUint32(42, start, true); }), nb);
  }
  const vl = verz.reduce((a, x) => a + x.length, 0);
  return new Blob([...teile, ...verz, kopf(22, (b) => { b.setUint32(0, 0x06054b50, true); b.setUint16(8, dateien.length, true); b.setUint16(10, dateien.length, true); b.setUint32(12, vl, true); b.setUint32(16, pos, true); })], { type: 'application/zip' });
}

const istIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
async function ausgeben(blob, name) {
  if (istIOS() && navigator.canShare) {
    const f = new File([blob], name, { type: blob.type });
    if (navigator.canShare({ files: [f] })) {
      try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
  }
  const u = URL.createObjectURL(blob), a = h('a', { href: u, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000);
  meldung(`${name} wurde heruntergeladen.`);
}

export async function qrSeite(s, b) {
  const feld = h('input', { type: 'url', id: 'basis', value: daten.einst.basis || endgueltig(), placeholder: 'https://name.github.io/kei-haemmige/', inputMode: 'url', autocapitalize: 'off', autocomplete: 'off', spellcheck: false });
  const fehler = h('p', { className: 'fehlertext', role: 'alert' }), liste = h('div', { className: 'qr-liste' }), alle = h('div', { className: 'stapel kein-druck' }), adressen = h('section', { className: 'block', hidden: true });
  try { await bibliothek('qrcode'); } catch (e) { b.append(absatz(e.message)); return; }
  if (s.tot) return;
  const baue = () => {
    let p; fehler.textContent = '';
    try { p = basisPruefen(feld.value); } catch (e) { fehler.textContent = e.message; liste.replaceChildren(); alle.replaceChildren(); adressen.hidden = true; return false; }
    feld.value = p.url;
    daten.einst.basis = p.url === eigene() ? '' : p.url; sichern();
    const codes = QR_LISTE.map(({ id, name, kennung, karten }) => { const url = `${p.url}?spiel=${id}`; return { id, name, kennung, karten, url, q: matrix(url) }; });
    liste.replaceChildren(...codes.map((c) => h('article', { className: 'qr' }, h('div', { className: 'qr-bild', svg: alsSvg(c.q, c.name), role: 'img', 'aria-label': `QR-Code ${c.name}` }), h('h3', {}, c.name), h('p', { className: 'kennung' }, c.karten ? `${c.kennung}, ${c.karten.includes('bis') ? 'Karten' : 'Karte'} ${c.karten}` : c.kennung), h('a', { href: c.url, className: 'qr-url', klick: (e) => { if (c.url.startsWith(eigene())) { e.preventDefault(); gehe(c.id); } } }, c.url),
      h('div', { className: 'zweier kein-druck' }, knopf('PNG', () => ausgeben(new Blob([alsPng(c.q)], { type: 'image/png' }), `qr-${c.id}.png`), 'leise klein'), knopf('SVG', () => ausgeben(new Blob([alsSvg(c.q, c.name)], { type: 'image/svg+xml' }), `qr-${c.id}.svg`), 'leise klein')))));
    const csv = `\ufeffKennung;Name;Karten;Adresse;PNG;SVG\r\n${codes.map((c) => [c.kennung, c.name, c.karten, c.url, `png/qr-${c.id}.png`, `svg/qr-${c.id}.svg`].join(';')).join('\r\n')}\r\n`;
    const text = codes.map((c) => `${c.kennung}\t${c.name}\t${c.karten ? `${c.karten.includes('bis') ? 'Karten' : 'Karte'} ${c.karten}` : ''}\t${c.url}`).join('\n');
    adressen.replaceChildren(h('h2', {}, 'Alle Adressen'), h('div', { className: 'adressliste' }, codes.map((c) => h('p', {}, h('strong', {}, c.name), h('small', {}, c.kennung), c.karten && h('em', {}, `${c.karten.includes('bis') ? 'Karten' : 'Karte'} ${c.karten}, alle mit demselben Code`.replace(/^(Karte \d+),.*/, '$1')), h('span', {}, c.url)))),
      h('div', { className: 'zweier kein-druck' }, knopf('Liste kopieren', async () => {
        try { await navigator.clipboard.writeText(text); meldung('Adressliste kopiert.'); } catch { meldung('Kopieren ist hier nicht möglich. Lade die Liste als CSV herunter.', 'fehler'); }
      }, 'gold klein'), knopf('Als CSV laden', () => ausgeben(new Blob([csv], { type: 'text/csv' }), 'qr-adressen.csv'), 'leise klein')));
    adressen.hidden = false;
    alle.replaceChildren(knopf('Alle als ZIP herunterladen', () => {
      const te = new TextEncoder();
      ausgeben(zip(codes.flatMap((c) => [[`png/qr-${c.id}.png`, alsPng(c.q)], [`svg/qr-${c.id}.svg`, te.encode(alsSvg(c.q, c.name))]]).concat([['adressen.csv', te.encode(csv)], ['adressen.txt', te.encode(text)]])), 'qr-codes-kei-haemmige.zip');
    }, 'gruen'), knopf('Drucken', () => print(), 'leise'));
    return true;
  };
  b.append(h('form', { className: 'block kein-druck', noValidate: true, onsubmit: (e) => { e.preventDefault(); feld.blur(); effekt('tipp'); if (baue() && !fehler.textContent) meldung('QR-Codes aktualisiert.'); } },
    h('label', { htmlFor: 'basis' }, 'Adresse der App'), feld, fehler, h('button', { type: 'submit', className: 'knopf gold' }, 'QR-Codes aktualisieren'),
    absatz('Prüfe die Adresse, bevor du druckst: Danach dürfen sich Konto- und Repository-Name nicht mehr ändern.', 'klein')), alle, adressen, liste);
  if (feld.value) baue(); else fehler.textContent = 'Trage die endgültige Adresse deiner App auf GitHub Pages ein.';
}

// ==== Karte scannen ====
export async function scanSeite(s, b) {
  const text = h('p', { className: 'mitte', role: 'status' }, 'Kamera wird gestartet …');
  const video = h('video', { muted: true, autoplay: true }); video.setAttribute('playsinline', ''); video.setAttribute('muted', '');
  const rahmen = h('div', { className: 'sucher' }, video, h('span', { className: 'sucher-ecken', 'aria-hidden': 'true' }));
  const raus = () => h('div', { className: 'stapel' }, knopf('Minispiel von Hand wählen', () => gehe('minispiele'), 'leise'));
  b.append(rahmen, text, raus());
  const problem = (t) => { b.replaceChildren(h('div', { className: 'ergebnis neutral' }, h('span', { className: 'figur', svg: bild.symbole.scan }), h('h2', {}, 'Kamera nicht verfügbar'), absatz(t)), raus()); };
  if (!navigator.mediaDevices?.getUserMedia) { problem('Dieser Browser gibt die Kamera nicht frei. Scanne den Code mit der normalen Kamera-App.'); return; }
  let strom;
  try {
    await bibliothek('jsQR');
    strom = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
  } catch (e) {
    if (!s.tot) problem(e.name === 'NotAllowedError' ? 'Die Kamera wurde nicht erlaubt. Du kannst das in den Einstellungen des Geräts bei Safari ändern oder den Code mit der Kamera-App scannen.' : e.name === 'NotFoundError' ? 'An diesem Gerät wurde keine Kamera gefunden.' : e.message || 'Die Kamera konnte nicht gestartet werden.');
    return;
  }
  const aus = () => strom.getTracks().forEach((t) => t.stop());
  if (s.tot) { aus(); return; }
  s.frei(aus);
  s.beiUnterbruch = () => { gehe('heim'); };
  video.srcObject = strom; video.play().catch(() => {});
  text.textContent = 'Halte den QR-Code der Karte in den Rahmen.';
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  s.interval(() => {
    if (video.readyState < 2 || !video.videoWidth) return;
    const k = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
    c.width = video.videoWidth * k; c.height = video.videoHeight * k; x.drawImage(video, 0, 0, c.width, c.height);
    const f = window.jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' });
    if (!f?.data) return;
    let id = null; try { id = new URL(f.data).searchParams.get('spiel'); } catch { /* kein Link */ }
    if (QR_LISTE.some((q) => q.id === id)) { effekt('gut'); gehe(id, { ersetzen: true }); } else text.textContent = 'Dieser Code gehört nicht zum Spiel. Probiere eine andere Karte.';
  }, 180);
}
