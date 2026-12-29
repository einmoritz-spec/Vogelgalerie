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
  const k = neu('button', '', a.name); k.type = 'button'; k.setAttribute('aria-label', 'Alle Fotos: ' + a.name); k.onclick = () => artAuf(a.id); n.append(k); return n;
}
// Der Schritt des Fotos im Verlauf wird zu dem der Artseite. Ein Schritt zurück würde die Seite nachträglich verschieben
function artAuf(id) { zuklappen(); if (history.state?.schau) history.replaceState(null, '', '#art-' + id); if (seite !== 'art') Artseite.von = { seite, y: scrollY }; Artseite.id = id; geh('art'); }
// Alle Arten mit Fotos in fester Folge: erst nach Bereich, darin nach Name. Weiterblättern ersetzt die Adresse, „Zurück“ führt also immer dahin, wo man herkam
const artFolge = () => { const da = new Set(FOTOS.filter(sichtbar).map(f => f.art)); return ARTEN.filter(a => da.has(a.id) && !a.ohne).sort((a, b) => KRANG[a.k] - KRANG[b.k] || nachName(a.name, b.name)); };
const artNeben = d => { const l = artFolge(), i = l.findIndex(a => a.id === Artseite.id); return i < 0 ? null : l[i + d]; };
function artWeiter(id) { const wo = document.activeElement?.dataset?.nb; history.replaceState(null, '', '#art-' + id); geh('art', false); if (wo) $('artseite').querySelector(`.artnav [data-nb="${wo}"]:not(:disabled)`)?.focus({ preventScroll: true }); }
function artKnopf(d) {
  const a = artNeben(d), b = neu('button', 'artnb'); b.type = 'button'; b.dataset.nb = d; b.hidden = b.disabled = !a; if (a) { const t = (d > 0 ? 'Nächste' : 'Vorherige') + ' Art: ' + a.name; b.title = t; b.setAttribute('aria-label', t); b.onclick = () => artWeiter(a.id); }
  b.append(neu('small', '', d > 0 ? 'Nächste Art' : 'Vorherige Art'), neu('b', '', a?.name || '')); return b;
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
  // Ein Foto groß neben oder über den Angaben, am liebsten ein Querformat, die übrigen darunter in Reihen
  const hochkant = innerHeight > innerWidth, f0 = fs.find(f => quer(f) !== hochkant) || fs[0], gross = hochkant || quer(f0), rest = fs.filter(f => f !== f0), kopf = neu('div', 'artkopf'), titel = neu('div', 'arttitel'), G = neu('button', 'artgross'), nav = neu('nav', 'artnav'), W = neu('div', 'artwand'), jetzt = [a.name, istJung(f0) && 'Juvenil', f0.ort, aufnahme(f0)].filter(Boolean).join(', ');
  G.type = 'button'; kopf.style.setProperty('--v', f0.w / f0.h); G.setAttribute('aria-label', jetzt); G.append(albumBildchen(f0, gross ? kinoBreit(f0) : '62vw')); G.onclick = () => zeigen(f0.id);
  titel.append(neu('h1', '', a.name), ...(a.lat ? [neu('p', '', a.lat)] : []), ...(gross ? [] : [artAngaben(a, fs)])); if (gross) { const k = neu('div', 'kinobild'); kopf.classList.add('gross'); titel.classList.add('kinotext'); k.append(G, titel); kopf.append(k, artAngaben(a, fs)); } else kopf.append(G, titel); nav.setAttribute('aria-label', 'Weitere Arten'); nav.append(artKnopf(-1), artKnopf(1)); nav.hidden = !artNeben(-1) && !artNeben(1); A.replaceChildren(kopf, W, nav); W.hidden = !rest.length; if (W.hidden) return;
  // Ganze Bilder in gleich hohen Reihen
  const B = W.clientWidth, r = rahmen(B), g = r.mob ? 10 : 20, enge = B < 1100 || rest.some(f => f.h > f.w), ut = enge ? 48 : 30, L = ganz(rest, B, { ...r, g, ut, C: Math.min(r.C, rest.length + (r.mob ? 0 : 1)) }); W.classList.toggle('enge', enge); W.style.height = L.hoehe + 'px';
  W.append(...L.out.map(({ f, x, y, w, h }) => {
    const k = neu('div', 'artk'), b = neu('button', 'bild'), i = neu('img'), u = neu('div', 'ut'), zeit = w < 110 && f.jahr ? zeittext(zeitvon(f)) : aufnahme(f); k.style.cssText = `left:${x}px;top:${y}px;width:${w}px`; b.type = 'button'; b.style.height = h - ut + 'px'; b.setAttribute('aria-label', [a.name, f.ort, zeit].filter(Boolean).join(', ')); b.onclick = () => zeigen(f.id);
    i.alt = ''; i.loading = 'lazy'; i.draggable = false; i.sizes = Math.ceil(w) + 'px'; i.srcset = bildSatz(f); b.append(i); u.append(neu('span', 'ut1', [istJung(f) && 'Juvenil', f.ort || zeit].filter(Boolean).join(', '))); if (f.ort && zeit) u.append(neu('span', 'ut2', zeit)); k.append(b, u); return k;
  }));
}
