/* Good Nose: stato, navigazione e schermate. */
const $ = s => document.querySelector(s), S0 = STR[LANG];
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const t = (s, v = {}) => s.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
const CAT = unpack(JSON.parse($('#cat').textContent)), LAB = JSON.parse($('#lab').textContent), DOVE = JSON.parse($('#dove').textContent), E = makeEngine(CAT, LAB);
const L = o => o[LANG] || o.it, ent = id => E.byId[id], lab = k => L(E.label[k]), low = s => s.charAt(0).toLowerCase() + s.slice(1);
const T = e => L(e.title), lowLab = k => /^(method|theme|tone|sensation|goal|genre)/.test(k) ? low(lab(k)) : lab(k), names = ks => ks.map(lowLab).join(S0.and);
const KEY = 'goodnose.v1', SKEY = 'goodnose.s';

/* ---------- stato ---------- */
const fresh = () => ({ v: 1, log: [], notes: {}, muted: [], shown: [], opt: { distance: 'close' } });
let S = fresh(), storeOk = true, dataErr = false;
function load() {
  let raw = null; try { raw = localStorage.getItem(KEY); } catch { storeOk = false; }
  if (!raw) return fresh();
  const r = E.parseBackup(raw); if (r.ok) return r.ok;
  dataErr = true; try { localStorage.setItem(KEY + '.rovinato', raw); } catch {}
  return fresh();
}
function save() { try { localStorage.setItem(KEY, E.makeBackup(S)); storeOk = true; } catch { storeOk = false; } }
S = load();
const status = id => S.log.find(x => x.id === id);
function setAnswer(id, a) { S.log = S.log.filter(x => x.id !== id); S.log.push({ id, a, t: Date.now(), r: [] }); save(); }
function dropAnswer(id) { const i = S.log.findIndex(x => x.id === id), old = S.log[i]; S.log = S.log.filter(x => x.id !== id); save(); return () => { if (old && !status(id)) { S.log.splice(i, 0, old); save(); } }; }
const nNotes = () => Object.keys(S.notes).length;

/* sessione: consiglio aperto, domande, ricerca, posizioni */
let Z = { recs: [], k: 0, y: {}, cat: {}, quiz: null, pairs: null };
try { Z = Object.assign(Z, JSON.parse(sessionStorage.getItem(SKEY) || '{}')); } catch {}
const keep = () => { try { sessionStorage.setItem(SKEY, JSON.stringify(Z)); } catch {} };

/* ---------- navigazione ---------- */
let cur = { i: 0, r: 'home', p: {} };
const HASH = { home: 'home', q: 'questions', vs: 'choices', rec: 'pick', cat: 'catalogue', nb: 'notebook', ex: 'explore', map: 'map', time: 'timeline', path: 'path', rooms: 'rooms', how: 'how' };
const hashOf = c => '#' + (c.r === 'e' ? 'work-' + c.p.id : HASH[c.r]);
function parse() {
  const h = location.hash.slice(1); if (h.startsWith('work-')) return { r: 'e', p: { id: h.slice(5) } };
  const r = Object.keys(HASH).find(k => HASH[k] === h) || 'home';
  if (r === 'rec') return Z.k ? { r, p: { k: Z.k } } : { r: 'home', p: {} };
  if (r === 'q' || r === 'vs') return { r: 'home', p: {} };
  return { r, p: r === 'cat' ? { ...Z.cat } : {} };
}
const hist = (m, c) => { try { history[m](c, '', hashOf(c)); } catch { try { history[m](c, ''); } catch {} } };
function go(r, p = {}, replace) {
  Z.y[cur.i] = scrollY; cur = { i: replace ? cur.i : cur.i + 1, r, p }; Z.y[cur.i] = 0;
  hist(replace ? 'replaceState' : 'pushState', cur); keep(); render(true);
}
const patch = p => { Object.assign(cur.p, p); hist('replaceState', cur); };
const back = () => cur.i > 0 ? history.back() : go('home', {}, true);
addEventListener('popstate', ev => {
  if (ev.state && ev.state.r) cur = ev.state; else { cur = { i: cur.i + 1, ...parse() }; Z.y[cur.i] = 0; hist('replaceState', cur); }
  const d = $('dialog[open]'); if (d) d.close(); render(true);
});
let sT; addEventListener('scroll', () => { clearTimeout(sT); const i = cur.i; sT = setTimeout(() => { if (i === cur.i) { Z.y[i] = scrollY; keep(); } }, 120); }, { passive: true });
addEventListener('pagehide', () => { Z.y[cur.i] = scrollY; keep(); });
try { history.scrollRestoration = 'manual'; } catch {}

