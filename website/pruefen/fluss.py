# Übergänge: Foto wächst aus der Kachel und zurück, Seiten blenden, Menü gleitet, Pille in den Schaltern, große Bilder auf Artseite und im Album
# Voraussetzung: pruefen/start.sh läuft und pruefen/seite.py hat Bilder hochgeladen (/tmp/zustand-test.json). Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut): print('ok  ' if gut else 'FEHLT',was); gut or F.append(was)
# Merkt sich, welche Teile bei jedem Übergang wandern
MERK="{const o=document.startViewTransition.bind(document);window.T=[];document.startViewTransition=f=>{const t=o(f);t.ready.then(()=>T.push([...new Set(document.getAnimations().map(a=>a.effect.pseudoElement||'').filter(x=>/^::view-transition-(old|new)/.test(x)).map(x=>x.slice(18)))]),()=>T.push(['abgebrochen']));return t};0}"
with sync_playwright() as p:
    b=p.chromium.launch()
    def auf(w,h,m,**k):
        c=b.new_context(viewport={'width':w,'height':h},is_mobile=m,has_touch=m,storage_state='/tmp/zustand-test.json',locale='de-DE',**k);g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U);g.wait_for_selector('#wand .k img',state='attached');g.wait_for_timeout(600);return c,g
    for n,w,h,m in [('pc',1440,900,False),('tablet',820,1180,True),('handy',360,740,True)]:
        c,g=auf(w,h,m);g.evaluate(MERK);letzt=lambda:g.evaluate('T.at(-1)||[]');paar=lambda:{'old(foto)','new(foto)'}<=set(letzt())
        def tipp(q,ms=750):
            l=g.locator(q).first;l.scroll_into_view_if_needed();g.wait_for_timeout(200);x=l.bounding_box();y=x['y']+min(x['height'],h)/2;(g.touchscreen.tap if m else g.mouse.click)(x['x']+x['width']/2,y);g.wait_for_timeout(ms)
        g.evaluate("scrollTo(0,innerHeight*.8)");g.wait_for_timeout(300);tipp('#wand .bild');ok(n+': Foto wächst aus der Kachel',paar() and g.evaluate("!$('schau').hidden"))
        ok(n+': danach alles aufgeräumt',g.evaluate("!document.documentElement.dataset.fluss&&![...document.querySelectorAll('img')].some(i=>i.style.viewTransitionName)&&!$('band').children[nr].firstChild.style.width"))
        tipp('#zu');ok(n+': und schrumpft zurück',paar() and g.evaluate("$('schau').hidden"));tipp('#wand .bild');g.go_back();g.wait_for_timeout(800);ok(n+': auch mit Zurück am Gerät',paar() and g.evaluate("$('schau').hidden"))
        # Wer schneller tippt als der Übergang, wird trotzdem bedient
        tipp('#wand .bild',90);r=g.evaluate("(()=>{const r=$('zu').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()");(g.touchscreen.tap if m else g.mouse.click)(*r);g.wait_for_timeout(900);ok(n+': schneller Tipp während des Übergangs gilt',g.evaluate("$('schau').hidden"))
        # Seite einer Art
        g.evaluate("artenAuf()");g.wait_for_timeout(300);tipp('.alz');ok(n+': Artenliste zur Art',g.evaluate("seite==='art'") and 'abgebrochen' not in letzt())
        MASS="q=>{const r=e=>e.getBoundingClientRect(),K=document.querySelector(q+' .kinobild');if(!K)return null;const k=r(K),h=r(K.querySelector('h1')),i=r(K.querySelector('img'));return {oben:k.top+scrollY,links:k.left,breite:k.width,hoehe:k.height,bild:i.height,h:[h.left,h.top,h.bottom],kopf:r($('kopf')).bottom,weiss:getComputedStyle(K.querySelector('h1')).color+getComputedStyle($('k-menue')).color,breit:document.documentElement.scrollWidth}}"
        def bild(q,was):
            r=g.evaluate(MASS,q);rd=40 if n=='pc' else 24 if n=='tablet' else 16
            ok(f'{n}: {was} mit großem Bild {r and round(r["hoehe"])}',bool(r) and abs(r['oben'])<1 and abs(r['links'])<1 and abs(r['breite']-w)<2 and h*.55<r['hoehe']<h*.87 and abs(r['bild']-r['hoehe'])<1 and round(r['h'][0])==rd and r['h'][1]>=r['kopf'] and r['h'][2]<r['hoehe'] and r['weiss']=='rgb(255, 255, 255)'*2 and r['breit']<=w+1)
        for t in ('hell','dunkel'):
            g.evaluate("t=>{S.thema=t;neuzeichnen(true)}",t);g.wait_for_timeout(500);a=g.evaluate("artFolge().find(a=>artFotos(a.id).some(f=>quer(f)))?.id");g.evaluate("a=>artAuf(a)",a);g.wait_for_timeout(300);bild('#artseite','Art '+t);g.screenshot(path=f'{Z}/fluss-{n}-art-{t}.png')
        g.evaluate("scrollTo(0,1e6)");g.wait_for_timeout(500);tief=g.evaluate("document.querySelector('.kinobild').getBoundingClientRect().bottom<$('kopf').offsetHeight");ok(n+': Kopf bekommt weiter unten Grund',g.evaluate("document.body.classList.contains('aufbild')")!=tief)
        g.evaluate("Echt.alben=[{id:'afluss',titel:'Probe an der Küste',text:'Ein kurzer Text.',bild:'',fotos:FOTOS.map(f=>f.id),privat:false}];albumAuf('')");g.wait_for_timeout(500);g.screenshot(path=f'{Z}/fluss-{n}-alben.png');tipp('#albseite .albkarte');ok(n+': Album wächst aus der Karte',paar());bild('#albseite','Album');g.screenshot(path=f'{Z}/fluss-{n}-album.png')
        g.evaluate("geh('bilder')");g.wait_for_timeout(500)
        # Menü: Unterseite gleitet herein, beim Schließen bleibt nichts zurück
        tipp('#k-menue',400);g.click('#k-ansicht');ok(n+': Unterseite gleitet',g.evaluate("$('feld').lastElementChild.getAnimations().length>0"));g.wait_for_timeout(400);g.evaluate("S.ut.an=true;inhalt()")
        g.evaluate("document.querySelector('#feld .farben button:nth-child(1)').click()");ok(n+': Pille gleitet im Schalter',g.evaluate("new Promise(r=>setTimeout(()=>r(document.getAnimations().some(a=>a.effect.pseudoElement==='::before'&&a.effect.target.closest('.farben'))),30))"));g.wait_for_timeout(400);g.evaluate("document.querySelector('#feld .farben button:nth-child(2)').click()");g.wait_for_timeout(400);tipp('#k-menue',500);ok(n+': Menü ganz zu',g.evaluate("getComputedStyle($('feld')).display==='none'&&!$('dunkel')&&!document.querySelector('body>.klar')"))
        c.close()
    # Ohne Bewegung wechselt alles sofort
    c,g=auf(360,740,True,reduced_motion='reduce');g.evaluate(MERK);g.evaluate("document.querySelector('#wand .bild').scrollIntoView({block:'center'})");g.tap('#wand .bild');ok('ohne Bewegung: sofort offen',g.evaluate("!$('schau').hidden&&T.length===0"));c.close();b.close()
print('Fehler:',F or 'keine')
raise SystemExit(bool(F))
