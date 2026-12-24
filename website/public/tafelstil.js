// Arbeitet im Hintergrund: Farben des Fotos im Umriss des Freistellers, einmal unverändert (natur) und einmal als kolorierte Zeichnung (blatt).
// Alle Weiten hängen an der Bildgröße, damit ein kleiner Ausschnitt genauso aussieht wie ein großer.
const grenze = (v, a, b) => v < a ? a : v > b ? b : v, stufig = (a, b, v) => { v = grenze((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const TINTE = [40, 31, 24].map(v => v / 255), PAPIER = [252, 246, 230].map(v => v / 255);

// Gauß als drei Kastenmittel hintereinander, unabhängig von der Weite gleich schnell
function weich(Q, W, H, s) {
  if (s < .35) return Float32Array.from(Q); const r = Math.sqrt(4 * s * s + 1), kl = Math.max(1, Math.floor(r) - (Math.floor(r) % 2 ? 0 : 1)), m = Math.round((12 * s * s - 3 * kl * kl - 12 * kl - 9) / (-4 * kl - 4)); let a = Float32Array.from(Q), b = new Float32Array(Q.length);
  for (let l = 0; l < 3; l++) { const h = ((l < m ? kl : kl + 2) - 1) / 2; if (!h) continue; kasten(a, b, W, H, h, 1, W); kasten(b, a, H, W, h, W, 1); } return a;
}
function kasten(a, b, n, zeilen, h, dx, dy) {
  const t = 1 / (2 * h + 1); for (let y = 0; y < zeilen; y++) { const o = y * dy, e = o + (n - 1) * dx; let s = a[o] * h; for (let i = 0; i < h; i++) s += a[o + Math.min(i, n - 1) * dx]; for (let x = 0; x < n; x++) { s += a[x + h < n ? o + (x + h) * dx : e]; b[o + x * dx] = s * t; s -= a[x - h > 0 ? o + (x - h) * dx : o]; } }
}
// Wie weich, aber nur innerhalb des Umrisses gemittelt: von außen läuft nichts hinein
function weichIn(Q, M, W, H, s, G = weich(M, W, H, s)) { const P = new Float32Array(Q.length); for (let i = 0; i < P.length; i++) P[i] = Q[i] * M[i]; const O = weich(P, W, H, s); for (let i = 0; i < O.length; i++) O[i] = G[i] > .002 ? O[i] / G[i] : Q[i]; return O; }
const helle = R => { const L = new Float32Array(R[0].length); for (let i = 0; i < L.length; i++) L[i] = .299 * R[0][i] + .587 * R[1][i] + .114 * R[2][i]; return L; };

// Am Rand schimmert der alte Hintergrund durch (Himmel, Gras): Farbton dort von innen holen, die Zeichnung bleibt
function entsaeumen(R, A, W, H, u) {
  const n = W * H, nah = weich(A, W, H, u * 2), K = new Float32Array(n); for (let i = 0; i < n; i++) K[i] = A[i] * stufig(.86, .985, nah[i]); const G = weich(K, W, H, u * 4), L = helle(R), I = R.map(r => weichIn(r, K, W, H, u * 4, G)), LI = helle(I);
  for (let i = 0; i < n; i++) { if (A[i] < .004 || G[i] < .01) continue; const sicher = stufig(.05, .28, G[i]), m = (1 - K[i]) * sicher, h = (1 - A[i]) * sicher, l = L[i] + (LI[i] - L[i]) * h; for (let c = 0; c < 3; c++) { const ziel = I[c][i] - LI[i] + l; R[c][i] = grenze(R[c][i] + (ziel - R[c][i]) * m, 0, 1); } } return R;
}

function zeichnen(R, A, W, H, zufall = streuung(7)) {
  const n = W * H, u = Math.max(W, H) / 1000, M = new Float32Array(n); for (let i = 0; i < n; i++) M[i] = A[i] > .02 ? A[i] : 0; entsaeumen(R, A, W, H, u * 2.4);
  // 1. Blaustich aus Schatten und Himmel dämpfen, kräftiges Blau (Eisvogel, Blaumeise) bleibt
  for (let i = 0; i < n; i++) { if (!M[i]) continue; const r = R[0][i], g = R[1][i], b = R[2][i], x = Math.max(r, g, b), k = x - Math.min(r, g, b); if (k < .004 || b <= g && b <= r) continue; const s = k / x, d = grenze((b - Math.max(Math.min(r, g), g * .97)) / k, 0, 1) * (1 - stufig(.22, .5, s)) * .72, l = .299 * r + .587 * g + .114 * b; R[0][i] += (l * 1.01 - r) * d; R[1][i] += (l - g) * d; R[2][i] += (l * .975 - b) * d; }
  // 2. Licht: große Helligkeitsunterschiede zusammenrücken, feine Zeichnung im Gefieder anheben
  let L = helle(R); const grob = grundton(L, M, W, H, u * 26, .012), zahl = new Uint32Array(256); let voll = 0; for (let i = 0; i < n; i++) if (A[i] > .9) { zahl[grenze(L[i] * 255 | 0, 0, 255)]++; voll++; }
  const anteil = q => { let s = 0; for (let i = 0; i < 256; i++) if ((s += zahl[i]) >= voll * q) return i / 255; return 1; }, tief = anteil(.02), hoch = anteil(.98), mitte = grenze(anteil(.5), .04, .96), unten = tief * .45, oben = hoch + (.97 - hoch) * (hoch < .97 ? .55 : .5), gam = grenze(1 + (Math.log(.5) / Math.log(mitte) - 1) * .38, .76, 1.02);
  const rund = weich(A, W, H, u * 24), nah = weich(A, W, H, u * 2.2), N = new Float32Array(n), Z = new Float32Array(n); for (let i = 0; i < n; i++) Z[i] = (L[i] - grob[i]) ** 2;
  // Z = wie viel echte Zeichnung hier ist; in glatten Flächen wird sonst nur Rauschen und JPEG-Muster verstärkt
  const fein = weichIn(Z, M, W, H, u * 9); for (let i = 0; i < n; i++) Z[i] = stufig(.014, .05, Math.sqrt(Math.max(0, fein[i])));
  for (let i = 0; i < n; i++) { if (!M[i]) continue; let b = grenze((grob[i] - tief) / Math.max(.12, hoch - tief), 0, 1.15); b = Math.pow(b, gam); b = unten + b * (oben - unten); b -= b * .11 * stufig(.5, 1, b) * (1 - stufig(.5, .95, rund[i])); const d = L[i] - grob[i]; let v = grenze(b + d * (.75 + .8 * Z[i]) / (1 + Math.abs(d) * 2.2), .01, 1);
    if (v > L[i]) v += (L[i] - v) * .75 * stufig(.22, .6, Math.max(R[0][i], R[1][i], R[2][i]) - Math.min(R[0][i], R[1][i], R[2][i])); N[i] = v; } // kräftige Farben nicht zu Pastell aufhellen
  for (let i = 0; i < n; i++) if (M[i]) { const q = N[i] / Math.max(.02, L[i]), f = 1 + (q - 1) * (q > 1 ? .8 : .45); for (let c = 0; c < 3; c++) R[c][i] = grenze(N[i] + (R[c][i] - L[i]) * grenze(f, .5, 1.7), 0, 1); }
  // 3. Strich: entlang der Federn glätten statt quer darüber
  const [X, Y] = strichrichtung(helle(R), M, W, H, u); R = ziehen(R, X, Y, A, W, H, Math.max(2, Math.round(u * 7)), .13); R = ziehen(R, X, Y, A, W, H, Math.max(1, Math.round(u * 4)), .1);
  L = helle(R); const f1 = weichIn(L, M, W, H, u * .7), f2 = weichIn(L, M, W, H, u * 2.6), k1 = weich(rauschen(n, zufall), W, H, u * .8), k2 = weich(rauschen(n, zufall), W, H, u * 5), s1 = mass(k1), s2 = mass(k2), D = new Uint8ClampedArray(n * 4);
  // 4. Farbe auf Papier: warmes Schwarz, Elfenbein statt Weiß, feines Korn, am Umriss etwas dichter
  for (let i = 0; i < n; i++) {
    if (A[i] < .004) continue; const d = (f1[i] - f2[i]) * (.15 + .85 * Z[i]), l0 = L[i] + (d < 0 ? d * 1.5 : d * .75), l = grenze(l0 + (k1[i] / s1 * .011 + k2[i] / s2 * .009) * (.35 + 2.6 * l0 * (1 - l0)), 0, 1), strich = grenze((-d - .012) / .07, 0, 1) * .3, rand = stufig(.02, .42, 1 - nah[i]) * .3; let sat = 0; for (let c = 0; c < 3; c++) sat = Math.max(sat, Math.abs(R[c][i] - L[i]));
    const ks = 1.02 / (1 + sat * .22), t = Math.max(strich, rand) + Math.min(strich, rand) * .5; for (let c = 0; c < 3; c++) { let x = grenze(l + (R[c][i] - L[i]) * ks, 0, 1); x = TINTE[c] + x * (PAPIER[c] - TINTE[c]); D[i * 4 + c] = (x + (TINTE[c] - x) * t) * 255 + .5; } D[i * 4 + 3] = (stufig(.06, .94, A[i]) + A[i]) * 127.5 + .5;
  }
  return D;
}
// Grundhelligkeit ohne Kanten zu verwischen (Guided Filter, nur im Umriss)
function grundton(L, M, W, H, s, e) { const n = L.length, G = weich(M, W, H, s), m = weichIn(L, M, W, H, s, G), Q = new Float32Array(n), a = new Float32Array(n), b = new Float32Array(n); for (let i = 0; i < n; i++) Q[i] = L[i] * L[i]; const q = weichIn(Q, M, W, H, s, G); for (let i = 0; i < n; i++) { const v = Math.max(0, q[i] - m[i] * m[i]); a[i] = v / (v + e); b[i] = m[i] * (1 - a[i]); } const A = weichIn(a, M, W, H, s, G), B = weichIn(b, M, W, H, s, G); for (let i = 0; i < n; i++) A[i] = A[i] * L[i] + B[i]; return A; }
function strichrichtung(L, M, W, H, u) {
  const n = W * H, V = weichIn(L, M, W, H, u * 1.1), E = new Float32Array(n), F = new Float32Array(n), G = new Float32Array(n); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!M[i] || !M[i - 1] || !M[i + 1] || !M[i - W] || !M[i + W]) continue; const a = V[i + 1] - V[i - 1], b = V[i + W] - V[i - W]; E[i] = a * a; F[i] = a * b; G[i] = b * b; }
  const e = weich(E, W, H, u * 3.6), f = weich(F, W, H, u * 3.6), g = weich(G, W, H, u * 3.6); for (let i = 0; i < n; i++) { const w = .5 * Math.atan2(2 * f[i], e[i] - g[i]) + Math.PI / 2; e[i] = Math.cos(w); g[i] = Math.sin(w); } return [e, g];
}
// Mittelt Farben entlang der Strichrichtung; Punkte mit deutlich anderer Farbe zählen nicht mit
function ziehen(R, X, Y, A, W, H, weit, sc) {
  const O = R.map(r => new Float32Array(r.length)), [a, b, c] = R, z = 1 / (2 * sc * sc), G = Array.from({ length: weit + 1 }, (_, k) => Math.exp(-k * k / (2 * (weit / 2) ** 2)));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (A[i] < .004) continue; const r0 = a[i], g0 = b[i], b0 = c[i]; let g = 1, r = r0, s = g0, t = b0;
    for (let v = -1; v < 2; v += 2) { let px = x, py = y, dx = X[i] * v, dy = Y[i] * v; for (let k = 1; k <= weit; k++) { px += dx; py += dy; const qx = px + .5 | 0, qy = py + .5 | 0; if (px < 0 || py < 0 || qx >= W || qy >= H) break; const j = qy * W + qx; if (A[j] < .3) break; const e = a[j] - r0, f = b[j] - g0, h = c[j] - b0, q = G[k] * Math.exp(-(e * e + f * f + h * h) * z); g += q; r += q * a[j]; s += q * b[j]; t += q * c[j]; const o = X[j] * dx + Y[j] * dy < 0 ? -1 : 1; dx = X[j] * o; dy = Y[j] * o; } }
    O[0][i] = r / g; O[1][i] = s / g; O[2][i] = t / g;
  } return O;
}
const streuung = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rauschen = (n, z) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = z() + z() - 1; return a; }, mass = a => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return Math.sqrt(s / a.length) || 1; };

