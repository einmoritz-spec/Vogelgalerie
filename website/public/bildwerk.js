// Arbeitet im Hintergrund: macht aus dem freigestellten Vogel ein Bild im Stil alter Bestimmungsbücher und misst seinen Umriss
const klemm = (v, a, b) => v < a ? a : v > b ? b : v;
onmessage = async e => {
  const { nr, art, bild, grob } = e.data; try { postMessage({ nr, ...(art === 'grenzen' ? grenzen(bild) : await tafelbild(bild, art === 'alles', grob)) }); } catch (f) { console.error(f); postMessage({ nr, fehler: String(f.message || f) }); } finally { bild.close?.(); grob?.close?.(); }
};
function pixel(bild, max) { const s = Math.min(1, max / Math.max(bild.width, bild.height)), w = Math.max(1, Math.round(bild.width * s)), h = Math.max(1, Math.round(bild.height * s)), c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(bild, 0, 0, w, h); return { w, h, d: x.getImageData(0, 0, w, h) }; }
// Größte zusammenhängende Fläche (plus alles, was mindestens ein Achtel davon misst), damit Schnipsel nicht mitzählen
function flecken(A, w, h, ab, teil = 8) {
  const N = new Int32Array(w * h), g = [0], st = []; let n = 0; for (let i = 0; i < w * h; i++) { if (N[i] || A[i] < ab) continue; n++; let c = 0; st.push(i); N[i] = n; while (st.length) { const j = st.pop(), x = j % w; c++; for (const k of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) if (k >= 0 && k < w * h && !N[k] && A[k] >= ab) { N[k] = n; st.push(k); } } g.push(c); }
  const m = Math.max(...g); return { N, gut: g.map((c, i) => i && c >= m / teil), m };
}
function kasten(A, w, h, ab, teil) { const { N, gut, m } = flecken(A, w, h, ab, teil); let a = w, b = h, c = -1, d = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (gut[N[y * w + x]]) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return { k: [a, b, c + 1, d + 1], N, gut, m }; }
const deck = d => { const A = new Uint8Array(d.data.length / 4); for (let i = 0; i < A.length; i++) A[i] = d.data[i * 4 + 3]; return A; };
function grenzen(bild) { const { w, h, d } = pixel(bild, 700), A = deck(d), { k, m } = kasten(A, w, h, 128); if (m < w * h * .0004) return { leer: 1 }; const r = Math.max(2, Math.round(Math.max(w, h) * .005)); return { kasten: [k[0] / w, k[1] / h, k[2] / w, k[3] / h], rand: k[0] < r || k[1] < r || k[2] > w - r || k[3] > h - r }; }

// Abstand jedes Punktes zum nächsten Punkt mit M = 1
function weg(M, w, h) {
  const D = new Float32Array(w * h), q = Math.SQRT2; for (let i = 0; i < D.length; i++) D[i] = M[i] ? 0 : 1e6;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; let v = D[i]; if (x) v = Math.min(v, D[i - 1] + 1); if (y) { v = Math.min(v, D[i - w] + 1); if (x) v = Math.min(v, D[i - w - 1] + q); if (x < w - 1) v = Math.min(v, D[i - w + 1] + q); } D[i] = v; }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; let v = D[i]; if (x < w - 1) v = Math.min(v, D[i + 1] + 1); if (y < h - 1) { v = Math.min(v, D[i + w] + 1); if (x < w - 1) v = Math.min(v, D[i + w + 1] + q); if (x) v = Math.min(v, D[i + w - 1] + q); } D[i] = v; } return D;
}
// Aus der Nähe nimmt das Freistellen manchmal den Ast oder Stiel mit, auf dem das Tier sitzt. Im ganzen Foto war er nicht dabei:
// Dickes, das nur aus der Nähe dazukam, fällt weg. Dünnes bleibt, das sind Fühler, Beine und Krallen, die erst nah zu sehen sind
function nurNah(A, w, h, grob) {
  const s = Math.min(1, 600 / Math.max(w, h)), a = Math.max(1, Math.round(w * s)), b = Math.max(1, Math.round(h * s)), n = a * b, u = Math.max(a, b) / 1000, G = deck(pixelAuf(grob, a, b)), T = new Uint8Array(n); for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) T[y * a + x] = A[Math.min(h - 1, Math.floor((y + .5) / b * h)) * w + Math.min(w - 1, Math.floor((x + .5) / a * w))] >= 60 ? 1 : 0;
  const D = weg(G.map(v => v >= 90 ? 1 : 0), a, b), tief = weg(T.map(v => 1 - v), a, b), E = T.map((v, i) => v && D[i] > u * 22 ? 1 : 0), { N, gut } = flecken(E, a, b, 1, 1e9), dick = new Float32Array(gut.length); for (let i = 0; i < n; i++) if (N[i]) dick[N[i]] = Math.max(dick[N[i]], tief[i]);
  if (!dick.some(v => v > u * 14)) return; const nah = weg(E.map((v, i) => v && dick[N[i]] > u * 14 ? 1 : 0), a, b);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = Math.min(b - 1, Math.floor(y / h * b)) * a + Math.min(a - 1, Math.floor(x / w * a)); if (D[i] > u * 2.5 && nah[i] < u * 28) A[y * w + x] = 0; }
}
function pixelAuf(bild, w, h) { const c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bild, 0, 0, w, h); return x.getImageData(0, 0, w, h); }

