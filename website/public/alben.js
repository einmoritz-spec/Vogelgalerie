// Alben: Bilder einer Reise mit Titel, Titelbild und kurzem Text. Auf der Startseite steht eine Reihe Karten, #alben zeigt alle, #album-<id> eines.
// Gespeichert im Stand unter alben = [{ id, titel, text, bild (Titelbild, leer = von selbst), fotos: [Kennungen], privat }]. Anlegen und ändern kann nur der Besitzer.
// Gäste bekommen vom Server nur Alben ohne „privat“ und darin nur Fotos, die sie sehen dürfen (gastAlben in src/auswahl.js). Über einen Link für eine Auswahl gibt es keine Alben.
// Gelöschte Fotos bleiben in fotos stehen: aus dem Papierkorb zurückgeholt, sind sie wieder im Album.
const Album = { id: '', von: null, schl: '' };
const albumVon = id => Echt.alben.find(a => a.id === id);
const albumFotos = a => { const r = new Map(Echt.reihe.map((id, i) => [id, i])), d = f => datumVon(f) || '9'; return a ? [...new Set(a.fotos)].map(i => FOTO[i]).filter(f => f && sichtbar(f)).sort((x, y) => d(x).localeCompare(d(y)) || r.get(x.id) - r.get(y.id)) : []; };
const albumBild = (a, fs) => fs.find(f => f.id === a.bild) || fs.find(quer) || fs[0];
const albumDa = a => !!a && (!alsGast() || !a.privat && albumFotos(a).length > 0);
// Die neueste Reise zuerst, ein noch leeres Album ganz vorn
const albenDa = () => Echt.alben.filter(albumDa).map(a => ({ a, fs: albumFotos(a) })).map(x => ({ ...x, z: x.fs.length ? x.fs.map(datumVon).sort().at(-1) : '~' })).sort((x, y) => x.z < y.z ? 1 : x.z > y.z ? -1 : 0);
const albumAusHash = () => { const id = seitenHash().match(/^#album-([a-z0-9]+)$/)?.[1]; return id && albumDa(albumVon(id)) ? id : ''; };
const albenAusHash = () => !!albumAusHash() || seitenHash() === '#alben' && (!alsGast() || albenDa().length > 0);
const albumName = a => a.titel.trim() || albumVorschlag(albumFotos(a)) || 'Ohne Titel';

// „12. bis 19. September 2025“, ohne genaue Tage „September 2025“ oder „August bis September 2025“
function albumZeit(fs, tage = true) {
  const l = fs.filter(f => f.jahr).sort((a, b) => datumVon(a).localeCompare(datumVon(b))); if (!l.length) return ''; const a = l[0], b = l.at(-1), genau = tage && l.every(f => f.tag && f.monat);
  if (!l.every(f => f.monat)) return a.jahr === b.jahr ? String(a.jahr) : `${a.jahr} bis ${b.jahr}`;
  const t = f => genau ? f.tag + '. ' : '', m = f => t(f) + MONATE[f.monat]; if (a.jahr !== b.jahr) return `${m(a)} ${a.jahr} bis ${m(b)} ${b.jahr}`; if (a.monat !== b.monat) return `${m(a)} bis ${m(b)} ${b.jahr}`;
  return genau && a.tag !== b.tag ? `${a.tag}. bis ${m(b)} ${b.jahr}` : `${m(a)} ${a.jahr}`;
}
// Titel aus dem häufigsten Ort und der Zeit
function albumVorschlag(fs) { const n = new Map(); for (const f of fs) if (f.ort) n.set(f.ort, (n.get(f.ort) || 0) + 1); return [[...n].sort((a, b) => b[1] - a[1])[0]?.[0], albumZeit(fs, false)].filter(Boolean).join(', '); }

// ---------- Ansehen ----------
function albumBildchen(f, breit) { const i = neu('img'), [x, y] = f.bx ? [f.bx[0] / f.w, f.bx[1] / f.h] : [.5, quer(f) ? .5 : .35]; i.alt = ''; i.loading = 'lazy'; i.draggable = false; i.sizes = breit; i.srcset = bildSatz(f); i.style.objectPosition = `${klemm(x, 0, 1) * 100}% ${klemm(y, 0, 1) * 100}%`; return i; }
function albumKarte({ a, fs }, breit) {
  const k = neu('button', 'albkarte'), b = neu('span', 'albbild'), t = neu('span', 'albname', albumName(a)); k.type = 'button'; k.dataset.id = a.id; if (fs.length) b.append(albumBildchen(albumBild(a, fs), breit));
  k.append(b, t, neu('small', '', bilderText(fs.length) + (a.privat && !alsGast() ? ', nur für dich' : ''))); k.onclick = () => albumAuf(a.id); return k;
}
const albSchluessel = l => JSON.stringify([alsGast(), l.map(({ a, fs }) => [a.id, albumName(a), a.privat, fs.length, fs.length && [albumBild(a, fs)].map(f => [f.id, f.k, f.bx])])]);
function albenReihe() {
  const R = $('albreihe'), l = startseite() && !bearbeiten ? albenDa() : []; R.hidden = !l.length; if (R.hidden) { R.replaceChildren(); Album.schl = ''; return; }
  const schl = albSchluessel(l); if (schl === Album.schl) return; Album.schl = schl; const t = neu('button', 'alballe', 'Alben'), b = neu('div', 'albband'); t.type = 'button'; t.insertAdjacentHTML('beforeend', I.rechts); t.onclick = () => albumAuf(''); b.append(...l.map(x => albumKarte(x, '(max-width:900px) 44vw, 260px'))); R.replaceChildren(t, b);
}
function albumAuf(id) { if (seite !== 'alben') Album.von = { seite, y: scrollY, id: '' }; else if (id && !Album.id) Album.von = { seite, y: scrollY, davor: Album.von }; Album.id = id; geh('alben'); }
function albumZurueck() { if (Album.von) return history.back(); if (Album.id) { Album.id = ''; geh('alben'); } else geh('bilder'); }
// Zurück führt an die Stelle, von der man kam
function albumStelle(s, neuGewaehlt) { const v = Album.von; if (!v || s === 'alben' && Album.id) return; if (s === 'alben' && v.seite !== 'alben') return; Album.von = s === 'alben' ? v.davor || null : null; if (v.seite === s && !neuGewaehlt) scrollTo(0, v.y); }

function albenSeite() {
  const A = $('albseite'), z = neu('button', 'albzurueck'), tk = (bild, name, tu) => { const b = neu('button', 'tk'); b.type = 'button'; b.innerHTML = bild; b.append(neu('span', '', name)); b.onclick = tu; return b; }, oben = neu('div', 'alboben'); z.type = 'button'; z.innerHTML = I.links; z.append(neu('span', '', 'Zurück')); z.onclick = albumZurueck; oben.append(z);
  if (Album.id && !albumDa(albumVon(Album.id))) { Album.id = ''; Album.von = null; history.replaceState(null, '', '#alben'); } const a = albumVon(Album.id);
  if (!a) {
    const l = albenDa(), g = neu('div', 'albgitter'); if (!l.length && alsGast()) return geh('bilder'); if (!alsGast()) oben.append(tk(I.plus, 'Neues Album', () => albumFenster()));
    g.append(...l.map(x => albumKarte(x, '(max-width:700px) 92vw, 32vw'))); return A.replaceChildren(oben, neu('h1', '', 'Alben'), l.length ? g : neu('p', 'albleer', 'Noch keine Alben.'));
  }
  const fs = liste, kopf = neu('div', 'albkopf'), W = neu('div', 'albwand'), text = a.text.trim(), t = albumName(a), zeit = albumZeit(fs); if (!alsGast()) oben.append(tk(I.stift, 'Bearbeiten', () => albumFenster(a.id)));
  if (fs.length) { const f = albumBild(a, fs), b = neu('button', 'albtitelbild'); b.type = 'button'; b.setAttribute('aria-label', 'Titelbild öffnen'); b.append(albumBildchen(f, '100vw')); b.onclick = () => zeigen(f.id); kopf.append(b); }
  kopf.append(neu('h1', '', t), neu('p', 'albwann', [!t.includes(zeit) && zeit, bilderText(fs.length), a.privat && !alsGast() && 'nur für dich'].filter(Boolean).join(', ')), ...(text ? [neu('p', 'albtext', text)] : [])); A.replaceChildren(oben, kopf, W); if (!fs.length) return;
  // Ganze Bilder in gleich hohen Reihen, der Reise nach geordnet
  const B = W.clientWidth, r = rahmen(B), g = r.mob ? 10 : 16, orte = new Set(fs.map(f => f.ort)).size > 1, ut = 30, L = ganz(fs, B, { ...r, g, ut, C: Math.min(r.C, fs.length + (r.mob ? 0 : 1)) }); W.style.height = L.hoehe + 'px';
  W.append(...L.out.map(({ f, x, y, w, h }) => {
    const k = neu('div', 'albk'), b = neu('button', 'bild'), u = neu('div', 'ut'), i = neu('img'), q = artFuer(f), name = q.ohne && f.ort ? f.ort : q.name; k.style.cssText = `left:${x}px;top:${y}px;width:${w}px`; k.dataset.id = f.id; b.type = 'button'; b.style.height = h - ut + 'px'; b.setAttribute('aria-label', [q.name, f.ort, aufnahme(f)].filter(Boolean).join(', ')); b.onclick = () => zeigen(f.id);
    i.alt = ''; i.loading = 'lazy'; i.draggable = false; i.sizes = Math.ceil(w) + 'px'; i.srcset = bildSatz(f); b.append(i); u.append(neu('span', 'ut1', name)); if (orte && f.ort && f.ort !== name && w > 230) u.append(neu('span', 'ut2', f.ort)); k.append(b, u); return k;
  }));
}

// ---------- Anlegen und bearbeiten ----------
// Alles wird sofort gespeichert. Ein neues Album entsteht mit dem ersten Bild oder Buchstaben, vorher bleibt nichts zurück
function albumFenster(id = '') {
  if (!besitzer() || alsGast()) return; schliess(); $('albfenster')?.remove(); const start = { id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), titel: '', text: '', bild: '', fotos: [], privat: false }, neues = !id; let da = !neues, nach = 'zeit', such = '', nurDrin = false, zu = new Set(), gruppen = [], letzt = null, zug = null, klickAus = 0;
  const jetzt = () => da ? albumVon(id) : start, D = neu('dialog'), knopf = (k, t, tu) => { const b = neu('button', k, t); b.type = 'button'; b.onclick = tu; return b; };
  const aendere = f => { const a = jetzt(); if (!a) return D.close(); /* am anderen Gerät gelöscht */ f(a); if (!da) { id = a.id; Echt.alben.push(a); da = true; } Speicher.merken(); };
  D.id = 'albfenster'; D.tabIndex = -1; D.setAttribute('autofocus', ''); D.setAttribute('aria-label', neues ? 'Neues Album' : 'Album bearbeiten');
  const kopf = neu('header'), x = knopf('sym', null, () => D.close()), mitte = neu('div', 'albmitte'), links = neu('div', 'albfelder'), rechts = neu('div', 'albwahl'), werk = neu('div', 'albwerk'), g = neu('div', 'hgit'), fuss = neu('footer'), zahl = neu('span', 'albzahl'), s = neu('input'), cover = neu('div', 'albcover'), sicht = neu('div'); x.innerHTML = I.kreuz; x.title = 'Schließen'; x.setAttribute('aria-label', 'Schließen'); kopf.append(neu('h2', '', neues ? 'Neues Album' : 'Album bearbeiten'), x);
  const [tl, ti] = zeileFeld('Titel', 'text', jetzt().titel), xl = neu('label', 'fe'), xt = neu('textarea'); ti.maxLength = 80; ti.oninput = () => aendere(a => { a.titel = ti.value; }); xt.rows = 4; xt.maxLength = 1200; xt.value = jetzt().text; xt.oninput = () => aendere(a => { a.text = xt.value; }); xl.append(neu('span', '', 'Text'), xt);
  const sichtMalen = () => sicht.replaceChildren(schalter('Gäste sehen das Album', !jetzt().privat, () => { aendere(a => { a.privat = !a.privat; }); sichtMalen(); }));
  const coverMalen = () => { const a = jetzt(), fs = albumFotos(a), b = fs.length && albumBild(a, fs), alt = cover.querySelector('.streif')?.scrollLeft || 0; cover.hidden = !fs.length; cover.replaceChildren(...(fs.length ? [neu('span', '', 'Titelbild'), streifen('', fs.map(f => ({ bild: bildK(f), name: ART[f.art].name, an: f === b, tu: () => { aendere(a => { a.bild = f.id; }); coverMalen(); } })))] : [])); const st = cover.querySelector('.streif'); if (st) st.scrollLeft = alt; ti.placeholder = albumVorschlag(fs) || 'Texel, September 2025'; };
  const drin = i => jetzt().fotos.includes(i), setz = (ids, an) => aendere(a => { const m = new Set(ids); a.fotos = a.fotos.filter(i => !m.has(i)); if (an) a.fotos.push(...m); if (a.bild && !a.fotos.includes(a.bild)) a.bild = ''; });
  const karten = () => [...g.querySelectorAll('.hk')];
  const stand = () => { const a = jetzt(); if (!a) return D.close(); const m = new Set(a.fotos); for (const k of karten()) { const an = m.has(k.bild); k.classList.toggle('an', an); k.setAttribute('aria-pressed', an); } for (const b of g.querySelectorAll('.hgr')) { const n = b.gruppe.l.filter(f => m.has(f.id)).length; b.setAttribute('aria-pressed', !n ? 'false' : n === b.gruppe.l.length ? 'true' : 'mixed'); } zahl.textContent = bilderText(albumFotos(a).length); coverMalen(); };
  const karte = f => { const b = knopf('hk bereit', null, e => { const l = karten(), i = l.indexOf(b), j = l.indexOf(letzt); if (e.shiftKey && j >= 0) setz(l.slice(Math.min(i, j), Math.max(i, j) + 1).map(k => k.bild), true); else setz([f.id], !drin(f.id)); letzt = b; stand(); }), i = neu('img'), h = neu('i'), t = neu('span', 'ht'), name = artFuer(f).name; b.bild = f.id; i.alt = ''; i.loading = 'lazy'; i.draggable = false; i.src = bildK(f); h.innerHTML = I.haken; t.append(...(nach === 'ort' ? [name, aufnahme(f)] : [name, f.ort]).filter(Boolean).map(z => neu('span', '', z))); b.setAttribute('aria-label', [name, f.ort, aufnahme(f)].filter(Boolean).join(', ')); b.append(i, h, t); return b; };
  const gruppe = y => { const z = neu('div', 'albgr'), auf = !zu.has(y.k), p = knopf('pfeil', null, () => { auf ? zu.add(y.k) : zu.delete(y.k); malen(); }), b = knopf('hgr', null, () => { setz(y.l.map(f => f.id), !y.l.every(f => drin(f.id))); stand(); }), h = neu('i'); h.innerHTML = I.haken; b.append(h, neu('b', '', y.name), neu('span', '', y.l.length)); b.gruppe = y; p.innerHTML = I.rechts; p.setAttribute('aria-expanded', auf); p.setAttribute('aria-label', y.name + (auf ? ' zuklappen' : ' aufklappen')); z.append(b, p); return [z, ...(auf ? y.l.map(karte) : [])]; };
  const malen = () => {
    const q = such.trim().toLowerCase(), m = new Map(); for (const f of FOTOS.filter(f => { const a = ART[f.art]; return sichtbar(f) && (!nurDrin || drin(f.id)) && (!q || [a.name, a.lat, a.gruppe, f.ort, aufnahme(f)].join(' ').toLowerCase().includes(q)); }).sort((a, b) => datumVon(b).localeCompare(datumVon(a)))) { const k = wert[nach](f); m.has(k) || m.set(k, { k, name: ftext[nach](k), l: [] }); m.get(k).l.push(f); }
    gruppen = [...m.values()].sort((a, b) => !a.k - !b.k || (nach === 'zeit' ? b.k.localeCompare(a.k) : nachName(a.name, b.name))); const r = wahlreihe([['zeit', 'Zeit'], ['ort', 'Ort']], nach, k => { nach = k; zu.clear(); malen(); }), c = knopf('chip' + (nurDrin ? ' an' : ''), 'Nur gewählte', () => { nurDrin = !nurDrin; malen(); }); r.setAttribute('role', 'group'); r.setAttribute('aria-label', 'Gruppieren'); c.setAttribute('aria-pressed', nurDrin);
    if (!s.isConnected) werk.append(s); while (s.nextSibling) s.nextSibling.remove(); werk.append(r, c); g.replaceChildren(...(gruppen.length ? gruppen.flatMap(gruppe) : [neu('p', 'nix', q ? 'Nichts gefunden.' : nurDrin ? 'Noch keine Bilder gewählt.' : 'Noch keine Bilder.')])); stand();
  };
  s.type = 'search'; s.placeholder = 'Art oder Ort suchen'; s.setAttribute('aria-label', s.placeholder); s.oninput = () => { such = s.value; malen(); };
  // Darüberziehen wählt alles vom ersten bis zum letzten Bild, am Handy quer
  const ziehen = e => { const l = karten(), k = document.elementFromPoint(e.clientX, e.clientY)?.closest('#albfenster .hk'); if (k) zug.bis = k; const i = l.indexOf(zug.k), j = l.indexOf(zug.bis || zug.k), m = new Set(zug.vorher); for (const k of l.slice(Math.min(i, j), Math.max(i, j) + 1)) zug.an ? m.add(k.bild) : m.delete(k.bild); aendere(a => { a.fotos = [...m]; if (a.bild && !m.has(a.bild)) a.bild = ''; }); stand(); };
  g.addEventListener('pointerdown', e => { const k = e.target.closest('.hk'); if (k && e.isPrimary && !e.button && !e.shiftKey) zug = { k, x: e.clientX, y: e.clientY, an: !drin(k.bild), vorher: [...jetzt().fotos] }; });
  D.addEventListener('pointermove', e => { if (!zug || !e.isPrimary || !zug.laeuft && Math.hypot(e.clientX - zug.x, e.clientY - zug.y) < 10) return; zug.laeuft = true; ziehen(e); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) D.addEventListener(t, () => { if (zug?.laeuft) klickAus = performance.now(); zug = null; });
  g.addEventListener('click', e => { if (performance.now() - klickAus < 60) { e.stopPropagation(); e.preventDefault(); } }, true); g.addEventListener('dragstart', e => e.preventDefault());
  const loeschen = () => { const f = fenster('Album löschen?', neu('p', 'sinfo', 'Die Bilder selbst bleiben.'), knopfreihe(['Abbrechen', () => f.close()], ['Löschen', () => {
    f.close(); const a = kopie(jetzt()), i = Echt.alben.findIndex(y => y.id === id); if (i >= 0) Echt.alben.splice(i, 1); Speicher.merken(); D.close(); melden('Album gelöscht.'); const z = knopf('mrueck', 'Rückgängig', () => { if (!albumVon(a.id)) Echt.alben.splice(i, 0, a); Speicher.merken(); neuzeichnen(true); melden('Wieder da.'); }); $('melde').append(z);
  }, 'ja rot'])); f.classList.add('lfrage'); };
  links.append(tl, xl, cover, sicht, ...(neues ? [] : [knopf('tk rot albweg', 'Album löschen', loeschen)])); rechts.append(werk, g); mitte.append(links, rechts); fuss.append(zahl, knopf('tk ja', 'Fertig', () => D.close())); D.append(kopf, mitte, fuss);
  D.addEventListener('keydown', e => e.stopPropagation());
  D.addEventListener('close', () => { const a = da && albumVon(id); if (a && neues && !a.titel.trim() && !a.text.trim() && !a.fotos.length) { Echt.alben.splice(Echt.alben.indexOf(a), 1); Speicher.merken(); } /* alles wieder abgewählt */ else if (a && !a.titel.trim() && a.fotos.length) { a.titel = albumVorschlag(albumFotos(a)); Speicher.merken(); } document.documentElement.style.overflow = ''; D.remove(); if (neues && albumVon(id)) albumAuf(id); else neuzeichnen(true); });
  document.body.append(D); document.documentElement.style.overflow = 'hidden'; sichtMalen(); malen(); D.showModal(); D.focus({ preventScroll: true }); const st = cover.querySelector('.streif'), an = st?.querySelector('.an'); if (an) st.scrollLeft = an.offsetLeft - st.offsetLeft - 100; // das jetzige Titelbild in Sicht
}
