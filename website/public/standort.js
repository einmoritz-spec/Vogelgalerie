// Genauer Aufnahmeort aus den EXIF-Daten, nur für den Besitzer: steht als wo am Foto (5 Stellen, etwa 1 m). Der Server streicht wo für alle Gäste.
// Ältere Fotos haben nur 2 Stellen (etwa 1 km). Liegt das Original auf der Seite, wird der Standort daraus nachgelesen, sonst aus Dateien, die der Besitzer auswählt; hochgeladen wird dabei kein Bild.
const woRund = gps => gps.map(v => Math.round(v * 1e5) / 1e5), woGrob = wo => wo.every(v => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6), woGenau = f => f.wo?.length === 2 && !woGrob(f.wo);
const woText = wo => [[wo[0], 'N', 'S'], [wo[1], 'O', 'W']].map(([v, a, b]) => Math.abs(v).toFixed(5).replace('.', ',') + '° ' + (v < 0 ? b : a)).join(', ');
const Standort = { versucht: new Set(), laeuft: false };
const woSichern = (f, gps) => fotoSichern({ ...(FOTO[f.id] || f), wo: woRund(gps) });
// Nur den Anfang des Originals laden, dort stehen die EXIF-Daten
async function dateiAnfang(url, max = 1 << 20) { const r = await fetch(url); if (!r.ok) throw new Error('Das Original lädt nicht.'); const l = r.body.getReader(), t = []; let n = 0; while (n < max) { const { done, value } = await l.read(); if (done) break; t.push(value); n += value.length; } l.cancel().catch(() => { }); return new Blob(t); }
async function standorteAusOriginalen() {
  if (alsGast() || Standort.laeuft) return; const l = FOTOS.filter(f => f.g?.[0] === 'o' && f.wo && !woGenau(f) && !Standort.versucht.has(f.id)); if (!l.length) return; Standort.laeuft = true; let n = 0;
  const helfer = async () => { for (let f; (f = l.shift());) { Standort.versucht.add(f.id); try { const x = await Lesen.exif(await dateiAnfang(`/bild/${f.id}/${f.g}`)); if (x.gps && !woGrob(woRund(x.gps))) { await woSichern(f, x.gps); n++; } } catch (e) { console.error('Standort', e.message); } } };
  await Promise.all([helfer(), helfer()]); Standort.laeuft = false; if (n) karteNeu();
}
// Dieselbe Zuordnung wie beim Hochladen (ersatz): gleiche Datei oder gleicher Name am gleichen Tag
async function standorteAusDateien(l) {
  let n = 0, ohne = 0, fremd = 0; for (const d of l) { try { const x = await Lesen.exif(d), id = 'f' + await kurz(d.name + d.size + d.lastModified), s = Lesen.stamm(d.name), tag = x.datum || Lesen.ausName(d.name), p = FOTO[id] ? [FOTO[id]] : FOTOS.filter(f => f.datei === s && !andererTag(f, tag)); if (p.length !== 1) { fremd++; continue; } if (!x.gps) { ohne++; continue; } await woSichern(p[0], x.gps); n++; } catch (e) { console.error(e); fremd++; } }
  await karteNeu(); return { n, ohne, fremd };
}
const standorteFehlen = () => alsGast() ? [] : FOTOS.filter(f => !woGenau(f));
function standortFenster() {
  const n = standorteFehlen().length, i = neu('input'), t = neu('p', '', `${n === 1 ? 'Bei 1 Bild fehlt' : 'Bei ' + n + ' Bildern fehlt'} der genaue Standort. Wähle die Originale aus, gelesen wird nur der Standort.`); i.type = 'file'; i.multiple = true; i.accept = '.jpg,.jpeg,image/jpeg'; i.hidden = true;
  const k = knopfreihe(['Abbrechen', () => f.close()], ['Dateien wählen', () => i.click(), 'ja']), f = fenster('Genaue Standorte', t, i, k);
  i.onchange = async () => { const l = [...i.files]; if (!l.length) return; for (const b of k.children) b.disabled = true; t.textContent = 'Liest ' + karteZahl(l.length); const r = await standorteAusDateien(l); f.close(); melden([r.n ? `${karteZahl(r.n)} mit genauem Standort.` : '', r.ohne ? `${karteZahl(r.ohne)} ohne Standort in der Datei.${mobil() ? ' Das Handy entfernt ihn oft beim Auswählen, am PC klappt es.' : ''}` : '', r.fremd ? `${karteZahl(r.fremd)} nicht zugeordnet.` : ''].filter(Boolean).join(' ')); };
}
