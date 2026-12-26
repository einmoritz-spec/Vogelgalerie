// Bilder von der Website auf das eigene Gerät holen: eins aus der Großansicht oder viele auf einmal, einzeln oder als ZIP. Nur für den Besitzer.
const RUNTER_NACH = { art: 'Art', ort: 'Ort', zeit: 'Zeit' };
const bilderText = n => n === 1 ? '1 Bild' : n.toLocaleString('de-DE') + ' Bilder';

// ---------- Datei ----------
// Aufnahmetag als EXIF in ein JPG schreiben, damit Galerien und Windows richtig sortieren. Ohne genauen Tag bleibt es weg
function mitDatum(b, f) {
  if (!f.jahr || !f.monat || !f.tag || b[0] !== 255 || b[1] !== 216) return b; const zwei = v => String(v).padStart(2, '0'), a = new Uint8Array(88), v = new DataView(a.buffer), t = 12;
  v.setUint32(0, 0xffd8ffe1); v.setUint16(4, 84); a.set(new TextEncoder().encode('Exif'), 6); v.setUint16(t, 0x4949); v.setUint16(t + 2, 42, true); v.setUint32(t + 4, 8, true);
  const feld = (p, id, art, n, w) => { v.setUint16(t + p, id, true); v.setUint16(t + p + 2, art, true); v.setUint32(t + p + 4, n, true); v.setUint32(t + p + 8, w, true); };
  v.setUint16(t + 8, 2, true); feld(10, 0x0132, 2, 20, 56); feld(22, 0x8769, 4, 1, 38); v.setUint16(t + 38, 1, true); feld(40, 0x9003, 2, 20, 56); a.set(new TextEncoder().encode(`${f.jahr}:${zwei(f.monat)}:${zwei(f.tag)} 12:00:00`), t + 56);
  const aus = new Uint8Array(a.length + b.length - 2); aus.set(a); aus.set(b.subarray(2), a.length); return aus;
}
// Originale bleiben Byte für Byte, wie sie sind. Alles andere wird ein JPG, das jedes Programm öffnet
async function runterDatei(f) {
  const b = await versuche(async () => { const r = await fetch(bildG(f), { cache: 'no-store' }); if (!r.ok) throw Object.assign(new Error('Das Bild lädt nicht.'), { status: r.status }); return r.blob(); }), end = f.g.split('.').pop();
  if (f.g[0] === 'o') return { b: new Uint8Array(await b.arrayBuffer()), end }; let jpg = end === 'jpg' ? b : null;
  if (!jpg) { const i = await createImageBitmap(b); try { if (i.width * i.height <= LEINWAND || leinwandGeht(i.width, i.height)) { const c = neu('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); jpg = await new Promise(r => c.toBlob(r, 'image/jpeg', .95)); c.width = c.height = 0; } } finally { i.close(); } }
  return jpg ? { b: mitDatum(new Uint8Array(await jpg.arrayBuffer()), f), end: 'jpg' } : { b: new Uint8Array(await b.arrayBuffer()), end };
}
// „Eisvogel 2025-05-31 Plothen DSC01234“, doppelte bekommen eine Zahl
function runterName(f, da = new Set()) {
  const tag = [f.jahr, f.monat, f.monat && f.tag].filter(Boolean).map(v => String(v).padStart(2, '0')).join('-'), n = dateiname([ALLEID[f.art]?.name || 'Unbekannt', f.jahr && tag, f.ort].filter(Boolean).join(' ')), s = [n, dateiname(f.datei)].filter(Boolean).join(' ');
  let x = s, i = 2; while (da.has(x.toLowerCase())) x = `${s} (${i++})`; da.add(x.toLowerCase()); return x;
}
function runterAblegen(blob, name) { const a = neu('a'); a.href = URL.createObjectURL(blob); a.download = name; ($('runter') || document.body).append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 600000); }

// ---------- Großansicht ----------
{
  const b = neu('button'); b.id = 'laden'; b.innerHTML = I.runter; b.title = 'Herunterladen'; b.setAttribute('aria-label', 'Herunterladen'); $('aendern').after(b);
  b.onclick = async () => { const f = liste[nr]; b.disabled = true; try { const d = await runterDatei(f); runterAblegen(new Blob([d.b]), `${runterName(f)}.${d.end}`); melden('Liegt bei deinen Downloads.'); } catch (e) { melden(e.message); } finally { b.disabled = false; } };
}

// ---------- Viele auf einmal ----------
// Lädt nacheinander alle Bilder. Was nicht klappt, kommt zurück, der Rest läuft weiter
async function runterAlle(l, alsZip, zeig, ab) {
  const da = new Set(), namen = new Map(l.map(f => [f, runterName(f, da)])), heute = new Date(), tag = datumVon({ jahr: heute.getFullYear(), monat: heute.getMonth() + 1, tag: heute.getDate() }), offenL = [], pause = ms => new Promise(r => setTimeout(r, ms)); let zip = new Zip(), teil = 0, i = 0, fertig = 0, reihe = Promise.resolve();
  const packen = letzte => { teil++; runterAblegen(zip.fertig(), `Fotos ${tag}${teil > 1 || !letzte ? ' Teil ' + teil : ''}.zip`); zip = new Zip(); };
  const helfer = async () => { while (i < l.length && !ab()) { const f = l[i++]; try { const d = await runterDatei(f), name = `${namen.get(f)}.${d.end}`; if (ab()) return;
    if (alsZip) { if (zip.liste.length && zip.pos + d.b.length > ZIPTEIL) packen(false); zip.dazu(name, d.b, f.jahr ? new Date(f.jahr, (f.monat || 1) - 1, f.tag || 1, 12) : heute); }
    else await (reihe = reihe.then(async () => { if (ab()) return; runterAblegen(new Blob([d.b]), name); await pause(300); })); // zu dicht hintereinander verschluckt der Browser welche
    } catch (e) { console.error(e); offenL.push(f); } zeig(++fertig); } };
  await Promise.all((mobil() ? [1, 2] : [1, 2, 3, 4]).map(helfer)); if (alsZip && zip.liste.length && !ab()) packen(true); return { offen: offenL, teile: teil };
}

function runterFenster() {
  const nurGefiltert = seite === 'bilder' && (gefiltert() || !!klasse), gef = new Set(nurGefiltert ? FOTOS.filter(f => sichtbar(f) && passt(f)) : []); schliess();
  let eng = nurGefiltert && gef.size > 0, nach = 'art', such = '', alsZip = !mobil(), an = new Set(), zu = new Set(), gruppen = [], letzt = null, zug = null, klickAus = 0, laeuft = false, ab = false;
  const D = neu('dialog'), knopf = (k, t, tu) => { const b = neu('button', k, t); b.type = 'button'; b.onclick = tu; return b; }, kopf = neu('header'), werk = neu('div', 'rwerk'), g = neu('div', 'hgit'), fuss = neu('footer'), x = knopf('sym', null, () => D.close()), s = neu('input'); D.id = 'runter'; D.tabIndex = -1; D.setAttribute('autofocus', ''); D.setAttribute('aria-label', 'Herunterladen');
  x.innerHTML = I.kreuz; x.title = 'Schließen'; x.setAttribute('aria-label', 'Schließen'); kopf.append(neu('h2', '', 'Herunterladen'), x); s.type = 'search'; s.placeholder = 'Art oder Ort suchen'; s.setAttribute('aria-label', s.placeholder); s.oninput = () => { such = s.value; malen(); };
  const karten = () => [...g.querySelectorAll('.hk')], alleDa = () => gruppen.flatMap(x => x.l);
  const gruppieren = () => {
    const q = such.trim().toLowerCase(), l = FOTOS.filter(f => { const a = ALLEID[f.art]; return (!eng || gef.has(f)) && (!q || [a?.name, a?.lat, a?.gruppe, a?.auch, f.ort].join(' ').toLowerCase().includes(q)); }).sort((a, b) => datumVon(b).localeCompare(datumVon(a))), m = new Map();
    for (const f of l) { const k = wert[nach](f); m.has(k) || m.set(k, { k, name: ftext[nach](k), l: [] }); m.get(k).l.push(f); }
    gruppen = [...m.values()].sort((a, b) => !a.k - !b.k || (nach === 'zeit' ? b.k.localeCompare(a.k) : nachName(a.name, b.name)));
  };
  const karte = f => { const b = knopf('hk bereit', null, e => { const l = karten(), i = l.indexOf(b), j = l.indexOf(letzt); if (e.shiftKey && j >= 0) l.slice(Math.min(i, j), Math.max(i, j) + 1).forEach(k => an.add(k.bild)); else an.has(f) ? an.delete(f) : an.add(f); letzt = b; stand(); }), i = neu('img'), h = neu('i'), t = neu('span', 'ht'), wann = f.tag && f.monat && f.jahr ? [f.tag, f.monat, f.jahr].join('.') : aufnahme(f), name = artFuer(f).name; b.bild = f; i.alt = ''; i.loading = 'lazy'; i.draggable = false; i.src = bildK(f); h.innerHTML = I.haken; const zeilen = (nach === 'art' ? [f.ort, wann] : [name, nach === 'ort' ? wann : f.ort]).filter(Boolean); t.append(...(zeilen.length ? zeilen : [f.datei || '']).map(z => neu('span', '', z))); b.setAttribute('aria-label', [name, f.ort, wann].filter(Boolean).join(', ')); b.append(i, h, t); return b; };
  const gruppe = x => { const z = neu('div', 'rgr'), p = knopf('pfeil', null, () => { zu.has(x.k) ? zu.delete(x.k) : zu.add(x.k); malen(); }), b = knopf('hgr', null, () => { const alle = x.l.every(f => an.has(f)); for (const f of x.l) alle ? an.delete(f) : an.add(f); stand(); }), h = neu('i'), auf = !zu.has(x.k); h.innerHTML = I.haken; b.append(h, neu('b', '', x.name), neu('span', '', x.l.length)); b.gruppe = x; p.innerHTML = I.rechts; p.setAttribute('aria-expanded', auf); p.setAttribute('aria-label', x.name + (auf ? ' zuklappen' : ' aufklappen')); z.append(b, p); return [z, ...(auf ? x.l.map(karte) : [])]; };
  // Nur Haken und Fuß neu, die Bilder bleiben stehen
  const stand = () => { for (const k of karten()) { const w = an.has(k.bild); k.classList.toggle('an', w); k.setAttribute('aria-pressed', w); } for (const b of g.querySelectorAll('.hgr')) { const n = b.gruppe.l.filter(f => an.has(f)).length; b.setAttribute('aria-pressed', !n ? 'false' : n === b.gruppe.l.length ? 'true' : 'mixed'); } fussMalen(); };
  const malen = () => {
    gruppieren(); const chips = nurGefiltert && gef.size ? [knopf('chip' + (eng ? ' an' : ''), 'Nur Gefilterte', () => { eng = !eng; malen(); })] : []; if (chips[0]) chips[0].setAttribute('aria-pressed', eng);
    const r = wahlreihe(Object.entries(RUNTER_NACH), nach, k => { nach = k; zu.clear(); malen(); }); r.setAttribute('role', 'group'); r.setAttribute('aria-label', 'Gruppieren'); if (!s.isConnected) werk.append(s); while (s.nextSibling) s.nextSibling.remove(); werk.append(r, ...chips);
    g.replaceChildren(...(gruppen.length ? gruppen.flatMap(gruppe) : [neu('p', 'nix', such ? 'Nichts gefunden.' : 'Noch keine Bilder.')])); stand();
  };
  const fussMalen = () => {
    if (laeuft) return; const da = alleDa(), voll = da.length > 0 && da.every(f => an.has(f)), alle = knopf('tk ralle', voll ? 'Keins' : 'Alle', () => { for (const f of da) voll ? an.delete(f) : an.add(f); stand(); }), ja = knopf('tk ja', an.size ? bilderText(an.size) + ' herunterladen' : 'Herunterladen', los); alle.disabled = !da.length; ja.disabled = !an.size;
    const art = wahlreihe([['e', 'Einzeln'], ['z', 'ZIP']], alsZip ? 'z' : 'e', k => { alsZip = k === 'z'; fussMalen(); }); art.setAttribute('role', 'group'); art.setAttribute('aria-label', 'Wie speichern'); art.classList.add('rwie'); fuss.replaceChildren(alle, art, ja);
  };
  async function los() {
    const l = FOTOS.filter(f => an.has(f)), n = l.length, text = neu('p', 'sinfo', `0 von ${n}`), bahn = neu('div', 'sbahn'), b = neu('i'), stopp = knopf('tk', 'Abbrechen', () => { ab = true; stopp.disabled = true; }); if (!n) return; bahn.append(b); laeuft = true; ab = false; D.classList.add('laeuft'); x.disabled = s.disabled = true; g.inert = werk.inert = true; text.setAttribute('role', 'status'); fuss.replaceChildren(text, bahn, stopp); const wach = await navigator.wakeLock?.request('screen').catch(() => null);
    let r = null, fehler = ''; try { r = await runterAlle(l, alsZip, i => { b.style.width = i / n * 100 + '%'; text.textContent = `${i} von ${n}`; }, () => ab); } catch (e) { console.error(e); fehler = e.message; }
    laeuft = false; wach?.release?.(); D.classList.remove('laeuft'); x.disabled = s.disabled = false; g.inert = werk.inert = false; if (!D.isConnected) return; if (ab) return stand();
    const gut = r ? n - r.offen.length : 0; an = new Set(r ? r.offen : l); stand(); text.textContent = fehler ? 'Hat nicht geklappt: ' + fehler : r.offen.length ? `${bilderText(r.offen.length)} von ${n} ${r.offen.length === 1 ? 'hat' : 'haben'} nicht geklappt.` : r.teile > 1 ? `Fertig. ${r.teile} ZIP-Dateien liegen bei deinen Downloads.` : `Fertig. ${alsZip ? 'Die ZIP-Datei liegt' : gut === 1 ? '1 Bild liegt' : bilderText(gut) + ' liegen'} bei deinen Downloads.`;
    fuss.replaceChildren(text, r && !r.offen.length ? knopf('tk ja', 'Schließen', () => D.close()) : knopf('tk ja', 'Noch einmal', los));
  }
  // Darüberziehen wählt alles vom ersten bis zum letzten Bild. Am Handy quer ziehen, hoch und runter scrollt weiter
  const ziehen = (px, py) => { const l = karten(), k = document.elementFromPoint(px, py)?.closest('#runter .hk'); if (k) zug.bis = k; const i = l.indexOf(zug.k), j = l.indexOf(zug.bis || zug.k); an = new Set(zug.vorher); for (const k of l.slice(Math.min(i, j), Math.max(i, j) + 1)) zug.an ? an.add(k.bild) : an.delete(k.bild); stand(); };
  g.addEventListener('pointerdown', e => { const k = e.target.closest('.hk'); if (k && e.isPrimary && !e.button && !e.shiftKey) zug = { k, x: e.clientX, y: e.clientY, an: !an.has(k.bild), vorher: new Set(an) }; });
  D.addEventListener('pointermove', e => {
    const z = zug; if (!z || !e.isPrimary) return; if (!z.laeuft && Math.hypot(e.clientX - z.x, e.clientY - z.y) < 10) return; z.jx = e.clientX; z.jy = e.clientY;
    if (!z.laeuft) { z.laeuft = true; const rollen = () => { if (zug !== z) return; const r = g.getBoundingClientRect(), v = z.jy < r.top + 40 ? -9 : z.jy > r.bottom - 40 ? 9 : 0; if (v) { g.scrollTop += v; ziehen(z.jx, klemm(z.jy, r.top + 2, r.bottom - 2)); } requestAnimationFrame(rollen); }; rollen(); } ziehen(z.jx, z.jy);
  });
  const zugAus = e => { const z = zug; zug = null; if (!z?.laeuft) return; klickAus = performance.now(); if (e.type === 'pointercancel') { an = z.vorher; stand(); } }; D.addEventListener('pointerup', zugAus); D.addEventListener('pointercancel', zugAus); D.addEventListener('pointerleave', zugAus);
  g.addEventListener('click', e => { if (performance.now() - klickAus < 60) { e.stopPropagation(); e.preventDefault(); } }, true); g.addEventListener('dragstart', e => e.preventDefault());
  // Escape gehört hier nur dem Fenster, nicht der Seite dahinter. Während es lädt, bleibt es offen
  D.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape' && laeuft) e.preventDefault(); }); D.addEventListener('cancel', e => laeuft && e.preventDefault()); const bleib = e => laeuft && e.preventDefault(); addEventListener('beforeunload', bleib);
  D.addEventListener('close', () => { ab = true; removeEventListener('beforeunload', bleib); document.documentElement.style.overflow = ''; D.remove(); }); D.append(kopf, werk, g, fuss); document.body.append(D); document.documentElement.style.overflow = 'hidden'; malen(); D.showModal(); D.focus({ preventScroll: true });
}
