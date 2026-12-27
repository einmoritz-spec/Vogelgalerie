# Jungtiere: beim Hochladen und unter „Angaben“ als juvenil kennzeichnen, Größe im Größenvergleich, Filter, Gäste. Nach seite.py, Bilder in /tmp/pruefung.
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFilter
import json,os,sys
U='http://localhost:8787/';Z='/tmp/pruefung';T='/tmp/jungbilder';os.makedirs(Z,exist_ok=True);os.makedirs(T,exist_ok=True)
def vogel(name,farbe,kopf,kind):
    im=Image.composite(Image.new('RGB',(1600,1100),(150,170,120)),Image.new('RGB',(1600,1100),(90,115,75)),Image.linear_gradient('L').resize((1600,1100)));d=ImageDraw.Draw(im)
    if kind: d.ellipse([560,480,960,790],fill=farbe);d.ellipse([860,340,1080,560],fill=farbe);d.polygon([(1065,430),(1140,460),(1065,480)],fill=(60,50,50));d.ellipse([985,410,1015,440],fill=(20,15,15));B=[700,820]
    else: d.ellipse([430,430,1010,780],fill=farbe);d.polygon([(460,560),(250,520),(470,680)],fill=kopf);d.polygon([(900,560),(1010,250),(1090,260),(1010,640)],fill=farbe);d.ellipse([985,190,1140,320],fill=kopf);d.polygon([(1125,235),(1240,270),(1125,290)],fill=(200,110,90));d.ellipse([1060,230,1085,255],fill=(250,200,60));B=[660,800]
    for x in B: d.line([(x,770),(x+10,930)],fill=(190,110,90),width=20);d.polygon([(x-10,925),(x+80,945),(x-10,945)],fill=(190,110,90))
    im.filter(ImageFilter.GaussianBlur(1)).save(f'{T}/{name}.jpg',quality=92)
