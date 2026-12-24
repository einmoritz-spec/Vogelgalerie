# Schriften für die Plakate: feste Schnitte als TTF (werden ins PDF eingebettet) und eine Tabelle mit Breiten und Unterschneidung.
# So setzt die Vorschau jeden Buchstaben genau dorthin, wo er im Druck steht.
# Aufruf: python3 verzeichnis/schriften.py <Ordner mit OldStandard-Regular.ttf und OldStandard-Italic.ttf von Google Fonts, OFL>
# Braucht fonttools, brotli und uharfbuzz.
import io, json, os, sys
import uharfbuzz as hb
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
Q = sys.argv[1]; P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public'); Z = P + '/schrift'
LATEIN = [*range(0x20, 0x7F), *range(0xA0, 0x180), 0x2013, 0x2014, 0x2018, 0x2019, 0x201A, 0x201C, 0x201D, 0x201E, 0x2026, 0x2032, 0x2033, 0x2022, 0x2642, 0x2640, 0xD7, 0x218, 0x219, 0x21A, 0x21B]
PAARE = [chr(c) for c in [*range(0x20, 0x7F), *map(ord, 'ÄÖÜäöüßéèêáàçñëïøåÅØ–—„“”‚‘’…')]]
def mona(w): f = TTFont(P + '/mona.woff2'); return instancer.instantiateVariableFont(f, {'wght': w})
aus = {}
for k, laden in {'n': lambda: TTFont(Q + '/OldStandard-Regular.ttf'), 'i': lambda: TTFont(Q + '/OldStandard-Italic.ttf'), 'm': lambda: mona(400), 'h': lambda: mona(500)}.items():
    f = laden(); f.flavor = None; b = io.BytesIO(); f.save(b); voll = hb.Font(hb.Face(b.getvalue()))
    def weite(t, kern):
        p = hb.Buffer(); p.add_str(t); p.guess_segment_properties(); hb.shape(voll, p, {'kern': kern, 'liga': False, 'clig': False, 'dlig': False, 'calt': False, 'ccmp': False}); return sum(g.x_advance for g in p.glyph_positions)
    da = f.getBestCmap(); paare = {}
    for a in PAARE:
        if ord(a) not in da: continue
        for c in PAARE:
            if ord(c) in da and (d := weite(a + c, True) - weite(a + c, False)): paare.setdefault(a, {}).setdefault(str(d), []).append(c)
    o = subset.Options(); o.layout_features = []; o.hinting = False; o.notdef_outline = True; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]; o.drop_tables += ['GSUB', 'GPOS', 'GDEF', 'kern', 'STAT', 'DSIG', 'FFTM', 'MATH']
    s = subset.Subsetter(o); s.populate(unicodes=LATEIN); s.subset(f); f.save(f'{Z}/{k}.ttf'); f = TTFont(f'{Z}/{k}.ttf')
    e = f['head'].unitsPerEm; q = 1000 / e; cm = f.getBestCmap(); z = sorted(cm); hm = f['hmtx']; os2 = f['OS/2']
    aus[k] = {'name': {'n': 'OldStandard-Regular', 'i': 'OldStandard-Italic', 'm': 'MonaSans-Regular', 'h': 'MonaSans-Medium'}[k], 'auf': round(f['hhea'].ascent * q), 'ab': round(-f['hhea'].descent * q), 'kasten': [round(v * q) for v in (f['head'].xMin, f['head'].yMin, f['head'].xMax, f['head'].yMax)], 'versal': round((getattr(os2, 'sCapHeight', 0) or 700) * q), 'winkel': f['post'].italicAngle,
              'z': ''.join(map(chr, z)), 'g': [f.getGlyphID(cm[c]) for c in z], 'w': [round(hm[cm[c]][0] * q) for c in z], 'k': {a: {str(round(int(d) * q)): ''.join(c) for d, c in l.items()} for a, l in paare.items()}}
    print(k, len(z), 'Zeichen', sum(len(c) for l in paare.values() for c in l.values()), 'Paare', os.path.getsize(f'{Z}/{k}.ttf') // 1024, 'KB')
json.dump(aus, open(Z + '/schriften.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(os.path.getsize(Z + '/schriften.json') // 1024, 'KB Tabelle')