async function tafelbild(bild, alles, grob) {
  let { w, h, d } = pixel(bild, 1700); const A0 = deck(d); if (grob) { nurNah(A0, w, h, grob); for (let i = 0; i < A0.length; i++) d.data[i * 4 + 3] = A0[i]; } const { k, N, gut } = kasten(A0, w, h, 60, alles ? 400 : 8); if (k[2] <= k[0]) return { leer: 1 };
  const p = 3, x0 = Math.max(0, k[0] - p), y0 = Math.max(0, k[1] - p), x1 = Math.min(w, k[2] + p), y1 = Math.min(h, k[3] + p), W = x1 - x0, H = y1 - y0, n = W * H, R = [0, 1, 2].map(() => new Float32Array(n)), A = new Float32Array(n), S = d.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const j = (y + y0) * w + x + x0, i = y * W + x; A[i] = gut[N[j]] || S[j * 4 + 3] < 60 ? klemm((S[j * 4 + 3] / 255 - .16) / .74, 0, 1) : 0; for (let c = 0; c < 3; c++) R[c][i] = S[j * 4 + c] / 255; }
  randfarbe(R, A, W, H); const voll = new Uint8Array(n); for (let i = 0; i < n; i++) voll[i] = A[i] > .004 ? 1 : 0;
  let G = glatt(R, voll, W, H, .09); G = glatt(G, voll, W, H, .07); const L = new Float32Array(n); for (let i = 0; i < n; i++) L[i] = .299 * G[0][i] + .587 * G[1][i] + .114 * G[2][i];
  const l1 = gauss(L, W, H, .8), l2 = gauss(L, W, H, 2), K = gauss(rausch(n), W, H, .75), K2 = gauss(rausch(n), W, H, 1.6), s1 = streu(K), s2 = streu(K2); let hell = 0, z = 0; for (let i = 0; i < n; i++) if (A[i] > .9) { hell += Math.max(G[0][i], G[1][i], G[2][i]); z++; } hell = hell / (z || 1);
  const gam = klemm(Math.log(.58) / Math.log(klemm(hell, .05, .95)), .62, .95), O = new ImageData(W, H), D = O.data, dun = [48 / 255, 38 / 255, 30 / 255], tin = [44 / 255, 34 / 255, 28 / 255], f = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    if (!voll[i]) continue; const lin = klemm((.985 * l2[i] - l1[i] - .004) / .045, 0, 1) * .62, V = Math.max(G[0][i], G[1][i], G[2][i]), v2 = Math.pow(klemm(V, 0, 1), gam), q = V > 0 ? v2 / V : 0, sa = V > 0 ? 1 - Math.min(G[0][i], G[1][i], G[2][i]) / V : 0, sm = .6 + .3 * klemm(sa / .28, 0, 1); for (let c = 0; c < 3; c++) { const x = v2 - (v2 - G[c][i] * q) * sm; f[c] = x * .62 + Math.round(x * 9) / 9 * .38; }
    const Lk = .299 * f[0] + .587 * f[1] + .114 * f[2], ko = (K[i] / s1 * .6 + K2[i] / s2 * .4) * klemm(4 * Lk * (1 - Lk), 0, 1) * .055; for (let c = 0; c < 3; c++) { let x = klemm(f[c] + ko, 0, 1); x = dun[c] + x * (1 - dun[c]); x = x * (1 - lin) + tin[c] * lin; D[i * 4 + c] = klemm(x, 0, 1) * 255; } D[i * 4 + 3] = A[i] * 255;
  }
  const c = new OffscreenCanvas(W, H); c.getContext('2d').putImageData(O, 0, 0); let blob = await c.convertToBlob({ type: 'image/webp', quality: .88 }); if (blob.type !== 'image/webp') blob = await c.convertToBlob({ type: 'image/png' });
  return { blob, teil: [x0 / w, y0 / h, W / w, H / h], ...umriss(A, W, H) };
}
// Farbsaum des Hintergrunds vermeiden: halb durchsichtige Randpunkte bekommen die Farbe aus dem Inneren
function randfarbe(R, A, W, H) { for (let lauf = 0; lauf < 4; lauf++) { const neu = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (A[i] <= .004 || A[i] >= .97) continue; let g = 0, r = 0, gr = 0, b = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X, q = Math.max(0, A[j] - A[i] - .05); if (q) { g += q; r += q * R[0][j]; gr += q * R[1][j]; b += q * R[2][j]; } } if (g) neu.push(i, r / g, gr / g, b / g); } for (let k = 0; k < neu.length; k += 4) { const i = neu[k], m = 1 - A[i] * .5; R[0][i] += (neu[k + 1] - R[0][i]) * m; R[1][i] += (neu[k + 2] - R[1][i]) * m; R[2][i] += (neu[k + 3] - R[2][i]) * m; } } }
// Glätten, das Kanten stehen lässt
function glatt(R, voll, W, H, sc) {
  const O = R.map(r => new Float32Array(r.length)), T = new Float32Array(1024), P = []; for (let i = 0; i < 1024; i++) T[i] = Math.exp(-((i / 1023 * 3) ** 2) / (2 * sc * sc)); for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= 10) P.push([x, y, Math.exp(-(x * x + y * y) / (2 * 3.2 * 3.2))]); const [a, b, c] = R, m = P.length;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!voll[i]) continue; let g = 0, r = 0, s = 0, t = 0; for (let p = 0; p < m; p++) { const X = x + P[p][0], Y = y + P[p][1]; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (!voll[j]) continue; const q = P[p][2] * T[(Math.abs(a[j] - a[i]) + Math.abs(b[j] - b[i]) + Math.abs(c[j] - c[i])) * 341 | 0]; g += q; r += q * a[j]; s += q * b[j]; t += q * c[j]; } O[0][i] = r / g; O[1][i] = s / g; O[2][i] = t / g; } return O;
}
function gauss(L, W, H, s) { const r = Math.ceil(s * 3), k = []; let g = 0; for (let i = -r; i <= r; i++) { const v = Math.exp(-i * i / (2 * s * s)); k.push(v); g += v; } const T = new Float32Array(L.length), O = new Float32Array(L.length); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let i = -r; i <= r; i++) v += k[i + r] * L[y * W + klemm(x + i, 0, W - 1)]; T[y * W + x] = v / g; } for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let i = -r; i <= r; i++) v += k[i + r] * T[klemm(y + i, 0, H - 1) * W + x]; O[y * W + x] = v / g; } return O; }
function rausch(n) { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = Math.random() + Math.random() + Math.random() - 1.5; return a; }
const streu = a => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return Math.sqrt(s / a.length) || 1; };
function umriss(A, W, H) {
  const k = 44 / Math.max(W, H), w = Math.max(6, Math.round(W * k)), h = Math.max(6, Math.round(H * k)); let bits = ''; const pu = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = Math.floor(x / w * W), b = Math.max(a + 1, Math.floor((x + 1) / w * W)), c = Math.floor(y / h * H), d = Math.max(c + 1, Math.floor((y + 1) / h * H)); let s = 0; for (let j = c; j < d; j++) for (let i = a; i < b; i++) if (A[j * W + i] > .28) s++; bits += s / ((b - a) * (d - c)) > .12 ? 1 : 0; }
  let um = w + ' '; for (let i = 0; i < bits.length; i += 4) um += parseInt(bits.slice(i, i + 4).padEnd(4, '0'), 2).toString(16);
  // Vorschlag für die Messlinie: die beiden am weitesten entfernten Punkte (bei einem sitzenden Vogel Schnabel und Schwanz)
  const st = Math.max(1, Math.round(Math.max(W, H) / 400)); for (let y = 0; y < H; y += st) { let a = -1, b = -1; for (let x = 0; x < W; x++) if (A[y * W + x] > .5) { if (a < 0) a = x; b = x; } if (a >= 0) pu.push([a, y], [b, y]); } let best = 0, p = [[0, 0], [W, H]]; for (let i = 0; i < pu.length; i++) for (let j = i + 1; j < pu.length; j++) { const e = (pu[i][0] - pu[j][0]) ** 2 + (pu[i][1] - pu[j][1]) ** 2; if (e > best) { best = e; p = [pu[i], pu[j]]; } }
  return { um, achse: p.map(([x, y]) => [x / W, y / H]) };
}
