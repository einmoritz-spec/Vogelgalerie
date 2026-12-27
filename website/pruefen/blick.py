# „Echte Größe“: Zeichnung und Originalfoto, Hervorheben beim Darüberfahren (nach seite.py). Bilder in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import sys
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(n,x):
    print('ok  ' if x else 'FEHLT',n);x or F.append(n)
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(w,h,handy=False,zustand='/tmp/zustand-test.json'):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if handy else 1,is_mobile=handy,has_touch=handy,storage_state=zustand,locale='de-DE');g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));return c,g
    def bis(g,js,n=200):
        for _ in range(n):
            if g.evaluate(js): return True
            g.wait_for_timeout(100)
        return False
    c,g=seite(1440,900);g.goto(U);g.wait_for_timeout(1000)
    g.evaluate("klasse=Object.entries(ARTEN.reduce((n,a)=>(a.foto&&(n[a.k]=(n[a.k]||0)+1),n),{})).sort((a,b)=>b[1]-a[1])[0][0];geh('tafel')")
    ok('alle Zeichnungen gerechnet',bis(g,"voegel.size&&!stilOffen().length",400));ok('gespeichert',g.evaluate("(async()=>(await api('daten')).fotos.filter(f=>f.tf).length)()")>0)
    ok('Zeichnung ist zu sehen',bis(g,"[...voegel.values()].every(e=>e.b.children.length===1&&/\\/b\\d+\\./.test(e.b.firstChild.src)&&e.b.firstChild.naturalWidth)"));g.wait_for_timeout(400);g.screenshot(path=f'{Z}/blick-ruhe.png')
    # Ein Punkt mitten auf dem Tier und einer in der leeren Ecke seines Rechtecks
    P=g.evaluate("""()=>{for(const [id,e] of voegel){const [w,x]=FOTO[id].um.split(' '),h=Math.floor(x.length*4/w),bit=(a,b)=>parseInt(x[(b*w+a)>>2],16)>>(3-((b*w+a)&3))&1,r=e.b.getBoundingClientRect(),sp=S.tafel.spiegel[id];let voll,leer;
      for(let b=4;b<h-4;b++)for(let a=4;a<w-4;a++){let n=0;for(let j=-4;j<5;j++)for(let i=-4;i<5;i++)n+=bit(a+i,b+j);const q=[r.x+(sp?1-(a+.5)/w:(a+.5)/w)*r.width,r.y+(b+.5)/h*r.height];if(n===81)voll||=q;if(!n)leer||=q}if(voll&&leer)return{id,voll,leer}}}""");ok('Testpunkte gefunden',bool(P))
    if P:
        g.mouse.move(*P['voll']);g.wait_for_timeout(700);ok('nur dieses Tier hervorgehoben',g.evaluate("id=>[...document.querySelectorAll('.v.ist')].map(x=>x.dataset.id).join()===id&&$('blatt').classList.contains('schaut')",P['id']))
        ok('andere treten zurück',g.evaluate("[...document.querySelectorAll('.v:not(.ist)')].every(x=>+getComputedStyle(x).opacity<.4)"));g.screenshot(path=f'{Z}/blick-an.png')
        g.evaluate("tafel(true)");g.wait_for_timeout(100);ok('bleibt beim Neuzeichnen',g.evaluate("document.querySelectorAll('.v.ist').length===1"))
        g.mouse.move(*P['leer']);g.wait_for_timeout(700);ok('leere Ecke zählt nicht',g.evaluate("id=>!document.querySelector(`.v.ist[data-id='${id}']`)",P['id']));g.mouse.click(*P['leer']);ok('Klick daneben öffnet dieses Tier nicht',g.evaluate("id=>seite==='tafel'||!wahl.art.has(FOTO[id].art)",P['id']));g.evaluate("leeren();geh('tafel')");g.wait_for_timeout(500)
        g.mouse.move(3,3);g.wait_for_timeout(700);ok('danach alles wie vorher',g.evaluate("!document.querySelector('.ist')&&!$('blatt').classList.contains('schaut')"))
        g.mouse.move(*P['voll']);g.wait_for_timeout(500);g.mouse.move(3,3);g.evaluate('tafel(true)');g.wait_for_timeout(500);ok('Neuzeichnen beim Verlassen lässt nichts hängen',g.evaluate("!document.querySelector('.ist')&&!$('blatt').classList.contains('schaut')"))
        g.click('#k-menue');g.click('#k-edit');g.mouse.move(*P['voll']);g.wait_for_timeout(500);ok('beim Bearbeiten kein Hervorheben',g.evaluate("!document.querySelector('.ist')"));g.evaluate("umschalten(false)")
        g.mouse.move(3,3);g.wait_for_timeout(300);g.mouse.click(*P['voll']);g.wait_for_timeout(400);ok('Klick öffnet die Bilder der Art',g.evaluate("id=>seite==='bilder'&&wahl.art.has(FOTO[id].art)",P['id']));g.go_back();g.wait_for_timeout(500);ok('Zurück zeigt wieder die ganze Tafel',g.evaluate("seite==='tafel'&&!gefiltert()&&voegel.size===belegung().length"))
        g.reload();bis(g,"typeof S!=='undefined'&&document.body.classList.contains('bereit')");g.wait_for_timeout(600);ok('Tafel liegt nach dem Neuladen sofort wieder da',g.evaluate("!rechner&&voegel.size>0"));g.evaluate("leeren();geh('tafel')");g.wait_for_timeout(400)
    g.click('#k-menue');g.click('#k-ansicht');g.click('text=Originalfoto');ok('Originalfoto ist zu sehen',bis(g,"[...voegel.values()].every(e=>e.b.children.length===1&&/\\/n\\d+\\./.test(e.b.firstChild.src))"));g.evaluate("schliess()");g.wait_for_timeout(1500);g.screenshot(path=f'{Z}/blick-natur.png')
    # Fehlt eine Datei, steht dort die alte Fassung und die neue wird nachgerechnet
    g.evaluate("(async()=>{const f=FOTO[[...voegel.keys()][0]];await fotoSichern({...f,tf:{...f.tf,n:'n999999.webp',b:'b999999.webp'}});voegel.clear();$('blatt').replaceChildren();tafel()})()");g.wait_for_timeout(500);ok('fehlende Datei heilt',bis(g,"!stilOffen().length&&!stilFehlt.size&&[...voegel.values()].every(e=>/\\/n\\d+\\./.test(e.b.lastChild.src)&&e.b.lastChild.naturalWidth)"))
    ok('Plakat nimmt weiter den Freisteller',g.evaluate("bildT(FOTO[[...voegel.keys()][0]]).includes('/t')"));k=g.evaluate("(async()=>(await api('zugang')).code)()");c.close()
    c,g=seite(390,844,True);g.goto(U);g.wait_for_timeout(1000);g.evaluate("geh('tafel')");g.wait_for_timeout(1500);ok('Handy übernimmt die Wahl',g.evaluate("S.tafel.bild==='natur'"));g.screenshot(path=f'{Z}/blick-handy-natur.png');g.evaluate("aendern(s=>{s.tafel.bild='blatt'})");g.wait_for_timeout(1500);g.screenshot(path=f'{Z}/blick-handy.png');g.click('#k-menue');g.click('#k-ansicht');g.wait_for_timeout(400);g.screenshot(path=f'{Z}/blick-handy-ansicht.png');ok('nicht breiter als der Bildschirm',g.evaluate("document.documentElement.scrollWidth<=innerWidth+1"));c.close()
    # Gast: sieht die Zeichnung, darf für sich umstellen, rechnet nichts
    # dafür gibt der Besitzer erst „Alles“ frei, sonst haben Gäste nur Hell oder Dunkel
    c,g=seite(1440,900);g.goto(U);g.wait_for_timeout(1000);g.evaluate("gastAuf();gastAendern(g=>{g.ansicht=true})");g.wait_for_timeout(1500);c.close()
    c,g=seite(1440,900,zustand=None);g.goto(U);g.fill('input',k);g.keyboard.press('Enter');bis(g,"typeof S!=='undefined'&&document.body.classList.contains('bereit')");g.evaluate("geh('tafel')");g.wait_for_timeout(1500)
    ok('Gast sieht die Zeichnung',g.evaluate("[...voegel.values()].length>0&&[...voegel.values()].every(e=>/\\/b\\d+\\./.test(e.b.lastChild.src)&&e.b.lastChild.naturalWidth)"));g.click('#k-menue');g.click('#k-ansicht');g.click('text=Originalfoto');ok('Gast stellt um',bis(g,"[...voegel.values()].every(e=>/\\/n\\d+\\./.test(e.b.lastChild.src))"));g.reload();g.wait_for_timeout(1500);ok('Gast: bleibt nach dem Neuladen',g.evaluate("S.tafel.bild==='natur'"));c.close()
    c,g=seite(1440,900);g.goto(U);g.wait_for_timeout(1000);g.evaluate("S.gast=kopie(GRUND.gast);Speicher.merken()");g.wait_for_timeout(1500);c.close()
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
