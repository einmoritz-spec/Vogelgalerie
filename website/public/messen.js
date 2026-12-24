// Nachmessen: Linie auf dem Foto, daraus der Maßstab
let Mess = null;
// folge = { kopf, weiter }: eine Reihe von Fotos nacheinander, siehe luecken.js
function messen(id, danach, folge) {
  const f = FOTO[id], a = ART[f.art], M = $('mess'), tl = teileVon(a), start = kopie(messung(f)), eh = einheitVon(a), fk = FAKTOR[eh]; if (!tl.some(([k]) => k === start.teil)) Object.assign(start, { teil: tl[0][0], p: vorschlag(f, tl[0][0]) }); Mess = { f, a, m: kopie(start) }; M.hidden = false; document.documentElement.style.overflow = 'hidden';
  const bild = neu('div', 'mbild'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), foto = neu('img'), lupe = neu('div', 'lupe'), seiteR = neu('div', 'mseite'); foto.src = bildG(f); foto.draggable = false; bild.append(foto, svg, lupe); M.replaceChildren(bild, seiteR); lupe.hidden = true;
  let T = { s: 1, x: 0, y: 0 };
  const lege = () => { const W = bild.clientWidth, H = bild.clientHeight, [x, y, w, h] = f.tafel, r = .14 * Math.max(w, h); T.s = Math.min(W / (w + 2 * r), H / (h + 2 * r)); T.x = W / 2 - (x + w / 2) * T.s; T.y = H / 2 - (y + h / 2) * T.s; Object.assign(foto.style, { width: f.w * T.s + 'px', left: T.x + 'px', top: T.y + 'px' }); male(); };
  const male = () => {
    const p = Mess.m.p.map(([x, y]) => [x * T.s + T.x, y * T.s + T.y]), pts = p.map(q => q.join()).join(' '); svg.innerHTML = `<polyline points="${pts}" class="ml0"/><polyline points="${pts}" class="ml1"/>` + p.map((q, i) => `<g data-i="${i}"><circle cx="${q[0]}" cy="${q[1]}" r="24" class="mg"/><circle cx="${q[0]}" cy="${q[1]}" r="${i && i < p.length - 1 ? 6 : 9}" class="mp"/></g>`).join('');
    const [w, h] = mitMass(f, Mess.m); erg.replaceChildren(neu('b', '', zahlDe(w * fk) + ' × ' + zahlDe(h * fk) + ' ' + eh)); vor(w, h);
  };
  svg.onpointerdown = e => {
    const g = e.target.closest('g'); if (!g) return; e.preventDefault(); const i = +g.dataset.i, r = bild.getBoundingClientRect(), q = Mess.m.p[i], dx = e.clientX - r.left - q[0] * T.s - T.x, dy = e.clientY - r.top - q[1] * T.s - T.y; lupe.hidden = false; lupe.style.backgroundImage = `url(${bildG(f)})`; const Z = T.s * 2.6;
    const zug = v => { const x = klemm((v.clientX - r.left - dx - T.x) / T.s, 0, f.w), y = klemm((v.clientY - r.top - dy - T.y) / T.s, 0, f.h); Mess.m.p[i] = [Math.round(x * 10) / 10, Math.round(y * 10) / 10]; lupe.style.backgroundSize = f.w * Z + 'px'; lupe.style.backgroundPosition = `${65 - x * Z}px ${65 - y * Z}px`; lupe.classList.toggle('rechts', v.clientX - r.left < 190 && v.clientY - r.top < 190); male(); };
    zug(e); const ende = () => { removeEventListener('pointermove', zug); removeEventListener('pointerup', ende); removeEventListener('pointercancel', ende); lupe.hidden = true; }; addEventListener('pointermove', zug); addEventListener('pointerup', ende); addEventListener('pointercancel', ende);
  };
  // Hat die Automatik das Falsche ausgeschnitten: Vogel selbst einrahmen, dann wird er neu freigestellt
  const markieren = () => {
    const W = bild.clientWidth, H = bild.clientHeight, s = Math.min(W / f.w, H / f.h) * .94, x0 = (W - f.w * s) / 2, y0 = (H - f.h * s) / 2, k = neu('div', 'mkasten'), t = neu('div', 'mhinweis', 'Rahmen ziehen'); Mess.lege = null; Object.assign(foto.style, { width: f.w * s + 'px', left: x0 + 'px', top: y0 + 'px' }); svg.innerHTML = ''; k.hidden = true; bild.append(k, t); bild.classList.add('zeichnen');
    bild.onpointerdown = e => {
      e.preventDefault(); const r = bild.getBoundingClientRect(), P = v => [klemm((v.clientX - r.left - x0) / s, 0, f.w), klemm((v.clientY - r.top - y0) / s, 0, f.h)], a = P(e); let b = a; k.hidden = false; const mal = () => Object.assign(k.style, { left: x0 + Math.min(a[0], b[0]) * s + 'px', top: y0 + Math.min(a[1], b[1]) * s + 'px', width: Math.abs(a[0] - b[0]) * s + 'px', height: Math.abs(a[1] - b[1]) * s + 'px' }), zug = v => { b = P(v); mal(); }; mal();
      const ende = async () => { removeEventListener('pointermove', zug); removeEventListener('pointerup', ende); removeEventListener('pointercancel', ende); if (Math.abs(a[0] - b[0]) * s < 24 || Math.abs(a[1] - b[1]) * s < 24) { k.hidden = true; return; } bild.onpointerdown = null; t.textContent = 'Wird freigestellt …';
        try { const B = await vomServer(f), n = await freistellen({ ...f, rev: f.rev }, B, [Math.min(a[0], b[0]) / f.w, Math.min(a[1], b[1]) / f.h, Math.max(a[0], b[0]) / f.w, Math.max(a[1], b[1]) / f.h]); B.close(); if (!Mess || Mess.f.id !== f.id) return neuzeichnen(); if (!n) { melden('Dort wurde nichts gefunden.'); return markieren(); } messenZu(); neuzeichnen(); messen(id, danach, folge); } catch (x) { melden(x.message); if (Mess) { messenZu(); messen(id, danach, folge); } } };
      addEventListener('pointermove', zug); addEventListener('pointerup', ende); addEventListener('pointercancel', ende);
    };
  };
  // rechte Seite
  const kopf = neu('div', 'mkopf'), erg = neu('div', 'merg'), wv = neu('div', 'mvor'); kopf.append(neu('h2', '', a.name), ...(a.lat ? [neu('em', '', a.lat)] : []), artZeile(a, x => { messenZu(); if (!f.ok) Object.assign(FOTO[id], messFuer(f, x)); messen(id, danach, folge); }));
  const vor = (w, h) => { const MASSSTAB = Math.max(w, h) > 60 ? [50, '50 cm'] : Math.max(w, h) > 9 ? [10, '10 cm'] : Math.max(w, h) > 1.6 ? [1, '1 cm'] : [.1, '1 mm']; const B = wv.clientWidth - 30, H = wv.clientHeight - 52, s = Math.min(B / Math.max(w, MASSSTAB[0]), H / h), i = wv.querySelector('img') || neu('img'), l = wv.querySelector('i') || neu('i'), t = wv.querySelector('span') || neu('span'); t.textContent = MASSSTAB[1]; if (!i.src) i.src = bildT(f); i.style.cssText = `width:${w * s}px;height:${h * s}px;transform:${S.tafel.spiegel[f.id] ? 'scaleX(-1)' : 'none'}`; l.style.width = MASSSTAB[0] * s + 'px'; wv.append(i, l, t); };
  const wahlT = neu('div', 'chips'); const teile = () => wahlT.replaceChildren(...tl.map(([k, n]) => { const b = neu('button', 'chip' + (Mess.m.teil === k ? ' an' : ''), n); b.onclick = () => { if (Mess.m.teil === k) return; Mess.m = k === start.teil ? kopie(start) : { teil: k, p: vorschlag(f, k), fein: 0, k: k === 'eigen' ? 5 : Mess.m.teil === 'eigen' ? undefined : Mess.m.k }; teile(); regler(); male(); }; return b; }));
  const rg = neu('div', 'mreg'), regler = () => {
    const l = []; if (Mess.m.teil === 'eigen') { const [e, i] = zeileFeld('Länge der Linie (' + eh + ')', 'number', +((Mess.m.k || 5) * fk).toFixed(2)); i.min = 0; i.step = 'any'; i.inputMode = 'decimal'; i.oninput = () => { if (+i.value > 0) { Mess.m.k = +i.value / fk; male(); } }; l.push(e); }
    else { const [x, y] = spanneVon(a).map(v => v * fk), st = y - x > 20 ? 1 : y - x > 4 ? .5 : .1; l.push(schieber('Größe hier', +x.toFixed(1), +y.toFixed(1), st, (Mess.m.k ?? mitte(a)) * fk, v => { Mess.m.k = v / fk; male(); }, v => zahlDe(v) + ' ' + eh)); } l.push(schieber('Feinabgleich', -30, 30, 1, Mess.m.fein || 0, v => { Mess.m.fein = v; male(); }, v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' %')); rg.replaceChildren(...l);
  };
  const unten = neu('div', 'mfuss'), zur = neu('button', 'tk', 'Vorschlag'), neuA = neu('button', 'tk mneu', 'Selbst einrahmen'), ab = neu('button', 'tk', folge ? 'Überspringen' : 'Abbrechen'), ok = neu('button', 'tk ja', 'Übernehmen'); zur.onclick = () => { Mess.m = kopie(f.vor || f.mess); teile(); regler(); male(); }; ab.onclick = folge?.weiter || messenZu;
  ok.onclick = async () => { const m = Mess.m; messenZu(); try { await fotoSichern({ ...(FOTO[f.id] || f), mess: m, ok: 1 }); } catch (e) { melden(e.message); return; } if (danach) danach(); else neuzeichnen(); }; unten.append(zur, ab, ok);
  neuA.onclick = markieren; if (folge) { M.classList.add('folge'); seiteR.append(folge.kopf); } seiteR.append(kopf, wv, erg, wahlT, rg, neuA, unten); teile(); regler(); Mess.lege = lege; requestAnimationFrame(lege); ok.focus({ preventScroll: true });
}
const vorschlag = (f, k) => kopie(f.mess?.teil === k ? f.mess.p : f.vor?.teil === k ? f.vor.p : linieFuer(k, f.tafel, f.achse || (f.vor?.teil === 'koerper' ? f.vor.p : null)));
// Passende Messlinie, wenn das Foto eine andere Art bekommt
function messFuer(f, a) { const teil = teileVon(a)[0][0], m = { teil, p: vorschlag(f, teil).map(q => q.map(v => Math.round(v * 10) / 10)), fein: 0, ...(teil === 'eigen' ? { k: 5 } : {}) }; return { mess: m, vor: kopie(m), ok: 0, ...(f.vor?.teil === 'koerper' && !f.achse ? { achse: f.vor.p } : {}) }; }
function messenZu() { Mess = null; $('mess').hidden = true; $('mess').classList.remove('folge'); $('mess').replaceChildren(); document.documentElement.style.overflow = ''; }
