# Prüft die Qualitätswahl beim Hochladen: jede Stufe liefert die erwartete Größe, das Ersetzen eines Fotos übernimmt die neue Stufe.
# Mit „alltag“ als Zusatz läuft nur der kurze Teil (Fenster, Speicher, Grenze), ohne die Stufen hochzuladen.
# Voraussetzung: pruefen/start.sh läuft. Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
from PIL import Image
import glob,hashlib,os,sys
U='http://localhost:8787/';Z='/tmp/pruefung';os.makedirs(Z,exist_ok=True);D='/tmp/testgross/Kohlmeise_99.jpg';os.makedirs(os.path.dirname(D),exist_ok=True)
# Gezeichnetes Muster in Kameragröße (24 Megapixel), fein genug, um Unterschiede zu sehen
W,H=6000,4000;im=Image.linear_gradient('L').resize((W,H)).convert('RGB');n=Image.effect_noise((W,H),60).convert('RGB');im=Image.blend(im,n,.35)
from PIL import ImageDraw
d=ImageDraw.Draw(im);d.ellipse([2000,1200,4000,2800],fill=(210,180,40))
for i in range(90): d.line([(2300+i*16,1500),(2350+i*16,2500)],fill=(40,50,60),width=3)
im.save(D,quality=93)
SOLL={'sparsam':2048,'standard':3840,'hoch':5760,'voll':6000};F=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,b_,h,m in [('pc',1440,900,False),('handy',390,844,True)][:0 if 'alltag' in sys.argv else None]:
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2,is_mobile=m,has_touch=m,storage_state='/tmp/zustand-test.json',locale='de-DE');g=c.new_page();g.set_default_timeout(60000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.on('console',lambda x:x.type=='error' and F.append(x.text[:200]))
        g.goto(U);g.wait_for_timeout(1200);laeufe={'sparsam':2048,'voll':6000,'hoch':5760} if name=='pc' else {'standard':3840}
        for st,px in laeufe.items():
            g.evaluate('hochladenAuf()');g.set_input_files('#dateien',[D])
            while not g.evaluate("Q.length&&Q.every(q=>q.status!=='liest')"): g.wait_for_timeout(200)
            g.wait_for_timeout(500);g.screenshot(path=f'{Z}/qualitaet-{name}-liste.png');g.click('.qknopf')
            while g.evaluate("[...document.querySelectorAll('.qliste .z')].some(z=>z.textContent==='…')"): g.wait_for_timeout(200)
            g.click(f'.qliste .op:has-text("{ {"sparsam":"Sparsam","standard":"Standard","hoch":"Hoch","voll":"Original"}[st]}")');g.wait_for_timeout(500);g.screenshot(path=f'{Z}/qualitaet-{name}-{st}.png')
            if g.evaluate("document.documentElement.scrollWidth>innerWidth+1"): F.append(name+': zu breit')
            print(name,st,g.evaluate("[...document.querySelectorAll('.qliste .op')].map(o=>o.textContent).join(' | ')"),g.inner_text('.qfrei').replace('\n',' '))
            g.evaluate('window.gid=Q[0].id');g.click('#fenster .ja');g.click('#hoch footer .ja');g.wait_for_timeout(800)
            while g.evaluate('laufend'): g.wait_for_timeout(300)
            f=g.evaluate("(async()=>{const f=FOTOS.find(f=>f.id===window.gid);const r=await fetch(bildG(f));const i=await createImageBitmap(await r.blob());return [f.w,f.h,i.width,i.height,f.rev]})()");print(' gespeichert',f)
            if st=='voll': # Byte für Byte die Kameradatei, für Gäste gesperrt, auf dem Bildschirm die kleinere Fassung
                r=g.evaluate("(async()=>{const f=FOTO[window.gid],h=async r=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('');const d=await fetch('/bild/'+f.id+'/'+f.d);return [await h(await fetch(bildG(f))),f.g,d.status,bildSatz(f),(await api('zugang')).code]})()")
                if r[0]!=hashlib.sha256(open(D,'rb').read()).hexdigest(): F.append('Original verändert')
                if r[2]!=200 or f'/{r[1]}' in r[3]: F.append(f'Fassungen {r[:4]}')
                k=b.new_context();q=k.new_page();q.goto(U);u=g.evaluate("[bildG(FOTO[window.gid]),'/bild/'+window.gid+'/'+FOTO[window.gid].d]")
                e=q.evaluate("async([c,u])=>{await fetch('/api/anmelden',{method:'POST',body:JSON.stringify({code:c})});const lade=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(1);i.onerror=()=>r(0);i.src=s});return [await lade(u[0]),await lade(u[1])]}",[r[4],u]);print(' Gast: Original, Bildschirm',e);k.close()
                if e!=[0,1]: F.append(f'Gast {e}')
            if st=='hoch' and [g.request.get(U[:-1]+x).status for x in u]!=[404,404]: F.append('Altes Original liegt noch da')
            if f[0]!=px or f[2]!=px: F.append(f'{st}: {f} statt {px}')
        g.wait_for_timeout(900);g.reload();g.wait_for_timeout(1200)
        if g.evaluate('stufeJetzt()')!=list(laeufe)[-1]: F.append('Wahl nicht gemerkt')
        c.close()
    # Mehrere Bilder, eines ohne Art, und ein gut gefüllter Speicher: so sieht es im Alltag aus
    for name,b_,h,m in [('pc',1440,900,False),('handy',390,844,True)]:
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2,is_mobile=m,has_touch=m,storage_state='/tmp/zustand-test.json',locale='de-DE');g=c.new_page();g.set_default_timeout(30000);g.on('pageerror',lambda e:F.append(str(e)[:300]))
        g.route('**/api/zugang',lambda r:r.fulfill(json={'code':'TESTTEST','passwort':True,'bilder':295,'bytes':136e6,'andere':3.38e9,'max':9e9}));g.goto(U);g.wait_for_timeout(1200);g.evaluate('hochladenAuf()');g.set_input_files('#dateien',[D]+sorted(glob.glob('/tmp/testbilder/*.jpg')))
        while not g.evaluate("Q.length&&Q.every(q=>q.status!=='liest')"): g.wait_for_timeout(200)
        g.evaluate("qw.clear();Q[1].art='';hochMalen()");g.wait_for_timeout(500);g.screenshot(path=f'{Z}/mehrere-{name}.png');g.click('.qknopf')
        while g.evaluate("[...document.querySelectorAll('.qliste .z')].some(z=>z.textContent==='…')"): g.wait_for_timeout(200)
        g.wait_for_timeout(300);g.screenshot(path=f'{Z}/mehrere-{name}-qualitaet.png')
        if g.evaluate("(()=>{const f=$('fenster');return f.scrollHeight>f.clientHeight+1||f.scrollWidth>f.clientWidth+1})()"): F.append(name+': Fenster läuft über')
        c.close()
    # Upload-Grenze: unter 1 GB geht nicht, eine volle Grenze stoppt den Server
    c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,storage_state='/tmp/zustand-test.json',locale='de-DE');g=c.new_page();g.set_default_timeout(15000);g.goto(U);g.wait_for_timeout(1200)
    r=g.evaluate("(async()=>{const o=[];for(const gb of [0,'9',12]){try{o.push((await jpost('grenze',{gb})).max)}catch(e){o.push(e.status)}}await jpost('grenze',{gb:9});return o})()");print('Grenze',r)
    if r!=[400,400,12e9]: F.append(f'Grenze {r}')
    g.evaluate("oeffnen('ansicht',$('k-ansicht'))") if g.evaluate("typeof oeffnen==='function'") else g.click('#k-menue');g.click('#k-ansicht');g.wait_for_timeout(900);g.locator('.grenzek').scroll_into_view_if_needed();g.screenshot(path=f'{Z}/speicher-handy.png');g.click('.grenzek');g.fill('#fenster input','20');g.click('#fenster .ja');g.wait_for_timeout(400);g.screenshot(path=f'{Z}/grenze-handy.png')
    print('Fehler:',F or 'keine');b.close();sys.exit(bool(F))
