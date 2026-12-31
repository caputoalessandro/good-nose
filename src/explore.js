/* Esplora: cartina, linea del tempo, percorsi fra due opere, stanze. Si aggiungono alle schermate e ai comandi di app.js. */
const GEO = JSON.parse($('#geo').textContent), ROOMS = JSON.parse($('#rooms').textContent);
const WORKS = CAT.filter(e => e.type !== 'creator'), ARTS = ['film', 'book', 'music', 'painting', 'comic', 'sculpture', 'photo'];
const FEW = 7, X0 = () => S0.ex;
// un'arte alla volta, dalle più note: così l'elenco non è mai tutto film
function mixed(l) {
  const by = ARTS.map(a => l.filter(e => e.art === a).sort((x, y) => y.scales.fame - x.scales.fame || (x.id < y.id ? -1 : 1))), o = [];
  for (let i = 0; o.length < l.length; i++) for (const g of by) if (g[i]) o.push(g[i]);
  return o;
}
const inZone = z => WORKS.filter(e => E.arr(e.scene).includes(z)), zoneN = {}; for (const e of WORKS) for (const z of E.arr(e.scene)) zoneN[z] = (zoneN[z] || 0) + 1;
const ZONES = LAB.tags.scene.filter(z => zoneN[z.id]), num1 = n => n.toLocaleString(LANG), works = n => n === 1 ? S0.works1 : t(S0.worksN, { n: num1(n) });
// zone già incontrate: dove c'è un'opera che la persona conosce
const metZones = () => new Set(S.log.filter(x => ['liked', 'soso', 'disliked', 'known'].includes(x.a)).flatMap(x => E.arr(ent(x.id).scene)));
/* Linea del tempo a gruppi: decenni dal 1800, secoli dal 1000, poi il primo millennio e l'avanti Cristo. Un gruppo si chiama col suo primo anno. */
const eraOf = y => y < 0 ? -1 : y < 1000 ? 1 : y < 1800 ? Math.floor(y / 100) * 100 : Math.floor(y / 10) * 10;
const eraL = g => g < 0 ? t(X0().bc, { y: '' }).trim() : g === 1 ? '1–999' : g < 1800 ? `${g}–${g + 99}` : `${g}–${String(g + 9).slice(2)}`;
const exRows = (l, n) => `<ul class="list cols">${l.slice(0, n).map(e => `<li class="card">${row(e, stampTxt(e.id))}</li>`).join('')}</ul>${l.length > n ? `<button class="go line gap" data-do="exmore" data-f="exmore">${t(S0.more24, { n: Math.min(PAGE, l.length - n) })}</button>` : ''}`;
const opts = (l, v) => l.map(([k, n]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(n)}</option>`).join('');
const artSel = v => `<label>${S0.art}<select class="field" data-ch2="art" data-f="xart">${opts([['', S0.all], ...LAB.tags.art.map(x => [x.id, L(x)])], v || '')}</select></label>`;
const byName = l => l.slice().sort((a, b) => L(a).localeCompare(L(b), LANG));
const VIEW = { world: '0 20 1050 440', europe: '410 62 180 144', asia: '570 75 400 320', africa: '400 175 275 220', americas: '40 60 430 400' };
const colour = { map: [C.blu, C.giallo, PAPER], time: [C.arancio, INK, INK], path: [C.rosa, C.blu, INK], rooms: [C.vino, C.sabbia, PAPER] };
const yearsOf = p => { const l = WORKS.filter(e => (!p.zone || E.arr(e.scene).includes(p.zone)) && (!p.art || e.art === p.art)), y = [...new Set(l.map(e => eraOf(e.year)))].sort((a, b) => a - b); return { l, y }; };
// l'anno scelto o, se con questi filtri non c'è, il più vicino
const nearest = (y, v) => y.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a, y[0]);
const weekRoom = () => (Date.now() / 6048e5 | 0) % ROOMS.length;
const again = p => { patch(p); render(); };

Object.assign(V, {
  ex() {
    const d = [['map', 'moon', 'mapT', 'mapS'], ['time', 'hourglass', 'timeT', 'timeS'], ['path', 'chain', 'pathT', 'pathS'], ['rooms', 'door', 'roomsT', 'roomsS']];
    return { g: [PAPER, INK, INK], title: X0().t, html: `<div class="wrap" style="padding-top:18px">${h1(X0().t, size(X0().t))}<p class="intro">${X0().s}</p><div class="xdoors">${d.map(([r, o, a, b]) => `<button class="xdoor" style="background:${colour[r][0]};color:${colour[r][2]};--x:${colour[r][2]}" data-do="xgo" data-v="${r}" data-f="x${r}"><svg viewBox="-66 -66 132 132" aria-hidden="true">${OBJ[r === 'map' ? 'planet' : o]()}</svg><span><span class="big" style="color:${colour[r][1]}">${X0()[a]}</span><small>${X0()[b]}</small></span></button>`).join('')}</div></div>` };
  },
  map(p) {
    const met = metZones(), v = VIEW[p.view] ? p.view : 'world', z = ZONES.find(x => x.id === p.zone), l = z ? mixed(inZone(z.id).filter(e => !p.art || e.art === p.art)) : [];
    return { g: colour.map, title: X0().mapT, html: topBar() + `<div class="wrap">${h1(X0().mapT, size(X0().mapT))}<p>${t(X0().met, { n: [...met].filter(k => zoneN[k]).length, m: ZONES.length })}</p>
      <div class="arts views" role="group" aria-label="${X0().view}" style="margin:14px 0">${Object.keys(VIEW).map(k => `<button class="chip" aria-pressed="${v === k}" data-do="view" data-v="${k}" data-f="v${k}">${X0().views[k]}</button>`).join('')}</div>
      <svg id="mapS" class="${v}" viewBox="${VIEW[v]}" aria-hidden="true">${Object.keys(GEO.G).map(k => `<path data-z="${k}" class="${k === p.zone ? 'on' : met.has(k) ? 'met' : ''}" d="${GEO.G[k]}"/>`).join('')}<path class="b" d="${GEO.b}"/></svg>
      <p class="key"><span><i style="background:${C.arancio}"></i>${X0().met1}</span><span><i style="background:#7E9CBF"></i>${X0().met0}</span></p>
      <div class="sel" style="margin-top:14px"><label>${X0().area}<select class="field" data-ch2="zone" data-f="xzone">${opts([['', X0().pickArea], ...byName(ZONES).map(x => [x.id, `${L(x)} (${num1(zoneN[x.id])})`])], p.zone || '')}</select></label>${artSel(p.art)}</div>
      ${z ? `<section class="xres"><div class="zh"><h2 id="xh" tabindex="-1">${esc(L(z))}</h2><b role="status">${works(l.length)}</b></div>${l.length ? `<button class="go inv" data-do="surprise" data-f="sur">${X0().surprise}</button>${exRows(l, p.n || FEW)}` : `<p>${X0().noneHere}</p>`}<button class="go line gap" data-do="zonetime" data-f="zt">${X0().zoneTime}</button></section>` : `<p class="xres">${X0().tapArea}</p>`}</div>` };
  },
  time(p) {
    const { l, y } = yearsOf(p);
    const fil = `<div class="sel"><label>${X0().where}<select class="field" data-ch2="zone" data-f="xzone">${opts([['', X0().anywhere], ...byName(ZONES).map(x => [x.id, L(x)])], p.zone || '')}</select></label>${artSel(p.art)}</div>`;
    if (!y.length) return { g: colour.time, title: X0().timeT, html: topBar() + `<div class="wrap">${h1(X0().timeT, size(X0().timeT))}<p style="margin-bottom:14px">${X0().timeS}</p>${fil}<p class="xres" role="status">${X0().noneHere}</p></div>` };
    const now = nearest(y, eraOf(p.year ?? 1922)), i = y.indexOf(now), w = mixed(l.filter(e => eraOf(e.year) === now));
    return { g: colour.time, title: X0().timeT, html: topBar() + `<div class="wrap">${h1(X0().timeT, size(X0().timeT))}<p style="margin-bottom:14px">${X0().timeS}</p>${fil}
      <p class="yr${eraL(now).length > 5 ? ' long' : ''}" id="yr">${eraL(now)}</p><label class="sr" for="yrng">${X0().year}</label><input type="range" id="yrng" data-f="yrng" data-in="year" min="0" max="${y.length - 1}" value="${i}" aria-valuetext="${eraL(now)}">
      <div class="yb"><button class="go plain" data-do="ystep" data-v="-1" data-f="yprev" ${i ? '' : 'disabled'}><span aria-hidden="true">← </span>${i ? eraL(y[i - 1]) : X0().start}</button><button class="go plain" data-do="ystep" data-v="1" data-f="ynext" ${i < y.length - 1 ? '' : 'disabled'}>${i < y.length - 1 ? eraL(y[i + 1]) : X0().end}<span aria-hidden="true"> →</span></button></div>
      <section class="xres" id="yres"><p style="margin-bottom:10px" role="status"><b>${eraL(now)}: ${works(w.length)}</b></p>${exRows(w, p.n || FEW)}</section></div>` };
  },
  path(p) {
    const slot = k => {
      const e = Object.hasOwn(E.byId, p[k] || '') && ent(p[k]);
      return `<div class="slot"><label class="l" for="p${k}">${X0()[k]}</label>${e ? `<div class="card row" style="grid-template-columns:72px 1fr auto">${thumb(e, E.W)}<span><b>${esc(T(e))}</b><small>${esc(by(e))}</small></span><button class="lnk" data-do="unslot" data-v="${k}" data-f="un${k}" aria-label="${esc(t(X0().changeA, { t: T(e) }))}">${X0().change}</button></div>` : `<input class="field" id="p${k}" data-f="p${k}" data-in="slot" data-k="${k}" type="search" autocomplete="off" enterkeyhint="search" placeholder="${X0().slotP}"><div id="r${k}" class="list" style="margin-top:10px"></div><p class="sr" id="c${k}" aria-live="polite"></p>`}</div>`;
    };
    const ok = p.a && p.b && p.a !== p.b && Object.hasOwn(E.byId, p.a) && Object.hasOwn(E.byId, p.b), ids = ok && (p.ids || (p.ids = E.path(p.a, p.b, p.seen)));
    if (ids) { patch({ ids }); }
    const chain = ids ? ids.map((id, i) => { const e = ent(id), n = ids[i + 1] && ent(ids[i + 1]), end = !i || !n; return `<li>${go2(id, 'row' + (end ? ' end' : ''), thumb(e, E.W) + `<span><b>${esc(T(e))}</b><small>${esc(kindOf(e))}. ${esc(by(e))}</small></span>`)}${n ? `<div class="hop"><i aria-hidden="true"></i><span>${hop(e, n)}</span></div>` : ''}</li>`; }).join('') : '';
    return { g: colour.path, title: X0().pathT, html: topBar() + `<div class="wrap">${h1(X0().pathT, size(X0().pathT))}<p style="margin-bottom:16px">${X0().pathS}</p><div class="cols slots">${slot('a')}${slot('b')}</div><button class="go line gap" data-do="pair" data-f="pair">${X0().pair}</button>
      ${ok ? ids ? `<section class="xres"><h2 id="xh" tabindex="-1">${t(X0().stops, { n: ids.length - 2 })}</h2><ol class="chain">${chain}</ol><button class="go" data-do="reroute" data-f="rer">${X0().reroute}</button></section>` : `<p class="xres" role="status">${X0().noPath}</p>` : p.a && p.a === p.b ? `<p class="xres" role="status">${X0().samePath}</p>` : ''}</div>` };
  },
  rooms(p) {
    const i = ROOMS.findIndex(r => r.id === p.room), r = ROOMS[i < 0 ? weekRoom() : i], j = ROOMS.indexOf(r), n = new Set(r.o.map(id => ent(id).art)).size;
    return { g: colour.rooms, title: L(r.t), html: topBar(j === weekRoom() ? `<span>${X0().week}</span>` : '') + `<div class="wrap">${h1(L(r.t), size(L(r.t)))}<p class="hook" style="margin-bottom:16px">${esc(L(r.s))}</p>
      <ul class="room">${r.o.map(id => { const e = ent(id); return `<li>${go2(id, 'tile', collage(e, E.W, 1) + `<div><span class="big">${esc(T(e))}</span><small><b>${esc(kindOf(e))}</b><br>${esc(by(e))}</small><p>${esc(L(e.hook))}</p></div>${stamp(id)}`, css(e))}</li>`; }).join('')}</ul>
      <p style="margin:4px 0 14px">${t(X0().roomN, { n: r.o.length, m: n })}</p><button class="go inv" data-do="room" data-v="${ROOMS[(j + 1) % ROOMS.length].id}" data-f="nextroom"><span>${X0().nextRoom}<small>${esc(L(ROOMS[(j + 1) % ROOMS.length].t))}</small></span></button>
      <section class="sec"><h2>${X0().allRooms}</h2><div class="chips">${ROOMS.map(q => `<button class="chip" aria-pressed="${q === r}" data-do="room" data-v="${q.id}" data-f="room${q.id}">${esc(L(q.t))}</button>`).join('')}</div></section></div>` };
  }
});
// perché due tappe stanno vicine: il legame scritto in catalogo o i tratti in comune
function hop(a, b) {
  const l = a.links.find(l => l.to === b.id) || b.links.find(l => l.to === a.id), k = E.shared(a, b).filter(k => !/^(period|goal|scene):/.test(k)).slice(0, 2);
  return (l ? esc(L(l)) + ' ' : '') + (k.length ? k.map(k => `${S0.facet[E.facet(k)]}: <b>${esc(lowLab(k))}</b>`).join('<br>') : l ? '' : X0().close);
}
const slotList = (k, q) => E.findWork(q).slice(0, 5).map(e => `<button class="card row" data-do="slot" data-k="${k}" data-v="${e.id}" data-f="s${k + e.id}">${thumb(e, E.W)}<span><b>${esc(T(e))}</b><small>${esc(kindOf(e))}. ${esc(by(e))}</small></span></button>`).join('') || (E.norm(q) ? `<p>${S0.loveNone}</p>` : '');
const some = l => l[Math.random() * l.length | 0];
const toRes = () => { const h = $('#xh'); if (h) { h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'start' }); } };
Object.assign(DO, {
  xgo: r => go(r, r === 'rooms' ? { room: ROOMS[weekRoom()].id } : {}),
  view: v => again({ view: v }),
  exmore() { const n = cur.p.n || FEW; again({ n: n + PAGE }); document.querySelectorAll('.xres li a')[n]?.focus({ preventScroll: true }); },
  // una a caso fra quelle ancora senza risposta; quelle che escono di rado hanno più spazio
  surprise() {
    const l = inZone(cur.p.zone).filter(e => !cur.p.art || e.art === cur.p.art), f = l.filter(e => !status(e.id) && !(Z.sur || []).includes(e.id)), q = f.length ? f : l, w = q.map(e => e.rare ? 3 : 1);
    let x = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while ((x -= w[i]) > 0 && i < q.length - 1) i++;
    Z.sur = [...(Z.sur || []), q[i].id].slice(-60); go('e', { id: q[i].id });
  },
  zonetime: () => go('time', { zone: cur.p.zone, art: cur.p.art }),
  ystep(v) { const { y } = yearsOf(cur.p), i = y.indexOf(nearest(y, eraOf(cur.p.year ?? 1922))) + +v; if (y[i] == null) return; again({ year: y[i], n: 0 }); },
  slot(v, el) { again({ [el.dataset.k]: v, ids: null, seen: [] }); if (cur.p.a && cur.p.b) toRes(); else $(cur.p.a ? '#pb' : '#pa')?.focus(); },
  unslot(k) { again({ [k]: '', ids: null, seen: [] }); $('#p' + k).focus(); },
  pair() { const l = WORKS.filter(e => e.scales.fame >= 4), a = some(l), b = some(l.filter(e => e.art !== a.art)); again({ a: a.id, b: b.id, ids: null, seen: [] }); toRes(); },
  reroute() { const seen = [...(cur.p.seen || []), ...cur.p.ids.slice(1, -1)]; again({ seen, ids: null }); toRes(); },
  room: v => go('rooms', { room: v })
});
document.addEventListener('click', ev => { const z = ev.target.closest?.('#mapS [data-z]')?.dataset.z; if (z && zoneN[z]) again({ zone: z, n: 0 }); });
document.addEventListener('change', ev => { const k = ev.target.dataset.ch2; if (k) again({ [k]: ev.target.value, n: 0 }); });
let yT; document.addEventListener('input', ev => {
  const el = ev.target, k = el.dataset.in;
  if (k === 'slot') { const q = el.value, i = el.dataset.k; $('#r' + i).innerHTML = slotList(i, q); $('#c' + i).textContent = t(S0.res, { n: $('#r' + i).querySelectorAll('button').length }); }
  // mentre si trascina cambia solo il numero; l'elenco si aggiorna appena ci si ferma
  if (k === 'year') { const { y } = yearsOf(cur.p), v = y[el.value]; $('#yr').textContent = eraL(v); $('#yr').classList.toggle('long', eraL(v).length > 5); el.setAttribute('aria-valuetext', eraL(v)); clearTimeout(yT); const c = cur.i; yT = setTimeout(() => c === cur.i && cur.r === 'time' && again({ year: v, n: 0 }), 160); }
});
boot();
