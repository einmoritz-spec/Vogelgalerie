// Plakate: Vorlage wählen, Tiere aussuchen, zurechtrücken, als PDF speichern. Nur für den Besitzer.
let plakatAn = null, pgewaehlt = null, PZug = false, PStand = null;
const PVerlauf = [], PL = () => S.plakate.find(p => p.id === plakatAn);
const VNAME = { tafel: 'Echte Größe', raster: 'Raster', fotos: 'Fotos', titel: 'Titelbild' };
const PTEXT = { tafel: { name: 1, lat: 1, cm: 1, leiste: 1, ort: 0, rahmen: 1 }, raster: { name: 1, lat: 1, cm: 1, ort: 0 }, fotos: { name: 1, lat: 1, cm: 0, ort: 0 }, titel: { name: 1, lat: 1, cm: 1, leiste: 0, ort: 0 } }, PTNAME = { name: 'Name', lat: 'Lateinisch', cm: 'Größe', leiste: 'Maßstab', ort: 'Ort', rahmen: 'Rahmen' };
const PGRENZE = { tafel: 60, raster: 120, fotos: 20, titel: 8 }, PSORT = { tafel: 'gross', raster: 'gross', titel: 'klein' };
const brauchbar = v => f => v === 'fotos' || f.t && (v === 'raster' || f.ok);
const pNeu = () => ({ id: 'p' + Date.now().toString(36), vorlage: 'tafel', papier: 'A3', quer: false, rand: 0, titel: null, unter: null, aus: null, fotos: [], anord: {}, farbe: {}, text: {}, spalten: {}, sort: {}, schrift: 1, mass: 1, saat: 1, gross: [], spiegel: {}, vorn: [], hand: {}, schnitt: {}, titelbild: null, fest: {} });

// ---------- Welche Fotos drauf sind ----------
// Passt ein Foto nicht zur Vorlage (nicht freigestellt), springt das Tafelfoto derselben Art ein
function pFotos(p) { const ok = brauchbar(p.vorlage), aus = []; for (const id of p.fotos) { let f = FOTO[id]; if (!f) continue; if (!ok(f)) { const a = ART[f.art]; f = FOTO[a.foto] || (p.vorlage === 'raster' ? FOTOS.find(x => x.art === a.id && x.t) : null); } if (f && ok(f) && !aus.includes(f)) aus.push(f); } return aus; }
const PQUELLE = { alle: () => true, kat: (f, v) => !!KAT(v) && inKat(KAT(v), f), gruppe: (f, v) => ART[f.art].gruppe === v, ort: (f, v) => f.ort === v, jahr: (f, v) => String(f.jahr) === v };
function pAuswahl(vorlage, aus) {
  const da = FOTOS.filter(f => sichtbar(f) && ART[f.art].k === aus.k && (vorlage === 'fotos' || !ART[f.art].ohne) && PQUELLE[aus.art](f, aus.v)), ok = brauchbar(vorlage === 'raster' ? 'tafel' : vorlage), l = [], rang = new Map(GRUND.reihe.map((id, i) => [id, i])); da.sort((a, b) => rang.get(a.id) - rang.get(b.id));
  for (const id of new Set(da.map(f => f.art))) { const m = da.filter(f => f.art === id && ok(f)), f = vorlage === 'fotos' ? m[0] : m.find(f => f.id === ART[id].foto) || m.find(f => !f.ab) || m[0]; if (f) l.push(f.id); } return l;
}
const pQuellen = k => [...S.kat.map(c => ({ art: 'kat', v: c.id, name: c.name })), ...[...new Set(FOTOS.filter(f => ART[f.art].k === k).map(f => f.ort))].filter(Boolean).sort(nachName).map(v => ({ art: 'ort', v, name: v })), ...[...new Set(FOTOS.filter(f => ART[f.art].k === k).map(f => f.jahr))].filter(Boolean).sort().reverse().map(v => ({ art: 'jahr', v: String(v), name: String(v) }))];
function pAusName(p) { const a = p.aus; if (!a) return 'Eigene Auswahl'; return a.art === 'alle' ? 'Alle ' + KLASSEN[a.k] : a.art === 'kat' ? KAT(a.v)?.name || 'Eigene Auswahl' : a.v; }
const PWO = { w: 'am Wasser', r: 'in Schilf und Moor', f: 'auf Wiese und Feld', b: 'in Hecke und Gebüsch', d: 'im Wald', k: 'der Küste', g: 'im Gebirge', s: 'in Stadt und Garten' };
function pTitel(p) { const a = p.aus; if (!a) return KLASSEN[ART[FOTO[p.fotos.find(i => FOTO[i])]?.art]?.k] || ''; if (a.art === 'alle') return KLASSEN[a.k]; if (a.art !== 'kat') return a.v; const c = KAT(a.v); return !c ? KLASSEN[a.k] : RAUM.some(([i, n]) => i === c.id && n === c.name) ? KLASSEN[a.k] + ' ' + PWO[c.id] : c.name; }
function pUnter(p, l) {
  const n = {}, j = [...new Set(l.map(f => f.jahr).filter(Boolean))].sort(), T = p.titel ?? pTitel(p); for (const f of l) if (f.ort && !T.includes(f.ort)) n[f.ort] = (n[f.ort] || 0) + 1; const o = Object.entries(n).sort((a, b) => b[1] - a[1]).map(x => x[0]), jahr = T.includes(j[0]) && j.length === 1 ? '' : j.length > 1 ? j[0] + ' bis ' + j.at(-1) : j[0] || '';
  return [o.length > 3 ? '' : o.length > 1 ? o.slice(0, -1).join(', ') + ' und ' + o.at(-1) : o[0] || '', jahr].filter(Boolean).join(', ');
}

