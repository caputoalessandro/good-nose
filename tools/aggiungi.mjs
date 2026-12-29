#!/usr/bin/env node
/* Unisce src/nuove/*.txt (schede) e *.fonti.json (riscontri su Wikidata) a src/catalogue.json.
   Si può rilanciare: le schede già aggiunte vengono rigenerate. Entra solo ciò che ha un riscontro.
   Riga: id|titolo en|titolo it|autori|anno|luogo|genere|movimento|tono|sensazione|adatta a|temi|scale(6 cifre)|metodo|contesto|frase en|frase it|tempo
   I legami delle schede nuove sono "letture" calcolate dai tratti in comune, con le frasi di tools/legami.json. */
import fs from 'node:fs'; import { createRequire } from 'node:module';
const req = createRequire(import.meta.url), ARTS = ['film', 'book', 'music', 'painting', 'comic', 'sculpture', 'photo'];
const J = f => JSON.parse(fs.readFileSync(f)), LAB = J('src/labels.json'), P = J('tools/legami.json'), Y = J('tools/anni.json'), O = J('tools/originali.json');
const ok = Object.fromEntries(Object.entries(LAB.tags).map(([f, l]) => [f, new Set(l.map(t => t.id))]));
const TIME = { film: 't120', book: 't300', comic: 't300', music: 't60', painting: 't10', photo: 't10', sculpture: 't10' };
const per = y => y < 1800 ? 'pre1800' : y < 1900 ? '1800s' : y < 1919 ? '1900-18' : y < 1946 ? '1919-45' : y < 1960 ? '1946-59' : y < 2000 ? Math.floor(y / 10) * 10 + 's' : y < 2015 ? '2000-14' : '2015on';
const LG = { france: ['fr'], italy: ['it'], iberia: ['es', 'pt', 'ca'], german: ['de'], nordic: ['sv', 'da', 'no', 'nb', 'fi', 'is'], 'east-europe': ['pl', 'cs', 'hu', 'sr', 'sh', 'ro'], ussr: ['ru'], brazil: ['pt'], argentina: ['es'], andes: ['es'], mexico: ['es'], japan: ['ja'], korea: ['ko'], 'china-taiwan-hk': ['zh', 'zh-hans', 'zh-hant', 'zh-cn', 'zh-tw', 'zh-hk', 'yue'], iran: ['fa'], 'south-asia': ['bn', 'hi', 'ur'], 'middle-east': ['ar', 'tr', 'he'], 'north-africa': ['ar', 'fr'], 'low-countries': ['nl', 'fr'], greece: ['el', 'grc'], 'west-africa': ['fr', 'wo'] };
const err = [], news = {}, old = J('src/catalogue.json');
for (const art of ARTS) {
  const F = J(`src/nuove/${art}.fonti.json`); news[art] = [];
  for (const l of fs.readFileSync(`src/nuove/${art}.txt`, 'utf8').split('\n').filter(Boolean)) {
    const [id, en, it, by, yy, scene, genre, movement, tone, sensation, goal, theme, sc, method, context, hen, hit, time] = l.split('|'), s = F[id], year = +yy;
    if (!id) { err.push('nome vuoto: ' + en); continue; }
    if (!s) { console.log('senza riscontro, resta fuori:', id); continue; }
    const S = x => x ? x.split(',') : [], e = { id, type: 'work', art };
    const k = S(scene).flatMap(x => LG[x] || []).find(x => s.titles[x]);
    e.title = { original: O[id] || (k ? s.titles[k] : en), it: it || en, en }; e.scene = S(scene); e.source = { wikidata: s.q, ...s.ids };
    e.creator = { name: by === '-' ? 'Autore ignoto' : by, wikidata: s.creator || '' }; e.year = year;
    if (Y[id]) e.year_label = { it: Y[id][0], en: Y[id][1] }; else if (year < 100) err.push(id + ': serve year_label');
    e.period = per(year); Object.assign(e, { genre: S(genre), movement: S(movement), tone: S(tone), sensation: S(sensation), goal: S(goal), theme: S(theme), time: time || TIME[art] });
    const d = [...sc].map(Number); if (d.length !== 6 || d.some(n => !(n >= 1 && n <= 5))) err.push(id + ': scale ' + sc);
    e.scales = Object.fromEntries(['accessibility', 'intensity', 'pace', 'darkness', 'strangeness', 'fame'].map((n, i) => [n, d[i]]));
    e.hook = { it: hit, en: hen }; e.context = S(context); e.method = S(method); e.links = []; e.auto = 1;
    for (const f of ['scene', 'genre', 'movement', 'tone', 'sensation', 'goal', 'theme', 'context', 'method']) { for (const t of e[f]) if (!ok[f].has(t)) err.push(`${id}: ${f} ${t}`); if (f !== 'context' && !e[f].length) err.push(`${id}: ${f} vuoto`); }
    if (!ok.time.has(e.time) || !hen || !hit || hen.length > 150 || hit.length > 150) err.push(id + ': tempo o frase');
    news[art].push(e);
  }
}
const base = old.filter(e => !e.auto).map(e => ({ ...e, links: e.links.filter(l => l.kind !== 'cited') })), q0 = Object.fromEntries(base.filter(e => e.creator?.wikidata).map(e => [e.creator.wikidata, e.creator.name]));
const add = []; for (let i = 0; Object.values(news).some(l => l[i]); i++) for (const a of ARTS) if (news[a][i]) add.push(news[a][i]);
for (const e of add) if (q0[e.creator.wikidata] && !e.creator.name.includes(',') && !e.creator.name.startsWith('Andrei')) e.creator.name = q0[e.creator.wikidata];
const all = [...base, ...add], make = req('../src/engine.js'), inc = {};
/* Chiarezza di un'etichetta: quanto le opere che la portano si somigliano anche nel resto (divergenza dalle frequenze
   di tutto il catalogo, corretta per i campioni piccoli). Etichetta coerente: conta di più. Vaga: conta di meno. */
