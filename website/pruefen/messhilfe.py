# Nachmessen von Vögeln: Zeichnung, biegbare Linie, Hinweis auf Linien neben dem Tier (nach seite.py). Bilder in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import sys
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(n,x):
    print('ok  ' if x else 'FEHLT',n);x or F.append(n)
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(w,h,handy=False):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if handy else 1,is_mobile=handy,has_touch=handy,storage_state='/tmp/zustand-test.json',locale='de-DE');g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U)
        for _ in range(200):
            if g.evaluate("typeof S!=='undefined'&&document.body.classList.contains('bereit')"): break
            g.wait_for_timeout(100)
        # Nur in dieser Seite, nichts wird gespeichert: Das erste freigestellte Foto wird eine Mantelmöwe mit einem Umriss wie ein L
        g.evaluate("""()=>{fotoSichern=async()=>{};artSichern=async()=>{};Speicher.merken=()=>{};const a=ALLEID.mantelmoewe,f=FOTOS.find(f=>f.t&&f.tafel);window.F1=f;if(!ART[a.id]){ARTEN.push(a);ART[a.id]=a;}f.art=a.id;
          let x='';for(let y=0;y<40;y++)for(let i=0;i<40;i+=4)x+=[0,1,2,3].reduce((s,k)=>s*2+(i+k<8||y>=32?1:0),0).toString(16);f.um='40 '+x;const[X,Y,W,H]=f.tafel;f.mess={teil:'koerper',p:[[X+W*.1,Y+H*.05],[X+W*.95,Y+H*.9]],fein:0};}""");return c,g
    c,g=seite(1440,900)
    ok('Gerade Linie neben dem Tier fällt auf',g.evaluate("Messhilfe.daneben(F1,F1.mess)"))
    vor=g.evaluate("mitMass(F1,F1.mess)");g.evaluate("messen(F1.id)");g.wait_for_timeout(700)
    ok('Zwei Punkte zum Biegen dazu',g.evaluate("Mess.m.p.length")==4)
    ok('Gerade bleibt die Größe gleich',all(abs(x-y)<.1 for x,y in zip(vor,g.evaluate("mitMass(F1,Mess.m)"))))
    ok('Linie ist als fraglich gezeichnet',g.locator('#mess .ml1.luft').count()==1);ok('Zeichnung ist da',g.locator('.mhilfe svg').is_visible());g.screenshot(path=f'{Z}/messhilfe-pc.png')
    q=g.evaluate("(()=>{const[X,Y,W,H]=F1.tafel,m=kopie(Mess.m);m.p[1]=[X+W*.1,Y+H*.6];m.p[2]=[X+W*.12,Y+H*.9];return[Messhilfe.daneben(F1,m),mitMass(F1,m),mitMass(F1,Mess.m)]})()")
    ok('Gebogen am Tier entlang: kein Hinweis mehr',not q[0]);ok('Gebogen wird das Tier kleiner',q[1][0]<q[2][0])
    ok('Ohne Umriss kein Hinweis',not g.evaluate("Messhilfe.daneben({...F1,um:null},Mess.m)"));ok('Einzelteile bekommen keinen Hinweis',not g.evaluate("Messhilfe.daneben(F1,{...Mess.m,teil:'schwanz'})"))
    alle=[]
    for i in range(g.evaluate("teileVon(ART.mantelmoewe).length")):
        g.locator('#mess .mseite .chip').nth(i).click();g.wait_for_timeout(100);alle.append(g.evaluate("document.querySelector('.mhilfe').hidden?'':document.querySelector('.mhilfe polyline').getAttribute('points')"))
    ok('Jede Strecke hat ihre eigene Zeichnung',len({x for x in alle if x})>=6);c.close()
    frei="(()=>{const a=document.querySelector('.mhilfe').getBoundingClientRect();return[...document.querySelectorAll('#mess .mp')].every(c=>{const r=c.getBoundingClientRect();return r.right<a.left||r.left>a.right||r.bottom<a.top||r.top>a.bottom})})()"
    for w,h in ((390,844),(360,740)):
        c,g=seite(w,h,True);g.evaluate("messen(F1.id)");g.wait_for_timeout(700);r=g.evaluate("(()=>{const a=document.querySelector('.mhilfe').getBoundingClientRect(),s=document.querySelector('.mseite').getBoundingClientRect();return[a.left,a.bottom,s.top,document.documentElement.scrollWidth]})()")
        ok(f'Handy {w}: Zeichnung im Bild, nichts läuft über',r[0]>=0 and r[1]<=r[2]+1 and r[3]<=w)
        for n,l in (('fallend',[[.05,.05],[.95,.95]]),('steigend',[[.95,.05],[.02,.98]])): g.evaluate("l=>{const[X,Y,W,H]=F1.tafel;Mess.m.p=l.map(([a,b])=>[X+W*a,Y+H*b]);Mess.lege()}",l);g.wait_for_timeout(200);ok(f'Handy {w}: Zeichnung verdeckt keinen Punkt, {n}',g.evaluate(frei))
        g.screenshot(path=f'{Z}/messhilfe-handy-{w}.png');c.close()
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
