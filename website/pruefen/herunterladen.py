# Herunterladen: eins aus der Großansicht, viele als ZIP oder einzeln, Original unverändert, Fehler, Abbrechen, Gäste.
# Nach seite.py, Reihenfolge egal: legt 40 Zusatzbilder an und löscht sie am Ende wieder. Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import glob,io,sys,zipfile
from PIL import Image
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut,mehr=''): print('ok  ' if gut else 'FEHLT',was,mehr); gut or F.append(was)
ANLEGEN="""async orig=>{ await verzeichnis(); const v=FOTOS.filter(f=>!f.id.startsWith('zr')&&f.g[0]==='g').slice(0,4), arten=ALLE.filter(a=>a.k==='v').slice(20,29), orte=['Plothen','Texel','Taunus','Erfurt, Nordstrand'];
  const hol=async(f,k)=>(await fetch('/bild/'+f.id+'/'+f[k])).blob();
  for(let i=0;i<40;i++){ const f=v[i%v.length], a=arten[Math.floor(i*i/178)%9], id='zr'+String(i).padStart(4,'0'), o=i===39, e=f.g.split('.').pop(), ke=f.k.split('.').pop(), n={id,art:a.id,ort:i%7?orte[i%4]:'',jahr:i===5?null:2024+i%2,monat:i===5?null:1+i%12,tag:i===5?null:1+i%28,w:f.w,h:f.h,g:o?'o1.jpg':'g1.'+e,k:'k1.'+ke,rev:1,farbe:f.farbe,datei:'DSC0'+(1000+(i<2?0:i)),leer:1};
    if(i<2)Object.assign(n,{art:arten[0].id,ort:'Texel',jahr:2025,monat:5,tag:31});
    await artBereit(a.id);if(i<2)await artBereit(arten[0].id); await bildAblegen(id,n.g,o?new Blob([new Uint8Array(orig)],{type:'image/jpeg'}):await hol(f,'g')); if(o){n.d='d1.'+e;await bildAblegen(id,n.d,await hol(f,'g'))} await bildAblegen(id,n.k,await hol(f,'k')); await api('foto/'+id,{method:'PUT',body:JSON.stringify(n)}); } }"""
