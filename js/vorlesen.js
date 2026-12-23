// Vorlesen mit der Stimme des Geräts: kostenlos und ohne Server.
import { daten } from './speicher.js';

const synth = window.speechSynthesis;
export const kannVorlesen = Boolean(synth && window.SpeechSynthesisUtterance);
let satz = null, wartet = null, beiEnde = null, bereit = false;

function stimme() {
  const de = synth.getVoices().filter((v) => /^de/i.test(v.lang));
  const lokal = (l) => l.find((v) => v.localService) || l[0];
  return lokal(de.filter((v) => /CH/i.test(v.lang))) || lokal(de.filter((v) => /DE/i.test(v.lang))) || de[0] || null;
}
if (kannVorlesen) synth.getVoices(); // stösst das Laden der Stimmen an

export function vorleseStopp() {
  clearTimeout(wartet); wartet = null;
  const f = beiEnde; beiEnde = null; satz = null; f?.();
  if (kannVorlesen && (synth.speaking || synth.pending)) synth.cancel();
}

export function vorlesen(text, { fertig = null, fehler = null } = {}) {
  vorleseStopp();
  if (!kannVorlesen) { fehler?.('Dieser Browser kann nicht vorlesen.'); return; }
  const v = stimme();
  if (!v && synth.getVoices().length) { fehler?.('Auf diesem Gerät ist keine deutsche Stimme installiert.'); return; }
  const u = new SpeechSynthesisUtterance(text.replace(/[«»]/g, '').replace(/(\d) ms\b/g, '$1 Millisekunden'));
  u.lang = v?.lang || 'de-DE'; if (v) u.voice = v;
  u.rate = 0.98; u.volume = Math.max(0.05, daten.einst.laut / 100);
  satz = u; beiEnde = fertig;
  const aus = () => { if (satz !== u) return; satz = null; beiEnde = null; fertig?.(); };
  u.onend = aus;
  u.onerror = (e) => { const meins = satz === u; aus(); if (meins && !['interrupted', 'canceled'].includes(e.error)) fehler?.('Das Vorlesen hat nicht geklappt. Tippe nochmals.'); };
  synth.speak(u);
}

export function vorlesenGleich(text, ms) {
  vorleseStopp();
  if (daten.einst.laut === 0) return;
  wartet = setTimeout(() => vorlesen(text), ms);
}

// iOS spricht erst nach einer Berührung: beim ersten Tipp einmal lautlos anstossen
export function vorleseStart() {
  if (!kannVorlesen) return;
  document.addEventListener('click', () => {
    if (bereit || !daten.einst.vorlesen) return;
    bereit = true;
    if (synth.speaking || synth.pending) return;
    const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'de-DE'; synth.speak(u);
  }, { capture: true });
  addEventListener('pagehide', vorleseStopp);
}
