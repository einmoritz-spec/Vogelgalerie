# Zwei Geräte gleichzeitig: PC und Handy ändern beide etwas, nichts darf still verloren gehen.
# Voraussetzung: pruefen/start.sh läuft und pruefen/seite.py hat Bilder hochgeladen (/tmp/zustand-test.json). Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import json,sys
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut):
    print('ok  ' if gut else 'FEHLER',was); gut or F.append(was)
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(b_,h,m=False):
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2,is_mobile=m,has_touch=m,storage_state='/tmp/zustand-test.json',locale='de-DE');g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:F.append(str(e)[:300]));auf(g);return c,g
    def auf(g): g.goto(U);g.wait_for_timeout(900)
    def ruhe(g): # wartet, bis alles gesendet ist
        for _ in range(100):
            if not g.evaluate('Speicher.offen()||Speicher.laeuft'): return
            g.wait_for_timeout(100)
        F.append('Sichern hängt: '+g.evaluate("JSON.stringify([Speicher.fehl,Speicher.laeuft,Speicher.uhr,$('zwist')?.innerText,$('melde')?.textContent])"))
    def frage(g):
        for _ in range(40):
            if g.evaluate("!!$('zwist')"): return g.inner_text('#zwist .zwas')
            g.wait_for_timeout(100)
        return None
    tu=lambda g,js:g.evaluate('()=>{aendern(S=>{'+js+'})}')
    server=lambda g:g.evaluate("api('daten').then(d=>d.stand)")
    c,pc=seite(1440,900);h,hy=seite(390,844,True)
    tu(pc,"S.reihe=FOTOS.map(f=>f.id);S.weg=[];S.groesse={};S.schnitt={};S.plakate=[];S.kat=kopie(GRUND.kat);S.buehne=kopie(GRUND.buehne);S.abstand=10;S.ecken=0;S.layout='mosaik';S.tafel=kopie(GRUND.tafel)");ruhe(pc);auf(pc);auf(hy);ids=pc.evaluate('S.reihe');n=len(ids);ok(f'genug Bilder ({n})',n>=4)
    print('— Verschiedenes geändert: beides bleibt, ohne Frage')
    tu(pc,"S.abstand=22;S.buehne.an=true;S.buehne.titel='Vom PC'");ruhe(pc);tu(hy,"S.ecken=9;S.buehne.text='Vom Handy';S.weg.push(S.reihe[1])");ruhe(hy);s=server(hy)
    ok('Ansicht von beiden',s['abstand']==22 and s['ecken']==9);ok('Bühne von beiden',s['buehne']['titel']=='Vom PC' and s['buehne']['text']=='Vom Handy' and s['buehne']['an']);ok('Ausgeblendet',s['weg']==[ids[1]]);ok('keine Frage',not hy.evaluate("!!$('zwist')"));ok('Handy zeigt die Änderung vom PC',hy.inner_text('#buehne h1')=='Vom PC' and 'anderen Gerät' in hy.inner_text('#melde'))
    hy.screenshot(path=f'{Z}/abgleich-handy-meldung.png');tu(pc,"S.weg=[];S.ecken=0");ruhe(pc);ok('PC sieht das Handy',pc.evaluate('S.buehne.text')=='Vom Handy');ok('Ausgeblendetes vom Handy bleibt',server(pc)['weg']==[ids[1]]);auf(pc);tu(pc,"S.weg=[]");ruhe(pc);auf(hy)
    print('— Reihenfolge: jedes Gerät schiebt ein anderes Bild')
    tu(pc,"const x=S.reihe.shift();S.reihe.push(x)");ruhe(pc);tu(hy,"const x=S.reihe.splice(2,1)[0];S.reihe.splice(1,0,x)");ruhe(hy);r=server(hy)['reihe'];ok('beide Züge drin',r[-1]==ids[0] and r.index(ids[2])<r.index(ids[1]) and sorted(r)==sorted(ids));ok('ohne Frage',not hy.evaluate("!!$('zwist')"))
    hy.evaluate('zurueck()');ruhe(hy);r=server(hy)['reihe'];ok('Rückgängig nimmt nur den eigenen Zug zurück',r[-1]==ids[0] and r.index(ids[1])<r.index(ids[2]))
    print('— Dasselbe geändert: Frage')
    auf(pc);auf(hy)
    for wahl,soll in [('Von diesem Gerät','Handy'),('Vom anderen Gerät','PC')]:
        tu(pc,"S.buehne.titel='PC';S.abstand=pcAb".replace('pcAb','4' if soll=='PC' else '6'));ruhe(pc);tu(hy,f"S.buehne.titel='Handy{'' if soll=='Handy' else 2}';S.ecken="+('3' if soll=='PC' else '5'));w=frage(hy);ok(f'Frage nennt die Bühne: {w}',w=='Bühne');hy.wait_for_timeout(300);hy.screenshot(path=f'{Z}/abgleich-handy-frage.png');hy.keyboard.press('Escape');ok('Esc entscheidet nichts',hy.evaluate("$('zwist').open"));ok('bis dahin bleibt der Stand vom PC',server(pc)['buehne']['titel']=='PC')
        hy.click(f'#zwist >> text={wahl}');ruhe(hy);s=server(hy);ok(f'{wahl}: {s["buehne"]["titel"]}',s['buehne']['titel']==soll);ok('das Übrige ist zusammengeführt',s['abstand']==(4 if soll=='PC' else 6) and s['ecken']==(3 if soll=='PC' else 5));auf(pc)
    tu(hy,"S.buehne.titel='A'");ruhe(hy);tu(pc,"S.buehne.titel='B'");frage(pc);pc.wait_for_timeout(300);pc.screenshot(path=f'{Z}/abgleich-pc-frage.png');pc.click('#zwist >> text=Von diesem Gerät');ruhe(pc);auf(hy)
    print('— Reihenfolge: dasselbe Bild an zwei Stellen')
    a=pc.evaluate('S.reihe');tu(pc,"const x=S.reihe.shift();S.reihe.push(x)");ruhe(pc);tu(hy,"const x=S.reihe.shift();S.reihe.splice(2,0,x)");w=frage(hy);ok(f'Frage nennt die Anordnung: {w}',w=='Anordnung');hy.click('#zwist >> text=Vom anderen Gerät');ruhe(hy);ok('Anordnung vom PC bleibt',server(hy)['reihe']==a[1:]+a[:1])
    print('— Plakate und Kategorien')
    auf(pc);auf(hy);tu(pc,"S.plakate.push({...pNeu(),id:'pa'});S.kat[0].name='Am See'");ruhe(pc);tu(hy,"S.plakate.push({...pNeu(),id:'pb'});S.kat[1].name='Im Schilf';S.kat[0].f[S.reihe[0]]=1");ruhe(hy);s=server(hy);ok('beide Plakate da',{x['id'] for x in s['plakate']}=={'pa','pb'});ok('beide Kategorien',s['kat'][0]['name']=='Am See' and s['kat'][1]['name']=='Im Schilf' and s['kat'][0]['f'])
    auf(pc);tu(pc,"S.plakate=S.plakate.filter(p=>p.id!=='pa')");ruhe(pc);tu(hy,"S.plakate.find(p=>p.id==='pa').mini='x'");ruhe(hy);ok('Vorschaubild holt gelöschtes Plakat nicht zurück',[x['id'] for x in server(hy)['plakate']]==['pb'])
    print('— Tippen, während das andere Gerät sichert')
    auf(pc);auf(hy);hy.evaluate('buehneAuf()');hy.click('#feld .btexte input >> nth=0');hy.keyboard.press('Control+A');hy.keyboard.type('Vögel');tu(pc,"S.abstand=17");ruhe(pc);hy.keyboard.type(' und');hy.wait_for_timeout(1500);hy.keyboard.type(' mehr');ruhe(hy);s=server(hy);ok(f"Titel vollständig: {s['buehne']['titel']}",s['buehne']['titel']=='Vögel und mehr' and s['abstand']==17);hy.evaluate('schliess()')
    print('— Angaben eines Fotos')
    auf(pc);auf(hy);f=ids[0];sich="([id,o])=>{window.fertig=fotoSichern({...FOTO[id],...o}).then(()=>1,e=>e.message)}";foto=lambda g:g.evaluate("id=>api('daten').then(d=>d.fotos.find(f=>f.id===id))",f)
    pc.evaluate(sich,[f,{'ort':'Teich'}]);pc.evaluate('fertig');hy.evaluate(sich,[f,{'jahr':2024,'monat':5,'tag':3}]);hy.evaluate('fertig');x=foto(hy);ok('Ort vom PC und Datum vom Handy',x['ort']=='Teich' and x['jahr']==2024)
    pc.evaluate(sich,[f,{'ort':'Wald'}]);w=pc.evaluate('fertig');hy.evaluate(sich,[f,{'ort':'Wiese'}]);w=frage(hy);ok(f'Frage nennt den Ort: {w}',bool(w) and w.endswith('Ort'));ok('noch nichts überschrieben',foto(pc)['ort']=='Wald');hy.click('#zwist >> text=Von diesem Gerät');hy.evaluate('fertig');ok('gewählte Fassung',foto(hy)['ort']=='Wiese' and foto(hy)['jahr']==2024)
    print('— Seite zu oder Netz weg, bevor gesendet wurde')
    auf(pc);auf(hy);tu(hy,"S.abstand=13");hy.reload();hy.wait_for_timeout(1200);ruhe(hy);ok('Neuladen direkt nach der Änderung',server(hy)['abstand']==13)
    h.set_offline(True);tu(hy,"S.ecken=11");hy.wait_for_timeout(1200);ok('Meldung ohne Netz','Keine Verbindung' in hy.inner_text('#melde'));tu(pc,"S.buehne.text='Inzwischen'");ruhe(pc);h.set_offline(False);hy.wait_for_timeout(800);ruhe(hy);s=server(hy);ok('nachgereicht und zusammengeführt',s['ecken']==11 and s['buehne']['text']=='Inzwischen');ok('nichts liegen geblieben',hy.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('natur-offen')).length")==0)
    auf(pc);h.set_offline(True);tu(hy,"S.ecken=2");hy.wait_for_timeout(1200);h.set_offline(False);hy.evaluate("Speicher.senden=()=>{}");tu(pc,"S.abstand=8");ruhe(pc);auf(hy);hy.wait_for_timeout(600);ruhe(hy);s=server(hy);ok('nach dem nächsten Öffnen nachgereicht',s['ecken']==2 and s['abstand']==8)
    # Antwort des Servers geht verloren: kein falscher Alarm
    auf(pc);auf(hy);hy.route('**/api/stand*',lambda r:(r.fetch(),r.abort()));tu(hy,"S.buehne.titel='Eins'");hy.wait_for_timeout(1500);hy.unroute('**/api/stand*');tu(hy,"S.buehne.titel='Zwei'");hy.wait_for_timeout(1500);ok('Verlorene Antwort löst keine Frage aus',not hy.evaluate("!!$('zwist')") and server(hy)['buehne']['titel']=='Zwei')
    print('— Beide im selben Moment')
    auf(pc);auf(hy)
    for i in range(25): tu(pc,f"S.groesse['{ids[0]}']={i};Speicher.senden()");tu(hy,f"S.groesse['{ids[1]}']={i};Speicher.senden()")
    ruhe(pc);ruhe(hy);s=server(pc);ok('nichts verloren',s['groesse'].get(ids[0])==24 and s['groesse'].get(ids[1])==24 and not F)
    print('— Alte, noch offene Seite ohne Nummer')
    ok('wird abgewiesen',pc.evaluate("fetch('/api/stand',{method:'PUT',body:'{}'}).then(r=>r.status)")==409 and pc.evaluate("fetch('/api/foto/'+FOTOS[0].id,{method:'PUT',body:JSON.stringify({...FOTOS[0],ort:'alt'})}).then(r=>r.status)")==409)
    auf(pc);tu(pc,"S.reihe=FOTOS.map(f=>f.id);S.weg=[];S.groesse={};S.plakate=[];S.kat=kopie(GRUND.kat);S.buehne=kopie(GRUND.buehne);S.abstand=10;S.ecken=0");ruhe(pc)
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
