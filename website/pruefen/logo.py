# Logo oben links: Vorgabe, Umstellen unter „Aussehen“, Browser-Tab, für Gäste dasselbe ohne Einstellung. Nach seite.py. Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import sys
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut): print('ok  ' if gut else 'FEHLT',was); gut or F.append(was)
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(w,h,m,zustand='/tmp/zustand-test.json'):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=m,has_touch=m,storage_state=zustand,locale='de-DE');g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.on('response',lambda r:r.status>=400 and '/logo' in r.url and F.append(r.url));g.goto(U);g.wait_for_timeout(1200);return c,g
    ist=lambda g:g.evaluate("document.documentElement.dataset.logo+' '+getComputedStyle($('heim'),'::after').backgroundImage.split('/').pop().slice(0,-2)+' '+document.querySelector('link[rel=icon]').getAttribute('href')")
    ruhe=lambda g:g.evaluate("(async()=>{for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,100));if(!Speicher.offen())return}})()")
    for n,w,h,m in [('pc',1440,900,False),('tablet',800,1000,True),('handy',360,740,True),('klein',320,600,True)]:
        c,g=seite(w,h,m);g.evaluate("S.logo='stich';S.thema='dunkel';Speicher.merken();neuzeichnen(true)");ok(n+': Kupferstich ist da',ist(g)=='stich stich-dunkel.webp" logo/stich-symbol.png' or ist(g)=='stich stich-dunkel.webp logo/stich-symbol.png')
        ok(n+': Logo frei und ganz im Kopf',g.evaluate("(()=>{const r=e=>e.getBoundingClientRect(),h=r($('heim')),l=r($('wechsel'));return h.width>=49&&h.left>=0&&h.top>=0&&h.bottom<=r($('kopf')).bottom&&(!l.width||h.left+49<=l.left)&&document.documentElement.scrollWidth<=innerWidth&&r($('k-menue')).right<=innerWidth})()"))
        g.click('#k-menue');g.click('#k-ansicht');g.wait_for_timeout(700);g.evaluate("document.querySelector('.logos').scrollIntoView({block:'center'})");g.wait_for_timeout(400);g.screenshot(path=f'{Z}/logo-{n}-wahl.png')
        for l,i in('lino',1),('farbe',2),('stich',0):
            g.locator('.logos button').nth(i).click();g.wait_for_timeout(200);ok(f'{n}: {l} gewählt',ist(g).startswith(l+' '+l+'-dunkel') and g.locator('.logos .an').count()==1)
        g.keyboard.press('Escape');g.evaluate("S.buehne.an=false") # auf dem großen Startbild ist das Logo immer hell (kino.py)
        for l in('stich','lino','farbe'):
            for t in('dunkel','hell','schwarz'):
                g.evaluate("([l,t])=>{S.logo=l;S.thema=t;neuzeichnen(true)}",[l,t]);g.wait_for_timeout(350);ok(f'{n}: {l} {t}',f"{l}-{'hell' if t=='hell' else 'dunkel'}.webp" in ist(g));g.screenshot(path=f'{Z}/logo-{n}-{l}-{t}.png',clip={'x':0,'y':0,'width':w,'height':min(h,260)})
        g.evaluate("document.documentElement.dataset.auftakt='papier'");ok(n+': auf dem Papier der Startseite dunkel','-hell.webp' in ist(g));g.evaluate("delete document.documentElement.dataset.auftakt")
        g.evaluate("S.logo='farbe';S.thema='hell';neuzeichnen(true);geh('tafel')");g.wait_for_timeout(900);g.screenshot(path=f'{Z}/logo-{n}-tafel.png');g.evaluate("S.thema='dunkel';geh('plakat')");g.wait_for_timeout(600);g.screenshot(path=f'{Z}/logo-{n}-plakat.png');g.click('#heim');g.wait_for_timeout(500);ok(n+': Logo führt zu den Bildern',g.evaluate('seite')=='bilder')
        g.evaluate("S.buehne.an=true;S.logo='stich';Speicher.merken();neuzeichnen(true)");ruhe(g);c.close()
    # Gäste: dieselbe Fassung, aber keine Einstellung, auch nicht in der Vorschau und mit einem Link für eine Auswahl
    c,g=seite(1440,900,False);g.evaluate("S.logo='farbe';Speicher.merken();neuzeichnen(true)");ruhe(g);code=g.evaluate("api('zugang').then(z=>z.code)");l=g.evaluate("jpost('links',{name:'logo',tage:1,auswahl:{f:FOTOS.slice(0,3).map(f=>f.id)}})")
    cq,q=seite(360,740,True,None);r=q.request;ok('Anmeldeseite hat Symbole',all(r.get(U+x).status==200 for x in('logo/stich-symbol.png','symbol-192.png','logo/lino-512.png','logo/farbe.webmanifest')) and r.get(U+'logo.js').status==404)
    q.evaluate("code=>fetch('/api/anmelden',{method:'POST',body:JSON.stringify({code})})",code);q.goto(U);q.wait_for_timeout(1500);ok('Gast sieht das gewählte Logo',ist(q).startswith('farbe farbe-dunkel'))
    q.evaluate("auf('menue',feldAnker())");q.wait_for_timeout(300);ok('Gast kann es nicht umstellen',q.locator('.logos').count()==0 and q.locator('#feld .reihe').count()>0);q.screenshot(path=Z+'/logo-gast.png');cq.close()
    cq,q=seite(1440,900,False,None);q.goto(U+'#link='+l['geheim']);q.wait_for_timeout(1800);ok('Auch mit Link für eine Auswahl',ist(q).startswith('farbe '));cq.close();g.evaluate("n=>api('links/'+n,{method:'DELETE'})",l['nr'])
    g.evaluate("gastAuf()");g.wait_for_timeout(400);g.evaluate("auf('ansicht',feldAnker())");ok('In der Vorschau nicht dabei',g.locator('.logos').count()==0);g.evaluate("gastEnde();S.logo='stich';S.thema='dunkel';Speicher.merken();neuzeichnen(true)");ruhe(g);c.close()
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
