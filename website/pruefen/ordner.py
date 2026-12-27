# Artname nur einmal je Galerie, Ort und Tag in der Großansicht öffnen alle Bilder von dort.
# Voraussetzung: pruefen/start.sh läuft und pruefen/seite.py hat Bilder hochgeladen (/tmp/zustand-test.json). Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import sys
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut):
    print('ok  ' if gut else 'FEHLER',was); gut or F.append(was)
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(b_,h,handy=False,zustand='/tmp/zustand-test.json'):
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2,is_mobile=handy,has_touch=handy,storage_state=zustand,locale='de-DE');g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U)
        if zustand: g.wait_for_selector('#wand .k img');g.wait_for_timeout(1000)
        return c,g
    s=lambda g,n:(g.wait_for_timeout(900),g.screenshot(path=f'{Z}/ordner-{n}.jpg',type='jpeg',quality=88))
    namen="[...document.querySelectorAll('#wand .k:not(.weg) .ut b, #wand .k:not(.weg) .ut i')].filter(e=>e.offsetParent).length";zeig="[...document.querySelectorAll('#wand .k:not(.weg)')].length"
    c,g=seite(1440,900)
    # Drei Fotos einer Art und eines einer anderen am selben Tag, eins der Art an einem anderen Tag
    g.evaluate("""(async()=>{S.thema='dunkel';S.ut={...GRUND.ut};S.buehne={...kopie(GRUND.buehne),an:false};S.gruppe='';S.layout='mosaik';Speicher.senden();const A=ARTEN[0].id,B=ARTEN[1].id,l=FOTOS.slice(0,5);for(const [i,f] of l.entries()) await fotoSichern({...f,art:i===3?B:A,ort:i===4?'Erfurt':'Teich am Wald',jahr:2025,monat:5,tag:i===4?2:31});for(const f of FOTOS.slice(5)) await fotoSichern({...f,ort:'Texel',jahr:2024,monat:8,tag:3});})()""");g.wait_for_timeout(1200);g.reload();g.wait_for_timeout(1500)
    a,a2=g.evaluate("[FOTOS.find(f=>f.ort==='Teich am Wald').art,ART[FOTOS.find(f=>f.ort==='Teich am Wald').art].name]")
    ok('Gemischt: Name an jedem Bild, keine Überschrift',g.evaluate(f"{namen}>=FOTOS.length&&$('titel').hidden"));s(g,'pc-gemischt')
    alle=g.evaluate(zeig)
    g.evaluate("a=>{leeren();wahl.art.add(a);neuzeichnen()}",a);ok('Eine Art: Name nur in der Überschrift',g.evaluate(namen)==0 and g.inner_text('#titel h1')==a2);ok('Kein leerer Schatten im Bild',g.evaluate("[...document.querySelectorAll('#wand .k:not(.weg) .drauf')].every(d=>d.hidden)"));s(g,'pc-eine-art')
    g.evaluate("S.ut.ort=S.ut.datum=true;neuzeichnen()");ok('Ort und Datum bleiben am Bild',g.evaluate(namen)==0 and g.locator('#wand .k:not(.weg) .ut2').count()>=4);s(g,'pc-eine-art-ort')
    g.evaluate("S.ut.lage='unter';neuzeichnen()");s(g,'pc-eine-art-unter');g.evaluate("S.ut={...GRUND.ut,lage:'unter'};neuzeichnen()");ok('Ohne Text kein leerer Streifen unter dem Bild',g.evaluate('Lage.R.ut')==0)
    g.evaluate("S.ut={...GRUND.ut};leeren();S.gruppe='art';neuzeichnen()");ok('Nach Art gruppiert: Name nur über der Gruppe',g.evaluate(namen)==0 and g.locator('.gk').count()>1 and g.locator('.gk i').count()>0);s(g,'pc-gruppiert')
    g.evaluate("a=>{wahl.art.add(a);neuzeichnen()}",a);ok('Gruppiert und eine Art: nicht doppelt',g.locator('.gk').count()==0 and g.locator('#titel h1').count()==1);g.evaluate("S.gruppe='';leeren();neuzeichnen()")
    # Vom Foto zu Ort und Tag
    foto="zeigen(FOTOS.find(f=>f.ort==='Teich am Wald').id)"
    g.evaluate(foto);s(g,'pc-gross');ok('Ort und Tag stehen am Foto',g.inner_text('.ortz')=='Teich am Wald, 31. Mai 2025');g.click('.ortz');g.wait_for_timeout(500)
    ok('Klick öffnet genau die vier Bilder von dort',g.evaluate("$('schau').hidden&&liste.length===4&&liste.every(f=>f.ort==='Teich am Wald'&&f.tag===31)"));ok('Überschrift nennt Ort und Tag',g.inner_text('#titel h1')=='Teich am Wald' and g.inner_text('#titel p')=='31. Mai 2025');ok('Mehrere Arten: Namen an den Bildern',g.evaluate(namen)>=4);s(g,'pc-ort')
    g.evaluate('zeigen(liste[1].id)');g.wait_for_timeout(300);ok('Schon dort: kein Link mehr',g.locator('.ortz').count()==0);g.go_back();g.wait_for_timeout(300);ok('Zurück schließt das Foto, Ort bleibt',g.evaluate("$('schau').hidden&&liste.length===4"));g.go_back();g.wait_for_timeout(400);ok('Zurück führt zu allen Bildern',g.evaluate("liste.length===FOTOS.length&&$('titel').hidden"));g.go_forward();g.wait_for_timeout(400);ok('Vor öffnet den Ort wieder',g.evaluate("liste.length===4"))
    g.evaluate("geh('tafel')");g.wait_for_timeout(500);ok('Seitenwechsel aus dem Ort geht',g.evaluate("seite==='tafel'"));g.go_back();g.wait_for_timeout(500);ok('Zurück steht wieder der Ort da',g.evaluate("seite==='bilder'&&liste.length===4"));g.go_back();g.wait_for_timeout(400);ok('… und davor alle Bilder',g.evaluate("liste.length===FOTOS.length"))
    g.evaluate("a=>{wahl.art.add(a);neuzeichnen()}",a);g.evaluate(foto);g.wait_for_timeout(300);g.click('.ortz');g.wait_for_timeout(500);ok('Auch aus einer Galerie mit einer Art: alle Arten von dort',g.evaluate("liste.length===4&&new Set(liste.map(f=>f.art)).size===2"));g.go_back();g.wait_for_timeout(400);ok('Zurück zur Art',g.evaluate("wahl.art.size===1&&!wahl.ort.size")and g.inner_text('#titel h1')==a2);g.evaluate("leeren();neuzeichnen();Speicher.senden()");g.wait_for_timeout(500)
    g.evaluate("document.documentElement.dataset.thema;S.thema='hell';neuzeichnen()");g.evaluate(foto);s(g,'pc-gross-hell');g.keyboard.press('Escape');g.evaluate("S.thema='dunkel';neuzeichnen()")
    # Zusammen mit der Seite je Art
    g.evaluate(foto);g.wait_for_timeout(300);g.click('.ortz');g.wait_for_timeout(500);g.evaluate('zeigen(liste[0].id)');g.wait_for_timeout(300);g.click('#text b button');g.wait_for_timeout(600);ok('Vom Ort zur Artseite',g.evaluate("seite==='art'"));g.go_back();g.wait_for_timeout(600);ok('Zurück zum Ort',g.evaluate("seite==='bilder'&&liste.length===4"));g.go_back();g.wait_for_timeout(500);ok('Zurück zu allen',g.evaluate("liste.length===FOTOS.length"))
    g.evaluate("a=>artAuf(a)",a);g.wait_for_timeout(600);g.evaluate(foto);g.wait_for_timeout(300);g.click('.ortz');g.wait_for_timeout(600);ok('Von der Artseite zum Ort',g.evaluate("seite==='bilder'&&liste.length===4&&$('artseite').hidden"));g.go_back();g.wait_for_timeout(700);ok('Zurück zur Artseite, ohne Filter',g.evaluate("seite==='art'&&!gefiltert()"));g.evaluate("geh('bilder')");g.wait_for_timeout(500);ok('Danach alle Bilder',g.evaluate("liste.length===FOTOS.length"))
    # Handy
    ch,h=seite(390,844,True);h.evaluate("a=>{wahl.art.add(a);neuzeichnen()}",a);s(h,'handy-eine-art');h.evaluate(foto);s(h,'handy-gross');h.tap('.ortz');h.wait_for_timeout(600);ok('Handy: Tippen öffnet den Ort',h.evaluate("$('schau').hidden&&liste.length===4&&document.documentElement.scrollWidth<=innerWidth+1"));s(h,'handy-ort')
    # Gast mit Link nur für zwei Fotos vom selben Tag, die beiden anderen bleiben verborgen
    l=g.evaluate("async()=>{const f=FOTOS.filter(f=>f.ort==='Teich am Wald').slice(0,2).map(f=>f.id),l=await jpost('links',{name:'Prüfung',tage:7,auswahl:{f}});return {f,nr:l.nr,adresse:linkAdresse(l)}}")
    cq,q=seite(390,844,True,None);q.goto(l['adresse']);q.wait_for_selector('#wand .k img');q.wait_for_timeout(1000);q.evaluate("zeigen(liste[0].id)");q.wait_for_timeout(300);q.tap('.ortz');q.wait_for_timeout(500)
    ok('Gast mit Auswahl sieht auch über den Ort nur seine Bilder',q.evaluate("f=>!besitzer()&&FOTOS.length===2&&liste.length===2&&liste.every(x=>f.includes(x.id))",l['f']));g.evaluate("nr=>api('links/'+nr,{method:'DELETE'})",l['nr'])
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
