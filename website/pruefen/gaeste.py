# Gästeansicht: einstellen, dabei sehen wie ein Gast, und prüfen, dass Gäste genau das bekommen.
# Voraussetzung: pruefen/start.sh läuft und pruefen/seite.py hat Bilder hochgeladen (/tmp/zustand-test.json), am besten nach buehne.py (mehr Bilder). Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import sys
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut):
    print('ok  ' if gut else 'FEHLER',was); gut or F.append(was)
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(b_,h,handy=False,zustand='/tmp/zustand-test.json'):
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2,is_mobile=handy,has_touch=handy,storage_state=zustand,locale='de-DE');g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U);g.wait_for_timeout(1200);return c,g
    s=lambda g,n:(g.wait_for_timeout(700),g.screenshot(path=f'{Z}/gaeste-{n}.jpg',type='jpeg',quality=88))
    ruhe=lambda g:g.evaluate("(async()=>{for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,100));if(!Speicher.offen())return}})()")
    BILD="""(()=>({fotos:FOTOS.map(f=>f.id).sort().join(),liste:liste.map(f=>f.id).join(),wand:[...kacheln].filter(([,k])=>!k.classList.contains('weg')).map(([i,k])=>i+k.style.transform+k.style.width+k.style.height).sort().join('|'),
      kopf:$('heim').textContent,titel:$('titel').hidden?'':$('titel').innerText,werkz:[...$('werkz').children].map(x=>x.id).join(),menue:menueTeile().map(t=>[...t.children].map(x=>x.id||x.innerText)).join()+filterZeigen(),suche:Suche.da().join(),nav:[...document.querySelectorAll('nav button')].filter(x=>x.offsetWidth).map(x=>x.dataset.geh).join(),reiche:$('reiche').hidden?'':$('reiche').innerText,mehr:$('gastmehr').hidden?'':$('gastmehr').textContent,buehne:[...document.querySelectorAll('#buehne .bk')].map(k=>k._f.id).join(),thema:document.documentElement.dataset.thema}))()"""
    def gleich(n,o,g):
        a,c=o.evaluate(BILD),g.evaluate(BILD); d=[k for k in a if a[k]!=c[k]]; ok(n+': Gast sieht genau die Vorschau'+(f' (anders: {[(k,a[k][:90],c[k][:90]) for k in d]})' if d else ''),not d)
    c,g=seite(1440,900);g.evaluate("S.gast=kopie(GRUND.gast);S.buehne={...kopie(GRUND.buehne),an:false};S.thema='dunkel';S.weg=[];Speicher.merken();neuzeichnen(true)");ruhe(g);meins=g.evaluate("JSON.stringify([S.reihe,S.layout,S.weg,S.thema,S.buehne])")
    code=g.evaluate("api('zugang').then(z=>z.code)")
    def gast(b_=1440,h=900,handy=False,link=None):
        c,q=seite(b_,h,handy,None)
        if link: q.goto(link)
        else: q.evaluate("code=>fetch('/api/anmelden',{method:'POST',body:JSON.stringify({code})})",code);q.goto(U)
        q.wait_for_timeout(1800);return c,q
    cq,q=gast();ok('Ohne Einrichtung wie beim Besitzer',q.evaluate("!S.gast.an&&S.layout==='mosaik'&&$('titel').hidden"))
    g.click('#k-menue');g.click('#k-teilen');g.click('text=Gästeansicht');s(g,'pc-feld');ok('Vorschau ohne Stift und Hochladen',g.evaluate("Gast.an&&!menueTeile().some(t=>t.querySelector('#k-edit,#k-plus'))&&!document.body.classList.contains('mein')"))
    gleich('Anfang',g,q);ok('Nur ansehen ändert nichts',g.evaluate("!Echt.gast.an"))
    g.click('#feld .btexte input >> nth=1');g.keyboard.type('Willkommen');ok('Überschrift beim Tippen',g.inner_text('#titel h1')=='Willkommen' and g.evaluate("document.activeElement.value")=='Willkommen')
    g.fill('#feld .btexte input >> nth=0','Moritz fotografiert');g.fill('#feld .btexte input >> nth=2','Vögel, Insekten und mehr')
    N=g.evaluate('FOTOS.length');g.click('text=Welche Bilder');g.wait_for_timeout(400);s(g,'pc-wahl');weg=g.evaluate("document.querySelector('#feld .kf')._f.id");g.click('#feld .kf >> nth=0');ok('Bild abgewählt',g.evaluate("i=>FOTOS.length===Gast.fotos.length-1&&!FOTO[i]&&document.querySelector('#feld .kf').getAttribute('aria-pressed')==='false'",weg));g.click('#feld .wfuss .ja')
    g.click('text=Nur die ersten');ok('Anzahl begrenzt',g.evaluate("liste.length===Math.min(12,FOTOS.length)"));g.evaluate("gastAendern(g=>{g.zahl=5})");ok('Fünf Bilder und Knopf',g.evaluate("liste.length===5&&!$('gastmehr').hidden"))
    g.click('#feld .chip >> text=Größe');g.click('#feld .chip >> text=Zeit');ok('Filter weg',g.evaluate("(m=>!m.includes('cm')&&!m.includes('zeit')&&m.includes('art'))(filterZeigen())"));g.click('#feld .reihe >> text=Hell')
    g.evaluate("$('feld').scrollTop=520");s(g,'pc-feld2');g.click('#feld .wfuss .ja');s(g,'pc-vorschau');ruhe(g);q.reload();q.wait_for_timeout(1800);s(q,'pc-gast');gleich('Eingestellt',g,q)
    ok('Abgewähltes Bild gibt der Server nicht heraus',q.evaluate("i=>fetch('/api/daten').then(r=>r.json()).then(d=>!d.fotos.some(f=>f.id===i)&&!d.stand.plakate&&!d.stand.gast.sicht)",weg));k=g.evaluate("i=>bildK(Gast.fotos.find(f=>f.id===i))",weg);ok('Auch nicht als Datei',q.evaluate("k=>fetch(k).then(r=>r.status)",k) in (403,404))
    q.click('#gastmehr');q.wait_for_timeout(500);ok('Knopf zeigt den Rest',q.evaluate("liste.length===FOTOS.length&&$('gastmehr').hidden"));q.click('#heim');q.wait_for_timeout(300);ok('Startseite wieder kurz',q.evaluate('liste.length')==5)
    # Einzelne Größe und Reihenfolge
    g.click('#gastleiste >> text=Anordnen');g.click('#wand .k:not(.weg) >> nth=2');g.click('#dock .groessen button[title=Groß]');g.wait_for_timeout(700);s(g,'pc-anordnen');g.click('#dock .ja');ruhe(g);ok('Eigene Größe nur für Gäste',g.evaluate("S.layout==='frei'&&Echt.layout==='mosaik'"));q.reload();q.wait_for_timeout(1800);gleich('Angeordnet',g,q)
    g.click('#gastleiste >> text=Anordnen');g.click('#dock >> text=Zurücksetzen');ok('Zurücksetzen holt Abgewähltes nicht zurück',g.evaluate("i=>!FOTO[i]&&S.layout==='mosaik'",weg));g.click('#dock .ja')
    # Bühne nur für Gäste
    g.click('#gastleiste >> text=Einstellen');g.click('#feld >> text=Bühne');g.click('#feld .schalt');g.evaluate("buehneAendern(b=>{b.titel='Hallo'})");g.click('#feld .wfuss .ja');ruhe(g);q.reload();q.wait_for_timeout(1800);gleich('Bühne',g,q);s(q,'pc-gast-buehne');ok('Bühne beim Besitzer aus',g.evaluate('!Echt.buehne.an'))
    # Alles abschalten
    g.evaluate("gastAendern(g=>{g.reiche=g.tafel=g.karte=g.ansicht=g.mehr=g.liste=false;for(const k in g.filter)g.filter[k]=false})");ruhe(g);q.reload();q.wait_for_timeout(1800);gleich('Alles abgeschaltet',g,q);ok('Keine Knöpfe mehr',q.evaluate("!$('werkz').children.length&&$('reiche').hidden&&!!$('gastraus')"));s(q,'pc-gast-karg')
    q.goto(U+'#echte-groesse');q.wait_for_timeout(700);ok('Echte Größe gesperrt',q.evaluate("seite==='bilder'"));q.evaluate("zeigen(liste[0].id)");ok('Ort ohne Filter nicht anklickbar',q.evaluate("!document.querySelector('.ortz')"))
    # Verlassen: beim Besitzer ist alles wie vorher
    g.click('#gastleiste >> text=Beenden');ok('Beim Besitzer unverändert',g.evaluate("JSON.stringify([S.reihe,S.layout,S.weg,S.thema,S.buehne])")==meins and g.evaluate("S===Echt&&menueTeile().some(t=>t.querySelector('#k-edit'))&&!$('gastleiste')&&FOTOS.length")==N);ruhe(g);g.reload();g.wait_for_timeout(1300);ok('Nach dem Neuladen auch',g.evaluate("JSON.stringify([S.reihe,S.layout,S.weg,S.thema,S.buehne])")==meins and g.evaluate("S.gast.an&&S.gast.sicht.weg.length")==1)
    # Eigene Einstellung eines Gastes gilt, bis der Besitzer etwas ändert
    g.evaluate("gastAuf();gastAendern(g=>{g.reiche=g.tafel=g.karte=g.ansicht=g.mehr=g.liste=true;for(const k in g.filter)g.filter[k]=true})");ruhe(g);q.goto(U);q.reload();q.wait_for_timeout(1500);q.evaluate("still(s=>{s.thema='schwarz'})");q.reload();q.wait_for_timeout(1500);ok('Gast darf umstellen',q.evaluate('S.thema')=='schwarz');g.evaluate("still(s=>{s.thema='dunkel'})");ruhe(g);q.reload();q.wait_for_timeout(1500);ok('Neue Vorgabe gilt wieder',q.evaluate('S.thema')=='dunkel')
    # Neue Bilder erst nach Freigabe: ein dem Stand unbekanntes Foto bleibt verborgen
    g.evaluate("gastAendern(g=>{g.neue=false})");ruhe(g);neu=g.evaluate("FOTOS[3].id");g.evaluate("i=>{const s=kopie(Echt);s.gast.sicht.reihe=s.gast.sicht.reihe.filter(x=>x!==i);return fetch('/api/stand?nr='+Speicher.nr,{method:'PUT',body:JSON.stringify(s)})}",neu);q.reload();q.wait_for_timeout(1500);ok('Neues Bild wartet auf Freigabe',q.evaluate("i=>!FOTO[i]&&FOTOS.length>0",neu));g.reload();g.wait_for_timeout(1300);ok('Beim Einstellen abgewählt',g.evaluate("i=>{gastAuf();return S.weg.includes(i)&&!FOTO[i]}",neu))
    # Link mit eigener Auswahl: das ausdrücklich Gewählte ist dabei, ohne Grenze
    g.evaluate('gastEnde()');l=g.evaluate("i=>jpost('links',{name:'t',tage:1,auswahl:{f:[i,...FOTOS.filter(f=>f.id!==i).slice(0,6).map(f=>f.id)]}})",weg);cl,r=gast(link=U+'#link='+l['geheim']);ok('Link für einzelne Bilder zeigt sie alle',r.evaluate("i=>!!FOTO[i]&&FOTOS.length===7&&liste.length===6&&$('buehne').innerText.includes('Hallo')",weg));g.evaluate("n=>api('links/'+n,{method:'DELETE'})",l['nr']);cl.close()
    # Handy
    g.evaluate("gastAuf();S.buehne.an=false;gastAendern(g=>{g.neue=true;g.zahl=8})");ruhe(g);breit='document.documentElement.scrollWidth<=innerWidth+1'
    for w,h in [(360,740),(390,844)]:
        ch,m=seite(w,h,True);m.click('#k-menue');m.click('#k-teilen');m.click('text=Gästeansicht');s(m,f'handy{w}-feld');m.click('text=Welche Bilder');s(m,f'handy{w}-wahl');m.click('#feld .wfuss .ja');m.evaluate("$('feld').scrollTop=9999");s(m,f'handy{w}-feld2');m.click('#feld .wfuss .ja');s(m,f'handy{w}-vorschau');ok(f'Handy {w}: Vorschau passt in die Breite',m.evaluate(breit));r_=m.evaluate("(()=>{const r=$('gastleiste').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})()");ok(f'Handy {w}: Leiste passt',r_);m.evaluate('gastFeld()');ok(f'Handy {w}: Feld passt',m.evaluate("$('feld').offsetWidth===innerWidth&&$('feld').scrollWidth<=$('feld').clientWidth"));m.evaluate('schliess()')
        cg,k=gast(w,h,True);gleich(f'Handy {w}',m,k);s(k,f'handy{w}-gast');k.evaluate('scrollTo(0,99999)');s(k,f'handy{w}-gast-ende');k.evaluate("scrollTo(0,0)");k.click('#k-menue');k.click('#sieb');s(k,f'handy{w}-gast-filter');ch.close();cg.close()
    # Zurück auf Anfang
    g.reload();g.wait_for_timeout(1300);g.evaluate('gastAuf()');g.evaluate("$('feld').scrollTop=9999");g.click('text=Wie bei mir');g.click('text=Wirklich alles?');ruhe(g);q.reload();q.wait_for_timeout(1500);ok('Wieder wie beim Besitzer',q.evaluate("i=>!S.gast.an&&!!FOTO[i]&&$('titel').hidden",weg));g.evaluate('gastEnde()');ruhe(g)
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
