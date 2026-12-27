// Karte der Fotoorte: Menü, „Karte“ oder die Adresse #karte. Gezeichnet wird sie hier selbst aus daten/karte.json (verzeichnis/karte.py), ohne fremden Dienst.
// Wo ein Ort liegt: von Hand gesetzt (S.orte), sonst die Mitte der Aufnahmekoordinaten (wo), sonst der Name aus dem Ortsverzeichnis.
// Der Besitzer sieht ab Stufe 10 statt der Orte jeden Aufnahmepunkt (punkte, aus wo), darunter die genaue Karte (kartendetail.js).
// Gäste bekommen weder das eine noch das andere, sondern je Ort einen auf 0,1 Grad gerundeten Punkt vom Server (orteGrob in src/auswahl.js). Die Vorschau der Gästeansicht rechnet mit grob() genauso.
const Karte = { x: .5, y: .33, z: 4, B: 0, H: 0, daten: null, laedt: null, name: new Map(), txt: null, orte: [], punkte: [], nur: null, fehlt: [], pins: new Map(), gruppen: [], setzt: '', flug: 0, bild: 0, farben: null, da: false };
const karteAn = () => !$('karte').hidden, karteDa = () => gastWahl().karte && FOTOS.some(f => f.ort), karteMax = () => alsGast() ? 9 : 17, KWELT = z => 256 * 2 ** z;
const kx = lo => (lo + 180) / 360, ky = la => { const s = Math.sin(klemm(la, -85, 85) * Math.PI / 180); return .5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); }, kla = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI, klo = x => x * 360 - 180;

