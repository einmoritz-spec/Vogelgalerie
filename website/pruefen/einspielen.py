# Prüft das Einspielen einer Sicherung und die Reihe der fehlenden Arten in „Echte Größe“.
# Voraussetzung: pruefen/start.sh und pruefen/seite.py sind gelaufen. Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import glob,sys
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def soll(was,ist,wert):
    print(' ',was,str(ist)[:120])
    if ist!=wert: F.append(f'{was}: {str(ist)[:200]} statt {str(wert)[:200]}')
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(b_,h,m):
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2,is_mobile=m,has_touch=m,storage_state='/tmp/zustand-test.json',locale='de-DE');g=c.new_page();g.set_default_timeout(20000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U);g.wait_for_timeout(1200);return c,g
    c,g=seite(1440,900,False);auf=lambda g:(g.evaluate('einspielenFenster()'))
    if g.evaluate('FOTOS.length')<4 or not g.evaluate("FOTOS.some(f=>f.g[0]==='o')"): # alle Testbilder, in Stufe „Original“
        g.evaluate("()=>{S.qualitaet='voll';hochladenAuf()}");g.set_input_files('#dateien',sorted(glob.glob('/tmp/testbilder/*.jpg')))
        while not g.evaluate("Q.length&&Q.every(q=>q.status!=='liest')"): g.wait_for_timeout(200)
        g.evaluate("()=>{for(const q of Q)q.art||='tagpfauenauge' in ALLEID?'tagpfauenauge':ARTEN[0].id;hochMalen()}");g.click('#hoch footer .ja');g.wait_for_timeout(1000)
        while g.evaluate('laufend'): g.wait_for_timeout(300)
        g.reload();g.wait_for_timeout(1200)
    # Etwas Eigenes an jedem Foto, damit man sieht, ob es zurückkommt
    g.evaluate("(async()=>{for(const k of KORB)await api('papierkorb/'+k.foto.id,{method:'DELETE'});const f=FOTOS[0];await fotoSichern({...f,ort:'Texel',geschichte:'Test'});S.tafel.spiegel[f.id]=true;S.kat[0].f[f.id]=1;S.buehne.titel='Vorher';Speicher.merken();await Speicher.senden();await laden()})()");g.wait_for_timeout(1500)
    # tf (Bilder für „Echte Größe“) kommt nicht aus der Sicherung, die Seite rechnet es neu
    lies="""async()=>{const d=await api('daten'),h=async u=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',await(await fetch(u,{cache:'no-store'})).arrayBuffer()))].slice(0,8).join();const o={};for(const f of d.fotos)o[f.id]=[JSON.stringify({...f,tf:undefined}),...await Promise.all(['g','d','m','k','t'].filter(k=>f[k]).map(k=>h('/bild/'+f.id+'/'+f[k])))];return o}"""
    alt=g.evaluate(lies);n=len(alt);erst=g.evaluate('FOTOS[0].id');teile=[];g.on('download',lambda d:teile.append(d))
    g.evaluate('sichern(sicherListe(),()=>{},()=>false)');g.wait_for_timeout(700);teile[0].save_as(f'{Z}/ganz.zip');teile.clear()
    g.evaluate('()=>{ZIPTEIL=3e5}');g.evaluate('sichern(sicherListe(),()=>{},()=>false)');g.wait_for_timeout(1200);T=[]
    for i,d in enumerate(teile): d.save_as(f'{Z}/t{i}.zip');T.append(f'{Z}/t{i}.zip')
    soll('mehrere Teile',len(T)>1,True)
    def lade(g,l): g.set_input_files('#sicherungsdatei',l);g.wait_for_timeout(700);return g.inner_text('#fenster .sinfo')
    # Falsche und unvollständige Dateien
    auf(g);open('/tmp/falsch.zip','wb').write(b'PK nichts'*50);soll('keine Sicherung',lade(g,['/tmp/falsch.zip']),'Das ist keine Sicherung dieser Website.')
    soll('Teil 1 fehlt',lade(g,T[1:]),'Teil 1 der Sicherung fehlt.');print('  nichts fehlt:',lade(g,[f'{Z}/ganz.zip']));soll('Knopf gesperrt',g.is_disabled('#fenster .ja'),True);g.evaluate("$('fenster').close()")
    # Eins endgültig weg, eins im Papierkorb, eins verändert
    ids=g.evaluate('FOTOS.map(f=>f.id)');g.evaluate("""async ids=>{await api('foto/'+ids[0],{method:'DELETE'});await api('papierkorb/'+ids[0],{method:'DELETE'});await api('foto/'+ids[1],{method:'DELETE'});await fotoSichern({...FOTO[ids[2]],ort:'Neuer Ort'});await laden();S.buehne.titel='Nachher';delete S.tafel.spiegel[ids[0]];Speicher.merken();await Speicher.senden();await laden();neuzeichnen()}""",ids);soll('vorher',g.evaluate('[FOTOS.length,KORB.length]'),[n-2,1])
    auf(g);print('  nur Teil 1:',lade(g,T[:1]));print('  alles:',lade(g,T));g.screenshot(path=f'{Z}/einspielen-pc.png');g.click('#fenster .ja');g.wait_for_timeout(3000);print('  ',g.inner_text('#fenster .sinfo'));g.screenshot(path=f'{Z}/einspielen-fertig.png')
    neu=g.evaluate(lies);soll('alle wieder da',sorted(neu),sorted(alt));soll('gelöschtes Foto gleich',neu[ids[0]],alt[ids[0]]);soll('aus dem Papierkorb gleich',neu[ids[1]],alt[ids[1]]);soll('neuere Angaben bleiben',g.evaluate('id=>FOTO[id].ort',ids[2]),'Neuer Ort')
    soll('Spiegelung und Kategorie zurück, Startseite unverändert',g.evaluate('id=>[S.tafel.spiegel[id],S.kat[0].f[id],S.buehne.titel]',ids[0]),[True,1,'Nachher']);g.evaluate("$('fenster').close()")
    # Ganz zurücksetzen, am Handy, mit Nachfrage
    d,h=seite(390,844,True);auf(h);lade(h,[f'{Z}/ganz.zip']);h.click('#fenster .schalt');h.wait_for_timeout(200);h.screenshot(path=f'{Z}/einspielen-handy.png');h.click('#fenster .ja');h.wait_for_timeout(200);soll('Nachfrage',h.inner_text('#fenster .ja'),'Wirklich zurücksetzen?');h.screenshot(path=f'{Z}/einspielen-handy-sicher.png');h.click('#fenster .ja');h.wait_for_timeout(3000)
    soll('alles wie gesichert',h.evaluate(lies),alt);h.reload();h.wait_for_timeout(1200);soll('Stand wie gesichert',h.evaluate('S.buehne.titel'),'Vorher')
    # Alles weg, dann aus der Sicherung neu aufgebaut
    h.evaluate("(async()=>{for(const f of [...FOTOS]){await api('foto/'+f.id,{method:'DELETE'});await api('papierkorb/'+f.id,{method:'DELETE'})}await api('stand?nr='+Speicher.nr,{method:'PUT',body:'{}'})})()");h.wait_for_timeout(1500);h.reload();h.wait_for_timeout(1200);soll('leer',h.evaluate('FOTOS.length'),0)
    auf(h);lade(h,T);h.click('#fenster .ja');h.wait_for_timeout(4000);print('  ',h.inner_text('#fenster .sinfo'));soll('neu aufgebaut',h.evaluate(lies),alt);soll('mit Stand',h.evaluate('S.buehne.titel'),'Vorher')
    h.evaluate("$('fenster').close()");h.evaluate("()=>{S.buehne.titel='';S.qualitaet='standard';Speicher.merken()}");h.wait_for_timeout(1000);d.close()
    # Fehlende Arten nacheinander
    for name,b_,h_,m in [('pc',1440,900,False),('handy',390,844,True)]:
        d,h=seite(b_,h_,m);h.evaluate("(async()=>{for(const f of FOTOS.filter(f=>f.t))await fotoSichern({...f,ok:0});geh('tafel')})()");h.wait_for_timeout(1200);l=h.evaluate('luecken().length');soll('es fehlen Arten',l>1,True);h.click('#k-menue');h.click('#k-ansicht');h.wait_for_timeout(900);h.screenshot(path=f'{Z}/luecken-{name}-ansicht.png');h.click('.lueckenk');h.wait_for_timeout(700);h.screenshot(path=f'{Z}/luecken-{name}.png')
        if h.evaluate("(()=>{const s=document.querySelector('.mseite');return s.scrollWidth>s.clientWidth+1||document.documentElement.scrollWidth>innerWidth+1})()"): F.append(name+': zu breit')
        h.click('.mfuss .tk:has-text("Überspringen")')
        for i in range(l-1): h.wait_for_timeout(400);h.click('.mfuss .ja');h.wait_for_timeout(500)
        h.wait_for_timeout(700);soll('eine übersprungen',h.evaluate("[luecken().length,seite,$('mess').hidden]"),[1,'tafel',True]);h.screenshot(path=f'{Z}/luecken-{name}-ende.png')
        h.evaluate('lueckenReihe()');h.wait_for_timeout(400);h.click('.mfuss .ja');h.wait_for_timeout(900);soll('alle da',h.evaluate("[luecken().length,ARTEN.filter(a=>FOTOS.some(f=>f.art===a.id&&f.t)&&!tafelfotos(a).length).length]"),[0,0]);d.close()
    print('Fehler:',F or 'keine');b.close();sys.exit(bool(F))
