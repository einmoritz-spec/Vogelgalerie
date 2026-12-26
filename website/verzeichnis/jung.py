"""Baut public/daten/jung.json: wie groß Jungtiere im Verhältnis zur ausgewachsenen Art sind. Je Art [beim Schlüpfen oder bei der Geburt, Vorschlag für ein Foto], 1 = ausgewachsen.
Vögel: Eigewicht, Körpergewicht, Länge und Schwanz je Art aus Storchová & Hořák 2018 (zenodo.org/records/4935784). Ein Schlüpfling wiegt 68 % des frischen Eis, seine Länge folgt aus der
  dritten Wurzel des Gewichtsverhältnisses, ohne Schwanz und höchstens 2,6 Eilängen. Das ist gerechnet, nicht gemessen. Vorschlag: Nesthocker beim Ausfliegen (Schwanz halb lang), Nestflüchter das Mittel zwischen Schlüpfen und ausgewachsen.
Säugetiere: Länge neugeborener Tiere, sonst dritte Wurzel aus Geburts- und Körpergewicht, Vorschlag beim Entwöhnen, aus PanTHERIA (Jones u. a. 2009, zenodo.org/records/13313740).
Amphibien: Größe nach der Umwandlung (Hallmann & Griebeler 2020, zenodo.org/records/4341622). Echsen: Kopf-Rumpf-Länge beim Schlüpfen (Myhrvold u. a. 2015, Amniote Life History Database, zenodo.org/records/13323238).
Fehlt eine Art, gilt der mittlere Wert der Gattung, dann der Gruppe. Was hier fehlt (Insekten, Spinnen, Schlangen …), liest src/groesse.js aus dem Artikel der deutschen Wikipedia.
Aufruf: python3 jung.py ORDNER (darin voegel.txt, amphibien.csv und der entpackte Ordner pan)"""
import json, os, statistics as st, sys
import pandas as pd
R, HIER = sys.argv[1], os.path.dirname(os.path.abspath(__file__)); D = os.path.join(HIER, '..', 'public', 'daten')
voegel, tiere = (json.load(open(f'{D}/{n}.json', encoding='utf8')) for n in ('arten', 'arten-tiere')); aus = {}
runden = lambda lo, typ: [round(lo, 3), round(min(.97, max(typ, lo)), 3)]

# ---------- Vögel ----------
# Nicht in der Tabelle: das Verhältnis der nächsten Verwandten gilt auch hier
WIE = {'Alpenbirkenzeisig': 'Acanthis flammea', 'Chileflamingo': 'Phoenicopterus roseus', 'Nebelkrähe': 'Corvus corone', 'Rothalsgans': 'Branta bernicla', 'Schwarzkehlchen': 'Saxicola torquatus', 'Sichelstrandläufer': 'Calidris alpina',
       'Spornpieper': 'Anthus campestris', 'Steppenmöwe': 'Larus michahellis', 'Streifengans': 'Anser anser', 'Trauerschwan': 'Cygnus olor', 'Tundrasaatgans': 'Anser fabalis', 'Waldrapp': 'Plegadis falcinellus'}
d = pd.read_csv(f'{R}/voegel.txt', sep='\t', encoding='latin1'); d['q'] = d['Species'].str.strip(); d = d.dropna(subset=['q']).drop_duplicates('q').set_index('q')
epi = {}
for s in d.index: epi.setdefault(s.split()[-1][:-2], []).append(s)
def vogel(s):
    r = d.loc[s]; l, schwanz = r['LengthU_MEAN'], r['TailU_MEAN'] / 10; schwanz = 0 if schwanz != schwanz else min(schwanz, l * .7)
    lo = min((l - schwanz) * (.68 * r['Egg_MASS'] / r['WeightU_MEAN']) ** (1 / 3), 2.6 * r['EggL_MEAN'] / 10) / l
    return runden(lo, lo ** .5 if r['Young'] == 'PR' else 1 - schwanz / 2 / l)
