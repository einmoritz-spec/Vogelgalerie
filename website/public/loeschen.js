// Bilder löschen: eins aus der Großansicht oder viele auf einmal. Alles landet 30 Tage im Papierkorb (papierkorb.js) und lässt sich gleich zurückholen. Nur für den Besitzer.
const LOESCH_NACH = { art: 'Art', ort: 'Ort', zeit: 'Zeit' };
const bilderText = n => n === 1 ? '1 Bild' : n.toLocaleString('de-DE') + ' Bilder';

// In den Papierkorb oder zurück, immer ein paar gleichzeitig. Was nicht klappt, kommt als Liste zurück, der Rest läuft weiter
async function korbBewegen(ids, zurueck, zeig = () => { }) {
  const offenL = [], weg = [], her = []; let i = 0, fertig = 0, grund = '';
  const einmal = async id => { for (let n = 1; ; n++) try { return await api((zurueck ? 'papierkorb/' : 'foto/') + id, { method: zurueck ? 'POST' : 'DELETE' }); } catch (e) { if (e.status === 404) return; /* schon erledigt, etwa am anderen Gerät */ if (n > 2 || e.status < 500) throw e; await new Promise(r => setTimeout(r, 800 * n)); } };
  const helfer = async () => { while (i < ids.length) { const id = ids[i++]; try { await einmal(id); (zurueck ? her : weg).push(id); } catch (e) { console.error(e); grund = e.message; offenL.push(id); } zeig(++fertig); } }; await Promise.all([1, 2, 3, 4].map(helfer));
  // Erst zum Schluss neu zeichnen, sonst ordnet sich die Wand bei jedem Bild neu
  if (zurueck) { const s = new Set(her), k = KORB.filter(k => s.has(k.foto.id)); KORB = KORB.filter(x => !k.includes(x)); FOTOS.unshift(...k.map(x => x.foto).filter(f => !FOTO[f.id])); }
  else { const s = new Set(weg), jetzt = Date.now(); KORB.unshift(...FOTOS.filter(f => s.has(f.id)).map(foto => ({ weg: jetzt, foto }))); FOTOS = FOTOS.filter(f => !s.has(f.id)); if (s.has(gewaehlt)) gewaehlt = null; if (s.has(vogelwahl)) vogelwahl = null; }
  Zugang = null; datenSetzen({}); return { offen: offenL, grund };
}

// ---------- Großansicht ----------
{
  const b = neu('button'); b.id = 'loeschen'; b.innerHTML = I.muell; b.title = 'Löschen'; b.setAttribute('aria-label', 'Löschen'); $('aendern').after(b);
  b.onclick = () => {
    const f = liste[nr], alle = liste, d = fenster('Bild löschen?', neu('p', 'sinfo', 'Es bleibt 30 Tage im Papierkorb.'), knopfreihe(['Abbrechen', () => d.close()], ['Löschen', async e => {
      e.target.disabled = true; const r = await korbBewegen([f.id]); d.close(); if (r.offen.length) return melden(r.grund);
      const i = alle.indexOf(f), rest = alle.filter(x => x !== f), v = vorher; if (!rest.length) { zu(); neuzeichnen(); } else { neuzeichnen(true); zeigen(rest[Math.min(i, rest.length - 1)].id, rest, true); vorher = v; } // weiter mit dem nächsten Bild
      melden('Liegt im Papierkorb.'); const z = neu('button', 'mrueck', 'Rückgängig'); z.type = 'button'; $('melde').append(z);
      z.onclick = async () => { z.disabled = true; const r = await korbBewegen([f.id], true); if (r.offen.length) return melden(r.grund); neuzeichnen(true); if (!$('schau').hidden) { const v = vorher; zeigen(f.id, alle, true); vorher = v; } melden('Wieder da.'); };
    }, 'ja rot'])); d.classList.add('lfrage');
  };
}

