# Freigabe-Links prüfen: erstellen, als Gast öffnen, nichts ändern oder herunterladen können, beenden.
# Voraussetzung: pruefen/start.sh läuft und pruefen/seite.py hat Bilder hochgeladen (/tmp/zustand-test.json). Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import sys
U='http://localhost:8787';Z='/tmp/pruefung';F=[]
def ok(was,gut):
    print('ok  ' if gut else 'FEHLER',was); gut or F.append(was)
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(b_,h,handy=False,zustand=None):
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2,is_mobile=handy,has_touch=handy,storage_state=zustand,locale='de-DE',permissions=['clipboard-read','clipboard-write']);g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));return c,g
    s=lambda g,n:(g.wait_for_timeout(600),g.screenshot(path=f'{Z}/{n}.jpg',type='jpeg',quality=88))
    ruf=lambda g,weg,art='GET',d=None:g.evaluate("async([w,m,d])=>(await fetch(w,{method:m,body:d==null?undefined:JSON.stringify(d)})).status",[weg,art,d])
    c,g=seite(1440,900,False,'/tmp/zustand-test.json');g.goto(U);g.wait_for_selector('#k-menue');g.evaluate("fotoSichern({...FOTOS[0],wo:[50.98,11.03]});S.plakate=[{...pNeu(),titel:'GEHEIMPLAKAT',fotos:[FOTOS[0].id]}];Speicher.senden()");g.wait_for_timeout(500);ok('Besitzer sieht Koordinaten',g.evaluate("api('daten').then(d=>d.fotos.some(f=>f.wo))"));c.close()
    links={}
    for n,b_,h,m in [('pc',1440,900,False),('handy',390,844,True)]:
        c,g=seite(b_,h,m,'/tmp/zustand-test.json');g.goto(U+'/#link=falsch');g.wait_for_selector('#k-menue');ok(n+': Besitzer bleibt Besitzer, Adresse sauber',g.evaluate("besitzer()&&!location.hash.includes('link')"))
        g.click('#k-menue');g.click('#k-ansicht');g.click('text=Neuer Link');g.fill('#fenster input','Oma');s(g,n+'-link-neu');g.click('text=Erstellen');g.wait_for_selector('#fenster input[readonly]');s(g,n+'-link-fertig');links[n]=g.input_value('#fenster input')
        g.click('text=Kopieren');ok(n+': Kopieren',g.evaluate('navigator.clipboard.readText()')==links[n]);g.keyboard.press('Escape');g.wait_for_timeout(300)
        g.evaluate("document.querySelector('.links').scrollIntoView({block:'center'})");s(g,n+'-link-liste')
        ok(n+': passt in die Breite',g.evaluate("document.documentElement.scrollWidth<=innerWidth+1&&$('feld').scrollWidth<=$('feld').clientWidth+1"));c.close()
    gaeste={}
    for n,b_,h,m in [('pc',1440,900,False),('handy',390,844,True)]:
        c,g=seite(b_,h,m);gaeste[n]=(c,g);g.goto(links[n]);g.wait_for_selector('#wand .k img');g.wait_for_timeout(1200);ok(n+': Gast ohne Passwort drin',g.evaluate("!besitzer()&&FOTOS.length>0&&!location.hash.includes('link')"))
        ok(n+': Bilder laden',g.evaluate("[...document.querySelectorAll('#wand img')].slice(0,3).every(i=>i.complete&&i.naturalWidth>0)"));s(g,n+'-gast')
        ok(n+': keine Bearbeiten-Knöpfe',g.evaluate("!menueTeile().some(t=>t.querySelector('#k-edit,#k-plus'))&&getComputedStyle(document.querySelector('.nurmein')).display==='none'"))
        g.click('#wand .k .bild');g.wait_for_timeout(500);s(g,n+'-gast-gross')
        ok(n+': Bild groß geladen, Stift fehlt',g.evaluate("$('band').children[nr].firstChild.naturalWidth>0&&getComputedStyle($('aendern')).display==='none'"))
        ok(n+': Rechtsklick gesperrt',g.evaluate("['#wand .bild','#band figure','#band img'].every(q=>!document.querySelector(q).dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true})))"))
        g.click('#band',position={'x':b_//2,'y':h//2});g.wait_for_timeout(500);ok(n+': Antippen blendet Schrift aus',g.evaluate("$('schau').classList.contains('pur')"))
        g.evaluate('zu()')
    c,g=gaeste['pc'];ok('Gast bekommt keine Koordinaten',g.evaluate("api('daten').then(d=>d.fotos.length>0&&!d.fotos.some(f=>'wo' in f))"));fid=g.evaluate('FOTOS[0].id');adr=g.evaluate('bildG(FOTOS[0])')
    ok('Gast bekommt keine Plakate',g.evaluate("Promise.all(['daten','stand'].map(w=>fetch('/api/'+w).then(r=>r.text()))).then(l=>l.every(t=>t.includes('\"reihe\"')&&!t.includes('GEHEIMPLAKAT')&&!t.includes('\"plakate\"')))"))
    g.evaluate("geh('plakat')");g.wait_for_timeout(500);ok('Gast kommt nicht zu den Plakaten',g.evaluate("seite!=='plakat'&&$('plakat').hidden"));g.evaluate("location.hash='plakate'");g.wait_for_timeout(500);g.reload();g.wait_for_selector('#wand .k img');ok('Auch nicht über die Adresse',g.evaluate("seite!=='plakat'&&$('plakat').hidden"))
    # Ausgeblendete Fotos: weder Angaben noch Bilder, außer der Besitzer zeigt sie in „Echte Größe“
    cw,gw=seite(1440,900,False,'/tmp/zustand-test.json');gw.goto(U);gw.wait_for_selector('#k-menue');gw.wait_for_timeout(500)
    v=gw.evaluate("(()=>{const f=FOTOS.find(f=>ARTEN.every(a=>!tafelfotos(a).includes(f)))||FOTOS[0],t=FOTOS.find(x=>x!==f&&aufTafel(x.id));S.tafel.fotos[f.art]=S.tafel.fotos[f.art]||tafelfotos(ART[f.art]).map(x=>x.id).filter(i=>i!==f.id);S.weg=[f.id,...(t?[t.id]:[])];return Speicher.senden().then(()=>({f:f.id,b:[bildK(f),bildG(f)],t:t?.id,tb:t&&bildK(t)}))})()");gw.wait_for_timeout(500)
    laedt=lambda a:g.evaluate("a=>new Promise(r=>{const i=new Image();i.onload=()=>r(true);i.onerror=()=>r(false);i.src=a+'?'+Math.random()})",a);da=g.evaluate("api('daten').then(d=>d.fotos.map(f=>f.id))")
    ok('Ausgeblendetes Foto: Gast bekommt keine Angaben',v['f'] not in da and len(da)>0);ok('und kein Bild',not any(laedt(a) for a in v['b']));ok('Besitzer bekommt es weiter',gw.evaluate("i=>api('daten').then(d=>d.fotos.some(f=>f.id===i))",v['f']))
    ok('Auf der Tafel gezeigtes bleibt dort',bool(v['t']) and v['t'] in da and laedt(v['tb']));gw.evaluate("S.weg=[];Speicher.senden()");gw.wait_for_timeout(500);ok('Wieder eingeblendet ist es zurück',laedt(v['b'][0]));cw.close()
    ok('Strg+S gesperrt',g.evaluate("!document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'s',ctrlKey:true,bubbles:true,cancelable:true}))"))
    for w,a,d in [('/api/stand','PUT',{}),('/api/foto/'+fid,'PUT',{'id':fid,'art':'x'}),('/api/foto/'+fid,'DELETE',None),(f'/api/bild/{fid}/g1.jpg','PUT',{}),('/api/art/abc','PUT',{'id':'abc'}),('/api/links','GET',None),('/api/links','POST',{'name':'x','tage':0}),('/api/links/1','DELETE',None),('/api/zugang','GET',None),('/api/zugang','POST',{}),('/api/passwort','POST',{'passwort':'12345678'}),('/api/frei','POST',{})]: st=ruf(g,w,a,d);ok(f'Gast darf nicht: {a} {w.replace(fid,"ID")} ({st})',st==403)
    ok('Bild per Skript holen gesperrt',ruf(g,adr)==403)
    t=c.new_page();ok('Bildadresse direkt öffnen gesperrt',t.goto(U+adr).status==403);t.close()
    keks=[k for k in c.cookies() if k['name']=='__Host-vogel'][0]['value']
    gef=b.new_context();gef.add_cookies([{'name':'__Host-vogel','value':'b'+keks[1:],'url':'https://localhost','secure':True}]);
    ok('Gefälschter Besitzer-Keks gilt nicht',c.request.get(U+'/api/daten',headers={'cookie':'__Host-vogel=b'+keks[1:]}).status==401);gef.close()
    # Beenden trifft nur diesen einen Link
    cb,gb=seite(1440,900,False,'/tmp/zustand-test.json');gb.goto(U);gb.wait_for_selector('#k-menue');gb.click('#k-menue');gb.click('#k-ansicht');gb.wait_for_selector('.lz');ok('Besitzer darf Bild direkt öffnen',ruf(gb,adr)==200)
    nr=gb.evaluate("a=>Links.find(l=>linkAdresse(l)===a).nr",links['pc']);gb.evaluate("n=>linkFenster(Links.find(l=>l.nr===n))",nr);gb.click('text=Link beenden');gb.click('text=Wirklich beenden?');gb.wait_for_selector('#fenster',state='detached')
    ok('Beendeter Link: Gast ist draußen',ruf(g,'/api/daten')==401);ok('Anderer Link läuft weiter',ruf(gaeste['handy'][1],'/api/daten')==200)
    c2,g2=seite(390,844,True);g2.goto(links['pc']);g2.wait_for_selector('text=Dieser Link gilt nicht mehr.');ok('Beendeter Link öffnet nicht mehr',True);c2.close()
    for l in gb.evaluate("Links.map(l=>l.nr)"): ruf(gb,f'/api/links/{l}','DELETE')
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
