# Seite je Art prüfen: Name antippen, Fotos und Angaben, Zurück, und dass Gäste nur sehen, was sie sehen dürfen.
# Voraussetzung: pruefen/start.sh läuft und pruefen/seite.py hat Bilder hochgeladen (/tmp/zustand-test.json). Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import sys
U='http://localhost:8787';Z='/tmp/pruefung';F=[]
def ok(was,gut):
    print('ok  ' if gut else 'FEHLER',was); gut or F.append(was)
# Sechs weitere Fotos einer Art: Kopien vorhandener Testbilder mit anderen Orten und Zeiten
DAZU='''async()=>{const q=FOTOS.filter(f=>!f.id.startsWith('kopie_')),art=q.find(f=>ART[f.art].laenge).art,l=[['Texel',2023,5,14],['Erfurt',2024,6,2],['Erfurt',2025,6,21],['Nationalpark Hainich',2025,7,3],['Texel',2025,8,null],['',null,null,null]];
for(let i=0;i<l.length;i++){const f=q[i%q.length],id='kopie_'+i;for(const n of new Set([f.k,f.m,f.g,f.d].filter(Boolean))) await api('bild/'+id+'/'+n,{method:'PUT',body:await(await fetch('/bild/'+f.id+'/'+n)).blob()});
const[ort,jahr,monat,tag]=l[i],x={...f,id,art,ort,jahr,monat,tag,wo:[50.98,11.03],ok:0};delete x.t;await fotoSichern(x)}neuzeichnen(true);return art}'''
WEG='''async()=>{for(const f of FOTOS.filter(f=>f.id.startsWith('kopie_'))){await api('foto/'+f.id,{method:'DELETE'});await api('papierkorb/'+f.id,{method:'DELETE'})}S.weg=S.weg.filter(i=>!i.startsWith('kopie_'));await Speicher.senden()}'''
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(b_,h,handy=False,zustand=None):
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2,is_mobile=handy,has_touch=handy,storage_state=zustand,locale='de-DE');g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));return c,g
    s=lambda g,n:(g.wait_for_timeout(700),g.screenshot(path=f'{Z}/{n}.jpg',type='jpeg',quality=88))
    ich,m=seite(1440,900,False,'/tmp/zustand-test.json');m.goto(U);m.wait_for_selector('#wand .k img');art=m.evaluate(DAZU);link=m.evaluate("jpost('links',{name:'Test',tage:1}).then(l=>[l.nr,linkAdresse(l)])")
    try:
        soll=m.evaluate('a=>artFotos(a).length',art);ok(f'Art mit mehreren Fotos ({soll})',soll==7)
        for n,b_,h,handy,gast in [('pc',1440,900,False,False),('tablet',1024,768,False,False),('handy',390,844,True,False),('gast',390,844,True,True)]:
            c,g=seite(b_,h,handy,None if gast else '/tmp/zustand-test.json');g.goto(link[1] if gast else U);g.wait_for_selector('#wand .k img');g.wait_for_timeout(600)
            y=g.evaluate("a=>{const k=[...document.querySelectorAll('#wand .k')].filter(k=>FOTO[k.dataset.id].art===a).at(-1);k.scrollIntoView({block:'center',behavior:'instant'});k._b.click();return scrollY}",art);s(g,n+'-art-name')
            g.click('#text b button');g.wait_for_selector('#artseite .artk');s(g,n+'-art')
            ok(n+': alle Fotos der Art',g.evaluate("document.querySelectorAll('#artseite :is(.artk,.artgross)').length")==soll and g.evaluate("$('schau').hidden&&location.hash")=='#art-'+art)
            ok(n+': öffnet ganz oben',g.evaluate('scrollY')==0 and g.evaluate("getComputedStyle(document.querySelector('.artkopf dd')).color===getComputedStyle(document.body).color&&['rgb(255, 255, 255)',getComputedStyle(document.body).color].includes(getComputedStyle(document.querySelector('.artkopf h1')).color)"))
            t=g.inner_text('#artseite dl');ok(n+': Größe, Orte, Jahre und Monate',any(e in t for e in ['mm','cm']) and all(x in t for x in ['Texel','Erfurt','Nationalpark Hainich','2023 bis 2025']) and g.evaluate("document.querySelectorAll('.artmonate .an').length")>=4)
            ok(n+': passt in die Breite',g.evaluate("document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.artk,.artgross')].every(k=>k.getBoundingClientRect().right<=innerWidth)"))
            g.evaluate("scrollTo(0,1e6)");g.wait_for_timeout(500);s(g,n+'-art-unten');ok(n+': Bilder laden',g.evaluate("[...document.querySelectorAll('.artk img,.artgross img')].filter(i=>i.getBoundingClientRect().top<innerHeight).every(i=>i.complete&&i.naturalWidth>0)"))
            g.click('.artk .bild >> nth=-1');g.wait_for_timeout(400);ok(n+': Großansicht blättert nur in dieser Art',g.evaluate("a=>liste.length===$('band').children.length&&liste.every(f=>f.art===a)",art) and g.locator('#text b button').count()==0)
            g.go_back();g.wait_for_timeout(500);ok(n+': Zurück schließt erst nur das Foto',g.evaluate("$('schau').hidden&&seite")=='art');g.go_back();g.wait_for_timeout(700);ok(n+': Zurück führt an dieselbe Stelle',g.evaluate("seite==='bilder'&&$('artseite').hidden") and abs(g.evaluate('scrollY')-y)<3)
            g.go_forward();g.wait_for_timeout(500);ok(n+': Vorwärts',g.evaluate("seite")=='art');g.reload();g.wait_for_selector('#artseite .artk');g.click('#heim');g.wait_for_timeout(500);ok(n+': Neu geladen, Zurück geht zu den Bildern',g.evaluate("seite")=='bilder')
            g.evaluate("location.hash='art-gibtsnicht'");g.wait_for_timeout(400);ok(n+': Unbekannte Art zeigt die Bilder',g.evaluate("seite")=='bilder')
            if gast:
                ok('Gast: keine Koordinaten',g.evaluate("!FOTOS.some(f=>'wo' in f)&&api('daten').then(d=>!JSON.stringify(d.fotos).includes('50.98'))"))
            c.close()
        # Ein Link nur für Texel zeigt auch auf der Artseite nur Texel, und keine Zahl verrät den Rest
        nr,adr=m.evaluate("jpost('links',{name:'Texel',tage:1,auswahl:{ort:['Texel']}}).then(l=>[l.nr,linkAdresse(l)])");c,g=seite(390,844,True);g.goto(adr);g.wait_for_selector('#wand .k img');g.wait_for_timeout(500);g.click('#wand .k .bild >> nth=0');g.click('#text b button');g.wait_for_selector('.artk');t=g.inner_text('#artseite');s(g,'auswahl-art')
        ok('Auswahl-Link: nur die Auswahl',g.locator('.artk,.artgross').count()==2 and 'Texel' in t and not any(x in t for x in ['Erfurt','Hainich','2024']));c.close();m.evaluate("n=>api('links/'+n,{method:'DELETE'})",nr)
        # Ausgeblendete Fotos bleiben auch hier weg, ein einzelnes Foto sieht ordentlich aus
        m.evaluate("a=>{S.weg.push('kopie_3');neuzeichnen(true);artAuf(a)}",art);m.wait_for_timeout(500);ok('Ausgeblendetes Foto fehlt',m.locator('.artk,.artgross').count()==6 and 'Hainich' not in m.inner_text('#artseite'))
        for n,b_,h in [('pc',1440,900),('handy',390,844)]:
            m.set_viewport_size({'width':b_,'height':h});m.evaluate("a=>artAuf(ARTEN.find(x=>x.id!==a&&artHat(x.id)).id)",art);s(m,n+'-art-einzeln');ok(n+': einzelnes Foto',m.locator('.artk,.artgross').count()==1)
        m.set_viewport_size({'width':1440,'height':900});m.evaluate("S.thema='hell';neuzeichnen(true)");m.evaluate('a=>artAuf(a)',art);s(m,'pc-art-hell');m.evaluate("S.thema='dunkel'")
    finally:
        m.evaluate(WEG);m.evaluate("n=>api('links/'+n,{method:'DELETE'})",link[0])
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