WEG="(async()=>{for(const f of (await api('daten')).fotos)if(f.id.startsWith('zr')){await api('foto/'+f.id,{method:'DELETE'});await api('papierkorb/'+f.id,{method:'DELETE'})}})()"
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(w,h,m,thema=None,zustand='/tmp/zustand-test.json'):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=m,has_touch=m,storage_state=zustand,locale='de-DE',accept_downloads=True);g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U);g.wait_for_timeout(1000)
        if thema: g.evaluate("t=>{S.thema=t;neuzeichnen()}",thema)
        return c,g
    def warte(g,js,n=200):
        for _ in range(n):
            if g.evaluate(js): return True
            g.wait_for_timeout(100)
        return False
    def auf(g): g.click('#k-menue');g.click('#k-runter');g.wait_for_timeout(500)
    passt="(()=>{const D=$('runter'),r=e=>e.getBoundingClientRect();return D.scrollWidth<=innerWidth&&[...D.querySelectorAll('button,input')].filter(e=>e.offsetWidth&&!e.closest('.hgit')).every(e=>r(e).left>=0&&r(e).right<=innerWidth+.5&&r(e).bottom<=innerHeight+.5&&e.scrollWidth<=e.clientWidth+1)})()"
    fertig="!document.querySelector('#runter.laeuft')&&/Fertig|geklappt/.test(document.querySelector('#runter footer').textContent)"
    orig=open(sorted(glob.glob('/tmp/testbilder/*.jpg'))[0],'rb').read();c,g=seite(1440,900,False)
    try:
        g.evaluate(WEG);g.evaluate(ANLEGEN,list(orig));g.reload();g.wait_for_timeout(1200);n=g.evaluate('FOTOS.length');ok('Zusatzbilder da',n>=44,n)
        # Großansicht
        g.evaluate("zeigen('zr0000',[FOTO.zr0000,FOTO.zr0039])");g.wait_for_timeout(500);g.screenshot(path=f'{Z}/runter-pc-foto.png')
        frei="(()=>{const r=['zu','aendern','laden'].concat($('herz')?['herz']:[]).map(i=>$(i).getBoundingClientRect()).filter(r=>r.width).sort((a,b)=>a.left-b.left);return r.length>=3&&r.every((x,i)=>!i||x.left>=r[i-1].right-.5)})()";ok('Knöpfe überdecken sich nicht',g.evaluate(frei))
        with g.expect_download() as d: g.click('#laden')
        x=open(d.value.path(),'rb').read();i=Image.open(io.BytesIO(x));w=g.evaluate('[FOTO.zr0000.w,FOTO.zr0000.h]');ok('einzeln: JPG in voller Größe',i.format=='JPEG' and list(i.size)==w,(d.value.suggested_filename,i.size));ok('Aufnahmetag steht drin',i.getexif().get(306)=='2025:05:31 12:00:00' and i.getexif().get_ifd(0x8769).get(36867)=='2025:05:31 12:00:00')
        ok('Name lesbar',d.value.suggested_filename.endswith(' 2025-05-31 Texel DSC01000.jpg'));g.click('#nach');g.wait_for_timeout(700)
        with g.expect_download() as d: g.click('#laden')
        ok('Original Byte für Byte',open(d.value.path(),'rb').read()==orig);g.keyboard.press('Escape');g.wait_for_timeout(300)
        # Fenster: wählen
        auf(g);ok('PC: nichts vorgewählt',g.locator('#runter .hk.an').count()==0 and g.locator('#runter .ja').is_disabled());ok('alle Bilder da',g.locator('#runter .hk').count()==n)
        g.click('#runter .hgr >> nth=0');g.wait_for_timeout(200);k=g.evaluate("document.querySelector('#runter .hgr').gruppe.l.length");ok('Gruppe wählt ihre Bilder',g.locator('#runter .hk.an').count()==k,k);g.screenshot(path=f'{Z}/runter-pc.png');ok('PC: alles passt',g.evaluate(passt))
        g.click('#runter .hgr >> nth=0');g.locator('#runter .hk').nth(1).click();g.locator('#runter .hk').nth(5).click(modifiers=['Shift']);ok('Umschalttaste wählt dazwischen',g.locator('#runter .hk.an').count()==5)
        g.click('#runter .ralle');g.click('#runter .ralle');ok('Alle, dann Keins',g.locator('#runter .hk.an').count()==0)
        r=[g.locator('#runter .hk').nth(i).bounding_box() for i in (0,3)];g.mouse.move(r[0]['x']+40,r[0]['y']+40);g.mouse.down();g.mouse.move(r[1]['x']+40,r[1]['y']+40,steps=6);g.mouse.up();ok('Darüberziehen wählt vier',g.locator('#runter .hk.an').count()==4,g.locator('#runter .hk.an').count());g.wait_for_timeout(100)
        g.click('#runter .pfeil >> nth=0');ok('zugeklappt, Auswahl bleibt','4 Bilder' in g.inner_text('#runter .ja') and g.locator('#runter .hk').count()<n)
        g.click('#runter .reihe >> text=Ort');g.wait_for_timeout(200);g.screenshot(path=f'{Z}/runter-pc-ort.png');g.fill('#runter input','texel');g.wait_for_timeout(200);t=g.locator('#runter .hk').count();ok('Suche nach Ort',0<t<n and g.evaluate("document.activeElement.type")=='search',t);g.fill('#runter input','qqqq');ok('nichts gefunden','Nichts gefunden' in g.inner_text('#runter .hgit'));g.fill('#runter input','')
        # Alles als ZIP
        g.click('#runter .ralle')
        with g.expect_download(timeout=90000) as d: g.click('#runter .ja')
        ok('ZIP: Meldung',warte(g,fertig),g.inner_text('#runter footer').replace('\n',' | '));g.screenshot(path=f'{Z}/runter-pc-fertig.png');z=zipfile.ZipFile(d.value.path());N=z.namelist();ok('ZIP heil und vollständig',z.testzip() is None and len(N)==n and len({x.lower() for x in N})==n,d.value.suggested_filename);ok('ZIP: jedes Bild lässt sich öffnen',all(Image.open(io.BytesIO(z.read(x))).load() for x in N));ok('gleiche Namen bekommen eine Zahl',sum('DSC01000' in x for x in N)==2 and any('(2)' in x for x in N));ok('ohne Datum kein erfundenes',any('DSC01005' in x and '20' not in x.split('DSC')[0] for x in N));ok('Original auch in der ZIP',orig in [z.read(x) for x in N if 'DSC01039' in x]);print('  ',sorted(N)[:3])
        g.click('#runter .ja');g.wait_for_timeout(200);ok('zu',g.locator('#runter').count()==0)
        # Teile, Fehler, noch einmal, Abbrechen
        t=[];g.on('download',lambda d:t.append(d));g.evaluate("()=>{ZIPTEIL=1.5e6}");auf(g);g.click('#runter .ralle');g.click('#runter .ja');ok('mehrere Teile',warte(g,fertig));g.wait_for_timeout(500);ok('Teile zusammen vollständig',len(t)>1 and sum(len(zipfile.ZipFile(d.path()).namelist()) for d in t)==n,len(t));g.evaluate("()=>{ZIPTEIL=1e9}");g.click('#runter .ja')
        g.route('**/bild/zr0003/g*',lambda r:r.fulfill(status=404));t.clear();auf(g);g.click('#runter .ralle');g.click('#runter .ja');ok('ein Fehler hält den Rest nicht auf',warte(g,fertig) and '1 Bild von' in g.inner_text('#runter footer') and g.locator('#runter .hk.an').count()==1,g.inner_text('#runter footer').replace('\n',' | '));g.unroute('**/bild/zr0003/g*');g.click('#runter .ja');g.wait_for_timeout(300);ok('noch einmal holt das fehlende',warte(g,fertig));g.wait_for_timeout(300);ok('darin nur das eine',len(zipfile.ZipFile(t[-1].path()).namelist())==1);g.click('#runter .ja')
        t.clear();auf(g);g.click('#runter .ralle');g.click('#runter .reihe >> text=Einzeln');g.click('#runter .ja');g.wait_for_timeout(900);g.keyboard.press('Escape');ok('Escape bricht nicht aus Versehen ab',g.locator('#runter.laeuft').count()==1);g.screenshot(path=f'{Z}/runter-pc-laeuft.png');g.click('#runter footer .tk');ok('Abbrechen',warte(g,"!document.querySelector('#runter.laeuft')") and g.locator('#runter .hk.an').count()==n);g.wait_for_timeout(600);k=len(t);g.wait_for_timeout(600);ok('danach kommt nichts mehr',0<k<n and len(t)==k,k);g.keyboard.press('Escape');g.wait_for_timeout(200);ok('Escape schließt',g.locator('#runter').count()==0)
        # Gefiltert
        g.evaluate("()=>{wahl.ort.add('Plothen');neuzeichnen()}");auf(g);k=g.locator('#runter .hk').count();ok('Filter gilt auch hier',k==g.evaluate("FOTOS.filter(f=>f.ort==='Plothen').length"),k);g.click('#runter .chip');ok('und lässt sich abwählen',g.locator('#runter .hk').count()==n);c.close()
        # Handy und Tablet
        for name,w,h,m,th in [('handy',360,740,True,None),('handy390',390,844,True,'hell'),('tablet',820,1100,True,None),('quer',740,360,True,None),('schmal',920,700,False,'hell')]:
            c,g=seite(w,h,m,th);g.evaluate("zeigen('zr0000',[FOTO.zr0000])");g.wait_for_timeout(500);ok(name+': Knöpfe im Foto',g.evaluate(frei));g.screenshot(path=f'{Z}/runter-{name}-foto.png');g.evaluate('zu()');g.wait_for_timeout(300);auf(g);g.click('#runter .hgr >> nth=0');g.wait_for_timeout(300);ok(name+': alles passt',g.evaluate(passt));g.screenshot(path=f'{Z}/runter-{name}.png')
            if name=='handy':
                t=[];g.on('download',lambda d:t.append(d));g.fill('#runter input','texel');g.click('#runter .ralle');k=int(g.inner_text('#runter .ja').split()[0]);g.click('#runter .ja');g.wait_for_timeout(400);g.screenshot(path=f'{Z}/runter-handy-laeuft.png');ok('Handy: einzeln',warte(g,fertig));g.wait_for_timeout(500);ok('Handy: jedes Bild kommt an',len(t)==k and all(Image.open(d.path()).format=='JPEG' for d in t),k);g.screenshot(path=f'{Z}/runter-handy-fertig.png')
            c.close()
        # Gäste
        c,g=seite(1440,900,False);code=g.evaluate("api('zugang').then(z=>z.code)");c.close();c=b.new_context(locale='de-DE');g=c.new_page();g.goto(U);g.evaluate("code=>fetch('/api/anmelden',{method:'POST',body:JSON.stringify({code})})",code);g.goto(U);g.wait_for_timeout(1000);g.evaluate("zeigen(FOTOS[0].id)");ok('Gast: kein Knopf im Foto',not g.locator('#laden').is_visible());g.evaluate('zu()');g.wait_for_timeout(200);g.click('#k-menue');ok('Gast: kein Eintrag im Menü',g.locator('#k-runter').count()==0);ok('Gast: Server gibt nichts heraus',g.evaluate("fetch(bildG(FOTOS[0])).then(r=>r.status)")==403);c.close()
    finally:
        c,g=seite(1440,900,False);g.evaluate(WEG);c.close()
    print('Fehler:',F or 'keine');b.close();sys.exit(bool(F))
