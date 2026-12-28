# Pille in den Umschaltern (Bereiche und Bilder/Größenvergleich): gleitet ohne Rückwärtssprung, lässt sich ziehen, Text ist nicht markierbar
# Voraussetzung: pruefen/start.sh läuft und pruefen/seite.py hat Bilder hochgeladen (/tmp/zustand-test.json). Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut): print('ok  ' if gut else 'FEHLT',was); gut or F.append(was)
LAGE="q=>[...document.querySelectorAll(q+' button')].map(b=>{const r=b.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width]})"
PILLE="q=>{const r=document.querySelector(q+' i').getBoundingClientRect();return [r.left+r.width/2,r.width]}"
WEG="""async([q,n])=>{const i=document.querySelector(q+' i'),l=[];let lauf=true;const m=()=>{l.push(i.getBoundingClientRect().left);lauf&&requestAnimationFrame(m)};m();document.querySelectorAll(q+' button')[n].click();await new Promise(r=>setTimeout(r,1000));lauf=false;return l}"""
with sync_playwright() as p:
    b=p.chromium.launch()
    for n,w,h,m in [('pc',1440,900,False),('tablet',820,1180,True),('handy',360,740,True)]:
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=m,has_touch=m,storage_state='/tmp/zustand-test.json',locale='de-DE');g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U);g.wait_for_selector('#wand .k img');g.wait_for_timeout(800)
        g.evaluate("S.buehne.hoehe='flach';neuzeichnen(true)");g.wait_for_timeout(300);cdp=c.new_cdp_session(g)
        def finger(t,x=0,y=0): cdp.send('Input.dispatchTouchEvent',{'type':'touch'+t,'touchPoints':[] if t in('End','Cancel') else [{'x':x,'y':y}]}) if m else {'Start':lambda:(g.mouse.move(x,y),g.mouse.down()),'Move':lambda:g.mouse.move(x,y),'End':g.mouse.up}[t]()
        def ziehen(q,von,bis,name=''):
            l=g.evaluate(LAGE,q);a,e=l[von],l[bis];finger('Start',a[0],a[1]);S=12
            for i in range(1,S+1): finger('Move',a[0]+(e[0]-a[0])*i/S,a[1]);g.wait_for_timeout(16)
            g.wait_for_timeout(250);x=g.evaluate(PILLE,q);folgt=abs(x[0]-e[0])<4 and g.evaluate("q=>document.querySelector(q).classList.contains('zieht')",q)
            name and g.screenshot(path=f'{Z}/ziehen-{n}-{name}.png');finger('End');return folgt
        sitzt=lambda q:g.evaluate("q=>{const r=e=>e.getBoundingClientRect(),i=r(document.querySelector(q+' i')),b=r(document.querySelector(q+' [aria-current]'));return Math.abs(i.left-b.left)<1&&Math.abs(i.width-b.width)<1}",q)
        for i in [1,2,0]:
            l=g.evaluate(WEG,['#rmulde',i]);d=[y-x for x,y in zip(l,l[1:]) if abs(y-x)>.2];ok(f'{n}: Tippen auf {i}, gleitet in eine Richtung ({len(d)} Schritte)',len(d)>4 and (all(x>0 for x in d) or all(x<0 for x in d)) and sitzt('#rmulde'))
        ks=g.evaluate("[...document.querySelectorAll('#rmulde button')].map(b=>b.dataset.k)");z=len(ks)-1
        ok(n+': Pille folgt dem Finger',ziehen('#rmulde',0,z,'bereiche'));g.wait_for_timeout(1100);ok(n+': Loslassen wählt den Bereich',g.evaluate('klasse')==ks[z] and g.evaluate("liste.length>0&&liste.every(f=>ART[f.art].k===klasse)") and sitzt('#rmulde'))
        ok(n+': zurückziehen',ziehen('#rmulde',z,0));g.wait_for_timeout(1100);ok(n+': wieder alle',g.evaluate('klasse')=='' and sitzt('#rmulde'))
        # Nur halb gezogen: bleibt, wo sie war
        l=g.evaluate(LAGE,'#rmulde');finger('Start',*l[0][:2]);[finger('Move',l[0][0]+x,l[0][1]) for x in(4,8,12)];g.wait_for_timeout(120);finger('End');g.wait_for_timeout(900);ok(n+': kurz gezogen, springt zurück',g.evaluate('klasse')=='' and sitzt('#rmulde'))
        # Umschalter im Kopf
        ok(n+': Kopf, Pille folgt',ziehen('#wechsel',0,1,'kopf'));g.wait_for_timeout(1300);ok(n+': Größenvergleich ist da',g.evaluate("seite==='tafel'&&!$('tafel').hidden&&location.hash.length>1&&getComputedStyle(document.querySelector('main')).opacity==='1'") and sitzt('#wechsel'));g.screenshot(path=f'{Z}/ziehen-{n}-tafel.png')
        if g.evaluate("!!$('rmulde')&&$('rmulde').querySelectorAll('button').length>1"):
            a=g.evaluate("[...document.querySelectorAll('#rmulde button')].findIndex(b=>b.hasAttribute('aria-current'))");e=0 if a else 1;ok(n+': im Größenvergleich ziehen',ziehen('#rmulde',a,e));g.wait_for_timeout(1300);ok(n+': dort gewählt',g.evaluate("e=>Reich===$('rmulde').querySelectorAll('button')[e].dataset.k",e) and sitzt('#rmulde'))
        g.go_back();g.wait_for_timeout(700);ok(n+': Zurück geht zu den Bildern',g.evaluate('seite')=='bilder' and sitzt('#wechsel'))
        g.click('#wechsel >> text=Größenvergleich');g.click('#wechsel >> text=Bilder');g.wait_for_timeout(1300);ok(n+': schnell hin und her',g.evaluate("seite==='bilder'&&getComputedStyle(document.querySelector('main')).opacity==='1'") and sitzt('#wechsel'))
        # Text
        g.evaluate("getSelection().selectAllChildren(document.body)");ok(n+': Nichts ist markierbar',g.evaluate("[...document.querySelectorAll('main *,#kopf *')].every(e=>getComputedStyle(e).userSelect!=='text')"))
        if m: # viele Bereiche: neben der Pille schiebt der Finger die Leiste, an der Pille zieht er sie
            g.evaluate("$('rmulde').style.maxWidth='170px';$('rmulde').style.flex='none'");g.wait_for_timeout(200);g.evaluate("$('rmulde').querySelector('[aria-current]').removeAttribute('aria-current');$('rmulde').querySelector('button').setAttribute('aria-current','true')");g.wait_for_timeout(600)
            r=g.evaluate("(r=>[r.left,r.right,r.top+r.height/2])($('rmulde').getBoundingClientRect())");l=g.evaluate(LAGE,'#rmulde');finger('Start',*l[0][:2])
            for x in range(1,9): finger('Move',l[0][0]+(r[1]-10-l[0][0])*x/8,r[2]);g.wait_for_timeout(16)
            g.wait_for_timeout(900);ok(n+': am Rand rollt die Leiste mit',g.evaluate("$('rmulde').scrollLeft")>10);finger('End');g.wait_for_timeout(1000);ok(n+': und wählt den letzten',g.evaluate('klasse')==ks[-1])
        c.close()
    b.close()
print('Fehler:',F or 'keine')
raise SystemExit(bool(F))
