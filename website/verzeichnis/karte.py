# Kartenmaterial für die Karte der Fotoorte (public/karte.js): Land, Seen, Flüsse, Grenzen und Namen als eine kleine Datei, ohne fremden Kartendienst.
# Quelle: Natural Earth (gemeinfrei), https://github.com/nvkelso/natural-earth-vector, Ordner geojson. Städte: daten/orte.txt (GeoNames, CC BY 4.0).
# Aufruf: python3 verzeichnis/karte.py <Ordner mit den Dateien aus DATEIEN>        Braucht shapely.
# Zwei Fassungen: w = ganze Welt, grob, und e = Europa, genau. Alles in Kacheln von 10 Grad, damit nur gezeichnet wird, was zu sehen ist.
import json, os, sys
from shapely.geometry import box, shape
from shapely.ops import unary_union
from shapely.strtree import STRtree
Q = sys.argv[1]; P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'daten')
DATEIEN = 'ne_50m_land ne_50m_lakes ne_50m_rivers_lake_centerlines ne_50m_admin_0_boundary_lines_land ne_10m_land ne_10m_minor_islands ne_10m_lakes ne_10m_lakes_europe ne_10m_rivers_lake_centerlines ne_10m_rivers_europe ne_10m_admin_0_boundary_lines_land ne_10m_admin_1_states_provinces_lines ne_10m_admin_0_countries'.split()
EUROPA = (-30, 30, 40, 80); LAENDER = {'DEU', 'AUT', 'CHE', 'NLD', 'BEL', 'POL', 'CZE', 'DNK', 'FRA', 'ITA', 'ESP'}
# Landschaften und Inseln, die in GeoNames nicht als Ort stehen: Name, Breite, Länge
GEGENDEN = '''Texel 53.07 4.80|Vlieland 53.26 4.99|Terschelling 53.40 5.33|Ameland 53.45 5.78|Borkum 53.59 6.72|Juist 53.68 7.00|Norderney 53.71 7.20|Langeoog 53.75 7.52|Spiekeroog 53.77 7.72|Helgoland 54.18 7.88|Amrum 54.65 8.34|Föhr 54.72 8.50|Sylt 54.90 8.33|Fehmarn 54.46 11.14|Darß 54.43 12.52|Hiddensee 54.55 13.11|Rügen 54.42 13.42|Usedom 53.95 14.05|Müritz 53.42 12.70|Lüneburger Heide 53.12 9.95|Spreewald 51.92 14.00|Harz 51.76 10.62|Hainich 51.08 10.43|Thüringer Wald 50.66 10.73|Frankenwald 50.37 11.50|Fichtelgebirge 50.04 11.86|Vogtland 50.45 12.10|Erzgebirge 50.55 13.00|Rhön 50.47 9.97|Taunus 50.22 8.42|Eifel 50.30 6.75|Hunsrück 49.85 7.25|Odenwald 49.62 8.88|Spessart 49.95 9.42|Bayerischer Wald 49.00 13.20|Schwarzwald 48.05 8.20|Schwäbische Alb 48.42 9.45|Bodensee 47.63 9.37|Allgäu 47.58 10.30'''
def lade(n): return [f for f in json.load(open(f'{Q}/{n}.json', encoding='utf-8'))['features'] if f['geometry']]
def kleiner(p): return {k.lower(): v for k, v in p.items()}
def teile(g, art): return [x for x in getattr(g, 'geoms', [g]) if x.geom_type == art and not x.is_empty] if not g.is_empty else []
def kette(pts): # erster Punkt, danach Schritte, in Tausendstel Grad
    aus = []; a = b = 0
    for x, y in pts:
        x = round(x * 1000); y = round(y * 1000)
        if aus and x == a and y == b: continue
        aus += [x - a, y - b]; a, b = x, y
    return aus
