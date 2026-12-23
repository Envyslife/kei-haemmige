// Alle Illustrationen als SVG: flache Farben, schwarze Konturen.
const T = '#201A17', R = '#C01A1C', G = '#0A4F18', O = '#F6BC22', C = '#FFF9EC', H = '#E7898A', B = '#8A5A35';

const svg = (inhalt, vb = '0 0 64 64') =>
  `<svg viewBox="${vb}" aria-hidden="true" focusable="false" fill="none" stroke="${T}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round">${inhalt}</svg>`;

const farben = [[R, O], [G, O], [O, R], [C, G], [G, C], [R, C]];
const paket = (a, b) => `
  <rect x="11" y="29" width="42" height="28" rx="3" fill="${a}"/><rect x="27" y="29" width="10" height="28" fill="${b}"/>
  <rect x="7" y="20" width="50" height="12" rx="3" fill="${a}"/><rect x="26" y="20" width="12" height="12" fill="${b}"/>
  <path d="M32 20C24 5 10 8 13 15c2 5 12 5 19 5Z" fill="${b}"/><path d="M32 20C40 5 54 8 51 15c-2 5-12 5-19 5Z" fill="${b}"/><circle cx="32" cy="19" r="4" fill="${b}"/>`;

export const paeckli = (i = 0) => svg(paket(...farben[i % farben.length]));

export const stern = svg(`<path d="M32 6l7.6 16.2 17.8 2.3-13 12.3 3.3 17.6L32 45.700l-15.700 8.700 3.300-17.600-13-12.300 17.800-2.300Z" fill="${O}"/>`);
export const flocke = svg(`<g stroke-width="3"><path d="M32 8v48M11.200 20l41.600 24M52.800 20 11.200 44"/><path d="M26 12l6 6 6-6M26 52l6-6 6 6M12 27l8-2-2-8M52 37l-8 2 2 8M12 37l8 2-2 8M52 27l-8-2 2-8"/></g>`);

