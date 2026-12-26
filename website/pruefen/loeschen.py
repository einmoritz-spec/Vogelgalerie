# Löschen: eins aus der Großansicht, viele auf einmal, Nachfrage, Rückgängig, Fehler, Papierkorb, Gäste.
# Nach seite.py, Reihenfolge egal: legt 40 Zusatzbilder an und löscht sie am Ende wieder. Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import glob,sys
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut,mehr=''): print('ok  ' if gut else 'FEHLT',was,mehr); gut or F.append(was)
ANLEGEN="""async orig=>{ await verzeichnis(); const v=FOTOS.filter(f=>!f.id.startsWith('zr')&&f.g[0]==='g').slice(0,4), arten=ALLE.filter(a=>a.k==='v').slice(20,29), orte=['Plothen','Texel','Taunus','Erfurt, Nordstrand'];
  const hol=async(f,k)=>(await fetch('/bild/'+f.id+'/'+f[k])).blob();
  for(let i=0;i<40;i++){ const f=v[i%v.length], a=arten[Math.floor(i*i/178)%9], id='zr'+String(i).padStart(4,'0'), o=i===39, e=f.g.split('.').pop(), ke=f.k.split('.').pop(), n={id,art:a.id,ort:i%7?orte[i%4]:'',jahr:i===5?null:2024+i%2,monat:i===5?null:1+i%12,tag:i===5?null:1+i%28,w:f.w,h:f.h,g:o?'o1.jpg':'g1.'+e,k:'k1.'+ke,rev:1,farbe:f.farbe,datei:'DSC0'+(1000+(i<2?0:i)),leer:1};
    if(i<2)Object.assign(n,{art:arten[0].id,ort:'Texel',jahr:2025,monat:5,tag:31});
    await artBereit(a.id);if(i<2)await artBereit(arten[0].id); await bildAblegen(id,n.g,o?new Blob([new Uint8Array(orig)],{type:'image/jpeg'}):await hol(f,'g')); if(o){n.d='d1.'+e;await bildAblegen(id,n.d,await hol(f,'g'))} await bildAblegen(id,n.k,await hol(f,'k')); await api('foto/'+id,{method:'PUT',body:JSON.stringify(n)}); } }"""
