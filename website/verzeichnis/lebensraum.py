# Trägt die Lebensräume in daten/arten.json ein. Aufruf: python3 verzeichnis/lebensraum.py <Datensatz Storchová & Hořák 2018 als Pickle>
# Übersetzung der Spalten in die Kategorien der Seite, danach gelten die Angaben aus lebensraum.txt
import json,sys,os
import pandas as pd
HIER=os.path.dirname(os.path.abspath(__file__)); ZIEL=f'{HIER}/../public/daten/arten.json'
SPALTEN={'Deciduous.forest':'d','Coniferous.forest':'d','Woodland':'d','Shrub':'b','Grassland':'f','Mountain.meadows':'g','Reed':'r','Swamps':'r','Freshwater':'w','Marine':'k','Rocks':'g','Human.settlements':'s'}
ordnen=lambda s:''.join(c for c in 'wrfbdkgs' if c in s)
d=pd.read_pickle(sys.argv[1]); d['lat']=d.Genus.astype(str)+' '+d.Species.astype(str)
basis={r['lat']:ordnen({v for k,v in SPALTEN.items() if r[k]==1}) for _,r in d.drop_duplicates('lat').iterrows()}
eigen={}
for z in open(f'{HIER}/lebensraum.txt',encoding='utf8'):
    if z.strip() and z[0]!='#':
        k,n=z.strip().split(' ',1)
        for x in n.split(','): assert x.strip() not in eigen,x; eigen[x.strip()]=ordnen(k)
A=json.load(open(ZIEL,encoding='utf8')); namen={a['name'] for a in A}; assert not set(eigen)-namen,set(eigen)-namen
leer=[]
for a in A:
    r=eigen.get(a['name'])
    if r is None: r=next((basis[l] for l in [a['lat'],*[x.strip() for x in a.get('auch','').split(',')]] if l in basis),'')
    # Klippen an der Küste sind kein Gebirge
    if 'k' in r and 'g' in r and a['name'] not in eigen and a['gruppe'] in ('Möwen','Alkenvögel','Watvögel','Raubmöwen','Kormorane'): r=r.replace('g','')
    if r: a['raum']=r
    else: leer.append(a['name'])
json.dump(A,open(ZIEL,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
print(len(A),'Arten, ohne Lebensraum:',leer)
for c in 'wrfbdkgs': print(c,sum(c in a.get('raum','') for a in A))
