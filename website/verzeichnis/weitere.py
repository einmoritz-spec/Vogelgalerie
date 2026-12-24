"""Baut public/daten/arten-tiere.json und arten-pflanzen.json.
Namen: Naturblick, Museum für Naturkunde Berlin (MIT). Größen: OdonTraits Europe (De Knijf u. a. 2026), European & Maghreb Butterfly Traits 1.2
(Middleton-Welling u. a. 2020), Gossner u. a. 2015 (Käfer, Wanzen, Zikaden, Heuschrecken). Pflanzenfamilien: taxonlookup. Autoren der Pflanzen: BotanicalNER.
Aufruf: python3 weitere.py ORDNER_MIT_ROHDATEN"""
import csv, glob, json, re, sqlite3, sys, os, collections
import openpyxl, pyreadr
R, HIER = sys.argv[1], os.path.dirname(os.path.abspath(__file__)); AUS = os.path.join(HIER, '..', 'public', 'daten')
db = sqlite3.connect(f'{R}/nb_naturblick-django/species/data/characters.sqlite')
sauber = lambda s: re.sub(r'\s+', ' ', re.sub('[\u200b\u00ad]', '', s or '')).strip()
KL = {  # Gruppe der Quelle → (Klasse, Gruppe hier)
    'butterfly': ('i', None), 'bug': ('i', 'Käfer'), 'coleoptera': ('i', 'Käfer'), 'diptera': ('i', 'Fliegen und Mücken'), 'hymenoptera': ('i', 'Bienen, Wespen und Ameisen'), 'heteroptera': ('i', 'Wanzen'), 'truebug': ('i', 'Zikaden und Pflanzenläuse'),
    'dragonfly': ('i', 'Libellen'), 'odonata': ('i', 'Libellen'), 'grasshopper': ('i', 'Heuschrecken'), 'trichoptera': ('i', 'Köcherfliegen'), 'plecoptera': ('i', 'Steinfliegen'), 'ephemeroptera': ('i', 'Eintagsfliegen'), 'neuroptera': ('i', 'Netzflügler'),
    'blattodea': ('i', 'Schaben'), 'dermaptera': ('i', 'Ohrwürmer'), 'mecoptera': ('i', 'Schnabelfliegen'), 'raphidioptera': ('i', 'Kamelhalsfliegen'), 'mantodea': ('i', 'Fangschrecken'), 'zygentoma': ('i', 'Fischchen'), 'psocoptera': ('i', 'Staubläuse'), 'thysanoptera': ('i', 'Fransenflügler'),
    'arachnid': ('a', 'Spinnentiere'), 'araneae': ('a', 'Spinnentiere'), 'acarida': ('a', 'Spinnentiere'), 'mammal': ('s', None), 'amphibian': ('r', 'Amphibien'), 'reptile': ('r', 'Reptilien'),
    'gastropoda': ('w', 'Schnecken'), 'bivalvia': ('w', 'Muscheln'), 'crustacea': ('w', 'Krebstiere'), 'amphipoda': ('w', 'Krebstiere'), 'branchiopoda': ('w', 'Krebstiere'), 'maxillopoda': ('w', 'Krebstiere'), 'actinopterygii': ('w', 'Fische'), 'chondrichthyes': ('w', 'Fische'), 'cephalaspidomorphi': ('w', 'Fische'),
    'diplopoda': ('w', 'Tausendfüßer'), 'chilopoda': ('w', 'Tausendfüßer'), 'scyphozoa': ('w', 'Quallen und Seeanemonen'), 'anthozoa': ('w', 'Quallen und Seeanemonen'), 'hydrozoa': ('w', 'Quallen und Seeanemonen'), 'asteroidea': ('w', 'Stachelhäuter'), 'echinoidea': ('w', 'Stachelhäuter'), 'ophiuroidea': ('w', 'Stachelhäuter'),
    'cephalopoda': ('w', 'Tintenfische'), 'polychaeta': ('w', 'Würmer'), 'hirudinea': ('w', 'Würmer'), 'oligochaeta': ('w', 'Würmer'),
    'herb': ('p', None), 'tree': ('p', None), 'conifer': ('p', None), 'moss': ('p', 'Moose'), 'algae': ('p', 'Algen'), 'fungi': ('z', 'Pilze')}
