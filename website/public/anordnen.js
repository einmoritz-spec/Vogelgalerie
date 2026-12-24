// Verteilt eine beliebige Auswahl von Vögeln auf dem Blatt: gemeinsamer Maßstab, so groß wie möglich, nichts überdeckt sich.
// Gerechnet wird auf einem Raster aus Kästchen. Jeder Vogel zählt mit seinem echten Umriss, damit kleine in die Buchten der großen passen.
const Anordnen = (() => {
  const umriss = v => v._um ||= (() => { const [b, hex] = v.um.split(' '), w = +b, n = hex.length * 4, bits = new Uint8Array(n); for (let i = 0; i < hex.length; i++) { const v = parseInt(hex[i], 16); for (let j = 0; j < 4; j++) bits[i * 4 + j] = v >> (3 - j) & 1; } return { w, h: Math.floor(n / w), bits }; })();
  let stift; const breite = (t, font) => { stift ||= document.createElement('canvas').getContext('2d'); stift.font = font; return stift.measureText(t).width; };
  // Beschriftung in Bildpunkten
  function schild(a, o) { const B = '"Old Standard", serif', z = [breite(a.name, `${o.fs}px ${B}`)]; let h = o.fs * 1.12; if (o.lat) { z.push(breite(a.lat + (o.autor ? ' ' + a.autor + (o.zusatz || '') : ''), `italic ${o.fs * .78}px ${B}`)); h += o.fs * .88; } if (o.cm) { z.push(breite(laenge(a), `${o.fs * .72}px ${B}`)); h += o.fs * .9; } return [Math.max(...z) + 4, h + 2]; }

  // Form = Vogel mit etwas Luft + Beschriftung, als Zeilen von Bits
  function form(M, w, h) { const n = (w + 31 >> 5) + 1, zeilen = Array.from({ length: h }, (_, y) => { const r = new Uint32Array(n); for (let x = 0; x < w; x++) if (M[y * w + x]) r[x >> 5] |= 1 << (x & 31); return r; }); return { w, h, n, zeilen, M }; }
  function formen(v, s, q, luft, o) {
    const u = umriss(v), bw = Math.max(2, Math.round(v.w * s / q)), bh = Math.max(2, Math.round(v.h * s / q)), kern = new Uint8Array(bw * bh);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const a = Math.floor(x / bw * u.w), b = Math.max(a + 1, Math.ceil((x + 1) / bw * u.w)), c = Math.floor(y / bh * u.h), d = Math.max(c + 1, Math.ceil((y + 1) / bh * u.h)); let an = 0; for (let j = c; j < d && !an; j++) for (let i = a; i < b; i++) if (u.bits[j * u.w + (v.spiegel ? u.w - 1 - i : i)]) { an = 1; break; } kern[y * bw + x] = an; }
    const [lpx, hpx] = v.schild, lw = Math.ceil(lpx / q), lh = Math.ceil(hpx / q), voll = (x, y) => x >= 0 && y >= 0 && x < bw && y < bh && kern[y * bw + x];
    const frei = (X, Y) => { for (let y = Y - 1; y < Y + lh; y++) for (let x = X - 1; x <= X + lw; x++) if (voll(x, y)) return false; return true; };
    let m = 0, c = 0; for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (kern[y * bw + x]) { m += x; c++; } m = m / c;
    const orte = [], dazu = (x, y, al, strafe) => { if (!orte.some(p => p.x === x && p.y === y)) orte.push({ x, y, al, strafe }); };
    for (const [mx, st] of [[bw / 2, 0], [m, 0], [bw * .25, .05], [bw * .75, .05]]) { const x = Math.round(mx - lw / 2); let y = bh; while (y > bh * .45 && frei(x, y - 1)) y--; dazu(x, y, '', st); }
    for (const t of [.08, .5, .85]) { const y = Math.round((bh - lh) * t); let r = bw, l = -lw; while (r > bw * .4 && frei(r - 1, y)) r--; while (l < bw * .6 - lw && frei(l + 1, y)) l++; dazu(r, y, 'li', .07); dazu(l, y, 're', .07); }
    return (o.knapp ? orte.filter((p, i) => i === 0 || p.al && Math.abs(p.y - (bh - lh) / 2) < 2 || p.strafe === 0) : orte).map(p => {
      const x0 = Math.min(0, p.x) - luft, y0 = Math.min(0, p.y) - luft, x1 = Math.max(bw, p.x + lw) + luft, y1 = Math.max(bh, p.y + lh) + luft, w = x1 - x0, h = y1 - y0, M = new Uint8Array(w * h), K = new Uint8Array(w * h);
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (kern[y * bw + x]) K[(y - y0) * w + x - x0] = 1; for (let y = p.y; y < p.y + lh; y++) for (let x = p.x; x < p.x + lw; x++) K[(y - y0) * w + x - x0] = 1;
      const k = form(K, w, h), rand = [], pruef = []; M.set(K);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (K[y * w + x] && !(x && y && x < w - 1 && y < h - 1 && K[y * w + x - 1] && K[y * w + x + 1] && K[(y - 1) * w + x] && K[(y + 1) * w + x])) { rand.push(x, y); for (let b = -luft; b <= luft; b++) for (let a = -luft; a <= luft; a++) if (a * a + b * b <= luft * luft + 1) M[(y + b) * w + x + a] = 1; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (M[y * w + x] && ((x + y & 1) === 0 && !(x & 1) || !x || !y || x === w - 1 || y === h - 1 || !(M[y * w + x - 1] && M[y * w + x + 1] && M[(y - 1) * w + x] && M[(y + 1) * w + x]))) pruef.push(x, y);
      let flaeche = 0; for (const z of M) flaeche += z; return { w, h, flaeche, kern: k, rand, pruef, strafe: p.strafe, luft, bx: -x0, by: -y0, bw, bh, lx: p.al === 'li' ? p.x * q : p.al === 're' ? (p.x + lw) * q : (p.x + lw / 2) * q, ly: p.y * q, al: p.al };
    });
  }
  // Für alle Stellen gleichzeitig: Bit gesetzt = dort stößt die Form an
  let K = new Uint32Array(0);
  function stoesse(T, n, f, Y1) { const g = n * (Y1 + 1); if (K.length < g) K = new Uint32Array(g); else K.fill(0, 0, g); const P = f.pruef; for (let i = 0; i < P.length; i += 2) { const a = P[i] >> 5, b = P[i] & 31, c = 32 - b; for (let y = 0; y <= Y1; y++) { const o = (y + P[i + 1]) * n + a, z = y * n; if (b) for (let k = 0; k + a < n; k++) K[z + k] |= T[o + k] >>> b | (k + a + 1 < n ? T[o + k + 1] << c : 0); else for (let k = 0; k + a < n; k++) K[z + k] |= T[o + k]; } } return K; }
  const drauf = (T, n, f, x, y) => { const k = f.kern, a = x >> 5, b = x & 31; for (let r = 0; r < k.h; r++) for (let i = 0; i < k.n; i++) { const w = k.zeilen[r][i]; if (!w) continue; const o = (y + r) * n + a + i; T[o] |= w << b; if (b) T[o + 1] |= w >>> 32 - b; } };
  const weg = (T, n, f, x, y) => { const k = f.kern, a = x >> 5, b = x & 31; for (let r = 0; r < k.h; r++) for (let i = 0; i < k.n; i++) { const w = k.zeilen[r][i]; if (!w) continue; const o = (y + r) * n + a + i; T[o] &= ~(w << b); if (b) T[o + 1] &= ~(w >>> 32 - b); } };
  const kreise = {}; const kreis = r => kreise[r] ||= (() => { const l = []; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) l.push([x, y, x * x + y * y]); l.sort((a, b) => a[2] - b[2]); return l; })();
  const streu = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  const feld = (X, Y, fest) => { const n = (X + 31 >> 5) + 2, T = new Uint32Array(n * (Y + 2)); for (const [x0, y0, x1, y1] of fest) for (let y = Math.max(0, y0); y < Math.min(Y, y1); y++) for (let x = Math.max(0, x0); x < Math.min(X, x1); x++) T[y * n + (x >> 5)] |= 1 << (x & 31); return { X, Y, n, T }; };

  // Große zuerst, jeder möglichst nah an seinen Zielpunkt
  function setzen(F, alle, start) {
    const { X, Y, n, T } = F, aus = [];
    for (let i = 0; i < alle.length; i++) {
      const zx = alle.length < 2 ? X / 2 : (streu(i + 1 + start, 2) * .84 + .08) * X, zy = alle.length < 2 ? Y * .45 : (streu(i + 1 + start, 3) * .84 + .08) * Y; let gut = null;
      for (const f of alle[i]) {
        const nx = X - f.w, ny = Y - f.h; if (nx < 0 || ny < 0 || gut && f.strafe >= gut.k) continue; const zu = stoesse(T, n, f, ny), x0 = zx - f.w / 2, y0 = zy - f.h / 2; let bd = gut ? ((gut.k - f.strafe) * X) ** 2 : 1e9, bx = -1, by = 0;
        for (let y = 0; y <= ny; y++) { const dy = (y - y0) ** 2; if (dy >= bd) continue; for (let x = 0; x <= nx; x++) { if (zu[y * n + (x >> 5)] >>> (x & 31) & 1) continue; const d = dy + (x - x0) ** 2; if (d < bd) { bd = d; bx = x; by = y; } } }
        if (bx >= 0) gut = { k: Math.sqrt(bd) / X + f.strafe, f, x: bx, y: by };
      }
      if (!gut) return null; drauf(T, n, gut.f, gut.x, gut.y); aus.push(gut);
    }
    return aus;
  }
  // Abstände ausgleichen: jeder rückt dorthin, wo er am meisten Luft hat
  function lockern(F, aus, runden, weit = 4) {
    const { X, Y, n, T } = F, D = new Float32Array(X * Y); let eng = 0;
    for (let r = 0; r < runden; r++) {
      eng = 1e9;
      for (const p of aus) {
        weg(T, n, p.f, p.x, p.y);
        for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) D[y * X + x] = T[y * n + (x >> 5)] >>> (x & 31) & 1 ? 0 : Math.min(x + 1, y + 1, X - x, Y - y) * 1.15;
        for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const i = y * X + x; let d = D[i]; if (x) d = Math.min(d, D[i - 1] + 1); if (y) { d = Math.min(d, D[i - X] + 1); if (x) d = Math.min(d, D[i - X - 1] + 1.41); if (x < X - 1) d = Math.min(d, D[i - X + 1] + 1.41); } D[i] = d; }
        for (let y = Y - 1; y >= 0; y--) for (let x = X - 1; x >= 0; x--) { const i = y * X + x; let d = D[i]; if (x < X - 1) d = Math.min(d, D[i + 1] + 1); if (y < Y - 1) { d = Math.min(d, D[i + X] + 1); if (x < X - 1) d = Math.min(d, D[i + X + 1] + 1.41); if (x) d = Math.min(d, D[i + X - 1] + 1.41); } D[i] = d; }
        const R = p.f.rand, luft = (x, y, min) => { let m = 1e9; for (let i = 0; i < R.length; i += 4) { const a = x + R[i], b = y + R[i + 1]; if (a < 0 || b < 0 || a >= X || b >= Y) return -1; const d = D[b * X + a]; if (d < m) { m = d; if (m <= min) return m; } } return m; };
        let gut = luft(p.x, p.y, -1), gx = p.x, gy = p.y; for (const [dx, dy, d] of kreis(weit)) { if (d > weit * weit) break; const v = luft(p.x + dx, p.y + dy, gut + .25); if (v > gut + .25) { gut = v; gx = p.x + dx; gy = p.y + dy; } }
        p.x = gx; p.y = gy; drauf(T, n, p.f, gx, gy); eng = Math.min(eng, gut);
      }
    }
    return eng;
  }
  const leisteFuer = (s, B, mob) => { const ziel = B * (mob ? .5 : .3); let best = null; for (const st of [.1, .2, .5, 1, 2, 5, 10, 20, 50, 100, 200]) for (const n of mob ? [2, 3, 4] : [3, 4, 5]) { const w = st * n * s; if (st * s < (mob ? 38 : 46)) continue; const k = Math.abs(w - ziel); if (!best || k < best.k) best = { k, st, n, w }; } return best || { st: 20, n: 2, w: 40 * s }; };

  // voegel: [{ f, w, h (cm), spiegel }], o: { B, H, fs, smin, smax, lat, cm, autor, leiste, mob }
  function verteilt(voegel, o) {
    const q = o.B < 600 ? 7 : o.B > 1900 ? 14 : 11, X = Math.floor(o.B / q), luft = 1, liste = [...voegel].sort((a, b) => b.w * b.h - a.w * a.h), viele = liste.length > 30, saat = viele ? [0, 5] : [0, 1, 2, 3, 5, 7, 11, 13], speicher = new Map();
    const fo = s => { if (!speicher.has(s)) speicher.set(s, liste.map(v => formen(v, s, q, luft, { ...o, knapp: viele }))); return speicher.get(s); };
    const bau = (s, H, start) => { const Y = Math.floor(H / q), fest = [], f = fo(s); if (f.reduce((a, l) => a + l[0].flaeche, 0) > X * Y * .86) return null; if (o.leiste) { const l = leisteFuer(s, o.B, o.mob), w = Math.ceil((l.w + 40) / q / 2), h = Math.ceil(o.fs * 1.9 / q) + 1; fest.push([Math.floor(X / 2) - w, Y - h, Math.floor(X / 2) + w, Y]); } const F = feld(X, Y, fest), aus = setzen(F, f, start); return aus && { F, aus }; };
    const geht = (s, H) => saat.some(k => bau(s, H, k)), eng = Math.max(...liste.map(v => v.w)); let lo = Math.min(o.smin, o.B * .9 / eng), hi = Math.max(lo, Math.min(o.smax, o.B * .9 / eng)), s, H = o.H;
    if (geht(hi, H)) { s = hi; let a = Math.min(H, 200), b = H; for (let i = 0; i < 4; i++) { const m = (a + b) / 2; if (geht(s, m)) b = m; else a = m; } H = o.mob ? Math.min(o.H, Math.max(b * 1.25, 300)) : o.H; }
    else if (geht(lo, H)) { for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; if (geht(m, H)) lo = m; else hi = m; } s = lo * .97; }
    else { s = lo; H = Math.max(H * 1.1, fo(s).reduce((a, l) => a + l[0].flaeche, 0) * q / X / .66); while (!geht(s, H)) H *= 1.1; }
    let gut = null; for (const k of saat) { const b = bau(s, H, k); if (!b) continue; const e = lockern(b.F, b.aus, viele ? 0 : 1); if (!gut || e > gut.e) gut = { e, ...b }; }
    if (gut && liste.length > 1) lockern(gut.F, gut.aus, ...(viele ? [2, 3] : liste.length < 7 ? [16, 9] : [6, 5]));
    if (!gut) return verteilt(voegel, { ...o, smin: s * .94, smax: s * .94 });
    const v = {}; gut.aus.forEach((p, i) => { const f = p.f, cx = (p.x + f.bx + f.bw / 2) * q, cy = (p.y + f.by + f.bh / 2) * q; v[liste[i].id] = [cx / s, cy / s, ((p.x + f.bx) * q + f.lx - cx) / s, ((p.y + f.by) * q + f.ly - cy) / s, f.al]; });
    return { s, b: o.B / s, h: H / s, f: o.fs / s, v };
  }

  // Der Größe nach in Reihen, alle stehen auf einer Linie
  function gereiht(voegel, o) {
    const liste = [...voegel].sort((a, b) => a.cm - b.cm || a.w * a.h - b.w * b.h), g = o.mob ? 14 : 26, fuss = o.leiste ? o.fs * 2.4 : 8, sch = liste.map(v => v.schild);
    const brechen = (s, B) => { const l = []; let r = null; liste.forEach((v, i) => { const w = Math.max(v.w * s, sch[i][0]); if (w > o.B - 2 * g) l.zu = 1; if (!r || r.w + w + g > B) l.push(r = { w: g, m: [], h: 0, u: 0 }); r.m.push([v, i, w]); r.w += w + g; r.h = Math.max(r.h, v.h * s); r.u = Math.max(r.u, sch[i][1]); }); l.hoehe = l.reduce((a, r) => a + r.h + r.u + g + 6, g) + fuss; return l; };
    // So viele Reihen wie nötig, aber alle ungefähr gleich voll
    const reihen = s => { let l = brechen(s, o.B); if (l.length < 2) return l; let a = o.B / l.length * .5, b = o.B; for (let i = 0; i < 9; i++) { const m = (a + b) / 2, t = brechen(s, m); if (t.length <= l.length && t.every(r => r.w <= m)) { b = m; l = t; } else a = m; } return l; };
    const eng = Math.max(...liste.map(v => v.w)), geht = s => { const l = reihen(s); return !l.zu && l.hoehe <= o.H; }; let lo = Math.min(o.smin, o.B * .86 / eng), hi = Math.max(lo, Math.min(o.smax, o.B * .86 / eng)), s; if (geht(hi)) s = hi; else if (!geht(lo)) s = lo; else { for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (geht(m)) lo = m; else hi = m; } s = lo; }
    const l = reihen(s), H = Math.max(l.hoehe, Math.min(o.H, l.hoehe * 1.3)), zu = (H - l.hoehe) / (l.length + 1), v = {}; let y = g + zu;
    for (const r of l) { const luft = (o.B - r.m.reduce((a, m) => a + m[2], 0)) / (r.m.length + 1), unten = y + r.h; let x = luft; for (const [w, i, b] of r.m) { v[w.id] = [(x + b / 2) / s, unten / s - w.h / 2, 0, w.h / 2 + 6 / s, '']; x += b + luft; } y = unten + r.u + g + 6 + zu; }
    return { s, b: o.B / s, h: H / s, f: o.fs / s, v };
  }

  // Zu einer von Hand gelegten Tafel kommen neue Vögel dazu: freie Stelle suchen, sonst das Blatt verlängern
  function nachsetzen(P, da, neue, o) {
    const s = o.B / P.b, q = o.B < 600 ? 7 : o.B > 1900 ? 14 : 11, X = Math.floor(o.B / q), v = { ...P.v }; let h = P.h; const fs = P.f * s;
    for (const n of [...neue].sort((a, b) => b.w * b.h - a.w * a.h)) for (let versuch = 0; versuch < 12; versuch++) {
      const Y = Math.floor(h * s / q), fest = []; for (const d of da) { const p = v[d.id], [lw, lh] = d.schild, x = (p[0] + p[2]) * s - (p[4] === 'li' ? 0 : p[4] === 're' ? lw : lw / 2), y = (p[1] + p[3]) * s; fest.push([(p[0] - d.w / 2) * s, (p[1] - d.h / 2) * s, (p[0] + d.w / 2) * s, (p[1] + d.h / 2) * s], [x, y, x + lw, y + lh]); }
      const F = feld(X, Y, fest.map(r => r.map(z => Math.round(z / q)))), a = setzen(F, [formen(n, s, q, 1, { ...o, fs })], 1); if (!a) { h += Math.max(n.h, 6) * .6; continue; }
      const f = a[0].f, cx = (a[0].x + f.bx + f.bw / 2) * q, cy = (a[0].y + f.by + f.bh / 2) * q; v[n.id] = [cx / s, cy / s, ((a[0].x + f.bx) * q + f.lx - cx) / s, ((a[0].y + f.by) * q + f.ly - cy) / s, f.al]; da = [...da, n]; break;
    }
    return { ...P, h, v };
  }
  return { verteilt, gereiht, nachsetzen, leisteFuer, schild };
})();

if (typeof importScripts === 'function') onmessage = e => { const { schl, art, l, o } = e.data; let P = null; try { P = Anordnen[art](l, o); } catch (f) { console.error(f); } postMessage({ schl, P }); };
