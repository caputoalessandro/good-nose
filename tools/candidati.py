#!/usr/bin/env python3
"""Per le opere senza riscontro elenca le opere dello stesso autore con parole in comune nel titolo
(per gli anonimi: chi porta quel titolo). Si sceglie a mano in src/nuove/indicati.json."""
import sys, json, re, importlib.util, pathlib
from concurrent.futures import ThreadPoolExecutor
s = importlib.util.spec_from_file_location('v', pathlib.Path(__file__).with_name('verifica-fonti.py')); av, sys.argv = sys.argv, ['x']; v = importlib.util.module_from_spec(s); s.loader.exec_module(v); sys.argv = av
STOP = set('the a an of in on and at to with il la lo le un una di del della dei from for'.split())
words = lambda t: set(v.norm(t).split()) - STOP
def run(B):
    out = {r['id']: {} for _, r in B}
    named = [r for _, r in B if r['by'] != '-']; anon = [r for _, r in B if r['by'] == '-']
    if named:
        n = {}
        for r in named:
            for x in [r['by'], *re.split(', | & ', r['by'])]: n.setdefault(x, []).append(r)
        q = 'SELECT DISTINCT ?n ?w ?l ?y ?tl WHERE { hint:Query hint:optimizer "None" . VALUES ?n { ' + ' '.join(v.lit(x, l) for x in n for l in ('en', 'mul')) + ' } ?c rdfs:label|skos:altLabel ?n . ?w wdt:P170|wdt:P50|wdt:P175|wdt:P84|wdt:P110|wdt:P86|wdt:P98 ?c . ?w rdfs:label|skos:altLabel ?l . FILTER(lang(?l) IN ("en","fr","it","de","es","mul")) OPTIONAL { ?w wdt:P571|wdt:P577 ?y } OPTIONAL { ?w wdt:P31 ?t . ?t rdfs:label ?tl . FILTER(lang(?tl)="en") } }'
        for b in v.sparql(q):
            for r in n[b['n']['value']]:
                k = len(words(b['l']['value']) & (words(r['en']) | words(r['it'])))
                if k: out[r['id']].setdefault(b['w']['value'].split('/')[-1], [0, '', '', '']); c = out[r['id']][b['w']['value'].split('/')[-1]]; 
                if k and k > c[0]: c[:] = [k, b['l']['value'], b.get('y', {}).get('value', '')[:5], b.get('tl', {}).get('value', '')]
    if anon:
        q = 'SELECT DISTINCT ?t ?w ?tl ?y ?n ?d WHERE { hint:Query hint:optimizer "None" . VALUES ?t { ' + ' '.join(sorted({v.lit(t, l) for r in anon for x in (r['en'], r['it']) for t in v.variants(x) for l in v.LANGS})) + ' } ?w rdfs:label|skos:altLabel ?t . ?w wikibase:sitelinks ?n . FILTER(?n > 3) OPTIONAL { ?w schema:description ?d . FILTER(lang(?d)="en") } OPTIONAL { ?w wdt:P571 ?y } OPTIONAL { ?w wdt:P31 ?ty . ?ty rdfs:label ?tl . FILTER(lang(?tl)="en") } }'
        for b in v.sparql(q):
            for r in anon:
                if b['t']['value'] in v.variants(r['en']) | v.variants(r['it']): out[r['id']][b['w']['value'].split('/')[-1]] = [int(b['n']['value']), b.get('d', {}).get('value', ''), b.get('y', {}).get('value', '')[:6], b.get('tl', {}).get('value', '')]
    return out
L = []
for art in sys.argv[1:]:
    got = json.loads((v.R / f'{art}.fonti.json').read_text()); L += [(art, r) for r in v.rows(art) if r['id'] not in got]
with ThreadPoolExecutor(3) as ex: R = list(ex.map(run, [L[i:i + 14] for i in range(0, len(L), 14)]))
R = {k: x for o in R for k, x in o.items()}
for art, r in L:
    print(f"## {r['id']} | {r['en']} | {r['by']} {r['year']}")
    for w, c in sorted(R[r['id']].items(), key=lambda z: -z[1][0])[:5]: print('  ', w, *c)