export const symbole = {
  rad: svg(`<circle cx="32" cy="35" r="24" fill="${C}"/>
    <path d="M32 35V11A24 24 0 0 1 52.800 23Z" fill="${R}"/><path d="M32 35l20.800 12A24 24 0 0 1 32 59Z" fill="${O}"/><path d="M32 35 11.200 47a24 24 0 0 1 0-24Z" fill="${G}"/>
    <path d="M32 35V11M32 35l20.800-12M32 35l20.800 12M32 35v24M32 35 11.200 47M32 35 11.200 23"/><circle cx="32" cy="35" r="5" fill="${C}"/><path d="M26 4h12l-6 12Z" fill="${O}"/>`),
  mystery: svg(`<path d="M13 58V22C13 2 51 2 51 22v36Z" fill="${R}"/><path d="M20 58V24c0-13 24-13 24 0v34" fill="${G}"/><circle cx="32" cy="30" r="7.500" stroke="${T}" stroke-width="7.500"/><circle cx="32" cy="30" r="7.500" stroke="#4E9A6B" stroke-width="3"/><path d="M27 38l5-2 5 2-1 5-4-3-4 3Z" fill="${O}" stroke-width="2"/><circle cx="39" cy="46" r="1.800" fill="${O}"/><path d="M8 58h48"/>`),
  pantomime: svg(`<circle cx="32" cy="34" r="20" fill="${C}"/><path d="M12 26C14 6 50 6 52 26Z" fill="${T}"/><path d="M32 9c-3-5 5-6 3-1" fill="${T}"/><path d="M23 29v9M41 29v9" stroke-width="4"/><path d="M20 26c2-2 5-2 6 0M38 26c1-2 4-2 6 0"/><circle cx="18.500" cy="41" r="3.500" fill="${H}" stroke="none"/><circle cx="45.500" cy="41" r="3.500" fill="${H}" stroke="none"/><path d="M27 45c3 3 7 3 10 0" stroke="${R}" stroke-width="3.500"/><path d="M20 55l12 4 12-4-2 6H22Z" fill="${R}"/>`),
  geraeusch: svg(`<path d="M8 25h10l15-12v38L18 39H8Z" fill="${O}"/><path d="M18 25v14"/><path d="M41 24c5 5 5 11 0 16M48 17c9 9 9 21 0 30" stroke="${T}" stroke-width="3.400"/>`),
  reaktion: svg(`<path d="M37 4 13 36h15l-5 24 28-35H35Z" fill="${O}"/>`),
  bombe: svg(`<g transform="translate(0 4)">${paket(R, O)}</g><path d="M36 22c4-8 8-12 14-12"/><path d="M53 3l1 4 5-1-3 4 4 3-5 1-1 5-3-4-4 2 1-5-4-2 5-1Z" fill="${O}" stroke-width="2"/>`),
  roulette: svg(`<circle cx="32" cy="18" r="9" fill="${O}"/><path d="M16 46c0-22 32-22 32 0Z" fill="${G}"/><circle cx="13" cy="28" r="6.500" fill="${C}"/><circle cx="51" cy="28" r="6.500" fill="${C}"/><path d="M2 48c0-16 20-16 21-3M62 48c0-16-20-16-21-3" fill="${C}"/><path d="M16 46h32"/><path d="M27 60l5-8 5 8Z" fill="${R}"/>`),
  zahl: svg(`<path d="M8 14h48v36H8Z" fill="${C}" transform="rotate(-5 32 32)"/><g stroke="none" fill="${R}" font-family="Grandstander" font-weight="800" font-size="25" text-anchor="middle"><text x="32" y="41" transform="rotate(-5 32 32)">42</text></g><path d="M14 9l4 8M46 6l4 8"/>`),
  schere: svg(`<path d="M14 6l22 32M50 6 28 38" stroke-width="9"/><path d="M14 6l22 32M50 6 28 38" stroke="${C}" stroke-width="4"/><circle cx="21" cy="47" r="8.500" stroke-width="8"/><circle cx="43" cy="47" r="8.500" stroke-width="8"/><circle cx="21" cy="47" r="8.500" stroke="${R}" stroke-width="3.500"/><circle cx="43" cy="47" r="8.500" stroke="${R}" stroke-width="3.500"/><circle cx="32" cy="32" r="2" fill="${T}"/>`),
  wuerfel: svg(`<rect x="7" y="19" width="33" height="33" rx="7" fill="${R}" transform="rotate(-9 23 35)"/><g fill="${C}" stroke="none"><circle cx="15" cy="29" r="3"/><circle cx="23.500" cy="35.500" r="3"/><circle cx="32" cy="42" r="3"/></g><rect x="33" y="8" width="24" height="24" rx="5" fill="${C}" transform="rotate(12 45 20)"/><g fill="${T}" stroke="none"><circle cx="41" cy="13" r="2.200"/><circle cx="50" cy="15" r="2.200"/><circle cx="39.500" cy="25" r="2.200"/><circle cx="48.500" cy="27" r="2.200"/></g>`),
  finale: svg(`<path d="M32 13 19 28h6L13 42h7L9 55h46L44 42h7L39 28h6Z" fill="${G}"/><rect x="27" y="55" width="10" height="6" fill="${B}"/><path d="M32 2l2.600 5.200 5.700.7-4.200 4 1.100 5.700-5.200-2.800-5.200 2.800 1.100-5.700-4.200-4 5.700-.7Z" fill="${O}" stroke-width="2"/><g stroke-width="2"><circle cx="27" cy="34" r="2.600" fill="${R}"/><circle cx="37" cy="39" r="2.600" fill="${O}"/><circle cx="24" cy="48" r="2.600" fill="${O}"/><circle cx="41" cy="50" r="2.600" fill="${R}"/></g>`),
  start: paeckli(0),
  chloe: '<img src="bilder/chloe.png" alt="" width="527" height="504">',
  regeln: svg(`<path d="M10 10c8-3 16-2 22 3 6-5 14-6 22-3v42c-8-3-16-2-22 3-6-5-14-6-22-3Z" fill="${C}"/><path d="M32 13v42M17 22c4-1 7 0 10 1M17 31c4-1 7 0 10 1M37 23c3-1 6-2 10-1M37 32c3-1 6-2 10-1"/>`),
  einstellungen: svg(`<path d="M8 18h48M8 32h48M8 46h48" stroke-width="4"/><circle cx="22" cy="18" r="6" fill="${R}"/><circle cx="43" cy="32" r="6" fill="${O}"/><circle cx="28" cy="46" r="6" fill="#3F8D62"/>`),
  scan: svg(`<path d="M8 20V8h12M44 8h12v12M56 44v12H44M20 56H8V44" stroke-width="4"/><rect x="18" y="18" width="11" height="11" fill="${R}"/><rect x="35" y="18" width="11" height="11" fill="${G}"/><rect x="18" y="35" width="11" height="11" fill="${O}"/><path d="M36 36h4v4h6M36 46h3M46 46v.1" stroke-width="4"/>`),
  personen: svg(`<circle cx="22" cy="20" r="9" fill="${O}"/><circle cx="43" cy="24" r="8" fill="${C}"/><path d="M5 54c0-28 34-28 34 0Z" fill="${R}"/><path d="M39 54h20c0-20-16-22-24-13 3 4 4 8 4 13Z" fill="${G}"/>`),
  tausch: svg(`<path d="M8 24h36v-9l13 15-13 15" fill="none" stroke-width="0"/><path d="M8 17h30V8l18 14-18 14v-9H8Z" fill="${G}"/><path d="M56 41H26v-7L8 46l18 13v-8h30Z" fill="${O}"/>`),
};