const clarity = () => {
  const FF = ['theme', 'tone', 'sensation', 'goal', 'genre', 'method'], tot = {}, by = {};
  for (const e of all) { const ts = FF.flatMap(f => e[f].map(t => f + ':' + t)); for (const t of ts) { tot[t] = (tot[t] || 0) + 1; }
    for (const k of [...ts, ...e.movement.map(t => 'movement:' + t)]) { const m = by[k] ??= {}; for (const t of ts) if (t.split(':')[0] !== k.split(':')[0]) m[t] = (m[t] || 0) + 1; } }
  const out = {}, val = {};
  for (const k in by) { let s = 0, n = 0; for (const f of FF) { const ts = Object.keys(tot).filter(t => t.startsWith(f + ':')), a = ts.reduce((x, t) => x + (by[k][t] || 0), 0), g = ts.reduce((x, t) => x + tot[t], 0); if (!a) continue;
      let d = 0, seen = 0; for (const t of ts) if (by[k][t]) { d += by[k][t] / a * Math.log(by[k][t] / a / (tot[t] / g)); seen++; } s += Math.max(0, d - (seen - 1) / (2 * a)); n++; } val[k] = s / n; }
  for (const f of [...FF, 'movement']) { const ks = Object.keys(val).filter(k => k.startsWith(f + ':')), m = ks.map(k => val[k]).sort((a, b) => a - b)[ks.length >> 1]; for (const k of ks) out[k] = +Math.max(.75, Math.min(1.25, Math.sqrt(val[k] / m))).toFixed(2); }
  return Object.fromEntries(Object.entries(out).sort());
};
LAB.clarity = clarity();
/* Somiglianza di un'opera con tutte le altre in un colpo solo: si sommano solo le etichette in comune. */
const rows = E => { const post = {}, tw = E.weights, own = all.map(e => Math.sqrt(E.tags[e.id].reduce((a, k) => a + E.W[k] * tw[e.id][k] ** 2, 0)));
  all.forEach((e, i) => { for (const k of E.tags[e.id]) (post[k] ??= []).push(i, tw[e.id][k]); });
  const at = new Map(all.map((e, i) => [e, i]));
  return e => { const s = new Float64Array(all.length), i = at.get(e); for (const k of E.tags[e.id]) { const p = post[k], w = E.W[k] * tw[e.id][k]; for (let j = 0; j < p.length; j += 2) s[p[j]] += w * p[j + 1]; } for (let j = 0; j < s.length; j++) s[j] /= own[i] * own[j]; return s; }; };