// ---------- Viele auf einmal ----------
function loeschFenster() {
  const nurGefiltert = seite === 'bilder' && (gefiltert() || !!klasse), gef = new Set(nurGefiltert ? FOTOS.filter(f => sichtbar(f) && passt(f)).map(f => f.id) : []); schliess();
  // pruef = Auswahl, die gerade noch einmal gezeigt wird, bevor sie verschwindet
  let eng = gef.size > 0, nach = 'art', such = '', an = new Set(), pruef = null, zugeklappt = new Set(), gruppen = [], letzt = null, zug = null, klickAus = 0, laeuft = false, hoehe = 0;
  const D = neu('dialog'), knopf = (k, t, tu) => { const b = neu('button', k, t); b.type = 'button'; b.onclick = tu; return b; }, kopf = neu('header'), titel = neu('h2'), werk = neu('div', 'lwerk'), g = neu('div', 'hgit'), fuss = neu('footer'), x = knopf('sym', null, () => D.close()), korb = knopf('tk', '', () => { korbFenster(); $('fenster').addEventListener('close', () => D.isConnected && malen()); }), s = neu('input'); D.id = 'loesch'; D.tabIndex = -1; D.setAttribute('autofocus', ''); D.setAttribute('aria-label', 'Bilder löschen');
  x.innerHTML = I.kreuz; x.title = 'Schließen'; x.setAttribute('aria-label', 'Schließen'); kopf.append(titel, korb, x); s.type = 'search'; s.placeholder = 'Art oder Ort suchen'; s.setAttribute('aria-label', s.placeholder); s.oninput = () => { such = s.value; malen(); };
  const karten = () => [...g.querySelectorAll('.hk')], alleDa = () => gruppen.flatMap(x => x.l.map(f => f.id));
  const gruppieren = () => {
    const q = such.trim().toLowerCase(), l = FOTOS.filter(f => { if (pruef) return pruef.has(f.id); const a = ALLEID[f.art]; return (!eng || gef.has(f.id)) && (!q || [a?.name, a?.lat, a?.gruppe, a?.auch, f.ort].join(' ').toLowerCase().includes(q)); }).sort((a, b) => datumVon(b).localeCompare(datumVon(a))), m = new Map();
    for (const f of l) { const k = wert[nach](f); m.has(k) || m.set(k, { k, name: ftext[nach](k), l: [] }); m.get(k).l.push(f); }
    gruppen = [...m.values()].sort((a, b) => !a.k - !b.k || (nach === 'zeit' ? b.k.localeCompare(a.k) : nachName(a.name, b.name)));
  };
  const karte = f => { const b = knopf('hk bereit', null, e => { const l = karten(), i = l.indexOf(b), j = l.indexOf(letzt); if (e.shiftKey && j >= 0) l.slice(Math.min(i, j), Math.max(i, j) + 1).forEach(k => an.add(k.bild)); else an.has(f.id) ? an.delete(f.id) : an.add(f.id); letzt = b; stand(); }), i = neu('img'), h = neu('i'), t = neu('span', 'ht'), wann = f.tag && f.monat && f.jahr ? [f.tag, f.monat, f.jahr].join('.') : aufnahme(f), name = artFuer(f).name; b.bild = f.id; i.alt = ''; i.loading = 'lazy'; i.draggable = false; i.src = bildK(f); h.innerHTML = I.haken; const zeilen = (nach === 'art' ? [f.ort, wann] : [name, nach === 'ort' ? wann : f.ort]).filter(Boolean); t.append(...(zeilen.length ? zeilen : [f.datei || '']).map(z => neu('span', '', z))); b.setAttribute('aria-label', [name, f.ort, wann].filter(Boolean).join(', ')); b.append(i, h, t); return b; };
  const gruppe = x => { const z = neu('div', 'lgr'), p = knopf('pfeil', null, () => { zugeklappt.has(x.k) ? zugeklappt.delete(x.k) : zugeklappt.add(x.k); malen(); }), b = knopf('hgr', null, () => { const alle = x.l.every(f => an.has(f.id)); for (const f of x.l) alle ? an.delete(f.id) : an.add(f.id); stand(); }), h = neu('i'), auf = !!pruef || !zugeklappt.has(x.k); h.innerHTML = I.haken; b.append(h, neu('b', '', x.name), neu('span', '', x.l.length)); b.gruppe = x; p.innerHTML = I.rechts; p.setAttribute('aria-expanded', auf); p.setAttribute('aria-label', x.name + (auf ? ' zuklappen' : ' aufklappen')); z.append(b, ...(pruef ? [] : [p])); return [z, ...(auf ? x.l.map(karte) : [])]; };
  // Nur Haken, Titel und Fuß neu, die Bilder bleiben stehen
  const stand = () => { for (const k of karten()) { const w = an.has(k.bild); k.classList.toggle('an', w); k.setAttribute('aria-pressed', w); } for (const b of g.querySelectorAll('.hgr')) { const n = b.gruppe.l.filter(f => an.has(f.id)).length; b.setAttribute('aria-pressed', !n ? 'false' : n === b.gruppe.l.length ? 'true' : 'mixed'); } fussMalen(); };
  const malen = () => {
    for (const id of an) if (!FOTO[id]) an.delete(id); gruppieren(); const chips = gef.size && !pruef ? [knopf('chip' + (eng ? ' an' : ''), 'Nur Gefilterte', () => { eng = !eng; malen(); })] : []; if (chips[0]) chips[0].setAttribute('aria-pressed', eng);
    const r = wahlreihe(Object.entries(LOESCH_NACH), nach, k => { nach = k; zugeklappt.clear(); malen(); }); r.setAttribute('role', 'group'); r.setAttribute('aria-label', 'Gruppieren'); if (!s.isConnected) werk.append(s); while (s.nextSibling) s.nextSibling.remove(); werk.append(r, ...chips); werk.hidden = !!pruef; korb.hidden = !!pruef || !KORB.length; korb.textContent = `Papierkorb (${KORB.length})`;
    g.replaceChildren(...(gruppen.length ? gruppen.flatMap(gruppe) : [neu('p', 'nix', such ? 'Nichts gefunden.' : 'Noch keine Bilder.')])); stand();
  };
  const fussMalen = () => {
    if (laeuft) return; const n = an.size; titel.textContent = pruef ? `${bilderText(n)} löschen?` : 'Bilder löschen';
    if (pruef) { const weg = knopf('tk ja rot', 'In den Papierkorb', los); weg.disabled = !n; return fuss.replaceChildren(knopf('tk lzurueck', 'Zurück', zurueckZurWahl), weg); }
    const da = alleDa(), voll = da.length > 0 && da.every(id => an.has(id)), alle = knopf('tk lalle', voll ? 'Keins' : 'Alle', () => { for (const id of da) voll ? an.delete(id) : an.add(id); stand(); }), ja = knopf('tk ja', n ? bilderText(n) + ' löschen' : 'Löschen', () => { hoehe = g.scrollTop; pruef = new Set(an); letzt = null; malen(); g.scrollTop = 0; }); alle.disabled = !da.length; ja.disabled = !n; fuss.replaceChildren(alle, ja);
  };
  const zurueckZurWahl = () => { pruef = null; letzt = null; malen(); g.scrollTop = hoehe; };
  // Löschen oder zurückholen, mit Balken
  async function bewegen(ids, zurueck) {
    const n = ids.length, text = neu('p', 'sinfo', `0 von ${n}`), bahn = neu('div', 'sbahn'), b = neu('i'); bahn.append(b); laeuft = true; D.classList.add('laeuft'); x.disabled = true; g.inert = werk.inert = true; text.setAttribute('role', 'status'); fuss.replaceChildren(text, bahn);
    const r = await korbBewegen(ids, zurueck, i => { b.style.width = i / n * 100 + '%'; text.textContent = `${i} von ${n}`; }); laeuft = false; D.classList.remove('laeuft'); x.disabled = false; g.inert = werk.inert = false; neuzeichnen(true); an = new Set(zurueck ? [] : r.offen); pruef = null; letzt = null; malen(); g.scrollTop = hoehe;
    const gut = ids.filter(id => !r.offen.includes(id)), k = gut.length; text.textContent = r.offen.length ? `${bilderText(r.offen.length)} von ${n} ${r.offen.length === 1 ? 'hat' : 'haben'} nicht geklappt: ${r.grund}` : zurueck ? `${bilderText(k)} ${k === 1 ? 'ist' : 'sind'} wieder da.` : `${bilderText(k)} ${k === 1 ? 'liegt' : 'liegen'} 30 Tage im Papierkorb.`;
    const noch = r.offen.length ? [knopf('tk', 'Noch einmal', () => bewegen(r.offen, zurueck))] : []; fuss.replaceChildren(text, ...noch, ...(!zurueck && k ? [knopf('tk', 'Rückgängig', () => bewegen(gut, true))] : []), ...(noch.length ? [] : [knopf('tk ja', 'Fertig', () => D.close())]));
  }
  const los = () => bewegen([...an], false);
  // Darüberziehen wählt alles vom ersten bis zum letzten Bild. Am Handy quer ziehen, hoch und runter scrollt weiter
  const ziehen = (px, py) => { const l = karten(), k = document.elementFromPoint(px, py)?.closest('#loesch .hk'); if (k) zug.bis = k; const i = l.indexOf(zug.k), j = l.indexOf(zug.bis || zug.k); an = new Set(zug.vorher); for (const k of l.slice(Math.min(i, j), Math.max(i, j) + 1)) zug.an ? an.add(k.bild) : an.delete(k.bild); stand(); };
  g.addEventListener('pointerdown', e => { const k = e.target.closest('.hk'); if (k && e.isPrimary && !e.button && !e.shiftKey) zug = { k, x: e.clientX, y: e.clientY, an: !an.has(k.bild), vorher: new Set(an) }; });
  D.addEventListener('pointermove', e => {
    const z = zug; if (!z || !e.isPrimary) return; if (!z.laeuft && Math.hypot(e.clientX - z.x, e.clientY - z.y) < 10) return; z.jx = e.clientX; z.jy = e.clientY;
    if (!z.laeuft) { z.laeuft = true; const rollen = () => { if (zug !== z) return; const r = g.getBoundingClientRect(), v = z.jy < r.top + 40 ? -9 : z.jy > r.bottom - 40 ? 9 : 0; if (v) { g.scrollTop += v; ziehen(z.jx, klemm(z.jy, r.top + 2, r.bottom - 2)); } requestAnimationFrame(rollen); }; rollen(); } ziehen(z.jx, z.jy);
  });
  const zugAus = e => { const z = zug; zug = null; if (!z?.laeuft) return; klickAus = performance.now(); if (e.type === 'pointercancel') { an = z.vorher; stand(); } }; for (const t of ['pointerup', 'pointercancel', 'pointerleave']) D.addEventListener(t, zugAus);
  g.addEventListener('click', e => { if (performance.now() - klickAus < 60) { e.stopPropagation(); e.preventDefault(); } }, true); g.addEventListener('dragstart', e => e.preventDefault());
  // Escape und „Zurück“ am Handy gehören hier nur dem Fenster: aus der Nachfrage zurück zur Auswahl, sonst schließen. Während gelöscht wird, bleibt es offen
  D.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape' && (laeuft || pruef)) { e.preventDefault(); if (!laeuft) zurueckZurWahl(); } }); D.addEventListener('cancel', e => { if (!laeuft && !pruef) return; e.preventDefault(); if (!laeuft) zurueckZurWahl(); }); const bleib = e => laeuft && e.preventDefault(); addEventListener('beforeunload', bleib);
  D.addEventListener('close', () => { removeEventListener('beforeunload', bleib); document.documentElement.style.overflow = ''; D.remove(); }); D.append(kopf, werk, g, fuss); document.body.append(D); document.documentElement.style.overflow = 'hidden'; malen(); D.showModal(); D.focus({ preventScroll: true });
}
