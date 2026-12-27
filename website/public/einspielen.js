// Sicherung einspielen: liest die ZIP-Dateien aus sicherung.js und holt zurück, was auf der Website fehlt.
// Vorhandene Fotos bleiben, wie sie sind, außer der Besitzer setzt Angaben und Anordnung ausdrücklich zurück.
const KEINE = 'Das ist keine Sicherung dieser Website.';
// Verzeichnis am Ende der ZIP lesen, die Bilder selbst erst, wenn sie gebraucht werden
async function zipLesen(datei) {
  const n = Math.min(datei.size, 65557), e = new DataView(await datei.slice(datei.size - n).arrayBuffer()); let i = n - 22; while (i >= 0 && e.getUint32(i, true) !== 0x06054b50) i--; if (i < 0) throw new Error(KEINE);
  const anz = e.getUint16(i + 10, true), l = e.getUint32(i + 12, true), p = e.getUint32(i + 16, true); if (p + l > datei.size) throw new Error('Die ZIP-Datei ist unvollständig.'); const v = new DataView(await datei.slice(p, p + l).arrayBuffer()), aus = new Map();
  for (let k = 0, q = 0; k < anz && q + 46 <= l; k++) { const nl = v.getUint16(q + 28, true), name = new TextDecoder().decode(new Uint8Array(v.buffer, q + 46, nl)); if (v.getUint32(q, true) !== 0x02014b50 || v.getUint16(q + 10, true)) throw new Error('Die ZIP-Datei wurde verändert. Bitte nimm die ursprüngliche.'); aus.set(name, { datei, crc: v.getUint32(q + 16, true), l: v.getUint32(q + 24, true), p: v.getUint32(q + 42, true) }); q += 46 + nl + v.getUint16(q + 30, true) + v.getUint16(q + 32, true); }
  return aus;
}
async function zipHolen(x) { const k = new DataView(await x.datei.slice(x.p, x.p + 30).arrayBuffer()), a = x.p + 30 + k.getUint16(26, true) + k.getUint16(28, true), b = new Uint8Array(await x.datei.slice(a, a + x.l).arrayBuffer()); if (b.length !== x.l || CRC(b) !== x.crc) throw new Error('Die ZIP-Datei ist beschädigt.'); return b; }
// Alle gewählten Teile zusammen: Angaben, Dateien je Foto und was davon auf der Website fehlt
async function sicherungLesen(dateien) {
  const alle = new Map(); let a = null; for (const d of dateien) for (const [n, x] of await zipLesen(d)) { if (n === 'Angaben.json') { if (a) throw new Error('Bitte nur eine Sicherung auf einmal.'); a = x; } else alle.set(n, x); }
  if (!a) throw new Error(dateien.length ? 'Teil 1 der Sicherung fehlt.' : KEINE); try { a = JSON.parse(new TextDecoder().decode(await zipHolen(a))); } catch (e) { throw e instanceof SyntaxError ? new Error(KEINE) : e; } if (!Array.isArray(a.fotos) || !Array.isArray(a.dateien)) throw new Error(KEINE);
  const je = {}; for (const d of a.dateien) (je[d.foto] ||= []).push({ n: d.datei, x: alle.get(d.pfad) }); const korb = new Set(KORB.map(k => k.foto.id)), fehlt = a.fotos.filter(f => !FOTO[f.id]);
  const ganz = f => je[f.id]?.length && je[f.id].every(d => d.x); return { a, je, korb: fehlt.filter(f => korb.has(f.id)), neu: fehlt.filter(f => !korb.has(f.id) && ganz(f)), ohne: fehlt.filter(f => !korb.has(f.id) && !ganz(f)) };
}
function einspielenFenster() {
  let sich = null, ganz = false, sicher = false, ab = false, laeuft = false; const text = neu('p', 'sinfo', 'Holt Fotos zurück, die auf der Website fehlen. Besteht die Sicherung aus mehreren Teilen, wähle alle zusammen aus.'), bahn = neu('div', 'sbahn'), b = neu('i'), extra = neu('div'), wahlD = neu('input'); bahn.append(b); bahn.hidden = true; wahlD.type = 'file'; wahlD.accept = '.zip,application/zip'; wahlD.multiple = true; wahlD.hidden = true; wahlD.id = 'sicherungsdatei';
  const u = knopfreihe(['Abbrechen', () => f.close()], ['ZIP auswählen', () => sich ? los() : wahlD.click(), 'ja']), [zuK, ja] = u.children, fotos = n => n === 1 ? '1 Foto' : n + ' Fotos';
  const zeig = () => {
    const { a, neu: n, korb, ohne } = sich, zurueck = n.length + korb.length; text.textContent = `Sicherung vom ${new Date(a.gesichert).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })} mit ${fotos(a.fotos.length)}. ` + (zurueck ? `${fotos(zurueck)} ${zurueck === 1 ? 'fehlt auf der Website und kommt' : 'fehlen auf der Website und kommen'} zurück.` : ohne.length ? '' : 'Auf der Website fehlt davon keines.') + (ohne.length ? ` Für ${fotos(ohne.length)} fehlen die Bilddateien, wähle auch die anderen Teile aus.` : '');
    extra.replaceChildren(schalter('Angaben und Anordnung zurücksetzen', ganz, () => { ganz = !ganz; sicher = false; zeig(); }), ...(ganz && FOTOS.length ? [neu('p', 'quelle', 'Art, Ort, Datum, Geschichten, Kategorien, Alben, Startseite und Plakate werden wieder wie am Tag der Sicherung. Neuere Fotos bleiben.')] : []));
    ja.disabled = !zurueck && !ganz; ja.textContent = sicher ? 'Wirklich zurücksetzen?' : 'Einspielen'; ja.classList.toggle('warnt', sicher);
  };
  wahlD.onchange = async () => { const l = [...wahlD.files]; if (!l.length) return; ja.disabled = true; text.textContent = 'Wird gelesen …'; try { sich = await sicherungLesen(l); if (!f.isConnected) return; ganz = !FOTOS.length; zeig(); } catch (e) { sich = null; text.textContent = e.message; ja.disabled = false; } wahlD.value = ''; };
  const los = async () => {
    if (ganz && FOTOS.length && !sicher) { sicher = true; return zeig(); } if (laufend) return melden('Bitte warte, bis das Hochladen fertig ist.'); laeuft = laufend = true; ja.disabled = true; extra.hidden = true; bahn.hidden = false; const wach = await navigator.wakeLock?.request('screen').catch(() => null); let n = 0, fehler = null;
    try { n = await einspielen(sich, ganz, (i, m) => { b.style.width = i / m * 100 + '%'; text.textContent = `${i} von ${fotos(m)}`; }, () => ab); } catch (e) { fehler = e; }
    laeuft = laufend = false; wach?.release?.(); Zugang = null; try { if (!Speicher.offen()) await laden(true); } catch { } neuzeichnen(); if (offen === 'ansicht') inhalt(); if (!f.isConnected) return fehler && melden(fehler.message);
    if (fehler) { text.textContent = `Nicht fertig: ${fehler.message} Was schon da ist, bleibt.`; try { sich = await sicherungLesen([...new Set(Object.values(sich.je).flat().map(d => d.x?.datei).filter(Boolean))]); ja.disabled = false; ja.textContent = 'Weiter'; } catch { } return; }
    text.textContent = 'Fertig. ' + (n ? `${fotos(n)} ${n === 1 ? 'ist' : 'sind'} wieder da.` : 'Angaben und Anordnung sind zurückgesetzt.'); ja.remove(); zuK.textContent = 'Schließen';
  };
  const f = fenster('Sicherung einspielen', text, bahn, extra, wahlD, u); f.addEventListener('close', () => { ab = true; }); f.addEventListener('cancel', e => laeuft && e.preventDefault());
}
async function einspielen({ a, je, neu: fehlt, korb }, ganz, zeig, ab) {
  if (Speicher.uhr) await Speicher.senden(); const m = fehlt.length + korb.length, da = new Set(laden.arten.map(x => x.id)), braucht = new Set([...fehlt, ...korb].map(f => f.art)); let fertig = 0, fehler = null; zeig(0, m);
  // Erst die Arten, sonst kennt die Seite die Fotos nicht
  for (const x of a.arten || []) if (ganz || !da.has(x.id) && braucht.has(x.id)) await versuche(() => abgeglichenSichern('art', x));
  for (const f of korb) { if (ab()) return fertig; await versuche(() => api('papierkorb/' + f.id, { method: 'POST' })); zeig(++fertig, m); }
  // Ältestes zuerst, damit die Reihenfolge stimmt. Das große Bild geht voran, die Angaben kommen zuletzt: ein halbes Foto taucht nie auf
  const l = [...fehlt].reverse(); let i = 0; const helfer = async () => { while (i < l.length && !fehler && !ab()) { const f = l[i++]; try { for (const d of [...je[f.id]].sort((x, y) => 'god'.includes(y.n[0]) - 'god'.includes(x.n[0]) || (x.n[0] === 'd') - (y.n[0] === 'd'))) { const b = new Blob([await zipHolen(d.x)]); await versuche(() => bildAblegen(f.id, d.n, b)); } await versuche(() => abgeglichenSichern('foto', { ...f, tf: undefined })); zeig(++fertig, m); } catch (e) { fehler ||= e; } } };
  await Promise.all([helfer(), helfer(), helfer()]); if (fehler) throw fehler; if (ab()) return fertig; const zurueck = [...fehlt, ...korb];
  if (ganz) for (const f of a.fotos) { const j = FOTO[f.id]; if (j && !fehlt.includes(f)) await versuche(() => abgeglichenSichern('foto', angabenZurueck(j, f))); }
  if (ganz) for (const f of korb) await versuche(() => abgeglichenSichern('foto', angabenZurueck(KORB.find(k => k.foto.id === f.id).foto, f)));
  await laden(true); if (a.stand) { if (ganz) Echt = S = ergaenzt(kopie(a.stand)); else for (const { id } of zurueck) standZurueck(a.stand, id); Speicher.merken(); await Speicher.senden(); } return fertig;
}
// Wurde das Bild inzwischen durch eine bessere Datei ersetzt, bleiben Bild und Messung, nur die Angaben gehen zurück
function angabenZurueck(j, f) {
  if (['g', 'd', 'm', 'k', 't', 'rev'].every(k => j[k] === f[k])) return { ...f, tf: j.tf }; const x = { ...j }; for (const k of ['art', 'ort', 'jahr', 'monat', 'tag', 'geschichte', 'zusatz', 'jung']) if (k in f) x[k] = f[k]; else delete x[k];
  if (!ALLEID[x.art]) { if (x.art !== j.art) x.ok = 0; return x; } return neuMessen(x, j);
}
// Ausschnitt, Kachelgröße, Spiegelung, Kategorien und Album eines zurückgeholten Fotos, soweit es dazu nichts Neueres gibt
function standZurueck(alt, id) { for (const a of alt.alben || []) if (a.fotos.includes(id)) { const n = albumVon(a.id); if (n && !n.fotos.includes(id)) n.fotos.push(id); } for (const k of ['schnitt', 'groesse']) if (alt[k]?.[id] && !S[k][id]) S[k][id] = alt[k][id]; if (alt.tafel?.spiegel?.[id]) S.tafel.spiegel[id] ??= true; if (alt.weg?.includes(id) && !S.weg.includes(id)) S.weg.push(id); const ort = FOTO[id]?.ort; if (ort && alt.orte?.[ort]) S.orte[ort] ??= alt.orte[ort]; if (alt.gast?.an && alt.gast.sicht?.weg?.includes(id) && S.gast.sicht && !S.gast.sicht.weg.includes(id)) S.gast.sicht.weg.push(id); for (const c of alt.kat || []) if (c.f?.[id] != null) { const n = KAT(c.id); if (n) n.f[id] ??= c.f[id]; } }
