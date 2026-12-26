# Größenvergleich: langes Drücken und Rechtsklick gehen direkt ins Bearbeiten, nur beim Besitzer (nach seite.py). Bilder in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import sys
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(n,x):
    print('ok  ' if x else 'FEHLT',n);x or F.append(n)
with sync_playwright() as p:
    b=p.chromium.launch()
    def bis(g,js,n=300):
        for _ in range(n):
            if g.evaluate(js): return True
            g.wait_for_timeout(100)
        return False
    def seite(w,h,handy=False,zustand='/tmp/zustand-test.json',code=None):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if handy else 1,is_mobile=handy,has_touch=handy,storage_state=zustand,locale='de-DE');g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U)
        if code: g.fill('input',code);g.keyboard.press('Enter')
        bis(g,"typeof S!=='undefined'&&document.body.classList.contains('bereit')")
        g.evaluate("klasse=Object.entries(ARTEN.reduce((n,a)=>(a.foto&&(n[a.k]=(n[a.k]||0)+1),n),{})).sort((a,b)=>b[1]-a[1])[0][0];geh('tafel')");ok('Tafel da',bis(g,"voegel.size>0"));g.wait_for_timeout(900);return c,g
    # Mitte eines Tieres (dort, wo es wirklich ist) und eine freie Stelle auf dem Papier
    ORT="""()=>{const r=$('blatt').getBoundingClientRect(),da=(x,y)=>Blick.finde({target:$('blatt'),clientX:x,clientY:y});let t,l;for(let y=Math.max(r.top,80)+10;y<Math.min(r.bottom,innerHeight)-10;y+=6)for(let x=r.left+10;x<r.right-10;x+=6){const id=da(x,y),z=document.elementFromPoint(x,y);if(id&&[-8,8].every(d=>da(x+d,y)===id&&da(x,y+d)===id))t={id,x,y};if(!id&&!l&&z&&!z.closest('.v,.bz')&&z.closest('#blatt'))l={x,y}}return{t,l}}"""
    # PC
    c,g=seite(1440,900);q=g.evaluate(ORT);t,l=q['t'],q['l'];an=lambda:g.evaluate("[bearbeiten,vogelwahl,seite,!$('dock').hidden]")
    g.mouse.click(t['x'],t['y'],button='right');g.wait_for_timeout(500);ok('Rechtsklick: Bearbeiten, Tier ausgewählt',an()==[True,t['id'],'tafel',True]);g.screenshot(path=f'{Z}/druecken-pc.png')
    ok('Menü des Browsers bleibt weg',g.evaluate("!$('blatt').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))"))
    g.evaluate("umschalten(false)");g.wait_for_timeout(300);g.mouse.click(l['x'],l['y'],button='right');g.wait_for_timeout(300);ok('Rechtsklick aufs Papier: Bearbeiten ohne Auswahl',an()==[True,None,'tafel',True])
    g.mouse.click(t['x'],t['y'],button='right');g.wait_for_timeout(300);ok('Beim Bearbeiten wählt Rechtsklick aus',an()[:2]==[True,t['id']]);g.keyboard.press('Escape');g.keyboard.press('Escape');ok('Esc beendet',not g.evaluate('bearbeiten'))
    g.wait_for_timeout(300);g.mouse.move(t['x'],t['y']);g.mouse.down();g.wait_for_timeout(700);g.mouse.up();g.wait_for_timeout(300);ok('Maus gedrückt halten geht auch',an()==[True,t['id'],'tafel',True]);g.evaluate("umschalten(false)");g.wait_for_timeout(300)
    g.mouse.click(t['x'],t['y']);g.wait_for_timeout(400);ok('Kurzer Klick öffnet weiter die Bilder',g.evaluate("[bearbeiten,seite]")==[False,'bilder'])
    k=g.evaluate("(async()=>(await api('zugang')).code)()");c.close()
    # Handy, mit echten Berührungen
    for w,h in ((390,844),(360,740)):
        c,g=seite(w,h,True);t=g.evaluate(ORT)['t'];d=c.new_cdp_session(g);an=lambda:g.evaluate("[bearbeiten,vogelwahl,seite,!$('dock').hidden]")
        def finger(art,x=None,y=None): d.send('Input.dispatchTouchEvent',{'type':art,'touchPoints':[] if x is None else [{'x':x,'y':y}]})
        finger('touchStart',t['x'],t['y']);g.wait_for_timeout(200);finger('touchMove',t['x'],t['y']-60);g.wait_for_timeout(600);finger('touchEnd');g.wait_for_timeout(300);ok(f'Handy {w}: Scrollen startet nichts',not g.evaluate('bearbeiten') and g.evaluate("seite==='tafel'"));g.evaluate("scrollTo(0,0)");g.wait_for_timeout(500);t=g.evaluate(ORT)['t']
        finger('touchStart',t['x'],t['y']);g.wait_for_timeout(750);ok(f'Handy {w}: langes Drücken, noch vor dem Loslassen',an()==[True,t['id'],'tafel',True]);finger('touchEnd');g.wait_for_timeout(900);ok(f'Handy {w}: bleibt nach dem Loslassen',an()==[True,t['id'],'tafel',True]);g.screenshot(path=f'{Z}/druecken-handy-{w}.png')
        ok(f'Handy {w}: Tier nicht verdeckt',g.evaluate("id=>{const a=voegel.get(id).b.getBoundingClientRect(),d=$('dock').getBoundingClientRect();return a.bottom<=d.top+1||a.top<=75}",t['id']));g.evaluate("umschalten(false);scrollTo(0,0)");g.wait_for_timeout(500);t=g.evaluate(ORT)['t'];g.touchscreen.tap(t['x'],t['y']);g.wait_for_timeout(500);ok(f'Handy {w}: Tippen öffnet weiter die Bilder',g.evaluate("[bearbeiten,seite]")==[False,'bilder']);c.close()
    # Gast und Gästevorschau
    c,g=seite(1440,900);g.evaluate("gastAuf();schliess();geh('tafel')");g.wait_for_timeout(600);q=g.evaluate(ORT)['t']
    if q: g.mouse.click(q['x'],q['y'],button='right');g.wait_for_timeout(300);ok('Gästeansicht: nichts zu bearbeiten',not g.evaluate('bearbeiten'))
    c.close()
    c,g=seite(1440,900,zustand=None,code=k);t=g.evaluate(ORT)['t'];g.mouse.click(t['x'],t['y'],button='right');g.wait_for_timeout(300);g.mouse.move(t['x'],t['y']);g.mouse.down();g.wait_for_timeout(700);ok('Gast: nichts zu bearbeiten',not g.evaluate('bearbeiten'));g.mouse.up();c.close()
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
