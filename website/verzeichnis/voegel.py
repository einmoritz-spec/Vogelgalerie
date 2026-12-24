import pandas as pd,csv,json,re
d=pd.read_pickle('eu.pkl');d['lat']=d.Genus.astype(str)+' '+d.Species.astype(str);d=d.drop_duplicates('lat')
lab=dict(l.strip().split('_',1) for l in open('bn24/birdnet_analyzer/labels/V2.4/BirdNET_GLOBAL_6K_V2.4_Labels_de.txt',encoding='utf8') if '_' in l)
av={r['Species1']:r for r in csv.DictReader(open('/tmp/avo/a.csv'))}
A=pd.read_pickle('av_avilist_2025_short.pkl');A=A[A.Taxon_rank=='species'].set_index('Scientific_name')
# alter Name -> (heutiger Name, deutsch), wo die Quellen auseinandergehen
H={k.strip():(l.strip(),n.strip()) for k,l,n in (z.split('|') for z in '''Accipiter brevipes|Accipiter brevipes|Kurzfangsperber
Aquila fasciata|Aquila fasciata|Habichtsadler
Aquila nipalenis|Aquila nipalensis|Steppenadler
Buteo rufinus|Buteo rufinus|Adlerbussard
Gypaetus barbatus|Gypaetus barbatus|Bartgeier
Neophron percnopterus|Neophron percnopterus|Schmutzgeier
Marmaronetta angustirostris|Marmaronetta angustirostris|Marmelente
Oxyura leucocephala|Oxyura leucocephala|Weißkopf-Ruderente
Polysticta stelleri|Polysticta stelleri|Scheckente
Tachymarptis melba|Tachymarptis melba|Alpensegler
Columba trocaz|Columba trocaz|Silberhalstaube
Spilopelia senegalensis|Spilopelia senegalensis|Palmtaube
Falco biarmicus|Falco biarmicus|Lannerfalke
Falco eleonorae|Falco eleonorae|Eleonorenfalke
Falco cherrug|Falco cherrug|Sakerfalke
Bonasa bonasia|Tetrastes bonasia|Haselhuhn
Lyrurus mlokosiewiczi|Lyrurus mlokosiewiczi|Kaukasusbirkhuhn
Syrmaticus reevesii|Syrmaticus reevesii|Königsfasan
Tetraogallus caspius|Tetraogallus caspius|Kaspikönigshuhn
Alle alle|Alle alle|Krabbentaucher
Glareola nordmanni|Glareola nordmanni|Schwarzflügel-Brachschwalbe
Eudromias morinellus|Eudromias morinellus|Mornellregenpfeifer
Charadrius asiaticus|Anarhynchus asiaticus|Wermutregenpfeifer
Vanellus gregarius|Vanellus gregarius|Steppenkiebitz
Larus armenicus|Larus armenicus|Armeniermöwe
Larus audouinii|Ichthyaetus audouinii|Korallenmöwe
Larus genei|Chroicocephalus genei|Dünnschnabelmöwe
Larus ichthyaetus|Ichthyaetus ichthyaetus|Fischmöwe
Larus melanocephalus|Ichthyaetus melanocephalus|Schwarzkopfmöwe
Larus ridibundus|Chroicocephalus ridibundus|Lachmöwe
Pagophila eburnea|Pagophila eburnea|Elfenbeinmöwe
Catharacta skua|Stercorarius skua|Skua
Turnix sylvatica|Turnix sylvaticus|Rostkehl-Laufhühnchen
Otis tarda|Otis tarda|Großtrappe
Alauda leucoptera|Alauda leucoptera|Weißflügellerche
Bucanetes mongolicus|Bucanetes mongolicus|Mongolengimpel
Pyrrhula murina|Pyrrhula murina|Azorengimpel
Cyanecula svecica|Luscinia svecica|Blaukehlchen
Oenanthe finschii|Oenanthe finschii|Felsensteinschmätzer
Oenanthe xanthoprymna|Oenanthe xanthoprymna|Rostbürzel-Steinschmätzer
Prunella atrogularis|Prunella atrogularis|Schwarzkehlbraunelle
Sylvia cantillans|Curruca cantillans|Weißbart-Grasmücke
Sylvia communis|Curruca communis|Dorngrasmücke
Sylvia conspicillata|Curruca conspicillata|Brillengrasmücke
Sylvia curruca|Curruca curruca|Klappergrasmücke
Sylvia hortensis|Curruca hortensis|Orpheusgrasmücke
Sylvia melanocephala|Curruca melanocephala|Samtkopf-Grasmücke
Sylvia mystacea|Curruca mystacea|Tamariskengrasmücke
Sylvia nisoria|Curruca nisoria|Sperbergrasmücke
Sylvia ruppelli|Curruca ruppeli|Maskengrasmücke
Sylvia sarda|Curruca sarda|Sardengrasmücke
Sylvia undata|Curruca undata|Provencegrasmücke
Pelecanus crispus|Pelecanus crispus|Krauskopfpelikan
Pelecanus onocrotalus|Pelecanus onocrotalus|Rosapelikan
Leiopicus medius|Dendrocoptes medius|Mittelspecht
Pelagodroma marina|Pelagodroma marina|Weißgesicht-Sturmschwalbe
Calonectris borealis|Calonectris borealis|Corysturmtaucher
Pterodroma feae|Pterodroma feae|Kapverdensturmvogel
Puffinus assimilis|Puffinus assimilis|Kleiner Sturmtaucher
Puffinus mauretanicus|Puffinus mauretanicus|Balearensturmtaucher
Puffinus yelkouan|Puffinus yelkouan|Mittelmeersturmtaucher
Microcarbo pygmaeus|Microcarbo pygmaeus|Zwergscharbe
Phalacrocorax aristotelis|Gulosus aristotelis|Krähenscharbe
Corvus monedula|Coloeus monedula|Dohle'''.splitlines())}
G={}
for g,f in {'Greifvögel und Falken':'Accipitridae Pandionidae Falconidae','Rohrsänger und Spötter':'Acrocephalidae','Schwanzmeisen':'Aegithalidae','Lerchen':'Alaudidae','Eisvögel':'Alcedinidae','Alkenvögel':'Alcidae','Segler':'Apodidae','Reiher':'Ardeidae','Seidenschwänze':'Bombycillidae','Watvögel':'Burhinidae Charadriidae Glareolidae Haematopodidae Recurvirostridae Scolopacidae','Ammern':'Calcariidae Emberizidae','Nachtschwalben':'Caprimulgidae','Baumläufer':'Certhiidae','Störche':'Ciconiidae','Wasseramseln':'Cinclidae','Zistensänger':'Cisticolidae','Tauben':'Columbidae','Racken':'Coraciidae','Rabenvögel':'Corvidae','Kuckucke':'Cuculidae','Prachtfinken':'Estrildidae','Finken':'Fringillidae','Seetaucher':'Gaviidae','Kraniche':'Gruidae','Schwalben':'Hirundinidae','Sturmvögel und Sturmschwalben':'Hydrobatidae Oceanitidae Procellariidae','Würger':'Laniidae','Möwen':'Laridae','Schwirle':'Locustellidae','Bienenfresser':'Meropidae','Stelzen und Pieper':'Motacillidae','Schnäpper und Schmätzer':'Muscicapidae','Hühnervögel':'Odontophoridae Phasianidae','Pirole':'Oriolidae','Trappen':'Otididae','Bartmeisen':'Panuridae','Meisen':'Paridae','Sperlinge':'Passeridae','Pelikane':'Pelecanidae','Tropikvögel':'Phaethontidae','Kormorane':'Phalacrocoracidae','Flamingos':'Phoenicopteridae','Laubsänger':'Phylloscopidae','Spechte':'Picidae','Lappentaucher':'Podicipedidae','Braunellen':'Prunellidae','Papageien':'Psittacidae','Flughühner':'Pteroclidae','Rallen':'Rallidae','Goldhähnchen':'Regulidae','Beutelmeisen':'Remizidae','Seidensänger':'Scotocercidae','Kleiber':'Sittadae','Raubmöwen':'Stercorariidae','Eulen':'Strigidae Tytonidae','Stare':'Sturnidae','Tölpel':'Sulidae','Grasmücken':'Sylviidae','Ibisse und Löffler':'Threskiornithidae','Zaunkönige':'Troglodytidae','Drosseln':'Turdidae','Laufhühnchen':'Turnicidae','Wiedehopfe':'Upupidae'}.items():
    for x in f.split(): G[x]=g
