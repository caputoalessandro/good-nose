#!/usr/bin/env python3
"""Dove si può vedere, ascoltare o leggere ogni opera: identificativi presi da Wikidata, in src/dove.json.
   img = file su Wikimedia Commons, yt = video YouTube (controllato: esiste e il titolo corrisponde), sp = album Spotify,
   gut = testo su Project Gutenberg. Chi non ha niente riceve dall'app una ricerca. Uso: python3 tools/dove.py"""
import json, re, sys, os, unicodedata, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor as T
sys.dont_write_bytecode = True; R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; sys.argv = ['x']
import importlib.util; s = importlib.util.spec_from_file_location('v', R + 'tools/verifica-fonti.py'); v = importlib.util.module_from_spec(s); s.loader.exec_module(v)
C = json.load(open(R + 'src/catalogue.json')); WANT = dict(painting=['img'], sculpture=['img'], photo=['img'], film=['yt'], music=['yt', 'sp'], book=['gut'], comic=[])
P = dict(img='P18', yt='P1651', sp='P2205', gut='P2034'); byq = {e['source']['wikidata']: e for e in C if e['type'] == 'work'}; out = {}
def get(k, qs):
    return k, v.sparql('SELECT ?w ?x WHERE { VALUES ?w {' + ' '.join('wd:' + q for q in qs) + '} ?w wdt:' + P[k] + ' ?x }')
jobs = []
for k in P:
    q = [e['source']['wikidata'] for e in C if e['type'] == 'work' and k in WANT[e['art']]]; jobs += [(k, q[i:i + 400]) for i in range(0, len(q), 400)]
with T(3) as x:
    for k, rows in x.map(lambda j: get(*j), jobs):
        for r in rows:
            e = byq[r['w']['value'].split('/')[-1]]; val = r['x']['value']
            if k == 'img': val = urllib.parse.unquote(val.split('Special:FilePath/')[-1]).replace(' ', '_')
            out.setdefault(e['id'], {}).setdefault(k, []).append(val)
n = v.norm
def yt(i):
    e = next(e for e in C if e['id'] == i); ws = {w for t in e['title'].values() for w in n(t).split() if len(w) > 2} or {n(e['title']['en'])}
    for x in out[i]['yt'][:4]:
        try:
            t = n(json.load(urllib.request.urlopen('https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=' + urllib.parse.quote(x), timeout=12))['title'])
            if any(w in t.split() for w in ws): return i, x
        except Exception: pass
    return i, None
with T(8) as x:
    for i, ok in x.map(yt, [i for i in out if 'yt' in out[i]]): out[i]['yt'] = [ok] if ok else []
res = {i: {k: sorted(l)[0] for k, l in d.items() if l} for i, d in sorted(out.items())}; res = {i: d for i, d in res.items() if d}
json.dump(res, open(R + 'src/dove.json', 'w'), ensure_ascii=False, separators=(',', ':'))
from collections import Counter; print(len(res), Counter((next(e['art'] for e in C if e['id'] == i), k) for i, d in res.items() for k in d))
