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
const base = old.filter(e => !e.auto), q0 = Object.fromEntries(base.filter(e => e.creator?.wikidata).map(e => [e.creator.wikidata, e.creator.name]));
const add = []; for (let i = 0; Object.values(news).some(l => l[i]); i++) for (const a of ARTS) if (news[a][i]) add.push(news[a][i]);
for (const e of add) if (q0[e.creator.wikidata] && !e.creator.name.includes(',') && !e.creator.name.startsWith('Andrei')) e.creator.name = q0[e.creator.wikidata];
const all = [...base, ...add], E = req('../src/engine.js')(all, LAB), inc = {};
const uniq = (k, m) => { const s = new Set(); for (const e of all) { const v = k(e); if (!v) continue; if (s.has(v)) err.push(m + ' ripetuto: ' + v); s.add(v); } };
uniq(e => e.id, 'id'); uniq(e => e.source.wikidata, 'wikidata');
for (const e of all) for (const r of e.step?.refs || []) if (!E.byId[r.to] || !e.step.it.includes(r.it) || !e.step.en.includes(r.en)) err.push(`${e.id}: collegamento ${r.to}`);
for (const e of add) {
  const used = new Set(), sameArt = () => e.links.filter(l => E.byId[l.to].art === e.art).length;
  const cand = all.filter(x => x !== e && (!E.creatorKey(x) || E.creatorKey(x) !== E.creatorKey(e))).map(x => {
    const ks = E.shared(e, x).filter(k => /^(theme|method|tone|sensation)/.test(k));
    return { x, ks, v: E.sim(e, x) + (x.art !== e.art ? .05 : 0) - (inc[x.id] || 0) * .02 };
  }).filter(c => c.ks.length > 1).sort((a, b) => b.v - a.v);
  for (const c of cand) {
    if (e.links.length === 3) break;
    if (c.x.art === e.art && sameArt()) continue;
    if (e.links.filter(l => E.byId[l.to].art === c.x.art).length > 1) continue;
    const k = c.ks.find(k => P[k] && !used.has(k)); if (!k) continue;
    used.add(k); inc[c.x.id] = (inc[c.x.id] || 0) + 1;
    e.links.push({ it: P[k][0], en: P[k][1], kind: 'reading', why: [k, ...c.ks.filter(y => y !== k)].slice(0, 3).map(y => y.split(':')), history: [], near: false, to: c.x.id });
  }
  if (e.links.length < 2) err.push(e.id + ': legami ' + e.links.length);
}
if (err.length) { console.error(err.join('\n')); process.exit(1); }
fs.writeFileSync('src/catalogue.json', JSON.stringify(all));
console.log(all.length, 'schede;', ARTS.map(a => a + ' ' + all.filter(e => e.art === a).length).join(', '));
