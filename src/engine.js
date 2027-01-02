/* Motore di Good Nose: funzioni pure, nessun accesso al DOM. */
function makeEngine(CAT, LAB) {
  const byId = Object.fromEntries(CAT.map(e => [e.id, e]));
  const N = CAT.length;
  const TIMES = LAB.tags.time.map(x => x.id);
  // peso di ogni famiglia di tag: "method" conta più di tutto
  const FW = { method: 2, theme: 1.6, tone: 1.5, sensation: 1.5, genre: 1.5, movement: 1.3, context: 1, scene: 1, goal: .7, period: .7 };
  const DEEP = ['method', 'theme', 'sensation', 'tone'];
  const SCALES = Object.keys(LAB.scales);
  const STATUSES = ['totry', 'liked', 'soso', 'disliked', 'known', 'notnow'];
  const DISTANCES = ['close', 'step', 'leap'];
  const NOTNOW_MS = 3 * 864e5, RECENT = 40;
  const arr = v => v == null ? [] : Array.isArray(v) ? v : [v];
  const facet = k => k.slice(0, k.indexOf(':'));

  // in ogni famiglia la prima etichetta è la principale: le altre contano meno
  const POS = [1, .8, .65];
  const tags = {}, tw = {}, df = {}, key = Object.fromEntries(Object.keys(FW).map(f => [f, new Map()]));
  const keyOf = (f, t) => { let k = key[f].get(t); if (!k) key[f].set(t, k = f + ':' + t); return k; };
  for (const e of CAT) {
    const w = tw[e.id] = {};
    tags[e.id] = Object.keys(FW).flatMap(f => arr(e[f]).map((t, i) => { const k = keyOf(f, t); w[k] = POS[Math.min(i, 2)]; return k; }));
    for (const k of tags[e.id]) df[k] = (df[k] || 0) + 1;
  }
  // i tag rari pesano di più; quelli usati in modo vago (LAB.clarity, calcolata da tools/aggiungi.mjs) di meno
  const W = {};
  for (const k in df) W[k] = FW[facet(k)] * Math.log(1 + N / df[k]) * (LAB.clarity?.[k] ?? 1);
  // e.hub: quanto un'opera somiglia un po' a tutto (0-100, da tools/aggiungi.mjs). Chi somiglia a tutto parte svantaggiato
  const HUB = CAT.reduce((a, e) => a + (e.hub || 0), 0) / N, HW = .6;
  const hub = e => HW * ((e.hub ?? HUB) - HUB) / 100;

  const stat = {};
  const setStat = (s, val) => {
    const m = CAT.reduce((a, e) => a + val(e), 0) / N;
    stat[s] = { m, sd: Math.sqrt(CAT.reduce((a, e) => a + (val(e) - m) ** 2, 0) / N) || 1, val };
  };
  SCALES.forEach(s => setStat(s, e => e.scales[s]));
  setStat('time', e => TIMES.indexOf(e.time));
  const zs = {};
  const z = (e, s) => (zs[e.id] ??= Object.fromEntries(Object.keys(stat).map(k => [k, (stat[k].val(e) - stat[k].m) / stat[k].sd])))[s];

  const normOf = p => { let s = 0; for (const k in p) s += (W[k] || 0) * p[k] * p[k]; return Math.sqrt(s); };
  const own = {};
  for (const e of CAT) own[e.id] = normOf(tw[e.id]);
  const AVG = CAT.reduce((a, e) => a + own[e.id], 0) / N;
  const cos = (p, e, n) => { let s = 0; const w = tw[e.id]; for (const k of tags[e.id]) if (p[k]) s += W[k] * p[k] * w[k]; return s / (n * own[e.id]); };
  /* Come cos, ma per tutto il catalogo in un colpo: per ogni etichetta l'elenco delle opere che la portano. */
  const num = Object.fromEntries(CAT.map((e, i) => [e.id, i])); let post;
  const cosAll = (p, n) => {
    if (!post) { post = {}; CAT.forEach((e, i) => { for (const k of tags[e.id]) (post[k] ||= []).push(i, W[k] * tw[e.id][k]); }); }
    const s = new Float64Array(N);
    for (const k in p) { const v = p[k], l = post[k]; if (v && l) for (let j = 0; j < l.length; j += 2) s[l[j]] += v * l[j + 1]; }
    for (let i = 0; i < N; i++) s[i] /= n * own[CAT[i].id];
    return s;
  };
  const sim = (a, b) => cos(tw[a.id], b, own[a.id]);
  const shared = (a, b) => { const s = new Set(tags[b.id]); const v = k => W[k] * tw[a.id][k] * tw[b.id][k]; return tags[a.id].filter(k => s.has(k)).sort((x, y) => v(y) - v(x)); };

  /* Da un'opera all'altra: la strada più corta (una, due o tre tappe) in cui anche il passaggio più debole regge.
     Le tappe sono opere abbastanza note, di arti possibilmente diverse; avoid: tappe già mostrate. */
  const keys = {}, titleKey = e => keys[e.id] ??= norm(e.title.en).replace(/ /g, '');
  function path(a, b, avoid = []) {
    const A = byId[a], B = byId[b], no = new Set([a, b, ...avoid]), TOP = 16;
    const mid = []; CAT.forEach((e, i) => { if (e.type === 'work' && e.scales.fame >= 3 && !no.has(e.id) && titleKey(e) !== titleKey(A) && titleKey(e) !== titleKey(B)) mid.push(i); });
    // un passaggio vale di più se cambia arte e autore
    const adj = (x, y, v) => titleKey(x) === titleKey(y) ? 0 : v * (x.art === y.art ? .8 : 1) * (x.creator && y.creator && x.creator.name === y.creator.name ? .7 : 1);
    const all = e => { const v = cosAll(tw[e.id], own[e.id]), o = new Float64Array(N); for (const i of mid) o[i] = adj(e, CAT[i], v[i]); return o; };
    const sa = all(A), sb = all(B), best = (s, n) => mid.slice().sort((x, y) => s[y] - s[x]).slice(0, n), P = [];
    // forza = passaggio più debole, con un po' di peso alla media
    const put = (n, ids, ...v) => { const f = Math.min(...v) * .8 + v.reduce((x, y) => x + y) / v.length * .2; if (!P[n] || f > P[n].f) P[n] = { f, ids: [a, ...ids.map(i => CAT[i].id), b] }; };
    for (const i of mid) put(0, [i], sa[i], sb[i]);
    const X = best(sa, TOP), Y = best(sb, TOP), rx = X.map(i => all(CAT[i])), ry = Y.map(i => all(CAT[i]));
    X.forEach((x, i) => Y.forEach((y, j) => {
      if (x === y) return; put(1, [x, y], sa[x], rx[i][y], sb[y]);
      if (titleKey(CAT[x]) === titleKey(CAT[y])) return;
      for (const m of mid) if (m !== x && m !== y) { const p = rx[i][m], q = ry[j][m]; if (P[2] && Math.min(p, q) < P[2].f * .8) continue; put(2, [x, m, y], sa[x], p, q, sb[y]); }
    }));
    // una tappa in più solo se la strada migliora davvero
    let r = P[0]; for (const p of [P[1], P[2]]) if (p && (!r || p.f > r.f * 1.12)) r = p;
    return r ? r.ids : null;
  }

  const reasonById = Object.fromEntries(LAB.reasons.map(r => [r.id, r]));

  /* Il profilo si ricalcola sempre da zero dal registro delle risposte. */
  function taste(log, muted = []) {
    const p = {}, support = {}, dev = {}, shift = {}; let sw = 0;
    const add = (k, v) => p[k] = (p[k] || 0) + v;
    for (const ev of log) {
      const e = byId[ev.id]; if (!e) continue;
      const rs = ev.r || [];
      const w = ev.a === 'liked' ? 1 : ev.a === 'totry' ? .35 : 0;
      if (w) {
        tags[e.id].forEach(k => { add(k, w * tw[e.id][k]); (support[k] ||= []).push(e.id); });
        sw += w; SCALES.forEach(s => dev[s] = (dev[s] || 0) + w * z(e, s));
      }
      // rifiuto: indebolisce appena, e solo i tratti profondi. "Momento sbagliato" non dice niente dell'opera.
      if (ev.a === 'disliked' && !rs.includes('wrong-moment'))
        tags[e.id].forEach(k => { if (DEEP.includes(facet(k))) add(k, -.2); });
      if (ev.a === 'liked' || ev.a === 'totry' || ev.a === 'disliked')
        for (const r of rs) for (const [m, d] of Object.entries(reasonById[r]?.moves || {})) {
          if (stat[m]) shift[m] = (shift[m] || 0) + d * .45;
          else arr(e[m]).forEach(t => add(m + ':' + t, .5 * d));
        }
    }
    const scales = {};
    for (const s of [...SCALES, 'time'])
      scales[s] = muted.includes('scale:' + s) ? 0 : Math.max(-1.5, Math.min(1.5, (dev[s] || 0) / (sw + 3) + (shift[s] || 0)));
    muted.forEach(k => { delete p[k]; delete support[k]; });
    const positive = Object.values(p).some(v => v > 0);
    return { p, support, scales, positive, any: positive || Object.values(scales).some(v => Math.abs(v) > .05) };
  }

  function traits(t, n = 10) {
    const l = Object.keys(t.p).filter(k => t.p[k] > 0).map(k => ({ k, v: t.p[k] * W[k] })).sort((a, b) => b.v - a.v).slice(0, n);
    return l.map(x => ({ ...x, rel: x.v / l[0].v }));
  }
  const scalePrefs = t => SCALES.filter(s => Math.abs(t.scales[s]) >= .2).map(s => ({ s, v: t.scales[s] })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v));

  /* Identikit: solo conti sulle opere che piacciono o attirano. Un tratto si nomina quando torna in almeno due opere. */
  const ERAS = [-1e9, 1800, 1900, 1945, 1970, 1990, 2010];
  let means;
  function portrait(log, muted = []) {
    const up = log.filter(x => (x.a === 'liked' || x.a === 'totry') && byId[x.id]).map(x => byId[x.id]), n = up.length;
    if (n < 3) return { n, need: 3 - n };
    const works = CAT.filter(e => e.type !== 'creator'), T = taste(log, muted), count = (l, f) => l.reduce((o, e) => { arr(f(e)).forEach(k => o[k] = (o[k] || 0) + 1); return o; }, {});
    means ||= Object.fromEntries(SCALES.map(s => [s, works.reduce((a, e) => a + e.scales[s], 0) / works.length]));
    const top = (f, k) => Object.keys(T.p).filter(x => facet(x) === f && T.p[x] > 0 && (T.support[x] || []).length > 1).sort((a, b) => T.p[b] - T.p[a]).slice(0, k);
    const arts = count(up, e => e.art), eras = ERAS.map((y, i) => up.filter(e => Number.isFinite(e.year) && e.year >= y && e.year < (ERAS[i + 1] ?? 1e9)).length);
    const scales = SCALES.filter(s => !muted.includes('scale:' + s)).map(s => { const you = up.reduce((a, e) => a + e.scales[s], 0) / n; return { s, you, all: means[s], d: you - means[s] }; });
    const place = Object.entries(count(up, e => e.scene)).filter(([k]) => !muted.includes('scene:' + k)).sort((a, b) => b[1] - a[1])[0];
    const no = Object.entries(count(log.filter(x => x.a === 'disliked'), x => x.r || [])).filter(([k, v]) => v > 1 && k.startsWith('too-') && k !== 'too-familiar').sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, 2);
    // la più simile alle altre e la più lontana
    let heart, odd; if (n > 4) { const l = up.slice(-80), v = l.map(a => l.reduce((t, b) => t + (a === b ? 0 : sim(a, b)), 0)); heart = l[v.indexOf(Math.max(...v))].id; odd = l[v.indexOf(Math.min(...v))].id; if (heart === odd) heart = odd = undefined; }
    return { n, arts, eras, scales, tones: top('tone', 2), feels: top('sensation', 2), themes: top('theme', 3), place: place && place[1] > 2 && place[1] / n >= .3 ? { k: 'scene:' + place[0], n: place[1] } : undefined, no, heart, odd };
  }

  /* Sensazioni chieste dall'utente -> tag del catalogo */
  const FEEL = {
    calm: { t: { sensation: ['calm', 'consolation'], goal: ['slow-down', 'comfort'], tone: ['contemplative'] }, ok: e => e.scales.intensity <= 3 },
    moved: { t: { goal: ['be-moved', 'cry'], sensation: ['tenderness', 'loss'], tone: ['tender'] } },
    energised: { t: { goal: ['energy'], sensation: ['elation', 'freedom'], tone: ['joyful', 'rebellious', 'feverish'] } },
    amazed: { t: { sensation: ['wonder', 'awe', 'vertigo'], tone: ['visionary'] } },
    amused: { t: { goal: ['laugh'], tone: ['playful', 'ironic', 'joyful'], genre: ['comedy', 'satire'] }, ok: e => e.scales.darkness <= 3 },
    unsettled: { t: { sensation: ['unease', 'tension', 'disorientation'], goal: ['be-scared'], tone: ['menacing', 'grotesque'] } }
  };
  const FEELS = Object.keys(FEEL);
  function feelKeys(e, f) {
    const d = FEEL[f]; if (d.ok && !d.ok(e)) return [];
    const ks = []; for (const x in d.t) arr(e[x]).forEach(t => d.t[x].includes(t) && ks.push(x + ':' + t));
    return ks;
  }
  const feelPts = (e, f) => feelKeys(e, f).reduce((a, k) => a + (/^(sensation|goal)/.test(k) ? 2 : 1), 0);
  const feels = (e, f) => feelPts(e, f) >= 2;

  let back; // legami in arrivo, per opera
  const linksTo = id => { if (!back) { back = {}; for (const e of CAT) for (const l of e.links) (back[l.to] ||= []).push({ from: e.id, to: l.to, kind: l.kind }); } return back[id] || []; };
  const linkBetween = (a, b) => { const l = a.links.find(l => l.to === b.id); return l ? { l, of: a.id } : (l2 => l2 ? { l: l2, of: b.id } : null)(b.links.find(l => l.to === a.id)); };
  // notorietà: tre fasce della scala "fame", ciascuna con circa un terzo del catalogo
  const FAMES = { known: [4, 5], mid: [3, 3], hidden: [1, 2] };
  // periodi per i filtri: [nome, primo anno, ultimo anno]. Più fini di "period", che mette insieme tutto quello che viene prima del 1800
  const AGES = [['ancient', -1e9, 499], ['medieval', 500, 1399], ['1400-1599', 1400, 1599], ['1600-1699', 1600, 1699], ['1700-1799', 1700, 1799], ['1800-1899', 1800, 1899],
    ['1900-1918', 1900, 1918], ['1919-1945', 1919, 1945], ['1946-1959', 1946, 1959], ...[1960, 1970, 1980, 1990, 2000, 2010, 2020].map(y => [`${y}-${y + 9}`, y, y + 9])];
  const ageOf = e => AGES.find(a => e.year >= a[1] && e.year <= a[2])?.[0];
  // genere e periodo: uno solo o un elenco. Dentro un elenco ne basta uno, fra genere e periodo servono entrambi
  const inAge = (e, age) => !arr(age).length || AGES.some(a => arr(age).includes(a[0]) && e.year >= a[1] && e.year <= a[2]);
  const inGenre = (e, genre) => !arr(genre).length || arr(e.genre).some(g => arr(genre).includes(g));
  /* Generi e periodi che si possono scegliere dentro un'arte, con quante opere: solo combinazioni che esistono. Un genere con meno di 5 opere non si propone. */
  function narrow(art, genre, age) {
    const all = CAT.filter(e => e.type !== 'creator' && e.art === art), many = {}, g = {}, a = {};
    for (const e of all) for (const x of arr(e.genre)) { many[x] = (many[x] || 0) + 1; if (inAge(e, age)) g[x] = (g[x] || 0) + 1; }
    for (const [x] of AGES) { const n = all.filter(e => inAge(e, x) && inGenre(e, genre)).length; if (n) a[x] = n; }
    return { genres: Object.entries(g).filter(x => many[x[0]] >= 5), ages: Object.entries(a) };
  }
  const fits = (e, art, time, fame, genre, age) => inGenre(e, genre) && inAge(e, age) && (!art || e.art === art) && (!time || TIMES.indexOf(e.time) <= TIMES.indexOf(time)) && (!FAMES[fame] || e.scales.fame >= FAMES[fame][0] && e.scales.fame <= FAMES[fame][1]);

  /* req: { distance, feel, time, art, fame, genre, age, near, love, picks[], exclude[], force, same }
     same: resta nel gruppo di quell'opera, cioè la stessa arte e le etichette più in comune */
  function recommend(req, st, rnd = Math.random, now = Date.now()) {
    const status = {}, when = {}; st.log.forEach(ev => { status[ev.id] = ev.a; when[ev.id] = ev.t; });
    const T = taste(st.log, st.muted);
    const anchors = [req.near, req.love, ...(req.picks || [])].filter(id => id && byId[id]);
    const q = {}; anchors.forEach(id => tags[id].forEach(k => { if (!(st.muted || []).includes(k) || req.near) q[k] = (q[k] || 0) + tw[id][k]; }));
    const nq = normOf(q), nt = Math.max(normOf(T.p), AVG);
    const a = !nq ? 0 : !T.positive ? 1 : req.near ? .9 : req.love ? .6 : .7;
    const P = {};
    for (const k in q) P[k] = a * q[k] / nq;
    for (const k in T.p) P[k] = (P[k] || 0) + (a === 1 ? 1 : 1 - a) * T.p[k] / nt;
    const nP = normOf(P) || 1, informed = T.positive || nq > 0;
    const dist = DISTANCES.includes(req.distance) ? req.distance : 'close';

    const base = CAT.filter(e => fits(e, req.art, req.time, req.fame, req.genre, req.age));
    const taken = e => status[e.id] && status[e.id] !== 'notnow' || e.id === req.near;
    const pool = base.filter(e => !taken(e) && !(req.exclude || []).includes(e.id));
    const free = drop => { const v = k => drop.includes(k) ? null : req[k]; return CAT.filter(e => fits(e, v('art'), v('time'), v('fame'), v('genre'), v('age')) && !taken(e)).length; };
    if (!pool.length) {
      const on = ['time', 'fame', 'age', 'genre', 'art'].filter(k => arr(req[k]).length), open = l => l.map(drop => ({ drop, n: free(drop) })).filter(x => x.n);
      let loosen = open(on.map(k => [k]));
      if (!loosen.length && on.length > 1) loosen = open([on]);
      return { fail: base.length ? 'answered' : 'filters', loosen, req };
    }

    // riferimento per il "salto": da cosa ci si allontana
    const refIds = anchors.length ? anchors : st.log.filter(ev => ev.a === 'liked' || ev.a === 'totry').map(ev => ev.id);
    const artN = {}; refIds.forEach(id => artN[byId[id].art] = (artN[byId[id].art] || 0) + 1);
    const refArts = new Set(Object.keys(artN).filter(x => artN[x] >= Math.max(...Object.values(artN)) / 2));
    const has = f => new Set(refIds.flatMap(id => arr(byId[id][f])));
    const refMov = has('movement'), refScene = has('scene');
    const deepKeys = e => tags[e.id].filter(k => DEEP.includes(facet(k)) && P[k] > 0).sort((x, y) => P[y] * W[y] - P[x] * W[x]);
    const changes = e => [!refArts.has(e.art) && 'art', !arr(e.movement).some(m => refMov.has(m)) && 'movement', !arr(e.scene).some(m => refScene.has(m)) && 'scene'].filter(Boolean);
    const novelty = e => { let o = 0, all = 0; for (const k of tags[e.id]) { all += W[k]; if (!(P[k] > 0)) o += W[k]; } return o / all; };

    /* Fuoco: ogni consiglio parte da una delle opere amate, a rotazione, e non dalla media di tutte.
       La media di gusti diversi non somiglia a nessuno di loro, e porterebbe sempre alle stesse opere. */
    const fw = refIds.map(id => anchors.includes(id) || status[id] === 'liked' ? 1 : .35);
    let fx = rnd() * fw.reduce((a, w) => a + w, 0), fi = 0; while (fi < refIds.length - 1 && (fx -= fw[fi]) > 0) fi++;
    const focus = byId[refIds[fi]];
    const near1 = cosAll(P, nP), near2 = focus && cosAll(tw[focus.id], own[focus.id]);
    const moved = [...SCALES, 'time'].filter(k => T.scales[k]);
    const ties = new Map(); // opere legate a una di quelle amate, in un verso o nell'altro
    for (const id of refIds) for (const l of [...byId[id].links, ...linksTo(id)]) { const x = l.to === id ? l.from : l.to; if (!ties.has(x)) ties.set(x, l.kind === 'reading' ? .05 : .09); }
    // atmosfera: a parità di etichette viene prima chi ha cupezza, ritmo, intensità, stranezza e difficoltà simili
    const FEEL = SCALES.filter(k => k !== 'fame'), far = e => focus ? FEEL.reduce((a, k) => a + Math.abs(focus.scales[k] - e.scales[k]), 0) / FEEL.length : 0;
    const memo = {}, before = new Set((st.shown || []).slice(0, -RECENT));
    const score = e => memo[e.id] ??= (() => {
      let s = 0;
      for (const k of moved) s += T.scales[k] * z(e, k) * .035;
      if (before.has(e.id)) s -= .06; // già vista tempo fa: prima le altre
      if (req.feel) s += Math.min(feelPts(e, req.feel), 6) * .035;
      const c = near1[num[e.id]];
      if (!informed) {
        // nessun gusto noto: si parte da opere accessibili; la distanza regola solo la stranezza
        s += c + e.scales.accessibility * .08 + e.scales.fame * .04 + (dist === 'leap' ? .1 : dist === 'step' ? .03 : -.04) * e.scales.strangeness;
        return s + rnd() * .45;
      }
      const best = near2 ? near2[num[e.id]] : 0, linked = ties.get(e.id) || 0;
      if (dist === 'close') return s + c * .55 + best * .45 - hub(e) + linked - far(e) * .06;
      const nov = novelty(e);
      if (dist === 'step') return s + c * .45 - hub(e) * .5 + .45 * (1 - Math.min(1, Math.max(0, Math.abs(nov - .55) - .06) * 2.2)) + best * .15 + linked - far(e) * .03;
      const ch = changes(e), dk = deepKeys(e);
      return s + (ch.includes('art') ? .22 : 0) + (ch.includes('movement') ? .16 : 0) + (ch.includes('scene') ? .16 : 0)
        + (dk.some(k => facet(k) === 'method') ? .06 : 0) + (dk.length > 1 ? .1 : 0) + Math.min(nov, .8) * .25;
    })();

    const shown = st.shown || [], recent = shown.slice(-RECENT), lately = new Set(recent), last = byId[shown[shown.length - 1]];
    const lastCreators = shown.slice(-6).map(id => creatorKey(byId[id])).filter(Boolean);
    const rule = {
      art: e => !!req.art || !last || e.art !== last.art,
      creator: e => !lastCreators.includes(creatorKey(e)),
      dist: e => !informed || (dist === 'leap' ? changes(e).length > 0 && deepKeys(e).length > 0 : dist === 'step' ? near1[num[e.id]] > 0 : true),
      feel: e => !req.feel || feels(e, req.feel),
      recent: e => !lately.has(e.id) && !(status[e.id] === 'notnow' && now - when[e.id] < NOTNOW_MS),
      last: e => !last || e.id !== last.id
    };
    const steps = [[], ['art'], ['art', 'creator'], ['art', 'creator', 'dist'], ['art', 'creator', 'dist', 'recent'],
      ['art', 'creator', 'dist', 'feel'], ['art', 'creator', 'dist', 'feel', 'recent'], Object.keys(rule)];
    const age = e => recent.lastIndexOf(e.id);
    // serve solo la prima: un passaggio, senza ordinare tutto il catalogo
    const top = (l, cmp) => l.reduce((b, e) => b === undefined || cmp(e, b) < 0 ? e : b, undefined);
    /* Fra opere quasi a pari merito non vince sempre la stessa: si sorteggia nella fascia alta,
       con più probabilità a chi è più in alto. Fuori dalla fascia non si pesca mai. */
    const [WIDE, TEMP] = { close: [.09, .045], step: [.11, .06], leap: [.15, .08] }[dist];
    // la classifica si fa una volta sola; ogni sorteggio la scorre dall'alto e si ferma appena esce dalla fascia
    const ranked = pool.map(e => ({ e, v: score(e) })).sort((x, y) => y.v - x.v);
    const draw = f => {
      const near = []; let b;
      for (const x of ranked) {
        if (near.length && (x.v < b - 3 * WIDE || near.length >= 12 && x.v < b - WIDE)) break; // un vincitore solitario non basta: almeno 12, se non sono troppo lontane
        if (!f(x.e)) continue;
        if (!informed) return x.e;
        if (!near.length) b = x.v;
        near.push(x);
      }
      if (!near.length) return undefined;
      const ws = near.map(x => Math.exp((x.v - b) / TEMP));
      let x = rnd() * ws.reduce((a, w) => a + w, 0), i = 0; while (i < near.length - 1 && (x -= ws[i]) > 0) i++;
      return near[i].e;
    };
    let off = [], found;
    for (off of steps) {
      const on = Object.keys(rule).filter(r => !off.includes(r)).map(r => rule[r]), f = e => on.every(g => g(e));
      found = off.includes('recent') ? top(pool.filter(f), (x, y) => age(x) - age(y) || score(y) - score(x)) : draw(f);
      if (found) break;
    }
    /* Stesse categorie: si sorteggia fra le 30 opere della stessa arte che hanno più etichette in comune con quella
       di partenza, saltando quelle già viste. Ogni opera del catalogo sta nel gruppo di almeno un'altra (c'è un test),
       e chi esce di rado ha cinque volte le probabilità: da qui si arriva a tutto. */
    const root = byId[req.same], KIN = 30;
    const kin = () => {
      const seen = new Set(shown), first = (l, ...fs) => fs.reduce((l, f) => { const m = l.filter(f); return m.length ? m : l; }, l);
      const s = cosAll(tw[root.id], own[root.id]), v = e => s[num[e.id]];
      const group = pool.filter(e => e !== root && e.art === root.art && v(e) > 0);
      const l = first(group, e => !seen.has(e.id), e => !req.feel || feels(e, req.feel)).sort((x, y) => v(y) - v(x)).slice(0, KIN);
      const c = first(l, rule.last, rule.creator); if (!c.length) return undefined;
      const ws = c.map(e => Math.exp((v(e) - v(c[0])) / .1) * (e.rare ? 5 : 1));
      let x = rnd() * ws.reduce((a, w) => a + w, 0), i = 0; while (i < c.length - 1 && (x -= ws[i]) > 0) i++;
      return c[i];
    };
    const main = req.force && byId[req.force] || root && kin() || found;

    // alternative: arti diverse tra loro e dalla principale, se si può
    const aside = new Set(st.aside || []), alts = [], ok = e => e !== main && !aside.has(e.id) && !alts.includes(e) && rule.recent(e) && (!creatorKey(e) || ![main, ...alts].some(m => creatorKey(m) === creatorKey(e)));
    const pickAlt = f => draw(e => ok(e) && f(e));
    const feelOk = e => off.includes('feel') || rule.feel(e), distOk = e => off.includes('dist') || rule.dist(e);
    // un posto è riservato a chi non arriverebbe mai in cima da solo, se resta vicino al gusto
    const seat = informed && draw(e => e.rare && ok(e) && feelOk(e) && distOk(e) && score(e) > score(main) - .12 && e.art !== main.art)
      || informed && draw(e => e.rare && ok(e) && feelOk(e) && distOk(e) && score(e) > score(main) - .12);
    if (seat) alts.push(seat);
    while (alts.length < 2) {
      const e = pickAlt(e => feelOk(e) && distOk(e) && ![main, ...alts].some(m => m.art === e.art)) || pickAlt(e => feelOk(e) && distOk(e)) || pickAlt(distOk) || pickAlt(() => true);
      if (!e && aside.size) { aside.clear(); continue; }
      if (!e) break; seat ? alts.unshift(e) : alts.push(e);
    }

    const notes = [];
    if (req.feel && !feels(main, req.feel)) notes.push('feel');
    if (!root && off.includes('dist') && !rule.dist(main)) notes.push('dist');
    if (off.includes('recent') && !rule.recent(main)) notes.push('recent');
    return { ...describe(main, req, st, rnd), alts: alts.map(e => e.id), notes, req };

    function describe(e) { return { id: e.id, reasons: why(e), conn: connected(e, st) }; }
    function why(e) {
      const out = [];
      if (req.feel && feels(e, req.feel)) out.push({ y: 'feel', feel: req.feel, keys: feelKeys(e, req.feel).filter(k => facet(k) !== 'goal').sort((x, y) => W[y] - W[x]).slice(0, 2) });
      const src = [...new Set([...anchors, ...st.log.filter(ev => ev.a === 'liked').map(ev => ev.id), ...st.log.filter(ev => ev.a === 'totry').map(ev => ev.id)])].filter(id => id !== e.id);
      const role = id => id === req.near ? 'near' : (req.picks || []).includes(id) ? 'pick' : id === req.love ? 'liked' : status[id];
      const li = src.find(id => linkBetween(byId[id], e));
      if (li) out.push({ y: 'link', from: li, role: role(li), of: linkBetween(byId[li], e).of });
      else {
        const b = src.map(id => ({ id, v: sim(byId[id], e) + (anchors.includes(id) ? .1 : 0), ks: shared(byId[id], e).filter(k => DEEP.includes(facet(k)) || /^(movement|context)/.test(k)).filter(k => !(st.muted || []).includes(k)) }))
          .filter(x => x.ks.length).sort((x, y) => y.v - x.v)[0];
        if (b) out.push({ y: 'like', from: b.id, role: role(b.id), keys: b.ks.slice(0, 2) });
      }
      if (informed && dist === 'leap') {
        const seen = out.flatMap(r => r.keys || []), ch = changes(e), all = deepKeys(e), dk = [...all.filter(k => !seen.includes(k)), ...all];
        if (ch.length && dk.length) out.push({ y: 'leap', ch, key: dk[0] });
      }
      const used = new Set(out.flatMap(r => r.keys || [r.key]));
      const rec = tags[e.id].filter(k => (T.support[k] || []).length >= 2 && T.p[k] > 0 && !used.has(k) && !/^(goal|period|scene)/.test(k)).sort((x, y) => T.p[y] * W[y] - T.p[x] * W[x]).slice(0, 2);
      if (rec.length) out.push({ y: 'traits', keys: rec });
      if (out.length < 3) { const s = SCALES.find(s => Math.abs(T.scales[s]) > .35 && T.scales[s] * z(e, s) > .4); if (s) out.push({ y: 'scale', s, up: T.scales[s] > 0 }); }
      if (out.length < 3 && FAMES[req.fame]) out.push({ y: 'fame', fame: req.fame });
      if (out.length < 3 && req.time) out.push({ y: 'time', time: req.time });
      if (!T.positive && !anchors.length) { out.length = Math.min(out.length, 2); out.push({ y: out.length ? 'guess2' : 'guess' }); }
      if (root && e !== root && e.art === root.art) {
        const ks = shared(root, e).filter(k => !/^(goal|period)/.test(k)).slice(0, 3);
        if (ks.length) return [{ y: 'same', from: root.id, keys: ks }, ...out.filter(r => !/^guess/.test(r.y) && !(r.y === 'like' && r.from === root.id))].slice(0, 3);
      }
      return out.slice(0, 3);
    }
  }
  function connected(e, st, n = 3) {
    const s = Object.fromEntries(st.log.map(ev => [ev.id, ev.a]));
    return e.links.map((l, i) => ({ i, r: !s[l.to] ? 0 : s[l.to] === 'disliked' ? 2 : 1 })).sort((a, b) => a.r - b.r || a.i - b.i).slice(0, n).map(x => x.i);
  }
  // "Autore ignoto" non è un autore ricorrente
  function creatorKey(e) { return e.type === 'creator' ? e.source.wikidata : e.creator?.wikidata || null; }

  /* Sei coppie di opere molto diverse */
  function pairs(st, rnd = Math.random, n = 6, art, genre, age) {
    const all = CAT.filter(e => fits(e, art, null, null, genre, age));
    const s = Object.fromEntries(st.log.map(ev => [ev.id, 1]));
    let pool = all.filter(e => !s[e.id] && e.scales.fame >= 3 && e.scales.accessibility >= 3);
    if (pool.length < n * 4) pool = all.filter(e => !s[e.id]);
    if (pool.length < 2) pool = all.slice();
    pool = pool.map(e => [rnd(), e]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const out = [];
    while (out.length < n && pool.length > 1) {
      const a = pool.shift();
      const far = b => (a.art !== b.art ? 1 : 0) + (1 - sim(a, b)) + SCALES.reduce((t, k) => t + Math.abs(z(a, k) - z(b, k)), 0) * .12;
      const b = pool.slice(0, 25).sort((x, y) => far(y) - far(x))[0];
      pool.splice(pool.indexOf(b), 1); out.push([a.id, b.id]);
    }
    return out;
  }

  /* Ricerca */
  const MAP = { ø: 'o', ł: 'l', đ: 'd', ß: 'ss', æ: 'ae', œ: 'oe', ı: 'i' };
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[øłđßæœı]/g, c => MAP[c]).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const label = {}; for (const f in LAB.tags) LAB.tags[f].forEach(t => label[f + ':' + t.id] = t);
  let index; // si prepara alla prima ricerca: all'avvio costerebbe troppo
  const idx = () => index ||= CAT.map(e => {
    const title = norm([e.title.it, e.title.en, e.title.original].join(' ')), who = norm(e.creator?.name || '');
    const tg = norm([...tags[e.id], 'art:' + e.art, 'time:' + e.time].map(k => label[k] ? label[k].it + ' ' + label[k].en : '').join(' ') + ' ' + (e.year_label ? e.year_label.it + ' ' + e.year_label.en : e.year || ''));
    return { e, title: ' ' + title, who: ' ' + who, tg: ' ' + tg };
  });
  const hit = (hay, w) => hay.includes(' ' + w) || (/[^\u0000-\u024f]/.test(w) && hay.includes(w));
  // parola intera prima dell'inizio di parola («monet» non è «moneta»), titolo esatto prima di tutto; a parità, l'opera più nota
  const whole = (hay, w) => (hay + ' ').includes(' ' + w + ' ');
  const exact = (e, ws) => [e.title.it, e.title.en, e.title.original].some(t => t && norm(t) === ws.join(' '));
  function search(query, { art, time, feel } = {}) {
    const ws = norm(query || '').split(' ').filter(Boolean);
    return idx().filter(x => fits(x.e, art, time) && (!feel || feels(x.e, feel)) && ws.every(w => hit(x.title, w) || hit(x.who, w) || hit(x.tg, w)))
      .map((x, i) => ({ e: x.e, i, r: ws.length ? ws.reduce((a, w) => a + (whole(x.title, w) ? 5 : whole(x.who, w) ? 4 : hit(x.title, w) ? 3 : hit(x.who, w) ? 2 : 0), exact(x.e, ws) ? 10 : 0) : 0 }))
      .sort((a, b) => b.r - a.r || (ws.length ? b.e.scales.fame - a.e.scales.fame : 0) || a.i - b.i).map(x => x.e);
  }
  const findWork = q => { const ws = norm(q).split(' ').filter(Boolean); return !ws.length ? [] : idx().filter(x => ws.every(w => hit(x.title, w) || hit(x.who, w))).map(x => x.e); };

  /* Copia di sicurezza: o è tutta valida, o non si tocca niente */
  const MAXNOTE = 5000;
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const okKey = k => typeof k === 'string' && (Object.hasOwn(W, k) || (k.startsWith('scale:') && SCALES.includes(k.slice(6))));
  /* Schede doppie unite in una: chi le aveva nel taccuino ritrova voti e note su quella rimasta */
  const MERGED = { 'harvest-death': 'a-harvest-of-death', 'heavy-metal-2': 'heavy-metal' };
  function renamed(d) {
    const to = i => Object.hasOwn(MERGED, i) ? MERGED[i] : i;
    if (Array.isArray(d.log) && d.log.some(x => isObj(x) && to(x.id) !== x.id)) {
      const ids = d.log.map(x => isObj(x) ? to(x.id) : x);
      d.log = d.log.map((x, i) => isObj(x) ? { ...x, id: ids[i] } : x).filter((x, i) => ids[i] === d.log[i]?.id || !d.log.some(y => isObj(y) && y.id === ids[i]));
    }
    if (isObj(d.notes)) for (const old of Object.keys(MERGED)) if (Object.hasOwn(d.notes, old)) {
      const a = d.notes[MERGED[old]], b = d.notes[old]; delete d.notes[old];
      d.notes[MERGED[old]] = typeof a === 'string' && a && typeof b === 'string' ? (a + '\n' + b).slice(0, MAXNOTE) : b;
    }
    if (Array.isArray(d.shown)) d.shown = d.shown.map(to);
    return d;
  }
  function parseBackup(text) {
    let d; try { d = JSON.parse(text); } catch { return { err: 'json' }; }
    if (!isObj(d) || d.app !== 'goodnose') return { err: 'app' };
    if (d.v !== 1) return { err: 'version' };
    d = renamed(d);
    const seen = new Set(), isId = i => typeof i === 'string' && Object.hasOwn(byId, i);
    const good = Array.isArray(d.log) && d.log.every(x => isObj(x) && isId(x.id) && !seen.has(x.id) && seen.add(x.id) && STATUSES.includes(x.a) && Number.isFinite(x.t) && Array.isArray(x.r) && x.r.every(r => Object.hasOwn(reasonById, r)))
      && isObj(d.notes) && Object.entries(d.notes).every(([k, v]) => isId(k) && typeof v === 'string' && v.length <= MAXNOTE)
      && Array.isArray(d.muted) && d.muted.every(okKey)
      && Array.isArray(d.shown) && d.shown.every(isId)
      && isObj(d.opt) && DISTANCES.includes(d.opt.distance) && (!d.opt.art || LAB.tags.art.some(x => x.id === d.opt.art))
      && arr(d.opt.genre).every(g => LAB.tags.genre.some(x => x.id === g)) && arr(d.opt.age).every(g => AGES.some(x => x[0] === g));
    if (!good) return { err: 'content' };
    return { ok: { v: 1, log: d.log.map(({ id, a, t, r }) => ({ id, a, t, r: [...new Set(r)] })), notes: { ...d.notes }, muted: [...new Set(d.muted)], shown: d.shown.slice(-200), opt: { distance: d.opt.distance, ...(d.opt.art ? { art: d.opt.art } : {}), ...Object.fromEntries(['genre', 'age'].filter(k => arr(d.opt[k]).length).map(k => [k, [...new Set(arr(d.opt[k]))]])) } } };
  }
  const makeBackup = st => JSON.stringify({ app: 'goodnose', ...st }, null, 1);

  return { byId, tags, weights: tw, W, FEELS, DISTANCES, SCALES, STATUSES, TIMES, MAXNOTE, label, arr, facet, taste, traits, scalePrefs, portrait, recommend, connected, pairs, search, findWork, feels, sim, shared, path, linkBetween, parseBackup, makeBackup, norm, fits, narrow, ageOf, creatorKey };
}
if (typeof module !== 'undefined') module.exports = makeEngine;
