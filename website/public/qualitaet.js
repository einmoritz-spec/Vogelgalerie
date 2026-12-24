// Qualität beim Hochladen: vier Stufen, am eigenen Foto verglichen. Die gewählte Stufe gilt für alle Bilder, die danach starten.
// max = längste Seite in Pixeln, q = Güte des großen Bildes, m und k = Güte der beiden kleineren Fassungen für Handy und Übersicht
const QSTUFEN = {
  sparsam: { name: 'Sparsam', max: 2048, q: .8, m: .78, k: .78 },
  standard: { name: 'Standard', max: 3840, q: .86, m: .84, k: .82 },
  hoch: { name: 'Hoch', max: 5760, q: .9, m: .9, k: .86 },
  voll: { name: 'Original', max: 0, q: 0, m: .9, k: .86 } // die Datei selbst, Byte für Byte; dazu eine Fassung in „Standard“ für den Bildschirm
};
const LEINWAND = 16.7e6, BILD_MAX = 14.5e6, ORIGINAL_MAX = 95e6, NEBEN = 6.5e5; // Pixel, die jedes Gerät zeichnen kann; Grenzen des Servers je Datei; Handyfassung, Vorschau und Freisteller zusammen
const stufeJetzt = () => QSTUFEN[S.qualitaet] ? S.qualitaet : 'standard';
const quelleVon = async q => q.datei || versuche(async () => (await api('holen?u=' + encodeURIComponent(q.url))).blob());

// Manche Handys liefern über einer gewissen Größe stillschweigend ein leeres Bild, deshalb vorher ausprobieren
function leinwandGeht(w, h) { const c = neu('canvas'); try { c.width = w; c.height = h; const x = c.getContext('2d'); x.fillRect(w - 1, h - 1, 1, 1); return x.getImageData(w - 1, h - 1, 1, 1).data[3] === 255; } catch { return false; } finally { c.width = c.height = 0; } }
function laengste(b, max) { const l = Math.max(b.width, b.height), z = Math.min(1, max / l), w = Math.round(b.width * z), h = Math.round(b.height * z); return w * h <= LEINWAND || leinwandGeht(w, h) ? Math.min(max, l) : Math.floor(l * Math.sqrt(LEINWAND / (b.width * b.height))); }
// g = Zeichenfläche für die kleineren Fassungen, blob = das große Bild mit den Maßen w × h, d = nur beim Original die Fassung für den Bildschirm
async function grossBild(b, stufe, quelle) {
  if (stufe === 'voll') { if (quelle.size > ORIGINAL_MAX) throw new Error('Das Original ist größer als 95 MB.'); const { g, blob: d } = await grossBild(b, 'standard'); return { g, d, w: b.width, h: b.height, blob: quelle }; }
  const s = QSTUFEN[stufe] || QSTUFEN.standard; let max = laengste(b, s.max), g = klein(b, max), q = s.q, blob = await encode(g, q);
  while (blob.size > BILD_MAX) { if (q > .8) q -= .05; else { max = Math.round(Math.max(g.width, g.height) * .85); g = klein(b, max); } blob = await encode(g, q); }
  return { g, blob, w: g.width, h: g.height };
}