def gruppe(l,f):
    g=l.split()[0]
    if f=='Anatidae': return 'Schwäne' if g=='Cygnus' else 'Gänse' if g in('Anser','Branta') else 'Säger' if g in('Mergus','Mergellus','Lophodytes') else 'Halbgänse' if g in('Tadorna','Alopochen') else 'Enten'
    if f=='Laridae' and g in('Sterna','Sternula','Thalasseus','Chlidonias','Gelochelidon','Hydroprogne','Onychoprion'): return 'Seeschwalben'
    return G[f]
KURZ={'Vieillot':'Vieill.','Lichtenstein':'Licht.','Linnaeus':'L.','Pontoppidan':'Pont.','Temminck':'Temm.','Bechstein':'Bechst.','Gmelin':'Gm.','JF Gmelin':'Gm.','JF Naumann':'Naum.','CL Brehm':'Brehm'}
def autor(l):
    if l not in A.index: return ''
    a=A.loc[l,'Authority'];a=a if isinstance(a,str) else '';kl=a.startswith('(');n=' & '.join(KURZ.get(x.split(',')[0].strip(),x.split(',')[0].strip()) for x in a.strip('()').split(';'));return f'({n})' if kl and n else n
NABU={'graureiher':[84,102],'silbermoewe':[54,60],'turmfalke':[31,37],'dohle':[30,34],'buntspecht':[23,26],'star':[19,22],'wasseramsel':[17,20],'eisvogel':[17,19.5],'kohlmeise':[13.5,15],'bluthaenfling':[12,14],'blaumeise':[11.5,11.5],'girlitz':[11,12]}
def kennung(n): 
    n=n.lower()
    for a,b in ('ä','ae'),('ö','oe'),('ü','ue'),('ß','ss'),(' ','_'),('-','_'): n=n.replace(a,b)
    return re.sub('[^a-z_]','',n)