vogel('Nilgans_1',(165,125,90),(110,60,45),0);vogel('Nilgans_2',(200,175,120),(200,175,120),1);vogel('Nilgans_3',(120,95,70),(120,95,70),1)
with sync_playwright() as p:
    b=p.chromium.launch();F=[]
    def seite(b_,h,handy=False,zustand='/tmp/zustand-test.json'):
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2,is_mobile=handy,has_touch=handy,storage_state=zustand,locale='de-DE');g=c.new_page();g.set_default_timeout(15000)
        g.on('pageerror',lambda e:F.append(str(e)[:300]));g.on('console',lambda m:m.type=='error' and 'api/groesse' not in m.location.get('url','') and not m.text.startswith('Größe') and F.append('Konsole: '+m.text[:200]));return c,g
    def soll(was,ist,soll_):
        print(('ok    ' if ist==soll_ else 'FALSCH'),was,'' if ist==soll_ else f'{ist!r} statt {soll_!r}');ist==soll_ or F.append(was)
    bild=lambda g,n:(g.wait_for_timeout(700),g.screenshot(path=f'{Z}/jung-{n}.png'))
    N="FOTOS.filter(f=>f.art==='nilgans').sort((a,b)=>a.datei.localeCompare(b.datei))"
    def warten(g,x):
        for _ in range(200):
            if g.evaluate(x): return
            g.wait_for_timeout(300)
        F.append('wartet vergeblich: '+x)
    # ---------- Größen ----------
    c,g=seite(1440,900);g.goto(U);g.wait_for_timeout(1500)
    soll('alle Vögel haben eine Jungtiergröße',g.evaluate("ALLE.filter(a=>a.k==='v'&&!a.ohne&&!a.id.startsWith('x_')&&!jungArt(a).laenge).map(a=>a.name)"),[])
    soll('kleiner als ausgewachsen, Vorschlag dazwischen',g.evaluate("ALLE.filter(a=>JUNGANTEIL[a.id]&&a.laenge).filter(a=>{const j=jungArt(a);return !(j.laenge[0]>0&&j.laenge[0]<=j.typ&&j.typ<mitte(a))}).map(a=>a.name)"),[])
    soll('Pflanzen und Landschaften nicht',g.evaluate("[kannJung({k:'p'}),kannJung(ALLEID.landschaft),kannJung(ALLEID.nilgans)]"),[False,False,True])
    # ---------- Hochladen ----------
    g.evaluate("(async()=>{for(const f of "+N+")await api('foto/'+f.id,{method:'DELETE'});for(const k of (await api('daten')).korb)await api('papierkorb/'+k.foto.id,{method:'DELETE'});delete S.tafel.fotos.nilgans;Speicher.merken();await Speicher.senden()})()");g.wait_for_timeout(1500);g.reload();g.wait_for_timeout(1500)
    g.click('#k-menue');g.click('#k-plus');g.set_input_files('#dateien',[f'{T}/Nilgans_{i}.jpg' for i in (1,2)]);warten(g,"Q.length===2&&Q.every(q=>q.status==='bereit')");g.wait_for_timeout(500)
    g.evaluate("qw=new Set(Q.filter(q=>q.name==='Nilgans_2.jpg'));hochMalen()");g.click('.jfeld .chip');g.wait_for_timeout(400);soll('Größe beim Hochladen',g.inner_text('.hseite .artgr span'),'Juvenil 17–68 cm');bild(g,'pc-hochladen')
    soll('eigene Karte',g.evaluate("[...document.querySelectorAll('.hk b')].map(x=>x.textContent).sort()"),['Nilgans','Nilgans, juvenil'])
    g.evaluate("qw=new Set(Q);hochMalen()");soll('verschieden',g.get_attribute('.jfeld .chip','aria-pressed'),'mixed')
    g.click('#hoch footer .ja');g.wait_for_timeout(1500);warten(g,'!laufend')
    soll('gespeichert',g.evaluate(N+".map(f=>[f.datei,!!f.jung])"),[['NILGANS_1',False],['NILGANS_2',True]])
    soll('beide müssen gemessen werden',g.evaluate("luecken().filter(x=>x.a.id==='nilgans').length"),2)
    # ---------- Messen ----------
    g.evaluate("messen("+N+"[1].id)");g.wait_for_timeout(900);soll('nur ganzer Körper und eigene Strecke',g.evaluate("[...document.querySelectorAll('.mseite .chips .chip')].map(x=>x.textContent)"),['Schnabel bis Schwanzende','Eigene Strecke']);soll('Name beim Messen',g.inner_text('.mkopf h2'),'Nilgans, juvenil');bild(g,'pc-messen');g.click('.mfuss .ja');g.wait_for_timeout(700)
    g.evaluate("messen("+N+"[0].id)");g.wait_for_timeout(700);g.click('.mfuss .ja');g.wait_for_timeout(900)
    soll('Größe des Jungtiers',g.evaluate(N+"[1].mess.k"),34)
    # ---------- Größenvergleich ----------
    g.evaluate("klasse='v';geh('tafel')");warten(g,"document.querySelectorAll('#blatt .bz').length>=2");g.wait_for_timeout(2500)
    soll('beide auf der Tafel',g.evaluate("[...document.querySelectorAll('#blatt .bz .nm')].map(x=>x.textContent).filter(x=>x.startsWith('Nil')).sort()"),['Nilgans','Nilgans, juvenil'])
    soll('Jungtier halb so groß',g.evaluate("(()=>{const l=belegung().filter(v=>v.f.art==='nilgans'),j=l.find(v=>v.f.jung),e=l.find(v=>!v.f.jung);return Math.max(j.w,j.h)<Math.max(e.w,e.h)*.75})()"),True)
    warten(g,"FOTOS.filter(f=>f.art==='nilgans').every(stilDa)");g.wait_for_timeout(1500);bild(g,'pc-tafel')
    soll('Käfer bis Schwan nimmt das ausgewachsene',g.evaluate("!zoomMoeglich(ART.nilgans).f.jung"),True)
    # ---------- Filter ----------
    g.evaluate("klasse='';geh('bilder');wahl.kat.add('_jung');neuzeichnen()");soll('Filter Juvenil',g.evaluate('liste.map(f=>f.datei)'),['NILGANS_2']);soll('in der Kategorienliste',g.evaluate("katListe('').at(-1).textContent.includes('Juvenil')"),True);g.evaluate('leeren();neuzeichnen()');soll('ohne Filter alle',g.evaluate('mitBuehne(liste).length===FOTOS.filter(sichtbar).length'),True)
    # ---------- Angaben ----------
    g.evaluate("zeigen("+N+"[0].id)");g.click('#aendern');g.wait_for_timeout(400);soll('noch nicht juvenil',[g.get_attribute('#fenster .jfeld .chip','aria-pressed'),g.inner_text('#fenster .artgr span')],['false','68 cm'])
    g.click('#fenster .jfeld .chip');soll('Größe wechselt',g.inner_text('#fenster .artgr span'),'Juvenil 17–68 cm');bild(g,'pc-angaben');g.click('#fenster .ja');g.wait_for_timeout(900)
    soll('juvenil, bleibt gemessen',g.evaluate(N+".map(f=>[!!f.jung,f.ok,f.mess.k])[0]"),[True,1,34]);soll('Marke in der Großansicht',g.inner_text('#text .jmarke'),'Juvenil')
    g.click('#aendern');g.click('#fenster .jfeld .chip');g.click('#fenster .ja');g.wait_for_timeout(900);soll('wieder ausgewachsen',g.evaluate(N+".map(f=>['jung' in f,f.ok,'k' in f.mess])[0]"),[False,1,False])
    # ---------- Raupen: nachgeschlagen (hier nachgestellt), sonst selbst messen ----------
    g.evaluate("zu()");g.wait_for_timeout(500);g.route('**/api/groesse?*',lambda r:r.fulfill(json={'laenge':[4.2,4.2],'satz':'Die Raupen werden circa 42 Millimeter lang.','seite':'Tagpfauenauge'}))
    ra="FOTOS.find(f=>ART[f.art].name==='Tagpfauenauge')";alt=g.evaluate("JSON.stringify("+ra+")");g.evaluate("zeigen("+ra+".id)");g.click('#aendern');g.click('#fenster .jfeld .chip');g.wait_for_timeout(600);soll('Raupe',g.inner_text('#fenster .artgr span'),'Juvenil bis 42 mm')
    g.click('#fenster .ja');g.wait_for_timeout(1000);soll('Raupe gespeichert',g.evaluate("[!!"+ra+".jung,"+ra+".mess.teil,"+ra+".mess.k,ART["+ra+".art].jlaenge]"),[True,'koerper',4.2,[4.2,4.2]])
    # ---------- Größe von Hand ----------
    g.evaluate("zu()");g.wait_for_timeout(400);g.evaluate("artFenster(ALLEID.nilgans,()=>{})");g.wait_for_timeout(400);soll('Felder vorbelegt',g.evaluate("[...document.querySelectorAll('#fenster .zwei2')].at(-1).innerText.includes('Juvenil von (cm)')"),True);e=g.locator('#fenster .zwei2').last.locator('input');soll('Werte',[e.nth(0).input_value(),e.nth(1).input_value()],['17','68']);bild(g,'pc-art')
    e.nth(0).fill('20');e.nth(1).fill('45');g.click('#fenster .ja');g.wait_for_timeout(900);soll('von Hand',g.evaluate("[jungArt(ALLEID.nilgans).laenge,jungArt(ALLEID.nilgans).typ,ALLEID.nilgans.laenge]"),[[20,45],30,[68,68]])
    g.evaluate("artFenster(ALLEID.nilgans,()=>{})");e=g.locator('#fenster .zwei2').last.locator('input');e.nth(0).fill('');e.nth(1).fill('');g.click('#fenster .ja');g.wait_for_timeout(900);soll('leer = wieder aus dem Verzeichnis',g.evaluate("jungArt(ALLEID.nilgans).laenge"),[17,68])
    soll('keine Fotokennung bei den gespeicherten Arten',g.evaluate("api('daten').then(d=>d.arten.filter(a=>'foto' in a||'jfoto' in a).length)"),0)
    g.evaluate("a=>fotoSichern(JSON.parse(a))",alt);g.wait_for_timeout(700);g.unroute('**/api/groesse?*')
    # ---------- Gast ----------
    g.evaluate("(()=>{const i="+N+"[1].id;if(!S.weg.includes(i))S.weg.push(i);Speicher.merken()})()");g.wait_for_timeout(1600);code=g.evaluate("api('zugang').then(z=>z.code)")
    q,h=seite(1440,900,False,None);h.goto(U);h.fill('input',code);h.keyboard.press('Enter');h.wait_for_timeout(2500);soll('Gast sieht das ausgeblendete Jungtier auf der Tafel',h.evaluate("belegung().some(v=>v.f.jung&&v.f.art==='nilgans')"),True);soll('Größe beim Gast gleich',h.evaluate("belegung().find(v=>v.f.jung&&v.f.art==='nilgans').w.toFixed(2)"),g.evaluate("belegung().find(v=>v.f.jung&&v.f.art==='nilgans').w.toFixed(2)"));q.close()
    g.evaluate("(()=>{S.weg=S.weg.filter(i=>i!=="+N+"[1].id);Speicher.merken()})()");g.wait_for_timeout(1500);c.close()
    # ---------- Handy ----------
    for name,w,h_ in (('handy',390,844),('handy360',360,740)):
        c,g=seite(w,h_,True);g.goto(U);g.wait_for_timeout(1500);bild(g,name+'-start');g.evaluate("zeigen("+N+"[1].id)");bild(g,name+'-foto');g.click('#aendern');bild(g,name+'-angaben');g.evaluate("$('fenster').close();zu()");g.wait_for_timeout(400);g.evaluate("klasse='v';geh('tafel')");g.wait_for_timeout(3500);bild(g,name+'-tafel')
        g.evaluate("messen("+N+"[1].id)");g.wait_for_timeout(700);bild(g,name+'-messen');g.evaluate('messenZu()')
        g.evaluate('hochladenAuf()');g.set_input_files('#dateien',[f'{T}/Nilgans_3.jpg']);warten(g,"Q.length===1&&Q[0].status==='bereit'");g.wait_for_timeout(600);g.evaluate("qw=new Set(Q);hochMalen()");g.click('.jfeld .chip');bild(g,name+'-hochladen');soll(name+' nicht breiter',g.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),True);c.close()
    print('Fehler:',F or 'keine');b.close();sys.exit(bool(F))
