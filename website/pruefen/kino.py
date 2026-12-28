# Kino: das Startbild füllt den Schirm, Kopf und Bereiche liegen darauf, beim Herunterscrollen bekommen sie wieder ihren Grund. Hell und dunkel, Besitzer und Gast
# Voraussetzung: pruefen/start.sh läuft und pruefen/seite.py hat Bilder hochgeladen (/tmp/zustand-test.json). Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut): print('ok  ' if gut else 'FEHLT',was); gut or F.append(was)
with sync_playwright() as p:
    b=p.chromium.launch()
    for n,w,h,m in [('pc',1440,900,False),('tablet',820,1180,True),('handy',360,740,True),('quer',740,360,True)]:
        c=b.new_context(viewport={'width':w,'height':h},is_mobile=m,has_touch=m,storage_state='/tmp/zustand-test.json',locale='de-DE');g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U);g.wait_for_selector('#wand .k img',state='attached');g.wait_for_timeout(500)
        for art in ['bild','galerie']:
            for thema in ['dunkel','hell']:
                g.evaluate("([a,t])=>{S.thema=t;S.buehne={...kopie(GRUND.buehne),art:a};scrollTo(0,0);neuzeichnen(true)}",[art,thema]);g.wait_for_timeout(350);x=f'{n}, {art}, {thema}: '
                r=g.evaluate("(()=>{const q=e=>e.getBoundingClientRect(),B=q(document.querySelector('.bband')),R=q($('rmulde')),t=q(document.querySelector('.btext b')),P=document.querySelector('.bpunkte'),lat=document.querySelector('.btext i');return {b:[B.top,B.height,B.width],r:[R.top,R.bottom],name:[t.top,t.bottom],kopf:q($('kopf')).bottom,p:P&&P.children.length?[q(P).top,q(P).bottom]:null,lat:lat?q(lat).bottom:t.bottom,breit:document.documentElement.scrollWidth,farbe:getComputedStyle($('k-menue')).color,k:document.body.className}})()")
                ok(x+'Bild füllt den Schirm',abs(r['b'][0])<1 and abs(r['b'][1]-h)<2 and r['b'][2]==w and r['breit']<=w+1);ok(x+'Bereiche unten im Bild',h-60<r['r'][1]<h)
                ok(x+'nichts überlappt',r['kopf']<=r['name'][0] and r['lat']<=(r['p'] or r['r'])[0] and (not r['p'] or r['p'][1]<r['r'][0]));ok(x+'Kopf weiß auf dem Bild',r['farbe']=='rgb(255, 255, 255)' and 'aufbild' in r['k'])
                g.screenshot(path=f'{Z}/kino-{n}-{art}-{thema}.png');g.evaluate("$('bilder').style.minHeight='4000px';scrollTo({top:innerHeight*2,behavior:'instant'})");g.wait_for_timeout(250);g.evaluate("scrollBy(0,-60)");g.wait_for_timeout(500)
                ok(x+'weiter unten mit Grund',g.evaluate("document.body.classList.contains('kino')&&!document.body.classList.contains('aufbild')") and (g.evaluate("getComputedStyle($('k-menue')).color")!='rgb(255, 255, 255)'));g.evaluate("$('bilder').style.minHeight=''")
        ok(f'{n}: Neues steht unter dem Bild',g.evaluate("$('neues').previousElementSibling===$('reiche')"))
        g.evaluate("scrollTo(0,0);S.buehne.titel='Natur vor der Tür';neuzeichnen(true)");g.wait_for_timeout(200);ok(f'{n}: eigener Titel oben im Bild',g.evaluate("(()=>{const h=document.querySelector('.bunter h1').getBoundingClientRect();return h.top>=$('kopf').offsetHeight&&h.bottom<innerHeight})()"));g.screenshot(path=f'{Z}/kino-{n}-titel.png');g.evaluate("S.buehne.titel='';neuzeichnen(true)")
        # Andere Seiten und andere Formen haben ihren gewohnten Kopf
        g.evaluate("geh('tafel')");g.wait_for_timeout(400);ok(f'{n}: Größenvergleich ohne Kino',g.evaluate("!document.body.classList.contains('kino')&&!document.body.classList.contains('aufbild')"));g.evaluate("geh('bilder')");g.wait_for_timeout(400);ok(f'{n}: zurück im Kino',g.evaluate("document.body.classList.contains('aufbild')"))
        for was,js in [('Raster',"S.buehne.art='raster'"),('Mit Rand',"S.buehne.art='bild';S.buehne.rand=true"),('Mittel',"S.buehne.rand=false;S.buehne.hoehe='mittel'"),('Bühne aus',"S.buehne.an=false")]:
            g.evaluate(f"{js};neuzeichnen(true)");g.wait_for_timeout(150);ok(f'{n}: {was} wie bisher',g.evaluate("!document.body.classList.contains('kino')&&!document.body.classList.contains('aufbild')&&$('buehne').previousElementSibling===$('neues')"))
        c.close()
    b.close()
print('Fehler:',F or 'keine')
raise SystemExit(bool(F))
