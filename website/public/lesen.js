// Liest Artname, Ort und Datum direkt aus der Bilddatei. Der Aufnahmeort (gps) wird als wo am Foto gesichert, das nur der Besitzer bekommt (standort.js).
const Lesen = (() => {
  async function exif(datei) {
    const d = new DataView(await datei.slice(0, 1 << 20).arrayBuffer()), aus = { texte: [] }; if (d.byteLength < 12 || d.getUint16(0) !== 0xffd8) return aus; let i = 2;
    while (i + 4 < d.byteLength) {
      const m = d.getUint16(i), l = d.getUint16(i + 2); if ((m & 0xff00) !== 0xff00 || m === 0xffda) break; const a = i + 4, e = Math.min(i + 2 + l, d.byteLength), kopf = txt(d, a, Math.min(30, e - a));
      try { if (m === 0xffe1 && kopf.startsWith('Exif\0\0')) tiff(new DataView(d.buffer, a + 6, e - a - 6), aus); else if (m === 0xffe1 && kopf.startsWith('http://ns.adobe.com/xap')) xmp(utf(d, a, e - a), aus); else if (m === 0xffed && kopf.startsWith('Photoshop')) iptc(d, a + 14, e, aus); } catch { } i += 2 + l;
    } return aus;
  }
  const txt = (d, a, n) => { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(d.getUint8(a + i)); return s; };
  const utf = (d, a, n) => new TextDecoder('utf-8').decode(new Uint8Array(d.buffer, d.byteOffset + a, n));
  function tiff(d, aus) {
    const L = d.getUint16(0) === 0x4949, G = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8];
    const ifd = o => { const r = {}; if (!o || o + 2 > d.byteLength) return r; const n = d.getUint16(o, L); for (let i = 0; i < n; i++) { const e = o + 2 + i * 12; if (e + 12 > d.byteLength) break; const t = d.getUint16(e + 2, L), z = d.getUint32(e + 4, L), g = (G[t] || 1) * z, p = g > 4 ? d.getUint32(e + 8, L) : e + 8; if (p + g <= d.byteLength) r[d.getUint16(e, L)] = { t, z, p, g }; } return r; };
    const zahl = (x, i = 0) => x && (x.t === 3 ? d.getUint16(x.p + i * 2, L) : x.t === 4 ? d.getUint32(x.p + i * 4, L) : x.t === 5 ? d.getUint32(x.p + i * 8, L) / (d.getUint32(x.p + i * 8 + 4, L) || 1) : d.getUint8(x.p + i));
    const wort = x => x ? utf(d, x.p, x.g).replace(/\0[\s\S]*$/, '').trim() : '', weit = x => x ? new TextDecoder('utf-16le').decode(new Uint8Array(d.buffer, d.byteOffset + x.p, x.g)).replace(/\0[\s\S]*$/, '').trim() : '';
    const a = ifd(d.getUint32(4, L)), x = a[0x8769] ? ifd(zahl(a[0x8769])) : {}, g = a[0x8825] ? ifd(zahl(a[0x8825])) : {};
    aus.texte.push(weit(a[0x9c9c]), weit(a[0x9c9b]), weit(a[0x9c9f]), weit(a[0x9c9e]), wort(a[0x10e])); // Kommentar, Titel, Thema, Markierungen, Beschreibung
    const uc = x[0x9286]; if (uc && uc.g > 8) { const k = txt(d, uc.p, 8), b = new Uint8Array(d.buffer, d.byteOffset + uc.p + 8, uc.g - 8); aus.texte.push(new TextDecoder(k.startsWith('UNICODE') ? (L ? 'utf-16le' : 'utf-16be') : 'utf-8').decode(b).replace(/\0/g, '').trim()); }
    const z = (wort(x[0x9003]) || wort(x[0x9004]) || wort(a[0x132])).match(/^(\d{4}):(\d\d):(\d\d)/); if (z && +z[1] > 1990) aus.datum = `${z[1]}-${z[2]}-${z[3]}`;
    if (g[2] && g[4]) { const w = (q, r, neg) => (zahl(q) + zahl(q, 1) / 60 + zahl(q, 2) / 3600) * (wort(r).toUpperCase() === neg ? -1 : 1), la = w(g[2], g[1], 'S'), lo = w(g[4], g[3], 'W'); if (Number.isFinite(la) && (la || lo)) aus.gps = [la, lo]; }
  }
  function xmp(t, aus) { const x = new DOMParser().parseFromString(t.slice(t.indexOf('<x:xmpmeta') < 0 ? 29 : t.indexOf('<x:xmpmeta')), 'text/xml'); for (const n of ['title', 'description', 'subject']) for (const e of x.getElementsByTagNameNS('http://purl.org/dc/elements/1.1/', n)) aus.texte.push(e.textContent.replace(/\s+/g, ' ').trim()); }
  function iptc(d, i, e, aus) { while (i + 12 < e) { if (d.getUint32(i) !== 0x3842494d) { i++; continue; } const id = d.getUint16(i + 4), n = d.getUint8(i + 6), p = i + 6 + (n + 1 + ((n + 1) & 1)), g = d.getUint32(p); if (id === 0x404) { let q = p + 4; while (q + 5 < p + 4 + g) { if (d.getUint8(q) !== 0x1c) { q++; continue; } const r = d.getUint8(q + 1), s = d.getUint8(q + 2), l = d.getUint16(q + 3); if (r === 2 && [5, 25, 105, 120].includes(s)) aus.texte.push(utf(d, q + 5, l)); q += 5 + l; } } i = p + 4 + g + (g & 1); } }

  // ---------- Art erkennen ----------
  const glatt = s => ' ' + s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z]+/g, ' ').trim() + ' ';
  let namen = null, exakt = null, fuer = null; // Alltagswörter und Vornamen, die zugleich Artnamen sind, zählen nur, wenn sie allein stehen
  const WORTE = new Set('berge busch lila orange nase helm seide rost weide winde winden linse blei weber meier koehler latten nonne else erika iris jasmin muttern giebel gaukler eicher christi walker wein rose strobe scharte stickel garbe sode leng mandel feige raute'.split(' '));
  function bereit() {
    if (fuer === ALLE) return; fuer = ALLE; namen = []; exakt = new Map(); // Reihenfolge der Bereiche: Tiere gehen vor Pflanzen („Star auf Eiche“)
    for (const a of ALLE) for (const n of new Set([a.name, a.lat, ...(a.auch || '').split(',')].map(glatt))) { const l = n.trim().length; if (l < 3) continue; const r = a.id === 'landschaft' ? 9 : 'pz'.includes(a.k) ? 2 : a.k === 'v' ? 0 : 1; if (!exakt.has(n) || exakt.get(n)[1] > r) exakt.set(n, [a.id, r]); if (r === 0 || l > 4 && !WORTE.has(n.trim())) namen.push([n, a.id, r]); }
    namen.sort((a, b) => b[0].length - a[0].length);
  }
  const genau = t => { bereit(); return exakt.get(glatt(t))?.[0] || ''; };
  function artFinden(texte) {
    bereit();
    for (const t of texte) {
      if (!t) continue; const g = glatt(t), e = exakt.get(g); if (e) return e[0]; const da = []; // längster Name zuerst; was in einem längeren steckt, zählt nicht („Kleiner Eisvogel“ ist ein Falter)
      for (const n of namen) { const p = g.indexOf(n[0]); if (p >= 0 && !da.some(d => p >= d.p && p + n[0].length <= d.e)) da.push({ p, e: p + n[0].length, n }); }
      if (da.length) return da.sort((a, b) => a.n[2] - b.n[2] || b.n[0].length - a.n[0].length)[0].n[1]; const v = namen.find(([n, , r]) => r < 2 && n.length > 7 && g.includes(n.slice(0, -1))); if (v) return v[1];
    } return '';
  }
  // Kamera-Namen wie P9230497: Monat (A–C für Oktober bis Dezember) und Tag stecken drin
  function ausName(n, jahr) { const m = n.match(/^[P_]([1-9A-C])(\d\d)\d{4}/i), t = n.match(/(20\d\d)[-_.]?([01]\d)[-_.]?([0-3]\d)/); if (t) return `${t[1]}-${t[2]}-${t[3]}`; if (m && jahr && +m[2] >= 1 && +m[2] <= 31) return `${jahr}-${String(parseInt(m[1], 16)).padStart(2, '0')}-${m[2]}`; return ''; }
  const stamm = n => n.replace(/\.[a-z0-9]+$/i, '').toUpperCase();

  // ---------- Ort aus GPS, ohne fremden Dienst ----------
  let orte = null; const km = (a, b, c, d) => Math.hypot(a - c, (b - d) * Math.cos(a * Math.PI / 180)) * 111;
  async function ortFinden([la, lo]) {
    const schon = FOTOS.filter(f => f.wo && f.ort).map(f => [km(la, lo, ...f.wo), f.ort]).sort((a, b) => a[0] - b[0])[0]; const vor = schon && schon[0] < 6 ? [schon[1]] : [];
    orte ||= fetch('daten/orte.txt').then(r => r.text()).then(t => t.split('\n').map(z => { const [n, a, b, e] = z.split('\t'); return [n, a / 1000, b / 1000, +e]; }));
    const nah = (await orte).filter(o => Math.abs(o[1] - la) < .25).map(o => [km(la, lo, o[1], o[2]) - Math.min(3, Math.log10(1 + o[3])), o[0]]).filter(o => o[0] < 22).sort((a, b) => a[0] - b[0]).slice(0, 5).map(o => o[1]); return [...new Set([...vor, ...nah])];
  }
  return { exif, artFinden, genau, ausName, stamm, ortFinden };
})();
