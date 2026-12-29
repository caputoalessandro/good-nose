/* Carta strappata, retino e ritagli: ogni immagine è disegnata da codice.
   L'oggetto grande dice l'arte, quello piccolo il tema, il motivo sulla carta come è fatta l'opera. */
const INK = '#151515', PAPER = '#FFF6E4', GREY = '#E9E4DA';
const C = { verde: '#285C2B', blu: '#1D4C86', arancio: '#F78453', rosa: '#F8AFD6', giallo: '#EBF542', sabbia: '#F3DEB5', vino: '#6E1B3A' };
// fondo, titolo, testo di ogni arte
const LOOK = {
  film: [C.blu, C.giallo, PAPER], book: [C.verde, C.rosa, PAPER], comic: [C.arancio, INK, INK], music: [C.rosa, C.blu, INK],
  painting: [C.giallo, C.verde, INK], photo: [C.sabbia, C.vino, INK], sculpture: [C.vino, C.sabbia, PAPER]
};
let uid = 0, Q = 1; // Q: grana del retino, più grossa nelle immagini piccole
function rng(seed) { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
const f1 = n => n.toFixed(1);
function tear(pts, r, amp = 2.2, step = 5) {
  let d = '';
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, L / step | 0), nx = (q[1] - p[1]) / L, ny = -(q[0] - p[0]) / L; let drift = 0;
    for (let k = 0; k < n; k++) { drift = drift * .7 + (r() - .5) * amp * 1.6; const t = k / n, o = drift + (r() - .5) * amp; d += (d ? 'L' : 'M') + f1(p[0] + (q[0] - p[0]) * t + nx * o) + ' ' + f1(p[1] + (q[1] - p[1]) * t + ny * o); }
  });
  return d + 'Z';
}
function sheet(pts, fill, seed, over = '', rim = PAPER) {
  const r = rng(seed), id = 's' + uid++, cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  const big = pts.map(([x, y]) => { const l = Math.hypot(x - cx, y - cy) || 1; return [x + (x - cx) / l * 5, y + (y - cy) / l * 5]; }), d = tear(pts, r);
  return `<path d="${tear(big, r, 3)}" fill="${rim}"/><clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/><g clip-path="url(#${id})">${over}</g>`;
}
function dots(x, y, w, h, c, f, g = 6) {
  g *= Q; let d = '';
  for (let j = 0, yy = y; yy < y + h; yy += g * .86, j++) for (let xx = x + (j % 2 ? g / 2 : 0); xx < x + w; xx += g) {
    const s = Math.max(0, Math.min(1, f((xx - x) / w, (yy - y) / h))) * g * .62;
    if (s > .35) d += `M${f1(xx - s)} ${f1(yy)}a${f1(s)} ${f1(s)} 0 1 0 ${f1(2 * s)} 0a${f1(s)} ${f1(s)} 0 1 0 ${f1(-2 * s)} 0`;
  }
  return `<path d="${d}" fill="${c}"/>`;
}
const star = (cx, cy, R, r2, n, fill) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, q = i % 2 ? r2 : R; d += (i ? 'L' : 'M') + f1(cx + Math.cos(a) * q) + ' ' + f1(cy + Math.sin(a) * q); } return `<path d="${d}Z" fill="${fill}"/>`; };
function cut(path, ink, box, f, o = {}) {
  const id = 'c' + uid++;
  return `<path d="${path}" fill="none" stroke="${PAPER}" stroke-width="9" stroke-linejoin="round"/><clipPath id="${id}"><path d="${path}" clip-rule="evenodd"/></clipPath><path d="${path}" fill="${o.fill || GREY}" fill-rule="evenodd"/><g clip-path="url(#${id})">${f ? dots(...box, o.dot || INK, f, o.g || 4.6) : ''}${ink}</g>`;
}
const ln = (d, w = 3, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const pf = (d, c = INK) => `<path d="${d}" fill="${c}"/>`;
const ci = (x, y, r, c = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const rad = (x, y) => Math.hypot(x - .5, y - .5);
/* Ritagli, tutti in un riquadro di circa 110 x 110 centrato in 0,0 */
const OBJ = {
  // arti
  vinyl: () => cut('M-50 0A50 50 0 1 0 50 0A50 50 0 1 0 -50 0Z', [44, 38, 32, 26].map(r => `<circle r="${r}" fill="none" stroke="#666" stroke-width="1.2"/>`).join('') + '<path d="M0 0L30 -44L46 -26Z" fill="#fff" opacity=".28"/>' + ci(0, 0, 17, C.arancio) + ci(0, 0, 3.5), 0, 0, { fill: '#1b1b1b' }),
  cassette: () => cut('M-54 -34H54V34H-54Z', pf('M-44 -26H44V8H-44Z', PAPER) + pf('M-30 -8H30V8H-30Z') + ci(-18, 0, 6, PAPER) + ci(18, 0, 6, PAPER) + pf('M-28 34L-22 18H22L28 34Z') + ln('M-38 -18H38', 3), [-54, -34, 108, 68], (x, y) => y * .9 - .1),
  book: () => cut('M-54 -34Q-26 -46 0 -32Q26 -46 54 -34V34Q26 22 0 36Q-26 22 -54 34Z', ln('M0 -32V36') + [-20, -10, 0, 10].map(y => ln(`M-44 ${y}Q-26 ${y - 7} -9 ${y + 3}M9 ${y + 3}Q26 ${y - 7} 44 ${y}`, 2.6)).join(''), [-54, -46, 108, 82], x => .75 - Math.abs(x - .5) * 3),
  books: () => cut('M-50 8H46V34H-50ZM-42 -16H54V8H-42ZM-50 -40H38V-16H-50Z', pf('M-50 8H-30V34H-50ZM34 -16H54V8H34ZM-50 -40H-38V-16H-50Z') + ln('M-50 8H50M-46 -16H50', 2.5), [-50, -40, 104, 74], x => x * .8 - .15),
  film: () => cut('M-30 -58H30V58H-30Z', pf('M-30 -58H30V58H-30Z', '#1b1b1b') + [-54, -40, -26, -12, 2, 16, 30, 44].map(y => pf(`M-26 ${y}h7v8h-7zM19 ${y}h7v8h-7z`, PAPER)).join('') + [-54, -17, 20].map((y, i) => pf(`M-14 ${y}H14V${y + 34}H-14Z`, GREY) + ci(-6 + i * 6, y + 17, 8)).join('')),
  clapper: () => cut('M-50 -18L40 -44L46 -26L-40 -4H50V42H-50Z', pf('M-50 -4H50V42H-50Z', '#1b1b1b') + pf('M-50 -18L40 -44L46 -26L-48 0Z') + pf('M-30 -24L-14 -28L-20 -12L-36 -8ZM2 -34L18 -38L12 -22L-4 -17ZM32 -42L40 -44L46 -26L28 -27Z', PAPER) + ln('M-38 12H38M-38 28H10', 2.5, GREY)),
  camera: () => cut('M-50 -24H-22L-14 -38H14L22 -24H50V36H-50Z', ci(0, 6, 25) + ci(0, 6, 18, '#777') + ci(0, 6, 10) + ci(6, 0, 4, '#fff') + ln('M-48 -14H-28', 5) + ci(38, -13, 4), [-50, -38, 100, 74], (x, y) => y * .8 - .05),
  polaroid: () => cut('M-38 -46H38V46H-38Z', pf('M-31 -39H31V24H-31Z', '#CFC9BD') + dots(-31, -39, 62, 63, INK, (x, y) => 1 - rad(x, y) * 2.1, 4.6), 0, 0, { fill: '#fff' }),
  balloon: () => cut('M-46 -8C-46 -48 46 -48 46 -8C46 22 12 26 -6 24L-26 44L-22 20C-38 14 -46 6 -46 -8Z', pf('M-4 -30H8L5 0H-1Z') + ci(2, 10, 5.5), [-46, -40, 92, 84], (x, y) => (y - .45) * .9, { fill: '#fff', dot: '#F0602F' }),
  panels: () => cut('M-42 -50H42V50H-42Z', pf('M-36 -44H36V-14H-36ZM-36 -8H-3V44H-36ZM3 -8H36V44H3Z') + pf('M-36 -44H20L-10 -14H-36Z', C.arancio) + ci(-19, 18, 11, C.giallo) + pf('M3 44L36 4V44Z', C.rosa) + star(16, -28, 12, 5, 9, '#fff'), 0, 0, { fill: '#fff' }),
  palette: () => cut('M-52 2C-52 -40 0 -48 34 -30C62 -14 54 10 34 10C18 10 14 18 20 30C24 42 6 44 -10 42C-38 38 -52 24 -52 2Z', ci(-30, 0, 9, '#F0602F') + ci(-14, -22, 9, C.giallo) + ci(14, -26, 9, C.rosa) + ci(36, -10, 8, C.blu) + ci(-16, 22, 7, PAPER), [-52, -46, 106, 90], x => .5 - x * .8),
  frame: () => cut('M-46 -50H46V50H-46Z', pf('M-34 -38H34V38H-34Z', C.arancio) + pf('M-34 38V8L-12 -12L6 10L18 0L34 16V38Z') + ci(16, -20, 9, C.giallo) + ln('M-46 -50L-34 -38M46 -50L34 -38M-46 50L-34 38M46 50L34 38', 2), [-46, -50, 92, 100], (x, y) => y * .9 - .1),
  bust: () => cut('M-6 -56C22 -60 32 -38 29 -20L38 -4L29 0L30 14C28 22 18 20 12 20V34C30 38 42 46 46 58H-46C-42 42 -28 40 -22 32V8C-38 -10 -36 -52 -6 -56Z', ln('M14 -22Q21 -27 27 -21M20 8Q26 6 30 8') + pf('M-6 -56C22 -60 32 -38 29 -30C14 -34 6 -26 2 -14C-4 -20 -12 -16 -10 -6C-14 2 -18 2 -22 8C-38 -10 -36 -52 -6 -56Z'), [-46, -58, 92, 118], x => .75 - x * 1.1),
  column: () => cut('M-34 -50H34V-38H26V38H36V50H-36V38H-26V-38H-34Z', [-16, -5, 6, 17].map(x => ln(`M${x} -34V34`, 3)).join('') + ln('M-34 -38H34M-36 38H36', 3), [-36, -50, 72, 100], x => x - .35),
  // temi
  eye: () => cut('M-58 0C-34 -36 34 -36 58 0C34 32 -34 32 -58 0Z', ci(0, 0, 24) + ci(0, 0, 17, '#8b8b8b') + ci(0, 0, 10) + ci(7, -8, 5, '#fff') + pf('M-58 -2C-34 -38 34 -38 58 -2C30 -26 -30 -26 -58 -2Z'), [-58, -36, 116, 72], x => Math.abs(x - .5) * 1.1 - .1),
  heart: () => cut('M0 44C-60 4 -48 -42 -20 -40C-8 -39 0 -28 0 -22C0 -28 8 -39 20 -40C48 -42 60 4 0 44Z', '', [-50, -42, 100, 88], (x, y) => x * .9 - .2, { fill: '#F0602F', dot: '#8E1F10' }),
  skull: () => cut('M-36 -10C-36 -56 36 -56 36 -10C36 6 28 14 20 18V38H-20V18C-28 14 -36 6 -36 -10Z', ci(-15, -8, 10) + ci(15, -8, 10) + pf('M0 4L6 16H-6Z') + ln('M-8 26V38M0 26V38M8 26V38', 2.5), [-36, -46, 72, 84], x => x * .8 - .3),
  moon: () => cut('M14 -46A46 46 0 1 0 40 26A38 38 0 1 1 14 -46Z', '', [-46, -46, 90, 96], (x, y) => y * .9 - .1, { fill: C.giallo, dot: '#A8A41A' }),
  towers: () => cut('M-48 44V-10H-22V-44H8V-20H22V-34H48V44Z', [[-40, 0], [-40, 16], [-14, -34], [-14, -18], [-14, -2], [-14, 14], [30, -22], [30, -6], [30, 10], [12, 0], [12, 16]].map(([x, y]) => pf(`M${x} ${y}h10v9h-10z`)).join(''), [-48, -44, 96, 88], x => x * .7 - .1),
  boat: () => cut('M-50 14H-4V-46L40 6H4V14H50L34 40H-34Z', pf('M-50 14H50L34 40H-34Z'), [-50, -46, 100, 90], x => x - .3),
  house: () => cut('M-44 -4L0 -44L44 -4V42H-44Z', pf('M-44 -4L0 -44L44 -4Z') + pf('M-10 42V14H10V42Z') + pf('M20 8h14v13h-14z'), [-44, -44, 88, 88], (x, y) => y * .6 - .2),
  plane: () => cut('M-50 -6L50 -40L14 42L-6 12Z', pf('M50 -40L-6 12L-10 36L4 24Z') + ln('M50 -40L-6 12', 2), 0, 0, { fill: '#fff' }),
  hand: () => cut('M-20 50V20L-40 -4C-44 -14 -34 -18 -28 -10L-18 2V-38C-18 -47 -6 -47 -6 -38V-10V-46C-6 -55 7 -55 7 -46V-10V-38C7 -47 19 -47 19 -38V-6V-26C19 -34 31 -34 31 -26V16C31 32 24 38 24 50Z', ln('M-6 -10V0M7 -10V0M19 -6V2', 2.5), [-42, -52, 74, 104], (x, y) => y * .8 - .15),
  lips: () => cut('M-52 0C-34 -22 -14 -30 0 -18C14 -30 34 -22 52 0C30 32 -30 32 -52 0Z', pf('M-52 0C-20 -8 20 -8 52 0C20 6 -20 6 -52 0Z'), [-52, -26, 104, 52], (x, y) => y * .9 - .1, { fill: '#F0602F', dot: '#8E1F10' }),
  crown: () => cut('M-46 34L-50 -26L-24 0L0 -40L24 0L50 -26L46 34Z', pf('M-46 20H46V34H-46Z') + ci(0, 4, 6) + ci(-26, 10, 4) + ci(26, 10, 4), [-50, -40, 100, 74], x => x * .6 - .2, { fill: C.giallo, dot: '#A8A41A' }),
  bolt: () => cut('M10 -52L-32 8H-4L-14 52L34 -12H4Z', '', [-32, -52, 66, 104], x => x * .8 - .2, { fill: C.giallo, dot: '#A8A41A' }),
  leaf: () => cut('M-40 42C-52 -20 0 -50 46 -44C52 6 20 50 -30 36L-38 48Z', ln('M-36 42L36 -34M-14 20L-20 -6M-14 20L14 22M8 -4L6 -28M8 -4L32 -4', 3, PAPER), 0, 0, { fill: '#3F7D3A' }),
  sun: () => star(0, 0, 57, 41, 16, PAPER) + star(0, 0, 50, 34, 16, '#F0602F') + ci(0, 0, 27, C.giallo) + dots(-24, -24, 48, 48, '#A8A41A', (x, y) => rad(x, y) > .5 ? 0 : x * .7, 4.6),
  wave: () => cut('M-54 40C-50 -10 -20 -44 14 -38C36 -34 42 -14 28 -4C26 -18 8 -18 6 0C4 20 30 28 54 28V40Z', ln('M-40 34C-36 2 -14 -22 8 -24M-24 36C-20 16 -10 0 0 -6', 3, PAPER), 0, 0, { fill: C.blu }),
  planet: () => cut('M-32 0A32 32 0 1 0 32 0A32 32 0 1 0 -32 0Z', '', [-32, -32, 64, 64], x => x - .2) + ln('M-54 16C-60 28 -20 16 12 0C42 -14 60 -28 52 -30', 10, PAPER) + ln('M-54 16C-60 28 -20 16 12 0C42 -14 60 -28 52 -30', 5),
  flame: () => cut('M0 -54C10 -30 36 -14 32 16C30 38 14 48 0 48C-18 48 -32 36 -32 14C-32 0 -22 -8 -18 -22C-8 -16 -6 -10 -4 -6C2 -20 4 -36 0 -54Z', pf('M0 6C6 16 16 20 14 32C12 42 -12 42 -14 32C-16 22 -4 18 0 6Z', C.giallo), [-32, -54, 66, 104], x => x * .8 - .2, { fill: '#F0602F', dot: '#8E1F10' }),
  cloud: () => cut('M-34 28C-58 26 -56 -4 -34 -6C-32 -34 6 -38 14 -16C36 -26 54 -4 44 10C52 22 42 28 32 28Z', '', [-54, -34, 106, 64], (x, y) => y - .35, { fill: '#fff' }),
  gear: () => star(0, 0, 55, 40, 10, PAPER) + star(0, 0, 49, 35, 10, INK) + ci(0, 0, 34) + ci(0, 0, 24, GREY) + dots(-22, -22, 44, 44, INK, (x, y) => rad(x, y) > .48 ? 0 : x * .7, 4.6) + ci(0, 0, 8),
  ghost: () => cut('M-32 46V-10C-32 -56 32 -56 32 -10V46L20 34L8 46L-4 34L-18 46Z', ci(-11, -12, 5.5) + ci(11, -12, 5.5) + pf('M-5 4H5V14H-5Z'), [-32, -46, 64, 92], x => x * .7 - .35, { fill: '#fff' }),
  hourglass: () => cut('M-32 -48H32V-38H26C26 -14 8 -8 8 0C8 8 26 14 26 38H32V48H-32V38H-26C-26 14 -8 8 -8 0C-8 -8 -26 -14 -26 -38H-32Z', pf('M-32 -48H32V-38H-32ZM-32 38H32V48H-32Z') + pf('M-18 -22H18L2 0V14L20 36H-20L-2 14V0Z', '#F0602F')),
  hammer: () => cut('M-40 -40H22L42 -22V-10H8V50H-10V-10H-40Z', pf('M-40 -40H22L42 -22V-10H-40Z'), [-12, -12, 22, 64], x => x),
  door: () => cut('M-30 48V-48H30V48Z', pf('M-22 48V-40H12L12 42Z') + ci(4, 4, 3.5, C.giallo) + pf('M12 -40H22V48H12Z', C.giallo), [-30, -48, 60, 96], () => .35),
  suitcase: () => cut('M-50 -20H-20V-34H20V-20H50V36H-50Z', pf('M-12 -20V-27H12V-20Z') + pf('M-36 -20H-26V36H-36ZM26 -20H36V36H26Z'), [-50, -34, 100, 72], (x, y) => y * .6 - .1, { fill: C.arancio, dot: '#8E1F10' }),
  chain: () => ['-26 0', '26 0'].map(t => `<g transform="translate(${t})"><rect x="-30" y="-19" width="60" height="38" rx="19" fill="none" stroke="${PAPER}" stroke-width="20"/><rect x="-30" y="-19" width="60" height="38" rx="19" fill="none" stroke="${INK}" stroke-width="11"/></g>`).join(''),
  flower: () => { const p = [0, 1, 2, 3, 4, 5].map(i => [Math.cos(i * 1.047) * 27, Math.sin(i * 1.047) * 27]); return p.map(q => ci(...q, 23, PAPER)).join('') + p.map(q => ci(...q, 18, C.rosa)).join('') + ci(0, 0, 15, '#F0602F') + dots(-14, -14, 28, 28, INK, (x, y) => rad(x, y) > .4 ? 0 : .5, 4.6); },
  hands: () => cut('M-54 -16L-26 -24L0 -12L26 -24L54 -16V20L28 26L6 36L-24 26L-54 20Z', ln('M0 -12L-16 6C-10 14 -2 10 4 4L28 24M-10 32L4 20M-26 -24V26', 3), [-54, -24, 108, 60], x => .7 - x * 1.4)
};
const ART_OBJ = { film: ['film', 'clapper'], book: ['book', 'books'], comic: ['balloon', 'panels'], music: ['vinyl', 'cassette'], painting: ['palette', 'frame'], photo: ['camera', 'polaroid'], sculpture: ['bust', 'column'] };
const THEME_OBJ = { memory: 'polaroid', time: 'hourglass', death: 'skull', love: 'heart', city: 'towers', night: 'moon', journey: 'boat', exile: 'suitcase', family: 'house', motherhood: 'house', childhood: 'plane', body: 'hand', desire: 'lips', identity: 'eye', women: 'lips', power: 'crown', 'war-violence': 'bolt', colonialism: 'boat', work: 'hammer', poverty: 'hand', nature: 'leaf', desert: 'sun', sea: 'wave', cosmos: 'planet', faith: 'flame', dream: 'cloud', machine: 'gear', image: 'eye', ghosts: 'ghost', isolation: 'door', friendship: 'hands', myth: 'sun', ruins: 'column', youth: 'flower', 'slavery-memory': 'chain' };

/* Un motivo per ciascuno dei 25 modi di fare. Riempie il riquadro 0,0 - 300,260 */
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const MOTIF = {
  'time-material': (c, r) => rep(9, i => `<ellipse cx="${150 + i * 4}" cy="${120 + i * 2}" rx="${190 - i * 20}" ry="${160 - i * 17}" fill="none" stroke="${c}" stroke-width="${3 + r() * 6}"/>`),
  light: c => rep(9, i => pf(`M40 10L${-60 + i * 60} 290L${-34 + i * 60} 290Z`, c)) + ci(40, 10, 40, c),
  ellipsis: (c, r) => rep(30, i => { const x = 25 + i % 6 * 50, y = 25 + (i / 6 | 0) * 52; return r() < .6 ? ci(x, y, 16, c) : ci(x, y, 3, c); }),
  'still-moving': c => rep(6, i => `<path d="M${20 + i * 46} 40h34v180h-34z" fill="none" stroke="${c}" stroke-width="5"/><path d="M-13 0H13" stroke="${c}" stroke-width="13" transform="translate(${37 + i * 46} 130) rotate(${i * 30})"/>`),
  repetition: c => rep(14, i => pf(`M${i * 22} 0h${2 + i * 1.25}v260h-${2 + i * 1.25}z`, c)),
  decay: (c, r) => rep(120, i => { const x = i % 12 * 25, y = (i / 12 | 0) * 26, k = x / 300; return r() > k ? pf(`M${f1(x + k * r() * 14)} ${f1(y + k * r() * 22)}h${f1(22 - k * 10)}v${f1(22 - k * 10)}h${f1(k * 10 - 22)}z`, c) : ''; }),
  drone: c => rep(8, i => ln(`M-10 ${18 + i * 32}C50 ${-6 + i * 32} 100 ${42 + i * 32} 160 ${18 + i * 32}S260 ${-6 + i * 32} 320 ${18 + i * 32}`, 9, c)),
  improvisation: (c, r) => { let d = 'M10 130'; for (let i = 0; i < 16; i++) d += `Q${f1(r() * 300)} ${f1(r() * 260)} ${f1(20 + i * 18)} ${f1(20 + r() * 220)}`; return ln(d, 5, c); },
  'jump-cut': (c, r) => rep(9, i => { const y = i * 28, w = Math.sqrt(Math.max(0, 125 ** 2 - (y + 14 - 126) ** 2)); return pf(`M${f1(150 - w + (r() - .5) * 90)} ${y}h${f1(2 * w)}v25h${f1(-2 * w)}z`, c); }),
  voices: (c, r) => rep(24, i => { const x = 25 + i % 6 * 50, y = 30 + (i / 6 | 0) * 62; return `<path d="M-20 0A20 20 0 0 1 20 0Z" fill="${c}" transform="translate(${x} ${y}) rotate(${(r() * 4 | 0) * 90})"/>`; }),
  wordless: (c, r) => ['M10 10H140V110H10Z', 'M155 10H290V70H155Z', 'M155 85H290V190H155Z', 'M10 125H140V250H10Z', 'M155 205H290V250H155Z'].map(d => `<path d="${d}" fill="none" stroke="${c}" stroke-width="7"/>`).join('') + ci(75, 60, 24, c) + ci(220, 138, 34, c) + ci(75, 190, 12, c),
  series: c => rep(20, i => { const x = 6 + i % 5 * 60, y = 8 + (i / 5 | 0) * 64; return pf(`M${x} ${y}h50v52h-50z`, i % 3 ? c : 'none') + (i % 3 ? '' : `<path d="M${x + 3} ${y + 3}h44v46h-44z" fill="none" stroke="${c}" stroke-width="6"/>`); }),
  scale: c => pf('M20 300L170 -30L330 300Z', c) + ci(28, 236, 7, c) + pf('M22 244h12v22h-12z', c),
  'viewer-inside': c => rep(7, i => `<path d="M${i * 21} ${i * 18}H${300 - i * 21}V${260 - i * 18}H${i * 21}Z" fill="none" stroke="${c}" stroke-width="${9 - i}"/>`) + ln('M0 0L300 260M300 0L0 260', 3, c),
  framing: c => rep(12, i => pf(`M${60 + i * 15} 50h7v160h-7z`, c)) + ln('M20 60V20H60M240 20H280V60M280 200V240H240M60 240H20V200', 8, c),
  emptiness: c => `<path d="M-20 -20H320V280H-20ZM160 30A100 100 0 1 0 161 30Z" fill="${c}" fill-rule="evenodd"/>`,
  grain: (c, r) => dots(0, 0, 300, 260, c, (x, y) => r() * 1.3 - y * .7, 7),
  reproduction: c => [0, 1, 2, 3].map(i => `<circle cx="${70 + i * 52}" cy="130" r="66" fill="none" stroke="${c}" stroke-width="${12 - i * 3}"/>`).join(''),
  self: c => [120, 88, 58].map((q, i) => `<path d="M${150 - q} 130C${150 - q / 2} ${130 - q * .8} ${150 + q / 2} ${130 - q * .8} ${150 + q} 130C${150 + q / 2} ${130 + q * .8} ${150 - q / 2} ${130 + q * .8} ${150 - q} 130Z" fill="none" stroke="${c}" stroke-width="8"/>`).join('') + ci(150, 130, 20, c),
  'real-invented': c => pf('M150 15A115 115 0 0 0 150 245Z', c) + rep(10, i => { const y = 22 + i * 23, w = Math.sqrt(115 ** 2 - (y + 5 - 130) ** 2); return pf(`M158 ${y}h${f1(w)}v11h${f1(-w)}z`, c); }),
  'everyday-myth': c => rep(16, i => `<path d="M-5 -78L0 -190L5 -78Z" stroke="${c}" stroke-width="7" fill="${c}" transform="translate(150 130) rotate(${i * 22.5})"/>`) + `<circle cx="150" cy="130" r="58" fill="none" stroke="${c}" stroke-width="9"/>`,
  'own-alphabet': (c, r) => rep(20, i => { const x = 16 + i % 5 * 60, y = 16 + (i / 5 | 0) * 62, g = () => (r() * 3 | 0) * 19; return ln(rep(3, () => `M${x + g()} ${y + g()}L${x + g()} ${y + g()}`) + `M${x} ${y + g()}h38`, 7, c); }),
  ritual: c => rep(14, i => `<ellipse rx="11" ry="24" cy="-98" fill="${c}" transform="translate(150 130) rotate(${i * 360 / 14})"/>`) + ci(150, 130, 32, c),
  collage: (c, r) => rep(7, () => { const x = r() * 240, y = r() * 200; return pf(tear([[x, y], [x + 50 + r() * 40, y + r() * 20], [x + 60, y + 50 + r() * 40], [x - 10, y + 60]], r), c); }),
  rules: c => rep(30, i => { const x = i % 6 * 50, y = (i / 6 | 0) * 52, k = (i * 7 + (i / 6 | 0) * 3) % 4; return `<path d="M0 -26A26 26 0 0 1 -26 0M26 0A26 26 0 0 0 0 26" fill="none" stroke="${c}" stroke-width="9" transform="translate(${x + 25} ${y + 26}) rotate(${k * 90})"/>`; })
};
// carta -> inchiostro del motivo, sempre un tono vicino così l'oggetto resta davanti
const TONE = { [C.verde]: '#3F7D3A', [C.blu]: '#3569AB', [C.arancio]: '#D9501F', [C.rosa]: '#EC83BC', [C.giallo]: '#C6CF1D', [C.sabbia]: '#D9B97C', [C.vino]: '#93345A', [INK]: '#4a4a4a' };
const memo = {};
const rarest = (list, k) => list.slice().sort((a, b) => k(b) - k(a))[0];
function pick(e, W) {
  const m = rarest(E_arr(e.method), t => W['method:' + t]) || 'scale';
  const own = ART_OBJ[e.art], r = rng(e.id), obj = own[r() * 2 | 0];
  const th = rarest(E_arr(e.theme).filter(t => THEME_OBJ[t] && THEME_OBJ[t] !== obj), t => W['theme:' + t]);
  return { m, obj, th };
}
const E_arr = v => v == null ? [] : Array.isArray(v) ? v : [v];
function collage(e, W, small) {
  const key = e.id + (small ? 's' : 'b'); if (memo[key]) return memo[key];
  Q = small ? 2 : 1; const r = rng(e.id + 'x'), { m, obj, th } = pick(e, W), ground = LOOK[e.art][0];
  const inks = Object.values(C).filter(c => c !== ground).map(c => [r(), c]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const main = e.scales.darkness >= 5 ? INK : inks[0], second = inks[1], flip = r() < .5, X = x => flip ? 390 - x : x, j = () => (r() - .5) * 26;
  const P = a => { const q = a.map(([x, y]) => [X(x) + j(), y + j() * .7]); return flip ? q.reverse() : q; };
  const A = P([[100, 34], [330, 22], [402, 60], [396, 246], [170, 268]]), B = P([[-14, 120], [112, 92], [190, 200], [128, 280], [-14, 268]]);
  const wrap = (s, i, t) => `<g class="p" style="--i:${i}"><g transform="${t}">${s}</g></g>`, rot = n => f1((r() - .5) * n);
  const dk = (e.scales.darkness - 1) / 4;
  const s = wrap(sheet(B, second, e.id + 'b', dots(-20, 84, 220, 200, TONE[second], (x, y) => y * (.5 + dk * .7) - .1, 8)), 0, '')
    + wrap(sheet(A, main, e.id + 'a', `<g transform="translate(${flip ? -12 : 100} 12) scale(1.02)">${MOTIF[m](TONE[main], r)}</g>`), 1, '')
    + (e.scales.intensity >= 4 ? wrap(star(0, 0, 60, 30, 9 + e.scales.pace * 2, inks[2]), 2, `translate(${X(316)} 88)`) : '')
    + wrap(OBJ[obj](), 3, `translate(${X(238)} 158) rotate(${rot(26)}) scale(1.42)`)
    + (th ? wrap(OBJ[THEME_OBJ[th]](), 4, `translate(${X(86)} 194) rotate(${rot(30)}) scale(.98)`) : '');
  Q = 1; return memo[key] = `<svg class="col" viewBox="0 0 390 300" aria-hidden="true" focusable="false">${s}</svg>`;
}
function thumb(e, W) {
  const key = e.id + 't'; if (memo[key]) return memo[key];
  Q = 2; const { obj, th } = pick(e, W); const s = `<svg class="thu" viewBox="-64 -64 128 128" style="background:${LOOK[e.art][0]}" aria-hidden="true" focusable="false"><g transform="translate(-6 -8) scale(.84)">${OBJ[obj]()}</g>${th ? `<g transform="translate(30 32) scale(.46)">${OBJ[THEME_OBJ[th]]()}</g>` : ''}</svg>`;
  Q = 1; return memo[key] = s;
}
const NOSE = 'M34 6C36 34 8 52 8 74C8 92 26 98 40 90C52 104 78 98 80 76V6Z';
const nose = (c, s = '') => `<svg class="nose" viewBox="0 0 88 104" aria-hidden="true" ${s}><path d="${NOSE}" fill="${c}"/><path d="M40 90C34 80 42 70 52 74" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/></svg>`;
function homeArt() {
  const o = (n, x, y, s, r, i) => `<g class="fly" style="--i:${i}"><g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${OBJ[n]()}</g></g>`;
  const head = 'M-20 320V60C-10 6 96 -8 128 44C136 60 134 78 138 92L196 176L150 194L160 208L150 218L162 228L146 242C154 268 136 284 106 282V320Z';
  const nz = 'M132 84C146 116 196 124 226 148C252 170 240 204 210 204C196 206 188 198 176 202C156 208 134 200 128 180C120 150 122 112 132 84Z';
  return `<svg class="col home" viewBox="0 0 390 330" preserveAspectRatio="xMinYMid meet" aria-hidden="true" focusable="false">`
    + sheet([[-20, 150], [100, 110], [200, 170], [190, 306], [-20, 312]], C.blu, 'h1') + sheet([[180, 60], [330, 20], [620, 44], [1500, 14], [1500, 236], [230, 220]], C.arancio, 'h2', dots(170, 10, 560, 230, '#D9501F', (x, y) => y * .8 - .15, 8)) + sheet([[110, 240], [300, 208], [560, 236], [1500, 214], [1500, 316], [100, 320]], C.sabbia, 'h3')
    + `<g transform="translate(0 8)">${cut(head, pf('M-20 200V60C-10 6 96 -8 128 44L130 60C96 50 84 62 82 88C64 78 52 92 62 112C60 132 48 140 40 190Z') + ln('M98 92C108 80 122 82 128 90', 6) + ci(114, 108, 6) + ln('M140 219H158', 4), [-20, 0, 220, 320], x => .85 - x * 1.5, { g: 6 })}${cut(nz, `<ellipse cx="192" cy="190" rx="15" ry="8" fill="${INK}"/>` + ln('M160 172C152 184 158 194 168 196', 4, '#8E1F10'), [120, 80, 130, 130], (x, y) => .8 - x * .5 - y * .55, { fill: '#F0602F', dot: '#8E1F10', g: 6 })}</g>`
    + star(322, 96, 58, 30, 14, C.giallo) + o('vinyl', 328, 92, .86, 0, 0) + o('camera', 340, 236, .8, 8, 1) + o('balloon', 222, 78, .7, -8, 2) + o('book', 266, 262, .74, -10, 3) + o('film', 286, 172, .5, 24, 4) + o('bust', 474, 196, .95, 4, 5) + o('frame', 462, 70, .62, -7, 6) + o('palette', 594, 222, .84, 10, 7) + o('cassette', 600, 92, .72, -8, 8) + o('books', 738, 206, .9, -5, 9) + o('polaroid', 730, 80, .7, 9, 10) + '</svg>';
}
const tape = (w, c, seed) => `<svg class="tape" viewBox="0 0 ${w} 40" preserveAspectRatio="none" aria-hidden="true"><path d="${tear([[4, 4], [w - 4, 2], [w - 3, 36], [3, 37]], rng(seed), 2.2, 5)}" fill="${c}"/></svg>`;
