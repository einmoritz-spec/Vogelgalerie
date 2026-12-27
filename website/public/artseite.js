// Seite je Art: ein Tipp auf den Namen in der Großansicht zeigt alle Fotos dieser Art, dazu Größe, Orte und Zeiten.
// Alles kommt aus FOTOS. Wer nur eine Auswahl sehen darf, bekommt also auch hier nur diese und keine Zahl darüber hinaus.
const Artseite = { id: '', von: null };
const artFotos = id => FOTOS.filter(f => f.art === id && sichtbar(f)).sort((a, b) => datumVon(b).localeCompare(datumVon(a)));
const artHat = id => !!ART[id] && !ART[id].ohne && artFotos(id).length > 0;
const artAusHash = () => { const id = seitenHash().match(/^#art-([a-z0-9_]+)$/)?.[1]; return id && artHat(id) ? id : ''; };
const aufnahme = f => f.jahr ? (f.tag ? f.tag + '. ' : '') + zeittext(zeitvon(f)) : '';

// Der Name in der Großansicht. Auf der Seite der Art selbst führt er nirgends hin
function artName(a) {
  const n = neu('b'); if (!artHat(a.id) || seite === 'art' && Artseite.id === a.id) { n.textContent = a.name; return n; }
  const k = neu('button', '', a.name); k.type = 'button'; k.insertAdjacentHTML('beforeend', I.rechts); k.setAttribute('aria-label', 'Alle Fotos: ' + a.name); k.onclick = () => artAuf(a.id); n.append(k); return n;
}
// Der Schritt des Fotos im Verlauf wird zu dem der Artseite. Ein Schritt zurück würde die Seite nachträglich verschieben
function artAuf(id) { zuklappen(); if (history.state?.schau) history.replaceState(null, '', '#art-' + id); if (seite !== 'art') Artseite.von = { seite, y: scrollY }; Artseite.id = id; geh('art'); }
// Alle Arten mit Fotos in fester Folge: erst nach Bereich, darin nach Name. Weiterblättern ersetzt die Adresse, „Zurück“ führt also immer dahin, wo man herkam
const artFolge = () => { const da = new Set(FOTOS.filter(sichtbar).map(f => f.art)); return ARTEN.filter(a => da.has(a.id) && !a.ohne).sort((a, b) => KRANG[a.k] - KRANG[b.k] || nachName(a.name, b.name)); };
const artNeben = d => { const l = artFolge(), i = l.findIndex(a => a.id === Artseite.id); return i < 0 ? null : l[i + d]; };
function artWeiter(id) { const wo = document.activeElement?.dataset?.nb; history.replaceState(null, '', '#art-' + id); geh('art', false); if (wo) $('artseite').querySelector(`.artkurz [data-nb="${wo}"]:not(:disabled)`)?.focus({ preventScroll: true }); }
function artKnopf(d, kurz) {
  const a = artNeben(d), b = neu('button', kurz ? 'sym' : 'artnb'); b.type = 'button'; b.dataset.nb = d; b.innerHTML = d > 0 ? I.rechts : I.links; b.disabled = !a; if (a) { const t = (d > 0 ? 'Nächste' : 'Vorherige') + ' Art: ' + a.name; b.title = t; b.setAttribute('aria-label', t); b.onclick = () => artWeiter(a.id); }
  if (!kurz) { b.hidden = !a; const t = neu('span'); t.append(neu('small', '', d > 0 ? 'Nächste Art' : 'Vorherige Art'), neu('b', '', a?.name || '')); d > 0 ? b.prepend(t) : b.append(t); } return b;
}
// Zurück führt an die Stelle, von der man kam
const artZurueck = () => Artseite.von ? history.back() : geh('bilder');
function artStelle(s, neuGewaehlt) { const v = Artseite.von; if (s === 'art' || !v) return; Artseite.von = null; if (v.seite === s && !neuGewaehlt) scrollTo(0, v.y); }

function artAngaben(a, fs) {
  const l = neu('dl'), dazu = (name, ...inhalt) => { const d = neu('div'), w = neu('dd'); w.append(...inhalt); d.append(neu('dt', '', name), w); l.append(d); }, jahre = [...new Set(fs.map(f => f.jahr).filter(Boolean))].sort((x, y) => x - y), monate = new Set(fs.filter(f => f.jahr && f.monat).map(f => f.monat));
  if (a.laenge) dazu(MASSE[massVon(a)], laenge(a).replace(MASSKURZ[massVon(a)] || '', ''));
  dazu(fs.length === 1 ? 'Foto' : 'Fotos', String(fs.length));
  if (jahre.length) dazu(jahre.length === 1 ? 'Jahr' : 'Jahre', jahre.length === 1 ? String(jahre[0]) : jahre.length === 2 ? jahre.join(' und ') : jahre[0] + ' bis ' + jahre.at(-1));
  const orte = [...fs.reduce((m, f) => f.ort ? m.set(f.ort, (m.get(f.ort) || 0) + 1) : m, new Map())].sort((x, y) => y[1] - x[1] || nachName(x[0], y[0]));
  if (orte.length) dazu(orte.length === 1 ? 'Ort' : 'Orte', ...orte.map(([o, n]) => { const s = neu('span', 'artort', o); if (orte.length > 1) s.append(neu('small', '', n)); return s; }));
  if (monate.size) { const m = neu('span', 'artmonate'); m.setAttribute('role', 'img'); m.setAttribute('aria-label', [...monate].sort((x, y) => x - y).map(i => MONATE[i]).join(', ')); for (let i = 1; i < 13; i++) { const x = neu('i', monate.has(i) ? 'an' : '', MONATE[i][0]); x.title = MONATE[i]; m.append(x); } dazu('Monate', m); }
  return l;
}
function artSeite() {
  const A = $('artseite'), a = ART[Artseite.id], fs = liste; if (!a || !fs.length) return geh('bilder');
  const z = neu('button', 'artzurueck'), kopf = neu('div', 'artkopf'), titel = neu('div'), oben = neu('div', 'artoben'), kurz = neu('div', 'artkurz'), nav = neu('nav', 'artnav'), W = neu('div', 'artwand'); z.type = 'button'; z.innerHTML = I.links; z.append(neu('span', '', 'Zurück')); z.onclick = artZurueck;
  titel.append(neu('h1', '', a.name), ...(a.lat ? [neu('p', '', a.lat)] : [])); kopf.append(titel, artAngaben(a, fs)); kurz.append(artKnopf(-1, true), artKnopf(1, true)); oben.append(z, kurz); nav.setAttribute('aria-label', 'Weitere Arten'); nav.append(artKnopf(-1), artKnopf(1)); kurz.hidden = nav.hidden = !artNeben(-1) && !artNeben(1); A.replaceChildren(oben, kopf, W, nav);
  // Ganze Bilder in gleich hohen Reihen, ein einzelnes wird nicht aufgeblasen
  const B = W.clientWidth, r = rahmen(B), g = r.mob ? 10 : 16, enge = B < 1100 || fs.some(f => f.h > f.w), ut = enge ? 48 : 30, f0 = fs[0], h0 = Math.min(B * f0.h / f0.w, innerHeight * .74), L = fs.length === 1 ? { out: [{ f: f0, x: 0, y: 0, w: h0 * f0.w / f0.h, h: h0 + ut }], hoehe: h0 + ut } : ganz(fs, B, { ...r, g, ut, C: Math.min(r.C, fs.length + (r.mob ? 0 : 1)) }); W.classList.toggle('enge', enge); W.style.height = L.hoehe + 'px';
  W.append(...L.out.map(({ f, x, y, w, h }) => {
    const k = neu('div', 'artk'), b = neu('button', 'bild'), i = neu('img'), u = neu('div', 'ut'), zeit = w < 110 && f.jahr ? zeittext(zeitvon(f)) : aufnahme(f); k.style.cssText = `left:${x}px;top:${y}px;width:${w}px`; b.type = 'button'; b.style.height = h - ut + 'px'; b.setAttribute('aria-label', [a.name, f.ort, zeit].filter(Boolean).join(', ')); b.onclick = () => zeigen(f.id);
    i.alt = ''; i.loading = 'lazy'; i.draggable = false; i.sizes = Math.ceil(w) + 'px'; i.srcset = bildSatz(f); b.append(i); u.append(neu('span', 'ut1', [istJung(f) && 'Juvenil', f.ort || zeit].filter(Boolean).join(', '))); if (f.ort && zeit) u.append(neu('span', 'ut2', zeit)); k.append(b, u); return k;
  }));
}