/* ---------- pezzi comuni ---------- */
const svg = d => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = { totry: svg('<path d="M9 3c1 7-6 10-6 14 0 4 4 5 8 3 3 3 9 1 9-3V3"/>'), disliked: svg('<path d="M5 5l14 14M19 5L5 19"/>'), known: svg('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'), notnow: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>') };
const css = e => { const l = LOOK[e.art]; return `--g:${l[0]};--t:${l[1]};--x:${l[2]}`; };
const when = e => e.type === 'creator' ? e.born + '–' + (e.died || '') : e.year_label ? L(e.year_label) : String(e.year);
const by = e => (e.creator ? nameL(e.creator.name) + ', ' : '') + when(e);
const kindOf = e => lab('art:' + e.art) + (e.type === 'creator' ? ', ' + low(S0.artist) : '');
const go2 = (id, cls, inner, st = '') => `<a class="${cls}" href="#work-${id}" data-e="${id}" data-f="e${id}" style="${st}">${inner}</a>`;
const row = (e, sub) => go2(e.id, 'row', thumb(e, E.W) + `<span><b>${esc(T(e))}</b><small>${esc(kindOf(e))}. ${esc(by(e))}</small>${sub || ''}</span>`);
const taped = (w, s, seed) => `<span class="lab">${tape(w, C.giallo, seed)}<b>${esc(s)}</b></span>`;
const stamp = id => { const s = status(id); return s ? `<span class="stamp">${esc(S0.st[s.a])}</span>` : ''; };
const langB = (cls, f) => `<button class="${cls}" data-do="lang" data-f="${f}" lang="${LANG === 'en' ? 'it' : 'en'}">${S0.other}</button>`;
const brand = () => `<div class="top" style="padding:6px 0"><span class="brand big">${nose(C.arancio)}${S0.app}</span>${langB('', 'lang')}</div>`;
const topBar = r => `<div class="top"><button data-do="back"><span aria-hidden="true">← </span>${S0.back}</button>${r || ''}</div>`;
const h1 = (s, st = '') => `<h1 tabindex="-1" style="${st}">${esc(s)}</h1>`;
// il corpo del titolo dipende da parola più lunga e lunghezza totale
function size(s, wide) { const w = Math.max(...s.split(/[\s-]+/).map(x => x.length + .35 * (m => m * (x.length > 7 || m > 1))((x.match(/[mw]/gi) || []).length) + .8 * (x.match(/[ōū]/gi) || []).length)), n = s.length, cap = n < 11 ? 112 : n < 20 ? 88 : n < 34 ? 68 : 54; return `font-size:min(${cap}px,${(wide ? 95 : 178) / Math.max(w, 4)}vw)`; }
const kindSel = () => S.opt.art || '';
// tipo, genere e periodo scelti nella pagina iniziale: valgono per il consiglio, le coppie e le domande
const chosen = () => kindSel() ? { art: kindSel(), genre: S.opt.genre, age: S.opt.age } : {};
const ageN = a => S0.ages[a] || a, genreN = g => lab('genre:' + g);
// restano solo i generi e i periodi che insieme esistono nell'arte scelta; quello appena toccato comanda
function prune(first = 'genre') {
  for (const k of first === 'genre' ? ['genre', 'age'] : ['age', 'genre']) {
    const o = k === first ? {} : S.opt, n = kindSel() ? E.narrow(kindSel(), k === 'age' ? o.genre : undefined, k === 'genre' ? o.age : undefined) : { genres: [], ages: [] };
    const l = E.arr(S.opt[k]).filter(x => n[k + 's'].some(y => y[0] === x)); if (l.length) S.opt[k] = l; else delete S.opt[k];
  }
}
let opened = {};
function fine() {
  if (!kindSel()) return '';
  const { art, genre, age } = chosen(), { genres, ages } = E.narrow(art, genre, age);
  const set = (k, name, any, l, v) => { const on = l.filter(x => v.includes(x[0])).map(x => x[1]); return `<details class="pk" data-k="${k}" ${opened[k] ? 'open' : ''}><summary data-f="p${k}"><b>${name}</b><span>${esc(on.length ? on.join(', ') : any)}</span></summary><div class="arts" role="group" aria-label="${name}"><button class="chip${v.length ? '' : ' on'}" aria-pressed="${!v.length}" data-do="pickF" data-v="" data-k="${k}" data-f="${k}:">${any}</button>${l.map(([x, n, c]) => `<button class="chip${v.includes(x) ? ' on' : ''}" aria-pressed="${v.includes(x)}" data-do="pickF" data-v="${x}" data-k="${k}" data-f="${k}:${x}">${esc(n)} <small>${c.toLocaleString(LANG)}</small></button>`).join('')}</div></details>`; };
  return set('genre', S0.genreQ, S0.anyGenre, genres.map(([x, c]) => [x, genreN(x), c]).sort((a, b) => a[1].localeCompare(b[1], LANG)), E.arr(genre)) + set('age', S0.ageQ, S0.anyAge, ages.map(([x, c]) => [x, ageN(x), c]), E.arr(age));
}
// un'immagine non è lenta né lunga: per quadri, foto e sculture alcune scale e alcuni motivi cambiano nome o spariscono
const VISUAL = ['painting', 'photo', 'sculpture'], forArt = (d, e) => e && d.visual && VISUAL.includes(e.art) ? { ...d, ...d.visual } : d;
const chipR = (id, r) => { const on = status(id)?.r.includes(r.id); return `<button class="chip" aria-pressed="${!!on}" data-do="reason" data-v="${r.id}" data-id="${id}" data-f="r${r.id}">${esc(L(forArt(r, E.byId[id])))}</button>`; };
const POS = LAB.reasons.filter(r => ['tone', 'theme', 'movement'].some(k => k in r.moves)), NEG = LAB.reasons.filter(r => !POS.includes(r));
function reasonsUI(id) {
  const a = status(id)?.a; if (!['totry', 'liked', 'disliked'].includes(a)) return '';
  return a === 'disliked' ? `<p>${S0.rNeg}</p><div class="chips">${NEG.filter(r => r.visual !== false || !VISUAL.includes(E.byId[id].art)).map(r => chipR(id, r)).join('')}</div><p style="margin-top:12px">${S0.rBut}</p><div class="chips">${POS.map(r => chipR(id, r)).join('')}</div>`
    : `<p>${a === 'liked' ? S0.rLiked : S0.rPos}</p><div class="chips">${POS.map(r => chipR(id, r)).join('')}</div>`;
}

/* ---------- schermate ---------- */
/* Contesto: il testo scritto per la scheda o, se manca, quello generale di epoca e movimento */
let CTX = null;
const ctxReady = () => { // i testi stanno in fondo alla pagina, dopo il programma: possono arrivare più tardi
  if (!CTX && document.readyState !== 'loading') try { CTX = JSON.parse($('#ctx-' + LANG).textContent); } catch { CTX = {}; }
  return CTX;
};
addEventListener('DOMContentLoaded', () => document.querySelectorAll('[data-ctx]').forEach(x => { x.outerHTML = background(ent(x.dataset.ctx)); }));
const background = e => {
  if (!ctxReady()) return `<section class="card ctx" data-ctx="${e.id}"><h2 style="margin-bottom:8px">${S0.ctx}</h2><p>${S0.ctxWait}</p></section>`;
  const own = CTX[e.id], gen = own ? [] : ['context', 'movement'].flatMap(f => E.arr(e[f]).map(x => f + ':' + x)).filter(k => CTX[k]).slice(0, 2);
  return own || gen.length ? `<section class="card ctx"><h2 style="margin-bottom:8px">${S0.ctx}</h2>${own ? `<p>${esc(own)}</p>` : gen.map(k => `<p><b>${esc(lab(k))}.</b> ${esc(CTX[k])}</p>`).join('')}</section>` : '';
};
/* Opera del giorno: cambia a mezzanotte (ora locale), è la stessa per tutti e gira l'intero catalogo prima di ripetersi */
function dayWork() { const l = CAT.filter(e => e.type !== 'creator'), d = Math.floor(Date.now() / 864e5 - new Date().getTimezoneOffset() / 1440); return l[(d * 7919 + 1) % l.length]; }
const dayCard = () => {
  const e = dayWork(), day = new Date().toLocaleDateString(LANG === 'it' ? 'it-IT' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  return `<section class="wrap day" aria-labelledby="dayh"><h2 id="dayh">${S0.dayT}</h2><p>${esc(day[0].toUpperCase() + day.slice(1))}</p>${go2(e.id, 'tile', collage(e, E.W, 1) + `<div><span class="big">${esc(T(e))}</span><small><b>${esc(kindOf(e))}</b><br>${esc(by(e))}</small><p>${esc(L(e.hook))}</p></div>`, css(e))}${answerBar(e, 1)}</section>`;
};
const V = {
  how: () => ({ g: [C.verde, C.rosa, PAPER], title: S0.howL, html: topBar() + `<div class="wrap how">${h1(S0.howL, size(S0.howL))}<ol>${S0.how.map(([a, b], i) => `<li class="card"><span class="big" aria-hidden="true">${i + 1}</span><div><h3>${a}</h3><p>${b}</p></div></li>`).join('')}</ol><button class="go gap" data-do="suggest" data-f="go"><span>${S0.suggest}<small>${S0.suggestS}</small></span></button></div>` }),
  home() {
    const last = Z.recs.find(r => r.k === Z.k && r.id), nW = CAT.filter(e => e.type !== 'creator').length.toLocaleString(LANG);
    return { g: [C.verde, C.rosa, PAPER], cls: 'h', title: S0.tabHome, html: `<div class="wrap home-p">${brand()}${h1(S0.homeT)}
      <p class="intro">${t(S0.intro, { n: `<b>${nW}</b>` })} <a href="#how" data-do="how" data-f="how">${S0.howL}</a></p>
      <div class="pic">${homeArt()}</div>
      <div class="ctl"><h2 class="ask" id="kq">${S0.kindQ}</h2><div class="arts" role="group" aria-labelledby="kq">${[['', S0.anyArt], ...LAB.tags.art.map(x => [x.id, L(x)])].map(([v, n]) => `<button class="chip${kindSel() === v ? ' on' : ''}" aria-pressed="${kindSel() === v}" data-do="kind" data-v="${v}" data-f="k${v}">${esc(n)}</button>`).join('')}</div><div id="fine">${fine()}</div>
      <button class="go" data-do="suggest" data-f="go"><span>${S0.suggest}<small>${S0.suggestS}</small></span></button>
      <div class="doors"><button class="door" style="background:${C.rosa}" data-do="vs" data-f="vs"><span class="big">${S0.this}</span><small>${S0.thisS}</small></button><button class="door" style="background:${C.arancio}" data-do="quiz" data-f="quiz"><span class="big">${S0.tailored}</span><small>${S0.tailoredS}</small></button></div>
      ${last ? `<a class="resume" href="#pick" data-do="resume" data-f="res">${esc(t(S0.homeResume, { t: T(ent(last.id)) }))}</a>` : ''}</div></div>
      ${dayCard()}` };
  },
  q(p) {
    const q = Z.quiz; if (!q) return V.home();
    const s = q.steps[p.i] || q.steps[0], a = q.a[s], opt = (v, txt, pre = '', sub = '') => `<button class="opt" aria-pressed="${a === v}" data-do="pick" data-v="${esc(v)}" data-f="o${esc(v)}">${pre}<span>${esc(txt)}${sub ? `<small>${esc(sub)}</small>` : ''}</span></button>`;
    let body, foot = '';
    const deco = n => `<svg class="deco" viewBox="-90 -66 180 132" aria-hidden="true">${sheet([[-84, -44], [70, -58], [84, 46], [-66, 56]], C.giallo, 'd' + n, dots(-84, -58, 170, 120, TONE[C.giallo], (x, y) => y * .8 - .2, 8))}${OBJ[n]()}</svg>`;
    if (s === 'feel') body = deco('heart') + `<div class="opts two">${E.FEELS.map(f => opt(f, S0.feelN[f])).join('')}</div>`;
    if (s === 'time') body = deco('hourglass') + `<div class="opts">${Object.entries(S0.time).sort((x, y) => (x[0] ? 0 : 1) - (y[0] ? 0 : 1)).map(([k, v]) => opt(k, v)).join('')}</div>`;
    if (s === 'art') body = `<div class="opts two">${LAB.tags.art.map(x => opt(x.id, L(x), `<svg class="thu" viewBox="-60 -60 120 120" style="background:${LOOK[x.id][0]}" aria-hidden="true">${OBJ[ART_OBJ[x.id][0]]()}</svg>`)).join('')}${opt('', S0.anyArt)}</div>`;
    if (s === 'fame') body = deco('crown') + `<div class="opts">${Object.keys(S0.fame).map(k => opt(k, S0.fame[k], '', S0.fameS[k])).join('')}${opt('', S0.anyArt)}</div>`;
    if (s === 'distance') body = deco('boat') + `<div class="opts">${E.DISTANCES.map(d => opt(d, S0.dist[d], '', S0.distS[d])).join('')}</div>`;
    if (s === 'love') {
      body = `<div><p style="margin-bottom:16px">${S0.loveHint}</p><label class="l" for="love">${S0.loveLabel}</label><input class="field" id="love" data-f="love" data-in="love" type="search" autocomplete="off" enterkeyhint="search" value="${esc(q.txt || '')}"><div id="loveR" class="list" style="margin-top:10px">${loveList()}</div><p class="sr" id="loveC" aria-live="polite"></p></div>`;
      if (a) foot = `<button class="lnk" data-do="next">${S0.next}</button>`;
    }
    return { g: [C.arancio, INK, INK], title: S0[s + 'Q'], html: topBar(`<span>${t(S0.of, { a: p.i + 1, b: q.steps.length })}</span>`) + `<div class="wrap q">${h1(S0[s + 'Q'])}${body}<div class="foot"><button class="lnk" data-do="skipq">${S0.skipQ}</button>${foot}</div></div>` };
  },
  vs(p) {
    const v = Z.pairs; if (!v) return V.home();
    const side = id => { const e = ent(id); return `<button class="side" style="${css(e)};background:${LOOK[e.art][0]};color:${LOOK[e.art][2]}" data-do="choose" data-v="${id}" data-f="c${id}">${collage(e, E.W, 1)}<span><span class="big" style="color:${LOOK[e.art][1]};${T(e).length > 26 ? 'font-size:27px' : ''}">${esc(T(e))}</span><small class="who"><b>${esc(by(e))}</b></small><span class="tags">${[kindOf(e), ...E.arr(e.genre).map(genreN), ...[E.ageOf(e)].filter(Boolean).map(ageN)].map(x => `<i>${esc(x)}</i>`).join('<span class="sr">, </span>')}</span><small>${esc(L(e.hook))}</small></span></button>`; };
    const [a, b] = v.list[p.i];
    return { g: [C.sabbia, INK, INK], cls: 'vsm', title: S0.thisQ, html: topBar(`<h1 tabindex="-1" style="font-size:27px;color:inherit">${S0.thisQ}</h1><span>${t(S0.of, { a: p.i + 1, b: v.list.length })}</span>`) + `<div class="vs">${side(a)}<button class="mid" data-do="choose" data-v="" data-f="none">${S0.neither}</button>${side(b)}</div>` };
  },
  rec(p) {
    const r = Z.recs.find(x => x.k === p.k);
    const start = `<button data-do="restart">${S0.restart}</button>`;
    if (!r) return { g: [C.sabbia, INK, INK], title: S0.noRec, html: topBar() + `<div class="wrap empty">${h1(S0.noRec, size(S0.noRec))}<p>${S0.noRecS}</p><button class="go" data-do="restart">${S0.toHome}</button></div>` };
    if (r.fail) {
      const all = !r.loosen.length, T0 = r.fail === 'filters' ? S0.failFilters : S0.failAnswered;
      return { g: [C.arancio, INK, INK], title: T0, html: topBar(start) + `<div class="wrap empty">${h1(T0, size(T0))}<p>${r.fail === 'filters' ? S0.failFiltersS : all ? S0.failAll : S0.failAnsweredS}</p>${r.loosen.map(l => `<button class="go" data-do="loosen" data-v="${l.drop.join(',')}"><span>${S0.loosen[l.drop.length > 1 ? 'all' : l.drop[0]]}<br><small style="font-weight:500">${l.n === 1 ? S0.works1 : t(S0.worksN, { n: l.n })}</small></span></button>`).join('')}</div>` };
    }
    const e = ent(r.id), alts = r.alts.map(ent);
    return { g: LOOK[e.art], title: T(e), html: topBar(start) + `<article class="wrap"><div class="hero">${collage(e, E.W)}<div class="txt">${head(e)}${background(e)}${answerBar(e)}${where(e)}${tip(e)}
      ${r.notes.map(n => `<p class="note">${S0[{ feel: 'relaxFeel', dist: 'relaxDist', recent: 'relaxRecent' }[n]]}</p>`).join('')}
      <section class="card gap why" aria-labelledby="w"><h3 id="w" style="margin-bottom:9px">${S0.why}</h3><ul>${r.reasons.map(x => `<li>${reason(x, e)}</li>`).join('')}</ul></section>
      <div class="list gap"><button class="go" data-do="same" data-f="same"><span>${S0.same}<small>${S0.sameS}</small></span></button><a class="go line" href="#work-${e.id}" data-e="${e.id}" data-f="full">${S0.full}</a></div></div></div>
      <section class="sec"><h2>${S0.alts}</h2>${alts.length ? `<div class="list cols">${alts.map(a => `<button class="card row" data-do="alt" data-v="${a.id}" data-f="a${a.id}">${thumb(a, E.W)}<span><b>${esc(T(a))}</b><small>${esc(kindOf(a))}. ${esc(by(a))}</small><small>${esc(L(a.hook))}</small>${a.rare && a.scales.fame <= 2 ? `<small><b>${S0.rare}</b></small>` : ''}</span></button>`).join('')}</div>` : `<p>${S0.noAlt}</p>`}</section>
      ${r.conn.length ? `<section class="sec"><h2>${S0.conn}</h2><div class="list cols">${r.conn.map(i => { const l = e.links[i]; return `<div class="card">${row(ent(l.to), `<small style="margin-top:4px">${esc(L(l))}</small>`)}</div>`; }).join('')}</div></section>` : ''}</article>` };
  },
  cat(p) {
    const f = [['', S0.all], ...LAB.tags.art.map(x => [x.id, L(x)])];
    return { g: [PAPER, INK, INK], title: S0.catT, html: `<div class="wrap" style="padding-top:18px">${h1(S0.catT, size(S0.catT))}<div class="filters"><div><label class="sr" for="q">${S0.search}</label><input class="field" id="q" data-f="q" data-in="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="${S0.search}" value="${esc(p.q || '')}"></div>
      <div class="sel"><label>${S0.maxTime}<select class="field" id="ft" data-ch="time" data-f="ft"><option value="">${S0.anyTime}</option>${LAB.tags.time.slice(0, -1).map(x => `<option value="${x.id}" ${p.time === x.id ? 'selected' : ''}>${esc(L(x))}</option>`).join('')}</select></label><label>${S0.wantFeel}<select class="field" id="ff" data-ch="feel" data-f="ff"><option value="">${S0.anyFeel}</option>${E.FEELS.map(x => `<option value="${x}" ${p.feel === x ? 'selected' : ''}>${S0.feelN[x]}</option>`).join('')}</select></label></div>
      <div class="arts" role="group" aria-label="${S0.art}">${f.map(([v, n]) => `<button class="chip" aria-pressed="${(p.art || '') === v}" data-do="fart" data-v="${v}" data-f="fa${v}">${esc(n)}</button>`).join('')}</div></div>
      <p class="count" id="count" role="status"></p><div id="res">${''}</div></div>`, after: results };
  },
  e(p) {
    const e = Object.hasOwn(E.byId, p.id) && ent(p.id);
    if (!e) return { g: [C.sabbia, INK, INK], title: S0.notFound, html: topBar() + `<div class="wrap empty">${h1(S0.notFound, size(S0.notFound))}<button class="go" data-do="tocat">${S0.catT}</button></div>` };
    const s = status(e.id)?.a, ch = (a) => `<button class="chip" aria-pressed="${s === a}" data-do="set" data-v="${a}" data-id="${e.id}" data-f="s${a}">${S0.st[a]}</button>`;
    const facets = Object.keys(S0.facet).map(f => [f, E.arr(e[f])]).filter(x => x[1].length);
    return { g: LOOK[e.art], title: T(e), html: topBar() + `<article class="wrap"><div class="hero">${collage(e, E.W)}<div class="txt">${head(e, 1)}${background(e)}${where(e)}${tip(e)}
      <section class="card gap" style="margin-top:20px"><h3 id="ya" style="margin-bottom:11px">${S0.hers}</h3><div class="sts" role="group" aria-labelledby="ya">${['totry', 'liked', 'soso', 'disliked'].map(ch).join('')}</div>${s === 'known' || s === 'notnow' ? `<p style="margin-top:9px">${S0.st[s]}</p>` : ''}<div class="fb">${reasonsUI(e.id) ? '<div style="height:12px"></div>' + reasonsUI(e.id) : ''}</div>${s ? `<button class="lnk" data-do="unset" data-id="${e.id}" data-f="un">${S0.removeA}</button>` : ''}</section>
      <section class="card"><h3 style="margin-bottom:9px"><label for="note">${S0.note}</label></h3><textarea class="field" id="note" data-f="note" data-in="note" data-id="${e.id}" maxlength="${E.MAXNOTE}" placeholder="${S0.noteP}" aria-describedby="nst">${esc(S.notes[e.id] || '')}</textarea><small id="nst" role="status">${S0.noteS}</small></section>
      <button class="go gap" data-do="near" data-v="${e.id}" data-f="near">${S0.near}</button></div></div>
      <section class="sec"><h2>${S0.links}</h2><div class="list cols">${e.links.map(link).join('')}</div>${relations(e)}</section>
      <div class="cols sec"><section class="card"><h2 style="margin-bottom:16px">${S0.scales}</h2><div class="sc">${E.SCALES.map(k => scale(k, e.scales[k], e)).join('')}</div></section>
      <section class="card"><h2 style="margin-bottom:16px">${S0.tags}</h2><div class="tg">${facets.map(([f, v]) => `<div><h3>${S0.facet[f]}</h3><div class="chips">${v.map(x => `<button class="chip" data-do="tag" data-v="${esc(lab(f + ':' + x))}" data-f="t${f + x}">${esc(lab(f + ':' + x))}</button>`).join('')}</div></div>`).join('')}</div></section></div>
      <section class="sec"><h2>${S0.source}</h2><p><a class="lnk" href="https://www.wikidata.org/wiki/${e.source.wikidata}" target="_blank" rel="noopener noreferrer">${S0.wd}</a></p>${e.image ? `<p><a class="lnk" href="${esc(e.image.page)}" target="_blank" rel="noopener noreferrer">${esc(t(S0.img, { s: e.image.source }))}</a><br>${esc(t(S0.lic, { l: nameL(e.image.licence) }))}</p>` : ''}<p style="margin-top:8px;max-width:36em">${S0.imgNote}</p></section></article>` };
  },
  nb() {
    const G = { totry: S.log.filter(x => x.a === 'totry'), liked: S.log.filter(x => x.a === 'liked'), other: S.log.filter(x => !['totry', 'liked'].includes(x.a)), notes: Object.keys(S.notes).map(id => ({ id })) };
    for (const k in G) G[k] = G[k].slice().reverse();
    const T1 = E.taste(S.log, S.muted), tr = E.traits(T1), pr = E.scalePrefs(T1), none = !S.log.length && !nNotes();
    const item = (x, g) => { const e = ent(x.id); return `<li class="card it">${row(e, g === 'other' ? `<small>${S0.st[x.a]}</small>` : '')}${g === 'notes' ? `<q>${esc(S.notes[x.id])}</q>` : `<div class="act">${g === 'totry' ? `<span>${S0.tried}</span>${['liked', 'soso', 'disliked'].map(a => `<button class="chip" data-do="set" data-v="${a}" data-id="${e.id}" data-f="n${a + e.id}">${S0.st[a]}</button>`).join('')}` : ''}<button class="lnk rm" data-do="unset" data-id="${e.id}" data-f="u${e.id}" aria-label="${esc(t(S0.rmA, { t: T(e) }))}">${S0.rm}</button></div>`}</li>`; };
    const mName = k => k.startsWith('scale:') ? L(LAB.scales[k.slice(6)]) : lab(k);
    return { g: [C.rosa, C.blu, INK], title: S0.noteT, html: `<div class="wrap" style="padding-top:18px">${h1(S0.noteT, size(S0.noteT))}<div class="jump">${Object.keys(G).map(k => `<a href="#g-${k}" data-do="jump" data-v="g-${k}"><span class="big">${G[k].length}</span>${S0.gr[k]}</a>`).join('')}</div>
      ${none ? '' : identikit()}
      ${none ? `<div class="empty sec"><p>${S0.emptyN}</p><button class="go" data-do="restart">${S0.toHome}</button></div>` : Object.keys(G).map(k => `<section class="sec" id="g-${k}"><h2 tabindex="-1">${S0.gr[k]} (${G[k].length})</h2>${G[k].length ? `<ul class="list cols">${G[k].map(x => item(x, k)).join('')}</ul>` : `<p>${S0.grE[k]}</p>`}</section>`).join('')}
      <section class="sec"><h2>${S0.learn}</h2>${tr.length || pr.length ? `<div class="cols">${tr.length ? `<div class="card"><p style="margin-bottom:8px">${S0.learnS}</p>${tr.map(x => { const n = Math.round(x.rel * 100); return `<div class="tr"><div><b>${esc(lab(x.k))}</b> <small>${S0.facet[E.facet(x.k)]}</small></div><div class="mt" role="img" aria-label="${t(S0.strength, { n })}"><i style="width:${n}%"></i></div><button class="lnk" data-do="mute" data-v="${x.k}" data-f="m${x.k}" aria-label="${esc(t(S0.rmA, { t: lab(x.k) }))}">${S0.rm}</button></div>`; }).join('')}</div>` : ''}
        ${pr.length ? `<div class="card"><h3 style="margin-bottom:8px">${S0.prefs}</h3>${pr.map(x => { const d = LAB.scales[x.s]; return `<div class="tr"><div><b>${esc(L(d))}</b> ${esc(t(S0.prefTo, { w: d[(x.v > 0 ? 'high_' : 'low_') + LANG] }))}</div><button class="lnk" data-do="mute" data-v="scale:${x.s}" data-f="mscale:${x.s}" aria-label="${esc(t(S0.rmA, { t: L(d) }))}">${S0.rm}</button></div>`; }).join('')}</div>` : ''}</div>` : `<p>${S0.learnE}</p>`}
        ${S.muted.length ? `<div class="card gap"><h3 style="margin-bottom:10px">${S0.mutedT}</h3><div class="chips">${S.muted.map(k => `<button class="chip" data-do="unmute" data-v="${k}" data-f="un${k}">${esc(mName(k))}: ${low(S0.putBack)}</button>`).join('')}</div></div>` : ''}</section>
      <section class="sec"><h2>${S0.backup}</h2><p style="margin-bottom:14px">${S0.backupS}</p><div class="cols"><div class="card"><button class="go plain" data-do="copy" data-f="copy">${S0.copy}</button><p id="cpS" role="status" style="margin-top:8px"></p><label class="sr" for="out">${S0.backupTxt}</label><textarea class="field" id="out" readonly hidden></textarea></div>
        <div class="card"><label class="l" for="in">${S0.restoreL}</label><textarea class="field" id="in" autocomplete="off" spellcheck="false" aria-describedby="inE"></textarea><p class="err" id="inE" role="alert"></p><button class="go plain gap" data-do="restore" data-f="rst">${S0.restore}</button></div></div></section>
      <section class="sec"><h2>${S0.langT}</h2><p style="margin-bottom:14px">${S0.langS}</p>${langB('go plain', 'lang2')}</section>
      <section class="sec"><h2>${S0.erase}</h2><p style="margin-bottom:14px">${S0.eraseS}</p><button class="go plain line" style="max-width:420px" data-do="erase" data-f="era">${S0.erase}</button></section></div>` };
  }
};
/* Identikit: frasi e grafici fatti solo dalle risposte salvate qui (conti in E.portrait). Ogni numero è anche scritto. */
const listOf = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + S0.and + l.at(-1);
const dec = v => v.toLocaleString(LANG, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
function identikit() {
  const p = E.portrait(S.log, S.muted), I = S0.id, box = x => `<section class="sec" id="idk"><h2>${I.t}</h2>${x}</section>`;
  if (p.need) return box(`<div class="card face"><svg viewBox="0 0 88 104" aria-hidden="true"><path d="${NOSE}"/></svg><div><p>${p.need === 1 ? I.need1 : t(I.need, { n: p.need })}</p></div></div>`);
  const arts = Object.entries(p.arts).sort((a, b) => b[1] - a[1]), share = arts[0][1] / p.n, an = arts.map(x => I.arts[x[0]]), say = [];
  say.push(share >= .65 ? t(I.one, { a: an[0] }) : arts.length > 4 && share < .4 ? t(I.many, { n: arts.length }) : t(I.two, { a: an[0], b: an[1] }));
  if (p.tones[1]) say.push(t(I.tone2, { a: low(lab(p.tones[0])), b: low(lab(p.tones[1])) })); else if (p.tones[0]) say.push(t(I.tone1, { a: low(lab(p.tones[0])) }));
  if (p.feels.length) say.push(t(p.feels[1] ? I.feel : I.feel1, { k: names(p.feels) }));
  if (p.themes.length) say.push(t(p.themes[1] ? I.themes : I.theme, { k: listOf(p.themes.map(k => low(lab(k)))) }));
  const strong = p.scales.filter(x => Math.abs(x.d) >= .5).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 2).map(x => I.sc[x.s][x.d > 0 ? 1 : 0]);
  if (strong.length) { const s = strong.join(I.join); say.push(s[0].toUpperCase() + s.slice(1) + '.'); }
  if (p.place) say.push(t(I.place, { p: lab(p.place.k), a: p.place.n, n: p.n }));
  if (p.no.length) say.push(t(I.no, { k: listOf(p.no.map(r => low(L(LAB.reasons.find(x => x.id === r))))) }));
  const max = Math.max(...Object.values(p.arts)), eraMax = Math.max(...p.eras), pos = v => (v - 1) / 4 * 100;
  return box(`<div class="card face"><svg viewBox="0 0 88 104" aria-hidden="true"><path d="${NOSE}"/></svg><div><h3 class="big">${esc(p.tones[0] ? t(I.name, { a: low(lab(p.tones[0])) }) : I.plain)}</h3></div><div class="say"><p>${esc(say.join(' '))}</p><small>${t(I.from, { n: p.n })}</small></div></div>
    ${p.heart ? `<div class="cols gap"><div class="card"><h3>${I.heart}</h3>${row(ent(p.heart), '')}</div><div class="card"><h3>${I.odd}</h3>${row(ent(p.odd), '')}</div></div>` : ''}
    <div class="charts gap"><div class="card"><h3>${I.artsT}</h3><ul class="bars">${LAB.tags.art.map(x => [x, p.arts[x.id] || 0]).sort((a, b) => b[1] - a[1]).map(([x, n]) => `<li><span>${esc(I.arts[x.id][0].toUpperCase() + I.arts[x.id].slice(1))}</span><i aria-hidden="true">${n ? `<b style="width:${n / max * 100}%"></b>` : ''}</i><span class="n">${n}</span></li>`).join('')}</ul></div>
    <div class="card"><h3>${I.erasT}</h3><ul class="colu">${p.eras.map((n, i) => `<li aria-label="${esc(I.eras[i])}: ${n}"><span class="n" aria-hidden="true" style="--h:${n / eraMax * 116}px">${n || ''}</span><i aria-hidden="true" style="height:${n / eraMax * 100}%"></i><span aria-hidden="true">${['&lt;1800', 1800, 1900, 1945, 1970, 1990, 2010][i]}</span></li>`).join('')}</ul><small>${I.erasS}</small></div>
    <div class="card wide"><h3>${I.scT}</h3><p class="lgd"><span><i class="you"></i>${I.you}</span><span><i class="all"></i>${I.all}</span></p><ul class="dots">${p.scales.map(x => { const d = LAB.scales[x.s]; return `<li aria-label="${esc(t(I.scA, { n: L(d), y: dec(x.you), c: dec(x.all), l: d['low_' + LANG], h: d['high_' + LANG] }))}"><div aria-hidden="true"><b>${esc(L(d))}</b><span class="n">${dec(x.you)}</span></div><div class="trk" aria-hidden="true"><i class="you" style="left:${pos(x.you)}%"></i><i class="all" style="left:${pos(x.all)}%"></i></div><div aria-hidden="true"><small>${esc(d['low_' + LANG])}</small><small>${esc(d['high_' + LANG])}</small></div></li>`; }).join('')}</ul></div></div>`);
}
/* nel riquadro «Da dove iniziare» ogni opera nominata porta alla sua scheda */
const stepHtml = st => (st.refs || []).reduce((h, r) => h.replace(esc(L(r)), () => `<a href="#work-${r.to}" data-e="${r.to}" data-f="st${r.to}">${esc(L(r))}</a>`), esc(L(st)));
function head(e, full) {
  const o = e.title.original;
  return taped(220, kindOf(e) + ', ' + low(lab('time:' + e.time)), e.id) + h1(T(e), size(T(e))) + `<p class="who">${esc(by(e))}</p>${full && o && o !== T(e) ? `<p>${e.type === 'creator' ? S0.origN : S0.origT}: ${esc(o)}</p>` : ''}<p class="hook">${esc(L(e.hook))}</p>`;
}
const tip = ({ step: st }) => st ? `<div class="tipb"><b>${S0.stepK[st.kind] || S0.stepK.tip}</b>${stepHtml(st)}</div>` : '';
function reason(x, e) {
  const lk = id => `<a href="#work-${id}" data-e="${id}">${esc(T(ent(id)))}</a>`, from = () => t(esc(S0.from[x.role] || S0.from.liked), { t: lk(x.from) });
  switch (x.y) {
    case 'feel': return esc(x.keys.length ? t(S0.whyFeel[x.feel], { k: names(x.keys) }) : S0.whyFeelGoal[x.feel]);
    case 'link': { const o = ent(x.of), l = o.links.find(l => l.to === (x.of === e.id ? x.from : e.id)); return from() + ' ' + esc(L(l)); }
    case 'same': return t(esc(S0.whySame), { t: lk(x.from), k: esc(names(x.keys)) });
    case 'like': return from() + ' ' + esc(t(S0.common, { k: names(x.keys) }));
    case 'leap': return esc(t(S0.whyLeap, { c: x.ch.map(c => S0.change[c]).join(', ').replace(/, ([^,]*)$/, S0.and + '$1'), k: names([x.key]) }));
    case 'traits': return esc(t(S0.whyTraits, { k: names(x.keys) }));
    case 'scale': { const d = forArt(LAB.scales[x.s], e); return esc(t(S0.whyScale, { s: L(d), w: d[(x.up ? 'high_' : 'low_') + LANG] })); }
    case 'fame': return S0.whyFame[x.fame];
    case 'time': return S0.whyTime;
    default: return S0[x.y];
  }
}
/* Dove vederla, ascoltarla o leggerla. Indirizzi sicuri se Wikidata ne ha uno (src/dove.json), altrimenti una ricerca.
   Niente si apre o si scarica finché non si tocca il link. */
function where(e) {
  const d = DOVE[e.id] || {}, u = encodeURIComponent, name = e.creator && e.creator.name !== 'Autore ignoto' ? e.creator.name.split(',')[0] : '', q = u((T(e) + ' ' + name).trim()), l = [];
  const tube = x => 'https://www.youtube.com/results?search_query=' + x, vid = d.yt && 'https://www.youtube.com/watch?v=' + u(d.yt);
  if (e.art === 'film') { if (vid) l.push(['video', vid]); l.push(['trailer', tube(u(`${T(e)} ${e.year || ''} trailer`))]); }
  else if (e.art === 'music') { if (vid) l.push(['video', vid]); if (d.sp) l.push(['spotify', 'https://open.spotify.com/album/' + u(d.sp)]); l.push(['listen', tube(q)]); }
  else if (e.art === 'book' || e.art === 'comic') { if (d.gut) l.push(['free', 'https://www.gutenberg.org/ebooks/' + u(d.gut)]); l.push(['book', 'https://openlibrary.org/search?q=' + u((e.title.en + ' ' + name).trim())]); }
  else l.push(d.img ? ['see', 'https://commons.wikimedia.org/wiki/File:' + u(d.img)] : ['image', 'https://www.google.com/search?udm=2&q=' + q]);
  return `<section class="card gap where"><h2>${S0.whereT[e.art] || S0.whereT.see}</h2><div class="list">${l.map(([k, h], i) => `<a class="go${i ? ' line' : ''}" href="${esc(h)}" target="_blank" rel="noopener noreferrer">${S0.where[k]}</a>`).join('')}</div></section>`;
}
function link(l) {
  const k = l.kind, h = [...new Set(l.history.map(([f, v]) => lab(f + ':' + v)))];
  const extra = k === 'documented' ? `${esc(L(l.fact))}. <a class="lnk" style="min-height:44px" href="${esc(l.source)}" target="_blank" rel="noopener noreferrer">${S0.evid}</a>` : k === 'historical' ? esc((h.length ? h : [S0.years]).join(', ')) : l.why.length ? esc(t(S0.shared, { k: l.why.map(([f, v]) => lowLab(f + ':' + v)).join(', ') })) : '';
  return `<div class="card lk">${row(ent(l.to), stampTxt(l.to))}<p>${esc(L(l))}</p><p class="kind"><b>${S0.kind[k]}.</b> ${extra}</p></div>`;
}
const stampTxt = id => { const s = status(id); return s ? `<small><b>${S0.st[s.a]}</b></small>` : ''; };
function relations(e) {
  const r = (e.relations || []).filter(x => x.verified); if (!r.length) return '';
  return `<div class="card gap"><h3 style="margin-bottom:10px">${S0.rel}</h3><ul class="why">${r.map(x => `<li>${esc(t(S0.relK[x.kind], { n: x.name }))}<br><small>${esc(t(S0.relS, { s: nameL(x.source) }))}</small></li>`).join('')}</ul></div>`;
}
const scale = (k, v, e) => { const d = forArt(LAB.scales[k], e), l = d['low_' + LANG], h = d['high_' + LANG]; return `<div role="img" aria-label="${esc(t(S0.sA, { n: L(d), v, l, h }))}"><div class="h">${esc(L(d))}</div><div class="r"><span>${esc(l)}</span><span class="pips">${[1, 2, 3, 4, 5].map(i => `<i class="${i === v ? 'on' : ''}"></i>`).join('')}</span><span>${esc(h)}</span></div></div>`; };
function answerBar(e, day) {
  const s = status(e.id)?.a;
  const box = x => `<section id="bar" class="vote gap" aria-label="${S0.answer}">${x}</section>`;
  if (!s || Z.edit === e.id) return box(`<b>${S0.voteT}</b><div class="ans" role="group" aria-label="${S0.answer}">${Object.keys(S0.a).map(a => `<button data-do="set" data-v="${a}" data-id="${e.id}" data-f="b${a}">${ICON[a]}${S0.a[a]}</button>`).join('')}</div>`);
  return box(`<div class="fb"><b id="fbT" tabindex="-1" data-f="fbT">${S0.done[s]}</b>${s === 'known' ? `<div class="chips" style="margin-top:10px">${['liked', 'soso', 'disliked'].map(a => `<button class="chip" data-do="set" data-v="${a}" data-id="${e.id}" data-f="k${a}">${S0.st[a]}</button>`).join('')}</div>` : reasonsUI(e.id)}<div class="end"><button class="lnk" data-do="edit" data-v="${e.id}" data-f="ed">${S0.change1}</button>${day ? `<button class="go" data-do="near" data-v="${e.id}" data-f="bm">${S0.near}</button>` : ['disliked', 'soso', 'notnow'].includes(s) ? `<button class="go" data-do="another" data-f="bm">${S0.more}</button>` : `<button class="go" data-do="same" data-f="bm">${S0.same}</button>`}</div></div>`);
}
function loveList() {
  const q = Z.quiz, sel = q.a.love && ent(q.a.love);
  if (sel) return `<div class="card row" style="grid-template-columns:72px 1fr auto">${thumb(sel, E.W)}<span><b>${esc(T(sel))}</b><small>${esc(by(sel))}</small></span><button class="lnk" data-do="unlove">${S0.loveClear}</button></div>`;
  const l = E.findWork(q.txt || '').slice(0, 5);
  return l.map(e => `<button class="card row" data-do="love" data-v="${e.id}" data-f="l${e.id}">${thumb(e, E.W)}<span><b>${esc(T(e))}</b><small>${esc(kindOf(e))}. ${esc(by(e))}</small></span></button>`).join('') || (E.norm(q.txt || '') ? `<p>${S0.loveNone}</p>` : '');
}
const PAGE = 24;
const tile = e => `<li>${go2(e.id, 'tile', collage(e, E.W, 1) + `<div><span class="big">${esc(T(e))}</span><small><b>${esc(kindOf(e))}</b><br>${esc(by(e))}</small></div>${stamp(e.id)}`, css(e))}</li>`;
function results() {
  const p = cur.p, l = E.search(p.q, p), n = Math.max(PAGE, p.n || 0);
  $('#count').textContent = l.length === 1 ? S0.res1 : t(S0.res, { n: l.length });
  $('#res').innerHTML = l.length ? `<ul class="grid">${l.slice(0, n).map(tile).join('')}</ul>${l.length > n ? `<button class="go gap" data-do="more" data-f="mr">${t(S0.more24, { n: Math.min(PAGE, l.length - n) })}</button>` : ''}` : `<div class="empty"><h2>${S0.none}</h2><p>${S0.noneS}</p><button class="go plain" data-do="clear">${S0.clear}</button></div>`;
}
const setCat = p => { patch({ ...p, n: 0 }); Z.cat = { ...cur.p }; keep(); results(); };

/* ---------- disegno ---------- */
const TABS = [['home', 'tabHome', `<svg viewBox="0 0 88 104" aria-hidden="true"><path d="${NOSE}"/></svg>`], ['cat', 'tabCat', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z"/></svg>'], ['ex', 'tabEx', '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21zM17.5 6.5l-3.6 7.4-7.4 3.6 3.6-7.4z"/></svg>'], ['nb', 'tabNote', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2h14v20l-7-5-7 5z"/></svg>']];
function render(moved) {
  const v = V[cur.r](cur.p), b = document.body, m = $('main');
  const f = !moved && document.activeElement?.dataset?.f, y = moved ? Z.y[cur.i] || 0 : scrollY;
  b.style.cssText = `--g:${v.g[0]};--t:${v.g[1]};--x:${v.g[2]}`; b.classList.add('hasnav'); $('#tc').content = document.documentElement.style.backgroundColor = v.g[0]; // il telefono ne ricava la striscia sotto la barra
  document.title = v.title + ' · ' + S0.app;
  $('#warn').innerHTML = !storeOk || dataErr ? `<p class="warn">${!storeOk ? S0.noStore : S0.dataErr}</p>` : '';
  m.className = (v.cls || '') + (moved ? '' : ' still');
  m.innerHTML = v.html; if (v.after) v.after();
  const nav = $('nav'); nav.hidden = false; nav.innerHTML = TABS.map(([r, k, i]) => `<a href="#${HASH[r]}" data-tab="${r}" ${cur.r === r || r === 'home' && ['q', 'vs', 'rec', 'how'].includes(cur.r) || r === 'ex' && ['map', 'time', 'path', 'rooms'].includes(cur.r) ? 'aria-current="page"' : ''}>${i}${S0[k]}</a>`).join('');
  scrollTo(0, y);
  if (moved) $('main h1')?.focus({ preventScroll: true }); else if (f) document.querySelector(`[data-f="${CSS.escape(f)}"]`)?.focus({ preventScroll: true });
}
let tT; function toast(msg, undo) {
  clearTimeout(tT); const el = $('#toast'); el.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button class="lnk">${S0.undo}</button>` : ''}`;
  if (undo) el.querySelector('button').onclick = () => { undo(); el.innerHTML = ''; render(); };
  tT = setTimeout(() => el.innerHTML = '', undo ? 9000 : 4000);
}
function ask(title, text, yes, cb) {
  const d = $('dialog'); d.innerHTML = `<h2 id="dT">${esc(title)}</h2><p id="dP">${esc(text)}</p><button class="go plain" value="y">${esc(yes)}</button><button class="go plain line" autofocus>${S0.cancel}</button>`;
  const [y, n] = d.querySelectorAll('button'); y.onclick = () => { d.close(); cb(); }; n.onclick = () => d.close(); d.showModal();
}

/* ---------- consigli ---------- */
function recommend(req, replace) {
  const r = E.recommend(req, { ...S, aside: Z.aside }); r.k = ++Z.k;
  if (r.alts) Z.aside = [...(Z.aside || []), ...r.alts].slice(-60); // alternative già viste in questa visita: non si ripetono
  if (r.id) { S.shown = [...S.shown, r.id].slice(-200); save(); }
  Z.recs = [...Z.recs, r].slice(-40); Z.edit = null; go('rec', { k: r.k }, replace);
}
const curRec = () => Z.recs.find(r => r.k === cur.p.k);
function nextQ() {
  const q = Z.quiz, i = cur.p.i; if (i + 1 < q.steps.length) return go('q', { i: i + 1 });
  const a = q.a; if (a.love && status(a.love)?.a !== 'liked') setAnswer(a.love, 'liked');
  recommend({ distance: a.distance || 'close', feel: a.feel, time: a.time, fame: a.fame || undefined, ...q.kind, art: a.art || q.kind.art, love: a.love });
}
const DO = {
  // i testi si leggono all'avvio: si salva la scelta e si ricarica nello stesso punto
  lang() { try { localStorage.setItem(LKEY, LANG === 'en' ? 'it' : 'en'); } catch { return toast(S0.noStore); } Z.y[cur.i] = scrollY; keep(); location.reload(); },
  back, restart: () => go('home'), tocat: () => go('cat', { ...Z.cat }), resume: () => go('rec', { k: Z.k }),
  suggest: () => recommend({ distance: 'close', ...chosen() }),
  kind(v) {
    S.opt.art = v;
    prune();
    save(); $('#fine').innerHTML = fine(); document.querySelectorAll('.ctl [data-do=kind]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.v === v); b.classList.toggle('on', b.dataset.v === v); });
  },
  // genere e periodo: se ne possono accendere più d'uno; il primo pulsante li spegne tutti
  pickF(v, el) {
    const k = el.dataset.k, l = E.arr(S.opt[k]); S.opt[k] = !v ? [] : l.includes(v) ? l.filter(x => x !== v) : [...l, v];
    prune(k); save(); $('#fine').innerHTML = fine(); document.querySelector(`#fine [data-f="${k}:${v}"]`)?.focus({ preventScroll: true });
  },
  how: () => go('how'),
  quiz() { Z.quiz = { a: {}, txt: '', kind: chosen(), steps: ['feel', 'time', ...(S.log.filter(x => x.a === 'liked').length >= 3 ? [] : ['love']), ...(kindSel() ? [] : ['art']), 'fame', 'distance'] }; go('q', { i: 0 }); },
  pick(v) { const q = Z.quiz; q.a[q.steps[cur.p.i]] = v; nextQ(); },
  skipq() { const q = Z.quiz, s = q.steps[cur.p.i]; delete q.a[s]; if (s === 'love') q.txt = ''; nextQ(); }, next: nextQ,
  love(v) { Z.quiz.a.love = v; nextQ(); }, unlove() { delete Z.quiz.a.love; keep(); render(); $('#love').focus(); },
  vs() { Z.pairs = { list: E.pairs(S, undefined, 6, kindSel(), chosen().genre, chosen().age), kind: chosen(), got: [] }; go('vs', { i: 0 }); },
  choose(v) {
    const z = Z.pairs, i = cur.p.i; z.got[i] = v;
    if (i + 1 < z.list.length) return go('vs', { i: i + 1 });
    recommend({ distance: 'close', ...z.kind, picks: z.got.filter(Boolean), exclude: z.list.flat() });
  },
  another() { const { same, ...q } = curRec().req; recommend(q); },
  // resta nel gruppo dell'opera da cui si è partiti, anche premendo più volte
  same() { const r = curRec(); recommend({ ...r.req, same: r.req.same || r.id }); },
  alt(v) {
    const r = curRec(), n = E.recommend({ ...r.req, same: undefined, force: v }, S); if (!n.id) return;
    const prev = [r.id, ...r.alts].filter(id => id !== v && !(status(id) && status(id).a !== 'notnow'));
    n.req = r.req; n.alts = [...new Set([...prev, ...n.alts])].filter(id => id !== v).slice(0, 2); n.notes = n.notes.filter(x => x === 'feel'); n.k = ++Z.k;
    S.shown = [...S.shown, v].slice(-200); save(); Z.recs = [...Z.recs, n].slice(-40); Z.edit = null; go('rec', { k: n.k });
  },
  loosen(v) { const q = { ...curRec().req }; v.split(',').forEach(k => delete q[k]); recommend(q); },
  near: v => recommend({ near: v, distance: 'close' }),
  set(a, el) {
    const id = el.dataset.id, s = status(id)?.a; Z.edit = null;
    if (s !== a) setAnswer(id, a); render();
    if (cur.r === 'rec' || cur.r === 'home') $('#fbT')?.focus({ preventScroll: true }); else if (cur.r === 'nb') { toast(S0.done[a]); if (document.activeElement === document.body) $('#g-totry h2')?.focus({ preventScroll: true }); }
  },
  edit(v) { Z.edit = v; render(); $('#bar button').focus({ preventScroll: true }); },
  unset(v, el) { const u = dropAnswer(el.dataset.id); render(); toast(S0.removed, u); if (document.activeElement === document.body) (cur.r === 'nb' ? $('#g-totry h2') || $('h1') : $('#ya') && document.querySelector('.sts button')).focus({ preventScroll: true }); },
  reason(v, el) { const s = status(el.dataset.id); if (!s) return; s.r = s.r.includes(v) ? s.r.filter(x => x !== v) : [...s.r, v]; save(); render(); },
  fart(v) { setCat({ art: v }); document.querySelectorAll('.arts .chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); },
  more() { const n = Math.max(PAGE, cur.p.n || 0); patch({ n: n + PAGE }); Z.cat = { ...cur.p }; keep(); results(); document.querySelectorAll('.tile')[n]?.focus({ preventScroll: true }); },
  clear() { patch({ q: '', art: '', time: '', feel: '', n: 0 }); Z.cat = {}; render(); $('#q').focus(); },
  tag: v => { Z.cat = { q: v }; go('cat', { q: v }); },
  jump(v) { const h = document.getElementById(v); if (!h) return; h.scrollIntoView(); h.querySelector('h2').focus({ preventScroll: true }); },
  mute(v) { S.muted = [...new Set([...S.muted, v])]; save(); render(); document.querySelector(`[data-f="${CSS.escape('un' + v)}"]`)?.focus({ preventScroll: true }); },
  unmute(v) { S.muted = S.muted.filter(k => k !== v); save(); render(); (document.querySelector(`[data-f="${CSS.escape('m' + v)}"]`) || $('h1')).focus({ preventScroll: true }); },
  async copy() {
    const o = $('#out'), s = $('#cpS'); o.hidden = false; o.value = E.makeBackup(S);
    try { await navigator.clipboard.writeText(o.value); s.textContent = S0.copied; } catch { o.focus(); o.select(); s.textContent = S0.copyMan; }
  },
  restore() {
    const x = $('#in').value.trim(), er = $('#inE'), r = x ? E.parseBackup(x) : { err: 'empty' };
    er.textContent = r.err ? S0.err[r.err] : ''; if (r.err) return $('#in').focus();
    const put = () => { S = r.ok; save(); render(true); scrollTo(0, 0); toast(S0.restored); };
    S.log.length || nNotes() ? ask(S0.restoreQ, t(S0.restoreQS, { n: r.ok.log.length, m: Object.keys(r.ok.notes).length }), S0.restoreY, put) : put();
  },
  erase: () => ask(S0.eraseQ, t(S0.eraseQS, { n: S.log.length, m: nNotes() }), S0.eraseY, () => {
    S = fresh(); Z = { recs: [], k: 0, y: {}, cat: {}, quiz: null, pairs: null }; try { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '.rovinato'); } catch {} dataErr = false; keep(); render(true); toast(S0.erased);
  })
};
document.addEventListener('click', ev => {
  const a = ev.target.closest('[data-do],[data-e],[data-tab]'); if (!a || (a.href && (ev.ctrlKey || ev.metaKey || ev.shiftKey))) return;
  const d = a.dataset; if (a.tagName === 'A') ev.preventDefault();
  if (d.do) DO[d.do](d.v, a); else if (d.e) go('e', { id: d.e }); else if (d.tab !== cur.r) go(d.tab, d.tab === 'cat' ? { ...Z.cat } : {}); else scrollTo(0, 0);
});
// un pannello aperto resta aperto quando la pagina si ridisegna
document.addEventListener('toggle', ev => { const k = ev.target.dataset?.k; if (k && ev.target.isConnected) opened[k] = ev.target.open; }, true);
document.addEventListener('change', ev => {
  const d = ev.target.dataset, v = ev.target.value;
  if (d.ch) setCat({ [d.ch]: v });
});
let iT; document.addEventListener('input', ev => {
  const el = ev.target, k = el.dataset.in;
  if (k === 'q') { clearTimeout(iT); const c = cur.i; iT = setTimeout(() => c === cur.i && setCat({ q: el.value }), 150); }
  if (k === 'love') { Z.quiz.txt = el.value; delete Z.quiz.a.love; $('#loveR').innerHTML = loveList(); $('#loveC').textContent = t(S0.res, { n: $('#loveR').querySelectorAll('button').length }); }
  if (k === 'note') { const x = el.value.slice(0, E.MAXNOTE); if (x.trim()) S.notes[el.dataset.id] = x; else delete S.notes[el.dataset.id]; save(); clearTimeout(iT); iT = setTimeout(() => { const s = $('#nst'); if (s) s.textContent = x.length >= E.MAXNOTE ? S0.noteMax : storeOk ? S0.noteOk : S0.noStore; }, 500); }
});
// un'altra scheda del browser ha cambiato i dati
addEventListener('storage', ev => { if (ev.key === KEY || ev.key === null) { S = load(); if (document.activeElement?.dataset?.in !== 'note') render(); } });

document.documentElement.lang = LANG; $('.skip').textContent = S0.skip; $('nav').setAttribute('aria-label', S0.nav);
$('.skip').onclick = ev => { ev.preventDefault(); $('main h1').focus(); };
// parte per ultimo, quando anche explore.js ha aggiunto le sue schermate
function boot() {
if (history.state?.r) cur = history.state; else { cur = { i: 0, ...parse() }; Z.y = {}; hist('replaceState', cur); }
render(true);
}
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
