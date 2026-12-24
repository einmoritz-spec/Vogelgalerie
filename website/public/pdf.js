// Schreibt das Plakat als PDF: Schrift als Vektor, Freisteller verlustfrei mit Transparenz, Fotos in höchster Güte.
const Pdf = (() => {
  const zahl = v => String(+v.toFixed(3)), PT = 72 / 25.4, latin = t => { const u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
  const packen = async u => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  const farbe = c => { const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255); return { rgb: v.map(zahl).join(' '), alpha: c.length > 7 ? parseInt(c.slice(7, 9), 16) / 255 : 1 }; };
  const leinwand = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }, frei = c => { c.width = c.height = 1; };

  // Jede Zeile wird aus ihren Nachbarn vorhergesagt (wie bei PNG), das halbiert die Dateigröße ohne Verlust
  function vorhersage(d, w, h, n) {
    const z = w * n, aus = new Uint8Array((z + 1) * h); let o = 0;
    for (let y = 0; y < h; y++) { aus[o++] = 4; const i0 = y * z; for (let x = 0; x < z; x++) { const i = i0 + x, a = x >= n ? d[i - n] : 0, b = y ? d[i - z] : 0, c = x >= n && y ? d[i - z - n] : 0, p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); aus[o++] = d[i] - (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); } } return aus;
  }
  // Farbe über den Rand hinaus verlängern, sonst mischt der Drucker dort Schwarz hinein
  function teilen(px, w, h) {
    const rgb = new Uint8Array(w * h * 3), al = new Uint8Array(w * h), q = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) { const a = al[i] = px[i * 4 + 3]; if (a) { rgb[i * 3] = px[i * 4]; rgb[i * 3 + 1] = px[i * 4 + 1]; rgb[i * 3 + 2] = px[i * 4 + 2]; q[i] = 1; } }
    const nimm = (i, j) => { rgb[i * 3] = rgb[j * 3]; rgb[i * 3 + 1] = rgb[j * 3 + 1]; rgb[i * 3 + 2] = rgb[j * 3 + 2]; q[i] = 1; };
    for (let y = 0; y < h; y++) { let v = -9; for (let x = 0; x < w; x++) { const i = y * w + x; if (al[i]) v = x; else if (x - v <= 4) nimm(i, y * w + v); } v = 1e9; for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (al[i]) v = x; else if (!q[i] && v - x <= 4) nimm(i, y * w + v); } }
    for (let x = 0; x < w; x++) { let v = -9; for (let y = 0; y < h; y++) { const i = y * w + x; if (al[i]) v = y; else if (!q[i] && y - v <= 4) nimm(i, v * w + x); } v = 1e9; for (let y = h - 1; y >= 0; y--) { const i = y * w + x; if (al[i]) v = y; else if (!q[i] && v - y <= 4) nimm(i, v * w + x); } }
    for (let i = 0; i < w * h; i++) if (!q[i]) rgb[i * 3] = rgb[i * 3 + 1] = rgb[i * 3 + 2] = 255; return [rgb, al];
  }

  // Altes Papier samt nachgedunkelten Rändern, für Vorschau und Druck gleich
  let muster = null; async function papier(W, H, U, dichte) {
    muster ||= createImageBitmap(await (await fetch('papier.jpg')).blob()); const m = await muster, c = leinwand((W + 2 * U) * dichte, (H + 2 * U) * dichte), g = c.getContext('2d'); g.scale(c.width / (W + 2 * U), c.height / (H + 2 * U)); g.translate(U, U); g.imageSmoothingQuality = 'high'; g.fillStyle = '#e5d5b8'; g.fillRect(-U, -U, W + 2 * U, H + 2 * U);
    const k = 215, kh = k * m.height / m.width; for (let y = -kh * Math.ceil(U / kh); y < H + U; y += kh) for (let x = -k * Math.ceil(U / k); x < W + U; x += k) g.drawImage(m, x, y, k + .1, kh + .1);
    const hauch = (rx, ry, cx, cy, l) => { g.save(); g.translate(W * cx, H * cy); g.scale(W * rx, H * ry); const v = g.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [p, f] of l) v.addColorStop(p, f); g.fillStyle = v; g.fillRect(-9, -9, 18, 18); g.restore(); };
    hauch(1.2, .95, .5, .48, [[0, '#7a4f1d00'], [.62, '#7a4f1d00'], [.88, '#7a4f1d2b'], [1, '#5a341038']]); hauch(.3, .22, .03, .97, [[0, '#7a4a182e'], [1, '#7a4a1800']]); hauch(.26, .3, .99, .02, [[0, '#7a4a1826'], [1, '#7a4a1800']]); return c;
  }
  const jpeg = async (c, q) => new Uint8Array(await (await new Promise((ja, nein) => c.toBlob(b => b ? ja(b) : nein(new Error('Das Bild ist für dieses Gerät zu groß.')), 'image/jpeg', q))).arrayBuffer());

  // B: das Blatt aus vorlagen.js, q: Plakat (W, H, G, k = Faktor zum echten Maß, rand = Beschnitt in mm), adresse: Foto → Bildadresse
  async function bauen(B, q, adresse, fort = () => { }) {
    const teile = [], orte = []; let lang = 0; const dazu = u => { teile.push(u); lang += u.length; }, t = s => dazu(latin(s)); t('%PDF-1.7\n%\xe2\xe3\xcf\xd3\n');
    const neuNr = () => orte.push(0), obj = (nr, s) => { orte[nr - 1] = lang; t(`${nr} 0 obj\n${s}\nendobj\n`); }, strom = (nr, kopf, u) => { orte[nr - 1] = lang; t(`${nr} 0 obj\n<<${kopf}/Length ${u.length}>>\nstream\n`); dazu(u); t('\nendstream\nendobj\n'); };
    const katalog = neuNr(), baum = neuNr(), blatt = neuNr(), inhalt = neuNr(), info = neuNr(), r = q.rand || 0, k = q.k, bm = q.W * k, hm = q.H * k, X = x => zahl((x * k + r) * PT), Y = y => zahl((hm + r - y * k) * PT), L = v => zahl(v * k * PT);
    const c = [], bilder = {}, schriften = {}, zust = {}, bilderNr = new Map(); const zustand = (a, mal) => { const n = 'Z' + Math.round(a * 100) + (mal ? 'm' : ''); zust[n] ||= `<</Type/ExtGState/ca ${zahl(a)}/CA ${zahl(a)}/BM/${mal ? 'Multiply' : 'Normal'}>>`; return n; };
    const seitenB = zahl((bm + 2 * r) * PT), seitenH = zahl((hm + 2 * r) * PT);
    if (q.G === 'papier') { const U = r / k, p = await papier(q.W, q.H, U, Math.min(200 / 25.4 * k, Math.sqrt(11e6 / ((q.W + 2 * U) * (q.H + 2 * U))))), n = neuNr(); strom(n, `/Type/XObject/Subtype/Image/Width ${p.width}/Height ${p.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode`, await jpeg(p, .95)); frei(p); bilder.G = n; c.push(`q ${seitenB} 0 0 ${seitenH} 0 0 cm /G Do Q`); }
    else c.push(`${farbe(q.G).rgb} rg 0 0 ${seitenB} ${seitenH} re f`);
    const gesamt = B.aus.filter(o => o.a === 'bild').length; let fertig = 0; fort(.03);
    for (const o of B.aus) {
      if (o.a === 're') { const f = farbe(o.c), z = f.alpha < 1 ? `/${zustand(f.alpha)} gs ` : ''; c.push(o.l ? `q ${z}${f.rgb} RG ${L(o.l)} w ${X(o.x)} ${Y(o.y + o.h)} ${L(o.w)} ${L(o.h)} re S Q` : `q ${z}${f.rgb} rg ${X(o.x)} ${Y(o.y + o.h)} ${L(o.w)} ${L(o.h)} re f Q`); }
      else if (o.a === 'text') {
        const F = Satz.F[o.f], z = Satz.setzen(o.t, o.f, o.sperr), f = farbe(o.c), merk = schriften[o.f] ||= { nr: neuNr(), da: new Map() }; if (!z.l.length) continue; let s = '', p = 0;
        z.l.forEach((ch, i) => { const g = F.nr.get(ch), gid = F.g[g], d = (p - z.x[i]) * 1000; merk.da.set(gid, [ch, F.w[g]]); if (Math.abs(d) > .4) s += `>${Math.round(d)}<`; s += gid.toString(16).padStart(4, '0'); p = z.x[i] + F.w[g] / 1000; });
        c.push(`q ${f.alpha < 1 ? `/${zustand(f.alpha)} gs ` : ''}BT ${f.rgb} rg /${o.f} ${L(o.s)} Tf ${X(o.x - z.b * o.s * o.al)} ${Y(o.y)} Td [<${s}>] TJ ET Q`.replaceAll('<>', ''));
      } else {
        const foto = FOTO[o.f || o.i], schl = o.k === 't' ? foto.id : null; let nr = schl && bilderNr.get(schl);
        if (!nr) {
          const b = await createImageBitmap(await (await adresse(foto, o.k)).blob()), zoll = o.w * k / 25.4; nr = neuNr();
          if (o.k === 't') {
            const m = Math.min(1, 600 * zoll / b.width), w = Math.max(1, Math.round(b.width * m)), h = Math.max(1, Math.round(b.height * m)), l = leinwand(w, h), g = l.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, w, h); const [rgb, al] = teilen(g.getImageData(0, 0, w, h).data, w, h); frei(l); const maske = neuNr();
            strom(maske, `/Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceGray/BitsPerComponent 8/Filter/FlateDecode/DecodeParms<</Predictor 15/Colors 1/Columns ${w}>>`, await packen(vorhersage(al, w, h, 1)));
            strom(nr, `/Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/SMask ${maske} 0 R/Filter/FlateDecode/DecodeParms<</Predictor 15/Colors 3/Columns ${w}>>`, await packen(vorhersage(rgb, w, h, 3)));
          } else {
            // Nur der sichtbare Ausschnitt, Bildpunkt für Bildpunkt; mehr als 450 dpi kann kein Drucker zeigen
            const s = b.width / o.bw, sw = o.w * s, sh = o.h * s, m = Math.min(1, 450 * zoll / sw), l = leinwand(sw * m, sh * m), g = l.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(b, (o.x - o.bx) * s, (o.y - o.by) * s, sw, sh, 0, 0, l.width, l.height);
            if (o.dunkel) { const d = o.dunkel, y = d.h / o.h * l.height, v = d.von === 'unten' ? g.createLinearGradient(0, l.height - y, 0, l.height) : g.createLinearGradient(0, y, 0, 0); v.addColorStop(0, `rgba(${d.c},0)`); v.addColorStop(1, `rgba(${d.c},${d.a})`); g.fillStyle = v; d.von === 'unten' ? g.fillRect(0, l.height - y, l.width, y) : g.fillRect(0, 0, l.width, y); }
            strom(nr, `/Type/XObject/Subtype/Image/Width ${l.width}/Height ${l.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode`, await jpeg(l, 1)); frei(l);
          }
          b.close(); if (schl) bilderNr.set(schl, nr); bilder['B' + nr] = nr;
        }
        c.push(`q ${o.mal ? `/${zustand(1, true)} gs ` : ''}${o.sp ? `-${L(o.w)} 0 0 ${L(o.h)} ${X(o.x + o.w)}` : `${L(o.w)} 0 0 ${L(o.h)} ${X(o.x)}`} ${Y(o.y + o.h)} cm /B${nr} Do Q`); fort(.03 + .92 * ++fertig / gesamt); await new Promise(f => setTimeout(f));
      }
    }
    for (const [s, { nr, da }] of Object.entries(schriften)) {
      const F = Satz.F[s], cid = neuNr(), besch = neuNr(), datei = neuNr(), uni = neuNr(), ttf = new Uint8Array(await (await fetch(`schrift/${s}.ttf`)).arrayBuffer()), g = [...da].sort((a, b) => a[0] - b[0]);
      obj(nr, `<</Type/Font/Subtype/Type0/BaseFont/${F.name}/Encoding/Identity-H/DescendantFonts[${cid} 0 R]/ToUnicode ${uni} 0 R>>`); obj(cid, `<</Type/Font/Subtype/CIDFontType2/BaseFont/${F.name}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${besch} 0 R/CIDToGIDMap/Identity/DW 500/W[${g.map(([i, [, w]]) => `${i}[${w}]`).join('')}]>>`);
      obj(besch, `<</Type/FontDescriptor/FontName/${F.name}/Flags ${s === 'i' ? 68 : 4}/FontBBox[${F.kasten.join(' ')}]/ItalicAngle ${zahl(F.winkel)}/Ascent ${F.auf}/Descent ${-F.ab}/CapHeight ${F.versal}/StemV 80/FontFile2 ${datei} 0 R>>`); strom(datei, `/Length1 ${ttf.length}/Filter/FlateDecode`, await packen(ttf));
      const hex = z => [...Array(z.length)].map((_, i) => z.charCodeAt(i).toString(16).padStart(4, '0')).join(''), bl = []; for (let i = 0; i < g.length; i += 100) { const t = g.slice(i, i + 100); bl.push(`${t.length} beginbfchar\n${t.map(([n, [z]]) => `<${n.toString(16).padStart(4, '0')}><${hex(z)}>`).join('\n')}\nendbfchar`); }
      strom(uni, '/Filter/FlateDecode', await packen(latin(`/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /U def /CMapType 2 def 1 begincodespacerange <0000><ffff> endcodespacerange\n${bl.join('\n')}\nendcmap CMapName currentdict /CMap defineresource pop end end`)));
    }
    strom(inhalt, '/Filter/FlateDecode', await packen(latin(c.join('\n')))); const verz = (n, o) => `/${n}<<${Object.entries(o).map(([a, b]) => `/${a} ${b}`).join('')}>>`, innen = [r, r, bm + r, hm + r].map(v => zahl(v * PT)).join(' ');
    obj(blatt, `<</Type/Page/Parent ${baum} 0 R/MediaBox[0 0 ${seitenB} ${seitenH}]/BleedBox[0 0 ${seitenB} ${seitenH}]/TrimBox[${innen}]/Contents ${inhalt} 0 R/Group<</S/Transparency/CS/DeviceRGB>>/Resources<<${verz('XObject', Object.fromEntries(Object.entries(bilder).map(([a, n]) => [a, n + ' 0 R'])))}${verz('Font', Object.fromEntries(Object.entries(schriften).map(([a, f]) => [a, f.nr + ' 0 R'])))}${verz('ExtGState', zust)}>>>>`);
    obj(baum, `<</Type/Pages/Kids[${blatt} 0 R]/Count 1>>`); obj(katalog, `<</Type/Catalog/Pages ${baum} 0 R/Lang(de-DE)/ViewerPreferences<</PrintScaling/None/DisplayDocTitle true>>>>`); const u16 = s => '<FEFF' + [...Array(s.length)].map((_, i) => s.charCodeAt(i).toString(16).padStart(4, '0')).join('') + '>'; obj(info, `<</Title${u16(q.T || 'Plakat')}/Author${u16('Moritz Müller')}>>`);
    const start = lang; t(`xref\n0 ${orte.length + 1}\n0000000000 65535 f \n${orte.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${orte.length + 1}/Root ${katalog} 0 R/Info ${info} 0 R>>\nstartxref\n${start}\n%%EOF\n`); fort(1); return new Blob(teile, { type: 'application/pdf' });
  }
  return { bauen, papier };
})();