// ---------- Ändern, Rückgängig, Speichern ----------
function pAendern(f, { schritt = true, wart = 0 } = {}) { const p = PL(); if (schritt) pMerk(); f(p); p.zeit = Date.now(); Speicher.merken(); clearTimeout(pAendern.uhr); if (wart) pAendern.uhr = setTimeout(plakat, wart); else plakat(); }
function pMerk() { const p = PL(); if (!p) return; const { mini, ...r } = p; PVerlauf.push(JSON.stringify(r)); if (PVerlauf.length > 80) PVerlauf.shift(); }
function pZurueck() { const t = PVerlauf.pop(); if (!t) return; const p = JSON.parse(t), i = S.plakate.findIndex(x => x.id === p.id); if (i < 0) S.plakate.unshift(p); else S.plakate[i] = p; plakatAn = p.id; pgewaehlt = null; Speicher.merken(); plakat(true); }
function pAnlegen(vorlage = 'tafel') {
  const p = pNeu(); p.vorlage = vorlage; const k = tafelKlasse(), arten = l => new Set(l.map(i => FOTO[i].art)).size, gut = [{ art: 'alle', k }, ...S.kat.map(c => ({ art: 'kat', v: c.id, k }))].map(a => ({ a, n: arten(pAuswahl(vorlage, a)) })).filter(x => x.n).sort((x, y) => Math.abs(x.n - 24) - Math.abs(y.n - 24))[0];
  if (gut) pFuellen(p, gut.a); S.plakate.unshift(p); plakatAn = p.id; pgewaehlt = null; PVerlauf.length = 0; return p;
}
function pFuellen(p, a) { p.aus = a; p.fotos = pAuswahl(p.vorlage, a).slice(0, PGRENZE[p.vorlage]); p.eigen = 0; p.fest = {}; if (p.titelbild && !p.titelbild.eigen) p.titelbild = null; }
function pVorlage(v) { pgewaehlt = null; pAendern(p => { p.vorlage = v; if (!p.eigen && p.aus) { const t = p.titelbild; pFuellen(p, p.aus); p.titelbild = t; } }); }
// Titelbild: ein großes Querformat aus der Auswahl, auf dem das Tier ordentlich Platz einnimmt
function pTitelfoto(p, l) { const f = FOTO[p.titelbild?.id]; if (f) return f; const da = FOTOS.filter(f => l.some(x => x.art === f.art)), quer = papierQuer(p); return da.map(f => { const b = f.bx || [0, 0, f.w * .3, f.h * .3], a = b[2] * b[3] / f.w / f.h; return { f, k: Math.min(f.w, 3000) / 3000 + (f.w > f.h !== quer ? .6 : 0) + 1 - Math.abs(a - .24) * 2.2 }; }).sort((a, b) => b.k - a.k)[0]?.f; }
const papierQuer = p => papierMass(p)[0] > papierMass(p)[1];

function pBereit(p, vorlage = p.vorlage) {
  const [b, h] = papierMass(p), k = Math.min(b, h) / 297, q = { ...p, vorlage }, L = pFotos(vorlage === p.vorlage || p.eigen || !p.aus ? q : { ...q, fotos: pAuswahl(vorlage, p.aus).slice(0, PGRENZE[vorlage]) }), sort = p.sort[vorlage] || PSORT[vorlage] || 'eigen';
  const n = (x, y) => nachName(ART[x.art].name, ART[y.art].name), m = f => mitte(ART[f.art]), nach = { gross: (x, y) => m(y) - m(x) || n(x, y), klein: (x, y) => m(x) - m(y) || n(x, y), name: n, gruppe: (x, y) => nachGruppe(ART[x.art].gruppe, ART[y.art].gruppe) || m(y) - m(x) }[sort];
  return { ...q, b, h, k, W: b / k, H: h / k, BL: 3 / k, L, G: p.farbe[vorlage] || PGRUND[vorlage], anord: p.anord[vorlage], text: { ...PTEXT[vorlage], ...p.text[vorlage] }, T: p.titel ?? pTitel(p), U: p.unter ?? pUnter(p, L), sortiert: l => nach ? [...l].sort(nach) : l, titelfoto: vorlage === 'titel' ? pTitelfoto(p, L) : null };
}

// ---------- Anordnen läuft nebenher ----------
const pGelegt = new Map(), pSchlange = []; let pRechner = null, pLaeuft = null;
function pLegen(art, l, o) {
  const d = l.map(({ id, um, w, h, cm, spiegel, schild }) => ({ id, um, w, h, cm, spiegel, schild })), schl = JSON.stringify([art, o, d.map(v => [v.id, v.w.toFixed(1), v.spiegel, ...v.schild.map(Math.round)])]); if (pGelegt.has(schl)) return pGelegt.get(schl);
  if (!pRechner) { pRechner = new Worker('anordnen.js'); pRechner.onmessage = e => { if (pGelegt.size > 60) pGelegt.clear(); pGelegt.set(e.data.schl, e.data.P); pLaeuft = null; pWeiter(); if (seite === 'plakat' && !PZug) plakat(true); }; pRechner.onerror = () => { pLaeuft = null; pWeiter(); }; }
  if (pLaeuft !== schl && !pSchlange.some(x => x.schl === schl)) { pSchlange.push({ schl, art, l: d, o }); while (pSchlange.length > 2) pSchlange.shift(); pWeiter(); } return null;
}
function pWeiter() { if (pLaeuft || !pSchlange.length) return; const a = pSchlange.pop(); pLaeuft = a.schl; pRechner.postMessage(a); }