/* Calamite: media delle 10 somiglianze più alte di ogni opera. */
for (const e of all) delete e.hub;
{ const row = rows(make(all, LAB)); const v = all.map((e, i) => { const l = new Float64Array(10); row(e).forEach((s, j) => { if (j !== i && s > l[0]) { l[0] = s; l.sort(); } }); return l.reduce((a, b) => a + b, 0) / 10; }); all.forEach((e, i) => e.hub = Math.round(v[i] * 100)); }
const HUB = all.reduce((a, e) => a + e.hub, 0) / all.length, E = make(all, LAB), row = rows(E);
const uniq = (k, m) => { const s = new Set(); for (const e of all) { const v = k(e); if (!v) continue; if (s.has(v)) err.push(m + ' ripetuto: ' + v); s.add(v); } };
uniq(e => e.id, 'id'); uniq(e => e.source.wikidata, 'wikidata');
for (const e of all) for (const r of e.step?.refs || []) if (!E.byId[r.to] || !e.step.it.includes(r.it) || !e.step.en.includes(r.en)) err.push(`${e.id}: collegamento ${r.to}`);
/* Richiami veri: opere citate per nome nel contesto di un'altra (tools/richiami.py). Vengono prima dei legami calcolati, nelle due direzioni. */
const Q = J('tools/richiami.json').filter(([a, b]) => E.byId[a] && E.byId[b]), nq = {};
const cite = (from, to, it, en) => { const e = E.byId[from], x = E.byId[to]; if (e.links.some(l => l.to === to) || (nq[from] || 0) >= 2) return;
  nq[from] = (nq[from] || 0) + 1; inc[to] = (inc[to] || 0) + 1;
  e.links.push({ it, en, kind: 'cited', why: E.shared(e, x).filter(k => /^(theme|method|tone|sensation)/.test(k)).slice(0, 3).map(k => k.split(':')), history: [], near: false, to }); };
