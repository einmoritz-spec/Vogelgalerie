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
  for (let i = 0; i < n; i++) { if (A[i] < .004 || G[i] < .01) continue; const m = (1 - K[i]) * stufig(.05, .28, G[i]); for (let c = 0; c < 3; c++) R[c][i] = grenze(R[c][i] + (I[c][i] - LI[i] + L[i] - R[c][i]) * m, 0, 1); } return R;
}
// Abstand jedes Punktes zum nächsten Punkt mit M = 1
function abstand(M, W, H) {
  const D = new Float32Array(M.length), q = Math.SQRT2; for (let i = 0; i < D.length; i++) D[i] = M[i] ? 0 : 1e6;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; let d = D[i]; if (x) d = Math.min(d, D[i - 1] + 1); if (y) { d = Math.min(d, D[i - W] + 1); if (x) d = Math.min(d, D[i - W - 1] + q); if (x < W - 1) d = Math.min(d, D[i - W + 1] + q); } D[i] = d; }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; let d = D[i]; if (x < W - 1) d = Math.min(d, D[i + 1] + 1); if (y < H - 1) { d = Math.min(d, D[i + W] + 1); if (x < W - 1) d = Math.min(d, D[i + W + 1] + q); if (x) d = Math.min(d, D[i + W - 1] + q); } D[i] = d; } return D;
}
// Nummer des nächsten Punktes mit M = 1 (-1 = keiner)
function naechster(M, W, H) {
  const N = new Int32Array(M.length).fill(-1), D = new Float32Array(M.length).fill(1e12); for (let i = 0; i < N.length; i++) if (M[i]) { N[i] = i; D[i] = 0; }
  const nimm = (i, x, y, j) => { const k = N[j]; if (k < 0) return; const a = k % W - x, b = (k / W | 0) - y, d = a * a + b * b; if (d < D[i]) { D[i] = d; N[i] = k; } };
  for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) { const i = y * W + x; if (y) { nimm(i, x, y, i - W); if (x) nimm(i, x, y, i - W - 1); if (x < W - 1) nimm(i, x, y, i - W + 1); } if (x) nimm(i, x, y, i - 1); } for (let x = W - 2; x >= 0; x--) nimm(y * W + x, x, y, y * W + x + 1); }
  for (let y = H - 1; y >= 0; y--) { for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (y < H - 1) { nimm(i, x, y, i + W); if (x) nimm(i, x, y, i + W - 1); if (x < W - 1) nimm(i, x, y, i + W + 1); } if (x < W - 1) nimm(i, x, y, i + 1); } for (let x = 1; x < W; x++) nimm(y * W + x, x, y, y * W + x - 1); } return N;
}
// Lange schmale Lücken zwischen dicken Körperteilen. Beine, Zehen, Schnabel und Federspitzen sind dünn und bleiben, wie sie sind.
// Breitere Lücken nur, wo ein Ast das Tier in zwei Teile trennt: der Spalt im Schwanz des Milans trennt nichts und bleibt offen
function kerben(S, W, H, u) {
  const n = W * H, dick = u * 13, um = (Q, f) => { const M = new Float32Array(n); for (let i = 0; i < n; i++) M[i] = f(Q[i]) ? 1 : 0; return M; }, zuR = (nah, weit) => { const eng = abstand(um(nah, d => d > weit), W, H); return new Float32Array(n).map((_, i) => { const x = i % W, y = i / W | 0; return !S[i] && Math.min(eng[i], x + 1, y + 1, W - x, H - y) > weit ? 1 : 0; }); }; // außerhalb des Bildes ist kein Tier
  const kern = um(abstand(um(S, v => !v), W, H), d => d > dick), nahK = abstand(kern, W, H), leib = um(nahK, d => d <= dick), aus = zuR(abstand(leib, W, H), u * 21); let etwas = false;
  const [nr, zahl, kasten] = gebiete(aus, W, H), gut = zahl.map((z, k) => { if (!k) return false; const [x0, y0, x1, y1] = kasten[k], lang = Math.hypot(x1 - x0 + 1, y1 - y0 + 1); return lang > u * 40 && z / lang < u * 26; }); for (let i = 0; i < n; i++) if (aus[i]) { if (gut[nr[i]]) etwas = true; else aus[i] = 0; }
  // Löcher mitten im Körper, wo ein Ast davor war. Die Luft zwischen dünnen Beinen bleibt offen
  { const [luft, , ka] = gebiete(um(S, v => !v).map((v, i) => aus[i] ? 0 : v), W, H), tief = abstand(um(luft, v => !v), W, H), nahL = abstand(leib, W, H), t = new Float32Array(ka.length), r = new Uint32Array(ka.length), d = new Uint32Array(ka.length); for (let i = W; i < n - W; i++) { const k = luft[i]; if (!k) continue; t[k] = Math.max(t[k], tief[i]); for (const j of [i - 1, i + 1, i - W, i + W]) if (!luft[j]) { r[k]++; if (nahL[j] <= u * 9 || aus[j]) d[k]++; } }
    const zu = ka.map((k, m) => k && k[0] && k[1] && k[2] < W - 1 && k[3] < H - 1 && t[m] < u * 45 && d[m] > r[m] * .7); for (let i = 0; i < n; i++) if (zu[luft[i]]) { aus[i] = 1; etwas = true; } }
  const ganz = um(nahK, d => d <= dick * 1.7).map((v, i) => v * S[i]), [teil, gross] = gebiete(ganz, W, H), haupt = Math.max(0, ...gross), viele = gross.map((g, k) => k).filter(k => k && gross[k] > haupt * .04).sort((a, b) => gross[b] - gross[a]).slice(0, 4);
  if (viele.length > 1) { const D = viele.map(k => naechster(um(teil, t => t === k), W, H)); for (let a = 0; a < D.length; a++) for (let b = a + 1; b < D.length; b++) { const l = []; for (let i = 0; i < n; i++) {
    // Zwischen zwei Teilen liegt, wer sie in entgegengesetzter Richtung am nächsten hat
    if (S[i]) continue; const p = D[a][i], q = D[b][i]; if (p < 0 || q < 0) continue; const x = i % W, y = i / W | 0, ax = p % W - x, ay = (p / W | 0) - y, bx = q % W - x, by = (q / W | 0) - y, da = Math.hypot(ax, ay), db = Math.hypot(bx, by); if (da + db < u * 125 && ax * bx + ay * by < -.9 * da * db) l.push(i); } if (l.length > u * u * 500) { etwas = true; for (const i of l) aus[i] = 1; } }
    if (etwas) { const g = weich(um(aus.map((v, i) => v || S[i]), v => v), W, H, u * 5); for (let i = 0; i < n; i++) if (!S[i] && !aus[i] && g[i] > .62) aus[i] = 1;
      // Was dadurch rundum eingeschlossen ist, gehört auch dazu
      const [luft, , ka] = gebiete(um(S, v => !v).map((v, i) => aus[i] ? 0 : v), W, H), neu = new Uint8Array(ka.length); for (let i = W; i < n - W; i++) if (aus[i]) for (const j of [i - 1, i + 1, i - W, i + W]) neu[luft[j]] = 1; for (let i = 0; i < n; i++) if (luft[i] && neu[luft[i]]) { const k = ka[luft[i]]; if (k[0] && k[1] && k[2] < W - 1 && k[3] < H - 1) aus[i] = 1; } } } // kleine Zacken an den Enden der Brücke
  return etwas ? aus : null;
}
// Zusammenhängende Gebiete: Nummer je Punkt, Größen und umschließende Rechtecke (Nummer 0 = nichts)
function gebiete(M, W, H) {
  const N = new Int32Array(W * H), zahl = [0], kasten = [null], st = []; for (let s = 0; s < N.length; s++) {
    if (!M[s] || N[s]) continue; const nr = zahl.length, k = [W, H, 0, 0]; let c = 0; st.push(s); N[s] = nr;
    while (st.length) { const i = st.pop(), x = i % W, y = i / W | 0; c++; if (x < k[0]) k[0] = x; if (x > k[2]) k[2] = x; if (y < k[1]) k[1] = y; if (y > k[3]) k[3] = y; if (x && M[i - 1] && !N[i - 1]) { N[i - 1] = nr; st.push(i - 1); } if (x < W - 1 && M[i + 1] && !N[i + 1]) { N[i + 1] = nr; st.push(i + 1); } if (y && M[i - W] && !N[i - W]) { N[i - W] = nr; st.push(i - W); } if (y < H - 1 && M[i + W] && !N[i + W]) { N[i + W] = nr; st.push(i + W); } } zahl.push(c); kasten.push(k);
  } return [N, zahl, kasten];
}
// Füllt ein Loch mit Stückchen aus der Umgebung statt mit einem verwischten Fleck (PatchMatch, von grob nach fein).
// R = Farben, darin steht im Loch schon ein weicher Grund; Q = woher genommen werden darf
function fuellen(R, loch, Q, W, H, zufall = streuung(3)) {
  let x0 = W, y0 = H, x1 = 0, y1 = 0, breit = 0; const tief = abstand(Float32Array.from(loch, v => v ? 0 : 1), W, H); for (let i = 0; i < loch.length; i++) if (loch[i]) { const x = i % W, y = i / W | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); breit = Math.max(breit, tief[i]); } if (x1 < x0) return;
  const p = 3, rand = Math.max(40, breit * 5) | 0; x0 = Math.max(0, x0 - rand); y0 = Math.max(0, y0 - rand); x1 = Math.min(W - 1, x1 + rand); y1 = Math.min(H - 1, y1 + rand); const w0 = x1 - x0 + 1, h0 = y1 - y0 + 1; let F = null, fw = 0, fh = 0, alt = null;
  for (let st = Math.max(0, Math.ceil(Math.log2(Math.max(1, breit / 3)))); st >= 0; st--) {
    const z = 2 ** st, w = Math.floor(w0 / z), h = Math.floor(h0 / z), n = w * h; if (w < 12 || h < 12) continue; const C = [0, 1, 2].map(() => new Float32Array(n)), L = new Uint8Array(n), G = new Float32Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let q = 1, l = 0; const s = [0, 0, 0]; for (let b = 0; b < z; b++) for (let a = 0; a < z; a++) { const i = (y0 + y * z + b) * W + x0 + x * z + a; if (loch[i]) l = 1; if (!Q[i]) q = 0; for (let c = 0; c < 3; c++) s[c] += R[c][i]; } const i = y * w + x; L[i] = l; G[i] = q && !l ? 0 : 1; for (let c = 0; c < 3; c++) C[c][i] = s[c] / z / z; }
    const frei = abstand(G, w, h), quellen = [], ziele = []; for (let y = p; y < h - p; y++) for (let x = p; x < w - p; x++) { const i = y * w + x; if (frei[i] > p) quellen.push(i); } if (quellen.length < 30) continue; const nahL = abstand(L, w, h); for (let y = p; y < h - p; y++) for (let x = p; x < w - p; x++) if (nahL[y * w + x] <= p) ziele.push(y * w + x);
    if (alt) for (let i = 0; i < n; i++) if (L[i]) { const x = Math.min(fw - 1, (i % w) >> 1), y = Math.min(fh - 1, (i / w | 0) >> 1); for (let c = 0; c < 3; c++) C[c][i] = alt[c][y * fw + x]; }
    const N = new Int32Array(n).fill(-1), D = new Float32Array(n).fill(1e9), gilt = i => i >= 0 && i < n && frei[i] > p;
    const weite = (a, b, max) => { let s = 0; for (let y = -p; y <= p; y++) { const i = a + y * w - p, j = b + y * w - p; for (let x = 0; x <= 2 * p; x++) { const e = C[0][i + x] - C[0][j + x], f = C[1][i + x] - C[1][j + x], g = C[2][i + x] - C[2][j + x]; s += e * e + f * f + g * g; } if (s > max) return s; } return s; };
    const probier = (i, j) => { if (!gilt(j)) return; const d = weite(i, j, D[i]); if (d < D[i]) { D[i] = d; N[i] = j; } };
    for (let lauf = 0; lauf < (st ? 5 : 2); lauf++) {
      for (const i of ziele) { if (N[i] < 0) { let j = -1; if (F) { const v = F[Math.min(fh - 1, (i / w | 0) >> 1) * fw + Math.min(fw - 1, (i % w) >> 1)]; if (v >= 0) j = ((v / fw | 0) * 2 + ((i / w | 0) & 1)) * w + v % fw * 2 + (i % w & 1); } N[i] = gilt(j) ? j : quellen[zufall() * quellen.length | 0]; } D[i] = weite(i, N[i], 1e9); }
      for (let r = 0; r < 4; r++) for (let k = 0; k < ziele.length; k++) { const i = ziele[r & 1 ? ziele.length - 1 - k : k], v = r & 1 ? 1 : -1; if (N[i + v] >= 0) probier(i, N[i + v] - v); if (N[i + v * w] >= 0) probier(i, N[i + v * w] - v * w); for (let g = Math.max(w, h) / 2; g > 1; g /= 2) { const x = N[i] % w + (zufall() * 2 - 1) * g | 0, y = (N[i] / w | 0) + (zufall() * 2 - 1) * g | 0; if (x >= p && y >= p && x < w - p && y < h - p) probier(i, y * w + x); } }
      const T = [0, 1, 2].map(() => new Float32Array(n)), Gw = new Float32Array(n); for (const i of ziele) { const g = Math.exp(-D[i] / (st ? .12 : .05)) + 1e-6; for (let y = -p; y <= p; y++) for (let x = -p; x <= p; x++) { const o = i + y * w + x; if (!L[o]) continue; const j = N[i] + y * w + x, f = g * (st ? 1 : 1 / (1 + 2 * (x * x + y * y))); Gw[o] += f; for (let c = 0; c < 3; c++) T[c][o] += f * C[c][j]; } } for (let i = 0; i < n; i++) if (L[i] && Gw[i]) for (let c = 0; c < 3; c++) C[c][i] = T[c][i] / Gw[i];
    } F = N; fw = w; fh = h; alt = C;
    if (!st) for (let i = 0; i < n; i++) if (L[i]) { const o = (y0 + (i / w | 0)) * W + x0 + i % w; for (let c = 0; c < 3; c++) R[c][o] = C[c][i]; }
  }
}
// Der Freisteller trifft das Tier, aber nicht jede Kante. Hier wird er am Foto selbst nachgezogen: Schlieren weg, Kerben von Halmen zu,
// und am Rand aus den Farben innen und außen berechnet, wie viel von jedem Punkt wirklich zum Tier gehört
function nachschneiden(R, A, W, H, u, schliessen) {
  const n = W * H, S = new Float32Array(n); for (let i = 0; i < n; i++) S[i] = A[i] >= .5 ? 1 : 0;
  // 1. Halb Durchsichtiges zählt nur dicht an festen Teilen
  const fest = weich(S, W, H, u * 2.6); for (let i = 0; i < n; i++) A[i] *= S[i] ? 1 : stufig(.03, .2, fest[i]);
  // 2. Lücken von Halmen und Ästen im Körper schließen, mit dem Gefieder daneben. Nur bei Vögeln und Säugetieren: zwischen den Flügeln eines Falters ist wirklich Luft
  const zu = schliessen && kerben(S, W, H, u); if (zu) {
    const innen = new Float32Array(n), breit = Math.max(3, u * 60); for (let i = 0; i < n; i++) innen[i] = S[i] * stufig(.8, 1, fest[i]) + 1e-5 * S[i]; let voll = null;
    for (const s of [u * 5, breit]) { const g = weich(innen, W, H, s), v = R.map(r => weichIn(r, innen, W, H, s, g)); if (!voll) voll = [v, g]; else for (let i = 0; i < n; i++) if (voll[1][i] < .02) for (let c = 0; c < 3; c++) voll[0][c][i] = v[c][i]; } voll = voll[0];
    const nahe = abstand(zu, W, H), loch = new Uint8Array(n), Q = new Uint8Array(n), saum = Math.max(1.5, u * 3); for (let i = 0; i < n; i++) { if (zu[i] || S[i] && nahe[i] <= saum) { loch[i] = 1; for (let c = 0; c < 3; c++) R[c][i] = voll[c][i]; } else if (S[i] && fest[i] > .97) Q[i] = 1; }
    fuellen(R, loch, Q, W, H); for (let i = 0; i < n; i++) if (zu[i]) A[i] = 1;
  }
  // 3. Rand: Farbe innen (F) und außen (B) schätzen, daraus Deckung und reine Tierfarbe
  const nah = weich(A, W, H, u * 1.6), KF = new Float32Array(n), KB = new Float32Array(n); for (let i = 0; i < n; i++) { KF[i] = A[i] ** 4 * stufig(.72, .97, nah[i]) + 1e-4 * A[i] ** 4; KB[i] = (1 - A[i]) ** 4 * stufig(.72, .97, 1 - nah[i]); }
  const gf = weich(KF, W, H, u * 2.8), gb = weich(KB, W, H, u * 2.8), F = R.map(r => weichIn(r, KF, W, H, u * 2.8, gf)), B = R.map(r => weichIn(r, KB, W, H, u * 2.8, gb)), neu = Float32Array.from(A);
  for (let i = 0; i < n; i++) { const d = nah[i]; if (d < .02 || d > .985 || gb[i] < .004) continue; let zz = 0, nn = 0; for (let c = 0; c < 3; c++) { const e = F[c][i] - B[c][i]; zz += (R[c][i] - B[c][i]) * e; nn += e * e; } const sicher = stufig(.015, .12, nn) * stufig(.004, .05, gb[i]) * stufig(.004, .05, gf[i]) * .7, a = grenze(zz / (nn + 1e-5), 0, 1); neu[i] = A[i] + (a - A[i]) * sicher * stufig(.02, .2, d) * (1 - stufig(.86, .985, d)); }
  const ruhig = weich(neu, W, H, u * .55);
  for (let i = 0; i < n; i++) {
    const a = ruhig[i] + (neu[i] - ruhig[i]) * .35, fremd = (1 - stufig(.8, .985, nah[i])) * stufig(.002, .03, gf[i]);
    if (a > .004 && fremd > 0) { const t = Math.max(a, .35), m = gb[i] > .004 ? 1 - a : 0; for (let c = 0; c < 3; c++) { const rein = grenze((R[c][i] - m * B[c][i]) / (1 - m + (m ? t - a : 0) || 1), 0, 1), ziel = F[c][i] + (rein - F[c][i]) * stufig(.45, .98, a) * .75; R[c][i] += (ziel - R[c][i]) * fremd; } }
    A[i] = nah[i] > .985 ? Math.max(A[i], a) : stufig(.1, .92, a);
  }
  // 4. Schmale Teile (Schwungfedern, Krallen) nehmen oft ganz die Farbe von Himmel oder Gras an: gleicht ihr Farbton dem Hintergrund, gilt der aus dem Körper
  const tief = weich(A, W, H, u * 7), KI = new Float32Array(n), KA = new Float32Array(n); for (let i = 0; i < n; i++) { KI[i] = A[i] * stufig(.8, .99, tief[i]) + 1e-6 * A[i]; KA[i] = A[i] < .02 ? 1 : 0; }
  const gi = weich(KI, W, H, u * 26), ga = weich(KA, W, H, u * 14), I = R.map(r => weichIn(r, KI, W, H, u * 26, gi)), U = R.map(r => weichIn(r, KA, W, H, u * 14, ga)), L = helle(R), LI = helle(I), LU = helle(U);
  for (let i = 0; i < n; i++) {
    if (A[i] < .004 || tief[i] > .985 || gi[i] < .002 || ga[i] < .002) continue; let pp = 0, uu = 0, pu = 0; for (let c = 0; c < 3; c++) { const a = R[c][i] - L[i], b = U[c][i] - LU[i]; pp += a * a; uu += b * b; pu += a * b; }
    const m = stufig(.75, .93, pu / Math.sqrt(pp * uu + 1e-9)) * stufig(.04, .14, Math.sqrt(uu)) * stufig(.02, .08, Math.sqrt(pp)) * (1 - stufig(.8, .985, tief[i])); for (let c = 0; c < 3; c++) R[c][i] = grenze(R[c][i] + (I[c][i] - LI[i] - R[c][i] + L[i]) * m, 0, 1);
  }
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
function stile(D, T, W, H, schliessen = true) {
  const n = W * H, u = Math.max(W, H) / 1000, R = [0, 1, 2].map(c => { const r = new Float32Array(n); for (let i = 0; i < n; i++) r[i] = D[i * 4 + c] / 255; return r; }), A = new Float32Array(n); for (let i = 0; i < n; i++) A[i] = T[i * 4 + 3] / 255; nachschneiden(R, A, W, H, u, schliessen); entsaeumen(R, A, W, H, u * .9);
  const natur = new Uint8ClampedArray(n * 4); for (let i = 0; i < n; i++) if (A[i] >= .004) { for (let c = 0; c < 3; c++) natur[i * 4 + c] = R[c][i] * 255 + .5; natur[i * 4 + 3] = A[i] * 255 + .5; } return { natur, blatt: zeichnen(R, A, W, H) };
}
onmessage = async e => {
  const { nr, foto, umriss, teil, w, h, schliessen } = e.data; try {
    const c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(foto, ...teil, 0, 0, w, h); const D = x.getImageData(0, 0, w, h).data; x.clearRect(0, 0, w, h); x.drawImage(umriss, 0, 0, w, h); const { natur, blatt } = stile(D, x.getImageData(0, 0, w, h).data, w, h, schliessen), b = {};
    for (const [k, d] of [['natur', natur], ['blatt', blatt]]) { x.putImageData(new ImageData(d, w, h), 0, 0); b[k] = await c.convertToBlob({ type: 'image/webp', quality: .88 }); if (b[k].type !== 'image/webp') b[k] = await c.convertToBlob({ type: 'image/png' }); } postMessage({ nr, ...b });
  } catch (f) { console.error(f); postMessage({ nr, fehler: String(f.message || f) }); } finally { foto.close?.(); umriss.close?.(); }
};
