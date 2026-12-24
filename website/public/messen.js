// Nachmessen: Linie auf dem Foto, daraus der Maßstab
let Mess = null;
function messen(id, danach) {
  const f = FOTO[id], a = ART[f.art], M = $('mess'), start = kopie(messung(f)), sp = a.laenge[0] === a.laenge[1] ? [a.laenge[0] * .88, a.laenge[0] * 1.12].map(v => Math.round(v * 2) / 2) : a.laenge; Mess = { f, a, m: kopie(start) }; M.hidden = false; document.documentElement.style.overflow = 'hidden';
  const bild = neu('div', 'mbild'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), foto = neu('img'), lupe = neu('div', 'lupe'), seiteR = neu('div', 'mseite'); foto.src = bildG(f); foto.draggable = false; bild.append(foto, svg, lupe); M.replaceChildren(bild, seiteR); lupe.hidden = true;
  let T = { s: 1, x: 0, y: 0 };
  const lege = () => { const W = bild.clientWidth, H = bild.clientHeight, [x, y, w, h] = f.tafel, r = .14 * Math.max(w, h); T.s = Math.min(W / (w + 2 * r), H / (h + 2 * r)); T.x = W / 2 - (x + w / 2) * T.s; T.y = H / 2 - (y + h / 2) * T.s; Object.assign(foto.style, { width: f.w * T.s + 'px', left: T.x + 'px', top: T.y + 'px' }); male(); };
  const male = () => {
    const p = Mess.m.p.map(([x, y]) => [x * T.s + T.x, y * T.s + T.y]), pts = p.map(q => q.join()).join(' '); svg.innerHTML = `<polyline points="${pts}" class="ml0"/><polyline points="${pts}" class="ml1"/>` + p.map((q, i) => `<g data-i="${i}"><circle cx="${q[0]}" cy="${q[1]}" r="24" class="mg"/><circle cx="${q[0]}" cy="${q[1]}" r="${i && i < p.length - 1 ? 6 : 9}" class="mp"/></g>`).join('');
    const [w, h] = mitMass(f, Mess.m); erg.replaceChildren(neu('b', '', zahlDe(w) + ' × ' + zahlDe(h) + ' cm')); vor(w, h);
  };
  svg.onpointerdown = e => {
    const g = e.target.closest('g'); if (!g) return; e.preventDefault(); const i = +g.dataset.i, r = bild.getBoundingClientRect(), q = Mess.m.p[i], dx = e.clientX - r.left - q[0] * T.s - T.x, dy = e.clientY - r.top - q[1] * T.s - T.y; lupe.hidden = false; lupe.style.backgroundImage = `url(${bildG(f)})`; const Z = T.s * 2.6;
    const zug = v => { const x = klemm((v.clientX - r.left - dx - T.x) / T.s, 0, f.w), y = klemm((v.clientY - r.top - dy - T.y) / T.s, 0, f.h); Mess.m.p[i] = [Math.round(x * 10) / 10, Math.round(y * 10) / 10]; lupe.style.backgroundSize = f.w * Z + 'px'; lupe.style.backgroundPosition = `${65 - x * Z}px ${65 - y * Z}px`; lupe.classList.toggle('rechts', v.clientX - r.left < 190 && v.clientY - r.top < 190); male(); };
    zug(e); const ende = () => { removeEventListener('pointermove', zug); removeEventListener('pointerup', ende); removeEventListener('pointercancel', ende); lupe.hidden = true; }; addEventListener('pointermove', zug); addEventListener('pointerup', ende); addEventListener('pointercancel', ende);
  };
  // Hat die Automatik das Falsche ausgeschnitten: Vogel selbst einrahmen, dann wird er neu freigestellt
  const markieren = () => {
    const W = bild.clientWidth, H = bild.clientHeight, s = Math.min(W / f.w, H / f.h) * .94, x0 = (W - f.w * s) / 2, y0 = (H - f.h * s) / 2, k = neu('div', 'mkasten'), t = neu('div', 'mhinweis', 'Rahmen um den Vogel ziehen'); Mess.lege = null; Object.assign(foto.style, { width: f.w * s + 'px', left: x0 + 'px', top: y0 + 'px' }); svg.innerHTML = ''; k.hidden = true; bild.append(k, t); bild.classList.add('zeichnen');
    bild.onpointerdown = e => {
      e.preventDefault(); const r = bild.getBoundingClientRect(), P = v => [klemm((v.clientX - r.left - x0) / s, 0, f.w), klemm((v.clientY - r.top - y0) / s, 0, f.h)], a = P(e); let b = a; k.hidden = false; const mal = () => Object.assign(k.style, { left: x0 + Math.min(a[0], b[0]) * s + 'px', top: y0 + Math.min(a[1], b[1]) * s + 'px', width: Math.abs(a[0] - b[0]) * s + 'px', height: Math.abs(a[1] - b[1]) * s + 'px' }), zug = v => { b = P(v); mal(); }; mal();
      const ende = async () => { removeEventListener('pointermove', zug); removeEventListener('pointerup', ende); removeEventListener('pointercancel', ende); if (Math.abs(a[0] - b[0]) * s < 24 || Math.abs(a[1] - b[1]) * s < 24) { k.hidden = true; return; } bild.onpointerdown = null; t.textContent = 'Vogel wird freigestellt …';
        try { const B = await vomServer(f), n = await freistellen({ ...f, rev: f.rev }, B, [Math.min(a[0], b[0]) / f.w, Math.min(a[1], b[1]) / f.h, Math.max(a[0], b[0]) / f.w, Math.max(a[1], b[1]) / f.h]); B.close(); if (!Mess || Mess.f.id !== f.id) return neuzeichnen(); if (!n) { melden('Dort wurde kein Vogel gefunden.'); return markieren(); } messenZu(); neuzeichnen(); messen(id, danach); } catch (x) { melden(x.message); if (Mess) { messenZu(); messen(id, danach); } } };
      addEventListener('pointermove', zug); addEventListener('pointerup', ende); addEventListener('pointercancel', ende);
    };
  };
  // rechte Seite
  const kopf = neu('div', 'mkopf'), erg = neu('div', 'merg'), wv = neu('div', 'mvor'); kopf.append(neu('h2', '', a.name), neu('em', '', a.lat));
  const vor = (w, h) => { const B = wv.clientWidth - 30, H = wv.clientHeight - 52, s = Math.min(B / Math.max(w, 10), H / h), i = wv.querySelector('img') || neu('img'), l = wv.querySelector('i') || neu('i'), t = wv.querySelector('span') || neu('span', '', '10 cm'); if (!i.src) i.src = bildT(f); i.style.cssText = `width:${w * s}px;height:${h * s}px;transform:${S.tafel.spiegel[f.id] ? 'scaleX(-1)' : 'none'}`; l.style.width = 10 * s + 'px'; wv.append(i, l, t); };
  const wahlT = neu('div', 'chips'); const teile = () => wahlT.replaceChildren(...Object.entries(TEILE).filter(([k]) => a.teile || k === 'koerper').map(([k, n]) => { const b = neu('button', 'chip' + (Mess.m.teil === k ? ' an' : ''), n); b.onclick = () => { if (Mess.m.teil === k) return; Mess.m = k === start.teil ? kopie(start) : { teil: k, p: vorschlag(f, k), fein: 0, k: Mess.m.k }; teile(); regler(); male(); }; return b; }));
  const rg = neu('div', 'mreg'), regler = () => {
    const l = []; l.push(schieber('Größe dieses Vogels', sp[0], sp[1], .5, Mess.m.k ?? mitte(a), v => { Mess.m.k = v; male(); }, v => zahlDe(v) + ' cm')); l.push(schieber('Feinabgleich', -30, 30, 1, Mess.m.fein || 0, v => { Mess.m.fein = v; male(); }, v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' %')); rg.replaceChildren(...l);
  };
  const unten = neu('div', 'mfuss'), zur = neu('button', 'tk', 'Vorschlag'), neuA = neu('button', 'tk mneu', 'Vogel selbst einrahmen'), ab = neu('button', 'tk', 'Abbrechen'), ok = neu('button', 'tk ja', 'Übernehmen'); zur.onclick = () => { Mess.m = kopie(f.vor || f.mess); teile(); regler(); male(); }; ab.onclick = messenZu;
  ok.onclick = async () => { const m = Mess.m; messenZu(); try { await fotoSichern({ ...f, mess: m, ok: 1 }); } catch (e) { melden(e.message); return; } if (danach) danach(); else neuzeichnen(); }; unten.append(zur, ab, ok);
  neuA.onclick = markieren; seiteR.append(kopf, wv, erg, wahlT, rg, neuA, unten); teile(); regler(); Mess.lege = lege; requestAnimationFrame(lege); ok.focus({ preventScroll: true });
}
const vorschlag = (f, k) => { if (f.mess.teil === k) return kopie(f.mess.p); if (k === 'koerper' && f.vor) return kopie(f.vor.p); const [x, y, w, h] = f.tafel; return k === 'koerper' ? [0.1, .37, .63, .9].map(t => [x + w * t, y + h * (.25 + t * .5)]) : [[x + w * .35, y + h * .4], [x + w * .65, y + h * .6]]; };
function messenZu() { Mess = null; $('mess').hidden = true; $('mess').replaceChildren(); document.documentElement.style.overflow = ''; }
