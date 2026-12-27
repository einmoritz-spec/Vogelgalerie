// Genaue Karte nur für den Besitzer, ab Stufe 8: Vektorkacheln (OpenStreetMap, über OpenFreeMap), geholt vom eigenen Server (/api/kachel, src/kacheln.js) und hier gelesen und gezeichnet.
// Gäste und die Vorschau der Gästeansicht bleiben bei der groben Karte aus daten/karte.json; der Server gibt ihnen auch keine Kacheln.
const Detail = { k: new Map(), laeuft: 0, plan: 0, zeit: 0, sicht: [] }, DETAILAB = 8, detailAn = () => !alsGast() && Karte.z >= DETAILAB;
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

// ---------- Laden ----------
const kachelSchl = (z, x, y) => z + '/' + x + '/' + y;
function kachelnHolen() {
  if (!karteAn() || !detailAn()) return; const offen = Detail.sicht.map(t => kachelSchl(...t)).filter(k => { const e = Detail.k.get(k); return !e || e.weg && Date.now() - e.weg > 20000; });
  for (const k of offen) { if (Detail.laeuft >= 6) break; Detail.laeuft++; const e = { da: null }; Detail.k.set(k, e); api('kachel/' + k).then(async r => { const b = await r.arrayBuffer(); e.da = b.byteLength ? kachelLesen(b) : { pfade: {}, namen: [] }; }).catch(x => { e.weg = Date.now(); console.error('Kachel', k, x.message); }).finally(() => { Detail.laeuft--; karteMalen(); kachelnHolen(); }); }
  if (Detail.k.size > 140) { const jetzt = new Set(Detail.sicht.map(t => kachelSchl(...t))); for (const [k, e] of Detail.k) { if (Detail.k.size <= 100) break; if ((e.da || e.weg) && !jetzt.has(k)) Detail.k.delete(k); } }
}

