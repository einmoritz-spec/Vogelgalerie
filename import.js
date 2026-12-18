/* Vogelgalerie – Import-Lesezeichen.
   Läuft auf einer Pixieset-Seite (Kundengalerie oder eigene Website-Seite),
   sammelt alle Bilder samt Größen und Namen und übergibt sie an den Editor. */
(async () => {
  const EDITOR = 'https://einmoritz-spec.github.io';
  const fenster = window.__vgFenster;

  // kleine Statusanzeige auf der Pixieset-Seite
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:2147483647;background:#161616;color:#eee;font:14px/1.4 system-ui,sans-serif;padding:12px 16px;border-radius:8px;box-shadow:0 8px 30px rgba(0,0,0,.35);max-width:320px';
  document.body.appendChild(box);
  const status = t => { box.textContent = t; };
  const ende = (t, ms = 4000) => { status(t); setTimeout(() => box.remove(), ms); };

  try {
    status('Vogelgalerie: Bilder werden gesucht …');
    const html = document.documentElement.innerHTML;
    let paket;

    if (/PixiesetClient\.init\(/.test(html)) {
      /* ---------- Kundengalerie (…pixieset.com/sammlung/) ---------- */
      const cid = (html.match(/'collectionId':(\d+)/) || [])[1];
      const key = (html.match(/'collectionUrlKey':'([^']+)'/) || [])[1];
      const name = ((html.match(/'collectionName':'([^']*)'/) || [])[1] || '').replace(/\\x([0-9A-F]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
      if (!cid || !key) throw new Error('Diese Galerie konnte nicht gelesen werden.');
      // Sets der Sammlung
      const sets = [];
      document.querySelectorAll('a[href]').forEach(a => {
        const m = a.getAttribute('href').match(new RegExp('/' + key + '/([a-z0-9_-]+)/?$', 'i'));
        if (m && !sets.some(s => s.slug === m[1])) sets.push({ slug: m[1], name: a.textContent.trim() || m[1] });
      });
      const hier = (location.pathname.match(new RegExp('/' + key + '/([a-z0-9_-]+)', 'i')) || [])[1];
      const nehmen = hier ? sets.filter(s => s.slug === hier) : sets;
      if (!nehmen.length) nehmen.push({ slug: hier || '', name });
      const bilder = [];
      for (const s of nehmen) {
        for (let page = 1; page < 200; page++) {
          status(`Vogelgalerie: ${s.name} … ${bilder.length} Bilder`);
          const r = await fetch(`/client/loadphotos/?cuk=${encodeURIComponent(key)}&cid=${cid}&gs=${encodeURIComponent(s.slug)}&fk=&clientDownloads=false&page=${page}&size=100`, { headers: { 'X-Requested-With': 'XMLHttpRequest', Accept: 'application/json' }, credentials: 'include' });
          const j = await r.json();
          const liste = typeof j.content === 'string' ? JSON.parse(j.content) : (j.content || []);
          liste.forEach(p => {
            const u = (p.pathXxlarge || p.pathXlarge || p.pathLarge || '').replace(/^\/\//, 'https://');
            if (u) bilder.push({ u, v: p.width && p.height ? +(p.width / p.height).toFixed(4) : 0, n: (p.name || '').replace(/\.[a-z]+$/i, '').replace(/[^\w-]/g, ''), set: s.name });
          });
          if (j.isLastPage || !liste.length) break;
        }
      }
      paket = { quelle: location.href, titel: hier ? (nehmen[0].name) : name, bilder };
    } else {
      /* ---------- eigene Website-Seite (…mypixieset.com/seite/) ---------- */
      const els = [...document.querySelectorAll('.fb-element-type-text p, img[src*="images-pw.pixieset.com"]')];
      const titel = document.title.replace(/\s*[-–|]\s*[^-–|]*$/, '').trim();
      let de = '', la = '';
      const bilder = [], gesehen = new Set();
      for (const e of els) {
        if (e.tagName === 'P') {
          const t = e.textContent.trim(); if (!t) continue;
          const m = t.match(/^(.+?)\s*\(([A-Z][a-zäöüë]+(?:\s[a-zäöüë-]+){1,2})\)\s*$/);
          if (m) { de = m[1]; la = m[2]; } else if (t.length < 60) { de = t; la = ''; }
          continue;
        }
        if (e.closest('header, nav, footer')) continue;
        const u = e.getAttribute('src'); if (!u || gesehen.has(u)) continue; gesehen.add(u);
        const w = +e.getAttribute('width') || e.naturalWidth, h = +e.getAttribute('height') || e.naturalHeight;
        const b = { u, s: e.getAttribute('srcset') || '', v: w && h ? +(w / h).toFixed(4) : 0, n: u.split('/').pop().replace(/-[0-9a-f]{8}-\d+\.\w+$/, ''), set: titel };
        if (de) b.de = de; if (la) b.la = la;
        bilder.push(b);
      }
      paket = { quelle: location.href, titel, bilder };
    }

    if (!paket.bilder.length) throw new Error('Auf dieser Seite wurden keine Bilder gefunden.');
    if (!fenster || fenster.closed) throw new Error('Der Editor konnte nicht geöffnet werden. Bitte Pop-ups für diese Seite erlauben.');

    status(`Vogelgalerie: ${paket.bilder.length} Bilder werden übergeben …`);
    let fertig = false;
    const ok = e => { if (e.origin === EDITOR && e.data && e.data.typ === 'vg-ok') fertig = true; };
    addEventListener('message', ok);
    for (let i = 0; i < 60 && !fertig; i++) {
      try { fenster.postMessage({ typ: 'vg-import', ...paket }, EDITOR); } catch (e) {}
      await new Promise(r => setTimeout(r, 500));
    }
    removeEventListener('message', ok);
    if (!fertig) throw new Error('Der Editor hat nicht geantwortet. Ist er geöffnet?');
    ende(`Vogelgalerie: ${paket.bilder.length} Bilder übernommen ✓`);
  } catch (e) {
    ende('Vogelgalerie: ' + e.message, 7000);
  }
})();