// ---------- Blatt zeichnen ----------
const SVG = 'http://www.w3.org/2000/svg', svgNeu = (t, a) => { const e = document.createElementNS(SVG, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
const pBilder = new Map(), pPapier = new Map(); let pGebaut = false;
// Kleine Fassungen für die Vorlagen-Vorschau; nebenbei kommt so die wahre Größe der Freisteller heraus
function pKlein(f, k) { const s = f.id + k; let e = pBilder.get(s); if (e) return e; e = { bild: null, w: 0 }; pBilder.set(s, e); const i = new Image(); i.onload = async () => { e.w = i.naturalWidth; try { const m = Math.min(1, 260 / Math.max(i.naturalWidth, i.naturalHeight)); e.bild = await createImageBitmap(i, { resizeWidth: Math.max(1, Math.round(i.naturalWidth * m)), resizeHeight: Math.max(1, Math.round(i.naturalHeight * m)), resizeQuality: 'medium' }); } catch { } pMinisBald(); }; i.onerror = () => { pBilder.delete(s); }; i.src = k === 't' ? bildT(f) : bildK(f); return e; }
function pPapierBild(q) { const s = Math.round(q.W) + 'x' + Math.round(q.H); if (!pPapier.has(s)) { pPapier.set(s, ''); Pdf.papier(q.W, q.H, 0, 1300 / Math.max(q.W, q.H)).then(c => c.toBlob(b => { pPapier.set(s, URL.createObjectURL(b)); c.width = 1; if (seite === 'plakat' && !PZug) plakat(true); }, 'image/jpeg', .9)); } return pPapier.get(s); }
function pText(o) { const z = Satz.setzen(o.t, o.f, o.sperr), x0 = o.x - z.b * o.s * o.al, e = svgNeu('text', { x: z.x.map(v => (x0 + v * o.s).toFixed(3)).join(' '), y: o.y.toFixed(3), 'font-size': o.s.toFixed(3), fill: o.c, 'font-family': `Blatt ${o.f}` }); e.textContent = z.l.join(''); if (o.i) e.dataset.i = o.i; e.dataset.r = o.r || ''; return e; }
function pSvg(B, q) {
  const svg = $('pblatt'), alt = new Map([...svg.querySelectorAll('image[data-s]')].map(e => [e.dataset.s, e])), l = [svgNeu('defs', {})], px = $('pseite').clientWidth * devicePixelRatio / q.W; svg.setAttribute('viewBox', `0 0 ${q.W} ${q.H}`);
  if (q.G === 'papier') { const u = pPapierBild(q); l.push(svgNeu('rect', { width: q.W, height: q.H, fill: '#e5d5b8' })); if (u) { const g = alt.get('G' + u) || svgNeu('image', { href: u, 'data-s': 'G' + u, preserveAspectRatio: 'none' }); g.setAttribute('width', q.W); g.setAttribute('height', q.H); l.push(g); } } else l.push(svgNeu('rect', { width: q.W, height: q.H, fill: q.G }));
  let nr = 0; for (const o of B.aus) {
    if (o.a === 're') { const e = svgNeu('rect', { x: o.x, y: o.y, width: o.w, height: o.h, ...(o.l ? { fill: 'none', stroke: o.c, 'stroke-width': o.l } : { fill: o.c }) }); if (o.i) { e.dataset.i = o.i; e.dataset.r = o.r; } l.push(e); }
    else if (o.a === 'text') l.push(pText(o));
    else {
      const f = FOTO[o.f || o.i], href = o.k === 't' ? bildT(f) : o.bw * px <= 900 ? bildK(f) : f.m && o.bw * px <= 1700 ? `/bild/${f.id}/${f.m}` : bildG(f), s = o.r + href, e = alt.get(s) || svgNeu('image', { href, 'data-s': s, preserveAspectRatio: 'none' }); alt.delete(s); e.style.transform = '';
      for (const [k, v] of Object.entries({ x: o.bx, y: o.by, width: o.bw, height: o.bh })) e.setAttribute(k, v.toFixed(3)); e.setAttribute('transform', o.sp ? `translate(${(2 * o.x + o.w).toFixed(3)} 0) scale(-1 1)` : ''); e.setAttribute('class', o.mal ? 'mal' : ''); e.dataset.i = o.i; e.dataset.r = o.r;
      if (o.k === 't') { l.push(e); continue; } const id = 'c' + nr++, cp = svgNeu('clipPath', { id }), g = svgNeu('g', { 'clip-path': `url(#${id})` }); cp.append(svgNeu('rect', { x: o.x, y: o.y, width: o.w, height: o.h })); l[0].append(cp); g.dataset.i = o.i; g.dataset.r = o.r; g.append(e);
      if (o.dunkel) { const d = o.dunkel, v = svgNeu('linearGradient', { id: 'v' + id, x1: 0, x2: 0, ...(d.von === 'unten' ? { y1: 0, y2: 1 } : { y1: 1, y2: 0 }) }); v.append(svgNeu('stop', { offset: 0, 'stop-color': `rgb(${d.c})`, 'stop-opacity': 0 }), svgNeu('stop', { offset: 1, 'stop-color': `rgb(${d.c})`, 'stop-opacity': d.a })); l[0].append(v); g.append(svgNeu('rect', { x: o.x, y: d.von === 'unten' ? o.y + o.h - d.h : o.y, width: o.w, height: d.h, fill: `url(#v${id})` })); } l.push(g);
    }
  }
  svg.replaceChildren(...l);
}
// Dasselbe Blatt klein auf eine Leinwand, für Vorlagen und „Meine Plakate“
function pMini(c, B, q, b) {
  const d = 2, s = b * d / q.W; c.width = b * d; c.height = Math.round(q.H * s); const g = c.getContext('2d'); g.scale(s, s); g.fillStyle = q.G === 'papier' ? '#e5d5b8' : q.G; g.fillRect(0, 0, q.W, q.H); g.imageSmoothingQuality = 'high';
  for (const o of B.aus) { if (o.a === 're') { g[o.l ? 'strokeStyle' : 'fillStyle'] = o.c; g.lineWidth = Math.max(o.l || 0, .8 / s); o.l ? g.strokeRect(o.x, o.y, o.w, o.h) : g.fillRect(o.x, o.y, o.w, o.h); } else if (o.a === 'text') { if (o.s * s < 3) continue; g.fillStyle = o.c; g.font = `${o.s}px "Blatt ${o.f}"`; g.fillText(Satz.sauber(o.t, Satz.F[o.f]).join(''), o.x - Satz.breite(o.t, o.f, o.s, o.sperr) * o.al, o.y); } else { const e = pKlein(FOTO[o.f || o.i], o.k === 't' ? 't' : 'k').bild; if (!e) continue; g.save(); g.beginPath(); g.rect(o.x, o.y, o.w, o.h); g.clip(); if (o.mal) g.globalCompositeOperation = 'multiply'; if (o.sp) { g.translate(2 * o.x + o.w, 0); g.scale(-1, 1); } g.drawImage(e, o.bx, o.by, o.bw, o.bh); if (o.dunkel) { g.fillStyle = `rgba(${o.dunkel.c},.18)`; g.fillRect(o.x, o.y, o.w, o.h); } g.restore(); } }
}
let pMiniUhr = 0; const pMinisBald = () => { clearTimeout(pMiniUhr); pMiniUhr = setTimeout(pMinis, 260); };
function pMinis() {
  const p = PL(); if (seite !== 'plakat' || !p || !Satz.F || PZug) return; pSchaerfe();
  for (const v of Object.keys(VNAME)) { const c = document.querySelector(`#pvor [data-v=${v}] canvas`); if (!c) return; const q = pBereit(p, v), B = Vorlagen[v](q, q.W, q.H, pLegen); if (!B) continue; pMini(c, B, q, 84); if (v === p.vorlage && B.aus.every(o => o.a !== 'bild' || pKlein(FOTO[o.f || o.i], o.k === 't' ? 't' : 'k').bild)) { const n = c.toDataURL('image/webp', .72); if (n.length < 24000 && n !== p.mini) { p.mini = n; Speicher.merken(); } } }
}

// ---------- Schärfe im Druck ----------
function pDpi(o, q) { const f = FOTO[o.f || o.i], w = o.k === 't' ? pKlein(f, 't').w || f.tafel[2] : f.w; return w / (o.bw * q.k) * 25.4; }
function pSchaerfe() {
  const d = $('pscharf'); if (!d || !PStand) return; const { B, q } = PStand, l = B.aus.filter(o => o.a === 'bild').map(o => ({ o, d: pDpi(o, q) })).sort((a, b) => a.d - b.d); if (!l.length) return d.replaceChildren(); const m = l[l.length >> 1].d, soll = Math.min(q.b, q.h) > 400 ? 110 : 150, weich = l.filter(x => x.d < soll);
  d.className = m >= 170 ? 'gut' : m >= soll ? 'mittel' : 'schlecht'; d.replaceChildren(neu('b', '', 'Schärfe ' + (m >= 240 ? 'sehr gut' : m >= 170 ? 'gut' : m >= soll ? 'ausreichend' : 'zu gering')), neu('span', '', m > 600 ? 'über 600 dpi' : (l.length === 1 ? '' : 'im Mittel ') + Math.round(m) + ' dpi'));
  if (weich.length && l.length > 1) { const b = neu('button', '', weich.length === 1 ? '1 Bild weich' : weich.length + ' Bilder weich'); b.onclick = () => { const i = weich.findIndex(x => x.o.i === pgewaehlt); pgewaehlt = weich[(i + 1) % weich.length].o.i; plakat(true); }; d.lastChild.replaceWith(b); }
}

// ---------- Alles zusammen ----------
function plakat(ruhig) {
  if (!besitzer()) return geh('bilder'); if (!Satz.F) { $('plakat').classList.add('laedt'); Satz.laden().then(() => plakat()).catch(() => melden('Die Schriften laden nicht.')); return; } $('plakat').classList.remove('laedt');
  if (!PL()) { plakatAn = [...S.plakate].sort((a, b) => (b.zeit || 0) - (a.zeit || 0))[0]?.id; if (!PL()) pAnlegen(); } if (!pGebaut) pSeite();
  const p = PL(), q = pBereit(p), B = Vorlagen[p.vorlage](q, q.W, q.H, pLegen), s = $('pseite'); s.style.setProperty('--r', q.W / q.H); $('pbuehne').classList.toggle('rechnet', !B); pKnoepfe(q); if (!B) { if (PStand && (PStand.q.id !== p.id || PStand.q.vorlage !== p.vorlage || PStand.q.W !== q.W)) { $('pblatt').replaceChildren(svgNeu('rect', { width: q.W, height: q.H, fill: q.G === 'papier' ? '#e5d5b8' : q.G })); $('pblatt').setAttribute('viewBox', `0 0 ${q.W} ${q.H}`); PStand = null; } return pLeisteUnten(); }
  PStand = { B, q }; if (pgewaehlt && !B.felder[pgewaehlt]) pgewaehlt = null; pSvg(B, q); pRahmen(); pLeisteUnten(); pMinisBald();
}
function pRahmen() {
  const d = $('prahmen'), F = PStand?.B.felder[pgewaehlt]; d.hidden = !F; if (!F) return; const { W, H, vorlage, gleich } = PStand.q, [x, y, w, h] = F; $('pwerk').classList.toggle('oben', y + h > H * .8 && y > H * .2); Object.assign(d.style, { left: x / W * 100 + '%', top: y / H * 100 + '%', width: w / W * 100 + '%', height: h / H * 100 + '%' }); d.classList.toggle('ecken', vorlage === 'raster' && !gleich); d.classList.toggle('hell', !pfarben(PStand.q.G).hell || vorlage === 'fotos' || pgewaehlt === 'titelbild');
}

// ---------- Bedienfelder ----------
function pSeite() {
  pGebaut = true; const T = (n, ...e) => { const d = neu('section'); d.append(neu('h3', '', n), ...e); return d; }, box = id => { const d = neu('div'); d.id = id; return d; };
  const vor = box('pvor'); vor.append(...Object.entries(VNAME).map(([v, n]) => { const b = neu('button'); b.dataset.v = v; b.append(neu('canvas'), neu('span', '', n)); b.onclick = () => PL().vorlage !== v && pVorlage(v); return b; }));
  const ein = (id, name) => { const l = neu('label', 'fe'), i = neu('input'); i.id = id; i.maxLength = 90; i.setAttribute('aria-label', name); i.placeholder = name; let erst = true; i.onfocus = () => { erst = true; }; i.oninput = () => { pAendern(p => { p[id === 'ptitel' ? 'titel' : 'unter'] = i.value; }, { schritt: erst }); erst = false; }; i.onkeydown = e => { if (e.key === 'Enter') i.blur(); }; l.append(i); return l; };
  $('pfelder').replaceChildren(T('Vorlage', vor), T('Papier', box('ppapier')), T('Überschrift', ein('ptitel', 'Überschrift'), ein('punter', 'Unterzeile')), T('Auswahl', box('pwahl')), T('Anordnung', box('panord')), T('Hintergrund', box('pfarbe')), T('Beschriftung', box('ptext')));
  const sp = neu('button', 'tk ja', 'PDF speichern'); sp.id = 'ppdf'; sp.onclick = pPdf; $('pfuss').replaceChildren(box('pscharf'), sp);
}
const pSchieb = (name, a, b, st, w, tu, z) => { const l = schieber(name, a, b, st, w, v => pAendern(p => tu(p, v), { schritt: false, wart: 60 }), z); l.querySelector('input').addEventListener('pointerdown', pMerk); l.querySelector('input').addEventListener('keydown', e => e.key.startsWith('Arrow') && !e.repeat && pMerk()); return l; };
function pKnoepfe(q) {
  const p = PL(), v = p.vorlage, aktiv = document.activeElement, zieht = aktiv?.type === 'range' && $('pfelder').contains(aktiv); for (const b of $('pvor').children) b.setAttribute('aria-pressed', b.dataset.v === v);
  const pname = Array.isArray(p.papier) ? p.papier.map(x => zahlDe(x / 10)).join(' × ') : p.papier, uebl = ['A4', 'A3', 'A2'], r = wahlreihe([...uebl.map(x => [x, x]), ['mehr', uebl.includes(p.papier) ? 'Mehr' : pname]], uebl.includes(p.papier) ? p.papier : 'mehr', k => k === 'mehr' ? auf('p-papier', r.lastChild) : pAendern(p => { p.papier = k; }));
  $('ppapier').replaceChildren(r, wahlreihe([[false, 'Hoch'], [true, 'Quer']], !!p.quer, k => pAendern(p => { p.quer = k; })));
  for (const [id, t] of [['ptitel', q.T], ['punter', q.U]]) if (aktiv !== $(id)) $(id).value = t;
  const n = new Set(q.L.map(f => f.art)).size, w = neu('button', 'pwahl'); w.id = 'k-wahl'; w.append(neu('span', '', pAusName(p) + (p.eigen && p.aus ? ', angepasst' : '')), neu('span', 'z', v === 'fotos' ? q.L.length + (q.L.length === 1 ? ' Bild' : ' Bilder') : n + (n === 1 ? ' Art' : ' Arten'))); w.setAttribute('aria-expanded', offen === 'p-wahl'); w.onclick = () => auf('p-wahl', w); $('pwahl').replaceChildren(w);
  if (!zieht) {
    const a = [], an = p.anord[v] || { tafel: 'verteilt', fotos: 'mosaik' }[v], setz = k => pAendern(p => { p.anord[v] = k; }), sortw = () => wahlreihe([[PSORT[v], 'Größe'], ['name', 'Name'], ['gruppe', 'Gruppe']], p.sort[v] || PSORT[v], k => pAendern(p => { p.sort[v] = k; })), spalten = max => pSchieb('Spalten', 0, max, 1, p.spalten[v] || 0, (p, w) => { p.spalten[v] = w; }, w => w || 'Auto'), knopf = (bild, t, tu) => { const b = neu('button', 'tk kl'); b.innerHTML = bild; b.append(neu('span', '', t)); b.onclick = tu; return b; };
    if (v === 'tafel') { a.push(wahlreihe([['verteilt', 'Verteilt'], ['reihe', 'Reihen'], ['raster', 'Raster']], an, setz)); if (an === 'raster') a.push(spalten(Math.min(12, Math.max(2, q.L.length)))); a.push(pSchieb('Größe aller Tiere', 60, 140, 1, Math.round(p.mass * 100), (p, w) => { p.mass = w / 100; }, w => w + ' %')); if (p.fest.tafel) a.push(knopf(I.neu, 'Neu anordnen', () => pAendern(p => { delete p.fest.tafel; }))); }
    if (v === 'raster') a.push(sortw(), spalten(Math.min(12, Math.max(2, q.L.length))), schalter('Gleicher Maßstab', !!p.gleich, () => pAendern(p => { p.gleich = !p.gleich; })));
    if (v === 'fotos') { a.push(wahlreihe([['mosaik', 'Mosaik'], ['gleich', 'Gleich'], ['ganz', 'Ganz']], an, setz)); if (an !== 'mosaik') a.push(spalten(Math.min(8, Math.max(2, q.L.length)))); a.push(pSchieb('Abstand', 0, 12, .4, p.abstand ?? 3.2, (p, w) => { p.abstand = w; }, w => zahlDe(w) + ' mm')); if (an === 'mosaik') a.push(knopf(I.neu, 'Neu mischen', () => pAendern(p => { p.saat++; delete p.fest.fotos; }))); }
    if (v === 'titel') a.push(sortw(), pSchieb('Höhe des Titelbilds', 30, 75, 1, Math.round((p.bildhoehe || .53) * 100), (p, w) => { p.bildhoehe = w / 100; }, w => w + ' %')); $('panord').replaceChildren(...a);
    $('ptext').replaceChildren((() => { const c = neu('div', 'chips'); for (const k in PTEXT[v]) { const ist = !!q.text[k], b = neu('button', 'chip' + (ist ? ' an' : ''), PTNAME[k]); b.setAttribute('aria-pressed', ist); b.onclick = () => pAendern(p => { (p.text[v] ||= {})[k] = ist ? 0 : 1; }); c.append(b); } return c; })(), pSchieb('Schriftgröße', 60, 160, 5, Math.round(p.schrift * 100), (p, w) => { p.schrift = w / 100; }, w => w + ' %'));
  }
  const farben = ['papier', '#f3f1ec', '#edeee9', '#dfe6e8', '#e4e8dc', '#161615'], eigen = !farben.includes(q.G), wahlf = neu('label', 'feigen'), i = neu('input'); i.type = 'color'; i.value = q.G === 'papier' ? '#e5d5b8' : q.G; i.setAttribute('aria-label', 'Eigene Farbe'); let erst = true; i.oninput = () => { pAendern(p => { p.farbe[v] = i.value; }, { schritt: erst, wart: 40 }); erst = false; }; wahlf.append(i); if (eigen) { wahlf.style.background = q.G; wahlf.classList.add('an'); }
  if (aktiv?.type !== 'color') $('pfarbe').replaceChildren(...farben.map(f => { const b = neu('button', f === 'papier' ? 'papier' : ''); if (f !== 'papier') b.style.background = f; b.setAttribute('aria-pressed', q.G === f); b.setAttribute('aria-label', { papier: 'Altes Papier', '#f3f1ec': 'Warmweiß', '#edeee9': 'Hellgrau', '#dfe6e8': 'Hellblau', '#e4e8dc': 'Hellgrün', '#161615': 'Dunkel' }[f]); b.onclick = () => pAendern(p => { p.farbe[v] = f; }); return b; }), wahlf);
  leiste();
}
// Werkzeuge für das angetippte Tier oder Foto
function pLeisteUnten() {
  const d = $('pwerk'), p = PL(), id = pgewaehlt, B = PStand?.B; d.hidden = !id || !B; if (d.hidden) return; if (d.contains(document.activeElement) && document.activeElement.type === 'range') return; const tk = (bild, name, tu, an) => { const b = neu('button', 'tk' + (an ? ' an' : '')); b.innerHTML = bild; b.append(neu('span', '', name)); b.onclick = tu; return b; }, z = neu('div', 'dz tun'), teile = [];
  const o = B.aus.find(o => o.a === 'bild' && o.i === id), zoom = (nimm, setz) => { const s = pSchieb('Zoom', 100, 400, 1, o ? klemm(Math.round(o.s / o.s0 * 100), 100, 400) : 100, (p, w) => { const n = PStand.B.aus.find(x => x.a === 'bild' && x.i === id); setz(p, { x: (n.x + n.w / 2 - n.bx) / n.s, y: (n.y + n.h / 2 - n.by) / n.s, z: w / 100 }); }); s.classList.add('pzoom'); return s; };
  if (id === 'titelbild') { z.append(tk(I.voegel, 'Anderes Bild', () => auf('p-titelbild', $('k-wahl')))); teile.push(...(o ? [zoom(null, (p, c) => { p.titelbild = { id: FOTO[o.f].id, eigen: p.titelbild?.eigen, schnitt: c }; })] : []), z); return d.replaceChildren(...teile); }
  const f = FOTO[id], a = ART[f.art], v = p.vorlage, entf = tk(I.weg, 'Entfernen', () => pWeg(id)); if (v === 'fotos') { teile.push(zoom(null, (p, c) => { p.schnitt[id] = c; })); if (!p.anord.fotos || p.anord.fotos === 'mosaik') z.append(tk(I.ganz, 'Größer', () => pAendern(p => { p.gross = p.gross.includes(id) ? p.gross.filter(x => x !== id) : [...p.gross, id]; delete p.fest.fotos; }), p.gross.includes(id))); z.append(entf); }
  else { z.append(tk(I.spiegel, 'Spiegeln', () => pAendern(p => { p.spiegel[id] = !p.spiegel[id]; }), p.spiegel[id])); if (v === 'tafel') z.append(tk(I.vorn, 'Nach vorn', () => pAendern(p => { p.vorn = [...p.vorn.filter(x => x !== id), id]; }))); z.append(entf); }
  const fs = FOTOS.filter(x => x.art === a.id && (v === 'fotos' || brauchbar(v)(x))); if (fs.length > 1) teile.unshift(streifen('', fs.map(x => ({ bild: v === 'fotos' ? bildK(x) : bildT(x), papier: v !== 'fotos', an: x.id === id, tu: () => pTausch(id, x.id) })))); teile.push(z); const alt = d.querySelector('.streif')?.scrollLeft || 0; d.replaceChildren(...teile); const s = d.querySelector('.streif'); if (s) { s.scrollLeft = alt; const m = s.querySelector('.an'); if (m && (m.offsetLeft < s.scrollLeft || m.offsetLeft + m.offsetWidth > s.scrollLeft + s.clientWidth)) s.scrollLeft = m.offsetLeft - s.clientWidth / 2 + 46; }
}
const pFest = p => { p.fotos = pFotos(p).map(f => f.id); p.eigen = 1; };
function pWeg(id) { pgewaehlt = null; pAendern(p => { pFest(p); p.fotos = p.fotos.filter(x => x !== id); for (const t of ['tafel', 'fotos']) if (p.fest[t]) delete p.fest[t][t === 'tafel' ? 'P' : 'v'][t === 'tafel' ? 'v' : id]?.[id]; }); }
function pTausch(alt, neu2) { if (alt === neu2) return; pgewaehlt = neu2; pAendern(p => { pFest(p); p.fotos = p.fotos.includes(neu2) ? p.fotos.filter(x => x !== alt) : p.fotos.map(x => x === alt ? neu2 : x); const P = p.fest.tafel?.P; if (P?.v[alt]) { P.v[neu2] = [P.v[alt][0], P.v[alt][1], 0, null, '']; delete P.v[alt]; } const F = p.fest.fotos?.v; if (F?.[alt]) { F[neu2] = F[alt]; delete F[alt]; } if (p.gross.includes(alt)) p.gross = p.gross.map(x => x === alt ? neu2 : x); }); }

// ---------- Ziehen auf dem Blatt ----------
// Welches Tier liegt unter dem Finger? Es zählt der Umriss, nicht das Rechteck drumherum
function pTreffer(e) {
  const l = document.elementsFromPoint(e.clientX, e.clientY).filter(x => x.dataset?.i && $('pblatt').contains(x)); if (l.length < 2 || l[0].tagName === 'text') return l[0]; let nah = null;
  for (const x of l) { const f = FOTO[x.dataset.i]; if (x.dataset.r !== 'vogel' || !f?.um) return x; const r = x.getBoundingClientRect(), [b, hex] = f.um.split(' '), w = +b, h = Math.floor(hex.length * 4 / w), sp = PL().spiegel[f.id]; let u = (e.clientX - r.x) / r.width; if (sp) u = 1 - u; const cx = Math.floor(u * w), cy = Math.floor((e.clientY - r.y) / r.height * h); let d = 99; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const X = cx + i, Y = cy + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const n = Y * w + X; if (parseInt(hex[n >> 2], 16) >> (3 - (n & 3)) & 1) d = Math.min(d, i * i + j * j); } d *= (r.width / w) ** 2; if (d === 0) return x; if (!nah || d < nah.d) nah = { d, x }; }
  return nah?.x;
}
function pZiehen(e) {
  if (e.button || !PStand) return; const ecke = e.target.closest('#prahmen i'), t = ecke ? null : pTreffer(e), { B, q } = PStand, id = t?.dataset.i; if (!id && !ecke) { if (pgewaehlt) { pgewaehlt = null; pRahmen(); pLeisteUnten(); } return; }
  const wer = ecke ? pgewaehlt : id, rolle = ecke ? 'ecke' : t.dataset.r, p = PL(), v = p.vorlage, mm = q.W / $('pseite').clientWidth, F0 = B.felder[wer], war = pgewaehlt === wer; if (!F0) return;
  // Mit dem Finger wird erst nach dem Antippen gezogen, sonst ließe sich die Seite nicht mehr rollen
  if (e.pointerType === 'touch' && !war) { const los = m => { removeEventListener('pointerup', los); removeEventListener('pointercancel', los); if (m.type === 'pointerup' && Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 10) { pgewaehlt = wer; pRahmen(); pLeisteUnten(); } }; addEventListener('pointerup', los); addEventListener('pointercancel', los); return; } e.preventDefault(); let weit = false, dx = 0, dy = 0, ziel = null; const svg = $('pblatt'), teile = r => [...svg.querySelectorAll(`[data-i="${wer}"]`)].filter(x => !r || r.includes(x.dataset.r));
  if (!war) { pgewaehlt = wer; pRahmen(); pLeisteUnten(); } const o = B.aus.find(o => o.a === 'bild' && o.i === wer), foto = rolle === 'foto' || rolle === 'titelbild' || v === 'fotos';
  const unter = (x, y) => B.zellen?.find(z => z.i !== wer && x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h)?.i || null, maus = m => { const r = $('pseite').getBoundingClientRect(); return [(m.clientX - r.left) * mm, (m.clientY - r.top) * mm]; };
  const zug = m => {
    dx = (m.clientX - e.clientX) * mm; dy = (m.clientY - e.clientY) * mm; if (!weit && Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 4) return; if (!weit) { weit = true; PZug = true; document.body.classList.add('zug'); }
    if (ecke) { const cx = F0[0] + F0[2] / 2, un = F0[1] + F0[3], [mx, my] = maus(m), z = klemm(Math.max(Math.abs(mx - cx) / (F0[2] / 2), Math.abs(un - my) / F0[3] * (ecke.dataset.e < 2 ? 1 : 0)), .2, 4); ziel = z; for (const n of teile(['vogel'])) n.style.transform = `translate(${cx}px,${un}px) scale(${z}) translate(${-cx}px,${-un}px)`; Object.assign($('prahmen').style, { left: (cx - F0[2] / 2 * z) / q.W * 100 + '%', top: (un - F0[3] * z) / q.H * 100 + '%', width: F0[2] * z / q.W * 100 + '%', height: F0[3] * z / q.H * 100 + '%' }); return; }
    const [mx, my] = maus(m); ziel = v === 'tafel' ? null : unter(mx, my); $('pziel').hidden = !ziel; if (ziel) { const z = B.zellen.find(z => z.i === ziel); Object.assign($('pziel').style, { left: z.x / q.W * 100 + '%', top: z.y / q.H * 100 + '%', width: z.w / q.W * 100 + '%', height: z.h / q.H * 100 + '%' }); }
    if (foto) { const im = teile(['foto', 'titelbild']).find(x => x.tagName === 'image'); if (im && !ziel) { im.setAttribute('x', klemm(o.bx + dx, o.x + o.w - o.bw, o.x)); im.setAttribute('y', klemm(o.by + dy, o.y + o.h - o.bh, o.y)); } return; }
    for (const n of teile(rolle === 'schild' ? ['schild'] : v === 'tafel' ? null : ['vogel'])) n.style.transform = `translate(${dx}px,${dy}px)`; if (rolle !== 'schild') Object.assign($('prahmen').style, { left: (F0[0] + dx) / q.W * 100 + '%', top: (F0[1] + dy) / q.H * 100 + '%' });
  };
  const ende = m => {
    removeEventListener('pointermove', zug); removeEventListener('pointerup', ende); removeEventListener('pointercancel', ende); PZug = false; document.body.classList.remove('zug'); $('pziel').hidden = true; if (!weit) return; if (m.type === 'pointercancel') return plakat(true);
    pAendern(p => {
      if (ecke) { const h = p.hand[wer] ||= {}; h.z = klemm((h.z || 1) * ziel, .2, 4); return; }
      if (v === 'tafel') { const f = p.fest.tafel = { schl: B.schl, P: kopie(B.P) }, n = f.P.v[wer], z = p.mass || 1; n[3] ??= mitMass(FOTO[wer])[1] / 2 + f.P.f * .3; if (rolle === 'schild') { n[2] += dx / B.m / z; n[3] += dy / B.m / z; } else { n[0] += dx / B.m; n[1] += dy / B.m; } return; }
      if (ziel) {
        if (v === 'fotos') { const Z = Object.fromEntries(B.zellen.map(z => [z.i, z.f])); [Z[wer], Z[ziel]] = [Z[ziel], Z[wer]]; if (!p.anord.fotos || p.anord.fotos === 'mosaik') p.fest.fotos = { schl: B.schl, v: Z }; pFest(p); const i = p.fotos.indexOf(wer), j = p.fotos.indexOf(ziel); [p.fotos[i], p.fotos[j]] = [p.fotos[j], p.fotos[i]]; delete p.schnitt[wer]; delete p.schnitt[ziel]; return; }
        const l = q.sortiert(q.L).map(f => f.id), i = l.indexOf(wer), j = l.indexOf(ziel); [l[i], l[j]] = [l[j], l[i]]; p.fotos = l; p.eigen = 1; p.sort[v] = 'eigen'; return;
      }
      if (foto) { if (!o) return; const c = { x: (o.x + o.w / 2 - klemm(o.bx + dx, o.x + o.w - o.bw, o.x)) / o.s, y: (o.y + o.h / 2 - klemm(o.by + dy, o.y + o.h - o.bh, o.y)) / o.s, z: o.s / o.s0 }; if (wer === 'titelbild') p.titelbild = { id: FOTO[o.f].id, eigen: p.titelbild?.eigen, schnitt: c }; else p.schnitt[wer] = c; return; }
      if (v === 'raster') { const h = p.hand[wer] ||= {}; h.x = (h.x || 0) + dx; h.y = (h.y || 0) + dy; }
    });
  };
  addEventListener('pointermove', zug); addEventListener('pointerup', ende); addEventListener('pointercancel', ende);
}
$('pseite').addEventListener('pointerdown', pZiehen); $('pbuehne').addEventListener('pointerdown', e => { if (e.target === $('pbuehne') && pgewaehlt) { pgewaehlt = null; pRahmen(); pLeisteUnten(); } }); $('pseite').addEventListener('touchmove', e => { if (PZug || pgewaehlt && e.target.closest(`[data-i="${pgewaehlt}"]`)) e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => {
  if (seite !== 'plakat' || $('fenster') || hochAn || !$('schau').hidden) return; const tippt = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && document.activeElement.type !== 'range';
  if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !tippt) { e.preventDefault(); return pZurueck(); } if (e.key === 'Escape' && !offen && pgewaehlt) { pgewaehlt = null; pRahmen(); return pLeisteUnten(); } if (tippt || !pgewaehlt || pgewaehlt === 'titelbild' || !PStand) return;
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); return pWeg(pgewaehlt); } const r = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], v = PL().vorlage; if (!r || document.activeElement?.type === 'range' || v !== 'tafel' && v !== 'raster') return; e.preventDefault(); const st = e.shiftKey ? 5 : 1, { B } = PStand;
  pAendern(p => { if (v === 'tafel') { const f = p.fest.tafel = { schl: B.schl, P: kopie(B.P) }, n = f.P.v[pgewaehlt]; n[0] += r[0] * st / B.m; n[1] += r[1] * st / B.m; } else { const h = p.hand[pgewaehlt] ||= {}; h.x = (h.x || 0) + r[0] * st; h.y = (h.y || 0) + r[1] * st; } });
});

