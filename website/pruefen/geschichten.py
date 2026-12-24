# Geschichten zu Bildern: schreiben, für Gäste gesperrt bis zur Freigabe, Großansicht, Sicherung, Papierkorb.
# Voraussetzung: pruefen/start.sh läuft, pruefen/seite.py ist gelaufen. Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import json,sys,zipfile
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
LANG='Drei Morgen lang saß ich am selben Graben, bis der Nebel endlich aufriss.\n\n'+'Dann kam sie näher, setzte sich auf den Halm und blieb. Ich habe kaum zu atmen gewagt. '*14+'<b>Ende</b>'
def soll(was,ist,wert=True):
    print('ok  ' if ist==wert else 'FEHLER',was); ist==wert or F.append(f'{was}: {ist} statt {wert}')
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(b_,h,m,zustand=None):
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2,is_mobile=m,has_touch=m,storage_state=zustand,locale='de-DE');g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U);g.wait_for_timeout(1000);return g
    s=lambda g,n:(g.wait_for_timeout(500),g.screenshot(path=f'{Z}/geschichte-{n}.png'))
    MEIN='/tmp/zustand-test.json';G=[('pc',1440,900,False),('handy',390,844,True)];auf='id=>{leeren();neuzeichnen();zeigen(id)}'
    o=seite(1440,900,False,MEIN);o.evaluate("async()=>{await jpost('geschichten',{an:false});for(const f of FOTOS)if(f.geschichte){const{geschichte,...x}=f;await fotoSichern(x)}}");o.reload();o.wait_for_timeout(1000)
    i,j=o.evaluate('liste.slice(0,2).map(f=>f.id)');code=o.evaluate("api('zugang').then(z=>z.code)")
    # Schreiben über die Oberfläche
    o.evaluate(auf,i);o.click('#aendern');o.fill('#fenster textarea',LANG);s(o,'pc-feld');o.keyboard.press('Escape');soll('Esc wirft den Text nicht weg',o.evaluate("!!$('fenster')"));o.click('#fenster .ja');o.wait_for_selector('#fenster',state='detached')
    soll('gespeichert',o.evaluate("id=>api('daten').then(d=>d.fotos.find(f=>f.id===id).geschichte)",i),LANG);soll('Hinweis nur für dich',o.inner_text('.gfuss small'),'Nur für dich');s(o,'pc-gesperrt')
    o.evaluate('id=>fotoSichern({...FOTO[id],geschichte:"Kurz und gut."})',j)
    def gast(b_,h,m):
        g=seite(b_,h,m);g.evaluate("code=>fetch('/api/anmelden',{method:'POST',body:JSON.stringify({code})})",code);g.goto(U);g.wait_for_timeout(1000);return g
    roh="fetch('/api/daten').then(r=>r.text())";g=gast(1440,900,False);t=g.evaluate(roh)
    soll('aus: Gast bekommt nichts','geschichte' in t.lower() or 'Drei Morgen' in t,False);g.evaluate(auf,i);soll('aus: Gast sieht nichts',g.locator('.gesch').count(),0)
    soll('Gast darf nicht freigeben',g.evaluate("fetch('/api/geschichten',{method:'POST',body:'{\"an\":true}'}).then(r=>r.status)"),403)
    # Freigeben über den Schalter
    o.evaluate('zu()');o.click('#k-menue');o.click('#k-ansicht');o.wait_for_timeout(900);k=o.locator('text=Gäste lesen Geschichten');k.scroll_into_view_if_needed();k.click();o.wait_for_timeout(500);soll('Schalter an',o.evaluate('geschichtenAn'));s(o,'pc-schalter')
    o.reload();o.wait_for_timeout(1000);soll('bleibt an',o.evaluate('geschichtenAn'))
    for n,b_,h,m in G:
        g=gast(b_,h,m);soll(n+': Gast bekommt den Text',LANG[:20] in g.evaluate(roh));g.evaluate(auf,i);s(g,n+'-zu')
        frei="(()=>{const r=$('band').children[nr].firstChild,f=liste[nr],R=r.getBoundingClientRect(),h=Math.min(R.height,R.width*f.h/f.w);return R.top+R.height/2+h/2<=$('text').getBoundingClientRect().top+1})()"
        soll(n+': Text liegt nicht auf dem Bild',g.evaluate(frei));soll(n+': als Text, nicht als HTML',g.locator('.gesch b').count(),0);g.click('.gfuss button');s(g,n+'-auf');soll(n+': aufgeklappt im Bildschirm',g.evaluate("$('text').getBoundingClientRect().top>60&&document.documentElement.scrollWidth<=innerWidth+1"))
        g.click('.gfuss button');soll(n+': wieder zu',g.evaluate("$('text').classList.contains('gauf')"),False);g.evaluate(auf,j);s(g,n+'-kurz');soll(n+': kurz ohne Mehr',g.locator('.gfuss button').is_visible(),False)
        g.click('#band',position={'x':b_//2,'y':h//3});s(g,n+'-pur');soll(n+': Antippen blendet aus',g.evaluate("getComputedStyle($('text')).opacity"),'0')
    e=seite(390,844,True,MEIN);e.evaluate(auf,i);e.click('#aendern');s(e,'handy-feld');soll('Handy: Fenster passt',e.evaluate("(()=>{const r=$('fenster').getBoundingClientRect(),k=document.querySelector('#fenster .ja').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&k.bottom<=innerHeight})()"))
    e.click('#fenster .artfeld input');s(e,'handy-artliste')
    k=seite(375,667,True,MEIN);k.evaluate(auf,i);k.click('#aendern');s(k,'klein-feld');soll('Kleines Handy: Speichern erreichbar',k.evaluate("(()=>{const r=document.querySelector('#fenster .ja').getBoundingClientRect();return $('fenster').getBoundingClientRect().top>=0&&r.bottom<=innerHeight&&document.elementFromPoint(r.x+9,r.y+9).className.includes('ja')})()"))
    k.locator('#fenster textarea').scroll_into_view_if_needed();s(k,'klein-text');k.evaluate("$('fenster').close()");k.evaluate("()=>{S.thema='hell';neuzeichnen(true)}");k.click('.gfuss button');s(k,'klein-hell')
    # Sicherung und Papierkorb
    with o.expect_download() as d: o.evaluate("sichern(sicherListe(),()=>{},()=>false)")
    d.value.save_as(f'{Z}/geschichten.zip');a=json.loads(zipfile.ZipFile(f'{Z}/geschichten.zip').read('Angaben.json'));soll('in der Sicherung',next(f for f in a['fotos'] if f['id']==i).get('geschichte'),LANG)
    soll('übersteht den Papierkorb',o.evaluate("async id=>{await api('foto/'+id,{method:'DELETE'});await api('papierkorb/'+id,{method:'POST'});return (await api('daten')).fotos.find(f=>f.id===id).geschichte}",i),LANG)
    # Leeren entfernt das Feld ganz, danach wieder aus
    o.evaluate(auf,i);o.click('#aendern');o.fill('#fenster textarea','  ');o.click('#fenster .ja');o.wait_for_selector('#fenster',state='detached');soll('geleert',o.evaluate("id=>'geschichte' in FOTO[id]",i),False)
    o.evaluate("async id=>{const{geschichte,...x}=FOTO[id];await fotoSichern(x);await jpost('geschichten',{an:false})}",j)
    print('Fehler:',F or 'keine');b.close();sys.exit(bool(F))
