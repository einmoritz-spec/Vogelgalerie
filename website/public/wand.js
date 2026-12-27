// Kachelwand: Sortierung, vier Anordnungen, Untertitel, Anordnen per Ziehen
let seite = 'bilder', liste = [], bearbeiten = false, gewaehlt = null, zuschneiden = false;
const SORT = { eigen: 'Eigene Reihenfolge', neu: 'Neueste zuerst', alt: 'Älteste zuerst', name: 'Name A bis Z', ort: 'Ort', klein: 'Kleinste Art zuerst', gross: 'Größte Art zuerst', farbe: 'Farbe', zufall: 'Zufällig' };
const farbwert = f => { const [h, s, l] = f.farbe || [0, 0, 50]; return s < 12 ? 1000 + l : ((h + 20) % 360); };
const wuerfel = (id, saat) => { let h = saat * 2654435761 >>> 0; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 13; return Math.imul(h, 1274126177) >>> 0; };
function sortiert(l) {
  const r = new Map(S.reihe.map((id, i) => [id, i])), e = (a, b) => r.get(a.id) - r.get(b.id), n = (a, b) => ART[a.art].name.localeCompare(ART[b.art].name, 'de');
  const cmOder = (f, sonst) => ART[f.art].laenge ? mitte(ART[f.art]) : sonst;
  const v = { eigen: e, neu: (a, b) => zeitvon(b).localeCompare(zeitvon(a)) || e(a, b), alt: (a, b) => zeitvon(a).localeCompare(zeitvon(b)) || e(a, b), name: (a, b) => n(a, b) || e(a, b), ort: (a, b) => (a.ort || '~').localeCompare(b.ort || '~', 'de') || e(a, b), klein: (a, b) => cmOder(a, 1e4) - cmOder(b, 1e4) || n(a, b) || e(a, b), gross: (a, b) => cmOder(b, 0) - cmOder(a, 0) || n(a, b) || e(a, b), farbe: (a, b) => farbwert(a) - farbwert(b), zufall: (a, b) => wuerfel(a.id, S.saat) - wuerfel(b.id, S.saat) };
  return [...l].sort(v[S.sort] || e);
}
const quer = f => f.w > f.h;
// Steht der Name schon in der Überschrift, weil nur eine Art zu sehen ist oder nach Art gruppiert wird, braucht ihn nicht jedes Bild
let nameOben = false;
const eineArt = () => liste.length && liste.every(f => f.art === liste[0].art) ? ART[liste[0].art] : wahl.art.size === 1 ? ART[[...wahl.art][0]] : null;
const nachArtGruppiert = () => S.gruppe === 'art' && S.layout !== 'frei';
// Landschaften heißen nach ihrem Ort, „Landschaft“ steht nur da, wo keiner bekannt ist
const ortName = f => artFuer(f).ohne && f.ort ? f.ort : '';
const nameDa = () => !nameOben || !!eineArt()?.ohne;
const utAn = () => S.ut.an && (nameDa() && (S.ut.name || S.ut.lat) || S.ut.ort || S.ut.datum);
const seitenRand = () => innerWidth > 900 ? 40 : innerWidth >= 700 ? 24 : 16; // wie --rd in design.css
function rahmen(B) {
  const mob = B < 700, ut = utAn() && S.ut.lage === 'unter' ? (mob ? 27 : 32) + (zweizeilig ? 17 : 0) : 0, g = mob ? Math.round(S.abstand * .6) : S.abstand;
  const C = (mob ? [4, 3, 2, 1, 1] : B < 2000 ? [8, 6, 4, 3, 2] : [10, 8, 6, 4, 3])[S.gross + 2];
  return { mob, ut, g, C, rand: ut || g >= (mob ? 5 : 8) ? Math.max(g, seitenRand()) : 0 };
}
// Mosaik: G = groß über zwei Spalten, H = Hochformat, Q = zwei Querformate übereinander. Jede Reihe geht genau auf.
const REIHEN = {};
const reihen = C => REIHEN[C] ||= (function bau(n) { return n === 0 ? [''] : [...(n > 1 ? bau(n - 2).map(r => 'G' + r) : []), ...bau(n - 1).flatMap(r => ['H' + r, 'Q' + r])]; })(C).filter(r => r && !/HHHH|QQQ|GGG|QHQHQ/.test(r) || C < 4);
const SP = { G: 2, H: 1, Q: 1 }, ST = { G: 1, H: 1, Q: 2 };
function mosaik(fs, B, R) {
  const N = fs.length, C = R.C === 1 ? 1 : Math.max(2, Math.min(R.C, 2 * N)), g = R.g, sw = (B - g * (C - 1)) / C; if (C === 1) return spalte(fs, B, R);
  const hh = Math.min(sw * (C === 2 ? 1.42 : 1.38), innerHeight * .92), out = [], best = Array(N + 1).fill(null); best[N] = { k: 0 };
  const passend = (m, i) => {
    const pl = [...m].flatMap(t => Array(ST[t]).fill(t)); if (i + pl.length > N) return null; const frei = fs.slice(i, i + pl.length), wer = []; let k = 0;
    pl.forEach((t, p) => { const will = t !== 'H'; let j = frei.findIndex(f => f && quer(f) === will); if (j < 0) { j = frei.findIndex(f => f); k += t === 'G' ? 3 : 2; } else k += j * .15; wer[p] = frei[j]; frei[j] = null; });
    return { m, k: k + (/G/.test(m) ? (/^G.*G|GG/.test(m) && C < 6 ? .3 : 0) : .8), wer, n: pl.length };
  };
  const M = C > 6 ? reihen(C).filter((_, i) => i % (C > 8 ? 9 : 3) === 0 || C < 7) : reihen(C);
  for (let i = N - 1; i >= 0; i--) {
    for (const m of M) { const w = passend(m, i); if (!w || !best[i + w.n]) continue; const n = best[i + w.n], k = w.k + n.k + (n.m === m ? 2 : 0) + (i ? 0 : m[0] === 'G' ? 0 : 1.5); if (!best[i] || k < best[i].k) best[i] = { ...w, k, weiter: i + w.n }; }
    const n = best[i + 1], k = 4.5 + n.k + (quer(fs[i]) ? 0 : 4); if (!best[i] || k < best[i].k) best[i] = { m: 'V', wer: [fs[i]], n: 1, k, weiter: i + 1 };
  }
  let y = 0;
  for (let i = 0; i < N; i = best[i].weiter) {
    const b = best[i]; let x = 0, p = 0;
    if (b.m === 'V') { const f = b.wer[0], h = Math.min(B * f.h / f.w, Math.max(innerHeight * .82, 300)) + R.ut; out.push({ f, x: 0, y, w: B, h, s: [99, 2] }); y += h + g; continue; }
    const h = (b.m === 'G' ? Math.min(B * .74, innerHeight * .86) : hh) + R.ut;
    for (const t of b.m) { const w = sw * SP[t] + g * (SP[t] - 1); if (t === 'Q') { const q = (h - g) / 2; out.push({ f: b.wer[p++], x, y, w, h: q, s: [1, 1] }, { f: b.wer[p++], x, y: y + q + g, w, h: q, s: [1, 1] }); } else out.push({ f: b.wer[p++], x, y, w, h, s: t === 'G' ? [2, 2] : [1, 2] }); x += w + g; }
    y += h + g;
  }
  return { out, hoehe: y - g };
}
// Unter einer Überschrift mit nur ein paar Bildern: linksbündig in normaler Größe statt aufgeblasen
function wenige(fs, B, R) { const C = R.C, sw = (B - R.g * (C - 1)) / C, sp = fs.map(f => quer(f) ? 2 : 1), summe = sp.reduce((a, b) => a + b, 0); if (C < 3 || summe >= C) return null; const h = Math.min(sw * 1.38, innerHeight * .92) + R.ut; let x = 0; const out = fs.map((f, i) => { const w = sw * sp[i] + R.g * (sp[i] - 1), o = { f, x, y: 0, w, h, s: [sp[i], 2] }; x += w + R.g; return o; }); return { out, hoehe: h }; }
function spalte(fs, B, R) { let y = 0; const out = fs.map(f => { const h = Math.min(B * f.h / f.w, innerHeight * .9) + R.ut, o = { f, x: 0, y, w: B, h, s: [99, 2] }; y += h + R.g; return o; }); return { out, hoehe: y - R.g }; }
function raster(fs, B, R) {
  const C = R.C, sw = (B - R.g * (C - 1)) / C, h = sw * { quer: .7, quadrat: 1, hoch: 1.36 }[S.format] + R.ut;
  return { out: fs.map((f, i) => ({ f, x: (i % C) * (sw + R.g), y: Math.floor(i / C) * (h + R.g), w: sw, h, s: [1, 1] })), hoehe: Math.ceil(fs.length / C) * (h + R.g) - R.g };
}
// Ganze Bilder: nichts wird beschnitten, alle Reihen gleich breit
function ganz(fs, B, R) {
  const N = fs.length, T = Math.min(B / R.C * .95, innerHeight * .8), best = Array(N + 1).fill(null); best[N] = { k: 0 };
  for (let i = N - 1; i >= 0; i--) { let r = 0; for (let j = i; j < N && j < i + 14; j++) { r += fs[j].w / fs[j].h; const h = (B - R.g * (j - i)) / r, voll = h <= T * 1.7; const k = best[j + 1].k + (voll ? ((h - T) / T) ** 2 : j === N - 1 ? 1.2 : 9); if (!best[i] || k < best[i].k) best[i] = { k, bis: j + 1, h: voll ? h : T * 1.15 }; if (h < T * .5) break; } }
  let y = 0; const out = []; for (let i = 0; i < N; i = best[i].bis) { let x = 0; const h = best[i].h; for (let j = i; j < best[i].bis; j++) { const w = h * fs[j].w / fs[j].h; out.push({ f: fs[j], x, y, w, h: h + R.ut, s: quer(fs[j]) ? [1, 1] : [1, 2] }); x += w + R.g; } y += h + R.ut + R.g; }
  return { out, hoehe: y - R.g };
}
// Frei: jede Kachel hat ihre eigene Größe, Lücken schließen sich von selbst
const spanne = (f, C) => { const [w, h] = S.groesse[f.id] || (quer(f) ? [1, 1] : [1, 2]); return [Math.min(w, C), h]; };
function frei(fs, B, R) {
  const C = R.C, g = R.g, sw = (B - g * (C - 1)) / C, u = ((C === 1 ? sw * 1.4 : sw * (C === 2 ? 1.42 : 1.38)) + R.ut - g) / 2, feld = [], T = [];
  const leer = (r, c, w, h) => { for (let i = r; i < r + h; i++) for (let j = c; j < c + w; j++) if (j < 0 || j >= C || feld[i]?.[j]) return false; return true; }, setz = t => { for (let i = t.r; i < t.r + t.h; i++) { feld[i] ||= []; for (let j = t.c; j < t.c + t.w; j++) feld[i][j] = t; } };
  let start = 0;
  for (const f of fs) { const [w, h] = spanne(f, C); let t; for (let r = start; !t; r++) for (let c = 0; c <= C - w; c++) if (leer(r, c, w, h)) { t = { f, r, c, w, h }; break; } setz(t); T.push(t); while (feld[start] && Array.from({ length: C }, (_, j) => feld[start][j]).every(Boolean)) start++; }
  const Z = feld.length;
  for (let neuer = true, n = 0; neuer && n < 400; n++) { // Lücken: Nachbarkachel wächst hinein
    neuer = false;
    for (let r = 0; r < Z && !neuer; r++) for (let c = 0; c < C && !neuer; c++) if (!feld[r]?.[c]) {
      const l = feld[r]?.[c - 1], re = feld[r]?.[c + 1], o = feld[r - 1]?.[c], un = feld[r + 1]?.[c];
      if (l && leer(l.r, l.c + l.w, 1, l.h)) { l.w++; setz(l); neuer = true; } else if (re && leer(re.r, re.c - 1, 1, re.h)) { re.c--; re.w++; setz(re); neuer = true; }
      else if (o && leer(o.r + o.h, o.c, o.w, 1)) { o.h++; setz(o); neuer = true; } else if (un && leer(un.r - 1, un.c, un.w, 1)) { un.r--; un.h++; setz(un); neuer = true; }
    }
  }
  return { out: T.map(t => ({ f: t.f, x: t.c * (sw + g), y: t.r * (u + g), w: t.w * sw + (t.w - 1) * g, h: t.h * u + (t.h - 1) * g, s: spanne(t.f, C) })), hoehe: Z * (u + g) - g, sw, u };
}
const ART_DER = { mosaik, raster, ganz, frei };
let Lage = { out: [], hoehe: 0 };
// Passt Name + lateinischer Name irgendwo nicht nebeneinander, bekommt die ganze Wand zwei Zeilen
let zweizeilig = false;
const zusatz = f => [istJung(f) && (nameOben || !S.ut.name) && 'Juvenil', S.ut.ort && (nameOben && !nameDa() || !S.ut.name || !ortName(f)) && f.ort, S.ut.datum && f.jahr && zeittext(zeitvon(f))].filter(Boolean).join(', ');
const zuEng = o => { const a = artFuer(o.f), z = zusatz(o.f); return a.name.length * 7.4 + a.lat.length * 7 + 33 + (z ? z.length * 7 + 12 : 0) > o.w; };
function aufteilen(B) { zweizeilig = false; let l = aufbau(liste, B); if (utAn() && !nameOben && S.ut.name && S.ut.lat && l.out.some(zuEng)) { zweizeilig = true; l = aufbau(liste, B); } return l; }
function aufbau(fs, B) {
  const R = rahmen(B), b = B - 2 * R.rand, grp = S.gruppe && S.layout !== 'frei' && !(S.gruppe === 'art' && eineArt()) ? S.gruppe : ''; let y = R.rand && !R.ut ? R.rand : R.ut ? 4 : 0; const out = [], koepfe = []; let extra = {};
  const teile = grp ? [...fs.reduce((m, f) => { const k = wert[grp](f); m.has(k) || m.set(k, []); m.get(k).push(f); return m; }, new Map())] : [['', fs]];
  for (const [k, l] of teile) { if (!l.length) continue; if (grp) { koepfe.push({ t: ftext[grp](k), lat: grp === 'art' && ART[k].lat, y, x: Math.max(R.rand, seitenRand()) }); y += R.mob ? 54 : 78; } const e = (grp && S.layout === 'mosaik' && wenige(l, b, R)) || ART_DER[S.layout](l, b, R); extra = e; for (const o of e.out) out.push({ ...o, x: o.x + R.rand, y: o.y + y }); y += e.hoehe + Math.max(R.g, grp ? (R.mob ? 26 : 46) : 0); }
  return { ...extra, out, hoehe: y + (R.rand && !grp ? 0 : 0), R, koepfe };
}
// Ausschnitt so legen, dass der Vogel gut sitzt, oder wie von Hand gewählt
function schnitt(f, w, h) {
  const e = S.schnitt[f.id], s0 = Math.max(w / f.w, h / f.h), lim = (v, min) => Math.min(0, Math.max(min, v)); let cx, cy, s;
  if (e) { [cx, cy] = [e.x, e.y]; s = s0 * e.z; } else { let bw, bh; [cx, cy, bw, bh] = f.bx || [f.w / 2, f.h / 2, f.w * .5, f.h * .5]; s = S.layout === 'ganz' ? s0 : Math.max(s0, Math.min(.74 * w / bw, .74 * h / bh, s0 * 2.5, Math.max(1.25, s0))); }
  return { w: f.w * s, h: f.h * s, l: lim(w / 2 - cx * s, w - f.w * s), t: lim(h / 2 - cy * s, h - f.h * s), s, s0 };
}
const kacheln = new Map();
function untertitel(f) {
  const a = artFuer(f), u = neu('span', 'ut'), l = neu('span', 'ut1'), r = zusatz(f);
  if (S.ut.name && (!nameOben || nameDa() && ortName(f))) l.append(neu('b', '', ortName(f) || a.name)); if (S.ut.lat && a.lat && !nameOben) l.append(neu('i', '', a.lat)); if (l.firstChild) u.append(l); if (r) u.append(neu('span', 'ut2', r)); return u;
}
function kachel(f) {
  const k = neu('div', 'k'), b = neu('button', 'bild'), i = neu('img'); i.alt = ''; i.loading = 'lazy'; i.draggable = false; const satz = bildSatz(f); i.srcset = satz;
  b.append(i, neu('span', 'drauf')); b.setAttribute('aria-label', [artFuer(f).name, f.ort].filter(Boolean).join(', ')); const gr = neu('span', 'griff'); k.append(b, neu('span', 'ut'), gr); k.dataset.id = f.id; k._b = b; k._i = i; k._g = gr;
  b.onclick = () => { if (!bearbeiten) zeigen(f.id); }; k.addEventListener('pointerdown', e => bearbeiten && fassen(e, f, k)); $('wand').append(k); kacheln.set(f.id, k); return k;
}
function wand(ruhig) {
  const W = $('wand'), B = W.clientWidth; if (!B) return void wandTitel(eineArt()); /* Startseite ohne Bilderwand */ W.classList.toggle('ruhig', !!ruhig); W.style.setProperty('--ecken', S.ecken + 'px'); const eine = eineArt(); nameOben = !!eine || nachArtGruppiert(); Lage = aufteilen(B); W.classList.toggle('zwei', zweizeilig); const da = new Set(), an = utAn(), unter = an && S.ut.lage === 'unter';
  for (const { f, x, y, w, h } of Lage.out) {
    da.add(f.id); let k = kacheln.get(f.id), frisch = !k; k ||= kachel(f);
    if (frisch || k.classList.contains('weg')) { k.classList.add('ruhe'); setTimeout(() => k.classList.remove('ruhe'), 80); }
    if (Zug?.id !== f.id || !Zug.aktiv) k.style.transform = `translate(${x}px,${y}px)`; k.style.width = w + 'px'; k.style.height = h + 'px'; k.classList.remove('weg'); k._b.tabIndex = 0;
    if (k._satz !== f.k) { if (k._satz) k._i.srcset = bildSatz(f); k._satz = f.k; } const bh = h - Lage.R.ut, c = schnitt(f, w, bh); k._b.style.height = bh + 'px'; k._g.style.top = bh - 44 + 'px'; k._i.sizes = Math.round(c.w) + 'px'; Object.assign(k._i.style, { width: c.w + 'px', height: c.h + 'px', left: c.l + 'px', top: c.t + 'px' });
    k.children[1].replaceWith(unter ? untertitel(f) : neu('span', 'ut aus')); const d = k._b.lastChild; d.className = 'drauf' + (S.ut.wann === 'immer' ? ' fest' : ''); k.classList.toggle('schmal', w < 136); d.hidden = !an || unter || nameOben && !zusatz(f) && !(nameDa() && ortName(f)); d.replaceChildren(...(d.hidden ? [] : [untertitel(f)]));
    k.classList.toggle('dran', gewaehlt === f.id && bearbeiten); herzKachel(k, f);
  }
  for (const [id, k] of kacheln) if (!da.has(id)) { k.classList.add('weg'); k._b.tabIndex = -1; }
  W.querySelectorAll('.gk').forEach(e => e.remove()); for (const g of Lage.koepfe) { const h = neu('h2', 'gk', g.t); if (g.lat) h.append(neu('i', '', g.lat)); h.style.transform = `translate(${g.x}px,${g.y}px)`; W.append(h); }
  W.style.height = Math.max(0, Lage.hoehe) + 'px'; $('leer').hidden = liste.length > 0; if (!liste.length) { const f = gefiltert(); $('leer').firstChild.textContent = f ? 'Dazu gibt es noch keine Bilder.' : 'Noch keine Bilder.'; $('alle').hidden = !f && alsGast(); $('alle').textContent = f ? 'Alle zeigen' : 'Hochladen'; $('alle').onclick = () => { if (gefiltert()) { leeren(); neuzeichnen(); } else hochladenAuf(); }; }
  wandTitel(eine); gastKnopf();
}

