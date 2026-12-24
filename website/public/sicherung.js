// Alles sichern: Fotos und Angaben als ZIP auf den eigenen Rechner. Die Datei entsteht im Browser, über 1 GB werden es mehrere.
let ZIPTEIL = 1e9;
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ c >>> 1 : c >>> 1; t[n] = c; } return b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0; }; })();
// ZIP ohne Kompression: Fotos sind schon gepackt. Jede Datei bleibt weit unter 4 GB, deshalb reicht das einfache Format
class Zip {
  teile = []; liste = []; pos = 0;
  dazu(name, bytes, d = new Date()) {
    const n = new TextEncoder().encode(name), k = new DataView(new ArrayBuffer(26)); k.setUint16(0, 20, true); k.setUint16(2, 0x800, true); k.setUint16(6, d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, true); k.setUint16(8, d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate(), true); k.setUint32(10, CRC(bytes), true); k.setUint32(14, bytes.length, true); k.setUint32(18, bytes.length, true); k.setUint16(22, n.length, true);
    this.liste.push([k, n, this.pos]); this.teile.push(new Blob([new Uint8Array([80, 75, 3, 4]), k, n, bytes])); this.pos += 30 + n.length + bytes.length;
  }
  fertig() {
    const v = []; let l = 0; for (const [k, n, p] of this.liste) { const e = new DataView(new ArrayBuffer(14)); e.setUint32(10, p, true); v.push(new Uint8Array([80, 75, 1, 2, 20, 0]), k, e, n); l += 46 + n.length; }
    const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, this.liste.length, true); e.setUint16(10, this.liste.length, true); e.setUint32(12, l, true); e.setUint32(16, this.pos, true); return new Blob([...this.teile, ...v, e], { type: 'application/zip' });
  }
}
const dateiname = s => (s || '').replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\.+$/, '').slice(0, 80);
// Welche Datei wohin: das beste Bild (oder Original) lesbar nach Art sortiert, die kleineren Fassungen der Website für sich
function sicherListe(fotos = FOTOS) {
  const da = new Set(), l = []; for (const f of fotos) {
    const art = dateiname(ALLEID[f.art]?.name) || 'Unbekannt', name = [datumVon(f), dateiname(f.ort), dateiname(f.datei) || f.id].filter(Boolean).join(' '), d = f.jahr ? new Date(f.jahr, (f.monat || 1) - 1, f.tag || 1, 12) : new Date();
    for (const k of 'gdmkt') { const n = f[k]; if (typeof n !== 'string' || !/^[a-z]\d*\.[a-z0-9]+$/.test(n)) continue; const e = n.split('.').pop(), basis = k === 'g' ? `Bilder/${art}/${name}` : `Website/${f.id}/${n.split('.')[0]}`; let p = `${basis}.${e}`; if (da.has(p.toLowerCase())) p = `${basis} ${f.id}.${e}`; da.add(p.toLowerCase()); l.push({ id: f.id, k, n, p, d }); }
  } return l;
}
function sicherungFenster() {
  let ab = false, laeuft = false; const l = sicherListe(), text = neu('p', 'sinfo'), bahn = neu('div', 'sbahn'), b = neu('i'); bahn.append(b); bahn.hidden = true;
  text.textContent = `${FOTOS.length === 1 ? '1 Foto' : FOTOS.length + ' Fotos'} mit allen Angaben als ZIP-Datei, etwa ${menge(Zugang?.bytes || 0)}. Am besten am PC.`;
  const u = knopfreihe(['Abbrechen', () => f.close()], ['Sichern', async e => {
    const k = e.currentTarget, zu = k.previousElementSibling; k.disabled = true; bahn.hidden = false; laeuft = true; const wach = await navigator.wakeLock?.request('screen').catch(() => null);
    try { const n = await sichern(l, (i, m) => { b.style.width = i / m * 100 + '%'; text.textContent = `${i} von ${m} Dateien`; }, () => ab); if (ab) return; const r = await api('gesichert', { method: 'POST' }); if (Zugang) Zugang.gesichert = r.gesichert; text.textContent = n > 1 ? `Fertig. ${n} ZIP-Dateien liegen bei deinen Downloads.` : 'Fertig. Die ZIP-Datei liegt bei deinen Downloads.'; k.remove(); zu.textContent = 'Schließen'; if (offen === 'ansicht') inhalt(); }
    catch (x) { if (!ab) { text.textContent = 'Nicht gesichert: ' + x.message; bahn.hidden = true; k.disabled = false; k.textContent = 'Noch einmal'; } } finally { laeuft = false; wach?.release?.(); }
  }, 'ja']), f = fenster('Alles sichern', text, bahn, u); f.addEventListener('close', () => { ab = true; }); f.addEventListener('cancel', e => laeuft && e.preventDefault());
}
async function sichern(l, zeig, ab) {
  const tag = datumVon({ jahr: new Date().getFullYear(), monat: new Date().getMonth() + 1, tag: new Date().getDate() }), angabenText = JSON.stringify({ gesichert: new Date().toISOString(), fotos: FOTOS, arten: laden.arten, stand: Echt, dateien: l.map(x => ({ foto: x.id, datei: x.n, pfad: x.p })) }, null, 1); let zip = new Zip(), nr = 0, i = 0, fertig = 0, fehler = null;
  const ablegen = letzte => { nr++; const a = neu('a'), blob = zip.fertig(); a.href = URL.createObjectURL(blob); a.download = `Natur-Fotos ${tag}${nr > 1 || !letzte ? ' Teil ' + nr : ''}.zip`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 600000); zip = new Zip(); };
  zip.dazu('Angaben.json', new TextEncoder().encode(angabenText));
  const helfer = async () => { while (i < l.length && !fehler && !ab()) { const x = l[i++]; try { const b = await versuche(async () => { const r = await fetch(`/bild/${x.id}/${x.n}`, { cache: 'no-store' }); if (!r.ok) throw Object.assign(new Error(`${x.p.split('/').pop()} lädt nicht.`), { status: r.status }); return new Uint8Array(await r.arrayBuffer()); }); if (zip.pos + b.length > ZIPTEIL) ablegen(false); zip.dazu(x.p, b, x.d); zeig(++fertig, l.length); } catch (e) { fehler ||= e; } } };
  await Promise.all([1, 2, 3, 4, 5, 6].map(helfer)); if (fehler) throw fehler; if (ab()) return 0; ablegen(true); return nr;
}
function sicherTeile() {
  const r = neu('div', 'kz'), s = neu('button', 'tk', 'Alles sichern'), k = neu('button', 'tk', KORB.length ? `Papierkorb (${KORB.length})` : 'Papierkorb'), g = Zugang.gesichert; s.onclick = sicherungFenster; k.onclick = korbFenster; const e = neu('button', 'tk', 'Einspielen'); e.onclick = einspielenFenster; r.append(s, e, k);
  return [neu('h3', '', 'Sicherung'), neu('p', 'speicher oben', g ? 'Zuletzt am ' + new Date(g).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Noch nie gesichert'), r];
}
