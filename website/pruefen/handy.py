# Handy-Bedienung: Kopf in einer Zeile, Leisten weichen beim Scrollen, Felder und Fotos nach unten wegziehen, „Zurück“ am Gerät.
# Nach seite.py. Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import sys
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut): print('ok  ' if gut else 'FEHLT',was); gut or F.append(was)
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(b_,h):
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True,storage_state='/tmp/zustand-test.json',locale='de-DE')
        # Escape erreicht nur den CloseWatcher, das ist derselbe Weg wie „Zurück“ bei Android
        c.add_init_script("addEventListener('keydown',e=>e.key==='Escape'&&e.stopImmediatePropagation(),true)")
        g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U);g.wait_for_timeout(1300);return c,g
    def wisch(c,g,x,y,dx,dy,n=8):
        d=c.new_cdp_session(g);t=lambda a,l:d.send('Input.dispatchTouchEvent',{'type':a,'touchPoints':l});t('touchStart',[{'x':x,'y':y}])
        for i in range(1,n+1): t('touchMove',[{'x':x+dx*i/n,'y':y+dy*i/n}]);g.wait_for_timeout(16)
        t('touchEnd',[]);g.wait_for_timeout(500)
    for b_,h in [(320,640),(360,740),(412,915),(768,1024),(740,360)]:
        c,g=seite(b_,h)
        for s in ['bilder','tafel','plakat']:
            g.evaluate('s=>geh(s)',s);g.wait_for_timeout(700)
            m=g.evaluate("(()=>{const r=e=>e.getBoundingClientRect(),n=r(document.querySelector('.name')),w=r($('werkz')),k=r($('kopf')),l=r(document.querySelector('nav')),R=$('reiche');return {eine:n.top>=0&&n.bottom<=k.bottom+1&&w.top>=0&&w.bottom<=k.bottom+1,frei:n.right<=w.left,unten:Math.abs(l.bottom-innerHeight)<1,breit:document.documentElement.scrollWidth<=innerWidth,reiche:R.hidden||[...R.children].every((e,i,a)=>!i||r(a[i-1]).right<=r(e).left)}})()")
            ok(f'{b_}x{h} {s}: '+', '.join(k for k in m if not m[k]) if not all(m.values()) else f'{b_}x{h} {s}',all(m.values()))
        c.close()
    c,g=seite(360,740)
    # Mehr Platz, damit auch mit wenigen Testbildern gescrollt werden kann
    g.evaluate("$('bilder').style.paddingBottom='1500px'")
    rollen=lambda y:[(g.evaluate(f'scrollBy(0,{y/8})'),g.wait_for_timeout(30)) for _ in range(8)]
    weg=lambda:g.evaluate("document.body.classList.contains('handyweg')")
    rollen(500);ok('Leisten weichen beim Herunterscrollen',weg());rollen(-120);ok('und kommen beim Hochscrollen wieder',not weg());g.evaluate('scrollTo(0,0)');g.wait_for_timeout(300)
    offen=lambda:not g.evaluate("$('feld').hidden")
    g.tap('#k-menue');g.tap('#sieb');g.wait_for_timeout(500);wisch(c,g,180,g.evaluate("$('feld').getBoundingClientRect().top")+11,0,40,20);ok('kurzer Zug lässt das Feld offen',offen())
    wisch(c,g,180,g.evaluate("$('feld').getBoundingClientRect().top")+11,0,260);ok('langer Zug schließt das Feld',not offen())
    g.tap('#k-menue');g.tap('#k-ansicht');g.wait_for_timeout(500);ok('Feld geht danach wieder ganz auf',offen() and g.evaluate("Math.abs($('feld').getBoundingClientRect().bottom-innerHeight)<1"))
    wisch(c,g,180,650,0,-250);g.wait_for_timeout(300);runter=g.evaluate("$('feld').scrollTop");wisch(c,g,180,450,0,60);ok('im Feld scrollen schließt es nicht',runter>50 and offen())
    vor=g.evaluate("$('feld').scrollTop=0,JSON.stringify([S.gross,S.abstand,S.ecken])")
    for i,a in [(i,a) for i in range(3) for a in (.2,.85)]:
        g.evaluate(f"document.querySelectorAll('#feld .schieb input')[{i}].scrollIntoView({{block:'center'}})");r=g.locator('#feld .schieb input').nth(i).bounding_box();wisch(c,g,r['x']+r['width']*a,r['y']+16,0,-120)
    ok('Scrollen über einen Regler verstellt nichts',g.evaluate('JSON.stringify([S.gross,S.abstand,S.ecken])')==vor)
    g.evaluate("document.querySelectorAll('#feld .schieb input')[2].scrollIntoView({block:'center'})");r=g.locator('#feld .schieb input').nth(2).bounding_box();e=g.evaluate('S.ecken');wisch(c,g,r['x']+r['width']*.5,r['y']+16,70,0);ok('Regler lässt sich seitlich ziehen',g.evaluate('S.ecken')!=e);g.evaluate(f'S.ecken={e};Speicher.merken()')
    g.keyboard.press('Escape');g.wait_for_timeout(300);ok('Zurück schließt das Feld',not offen() and g.evaluate("location.pathname==='/'"))
    g.tap('#k-menue');g.tap('#k-edit');g.wait_for_timeout(300);g.keyboard.press('Escape');g.wait_for_timeout(300);ok('Zurück beendet das Bearbeiten',not g.evaluate('bearbeiten'))
    g.tap('#k-menue');g.tap('#k-plus');g.wait_for_timeout(300);g.keyboard.press('Escape');g.wait_for_timeout(300);ok('Zurück schließt das Hochladen',not g.evaluate('hochAn'))
    zu=lambda:g.evaluate("$('schau').hidden")
    g.locator('#wand .bild').first.tap();g.wait_for_timeout(800);g.screenshot(path=Z+'/handy-gross.jpg',type='jpeg');ok('Zähler',g.inner_text('#handyzahl').startswith('1 / '))
    wisch(c,g,180,350,0,60,20);ok('kurzer Zug lässt das Foto offen',not zu() and g.evaluate("!$('band').children[nr].style.translate"))
    wisch(c,g,300,350,-220,10);g.wait_for_timeout(500);ok('seitlich blättert weiter',g.evaluate('nr')==1)
    wisch(c,g,180,350,0,240);ok('nach unten ziehen schließt das Foto',zu() and not g.evaluate('!!history.state?.schau'))
    g.locator('#wand .bild').first.tap();g.wait_for_timeout(700);g.evaluate('zoomStufe(3)');g.wait_for_timeout(400);wisch(c,g,180,300,0,200);ok('vergrößert schiebt der Finger nur das Bild',not zu());g.evaluate('zoomAus()');g.go_back();g.wait_for_timeout(400);ok('Zurück schließt das Foto',zu())
    g.evaluate("S.thema='hell';geh('tafel')");g.wait_for_timeout(1500);g.evaluate("(()=>{const n=document.querySelector('nav').getBoundingClientRect(),e=document.querySelector('.bz');e.style.top=parseFloat(e.style.top)+n.top+12-e.getBoundingClientRect().top+'px'})()");g.wait_for_timeout(500);g.evaluate("document.body.classList.remove('handyweg')");g.wait_for_timeout(400)
    ok('Hell: Leiste liegt über den Namen der Tafel',g.evaluate("(()=>{const n=document.querySelector('nav'),r=n.getBoundingClientRect(),L=[];for(let x=3;x<r.width;x+=9)for(let y=r.top+3;y<r.bottom;y+=6)L.push(document.elementFromPoint(x,y));return r.top<innerHeight&&L.every(e=>n.contains(e))})()"));g.screenshot(path=Z+'/handy-hell-tafel.jpg',type='jpeg')
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