export const pfote = svg('<g fill="#201A17" stroke="none"><ellipse cx="32" cy="42" rx="14" ry="11.500"/><ellipse cx="12.500" cy="29" rx="5.500" ry="7.500" transform="rotate(-24 12.500 29)"/><ellipse cx="24.500" cy="17" rx="5.500" ry="8" transform="rotate(-8 24.500 17)"/><ellipse cx="39.500" cy="17" rx="5.500" ry="8" transform="rotate(8 39.500 17)"/><ellipse cx="51.500" cy="29" rx="5.500" ry="7.500" transform="rotate(24 51.500 29)"/></g>');
export const tonAn = svg(`<path d="M8 25h10l15-12v38L18 39H8Z" fill="${C}"/><path d="M42 24c4 5 4 11 0 16M50 18c7 8 7 20 0 28"/>`);
export const tonAus = svg(`<path d="M8 25h10l15-12v38L18 39H8Z" fill="${C}"/><path d="M42 25l14 14M56 25 42 39"/>`);
export const pfeilZurueck = svg('<path d="M38 12 18 32l20 20" stroke-width="7"/>');

const augen = { 1: [[32, 32]], 2: [[20, 20], [44, 44]], 3: [[19, 19], [32, 32], [45, 45]], 4: [[20, 20], [44, 20], [20, 44], [44, 44]], 5: [[19, 19], [45, 19], [32, 32], [19, 45], [45, 45]], 6: [[20, 17], [44, 17], [20, 32], [44, 32], [20, 47], [44, 47]] };
export const wuerfel = (n, farbe = C) => svg(`<rect x="5" y="5" width="54" height="54" rx="12" fill="${farbe}"/><g fill="${farbe === C ? T : C}" stroke="none">${(augen[n] || []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`).join('')}</g>`);

// Glücksrad: 12 Felder, die sechs Ergebnisse je zweimal
export function rad(felder) {
  const f = { rot: R, gold: O, gruen: G, creme: C }, n = felder.length, w = 360 / n, r = 142;
  const pt = (g, q) => { const a = (g - 90) * Math.PI / 180; return `${(150 + q * Math.cos(a)).toFixed(2)} ${(150 + q * Math.sin(a)).toFixed(2)}`; };
  const seg = felder.map((x, i) => {
    const m = i * w, hell = x.farbe === 'rot' || x.farbe === 'gruen';
    return `<path d="M150 150L${pt(m - w / 2, r)}A${r} ${r} 0 0 1 ${pt(m + w / 2, r)}Z" fill="${f[x.farbe]}"/>
      <text x="150" y="150" transform="rotate(${m - 90} 150 150) translate(${r - 10} 5)" text-anchor="end" fill="${hell ? C : T}" stroke="none">${x.kurz}</text>
      <circle cx="${pt(m - w / 2, r).split(' ')[0]}" cy="${pt(m - w / 2, r).split(' ')[1]}" r="4.500" fill="${C}" stroke-width="2.200"/>`;
  }).join('');
  return svg(`${seg}<circle cx="150" cy="150" r="24" fill="${C}"/><g transform="translate(134 133) scale(.5)">${paket(R, O)}</g>`, '0 0 300 300');
}

export const explosion = svg(`<path d="M50 4l8 20 19-13-4 22 23-1-18 15 19 13-23 3 7 22-20-11-6 23-11-20-17 16 1-24-23 4 14-18L1 44l22-5-9-21 21 9Z" fill="${O}"/><path d="M50 27l4 12 12-5-5 12 11 5-12 4 3 11-12-6-6 10-3-12-12 2 7-10-9-8 12-1Z" fill="${R}"/>`, '0 0 100 100');

// Türblatt für die Mystery-Türen
export const tuerblatt = (i) => {
  const a = [R, G, O][i], b = [G, R, G][i];
  return svg(`<path d="M4 136V46C4-8 96-8 96 46v90Z" fill="${a}"/><path d="M14 126V50c0-44 72-44 72 0v76Z" fill="none" stroke-width="2"/>
    <circle cx="50" cy="56" r="19" stroke-width="15"/><circle cx="50" cy="56" r="19" stroke="${i === 1 ? '#7DBB8F' : '#3F8D62'}" stroke-width="9"/>
    <g stroke-width="1.800"><circle cx="35" cy="45" r="3.200" fill="${i === 0 ? O : R}"/><circle cx="65" cy="45" r="3.200" fill="${i === 0 ? O : R}"/><circle cx="50" cy="37" r="3.200" fill="${i === 0 ? O : R}"/></g>
    <path d="M50 74c-8-9-17-6-15 0s10 4 15 0c8-9 17-6 15 0s-10 4-15 0l-7 13M50 74l7 13" fill="${i === 0 ? O : b === G ? R : R}" stroke-width="2.200"/>
    <circle cx="80" cy="96" r="4.500" fill="${i === 2 ? C : O}"/><text x="50" y="119" text-anchor="middle" stroke="none" fill="${i === 2 ? T : C}" font-size="22">${i + 1}</text>`, '0 0 100 140');
};
