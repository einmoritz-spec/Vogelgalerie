// Karte der Fotoorte: Menü, „Karte“ oder die Adresse #karte. Gezeichnet wird sie von kartenmaler.js in einem eigenen Thread, ohne fremden Dienst; hier wird nur das fertige Bild bewegt, dazu die Nadeln.
// Wo ein Ort liegt: von Hand gesetzt (S.orte), sonst die Mitte der Aufnahmekoordinaten (wo), sonst der Name aus dem Ortsverzeichnis.
// Der Besitzer sieht ab Stufe 10 statt der Orte jeden Aufnahmepunkt (punkte, aus wo), darunter die genaue Karte (fein in kartenmaler.js).
// Gäste bekommen weder das eine noch das andere, sondern je Ort einen auf 0,1 Grad gerundeten Punkt vom Server (orteGrob in src/auswahl.js). Die Vorschau der Gästeansicht rechnet mit grob() genauso.
const Karte = { x: .5, y: .33, z: 4, B: 0, H: 0, daten: null, laedt: null, name: new Map(), txt: null, orte: [], punkte: [], nur: null, fehlt: [], pins: new Map(), gruppen: [], setzt: '', flug: 0, bild: 0, farben: null, da: false, v: 0, regung: 0, wartet: null, pz: null, haupt: { lage: null }, unter: { lage: null }, welt: { lage: null } };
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
// Drei Blätter liegen übereinander: haupt (mit Namen, etwas größer als das Fenster), darunter unter (zwei Stufen gröber, viel mehr Fläche) und ganz unten einmalig die Welt, damit beim schnellen Schieben und Verkleinern kein Loch entsteht.
// Bei Bewegung werden beide nur verschoben und vergrößert. Neue Bilder werden nebenher bestellt, immer nur eines auf einmal, und in Ruhe eines in voller Schärfe.
const FARBNAMEN = ['wasser', 'land', 'fluss', 'grenze', 'gau', 'schrift', 'staat', 'wald', 'wiese', 'moor', 'sand', 'ort', 'haus', 'schutz', 'wasserwort', 'pfad', 'bahn', 'gasse', 'strasse', 'autobahn'], detailAn = () => !alsGast() && Karte.z >= 8;
const maler = () => Karte.maler ||= new Promise(gut => {
  let geht = false; try { geht = !!new OffscreenCanvas(1, 1).getContext('2d')?.canvas.transferToImageBitmap; } catch { }
  if (geht) { const w = new Worker('kartenmaler.js'); w.onmessage = e => malerSagt(e.data); w.onerror = e => { console.error('Karte', e.message); malerSagt({ fehler: 'Die Karte lädt nicht.' }); }; return gut(K => w.postMessage(K)); }
  const s = neu('script'); s.src = 'kartenmaler.js'; s.onload = () => gut(kartenMaler(d => setTimeout(() => malerSagt(d)))); s.onerror = () => malerSagt({ fehler: 'Die Karte lädt nicht.' }); document.head.append(s);
}), BLATT = { haupt: 'kflaeche', unter: 'kunter', welt: 'kwelt' };
const karteHolen = () => Karte.laedt ||= new Promise((ja, nein) => { Karte.holt = [ja, nein]; maler().then(m => m({ holen: 1 })); }).catch(e => { Karte.laedt = null; throw e; });
function malerSagt(d) {
  const K = Karte; if (d.daten) { K.daten = d.daten; return K.holt[0](d.daten); } if (d.neu) { K.v++; return karteMalen(); }
  if (d.fehler) { const w = K.wartet; K.wartet = null; if (!K.daten) return K.holt?.[1](new Error(d.fehler)); console.error('Karte', d.fehler); if (w) { K.sperre = performance.now() + 1500; setTimeout(karteMalen, 1600); } return; }
  const A = K.wartet; K.wartet = null; if (A?.nr !== d.nr) return; if (A.fein && !d.fein && !A.scharf && K.haupt.lage?.fein && A.blatt === 'haupt' && karteRest(K.haupt.lage) > 0) return karteMalen(); const C = $(BLATT[A.blatt]);
  C.width = d.bild.width; C.height = d.bild.height; if (d.bild instanceof HTMLCanvasElement) C.getContext('2d').drawImage(d.bild, 0, 0); else C.getContext('bitmaprenderer').transferFromImageBitmap(d.bild); C.style.width = A.B + 'px'; C.style.height = A.H + 'px';
  K[A.blatt].lage = { ...A, fein: d.fein, offen: d.offen, worte: d.worte, ms: d.ms }; if (A.blatt === 'haupt') { K.ms = d.ms / A.D ** 2; $('kquelle').firstElementChild.hidden = d.fein; $('kquelle').lastElementChild.hidden = !d.fein; } karteSofort();
}
const kBild = (x, y) => [(x - Karte.x) * KWELT(Karte.z) + Karte.B / 2, (y - Karte.y) * KWELT(Karte.z) + Karte.H / 2];
function karteGrenzen() { const K = Karte; K.z = klemm(K.z, Math.max(2, Math.log2(Math.max(K.B / 256, K.H / 256))), karteMax()); const h = K.H / 2 / KWELT(K.z), b = K.B / 2 / KWELT(K.z); K.x = klemm(K.x, b, 1 - b); K.y = klemm(K.y, h, 1 - h); }
const karteMass = () => { const M = $('kmitte'); Karte.B = M.clientWidth; Karte.H = M.clientHeight; }, karteMalen = () => { Karte.bild ||= requestAnimationFrame(() => { Karte.bild = 0; karteSofort(); }); };
function karteSofort() { if (Karte.bild) { cancelAnimationFrame(Karte.bild); Karte.bild = 0; } if (karteAn() && Karte.daten && Karte.B) karteJetzt(); }
// Wie viel Rand vom Blatt l neben dem Fenster noch übrig ist, in px
const karteRest = l => { const K = Karte, W = KWELT(K.z), s = 2 ** (K.z - l.z); return Math.min(l.B / 2 * s - Math.abs(K.x - l.x) * W - K.B / 2, l.H / 2 * s - Math.abs(K.y - l.y) * W - K.H / 2); };
const karteRuhig = () => performance.now() - Karte.regung > 110;
function karteJetzt() {
  const K = Karte, t = performance.now(), v = K.vor, W = (karteGrenzen(), KWELT(K.z));
  if (!v || v.x !== K.x || v.y !== K.y || v.z !== K.z) { const dt = v ? t - v.t : 0; K.tempo = dt > 0 && dt < 100 ? [(K.x - v.x) * W / dt, (K.y - v.y) * W / dt] : [0, 0]; K.vor = { x: K.x, y: K.y, z: K.z, t }; K.regung = t; clearTimeout(K.ruhe); K.ruhe = setTimeout(karteMalen, 130); }
  for (const n in BLATT) { const l = K[n].lage, C = $(BLATT[n]); if (!l) continue; if (n === 'welt') { const weg = !!K.unter.lage && karteRest(K.unter.lage) >= 0; if (C.hidden !== weg) C.hidden = weg; if (weg) continue; } const s = 2 ** (K.z - l.z), D = devicePixelRatio || 1; let x = (l.x - K.x) * W + K.B / 2 - l.B / 2 * s, y = (l.y - K.y) * W + K.H / 2 - l.H / 2 * s; if (s === 1) { x = Math.round(x * D) / D; y = Math.round(y * D) / D; } C.style.transform = `translate(${x}px,${y}px) scale(${s})`; }
  kartePins(); karteBestellen(t);
}
function karteBestellen(t) {
  const K = Karte; if (K.wartet || t < (K.sperre || 0)) return; const ruhig = karteRuhig(), h = K.haupt.lage, u = K.unter.lage, W = KWELT(K.z), rx = Math.min(240, K.B * .5), ry = Math.min(240, K.H * .35), fein = detailAn(), dpr = devicePixelRatio || 1;
  // Beim Flug nach außen das Ziel schon unterlegen, bevor er ankommt
  const Z = K.ziel; if (h && Z && t < Z.bis && Z.z < K.z - 1 && !Z.da) { Z.da = true; return bestelle('unter', { x: Z.x, y: Z.y, z: Z.z, B: Math.ceil(K.B * 1.3), H: Math.ceil(K.H * 1.3), D: 1, namen: false, scharf: false, fein: !alsGast() && Z.z >= 8 }); }
  if (!h || h.farben !== K.farben || (ruhig ? !h.scharf || h.x !== K.x || h.y !== K.y || h.z !== K.z || h.v !== K.v : Math.abs(K.z - h.z) > .4 || karteRest(h) < Math.min(rx, ry) * .55 || h.v !== K.v && t - h.t > 250)) {
    // In Bewegung etwas vorausschauen und gröber zeichnen, je nachdem, wie schnell das Gerät ist
    const vor = ruhig ? [0, 0] : K.tempo.map((v, i) => klemm(v * 170, -[rx, ry][i] * .7, [rx, ry][i] * .7)); return bestelle('haupt', { x: K.x + vor[0] / W, y: K.y + vor[1] / W, z: K.z, B: Math.ceil(K.B + 2 * rx), H: Math.ceil(K.H + 2 * ry), D: ruhig ? Math.min(dpr, 2.5) : Math.min(dpr, K.ms > 45 ? 1 : 1.5), namen: true, scharf: ruhig, fein });
  }
  if (u && ruhig && K.welt.lage?.farben !== K.farben) return bestelle('welt', { x: .5, y: .5, z: 3, B: 2048, H: 2048, D: 1, namen: false, scharf: false, fein: false });
  const z = Math.max(1, K.z - 2); if (Z && t < Z.bis && Z.da) return; if (!u || u.farben !== K.farben || ruhig && u.v !== K.v || Math.abs(z - u.z) > (ruhig ? .6 : 1.1) || !(u.x === K.x && u.y === K.y) && karteRest(u) < Math.min(K.B, K.H) * (ruhig ? .9 : .4)) bestelle('unter', { x: K.x, y: K.y, z, B: Math.ceil(K.B * 1.2), H: Math.ceil(K.H * 1.2), D: 1, namen: false, scharf: false, fein: fein && z >= 6 });
}
function bestelle(blatt, a) {
  const K = Karte; if (!K.farben) { const g = getComputedStyle($('karte')); K.farben = Object.fromEntries(FARBNAMEN.map(n => [n, g.getPropertyValue('--k' + n).trim()])); } let kaesten = [];
  // Unter Nadeln und, in Ruhe, unter Knöpfen stehen keine Namen
  if (a.namen) {
    const W = KWELT(a.z); kaesten = K.gruppen.flatMap(g => { const x = (g.o.x - a.x) * W + a.B / 2, y = (g.o.y - a.y) * W + a.H / 2; return x < -70 || y < -30 || x > a.B + 70 || y > a.H + 70 ? [] : [[x - 29, y - 62, x + 29, y], [x - g.w, y, x + g.w, y + 22]]; });
    if (a.scharf) { const x = (a.B - K.B) / 2, y = (a.H - K.H) / 2; for (const n of ['kquelle', 'kzu', 'kmehrk', 'kzoom']) { const e = $(n); if (e.offsetWidth) kaesten.push([x + e.offsetLeft, y + e.offsetTop, x + e.offsetLeft + e.offsetWidth, y + e.offsetTop + e.offsetHeight]); } }
  }
  const nr = K.nr = (K.nr || 0) + 1; K.wartet = { ...a, blatt, nr, v: K.v, t: performance.now(), farben: K.farben }; maler().then(m => m({ ...a, blatt, nr, F: K.farben, kaesten, viel: a.B * a.H / (K.B * K.H) }));
}
const PUNKTAB = 10, PINRAND = 220, knopfVon = o => o.k || o.ort;
// Was sich überdecken würde, wird zu einer Nadel zusammengefasst. Das hängt nur von der Stufe ab, beim Schieben bewegt sich deshalb bloß #kpins als Ganzes
function pinGruppen() {
  const K = Karte, W = KWELT(K.z), G = []; for (const o of K.z >= PUNKTAB && !alsGast() ? K.punkte : K.orte) { const g = G.find(g => Math.abs(g.o.x - o.x) * W < 66 && Math.abs(g.o.y - o.y) * W < 82); g ? g.l.push(o) : G.push({ o, l: [o], get x() { return kBild(o.x, o.y)[0]; }, get y() { return kBild(o.x, o.y)[1]; } }); }
  for (const g of G) { g.n = g.l.reduce((s, o) => s + o.fs.length, 0); g.t = (g.o.titel || g.o.ort) + (g.l.length > 1 ? ' + ' + (g.l.length - 1) : ''); g.w = klemm(g.t.length * 3.6, 29, 66); } K.gruppen = G; K.pz = K.z;
}
function kartePins() {
  const K = Karte, H = $('kpins'), W = KWELT(K.z), a = K.pbasis, frisch = K.pz === null || K.pz >= PUNKTAB !== K.z >= PUNKTAB || Math.abs(K.z - K.pz) > (karteRuhig() ? 0 : .35); if (frisch) pinGruppen();
  if (!frisch && a?.z === K.z) { const x = (a.x - K.x) * W, y = (a.y - K.y) * W; if (Math.max(Math.abs(x), Math.abs(y)) < a.R - 30 && (a.R === PINRAND || !karteRuhig())) { H.style.transform = `translate(${Math.round(x * 2) / 2}px,${Math.round(y * 2) / 2}px)`; return; } }
  K.pbasis = { x: K.x, y: K.y, z: K.z }; H.style.transform = ''; const da = new Set(), R = a && a.z !== K.z && !karteRuhig() ? 40 : PINRAND; K.pbasis.R = R; const frei = K.pfrei ||= []; // weggelegte Nadeln werden wieder benutzt
  for (const g of K.gruppen) {
    const [x, y] = kBild(g.o.x, g.o.y), k = knopfVon(g.o); if (x < -R || y < -R || x > K.B + R || y > K.H + R + 70) continue; da.add(k); let b = K.pins.get(k);
    if (!b) { b = frei.pop(); if (b) b.hidden = false; else { b = neu('button', 'ko-pin'); b.type = 'button'; b.append(neu('img'), neu('span', 'ko-zahl'), neu('span', 'ko-name')); b.firstChild.draggable = false; b.firstChild.alt = ''; H.append(b); } K.pins.set(k, b); }
    if (b._g !== g) { b._g = g; const f = g.o.fs[0]; if (b._f !== f.id + f.k) { b._f = f.id + f.k; pinBild(f, b); } if (b._t !== g.t + '|' + g.n) { b._t = g.t + '|' + g.n; b.children[1].textContent = g.n; b.children[1].hidden = g.n < 2; b.children[2].textContent = g.t; b.setAttribute('aria-label', `${g.t}, ${karteZahl(g.n)}`); } b.classList.toggle('ko-grob', g.l.every(o => o.grob)); pinAn(b); }
    b.style.transform = `translate(${Math.round(x * 2) / 2}px,${Math.round(y * 2) / 2}px)`;
  }
  for (const [k, b] of K.pins) if (!da.has(k)) { K.pins.delete(k); b.hidden = true; b._f = ''; frei.push(b); }
}
const pinAn = b => { const K = Karte, g = b._g; b.classList.toggle('an', K.nur ? g.l.some(x => x.fs.some(f => K.nur.has(f.id))) : K.offen?.some(o => g.l.some(x => x.ort === o)) || false); };
const pinsMarkieren = () => { for (const b of Karte.pins.values()) pinAn(b); $('kpins').classList.toggle('blass', !!Karte.setzt); };
// Kleine Fassungen für die Nadeln: das 800er-Bild zu entpacken kostet mitten in der Bewegung zu viel. Verkleinert wird in Ruhe, eines nach dem anderen
const LEER = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==', PinBild = { fertig: new Map(), reihe: [], laeuft: false };
const pinBilderVor = () => { for (const o of Karte.orte.slice(0, 60)) { const f = o.fs[0], k = f.id + '/' + f.k; if (!PinBild.fertig.has(k)) PinBild.reihe.push({ f, k }); } pinBilder(); };
function pinBild(f, b) { const k = f.id + '/' + f.k, u = PinBild.fertig.get(k); if (u) { b.firstChild.src = u; return; } b.firstChild.src = LEER; PinBild.reihe.unshift({ f, k, b }); pinBilder(); }
async function pinBilder() {
  if (PinBild.laeuft) return; PinBild.laeuft = true;
  for (let q; (q = PinBild.reihe.shift());) {
    const passt = () => !q.b || !q.b.hidden && q.b._f === q.f.id + q.f.k; while (performance.now() - Karte.regung < 160) await new Promise(r => setTimeout(r, 80)); if (!passt()) continue; let u = PinBild.fertig.get(q.k);
    if (!u) try { const i = new Image(); i.src = bildK(q.f); await i.decode(); const s = Math.min(i.naturalWidth, i.naturalHeight), c = neu('canvas'); c.width = c.height = 144; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, (i.naturalWidth - s) / 2, (i.naturalHeight - s) / 2, s, s, 0, 0, 144, 144); u = URL.createObjectURL(await new Promise(r => c.toBlob(r, 'image/jpeg', .88))); PinBild.fertig.set(q.k, u); } catch { u = bildK(q.f); }
    if (q.b && passt()) q.b.firstChild.src = u;
  } PinBild.laeuft = false;
}
const karteZahl = n => n === 1 ? '1 Bild' : n + ' Bilder';

