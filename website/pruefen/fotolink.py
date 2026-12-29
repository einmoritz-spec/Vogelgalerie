# Fotolinks: jedes Foto hat eine eigene Adresse, die nach dem Neuladen und für andere mit Zugang das Foto öffnet, aber niemandem mehr zeigt als erlaubt.
# Dazu Menü und Weiterblättern auf der Artseite, Zähler und Knöpfe der Großansicht am PC.
# Voraussetzung: pruefen/start.sh läuft und pruefen/seite.py hat Bilder hochgeladen (/tmp/zustand-test.json). Räumt selbst auf. Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import sys
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut):
    print('ok  ' if gut else 'FEHLER',was); gut or F.append(was)
# Ein fast weißes und ein fast schwarzes Foto, damit die Knöpfe auf beidem geprüft werden, eins davon an einem eigenen Ort
DAZU='''async()=>{const q=FOTOS[0];let i=0;for(const[farbe,ort]of[['#fbfaf7','Weißwiese'],['#050505','Schwarzsee']]){const c=document.createElement('canvas');c.width=1500;c.height=1000;const x=c.getContext('2d');x.fillStyle=farbe;x.fillRect(0,0,1500,1000);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.8)),id='link_'+i++;
for(const n of new Set([q.k,q.m,q.g,q.d].filter(Boolean)))await api('bild/'+id+'/'+n,{method:'PUT',body:b});const f={...q,id,ort,w:1500,h:1000,ok:0};delete f.t;delete f.tf;await fotoSichern(f)}neuzeichnen(true)}'''
WEG='''async()=>{for(const id of['link_0','link_1']){await api('foto/'+id,{method:'DELETE'}).catch(()=>{});await api('papierkorb/'+id,{method:'DELETE'}).catch(()=>{})}S.weg=S.weg.filter(i=>!i.startsWith('link_'));await Speicher.senden()}'''
with sync_playwright() as p:
    b=p.chromium.launch()
    def seite(b_,h,handy=False,zustand='/tmp/zustand-test.json'):
        c=b.new_context(viewport={'width':b_,'height':h},device_scale_factor=2,is_mobile=handy,has_touch=handy,storage_state=zustand,locale='de-DE');g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));return c,g
    s=lambda g,n:(g.wait_for_timeout(700),g.screenshot(path=f'{Z}/link-{n}.jpg',type='jpeg',quality=88))
    def bis(g,js,n=60):
        for _ in range(n):
            try:
                if g.evaluate(js): return True
            except Exception: pass
            g.wait_for_timeout(100)
        return False
    offen=lambda i:f"!$('schau').hidden&&liste[nr].id==='{i}'&&location.hash==='#foto-{i}'"
    zu="$('schau').hidden&&!location.hash.startsWith('#foto')&&!history.state?.schau"
    c,m=seite(1440,900);m.goto(U);m.wait_for_selector('#wand .k img');m.evaluate(DAZU);links=[]
    neu=lambda w:(lambda l:(links.append(l[0]),l[1])[1])(m.evaluate("w=>jpost('links',{name:'Test',tage:1,...(w?{auswahl:w}:{})}).then(l=>[l.nr,linkAdresse(l)])",w))
    try:
        # Adresse, Blättern, Neuladen, Schließen
        i0,i1,n,k=m.evaluate('[liste[0].id,liste[1].id,mitBuehne(liste).length,FOTO.link_0.k]')
        m.click('#wand .k .bild >> nth=0');m.wait_for_timeout(600);i0=m.evaluate('liste[nr].id');ok('Öffnen setzt die Adresse',bis(m,offen(i0)))
        m.evaluate("zu()");bis(m,zu);m.evaluate('zeigen(mitBuehne(liste)[0].id)');m.keyboard.press('ArrowRight');i1=m.evaluate('liste[1].id');ok('Blättern zieht die Adresse mit',bis(m,offen(i1)));ok('Zähler am PC',m.inner_text('#handyzahl')==f'2 / {n}' and m.locator('#handyzahl').is_visible())
        m.reload();ok('Neu geladen: dasselbe Foto offen',bis(m,offen(i1)) and m.evaluate('liste.length')==n);m.click('#zu');ok('Schließen führt zu den Bildern',bis(m,zu+"&&seite==='bilder'"))
        m.go_forward();ok('Vorwärts öffnet es wieder',bis(m,offen(i1)));m.go_back();ok('Zurück schließt',bis(m,zu))
        m.evaluate("geh('tafel')");bis(m,"seite==='tafel'");m.evaluate(f"location.hash='foto-{i0}'");ok('Eingefügte Adresse öffnet das Foto',bis(m,offen(i0)));m.keyboard.press('Escape');ok('… und zu bleibt man, wo man war',bis(m,zu+"&&seite==='tafel'"))
        a=m.evaluate("FOTO.link_0.art");m.evaluate("a=>artAuf(a)",a);m.click('.artgross');bis(m,"!$('schau').hidden");m.reload();ok('Auf der Artseite neu geladen: Foto offen, Artseite darunter',bis(m,"!$('schau').hidden&&seite==='art'") and m.evaluate("a=>Artseite.id===a&&liste.every(f=>f.art===a)",a));m.keyboard.press('Escape');ok('… zu führt auf die Artseite',bis(m,zu+"&&seite==='art'"))
        m.goto('about:blank');m.goto(U+'#foto-gibtsnicht');ok('Unbekanntes Foto: Bilder und ein Hinweis',bis(m,"$('melde')?.textContent==='Dieses Foto ist hier nicht zu sehen.'") and m.evaluate(zu+"&&seite==='bilder'"));hinweis=m.inner_text('#melde')
        # Knöpfe auf Weiß und Schwarz
        for thema in ['dunkel','hell']:
            for i,wie in [('link_0','weiss'),('link_1','schwarz')]:
                m.evaluate("([t,i])=>{document.documentElement.dataset.thema=t;zeigen(i)}",[thema,i]);bis(m,offen(i));m.evaluate("i=>{document.querySelector('#band').children[nr].style.padding=0}",i);s(m,f'pc-{wie}-{thema}');m.evaluate('zu()');bis(m,zu)
        # Ausgeblendet: der Besitzer sieht es weiter, Gäste nicht, und sie erfahren auch nicht, dass es das gibt
        m.evaluate("S.weg.push('link_1');neuzeichnen(true);Speicher.senden()");m.wait_for_timeout(600);alle=neu(None);nur=neu({'ort':['Weißwiese']})
        m.goto('about:blank');m.goto(U+'#foto-link_1');ok('Besitzer: ausgeblendetes Foto öffnet einzeln',bis(m,offen('link_1')) and m.evaluate('liste.length')==1);m.keyboard.press('Escape');bis(m,zu)
        for name,adr,darf,nicht in [('Gast',alle,['link_0',i0],['link_1']),('Auswahl',nur,['link_0'],['link_1',i0 if not i0.startswith('link') else i1])]:
            cg,g=seite(390,844,True,None);g.goto(adr);g.wait_for_selector('#wand .k img');g.wait_for_timeout(400)
            for i in darf: g.goto('about:blank');g.goto(U+'#foto-'+i);ok(f'{name}: erlaubtes Foto öffnet',bis(g,offen(i)))
            s(g,'handy-'+name.lower());g.go_back();ok(f'{name}: Zurück schließt nur das Foto',bis(g,"document.body.classList.contains('bereit')&&"+zu) if g.url!='about:blank' else True)
            for i in nicht: g.goto('about:blank');g.goto(U+'#foto-'+i);ok(f'{name}: verborgenes Foto bleibt zu, gleicher Hinweis wie bei unbekannten',bis(g,"!!$('melde')") and g.inner_text('#melde')==hinweis and g.evaluate(zu)  and g.evaluate("i=>!FOTO[i]&&!liste.some(f=>f.id===i)",i))
            laedt=lambda i:g.evaluate("([i,k])=>new Promise(r=>{const b=new Image();b.onload=()=>r(true);b.onerror=()=>r(false);b.src='/bild/'+i+'/'+k+'?neu'+Math.random()})",[i,k]);ok(f'{name}: Bilddatei selbst gesperrt, die erlaubte nicht',laedt('link_0') and not laedt('link_1'));cg.close()
        # Ohne Zugang: nur die Anmeldung. Danach öffnet sich das Foto
        cg,g=seite(390,844,True,None);g.goto(U+'#foto-link_0');g.wait_for_selector('#code');ok('Ohne Zugang nur die Anmeldung',g.evaluate("typeof FOTOS==='undefined'&&fetch('/api/daten').then(r=>r.status===401)"));code=m.evaluate("api('zugang').then(z=>z.code)");g.fill('#code',code);g.keyboard.press('Enter');ok('Nach der Anmeldung öffnet das Foto',bis(g,offen('link_0')));cg.close()
        # Artseite: Menü und nächste Art
        for n_,b_,h,handy in [('pc',1440,900,False),('handy',360,740,True)]:
            cg,g=seite(b_,h,handy);g.goto(U);g.wait_for_selector('#wand .k img');l=g.evaluate("artFolge().map(a=>a.id)");g.evaluate("i=>zeigen(FOTOS.find(f=>f.art===i&&sichtbar(f)).id)",l[0]);bis(g,"!$('schau').hidden");g.click('#text b button');bis(g,"seite==='art'");s(g,n_+'-art')
            ok(n_+': erste Art hat keine vorherige',g.locator('.artnav [data-nb="-1"]').is_disabled() and not g.locator('.artnav [data-nb="-1"]').is_visible());weg=[l[0]]
            while g.locator('.artnav [data-nb="1"]').is_enabled(): g.click('.artnav [data-nb="1"]');g.wait_for_timeout(250);weg.append(g.evaluate('Artseite.id'))
            ok(n_+f': weiter durch alle {len(l)} Arten',weg==l and g.evaluate("'#art-'+Artseite.id===location.hash"));g.click('.artnav [data-nb="-1"]');bis(g,f"Artseite.id==='{l[-2]}'");ok(n_+': unten zur vorherigen, Seite beginnt oben',g.evaluate(f"Artseite.id==='{l[-2]}'&&scrollY===0"))
            if not handy: g.keyboard.press('ArrowRight');ok('Pfeiltaste',bis(g,f"Artseite.id==='{l[-1]}'"));g.keyboard.press('ArrowLeft');bis(g,f"Artseite.id==='{l[-2]}'")
            g.evaluate('scrollTo(0,1e6)');s(g,n_+'-art-unten');g.evaluate('scrollTo(0,0)');ok(n_+': passt in die Breite, Namen stoßen nicht aneinander',g.evaluate("document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.artnb:not([hidden])')].every(b=>b.scrollWidth<=b.clientWidth+1)"))
            g.click('#k-menue');s(g,n_+'-art-menue');ok(n_+': Menü ohne Filter',g.locator('#feld.menue #k-ansicht').is_visible() and g.locator('#sieb,#m-art').count()==0);g.click('#k-ansicht');g.wait_for_timeout(300);s(g,n_+'-art-ansicht');g.evaluate('schliess()')
            g.go_back();ok(n_+': Zurück führt aus den Arten heraus',bis(g,"seite==='bilder'"));g.go_forward();bis(g,"seite==='art'");g.click('#k-menue');g.click('#k-edit');ok(n_+': Bearbeiten geht zu den Bildern',bis(g,"seite==='bilder'&&bearbeiten"));cg.close()
    finally:
        m.evaluate(WEG)
        for nr in links: m.evaluate("n=>api('links/'+n,{method:'DELETE'})",nr)
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