// ---------- Leiste oben und Auswahlfelder ----------
function pLeiste() {
  const sym = (id, bild, name, tu, aus) => { const b = neu('button', 'sym'); b.id = id; b.innerHTML = bild; b.title = name; b.setAttribute('aria-label', name); b.disabled = !!aus; b.onclick = () => tu(b); return b; }, m = neu('button', 'knopf'); m.id = 'k-meine'; { const s = neu('span', '', 'Meine'); s.append(neu('span', 'lang', ' Plakate')); m.append(s); } m.insertAdjacentHTML('beforeend', I.unten); m.setAttribute('aria-expanded', offen === 'p-meine'); m.onclick = () => auf('p-meine', m);
  $('werkz').replaceChildren(m, sym('k-rueck', I.rueck, 'Rückgängig', pZurueck, !PVerlauf.length), sym('k-pneu', I.plus, 'Neues Plakat', () => { schliess(false); pAnlegen(PL()?.vorlage); Speicher.merken(); plakat(); }));
}
let pKlasse = null, pFrage = null;
const PFELD = {
  'p-papier'(f) {
    const p = PL(), aus = Object.entries(PAPIERE).map(([n, [a, b]]) => haken(n + (n[0] === 'A' ? `, ${zahlDe(a / 10)} × ${zahlDe(b / 10)} cm` : ' cm'), p.papier === n, () => { pAendern(p => { p.papier = n; }); inhalt(); }, null, true)), eig = Array.isArray(p.papier); aus.push(haken('Eigenes Maß', eig, () => { if (!eig) pAendern(p => { p.papier = papierMass({ ...p, quer: false }); }); inhalt(); }, null, true));
    if (eig) { const d = neu('div', 'pmass'); [0, 1].forEach(i => { const l = neu('label', 'fe'), e = f.querySelector(`#pmass${i}`) || neu('input'); e.id = 'pmass' + i; e.type = 'number'; e.min = 5; e.max = 200; e.step = .1; if (document.activeElement !== e) e.value = p.papier[i] / 10; e.oninput = () => { const w = e.valueAsNumber * 10; if (!(w >= 50 && w <= 2000)) return; pAendern(p => { p.papier = p.papier.map((x, j) => j === i ? w : x); }, { wart: 250 }); }; e.setAttribute('aria-label', i ? 'Lange Seite in cm' : 'Kurze Seite in cm'); l.append(e); d.append(l, neu('span', '', i ? 'cm' : '×')); }); aus.push(d); }
    aus.push(schalter('3 mm Beschnitt für die Druckerei', !!p.rand, () => { pAendern(p => { p.rand = p.rand ? 0 : 3; }); inhalt(); })); return aus;
  },
  'p-meine'() {
    return [...S.plakate].sort((a, b) => (b.zeit || 0) - (a.zeit || 0)).map(p => { const z = neu('div', 'pz' + (p.id === plakatAn ? ' an' : '')), b = neu('button', 'pzeile'), i = neu(p.mini ? 'img' : 'i'), t = neu('span'); if (p.mini) { i.src = p.mini; i.alt = ''; } t.append(neu('b', '', p.titel ?? pTitel(p) ?? 'Ohne Titel'), neu('span', '', [VNAME[p.vorlage], Array.isArray(p.papier) ? p.papier.map(x => zahlDe(x / 10)).join(' × ') + ' cm' : p.papier].join(', '))); b.append(i, t); b.onclick = () => { if (p.id !== plakatAn) { plakatAn = p.id; pgewaehlt = null; PVerlauf.length = 0; } schliess(); plakat(); };
      const s = (bild, n, tu, k = '') => { const x = neu('button', 'sym ' + k); x.innerHTML = bild; x.title = n; x.setAttribute('aria-label', n); x.onclick = tu; return x; }; if (pFrage === p.id) { const x = neu('button', 'tk rot', 'Löschen?'); x.onclick = () => { S.plakate = S.plakate.filter(y => y !== p); pFrage = null; if (p.id === plakatAn) { plakatAn = null; pgewaehlt = null; PVerlauf.length = 0; } Speicher.merken(); plakat(); inhalt(); }; z.append(b, x); } else z.append(b, s(I.doppelt, 'Kopie anlegen', () => { const n = { ...kopie(p), id: 'p' + Date.now().toString(36), zeit: Date.now(), titel: (p.titel ?? pTitel(p)) }; S.plakate.unshift(n); plakatAn = n.id; pgewaehlt = null; PVerlauf.length = 0; Speicher.merken(); plakat(); inhalt(); }), s(I.muell, 'Löschen', () => { pFrage = p.id; inhalt(); })); return z; });
  },
  'p-wahl'(f, sucher, q) {
    const p = PL(), v = p.vorlage, da = klassenDa().filter(k => k !== 'l' || v === 'fotos'), aus = []; pKlasse = da.includes(pKlasse) ? pKlasse : da.includes(p.aus?.k) ? p.aus.k : da[0]; const drin = pFotos(p), ids = new Set(drin.map(f => f.id)), ok = brauchbar(v), k = pKlasse;
    aus.push(sucher('Art oder Gruppe suchen')); if (da.length > 1) { const c = neu('div', 'chips oben'); for (const x of da) { const b = neu('button', 'chip' + (x === k ? ' an' : ''), KLASSEN[x]); b.setAttribute('aria-pressed', x === k); b.onclick = () => { pKlasse = x; inhalt(); }; c.append(b); } aus.push(c); }
    const waehl = a => { pgewaehlt = null; pAendern(p => pFuellen(p, a)); inhalt(); }, ist = a => !p.eigen && p.aus && p.aus.art === a.art && p.aus.v === a.v && p.aus.k === k, zeile = a => { const n = pAuswahl(v, { ...a, k }).length, b = haken(a.name, ist(a), () => waehl({ art: a.art, v: a.v, k }), n, true); b.disabled = !n; return b; };
    if (!q) { const Q = pQuellen(k); aus.push(zeile({ art: 'alle', name: 'Alle ' + KLASSEN[k] })); for (const [art, name] of [['kat', 'Kategorie'], ['ort', 'Ort'], ['jahr', 'Jahr']]) { const l = Q.filter(x => x.art === art); if (l.length) aus.push(...klapp('p' + art, name, '', () => l.map(zeile))); } aus.push(neu('h3', '', 'Arten')); }
    const setz = (weg, dazu) => pAendern(p => { pFest(p); p.fotos = [...p.fotos.filter(i => !weg.includes(i)), ...dazu.filter(i => !p.fotos.includes(i) || weg.includes(i))]; }), gr = [...new Set(ARTEN.filter(a => a.k === k).map(a => a.gruppe))].sort(nachGruppe);
    for (const g of gr) {
      const m = ARTEN.filter(a => a.k === k && a.gruppe === g && (v === 'fotos' || !a.ohne) && (!q || (a.name + ' ' + a.lat + ' ' + g + ' ' + (a.auch || '')).toLowerCase().includes(q))).sort((a, b) => nachName(a.name, b.name)); if (!m.length) continue; const von = a => FOTOS.filter(f => f.art === a.id && ok(f)), an = a => drin.filter(f => f.art === a.id).map(f => f.id), erst = a => (v === 'fotos' ? von(a)[0] : von(a).find(f => f.id === a.foto) || von(a)[0])?.id, mog = m.filter(a => von(a).length), st = mog.length ? teilweise(mog, a => an(a).length > 0) : 0;
      aus.push(...gruppenzeile('q' + k + g, g, m.reduce((s, a) => s + an(a).length, 0) || '', st, () => { if (!mog.length) return; st === 1 ? setz(mog.flatMap(an), []) : setz([], mog.filter(a => !an(a).length).map(erst)); inhalt(); }, () => m.flatMap(a => { const fs = von(a), h = haken(a.name, an(a).length > 0, () => { an(a).length ? setz(an(a), []) : setz([], [erst(a)]); inhalt(); }, fs.length ? laenge(a) : v === 'raster' ? 'nicht freigestellt' : 'nicht gemessen'); h.disabled = !fs.length; return fs.length > 1 ? [h, streifen('', fs.map(f => ({ bild: v === 'fotos' ? bildK(f) : bildT(f), papier: v !== 'fotos', an: ids.has(f.id), haken: 1, tu: () => { ids.has(f.id) ? setz([f.id], []) : setz(v === 'fotos' ? [] : an(a), [f.id]); inhalt(); } })))] : [h]; }), q));
    }
    const u = neu('div', 'wfuss'), j = neu('button', 'ja', 'Fertig'); j.onclick = () => schliess(); u.append(neu('span', '', drin.length + (drin.length === 1 ? ' Bild auf dem Plakat' : ' Bilder auf dem Plakat')), j); aus.push(u); return aus;
  },
  'p-titelbild'(f, sucher, q) { const l = pFotos(PL()).map(f => f.art), an = PStand?.q.titelfoto?.id, d = neu('div', 'pbilder'), fs = FOTOS.filter(f => sichtbar(f) && (!q ? l.includes(f.art) : (ART[f.art].name + ' ' + ART[f.art].lat + ' ' + f.ort).toLowerCase().includes(q))).slice(0, 150); d.append(...fs.map(f => { const b = neu('button', f.id === an ? 'an' : ''), i = neu('img'); i.loading = 'lazy'; i.src = bildK(f); i.alt = b.title = ART[f.art].name; b.append(i); b.onclick = () => { pAendern(p => { p.titelbild = { id: f.id, eigen: 1 }; }); inhalt(); }; return b; })); return [sucher('Art oder Ort suchen'), d]; }
};

// ---------- PDF ----------
async function pPdf() {
  const b = $('ppdf'); if (!PStand || b.disabled) return; const { B, q } = PStand; b.disabled = true; const zeig = v => { b.style.setProperty('--p', v); b.textContent = 'PDF ' + Math.round(v * 100) + ' %'; }; b.classList.add('laeuft'); zeig(0);
  try {
    const pdf = await Pdf.bauen(B, q, async (f, k) => { const r = await fetch(k === 't' ? bildT(f) : bildG(f)); if (!r.ok) throw new Error('Ein Bild lädt nicht.'); return r; }, zeig), a = neu('a'), fmt = Array.isArray(q.papier) ? q.papier.map(x => x / 10).join('x') + ' cm' : q.papier.replaceAll(' ', '').replace('×', 'x'); a.href = URL.createObjectURL(pdf); a.download = `${(q.T || 'Plakat').replace(/[^\p{L}\p{N} _.-]+/gu, '').trim() || 'Plakat'} ${fmt}.pdf`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  } catch (e) { console.error(e); melden(e.message || 'Das PDF ließ sich nicht erstellen.'); } b.disabled = false; b.classList.remove('laeuft'); b.textContent = 'PDF speichern';
}
