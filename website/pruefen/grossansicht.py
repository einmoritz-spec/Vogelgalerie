# Großansicht: „Zurück“ schließt nur das Foto, Zoom mit Fingern, Doppeltippen und Maus, Gäste bekommen nie das Original.
# Voraussetzung: pruefen/start.sh läuft und pruefen/seite.py hat Bilder hochgeladen (/tmp/zustand-test.json). Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
from PIL import Image
import os,sys
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut):
    print('ok  ' if gut else 'FEHLER',was); gut or F.append(was)
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(b_,h,handy=False,zustand='/tmp/zustand-test.json'):
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2,is_mobile=handy,has_touch=handy,storage_state=zustand,locale='de-DE');g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U);g.wait_for_selector('#wand .k img');g.wait_for_timeout(1000);return c,g
    s=lambda g,n:(g.wait_for_timeout(700),g.screenshot(path=f'{Z}/gross-{n}.jpg',type='jpeg',quality=88))
    zu="$('schau').hidden";auf='!'+zu
    def oeffne(g,i=0): g.evaluate("i=>document.querySelectorAll('#wand .k .bild')[i].click()",i);g.wait_for_timeout(500)
    def finger(c,g,von,bis,n=8,los=True):
        d=c.new_cdp_session(g);P=lambda l:[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(l)];d.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':P(von)})
        for k in range(1,n+1): d.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':P([(a+(e-a)*k/n,b_+(f-b_)*k/n) for (a,b_),(e,f) in zip(von,bis)])});g.wait_for_timeout(16)
        d.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});g.wait_for_timeout(700)
    # Ein Foto in Stufe „Original“ zum Prüfen
    c,g=seite(1440,900)
    if not g.evaluate("FOTOS.some(f=>f.d)"):
        os.makedirs('/tmp/testbilder3',exist_ok=True);Image.open('/tmp/testbilder/'+sorted(os.listdir('/tmp/testbilder'))[0]).convert('RGB').resize((5200,3575)).save('/tmp/testbilder3/original.jpg',quality=92)
        g.click('#k-menue');g.click('#k-plus');g.set_input_files('#dateien','/tmp/testbilder3/original.jpg')
        while not g.evaluate("Q.length&&Q.every(q=>q.status!=='liest')"): g.wait_for_timeout(200)
        g.evaluate("Q.forEach(q=>{q.art||=ARTEN[0].id;});S.qualitaet='voll';hochMalen()");g.click('#hoch footer .ja');g.wait_for_timeout(800)
        while g.evaluate('laufend'): g.wait_for_timeout(300)
        g.evaluate("delete S.qualitaet;Speicher.senden()");g.wait_for_timeout(500)
        g.reload();g.wait_for_timeout(1200)
    ok('Testfoto mit Original da',g.evaluate("FOTOS.some(f=>f.d&&f.g[0]==='o')"))
    # PC
    oeffne(g);ok('PC: offen',g.evaluate(auf));g.keyboard.press('Escape');g.wait_for_timeout(300);ok('Escape schließt, kein Schritt bleibt übrig',g.evaluate(zu+"&&!history.state?.schau"))
    oeffne(g);g.go_back();g.wait_for_timeout(500);ok('PC: Zurück schließt nur das Foto',g.evaluate(zu+"&&FOTOS.length>0"));g.go_forward();g.wait_for_timeout(400);ok('Vor öffnet es wieder',g.evaluate(auf));g.click('#zu');g.wait_for_timeout(300);ok('Kreuz schließt',g.evaluate(zu+"&&!history.state?.schau"))
    g.evaluate("zeigen(liste[0].id);zu();zeigen(liste[1].id)");g.wait_for_timeout(400);ok('Schnell zu und wieder auf',g.evaluate(auf+"&&nr===2&&!!history.state?.schau"));g.go_back();g.wait_for_timeout(500);ok('… und Zurück schließt',g.evaluate(zu))
    g.evaluate("zeigen(liste[0].id);zu(()=>geh('tafel'))");g.wait_for_timeout(500);ok('Schließen und Seite wechseln',g.evaluate("seite==='tafel'&&location.hash==='#echte-groesse'"));g.go_back();g.wait_for_timeout(400);ok('Zurück führt zu den Bildern',g.evaluate("seite==='bilder'"))
    oeffne(g);g.click('#aendern');g.wait_for_selector('#fenster');g.evaluate('history.back()');g.wait_for_timeout(400);ok('Zurück schließt erst das Fenster „Angaben“',g.evaluate("!$('fenster')&&"+auf));g.evaluate('history.back()');g.wait_for_timeout(400);ok('… dann das Foto',g.evaluate(zu))
    alt=g.evaluate("liste[0].geschichte||''");oeffne(g);g.click('#aendern');g.fill('#fenster textarea','Noch nicht gespeichert');g.evaluate('history.back()');g.wait_for_timeout(400);ok('Zurück wirft keinen ungespeicherten Text weg',g.evaluate("!!$('fenster')&&"+auf));g.click('text=Abbrechen');g.evaluate('history.back()');g.wait_for_timeout(400);ok('… und danach schließt es das Foto',g.evaluate(zu))
    g.evaluate("t=>fotoSichern({...liste[0],geschichte:t}).then(()=>neuzeichnen())",'Ein langer Text über das Bild. '*60);oeffne(g);g.click('text=Mehr');g.evaluate("zoomStufe(2)");g.wait_for_timeout(500);ok('Geschichte stört beim Zoomen nicht',g.evaluate("getComputedStyle(document.querySelector('.gfuss button')).pointerEvents==='none'&&document.elementFromPoint(300,850).closest('#band')!==null"));s(g,'pc-geschichte-zoom');g.keyboard.press('Escape');g.wait_for_timeout(300)
    # Angaben speichern lässt das Foto offen: Startbild, Bild der Wand, eigene Auswahl (Album), Filter passt nicht mehr
    def sichern(was,start,mehr=''):
        g.evaluate(start);g.wait_for_timeout(500);a=g.evaluate("[liste[nr].id,liste.map(f=>f.id).join()]");vor=g.evaluate('JSON.stringify(liste[nr])');g.click('#aendern');mehr and g.click(mehr);g.fill('#fenster textarea','Neu gespeichert '+was);g.click('#fenster .ja');g.wait_for_timeout(1000)
        ok(was+': nach dem Speichern noch offen, gleiches Foto, gleiche Reihe',g.evaluate(auf)and g.evaluate("[liste[nr]?.id,liste.map(f=>f.id).join()]")==a and g.evaluate("t=>liste[nr].geschichte===t&&$('schau').innerText.includes(t)",'Neu gespeichert '+was))
        if was=='Startbild': s(g,'pc-gespeichert')
        n,m=g.evaluate('[nr,liste.length]');g.keyboard.press('ArrowRight' if n<m-1 else 'ArrowLeft');g.wait_for_timeout(700);ok(was+': Blättern geht weiter',g.evaluate('nr')==(n+1 if n<m-1 else n-1));g.evaluate('zu()');g.wait_for_timeout(400);g.evaluate('f=>fotoSichern(JSON.parse(f)).then(()=>neuzeichnen())',vor);g.wait_for_timeout(300)
    ok('Startbild fehlt in der Wand',g.evaluate("buehneDa()&&!liste.includes(buehneFotos()[0])"))
    sichern('Startbild',"zeigen(buehneFotos()[0].id)");sichern('Wand',"zeigen(liste[1].id)");sichern('Auswahl',"zeigen(FOTOS[2].id,[FOTOS[0],FOTOS[2],FOTOS[1]])")
    j=g.evaluate("(()=>{const l=FOTOS.filter(f=>f.art==='coenagrion');return JSON.stringify(l)})()");g.evaluate("async j=>{for(const f of JSON.parse(j))await fotoSichern({...f,jung:1});wahl.kat.add('_jung');neuzeichnen()}",j);ok('Filter zeigt zwei',g.evaluate('liste.length')==2)
    sichern('Filter',"zeigen(liste[0].id)",'#fenster .jfeld .chip');g.evaluate("async j=>{for(const f of JSON.parse(j))await fotoSichern(f);leeren();neuzeichnen()}",j)
    g.evaluate("leeren();neuzeichnen();zeigen(liste[0].id)");g.wait_for_timeout(400);i=g.evaluate("liste[nr].id");n=g.evaluate("liste[nr+1].id");g.evaluate("(()=>{window._weg=FOTOS;const i=liste[nr].id;FOTOS=FOTOS.filter(f=>f.id!==i);datenSetzen({});neuzeichnen()})()");g.wait_for_timeout(400);ok('Anderswo gelöscht: weiter mit dem nächsten',g.evaluate(auf+"&&liste[nr].id")==n);g.evaluate("FOTOS=_weg;datenSetzen({});zu();neuzeichnen()");g.wait_for_timeout(400)
    ch=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,storage_state='/tmp/zustand-test.json');h=ch.new_page();h.goto(U);h.wait_for_selector('#wand .k img');h.wait_for_timeout(800);h.evaluate("zeigen(FOTOS.find(f=>f.geschichte).id)");h.wait_for_timeout(500);h.touchscreen.tap(*h.evaluate("(()=>{const r=document.querySelector('.gfuss button').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()"));h.wait_for_timeout(300);r=h.evaluate("(()=>{const r=document.querySelector('.gesch p').getBoundingClientRect();return [r.x+100,r.y+r.height/2]})()");finger(ch,h,[(r[0],r[1])],[(r[0],r[1]-150)]);ok('Lange Geschichte lässt sich mit dem Finger rollen',h.evaluate("document.querySelector('.gesch p').scrollTop>50"));ch.close()
    g.evaluate("t=>fotoSichern({...liste[0],geschichte:t}).then(()=>neuzeichnen())",alt)
    oeffne(g);g.reload();g.wait_for_timeout(1200);ok('Neu laden: Foto bleibt offen',g.evaluate(auf+"&&!!history.state?.schau"));g.keyboard.press('Escape');g.wait_for_timeout(300);ok('… und schließt ohne leeren Schritt',g.evaluate(zu+"&&!history.state?.schau"))
    oeffne(g);g.mouse.dblclick(700,380);g.wait_for_timeout(600);ok('PC: Doppelklick vergrößert',g.evaluate("Zoom.k===2.5&&!$('schau').classList.contains('pur')"));s(g,'pc-zoom');x=g.evaluate('Zoom.x');g.mouse.move(700,400);g.mouse.down();g.mouse.move(560,400,steps=5);g.mouse.up();g.wait_for_timeout(400);ok('Ziehen schiebt',abs(g.evaluate('Zoom.x')-x+140)<2 and g.evaluate('Zoom.k')==2.5)
    g.mouse.dblclick(700,380);g.wait_for_timeout(500);ok('Doppelklick zurück',g.evaluate("Zoom.k===1&&!$('schau').classList.contains('nah')"));g.mouse.move(400,300);g.mouse.wheel(0,-300);g.wait_for_timeout(300);ok('Mausrad vergrößert',g.evaluate('Zoom.k>1.1'));g.keyboard.press('ArrowRight');g.wait_for_timeout(900);ok('Weiterblättern setzt zurück',g.evaluate("nr===2&&Zoom.k===1&&[...document.querySelectorAll('#band img')].every(i=>!i.style.transform)"))
    g.keyboard.press('+');g.wait_for_timeout(300);ok('Taste + vergrößert',g.evaluate('Zoom.k===1.5'));g.keyboard.press('Escape');g.wait_for_timeout(300);ok('Escape schließt auch vergrößert',g.evaluate(zu+'&&Zoom.k===1'));s(g,'pc-danach');code=g.evaluate("api('zugang').then(z=>z.code)");c.close()
    # Handy als Gast
    c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=3,is_mobile=True,has_touch=True,locale='de-DE');g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));geholt=[];g.on('request',lambda r:'/bild/' in r.url and geholt.append(r.url));g.goto(U);g.evaluate("code=>fetch('/api/anmelden',{method:'POST',body:JSON.stringify({code})})",code);g.goto(U);g.wait_for_selector('#wand .k img');g.wait_for_timeout(1000)
    g.evaluate('scrollTo(0,300)');y=g.evaluate('scrollY');g.touchscreen.tap(195,400);g.wait_for_timeout(600);ok('Handy: Antippen öffnet',g.evaluate(auf+'&&!besitzer()'));s(g,'handy');g.go_back();g.wait_for_timeout(400);ok('Handy: Zurück schließt nur das Foto, Stelle bleibt',g.evaluate(zu+"&&document.body.classList.contains('bereit')") and abs(g.evaluate('scrollY')-y)<2)
    g.evaluate("zeigen(FOTOS.find(f=>f.d).id)");g.wait_for_timeout(1200);n=g.evaluate('nr')
    finger(c,g,[(170,400),(220,440)],[(80,320),(310,520)]);k=g.evaluate('Zoom.k');ok(f'Zwei Finger vergrößern ({k:.1f}fach)',k>2.5);g.wait_for_timeout(1500);ok('Schärfere Fassung geladen',g.evaluate("$('band').children[nr].firstChild.currentSrc.includes('/d')"));s(g,'handy-zoom')
    v=g.evaluate('({...Zoom})');finger(c,g,[(200,400)],[(120,400)]);w=g.evaluate('({...Zoom})');ok('Ein Finger schiebt, ohne zu blättern',w['x']<v['x']-40 and g.evaluate('nr')==n and w['k']==v['k'])
    finger(c,g,[(300,400)],[(20,400)]);finger(c,g,[(300,400)],[(20,400)]);finger(c,g,[(300,400)],[(20,400)]);ok('Bleibt am Bildrand stehen',g.evaluate("(()=>{const m=zoomMasse();return Math.abs(m.cx+Zoom.x+m.w*Zoom.k/2-m.B)<1})()"));s(g,'handy-rand')
    finger(c,g,[(60,300),(330,540)],[(180,400),(210,430)]);ok('Zusammenziehen führt zurück',g.evaluate("Zoom.k===1&&!$('schau').classList.contains('nah')"))
    def doppelt(): g.touchscreen.tap(195,380);g.wait_for_timeout(60);g.touchscreen.tap(197,382);g.wait_for_timeout(700)
    doppelt();ok('Doppeltippen vergrößert',g.evaluate("Zoom.k===2.5&&!$('schau').classList.contains('pur')"));doppelt();ok('Doppeltippen zurück',g.evaluate('Zoom.k===1'));g.touchscreen.tap(195,380);g.wait_for_timeout(500);ok('Einmal tippen blendet Schrift aus',g.evaluate("$('schau').classList.contains('pur')"))
    m=g.evaluate('liste.length');z=-1 if n==m-1 else 1;finger(c,g,[(195+z*130,400)],[(195-z*130,400)]);g.wait_for_timeout(700);ok('Wischen blättert weiter',g.evaluate('nr')==n+z)
    doppelt();g.go_back();g.wait_for_timeout(400);ok('Zurück schließt auch vergrößert',g.evaluate(zu+"&&document.documentElement.style.overflow===''"))
    ok(f'Gast hat nie ein Original angefragt ({len(geholt)} Bilder)',len(geholt)>0 and not any(u.split('/')[-1][0]=='o' for u in geholt))
    ok('Und bekäme auch keins',g.evaluate("(()=>new Promise(r=>{const f=FOTOS.find(f=>f.d),i=new Image();i.onload=()=>r(false);i.onerror=()=>r(true);i.src=bildG(f)}))()"))
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