// ---------- Anordnen ----------
let Zug = null;
// Aus der gezeigten Ansicht wird die eigene Anordnung, ohne dass etwas springt
function eigen(s) {
  if (s.layout === 'frei' && s.sort === 'eigen') return; const B = $('wand').clientWidth, gr = s.gruppe; s.gruppe = ''; const alle = sortiert(FOTOS.filter(sichtbar)), o = ART_DER[s.layout](gastGrenze(alle), B - 2 * rahmen(B).rand, rahmen(B)).out;
  if (s.layout !== 'frei') { s.groesse = {}; for (const x of o) s.groesse[x.f.id] = x.s; o.sort((a, b) => Math.abs(a.y - b.y) > 3 ? a.y - b.y : a.x - b.x); }
  s.reihe = [...new Set([...o.map(x => x.f.id), ...alle.map(f => f.id), ...s.weg])]; s.reihe.push(...[...(Gast.fotos || FOTOS), ...KORB.map(k => k.foto)].map(f => f.id).filter(i => !s.reihe.includes(i))); s.layout = 'frei'; s.sort = 'eigen';
}
function fassen(e, f, k) {
  if (e.button) return; const griff = e.target === k._g, r = k.getBoundingClientRect();
  if (zuschneiden && gewaehlt === f.id && !griff) return ausschnittZiehen(e, f, k);
  Zug = { id: f.id, k, x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, griff, aktiv: false, finger: e.pointerType === 'touch', px: e.clientX, py: e.clientY, p: e.pointerId };
  if (griff) { e.preventDefault(); los(); } else if (Zug.finger) Zug.uhr = setTimeout(los, 230);
}
function los() {
  if (!Zug) return; Verlauf.push(merk()); eigen(S); Zug.aktiv = true; gewaehlt = Zug.id; Zug.k.classList.add(Zug.griff ? 'zieht-gr' : 'zieht'); document.body.classList.add('zug'); if (Zug.finger) navigator.vibrate?.(12); liste = holen(); wand(); dock(); Zug.lauf = requestAnimationFrame(folgen);
}
function folgen() {
  if (!Zug?.aktiv) return; const W = $('wand').getBoundingClientRect(), z = Zug;
  if (!z.griff) { const rand = 80, v = z.py < rand + 60 ? -(rand + 60 - z.py) / 7 : z.py > innerHeight - rand - 70 ? (z.py - innerHeight + rand + 70) / 7 : 0; if (v) scrollBy(0, v); }
  if (z.griff) { // Größe ziehen
    const o = Lage.out.find(t => t.f.id === z.id), g = Lage.R.g, w = klemm(Math.round((z.px - W.left - o.x + g) / (Lage.sw + g)), 1, Lage.R.C), h = klemm(Math.round((z.py - W.top - o.y + g) / (Lage.u + g)), 1, 6), alt = S.groesse[z.id] || [];
    if (w !== alt[0] || h !== alt[1]) { S.groesse[z.id] = [w, h]; wand(); }
  } else {
    z.k.style.transform = `translate(${z.px - W.left - z.dx}px,${z.py - W.top - z.dy}px) scale(1.03)`; const x = z.px - W.left, y = z.py - W.top, t = Lage.out.find(o => x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h);
    if (!t || t.f.id === z.id) z.letzt = null; else if (t.f.id !== z.letzt) { z.letzt = t.f.id; const r = S.reihe, a = r.indexOf(z.id), b = r.indexOf(t.f.id); r.splice(a, 1); r.splice(b, 0, z.id); liste = holen(); wand(); }
  }
  z.lauf = requestAnimationFrame(folgen);
}
addEventListener('pointermove', e => { if (!Zug || e.pointerId !== Zug.p) return; Zug.px = e.clientX; Zug.py = e.clientY; if (!Zug.aktiv && Math.hypot(e.clientX - Zug.x0, e.clientY - Zug.y0) > (Zug.finger ? 9 : 5)) { if (Zug.finger) { clearTimeout(Zug.uhr); Zug = null; } else los(); } });
function ablegen(e) {
  if (!Zug || (e && e.pointerId !== Zug.p)) return; const z = Zug; clearTimeout(z.uhr); cancelAnimationFrame(z.lauf); Zug = null; document.body.classList.remove('zug');
  if (z.aktiv) { z.k.classList.remove('zieht', 'zieht-gr'); if (Verlauf.at(-1) === merk()) Verlauf.pop(); Speicher.merken(); neuzeichnen(); }
  else if (e?.type === 'pointerup') { zuschneiden = false; gewaehlt = gewaehlt === z.id ? null : z.id; wand(true); dock(); }
}
addEventListener('pointerup', ablegen); addEventListener('pointercancel', ablegen);
addEventListener('touchmove', e => { if (Zug?.aktiv || Schneid) e.preventDefault(); }, { passive: false });
$('wand').addEventListener('contextmenu', e => bearbeiten && e.preventDefault());