// ---------- Orte ----------
const grob = p => p.map(v => Math.round(v * 10) / 10), mittelwert = l => l.sort((a, b) => a - b)[l.length >> 1];
// Dieselbe Regel wie orteGrob auf dem Server
function ortPunkt(ort, fs) { const wo = fs.map(f => f.wo).filter(w => w?.length === 2), p = Echt.orte[ort] || (wo.length ? [0, 1].map(i => mittelwert(wo.map(w => w[i]))) : null); return p && alsGast() ? grob(p) : p; }
const glattOrt = s => s.toLowerCase().trim();
async function namenSuchen(namen) {
  const offen = () => namen.filter(n => !Karte.name.get(n)), nimm = (n, liste) => { const suche = [n, ...n.split(/[,(/]/).slice(0, 1)].map(glattOrt); for (const s of suche) if (liste.has(s)) return Karte.name.set(n, liste.get(s)); };
  const verz = (l, m = new Map()) => { for (const [n, a, o] of l) { const k = glattOrt(n); if (!m.has(k)) m.set(k, [a, o]); } return m; };
  const d = Karte.daten; d.verz ||= verz(d.orte, verz(d.gegenden)); for (const n of offen()) nimm(n, d.verz); if (!offen().some(n => !Karte.name.has(n))) return;
  // Kleine Orte: das ganze Verzeichnis. Gleiche Namen: der größte, bei gleich großen der nächste zur Mitte Deutschlands
  Karte.txt ||= fetch('daten/orte.txt').then(r => { if (!r.ok) throw new Error('Das Ortsverzeichnis lädt nicht.'); return r.text(); }).then(t => verz(t.split('\n').map(z => { const [n, a, o, b] = z.split('\t'); return [n, a / 1000, o / 1000, +b]; }).sort((a, b) => b[3] - a[3] || Math.hypot(a[1] - 51, a[2] - 10) - Math.hypot(b[1] - 51, b[2] - 10)))).catch(e => { Karte.txt = null; throw e; });
  const v = await Karte.txt, woerter = n => n.split(/[^\p{L}-]+/u).filter(w => w.length > 3 && /^\p{Lu}/u.test(w)).reverse();
  for (const n of offen()) { nimm(n, v); if (!Karte.name.has(n)) Karte.name.set(n, woerter(n).map(w => d.verz.get(glattOrt(w))).find(Boolean) || null); } // „Zoo Erfurt“ liegt in Erfurt
}
async function karteOrte() {
  const m = new Map(); for (const f of FOTOS) if (f.ort && sichtbar(f)) m.has(f.ort) ? m.get(f.ort).push(f) : m.set(f.ort, [f]);
  const l = [...m].map(([ort, fs]) => ({ ort, fs: fs.sort((a, b) => datumVon(b).localeCompare(datumVon(a))), p: besitzer() ? ortPunkt(ort, fs) : laden.orte?.[ort] || null })), ohne = l.filter(o => !o.p).map(o => o.ort);
  if (ohne.length) { try { await namenSuchen(ohne); } catch (e) { melden(e.message); } for (const o of l) o.p ||= Karte.name.get(o.ort) || null; }
  for (const o of l) if (o.p) { o.x = kx(o.p[1]); o.y = ky(o.p[0]); }
  Karte.orte = l.filter(o => o.p).sort((a, b) => b.fs.length - a.fs.length || nachName(a.ort, b.ort)); Karte.fehlt = l.filter(o => !o.p).sort((a, b) => nachName(a.ort, b.ort));
  Karte.punkte = alsGast() ? [] : Karte.orte.flatMap(o => { const m = new Map(); for (const f of o.fs) { const k = f.wo?.length === 2 ? f.wo.join() : ''; m.has(k) ? m.get(k).push(f) : m.set(k, [f]); } return [...m].map(([k, fs]) => ({ k: o.ort + '@' + k, ort: o.ort, fs, x: k ? kx(fs[0].wo[1]) : o.x, y: k ? ky(fs[0].wo[0]) : o.y, titel: k && fs.every(f => f.art === fs[0].art) ? ART[fs[0].art].name : o.ort, grob: !k || woGrob(fs[0].wo) })); });
}

// ---------- Zeichnen ----------
const KEINHEIT = 2 ** 20; // Pfade liegen je Kachel relativ zu ihrer Ecke, sonst reicht die Genauigkeit nah dran nicht
const karteHolen = () => Karte.laedt ||= fetch('daten/karte.json').then(r => { if (!r.ok) throw new Error('Die Karte lädt nicht.'); return r.json(); }).then(d => {
  for (const n of ['w', 'e']) d[n].kacheln = [...new Set(Object.values(d[n]).flatMap(Object.keys))].map(k => { const [lo, la] = k.split(',').map(Number); return { k, lo, x: kx(lo), y: ky(la + 10), x2: kx(lo + 10), y2: ky(la), pfad: {}, eu: lo >= d.europa[0] && lo < d.europa[2] && la >= d.europa[1] && la < d.europa[3] }; });
  return Karte.daten = d;
}).catch(e => { Karte.laedt = null; throw e; });
function kartePfad(satz, t, was) {
  if (was in t.pfad) return t.pfad[was]; const l = Karte.daten[satz][was][t.k]; if (!l) return t.pfad[was] = null; const p = new Path2D();
  for (const q of l) { let a = 0, b = 0; for (let i = 0; i < q.length; i += 2) { a += q[i]; b += q[i + 1]; const x = (kx(a / 1000) - t.x) * KEINHEIT, y = (ky(b / 1000) - t.y) * KEINHEIT; i ? p.lineTo(x, y) : p.moveTo(x, y); } if (was === 'land' || was === 'see') p.closePath(); }
  return t.pfad[was] = p;
}
const kBild = (x, y) => [(x - Karte.x) * KWELT(Karte.z) + Karte.B / 2, (y - Karte.y) * KWELT(Karte.z) + Karte.H / 2];
function karteGrenzen() { const K = Karte, s = KWELT(K.z); K.z = klemm(K.z, Math.max(2, Math.log2(Math.max(K.B / 256, K.H / 256))), karteMax()); const h = K.H / 2 / KWELT(K.z), b = K.B / 2 / KWELT(K.z); K.x = klemm(K.x, b, 1 - b); K.y = klemm(K.y, h, 1 - h); return s; }
const karteMalen = () => { Karte.bild ||= requestAnimationFrame(() => { Karte.bild = 0; if (karteAn() && Karte.daten) karteJetzt(); }); };
function karteJetzt() {
  const K = Karte, C = $('kflaeche'), D = Math.min(devicePixelRatio || 1, 2.5); K.B = C.clientWidth; K.H = C.clientHeight; if (!K.B) return; if (C.width !== Math.round(K.B * D) || C.height !== Math.round(K.H * D)) { C.width = Math.round(K.B * D); C.height = Math.round(K.H * D); } karteGrenzen();
  const c = C.getContext('2d'), s = KWELT(K.z), g = getComputedStyle($('karte')), F = K.farben ||= Object.fromEntries(['wasser', 'land', 'fluss', 'grenze', 'gau', 'schrift', 'staat', 'wald', 'wiese', 'moor', 'sand', 'ort', 'haus', 'schutz', 'wasserwort', 'pfad', 'bahn', 'gasse', 'strasse', 'autobahn'].map(n => [n, g.getPropertyValue('--k' + n).trim()])), nah = K.z >= 4.6;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = F.wasser; c.fillRect(0, 0, C.width, C.height); c.lineJoin = c.lineCap = 'round';
  const l = x => { const [a, b] = kBild(x.x, x.y), [a2, b2] = kBild(x.x2, x.y2); return a2 > -20 && b2 > -20 && a < K.B + 20 && b < K.H + 20; }, teile = [...K.daten.w.kacheln.filter(t => !(nah && t.eu)).map(t => ['w', t]), ...(nah ? K.daten.e.kacheln.map(t => ['e', t]) : [])].filter(([, t]) => l(t));
  const alle = (was, tu) => { for (const [satz, t] of teile) { const p = kartePfad(satz, t, was); if (!p) continue; const [x, y] = kBild(t.x, t.y), k = s / KEINHEIT * D; c.setTransform(k, 0, 0, k, x * D, y * D); tu(p, KEINHEIT / s); } };
  c.fillStyle = F.land; alle('land', p => c.fill(p, 'evenodd'));
  const strich = (was, farbe, b, muster = []) => { c.strokeStyle = farbe; alle(was, (p, px) => { c.lineWidth = b * px; c.setLineDash(muster.map(m => m * px)); c.stroke(p); }); c.setLineDash([]); };
  if (K.z >= 7) strich('bach', F.fluss, klemm((K.z - 6) * .45, .4, 1.4)); if (K.z >= 4) strich('fluss', F.fluss, klemm((K.z - 3) * .4, .5, 2.4)); c.fillStyle = F.wasser; alle('see', p => c.fill(p, 'evenodd'));
  if (K.z >= 5.6) strich('gau', F.gau, 1, [3, 3]); strich('grenze', F.grenze, klemm(K.z / 5, .7, 1.5)); c.setTransform(D, 0, 0, D, 0, 0);
  const fein = detailAn() && detailMalen(c, F, D); c.setTransform(D, 0, 0, D, 0, 0); if (K.fein !== fein) { K.fein = fein; $('kquelle').firstElementChild.hidden = fein; $('kquelle').lastElementChild.hidden = !fein; }
  kartePins(); karteNamen(c, F);
}
function karteNamen(c, F) {
  const K = Karte, voll = K.kaesten.slice(), rein = (x, y, w, h) => { if (x < 4 || y < 4 || x + w > K.B - 4 || y + h > K.H - 4 || voll.some(k => x < k[2] && x + w > k[0] && y < k[3] && y + h > k[1])) return false; voll.push([x - 5, y - 3, x + w + 5, y + h + 3]); return true; };
  c.lineJoin = 'round'; c.textBaseline = 'middle'; const wort = (t, x, y, farbe) => { c.strokeStyle = F.land; c.lineWidth = 3; c.strokeText(t, x, y); c.fillStyle = farbe; c.fillText(t, x, y); };
  if (K.fein) return detailNamen(c, F, rein, wort);
  if (K.z < 6.4) { c.textAlign = 'center'; c.font = `italic ${K.z < 4 ? 14 : 17}px "Old Standard",serif`; for (const [n, la, lo, ab] of K.daten.staaten) { if (ab > K.z + .4) continue; const [x, y] = kBild(kx(lo), ky(la)), w = c.measureText(n).width; if (x > -99 && x < K.B + 99 && rein(x - w / 2, y - 10, w, 20)) wort(n, x, y, F.staat); } }
  if (K.z < 4.3) return; c.textAlign = 'left'; const ab = 1000 * 2.3 ** (4.2 - K.z); let n = 0;
  for (const [name, la, lo, b] of K.daten.orte) { if (b < ab || n > 70) break; const [x, y] = kBild(kx(lo), ky(la)); if (x < 0 || y < 0 || x > K.B || y > K.H) continue; c.font = `${b > 500 ? 500 : 400} ${b > 500 ? 13.5 : 12}px Mona,sans-serif`; const w = c.measureText(name).width; if (!rein(x - 4, y - 8, w + 13, 16)) continue; n++; c.beginPath(); c.arc(x, y, b > 500 ? 2.6 : 2, 0, 7); c.fillStyle = F.schrift; c.fill(); wort(name, x + 7, y + .5, F.schrift); }
}
const PUNKTAB = 10, knopfVon = o => o.k || o.ort;
// Was sich überdecken würde, wird zu einer Nadel zusammengefasst
function kartePins() {
  const K = Karte, G = []; for (const o of K.z >= PUNKTAB && !alsGast() ? K.punkte : K.orte) { const [x, y] = kBild(o.x, o.y), g = G.find(g => Math.abs(g.x - x) < 66 && Math.abs(g.y - y) < 82); g ? g.l.push(o) : G.push({ x, y, l: [o] }); }
  const da = new Set(), H = $('kpins'); K.gruppen = G; K.kaesten = ['kquelle', 'klos', 'kgenau', 'kzoom'].map($).filter(e => e.offsetWidth).map(e => [e.offsetLeft, e.offsetTop, e.offsetLeft + e.offsetWidth, e.offsetTop + e.offsetHeight]); H.classList.toggle('blass', !!K.setzt);
  for (const g of G) {
    const k = knopfVon(g.l[0]), schl = g.l.map(o => knopfVon(o) + ':' + o.fs.length).join('|') + g.l[0].fs[0].id; da.add(k); let b = K.pins.get(k);
    if (!b) { b = neu('button', 'ko-pin'); b.type = 'button'; b.append(neu('img'), neu('span', 'ko-zahl'), neu('span', 'ko-name')); b.firstChild.draggable = false; b.firstChild.alt = ''; H.append(b); K.pins.set(k, b); }
    b._g = g; if (b._s !== schl) { b._s = schl; const n = g.l.reduce((s, o) => s + o.fs.length, 0), t = (g.l[0].titel || g.l[0].ort) + (g.l.length > 1 ? ' + ' + (g.l.length - 1) : ''); b.firstChild.src = bildK(g.l[0].fs[0]); b.children[1].textContent = n; b.children[1].hidden = n < 2; b.children[2].textContent = t; b.setAttribute('aria-label', `${t}, ${karteZahl(n)}`); }
    const weg = g.x < -60 || g.y < -20 || g.x > K.B + 60 || g.y > K.H + 90; b.hidden = weg; if (weg) continue; b.style.transform = `translate(${Math.round(g.x * 2) / 2}px,${Math.round(g.y * 2) / 2}px)`; b.classList.toggle('an', K.nur ? g.l.some(x => x.fs.some(f => K.nur.has(f.id))) : K.offen?.some(o => g.l.some(x => x.ort === o)) || false); b.classList.toggle('ko-grob', g.l.every(o => o.grob)); const w = Math.max(29, Math.min(66, b.children[2].textContent.length * 3.6)); K.kaesten.push([g.x - 29, g.y - 62, g.x + 29, g.y], [g.x - w, g.y, g.x + w, g.y + 22]);
  }
  for (const [k, b] of K.pins) if (!da.has(k)) { b.remove(); K.pins.delete(k); }
}
const karteZahl = n => n === 1 ? '1 Bild' : n + ' Bilder';

// ---------- Bewegen ----------
const karteRand = () => { const F = $('ktafel'), an = !F.hidden; return { r: (an && !mobil() ? F.offsetWidth : 0) + (an && mobil() ? 0 : 50), u: an && mobil() ? F.offsetHeight : 0 }; };
function karteFlug(x, y, z, sofort) {
  const K = Karte, von = { x: K.x, y: K.y, z: K.z }, t0 = performance.now(); cancelAnimationFrame(K.flug); z = klemm(z, 2, karteMax()); if (sofort || matchMedia('(prefers-reduced-motion:reduce)').matches) { Object.assign(K, { x, y, z }); return karteMalen(); }
  const lauf = t => { const p = klemm((t - t0) / 420, 0, 1), e = 1 - (1 - p) ** 3; K.z = von.z + (z - von.z) * e; const a = KWELT(von.z), b = KWELT(z), q = Math.abs(z - von.z) < .01 ? e : (1 / KWELT(K.z) - 1 / a) / (1 / b - 1 / a); K.x = von.x + (x - von.x) * q; K.y = von.y + (y - von.y) * q; karteMalen(); if (p < 1) K.flug = requestAnimationFrame(lauf); }; K.flug = requestAnimationFrame(lauf);
}
// Alle diese Orte ins Bild, neben oder über dem offenen Feld
function karteZu(l, sofort, zmax = 8) {
  if (!l.length) return karteFlug(kx(10.4), ky(51.2), 5.6, sofort); const C = $('kflaeche'), X = l.map(o => o.x), Y = l.map(o => o.y), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), d = Math.max(...Y), { r, u } = karteRand(), B = C.clientWidth - r, H = C.clientHeight - u;
  const z = Math.min(zmax, Math.log2(Math.max(60, B - 130) / 256 / Math.max(b - a, 1e-9)), Math.log2(Math.max(60, H - 170) / 256 / Math.max(d - c, 1e-9))), s = KWELT(klemm(z, 2, karteMax())); karteFlug((a + b) / 2 + r / 2 / s, (c + d) / 2 + (u / 2 - 26) / s, z, sofort);
}
function karteZoom(z, px, py, weich) { const K = Karte; cancelAnimationFrame(K.flug); z = klemm(z, 2, karteMax()); const s = KWELT(K.z), t = KWELT(z), dx = px - K.B / 2, dy = py - K.H / 2, x = K.x + dx / s - dx / t, y = K.y + dy / s - dy / t; if (weich) return karteFlug(x, y, z); Object.assign(K, { x, y, z }); karteMalen(); }
{
  const M = $('kmitte'), F = new Map(); let z = null, bewegt = false;
  const ort = e => { const r = M.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const anfang = () => { const l = [...F.values()], m = [0, 1].map(i => l.reduce((s, p) => s + p[i], 0) / l.length); z = l.length ? { n: l.length, m, d: l.length > 1 ? Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) || 1 : 0, x: Karte.x, y: Karte.y, z: Karte.z, vx: 0, vy: 0, t: performance.now(), l: m } : null; };
  M.addEventListener('pointerdown', e => { if (e.button || e.target.closest('.ko-fest')) return; cancelAnimationFrame(Karte.flug); if (!F.size) bewegt = false; F.set(e.pointerId, ort(e)); anfang(); });
  M.addEventListener('pointermove', e => {
    if (!F.has(e.pointerId)) return; F.set(e.pointerId, ort(e)); const l = [...F.values()], m = [0, 1].map(i => l.reduce((s, p) => s + p[i], 0) / l.length); if (!bewegt && l.length < 2 && Math.hypot(m[0] - z.m[0], m[1] - z.m[1]) < 6) return;
    if (!bewegt) { bewegt = true; M.classList.add('greift'); } if (!M.hasPointerCapture(e.pointerId)) M.setPointerCapture(e.pointerId);
    const t = performance.now(), dt = Math.max(1, t - z.t); z.vx = z.vx * .5 + (m[0] - z.l[0]) / dt * .5; z.vy = z.vy * .5 + (m[1] - z.l[1]) / dt * .5; z.l = m; z.t = t;
    const K = Karte, zz = klemm(z.d ? z.z + Math.log2(Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) / z.d || 1) : z.z, 2, karteMax()), s = KWELT(z.z), n = KWELT(zz); K.z = zz; K.x = z.x + (z.m[0] - K.B / 2) / s - (m[0] - K.B / 2) / n; K.y = z.y + (z.m[1] - K.H / 2) / s - (m[1] - K.H / 2) / n; karteMalen();
  });
  const los = e => {
    if (!F.delete(e.pointerId)) return; const v = z; if (F.size) return anfang(); z = null; M.classList.remove('greift'); if (!bewegt || v.n > 1 || performance.now() - v.t > 60 || Math.hypot(v.vx, v.vy) < .1 || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    let { vx, vy } = v, vor = performance.now(); const lauf = t => { const dt = klemm(t - vor, 0, 40), s = KWELT(Karte.z); vor = t; Karte.x -= vx * dt / s; Karte.y -= vy * dt / s; vx *= .995 ** dt; vy *= .995 ** dt; karteMalen(); if (Math.hypot(vx, vy) > .03) Karte.flug = requestAnimationFrame(lauf); }; Karte.flug = requestAnimationFrame(lauf);
  };
  for (const t of ['pointerup', 'pointercancel']) M.addEventListener(t, los);
  M.addEventListener('wheel', e => { if (e.target.closest('.ko-fest')) return; e.preventDefault(); karteZoom(Karte.z - klemm(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * (e.ctrlKey ? .012 : .0035), ...ort(e)); }, { passive: false });
  M.addEventListener('dblclick', e => { if (!e.target.closest('.ko-pin,.ko-fest')) karteZoom(Karte.z + 1, ...ort(e), true); });
  // Nach dem Ziehen zählt das Loslassen nicht als Antippen
  M.addEventListener('click', e => { if (bewegt) { bewegt = false; e.stopPropagation(); return; } const b = e.target.closest('.ko-pin'); if (b) return pinTipp(b._g); if (!e.target.closest('.ko-fest') && Karte.offen) ortZu(); }, true);
  new ResizeObserver(karteMalen).observe(M);
  addEventListener('keydown', e => {
    if (!karteAn() || !$('schau').hidden || $('fenster') || $('zwist') || e.ctrlKey || e.metaKey || e.altKey) return; const w = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], K = Karte;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); K.setzt ? setzenEnde() : K.offen ? ortZu() : karteWeg(); } else if (w && !e.target.closest('#ktafel')) { e.preventDefault(); e.stopImmediatePropagation(); karteFlug(K.x + w[0] * 120 / KWELT(K.z), K.y + w[1] * 120 / KWELT(K.z), K.z); } else if ('+-'.includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); karteZoom(K.z + (e.key === '+' ? 1 : -1), K.B / 2, K.H / 2, true); }
  }, true);
}
// Mehrere Orte unter einer Nadel: erst näher heran, wenn sie sich dann trennen
function pinTipp(g) {
  if (Karte.setzt) return; const X = g.l.map(o => o.x), Y = g.l.map(o => o.y), s = KWELT(karteMax()), weit = g.l.length > 1 && ((Math.max(...X) - Math.min(...X)) * s > 66 || (Math.max(...Y) - Math.min(...Y)) * s > 82);
  if (weit) { if (Karte.offen) ortZu(); return karteZu(g.l, false, karteMax()); } ortAuf([...new Set(g.l.map(o => o.ort))], g.l[0].k && g.l.flatMap(o => o.fs.map(f => f.id)));
}