WEG="(async()=>{for(const f of (await api('daten')).fotos)if(f.id.startsWith('zr')){await api('foto/'+f.id,{method:'DELETE'});await api('papierkorb/'+f.id,{method:'DELETE'})}})()"
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(w,h,m,thema=None,zustand='/tmp/zustand-test.json'):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=m,has_touch=m,storage_state=zustand,locale='de-DE',accept_downloads=True);g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U);g.wait_for_timeout(1000)
        if thema: g.evaluate("t=>{S.thema=t;neuzeichnen()}",thema)
        return c,g
    def warte(g,js,n=200):
        for _ in range(n):
            if g.evaluate(js): return True
            g.wait_for_timeout(100)
        return False
    def auf(g): g.click('#k-menue');g.click('#k-weg');g.wait_for_timeout(500)
    passt="(()=>{const D=$('loesch'),r=e=>e.getBoundingClientRect();return D.scrollWidth<=innerWidth&&[...D.querySelectorAll('button,input')].filter(e=>e.offsetWidth&&!e.closest('.hgit')).every(e=>r(e).left>=0&&r(e).right<=innerWidth+.5&&r(e).bottom<=innerHeight+.5&&e.scrollWidth<=e.clientWidth+1)})()"
    fertig="!document.querySelector('#loesch.laeuft')&&/30 Tage|geklappt/.test(document.querySelector('#loesch footer').textContent)"
    orig=open(sorted(glob.glob('/tmp/testbilder/*.jpg'))[0],'rb').read();c,g=seite(1440,900,False)
    try:
        g.evaluate(WEG);g.evaluate(ANLEGEN,list(orig));g.reload();g.wait_for_timeout(1200);n=g.evaluate('FOTOS.length');ok('Zusatzbilder da',n>=44,n)
        da="api('daten').then(d=>[d.fotos.length,d.korb.length])";k0=g.evaluate(da)[1]
        # Großansicht: Nachfrage, nächstes Bild, Rückgängig
        g.evaluate("zeigen('zr0002',[FOTO.zr0001,FOTO.zr0002,FOTO.zr0003])");g.wait_for_timeout(500);g.screenshot(path=f'{Z}/weg-pc-foto.png')
        frei="(()=>{const r=['zu','aendern','loeschen'].concat($('herz')?['herz']:[]).map(i=>$(i).getBoundingClientRect()).filter(r=>r.width).sort((a,b)=>a.left-b.left);return r.length>=3&&r.every((x,i)=>!i||x.left>=r[i-1].right-.5)&&new Set(['zu','aendern','loeschen'].map(i=>$(i).getBoundingClientRect().top)).size===1})()";ok('Knöpfe liegen sauber nebeneinander',g.evaluate(frei))
        g.click('#loeschen');g.wait_for_timeout(200);g.screenshot(path=f'{Z}/weg-pc-frage.png');g.click('#fenster .tk >> nth=0');ok('Abbrechen löscht nichts',g.evaluate(da)==[n,k0])
        g.click('#loeschen');g.click('#fenster .ja');ok('gelöscht, nächstes Bild offen',warte(g,"!FOTO.zr0002&&!$('schau').hidden&&liste[nr].id==='zr0003'&&liste.length===2") and g.evaluate(da)==[n-1,k0+1]);g.wait_for_timeout(300);g.screenshot(path=f'{Z}/weg-pc-foto-danach.png');g.click('.mrueck');ok('Rückgängig',warte(g,"!!FOTO.zr0002&&liste[nr].id==='zr0002'") and g.evaluate(da)==[n,k0]);g.keyboard.press('Escape');g.wait_for_timeout(300);ok('Foto lässt sich schließen',g.evaluate("$('schau').hidden"))
        g.evaluate("zeigen('zr0004',[FOTO.zr0004])");g.wait_for_timeout(300);g.click('#loeschen');g.click('#fenster .ja');ok('letztes Bild der Liste: Großansicht zu',warte(g,"!FOTO.zr0004&&$('schau').hidden"));g.click('.mrueck');ok('und zurück',warte(g,"!!FOTO.zr0004"));g.wait_for_timeout(300)
        # Fenster: wählen
        g.evaluate("async()=>{aendern(s=>{s.weg.push('zr0010');s.reihe=[...s.reihe.filter(x=>x!=='zr0011'),'zr0011']});await Speicher.senden()}")
        auf(g);ok('nichts vorgewählt',g.locator('#loesch .hk.an').count()==0 and g.locator('#loesch .ja').is_disabled());ok('alle Bilder da',g.locator('#loesch .hk').count()==n)
        g.click('#loesch .hgr >> nth=1');g.wait_for_timeout(200);k=g.evaluate("document.querySelectorAll('#loesch .hgr')[1].gruppe.l.length");ok('Gruppe wählt ihre Bilder',g.locator('#loesch .hk.an').count()==k,k);g.screenshot(path=f'{Z}/weg-pc.png');ok('PC: alles passt',g.evaluate(passt))
        g.click('#loesch .hgr >> nth=1');g.locator('#loesch .hk').nth(1).click();g.locator('#loesch .hk').nth(5).click(modifiers=['Shift']);ok('Umschalttaste wählt dazwischen',g.locator('#loesch .hk.an').count()==5)
        g.click('#loesch .lalle');g.click('#loesch .lalle');ok('Alle, dann Keins',g.locator('#loesch .hk.an').count()==0)
        r=[g.locator('#loesch .hk').nth(i).bounding_box() for i in (1,4)];g.mouse.move(r[0]['x']+40,r[0]['y']+40);g.mouse.down();g.mouse.move(r[1]['x']+40,r[1]['y']+40,steps=6);g.mouse.up();ok('Darüberziehen wählt vier',g.locator('#loesch .hk.an').count()==4);g.wait_for_timeout(100)
        # Nachfrage zeigt genau die Auswahl, auch was die Suche gerade verdeckt
        g.fill('#loesch input','texel');g.wait_for_timeout(200);t=g.locator('#loesch .hk').count();ok('Suche nach Ort',0<t<n,t);g.fill('#loesch input','qqqq');ok('nichts gefunden','Nichts gefunden' in g.inner_text('#loesch .hgit') and '4 Bilder' in g.inner_text('#loesch .ja'));g.click('#loesch .ja');g.wait_for_timeout(200)
        ok('Nachfrage zeigt alle vier',g.locator('#loesch .hk').count()==4 and g.inner_text('#loesch h2')=='4 Bilder löschen?');ok('noch nichts gelöscht',g.evaluate(da)==[n,k0]);g.locator('#loesch .hk').first.click();ok('eins wieder abgewählt',g.inner_text('#loesch h2')=='3 Bilder löschen?');g.screenshot(path=f'{Z}/weg-pc-nachfrage.png');g.keyboard.press('Escape');ok('Escape: zurück zur Auswahl',g.locator('#loesch input').is_visible());g.fill('#loesch input','')
        g.evaluate("()=>{for(const k of document.querySelectorAll('#loesch .hk'))if(['zr0010','zr0011'].includes(k.bild)&&!k.classList.contains('an'))k.click()}");w=int(g.inner_text('#loesch .ja').split()[0]);reihe=g.evaluate('JSON.stringify([S.reihe,S.weg])')
        g.click('#loesch .ja');g.click('#loesch .ja');ok('gelöscht',warte(g,fertig) and g.evaluate(da)==[n-w,k0+w],(w,g.inner_text('#loesch footer').replace('\n',' | ')));g.wait_for_timeout(300);g.screenshot(path=f'{Z}/weg-pc-fertig.png');ok('aus dem Fenster verschwunden',g.locator('#loesch .hk').count()==n-w)
        g.click('#loesch footer >> text=Rückgängig');ok('alle zurück',warte(g,"/wieder da/.test(document.querySelector('#loesch footer').textContent)") and g.evaluate(da)==[n,k0]);ok('Platz und Ausgeblendetes wie vorher',g.evaluate("[S.weg.includes('zr0010'),S.reihe.at(-1)]")==[True,'zr0011'])
        # Ein Fehler hält den Rest nicht auf
        g.route('**/api/foto/zr0003',lambda r:r.fulfill(status=400,body='{"fehler":"Testfehler"}') if r.request.method=='DELETE' else r.continue_());g.fill('#loesch input','erfurt');g.click('#loesch .lalle');k=int(g.inner_text('#loesch .ja').split()[0]);g.click('#loesch .ja');g.click('#loesch .ja');ok('ein Fehler hält den Rest nicht auf',warte(g,fertig) and g.evaluate(da)==[n-k+1,k0+k-1] and g.locator('#loesch .hk.an').count()==1,g.inner_text('#loesch footer').replace('\n',' | '));g.unroute('**/api/foto/zr0003');g.click('#loesch footer >> text=Noch einmal');ok('noch einmal',warte(g,"/liegt 30/.test(document.querySelector('#loesch footer').textContent)") and g.evaluate(da)==[n-k,k0+k])
        g.click('#loesch header .tk');g.wait_for_timeout(300);ok('Papierkorb von hier aus',g.locator('.korbf .kf').count()==k0+k);g.click('.korbf .kr .tk >> nth=0');g.click('.korbf .ja');ok('zurückgeholt',warte(g,'KORB.length===0'));g.click('.korbf .sym');g.wait_for_timeout(300);g.fill('#loesch input','');ok('und wieder im Fenster',g.locator('#loesch .hk').count()==n+k0);g.keyboard.press('Escape');g.wait_for_timeout(200);ok('Escape schließt',g.locator('#loesch').count()==0)
        g.evaluate("()=>{wahl.ort.add('Plothen');neuzeichnen()}");auf(g);k=g.locator('#loesch .hk').count();ok('Filter gilt auch hier',k==g.evaluate("FOTOS.filter(f=>f.ort==='Plothen').length"),k);g.click('#loesch .chip');ok('und lässt sich abwählen',g.locator('#loesch .hk').count()==n);c.close()
        # Handy und Tablet
        for name,w,h,m,th in [('handy',360,740,True,None),('handy390',390,844,True,'hell'),('tablet',820,1100,True,None),('quer',740,360,True,None),('schmal',920,700,False,'hell')]:
            c,g=seite(w,h,m,th);g.evaluate("zeigen('zr0000',[FOTO.zr0000])");g.wait_for_timeout(500);ok(name+': Knöpfe im Foto',g.evaluate(frei));g.screenshot(path=f'{Z}/weg-{name}-foto.png');g.evaluate('zu()');g.wait_for_timeout(300);auf(g);g.click('#loesch .hgr >> nth=1');g.wait_for_timeout(300);ok(name+': alles passt',g.evaluate(passt));g.screenshot(path=f'{Z}/weg-{name}.png');g.click('#loesch .ja');g.wait_for_timeout(300);ok(name+': Nachfrage passt',g.evaluate(passt));g.screenshot(path=f'{Z}/weg-{name}-nachfrage.png')
            if name in('handy','handy390'): g.click('#loesch .ja');ok(name+': gelöscht',warte(g,fertig));g.wait_for_timeout(300);ok(name+': Fuß passt',g.evaluate(passt));g.screenshot(path=f'{Z}/weg-{name}-fertig.png');g.click('#loesch footer >> text=Rückgängig');ok(name+': zurück',warte(g,"/wieder da/.test(document.querySelector('#loesch footer').textContent)"))
            c.close()
        # Gäste
        c,g=seite(1440,900,False);code=g.evaluate("api('zugang').then(z=>z.code)");c.close();c=b.new_context(locale='de-DE');g=c.new_page();g.goto(U);g.evaluate("code=>fetch('/api/anmelden',{method:'POST',body:JSON.stringify({code})})",code);g.goto(U);g.wait_for_timeout(1000);g.evaluate("zeigen(FOTOS[0].id)");ok('Gast: kein Knopf im Foto',not g.locator('#loeschen').is_visible());g.evaluate('zu()');g.wait_for_timeout(200);g.click('#k-menue');ok('Gast: kein Eintrag im Menü',g.locator('#k-weg').count()==0);ok('Gast: Server löscht nicht',g.evaluate("fetch('/api/foto/'+FOTOS[0].id,{method:'DELETE'}).then(r=>r.status)")==403);c.close()
    finally:
        c,g=seite(1440,900,False);g.evaluate(WEG);c.close()
    print('Fehler:',F or 'keine');b.close();sys.exit(bool(F))