r1=lambda v:round(float(v),1)
ZUSATZ=[('Streifengans','Anser indicus',[68,78],'Gänse')]
L=[];ohne=[]
epi={}
for k in A.index: epi.setdefault(k.split()[1][:-2],[]).append(k)
E={k.split()[-1][:-2]:v for k,v in av.items()}
def ps(alt,neu,z):
    a=av.get(alt) or av.get(neu)
    if not a:
        c=[v for k,v in av.items() if k.split()[-1][:-2]==alt.split()[-1][:-2] and v['Family1'][:5]==z.Family[:5]];a=c[0] if len(c)==1 else None
    if a and all(a[k] not in('NA','') for k in('Wing.Length','Tail.Length','Beak.Length_Culmen','Tarsus.Length')): return [r1(float(a[k])/10) for k in('Wing.Length','Tail.Length','Beak.Length_Culmen','Tarsus.Length')],'A'
    v=[z.WingU_MEAN,z.TailU_MEAN,z.BillU_MEAN,z.TarsusU_MEAN]
    return ([r1(x/10) for x in v],'S') if all(x==x for x in v) else (None,'')
for z in d.itertuples():
    alt=z.lat;neu,de=H.get(alt,(alt,lab.get(alt)))
    if not de: ohne.append(alt);continue
    if neu not in A.index:
        c=[k for k in epi.get(neu.split()[1][:-2],[]) if A.loc[k,'Family'][:5]==z.Family[:5]]
        if len(c)==1: neu=c[0]
        else: ohne.append(('nicht in AviList',neu,c))
    t,q=ps(alt,neu,z)
    if z.LengthU_MEAN!=z.LengthU_MEAN: ohne.append(('keine Länge',de));continue
    id=kennung(de);o=dict(id=id,name=de,lat=neu,autor=autor(neu),laenge=NABU.get(id) or [r1(z.LengthU_MEAN)]*2,gruppe=gruppe(neu if z.Family in('Anatidae','Laridae') else alt,z.Family))
    if t: o['teile']=t
    if alt!=neu: o['_alt']=alt
    L.append(o)
    if alt=='Corvus corone': L.append({**o,'id':'nebelkraehe','name':'Nebelkrähe','lat':'Corvus cornix','autor':'L.'})
