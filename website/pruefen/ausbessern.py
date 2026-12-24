# Freisteller ausbessern (Pinsel unter „Nachmessen“) und ältere Freisteller einmal neu schneiden (nach seite.py). Bilder in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import sys
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(n,x):
    print('ok  ' if x else 'FEHLT',n);x or F.append(n)
# Deckung des Freistellers an einem Punkt des Fotos
DECK="""async([id,x,y])=>{const f=FOTO[id],b=await createImageBitmap(await(await fetch(bildT(f))).blob()),c=new OffscreenCanvas(b.width,b.height),q=c.getContext('2d');q.drawImage(b,0,0);const [X,Y,w,h]=f.tafel,u=(x-X)/w*b.width|0,v=(y-Y)/h*b.height|0;return u<0||v<0||u>=b.width||v>=b.height?0:q.getImageData(u,v,1,1).data[3]}"""
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(w,h,handy=False):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if handy else 1,is_mobile=handy,has_touch=handy,storage_state='/tmp/zustand-test.json',locale='de-DE');g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U);bis(g,"typeof S!=='undefined'&&document.body.classList.contains('bereit')");return c,g
    def bis(g,js,n=300):
        for _ in range(n):
            if g.evaluate(js): return True
            g.wait_for_timeout(100)
        return False
    c,g=seite(1440,900);g.evaluate("geh('tafel')");ok('Tafel fertig gerechnet',bis(g,"voegel.size&&!stilOffen().length",500))
    ident=g.evaluate("[...voegel.keys()][0]")
    # 1. Älterer Freisteller wird einmal neu geschnitten, Messung und Freigabe bleiben
    alt=g.evaluate("async id=>{const f={...FOTO[id],ok:1};delete f.fv;await fotoSichern(f);const x={t:f.t,mess:JSON.stringify(f.mess)};tafelbilderSpaeter();return x}",ident) if g.evaluate("id=>parseInt(FOTO[id].t.slice(1))<1000",ident) else None;ok('Foto mit einfachem Freisteller gefunden',bool(alt))
    if alt:
        ok('neu geschnitten',bis(g,f"FOTO['{ident}'].fv===SCHNITT&&!stilOffen().length"));n=g.evaluate("id=>({t:FOTO[id].t,mess:JSON.stringify(FOTO[id].mess),ok:FOTO[id].ok,leer:FOTO[id].leer})",ident);ok('neue Datei, Messung bleibt',n['t']!=alt['t'] and n['mess']==alt['mess'] and n['ok']==1 and not n.get('leer'))
        g.wait_for_timeout(1500);ok('danach Ruhe',g.evaluate("id=>FOTO[id].t",ident)==n['t'])
    # 2. Pinsel
    vor=g.evaluate("id=>({t:FOTO[id].t,mess:JSON.stringify(FOTO[id].mess),ok:FOTO[id].ok})",ident);g.evaluate("id=>messen(id)",ident);g.wait_for_timeout(500);g.screenshot(path=f'{Z}/ausbessern-messen.png');g.click('text=Ausbessern');bis(g,"!!document.querySelector('.abblatt')");g.wait_for_timeout(400);g.screenshot(path=f'{Z}/ausbessern-anfang.png')
    ok('Übernehmen erst nach einem Strich',g.evaluate("[...document.querySelectorAll('.mfuss .ja')].pop().disabled"))
    # Ein Punkt mitten im Tier: aus dem Umriss
    P=g.evaluate("""id=>{const f=FOTO[id],[w,x]=f.um.split(' '),h=Math.floor(x.length*4/w),bit=(a,b)=>parseInt(x[(b*w+a)>>2],16)>>(3-((b*w+a)&3))&1;let best=null,m=0;for(let b=3;b<h-3;b++)for(let a=3;a<w-3;a++){let n=0;for(let j=-3;j<4;j++)for(let i=-3;i<4;i++)n+=bit(a+i,b+j);if(n>m){m=n;best=[f.tafel[0]+(a+.5)/w*f.tafel[2],f.tafel[1]+(b+.5)/h*f.tafel[3]]}}return best}""",ident)
    lage="""([id,x,y])=>{const f=FOTO[id],r=document.querySelector('.abblatt').getBoundingClientRect(),[tx,ty,tw,th]=f.tafel,k=.16*Math.max(tw,th),X=Math.max(0,tx-k),Y=Math.max(0,ty-k),W=Math.min(f.w,tx+tw+k)-X,H=Math.min(f.h,ty+th+k)-Y;return[r.x+(x-X)/W*r.width,r.y+(y-Y)/H*r.height]}"""
    def strich(g,q):
        g.mouse.move(*q);g.mouse.down();g.mouse.move(q[0]+6,q[1]+4,steps=3);g.mouse.up()
    schleier="()=>{const c=document.querySelectorAll('.abblatt canvas')[1],d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let s=0;for(let i=3;i<d.length;i+=4)s+=d[i]>100;return s}"
    s0=g.evaluate(schleier);q=g.evaluate(lage,[ident,*P]);strich(g,q);s1=g.evaluate(schleier);ok('Wegnehmen nimmt weg',s1>s0+200);g.screenshot(path=f'{Z}/ausbessern-weg.png');g.click('text=Rückgängig');ok('Rückgängig',g.evaluate(schleier)==s0)
    strich(g,q);g.click('text=Dazunehmen');strich(g,q);ok('Dazunehmen holt zurück',g.evaluate(schleier)<s1-200);g.click('.mseite >> text=Wegnehmen');strich(g,q)
    z0=g.evaluate("new DOMMatrix(document.querySelector('.abblatt').style.transform).a");g.mouse.wheel(0,-600);g.wait_for_timeout(200);ok('Mausrad vergrößert',g.evaluate("new DOMMatrix(document.querySelector('.abblatt').style.transform).a")>z0*1.5);g.screenshot(path=f'{Z}/ausbessern-nah.png')
    ok('vorher Tier an der Stelle',g.evaluate(DECK,[ident,*P])>200);g.click('.mfuss >> text=Übernehmen');ok('zurück beim Nachmessen',bis(g,"!document.querySelector('.abblatt')&&!!document.querySelector('.mbild svg')"))
    n=g.evaluate("id=>({t:FOTO[id].t,mess:JSON.stringify(FOTO[id].mess),ok:FOTO[id].ok})",ident);ok('gespeichert, Messung bleibt',n['t']!=vor['t'] and int(n['t'][1:].split('.')[0])>=1000 and n['mess']==vor['mess'] and n['ok']==vor['ok']);ok('Loch ist im Freisteller',g.evaluate(DECK,[ident,*P])<40)
    g.evaluate("messenZu();neuzeichnen()");g.evaluate("tafelbilderSpaeter()");ok('Zeichnung folgt',bis(g,f"stilDa(FOTO['{ident}'])&&!stilOffen().length"));g.evaluate("async id=>{const f={...FOTO[id]};delete f.fv;await fotoSichern(f)}",ident);ok('Ausgebessertes wird nie neu geschnitten',g.evaluate("id=>!schnittAlt(FOTO[id])",ident))
    ok('Server hat es',g.evaluate("async id=>(await api('daten')).fotos.find(f=>f.id===id).t",ident)==n['t']);c.close()
    # 3. Handy: beide Größen, Leisten verdecken nichts
    for w,h in ((390,844),(360,740)):
        c,g=seite(w,h,True);g.evaluate("id=>messen(id)",ident);g.wait_for_timeout(500);g.screenshot(path=f'{Z}/ausbessern-handy-messen-{w}.png');g.locator('text=Ausbessern').scroll_into_view_if_needed();g.tap('text=Ausbessern');bis(g,"!!document.querySelector('.abblatt')");g.wait_for_timeout(500);g.touchscreen.tap(*g.evaluate(lage,[ident,P[0],P[1]]));g.wait_for_timeout(300);g.screenshot(path=f'{Z}/ausbessern-handy-{w}.png')
        ok(f'Handy {w}: alles im Bild',g.evaluate("document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.mseite button,.mseite input')].every(x=>{const r=x.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&r.width>0})"));ok(f'Handy {w}: Tippen malt',g.evaluate("![...document.querySelectorAll('.mfuss .tk')][0].disabled"))
        g.tap('.mfuss >> text=Abbrechen');ok(f'Handy {w}: Abbrechen ändert nichts',bis(g,"!document.querySelector('.abblatt')&&!!document.querySelector('.mbild svg')") and g.evaluate("id=>FOTO[id].t",ident)==n['t']);c.close()
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