const phr = (a, it, en) => en ? [it, en] : [`Il contesto di «${E.byId[a].title.it}» porta fin qui.`, `The background of “${E.byId[a].title.en}” leads here.`];
for (const [a, b, it, en] of Q) cite(a, b, ...phr(a, it, en));
for (const [a, b, it, en] of Q) cite(b, a, ...(en ? [`«${E.byId[a].title.it}»: ${it}`, `“${E.byId[a].title.en}”: ${en}`] : phr(a, it, en)));
for (const e of add) {
  const S = row(e), used = new Set(), sameArt = () => e.links.filter(l => E.byId[l.to].art === e.art).length;
  // prima il punteggio, poi le etichette in comune: solo per le più vicine
  const cand = all.map((x, i) => ({ x, v: S[i] - .6 * (x.hub - HUB) / 100 + (x.art !== e.art ? .03 : 0) - (inc[x.id] || 0) * .03 }))
    .filter(({ x }) => x !== e && (!E.creatorKey(x) || E.creatorKey(x) !== E.creatorKey(e))).sort((a, b) => b.v - a.v).slice(0, 400)
    .map(c => ({ ...c, ks: E.shared(e, c.x).filter(k => /^(theme|method|tone|sensation)/.test(k)) })).filter(c => c.ks.length > 1)
    .map(c => ({ ...c, v: c.v + .025 * Math.min(c.ks.length, 5) })).sort((a, b) => b.v - a.v); // più tratti in comune, legame più solido
  for (const c of cand) {
    if (e.links.length === (nq[e.id] ? 4 : 3)) break;
    if (e.links.some(l => l.to === c.x.id)) continue;
    if (c.x.art === e.art && sameArt()) continue;
    if (e.links.filter(l => E.byId[l.to].art === c.x.art).length > 1) continue;
    const k = c.ks.find(k => P[k] && !used.has(k)); if (!k) continue;
    used.add(k); inc[c.x.id] = (inc[c.x.id] || 0) + 1;
    e.links.push({ it: P[k][0], en: P[k][1], kind: 'reading', why: [k, ...c.ks.filter(y => y !== k)].slice(0, 3).map(y => y.split(':')), history: [], near: false, to: c.x.id });
  }
  if (e.links.length < 2) err.push(e.id + ': legami ' + e.links.length);
}
/* Nessuna opera irraggiungibile: chi non ha legami in arrivo prende il posto dell'ultimo legame di un'opera vicina, se quel bersaglio ne ha già altri. */
{ const arr = {}; for (const e of all) for (const l of e.links) arr[l.to] = (arr[l.to] || 0) + 1;
  let left = 0; for (const o of all) { if (arr[o.id]) continue; let done = false;
    const So = row(o), near = all.map((x, i) => [x, So[i]]).filter(([x]) => x.auto && x !== o && x.links.length && (!E.creatorKey(x) || E.creatorKey(x) !== E.creatorKey(o))).map(([x, v]) => ({ x, v })).sort((a, b) => b.v - a.v).slice(0, 60);
    for (const { x } of near) { const last = x.links[x.links.length - 1], rest = x.links.slice(0, -1); if (last.kind === 'cited' || arr[last.to] < 3 || rest.some(l => l.to === o.id)) continue;
      if (o.art === x.art && rest.some(l => E.byId[l.to].art === x.art) || rest.filter(l => E.byId[l.to].art === o.art).length > 1) continue;
      const ks = E.shared(x, o).filter(k => /^(theme|method|tone|sensation)/.test(k)), k = ks.find(k => P[k] && !rest.some(l => l.why[0]?.join(':') === k)); if (ks.length < 2 || !k) continue;
      arr[last.to]--; arr[o.id] = 1; x.links[x.links.length - 1] = { it: P[k][0], en: P[k][1], kind: 'reading', why: [k, ...ks.filter(y => y !== k)].slice(0, 3).map(y => y.split(':')), history: [], near: false, to: o.id }; done = true; break; }
    if (!done) left++; }
  console.log('senza legami in arrivo:', left); }
/* Quante volte un’opera è fra le 10 più vicine di un’altra (in media 10). Chi ci arriva al massimo 6 volte ha un posto riservato dal motore. */
{ const n = {}; for (const e of all) { const s = row(e), l = []; for (let i = 0; i < all.length; i++) if (all[i] !== e) { const v = s[i] - .6 * (all[i].hub - HUB) / 100; if (l.length < 10 || v > l[9][0]) { l.push([v, i]); l.sort((a, b) => b[0] - a[0]); l.length = Math.min(l.length, 10); } } for (const [, i] of l) n[i] = (n[i] || 0) + 1; }
  let r = 0; all.forEach((e, i) => { delete e.rare; if ((n[i] || 0) <= 6) { e.rare = 1; r++; } }); console.log('mai fra le 10 più vicine:', all.filter((e, i) => !n[i]).length, '| di rado:', r, '| richiami:', all.reduce((a, e) => a + e.links.filter(l => l.kind === 'cited').length, 0)); }
if (err.length) { console.error(err.join('\n')); process.exit(1); }
fs.writeFileSync('src/catalogue.json', JSON.stringify(all)); fs.writeFileSync('src/labels.json', JSON.stringify(LAB, null, 1) + '\n');
console.log(all.length, 'schede;', ARTS.map(a => a + ' ' + all.filter(e => e.art === a).length).join(', '));