// ---------- Öffnen, Schließen, Verlauf ----------
// Karte und offener Ort sind je ein Schritt im Verlauf: { karte: [Orte] }, leer = nur die Karte. direkt = über die Adresse gekommen, davor liegt nichts
function karteAuf(direkt) {
  schliess(false); if (bearbeiten) umschalten(false); Karte.da = false; const s = history.state; if (!direkt) history.pushState({ karte: [] }, '', '#karte'); else if (!s?.karte) history.replaceState({ karte: [], direkt: 1 }, '', '#karte'); karteStand(); $('kzu').focus({ preventScroll: true });
}
function karteWeg() { const s = history.state; if (!s?.karte) return karteAus(); if (s.direkt) { history.replaceState(null, '', '#' + seitenName(seite)); return karteAus(); } history.go(s.karte.length ? -2 : -1); }
function karteAus() { if (!karteAn()) return; cancelAnimationFrame(Karte.flug); Karte.setzt = ''; Karte.offen = Karte.nur = null; $('karte').hidden = true; leiste(); }
// nur = Kennungen: nicht der ganze Ort, sondern die Bilder eines Aufnahmepunkts
const ortAuf = (l, nur) => { const s = history.state, n = { karte: l, ...(nur ? { nur } : {}), ...(s?.direkt ? { direkt: 1 } : {}) }; s?.karte?.length ? history.replaceState(n, '') : history.pushState(n, ''); karteStand(); }, ortZu = () => history.back();
// Bringt die Karte auf den Stand des Verlaufs
async function karteStand() {
  const s = history.state?.karte; if (!s || !karteDa()) { if (s) history.replaceState(null, '', '#' + HASH.bilder); return karteAus(); } const auf = !karteAn(), K = Karte; $('karte').hidden = false; K.offen = s.length ? s : null; K.nur = K.offen && !alsGast() && history.state.nur ? new Set(history.state.nur) : null; if (K.offen) K.setzt = '';
  if (auf) { K.farben = null; $('ktafel').hidden = true; $('klaedt').hidden = !!K.daten; try { await karteHolen(); await karteOrte(); } catch (e) { $('klaedt').hidden = true; if (karteAn()) melden(e.message); return; } $('klaedt').hidden = true; if (!karteAn()) return; standorteAusOriginalen(); }
  karteFelder(); if (auf && !K.da) { K.da = true; K.offen ? karteZeigen(true) : karteZu(K.orte, true); } else if (K.offen) karteZeigen(auf); karteMalen();
}
// Den offenen Ort sichtbar halten, ohne unnötig zu springen
function karteZeigen(sofort) { const l = Karte.nur ? Karte.punkte.filter(o => o.fs.some(f => Karte.nur.has(f.id))) : Karte.orte.filter(o => Karte.offen.includes(o.ort)); if (l.length) { const { r, u } = karteRand(), K = Karte, frei = l.every(o => { const [x, y] = kBild(o.x, o.y); return x > 40 && y > 80 && x < K.B - r - 40 && y < K.H - u - 40; }); if (!frei || sofort || K.z < 6) karteZu(l, sofort, Math.max(K.z, 7)); } }
async function karteNeu() { if (!karteAn() || !Karte.daten) return; Karte.farben = null; await karteOrte(); if (!karteAn()) return; if (Karte.offen && !Karte.setzt && !Karte.offen.some(n => [...Karte.orte, ...Karte.fehlt].some(o => o.ort === n))) return ortZu(); karteFelder(); karteMalen(); }