// ---------- Bewegen ----------
const karteRand = () => { const F = $('ktafel'), an = !F.hidden; return { r: (an && !mobil() ? F.offsetWidth : 0) + (an && mobil() ? 0 : 50), u: an && mobil() ? F.offsetHeight : 0, o: $('kzu').parentNode.offsetHeight }; };
function karteFlug(x, y, z, sofort) {
  Karte.rad = null; const K = Karte, von = { x: K.x, y: K.y, z: K.z }, t0 = performance.now(); cancelAnimationFrame(K.flug); z = klemm(z, 2, karteMax()); if (sofort || matchMedia('(prefers-reduced-motion:reduce)').matches) { Object.assign(K, { x, y, z }); return karteMalen(); }
  K.ziel = { x, y, z, bis: t0 + 420 }; const lauf = t => { const p = klemm((t - t0) / 420, 0, 1), e = 1 - (1 - p) ** 3; K.z = von.z + (z - von.z) * e; const a = KWELT(von.z), b = KWELT(z), q = Math.abs(z - von.z) < .01 ? e : (1 / KWELT(K.z) - 1 / a) / (1 / b - 1 / a); K.x = von.x + (x - von.x) * q; K.y = von.y + (y - von.y) * q; karteSofort(); if (p < 1) K.flug = requestAnimationFrame(lauf); }; K.flug = requestAnimationFrame(lauf);
}
// Alle diese Orte ins Bild, neben oder über dem offenen Feld
function karteZu(l, sofort, zmax = 8) {
  if (!l.length) return karteFlug(kx(10.4), ky(51.2), 5.6, sofort); const C = $('kmitte'), X = l.map(o => o.x), Y = l.map(o => o.y), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), d = Math.max(...Y), { r, u, o } = karteRand(), B = C.clientWidth - r, H = C.clientHeight - u - o;
  const z = Math.min(zmax, Math.log2(Math.max(60, B - 130) / 256 / Math.max(b - a, 1e-9)), Math.log2(Math.max(60, H - 170) / 256 / Math.max(d - c, 1e-9))), s = KWELT(klemm(z, 2, karteMax())); karteFlug((a + b) / 2 + r / 2 / s, (c + d) / 2 + ((u - o) / 2 - 26) / s, z, sofort);
}
function karteZoom(z, px, py, weich) { const K = Karte; cancelAnimationFrame(K.flug); K.rad = null; z = klemm(z, 2, karteMax()); const s = KWELT(K.z), t = KWELT(z), dx = px - K.B / 2, dy = py - K.H / 2, x = K.x + dx / s - dx / t, y = K.y + dy / s - dy / t; if (weich) return karteFlug(x, y, z); Object.assign(K, { x, y, z }); karteMalen(); }
// Mausrad: nicht springen, sondern der gewünschten Stufe zügig nachlaufen, der Punkt unter dem Zeiger bleibt stehen
function karteRad(dz, px, py) {
  const K = Karte, r = K.rad; if (r) { r.z = klemm(r.z + dz, 2, karteMax()); r.px = px; r.py = py; return; } cancelAnimationFrame(K.flug); const q = K.rad = { z: klemm(K.z + dz, 2, karteMax()), px, py, t: performance.now() - 16 };
  const lauf = t => { if (K.rad !== q) return; const d = q.z - K.z, fertig = Math.abs(d) < .004, alt = K.z; karteZoom(fertig ? q.z : K.z + d * (1 - Math.exp(-klemm(t - q.t, 4, 50) / 55)), q.px, q.py); q.t = t; karteSofort(); if (fertig || K.z === alt) return; K.rad = q; K.flug = requestAnimationFrame(lauf); }; K.flug = requestAnimationFrame(lauf);
}
{
  const M = $('kmitte'), F = new Map(); let z = null, bewegt = false, rahmen = null;
  const ort = e => { const r = F.size ? rahmen : M.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const anfang = () => { const l = [...F.values()], m = [0, 1].map(i => l.reduce((s, p) => s + p[i], 0) / l.length); z = l.length ? { n: l.length, m, d: l.length > 1 ? Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) || 1 : 0, x: Karte.x, y: Karte.y, z: Karte.z, vx: 0, vy: 0, t: performance.now(), l: m } : null; };
  M.addEventListener('pointerdown', e => { if (e.button || e.target.closest('.ko-fest')) return; cancelAnimationFrame(Karte.flug); Karte.rad = null; if (!F.size) { bewegt = false; rahmen = M.getBoundingClientRect(); } F.set(e.pointerId, ort(e)); anfang(); });
  M.addEventListener('pointermove', e => {
    if (!F.has(e.pointerId)) return; F.set(e.pointerId, ort(e)); const l = [...F.values()], m = [0, 1].map(i => l.reduce((s, p) => s + p[i], 0) / l.length); if (!bewegt && l.length < 2 && Math.hypot(m[0] - z.m[0], m[1] - z.m[1]) < 6) return;
    if (!bewegt) { bewegt = true; M.classList.add('greift'); } if (!M.hasPointerCapture(e.pointerId)) M.setPointerCapture(e.pointerId);
    const t = performance.now(), dt = Math.max(1, t - z.t); z.vx = z.vx * .5 + (m[0] - z.l[0]) / dt * .5; z.vy = z.vy * .5 + (m[1] - z.l[1]) / dt * .5; z.l = m; z.t = t;
    const K = Karte, zz = klemm(z.d ? z.z + Math.log2(Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) / z.d || 1) : z.z, 2, karteMax()), s = KWELT(z.z), n = KWELT(zz); K.z = zz; K.x = z.x + (z.m[0] - K.B / 2) / s - (m[0] - K.B / 2) / n; K.y = z.y + (z.m[1] - K.H / 2) / s - (m[1] - K.H / 2) / n; karteMalen();
  });
  const los = e => {
    if (!F.delete(e.pointerId)) return; const v = z; if (F.size) return anfang(); z = null; M.classList.remove('greift'); if (!bewegt || v.n > 1 || performance.now() - v.t > 60 || Math.hypot(v.vx, v.vy) < .1 || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    let { vx, vy } = v, vor = performance.now(); const lauf = t => { const dt = klemm(t - vor, 0, 40), s = KWELT(Karte.z); vor = t; Karte.x -= vx * dt / s; Karte.y -= vy * dt / s; vx *= .995 ** dt; vy *= .995 ** dt; karteSofort(); if (Math.hypot(vx, vy) > .03) Karte.flug = requestAnimationFrame(lauf); }; Karte.flug = requestAnimationFrame(lauf);
  };
  for (const t of ['pointerup', 'pointercancel']) M.addEventListener(t, los);
  M.addEventListener('wheel', e => { if (e.target.closest('.ko-fest')) return; e.preventDefault(); karteRad(-klemm(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * (e.ctrlKey ? .012 : .0035), ...ort(e)); }, { passive: false });
  M.addEventListener('dblclick', e => { if (!e.target.closest('.ko-pin,.ko-fest')) karteZoom(Karte.z + 1, ...ort(e), true); });
  // Nach dem Ziehen zählt das Loslassen nicht als Antippen
  M.addEventListener('click', e => { if (bewegt) { bewegt = false; e.stopPropagation(); return; } const b = e.target.closest('.ko-pin'); if (b) return pinTipp(b._g); if (!e.target.closest('.ko-fest') && Karte.offen) ortZu(); }, true);
  new ResizeObserver(() => { if (!karteAn()) return; karteMass(); Karte.pbasis = null; Karte.v++; karteMalen(); }).observe(M);
  addEventListener('keydown', e => {
    if (!karteAn() || !$('schau').hidden || $('fenster') || $('zwist') || e.ctrlKey || e.metaKey || e.altKey) return; const w = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], K = Karte;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if ($('kmehr').matches(':popover-open')) return $('kmehr').hidePopover(); K.setzt ? setzenEnde() : K.offen ? ortZu() : karteWeg(); } else if (w && !e.target.closest('#ktafel')) { e.preventDefault(); e.stopImmediatePropagation(); karteFlug(K.x + w[0] * 120 / KWELT(K.z), K.y + w[1] * 120 / KWELT(K.z), K.z); } else if ('+-'.includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); karteZoom(K.z + (e.key === '+' ? 1 : -1), K.B / 2, K.H / 2, true); }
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
  schliess(false); if (bearbeiten) umschalten(false); Karte.da = false; const s = history.state; if (!direkt) history.pushState({ karte: [] }, '', '#karte'); else if (!s?.karte) history.replaceState({ karte: [], direkt: 1 }, '', '#karte'); karteStand(); $('kzu').focus({ preventScroll: true, focusVisible: false });
}
function karteWeg() { const s = history.state; if (!s?.karte) return karteAus(); if (s.direkt) { history.replaceState(null, '', '#' + seitenName(seite)); return karteAus(); } history.go(s.karte.length ? -2 : -1); }
function karteAus() { if (!karteAn()) return; cancelAnimationFrame(Karte.flug); Karte.setzt = ''; Karte.offen = Karte.nur = null; $('karte').hidden = true; leiste(); }
// nur = Kennungen: nicht der ganze Ort, sondern die Bilder eines Aufnahmepunkts
const ortAuf = (l, nur) => { const s = history.state, n = { karte: l, ...(nur ? { nur } : {}), ...(s?.direkt ? { direkt: 1 } : {}) }; s?.karte?.length ? history.replaceState(n, '') : history.pushState(n, ''); karteStand(); }, ortZu = () => history.back();
// Bringt die Karte auf den Stand des Verlaufs
async function karteStand() {
  const s = history.state?.karte; if (!s || !karteDa()) { if (s) history.replaceState(null, '', '#' + HASH.bilder); return karteAus(); } const auf = !karteAn(), K = Karte; $('karte').hidden = false; if (auf) karteMass(); K.offen = s.length ? s : null; K.nur = K.offen && !alsGast() && history.state.nur ? new Set(history.state.nur) : null; if (K.offen) K.setzt = '';
  if (auf) { K.farben = null; $('ktafel').hidden = true; $('klaedt').hidden = !!K.daten; try { await karteHolen(); await karteOrte(); } catch (e) { $('klaedt').hidden = true; if (karteAn()) melden(e.message); return; } $('klaedt').hidden = true; if (!karteAn()) return; standorteAusOriginalen(); setTimeout(pinBilderVor, 600); }
  if (auf) K.pz = K.vor = null; karteFelder(); if (auf && !K.da) { K.da = true; K.offen ? karteZeigen(true) : karteZu(K.orte, true); } else if (K.offen) karteZeigen(auf); karteMalen();
}
// Den offenen Ort sichtbar halten, ohne unnötig zu springen
function karteZeigen(sofort) { const l = Karte.nur ? Karte.punkte.filter(o => o.fs.some(f => Karte.nur.has(f.id))) : Karte.orte.filter(o => Karte.offen.includes(o.ort)); if (l.length) { const { r, u, o: oben } = karteRand(), K = Karte, frei = l.every(o => { const [x, y] = kBild(o.x, o.y); return x > 40 && y > 70 + oben && x < K.B - r - 40 && y < K.H - u - 40; }); if (!frei || sofort || K.z < 6) karteZu(l, sofort, Math.max(K.z, 7)); } }
async function karteNeu() { if (!karteAn() || !Karte.daten) return; Karte.farben = null; await karteOrte(); Karte.pz = null; if (!karteAn()) return; if (Karte.offen && !Karte.setzt && !Karte.offen.some(n => [...Karte.orte, ...Karte.fehlt].some(o => o.ort === n))) return ortZu(); karteFelder(); karteMalen(); }

