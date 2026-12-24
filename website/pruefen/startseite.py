# Startseite: Käfer bis Schwan, Jahreskreis, Farben. Einstellen, bedienen, Gäste, Handy.
# Aufruf ohne Zusatz alles, mit „pc“ oder „handy“ nur einen Teil (beide dürfen gleichzeitig laufen, handy speichert nichts).
# Voraussetzung: pruefen/start.sh läuft, pruefen/seite.py und danach buehne.py (mehr Bilder). Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import sys
TEIL=(sys.argv+['alles'])[1]
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut):
    print('ok  ' if gut else 'FEHLER',was,flush=True); gut or F.append(was)
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(b_,h,handy=False,zustand='/tmp/zustand-test.json'):
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2 if handy else 1,is_mobile=handy,has_touch=handy,storage_state=zustand,locale='de-DE');g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U);g.wait_for_timeout(1300);return c,g
    s=lambda g,n:(g.wait_for_timeout(1500),g.screenshot(path=f'{Z}/start-{n}.jpg',type='jpeg',quality=88))
    ruhe=lambda g:g.evaluate("(async()=>{for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,100));if(!Speicher.offen())return}})()")
    setz=lambda g,d:(g.evaluate("d=>startAendern(s=>{for(const k in d)typeof d[k]==='object'?Object.assign(s[k],d[k]):s[k]=d[k]})",d),g.wait_for_timeout(300))
    breit="document.documentElement.scrollWidth<=innerWidth+1"
    DATUM="FOTOS.forEach((f,i)=>{f.jahr=2024+i%2;f.monat=1+i*5%12;f.tag=1+i*7%28})" # über das Jahr verteilt, nur im Browser
    c,g=seite(1440,900) if TEIL!='handy' else (None,None)
    if g:
     g.evaluate(DATUM);g.evaluate("S.gast=kopie(GRUND.gast);S.buehne=kopie(GRUND.buehne);S.start=kopie(GRUND.start);S.thema='dunkel';S.weg=[];Speicher.merken();neuzeichnen(true)")
     ok('Vorgabe ist die Bilderwand',g.evaluate("$('auftakt').hidden&&$('titel').parentNode===$('bilder')"))
     g.click('#k-menue');g.click('#k-ansicht');g.click('#feld .kzeile >> text=Startseite >> nth=0');g.wait_for_timeout(300);s(g,'pc-feld');ok('Vier Möglichkeiten',g.locator('.aufarten button').count()==4)
     for art,name,da in [('groesse','Käfer bis Schwan','.ztier'),('jahr','Jahreskreis','.jrad'),('farben','Farben','.fk')]:
         g.click(f'.aufarten >> text={name}');g.wait_for_timeout(400);ok(name+' steht da',g.evaluate("q=>!!document.querySelector(q)&&!$('auftakt').hidden",da) if not g.evaluate("a=>Auftakte[a].fehlt()",art) else False);s(g,'pc-feld-'+art)
     g.click('#feld .wfuss .ja');ruhe(g)
     # Käfer bis Schwan
     setz(g,{'art':'groesse','darunter':True});g.evaluate('scrollTo(0,0)');s(g,'pc-groesse-1')
     ok('Maßstab stimmt mit der Messung überein',g.evaluate("(()=>{const t=zoomTiere(false),e=[...document.querySelectorAll('.ztier')];return t.length===e.length&&t.every((x,i)=>{const[w,h]=mitMass(x.f),a=e[i].style;return Math.abs(parseFloat(a.width)/parseFloat(a.height)-w/h)<.02})})()"))
     ende=g.evaluate("$('aufbau').offsetHeight-innerHeight");g.evaluate(f'scrollTo(0,{ende*.5})');s(g,'pc-groesse-2');g.evaluate(f'scrollTo(0,{ende})');s(g,'pc-groesse-3')
     ok('Alle Tiere im selben Maßstab',g.evaluate("(()=>{const t=zoomTiere(false),v=[...document.querySelectorAll('.ztier')].map((e,i)=>e.getBoundingClientRect().width/t[i].w);return Math.max(...v)/Math.min(...v)<1.01})()"))
     ok('Am Ende das größte',g.evaluate("document.querySelector('.zart.an h2').textContent===zoomTiere(false).at(-1).a.name"));g.click('.zwort');g.wait_for_timeout(500);ok('Alle Bilder führt zur Wand',g.evaluate("$('wand').getBoundingClientRect().top<innerHeight*.4"))
     g.evaluate('scrollTo(0,0)');g.wait_for_timeout(900);g.keyboard.press('ArrowRight');g.wait_for_timeout(1300);ok('Pfeiltaste geht weiter',g.evaluate("document.querySelector('.zart.an h2').textContent===zoomTiere(false)[1].a.name"));g.click('.zart.an .zfoto');ok('Foto öffnet groß',g.evaluate("!$('schau').hidden&&liste[nr].id===zoomTiere(false)[1].f.id"));g.keyboard.press('Escape');g.wait_for_timeout(300)
     setz(g,{'groesse':{'richtung':'ab','grund':'seite'}});g.evaluate('scrollTo(0,0)');s(g,'pc-groesse-ab');ok('Andersherum beginnt mit dem größten',g.evaluate("document.querySelector('.zart.an h2').textContent===zoomTiere(false).at(-1).a.name&&!document.documentElement.dataset.auftakt"));setz(g,{'groesse':{'richtung':'auf','grund':'papier'}})
     g.evaluate('startAuf()');g.click('#feld >> text=Selbst wählen');s(g,'pc-groesse-wahl');n=g.evaluate('zoomTiere(false).length');g.click('#feld .op[aria-checked=true] >> nth=0');ok('Art abgewählt, zwei bleiben immer',g.evaluate('zoomTiere(false).length')==max(2,n-1));g.click('#feld .wfuss .ja');g.click('#feld >> text=Automatisch');g.click('#feld .wfuss .ja')
     # Jahreskreis
     setz(g,{'art':'jahr'});g.evaluate('scrollTo(0,0)');s(g,'pc-jahr');vor=g.inner_text('.jname')+g.inner_text('.jtag');g.keyboard.press('ArrowRight');g.wait_for_timeout(1800);ok('Weiterdrehen',g.inner_text('.jname')+g.inner_text('.jtag')!=vor or g.evaluate('jahrFotos().length')<2)
     g.mouse.move(420,300);g.mouse.down();g.mouse.move(430,560,steps=8);g.mouse.up();g.wait_for_timeout(1800);s(g,'pc-jahr-2');g.mouse.click(1200,300);g.wait_for_timeout(300);ok('Foto öffnet groß',g.evaluate("!$('schau').hidden"));g.keyboard.press('Escape')
     g.wait_for_timeout(400);g.mouse.move(1200,500);g.mouse.wheel(0,600);g.wait_for_timeout(500);ok('Neben dem Rad scrollt die Seite',g.evaluate('scrollY')>100);g.evaluate("scrollTo(0,0);S.thema='hell';neuzeichnen(true)");s(g,'pc-jahr-hell');g.evaluate("S.thema='dunkel';neuzeichnen(true)")
     # Farben
     setz(g,{'art':'farben'});s(g,'pc-farben');ok('Farben für alle Bilder gerechnet',g.evaluate("farbFotos().every(f=>farbenVon(f)?.length)"));ok('Wand ohne Lücken',g.evaluate("(()=>{const w=document.querySelector('.fwand').getBoundingClientRect();let a=0;for(const k of document.querySelectorAll('.fk')){const r=k.getBoundingClientRect();a+=r.width*r.height}return Math.abs(a/(w.width*w.height)-1)<.02})()"))
     r=g.evaluate("(()=>{const r=document.querySelector('.fleiste').getBoundingClientRect();return[r.left+r.width*.4,r.top+20]})()");g.mouse.move(*r);s(g,'pc-farben-2');g.click('.fordnen >> text=Zeit');s(g,'pc-farben-zeit');g.mouse.click(700,350);g.wait_for_timeout(700);s(g,'pc-farben-gross');ok('Fünf Farben in der Großansicht',g.locator('#ffelder button').count()>=3);g.click('#ffelder button >> nth=0');g.wait_for_timeout(900);s(g,'pc-farben-suche');ok('Bilder mit dieser Farbe',g.evaluate("$('schau').hidden&&!document.querySelector('.ftreffer').hidden"));g.click('.ftreffer')
     # Filter, Bearbeiten, andere Seiten: kein Auftakt, nichts bleibt hängen
     g.evaluate("setTimeout(()=>{wahl.art.add(FOTOS[0].art);neuzeichnen()})");g.wait_for_timeout(500);ok('Gefiltert nur die Wand',g.evaluate("$('auftakt').hidden&&$('wand').offsetHeight>0"));g.click('#heim');g.click('#k-menue');g.click('#k-edit');ok('Beim Anordnen die Wand',g.evaluate("$('auftakt').hidden&&$('wand').offsetHeight>0"));g.click('#k-menue');g.click('#k-edit');setz(g,{'art':'jahr'});g.evaluate("geh('tafel')");ok('Tafel unberührt',g.evaluate("$('auftakt').hidden&&!document.documentElement.style.getPropertyValue('--grund')"));g.evaluate("geh('bilder')")
     setz(g,{'darunter':False});ok('Ohne Wand darunter',g.evaluate("$('bilder').offsetHeight===0"));setz(g,{'darunter':True});ruhe(g)
     # Gäste: eigene Startseite, nichts einzustellen
     code=g.evaluate("api('zugang').then(z=>z.code)")
     def gast(b_,h,handy=False):
         c,q=seite(b_,h,handy,None);q.evaluate("code=>fetch('/api/anmelden',{method:'POST',body:JSON.stringify({code})})",code);q.goto(U);q.wait_for_timeout(1800);return c,q
     g.evaluate("gastAuf()");g.click('#feld .kzeile >> text=Startseite');g.click('.aufarten >> text=Farben');g.click('#feld .wfuss .ja');g.evaluate("gastAendern(g=>{g.titel='Willkommen'})");s(g,'pc-gastvorschau');ruhe(g);ok('Beim Besitzer bleibt der Jahreskreis',g.evaluate("Echt.start.art==='jahr'&&S.start.art==='farben'"))
     cq,q=gast(1440,900);s(q,'pc-gast');ok('Gast sieht Farben mit Titel',q.evaluate("S.start.art==='farben'&&!!document.querySelector('.fk')&&$('titel').innerText.includes('Willkommen')"));ok('Gast kann nicht umordnen',q.locator('.fordnen button').count()==0);q.click('#k-menue');q.click('#k-ansicht');ok('Gast findet keine Einstellung',q.locator('#feld >> text=Startseite').count()==0);ok('Server nimmt nichts von Gästen',q.evaluate("fetch('/api/stand?nr=1',{method:'PUT',body:'{}'}).then(r=>r.status)") in (401,403));q.keyboard.press('Escape')
     g.evaluate("startAendern(s=>{s.art='groesse'})");ruhe(g);q.reload();q.wait_for_timeout(1500);q.click('#k-menue');q.click('#k-ansicht');ok('Gast stellt das Papier nicht um',q.evaluate("document.documentElement.dataset.auftakt==='papier'&&!document.querySelector('#feld .farben')"));cq.close();g.evaluate('gastEnde()');ruhe(g)
     g.reload();g.wait_for_timeout(1200);g.evaluate("S.start=kopie(GRUND.start);S.gast=kopie(GRUND.gast);Speicher.senden()");g.wait_for_timeout(600)
    # Tablet und Handy
    for n_,w,h in [] if TEIL=='pc' else [('tablet',820,1100),('handy360',360,740),('handy390',390,844)]:
        ch,m=seite(w,h,True);m.evaluate(DATUM)
        for a in ['groesse','jahr','farben']:
            m.evaluate("a=>{S.start.art=a;neuzeichnen(true);scrollTo(0,0)}",a);s(m,f'{n_}-{a}');ok(f'{n_} {a} passt in die Breite',m.evaluate(breit))
            if n_=='handy360':
                if a=='jahr': m.click('.jmonat');s(m,'handy360-jahr-monat');m.keyboard.press('Escape')
                m.evaluate("$('aufbau').offsetHeight>innerHeight*1.5&&scrollTo(0,($('aufbau').offsetHeight-innerHeight)*.5)");s(m,f'handy360-{a}-2');m.evaluate("scrollTo(0,$('aufbau').offsetHeight-innerHeight)");s(m,f'handy360-{a}-3')
                m.evaluate('startAuf()');s(m,f'handy360-{a}-feld');m.evaluate('schliess()')
        ch.close()
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
