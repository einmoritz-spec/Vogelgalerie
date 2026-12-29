# Karte der Fotoorte: Nadeln, Ort öffnen, Zurück, von Hand setzen, Gäste nur grob (auch über Links für eine Auswahl).
# Voraussetzung: pruefen/start.sh läuft und pruefen/seite.py hat Bilder hochgeladen (/tmp/zustand-test.json). Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import json,re,sys
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut):
    print('ok  ' if gut else 'FEHLER',was); gut or F.append(was)
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(b_,h,handy=False,zustand='/tmp/zustand-test.json',adresse=U):
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2,is_mobile=handy,has_touch=handy,storage_state=zustand,locale='de-DE');g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));fremd=[];g.on('request',lambda r:not r.url.startswith((U,'blob:','data:')) and F.append('Fremde Adresse: '+r.url));g.goto(adresse);g.wait_for_timeout(1500);return c,g
    s=lambda g,n:(g.wait_for_timeout(900),g.screenshot(path=f'{Z}/karte-{n}.jpg',type='jpeg',quality=88))
    def warte(g,js,n=60):
        for _ in range(n):
            if g.evaluate(js): return True
            g.wait_for_timeout(100)
        return False
    ruhe=lambda g:warte(g,'!Speicher.offen()')
    bereit="karteAn()&&!!Karte.daten&&$('klaedt').hidden&&Karte.pins.size>0"
    c,g=seite(1440,900)
    # Orte: zwei mit Koordinaten, einer nur mit Namen, eine Landschaft, einer unbekannt, eins ohne Ort (mit Koordinaten)
    n=g.evaluate("""(async()=>{S.orte={};S.weg=[];S.gast=kopie(GRUND.gast);S.thema='dunkel';Speicher.merken();const O=[['Plothen',[50.64,11.77]],['Plothen',[50.63,11.78]],['Erfurt',[50.98,11.03]],['Texel',null],['Geheimer Teich',null],['',[51.23,10.57]]];
      const l=FOTOS.slice();while(FOTOS.length<8){const f={...l[FOTOS.length%l.length],id:'kx'+FOTOS.length,g:l[FOTOS.length%l.length].k,m:undefined,d:undefined};delete f.wo;await fetch('/api/bild/'+f.id+'/'+f.k,{method:'PUT',body:await (await fetch(bildK(l[FOTOS.length%l.length]))).blob()});await fetch('/api/foto/'+f.id,{method:'PUT',body:JSON.stringify(f)});FOTOS.push(f)}
      return FOTOS.length})()""");g.reload();g.wait_for_timeout(1500)
    g.evaluate("""(async()=>{const O=[['Plothen',[50.64,11.77]],['Plothen',[50.63,11.78]],['Erfurt',[50.98,11.03]],['Texel',null],['Geheimer Teich',null],['',[51.23,10.57]]];for(const [i,f] of FOTOS.slice().entries()){const [ort,wo]=O[i%6],x={...f,ort};if(wo)x.wo=wo;else delete x.wo;await fotoSichern(x)}})()""");ruhe(g);g.wait_for_timeout(500);g.reload();g.wait_for_timeout(1500)
    g.click('#k-menue');s(g,'pc-menue');g.click('#m-karte');ok('Karte öffnet aus dem Menü',warte(g,bereit) and g.evaluate("location.hash==='#karte'"))
    ok('Nadeln: Koordinaten, Name und Landschaft',g.evaluate("Karte.orte.map(o=>o.ort).sort().join()")=='Erfurt,Plothen,Texel');ok('Unbekannter Ort steht unter „fehlt“',g.inner_text('#klos')=='1 Ort fehlt');ok('Fotos ohne Ort stehen nicht darauf',g.evaluate("![...Karte.orte,...Karte.fehlt].some(o=>!o.ort)"))
    warte(g,'!!Karte.haupt.lage?.scharf');s(g,'pc');farbe="(()=>{const Q=$('kflaeche'),C=neu('canvas');C.width=Q.width;C.height=Q.height;const x=C.getContext('2d');x.drawImage(Q,0,0);const d=x.getImageData(0,0,C.width,C.height).data,m=new Set();for(let i=0;i<d.length;i+=4004)m.add(d[i]+','+d[i+1]+','+d[i+2]);return m.size})()";ok('Karte ist gezeichnet',g.evaluate(farbe)>4)
    g.evaluate("pinTipp({l:[Karte.orte.find(o=>o.ort==='Plothen')]})");g.wait_for_timeout(900);ok('Ort zeigt genau seine Bilder',g.evaluate("$('ktafel').querySelectorAll('.ko-bilder button').length===FOTOS.filter(f=>f.ort==='Plothen').length")and g.inner_text('#ktafel h2')=='Plothen');s(g,'pc-ort')
    g.click('.ko-bilder button >> nth=0');g.wait_for_timeout(500);ok('Foto öffnet über der Karte',g.evaluate("!$('schau').hidden&&liste.every(f=>f.ort==='Plothen')"));s(g,'pc-foto');g.go_back();g.wait_for_timeout(400);ok('Zurück: Foto zu, Ort offen',g.evaluate("$('schau').hidden&&karteAn()&&!$('ktafel').hidden"))
    g.go_back();g.wait_for_timeout(400);ok('Zurück: Ort zu, Karte offen',g.evaluate("karteAn()&&$('ktafel').hidden"));g.go_back();g.wait_for_timeout(400);ok('Zurück: Karte zu',g.evaluate("!karteAn()&&seite==='bilder'"));g.go_forward();g.wait_for_timeout(500);ok('Vor: Karte wieder da',g.evaluate('karteAn()'))
    g.click('#kalle');g.wait_for_timeout(700);pin=g.locator('.ko-pin:visible',has_text='Texel');pin.click();g.wait_for_timeout(900);ok('Nadel antippen',g.inner_text('#ktafel h2')=='Texel');g.click('text=In der Galerie');g.wait_for_timeout(600);ok('Weiter in die Galerie',g.evaluate("!karteAn()&&seite==='bilder'&&liste.length>0&&liste.every(f=>f.ort==='Texel')"));g.go_back();g.wait_for_timeout(700);ok('Zurück zur Karte mit dem Ort',g.evaluate("karteAn()&&!$('ktafel').hidden&&!gefiltert()"))
    g.click('.ko-bilder button >> nth=0');g.wait_for_timeout(400);g.click('#text b button');g.wait_for_timeout(700);ok('Vom Foto zur Seite der Art',g.evaluate("!karteAn()&&seite==='art'"));g.go_back();g.wait_for_timeout(700);ok('Zurück zur Karte',g.evaluate("karteAn()&&$('schau').hidden"))
    g.keyboard.press('Escape');g.wait_for_timeout(400);g.keyboard.press('Escape');g.wait_for_timeout(500);ok('Esc schließt Ort, dann Karte',g.evaluate("!karteAn()&&!history.state?.karte"))
    # Neu laden mit einem Foto über der Karte: Schließen führt zur Karte
    g.evaluate("karteAuf()");warte(g,bereit);g.evaluate("ortAuf(['Plothen'])");g.wait_for_timeout(600);g.click('.ko-bilder button >> nth=1');g.wait_for_timeout(500);g.reload();g.wait_for_timeout(1500);ok('Foto nach dem Neuladen offen',g.evaluate("!$('schau').hidden"));g.click('#zu');ok('Schließen führt zurück zum Ort auf der Karte',warte(g,bereit) and g.evaluate("$('schau').hidden&&!$('ktafel').hidden"));g.evaluate('karteWeg()');g.wait_for_timeout(500);ok('Danach die Bilder',g.evaluate("!karteAn()&&seite==='bilder'"))
    # Karte über einer Artseite: Pfeiltasten bewegen die Karte, nicht die Arten
    g.evaluate("artAuf(ARTEN[0].id)");g.wait_for_timeout(400);g.evaluate("karteAuf()");warte(g,bereit);x=g.evaluate("[Artseite.id,Karte.x]");g.keyboard.press('ArrowRight');g.wait_for_timeout(600);y=g.evaluate("[Artseite.id,Karte.x]");ok('Pfeiltasten gehören der Karte',x[0]==y[0] and y[1]>x[1]);g.keyboard.press('Escape');g.wait_for_timeout(500);ok('Schließen führt zur Artseite',g.evaluate("!karteAn()&&seite==='art'"));g.evaluate("geh('bilder')")
    # Ziehen, Rad, Knöpfe; Ziehen über einer Nadel öffnet nichts
    g.evaluate('karteAuf()');g.wait_for_timeout(900);z=g.evaluate('[Karte.x,Karte.y,Karte.z]');q=g.locator('.ko-pin:visible').first.bounding_box();g.mouse.move(q['x']+20,q['y']+20);g.mouse.down();g.mouse.move(q['x']+140,q['y']+80,steps=6);g.wait_for_timeout(150);g.mouse.up();g.wait_for_timeout(500);ok('Ziehen verschiebt und öffnet nichts',g.evaluate('z=>Karte.x<z[0]&&Karte.y<z[1]&&$("ktafel").hidden',z))
    # Ruckelfrei: beim Schieben bewegen sich nur fertige Bilder, gezeichnet wird im eigenen Thread, und das Blatt reicht immer über das Fenster hinaus
    warte(g,'karteRuhig()&&Karte.haupt.lage.scharf&&!Karte.wartet');r=g.evaluate("""async()=>{const alt=[...document.querySelectorAll('.ko-pin')].map(b=>b.style.transform).join(),z=[],l=[];for(let i=0;i<40;i++){await new Promise(requestAnimationFrame);Karte.x+=3/KWELT(Karte.z);const t=performance.now();karteSofort();z.push(performance.now()-t);l.push(Math.max(karteRest(Karte.haupt.lage),karteRest(Karte.unter.lage)))}
      z.sort((a,b)=>a-b);return {ms:z[20],rest:Math.min(...l),gleich:[...document.querySelectorAll('.ko-pin')].map(b=>b.style.transform).join()===alt}}""");ok(f"Schieben ohne neu zu zeichnen ({r['ms']:.1f} ms je Bild)",r['ms']<5 and r['rest']>0 and r['gleich'])
    g.mouse.move(500,500);vor=g.evaluate("[klo(Karte.x+(500-Karte.B/2)/KWELT(Karte.z)),Karte.z]");g.mouse.wheel(0,-300);g.wait_for_timeout(300);nach=g.evaluate("[klo(Karte.x+(500-Karte.B/2)/KWELT(Karte.z)),Karte.z]");ok('Mausrad vergrößert um den Zeiger',nach[1]>vor[1] and abs(nach[0]-vor[0])<.02);g.click('#kplus');g.wait_for_timeout(600);ok('Knopf vergrößert',g.evaluate('Karte.z')>nach[1]);g.click('#kalle');g.wait_for_timeout(700);ok('Alle Orte wieder im Bild',g.evaluate("Karte.gruppen.reduce((s,g)=>s+g.l.length,0)===3&&Karte.gruppen.every(g=>g.x>30&&g.y>50&&g.x<Karte.B-30&&g.y<Karte.H-10)"))
    # Zusammengefasste Nadel zoomt heran, bis die Orte getrennt sind
    g.evaluate("karteFlug(kx(10.4),ky(51.5),3.2,true)");g.wait_for_timeout(300);v=g.evaluate("Karte.gruppen.find(g=>g.l.length>1)?.l.length");g.evaluate("pinTipp(Karte.gruppen.find(g=>g.l.length>1))");g.wait_for_timeout(800);ok('Sammelnadel geht auf',bool(v) and g.evaluate("$('ktafel').hidden&&Karte.gruppen.length>1"))
    # Von Hand setzen
    ok('Karte füllt den Schirm, oben nur Pfeil und „…“',g.evaluate("(()=>{const r=$('kmitte').getBoundingClientRect();return r.top===0&&r.height===innerHeight&&[...document.querySelectorAll('#karte>header>*')].map(e=>e.id).join()==='kzu,kmehrk'&&!$('kmehr').matches(':popover-open')})()"));g.click('#kmehrk');g.wait_for_timeout(300);s(g,'pc-mehr');g.keyboard.press('Escape');g.wait_for_timeout(300);ok('Escape schließt nur das kleine Feld',g.evaluate("karteAn()&&!$('kmehr').matches(':popover-open')"));g.click('#kmehrk');g.click('#klos');g.wait_for_timeout(300);ok('Fehlender Ort mit Bildern',g.inner_text('#ktafel h2')=='Geheimer Teich');g.click('text=Auf die Karte setzen');g.evaluate("karteFlug(kx(11.2346),ky(50.7777),9,true)");g.wait_for_timeout(300);s(g,'pc-setzen');g.click('text=Hier setzen');ruhe(g);g.wait_for_timeout(400)
    ok('Ort gesetzt und gespeichert',g.evaluate("JSON.stringify(Echt.orte['Geheimer Teich'])")=='[50.7777,11.2346]' and g.evaluate("$('klos').hidden&&Karte.orte.some(o=>o.ort==='Geheimer Teich')"));s(g,'pc-gesetzt')
    g.reload();ok('Neu laden auf #karte',warte(g,bereit));ok('Punkt ist noch da',g.evaluate("Karte.orte.some(o=>o.ort==='Geheimer Teich'&&o.p[0]===50.7777)"));g.evaluate("karteWeg()");g.wait_for_timeout(500);ok('Schließen nach dem Neuladen',g.evaluate('!karteAn()'))
    for t in ('hell','schwarz'): g.evaluate("t=>{S.thema=t;neuzeichnen()}",t);g.evaluate('karteAuf()');g.wait_for_timeout(500);s(g,'pc-'+t);g.evaluate('karteWeg()');g.wait_for_timeout(400)
    g.evaluate("S.thema='dunkel';neuzeichnen();Speicher.merken()");ruhe(g)
    # Vorschau der Gästeansicht rechnet wie der Server
    vorschau=g.evaluate("(async()=>{gastAuf();await karteHolen();await karteOrte();const r=Object.fromEntries(Karte.orte.map(o=>[o.ort,o.p]));gastEnde();return r})()")
    code=g.evaluate("api('zugang').then(z=>z.code)")
    genau=re.compile(r'50\.6[34]|11\.7[78]|50\.98|11\.03|50\.777|11\.234|51\.23|10\.57')
    def gast(link=None,b_=1440,h=900,handy=False):
        c,q=seite(b_,h,handy,None)
        if link: q.goto(link)
        else: q.evaluate("code=>fetch('/api/anmelden',{method:'POST',body:JSON.stringify({code})})",code);q.goto(U)
        q.wait_for_timeout(1500);return c,q
    def roh(q): return q.evaluate("Promise.all(['daten','stand'].map(w=>fetch('/api/'+w).then(r=>r.text())))")
    # Nur Felder mit Ortsbezug und den Stand durchsuchen: Maße der Bilder dürfen zufällig gleich lauten
    def leck(t): d=json.loads(t[0]);st=json.loads(t[1]) or {};return [f['id'] for f in d['fotos'] if 'wo' in f] or 'orte' in (d['stand'] or {}) or 'orte' in st or genau.search(json.dumps(d['orte']))
    cq,q=gast();t=roh(q);o=json.loads(t[0])['orte'];ok('Gast bekommt nur gerundete Punkte',not leck(t) and o=={'Plothen':[50.6,11.8],'Erfurt':[51,11],'Geheimer Teich':[50.8,11.2]});ok('Vorschau rechnet genauso',all(vorschau[k]==w for k,w in o.items()))
    q.evaluate('karteAuf()');ok('Gast sieht die Karte',warte(q,bereit) and q.evaluate("Karte.orte.length===4"));ok('Nichts zum Ändern',q.evaluate("$('klos').hidden"));q.evaluate("ortAuf(['Erfurt'])");q.wait_for_timeout(800);ok('Gast: Bilder des Ortes, kein Verschieben',q.locator('.ko-bilder button').count()>0 and 'Verschieben' not in q.inner_text('#ktafel'));s(q,'pc-gast');q.evaluate("karteFlug(Karte.x,Karte.y,15,true)");q.wait_for_timeout(200);ok('Gast kommt nicht beliebig nah heran',q.evaluate('Karte.z<=9'))
    # Link nur für einen Ort: von den anderen erfährt der Gast nichts
    l=g.evaluate("async()=>{const l=await jpost('links',{name:'Karte',tage:1,auswahl:{ort:['Erfurt']}});return {nr:l.nr,a:linkAdresse(l)}}");cl,r=gast(l['a']);t=roh(r);ok('Link für eine Auswahl: nur dieser Ort',not leck(t) and json.loads(t[0])['orte']=={'Erfurt':[51,11]} and not re.search('Plothen|Texel|Geheimer',t[0]+t[1]));g.evaluate("n=>api('links/'+n,{method:'DELETE'})",l['nr']);cl.close()
    # Ohne OffscreenCanvas (alte Browser) zeichnet der Haupt-Thread
    ca=b.new_context(viewport={'width':900,'height':700},storage_state='/tmp/zustand-test.json');a=ca.new_page();a.on('pageerror',lambda e:F.append(str(e)[:300]));a.add_init_script('delete window.OffscreenCanvas');a.goto(U);a.wait_for_timeout(1500);a.evaluate('karteAuf()');ok('Alter Browser: Karte wird gezeichnet',warte(a,bereit) and warte(a,'!!Karte.haupt.lage?.scharf') and a.evaluate(farbe)>4);ca.close()
    # Handy
    for w,h in [(360,740),(390,844)]:
        ch,m=seite(w,h,True);m.tap('#k-menue');m.wait_for_timeout(400);m.tap('#m-karte');ok(f'Handy {w}: Karte',warte(m,bereit));s(m,f'handy{w}');m.evaluate("ortAuf(['Plothen'])");s(m,f'handy{w}-ort');ok(f'Handy {w}: Nadel bleibt über dem Feld sichtbar',m.evaluate("(()=>{const g=Karte.gruppen.find(g=>g.l.some(o=>o.ort==='Plothen'));return g.y>50&&g.y<Karte.H-$('ktafel').offsetHeight&&g.x>0&&g.x<innerWidth})()"));ok(f'Handy {w}: passt in die Breite',m.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
        cd=m.context.new_cdp_session(m);z=m.evaluate('Karte.z');P=lambda d:[{'x':w/2-d,'y':200,'id':1},{'x':w/2+d,'y':200,'id':2}]
        cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':P(30)})
        for d in (40,60,80): cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':P(d)});m.wait_for_timeout(40)
        cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});m.wait_for_timeout(300);ok(f'Handy {w}: zwei Finger vergrößern',m.evaluate('Karte.z')>z+.8);m.evaluate("setzenAuf(Karte.orte[0])");s(m,f'handy{w}-setzen');ch.close()
    # Abschalten
    g.evaluate("gastAuf();gastAendern(g=>{g.karte=false})");ruhe(g);q.goto(U);q.reload();q.wait_for_timeout(1500);t=roh(q);ok('Abgeschaltet: kein Eintrag im Menü, keine Punkte vom Server',json.loads(t[0])['orte']=={} and q.evaluate("!karteDa()&&!menueTeile().some(t=>t.querySelector('#m-karte'))"));q.goto(U+'#karte');q.reload();q.wait_for_timeout(1500);ok('Auch nicht über die Adresse',q.evaluate('!karteAn()'))
    g.evaluate("Speicher.merken();Echt.gast=kopie(GRUND.gast);gastEnde()");ruhe(g)
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
