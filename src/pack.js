/* Catalogue compatto: build.mjs lo scrive con pack, l'app lo legge con unpack. Nessuna perdita: build.mjs confronta andata e ritorno.
   Ogni campo è una colonna; i valori che si ripetono (etichette, scale, autori) stanno una volta sola e le schede li condividono: non vanno modificati. */
function pack(CAT) {
  const num = new Map(CAT.map((e, i) => [e.id, i])), P = [], T = [], pi = new Map(), ti = new Map(), cols = {};
  const at = (m, l, v) => { const k = JSON.stringify(v); if (!m.has(k)) { m.set(k, l.length); l.push(v); } return m.get(k); };
  for (const f of new Set(CAT.flatMap(e => Object.keys(e)))) {
    if (f === 'links') continue;
    const m = new Map(), d = [], i = CAT.map(e => f in e ? at(m, d, e[f]) : -1);
    cols[f] = d.length < CAT.length * .7 || d.includes(null) ? { d, i } : { v: CAT.map(e => f in e ? e[f] : null) };
  }
  // un legame comune è "tipo.arrivo.frase.etichette…"; quelli con anni, fatti o fonti restano interi
  const links = CAT.map(e => { const own = [], s = e.links.map(l => {
    const plain = (l.kind === 'reading' || l.kind === 'cited') && !l.near && !l.history.length && Object.keys(l).length === 7;
    return plain ? [l.kind === 'cited' ? 1 : 0, num.get(l.to), at(pi, P, [l.it, l.en]), ...l.why.map(w => at(ti, T, w))].join('.') : 'x' + (own.push(l) - 1);
  }).join(' '); return own.length ? [s, own] : s; });
  return { cols, links, P, T };
}
function unpack({ cols, links, P, T }) {
  class Entry { // i legami si leggono solo quando servono
    get links() {
      const x = links[num.get(this.id)], [s, own] = Array.isArray(x) ? x : [x];
      const v = !s ? [] : s.split(' ').map(q => {
        if (q[0] === 'x') return own[+q.slice(1)];
        const [k, to, p, ...w] = q.split('.'); return { it: P[p][0], en: P[p][1], kind: k === '1' ? 'cited' : 'reading', why: w.map(i => T[i]), history: [], near: false, to: ids[to] };
      });
      Object.defineProperty(this, 'links', { value: v, enumerable: true }); return v;
    }
  }
  const N = links.length, CAT = Array.from({ length: N }, () => new Entry());
  for (const f in cols) { const { d, i, v } = cols[f]; for (let n = 0; n < N; n++) { if (d) { if (i[n] >= 0) CAT[n][f] = d[i[n]]; } else if (v[n] !== null) CAT[n][f] = v[n]; } }
  const ids = CAT.map(e => e.id), num = new Map(ids.map((id, i) => [id, i]));
  return CAT;
}
if (typeof module !== 'undefined') module.exports = { pack, unpack };
