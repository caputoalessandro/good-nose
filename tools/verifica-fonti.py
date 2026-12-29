#!/usr/bin/env python3
"""Cerca su Wikidata ogni opera di src/nuove/*.txt: titolo e autore devono coincidere, la data deve essere vicina.
Uso: python3 tools/verifica-fonti.py film [book ...]     Risultato: src/nuove/<arte>.fonti.json
Le opere senza riscontro restano fuori dal catalogo (tools/aggiungi.py)."""
from concurrent.futures import ThreadPoolExecutor
import sys, json, re, time, unicodedata, urllib.request, urllib.parse, pathlib
R = pathlib.Path(__file__).resolve().parent.parent / 'src/nuove'
UA = 'art-catalogue-check/1.0 (command line script)'
def sparql(q):
    for n in range(6):
        try:
            r = urllib.request.Request('https://query.wikidata.org/sparql', urllib.parse.urlencode({'query': q}).encode(), {'User-Agent': UA, 'Accept': 'application/sparql-results+json'})
            return json.load(urllib.request.urlopen(r, timeout=70))['results']['bindings']
        except Exception as e:
            print('  attendo:', str(e)[:60], file=sys.stderr); time.sleep(10 * (n + 1))
    raise SystemExit('Wikidata non risponde')
norm = lambda s: re.sub(r'[^\w]+', ' ', ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if not unicodedata.combining(c))).strip()
lit = lambda s, l: json.dumps(s, ensure_ascii=False) + '@' + l
LANGS = ['en', 'it', 'fr', 'es', 'de', 'mul']
def variants(t):
    v = {t, t.replace('’', "'"), t.replace("'", '’')}
    v |= {re.sub(r'^(The|A|An) ', '', x) for x in v} | {x[0].upper() + x[1:] for x in v}
    return {x for x in v if x}
def rows(art):
    for l in (R / f'{art}.txt').read_text().splitlines():
        if l.strip(): f = l.split('|'); yield dict(id=f[0], en=f[1], it=f[2] or f[1], by=f[3], year=int(f[4]))
BY = dict(film='wdt:P57', book='wdt:P50', comic='wdt:P50|wdt:P170|wdt:P110|wdt:P58', music='wdt:P175|wdt:P86|wdt:P676', painting='wdt:P170', photo='wdt:P170|wdt:P50', sculpture='wdt:P170|wdt:P84')
def fetch(B, hint, art):
    # primo passo: chi porta quel titolo; secondo passo: autori, date e identificativi
    pairs = {}
    vals = [f'("{r["id"]}" {lit(t, l)})' for r in B if r['id'] not in hint for t in {v for x in (r['en'], r['it']) for v in variants(x)} for l in LANGS]
    for r in B:
        if r['id'] in hint: pairs.setdefault(hint[r['id']], set()).add(r['id'])
    if vals:
        for prop in ('rdfs:label', 'skos:altLabel'):
            for b in sparql('SELECT DISTINCT ?i ?w WHERE { hint:Query hint:optimizer "None" . VALUES (?i ?t) { ' + ' '.join(vals) + ' } ?w ' + prop + ' ?t . }'):
                w = b['w']['value'].split('/')[-1]
                if re.match(r'Q\d+$', w): pairs.setdefault(w, set()).add(b['i']['value'])
    by, W = {}, sorted(pairs)
    for k in range(0, len(W), 250):
        q = 'SELECT DISTINCT ?w ?c ?cl ?tl ?y ?o ?imdb ?mb ?ol ?n WHERE { hint:Query hint:optimizer "None" . VALUES ?w { ' + ' '.join('wd:' + w for w in W[k:k + 250]) + ' } OPTIONAL { ?w ' + BY[art] + ' ?c . ?c rdfs:label|skos:altLabel ?cl . FILTER(lang(?cl) IN ("en","mul","it")) } OPTIONAL { ?w wdt:P31 ?ty . ?ty rdfs:label ?tl . FILTER(lang(?tl) = "en") }' + ('' if art == 'film' else ' MINUS { ?w wdt:P57 [] . FILTER(?w NOT IN (wd:Q0' + ''.join(', wd:' + x for x in hint.values()) + ')) }') + ' ?w wikibase:sitelinks ?n . OPTIONAL { ?w wdt:P577|wdt:P571|wdt:P580 ?y } OPTIONAL { ?w wdt:P1476 ?o } OPTIONAL { ?w wdt:P345 ?imdb } OPTIONAL { ?w wdt:P436 ?mb } OPTIONAL { ?w wdt:P648 ?ol } }'
        for b in sparql(q):
            g = lambda x: b[x]['value'] if x in b else None
            w = g('w').split('/')[-1]
            for i in pairs[w]:
                e = by.setdefault((i, w), dict(names={}, years=set(), titles={}, n=int(g('n')), ids={}, ty=set()))
                if g('cl'): e['names'].setdefault(g('c').split('/')[-1], set()).add(norm(g('cl')))
                if g('tl'): e['ty'].add(g('tl'))
                m = re.match(r'(-?\d+)-', g('y') or ''); m and e['years'].add(int(m[1]))
                if g('o'): e['titles'][b['o'].get('xml:lang', '')] = g('o')
                for x, f in (('imdb', 'imdb'), ('mb', 'musicbrainz'), ('ol', 'openlibrary')):
                    if g(x): e['ids'].setdefault(f, g(x))
    return by