// ---------- Zeichnen ----------
// Zeichnet, was da ist; fehlt eine Kachel noch, springt eine gröbere ein, sonst bleibt die grobe Karte darunter stehen
function detailMalen(c, F, D) {
  const K = Karte, tz = klemm(Math.floor(K.z - .7), 0, 14), n = 2 ** tz, s = KWELT(K.z) / n, W = (n - 1), [x0, y0] = [K.x * n - K.B / 2 / s, K.y * n - K.H / 2 / s], l = []; Detail.sicht = []; Detail.namen = [];
  for (let y = klemm(Math.floor(y0), 0, W); y <= klemm(Math.floor(y0 + K.H / s), 0, W); y++) for (let x = klemm(Math.floor(x0), 0, W); x <= klemm(Math.floor(x0 + K.B / s), 0, W); x++) { Detail.sicht.push([tz, x, y]); let e = null, t = 0; for (; t < 6 && !(e = Detail.k.get(kachelSchl(tz - t, x >> t, y >> t))?.da); t++); if (e) l.push({ x, y, t, e }); }
  Detail.sicht.sort((a, b) => Math.hypot(a[1] + .5 - K.x * n, a[2] + .5 - K.y * n) - Math.hypot(b[1] + .5 - K.x * n, b[2] + .5 - K.y * n)); clearTimeout(Detail.plan); Detail.plan = setTimeout(kachelnHolen, 130); const z = K.z, br = (a, w = .55) => a * 2 ** ((z - 14) * w);
  for (const { x, y, t, e } of l) {
    const g = s * 2 ** t, ox = ((x >> t) / 2 ** (tz - t) - K.x) * KWELT(z) + K.B / 2, oy = ((y >> t) / 2 ** (tz - t) - K.y) * KWELT(z) + K.H / 2, k = g / 4096, a = [(x - x0) * s, (y - y0) * s, (x + 1 - x0) * s, (y + 1 - y0) * s].map(v => Math.round(v * D));
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(a[0], a[1], a[2] - a[0], a[3] - a[1]); c.clip(); c.fillStyle = F.land; c.fillRect(a[0], a[1], a[2] - a[0], a[3] - a[1]); c.setTransform(k * D, 0, 0, k * D, ox * D, oy * D);
    const P = e.pfade, voll = (w, f) => { if (P[w]) { c.fillStyle = f; c.fill(P[w]); } }, zug = (w, f, b, m = []) => { if (P[w]) { c.strokeStyle = f; c.lineWidth = b / k; c.setLineDash(m.map(v => v / k)); c.stroke(P[w]); } };
    voll('ort', F.ort); voll('wiese', F.wiese); voll('moor', F.moor); voll('sand', F.sand); voll('wald', F.wald); if (z >= 10) zug('schutz', F.schutz, 1.2, [5, 4]); if (z >= 11.5) zug('bach', F.wasser, klemm(br(1.3), .6, 4)); zug('fluss', F.wasser, klemm(br(2.6), .8, 9)); voll('wasser', F.wasser); if (z >= 14) voll('haus', F.haus);
    if (z >= 13) zug('pfad', F.pfad, klemm(br(1), .8, 2), [4, 3]); if (z >= 11) zug('bahn', F.bahn, klemm(br(1), .7, 2)); if (z >= 13) zug('zufahrt', F.gasse, klemm(br(1.2), .6, 6)); if (z >= 11) zug('gasse', F.gasse, klemm(br(2.2), .6, 11)); zug('strasse', F.strasse, klemm(br(3.4), .8, 14)); zug('autobahn', F.autobahn, klemm(br(4.4), 1.2, 17)); zug('gau', F.gau, 1, [3, 3]); zug('grenze', F.grenze, 1.4); c.restore();
    for (const m of e.namen) { const X = ox + m.x * k, Y = oy + m.y * k; if (X >= (x - x0) * s && Y >= (y - y0) * s && X < (x + 1 - x0) * s && Y < (y + 1 - y0) * s) Detail.namen.push({ ...m, X, Y, L: (m.l || 0) * k }); }
  }
  c.setLineDash([]); return l.length > 0;
}
const DORT = { city: 0, town: 1, village: 2, suburb: 3, hamlet: 4, neighbourhood: 5, quarter: 5, isolated_dwelling: 6, island: 2, islet: 5 };
function detailNamen(c, F, rein, wort) {
  const z = Karte.z, da = new Set(), l = Detail.namen.map(n => ({ ...n, g: n.e === 'place' ? DORT[n.c] : n.e === 'transportation_name' ? 9 : n.e === 'mountain_peak' ? 6 : 4.5 })).filter(n => n.g !== undefined && (n.g < 2 || n.g < 3 && z >= 10 || n.g < 5 && z >= 11.5 || n.g < 9 && z >= 13 || z >= 14.5)).sort((a, b) => a.g - b.g || a.r - b.r || b.L - a.L); c.textAlign = 'center'; let n = 0;
  for (const m of l) {
    if (n > 90) break; const strasse = m.g === 9, natur = m.g === 4.5; if (da.has(m.e + m.name)) continue; c.font = strasse ? '400 11px Mona,sans-serif' : natur ? 'italic 14px "Old Standard",serif' : `${m.g < 2 ? 500 : 400} ${m.g < 1 ? 15 : m.g < 2 ? 13.5 : 12}px Mona,sans-serif`; const w = c.measureText(m.name).width, farbe = natur ? m.e === 'park' ? F.schutz : F.wasserwort : strasse ? F.staat : F.schrift;
    if (!strasse) { if (rein(m.X - w / 2, m.Y - 8, w, 16)) { da.add(m.e + m.name); n++; wort(m.name, m.X, m.Y, farbe); } continue; }
    if (m.L < w * 1.1) continue; const a = Math.abs(m.w) > Math.PI / 2 ? m.w + Math.PI : m.w, bx = Math.abs(Math.cos(a)) * w + 11, by = Math.abs(Math.sin(a)) * w + 11; if (!rein(m.X - bx / 2, m.Y - by / 2, bx, by)) continue; da.add(m.e + m.name); n++; c.save(); c.translate(m.X, m.Y); c.rotate(a); wort(m.name, 0, 0, farbe); c.restore();
  }
}
