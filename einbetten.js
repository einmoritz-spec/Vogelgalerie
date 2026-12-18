/* Vogelgalerie – Anzeige für Besucher.
   Einbinden:  <div data-vogelgalerie="slug"></div>
               <script src="https://einmoritz-spec.github.io/vogelgalerie/einbetten.js" defer></script> */
(() => {
if (window.Vogelgalerie) return;
const BASIS = new URL('.', (document.currentScript && document.currentScript.src) || location.href).href;

/* ---------- Anordnung ---------- */
// alle Aufteilungen von n Bildern in Reihen (Reihenfolge bleibt)
function teile(n) {
  if (!n) return [[]];
  const o = [];
  for (let k = 1; k <= n; k++) for (const r of teile(n - k)) o.push([k, ...r]);
  return o;
}
// v = Seitenverhältnisse, W/H = Fläche, g = Abstand, capH = Platz für Beschriftung je Reihe
function anordnen(v, W, H, g, capH = 0, reihen = null) {
  const kandidaten = reihen && reihen.reduce((a, b) => a + b, 0) === v.length ? [reihen] : teile(v.length);
  let best = null;
  for (const c of kandidaten) {
    let i = 0;
    const rows = c.map(k => v.slice(i, i += k));
    let hs = rows.map(r => (W - g * (r.length - 1)) / r.reduce((x, y) => x + y, 0));
    const fest = g * (rows.length - 1) + capH * rows.length;
    const f = Math.min(1, (H - fest) / hs.reduce((x, y) => x + y, 0));
    hs = hs.map(h => h * f);
    const flaeche = rows.reduce((s, r, j) => s + r.reduce((x, y) => x + y, 0) * hs[j] * hs[j], 0);
    const score = flaeche * (Math.min(...hs) > H * 0.18 ? 1 : 0.5);
    if (!best || score > best.score) best = { score, rows, hs };
  }
  const out = [];
  let y = (H - (best.hs.reduce((x, y) => x + y, 0) + g * (best.rows.length - 1) + capH * best.rows.length)) / 2, i = 0;
  best.rows.forEach((r, j) => {
    const h = best.hs[j];
    let x = (W - (r.reduce((s, a) => s + a * h, 0) + g * (r.length - 1))) / 2;
    r.forEach(a => { out.push({ x, y, w: a * h, h, i: i++ }); x += a * h + g; });
    y += h + g + capH;
  });
  return out;
}

/* ---------- Hilfen ---------- */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Bildquellen: Website-Bilder bringen ein srcset mit (bis 2500 px), Kundengalerie-Bilder haben feste Größen
function quellen(b) {
  if (b.s) return b.s;
  if (/-xxlarge\.jpg/.test(b.u)) {
    const v = b.v || 1.5, w = n => Math.round(v >= 1 ? n : n * v);
    return ['large:640', 'xlarge:1024', 'xxlarge:1600'].map(p => { const [k, n] = p.split(':'); return b.u.replace('-xxlarge.', '-' + k + '.') + ' ' + w(+n) + 'w'; }).join(', ');
  }
  return '';
}
function klein(b) { // kleines Vorschaubild
  if (b.s) { const l = b.s.split(',').map(x => x.trim().split(' ')).filter(x => x[1]); const m = l.find(x => parseInt(x[1]) >= 500) || l[0]; if (m) return m[0]; }
  if (/-xxlarge\.jpg/.test(b.u)) return b.u.replace('-xxlarge.', '-large.');
  return b.u;
}
const ICON = {
  zur: '<path d="M15 5l-7 7 7 7"/>', vor: '<path d="M9 5l7 7-7 7"/>',
  raster: '<rect x="4" y="4" width="6.5" height="6.5"/><rect x="13.5" y="4" width="6.5" height="6.5"/><rect x="4" y="13.5" width="6.5" height="6.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5"/>',
  teilen: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.3 10.8l7.4-3.6M8.3 13.2l7.4 3.6"/>',
  voll: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  zu: '<path d="M6 6l12 12M18 6L6 18"/>'
};
const svg = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

let schriftGeladen = false;
function schriften() {
  if (schriftGeladen) return; schriftGeladen = true;
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500&family=Source+Serif+4:ital,wght@1,400&display=swap';
  document.head.appendChild(l);
}

const CSS = `
:host{display:block;--ink:#f2f2f2;--mild:#9a9a9a;--leise:#717171;--linie:#2a2a2a;--grund:#0c0c0c;--voll:#0a0a0a;color:var(--ink);font:15px/1.45 Inter,system-ui,sans-serif;-webkit-tap-highlight-color:transparent}
:host([data-thema=hell]){--ink:#161616;--mild:#666;--leise:#8a8a8a;--linie:#e3e3e3}
*{box-sizing:border-box;min-width:0}
button{font:inherit}
.gal{position:relative;user-select:none;-webkit-user-select:none;outline:none}
.buehne{position:relative;touch-action:pan-y}
.lage{position:absolute;inset:0;transition:opacity .35s}
.lage img{position:absolute;display:block;cursor:zoom-in;-webkit-user-drag:none}
.lage .c{position:absolute;font-size:12.5px;color:var(--ink);opacity:.82;padding-top:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.c i,.cap i{font-family:'Source Serif 4',Georgia,serif;color:var(--mild)}
.c i{margin-left:6px}
.pf{all:unset;position:absolute;top:0;bottom:0;width:22%;z-index:3;cursor:pointer;display:flex;align-items:center;opacity:0;transition:opacity .2s}
.pf svg{width:34px;height:34px;stroke:#fff;fill:none;stroke-width:1.3;filter:drop-shadow(0 0 6px rgba(0,0,0,.6))}
.pf.l{left:0;padding-left:6px}.pf.r{right:0;justify-content:flex-end;padding-right:6px}
.buehne:hover .pf{opacity:.85}.pf:focus-visible{opacity:1}
.leiste{display:flex;align-items:flex-start;gap:12px;padding-top:16px;min-height:84px}
.cap{flex:1}
.cap b{display:block;font-weight:500;font-size:18px;color:var(--ink)}
.cap i{font-size:16px}
.cap small{display:block;font-size:12.5px;color:var(--leise);margin-top:3px}
.n{color:var(--leise);font-size:13px;font-variant-numeric:tabular-nums;padding-top:9px;white-space:nowrap}
.ic{all:unset;cursor:pointer;width:38px;height:38px;display:grid;place-items:center;color:var(--mild);border-radius:6px;position:relative;flex:none}
.ic:hover,.ic:focus-visible{color:var(--ink)}
.ic svg{width:19px;height:19px;stroke:currentColor;fill:none;stroke-width:1.6}
.ic[data-tipp]::after{content:attr(data-tipp);position:absolute;top:40px;right:0;font-size:11px;color:var(--leise);white-space:nowrap;opacity:0;pointer-events:none;transition:opacity .15s}
.ic[data-tipp]:hover::after{opacity:1}
.fort{height:2px;background:var(--linie);margin-top:6px}.fort div{height:100%;background:var(--ink);opacity:.8;transition:width .35s}
:host(:fullscreen),:host(.voll){background:var(--voll);--ink:#f2f2f2;--mild:#9a9a9a;--leise:#717171;--linie:#2a2a2a}
:host(.voll){position:fixed!important;inset:0;z-index:2147483000;overflow:auto}
:host(:fullscreen) .gal,:host(.voll) .gal{height:100%;display:flex;flex-direction:column;padding:24px 60px 10px}
:host(:fullscreen) .buehne,:host(.voll) .buehne{flex:1}
.leer{color:var(--leise);padding:40px 0;text-align:center}
@media (max-width:700px){
 .leiste{gap:2px;flex-wrap:wrap;padding:12px 16px 0}
 .cap{flex-basis:100%}
 .n{flex:1;padding-top:10px}
 .fort{margin:4px 16px 0}
 .pf{display:none}
 :host(:fullscreen) .gal,:host(.voll) .gal{padding:12px 0 6px}
}
@media (prefers-reduced-motion:reduce){.lage,.fort div,.gb img{transition:none}}
`;
const CSS_UEBER = `
:host{all:initial;font:15px/1.45 Inter,system-ui,sans-serif;color:#f2f2f2}
*{box-sizing:border-box;min-width:0}
button{font:inherit}
.c i,.cap i{font-family:'Source Serif 4',Georgia,serif;color:#9a9a9a}
.ic{all:unset;cursor:pointer;width:38px;height:38px;display:grid;place-items:center;color:#9a9a9a;border-radius:6px;flex:none}
.ic:hover,.ic:focus-visible{color:#fff}
.ic svg{width:19px;height:19px;stroke:currentColor;fill:none;stroke-width:1.6}
.cap{flex:1}.cap b{display:block;font-weight:500;font-size:18px}.cap i{font-size:16px}
.cap small{display:block;font-size:12.5px;color:#717171;margin-top:3px}
.n{color:#717171;font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap}
.gb{position:fixed;inset:0;z-index:2147483600;background:#0a0a0a;display:none;flex-direction:column;user-select:none;-webkit-user-select:none;touch-action:pan-y}
.gb.an{display:flex}
.gbf{flex:1;position:relative;margin:56px 70px 0;cursor:zoom-out}
.gbf img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;transition:opacity .25s;-webkit-user-drag:none}
.gbl{display:flex;align-items:center;gap:14px;padding:14px 70px 18px;min-height:78px}
.gb .x{position:absolute;top:12px;right:16px;z-index:2}
.pf{all:unset;position:absolute;top:56px;bottom:90px;width:70px;cursor:pointer;display:flex;align-items:center;opacity:.6}
.pf:hover,.pf:focus-visible{opacity:1}
.pf svg{width:34px;height:34px;stroke:#fff;fill:none;stroke-width:1.3}
.pf.l{left:0;padding-left:16px}.pf.r{right:0;justify-content:flex-end;padding-right:16px}
.ue{position:fixed;inset:0;z-index:2147483500;background:rgba(14,14,14,.97);overflow:auto;padding:70px 48px 48px;display:none}
.ue.an{display:block}
.ue .x{position:fixed;top:14px;right:18px}
.ug{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:22px;max-width:1500px;margin:0 auto}
.ug button{all:unset;cursor:pointer;display:block}
.ug .m{position:relative;aspect-ratio:3/2;background:#151515;border-radius:3px}
.ug .m img{position:absolute;display:block}
.ug span{display:block;font-size:13px;color:#bbb;margin-top:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ug button.akt .m,.ug button:focus-visible .m{outline:1px solid #ddd;outline-offset:3px}
.toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#f2f2f2;color:#111;font-size:13px;padding:8px 14px;border-radius:6px;opacity:0;transition:opacity .2s;z-index:2147483647;pointer-events:none}
.toast.an{opacity:1}
@media (max-width:700px){.gbf{margin:56px 0 0}.gbl{padding:12px 16px 16px}.pf{display:none}.ue{padding:60px 14px 30px}.ug{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}}
`;

/* ---------- Galerie ---------- */
const alle = [];
function mount(host, daten, opt = {}) {
  schriften();
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
  const F = (daten.folien || []).filter(f => f.bilder && f.bilder.length);
  const slug = opt.slug || host.dataset.vogelgalerie || 'galerie';
  root.innerHTML = `<style>${CSS}</style>` + (F.length ? `
  <div class="gal" tabindex="0" aria-label="${esc(daten.titel || 'Galerie')}" aria-roledescription="Galerie">
    <div class="buehne">
      <button class="pf l" aria-label="Vorherige Folie">${svg('zur')}</button>
      <button class="pf r" aria-label="Nächste Folie">${svg('vor')}</button>
    </div>
    <div class="leiste">
      <div class="cap" aria-live="polite"></div><span class="n"></span>
      <button class="ic" data-k="raster" data-tipp="Übersicht" aria-label="Übersicht">${svg('raster')}</button>
      <button class="ic" data-k="teilen" data-tipp="Teilen" aria-label="Teilen">${svg('teilen')}</button>
      <button class="ic" data-k="voll" data-tipp="Vollbild" aria-label="Vollbild">${svg('voll')}</button>
    </div>
    <div class="fort"><div></div></div>
  </div>` : `<div class="leer">Diese Galerie ist noch leer.</div>`);
  if (!F.length) return null;

  // Überlagerungen (Großansicht, Übersicht) liegen direkt im <body>, damit sie den ganzen Bildschirm bedecken
  const ueberHost = document.createElement('div');
  ueberHost.setAttribute('data-vogelgalerie-ebene', '');
  document.body.appendChild(ueberHost);
  const U = ueberHost.attachShadow({ mode: 'open' });
  U.innerHTML = `<style>${CSS_UEBER}</style>
  <div class="gb" role="dialog" aria-modal="true" aria-label="Großansicht">
    <button class="ic x" data-k="gbzu" aria-label="Schließen">${svg('zu')}</button>
    <div class="gbf"><img alt=""></div>
    <button class="pf l" aria-label="Vorheriges Bild">${svg('zur')}</button>
    <button class="pf r" aria-label="Nächstes Bild">${svg('vor')}</button>
    <div class="gbl"><div class="cap"></div><span class="n"></span></div>
  </div>
  <div class="ue" role="dialog" aria-modal="true" aria-label="Übersicht"><button class="ic x" data-k="uezu" aria-label="Schließen">${svg('zu')}</button><div class="ug"></div></div>
  <div class="toast" role="status"></div>`;

  const $ = s => root.querySelector(s), $u = s => U.querySelector(s);
  const buehne = $('.buehne'), gal = $('.gal');
  const V = {}; // bekannte Seitenverhältnisse
  F.forEach(f => f.bilder.forEach(b => { if (b.v) V[b.u] = b.v; }));
  const verh = b => new Promise(r => {
    if (V[b.u]) return r();
    const i = new Image(); i.onload = () => { V[b.u] = i.naturalWidth / i.naturalHeight; r(); }; i.onerror = () => { V[b.u] = 1.5; r(); }; i.src = klein(b);
  });
  const vorladen = b => { const i = new Image(); const s = quellen(b); if (s) { i.sizes = '100vw'; i.srcset = s; } i.src = b.u; };
  const nameVon = (f, k) => f.einzeln ? (f.bilder[k].de || '') : (f.de || '');
  const latVon = (f, k) => f.einzeln ? (f.bilder[k].la || '') : (f.la || '');
  let cur = 0, bewegt = false, istQuer = true;

  function groesse() {
    if (host.classList.contains('voll') || document.fullscreenElement === host) { buehne.style.height = ''; istQuer = buehne.clientWidth / buehne.clientHeight > 1.1; return; }
    const W = buehne.clientWidth || host.clientWidth;
    const schmal = innerWidth <= 700;
    const max = Math.round(Math.min(innerHeight * (schmal ? 0.75 : 0.8), schmal ? innerHeight : W * 0.66));
    // so hoch wie die höchste Folie es braucht – kein leerer Rand, und die Höhe springt beim Blättern nicht
    let noetig = 0;
    istQuer = W / max > 1.1;
    F.forEach(f => {
      const quer = istQuer, r = anordnen(f.bilder.map(b => V[b.u] || 1.5), W, max, W < 500 ? 6 : 10, f.einzeln ? 28 : 0, quer ? f.reihen : null);
      const oben = Math.min(...r.map(x => x.y)), unten = Math.max(...r.map(x => x.y + x.h)) + (f.einzeln ? 28 : 0);
      noetig = Math.max(noetig, unten - oben);
    });
    buehne.style.height = Math.round(Math.max(Math.min(max, noetig + 2), 180)) + 'px';
  }
  function zeichnen(idx, blenden) {
    const f = F[idx], W = buehne.clientWidth, H = buehne.clientHeight;
    const capH = f.einzeln ? 28 : 0, g = W < 500 ? 6 : 10;
    const quer = istQuer;
    const L = document.createElement('div'); L.className = 'lage'; if (blenden) L.style.opacity = 0;
    L.innerHTML = anordnen(f.bilder.map(b => V[b.u] || 1.5), W, H, g, capH, quer ? f.reihen : null).map(r => {
      const b = f.bilder[r.i], s = quellen(b);
      return `<img src="${esc(b.u)}"${s ? ` srcset="${esc(s)}" sizes="${Math.ceil(r.w)}px"` : ''} data-k="${r.i}" alt="${esc(nameVon(f, r.i))}" draggable="false" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px">` +
        (f.einzeln ? `<div class="c" style="left:${r.x}px;top:${r.y + r.h}px;width:${r.w}px">${esc(b.de || '')}${b.la ? `<i>${esc(b.la)}</i>` : ''}</div>` : '');
    }).join('');
    buehne.querySelectorAll('.lage').forEach(o => { o.style.opacity = 0; setTimeout(() => o.remove(), 360); });
    buehne.insertBefore(L, buehne.firstChild);
    if (blenden) requestAnimationFrame(() => requestAnimationFrame(() => L.style.opacity = 1));
    $('.cap').innerHTML = (f.einzeln || !f.de ? '' : `<b>${esc(f.de)}</b>`) + (!f.einzeln && f.la ? `<i>${esc(f.la)}</i>` : '') + (f.ort ? `<small${f.einzeln || !f.de ? ' style="margin-top:9px"' : ''}>${esc(f.ort)}</small>` : '');
    $('.n').textContent = (idx + 1) + ' / ' + F.length;
    $('.fort div').style.width = ((idx + 1) / F.length * 100) + '%';
  }
  const hashName = n => (alle.length > 1 ? slug + '-' : '') + 'folie-' + n;
  async function geh(i, blenden = true, hash = true) {
    cur = (i + F.length) % F.length;
    await Promise.all(F[cur].bilder.map(verh));
    zeichnen(cur, blenden);
    if (hash && !opt.vorschau) history.replaceState(null, '', '#' + hashName(cur + 1));
    [1, -1].forEach(d => F[(cur + d + F.length) % F.length].bilder.forEach(b => { verh(b); }));
  }
  $('.pf.l').onclick = () => geh(cur - 1);
  $('.pf.r').onclick = () => geh(cur + 1);

  /* Großansicht: jedes Bild einzeln, blättert durch alle Bilder der Galerie */
  const ALLE = F.flatMap((f, fi) => f.bilder.map((b, k) => ({ b, fi, de: nameVon(f, k), la: latVon(f, k), ort: f.ort })));
  let gi = 0;
  const gbImg = $u('.gbf img');
  function gbZeigen(i) {
    gi = (i + ALLE.length) % ALLE.length;
    const a = ALLE[gi], n = new Image(), s = quellen(a.b);
    gbImg.style.opacity = 0;
    n.onload = () => { gbImg.removeAttribute('srcset'); if (s) { gbImg.sizes = '100vw'; gbImg.srcset = s; } gbImg.src = a.b.u; gbImg.alt = a.de; gbImg.style.opacity = 1; };
    if (s) { n.sizes = '100vw'; n.srcset = s; } n.src = a.b.u;
    $u('.gbl .cap').innerHTML = (a.de ? `<b>${esc(a.de)}</b>` : '') + (a.la ? `<i>${esc(a.la)}</i>` : '') + (a.ort ? `<small>${esc(a.ort)}</small>` : '');
    $u('.gbl .n').textContent = (gi + 1) + ' / ' + ALLE.length;
    [1, -1].forEach(d => vorladen(ALLE[(gi + d + ALLE.length) % ALLE.length].b));
  }
  let fokusVorher = null;
  function gbAuf(fi, k) {
    fokusVorher = document.activeElement;
    $u('.gb').classList.add('an'); sperren(true);
    gbZeigen(ALLE.findIndex(a => a.fi === fi && a.b === F[fi].bilder[k]));
    $u('[data-k=gbzu]').focus({ preventScroll: true });
  }
  function gbZu() {
    $u('.gb').classList.remove('an'); sperren(false);
    if (ALLE[gi].fi !== cur) geh(ALLE[gi].fi, false);
    if (fokusVorher) gal.focus({ preventScroll: true });
  }
  let alterUeberlauf = '';
  function sperren(an) { if (an) { alterUeberlauf = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden'; } else document.documentElement.style.overflow = alterUeberlauf; }
  buehne.addEventListener('click', e => { if (bewegt || e.target.tagName !== 'IMG') return; gbAuf(cur, +e.target.dataset.k); });
  $u('[data-k=gbzu]').onclick = gbZu;
  $u('.gb .pf.l').onclick = () => gbZeigen(gi - 1);
  $u('.gb .pf.r').onclick = () => gbZeigen(gi + 1);
  $u('.gbf').addEventListener('click', () => { if (!bewegt) gbZu(); });

  /* Wischen */
  function wischen(el, links, rechts, runter) {
    let sx = null, sy = 0;
    el.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
    el.addEventListener('pointerup', e => {
      if (sx === null) return;
      const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      let tat = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) tat = dx < 0 ? links : rechts;
      else if (runter && dy > 90 && Math.abs(dy) > Math.abs(dx)) tat = runter;
      if (tat) { bewegt = true; tat(); setTimeout(() => bewegt = false, 60); }
    });
    el.addEventListener('pointercancel', () => sx = null);
  }
  wischen(buehne, () => geh(cur + 1), () => geh(cur - 1));
  wischen($u('.gb'), () => gbZeigen(gi + 1), () => gbZeigen(gi - 1), gbZu);

  /* Übersicht */
  function ueAuf() {
    const ug = $u('.ug');
    ug.innerHTML = F.map((f, i) => `<button data-i="${i}" class="${i === cur ? 'akt' : ''}"><div class="m"></div><span>${esc(f.einzeln ? f.bilder.map(b => b.de).filter(Boolean).join(' · ') : (f.de || ''))}&nbsp;</span></button>`).join('');
    $u('.ue').classList.add('an'); sperren(true);
    ug.querySelectorAll('button').forEach(btn => {
      const f = F[btn.dataset.i], m = btn.firstChild;
      Promise.all(f.bilder.map(verh)).then(() => {
        m.innerHTML = anordnen(f.bilder.map(b => V[b.u] || 1.5), m.clientWidth - 8, m.clientHeight - 8, 3, 0).map(r => `<img src="${esc(klein(f.bilder[r.i]))}" alt="" loading="lazy" style="left:${r.x + 4}px;top:${r.y + 4}px;width:${r.w}px;height:${r.h}px">`).join('');
      });
      btn.onclick = () => { ueZu(); geh(+btn.dataset.i); };
    });
    (ug.querySelector('.akt') || ug.firstChild).focus({ preventScroll: true });
    ug.querySelector('.akt').scrollIntoView({ block: 'center' });
  }
  function ueZu() { $u('.ue').classList.remove('an'); sperren(false); gal.focus({ preventScroll: true }); }
  $('[data-k=raster]').onclick = ueAuf;
  $u('[data-k=uezu]').onclick = ueZu;

  /* Vollbild – iPhones kennen kein echtes Vollbild, dort füllt die Galerie das Fenster */
  function voll() {
    if (document.fullscreenElement === host) return document.exitFullscreen();
    if (host.classList.contains('voll')) { host.classList.remove('voll'); sperren(false); return neu(); }
    if (host.requestFullscreen) host.requestFullscreen().catch(() => { host.classList.add('voll'); sperren(true); neu(); });
    else { host.classList.add('voll'); sperren(true); neu(); }
  }
  $('[data-k=voll]').onclick = voll;
  document.addEventListener('fullscreenchange', () => setTimeout(neu, 60));

  /* Teilen */
  function toast(t) { const e = $u('.toast'); e.textContent = t; e.classList.add('an'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('an'), 1800); }
  $('[data-k=teilen]').onclick = async () => {
    const url = location.href.split('#')[0] + '#' + hashName(cur + 1), f = F[cur];
    const titel = f.einzeln ? f.bilder.map(b => b.de).filter(Boolean).join(' & ') : (f.de || daten.titel || '');
    if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: titel, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); toast('Link zu dieser Folie kopiert'); } catch (e) { toast(url); }
  };

  /* Tastatur */
  let sichtbar = false;
  new IntersectionObserver(e => sichtbar = e[0].intersectionRatio > 0.4, { threshold: [0, 0.4, 1] }).observe(buehne);
  const tasten = e => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.composedPath()[0];
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if ($u('.gb').classList.contains('an')) {
      if (e.key === 'Escape') gbZu(); else if (e.key === 'ArrowRight') gbZeigen(gi + 1); else if (e.key === 'ArrowLeft') gbZeigen(gi - 1); else return;
      e.preventDefault(); e.stopPropagation(); return;
    }
    if ($u('.ue').classList.contains('an')) { if (e.key === 'Escape') { ueZu(); e.preventDefault(); e.stopPropagation(); } return; }
    const vollAn = document.fullscreenElement === host || host.classList.contains('voll');
    if (!sichtbar && !vollAn) return;
    if (alle.length > 1 && !vollAn && !host.contains(document.activeElement) && document.activeElement !== host) {
      // mehrere Galerien: nur die zuletzt angeklickte reagiert
      if (alle.aktiv !== host) return;
    }
    if (e.key === 'ArrowRight') geh(cur + 1);
    else if (e.key === 'ArrowLeft') geh(cur - 1);
    else if (e.key === 'f') voll();
    else if (e.key === 'g') ueAuf();
    else if (e.key === 'Escape' && host.classList.contains('voll')) voll();
    else return;
    e.preventDefault(); e.stopPropagation();
  };
  addEventListener('keydown', tasten, true);
  host.addEventListener('pointerdown', () => alle.aktiv = host);

  function neu() { groesse(); zeichnen(cur, false); }
  let rt; const ro = new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(neu, 60); });
  ro.observe(host);

  alle.push(host);
  const m = location.hash.match(new RegExp('^#' + (alle.length > 1 ? slug + '-' : '(?:' + slug + '-)?') + 'folie-(\\d+)$'));
  groesse();
  const start = m ? Math.min(F.length, Math.max(1, +m[1])) - 1 : (opt.start || 0);
  geh(start, false, false).then(() => { if (m && !opt.vorschau) host.scrollIntoView({ block: 'center' }); });

  return {
    geh, schliessen() { ro.disconnect(); removeEventListener('keydown', tasten, true); ueberHost.remove(); const i = alle.indexOf(host); if (i >= 0) alle.splice(i, 1); sperren(false); }
  };
}

async function laden(slug) {
  const r = await fetch(BASIS + 'galerien/' + encodeURIComponent(slug) + '.json?t=' + Date.now());
  if (!r.ok) throw new Error('Galerie „' + slug + '“ nicht gefunden');
  return r.json();
}

function start() {
  document.querySelectorAll('[data-vogelgalerie]:not([data-vg-an])').forEach(async el => {
    el.setAttribute('data-vg-an', '');
    try { mount(el, await laden(el.dataset.vogelgalerie)); }
    catch (e) { el.textContent = e.message; el.style.cssText += ';color:#888;font:14px sans-serif;padding:20px 0;text-align:center'; }
  });
}

window.Vogelgalerie = { anordnen, teile, quellen, klein, mount, laden, BASIS };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