// Ausschnitt von Hand
let Schneid = null;
function ausschnittZiehen(e, f, k) {
  e.preventDefault(); const o = Lage.out.find(t => t.f.id === f.id), w = o.w, h = o.h - Lage.R.ut, c = schnitt(f, w, h), z = c.s / c.s0, m = { x: (w / 2 - c.l) / c.s, y: (h / 2 - c.t) / c.s }; Schneid = 1; k.classList.add('ruhe'); let erst = true;
  const zug = v => { if (erst) { Verlauf.push(merk()); erst = false; } S.schnitt[f.id] = { x: klemm(m.x - (v.clientX - e.clientX) / c.s, w / 2 / c.s, f.w - w / 2 / c.s), y: klemm(m.y - (v.clientY - e.clientY) / c.s, h / 2 / c.s, f.h - h / 2 / c.s), z }; wand(true); };
  const ende = () => { removeEventListener('pointermove', zug); removeEventListener('pointerup', ende); removeEventListener('pointercancel', ende); Schneid = null; k.classList.remove('ruhe'); Speicher.merken(); dock(); };
  addEventListener('pointermove', zug); addEventListener('pointerup', ende); addEventListener('pointercancel', ende);
}
function zoomen(id, z) { const f = FOTO[id], o = Lage.out.find(t => t.f.id === id), w = o.w, h = o.h - Lage.R.ut, c = schnitt(f, w, h); S.schnitt[id] = { x: (w / 2 - c.l) / c.s, y: (h / 2 - c.t) / c.s, z }; Speicher.merken(); wand(true); }
const zoomwert = id => { const o = Lage.out.find(t => t.f.id === id); if (!o) return 1; const c = schnitt(FOTO[id], o.w, o.h - Lage.R.ut); return c.s / c.s0; };
const holen = () => seite === 'alben' ? albumFotos(albumVon(Album.id)) : seite === 'art' ? artFotos(Artseite.id) : gastGrenze(ohneBuehne(sortiert(FOTOS.filter(f => sichtbar(f) && passt(f)))));
