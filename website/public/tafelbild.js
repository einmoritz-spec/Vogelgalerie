// Vögel in „Echte Größe“: als Zeichnung (b) oder als unverändertes Foto (n), beides im Umriss des Freistellers t.
// Gerechnet wird beim Besitzer im Hintergrund (tafelstil.js), sobald die Tafel offen ist, und nur für Fotos, die darauf stehen. Bis dahin steht dort t. Plakate nehmen weiter t.
const STIL = 3; // erhöhen, wenn sich tafelstil.js ändert, dann rechnet die Seite alle neu
const stilDa = f => f.tf && f.tf.t === f.t, bildTafel = f => stilDa(f) ? `/bild/${f.id}/${S.tafel.bild === 'natur' ? f.tf.n : f.tf.b}` : bildT(f);
// Mit älterem Verfahren ausgeschnitten: einmal neu, solange das Kontingent reicht. Selbst Eingerahmtes und Ausgebessertes (Nummer ab 1000) bleibt
const SCHNITT = 1, schnittAlt = f => !schnittAus && !!f.t && (f.fv || 0) < SCHNITT && parseInt(f.t.slice(1)) < 1000; let schnittAus = false;
async function neuSchneiden(f) { try { const b = await vomServer(f); try { await freistellen(f, b, null, true); } finally { b.close(); } } catch (e) { console.warn('Ausschneiden', f.id, e.message); schnittAus = true; } return FOTO[f.id]; }
// Neues Bild erst laden, dann weich überblenden; b.firstChild ist immer das unterste
function tafelbildSetzen(e, f, spiegel) {
  const src = bildTafel(f), dreh = spiegel ? 'scaleX(-1)' : ''; for (const i of e.b.children) i.style.transform = dreh; if (e.src === src) return; const erst = !e.src; e.src = src;
  const i = erst ? e.b.firstChild : neu('img'); i.alt = ''; i.draggable = false; i.style.transform = dreh; i.onerror = () => { if (e.src !== src || src === bildT(f)) return; stilFehlt.add(f.id); i.src = bildT(f); tafelbilderSpaeter(); }; i.src = src; if (erst) return;
  i.className = 'drueber'; i.decode().catch(() => { }).then(() => { if (e.src !== src) return; e.b.append(i); i.getBoundingClientRect(); i.classList.add('da'); setTimeout(() => { if (e.src !== src) return i.remove(); e.b.replaceChildren(i); i.className = ''; }, 420); });
}

const stilFehlt = new Set(), stilKaputt = new Set(); let stilUhr = 0, stilLaeuft = false, stilWerk = null;
const stilOffen = () => ARTEN.flatMap(tafelfotos).filter(f => !stilKaputt.has(f.id) && (!stilDa(f) || f.tf.v !== STIL || stilFehlt.has(f.id) || schnittAlt(f)));
function tafelbilderSpaeter() { if (!besitzer() || stilLaeuft || stilUhr) return; stilUhr = setTimeout(() => { stilUhr = 0; tafelbilder(); }, 900); }
async function tafelbilder() {
  if (stilLaeuft) return; stilLaeuft = true;
  try {
    // Zuerst, was gerade zu sehen ist
    for (let l; seite === 'tafel' && !laufend && !Mess && (l = stilOffen()).length;) {
      let f = l.find(f => voegel.has(f.id)) || l[0]; try { if (schnittAlt(f)) { f = await neuSchneiden(f); if (!f) continue; } await tafelbildRechnen(f); if (seite === 'tafel' && !Zieht) { const e = voegel.get(f.id); if (e && FOTO[f.id]) tafelbildSetzen(e, FOTO[f.id], !!S.tafel.spiegel[f.id]); } }
      catch (e) { console.warn('Zeichnung', f.id, e.message); stilKaputt.add(f.id); if (e.status === 507) return; } stilFehlt.delete(f.id);
    }
  } finally { stilLaeuft = false; stilWerk?.terminate(); stilWerk = null; }
}
async function tafelbildRechnen(f) {
  const holen = async p => { const r = await fetch(p); if (!r.ok) throw new Error('Bild lädt nicht.'); return createImageBitmap(await r.blob()); }, [x, y, w, h] = f.tafel, lang = Math.max(w, h);
  // Die kleinste Fassung, in der das Tier noch scharf genug ist
  const m = f.m && lang * 1600 / Math.max(f.w, f.h) >= 1100, [foto, umriss] = await Promise.all([holen(m ? `/bild/${f.id}/${f.m}` : f.d ? `/bild/${f.id}/${f.d}` : bildG(f)), holen(bildT(f))]), z = foto.width / f.w, ziel = klemm(Math.round(lang * z), 900, 1700) / lang;
  stilWerk ||= new Worker('tafelstil.js'); const r = await new Promise((ja, nein) => { stilWerk.onmessage = e => e.data.fehler ? nein(new Error(e.data.fehler)) : ja(e.data); stilWerk.onerror = () => nein(new Error('Rechnen hat nicht geklappt.')); stilWerk.postMessage({ foto, umriss, teil: [x * z, y * z, w * z, h * z], w: Math.max(1, Math.round(w * ziel)), h: Math.max(1, Math.round(h * ziel)), schliessen: 'vs'.includes(ALLEID[f.art].k) }, [foto, umriss]); });
  const nr = 1 + Math.floor(Math.random() * 999998), n = `n${nr}.${endung(r.natur)}`, b = `b${nr}.${endung(r.blatt)}`; await versuche(() => bildAblegen(f.id, n, r.natur)); await versuche(() => bildAblegen(f.id, b, r.blatt));
  const jetzt = FOTO[f.id]; if (jetzt?.t === f.t) await fotoSichern({ ...jetzt, tf: { t: f.t, n, b, v: STIL } });
}
