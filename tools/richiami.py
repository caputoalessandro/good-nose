#!/usr/bin/env python3
"""Richiami fra opere: titoli del catalogo citati fra «virgolette» nei contesti scritti a mano. Scrive tools/richiami.json
   [chi cita, citata, frase it, frase en]. Un richiamo è sicuro se il testo nomina anche l'autore, o l'autore è lo stesso,
   o la coppia sta in tools/richiami_si.txt (controllata a mano). Gli altri si stampano."""
import json, re, collections, os, unicodedata
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
C = json.load(open(R + 'src/catalogue.json')); B = {e['id']: e for e in C}; X = {}
for a in ['film', 'book', 'music', 'comic', 'painting', 'sculpture', 'photo']:
    for l in open(f'{R}src/contesto/{a}.txt').read().split('\n'):
        if l: i, en, it = l.split('|'); X[i] = (en, it)
n = lambda s: s.replace("'", '’').strip()
low = lambda s: ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if not unicodedata.combining(c))
T = collections.defaultdict(list)
for e in C:
    for t in {n(e['title']['it']), n(e['title'].get('original') or '')} - {''}: T[t].append(e['id'])
sent = lambda t: [s.strip() for s in re.findall(r'.+?(?:[.!?…]+[”»’)]*(?=\s)|$)\s*', t) if s.strip()]
f = R + 'tools/richiami_si.txt'; YES = set(tuple(l.split()[:2]) for l in open(f).read().split('\n') if l.strip()) if os.path.exists(f) else set()
names = lambda e: [low(w) for p in e['creator']['name'].split(',') for w in p.split()[-1:] if len(w) > 3] if e.get('creator') else [low(e['title']['en'].split()[-1])]
out, ask, seen = [], [], set()
NO = {('river-the-joni-letters', 'getz-gilberto')}
for a, (en, it) in X.items():
    if a not in B: continue
    A = B[a]
    for s in sent(it):
        for t in re.findall('«([^»]{2,80})»', s):
            t = n(t) if n(t) in T else n(t).rstrip('.,!?'); ids = [j for j in T.get(t, []) if j != a]
            named = [j for j in ids if any(w in low(it) for w in names(B[j])) and B[j].get('creator', {}).get('name') != 'Autore ignoto']
            same = [j for j in ids if A.get('creator', {}).get('wikidata') and B[j].get('creator', {}).get('wikidata') == A['creator']['wikidata']]
            yes = [j for j in ids if (a, j) in YES]; ok = yes or (named if len(named) == 1 else same if len(same) == 1 else [])
            for j in ok[:1]:
                if (a, j) in seen or (a, j) in NO: continue
                seen.add((a, j)); te = n(B[j]['title']['en']); es = [x for x in sent(en) if te in n(x)]
                out.append([a, j, s, es[0] if es else ''])
            if not ok: ask += [(a, j, s) for j in ids]
json.dump(out, open(R + 'tools/richiami.json', 'w'), ensure_ascii=False, indent=0)
print('sicuri', len(out), 'senza frase inglese', sum(not o[3] for o in out), '| da guardare', len(ask))
for a, j, s in ask: print(a, j, B[j]['art'], B[j]['creator']['name'] if B[j].get('creator') else '', '|', s[:110])
