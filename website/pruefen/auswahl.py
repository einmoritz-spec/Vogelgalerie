# Freigabe-Links für eine Auswahl: erstellen, nur die Auswahl sehen, alles andere auch auf dem Server gesperrt.
# Voraussetzung: pruefen/start.sh läuft, danach pruefen/seite.py und pruefen/buehne.py (für genug Bilder). Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import json,sys
U='http://localhost:8787';Z='/tmp/pruefung';F=[]
def ok(was,gut):
    print('ok  ' if gut else 'FEHLER',was); gut or F.append(was)
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(b_,h,handy=False,zustand=None):
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2,is_mobile=handy,has_touch=handy,storage_state=zustand,locale='de-DE');g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));return c,g
    s=lambda g,n:(g.wait_for_timeout(600),g.screenshot(path=f'{Z}/auswahl-{n}.jpg',type='jpeg',quality=88))
    breit="document.documentElement.scrollWidth<=innerWidth+1&&(!$('fenster')||$('fenster').scrollWidth<=$('fenster').clientWidth+1)"
    roh=lambda g,w='/api/daten':g.evaluate("w=>fetch(w).then(r=>r.text())",w)
    laedt=lambda g,a:g.evaluate("a=>new Promise(r=>{const i=new Image();i.onload=()=>r(true);i.onerror=()=>r(false);i.src=a+'?'+Math.random()})",a)
    def gast(link,b_=1440,h=900,m=False):
        c,g=seite(b_,h,m);g.goto(link);g.wait_for_selector('#wand .k img');g.wait_for_timeout(1000);return c,g
    c,g=seite(1440,900,False,'/tmp/zustand-test.json');g.goto(U);g.wait_for_selector('#k-menue');g.wait_for_timeout(800)
    # Zwei Orte und Insekten neben Pflanzen; dazu ein Stand, in dem überall fremde Fotos stecken
    g.evaluate("(async()=>{const l=[...FOTOS].sort((a,b)=>a.id<b.id?-1:1);for(const [i,f] of l.entries())await fotoSichern({...f,ort:i%3?'Erfurt':'Texel'})})()");g.wait_for_timeout(1500)
    texel,erfurt=g.evaluate("[FOTOS.filter(f=>f.ort==='Texel').map(f=>f.id),FOTOS.filter(f=>f.ort==='Erfurt').map(f=>f.id)]");ok(f'Testbilder an zwei Orten ({len(texel)}, {len(erfurt)})',len(texel)>0 and len(erfurt)>2)
    vorher=g.evaluate("kopie(S)")
    g.evaluate("""([t,e])=>{S.weg=[t[t.length-1],e[0]].slice(t.length>1?0:1);S.kat.push({id:'xgeheim',name:'GEHEIM',g:{},a:{},f:{[e[0]]:1}});S.plakate=[{titel:'GEHEIM',fotos:e}];S.groesse={[e[0]]:[1,1]};S.tafel.fotos={[FOTO[e[0]].art]:[e[0]]};S.tafel.fest={x:{v:{[e[0]]:[1,1,1,1,'']}}};
      Object.assign(S.buehne,{an:true,auto:false,art:'raster',fotos:[e[1],t[0],e[2]],punkt:{[e[1]]:[0,0]},titel:'Natur'});return Speicher.senden()}""",[texel,erfurt]);g.wait_for_timeout(500);g.reload();g.wait_for_timeout(1200)
    weg=g.evaluate('S.weg');soll=[i for i in texel if i not in weg]
    # Fenster am PC: jede Art der Auswahl einmal
    g.click('#k-menue');g.click('#k-ansicht');g.click('text=Neuer Link');g.fill('#fenster input','Oma');s(g,'pc-alles')
    g.click('#fenster .awahl >> text=Orte');ok('Ohne Wahl kein Link',g.is_disabled('#fenster .kr .ja'));g.click('#fenster .op >> text=Texel');s(g,'pc-orte');ok('Anzahl stimmt',g.inner_text('.azahl').startswith(f'{len(soll)} Bild'))
    g.click('text=Erstellen');g.wait_for_selector('#fenster input[readonly]');s(g,'pc-fertig');ort=g.input_value('#fenster input');g.keyboard.press('Escape')
    g.click('text=Neuer Link');g.click('#fenster .awahl >> text=Bereiche');g.click('#fenster .op >> text=Insekten');s(g,'pc-bereiche');g.click('text=Erstellen');g.wait_for_selector('#fenster input[readonly]');insekten=g.input_value('#fenster input');g.keyboard.press('Escape')
    g.click('text=Neuer Link');g.fill('#fenster input','Texel-Freunde');g.click('#fenster .awahl >> text=Bilder');ok('Ausgeblendete stehen nicht zur Wahl',g.locator('#fenster .kf').count()==g.evaluate('FOTOS.filter(sichtbar).length'))
    g.fill('#fenster .suche input','Erfurt');g.click('.aalle');n=g.locator('#fenster .kf[aria-pressed=true]').count();ok('Alle gefundenen auf einmal',n==len([i for i in erfurt if i not in weg]));g.click('.aalle');g.fill('#fenster .suche input','');g.click('#fenster .kf >> nth=0');g.click('#fenster .kf >> nth=1');einzeln=g.evaluate("[...document.querySelectorAll('#fenster .kf[aria-pressed=true]')].map(k=>k.dataset.id)")
    s(g,'pc-bilder');ok('PC: Fenster passt',g.evaluate(breit));g.click('text=Erstellen');g.wait_for_selector('#fenster input[readonly]');bilder=g.input_value('#fenster input');g.keyboard.press('Escape');g.evaluate("document.querySelector('.links').scrollIntoView({block:'center'})");s(g,'pc-liste')
    ok('Zu wenig oder Unsinn wird abgelehnt',g.evaluate("Promise.all([{k:[]},{x:['1']},{f:['../x']},'alles'].map(auswahl=>fetch('/api/links',{method:'POST',body:JSON.stringify({name:'x',tage:1,auswahl})}).then(r=>r.status)))")==[400]*4)
    # Gast mit dem Texel-Link
    cg,q=gast(ort);t=roh(q);d=json.loads(t);ok('Gast bekommt genau die Auswahl',sorted(f['id'] for f in d['fotos'])==sorted(soll));fremd=[i for i in erfurt+weg if i in t+roh(q,'/api/stand')];ok('Kein fremdes Foto in den Antworten',not fremd);ok('Keine Plakate, keine fremde Kategorie','GEHEIM' not in t+roh(q,'/api/stand') and 'Erfurt' not in t)
    ok('Nur Arten der Auswahl',{a['id'] for a in d['arten']}<={f['art'] for f in d['fotos']});ok('Bühne nur mit der Auswahl',q.evaluate("[...document.querySelectorAll('#buehne .bk')].map(k=>k._f.id)")==[i for i in [texel[0]] if i in soll]);s(q,'pc-gast')
    adr=g.evaluate("Object.fromEntries(FOTOS.map(f=>[f.id,[bildK(f),bildG(f),...(f.m?[`/bild/${f.id}/${f.m}`]:[]),...(f.t?[bildT(f)]:[])]]))")
    ok('Eigene Bilder laden',all(laedt(q,a) for a in adr[soll[0]]));ok('Fremde Bilder gesperrt, in jeder Größe',not any(laedt(q,a) for i in erfurt for a in adr[i]));ok('Ausgeblendete gesperrt',not any(laedt(q,a) for i in weg for a in adr[i]))
    ok('Gast darf keine Links ansehen oder erstellen',q.evaluate("Promise.all([fetch('/api/links'),fetch('/api/links',{method:'POST',body:'{}'}),fetch('/api/zugang')]).then(l=>l.map(r=>r.status))")==[403]*3)
    ok('Echte Größe nur, wenn etwas gemessen ist',q.evaluate("getComputedStyle(document.querySelector('[data-geh=tafel]')).display==='none'")==q.evaluate("!ARTEN.some(a=>tafelfotos(a).length)"));q.evaluate("geh('tafel')");q.wait_for_timeout(1500);s(q,'pc-gast-tafel');q.evaluate("geh('bilder')")
    # Geschichten kommen auch hier erst nach der Freigabe mit
    frei=lambda an:g.evaluate("an=>jpost('geschichten',{an})",an);war=g.evaluate('geschichtenAn');g.evaluate("i=>fotoSichern({...FOTO[i],geschichte:'NURFUERMICH'})",soll[0]);g.evaluate("i=>fotoSichern({...FOTO[i],geschichte:'FREMDETEXTE'})",erfurt[1]);frei(False);ok('Geschichte ohne Freigabe nicht dabei','NURFUERMICH' not in roh(q));frei(True);t=roh(q);ok('Mit Freigabe nur zu Fotos der Auswahl','NURFUERMICH' in t and 'FREMDETEXTE' not in t);frei(war)
    for i in [soll[0],erfurt[1]]: g.evaluate("i=>{const {geschichte,...f}=FOTO[i];return fotoSichern(f)}",i)
    # Herzen nur für Fotos der Auswahl
    war=g.evaluate('Herz.an');herzen=lambda an:g.evaluate("an=>jpost('herzen',{an})",an);herzen(True);h_=lambda w,i,a='PUT':w.evaluate("([i,m])=>fetch('/api/herz/'+i,{method:m}).then(r=>r.status)",[i,a])
    ok('Herz in der Auswahl geht, außerhalb nicht',[h_(q,i) for i in (soll[0],erfurt[1],weg[0])]==[200,404,404]);ok('Herz zählt nur dort',g.evaluate("api('herzen').then(d=>d.zahl)").get(erfurt[1]) is None);ort__=lambda o:g.evaluate("([i,o])=>fotoSichern({...FOTO[i],ort:o})",[soll[0],o])
    ort__('Erfurt');g.wait_for_timeout(400);mein="fetch('/api/herzen').then(r=>r.json()).then(d=>d.mein)";ok('Herz zu einem herausgenommenen Foto bleibt ungenannt',q.evaluate(mein)==[]);ort__('Texel');g.wait_for_timeout(400);q.evaluate("fetch('/api/daten').then(r=>r.text())");ok('Zurück in der Auswahl wieder da',q.evaluate(mein)==[soll[0]]);h_(q,soll[0],'DELETE');herzen(war)
    # Neues Foto am Ort kommt dazu, ein umbenanntes fällt heraus
    neu=[i for i in erfurt if i not in weg][0];ort_=lambda i,o:(g.evaluate("([i,o])=>fotoSichern({...FOTO[i],ort:o})",[i,o]),g.wait_for_timeout(500));ort_(neu,'Texel');ok('Neues Foto vom Ort ist gleich dabei',neu in roh(q) and laedt(q,adr[neu][0]));ort_(neu,'Erfurt');ok('Danach wieder gesperrt',neu not in roh(q) and not laedt(q,adr[neu][0]))
    # Anderer Link im selben Browser wechselt die Auswahl
    q.evaluate("a=>{location.hash=a.split('#')[1]}",bilder);q.wait_for_timeout(2500);ok('Zweiter Link zeigt die einzelnen Bilder',sorted(q.evaluate('FOTOS.map(f=>f.id)'))==sorted(einzeln));cg.close()
    ci,qi=gast(insekten);ok('Bereich zeigt nur Insekten',qi.evaluate("FOTOS.length>0&&FOTOS.every(f=>ART[f.art].k==='i')"));ci.close()
    # Wer den Code für die Familie hat, behält alles. Ausgeblendetes sieht er nur, wenn es als Vorschlag auf der Tafel steht (gastDarf), je nach Reihenfolge der Testbilder
    code=g.evaluate("api('zugang').then(z=>z.code)");cf,qf=seite(1440,900);qf.goto(U);qf.evaluate("code=>fetch('/api/anmelden',{method:'POST',body:JSON.stringify({code})})",code);qf.goto(U);qf.reload();qf.wait_for_selector("#wand .k img");qf.evaluate("a=>{location.hash=a.split('#')[1]}",ort);qf.wait_for_timeout(1500);qf.reload();qf.wait_for_timeout(1500);ok('Mit Familien-Code weiter alles',set(texel+erfurt)-set(weg)<=set(qf.evaluate('FOTOS.map(f=>f.id)')) and '#' not in qf.url);cf.close()
    # Handy
    cm,h=seite(390,844,True,'/tmp/zustand-test.json');h.goto(U);h.wait_for_selector('#k-menue');h.wait_for_timeout(800);h.click('#k-menue');h.click('#k-ansicht');h.click('text=Neuer Link')
    for a in ['Alles','Bereiche','Orte','Bilder']: h.click('#fenster .awahl .reihe >> text='+a);s(h,'handy-'+a.lower());ok('Handy '+a+' passt',h.evaluate(breit))
    h.keyboard.press('Escape');h.evaluate("document.querySelector('.links').scrollIntoView({block:'center'})");s(h,'handy-liste');cm.close();cm,h=gast(ort,390,844,True);s(h,'handy-gast');ok('Handy Gast passt',h.evaluate(breit));cm.close()
    # Aufräumen
    g.evaluate("v=>{S=v;return Speicher.senden()}",vorher);g.evaluate("Promise.all(Links.map(l=>api('links/'+l.nr,{method:'DELETE'})))");g.wait_for_timeout(300);b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