offen = []
for a in voegel:
    namen = [WIE.get(a['name']), a['lat'], *a.get('auch', '').split(', ')]; s = next((n for n in namen if n in d.index), None)
    if not s: c = epi.get(a['lat'].split()[-1][:-2], []); s = c[0] if len(c) == 1 else None
    if a['name'] == 'Nandu': aus[a['id']] = runden((.68 * 600 / 23000) ** (1 / 3), (.68 * 600 / 23000) ** (1 / 6)); continue  # Ei 600 g, Vogel 23 kg
    if s: aus[a['id']] = vogel(s)
    else: offen.append(a['name'])

# ---------- Säugetiere, Amphibien, Echsen ----------
m = pd.read_csv(f'{R}/pan/measurement_or_fact.tab', sep='\t', low_memory=False, usecols=['occurrenceID', 'measurementType', 'measurementValue']); o = pd.read_csv(f'{R}/pan/occurrence.tab', sep='\t', low_memory=False, usecols=['occurrenceID', 'taxonID', 'lifeStage']).dropna()
m = m[m.measurementType.str.contains('VT_0001256|VT_0001259')].merge(o, on='occurrenceID'); w = {}
for r in m.itertuples(): w[r.taxonID, r.measurementType[-4:], {'1441': 'neu', '2069': 'weg', '1272': 'alt'}[r.lifeStage[-4:]]] = float(r.measurementValue)
werte = {}
def anteil(s, x):
    if (s, '1256', x) in w and (s, '1256', 'alt') in w: return w[s, '1256', x] / w[s, '1256', 'alt']
    if (s, '1259', x) in w and (s, '1259', 'alt') in w: return (w[s, '1259', x] / w[s, '1259', 'alt']) ** (1 / 3)
for a in tiere:
    if a['k'] == 's' and (n := anteil(a['lat'], 'neu')): e = anteil(a['lat'], 'weg'); werte[a['lat']] = [n, e if e and n < e < 1 else n ** .5]
h = pd.read_csv(f'{R}/amphibien.csv', encoding='latin1')
for r in h.itertuples():
    q = r.metamorphosis_size_mm / r.Body_size_mm
    if q < .65: werte[r.Species] = [q, q ** .5]  # darüber: Fehler in der Tabelle
# Schlüpflinge und ausgewachsene Tiere, Kopf-Rumpf-Länge in cm: kleinster und mittlerer Wert der Datenbank
for s, (x, y) in {'Lacerta agilis': (2.66, 7.8), 'Lacerta bilineata': (3.26, 10.1), 'Lacerta viridis': (3.26, 10.1), 'Podarcis muralis': (2.45, 6.1), 'Psammodromus blanci': (1.9, 4.3), 'Zootoca vivipara': (2.1, 5.2), 'Anguis fragilis': (3.8, 18), 'Hemidactylus turcicus': (2.2, 4.7), 'Tarentola mauritanica': (2, 6.5)}.items(): werte[s] = [x / y, (x / y) ** .5]
ECHSEN = {'Lacerta', 'Podarcis', 'Psammodromus', 'Zootoca', 'Hemidactylus', 'Tarentola'}
mittel = lambda l: [st.median(x) for x in zip(*l)] if l else None
art = {a['lat']: a for a in tiere if a['k'] in 'sr'}; gr = lambda a: 'Echsen' if a['lat'].split()[0] in ECHSEN else a['gruppe']
for s, a in art.items():
    if a['k'] == 'r' and a['gruppe'] == 'Reptilien' and s not in werte and s.split()[0] not in ECHSEN | {'Anguis'}: continue
    v = werte.get(s) or mittel([x for t, x in werte.items() if t.split()[0] == s.split()[0] and t in art]) or mittel([x for t, x in werte.items() if t in art and gr(art[t]) == gr(a)])
    if v: aus[a['id']] = runden(*v)
    else: offen.append(a['name'])
json.dump(aus, open(f'{D}/jung.json', 'w'), separators=(',', ':'), sort_keys=True); print(len(aus), 'Arten', os.path.getsize(f'{D}/jung.json'), 'Bytes, ohne:', offen)