def check(art):
    out = R / f'{art}.fonti.json'; got = json.loads(out.read_text()) if out.exists() else {}
    fix = R / 'indicati.json'; hint = json.loads(fix.read_text()) if fix.exists() else {}   # id Wikidata indicati a mano quando il titolo è ambiguo
    L = [r for r in rows(art) if r['id'] not in got]; ids = {r['id']: r for r in L}
    BS = [L[i:i + 25] for i in range(0, len(L), 25)]
    with ThreadPoolExecutor(3) as ex: res = list(ex.map(lambda B: fetch(B, hint, art), BS))
    for B, by in zip(BS, res):
        for r in B:
            want = [norm(x) for x in re.split(r', | & ', r['by'])] + [norm(r['by'])]; best = None
            for (i, w), e in by.items():
                if i != r['id']: continue
                who = [c for c, ns in e['names'].items() if ns & set(want)]
                if not who and not (r['id'] in hint and True): continue   # indicate a mano dopo aver letto la descrizione su Wikidata
                d = min((abs(y - r['year']) for y in e['years']), default=None)
                k = (d is None or d > 3, -e['n'])
                if best is None or k < best[0]: best = (k, w, who, d, e)
            if best:
                _, w, who, d, e = best
                got[r['id']] = dict(q=w, creator=who[0] if who else None, ty=sorted(e['ty']), years=sorted(e['years']), d=d, titles=e['titles'], ids=e['ids'], n=e['n'])
        out.write_text(json.dumps(got, ensure_ascii=False, indent=0))
    need = {r['id']: re.split(', ', r['by'])[0] for r in rows(art) if r['by'] != '-' and r['id'] in got and not got[r['id']]['creator']}
    if need:
        best = {}
        for b in sparql('SELECT DISTINCT ?n ?c ?s WHERE { hint:Query hint:optimizer "None" . VALUES ?n { ' + ' '.join(lit(x, l) for x in set(need.values()) for l in ('en', 'mul')) + ' } ?c rdfs:label|skos:altLabel ?n . ?c wdt:P31 wd:Q5 . ?c wikibase:sitelinks ?s }'):
            n = b['n']['value']; best[n] = max(best.get(n, (0, '')), (int(b['s']['value']), b['c']['value'].split('/')[-1]))
        for i, n in need.items(): got[i]['creator'] = best.get(n, (0, None))[1]
        out.write_text(json.dumps(got, ensure_ascii=False, indent=0))
    miss = [r for r in rows(art) if r['id'] not in got]; far = [(r, got[r['id']]) for r in rows(art) if r['id'] in got and (got[r['id']]['d'] is None or got[r['id']]['d'] > 1)]
    print(f'{art}: {len(got)} con riscontro, {len(miss)} senza')
    for r in rows(art):
        if '-t' in sys.argv and r['id'] in got: print('  ', r['id'], got[r['id']]['q'], got[r['id']]['ty'])
    for r in miss: print('  SENZA', r['id'], '|', r['en'], '|', r['by'], r['year'])
    for r, g in far: print('  DATA', r['id'], r['year'], 'Wikidata:', g['years'], g['q'])
for a in sys.argv[1:]:
    if a != '-t': check(a)
