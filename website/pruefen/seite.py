# Rundgang durch die Seite: anmelden, Testbilder hochladen, alle Ansichten am PC und Handy ablichten, auf Fehler achten.
# Voraussetzung: pruefen/start.sh läuft. Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import glob,os,subprocess,sys
U='http://localhost:8787/';Z='/tmp/pruefung';os.makedirs(Z,exist_ok=True);subprocess.run([sys.executable,os.path.dirname(os.path.abspath(__file__))+'/bilder.py','/tmp/testbilder'],check=True)
with sync_playwright() as p:
    b=p.chromium.launch();F=[]
    def seite(b_,h,handy=False,zustand=None):
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2 if handy else 1,is_mobile=handy,has_touch=handy,storage_state=zustand,locale='de-DE');g=c.new_page();g.set_default_timeout(15000)
        g.on('pageerror',lambda e:F.append(str(e)[:300]));g.on('console',lambda m:m.type=='error' and 'api/groesse' not in m.location.get('url','') and not m.text.startswith('Größe') and F.append('Konsole: '+m.text[:200]));return c,g # Größensuche ausgenommen: Wikipedia ist in Testumgebungen oft gesperrt
    s=lambda g,n:(g.wait_for_timeout(700),g.screenshot(path=f'{Z}/{n}.jpg',type='jpeg',quality=88))
    c,g=seite(1440,900);g.goto(U+'#start=lokalstart');g.wait_for_selector('#fenster');g.click('text=Später')
    if not g.evaluate('FOTOS.length'):
        g.click('#k-menue');g.click('#k-plus');g.set_input_files('#dateien',sorted(glob.glob('/tmp/testbilder/*.jpg')))
        while not g.evaluate("Q.length&&Q.every(q=>q.status!=='liest')"): g.wait_for_timeout(300)
        for q in range(9): # Bilder ohne erkannte Art bekommen eine
            if not g.evaluate("Q.some(q=>!q.art)"): break
            g.click('#hoch footer .tk:not(.ja)')
            g.click('.artfeld input');g.fill('.artfeld input','azurjungfer');g.wait_for_timeout(300);g.keyboard.press('Enter');g.wait_for_timeout(300)
        s(g,'hochladen');g.click('#hoch footer .ja');g.wait_for_timeout(1500)
        while g.evaluate('laufend'): g.wait_for_timeout(500)
    # Alles Freigestellte als gemessen bestätigen, damit die Tafel gefüllt ist
    g.evaluate("(async()=>{for(const f of FOTOS.filter(f=>f.t&&!f.ok)) await fotoSichern({...f,ok:1})})()");g.wait_for_timeout(1200);c.storage_state(path='/tmp/zustand-test.json');print('Bilder',g.evaluate('FOTOS.length'),'Arten',g.evaluate('ARTEN.map(a=>a.name).join(", ")'));c.close()
    for n,b_,h,m in [('pc',1440,900,False),('tablet',1024,768,False),('handy',390,844,True)]:
        c,g=seite(b_,h,m,'/tmp/zustand-test.json');g.goto(U);g.wait_for_timeout(1200);s(g,n+'-bilder');g.evaluate("geh('tafel')");g.wait_for_timeout(1500);s(g,n+'-tafel')
        if g.evaluate("document.documentElement.scrollWidth>innerWidth+1"): F.append(n+': Seite ist breiter als der Bildschirm')
        g.evaluate("geh('plakat')")
        for v in ['tafel','raster','fotos','titel']:
            g.evaluate("v=>PL()&&PL().vorlage!==v&&pVorlage(v)",v);g.wait_for_timeout(600)
            while g.evaluate("!PStand||$('pbuehne').classList.contains('rechnet')"): g.wait_for_timeout(200)
            s(g,f'{n}-plakat-{v}')
            if n=='pc':
                with g.expect_download() as d: g.click('#ppdf')
                d.value.save_as(f'{Z}/plakat-{v}.pdf');g.wait_for_timeout(300)
        if g.evaluate("document.documentElement.scrollWidth>innerWidth+1"): F.append(n+': Plakate breiter als der Bildschirm')
        c.close()
    print('Fehler:',F or 'keine');b.close();sys.exit(bool(F))