def kacheln(geoms, bereich, flaeche, genau, kleinst=0):
    geoms = [g.simplify(genau) for g in geoms]; geoms = [g if g.is_valid else g.buffer(0) for g in geoms]; baum = STRtree(geoms); aus = {}
    for x in range(bereich[0], bereich[2], 10):
        for y in range(bereich[1], bereich[3], 10):
            r = .02 if flaeche else 0; k = box(x - r, y - r, x + 10 + r, y + 10 + r); l = [] # Flächen überlappen ein wenig, sonst blitzt zwischen den Kacheln Wasser durch
            for i in baum.query(k):
                s = geoms[i].intersection(k)
                for t in teile(s, 'Polygon' if flaeche else 'LineString'):
                    if flaeche:
                        if t.area < kleinst: continue
                        l += [kette(q.coords) for q in [t.exterior, *t.interiors]]
                    else: l.append(kette(t.coords))
            l = [q for q in l if len(q) >= (8 if flaeche else 4)]
            if l: aus[f'{x},{y}'] = l
    return aus
def linien(l): # zusammenhängende Stücke verbinden spart Punkte
    from shapely.ops import linemerge
    g = linemerge(unary_union(l)); return list(getattr(g, 'geoms', [g]))
G = lambda n, gut=lambda p: True: [shape(f['geometry']) for f in lade(n) if gut(kleiner(f['properties']))]
WELT = (-180, -90, 180, 90)
breit = lambda bis, ab=-1: lambda p: ab < (p.get('scalerank') if p.get('scalerank') is not None else 99) <= bis
w = { 'land': kacheln(G('ne_50m_land'), WELT, True, .03, .002), 'see': kacheln(G('ne_50m_lakes'), WELT, True, .03, .01), 'fluss': kacheln(linien(G('ne_50m_rivers_lake_centerlines', breit(5))), WELT, False, .03), 'bach': {}, 'grenze': kacheln(linien(G('ne_50m_admin_0_boundary_lines_land')), WELT, False, .03), 'gau': {} }
E = box(*EUROPA); drin = lambda l: [g for g in l if g.intersects(E)]
e = { 'land': kacheln(drin(G('ne_10m_land') + G('ne_10m_minor_islands')), EUROPA, True, .003, .00005), 'see': kacheln(drin(G('ne_10m_lakes') + G('ne_10m_lakes_europe')), EUROPA, True, .002, .0002),
      'fluss': kacheln(drin(linien(G('ne_10m_rivers_lake_centerlines', breit(6)))), EUROPA, False, .004), 'bach': kacheln(drin(linien(G('ne_10m_rivers_lake_centerlines', breit(12, 6)) + G('ne_10m_rivers_europe'))), EUROPA, False, .004),
      'grenze': kacheln(drin(linien(G('ne_10m_admin_0_boundary_lines_land'))), EUROPA, False, .003), 'gau': kacheln(drin(linien(G('ne_10m_admin_1_states_provinces_lines', lambda p: p['adm0_a3'] in LAENDER))), EUROPA, False, .005) }
staaten = sorted([[p['name_de'], round(p['label_y'], 2), round(p['label_x'], 2), p['min_label']] for p in (kleiner(f['properties']) for f in lade('ne_10m_admin_0_countries')) if p.get('name_de') and p['min_label'] <= 7], key=lambda x: x[3])
orte = []
for z in open(P + '/orte.txt', encoding='utf-8'):
    n, a, o, b = z.rstrip('\n').split('\t'); a = int(a) / 1000; o = int(o) / 1000; b = int(b)
    if b >= 700 or b >= 50 and 34 < a < 72 and -25 < o < 42 or b >= 8 and 46 < a < 55.2 and 3 < o < 17.2: orte.append([n, round(a, 2), round(o, 2), b])
orte.sort(key=lambda x: -x[3])
gegenden = [[' '.join(t[:-2]), float(t[-2]), float(t[-1])] for t in (z.split() for z in GEGENDEN.split('|'))]
t = json.dumps({'europa': EUROPA, 'w': w, 'e': e, 'staaten': staaten, 'orte': orte, 'gegenden': gegenden}, ensure_ascii=False, separators=(',', ':')); open(P + '/karte.json', 'w', encoding='utf-8').write(t)
print('karte.json', round(len(t.encode()) / 1e6, 2), 'MB', {k + n: sum(map(len, (q for l in v.values() for q in l))) // 2 for k, d in (('w ', w), ('e ', e)) for n, v in d.items()}, len(orte), 'Orte')