SG = {'Fledermäuse': 'Barbastella Eptesicus Hypsugo Miniopterus Myotis Nyctalus Pipistrellus Plecotus Rhinolophus Vespertilio', 'Nagetiere': 'Apodemus Arvicola Castor Chionomys Cricetus Dryomys Eliomys Glis Marmota Micromys Microtus Mus Muscardinus Myocastor Myodes Ondatra Rattus Sciurus Sicista Spermophilus Tamias',
      'Raubtiere': 'Canis Felis Lutra Lynx Martes Meles Mustela Neovison Nyctereutes Procyon Ursus Vulpes', 'Robben und Wale': 'Halichoerus Phoca Phocoena Tursiops', 'Huftiere': 'Alces Bison Bos Capra Capreolus Cervus Dama Equus Ovis Rupicapra Sus', 'Insektenfresser': 'Crocidura Erinaceus Neomys Sorex Talpa', 'Hasen': 'Lepus Oryctolagus'}
SG = {g: k for k, v in SG.items() for g in v.split()}

# ---------- Größen in cm ----------
gross, teile, autor = {}, collections.defaultdict(dict), {}
def kurz(a):  # „(Linnaeus, 1758)“ → „(L.)“
    a = re.sub(r',?\s*\d{4}', '', sauber(a)); return re.sub(r'\bLinn(ae|ea)us\b', 'L.', a).strip()
z = lambda v: None if v in (None, '', 'NA') else float(v)
for r in csv.DictReader(open(f'{R}/odo_eu/data/csv-files/imago.csv')):
    a, b, h1, h2 = (z(r[k]) for k in ('body_size_min', 'body_size_max', 'hindwing_min', 'hindwing_max'))
    if a and b: gross[r['species_name']] = ([a / 10, b / 10], 'k')
    if h1 and h2: teile[r['species_name']]['hfluegel'] = round((h1 + h2) / 20, 2)
for r in csv.DictReader(open(f'{R}/odo_eu/data/csv-files/taxonomic.csv')): autor[r['species_name']] = kurz(r['species_name_long'][len(r['species_name']):])
ws = openpyxl.load_workbook(glob.glob(f'{R}/bt12/*.xlsx')[0], read_only=True)['State table']; TAG = set()
for i, r in enumerate(ws.iter_rows(min_row=3, values_only=True)):
    if not r[1]: continue
    s = str(r[1]).replace('_', ' ').strip(); TAG.add(s.split()[0]); v = [(z(r[a]), z(r[b])) for a, b in ((36, 37), (40, 41), (28, 29))]; v = next(((a, b) for a, b in v if a and b), None)
    if v: gross[s] = ([v[0] / 10, v[1] / 10], 'f'); teile[s]['vfluegel'] = round((v[0] + v[1]) / 20, 2)
d = list(pyreadr.read_r(f'{R}/traitdata/data/arthropods.rda').values())[0]
for _, r in d.iterrows():
    s = f"{r['Genus']} {r['Species']}"; autor.setdefault(s, kurz(str(r['Author'])) if r['Author'] == r['Author'] else '')
    if r['Body_Size'] == r['Body_Size'] and s not in gross: gross[s] = ([round(r['Body_Size'] / 10, 2)] * 2, 'k')
d = list(pyreadr.read_r(f'{R}/traitdata/data/carabids.rda').values())[0]
for _, r in d.iterrows():
    s = f"{r['Genus']} {r['Species']}"
    if r['body_length'] == r['body_length'] and s not in gross: gross[s] = ([round(r['body_length'] / 10, 2)] * 2, 'k')

# ---------- Pflanzen: Familien, Autoren, weitere deutsche Namen ----------
fam = {r['genus']: r['family'] for r in csv.DictReader(open(f'{R}/tl/plant_lookup.csv'))}; famde = dict(l.strip().split(' ', 1) for l in open(f'{HIER}/familien.txt') if l.strip()); auchp = collections.defaultdict(list)
for l in open(f'{R}/ner/resources/gazetteers/lookup_table/de_lat_lookup.tsv', encoding='utf8'):
    t = l.rstrip('\n').split('\t')
    if len(t) != 2: continue
    m = re.match(r'([A-Z][a-zë-]+ [a-zë-]+)\s*(.*)$', t[1])
    if not m: continue
    auchp[m[1]].append(sauber(t[0]))
    if m[2] and not re.search(r'subsp|var\.|aggr|s\. ', m[2]): autor.setdefault(m[1], kurz(m[2]))

