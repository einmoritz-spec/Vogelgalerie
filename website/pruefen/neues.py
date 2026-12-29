# „Neu seit deinem letzten Besuch“ und Artenliste: was Gäste sehen, was ein Link für eine Auswahl nicht verrät, Abschalten in der Gästeansicht.
# Direkt nach seite.py (braucht deren Bilder und /tmp/zustand-test.json). Räumt hinter sich auf. Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import sys,time
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut):
    print('ok  ' if gut else 'FEHLER',was); gut or F.append(was)
DAZU='''async([id,ort,jahr,nr])=>{const f=FOTOS.filter(f=>!f.id.startsWith('neu_'))[nr];for(const n of new Set([f.k,f.m,f.g,f.d].filter(Boolean))) await api('bild/'+id+'/'+n,{method:'PUT',body:await(await fetch('/bild/'+f.id+'/'+n)).blob()});
const x={...f,id,ort,jahr,monat:5,tag:14,ok:0};delete x.t;await fotoSichern(x);neuzeichnen(true);return f.art}'''
WEG='''async()=>{for(const f of [...FOTOS].filter(f=>f.id.startsWith('neu_'))){await api('foto/'+f.id,{method:'DELETE'});await api('papierkorb/'+f.id,{method:'DELETE'})}S.weg=S.weg.filter(i=>!i.startsWith('neu_'));S.gast=kopie(GRUND.gast);await Speicher.senden()}'''
REIHE="$('neues').hidden?'':neuesFotos().map(f=>f.id).sort().join()"
ALT="Object.keys(localStorage).filter(k=>k.startsWith('natur-besuch-')).forEach(k=>{const d=JSON.parse(localStorage[k]);d.zeit-=5*36e5;localStorage[k]=JSON.stringify(d)})"
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(w=360,h=740,handy=True,zustand=None):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=handy,has_touch=handy,storage_state=zustand,locale='de-DE');g=c.new_page();g.set_default_timeout(12000);g.on('pageerror',lambda e:F.append(str(e)[:300]));return c,g
    def auf(g,adr=U):
        g.goto('about:blank');g.goto(adr);g.wait_for_selector('#wand .k img');g.wait_for_timeout(500)
    s=lambda g,n:(g.wait_for_timeout(500),g.screenshot(path=f'{Z}/neues-{n}.jpg',type='jpeg',quality=88))
    ruhe=lambda g:g.evaluate("(async()=>{for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,100));if(!Speicher.offen())return}})()")
    ci,m=seite(1440,900,False,'/tmp/zustand-test.json');auf(m);m.evaluate(WEG);link=lambda a:m.evaluate("a=>jpost('links',{name:'Test',tage:1,auswahl:a}).then(l=>[l.nr,linkAdresse(l)])",a);L=[link(None),link({'ort':['Texel']})]
    try:
        # Erster Besuch: nichts ist neu. Danach nur, was dazukam
        c,g=seite();auf(g,L[0][1]);ok('Erster Besuch: keine Reihe',g.evaluate(REIHE)=='' and g.evaluate("Object.keys(localStorage).some(k=>k.startsWith('natur-besuch-'))"))
        time.sleep(1.1);T=int(time.time());time.sleep(1.1);m.evaluate(DAZU,['neu_a','Texel',2023,0]);m.evaluate(DAZU,['neu_b','Erfurt',2024,1]);m.evaluate(DAZU,['neu_c','Texel',2022,2]);m.evaluate("S.weg.push('neu_c');Speicher.merken()");ruhe(m)
        g.evaluate(ALT);auf(g);ok('Zweiter Besuch: nur die neuen, Ausgeblendetes nicht',g.evaluate(REIHE)=='neu_a,neu_b');s(g,'handy')
        ok('Reihe passt in die Breite',g.evaluate('document.documentElement.scrollWidth<=innerWidth'));auf(g);ok('Bleibt während des Besuchs',g.evaluate(REIHE)=='neu_a,neu_b')
        g.click('.nbk >> nth=0');g.wait_for_timeout(300);ok('Großansicht blättert durch die neuen',g.evaluate("liste.map(f=>f.id).sort().join()")=='neu_a,neu_b');g.go_back();g.wait_for_timeout(400)
        g.click('#rmulde button >> nth=1');g.wait_for_timeout(800);ok('Im Bereich bleibt die Reihe stehen, sonst spränge die Seite',g.evaluate(REIHE)!='');g.click('#rmulde button >> nth=0')
        g.click('#neues .sym');ok('Ausblenden',g.evaluate(REIHE)=='');auf(g);ok('Bleibt ausgeblendet',g.evaluate(REIHE)=='')
        m.evaluate("S.weg=[];Speicher.merken()");ruhe(m);auf(g);ok('Später Freigegebenes ist neu und holt die Reihe zurück','neu_c' in g.evaluate(REIHE))
        g.evaluate(ALT);auf(g);ok('Nächster Besuch: nichts mehr neu',g.evaluate(REIHE)=='')
        # Merkzettel im Browser gelöscht: der Zeitpunkt aus dem Keks gilt
        def keks(q,seit):
            k=[k for k in q.context.cookies() if k['name']=='__Host-besuch'][0];sl=k['value'].split('.')[0];q.context.add_cookies([{**k,'value':f'{sl}.{seit}.{int(time.time())}'}])
        keks(g,T);g.evaluate("localStorage.clear()");auf(g);ok('Ohne Merkzettel zählt der Zeitpunkt',g.evaluate(REIHE)=='neu_a,neu_b,neu_c')
        k=[k for k in c.cookies() if k['name']=='__Host-besuch'][0];sl,_,_=k['value'].split('.');alt=T-3600*9;c.add_cookies([{**k,'value':f'{sl}.{alt}.{T}'}]);ok('Kurze Pause ist derselbe Besuch',g.evaluate("api('daten').then(()=>1)") and [k for k in c.cookies() if k['name']=='__Host-besuch'][0]['value'].split('.')[1]==str(alt))
        c.add_cookies([{**k,'value':f'{sl}.{alt}.{T-5*3600}'}]);g.evaluate("api('daten').then(()=>1)");ok('Lange Pause beginnt einen neuen',[k for k in c.cookies() if k['name']=='__Host-besuch'][0]['value'].split('.')[1]==str(T-5*3600))
        # Link für eine Auswahl: nichts über den Rest
        ca,q=seite();auf(q,L[1][1]);keks(q,T);d=q.evaluate("fetch('/api/daten').then(r=>r.json())");ok('Auswahl: Server nennt nur eigene neue Bilder',sorted(d['besuch']['neu'])==['neu_a','neu_c'] and 'neu_b' not in str(d) and 'Erfurt' not in str(d))
        q.evaluate("artenAuf()");q.wait_for_timeout(400);ok('Auswahl: Artenliste nur daraus',q.locator('.alz').count()==2 and '2 Arten' in q.inner_text('#artenliste h1') and '2024' not in q.inner_text('#artenliste'));ca.close()
        # Artenliste
        soll=m.evaluate("(()=>{const o={};for(const f of FOTOS)if(!ART[f.art].ohne)o[ART[f.art].name]=(o[ART[f.art].name]||0)+1;return o})()");A=m.evaluate("ART[FOTO.neu_a.art].name")
        for n,w,h,handy in [('pc',1440,900,False),('tablet',820,1100,True),('handy',360,740,True)]:
            cx,x=seite(w,h,handy);auf(x,L[0][1]);x.click('#k-menue');x.click('#m-arten');x.wait_for_selector('.alz');s(x,n+'-arten')
            t=x.evaluate("[...document.querySelectorAll('.alz')].map(z=>[z.querySelector('b').textContent,z.querySelector('.altext>span').textContent])");ok(n+': alle Arten mit Anzahl',{a:int(z.split(' ')[0]) for a,z in t}==soll and len(t)==len(soll));ok(n+': oben nur Titel, Lupe und Sortieren',x.evaluate("[...document.querySelectorAll('#kopf button,.alkopf>*,#reiche button')].filter(e=>e.offsetParent&&getComputedStyle(e).display!=='none'&&e.offsetWidth).map(e=>e.id||e.tagName).join()") =='heim,k-menue,H1,alfeld,alnach,alzu' and [x.locator(q).is_visible() for q in ('#allupe','#alnach','#alzu','#alsuche')]==[True,True,False,False] and not x.locator('#wechsel').is_visible())
            ok(n+': passt in die Breite',x.evaluate("document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.alz')].every(z=>z.getBoundingClientRect().right<=innerWidth)"))
            ok(n+': Bilder füllen das Quadrat',x.evaluate("[...document.querySelectorAll('.albild')].every(b=>{const r=b.getBoundingClientRect(),i=b.firstChild.getBoundingClientRect();return i.left<=r.left+1&&i.top<=r.top+1&&i.right>=r.right-1&&i.bottom>=r.bottom-1})"))
            x.click('#alnach');x.wait_for_timeout(300);s(x,n+'-arten-sortieren');r=x.evaluate("(()=>{const r=$('alsort').getBoundingClientRect();return [r.left>=0,r.right<=innerWidth,r.bottom<=innerHeight]})()");x.click('#alnach');x.wait_for_timeout(300);ok(n+': Sortieren geht auf und zu',all(r) and not x.locator('#alsort').is_visible());x.click('#alnach');x.click('#alsort >> text=Erste Aufnahme');x.wait_for_timeout(300);ok(n+': erste Aufnahme',x.evaluate("a=>[...document.querySelectorAll('.alz')].find(z=>z.querySelector('b').textContent===a).querySelector('.altext>span').textContent",A)=='14. Mai 2023');j=x.evaluate("[...document.querySelectorAll('#alliste h2 span')].map(e=>e.textContent)");zahlen=[y for y in j if y.isdigit()];ok(n+': nach Jahren, neueste zuerst',zahlen==sorted(zahlen,reverse=True) and '2023' in j)
            x.click('#alliste h2 button >> nth=0');ok(n+': Gruppe zuklappen',x.evaluate("document.querySelector('.alg').hidden"));x.click('#alliste h2 button >> nth=0')
            x.click('#allupe');x.fill('#alsuche',A[:6]);s(x,n+'-arten-suche');ok(n+': Suche',x.locator('.alz:visible').count()==1 and x.evaluate("document.activeElement.id")=='alsuche');x.fill('#alsuche','gibtsnicht');ok(n+': nichts gefunden',x.locator('.alnix').count()==1);x.click('#alzu');x.wait_for_timeout(700);ok(n+': Suche zu, alles wieder da',x.locator('.alz').count()==len(soll) and x.locator('.alkopf h1').is_visible() and not x.locator('#alsuche').is_visible())
            x.evaluate("scrollTo(0,200)");y=x.evaluate('scrollY');x.evaluate("a=>artAuf(a)",m.evaluate("FOTO.neu_a.art"));x.wait_for_timeout(300);ok(n+': öffnet die Art',x.evaluate('seite')=='art');x.go_back();x.wait_for_timeout(500);ok(n+': Zurück an dieselbe Stelle',x.evaluate('seite')=='arten' and abs(x.evaluate('scrollY')-y)<3)
            x.evaluate("klasse='v';neuzeichnen(true)");ok(n+': Bereich der Startseite filtert hier nicht',x.locator('.alz').count()==len(soll));x.reload();x.wait_for_selector('.alz');ok(n+': Adresse bleibt',x.evaluate('seite')=='arten');cx.close()
        # Besitzer: Artenliste ja, Reihe nein, Bearbeiten führt zu den Bildern
        auf(m);ok('Besitzer: keine Reihe',m.evaluate(REIHE)=='');m.click('#k-menue');m.click('#m-arten');s(m,'pc-ich');m.click('#k-menue');m.click('#k-edit');ok('Bearbeiten führt zu den Bildern',m.evaluate("seite==='bilder'&&bearbeiten&&!$('dock').hidden"));m.evaluate("umschalten(false)")
        # Abschalten
        m.evaluate("gastAuf()");ok('Schalter in der Gästeansicht',m.locator('#feld .schalt >> text=Artenliste ansehen').count()==1 and m.locator('#feld .schalt >> text=Neues seit letztem Besuch').count()==1);m.click('#feld .schalt >> text=Artenliste ansehen');m.click('#feld .schalt >> text=Neues seit letztem Besuch');ruhe(m);m.evaluate("gastEnde()");ruhe(m)
        keks(g,T);g.evaluate("localStorage.clear()");auf(g);ok('Abgeschaltet: keine Reihe, kein Eintrag',g.evaluate(REIHE)=='' and g.evaluate("!menueTeile().some(t=>t.querySelector('#m-arten'))&&Neues.ids.size===3"));g.evaluate("location.hash='arten'");g.wait_for_timeout(400);ok('Abgeschaltet: Adresse führt zu den Bildern',g.evaluate('seite')=='bilder')
    finally:
        m.evaluate(WEG)
        for nr,_ in L: m.evaluate("n=>api('links/'+n,{method:'DELETE'})",nr)
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
