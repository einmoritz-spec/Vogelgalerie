# Alben: anlegen, bearbeiten, Titelbild, Zurück, löschen, zwei Geräte, was Gäste sehen und was nicht.
# Voraussetzung: pruefen/start.sh läuft, seite.py und buehne.py haben Bilder hochgeladen (/tmp/zustand-test.json). Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import sys
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut):
    print('ok  ' if gut else 'FEHLER',was); gut or F.append(was)
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(b_,h,handy=False,zustand='/tmp/zustand-test.json',weg=''):
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2,is_mobile=handy,has_touch=handy,storage_state=zustand,locale='de-DE');g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U+weg);g.wait_for_timeout(1500);return c,g
    s=lambda g,n:(g.wait_for_timeout(700),g.screenshot(path=f'{Z}/alben-{n}.jpg',type='jpeg',quality=88))
    breit=lambda g:g.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    def ruhe(g):
        for _ in range(60):
            if not g.evaluate('Speicher.offen()'): return
            g.wait_for_timeout(200)
        F.append('Speichern hängt')
    c,g=seite(1440,900)
    g.evaluate("""(async()=>{leeren();klasse='';Echt.alben=[];Echt.weg=[];Echt.gast=kopie(GRUND.gast);S.start=kopie(GRUND.start);S.buehne.an=false;Speicher.merken();const l=[...FOTOS];for(const [i,f] of l.entries()) await fotoSichern({...f,...(i<7?{ort:'Texel',jahr:2025,monat:9,tag:12+i}:{ort:'Erfurt',jahr:2024,monat:5,tag:3})})})()""");g.wait_for_timeout(1500);ruhe(g);g.reload();g.wait_for_timeout(1500)
    n=g.evaluate('FOTOS.length');ok('Genug Testbilder',n>=10);ok('Ohne Alben ist die Startseite wie vorher',g.evaluate("$('albreihe').hidden"))
    # Anlegen über das Menü
    g.click('#k-menue');g.click('#m-alben');g.wait_for_timeout(400);ok('Leere Übersicht',g.evaluate("location.hash==='#alben'")and g.is_visible('.albleer'));g.click('text=Neues Album');g.wait_for_timeout(300);g.keyboard.press('Escape');g.wait_for_timeout(300);ok('Leer geschlossen: kein Album',g.evaluate('Echt.alben.length')==0)
    g.click('text=Neues Album');g.click('#albfenster .hgr >> nth=0');g.wait_for_timeout(200);ok('Ganze Zeit auf einmal gewählt',g.evaluate('Echt.alben[0].fotos.length')==7);ok('Titel wird vorgeschlagen',g.get_attribute('#albfenster .fe input','placeholder')=='Texel, September 2025')
    g.fill('#albfenster textarea','Eine Woche auf der Insel.\nMorgens in den Dünen, abends am Watt.');g.click('#albfenster .mini >> nth=2');bild=g.evaluate('Echt.alben[0].bild');ok('Titelbild gewählt',bool(bild));s(g,'pc-fenster')
    g.fill('#albfenster .albwerk input','erfurt');ok('Suche',g.locator('#albfenster .hk').count()==n-7);g.click('#albfenster .hk >> nth=0');g.fill('#albfenster .albwerk input','');g.click('#albfenster .chip');ok('Nur gewählte',g.locator('#albfenster .hk').count()==8);g.click('#albfenster .hk >> nth=7');g.click('#albfenster .chip')
    k=g.locator('#albfenster .hk');a_,b_=k.nth(0).bounding_box(),k.nth(2).bounding_box();g.mouse.move(a_['x']+40,a_['y']+40);g.mouse.down();g.mouse.move(b_['x']+40,b_['y']+40,steps=6);g.mouse.up();ok('Darüberziehen wählt ab',g.evaluate('Echt.alben[0].fotos.length')==4);g.mouse.move(a_['x']+40,a_['y']+40);g.mouse.down();g.mouse.move(b_['x']+40,b_['y']+40,steps=6);g.mouse.up();ok('… und wieder an',g.evaluate('Echt.alben[0].fotos.length')==7)
    g.evaluate('b=>{Echt.alben[0].bild=b}',bild);g.click('#albfenster footer .ja');g.wait_for_timeout(700);ok('Album offen, Titel übernommen',g.inner_text('#albseite h1')=='Texel, September 2025' and g.evaluate("location.hash.startsWith('#album-')"));ok('Zeit und Anzahl',g.inner_text('.albwann')=='12. bis 18. September 2025, 7 Bilder');s(g,'pc-album');g.evaluate('scrollTo(0,700)');s(g,'pc-album-unten')
    ok('Der Reise nach geordnet',g.evaluate("liste.map(f=>f.tag).join()")=='12,13,14,15,16,17,18');ruhe(g);aid=g.evaluate('Echt.alben[0].id')
    # Großansicht und Verlauf
    g.click('.albk .bild >> nth=1');g.wait_for_timeout(400);ok('Großansicht blättert im Album',g.evaluate("!$('schau').hidden&&liste.length===7&&nr===1"));y=g.evaluate('scrollY');g.go_back();g.wait_for_timeout(400);ok('Zurück schließt nur das Foto',g.evaluate("$('schau').hidden&&seite==='alben'&&liste.length===7")and abs(g.evaluate('scrollY')-y)<3)
    g.click('.albk .bild >> nth=0');g.wait_for_timeout(300);g.click('#text b button');g.wait_for_timeout(500);ok('Weiter zur Art',g.evaluate("seite==='art'&&$('albseite').hidden"));g.go_back();g.wait_for_timeout(500);ok('… und zurück ins Album',g.evaluate("seite==='alben'&&liste.length===7"))
    g.click('.albk .bild >> nth=0');g.wait_for_timeout(300);g.click('.ortz');g.wait_for_timeout(500);ok('Ort und Tag aus dem Album',g.evaluate("seite==='bilder'&&liste.length===1"));g.go_back();g.wait_for_timeout(600);ok('… und zurück',g.evaluate("seite==='alben'&&!gefiltert()&&liste.length===7"))
    g.click('.albk .bild >> nth=2');g.wait_for_timeout(500);g.reload();g.wait_for_timeout(1800);ok('Neu geladen mit offenem Foto: Album darunter',g.evaluate("!$('schau').hidden&&seite==='alben'&&liste.length===7"));g.keyboard.press('Escape');g.wait_for_timeout(500);ok('… Schließen führt ins Album',g.evaluate("$('schau').hidden&&seite==='alben'&&!!Album.id&&location.hash.startsWith('#album-')"))
    g.click('#k-menue');g.wait_for_timeout(200);ok('Menü im Album ohne Filter',g.locator('#m-art').count()==0 and g.locator('#m-alben').count()==1);g.click('#k-edit');g.wait_for_timeout(400);ok('Anordnen führt zur Wand',g.evaluate("seite==='bilder'&&bearbeiten&&$('albreihe').hidden"));g.evaluate('umschalten(false)');g.go_back();g.wait_for_timeout(600)
    g.reload();g.wait_for_timeout(1500);ok('Adresse führt direkt ins Album',g.inner_text('#albseite h1')=='Texel, September 2025');g.click('.albzurueck');g.wait_for_timeout(400);ok('Zurück zur Übersicht',g.evaluate("seite==='alben'&&!Album.id"))
    # Zweites und privates Album
    g.evaluate("""()=>{const l=FOTOS.filter(f=>f.ort==='Erfurt').map(f=>f.id);Echt.alben.push({id:'aerfurt',titel:'Frühling in Erfurt',text:'',bild:'',fotos:l,privat:false},{id:'ageheim',titel:'Überraschung',text:'geheimer Text',bild:'',fotos:l.slice(0,2),privat:true});Speicher.merken();neuzeichnen(true)}""");s(g,'pc-uebersicht');ok('Neueste Reise zuerst',g.locator('.albgitter .albname').all_inner_texts()[0].startswith('Texel'))
    g.click('#heim');g.wait_for_timeout(500);ok('Reihe auf der Startseite',g.locator('#albreihe .albkarte').count()==3);s(g,'pc-start');g.evaluate("wahl.ort.add('Texel');neuzeichnen()");ok('Gefiltert ohne Reihe',g.evaluate("$('albreihe').hidden"));g.evaluate('leeren();neuzeichnen()')
    g.evaluate('scrollTo(0,90)');g.click('#albreihe .albkarte >> nth=1');g.wait_for_timeout(500);y=g.evaluate('Album.von.y');g.click('.albzurueck');g.wait_for_timeout(500);ok('Zurück an dieselbe Stelle',y>20 and g.evaluate("seite==='bilder'&&scrollY")==y);ruhe(g)
    for t in ['hell','schwarz']: g.evaluate("t=>{S.thema=t;neuzeichnen()}",t);g.evaluate("albumAuf(Echt.alben[0].id)");s(g,'pc-album-'+t);g.evaluate("albumFenster(Echt.alben[0].id)");s(g,'pc-fenster-'+t);g.keyboard.press('Escape');g.evaluate("geh('bilder')")
    g.evaluate("S.thema='dunkel';Speicher.merken();neuzeichnen()");ruhe(g)
    # Papierkorb: das Foto verschwindet und kommt ins Album zurück
    f=g.evaluate("albumFotos(Echt.alben[0])[0].id");g.evaluate("async f=>{await korbBewegen([f]);neuzeichnen(true)}",f);ok('Gelöschtes fehlt',g.evaluate('albumFotos(Echt.alben[0]).length')==6);g.evaluate("async f=>{await korbBewegen([f],true);neuzeichnen(true)}",f);ok('Zurückgeholtes ist wieder drin',g.evaluate('albumFotos(Echt.alben[0]).length')==7)
    # Gast: ein ausgeblendetes und ein abgewähltes Foto fehlen, das private Album ganz
    weg=g.evaluate("()=>{const l=albumFotos(Echt.alben[0]).map(f=>f.id);S.weg.push(l[1]);S.tafel.fotos=Object.fromEntries(ARTEN.map(a=>[a.id,[]]));Echt.alben[0].bild=l[1];Speicher.merken();return l[1]}");g.wait_for_timeout(900);ruhe(g)
    link=g.evaluate("async()=>{const l=await jpost('links',{name:'Prüfung',tage:7});return {nr:l.nr,adresse:linkAdresse(l)}}");cq,q=seite(1440,900,False,None,'');q.goto(link['adresse']);q.wait_for_selector('#wand .k img');q.wait_for_timeout(1200)
    roh=q.evaluate("async()=>(await api('daten')).stand");roh2=q.evaluate("async()=>JSON.stringify(await api('stand'))");ok('Gast: nur die zwei offenen Alben',len(roh['alben'])==2 and 'geheimer' not in roh2 and 'Überraschung' not in roh2 and 'privat' not in str(roh['alben']));ok('Gast: Ausgeblendetes auch nicht als Kennung im Album',weg not in str(roh['alben']))
    ok('Gast sieht die Reihe',q.locator('#albreihe .albkarte').count()==2);q.click('#albreihe .albkarte >> nth=0');q.wait_for_timeout(600);ok('Gast sieht das Album ohne Knöpfe',q.locator('.albk').count()==6 and q.locator('#albseite .tk').count()==0 and q.inner_text('.albtext').startswith('Eine Woche'));s(q,'gast-pc')
    q.evaluate("location.hash='#album-ageheim'");q.wait_for_timeout(500);ok('Private Adresse führt den Gast nirgends hin',q.evaluate("seite==='bilder'"));q.evaluate("albumFenster()");ok('Gast kann nichts anlegen',q.locator('#albfenster').count()==0)
    # Vorschau des Besitzers zeigt dasselbe wie der Gast
    g.evaluate("gastAuf()");g.wait_for_timeout(500);g.evaluate("schliess()");ok('Vorschau gleich Gast',g.evaluate("albenDa().map(x=>[x.a.id,x.fs.length])")==q.evaluate("albenDa().map(x=>[x.a.id,x.fs.length])"));g.evaluate("albumAuf(Echt.alben[0].id)");g.wait_for_timeout(300);ok('Vorschau ohne Knöpfe',g.locator('#albseite .tk').count()==0);s(g,'pc-vorschau');g.evaluate("gastEnde()");g.evaluate("Echt.gast=kopie(GRUND.gast);Speicher.merken()");ruhe(g)
    # Link für eine Auswahl: gar keine Alben
    al=g.evaluate("async()=>{const f=albumFotos(Echt.alben[0]).slice(0,2).map(f=>f.id),l=await jpost('links',{name:'Auswahl',tage:7,auswahl:{f}});return {nr:l.nr,adresse:linkAdresse(l)}}");cw,w=seite(390,844,True,None,'');w.goto(al['adresse']);w.wait_for_selector('#wand .k img');w.wait_for_timeout(1000)
    ok('Auswahl-Link erfährt nichts von Alben',w.evaluate("async()=>{const t=JSON.stringify(await api('daten'));return !t.includes('Eine Woche')&&!t.includes('alben')&&$('albreihe').hidden}"));w.evaluate("location.hash='#alben'");w.wait_for_timeout(400);ok('… auch nicht über die Adresse',w.evaluate("seite==='bilder'"))
    # Zwei Geräte ändern dasselbe Album: Bilder werden zusammengeführt
    g.evaluate("w=>{S.weg=S.weg.filter(i=>i!==w);Speicher.merken()}",weg);g.wait_for_timeout(900);ruhe(g);ch,h=seite(360,740,True);x1,x2=g.evaluate("FOTOS.filter(f=>f.ort==='Erfurt').slice(0,2).map(f=>f.id)")
    g.evaluate("x=>{Echt.alben[0].fotos.push(x);Speicher.merken()}",x1);g.wait_for_timeout(900);ruhe(g);h.evaluate("x=>{const a=Echt.alben[0];a.fotos.push(x);a.text='Vom Handy';Speicher.merken()}",x2);h.wait_for_timeout(1500);ruhe(h);ok('Zwei Geräte: beide Bilder und der Text bleiben, ohne Frage',h.evaluate("([x,y])=>{const a=Echt.alben[0];return a.fotos.includes(x)&&a.fotos.includes(y)&&a.text==='Vom Handy'&&!$('zwist')}",[x1,x2]))
    # Handy
    h.evaluate("()=>{const a=Echt.alben[0];a.fotos=a.fotos.filter(i=>FOTO[i].ort==='Texel');a.text='Eine Woche auf der Insel.\\nMorgens in den Dünen, abends am Watt.';Speicher.merken();neuzeichnen(true)}");ruhe(h);ok('Handy: Startseite passt',breit(h));s(h,'handy-start');h.tap('.alballe');h.wait_for_timeout(500);s(h,'handy-uebersicht');ok('Handy: Übersicht passt',breit(h))
    h.tap('.albgitter .albkarte >> nth=0');h.wait_for_timeout(500);s(h,'handy-album');ok('Handy: Album passt',breit(h));h.tap('#albseite .tk');h.wait_for_timeout(400);s(h,'handy-fenster');h.evaluate("document.querySelector('.albmitte').scrollTo(0,560)");s(h,'handy-fenster-bilder');ok('Handy: Fenster passt',h.evaluate("document.querySelector('.albmitte').scrollWidth<=innerWidth+1"));h.tap('#albfenster footer .ja');h.wait_for_timeout(400);ok('Handy: Fertig bleibt im Album',h.evaluate("!$('albfenster')&&!!Album.id"));ruhe(h)
    # Löschen mit Rückgängig
    h.tap('#albseite .tk');h.wait_for_timeout(300);h.evaluate("document.querySelector('.albweg').scrollIntoView({block:'center'})");h.tap('.albweg');h.wait_for_timeout(300);s(h,'handy-loeschen');h.tap('#fenster .rot');h.wait_for_timeout(500);ok('Gelöscht, zurück in der Übersicht, Bilder bleiben',h.evaluate("Echt.alben.length===2&&!Album.id&&seite==='alben'")and h.evaluate('FOTOS.length')==n);h.tap('.mrueck');h.wait_for_timeout(400);ok('Rückgängig',h.evaluate('Echt.alben.length')==3);ruhe(h)
    ct,t=seite(820,1100,True);s(t,'tablet-start');t.evaluate("albumAuf(Echt.alben[0].id)");s(t,'tablet-album');t.evaluate("albumFenster(Album.id)");s(t,'tablet-fenster');ok('Tablet passt',breit(t))
    # Aufräumen
    h.evaluate("async l=>{Echt.alben=[];S.tafel=kopie(GRUND.tafel);Speicher.merken();for(const n of l) await api('links/'+n,{method:'DELETE'})}",[link['nr'],al['nr']]);h.wait_for_timeout(900);ruhe(h)
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
