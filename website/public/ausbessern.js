// Freisteller von Hand ausbessern: mit dem Pinsel Äste wegnehmen oder fehlende Stücke dazunehmen. Offen über „Nachmessen“.
// Der Pinsel hält an Kanten im Foto an: in der Mitte wirkt er immer, nach außen nur so weit, wie die Farbe ähnlich bleibt.
async function ausbessern(f, weiter) {
  const M = $('mess'), bild = neu('div', 'mbild abbild'), seiteR = neu('div', 'mseite'), hinweis = neu('div', 'mhinweis', 'Lädt …'); Mess = { f, a: ART[f.art] }; M.replaceChildren(bild, seiteR); bild.append(hinweis);
  let B, T; try { [B, T] = await Promise.all([vomServer(f), fetch(bildT(f)).then(r => { if (!r.ok) throw new Error('Bild lädt nicht.'); return r.blob(); }).then(createImageBitmap)]); } catch (e) { melden(e.message); return weiter(); } if (Mess?.f !== f) return;
  // Ausschnitt um das Tier, damit sich auch Fehlendes dazunehmen lässt
  const [tx, ty, tw, th] = f.tafel, r0 = .16 * Math.max(tw, th), X0 = Math.max(0, tx - r0), Y0 = Math.max(0, ty - r0), BW = Math.min(f.w, tx + tw + r0) - X0, BH = Math.min(f.h, ty + th + r0) - Y0, q = B.width / f.w, z = Math.min(q, 1700 / Math.max(BW, BH)), W = Math.max(1, Math.round(BW * z)), H = Math.max(1, Math.round(BH * z)), n = W * H;
  const blatt = neu('div', 'abblatt'), foto = neu('canvas'), schleier = neu('canvas'), ring = neu('i', 'abring'); for (const c of [foto, schleier]) { c.width = W; c.height = H; } const fx = foto.getContext('2d', { willReadFrequently: true }), sx = schleier.getContext('2d', { willReadFrequently: true }); fx.imageSmoothingQuality = 'high'; fx.drawImage(B, X0 * q, Y0 * q, BW * q, BH * q, 0, 0, W, H); B.close();
  sx.drawImage(T, (tx - X0) * z, (ty - Y0) * z, tw * z, th * z); T.close(); let A = new Uint8Array(n); { const d = sx.getImageData(0, 0, W, H).data; for (let i = 0; i < n; i++) A[i] = d[i * 4 + 3]; } const V = new Uint8ClampedArray(n * 4);
  const kante = (() => { const w = foto.width, k = neu('canvas'); k.width = W; k.height = H; const x = k.getContext('2d', { willReadFrequently: true }); x.filter = `blur(${Math.max(1, Math.max(W, H) / 900)}px)`; x.drawImage(foto, 0, 0); return x.getImageData(0, 0, w, H).data; })();
  const malen = (x0 = 0, y0 = 0, x1 = W, y1 = H) => { x0 = Math.max(0, x0 | 0); y0 = Math.max(0, y0 | 0); x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1)); if (x1 <= x0 || y1 <= y0) return; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * W + x; V[i * 4] = 13; V[i * 4 + 1] = 13; V[i * 4 + 2] = 12; V[i * 4 + 3] = (255 - A[i]) * .8; } sx.putImageData(new ImageData(V, W, H), 0, 0, x0, y0, x1 - x0, y1 - y0); };
  malen(); blatt.append(foto, schleier); bild.replaceChildren(blatt, ring); ring.hidden = true;
  let s = 1, ox = 0, oy = 0, weg = true, dick = mobil() ? 26 : 22; const lege = () => { blatt.style.transform = `translate(${ox}px,${oy}px) scale(${s})`; }, einpassen = () => { const w = bild.clientWidth, h = bild.clientHeight; s = Math.min(w / W, h / H) * .96; ox = (w - W * s) / 2; oy = (h - H * s) / 2; lege(); };
  Object.assign(blatt.style, { width: W + 'px', height: H + 'px' }); Mess.lege = einpassen;
  const zoomen2 = (f2, px, py) => { const klein = Math.min(bild.clientWidth / W, bild.clientHeight / H) * .6, neuS = klemm(s * f2, klein, 12); ox = px - (px - ox) * neuS / s; oy = py - (py - oy) * neuS / s; s = neuS; lege(); };

  // Ein Tupfer: Weg vom Mittelpunkt aus, Kanten im Foto machen ihn länger
  const tupfen = (cx, cy, r) => {
    const g = Math.max(1, r / 34), R = Math.ceil(r / g) + 1, N = 2 * R + 1, D = new Float32Array(N * N).fill(1e9), F = new Float32Array(N * N * 3); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (klemm(Math.round(cy + (y - R) * g), 0, H - 1) * W + klemm(Math.round(cx + (x - R) * g), 0, W - 1)) * 4, o = (y * N + x) * 3; F[o] = kante[i]; F[o + 1] = kante[i + 1]; F[o + 2] = kante[i + 2]; }
    D[R * N + R] = 0; const schritt = (i, j, l) => { const d = D[j] + l * (1 + Math.max(0, Math.abs(F[i * 3] - F[j * 3]) + Math.abs(F[i * 3 + 1] - F[j * 3 + 1]) + Math.abs(F[i * 3 + 2] - F[j * 3 + 2]) - 14) * R / 260); if (d < D[i]) D[i] = d; }, w2 = Math.SQRT2;
    for (let l = 0; l < 2; l++) { for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; schritt(i, i - 1, 1); schritt(i, i - N, 1); schritt(i, i - N - 1, w2); schritt(i, i - N + 1, w2); } for (let y = N - 2; y; y--) for (let x = N - 2; x; x--) { const i = y * N + x; schritt(i, i + 1, 1); schritt(i, i + N, 1); schritt(i, i + N + 1, w2); schritt(i, i + N - 1, w2); } }
    const x0 = Math.max(0, Math.floor(cx - r)), y0 = Math.max(0, Math.floor(cy - r)), x1 = Math.min(W - 1, Math.ceil(cx + r)), y1 = Math.min(H - 1, Math.ceil(cy + r)), kern = r * .3;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const e = Math.hypot(x - cx, y - cy); if (e > r) continue; const u = klemm((x - cx) / g + R, 0, N - 1.001), v = klemm((y - cy) / g + R, 0, N - 1.001), a = u | 0, b = v | 0, p = u - a, t = v - b, d = ((D[b * N + a] * (1 - p) + D[b * N + a + 1] * p) * (1 - t) + (D[(b + 1) * N + a] * (1 - p) + D[(b + 1) * N + a + 1] * p) * t) * g * .92, w = Math.max(klemm((r - d) / 2, 0, 1), klemm((kern - e) / 2, 0, 1)) * 255, i = y * W + x; A[i] = weg ? Math.min(A[i], 255 - w) : Math.max(A[i], w); }
    malen(x0, y0, x1 + 1, y1 + 1);
  };
  const zeiger = new Map(), schritte = []; let zug = null, griff = null; const ort = e => { const r = bild.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, zurueck = () => { if (!schritte.length) return; A = schritte.pop(); malen(); knopf(); };
  const ringen = (p, da) => { ring.hidden = !da; Object.assign(ring.style, { left: p[0] + 'px', top: p[1] + 'px', width: dick * 2 + 'px', height: dick * 2 + 'px' }); };
  bild.onpointerdown = e => {
    if (e.button > 1) return; e.preventDefault(); bild.setPointerCapture(e.pointerId); const p = ort(e); zeiger.set(e.pointerId, p);
    if (zeiger.size === 2 || e.button === 1) { if (zug) { if (zug.lang < 24) { A = schritte.pop(); malen(); knopf(); } zug = null; } griff = [...zeiger.values()].map(p => [...p]); ring.hidden = true; return; } if (zeiger.size > 2) return;
    schritte.push(A.slice()); if (schritte.length > 15) schritte.shift(); knopf(); zug = { p, lang: 0 }; ringen(p, true); tupfen((p[0] - ox) / s, (p[1] - oy) / s, dick / s);
  };
  bild.onpointermove = e => {
    const p = ort(e); if (!zeiger.has(e.pointerId)) { if (e.pointerType === 'mouse') ringen(p, true); return; } zeiger.set(e.pointerId, p);
    if (griff) { const l = [...zeiger.values()], m = l => l.length > 1 ? [(l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2] : l[0], a = m(griff), b = m(l); if (griff.length > 1 && l.length > 1) zoomen2(Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) / Math.max(20, Math.hypot(griff[0][0] - griff[1][0], griff[0][1] - griff[1][1])), ...a); ox += b[0] - a[0]; oy += b[1] - a[1]; lege(); griff = l.map(p => [...p]); return; }
    if (!zug) return; ringen(p, true); const d = Math.hypot(p[0] - zug.p[0], p[1] - zug.p[1]), k = Math.max(3, dick * .4); if (d < k) return; const m = Math.floor(d / k); for (let i = 1; i <= m; i++) { const x = zug.p[0] + (p[0] - zug.p[0]) * i / m, y = zug.p[1] + (p[1] - zug.p[1]) * i / m; tupfen((x - ox) / s, (y - oy) / s, dick / s); } zug.lang += d; zug.p = p;
  };
  bild.onpointerup = bild.onpointercancel = e => { zeiger.delete(e.pointerId); if (!zeiger.size) { zug = griff = null; if (e.pointerType !== 'mouse') ring.hidden = true; } else if (griff) griff = [...zeiger.values()].map(p => [...p]); }; bild.onpointerleave = () => { if (!zeiger.size) ring.hidden = true; };
  bild.onwheel = e => { e.preventDefault(); zoomen2(Math.exp(-e.deltaY * .0016), ...ort(e)); };

  const kopf = neu('div', 'mkopf'), arten = neu('div', 'chips'), fuss = neu('div', 'mfuss'), rueck = neu('button', 'tk', 'Rückgängig'), ab = neu('button', 'tk', 'Abbrechen'), ok = neu('button', 'tk ja', 'Übernehmen'); kopf.append(neu('h2', '', 'Ausbessern'), neu('em', '', ART[f.art].name));
  const wahlM = () => arten.replaceChildren(...[['Wegnehmen', true], ['Dazunehmen', false]].map(([t, w]) => { const b = neu('button', 'chip' + (weg === w ? ' an' : ''), t); b.setAttribute('aria-pressed', weg === w); b.onclick = () => { weg = w; wahlM(); }; return b; })), knopf = () => { rueck.disabled = !schritte.length; ok.disabled = !schritte.length; };
  rueck.onclick = zurueck; ab.onclick = weiter; ok.onclick = async () => {
    for (const b of [rueck, ab, ok]) b.disabled = true; ok.textContent = 'Wird gespeichert …'; bild.style.pointerEvents = 'none';
    try { // tafelbild() spreizt die Deckung, hier das Gegenstück dazu
      const d = fx.getImageData(0, 0, W, H); for (let i = 0; i < n; i++) d.data[i * 4 + 3] = A[i] < 3 ? 0 : A[i] > 252 ? 255 : 41 + A[i] * .74; fx.putImageData(d, 0, 0); const neuF = await freiAblegen(f, await createImageBitmap(foto), [X0, Y0, BW, BH], { hand: true }); if (!neuF) throw new Error('Es ist nichts mehr übrig.'); if (Mess?.f === f) weiter();
    } catch (e) { melden(e.message); if (Mess?.f !== f) return; schritte.push(A.slice()); fx.globalCompositeOperation = 'destination-over'; ok.textContent = 'Übernehmen'; ab.disabled = false; knopf(); bild.style.pointerEvents = ''; }
  };
  wahlM(); knopf(); fuss.append(rueck, ab, ok); seiteR.append(kopf, arten, schieber('Pinsel', 6, 70, 1, dick, v => { dick = v; }), fuss); requestAnimationFrame(einpassen);
}
