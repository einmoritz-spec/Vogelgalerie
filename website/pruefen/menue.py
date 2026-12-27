# Menü oben rechts: Einträge, Untermenüs, Zurück, gesetzte Filter neben dem Knopf, Kopf bleibt eine Zeile.
# Nach seite.py. Bilder landen in /tmp/pruefung.
from playwright.sync_api import sync_playwright
import sys
U='http://localhost:8787/';Z='/tmp/pruefung';F=[]
def ok(was,gut): print('ok  ' if gut else 'FEHLT',was); gut or F.append(was)
with sync_playwright() as p:
    b=p.chromium.launch()
    for n,w,h,m in [('pc',1440,900,False),('schmal',920,700,False),('tablet',800,1000,True),('handy',360,740,True)]:
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if m else 1,is_mobile=m,has_touch=m,storage_state='/tmp/zustand-test.json',locale='de-DE');g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:F.append(str(e)[:300]));g.goto(U);g.wait_for_timeout(1200)
        s=lambda x:(g.wait_for_timeout(400),g.screenshot(path=f'{Z}/menue-{n}-{x}.png'));ids=lambda:g.evaluate("[...document.querySelectorAll('#feld .kzeile')].map(x=>x.id)");offen=lambda:g.evaluate('offen')
        klein=n in('tablet','handy');ok(n+': rechts nur das Menü',g.evaluate("[...$('werkz').children].map(x=>x.id).join()")=='k-menue');ok(n+': Kopf flach',g.evaluate("$('kopf').offsetHeight")<=52);s('zu')
        g.click('#k-menue');s('auf');ok(n+': Einträge',set(ids())-{'m-karte'}==({'k-plus','k-weg','k-edit','m-plakate','m-alben','m-arten','sieb','k-ansicht'} if klein else {'k-plus','k-weg','k-edit','m-plakate','m-alben','m-arten','m-art','m-kat','m-cm','m-ort','m-zeit','m-sort','k-ansicht'}))
        ok(n+': Menü ganz im Bild',g.evaluate("(r=>r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight+1&&(!mobil()||r.width===innerWidth))($('feld').getBoundingClientRect())"))
        for i in ids():
            if i in('k-plus','k-weg','k-edit','m-plakate','m-alben','m-arten','m-karte'): continue
            g.click('#'+i);k=offen();g.click('.mzurueck');ok(f'{n}: {k} und zurück',k not in(None,'menue') and offen()=='menue')
        g.keyboard.press('Escape');ok(n+': Escape schließt',offen() is None)
        g.click('#k-menue');g.mouse.click(20,h//3);ok(n+': daneben tippen schließt',offen() is None)
        g.click('#k-menue');g.click('#k-edit');ok(n+': Bearbeiten an',g.evaluate('bearbeiten'));g.click('#k-menue');g.click('#k-edit');ok(n+': Bearbeiten aus',not g.evaluate('bearbeiten'))
        g.click('#k-menue');g.click('#k-plus');ok(n+': Hochladen offen',g.evaluate('hochAn'));g.keyboard.press('Escape')
        g.evaluate("(()=>{for(const f of FOTOS.slice(0,3)){wahl.art.add(f.art);wahl.ort.add(f.ort||'Ein ziemlich langer Ortsname');wahl.zeit.add(zeitvon(f)||'2024-05')}if(S.kat[0])wahl.kat.add(S.kat[0].id);cm.von=1;neuzeichnen()})()");s('gefiltert')
        ok(n+': Filter überdecken nichts',g.evaluate("(()=>{const r=e=>e.getBoundingClientRect(),l=$('wechsel'),w=[...$('werkz').children];return (mobil()?+document.querySelector('.mzahl').textContent>1:w.length===2)&&(mobil()?r($('heim')).right<=r(l).left:r($('heim')).right<=r(w[0]).left&&r(w[0]).right<=r(l).left)&&r(w.at(-1)).left>=r(l).right&&w.every((e,i)=>!i||r(e).left>=r(w[i-1]).right)&&r(w.at(-1)).right<=innerWidth&&document.documentElement.scrollWidth<=innerWidth})()"))
        if klein: g.click('#k-menue');g.click('#sieb');g.click('text=Zurücksetzen');g.keyboard.press('Escape')
        while g.locator('#werkz .x').count(): g.locator('#werkz .x').first.click()
        ok(n+': ein Klick nimmt alle Filter weg',not g.evaluate('gefiltert()')and g.locator('#werkz > *').count()==1 and not g.locator('.mzahl').count())
        sitzt=lambda:(g.wait_for_timeout(600),g.evaluate("(()=>{const r=e=>e.getBoundingClientRect(),i=r(document.querySelector('#wechsel i')),b=r(document.querySelector('#wechsel [aria-current]'));return Math.abs(i.left-b.left)<1&&Math.abs(i.width-b.width)<1})()"))[1]
        g.click('text=Größenvergleich');ok(n+': Umschalter zum Größenvergleich',g.evaluate('seite')=='tafel'and sitzt());g.click('#wechsel >> text=Bilder');ok(n+': und zurück zu den Bildern',g.evaluate('seite')=='bilder'and sitzt())
        g.locator('#rmulde button').last.click();g.wait_for_timeout(700);ok(n+': Bereich gewählt, Knopf sitzt darunter',g.evaluate("(()=>{const r=e=>e.getBoundingClientRect(),i=r(document.querySelector('#rmulde i')),b=document.querySelector('#rmulde [aria-current]'),q=r(b),m=r($('rmulde'));return klasse===b.dataset.k&&!!klasse&&Math.abs(i.left-q.left)<1&&Math.abs(i.width-q.width)<1&&q.left>=m.left&&q.right<=m.right+1})()"));g.click('#rmulde button >> nth=0');ok(n+': Alle',g.evaluate('klasse')=='')
        g.click('#k-menue');g.click('#m-plakate');g.wait_for_timeout(500);ok(n+': Plakate über das Menü',g.evaluate('seite')=='plakat');g.click('#heim');ok(n+': Name führt zurück',g.evaluate('seite')=='bilder');c.close()
    b.close();print('Fehler:',F or 'keine');sys.exit(bool(F))