ohne = collections.Counter(); aus = {'tiere': {}, 'pflanzen': {}}; slug = lambda s: re.sub(r'[^a-z]+', '_', s.lower().replace('ë', 'e').replace('×', 'x')).strip('_')
for g, s, n, syn in db.execute("SELECT group_id, sciname, gername, gersynonym FROM species WHERE gername IS NOT NULL AND gername != '' ORDER BY (sciname LIKE 'Gattung%'), length(sciname), sciname"):
    if g not in KL: ohne[g] += 1; continue
    k, gr = KL[g]; s, n = sauber(s), sauber(n); s = re.sub(r'^(Gatt+ung|Familie|Ordnung|Unterfamilie|Tribus)\s+', '', s); s = re.sub(r'\s+(indet\.|sp\.|spp\.)$', '', s); s = re.sub(r'\bagg?r?\.?$', 'agg.', s).replace(' x ', ' × '); n = re.sub(r'^Artengruppe\s+', '', n)
    if not re.match(r'[A-Z][a-zë-]+', s) or len(s) > 60: continue
    ga, art = s.split()[0], ' '.join(s.split()[:2]); fa = fam.get(ga)
    if g == 'butterfly': gr = 'Tagfalter' if ga in TAG else 'Nachtfalter'
    if g == 'mammal': gr = SG.get(ga, 'Weitere Säugetiere')
    if k == 'p' and gr is None: gr = famde.get(fa, 'Weitere Pflanzen')
    ziel = aus['pflanzen' if k in 'pz' else 'tiere']; i = slug(s); auch = [sauber(x) for x in (syn or '').split(',') if sauber(x)]
    if k == 'p': auch += auchp.get(art, []) if len(s.split()) == 2 or 'agg.' in s else []
    if i in ziel:
        e = ziel[i]; auch = [n] + auch
    else: e = ziel[i] = {'id': i, 'name': n, 'lat': s, 'autor': autor.get(s, ''), 'k': k, 'gruppe': gr, 'auch': []}
    for x in auch:
        if x.lower() not in {e['name'].lower(), *(y.lower() for y in e['auch'])}: e['auch'].append(x)
    if s in gross and 'laenge' not in e: e['laenge'], e['mass'] = gross[s]
    if s in teile: e['teile'] = teile[s]
# ---------- Von Hand ergänzt: geläufige Namen und Sammelbegriffe ----------
for z0 in open(f'{HIER}/ergaenzung.txt', encoding='utf8'):
    if z0.startswith('#') or not z0.strip(): continue
    s, k, gr, n, *w = [x.strip() for x in z0.split('|')]; w = [x.strip() for x in (w[0].split(',') if w else [])]; haupt = n.startswith('!'); n = n.lstrip('!'); ziel = aus['pflanzen' if k in 'pz' else 'tiere']; i = slug(s)
    e = ziel.get(i); neu = not e
    if neu: e = ziel[i] = {'id': i, 'name': n, 'lat': s, 'autor': autor.get(s, ''), 'k': k, 'gruppe': gr, 'auch': []}
    if haupt and e['name'] != n: w = [e['name']] + w; e['name'] = n
    for x in ([] if haupt or neu else [n]) + w:
        if x and x.lower() != e['name'].lower() and x.lower() not in [y.lower() for y in e['auch']]: e['auch'].insert(0, x)
    e['auch'] = [x for x in e['auch'] if x.lower() != e['name'].lower()]
    if s in gross and 'laenge' not in e: e['laenge'], e['mass'] = gross[s]
    if len(s.split()) == 1: e['gesucht'] = 1  # Sammelbegriff: keine Größe nachschlagen
for n, l in aus.items():
    r = []
    for e in sorted(l.values(), key=lambda e: (e['k'], e['gruppe'], e['name'])):
        a = [x for x in e.pop('auch') if len(x) > 2][:8]
        if a: e['auch'] = ', '.join(a)
        if not e['autor']: e.pop('autor')
        r.append(e)
    p = f'{AUS}/arten-{n}.json'; open(p, 'w', encoding='utf8').write('[\n' + ',\n'.join(json.dumps(e, ensure_ascii=False, separators=(',', ':')) for e in r) + '\n]\n')
    print(n, len(r), os.path.getsize(p) // 1000, 'kB', collections.Counter(e['k'] for e in r), 'mit Größe', sum('laenge' in e for e in r))
    print(collections.Counter(e['gruppe'] for e in r).most_common(40))
print('ausgelassen', ohne)