# Wintergäste, Durchzügler und Eingebürgerte, die nicht in Europa als Brutvögel geführt werden: Längen aus den NABU-Porträts (Chileflamingo: naturadb.de)
for de,lat,la,gr in [('Rothalsgans','Branta ruficollis',[54,60],'Gänse'),('Trauerschwan','Cygnus atratus',[110,120],'Schwäne'),('Steppenmöwe','Larus cachinnans',[55,60],'Möwen'),('Sichelstrandläufer','Calidris ferruginea',[19,21.5],'Watvögel'),('Spornpieper','Anthus richardi',[17,20],'Stelzen und Pieper'),('Alpenbirkenzeisig','Acanthis cabaret',[12,14],'Finken'),('Tundrasaatgans','Anser serrirostris',[66,84],'Gänse'),('Waldrapp','Geronticus eremita',[65,67],'Ibisse und Löffler'),('Chileflamingo','Phoenicopterus chilensis',[120,140],'Flamingos'),('Nandu','Rhea americana',[134,134],'Laufvögel')]+ZUSATZ:
    a=av.get(lat);o=dict(id=kennung(de),name=de,lat=lat,autor=autor(lat),laenge=la,gruppe=gr)
    if a and a['Wing.Length'] not in('NA',''): o['teile']=[r1(float(a[k])/10) for k in('Wing.Length','Tail.Length','Beak.Length_Culmen','Tarsus.Length')]
    L.append(o)
AEN={'afrikaschwarzkehlchen':('Schwarzkehlchen','Saxicola rubicola'),'brachvogel':('Großer Brachvogel',None),'nachtschwalbe':('Ziegenmelker',None),'taigabirkenzeisig':('Birkenzeisig',None),'schafstelze':('Wiesenschafstelze',None),'jagdfasan':('Fasan',None),'zitronenzeisig':('Zitronenzeisig','Carduelis citrinella')}
for a in L:
    if a['id'] in AEN:
        n,l=AEN[a['id']];a['name']=n
        if l: a['lat']=l;a['autor']=autor(l)
        a['id']=kennung(n)
AUCH={'Trauerschwan':'Schwarzschwan','Tundrasaatgans':'Saatgans','Waldsaatgans':'Saatgans','Stieglitz':'Distelfink','Gimpel':'Dompfaff','Amsel':'Schwarzdrossel','Teichhuhn':'Teichralle','Blässhuhn':'Blässralle, Bläßhuhn','Ziegenmelker':'Nachtschwalbe','Haussperling':'Spatz','Weißwangengans':'Nonnengans','Brandgans':'Brandente','Bluthänfling':'Hänfling','Graureiher':'Fischreiher','Rosaflamingo':'Flamingo','Fasan':'Jagdfasan','Großer Brachvogel':'Brachvogel','Wiesenschafstelze':'Schafstelze','Kleinsumpfhuhn':'Kleines Sumpfhuhn','Tafelente':'','Halsbandsittich':'Kleiner Alexandersittich','Zilpzalp':'Weidenlaubsänger','Zwergtaucher':'','Basstölpel':'','Mauersegler':'','Birkenzeisig':'Taigabirkenzeisig','Mittelmeermöwe':'Weißkopfmöwe','Sumpfmeise':'Nonnenmeise','Heckenbraunelle':'','Habicht':'','Truthuhn':'Pute'}
for a in L:
    x=[y for y in [AUCH.get(a['name'],''),a.pop('_alt','')] if y]
    if x: a['auch']=', '.join(x)
L.sort(key=lambda a:a['id']);assert len({a['id'] for a in L})==len(L),[a['id'] for a in L if sum(b['id']==a['id'] for b in L)>1]
for a in L:
    if isinstance(a.get('teile'),list): a['teile']=dict(zip(['fluegel','schwanz','schnabel','lauf'],a['teile']))
json.dump(L,open('arten.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(L),'ohne Teile',[a['name'] for a in L if 'teile' not in a]);print('Probleme',ohne);print('Autoren leer',[a['lat'] for a in L if not a['autor']])
import collections;print(collections.Counter(a['gruppe'] for a in L).most_common())
