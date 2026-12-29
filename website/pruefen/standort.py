# Genaue Aufnahmeorte nur für den Besitzer: aus den EXIF-Daten beim Hochladen, aus Originalen und aus gewählten Dateien; genaue Karte; Gäste und Links bekommen nichts davon.
# Voraussetzung: pruefen/start.sh läuft und pruefen/seite.py hat Bilder hochgeladen (/tmp/zustand-test.json). Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
from PIL import Image
import io,json,re,sys
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut):
    print('ok  ' if gut else 'FEHLER',was); gut or F.append(was)
def foto(la,lo,farbe=(90,120,60)):
    e=Image.Exif();e[0x8769]={0x9003:'2025:05:04 08:00:00'}
    if la is not None:
        t=lambda v:(int(v),int(v%1*60),round(v*60%1*60,4));e[0x8825]={1:'N',2:t(la),3:'E',4:t(lo)}
    b=io.BytesIO();Image.effect_noise((900,700),60).convert('RGB').save(b,'JPEG',exif=e,quality=85);return b.getvalue()
A,B,C=(50.983471,11.034862),(50.991234,11.051234),(53.078912,4.812345)
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(w,h,handy=False,zustand='/tmp/zustand-test.json'):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=handy,has_touch=handy,storage_state=zustand,locale='de-DE');g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.on('request',lambda r:not r.url.startswith((U,'blob:','data:')) and F.append('Fremde Adresse: '+r.url));g.goto(U);g.wait_for_timeout(1500);return c,g
    s=lambda g,n:(g.wait_for_timeout(900),g.screenshot(path=f'{Z}/standort-{n}.jpg',type='jpeg',quality=88))
    def warte(g,js,n=100):
        for _ in range(n):
            if g.evaluate(js): return True
            g.wait_for_timeout(100)
        return False
    bereit="karteAn()&&!!Karte.daten&&$('klaedt').hidden&&Karte.pins.size>0";nah=lambda w,z:w is not None and abs(w[0]-z[0])<2e-5 and abs(w[1]-z[1])<2e-5
    c,g=seite(1440,900);g.evaluate("S.orte={};S.weg=[];S.gast=kopie(GRUND.gast);S.thema='dunkel';Speicher.merken()")
    # Hochladen: der Standort aus der Datei wird genau gesichert
    g.evaluate("hochladenAuf()");g.locator('input[type=file]').first.set_input_files([{'name':'Star_Standort1.jpg','mimeType':'image/jpeg','buffer':foto(*A)}]);ok('Datei gelesen',warte(g,"Q.length===1&&Q[0].status==='bereit'"))
    id=g.evaluate("Q[0].id");g.evaluate("Q[0].art ||= ARTEN[0].id;Q[0].ort='Erfurt';hochStart([Q[0]])");ok('Hochgeladen',warte(g,f"!!FOTO['{id}']",400));warte(g,"!laufend",400);g.evaluate("hochladenZu()");ok('Genauer Standort am Foto',nah(g.evaluate("id=>FOTO[id].wo",id),A))
    # Ein Original auf der Seite, grob gespeichert (alter Stand), und zwei ohne Original
    l=g.evaluate("id=>FOTOS.filter(f=>f.id!==id).slice(0,3).map(f=>f.id)",id);d=foto(*B);import base64
    g.evaluate("""async([l,d])=>{const u=Uint8Array.from(atob(d),c=>c.charCodeAt(0));await fetch('/api/bild/'+l[0]+'/o7.jpg',{method:'PUT',body:new Blob([u],{type:'image/jpeg'})});
      await fotoSichern({...FOTO[l[0]],g:'o7.jpg',ort:'Erfurt',wo:[50.99,11.05]});await fotoSichern({...FOTO[l[1]],ort:'Texel',wo:[53.08,4.81],datei:'P5040001',jahr:2025,monat:5,tag:4});const f={...FOTO[l[2]],ort:'Texel',datei:'P5040002',jahr:2025,monat:5,tag:4};delete f.wo;await fotoSichern(f)}""",[l,base64.b64encode(d).decode()])
    g.evaluate("karteAuf()");ok('Karte offen',warte(g,bereit));ok('Aus dem Original auf der Seite nachgelesen',warte(g,f"woGenau(FOTO['{l[0]}'])") and nah(g.evaluate("id=>FOTO[id].wo",l[0]),B))
    ok('Knopf zum Nachtragen',g.inner_text('#kgenau')=='Standorte nachtragen');s(g,'pc-karte');g.click('#kmehrk');g.click('#kgenau');s(g,'pc-nachtragen')
    g.set_input_files('#fenster input[type=file]',[{'name':'P5040001.JPG','mimeType':'image/jpeg','buffer':foto(*C)},{'name':'P5040002.JPG','mimeType':'image/jpeg','buffer':foto(None,None)},{'name':'Fremd.jpg','mimeType':'image/jpeg','buffer':foto(*A)}])
    ok('Aus gewählter Datei nachgetragen',warte(g,f"woGenau(FOTO['{l[1]}'])") and nah(g.evaluate("id=>FOTO[id].wo",l[1]),C));g.wait_for_timeout(400);m=g.evaluate("document.body.innerText");ok('Rückmeldung nennt alles','1 Bild mit genauem Standort' in m and '1 Bild ohne Standort' in m and '1 Bild nicht zugeordnet' in m);g.reload();warte(g,bereit);ok('Nach dem Neuladen noch da',nah(g.evaluate("id=>FOTO[id].wo",l[1]),C))
    # Karte: Aufnahmepunkte und Einzelheiten
    g.evaluate("ortAuf(['Erfurt'])");g.wait_for_timeout(900);g.click('text=Genaue Standorte');g.wait_for_timeout(1200);ok('Jedes Foto an seinem Punkt',g.evaluate("id=>{const o=Karte.punkte.find(o=>o.fs.some(f=>f.id===id)),g=Karte.gruppen.find(g=>g.l.includes(o));return Karte.z>=10&&!!g&&Math.abs(klo(o.x)-FOTO[id].wo[1])<1e-6&&Karte.gruppen.length>1}",id))
    ok('Genaue Karte gezeichnet',warte(g,"Karte.haupt.lage?.scharf&&Karte.haupt.lage.fein&&!Karte.haupt.lage.offen") and g.evaluate("Karte.haupt.lage.worte.includes('Musterdorf')&&!$('kquelle').lastElementChild.hidden"));s(g,'pc-genau')
    g.evaluate("id=>pinTipp({l:[Karte.punkte.find(o=>o.fs.some(f=>f.id===id))]})",id);g.wait_for_timeout(700);ok('Punkt zeigt nur seine Bilder und den Standort',g.locator('.ko-bilder button').count()==1 and g.inner_text('.ko-wo')=='50,98347° N, 11,03486° O');s(g,'pc-punkt')
    g.click('.ko-bilder button');g.wait_for_timeout(500);g.go_back();g.wait_for_timeout(500);ok('Zurück vom Foto zum Punkt',g.evaluate("$('schau').hidden&&!!Karte.nur&&!$('ktafel').hidden"));g.go_back();g.wait_for_timeout(400);ok('Zurück schließt den Punkt',g.evaluate("karteAn()&&!Karte.nur&&$('ktafel').hidden"))
    for t in ('hell','schwarz'): g.evaluate("t=>{S.thema=t;neuzeichnen()}",t);s(g,'pc-'+t)
    g.evaluate("S.thema='dunkel';neuzeichnen();Speicher.merken()")
    ok('Kacheln: nur gültige',g.evaluate("Promise.all(['14/1/1','15/1/1','3/9/1','2/a/1','2/1'].map(k=>fetch('/api/kachel/'+k).then(r=>r.status))).then(l=>l.join())")=='200,400,400,400,400')
    # Vorschau der Gästeansicht: grob
    g.evaluate("(async()=>{gastAuf();await karteOrte();karteFlug(Karte.x,Karte.y,15,true)})()");g.wait_for_timeout(500);ok('Vorschau bleibt grob',g.evaluate("Karte.z<=9&&!Karte.punkte.length&&!detailAn()&&Karte.orte.every(o=>o.p.every(v=>Math.abs(v*10-Math.round(v*10))<1e-6))"));g.evaluate("gastEnde()")
    # Gast und Link: Texel und Erfurt ja, Aufnahmepunkte nein
    code=g.evaluate("api('zugang').then(z=>z.code)");li=g.evaluate("jpost('links',{name:'Standort',tage:1,auswahl:{ort:['Erfurt']}}).then(l=>({nr:l.nr,a:linkAdresse(l)}))")
    for wer in ('Gast','Link'):
        cq,q=seite(1440,900,zustand=None)
        if wer=='Link': q.goto(li['a'])
        else: q.evaluate("code=>fetch('/api/anmelden',{method:'POST',body:JSON.stringify({code})})",code);q.goto(U)
        q.wait_for_timeout(1500);t=q.evaluate("Promise.all(['daten','stand'].map(w=>fetch('/api/'+w).then(r=>r.text())))");d=json.loads(t[0])
        r=re.findall(r'.{25}(?:50\.98\d|11\.03\d|50\.99\d|11\.05\d|53\.07\d|4\.812).{8}',''.join(t));o=d['orte'];ok(wer+': kein Aufnahmepunkt in den Antworten',not any('wo' in f for f in d['fotos']) and not r and 'Erfurt' in o and all(round(v,1)==v for p in o.values() for v in p));r and print(r[:5],o)
        ok(wer+': keine Kacheln, kein Original',q.evaluate("id=>Promise.all(['/api/kachel/10/500/300','/bild/'+id+'/o7.jpg'].map(k=>fetch(k).then(r=>r.status))).then(l=>l.every(s=>s===403))",l[0]))
        warte(q,"document.body.classList.contains('bereit')&&!!karteDa()&&!location.hash.includes('link')");q.wait_for_timeout(300);q.evaluate('karteAuf()');ok(wer+': Karte grob, nichts zum Nachtragen',warte(q,bereit) and q.evaluate("(karteFlug(Karte.x,Karte.y,15,true),$('kgenau').hidden&&!Karte.punkte.length)"));q.wait_for_timeout(400);ok(wer+': bleibt bei Stufe 9',q.evaluate("Karte.z<=9&&!Karte.haupt.lage.fein"));s(q,wer.lower());cq.close()
    g.evaluate("n=>api('links/'+n,{method:'DELETE'})",li['nr'])
    for w,h in [(360,740)]:
        ch,m=seite(w,h,True);m.evaluate("karteAuf()");warte(m,bereit);s(m,'handy');m.evaluate("punkteZeigen('Erfurt')");m.wait_for_timeout(1200);s(m,'handy-genau');m.evaluate("id=>pinTipp({l:[Karte.punkte.find(o=>o.fs.some(f=>f.id===id))]})",id);s(m,'handy-punkt');ok('Handy: passt in die Breite',m.evaluate("document.documentElement.scrollWidth<=innerWidth+1&&$('kquelle').getBoundingClientRect().right<=innerWidth"));m.evaluate("ortZu()");m.wait_for_timeout(400);m.tap('#kmehrk');m.wait_for_timeout(300);m.tap('#kgenau');s(m,'handy-nachtragen');ch.close()
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
