# Umschalten zwischen Alle, Vögel, Insekten … auf der Startseite: nichts springt, Leiste und Bühne bleiben stehen, nach unten gerollt beginnt der Bereich vorn
# Voraussetzung: pruefen/start.sh läuft und pruefen/seite.py hat Bilder hochgeladen (/tmp/zustand-test.json). Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut): print('ok  ' if gut else 'FEHLT',was); gut or F.append(was)
# Lage der Leiste in jedem Bild, während umgeschaltet wird
LAGE="""async k=>{const R=$('reiche'),l=new Set();let lauf=true;const m=()=>{l.add(Math.round(R.getBoundingClientRect().top));lauf&&requestAnimationFrame(m)};m();document.querySelector(`#rmulde [data-k="${k}"]`).click();await new Promise(r=>setTimeout(r,900));lauf=false;return [...l]}"""
with sync_playwright() as p:
    b=p.chromium.launch()
    for n,w,h,m in [('pc',1440,900,False),('tablet',820,1180,True),('handy',360,740,True)]:
        c=b.new_context(viewport={'width':w,'height':h},is_mobile=m,has_touch=m,storage_state='/tmp/zustand-test.json',locale='de-DE');g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U);g.wait_for_selector('#wand .k img');g.wait_for_timeout(600)
        for art in ['bild','galerie']:
            g.evaluate("a=>{S.buehne={...kopie(GRUND.buehne),art:a,hoehe:'hoch'};S.alben=[{id:'aprobe',titel:'Probe',text:'',bild:'',fotos:FOTOS.map(f=>f.id),privat:false}];neuzeichnen(true)}",art);g.wait_for_timeout(300)
            for k in g.evaluate("[...klassenDa(),'']"):
                l=g.evaluate(LAGE,k);ok(f'{n}, {art}: {k or "alle"} ohne Sprung {l}',len(l)==1 and g.evaluate("k=>klasse===k&&!$('buehne').hidden&&(!k||buehneFotos().every(f=>ART[f.art].k===k))&&!$('buehne').querySelector('.balt')&&liste.length>0",k))
            g.screenshot(path=f'{Z}/umschalten-{n}-{art}.png')
        if m:
            # Klebt die Leiste oben, bleibt sie dort und die Bilder beginnen direkt darunter
            g.evaluate("$('bilder').style.minHeight='4000px'");g.evaluate("scrollTo({top:2500,behavior:'instant'})");g.wait_for_timeout(200);g.evaluate("scrollBy(0,-60)");g.wait_for_timeout(500);g.evaluate("$('bilder').style.minHeight=''");l=g.evaluate(LAGE,g.evaluate('klassenDa()[0]'))
            ok(f'{n}: weiter unten bleibt die Leiste oben {l}',len(l)==1 and g.evaluate("Math.abs($('bilder').getBoundingClientRect().top-$('reiche').getBoundingClientRect().bottom)<2"))
        c.close()
    b.close()
print('Fehler:',F or 'keine')
raise SystemExit(bool(F))