// D = Bildpunkte des Fotos, T = Bildpunkte des Freistellers (daraus nur die Deckung), beide gleich groß
function stile(D, T, W, H) {
  const n = W * H, u = Math.max(W, H) / 1000, R = [0, 1, 2].map(c => { const r = new Float32Array(n); for (let i = 0; i < n; i++) r[i] = D[i * 4 + c] / 255; return r; }), A = new Float32Array(n); for (let i = 0; i < n; i++) A[i] = T[i * 4 + 3] / 255; entsaeumen(R, A, W, H, u * 1.3);
  const natur = new Uint8ClampedArray(n * 4); for (let i = 0; i < n; i++) if (A[i] >= .004) { for (let c = 0; c < 3; c++) natur[i * 4 + c] = R[c][i] * 255 + .5; natur[i * 4 + 3] = A[i] * 255 + .5; } return { natur, blatt: zeichnen(R, A, W, H) };
}
onmessage = async e => {
  const { nr, foto, umriss, teil, w, h } = e.data; try {
    const c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(foto, ...teil, 0, 0, w, h); const D = x.getImageData(0, 0, w, h).data; x.clearRect(0, 0, w, h); x.drawImage(umriss, 0, 0, w, h); const { natur, blatt } = stile(D, x.getImageData(0, 0, w, h).data, w, h), b = {};
    for (const [k, d] of [['natur', natur], ['blatt', blatt]]) { x.putImageData(new ImageData(d, w, h), 0, 0); b[k] = await c.convertToBlob({ type: 'image/webp', quality: .88 }); if (b[k].type !== 'image/webp') b[k] = await c.convertToBlob({ type: 'image/png' }); } postMessage({ nr, ...b });
  } catch (f) { console.error(f); postMessage({ nr, fehler: String(f.message || f) }); } finally { foto.close?.(); umriss.close?.(); }
};
