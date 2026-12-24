// Die vier Plakatvorlagen. Jede liefert ein Blatt als Liste von Bildern, Texten und Flächen in Millimetern, gedacht für 297 mm kurze Seite.
// A4, A3 und A2 sind dasselbe Blatt in anderer Größe, deshalb verrutscht beim Wechsel nichts.
const PAPIERE = { A5: [148, 210], A4: [210, 297], A3: [297, 420], A2: [420, 594], A1: [594, 841], '30 × 40': [300, 400], '50 × 70': [500, 700] };
const papierMass = p => { const [a, b] = Array.isArray(p.papier) ? [...p.papier].sort((x, y) => x - y) : PAPIERE[p.papier] || PAPIERE.A3; return p.quer ? [b, a] : [a, b]; };
const hellwert = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return (r * .3 + g * .59 + b * .11) / 255; };
const PGRUND = { tafel: 'papier', raster: '#edeee9', fotos: '#161615', titel: '#f3f1ec' };
const pfarben = g => g === 'papier' ? { t: '#3a2c1c', l: '#5b4a34', hell: true } : hellwert(g) > .5 ? { t: '#1c1f21', l: '#5d6366', hell: true } : { t: '#f1eee8', l: '#a39d92', hell: false };

const Vorlagen = (() => {
  const text = (t, f, s, x, y, c, al = 0, z = {}) => ({ a: 'text', t, f, s, x, y, c, al, sperr: 0, ...z });
  const flaeche = (x, y, w, h, c, l) => ({ a: 're', x, y, w, h, c, l });
  // Überschrift und Unterzeile. Zu lange Überschriften werden kleiner, sehr lange zweizeilig.
  function kopf(p, o) {
    const aus = []; let y = o.y; const T = p.T.trim(), U = p.U.trim();
    if (T) {
      const f = t => o.b / Satz.breite(t, 'n', 1, o.sperr), w = T.split(/\s+/); let zeilen = [T], s = Math.min(o.s, f(T));
      if (s < o.s * .66 && w.length > 1) { let best = null; for (let i = 1; i < w.length; i++) { const z = [w.slice(0, i).join(' '), w.slice(i).join(' ')], k = Math.min(o.s * .8, ...z.map(f)); if (!best || k > best.k) best = { k, z }; } if (best.k > s * 1.15) { zeilen = best.z; s = best.k; } }
      for (const z of zeilen) { aus.push(text(z, 'n', s, o.x, Satz.grund(y, 'n', s), o.c, o.al, { sperr: o.sperr, r: 'titel' })); y += s * 1.02; } y += o.s * o.luft;
    }
    if (U) { const s = Math.min(o.us, o.b / Satz.breite(U, o.uf, 1)); aus.push(text(U, o.uf, s, o.x, Satz.grund(y, o.uf, s), o.uc, o.al, { r: 'titel' })); y += s * 1.1; }
    return { aus, y: T || U ? y : null };
  }
  const zeilenVon = (f, a, T) => [...(T.name ? [['n', 1, a.name, 0]] : []), ...(T.lat && a.lat ? [['i', .78, a.lat + (T.autor && a.autor ? ' ' + a.autor : '') + (f.zusatz ? ', ' + f.zusatz : ''), 0]] : []), ...(T.cm && a.laenge ? [['n', .72, laenge(a), .12]] : []), ...(T.ort && ortszeit(f) ? [['n', .72, ortszeit(f), .12]] : [])];
  const ortszeit = f => [f.ort, f.jahr].filter(Boolean).join(' ');
  // Beschriftung wie auf den alten Tafeln: Name, darunter kursiv lateinisch, darunter die Größe
  function schildMass(f, a, T, fs) { const z = zeilenVon(f, a, T); return [Math.max(4, ...z.map(([s, g, t]) => Satz.breite(t, s, g * fs))), z.reduce((h, [, g, , l]) => h + g * fs * (1.12 + l), 0)]; }
  function schild(f, a, T, fs, x, y, al, c, l = c) { const aus = []; for (const [s, g, t, luft] of zeilenVon(f, a, T)) { y += luft * g * fs; aus.push(text(t, s, g * fs, x, Satz.grund(y, s, g * fs, 1.12), s === 'n' && g === 1 ? c : l, al, { i: f.id, r: 'schild' })); y += g * fs * 1.12; } return aus; }
  const vogel = (f, x, y, w, h, hell, sp) => ({ a: 'bild', i: f.id, k: 't', r: 'vogel', x, y, w, h, bx: x, by: y, bw: w, bh: h, mal: hell, sp: !!sp });

  // ---------- Echte Größe ----------
  const EIN = 1000 / 257; // Rechenpunkte des Anordners je Millimeter
  function tafelRaum(p, W, H) { const k = kopf(p, { x: W / 2, y: 21, b: W - 56, s: 23, sperr: -.01, al: .5, luft: .13, us: 7.2, uf: 'i' }), oben = k.y ? Math.max(k.y + 9, 46) : p.text.rahmen ? 22 : 14, rand = p.text.rahmen ? 20 : 14, unten = (p.text.leiste ? 31 : rand) + 0; return { x: rand, y: oben, b: W - 2 * rand, h: H - oben - unten }; }
  const tafelSchrift = (p, n) => (n > 60 ? 2.7 : n > 44 ? 3.1 : n > 32 ? 3.6 : n > 12 ? 4.37 : n > 6 ? 5 : 5.8) * p.schrift;
  // Gleicher Maßstab, aber in Spalten und Zeilen
  function gitter(l, o, spalten) {
    let best = null; for (let C = spalten || 1; C <= (spalten || Math.min(l.length, 12)); C++) {
      const z = []; for (let i = 0; i < l.length; i += C) z.push(l.slice(i, i + C)); const cw = o.B / C, lab = Math.max(...l.map(v => v.schild[1])), hoch = z.reduce((a, r) => a + Math.max(...r.map(v => v.h)), 0), s = Math.max(.5, Math.min(o.smax, (o.H - z.length * (lab + 30)) / hoch, ...l.map(v => cw * .9 / v.w)));
      const voll = Math.max(...l.map(v => v.schild[0])) / cw, k = s * (voll > .97 ? .5 / voll : 1) * (.8 + .2 * z.at(-1).length / C); if (!best || k > best.k) best = { k, z, cw, s, lab, luft: Math.max(0, o.H - z.length * (lab + 30) - hoch * s) / z.length };
    }
    const { z, cw, s, lab, luft } = best, v = {}; let y = 0; for (const r of z) { y += luft / 2 + 16 + Math.max(...r.map(e => e.h)) * s; r.forEach((e, i) => { v[e.id] = [(i + .5 + (o.B / cw - r.length) / 2) * cw / s, y / s - e.h / 2, 0, e.h / 2 + 5 / s, '']; }); y += lab + 14 + luft / 2; } return { s, b: o.B / s, h: o.H / s, f: o.fs / s, v };
  }
  function tafel(p, W, H, hole) {
    const c = pfarben(p.G), l = p.L, R = tafelRaum(p, W, H), fs = tafelSchrift(p, l.length), aus = [], felder = {}, T = { ...p.text, autor: true };
    if (p.text.rahmen) aus.push(flaeche(10.45, 10.45, W - 20.9, H - 20.9, c.t + 'b0', .9), flaeche(12.35, 12.35, W - 24.7, H - 24.7, c.t + 'b0', .3));
    aus.push(...kopf(p, { x: W / 2, y: 21, b: W - 56, s: 23, sperr: -.01, al: .5, luft: .13, us: 7.2, uf: 'i', c: c.t, uc: c.t }).aus); if (!l.length) return { aus, felder };
    const an = p.anord || 'verteilt', schl = `${Math.round(R.b)}x${Math.round(R.h)}`, o = { B: R.b * EIN, H: R.h * EIN, mob: false, leiste: false, fs: fs * EIN, smin: 1.2, smax: 4000 };
    const vl = l.map(f => { const a = ART[f.art], [w, h] = mitMass(f), [lb, lh] = schildMass(f, a, T, fs); return { id: f.id, um: f.um, cm: mitte(a), f, a, w, h, spiegel: !!p.spiegel[f.id], schild: [lb * EIN + 4, lh * EIN + 2] }; });
    // Von Hand gelegt gilt nur für dieses Seitenverhältnis; neue Tiere kommen an eine freie Stelle
    let P = p.fest?.tafel?.schl === an + schl ? p.fest.tafel.P : null; if (P) { const neue = vl.filter(v => !P.v[v.id]); if (neue.length) P = Anordnen.nachsetzen(P, vl.filter(v => P.v[v.id]), neue, { ...o, B: P.b * P.s }); }
    else if (an === 'raster') P = gitter(p.sortiert(vl.map(v => v.f)).map(f => vl.find(v => v.f === f)), o, p.spalten?.tafel); else P = hole(an === 'reihe' ? 'gereiht' : 'verteilt', vl, o); if (!P) return null;
    const m = Math.min(R.b / P.b, R.h / P.h), z = p.mass || 1, x0 = R.x + (R.b - P.b * m) / 2, y0 = R.y + (R.h - P.h * m) / 2, schilder = [], vorn = p.vorn || [];
    for (const v of [...vl].sort((a, b) => vorn.indexOf(a.id) - vorn.indexOf(b.id))) {
      const q = P.v[v.id], w = v.w * m * z, h = v.h * m * z, cx = x0 + q[0] * m, cy = y0 + q[1] * m, by = q[3] ?? v.h / 2 + P.f * .3; aus.push(vogel(v.f, cx - w / 2, cy - h / 2, w, h, c.hell, v.spiegel)); felder[v.id] = [cx - w / 2, cy - h / 2, w, h];
      schilder.push(...schild(v.f, v.a, T, fs, cx + q[2] * m * z, cy + by * m * z + (q[4] ? 0 : fs * .24), { li: 0, re: 1 }[q[4]] ?? .5, c.t));
    }
    aus.push(...schilder); if (p.text.leiste) aus.push(...leiste(m * z, W, H - 24, c.t));
    return { aus, felder, P, m, x0, y0, schl: an + schl };
  }
  // Maßstab: m = Millimeter auf dem Blatt je Zentimeter in echt
  function leiste(m, W, y, c, x = W / 2) { const { st, n } = Anordnen.leisteFuer(m * EIN, W * EIN * .5, false), u = st * m, x0 = x - n * u / 2, [fk, eh] = st * n < 2 ? [10, 'mm'] : st >= 50 ? [.01, 'm'] : [1, 'cm'], aus = []; for (let i = 0; i < n; i++) aus.push(i % 2 ? flaeche(x0 + i * u, y + .125, u, .85, c, .25) : flaeche(x0 + i * u, y, u, 1.1, c)); for (let i = 0; i <= n; i++) aus.push(text(zahlDe(i * st * fk) + (i === n ? ' ' + eh : ''), 'n', 3.4, x0 + i * u, Satz.grund(y + 2.2, 'n', 3.4, 1.12), c, .5)); return aus; }

  // ---------- Raster ----------
  function raster(p, W, H) {
    const c = pfarben(p.G), l = p.sortiert(p.L), aus = [], felder = {}, k = kopf(p, { x: 17.5, y: 19, b: W - 35, s: 34, sperr: -.02, al: 0, luft: .2, us: 6, uf: 'm', c: c.t, uc: c.l }), X = 18, Y = k.y ? k.y + 13 : 20, B = W - 36 + 7, HH = H - Y - 10; aus.push(...k.aus); if (!l.length) return { aus, felder };
    let C = p.spalten?.raster, best = null; if (!C) for (let n = 1; n <= 12; n++) { const r = Math.ceil(l.length / n), w = B / n - 7, h = HH / r - 6, voll = (l.length - (r - 1) * n) / n, g = Math.min(w, (h - 15) * 1.5) * (w < 34 ? w / 34 : 1) * (.72 + .28 * voll); if (h > 12 && (!best || g > best.g)) best = { g, n }; } C ||= best?.n || Math.ceil(Math.sqrt(l.length)); C = Math.min(C, l.length);
    const R = Math.max(Math.ceil(l.length / C), 1), cw = B / C, ch = Math.min(HH / R, cw * 1.25), w = cw - 7, t = klemm(Math.min(w / 66, (ch - 6) / 38), .5, 1.35) * p.schrift, T = p.text, kopfh = (T.name || T.cm ? 5.1 * t : 0) + (T.lat ? 5.4 * t : 0) + (T.ort ? 4.6 * t : 0) + 2.2, bw = w * .87, bh = ch - 6 - kopfh - 2.5;
    const gleich = p.gleich && l.every(f => f.ok) ? Math.min(...l.map(f => { const [a, b] = mitMass(f); return Math.min(bw / a, bh / b); })) : 0;
    // Jede Reihe steht auf einer Linie; bleibt darüber viel frei, rückt die ganze Reihe zur Mitte
    const hoehe = f => { const r = f.tafel[2] / f.tafel[3]; return (gleich ? mitMass(f)[0] * gleich : Math.min(bw, bh * r)) / r; }, hebung = Array.from({ length: R }, (_, j) => Math.max(0, bh - Math.max(...l.slice(j * C, j * C + C).map(hoehe))) * .5);
    l.forEach((f, i) => {
      const a = ART[f.art], x = X + i % C * cw, y = Y + Math.floor(i / C) * ch, hand = p.hand[f.id] || {}, r = f.tafel[2] / f.tafel[3], s = gleich ? mitMass(f)[0] * gleich : Math.min(bw, bh * r) * (hand.z || 1), iw = s, ih = s / r, ix = x + (w - iw) / 2 + (hand.x || 0), iy = y + ch - 6 - hebung[Math.floor(i / C)] - ih + (hand.y || 0);
      aus.push(flaeche(x, y, w, .25, c.t + '55')); let ty = y + 2.2; const cmt = T.cm && a.laenge ? laenge(a) : '', cb = cmt ? Satz.breite(cmt, 'm', 3.7 * t) + 2 : 0, eng = (s, f, z, b) => Math.min(z, b / Satz.breite(s, f, 1));
      if (T.name) { const s = eng(a.name, 'h', 4.1 * t, w - cb); aus.push(text(a.name, 'h', s, x, Satz.grund(ty, 'h', 4.1 * t, 1.25), c.t, 0, { i: f.id, r: 'schild' })); } if (cmt) aus.push(text(cmt, 'm', 3.7 * t, x + w, Satz.grund(ty, 'm', 3.7 * t, 1.4), c.l, 1, { i: f.id, r: 'schild' })); if (T.name || cmt) ty += 5.1 * t;
      if (T.lat && a.lat) aus.push(text(a.lat, 'i', eng(a.lat, 'i', 4.5 * t, w), x, Satz.grund(ty, 'i', 4.5 * t, 1.2), c.l, 0, { i: f.id, r: 'schild' })); if (T.lat) ty += 5.4 * t; if (T.ort && ortszeit(f)) aus.push(text(ortszeit(f), 'm', 3.3 * t, x, Satz.grund(ty, 'm', 3.3 * t, 1.4), c.l, 0, { i: f.id, r: 'schild' }));
      aus.push(vogel(f, ix, iy, iw, ih, c.hell, p.spiegel[f.id])); felder[f.id] = [ix, iy, iw, ih];
    });
    return { aus, felder, zellen: l.map((f, i) => ({ i: f.id, x: X + i % C * cw, y: Y + Math.floor(i / C) * ch, w, h: ch })), C };
  }

  // ---------- Fotos ----------
  // Ausschnitt eines Fotos in einem Feld: von Hand gewählt oder so, dass das Tier gut sitzt
  function ausschnitt(f, x, y, w, h, e, eng = .62) {
    const s0 = Math.max(w / f.w, h / f.h); let cx, cy, s; if (e) { cx = e.x; cy = e.y; s = s0 * e.z; } else { let bw, bh; [cx, cy, bw, bh] = f.bx || [f.w / 2, f.h / 2, f.w * .5, f.h * .5]; s = Math.max(s0, Math.min(eng * w / bw, eng * h / bh, s0 * 1.9)); }
    const bw = f.w * s, bh = f.h * s, bx = Math.min(0, Math.max(w - bw, w / 2 - cx * s)), by = Math.min(0, Math.max(h - bh, h / 2 - cy * s)); return { a: 'bild', i: f.id, k: 'g', r: 'foto', x, y, w, h, bx: x + bx, by: y + by, bw, bh, s, s0 };
  }
  const zufall = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // Mosaik: viele zufällige Aufteilungen, gewonnen hat die, bei der am wenigsten abgeschnitten wird und keine Kachel winzig ist
  function mosaik(l, B, H, g, saat, gross) {
    const n = l.length, z = zufall(saat * 7919 + n), ar = l.map(f => klemm(f.w / f.h, .55, 2.1)), ziel = Math.log(B / H); let best = null;
    const bau = ids => { if (ids.length === 1) return { i: ids[0], r: ar[ids[0]] }; const k = ids.length < 4 ? 1 + Math.floor(z() * (ids.length - 1)) : klemm(Math.round(ids.length * (.3 + z() * .4)), 1, ids.length - 1), a = bau(ids.slice(0, k)), b = bau(ids.slice(k)), q = z() < .5; return { q, a, b, r: q ? a.r + b.r : 1 / (1 / a.r + 1 / b.r) }; };
    const lege = (t, x, y, w, h, aus) => { if (t.i != null) { aus[t.i] = [x, y, w, h]; return aus; } if (t.q) { const v = (w - g) * t.a.r / (t.a.r + t.b.r); lege(t.a, x, y, v, h, aus); lege(t.b, x + v + g, y, w - v - g, h, aus); } else { const v = (h - g) / t.a.r / (1 / t.a.r + 1 / t.b.r); lege(t.a, x, y, w, v, aus); lege(t.b, x, y + v + g, w, h - v - g, aus); } return aus; };
    const ids = l.map((_, i) => i), mittel = B * H / l.reduce((s, f) => s + (gross.includes(f.id) ? 2.6 : 1), 0);
    for (let v = 0; v < (n > 40 ? 1500 : 5000); v++) {
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(z() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; } const t = bau(ids), d = Math.abs(Math.log(t.r) - ziel); if (best && d * 5 > best.k) continue; const F = lege(t, 0, 0, B, H, []); let k = d * 5;
      F.forEach(([, , w, h], i) => { if (w < 6 || h < 6) k += 50; const a = Math.log(w * h / mittel / (gross.includes(l[i].id) ? 2.6 : 1)); k += (a < 0 ? 1.7 : .9) * a * a / n * 3 + Math.log(w / h / ar[i]) ** 2 * 8 / n; }); if (!best || k < best.k) best = { k, F };
    }
    return best.F;
  }
  function gleiche(l, B, H, g, C) { const n = l.length; if (!C) { let b = null; for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), w = (B - g * (c - 1)) / c, h = (H - g * (r - 1)) / r, k = Math.abs(Math.log(w / h / 1.4)) + (r * c - n) * .06; if (!b || k < b.k) b = { k, c }; } C = b.c; } C = Math.min(C, n); const R = Math.ceil(n / C), h = (H - g * (R - 1)) / R; return l.map((_, i) => { const r = Math.floor(i / C), m = r === R - 1 ? n - r * C : C, w = (B - g * (m - 1)) / m; return [(i - r * C) * (w + g), r * (h + g), w, h]; }); }
  // Ganze Bilder, nichts beschnitten, Reihen mittig
  function ganze(l, B, H, g, C) {
    const ar = l.map(f => f.w / f.h), n = l.length; let best = null;
    for (let R = 1; R <= n; R++) { if (C && R !== Math.max(1, Math.ceil(n / C))) continue; const soll = ar.reduce((a, b) => a + b, 0) / R, z = []; let r = [], s = 0; ar.forEach((a, i) => { if (r.length && z.length < R - 1 && s + a / 2 > soll) { z.push(r); r = []; s = 0; } r.push(i); s += a; }); z.push(r); const hs = z.map(r => (B - g * (r.length - 1)) / r.reduce((a, i) => a + ar[i], 0)), sum = hs.reduce((a, b) => a + b, 0), f = Math.min(1, (H - g * (z.length - 1)) / sum), k = Math.min(...hs) * f * (f < 1 ? f : 1); if (!best || k > best.k) best = { k, z, hs, f }; }
    const aus = []; let y = (H - best.hs.reduce((a, b) => a + b * best.f, 0) - g * (best.z.length - 1)) / 2; best.z.forEach((r, j) => { const h = best.hs[j] * best.f, w = r.reduce((a, i) => a + ar[i] * h, 0) + g * (r.length - 1); let x = (B - w) / 2; for (const i of r) { aus[i] = [x, y, ar[i] * h, h]; x += ar[i] * h + g; } y += h + g; }); return aus;
  }
  function fotos(p, W, H) {
    const c = pfarben(p.G), l = p.L, aus = [], felder = {}, k = kopf(p, { x: 13.5, y: 20, b: W - 28, s: 32, sperr: -.02, al: 0, luft: .18, us: 6, uf: 'm', c: c.t, uc: c.l }), X = 14, Y = k.y ? k.y + 14 : 14, B = W - 28, HH = H - Y - 14, g = p.abstand ?? 3.2, T = p.text; aus.push(...k.aus); if (!l.length) return { aus, felder };
    const an = p.anord || 'mosaik', schl = an + (p.spalten?.fotos || '') + 'x' + Math.round(B) + 'x' + Math.round(HH) + 'x' + g + 'n' + l.length, fest = p.fest?.fotos?.schl === schl && l.every(f => p.fest.fotos.v[f.id]) ? p.fest.fotos.v : null;
    const F = fest ? l.map(f => fest[f.id]) : an === 'mosaik' ? merkMosaik([schl, p.saat || 1, p.gross.join(), l.map(f => f.id)].join(), () => mosaik(l, B, HH, g, p.saat || 1, p.gross)) : an === 'gleich' ? gleiche(l, B, HH, g, p.spalten?.fotos) : ganze(l, B, HH, g, p.spalten?.fotos), t = klemm(Math.sqrt(B * HH / l.length) / 70, .62, 1.35) * p.schrift, texte = [], zellen = [];
    l.forEach((f, i) => {
      const [x, y, w, h] = F[i], a = ART[f.art], b = ausschnitt(f, X + x, Y + y, w, h, p.schnitt[f.id]), s = 3.1 * t, z = []; zellen.push({ i: f.id, x: b.x, y: b.y, w, h, f: F[i] }); let bx = b.x + 3 * t, frei = w - 6 * t; const by = b.y + h - 2.6 * t;
      const dazu = (tx, sa, gr, co) => { const br = Satz.breite(tx, sa, gr); if (br > frei) return false; z.push(text(tx, sa, gr, bx, by, co, 0, { i: f.id, r: 'schild' })); bx += br + 1.6 * t; frei -= br + 1.6 * t; return true; };
      if (!a.ohne) { let ok = true; if (T.name) ok = dazu(a.name, 'm', s, '#e9e5dc'); if (ok && T.lat && a.lat) ok = dazu(a.lat, 'i', s * 1.13, '#d5cfc4'); if (ok && T.cm && a.laenge) dazu(laenge(a), 'm', s * .94, '#d5cfc4'); }
      if (T.ort && ortszeit(f)) { const br = Satz.breite(ortszeit(f), 'm', s * .94); if (br < frei) z.push(text(ortszeit(f), 'm', s * .94, b.x + w - 3 * t, by, '#d5cfc4', 1, { i: f.id, r: 'schild' })); }
      if (z.length) b.dunkel = { von: 'unten', h: Math.min(h, 13.5 * t), c: [0, 0, 0], a: .667 }; aus.push(b); texte.push(...z); felder[f.id] = [b.x, b.y, w, h];
    });
    aus.push(...texte); return { aus, felder, zellen, schl };
  }
  const merkM = new Map(); function merkMosaik(s, f) { let v = merkM.get(s); if (!v) { if (merkM.size > 40) merkM.clear(); merkM.set(s, v = f()); } return v; }

  // ---------- Titelbild ----------
  // So auf Zeilen verteilen, dass der gemeinsame Maßstab möglichst groß wird
  function zeilen(l, b, h, lab, luft) {
    let best = null; for (let R = 1; R <= l.length; R++) {
      for (const al of [0, .4, 1, 3, 40]) {
      // al: wie stark die Anzahl je Zeile zählt, nicht nur die Breite der Tiere
      const mi = al * l.reduce((a, v) => a + v.w, 0) / l.length, ges = l.reduce((a, v) => a + v.w + mi, 0); let z = [[]], s = 0; for (const v of l) { if (z.at(-1).length && z.length < R && s + (v.w + mi) / 2 > ges / R) { z.push([]); s = 0; } z.at(-1).push(v); s += v.w + mi; }
      const S = Math.min(...z.map(r => (b - luft * (r.length - 1)) / r.reduce((a, v) => a + v.w, 0)), (h - z.length * lab) / z.reduce((a, r) => a + Math.max(...r.map(v => v.h)), 0), ...z.map(r => { const m = Math.max(...r.map(v => v.lb)); return r.length * m > b * 1.02 ? .001 : 1e9; })), an = z.map(r => r.length), k = S * (.35 + .65 * Math.min(...an) / Math.max(...an)); if (S > 0 && (!best || k > best.k)) best = { S, z, k };
    } } return best || { S: .1, z: [l] };
  }
  function titel(p, W, H) {
    const c = pfarben(p.G), quer = W > H, aus = [], felder = {}, l = p.sortiert(p.L), an = p.bildhoehe || .53, D = quer ? [0, 0, W * (an - .03), H] : [0, 0, W, H * an], g = p.titelfoto, T = p.text, bei = quer ? [D[2], 0, W - D[2], H] : [0, D[3], W, H - D[3]]; let hero = null;
    if (g) { const U = p.BL; hero = ausschnitt(g, -U, -U, D[2] + (quer ? U : 2 * U), D[3] + (quer ? 2 * U : U), p.titelbild?.schnitt, .72); hero.r = 'titelbild'; hero.i = 'titelbild'; hero.f = g.id; hero.dunkel = p.T || p.U ? { von: 'oben', h: p.BL + D[3] * (quer ? .34 : .42), c: [10, 26, 42], a: .6 } : null; aus.push(hero); } else aus.push({ ...flaeche(...D, c.hell ? '#d9d6cf' : '#2a2a28'), r: 'titelbild', i: 'titelbild' }); felder.titelbild = D;
    aus.push(...kopf(p, { x: 17, y: 20, b: D[2] - 34, s: 33, sperr: -.02, al: 0, luft: .14, us: 6, uf: 'm', c: '#ffffff', uc: '#ffffffd9' }).aus); if (!l.length) return { aus, felder };
    let fs = 5.4 * p.schrift * (l.length > 24 ? .6 : l.length > 14 ? .74 : l.length > 8 ? .88 : 1), Z, lab; const rx = quer ? 14 : 22, vl = l.map(f => { const [w, h] = mitMass(f); return { f, a: ART[f.art], w, h }; }), oben = quer ? 20 : 15, unten = T.leiste ? 20 : 12;
    for (let i = 0; i < 7; i++) { for (const v of vl) [v.lb, v.lh] = schildMass(v.f, v.a, T, fs); lab = Math.max(...vl.map(v => v.lh)) + 3.4 + fs * 1.1; Z = zeilen(vl, bei[2] - 2 * rx, bei[3] - oben - unten, lab, 7); if (Z.S > .002 && Z.z.every(r => r.reduce((a, v) => a + Math.max(v.w * Z.S, v.lb), 0) + 4 * (r.length - 1) <= bei[2] - 2 * rx)) break; fs *= .86; }
    const S = Z.S, hoch = Z.z.reduce((a, r) => a + Math.max(...r.map(v => v.h)) * S + lab, 0); let y = bei[1] + oben + Math.max(0, (bei[3] - oben - unten - hoch) / 2);
    for (const r of Z.z) { const h = Math.max(...r.map(v => v.h)) * S, br = r.map(v => Math.max(v.w * S, v.lb)), rest = bei[2] - 2 * rx - br.reduce((a, b) => a + b, 0), fr = r.length > 1 ? Math.min(rest / (r.length - 1), bei[2] * .16) : 0; let x = bei[0] + rx + (rest - fr * (r.length - 1)) / 2; r.forEach((v, i) => { const w = v.w * S, cx = x + br[i] / 2; aus.push(vogel(v.f, cx - w / 2, y + h - v.h * S, w, v.h * S, c.hell, p.spiegel[v.f.id])); felder[v.f.id] = [cx - w / 2, y + h - v.h * S, w, v.h * S]; aus.push(...schild(v.f, v.a, T, fs, cx, y + h + 3.4, .5, c.t, c.l)); x += br[i] + fr; }); y += h + lab; }
    if (T.leiste) aus.push(...leiste(S, bei[2], H - 14, c.l, bei[0] + bei[2] / 2));
    return { aus, felder, zellen: Object.entries(felder).filter(([i]) => i !== 'titelbild').map(([i, [x, y, w, h]]) => ({ i, x: x - 4, y: y - 4, w: w + 8, h: h + lab })), hero };
  }
  return { tafel, raster, fotos, titel, ausschnitt };
})();
