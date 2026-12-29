// Zeichnet die Karte der Fotoorte in einem eigenen Thread, damit Schieben und Zoomen nie auf das Zeichnen wartet. karte.js bestellt ein Bild (etwas größer als das Fenster) und bewegt nur das fertige.
// Grobe Karte: daten/karte.json (Natural Earth). Genaue Karte nur für den Besitzer (fein), ab Stufe 8: Vektorkacheln (OpenStreetMap, über OpenFreeMap) vom eigenen Server (/api/kachel, src/kacheln.js); Gästen gibt der Server keine.
// Ohne OffscreenCanvas (alte Browser) lädt karte.js diese Datei als gewöhnliches Skript, dann läuft alles im Haupt-Thread.
const kartenMaler = melde => {
  const klemm = (v, a, b) => v < a ? a : v > b ? b : v, KWELT = z => 256 * 2 ** z, kx = lo => (lo + 180) / 360, ky = la => { const s = Math.sin(klemm(la, -85, 85) * Math.PI / 180); return .5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };
  const werker = typeof document === 'undefined'; let daten = null, laedt = null;

  // ---------- Grobe Karte ----------
  const KEINHEIT = 2 ** 20; // Pfade liegen je Kachel relativ zu ihrer Ecke, sonst reicht die Genauigkeit nah dran nicht
  const schriften = () => !werker || !self.fonts ? null : Promise.race([new Promise(r => setTimeout(r, 2500)), Promise.allSettled([['Mona', 'mona.woff2', { weight: '200 900' }], ['Old Standard', 'old-standard-tt-latin-400-italic.woff2', { style: 'italic' }]].map(([n, d, o]) => { const f = new FontFace(n, `url(${d})`, o); self.fonts.add(f); return f.load(); }))]);
  const holen = () => laedt ||= Promise.all([fetch('daten/karte.json').then(r => { if (!r.ok) throw new Error('Die Karte lädt nicht.'); return r.json(); }), schriften()]).then(([d]) => {
    for (const n of ['w', 'e']) d[n].kacheln = [...new Set(Object.values(d[n]).flatMap(Object.keys))].map(k => { const [lo, la] = k.split(',').map(Number); return { k, lo, x: kx(lo), y: ky(la + 10), x2: kx(lo + 10), y2: ky(la), pfad: {}, eu: lo >= d.europa[0] && lo < d.europa[2] && la >= d.europa[1] && la < d.europa[3] }; });
    daten = d;
  }).catch(e => { laedt = null; throw e; });
  function kartePfad(satz, t, was) {
    if (was in t.pfad) return t.pfad[was]; const l = daten[satz][was][t.k]; if (!l) return t.pfad[was] = null; const p = new Path2D();
    for (const q of l) { let a = 0, b = 0; for (let i = 0; i < q.length; i += 2) { a += q[i]; b += q[i + 1]; const x = (kx(a / 1000) - t.x) * KEINHEIT, y = (ky(b / 1000) - t.y) * KEINHEIT; i ? p.lineTo(x, y) : p.moveTo(x, y); } if (was === 'land' || was === 'see') p.closePath(); }
    return t.pfad[was] = p;
  }

  // ---------- Kacheln lesen ----------
  const DFLAECHE = { wood: 'wald', grass: 'wiese', wetland: 'moor', sand: 'sand', residential: 'ort', suburb: 'ort', neighbourhood: 'ort', commercial: 'ort', industrial: 'ort', retail: 'ort' };
  const DWEG = { motorway: 'autobahn', trunk: 'autobahn', primary: 'strasse', secondary: 'strasse', tertiary: 'gasse', minor: 'gasse', service: 'zufahrt', track: 'pfad', path: 'pfad', rail: 'bahn' };

  // Kachel lesen (Mapbox Vector Tile, protobuf): Flächen und Linien werden gleich zu Pfaden, Namen zu einer Liste
  function kachelLesen(puffer) {
    const u = new Uint8Array(puffer), d = new DataView(puffer), utf = new TextDecoder(); let p = 0; const pfade = {}, namen = [], pfad = n => pfade[n] ||= new Path2D();
    const zahl = () => { let r = 0, m = 1, b; do { b = u[p++]; r += (b & 127) * m; m *= 128; } while (b > 127); return r; };
    const felder = (ende, tu) => { while (p < ende) { const t = zahl(), f = Math.floor(t / 8), a = t & 7; if (a === 2) { const l = zahl(), e = p + l; tu(f, p, e); p = e; } else if (a === 0) tu(f, zahl()); else if (a === 5) { p += 4; tu(f, d.getFloat32(p - 4, true)); } else if (a === 1) { p += 8; tu(f, d.getFloat64(p - 8, true)); } else throw new Error('Kachel'); } };
    const text = (a, e) => utf.decode(u.subarray(a, e));
    const wert = (a, e) => { let w = null; p = a; felder(e, (f, x, y) => { w = f === 1 ? text(x, y) : f === 6 ? (x % 2 ? -(x + 1) / 2 : x / 2) : f === 7 ? !!x : x; }); return w; };
    felder(u.length, (f, a, e) => {
      if (f !== 3) return; let ebene = '', weite = 4096; const teile = [], schl = [], werte = []; p = a; felder(e, (f, x, y) => { if (f === 1) ebene = text(x, y); else if (f === 2) teile.push([x, y]); else if (f === 3) schl.push(text(x, y)); else if (f === 4) werte.push([x, y]); else if (f === 5) weite = x; });
      if (!['water', 'waterway', 'landcover', 'landuse', 'park', 'transportation', 'building', 'boundary', 'place', 'water_name', 'mountain_peak', 'transportation_name'].includes(ebene)) return; const w = werte.map(([x, y]) => wert(x, y)), s = 4096 / weite;
      for (const [x, y] of teile) {
        let art = 0, geo = null; const m = {}; p = x; felder(y, (f, a, e) => { if (f === 2) { p = a; while (p < e) { const k = zahl(); m[schl[k]] = w[zahl()]; } } else if (f === 3) art = a; else if (f === 4) geo = [a, e]; }); if (!geo) continue; const c = m.class;
        let ziel = ''; if (ebene === 'water') ziel = art === 3 ? 'wasser' : ''; else if (ebene === 'waterway') ziel = /river|canal/.test(c) ? 'fluss' : 'bach'; else if (ebene === 'landcover' || ebene === 'landuse') ziel = art === 3 ? DFLAECHE[c] : ''; else if (ebene === 'building') ziel = art === 3 ? 'haus' : ''; else if (ebene === 'transportation') ziel = art === 2 ? DWEG[c] : ''; else if (ebene === 'boundary') ziel = m.maritime ? '' : m.admin_level <= 2 ? 'grenze' : m.admin_level === 4 ? 'gau' : ''; else if (ebene === 'park') ziel = art === 3 ? 'schutz' : '';
        const name = m['name:de'] || m.name, will = name && (['place', 'water_name', 'mountain_peak', 'transportation_name'].includes(ebene) || ebene === 'park' && art === 1); if (!ziel && !will) continue;
        const P = ziel && pfad(ziel), linie = will ? [] : null; let X = 0, Y = 0; p = geo[0]; while (p < geo[1]) { const b = zahl(), was = b & 7; if (was === 7) { P && P.closePath(); continue; } for (let n = b >> 3; n--;) { const q = zahl(), r = zahl(); X += q % 2 ? -(q + 1) / 2 : q / 2; Y += r % 2 ? -(r + 1) / 2 : r / 2; if (P) was === 1 ? P.moveTo(X * s, Y * s) : P.lineTo(X * s, Y * s); linie?.push([X * s, Y * s]); } }
        if (!will || !linie.length) continue; const i = linie.length >> 1, o = linie[Math.max(0, i - 1)], n = { name, e: ebene, c, r: m.rank ?? 99, x: linie[i][0], y: linie[i][1] }; if (ebene === 'transportation_name') { if (linie.length < 2) continue; let l = 0; for (let j = 1; j < linie.length; j++) l += Math.hypot(linie[j][0] - linie[j - 1][0], linie[j][1] - linie[j - 1][1]); Object.assign(n, { l, x: (o[0] + n.x) / 2, y: (o[1] + n.y) / 2, w: Math.atan2(n.y - o[1], n.x - o[0]) }); } if (n.x >= 0 && n.y >= 0 && n.x < 4096 && n.y < 4096) namen.push(n);
      }
    });
    return { pfade, namen };
  }

  // ---------- Kacheln laden ----------
  const kacheln = new Map(), wunsch = {}; let laeuft = 0, plan = 0;
  const da = k => { const e = kacheln.get(k); if (e) { kacheln.delete(k); kacheln.set(k, e); } return e; }; // zuletzt Benutztes steht hinten
  const gewollt = () => [...(wunsch.haupt || []), ...(wunsch.unter || [])];
  function kachelnHolen() {
    for (const k of gewollt()) {
      if (laeuft >= 6) break; const alt = kacheln.get(k); if (alt && !(alt.weg && Date.now() - alt.weg > 20000)) continue; laeuft++; const e = { da: null }; kacheln.set(k, e);
      fetch('/api/kachel/' + k).then(async r => { if (!r.ok) throw new Error(r.status); const b = await r.arrayBuffer(); e.da = b.byteLength ? kachelLesen(b) : { pfade: {}, namen: [] }; }).catch(x => { e.weg = Date.now(); console.error('Kachel', k, x.message); }).finally(() => { laeuft--; kachelnHolen(); if (!laeuft) { clearTimeout(plan); plan = 0; melde({ neu: 1 }); } else plan ||= setTimeout(() => { plan = 0; melde({ neu: 1 }); }, 150); });
    }
    if (kacheln.size > 160) { const jetzt = new Set(gewollt()); for (const [k, e] of kacheln) { if (kacheln.size <= 120) break; if ((e.da || e.weg) && !jetzt.has(k)) kacheln.delete(k); } }
  }

  // ---------- Genaue Karte zeichnen ----------
  // Zeichnet, was da ist; fehlt eine Kachel noch, springt eine gröbere ein, sonst bleibt die grobe Karte darunter stehen
  function detailSicht(K) {
    const tz = klemm(Math.floor(K.z - .7), 0, 14), n = 2 ** tz, s = KWELT(K.z) / n, W = n - 1, [x0, y0] = [K.x * n - K.B / 2 / s, K.y * n - K.H / 2 / s], l = [], sicht = []; K.namenliste = []; K.offen = 0;
    for (let y = klemm(Math.floor(y0), 0, W); y <= klemm(Math.floor(y0 + K.H / s), 0, W); y++) for (let x = klemm(Math.floor(x0), 0, W); x <= klemm(Math.floor(x0 + K.B / s), 0, W); x++) { sicht.push([tz, x, y]); let e = null, t = 0; for (; t < 6 && !(e = da(`${tz - t}/${x >> t}/${y >> t}`)?.da); t++); if (e) l.push({ x, y, t, e }); if (!e || t) K.offen++; }
    wunsch[K.blatt] = sicht.sort((a, b) => Math.hypot(a[1] + .5 - K.x * n, a[2] + .5 - K.y * n) - Math.hypot(b[1] + .5 - K.x * n, b[2] + .5 - K.y * n)).map(t => t.join('/')); kachelnHolen(); return { l, x0, y0, s, tz, ganz: l.length === sicht.length };
  }
  function detailMalen(c, F, K, { l, x0, y0, s, tz }) {
    const D = K.D, z = K.z, br = (a, w = .55) => a * 2 ** ((z - 14) * w);
    for (const { x, y, t, e } of l) {
      const g = s * 2 ** t, ox = ((x >> t) / 2 ** (tz - t) - K.x) * KWELT(z) + K.B / 2, oy = ((y >> t) / 2 ** (tz - t) - K.y) * KWELT(z) + K.H / 2, k = g / 4096, a = [(x - x0) * s, (y - y0) * s, (x + 1 - x0) * s, (y + 1 - y0) * s].map(v => Math.round(v * D));
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(a[0], a[1], a[2] - a[0], a[3] - a[1]); c.clip(); c.fillStyle = F.land; c.fillRect(a[0], a[1], a[2] - a[0], a[3] - a[1]); c.setTransform(k * D, 0, 0, k * D, ox * D, oy * D);
      const P = e.pfade, voll = (w, f) => { if (P[w]) { c.fillStyle = f; c.fill(P[w]); } }, zug = (w, f, b, m = []) => { if (P[w]) { c.strokeStyle = f; c.lineWidth = b / k; c.setLineDash(m.map(v => v / k)); c.stroke(P[w]); } };
      voll('ort', F.ort); voll('wiese', F.wiese); voll('moor', F.moor); voll('sand', F.sand); voll('wald', F.wald); if (z >= 10) zug('schutz', F.schutz, 1.2, [5, 4]); if (z >= 11.5) zug('bach', F.wasser, klemm(br(1.3), .6, 4)); zug('fluss', F.wasser, klemm(br(2.6), .8, 9)); voll('wasser', F.wasser); if (z >= 14) voll('haus', F.haus);
      if (z >= 13) zug('pfad', F.pfad, klemm(br(1), .8, 2), [4, 3]); if (z >= 11) zug('bahn', F.bahn, klemm(br(1), .7, 2)); if (z >= 13) zug('zufahrt', F.gasse, klemm(br(1.2), .6, 6)); if (z >= 11) zug('gasse', F.gasse, klemm(br(2.2), .6, 11)); zug('strasse', F.strasse, klemm(br(3.4), .8, 14)); zug('autobahn', F.autobahn, klemm(br(4.4), 1.2, 17)); zug('gau', F.gau, 1, [3, 3]); zug('grenze', F.grenze, 1.4); c.restore();
      for (const m of e.namen) { const X = ox + m.x * k, Y = oy + m.y * k; if (X >= (x - x0) * s && Y >= (y - y0) * s && X < (x + 1 - x0) * s && Y < (y + 1 - y0) * s) K.namenliste.push({ ...m, X, Y, L: (m.l || 0) * k }); }
    }
    c.setLineDash([]); return l.length > 0;
  }
  const DORT = { city: 0, town: 1, village: 2, suburb: 3, hamlet: 4, neighbourhood: 5, quarter: 5, isolated_dwelling: 6, island: 2, islet: 5 };
  function detailNamen(c, F, K, rein, wort) {
    const z = K.z, da = new Set(), l = K.namenliste.map(n => ({ ...n, g: n.e === 'place' ? DORT[n.c] : n.e === 'transportation_name' ? 9 : n.e === 'mountain_peak' ? 6 : 4.5 })).filter(n => n.g !== undefined && (n.g < 2 || n.g < 3 && z >= 10 || n.g < 5 && z >= 11.5 || n.g < 9 && z >= 13 || z >= 14.5)).sort((a, b) => a.g - b.g || a.r - b.r || b.L - a.L); c.textAlign = 'center'; let n = 0;
    for (const m of l) {
      if (n > 90 * K.viel) break; const strasse = m.g === 9, natur = m.g === 4.5; if (da.has(m.e + m.name)) continue; c.font = strasse ? '400 11px Mona,sans-serif' : natur ? 'italic 14px "Old Standard",serif' : `${m.g < 2 ? 500 : 400} ${m.g < 1 ? 15 : m.g < 2 ? 13.5 : 12}px Mona,sans-serif`; const w = c.measureText(m.name).width, farbe = natur ? m.e === 'park' ? F.schutz : F.wasserwort : strasse ? F.staat : F.schrift;
      if (!strasse) { if (rein(m.X - w / 2, m.Y - 8, w, 16)) { da.add(m.e + m.name); n++; wort(m.name, m.X, m.Y, farbe); } continue; }
      if (m.L < w * 1.1) continue; const a = Math.abs(m.w) > Math.PI / 2 ? m.w + Math.PI : m.w, bx = Math.abs(Math.cos(a)) * w + 11, by = Math.abs(Math.sin(a)) * w + 11; if (!rein(m.X - bx / 2, m.Y - by / 2, bx, by)) continue; da.add(m.e + m.name); n++; c.save(); c.translate(m.X, m.Y); c.rotate(a); wort(m.name, 0, 0, farbe); c.restore();
    }
  }
  function karteNamen(c, F, K, kBild) {
    const voll = K.kaesten.slice(), rein = (x, y, w, h) => { if (x < 4 || y < 4 || x + w > K.B - 4 || y + h > K.H - 4 || voll.some(k => x < k[2] && x + w > k[0] && y < k[3] && y + h > k[1])) return false; voll.push([x - 5, y - 3, x + w + 5, y + h + 3]); return true; };
    c.lineJoin = 'round'; c.textBaseline = 'middle'; const wort = (t, x, y, farbe) => { K.worte.push(t); c.strokeStyle = F.land; c.lineWidth = 3; c.strokeText(t, x, y); c.fillStyle = farbe; c.fillText(t, x, y); };
    if (K.gezeigt) return detailNamen(c, F, K, rein, wort);
    if (K.z < 6.4) { c.textAlign = 'center'; c.font = `italic ${K.z < 4 ? 14 : 17}px "Old Standard",serif`; for (const [n, la, lo, ab] of daten.staaten) { if (ab > K.z + .4) continue; const [x, y] = kBild(kx(lo), ky(la)), w = c.measureText(n).width; if (x > -99 && x < K.B + 99 && rein(x - w / 2, y - 10, w, 20)) wort(n, x, y, F.staat); } }
    if (K.z < 4.3) return; c.textAlign = 'left'; const ab = 1000 * 2.3 ** (4.2 - K.z); let n = 0;
    for (const [name, la, lo, b] of daten.orte) { if (b < ab || n > 70 * K.viel) break; const [x, y] = kBild(kx(lo), ky(la)); if (x < 0 || y < 0 || x > K.B || y > K.H) continue; c.font = `${b > 500 ? 500 : 400} ${b > 500 ? 13.5 : 12}px Mona,sans-serif`; const w = c.measureText(name).width; if (!rein(x - 4, y - 8, w + 13, 16)) continue; n++; { const k = voll.at(-1); k[0] -= 26; k[1] -= 16; k[2] += 26; k[3] += 16; } /* Luft um die Städte, damit die eigenen Orte auffallen */ c.beginPath(); c.arc(x, y, b > 500 ? 2.6 : 2, 0, 7); c.fillStyle = F.schrift; c.fill(); wort(name, x + 7, y + .5, F.schrift); }
  }

  // ---------- Auftrag ----------
  // K = { x, y, z: Mitte und Stufe, B, H: Größe in px, D: Pixeldichte, F: Farben, fein, namen, kaesten: hier keine Namen, viel: Fläche im Verhältnis zum Fenster, blatt }
  function malen(K) {
    const t0 = performance.now(), s = KWELT(K.z), F = K.F, D = K.D, C = K.C = werker ? new OffscreenCanvas(Math.round(K.B * D), Math.round(K.H * D)) : Object.assign(document.createElement('canvas'), { width: Math.round(K.B * D), height: Math.round(K.H * D) }), c = C.getContext('2d', { alpha: false, willReadFrequently: werker }), nah = K.z >= 4.6; K.worte = []; // willReadFrequently: hier rechnen statt in der Grafikeinheit, die braucht das Bewegen
    const kBild = (x, y) => [(x - K.x) * s + K.B / 2, (y - K.y) * s + K.H / 2];
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = F.wasser; c.fillRect(0, 0, K.C.width, K.C.height); c.lineJoin = c.lineCap = 'round';
    const sicht = K.fein ? detailSicht(K) : (wunsch[K.blatt] = [], null); if (!sicht?.ganz) grundMalen(c, F, K, kBild, s, nah);
    K.gezeigt = !!sicht && detailMalen(c, F, K, sicht); c.setTransform(D, 0, 0, D, 0, 0); if (K.namen) karteNamen(c, F, K, kBild);
    return { nr: K.nr, bild: werker ? C.transferToImageBitmap() : C, fein: K.gezeigt, offen: K.offen || 0, worte: K.worte, ms: performance.now() - t0 };
  }
  function grundMalen(c, F, K, kBild, s, nah) {
    const D = K.D; const l = x => { const [a, b] = kBild(x.x, x.y), [a2, b2] = kBild(x.x2, x.y2); return a2 > -20 && b2 > -20 && a < K.B + 20 && b < K.H + 20; }, teile = [...daten.w.kacheln.filter(t => !(nah && t.eu)).map(t => ['w', t]), ...(nah ? daten.e.kacheln.map(t => ['e', t]) : [])].filter(([, t]) => l(t));
    const alle = (was, tu) => { for (const [satz, t] of teile) { const p = kartePfad(satz, t, was); if (!p) continue; const [x, y] = kBild(t.x, t.y), k = s / KEINHEIT * D; c.setTransform(k, 0, 0, k, x * D, y * D); tu(p, KEINHEIT / s); } };
    c.fillStyle = F.land; alle('land', p => c.fill(p, 'evenodd'));
    const strich = (was, farbe, b, muster = []) => { c.strokeStyle = farbe; alle(was, (p, px) => { c.lineWidth = b * px; c.setLineDash(muster.map(m => m * px)); c.stroke(p); }); c.setLineDash([]); };
    if (K.z >= 7) strich('bach', F.fluss, klemm((K.z - 6) * .45, .4, 1.4)); if (K.z >= 4) strich('fluss', F.fluss, klemm((K.z - 3) * .4, .5, 2.4)); c.fillStyle = F.wasser; alle('see', p => c.fill(p, 'evenodd'));
    if (K.z >= 5.6) strich('gau', F.gau, 1, [3, 3]); strich('grenze', F.grenze, klemm(K.z / 5, .7, 1.5)); c.setTransform(D, 0, 0, D, 0, 0);
  }
  return async K => { try { await holen(); if (K.holen) return melde({ daten: { orte: daten.orte, gegenden: daten.gegenden } }); melde(malen(K)); } catch (e) { melde({ nr: K.nr, fehler: e.message }); } };
};
if (typeof document === 'undefined') { const m = kartenMaler(d => postMessage(d, d.bild ? [d.bild] : [])); onmessage = e => m(e.data); }
