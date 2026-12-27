# Prüft Papierkorb und Sicherung: löschen, Gastsperre, zurückholen, erneut hochladen, endgültig löschen, ZIP auspacken und vergleichen.
# Voraussetzung: pruefen/start.sh und pruefen/seite.py sind gelaufen. Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import glob,json,subprocess,sys,zipfile
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def soll(was,ist,wert):
    print(' ',was,ist)
    if ist!=wert: F.append(f'{was}: {ist} statt {wert}')
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(b_,h,m,zustand='/tmp/zustand-test.json'):
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2,is_mobile=m,has_touch=m,storage_state=zustand,locale='de-DE');g=c.new_page();g.set_default_timeout(20000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U);g.wait_for_timeout(1200);return c,g
    c,g=seite(1440,900,False);gc,gast=None,None
    code=g.evaluate("api('zugang').then(z=>z.code)");gc=b.new_context(locale='de-DE');gast=gc.new_page();gast.goto(U);gast.evaluate("code=>fetch('/api/anmelden',{method:'POST',body:JSON.stringify({code})})",code);gast.goto(U);gast.wait_for_timeout(1000)
    status="u=>fetch(u,{cache:'no-store'}).then(r=>r.status)";laedt="u=>new Promise(j=>{const i=new Image;i.onload=()=>j(true);i.onerror=()=>j(false);i.src=u+'?'+Math.random()})"
    g.evaluate("(async()=>{for(const k of KORB)await api('papierkorb/'+k.foto.id,{method:'DELETE'});KORB=[]})()") # Reste eines abgebrochenen Laufs
    if g.evaluate('FOTOS.length')<4: # von einem früheren Lauf fehlen Bilder
        g.evaluate('hochladenAuf()');g.set_input_files('#dateien',sorted(glob.glob('/tmp/testbilder/*.jpg')))
        while not g.evaluate("Q.length&&Q.every(q=>q.status!=='liest')"): g.wait_for_timeout(200)
        g.evaluate("a=>{for(const q of Q)q.art||=a;hochMalen()}",g.evaluate('FOTOS[0].art'));g.click('#hoch footer .ja');g.wait_for_timeout(1000)
        while g.evaluate('laufend'): g.wait_for_timeout(300)
        g.reload();g.wait_for_timeout(1200)
    n=g.evaluate('FOTOS.length');ids=g.evaluate('FOTOS.slice(0,3).map(f=>f.id)');url=g.evaluate('bildG(FOTOS[0])');vorher=g.evaluate("api('zugang').then(z=>z.bytes)")
    soll('Gast sieht Bild vorher',gast.evaluate(laedt,url),True)
    # Ausgeblendet, nicht auf der Tafel (dort sähen es Gäste trotzdem) und mit eigenem Platz: beides muss Löschen und Zurückholen überstehen
    g.evaluate("async id=>{aendern(s=>{s.reihe=[...s.reihe.filter(x=>x!==id),id];s.weg.push(id);s.tafel.fotos[FOTO[id].art]=[]});await Speicher.senden()}",ids[0])
    # Über die Oberfläche löschen
    g.evaluate('id=>{leeren();neuzeichnen();zeigen(id,[FOTO[id]])}',ids[0]);g.wait_for_timeout(400);g.click('#aendern');g.click('#fenster .weg');g.screenshot(path=f'{Z}/korb-loeschen.png');g.click('#fenster .weg');g.wait_for_timeout(700);g.screenshot(path=f'{Z}/korb-geloescht.png')
    for i in ids[1:]: g.evaluate("async id=>{await api('foto/'+id,{method:'DELETE'});insPapier(FOTO[id]);neuzeichnen()}",i)
    soll('nach dem Löschen',g.evaluate('[FOTOS.length,KORB.length]'),[n-3,3]);soll('Speicher zählt den Papierkorb mit',g.evaluate("api('zugang').then(z=>z.bytes)"),vorher)
    soll('Gast nach dem Löschen',gast.evaluate(laedt,url),False);soll('Gast bekommt keinen Papierkorb',gast.evaluate("api('daten').then(d=>'korb' in d)"),False);soll('Gast darf nicht zurückholen',gast.evaluate("id=>fetch('/api/papierkorb/'+id,{method:'POST'}).then(r=>r.status)",ids[0]),403)
    soll('Nachzügler ändern nichts',g.evaluate("id=>api('foto/'+id,{method:'PUT',body:JSON.stringify(KORB.find(k=>k.foto.id===id).foto)}).then(()=>200,e=>e.status)",ids[0]),409)
    soll('Freisteller-Nachzügler',g.evaluate("id=>api('bild/'+id+'/t9.png',{method:'PUT',body:new Blob(['x'])}).then(()=>200,e=>e.status)",ids[0]),409)
    g.evaluate('aendern(s=>{s.abstand=11});Speicher.senden()');g.wait_for_timeout(500);g.reload();g.wait_for_timeout(1200);soll('nach dem Neuladen',g.evaluate('[FOTOS.length,KORB.length]'),[n-3,3])
    for name,b_,h,m in [('pc',1440,900,False),('handy',390,844,True)]:
        d,s=seite(b_,h,m);s.click('#k-menue');s.click('#k-verwaltung');s.wait_for_timeout(900);s.locator('#feld .konto').last.evaluate('e=>e.scrollIntoView({block:"end"})');s.wait_for_timeout(200);s.screenshot(path=f'{Z}/sicherung-{name}-ansicht.png');s.click('text=/^Papierkorb/');s.wait_for_timeout(500);s.click('.korb .kf >> nth=0');s.click('.korb .kf >> nth=1');s.wait_for_timeout(300);s.screenshot(path=f'{Z}/korb-{name}.png');s.click('.korbf .weg');s.wait_for_timeout(100);s.evaluate("[...document.querySelectorAll('.korbf .kr .tk')].some(b=>b.scrollWidth>b.clientWidth+1)") and F.append(name+': Knopf zu eng');s.screenshot(path=f'{Z}/korb-{name}-sicher.png')
        if s.evaluate("(()=>{const f=$('fenster');return f.scrollWidth>f.clientWidth+1||document.documentElement.scrollWidth>innerWidth+1})()"): F.append(name+': zu breit')
        s.click('.korbf .sym');s.click('text=Alles sichern');s.wait_for_timeout(300);s.screenshot(path=f'{Z}/sicherung-{name}.png');d.close()
    # Eins zurückholen, eins endgültig löschen
    g.evaluate('korbFenster()');g.click('.korb .kf >> nth=2');g.click('.korbf .ja');g.wait_for_timeout(900);soll('zurückgeholt',g.evaluate('[FOTOS.length,KORB.length]'),[n-2,2]);soll('ausgeblendet geblieben',[g.evaluate('id=>S.weg.includes(id)',ids[0]),gast.evaluate(laedt,url)],[True,False]);soll('am alten Platz',g.evaluate("S.reihe.at(-1)"),ids[0]);g.evaluate("id=>{aendern(s=>{s.weg=s.weg.filter(x=>x!==id);delete s.tafel.fotos[FOTO[id].art]});return Speicher.senden()}",ids[0]);g.wait_for_timeout(300);soll('Gast sieht es wieder',gast.evaluate(laedt,url),True)
    soll('Bild und Angaben heil',g.evaluate("async id=>{const f=(await api('daten')).fotos.find(f=>f.id===id);return (await Promise.all(['g','k','t'].filter(k=>f[k]).map(k=>fetch('/bild/'+id+'/'+f[k]).then(r=>r.status)))).every(s=>s===200)}",ids[0]),True)
    weg=g.evaluate('bildG(KORB[0].foto)');g.click('.korb .kf >> nth=0');g.click('.korbf .weg');g.click('.korbf .weg');g.wait_for_timeout(900);soll('endgültig weg',[g.evaluate('KORB.length'),g.evaluate(status,weg)],[1,404])
    # Dieselbe Datei noch einmal hochladen, während sie im Papierkorb liegt
    rest=g.evaluate('KORB[0].foto');g.evaluate('$("fenster").close()');treffer=[x for x in glob.glob('/tmp/testbilder/*') if x.split('/')[-1].rsplit('.',1)[0].upper()==rest['datei']]
    if treffer:
        g.evaluate('hochladenAuf()');g.set_input_files('#dateien',treffer)
        while not g.evaluate("Q.length&&Q.every(q=>q.status!=='liest')"): g.wait_for_timeout(200)
        g.evaluate("a=>{for(const q of Q)q.art||=a;hochMalen()}",rest['art']);g.click('#hoch footer .ja');g.wait_for_timeout(1000)
        while g.evaluate('laufend'): g.wait_for_timeout(300)
        r=g.evaluate("api('daten').then(d=>[d.korb.length,d.fotos.length,d.fotos[0].rev])");print('  erneut hochgeladen',r)
        gleich=g.evaluate("id=>!!FOTO[id]",rest['id'])
        if gleich: soll('ersetzt den Papierkorb',r,[0,n-1,rest['rev']+1])
    else: F.append('Testbild nicht gefunden: '+rest['datei'])
    # Stufe „Original“: Kameradatei samt Bildschirmfassung übersteht den Papierkorb und liegt unverändert in der Sicherung
    orig=sorted(glob.glob('/tmp/testbilder/*.jpg'))[0];g.evaluate("()=>{Q=[];S.qualitaet='voll';hochladenAuf()}");g.set_input_files('#dateien',orig)
    while not g.evaluate("Q.length&&Q.every(q=>q.status!=='liest')"): g.wait_for_timeout(200)
    g.evaluate("a=>{for(const q of Q)q.art||=a;hochMalen()}",rest['art']);oid=g.evaluate('Q[0].id');g.click('#hoch footer .ja');g.wait_for_timeout(1000)
    while g.evaluate('laufend'): g.wait_for_timeout(300)
    o=g.evaluate('id=>FOTO[id]',oid);soll('Original gespeichert',[o['g'][0],o.get('d','-')[0]],['o','d'])
    g.evaluate("async id=>{await api('foto/'+id,{method:'DELETE'});await api('papierkorb/'+id,{method:'POST'})}",oid);soll('Original nach dem Zurückholen',[g.evaluate(status,f"/bild/{oid}/{o[k]}") for k in 'gd'],[200,200])
    # Sicherung: auspacken, Prüfsummen, jede Datei mit dem Server vergleichen
    g.reload();g.wait_for_timeout(1200);g.click('#k-menue');g.click('#k-verwaltung');g.wait_for_timeout(700);g.click('text=Alles sichern')
    with g.expect_download() as d: g.click('#fenster .ja')
    d.value.save_as(f'{Z}/sicherung.zip');g.wait_for_timeout(600);g.screenshot(path=f'{Z}/sicherung-fertig.png');print('  Datei',d.value.suggested_filename)
    z=zipfile.ZipFile(f'{Z}/sicherung.zip');soll('ZIP heil',z.testzip(),None);soll('unzip heil',subprocess.run(['unzip','-tq',f'{Z}/sicherung.zip'],capture_output=True).returncode,0);a=json.loads(z.read('Angaben.json'));print('  z. B.',[x for x in z.namelist() if x.startswith('Bilder')][:3])
    soll('Fotos in den Angaben',len(a['fotos']),g.evaluate('FOTOS.length'));soll('alle Dateien drin',sorted(x['pfad'] for x in a['dateien']),sorted(x for x in z.namelist() if x!='Angaben.json'))
    import hashlib
    sha="async u=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',await (await fetch(u,{cache:'no-store'})).arrayBuffer()))].map(b=>b.toString(16).padStart(2,'0')).join('')"
    soll('Inhalt gleich',all(hashlib.sha256(z.read(x['pfad'])).hexdigest()==g.evaluate(sha,f"/bild/{x['foto']}/{x['datei']}") for x in a['dateien']),True)
    soll('Original unverändert gesichert',open(orig,'rb').read()==z.read(next(x['pfad'] for x in a['dateien'] if x['foto']==oid and x['datei'][0]=='o')),True)
    # Kleine Teile: mehrere ZIP-Dateien, zusammen vollständig
    t=[];g.on('download',lambda d:t.append(d));g.evaluate('()=>{ZIPTEIL=1e5}');teile=g.evaluate('sichern(sicherListe(),()=>{},()=>false)');g.wait_for_timeout(1500);namen=[]
    for i,d in enumerate(t): d.save_as(f'{Z}/teil{i}.zip');y=zipfile.ZipFile(f'{Z}/teil{i}.zip');y.testzip() and F.append('Teil kaputt');namen+=y.namelist()
    soll('Teile',len(t),teile);soll('mehr als einer',teile>1,True);soll('Teile vollständig',sorted(namen),sorted(z.namelist()));print('  ',[d.suggested_filename for d in t][:2])
    print('Fehler:',F or 'keine');b.close();sys.exit(bool(F))