// ---------- Felder ----------
function karteFelder() {
  const K = Karte, T = $('ktafel'), alt = T.scrollTop, L = $('klos'), S_ = $('ksetz'), mein = !alsGast(), n = K.fehlt.length; L.hidden = !mein || !n || !!K.setzt; L.textContent = n === 1 ? '1 Ort fehlt' : n + ' Orte fehlen'; L.onclick = () => ortAuf(K.fehlt.map(o => o.ort));
  $('kgenau').hidden = !mein || !!K.setzt || !standorteFehlen().length; $('kgenau').classList.toggle('hoch', !L.hidden);
  $('kleer').hidden = !!K.orte.length || !!K.setzt; S_.hidden = !K.setzt; if (K.setzt) { const kn = (t, tu, art = '') => { const b = neu('button', 'tk ' + art, t); b.type = 'button'; b.onclick = tu; return b; }; S_.replaceChildren(neu('b', '', K.setzt), kn('Abbrechen', setzenEnde), kn('Hier setzen', setzen, 'ja')); } $('knadel').hidden = !K.setzt;
  const l = K.offen && !K.setzt ? K.offen.map(o => [...K.orte, ...K.fehlt].find(x => x.ort === o)).filter(Boolean).map(o => K.nur ? { ...o, fs: o.fs.filter(f => K.nur.has(f.id)) } : o).filter(o => o.fs.length) : []; T.hidden = !l.length; $('karte').classList.toggle('mitort', !!l.length); if (!l.length) return T.replaceChildren();
  const x = neu('button', 'sym ko-weg'); x.type = 'button'; x.innerHTML = I.zu; x.setAttribute('aria-label', 'Ort schließen'); x.onclick = ortZu;
  T.replaceChildren(x, ...l.map(o => {
    const d = neu('section'), k = neu('div', 'ko-kopf'), g = neu('div', 'ko-bilder'), u = neu('div', 'ko-knopf'), jahre = [...new Set(o.fs.map(f => f.jahr).filter(Boolean))].sort(), fehlt = !o.p, viele = l.length > 1 && o.fs.length > 6;
    k.append(neu('h2', '', o.ort), neu('p', '', [karteZahl(o.fs.length), jahre.length > 1 ? jahre[0] + ' bis ' + jahre.at(-1) : jahre[0]].filter(Boolean).join(', '))); if (K.nur) { const w = [...new Set(o.fs.filter(f => f.wo).map(f => f.wo.join()))]; k.append(neu('p', 'ko-wo', w.length === 1 ? woGenau(o.fs.find(f => f.wo)) ? woText(o.fs.find(f => f.wo).wo) : 'Standort nur auf etwa 1 km bekannt' : w.length ? w.length + ' Standorte' : 'Kein Standort in den Bilddaten')); }
    g.append(...(viele ? o.fs.slice(0, 6) : o.fs).map(f => { const b = neu('button'), i = neu('img'); b.type = 'button'; i.loading = 'lazy'; i.draggable = false; i.alt = ART[f.art].name; i.src = bildK(f); b.append(i); b.onclick = () => zeigen(f.id, o.fs); return b; }));
    if (gastWahl().filter.ort) { const b = neu('button', 'tk', 'In der Galerie'); b.type = 'button'; b.onclick = () => ordnerAuf({ ort: o.ort, zeit: '' }); u.append(b); }
    if (mein && !K.nur && o.fs.some(f => f.wo)) { const b = neu('button', 'tk', 'Genaue Standorte'); b.type = 'button'; b.onclick = () => punkteZeigen(o.ort); u.prepend(b); }
    if (mein && !K.nur) { const b = neu('button', 'tk', fehlt ? 'Auf die Karte setzen' : 'Verschieben'); b.type = 'button'; b.onclick = () => setzenAuf(o); fehlt ? u.prepend(b) : u.append(b); } d.append(k, g, u); return d;
  })); T.scrollTop = alt;
}
function punkteZeigen(ort) { const l = Karte.punkte.filter(o => o.ort === ort && o.fs[0].wo), X = l.map(o => o.x), Y = l.map(o => o.y); if (Math.max(Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y)) < 1e-6) return karteZu(l.slice(0, 1), false, l[0].grob ? 13 : 15); karteZu(l, false, 15); }
// Von Hand setzen: die Karte unter die Nadel in der Mitte schieben
function setzenAuf(o) { const K = Karte; K.setzt = o.ort; karteFelder(); if (o.p) karteFlug(o.x, o.y, Math.max(K.z, 8)); else karteMalen(); }
function setzenEnde() { Karte.setzt = ''; karteFelder(); karteMalen(); }
function setzen() { const K = Karte, ort = K.setzt, p = [kla(K.y), klo(K.x)].map(v => Math.round(v * 1e5) / 1e5); cancelAnimationFrame(K.flug); K.setzt = ''; history.replaceState({ ...history.state, karte: [ort], nur: undefined }, ''); K.nur = null; K.offen = [ort]; aendern(s => { s.orte[ort] = p; }, { schritt: false, ruhig: true }); }

$('kzu').onclick = karteWeg; $('kgenau').onclick = standortFenster; $('kplus').onclick = () => karteZoom(Karte.z + 1, Karte.B / 2, Karte.H / 2, true); $('kminus').onclick = () => karteZoom(Karte.z - 1, Karte.B / 2, Karte.H / 2, true); $('kalle').onclick = () => { if (Karte.offen) ortZu(); setTimeout(() => karteZu(Karte.orte), Karte.offen ? 60 : 0); };
// Nach grossansicht.js und ordner.js: was die beiden beim Zurückgehen öffnen, steht dann schon im Verlauf
addEventListener('popstate', () => { if (!document.body.classList.contains('bereit')) return; const s = history.state; if (s?.karte) karteStand(); else if (!s?.schau) karteAus(); });
// Wechselt die Seite darunter, etwa zur Seite einer Art, macht die Karte Platz
new MutationObserver(() => { const s = history.state; if (!s?.karte && !s?.schau) karteAus(); }).observe(document.body, { attributes: true, attributeFilter: ['data-seite'] });
// Geänderte Angaben, neue Fotos oder ein anderes Design zeigt auch die offene Karte
neuzeichnen = (alt => ruhig => { alt(ruhig); karteNeu(); })(neuzeichnen);
