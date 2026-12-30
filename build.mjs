// Unisce src/ in un solo index.html autosufficiente:  node build.mjs
import fs from 'fs'; import { deepStrictEqual } from 'assert'; import P from './src/pack.js'; const R = f => fs.readFileSync(new URL('src/' + f, import.meta.url)), b = f => R('fonts/' + f).toString('base64');
const face = (n, f, u) => `@font-face{font-family:"${n}";src:url(data:font/woff2;base64,${b(f)}) format("woff2");font-weight:1 1000;font-display:swap;unicode-range:${u}}`;
const lat = 'U+0-FF,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212', ext = 'U+100-130,U+132-151,U+154-2BA,U+1E00-1EFF';
const json = f => JSON.stringify(JSON.parse(R(f))).replace(/</g, '\\u003c');
// contesti: src/contesto/*.txt, righe  id|inglese|italiano
const CTX = {}; for (const f of fs.readdirSync(new URL('src/contesto/', import.meta.url)).sort()) for (const l of (R('contesto/' + f) + '').split('\n').filter(Boolean)) {
  const [id, en, it, x] = l.split('|'); if (!en || !it || x || CTX[id] || en.length > 330 || it.length > 330) throw Error('contesto ' + f + ': ' + id + ' ' + en?.length + ' ' + it?.length); CTX[id] = { en, it };
}
const raw = JSON.parse(R('catalogue.json')), safe = o => JSON.stringify(o).replace(/</g, '\\u003c'), packed = JSON.stringify(P.pack(raw));
P.unpack(JSON.parse(packed)).forEach((e, i) => { e.links; deepStrictEqual({ ...e }, raw[i]); });
const lang = l => safe(Object.fromEntries(Object.entries(CTX).map(([k, v]) => [k, v[l]])));
const put = { FONTS: [['GN Titoli', 'titoli'], ['GN Testo', 'testo']].map(([n, f]) => face(n, f + '.woff2', lat) + face(n, f + '-ext.woff2', ext)).join('\n'), CSS: R('style.css') + '', CAT: packed.replace(/</g, '\\u003c'), LAB: json('labels.json'), DOVE: json('dove.json'), GEO: json('map.json'), ROOMS: json('rooms.json'), CTXEN: lang('en'), CTXIT: lang('it'), JS: ['strings.js', 'pack.js', 'engine.js', 'collage.js', 'app.js', 'explore.js'].map(f => R(f) + '').join('\n') };
let h = R('shell.html') + ''; for (const k in put) h = h.replace(`/*${k}*/`, () => put[k]);
fs.writeFileSync(new URL('index.html', import.meta.url), h); console.log('index.html', (h.length / 1024 | 0) + ' KB');