// ---------- Felder ----------
function karteFelder() {
  Karte.v++; pinsMarkieren(); const K = Karte, T = $('ktafel'), alt = T.scrollTop, L = $('klos'), S_ = $('ksetz'), mein = !alsGast(), n = K.fehlt.length; L.hidden = !mein || !n || !!K.setzt; L.textContent = n === 1 ? '1 Ort fehlt' : n + ' Orte fehlen'; L.onclick = () => { $('kmehr').hidePopover(); ortAuf(K.fehlt.map(o => o.ort)); };
  $('kgenau').hidden = !mein || !!K.setzt || !standorteFehlen().length; $('kmehrk').hidden = L.hidden && $('kgenau').hidden; // selten gebraucht, deshalb hinter einem Knopf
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

$('kzu').onclick = karteWeg; $('kgenau').onclick = () => { $('kmehr').hidePopover(); standortFenster(); }; $('kplus').onclick = () => karteZoom(Karte.z + 1, Karte.B / 2, Karte.H / 2, true); $('kminus').onclick = () => karteZoom(Karte.z - 1, Karte.B / 2, Karte.H / 2, true); $('kalle').onclick = () => { if (Karte.offen) ortZu(); setTimeout(() => karteZu(Karte.orte), Karte.offen ? 60 : 0); };
// Nach grossansicht.js und ordner.js: was die beiden beim Zurückgehen öffnen, steht dann schon im Verlauf
addEventListener('popstate', () => { if (!document.body.classList.contains('bereit')) return; const s = history.state; if (s?.karte) karteStand(); else if (!s?.schau && karteAn()) fluss(() => karteAus()); });
// Wechselt die Seite darunter, etwa zur Seite einer Art, macht die Karte Platz
new MutationObserver(() => { const s = history.state; if (!s?.karte && !s?.schau) karteAus(); }).observe(document.body, { attributes: true, attributeFilter: ['data-seite'] });
// Geänderte Angaben, neue Fotos oder ein anderes Design zeigt auch die offene Karte
neuzeichnen = (alt => ruhig => { alt(ruhig); karteNeu(); })(neuzeichnen);
