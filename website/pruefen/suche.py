# Suche im Menü, „Aussehen“, „Teilen“ und „Verwaltung“ getrennt, Gäste nur Hell oder Dunkel. Nach seite.py und buehne.py (mehr Bilder).
from playwright.sync_api import sync_playwright
import sys
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut): print('ok  ' if gut else 'FEHLT',was); gut or F.append(was)
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(w,h,m=False,z='/tmp/zustand-test.json'):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if m else 1,is_mobile=m,has_touch=m,storage_state=z,locale='de-DE');g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U);g.wait_for_timeout(1200);return c,g
    ruhe=lambda g:g.evaluate("(async()=>{for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,100));if(!Speicher.offen())return}})()")
    leer=lambda g:g.evaluate("schliess();leeren();klasse='';neuzeichnen()")
    treffer=lambda g:g.evaluate("[...document.querySelectorAll('#feld .op')].map(x=>x.children[1].textContent)")
    code=None
    for n,w,h,m in [('pc',1440,900,False),('handy',360,740,True)]:
        c,g=seite(w,h,m);code=code or g.evaluate("api('zugang').then(z=>z.code)");s=lambda x:(g.wait_for_timeout(400),g.screenshot(path=f'{Z}/suche-{n}-{x}.png'))
        # Zwei Arten aus verschiedenen Bereichen
        x=g.evaluate("(()=>{const a=ARTEN.find(a=>!a.ohne),c=ARTEN.find(b=>!b.ohne&&b.k!==a.k);return{a:a.name,ai:a.id,b:c.name,bi:c.id,bk:c.k,ak:a.k,ort:FOTOS.find(f=>f.ort&&sichtbar(f))?.ort||'',kat:S.kat.find(k=>FOTOS.some(f=>sichtbar(f)&&inKat(k,f)))?.name||''}})()")
        g.click('#k-menue');ok(n+': Feld ganz oben',g.evaluate("$('feld').firstElementChild.querySelector('#suchfeld')!==null"));ok(n+': Tastatur nur am PC gleich bereit',g.evaluate("document.activeElement===$('suchfeld')")!=m)
        g.fill('#suchfeld',x['a'][:5]);ok(n+': Art gefunden',x['a'] in treffer(g));s('treffer');g.click(f"#feld .op:has-text(\"{x['a']}\")");ok(n+': Art gewählt',g.evaluate("i=>wahl.art.has(i)&&liste.length>0&&liste.every(f=>f.art===i)",x['ai']))
        g.click(f"#feld .op:has-text(\"{x['a']}\")");ok(n+': noch einmal nimmt sie weg',not g.evaluate('gefiltert()'))
        # Aus einem anderen Bereich, dazu ein Filter, der nicht passt
        g.evaluate("k=>{klasse=k;neuzeichnen()}",x['ak']);g.fill('#suchfeld',x['b']);g.press('#suchfeld','Enter');ok(n+': Eingabe wählt den ersten, auch aus einem anderen Bereich',g.evaluate("i=>offen===null&&klasse===''&&wahl.art.has(i)&&liste.length>0",x['bi']))
        g.click('#k-menue');ok(n+': danach ist das Feld leer',g.input_value('#suchfeld')=='')
        for k in('ort','kat'):
            if x[k]: leer(g);g.click('#k-menue');g.fill('#suchfeld',x[k]);g.click(f'#feld .op:has-text("{x[k]}")');ok(f'{n}: {k} gefunden',g.evaluate("k=>wahl[k].size===1&&liste.length>0",k))
            else: print('--  ',n,k,'kommt in den Testbildern nicht vor')
        leer(g);g.click('#k-menue');g.fill('#suchfeld','qqxx');ok(n+': nichts gefunden',g.locator('.sunix').count()==1);s('nichts');leer(g)
        g.evaluate("geh('tafel')");g.wait_for_timeout(900);g.click('#k-menue');g.fill('#suchfeld',x['b']);g.click('#feld .op');g.wait_for_timeout(600);ok(n+': im Größenvergleich wechselt der Bereich',g.evaluate("k=>Reich===k",x['bk']));leer(g);g.evaluate("geh('bilder')")
        g.evaluate("i=>{Artseite.id=i;geh('art')}",x['ai']);g.wait_for_timeout(500);g.click('#k-menue');g.fill('#suchfeld',x['b']);g.click('#feld .op');g.wait_for_timeout(500);ok(n+': von der Artseite führt die Suche zu den Bildern',g.evaluate("i=>seite==='bilder'&&wahl.art.has(i)&&liste.length>0",x['bi']));leer(g)
        # Einstellungen getrennt
        for k,da,weg in [('ansicht','Hintergrund','Neuer Link'),('teilen','Neuer Link','Passwort'),('verwaltung','Alles sichern','Neuer Code')]:
            g.click('#k-menue');g.click('#k-'+k);g.wait_for_selector(f'#feld >> text={da}');g.wait_for_timeout(400);ok(f'{n}: {k}',g.locator(f'#feld >> text={weg}').count()==0 and g.evaluate("(f=>f.scrollWidth<=f.clientWidth)($('feld'))"));s(k);g.keyboard.press('Escape')
        c.close()
    c,g=seite(1440,900);g.evaluate("S.gast=kopie(GRUND.gast);S.thema='dunkel';S.abstand=10;Speicher.merken();neuzeichnen(true)");ruhe(g)
    for n,w,h,m in [('pc',1440,900,False),('handy',360,740,True)]:
        cq,q=seite(w,h,m,None);q.evaluate("code=>fetch('/api/anmelden',{method:'POST',body:JSON.stringify({code})})",code)
        q.evaluate("localStorage.setItem('vogel-hier',JSON.stringify({thema:'dunkel',abstand:33,ecken:20}))");q.goto(U);q.reload();q.wait_for_timeout(1300)
        ok(n+': Gast bekommt alte eigene Abstände nicht mehr',q.evaluate("S.abstand===10&&S.ecken===0"));q.click('#k-menue');q.wait_for_timeout(400);q.screenshot(path=f'{Z}/suche-{n}-gast.png')
        ok(n+': Gast nur Hell oder Dunkel',q.locator('#k-ansicht,#k-teilen,#k-verwaltung').count()==0 and q.locator('#feld .farben button').count()==2);q.click('#feld .farben >> text=Hell');q.reload();q.wait_for_timeout(1300);ok(n+': Hell bleibt',q.evaluate("document.documentElement.dataset.thema")=='hell')
        q.evaluate("still(s=>{s.sort='name'})");q.reload();q.wait_for_timeout(1300);ok(n+': Sortieren bleibt',q.evaluate("S.sort")=='name')
        # Der Besitzer gibt alles frei oder nichts
        g.evaluate("gastAuf()");g.wait_for_timeout(300);g.click('#feld .reihe >> text=Alles >> nth=-1');ruhe(g);ok(n+': Alles eingestellt',g.evaluate("Echt.gast.ansicht===true"));q.reload();q.wait_for_timeout(1300);q.click('#k-menue');q.click('#k-ansicht');ok(n+': Gast darf alles umstellen',q.locator('#feld >> text=Kacheln').count()==1 and q.locator('#feld >> text=Logo').count()==0)
        g.click('#feld .reihe >> text=Nichts');ruhe(g);q.reload();q.wait_for_timeout(1300);q.click('#k-menue');ok(n+': Gast darf nichts umstellen',q.locator('#feld .farben,#k-ansicht').count()==0 and q.locator('#gastraus').count()==1)
        g.evaluate("schliess();gastEnde();S.gast=kopie(GRUND.gast);Speicher.merken();neuzeichnen(true)");ruhe(g);q.goto(U);q.reload();q.wait_for_timeout(1300);q.click('#k-menue')
        with q.expect_navigation(): q.click('#k-raus')
        ok(n+': Abmelden',q.locator('#feld').count()==0);cq.close()
    c.close();b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
