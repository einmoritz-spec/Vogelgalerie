"""Trägt ergaenzung.txt in die fertigen Dateien public/daten/arten-tiere.json und arten-pflanzen.json ein, ohne die Rohdaten von weitere.py.
Mehrfach aufrufen schadet nicht. Aufruf: python3 verzeichnis/ergaenzen.py"""
import json, os, re
HIER = os.path.dirname(os.path.abspath(__file__)); AUS = os.path.join(HIER, '..', 'public', 'daten')
slug = lambda s: re.sub(r'[^a-z]+', '_', s.lower().replace('ë', 'e').replace('×', 'x')).strip('_')
alle = {n: {e['id']: e for e in json.load(open(f'{AUS}/arten-{n}.json', encoding='utf8'))} for n in ('tiere', 'pflanzen')}; neu = namen = 0
for z in open(f'{HIER}/ergaenzung.txt', encoding='utf8'):
    if z.startswith('#') or not z.strip(): continue
    s, k, gr, n, *w = [x.strip() for x in z.split('|')]; w = [x.strip() for x in w[0].split(',')] if w else []; haupt = n.startswith('!'); n = n.lstrip('!'); ziel = alle['pflanzen' if k in 'pz' else 'tiere']; i = slug(s); e = ziel.get(i)
    if not e: e = ziel[i] = {'id': i, 'name': n, 'lat': s, 'k': k, 'gruppe': gr}; neu += 1
    elif haupt and e['name'] != n: w = [e['name']] + w; e['name'] = n
    auch = [x for x in e.get('auch', '').split(', ') if x]; da = {e['name'].lower(), *(x.lower() for x in auch)}
    for x in [n] + w:
        if x and x.lower() not in da: auch.insert(0, x); da.add(x.lower()); namen += 1
    if auch: e['auch'] = ', '.join(x for x in auch if x.lower() != e['name'].lower())
    if len(s.split()) == 1: e['gesucht'] = 1  # Sammelbegriff: keine Größe nachschlagen
for n, l in alle.items(): open(f'{AUS}/arten-{n}.json', 'w', encoding='utf8').write('[\n' + ',\n'.join(json.dumps(e, ensure_ascii=False, separators=(',', ':')) for e in sorted(l.values(), key=lambda e: (e['k'], e['gruppe'], e['name']))) + '\n]\n')
print(neu, 'Arten neu,', namen, 'Namen ergänzt')