function qualitaetKnopf() { const b = neu('button', 'tk qknopf'); b.append(neu('span', '', 'Qualität: '), neu('b', '', QSTUFEN[stufeJetzt()].name)); b.onclick = qualitaetFenster; return b; }
async function qualitaetFenster() {
  const q = [...qw].find(q => q.status === 'bereit') || Q.find(q => q.status === 'bereit'); if (!q) return; const da = Q.filter(q => q.status === 'bereit'), mitArt = da.filter(q => q.art), bereit = mitArt.length ? mitArt : da; // gezählt wird, was der Knopf hochlädt
  let wahlS = stufeJetzt(), zu = false, breit = 0, hoch = 0, x = 0, y = 0, sp = null; const urls = [], fertig = {}, reihen = {};
  const sicht = neu('div', 'qsicht'), warte = neu('span', 'qwarte', 'Wird berechnet …'), liste = neu('div', 'qliste'), frei = neu('div', 'qfrei'); liste.setAttribute('role', 'radiogroup'); liste.setAttribute('aria-label', 'Qualität'); sicht.append(warte);
  for (const [id, s] of Object.entries(QSTUFEN)) { const o = neu('button', 'op rund'), t = neu('span', 'z', '…'); o.type = 'button'; o.setAttribute('role', 'radio'); o.append(neu('i'), neu('span', '', s.name), t); o.onclick = () => { wahlS = id; malen(); }; reihen[id] = [o, t]; liste.append(o); }
  // Alle Stufen liegen deckungsgleich übereinander, so springt beim Umschalten nur die Schärfe
  const legen = () => { x = klemm(x, sicht.clientWidth - breit, 0); y = klemm(y, sicht.clientHeight - hoch, 0); for (const { bild } of Object.values(fertig)) Object.assign(bild.style, { width: breit + 'px', height: hoch + 'px', transform: `translate(${x}px,${y}px)` }); };
  const malen = () => {
    for (const id in reihen) { const [o, t] = reihen[id], e = fertig[id]; o.setAttribute('aria-checked', id === wahlS); if (e) { t.textContent = `${e.w} × ${e.h}, ${menge(e.datei)}`; e.bild.style.visibility = id === wahlS ? '' : 'hidden'; } }
    const e = fertig[wahlS]; warte.hidden = !!e; frei.replaceChildren(); if (!sp) return;
    // Hochgerechnet vom Beispielfoto: eine doppelt so große Kameradatei wird auch auf der Website etwa doppelt so groß
    const n = bereit.length, dazu = e ? bereit.reduce((s, y) => s + e.bytes * (y.datei && q.datei ? y.datei.size / q.datei.size : 1) + NEBEN, 0) : 0, rest = sp.max - sp.bytes - sp.andere, zeile = (a, b, c) => { const p = neu('p', c); p.append(neu('span', '', a), neu('span', '', b)); return p; };
    frei.append(speicherBalken(sp, dazu), zeile('Jetzt frei', menge(Math.max(0, rest)) + ' von ' + menge(sp.max)), zeile(n === 1 ? 'Dieses Bild' : `Diese ${n} Bilder`, e ? 'etwa ' + menge(dazu) : '…'), dazu > rest ? zeile('Passt nicht mehr', 'etwa ' + menge(dazu - rest) + ' zu viel', 'rot') : zeile('Danach frei', e ? menge(rest - dazu) : '…'), ...(dazu <= rest ? [zeile('Reicht noch für', e ? `etwa ${Math.floor((rest - dazu) / (dazu / n)).toLocaleString('de-DE')} solche Bilder` : '…')] : []));
  };
  const f = fenster('Qualität', sicht, liste, frei, knopfreihe(['Abbrechen', () => f.close()], ['Übernehmen', () => { S.qualitaet = wahlS; Speicher.merken(); f.close(); hochMalen(); }, 'ja'])); f.classList.add('qual');
  f.addEventListener('close', () => { zu = true; urls.forEach(u => URL.revokeObjectURL(u)); }); malen(); api('zugang').then(z => { Zugang = sp = z; malen(); }).catch(() => { });
  sicht.onpointerdown = e => { if (!breit) return; e.preventDefault(); sicht.setPointerCapture(e.pointerId); const [a, b] = [e.clientX - x, e.clientY - y]; sicht.onpointermove = e => { x = e.clientX - a; y = e.clientY - b; legen(); }; }; sicht.onpointerup = sicht.onpointercancel = () => { sicht.onpointermove = null; };
  let b; try {
    const quelle = await quelleVon(q); b = await createImageBitmap(quelle, { imageOrientation: 'from-image' }); if (zu) return;
    // Ein Bildpunkt der Kamera ist ein Bildpunkt des Bildschirms, mindestens aber füllt das Foto das Feld
    const z = Math.max(1 / devicePixelRatio, sicht.clientWidth / b.width, sicht.clientHeight / b.height); breit = b.width * z; hoch = b.height * z; x = (sicht.clientWidth - breit) / 2; y = (sicht.clientHeight - hoch) / 2;
    for (const id of [wahlS, ...Object.keys(QSTUFEN).filter(k => k !== wahlS)]) {
      const { g, blob, d, w, h } = await grossBild(b, id, quelle); if (zu) return; const bild = neu('img'), u = URL.createObjectURL(blob); urls.push(u); bild.alt = ''; bild.draggable = false; bild.src = u; await bild.decode().catch(() => { }); if (zu) return;
      fertig[id] = { w, h, datei: blob.size, bytes: blob.size + (d?.size || 0), bild }; g.width = g.height = 0; sicht.append(bild); legen(); malen();
    }
  } catch (e) { console.error(e); if (!zu) { warte.textContent = 'Vergleich hat nicht geklappt'; warte.hidden = !!fertig[wahlS]; } } finally { b?.close(); }
}

// ---------- Speicher ----------
const menge = v => v >= 1e9 ? zahlDe(v / 1e9, 2) + ' GB' : v < 1e5 ? Math.ceil(v / 1e3) + ' KB' : zahlDe(v / 1e6, v < 1e7 ? 1 : 0) + ' MB';
// Balken über die ganze Upload-Grenze: Fotos der Website, alles andere im Cloudflare-Speicher, was gerade dazukäme
function speicherBalken(z, dazu = 0) {
  const d = neu('div', 'balken'), b = neu('div', 'bspur'), l = neu('div', 'blegende'); b.setAttribute('aria-hidden', 'true');
  for (const [k, n, v] of [['fotos', 'Fotos', z.bytes], ['neue', 'Neue Bilder', dazu], ['andere', 'Anderes', z.andere]]) { if (!v) continue; const i = neu('i', k), t = neu('span', k, `${n} ${menge(v)}`); i.style.width = Math.min(100, v / z.max * 100) + '%'; b.append(i); l.append(t); } d.append(b, l); return d;
}
function grenzeFenster() {
  const [a, i] = zeileFeld('Uploads stoppen bei (GB)', 'number', Zugang.max / 1e9); i.min = 1; i.max = 1000; i.step = 'any'; i.inputMode = 'decimal'; let sicher = false; const h = neu('p', 'quelle', 'Gezählt wird dein ganzer Cloudflare-Speicher. Kostenlos sind 10 GB, darüber kostet jedes angefangene GB etwa 2 Cent im Monat.');
  const f = fenster('Upload-Grenze', a, h, knopfreihe(['Abbrechen', () => f.close()], ['Speichern', async e => { const gb = i.valueAsNumber, k = e.currentTarget; if (!(gb >= 1 && gb <= 1000)) return melden('Bitte 1 bis 1.000 GB.'); if (gb > 10 && !sicher) { sicher = true; k.textContent = 'Kostet Geld, trotzdem?'; return; } try { Object.assign(Zugang, await jpost('grenze', { gb })); f.close(); if (offen === 'ansicht') inhalt(); melden('Gespeichert.'); } catch (x) { melden(x.message); } }, 'ja'])); i.oninput = () => { sicher = false; f.querySelector('.ja').textContent = 'Speichern'; };
}
