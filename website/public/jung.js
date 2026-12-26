// Jungtiere: „jung“ am Foto heißt juvenil. Gemessen wird dann mit der Größe von Jungtieren, die Art selbst bleibt unverändert.
// daten/jung.json (verzeichnis/jung.py): Anteile an der Größe der Art, [beim Schlüpfen oder bei der Geburt, Vorschlag für ein Foto].
// Was dort fehlt, etwa Raupen und Larven, steht nach dem Nachschlagen in Zentimetern bei der Art: jlaenge, jquelle, jseite; jvonhand = selbst eingetragen.
let JUNGANTEIL = {}, jungHolt = null; const jungFund = new Map(), jungLaeuft = new Map();
const kannJung = a => !!a && !a.ohne && !'pzl'.includes(a.k), istJung = f => !!f.jung && kannJung(ALLEID[f.art]);
const jungLaden = () => jungHolt ||= fetch('daten/jung.json').then(r => { if (!r.ok) throw new Error('Die Größen der Jungtiere laden nicht.'); return r.json(); }).then(d => { JUNGANTEIL = d; }).catch(e => { jungHolt = null; console.warn(e.message); });
// Raupen und Larven haben eigene Größen, junge Wirbeltiere wachsen bis zur Größe der Art
const jungWaechst = a => 'vsr'.includes(a.k), jungZahl = v => v >= 10 ? Math.round(v) : +v.toPrecision(2);
// Die Art, wie sie für ein Jungtier gilt: eigene Spanne, Vorschlag „typ“, keine Maße für Flügel oder Schnabel
function jungArt(a) {
  const { teile, laenge: gross, nurbis, quelle, seite, ...r } = a, j = { ...r, name: a.name + ', juvenil', jung: 1, mass: a.k === 's' ? 'r' : 'k' }, e = a.jlaenge ? a : jungFund.get(a.id), q = JUNGANTEIL[a.id], m = mitte(a);
  if (e?.jlaenge) { const [x, y] = e.jlaenge; if (jungWaechst(a) && !e.jvonhand) return m > y ? { ...j, laenge: [x, gross[1]], typ: jungZahl(Math.sqrt(y * m)) } : j; return { ...j, laenge: [x, y], typ: jungZahl(e.jvonhand ? Math.sqrt(x * y) : (x + y) / 2), ...(x === y ? { nurbis: 1 } : {}) }; }
  return q && m ? { ...j, laenge: [jungZahl(m * q[0]), gross[1]], typ: jungZahl(m * q[1]) } : j;
}
const artFuer = f => { const a = ALLEID[f.art]; return istJung(f) ? jungArt(a) : a; };
// Für die Tafel: die Größe, die für dieses eine Tier eingestellt ist
function jungTafel(f) { const a = jungArt(ALLEID[f.art]), k = f.mess?.teil === 'koerper' && f.mess.k; delete a.nurbis; if (k) { const v = k >= 20 ? Math.round(k) : k; a.laenge = [v, v]; } else delete a.laenge; return a; }
const jungText = a => { const j = jungArt(a); return j.laenge ? 'Juvenil ' + laenge(j) : a.jgesucht || jungFund.has(a.id) || !a.lat ? 'Juvenil, Größe unbekannt' : 'Größe wird nachgeschlagen'; };
// Größe im Wikipedia-Artikel nachschlagen, wenn nichts hinterlegt ist. Gespeichert wird sie erst mit dem Foto
async function jungSuchen(id) {
  await jungLaden(); const a = ALLEID[id]; if (!kannJung(a) || a.jlaenge || a.jgesucht || JUNGANTEIL[id] || !a.lat || jungFund.has(id)) return;
  if (!jungLaeuft.has(id)) jungLaeuft.set(id, api('groesse?' + new URLSearchParams({ lat: a.lat, name: a.name, k: a.k, gruppe: a.gruppe, jung: 1 })).then(r => { jungFund.set(id, { jgesucht: 1, ...(r.laenge ? { jlaenge: r.laenge, jquelle: r.satz, jseite: r.seite } : {}) }); }, e => console.error('Größe', e)).finally(() => jungLaeuft.delete(id))); await jungLaeuft.get(id);
}
async function jungBereit(id) { await jungSuchen(id); const a = ALLEID[id], d = jungFund.get(id); if (d && kannJung(a) && !a.jgesucht && !a.jlaenge) { await artSichern({ ...a, ...d }); jungFund.delete(id); } }
// Feld „Alter“ beim Hochladen und unter „Angaben“. an = null: bei mehreren Bildern verschieden
function jungFeld(an, setz) {
  const d = neu('div', 'fe jfeld'), c = neu('div', 'chips'), b = neu('button', 'chip', 'Juvenil'); b.type = 'button'; const mal = () => { b.classList.toggle('an', !!an); b.setAttribute('aria-pressed', an == null ? 'mixed' : !!an); }; b.onclick = () => { an = !an; mal(); setz(an); };
  c.append(b); d.append(neu('span', '', 'Alter'), c); d.fuer = a => { d.hidden = !!a && !kannJung(a); }; mal(); return d;
}
// Foto x bekommt eine andere Art oder ein anderes Alter als alt: passende Messlinie. Liegt sie schon am ganzen Körper, bleibt das Foto im Größenvergleich
function neuMessen(x, alt) {
  if (!kannJung(ALLEID[x.art])) delete x.jung; const a = artFuer(x); if (a.ohne) { if (x.art !== alt.art) x.ok = 0; return x; } if (!x.t || x.art === alt.art && !!x.jung === !!alt.jung) return x;
  const bleibt = x.art === alt.art && alt.ok && alt.mess?.teil === 'koerper' && a.laenge, fein = alt.mess?.fein || 0; Object.assign(x, messFuer(x, a)); if (bleibt) { x.ok = 1; x.mess.fein = fein; } return x;
}
