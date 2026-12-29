# Quali schede hanno un contesto scritto apposta, quali uno generale (movimento o epoca), quali nessuno:  python3 tools/contesto.py [arte]
import json, sys, collections
C = [e for e in json.load(open('src/catalogue.json')) if e['type'] != 'creator']
R = lambda f: {l.split('|')[0]: l for l in open(f'src/contesto/{f}.txt', encoding='utf8').read().split('\n') if l}
com = R('comuni'); own = {}
import os
for a in ('film', 'book', 'music', 'painting', 'comic', 'sculpture', 'photo'):
    if os.path.exists(f'src/contesto/{a}.txt'): own.update(R(a))
n = collections.Counter(); miss = collections.defaultdict(list)
for e in C:
    k = 'apposta' if e['id'] in own else 'generale' if any(f'{f}:{t}' in com for f in ('context', 'movement') for t in e.get(f, [])) else 'nessuno'
    n[e['art'], k] += 1
    if k == 'nessuno' or (len(sys.argv) > 1 and k == 'generale'): miss[e['art']].append(e)
for k in sorted(n): print(*k, n[k])
print('senza scheda:', set(own) - {e['id'] for e in C})
if len(sys.argv) > 1: [print(e['id'], e['title']['en'][:40], e['creator']['name'][:28], e['year'], sep='|') for e in miss[sys.argv[1]]]
