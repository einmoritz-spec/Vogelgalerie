# Einheitliches Design: Umstellung alter Stände, Startbild, Pfeil zurück, gleiche Titel und Ränder, Text nicht auf Fotos, Anmeldeseite
# Voraussetzung: pruefen/start.sh läuft und pruefen/seite.py hat Bilder hochgeladen (/tmp/zustand-test.json). Bilder landen in /tmp/pruefung.
import sys
from playwright.sync_api import sync_playwright
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut): print('ok  ' if gut else 'FEHLT',was); gut or F.append(was)
with sync_playwright() as p:
    b=p.chromium.launch()
    for n,w,h,m,rd,titel in [('pc',1440,900,False,40,68),('tablet',820,1180,True,24,40),('handy',360,740,True,16,40)]:
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=m,has_touch=m,storage_state='/tmp/zustand-test.json',locale='de-DE');g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U);g.wait_for_selector('#wand .k img');g.wait_for_timeout(600)
        s=lambda x:(g.wait_for_timeout(400),g.screenshot(path=f'{Z}/design-{n}-{x}.png'));breit=lambda:g.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        if n=='pc':
            alt="{v:2,abstand:10,ut:{an:true,wann:'immer',lage:'im',name:true,lat:true,ort:true,datum:false},buehne:{an:false,art:'galerie',doppelt:true}}"
            ok('Alter Stand wird einmal umgestellt',g.evaluate("a=>{const s=ergaenzt(a);return s.design===2&&s.buehne.hoehe==='voll'&&s.ut.lage==='unter'&&!s.ut.lat&&s.ut.ort&&s.abstand===20&&s.buehne.an&&s.buehne.art==='bild'}",g.evaluate(f'({alt})')))
            ok('Danach gilt, was eingestellt ist',g.evaluate("a=>{const s=ergaenzt({...a,design:2});return s.ut.lage==='im'&&s.ut.lat&&s.abstand===10&&!s.buehne.an}",g.evaluate(f'({alt})')))
            ok('Eigene Bühne und eigener Abstand bleiben',g.evaluate("()=>{const s=ergaenzt({abstand:4,buehne:{an:true,art:'raster',titel:'Hallo'}});return s.abstand===4&&s.buehne.art==='galerie'&&s.buehne.titel==='Hallo'}"))
            ok('Auch die Gästeansicht',g.evaluate("()=>{const s=ergaenzt({gast:{an:true,sicht:{abstand:10,ut:{lage:'im',lat:true}}}}).gast.sicht;return s.abstand===20&&s.ut.lage==='unter'&&!s.ut.lat}"))
        g.evaluate("S.buehne=kopie(GRUND.buehne);S.ut=kopie(GRUND.ut);S.alben=[{id:'adesign',titel:'Probe',text:'',bild:'',fotos:FOTOS.map(f=>f.id),privat:false}];neuzeichnen(true)")
        ok(n+': ohne Kino Artname auf dem Bild, Punkte darunter, dann die Bereiche, kein eigener Name',g.evaluate("""()=>{const r=e=>e.getBoundingClientRect(),q=x=>document.querySelector('#buehne '+x),eins=!q('h1')&&!q('.bpunkte')&&!$('buehne').innerText.includes(NAME);
            S.buehne.art='galerie';S.buehne.hoehe='mittel';neuzeichnen(true);const i=r(q('.bk')),t=r(q('.btext b')),p=r(q('.bpunkte')),l=r($('reiche'));
            const gut=eins&&!q('h1')&&q('.btext b').textContent&&t.top>i.top&&t.bottom<i.bottom&&p.top>=i.bottom-1&&p.top<i.bottom+4&&l.top>=p.bottom-1&&$('reiche').previousElementSibling.id==='auftakt';S.buehne.art='bild';S.buehne.hoehe='voll';neuzeichnen(true);return !!gut}"""));s('start')
        if n=='handy': ok('Bereiche über die ganze Breite',g.evaluate("(()=>{const m=$('rmulde').getBoundingClientRect(),l=$('rmulde').lastChild.getBoundingClientRect();return Math.round(m.left)===16&&Math.round(innerWidth-m.right)===16&&l.right>m.right-6&&getComputedStyle($('rmulde').lastChild).textAlign==='center'})()"))
        ok(n+': Namen stehen unter den Bildern',g.evaluate("[...document.querySelectorAll('#wand .k:not(.weg)')].every(k=>k.querySelector('.drauf').hidden&&k.querySelector('.ut').getBoundingClientRect().top>=k._b.getBoundingClientRect().bottom-1&&!k.querySelector('.ut i'))"))
        mass=lambda q:g.evaluate("q=>{const e=document.querySelector(q),c=getComputedStyle(e);return [Math.round(e.getBoundingClientRect().left),Math.round(parseFloat(c.fontSize))]}",q)
        ok(n+': Rand Startseite',mass('#buehne .btext')[0]==0 and g.evaluate("Math.round(document.querySelector('#buehne .btext b').getBoundingClientRect().left)")==rd and g.evaluate("Math.round(document.querySelector('#wand .k').getBoundingClientRect().left)")==rd and breit())
        for x,js,q in [('art',"artAuf(ARTEN.find(a=>!a.ohne).id)",'.arttitel h1'),('liste','artenAuf()','.alkopf h1'),('alben',"albumAuf('')",'#albseite h1'),('album',"albumAuf('adesign')",'#albseite h1')]:
            g.evaluate(js);s(x);r=mass(q);ok(f'{n}: {x} mit gleichem Rand und Titel {r}',(r==[rd,titel] or x in ('art','album') and r[0]==rd and g.evaluate("!!kinoFlaeche()") or r==[rd,60]) and breit())
            ok(f'{n}: {x} mit Pfeil zurück',g.evaluate("$('heim').textContent==='Zurück'&&document.querySelector('[data-geh=bilder]').getAttribute('aria-current')==='page'"))
        g.click('#heim');g.wait_for_timeout(400);ok(n+': vom Album zur Übersicht',g.evaluate("seite==='alben'&&!Album.id"));g.evaluate("geh('arten')");g.wait_for_timeout(300);g.click('#heim');g.wait_for_timeout(400);ok(n+': von der Artenliste zu den Bildern, Logo ist wieder da',g.evaluate("seite==='bilder'&&$('heim').textContent===NAME&&$('reiche').nextElementSibling.id==='neues'&&$('neues').nextElementSibling.id==='albreihe'"))
        g.evaluate("zeigen(liste[0].id)");s('gross');g.evaluate('zu()');g.wait_for_timeout(300);g.click('#k-menue');s('menue');g.click('#k-ansicht');s('aussehen');c.close()
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2);g=c.new_page();g.goto(U);g.wait_for_selector('#code');ok(n+': Anmeldung mit Logo',g.evaluate("fetch('/logo/stich-dunkel.webp').then(r=>r.ok)") and g.inner_text('h1')=='Moritz Müller' and breit());s('anmelden');c.close()
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
