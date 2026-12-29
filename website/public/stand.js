// Gemeinsame Helfer, Einstellungen und Speichern
const $ = i => document.getElementById(i);
const neu = (t, c, text) => { const e = document.createElement(t); if (c) e.className = c; if (text != null) e.textContent = text; return e; };
const klemm = (v, a, b) => Math.min(b, Math.max(a, v)), kopie = o => JSON.parse(JSON.stringify(o));
// ALLE = Artenverzeichnis, ARTEN = nur die, von denen es Bilder gibt
let ALLE = [], ALLEID = {}, ARTEN = [], ART = {}, FOTOS = [], FOTO = {}, GRUPPEN = [], ROLLE = 'g';
const besitzer = () => ROLLE === 'b';
// Fotos im Papierkorb zählen mit: zurückgeholt stehen sie wieder an ihrem Platz, und ausgeblendete bleiben ausgeblendet
const kennt = i => !!(Gast.an ? ALLEFOTO : FOTO)[i] || KORB.some(k => k.foto.id === i);
let ALLEFOTO = {}; // Fotos des Besitzers nach Kennung, solange er die Gästeansicht einstellt
function datenSetzen({ fotos, arten, alle }) {
  if (alle) { const eigen = new Map((arten || []).map(a => [a.id, a])); for (const a of alle) { const e = eigen.get(a.id); if (e && e.raum == null && a.raum) e.raum = a.raum; } ALLE = [...alle.filter(a => !eigen.has(a.id)), ...eigen.values()].map(artVoll).concat(OHNE).sort((a, b) => nachName(a.name, b.name)); ALLEID = Object.fromEntries(ALLE.map(a => [a.id, a])); }
  const meine = gastAlle(fotos?.filter(f => ALLEID[f.art])); if (Gast.an) ALLEFOTO = Object.fromEntries(meine.map(f => [f.id, f])); FOTOS = Gast.an ? gastFotos(meine) : meine; FOTO = Object.fromEntries(FOTOS.map(f => [f.id, f])); const da = new Set(FOTOS.map(f => f.art)); ARTEN = ALLE.filter(a => da.has(a.id)); ART = Object.fromEntries(ARTEN.map(a => [a.id, a])); GRUPPEN = [...new Set(ARTEN.map(a => a.gruppe))].sort(nachGruppe);
  // Für die Tafel wird je Art das neueste gemessene Foto vorgeschlagen, auf dem der Vogel ganz zu sehen ist
  // Jungtiere stehen zusätzlich da (jfoto), an erster Stelle nur, wenn es kein ausgewachsenes gibt
  for (const a of ARTEN) { const gut = j => FOTOS.find(f => f.art === a.id && f.t && f.ok && !f.ab && !!f.jung === j)?.id || null; a.jfoto = gut(true); a.foto = gut(false) || a.jfoto; }
  // Grundordnung: erst von jeder Art das neueste Foto, dann das zweite und so weiter – sonst stünden ganze Serien nebeneinander
  const wievielt = {}; GRUND.reihe = meine.map((f, i) => [wievielt[f.art] = (wievielt[f.art] || 0) + 1, i, f.id]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]); Echt.reihe = [...GRUND.reihe.filter(i => !Echt.reihe.includes(i)), ...Echt.reihe.filter(kennt)]; Echt.weg = Echt.weg.filter(kennt); if (Echt.gast.sicht) sichtDazu(Echt.gast, Echt.gast.sicht, kennt);
}
const bildK = f => `/bild/${f.id}/${f.k}`, bildG = f => `/bild/${f.id}/${f.g}`, bildT = f => `/bild/${f.id}/${f.t}`;
// Alle Größen eines Fotos (ein Original bleibt außen vor, das brauchen nur die Plakate); der Browser nimmt die kleinste, die auf dem Bildschirm noch scharf ist
const stufe = (f, max) => Math.round(f.w * Math.min(1, max / Math.max(f.w, f.h))), bildSatz = f => [`${bildK(f)} ${stufe(f, 800)}w`, ...(f.m ? [`/bild/${f.id}/${f.m} ${stufe(f, 1600)}w`] : []), f.d ? `/bild/${f.id}/${f.d} ${stufe(f, 3840)}w` : `${bildG(f)} ${f.w}w`].join(', ');
const MONATE = ['', 'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const zeitvon = f => f.jahr ? f.jahr + '-' + String(f.monat || 1).padStart(2, '0') : '';
const zeittext = z => { const [j, m] = z.split('-'); return MONATE[+m] + ' ' + j; };

const I = Object.fromEntries(Object.entries({
  unten: '<path d="M2 4l4 4.5L10 4"/>', links: '<path d="M8 2L3.5 6 8 10"/>', rechts: '<path d="M4 2l4.5 4L4 10"/>', kreuz: '<path d="M1.5 1.5l9 9M10.5 1.5l-9 9"/>', haken: '<path d="M1.5 6.5l3 3 6-7"/>',
}).map(([k, v]) => [k, `<svg viewBox="0 0 12 12" class="i12">${v}</svg>`]).concat(Object.entries({
  lupe: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.500 15.500L20.500 20.500"/>', ordnen: '<path d="M8 19V5M4.500 8.500L8 5l3.500 3.500M16 5v14M12.500 15.500L16 19l3.500-3.500"/>',
  menue: '<path d="M4 6.500h16M4 12h16M4 17.500h16"/>', zu: '<path d="M6 6l12 12M18 6L6 18"/>',
  griff: '<path d="M5 9h14M5 15h14"/>', sieb: '<path d="M3 7h10M19 7h2M3 17h2M11 17h10"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
  plus: '<path d="M12 4.500v15M4.500 12h15"/>', teilen: '<path d="M14 5l6 5.500-6 5.500"/><path d="M20 10.500h-8.500A7.500 7.500 0 0 0 4 18v1"/>', muell: '<path d="M4 6.500h16M9 6.500V4h6v2.500M6.500 6.500l1 13.500h9l1-13.500"/>',
  ansicht: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor"/>',
  stift: '<path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19z"/><path d="M14 6.5L17.5 10"/>',
  rueck: '<path d="M8 5L3.5 9.5 8 14"/><path d="M4 9.5h10a5.5 5.5 0 0 1 0 11H9"/>',
  weg: '<path d="M3 12s3.4-6 9-6 9 6 9 6-3.4 6-9 6-9-6-9-6z"/><path d="M4 20L20 4"/>',
  schnitt: '<path d="M7 2v15h15"/><path d="M2 7h15v15"/>',
  mass: '<path d="M3 16L16 3l5 5L8 21z"/><path d="M7 12l2 2M10 9l3 3M13 6l2 2"/>',
  spiegel: '<path d="M12 3v18" stroke-dasharray="2 2.5"/><path d="M9 7L3 17h6zM15 7l6 10h-6z"/>',
  vorn: '<path d="M12 20V6M6 11l6-6 6 6"/><path d="M4 3h16"/>',
  voegel: '<path d="M4 5h7v7H4zM13.500 5h6.500M13.500 9h6.500M4 15h7v5H4zM13.500 16h6.500M13.500 20h4"/>', neu: '<path d="M20 11a8 8 0 1 0-2.300 6"/><path d="M20.500 5v6h-6"/>',
  doppelt: '<path d="M8 8h12v12H8z"/><path d="M16 8V4H4v12h4"/>', mosaik: '<path d="M3 4h11v16H3zM17 4h4v7h-4zM17 14h4v6h-4z"/>', raster: '<path d="M3 4h8v7H3zM13.500 4h7.500v7h-7.500zM3 13.500h8v7H3zM13.500 13.500h7.500v7h-7.500z"/>',
  ganz: '<path d="M3 4h12v7H3zM17.500 4H21v7h-3.500zM3 13.500h5v7H3zM10.500 13.500H21v7H10.500z"/>', frei: '<path d="M3 4h7v16H3z"/><path d="M13 4h8v8h-8z" stroke-dasharray="2.500 2"/><path d="M17 15v6M14 18h6"/>',
}).map(([k, v]) => [k, `<svg viewBox="0 0 24 24" class="i24">${v}</svg>`])));

// ---------- Einstellungen ----------
const GRUND = {
  v: 2, zeit: 0, thema: 'dunkel', design: 2, ut: { an: true, wann: 'immer', lage: 'unter', name: true, lat: false, ort: false, datum: false },
  layout: 'mosaik', format: 'quer', gross: 0, abstand: 20, ecken: 0, sort: 'eigen', gruppe: '', saat: 1,
  reihe: [], groesse: {}, schnitt: {}, weg: [],
  // Kategorien: g = ganze Gruppen, a = einzelne Arten, f = einzelne Fotos, jeweils 1 dabei oder 0 nicht dabei. Ohne Eintrag gilt der Lebensraum der Art.
  kat: RAUM.map(([id, name]) => ({ id, name, g: {}, a: {}, f: {} })),
  // fotos = gewählte Fotos je Art (ohne Eintrag: das vorgeschlagene, leer: nicht auf der Tafel), fest = von Hand gelegte Tafeln je Auswahl
  tafel: { fotos: {}, spiegel: {}, vorn: [], fest: {}, lage: 'frei', lat: true, cm: true, leiste: true, bild: 'blatt' },
  // Bühne oben auf der Startseite, siehe buehne.js
  buehne: { an: true, art: 'bild', auto: true, fotos: [], punkt: {}, hoehe: 'voll', rand: false, titel: '', text: '', namen: true, weiter: false, doppelt: false },
  // Womit die Startseite beginnt, siehe auftakt.js: wand, groesse (Käfer bis Schwan), jahr oder farben. darunter = Bilderwand danach zeigen
  start: { art: 'wand', darunter: true, groesse: { auto: true, zahl: 10, arten: [], bild: 'natur', grund: 'papier', richtung: 'auf', leiste: true }, jahr: { beginn: 'heute', ton: true, lat: true, ort: true, dreht: false }, farben: { zahl: 120, nach: 'farbe', wechsel: false, gemischt: true } },
  // Was Gäste sehen und dürfen, siehe gaeste.js. zahl = so viele Bilder auf der Startseite (0 = alle), mehr = Knopf für den Rest, neue = neue Fotos sofort zeigen, neues = Reihe „Neu seit deinem letzten Besuch“, liste = Artenliste, ansicht = was sie für sich umstellen: false, 'thema' (hell oder dunkel) oder true (alles)
  gast: { an: false, name: '', titel: '', text: '', filter: { art: true, kat: true, cm: true, ort: true, zeit: true, sort: true }, ansicht: 'thema', reiche: true, tafel: true, karte: true, zahl: 0, mehr: true, neue: true, neues: true, liste: true },
  logo: 'stich', // siehe logo.js, gilt für alle
  alben: [], // siehe alben.js
  orte: {}, // von Hand auf die Karte gesetzte Orte: Name → [Breite, Länge], siehe karte.js. Geht nie an Gäste
  plakate: []
};
const startVoll = x => { const g = kopie(GRUND.start), n = { ...g, ...(x || {}) }; for (const k of ['groesse', 'jahr', 'farben']) n[k] = { ...g[k], ...(x?.[k] || {}) }; return n; };
// Einmalige Umstellung auf das einheitliche Design (Dezember 2026): Namen unter die Bilder, ohne Latein, und ein großes Bild am Anfang. Danach gilt wieder, was eingestellt ist
// 1 = einheitliches Design, 2 = Kino (Startbild über den ganzen Schirm)
const designNeu = (s, von = s?.design || 0) => {
  if (!s || von > 1) return s; const n = { ...s, design: 2 };
  if (!von) { if (n.ut) n.ut = { ...n.ut, lage: 'unter', lat: false }; if (n.abstand === 10) n.abstand = 20; if (n.buehne && !n.buehne.an) { const { fotos, punkt } = n.buehne; n.buehne = { ...kopie(GRUND.buehne), ...(punkt && { punkt }), ...(fotos && { fotos }) }; } }
  if (n.buehne?.an) n.buehne = { ...n.buehne, hoehe: 'voll', rand: false, ...(n.buehne.art === 'raster' && { art: 'galerie' }) }; if (n.gast?.sicht) n.gast = { ...n.gast, sicht: designNeu(n.gast.sicht, von) }; return n;
};
// roh = Fotos behalten, die dieses Gerät noch nicht kennt
const ergaenzt = (s, roh) => { if ((s.v || 1) < 2) { s = { ...s, v: 2 }; delete s.tafel; } s = designNeu(s); const n = { ...kopie(GRUND), ...s }; n.ut = { ...GRUND.ut, ...(s.ut || {}) }; n.tafel = { ...kopie(GRUND.tafel), ...(s.tafel || {}) }; n.buehne = { ...kopie(GRUND.buehne), ...(s.buehne || {}) }; n.start = startVoll(s.start); n.reihe = [...GRUND.reihe.filter(i => !n.reihe.includes(i)), ...n.reihe.filter(i => roh || kennt(i))]; if (!roh) for (const c of n.kat) for (const i in c.f) if (!kennt(i)) delete c.f[i]; n.gast = gastErgaenzt(s.gast, i => roh || kennt(i)); return n; };
// Echt = der gespeicherte Stand. S ist fast immer dasselbe, nur in der Gästeansicht eine Sicht darauf (gaeste.js). Senden und Abgleichen nehmen immer Echt
let S = kopie(GRUND), Echt = S;
const Verlauf = [], TEIL_S = ['reihe', 'groesse', 'schnitt', 'weg', 'layout', 'sort', 'gruppe', 'tafel'];
const merk = () => JSON.stringify(Object.fromEntries(TEIL_S.map(k => [k, S[k]])));
// Was Besucher für sich umstellen dürfen, bleibt nur auf ihrem Gerät
const NURHIER = ['thema', 'ut', 'layout', 'format', 'gross', 'abstand', 'ecken', 'sort', 'gruppe', 'saat'], NURTAFEL = ['lage', 'lat', 'cm', 'leiste', 'bild'];
// Senden und Abgleichen mit anderen Geräten: abgleich.js
const Speicher = {
  uhr: 0, laeuft: false, nochmal: false,
  laden(vomServer, nr = 0) {
    const n = ergaenzt(vomServer || {}); if (besitzer()) { this.geladen ? this.uebernehmen(n, true) : Echt = S = n; this.geladen = true; this.nr = nr; this.basis = JSON.stringify(Echt); this.fremd = null; return; } Echt = S = n; let h = {}; try { h = designNeu(JSON.parse(localStorage.getItem('vogel-hier')) || {}); } catch { }
    // Hat der Besitzer die Gästeansicht seitdem geändert oder das Umstellen abgeschaltet, gilt seine
    this.thema = S.thema; this.vorgabe = JSON.stringify([...NURHIER.map(k => S[k]), ...NURTAFEL.map(k => S.tafel[k])]); if (S.gast.an && (!S.gast.ansicht || h.von !== this.vorgabe)) return;
    if (S.gast.ansicht !== true) { // nur Hell oder Dunkel und die Sortierung. Was ein Gast früher sonst verstellt hat, bekäme er nicht mehr zurückgestellt
      if (S.gast.ansicht && ['hell', 'dunkel', 'schwarz'].includes(h.thema)) S.thema = h.thema;
      if (S.gast.filter.sort && h.von === this.vorgabe) { for (const k of ['sort', 'gruppe', 'saat']) if (k in h) S[k] = h[k]; if (S.layout === 'frei' && (S.sort !== 'eigen' || S.gruppe)) S.layout = 'mosaik'; } return;
    }
    for (const k of NURHIER) if (k in h) S[k] = k === 'ut' ? { ...S.ut, ...h.ut } : h[k]; for (const k of NURTAFEL) if (h.tafel && k in h.tafel) S.tafel[k] = h.tafel[k];
  },
  merken() { S.zeit = Date.now(); if (Gast.an) S.gast.an = true; if (besitzer()) { clearTimeout(this.uhr); this.uhr = setTimeout(() => this.senden(), 700); return; } try { const h = Object.fromEntries(NURHIER.map(k => [k, S[k]])); h.tafel = Object.fromEntries(NURTAFEL.map(k => [k, S.tafel[k]])); h.von = this.vorgabe; h.design = 2; localStorage.setItem('vogel-hier', JSON.stringify(h)); } catch { } }
};
async function api(weg, o = {}) {
  let r; try { r = await fetch('/api/' + weg, o); } catch { throw new Error('Keine Verbindung.'); } if (r.status === 401) { location.reload(); throw new Error('Bitte neu anmelden.'); }
  if (!r.ok) { const d = await r.json().catch(() => ({})), e = new Error(d.fehler || 'Das hat nicht geklappt.'); e.status = r.status; e.daten = d; throw e; } return (r.headers.get('content-type') || '').includes('json') ? r.json() : r;
}
const jpost = (weg, d, method = 'POST') => api(weg, { method, body: JSON.stringify(d), headers: { 'content-type': 'application/json' } });
let meldeUhr = 0; function melden(t) { let m = $('melde'); if (!m) { m = neu('div'); m.id = 'melde'; m.setAttribute('role', 'status'); document.body.append(m); } m.textContent = t; m.hidden = false; clearTimeout(meldeUhr); meldeUhr = setTimeout(() => { m.hidden = true; }, 5000); }
// Jede Änderung läuft hierüber: rückgängig machbar, gespeichert, neu gezeichnet
function aendern(f, { schritt = true, ruhig = false } = {}) {
  if (schritt) { Verlauf.push(merk()); if (Verlauf.length > 80) Verlauf.shift(); }
  f(S); Speicher.merken(); neuzeichnen(ruhig);
}
function zurueck() { const t = Verlauf.pop(); if (!t) return; Object.assign(S, JSON.parse(t)); Speicher.merken(); neuzeichnen(); }

// ---------- Filter ----------
const wahl = { art: new Set(), kat: new Set(), ort: new Set(), zeit: new Set() }, cm = { von: null, bis: null };
// Welcher Bereich gerade zu sehen ist: '' = alles. Die Tafel zeigt immer genau einen, sonst passt der Maßstab nicht.
let klasse = '', Reich = '';
const klassenDa = () => Object.keys(KLASSEN).filter(k => ARTEN.some(a => a.k === k));
const tafelKlasse = () => { if (klasse && klasse !== 'l') return klasse; const n = {}; for (const a of ARTEN) if (a.foto) n[a.k] = (n[a.k] || 0) + 1; return n.v ? 'v' : Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || klassenDa().find(k => k !== 'l') || 'v'; };
const imReich = a => !Reich || a.k === Reich, artenHier = () => ARTEN.filter(imReich), gruppenHier = () => GRUPPEN.filter(g => ARTEN.some(a => a.gruppe === g && imReich(a)));
// Gehört eine Art oder ein Foto zu einer Kategorie? Das Genauere geht vor: Foto, Art, Gruppe, Lebensraum
const JUNGKAT = { id: '_jung', name: 'Juvenil', g: {}, a: {}, f: {} }, KAT = id => id === JUNGKAT.id ? JUNGKAT : S.kat.find(c => c.id === id), gruppeSchl = a => a.k + ':' + a.gruppe, katVor = (c, a) => c.g[gruppeSchl(a)] ?? ((a.raum || '').includes(c.id) ? 1 : 0), katArt = (c, a) => c.a[a.id] ?? katVor(c, a), inKat = (c, f) => c === JUNGKAT ? !!f.jung : !!(c.f[f.id] ?? katArt(c, ART[f.art]));
const wert = { art: f => f.art, ort: f => f.ort, zeit: zeitvon, kat: f => (S.kat.find(c => wahl.kat.has(c.id) && inKat(c, f)) || S.kat.find(c => inKat(c, f)))?.id || '' }, FNAME = { art: 'Art', kat: 'Kategorie', cm: 'Größe', ort: 'Ort', zeit: 'Zeit' };
const ftext = { art: v => ART[v].name, kat: v => KAT(v)?.name || 'Ohne Kategorie', ort: v => v || 'Ohne Ort', zeit: v => v ? (v.split('-')[2] ? +v.split('-')[2] + '. ' : '') + zeittext(v) : 'Ohne Datum' };
const inGruppe = g => ARTEN.filter(a => a.gruppe === g && imReich(a));
const cmAn = () => cm.von != null || cm.bis != null, cmPasst = a => !cmAn() || !!a.laenge && (cm.von == null || mitte(a) >= cm.von) && (cm.bis == null || mitte(a) <= cm.bis);
const bereich = (a, b) => { if (a == null) return 'Bis ' + masszahl(b); if (b == null) return 'Ab ' + masszahl(a); const x = masszahl(a), y = masszahl(b); return (x.split(' ')[1] === y.split(' ')[1] ? x.split(' ')[0] : x) + ' bis ' + y; }, cmText = () => bereich(cm.von, cm.bis);
const passt = (f, ohne) => imReich(ART[f.art]) && (ohne === 'cm' || cmPasst(ART[f.art])) && Object.keys(wahl).every(k => k === ohne || !wahl[k].size || (k === 'kat' ? [...S.kat, JUNGKAT].some(c => wahl.kat.has(c.id) && inKat(c, f)) : wahl[k].has(wert[k](f)) || k === 'zeit' && wahl.zeit.has(tagvon(f))));
const sichtbar = f => !S.weg.includes(f.id) && (!Gast.an || !Echt.weg.includes(f.id));
const anzahl = (k, v) => FOTOS.filter(f => sichtbar(f) && passt(f, k) && (k === 'kat' ? inKat(KAT(v), f) : wert[k](f) === v)).length;
const leeren = () => { Object.values(wahl).forEach(s => s.clear()); cm.von = cm.bis = null; };
const gefiltert = () => cmAn() || Object.values(wahl).some(s => s.size);
// Ist eine ganze Gruppe gewählt, steht oben „Meisen“ statt der einzelnen Arten
function wahltext(k) {
  if (k === 'cm') return cmText(); let l = [...wahl[k]].map(ftext[k]);
  if (k === 'art') { const g = gruppenHier().filter(g => inGruppe(g).length > 1 && inGruppe(g).every(a => wahl.art.has(a.id))); l = [...g, ...[...wahl.art].filter(id => !g.includes(ART[id].gruppe)).map(ftext.art)]; }
  return l[0] + (l.length > 1 ? ' + ' + (l.length - 1) : '');
}
const auswahlname = () => JSON.stringify([...['art', 'ort', 'zeit'].map(k => [...wahl[k]].sort()), cm.von, cm.bis, ...(Reich && Reich !== 'v' ? [Reich] : []), ...(wahl.kat.size ? [{ kat: [...wahl.kat].sort() }] : [])]);
