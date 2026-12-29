# Bühne auf der Startseite: Formen, Bilderwahl, Ausschnitt, Schrift, Gastansicht am PC und Handy.
# Voraussetzung: pruefen/start.sh läuft und pruefen/seite.py hat Bilder hochgeladen (/tmp/zustand-test.json). Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
from PIL import Image
import glob,os,sys
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut):
    print('ok  ' if gut else 'FEHLER',was); gut or F.append(was)
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(b_,h,handy=False,zustand='/tmp/zustand-test.json'):
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2,is_mobile=handy,has_touch=handy,storage_state=zustand,locale='de-DE');g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U);g.wait_for_timeout(1200);return c,g
    s=lambda g,n:(g.evaluate('scrollTo(0,0)'),g.wait_for_timeout(600),g.screenshot(path=f'{Z}/buehne-{n}.jpg',type='jpeg',quality=88))
    setz=lambda g,d:g.evaluate("d=>buehneAendern(b=>Object.assign(b,d))",d)
    c,g=seite(1440,900)
    if g.evaluate('FOTOS.length')<10: # Farbvarianten der gezeichneten Bilder, damit ein Raster voll wird
        os.makedirs('/tmp/testbilder2',exist_ok=True)
        for i,q in enumerate(sorted(glob.glob('/tmp/testbilder/*.jpg'))*2):
            h,s_,v=Image.open(q).convert('HSV').split();n=h.point(lambda x,i=i:(x+20+i*25)%256);Image.merge('HSV',(n,s_,v)).convert('RGB').save(f'/tmp/testbilder2/v{i}.jpg',quality=90)
        g.click('#k-menue');g.click('#k-plus');g.set_input_files('#dateien',sorted(glob.glob('/tmp/testbilder2/*.jpg')))
        while not g.evaluate("Q.length&&Q.every(q=>q.status!=='liest')"): g.wait_for_timeout(200)
        g.evaluate("Q.forEach((q,i)=>q.art||=ARTEN[i%ARTEN.length].id);hochMalen()");g.click('#hoch footer .ja');g.wait_for_timeout(800)
        while g.evaluate('laufend'): g.wait_for_timeout(300)
        g.reload();g.wait_for_timeout(1200)
    # Von vorn anfangen: ohne Bühne sieht alles aus wie vorher
    g.evaluate("S.buehne={...kopie(GRUND.buehne),an:false,art:'galerie',namen:true,doppelt:true};neuzeichnen(true)");ok('Ohne Bühne ist oben nichts',g.evaluate("$('buehne').hidden&&!$('buehne').firstChild"))
    g.click('#k-menue');g.click('#k-ansicht');g.click('text=Bühne auf der Startseite');g.click('#feld .schalt');s(g,'pc-feld');ok('Einschalten zeigt gleich Bilder',g.evaluate("document.querySelectorAll('#buehne .bk').length")==6)
    # Schrift tippen, ohne dass der Cursor verloren geht
    g.click('#feld .btexte input >> nth=0');g.keyboard.type('Natur vor der Tür');ok('Titel erscheint beim Tippen',g.inner_text('#buehne h1')=='Natur vor der Tür');g.click('#feld .btexte input >> nth=1');g.keyboard.type('Tiere und Pflanzen aus Thüringen')
    # Selbst wählen
    g.click('text=Selbst wählen');g.wait_for_timeout(300);s(g,'pc-wahl');vor=g.evaluate('S.buehne.fotos.length');g.click('#feld .kf[aria-pressed=false] >> nth=0');ok('Bild dazugenommen',g.evaluate('S.buehne.fotos.length')==vor+1 and g.evaluate("document.querySelectorAll('#buehne .bk').length")==vor+1);g.click('#feld .wfuss .ja')
    g.click('#feld .mini >> nth=0');e=g.evaluate('S.buehne.fotos[0]');g.click('#feld .btun >> text=Zurück');ok('Reihenfolge ändern',g.evaluate('S.buehne.fotos[1]')==e);g.click('#feld .btun >> text=Weg');ok('Bild weggenommen',e not in g.evaluate('S.buehne.fotos'))
    # Ausschnitt ziehen
    g.click('#feld >> text=Ein Bild');g.wait_for_timeout(300);g.mouse.move(500,300);g.mouse.down();g.mouse.move(500,380,steps=5);g.mouse.up();ok('Ausschnitt gezogen',g.evaluate("(S.buehne.punkt[buehneFotos()[0].id]||[])[1]<.5"));s(g,'pc-bild-feld')
    g.click('#feld .wfuss .ja');ok('Feld zu, Bühne wieder normal',g.evaluate("$('feld').hidden&&!$('buehne').classList.contains('stellt')"));g.wait_for_timeout(1500);g.reload();g.wait_for_timeout(1200);ok('Nach dem Neuladen noch da',g.inner_text('#buehne h1')=='Natur vor der Tür')
    s(g,'pc-bild');setz(g,{'auto':True,'art':'galerie'});s(g,'pc-galerie');g.click('.bpf.re');g.wait_for_timeout(1100);ok('Pfeil blättert',g.evaluate('Buehne.i')==1);g.click('.bpf.li');g.wait_for_timeout(1100);g.click('.bpf.li');g.wait_for_timeout(1300);ok('Rundherum',g.evaluate('Buehne.i')==5)
    g.click('#buehne .bk >> nth=5');g.wait_for_timeout(500);ok('Antippen öffnet groß',g.evaluate("!$('schau').hidden&&liste[nr].id===buehneFotos()[5].id"));g.keyboard.press('Escape');g.wait_for_timeout(500)
    setz(g,{'doppelt':False});ok('Unten nicht doppelt',g.evaluate("liste.length===FOTOS.length-6&&!liste.some(f=>buehneFotos().includes(f))"));g.evaluate("$('buehne').querySelectorAll('.bk')[Buehne.i].click()");ok('Großansicht: erst die Bühne, dann die übrigen',g.evaluate("liste.length===FOTOS.length&&liste[nr].id===buehneFotos()[Buehne.i].id"));g.keyboard.press('Escape');g.wait_for_timeout(500);ok('Danach wieder die Wand',g.evaluate("liste.length===FOTOS.length-6"));setz(g,{'doppelt':True})
    g.click('#reiche button >> nth=1');g.wait_for_timeout(1200);ok('In einem Bereich zeigt sie Bilder daraus',g.evaluate("!$('buehne').hidden&&buehneFotos().length>0&&buehneFotos().every(f=>ART[f.art].k===klasse)&&!$('buehne').querySelector('.balt')"));g.click('#heim');g.wait_for_timeout(500);ok('Startseite zeigt wieder alle',g.evaluate("!klasse&&document.querySelectorAll('#buehne .bk').length===6"));g.evaluate("geh('tafel')");ok('Tafel ohne Bühne',g.evaluate("$('buehne').hidden"));g.evaluate("geh('bilder')")
    alle=g.evaluate('S.reihe.slice(0,9)')
    for n in [2,3,4,5,6,7,8,9]: setz(g,{'art':'raster','auto':False,'fotos':alle[:n]});ok(f'Raster {n} füllt die Fläche',g.evaluate("(()=>{const d=document.querySelector('.bband').getBoundingClientRect(),g=parseFloat(getComputedStyle(document.querySelector('.bband')).columnGap);let a=0;for(const k of document.querySelectorAll('.bk')){const r=k.getBoundingClientRect();a+=(r.width+g)*(r.height+g)}return Math.abs(a/((d.width+g)*(d.height+g))-1)<.01})()"))
    setz(g,{'fotos':alle[:5]});s(g,'pc-raster');setz(g,{'rand':True,'hoehe':'hoch'});g.evaluate("S.ecken=14;neuzeichnen(true)");s(g,'pc-raster-rand');g.evaluate("S.ecken=0");setz(g,{'rand':False,'hoehe':'mittel'})
    g.click('#k-menue');g.click('#k-edit');s(g,'pc-bearbeiten');g.click('#dock >> text=Bühne');ok('Über den Stift erreichbar',g.evaluate("offen==='buehne'"));g.keyboard.press('Escape');g.click('#k-menue');g.click('#k-edit')
    setz(g,{'art':'raster','auto':False,'fotos':alle[:7]});g.set_viewport_size({'width':820,'height':1100});g.evaluate("S.thema='hell';neuzeichnen(true)");s(g,'tablet-raster');ok('Tablet passt in die Breite',g.evaluate('document.documentElement.scrollWidth<=innerWidth+1'));g.evaluate("S.thema='dunkel';neuzeichnen(true)");g.set_viewport_size({'width':1440,'height':900});g.wait_for_timeout(1200)
    # Handy, als Besitzer
    ch,h=seite(390,844,True);breit="document.documentElement.scrollWidth<=innerWidth+1"
    for a in ['bild','raster','galerie']: setz(h,{'art':a,'auto':True});s(h,'handy-'+a);ok('Handy '+a+' passt in die Breite',h.evaluate(breit))
    for n in range(2,10): setz(h,{'art':'raster','auto':False,'fotos':alle[:n]});ok(f'Handy Raster {n} ohne Lücke',h.evaluate("(()=>{const d=document.querySelector('.bband').getBoundingClientRect(),g=parseFloat(getComputedStyle(document.querySelector('.bband')).columnGap);let a=0;for(const k of document.querySelectorAll('.bk')){const r=k.getBoundingClientRect();a+=(r.width+g)*(r.height+g)}return Math.abs(a/((d.width+g)*(d.height+g))-1)<.01})()"))
    setz(h,{'art':'galerie','auto':True});h.evaluate('buehneAuf()');s(h,'handy-feld');h.evaluate("Buehne.wahl=true;inhalt()");s(h,'handy-wahl');h.evaluate('schliess()');h.wait_for_timeout(1200)
    # Gast sieht dasselbe, ohne Knöpfe
    code=h.evaluate("api('zugang').then(z=>z.code)");cg,q=seite(390,844,True,None);q.evaluate("code=>fetch('/api/anmelden',{method:'POST',body:JSON.stringify({code})})",code);q.goto(U);q.wait_for_timeout(1500);s(q,'handy-gast')
    ok('Gast sieht die Bühne',q.evaluate("!besitzer()&&document.querySelectorAll('#buehne .bk').length===6&&document.querySelector('#buehne img').naturalWidth>0"));q.click('#k-menue');ok('Gast kann sie nicht ändern',q.locator('text=Bühne auf der Startseite').count()==0)
    q.keyboard.press('Escape');q.evaluate("document.querySelector('.bband').scrollBy({left:390,behavior:'instant'})");q.wait_for_timeout(400);ok('Wischen zählt mit',q.evaluate('Buehne.i')==1);q.click('#buehne .bk >> nth=1');q.wait_for_timeout(500);ok('Gast öffnet groß',q.evaluate("!$('schau').hidden"))
    g.reload();g.wait_for_timeout(1200) # das Handy hat inzwischen geändert, sonst käme die Frage aus abgleich.js
    g.evaluate("S.buehne=kopie(GRUND.buehne);Speicher.senden()");g.wait_for_timeout(500);b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
