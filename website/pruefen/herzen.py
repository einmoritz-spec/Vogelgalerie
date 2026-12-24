# Herzen prüfen: anfangs aus, einschalten, als Gast markieren und zurücknehmen, sonst nichts dürfen, Anzahl beim Besitzer.
# Voraussetzung: pruefen/start.sh läuft und pruefen/seite.py hat Bilder hochgeladen (/tmp/zustand-test.json). Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import sys
U='http://localhost:8787';Z='/tmp/pruefung';F=[]
def ok(was,gut):
    print('ok  ' if gut else 'FEHLER',was); gut or F.append(was)
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(b_,h,handy=False,zustand=None):
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2,is_mobile=handy,has_touch=handy,storage_state=zustand,locale='de-DE');g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));return c,g
    s=lambda g,n:(g.wait_for_timeout(600),g.screenshot(path=f'{Z}/{n}.jpg',type='jpeg',quality=88))
    ruf=lambda g,weg,art='GET',d=None:g.evaluate("async([w,m,d])=>(await fetch(w,{method:m,body:d==null?undefined:JSON.stringify(d)})).status",[weg,art,d])
    fertig=lambda g:(g.evaluate('Herz.kette'),g.wait_for_timeout(100))
    breit=lambda g:g.evaluate("document.documentElement.scrollWidth<=innerWidth+1&&$('feld').scrollWidth<=$('feld').clientWidth+1")
    cb,gb=seite(1440,900,False,'/tmp/zustand-test.json');gb.goto(U);gb.wait_for_selector('#wand .k img');gb.evaluate("jpost('herzen',{an:false})");l=gb.evaluate("jpost('links',{name:'Herzen',tage:1})");ids=gb.evaluate('FOTOS.map(f=>f.id)');adr=U+'/#link='+l['geheim']
    vorher=gb.evaluate("api('herzen').then(d=>d.zahl)");n0=lambda i:vorher.get(i,0)
    # Ausgeschaltet: Gäste sehen nichts und dürfen nichts
    c,g=seite(1440,900);g.goto(adr);g.wait_for_selector('#wand .k img');ok('Aus: Gast sieht keine Herzen',g.evaluate("!Herz.an&&!document.querySelector('.herzk')"));ok('Aus: Server lehnt ab',ruf(g,'/api/herz/'+ids[0],'PUT')==403)
    g.click('#wand .k .bild');ok('Aus: kein Knopf in der Großansicht',g.evaluate("!$('herz')"));ok('Gast darf nicht einschalten',ruf(g,'/api/herzen','POST',{'an':True})==403);c.close()
    # Einschalten über den Schalter
    gb.reload();gb.wait_for_selector('#wand .k img');gb.click('#k-menue');gb.click('#k-ansicht');gb.click('text=Gäste dürfen Herzen geben');gb.wait_for_selector('.schalt[aria-checked=true]:has-text("Herzen")');ok('Schalter an',gb.evaluate("api('herzen').then(d=>d.an)"))
    # PC-Gast: Herz auf der Kachel
    c,g=seite(1440,900);g.goto(adr);g.wait_for_selector('#wand .k img');k=g.locator('#wand .k:not(.weg)').first;fid=k.get_attribute('data-id');k.hover();s(g,'pc-herz-leer');k.locator('.herzk').click();fertig(g);ok('PC: Kachel hat Herz, Großansicht bleibt zu',g.evaluate("i=>Herz.da.has(i)&&$('schau').hidden",fid));g.mouse.move(5,5);s(g,'pc-herz-kachel')
    ok('PC: noch einmal PUT zählt nicht doppelt',ruf(g,'/api/herz/'+fid,'PUT')==200);z=lambda i:gb.evaluate("i=>api('herzen').then(d=>d.zahl[i]||0)",i);ok('Besitzer zählt 1 dazu',z(fid)==n0(fid)+1)
    k.locator('.bild').click();g.wait_for_selector('#herz');s(g,'pc-herz-gross');ok('PC: Großansicht zeigt eigenes Herz',g.get_attribute('#herz','aria-pressed')=='true')
    g.keyboard.press('ArrowRight');g.wait_for_timeout(700);ok('Nächstes Bild ohne Herz',g.get_attribute('#herz','aria-pressed')=='false');zw=g.evaluate('liste[nr].id')
    for _ in range(5): g.click('#herz')
    fertig(g);ok('Schnelles Tippen endet richtig',z(zw)==n0(zw)+1 and g.get_attribute('#herz','aria-pressed')=='true')
    g.click('#herz');fertig(g);ok('Herz zurücknehmen',z(zw)==n0(zw))
    g.reload();g.wait_for_selector('#wand .k img');ok('Nach dem Neuladen noch da',g.evaluate("i=>Herz.mein.size===1&&Herz.mein.has(i)",fid));ok('Gast bekommt keine Anzahlen',g.evaluate("api('herzen').then(d=>!('zahl' in d))"))
    ok('Unbekanntes Foto abgelehnt',ruf(g,'/api/herz/gibtesnicht','PUT')==404)
    for w,a,d in [('/api/stand','PUT',{}),('/api/foto/'+fid,'PUT',{'id':fid,'art':'x'}),('/api/foto/'+fid,'DELETE',None),('/api/links','GET',None),('/api/zugang','GET',None),('/api/herzen','POST',{'an':False})]: st=ruf(g,w,a,d);ok(f'Gast darf nicht: {a} {w.replace(fid,"ID")} ({st})',st==403)
    keks=[x for x in c.cookies() if x['name']=='__Host-herz'][0];ok('Keks nicht per Skript lesbar',keks['httpOnly'] and keks['secure'])
    # Handy-Gast: Herz in der Großansicht, zählt als zweite Person
    ch,h=seite(390,844,True);h.goto(adr);h.wait_for_selector('#wand .k img');h.locator(f'#wand .k[data-id="{fid}"] .bild').tap();h.wait_for_selector('#herz');s(h,'handy-herz-leer');h.tap('#herz');fertig(h);s(h,'handy-herz-gross');ok('Handy: zweites Gerät zählt dazu',z(fid)==n0(fid)+2)
    h.evaluate('zu()');s(h,'handy-herz-kachel');ok('Handy: passt in die Breite',breit(h));h.locator(f'#wand .k[data-id="{fid}"]').tap(position={'x':0+int(h.evaluate("i=>kacheln.get(i).clientWidth",fid))-14,'y':14});h.wait_for_timeout(300);ok('Handy: Tippen auf das kleine Herz öffnet das Bild',h.evaluate("!$('schau').hidden&&Herz.mein.size===1"));h.evaluate('zu()')
    # Besitzer: Übersicht, Anzahl, kein eigenes Herz
    ok('Besitzer gibt selbst keine Herzen',ruf(gb,'/api/herz/'+fid,'PUT')==403)
    for n,b_,hh,m in [('pc',1440,900,False),('handy',390,844,True)]:
        c2,x=seite(b_,hh,m,'/tmp/zustand-test.json');x.goto(U);x.wait_for_selector('#wand .k img');ok(n+': Besitzer hat keine Herz-Knöpfe auf der Wand',x.evaluate("!document.querySelector('.herzk')"));x.click('#k-menue');x.click('#k-ansicht');x.wait_for_selector('.herzz');x.evaluate("document.querySelector('.herzz').scrollIntoView({block:'center'})");s(x,n+'-herz-schalter');ok(n+': passt in die Breite',breit(x));x.click('.herzz');x.wait_for_selector('#fenster .kf');s(x,n+'-herz-liste')
        x.click('#fenster .kf');x.wait_for_selector('div#herz');s(x,n+'-herz-anzahl');ok(n+': beliebtestes zuerst, Anzahl stimmt',x.evaluate("$('herz').textContent==Math.max(...Object.values(Herz.zahl))"));c2.close()
    # Papierkorb: Herzen bleiben beim Zurückholen, im Papierkorb gibt es keine neuen
    ruf(gb,'/api/foto/'+fid,'DELETE');ok('Papierkorb: kein neues Herz',ruf(h,'/api/herz/'+fid,'PUT')==404);ruf(gb,'/api/papierkorb/'+fid,'POST');ok('Zurückgeholt: Herzen noch da',z(fid)==n0(fid)+2)
    # Ausschalten: Gast mit offener Seite bekommt eine Meldung, Herzen bleiben erhalten
    gb.evaluate("jpost('herzen',{an:false})");h.locator(f'#wand .k[data-id="{fid}"] .bild').tap();h.wait_for_selector('#herz');h.tap('#herz');fertig(h);ok('Ausgeschaltet: Knopf verschwindet, Meldung kommt',h.evaluate("!$('herz')&&!document.querySelector('.herzk')&&$('melde').textContent.includes('ausgeschaltet')"));ok('Ausgeschaltet: Herzen bleiben gespeichert',z(fid)==n0(fid)+2)
    gb.evaluate("jpost('herzen',{an:true})")
    for x in (g,h): x.evaluate("i=>api('herz/'+i,{method:'DELETE'})",fid)
    ok('Aufgeräumt',z(fid)==n0(fid));gb.evaluate("jpost('herzen',{an:false})");ruf(gb,f"/api/links/{l['nr']}",'DELETE')
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
