// Leiste oben rechts, Auswahlfelder, Einstellungen und die Leiste zum Bearbeiten
let offen = null, aufgeklappt = new Set(), suche = '', nurOffen = false;
const mobil = () => innerWidth <= 900;
// Vögel, Insekten, Pflanzen …: erscheint erst, wenn es Bilder aus mehr als einem Bereich gibt
function reiche() {
  const R = $('reiche'), da = klassenDa().filter(k => seite !== 'tafel' || k !== 'l'); R.hidden = da.length < 2 || seite === 'bilder' && !gastWahl().reiche || seite === 'plakat' || seite === 'art'; if (R.hidden) return R.replaceChildren();
  R.replaceChildren(...(seite === 'tafel' ? da : ['', ...da]).map(k => { const b = neu('button', '', k ? KLASSEN[k] : 'Alle'); if (Reich === k) b.setAttribute('aria-current', 'true'); b.onclick = () => { klasse = k; wahl.art.clear(); cm.von = cm.bis = null; schliess(false); vogelwahl = null; neuzeichnen(); }; return b; }));
  const an = R.querySelector('[aria-current]'); if (an && R.scrollWidth > R.clientWidth) R.scrollLeft = an.offsetLeft - (R.clientWidth - an.offsetWidth) / 2;
}
function leiste() {
  if (seite === 'plakat') return pLeiste(); if (seite === 'art') return $('werkz').replaceChildren(); const darf = gastWahl().filter, da = filterDa();
  const l = [], sym = (id, bild, name, an, tu) => { const b = neu('button', 'sym' + (an ? ' an' : '')); b.id = id; b.innerHTML = bild; b.title = name; b.setAttribute('aria-label', name); b.onclick = () => tu(b); return b; };
  if (!mobil()) {
    for (const k of da) {
      if (k === 'kat' && !S.kat.length && alsGast()) continue;
      const an = k === 'cm' ? cmAn() : wahl[k].size, b = neu('button', 'knopf' + (an ? ' an' : '')); b.id = 'f-' + k; b.setAttribute('aria-expanded', offen === k); b.append(neu('span', '', an ? wahltext(k) : FNAME[k]));
      if (an) { const x = neu('span', 'x'); x.innerHTML = I.kreuz; x.title = 'Entfernen'; x.onclick = e => { e.stopPropagation(); if (k === 'cm') cm.von = cm.bis = null; else wahl[k].clear(); schliess(); neuzeichnen(); }; b.append(x); } else b.insertAdjacentHTML('beforeend', I.unten);
      b.onclick = () => auf(k, b); l.push(b);
    }
    if (seite === 'bilder' && darf.sort) { const b = neu('button', 'knopf'); b.id = 'f-sort'; b.setAttribute('aria-expanded', offen === 'sort'); b.append(neu('span', '', 'Sortieren')); b.insertAdjacentHTML('beforeend', I.unten); b.onclick = () => auf('sort', b); l.push(b); }
  } else if (da.length || seite === 'bilder' && darf.sort) { const n = Object.values(wahl).reduce((a, s) => a + s.size, 0) + (cmAn() ? 1 : 0), b = sym('sieb', I.sieb, 'Filter', n, b => auf('alle', b)); if (n) b.prepend(neu('span', '', n)); l.push(b); }
  if (gastWahl().ansicht) l.push(sym('k-ansicht', I.ansicht, 'Ansicht', offen === 'ansicht', b => auf('ansicht', b))); if (!alsGast()) l.push(sym('k-edit', I.stift, 'Bearbeiten', bearbeiten, () => umschalten()), sym('k-plus', I.plus, 'Bilder hochladen', false, () => hochladenAuf())); $('werkz').replaceChildren(...l);
}
function auf(k, b) {
  if (offen === k) return schliess(); schliess(false); offen = k; suche = ''; aufgeklappt = new Set(); const d = neu('div'); d.id = 'dunkel'; d.onclick = () => schliess(); if (k === 'ansicht') d.className = 'klar'; if (k !== 'buehne' && k !== 'gast') document.body.append(d);
  const r = b.getBoundingClientRect(), f = $('feld'); f.hidden = false; f.className = k; f.style.top = r.bottom + 8 + 'px'; f.style.right = Math.max(12, document.documentElement.clientWidth - r.right) + 'px'; f.style.left = 'auto'; leiste(); inhalt(); f.scrollTop = 0; if (k === 'art' && matchMedia('(hover:hover)').matches) f.querySelector('input').focus();
}
function schliess(malen = true) { const b = offen === 'buehne'; offen = null; if (Gast.an) gastRahmen(); if (b) buehne(); $('feld').hidden = true; $('dunkel')?.remove(); if (malen) leiste(); }

// ---------- Bausteine ----------
function option(k, v) { const n = anzahl(k, v), an = wahl[k].has(v), b = haken(k === 'zeit' ? MONATE[+v.split('-')[1]] : ftext[k](v), an, () => { an ? wahl[k].delete(v) : wahl[k].add(v); neuzeichnen(); }, n); b.disabled = !n && !an; return b; }
function haken(name, an, tu, n, rund) { const b = neu('button', 'op' + (rund ? ' rund' : '')); b.setAttribute('role', rund ? 'radio' : 'checkbox'); b.setAttribute('aria-checked', an); const i = neu('i'); if (!rund) i.innerHTML = I.haken; b.append(i, neu('span', '', name)); if (n != null) b.append(neu('span', 'z', n)); b.onclick = tu; return b; }
function klapp(id, name, n, kinder, immer) { const b = neu('button', 'gr'), zu = !(immer || aufgeklappt.has(id)); b.setAttribute('aria-expanded', !zu); b.innerHTML = I.rechts; b.append(neu('span', '', name), neu('span', 'z', n)); b.onclick = () => { aufgeklappt.has(id) ? aufgeklappt.delete(id) : aufgeklappt.add(id); inhalt(); }; if (zu) return [b]; const u = neu('div', 'unter'); u.append(...kinder()); return [b, u]; }
function schieber(name, a, b, schritt, w, tu, zeig) { const l = neu('label', 'schieb'), o = neu('span'), z = neu('output', '', zeig ? zeig(w) : ''), i = neu('input'); i.type = 'range'; i.min = a; i.max = b; i.step = schritt; i.value = w; o.append(neu('span', '', name), z); const f = () => { l.style.setProperty('--p', (i.value - a) / (b - a) * 100 + '%'); if (zeig) z.textContent = zeig(+i.value); }; i.oninput = () => { f(); tu(+i.value); }; f(); l.append(o, i); return l; }
function wahlreihe(o, ist, tu, klasse = '') { const d = neu('div', 'reihe ' + klasse); for (const [k, n, bild] of o) { const b = neu('button', ist === k ? 'an' : ''); if (bild) b.innerHTML = bild; b.append(neu('span', '', n)); b.setAttribute('aria-pressed', ist === k); b.onclick = () => tu(k); d.append(b); } return d; }
function schalter(name, an, tu) { const b = neu('button', 'schalt'); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', an); b.append(neu('span', '', name), neu('i')); b.onclick = tu; return b; }
// Ganze Gruppe auf einmal: Haken wählt alle Arten darin, der Pfeil klappt sie auf
function gruppenzeile(id, name, n, stand, tu, kinder, immer) {
  const z = neu('div', 'gz'), p = neu('button', 'pfeil'), zu = !(immer || aufgeklappt.has(id)), h = haken(name, stand === 1, tu, n); h.setAttribute('aria-checked', stand === 1 ? 'true' : stand ? 'mixed' : 'false'); p.innerHTML = I.rechts; p.setAttribute('aria-expanded', !zu); p.setAttribute('aria-label', name + (zu ? ' aufklappen' : ' zuklappen'));
  p.onclick = () => { aufgeklappt.has(id) ? aufgeklappt.delete(id) : aufgeklappt.add(id); (katMalen || inhalt)(); }; z.append(p, h); if (zu) return [z]; const u = neu('div', 'unter tief'); u.append(...kinder()); return [z, u];
}
const teilweise = (l, f) => { const n = l.filter(f).length; return n === l.length ? 1 : n ? .5 : 0; };
// Von–bis in cm mit zwei Griffen
const STUFEN = [.1, .2, .5, 1, 1.5, 2, 3, 4, 5, 8, 10, 12, 15, 18, 20, 25, 30, 35, 40, 50, 60, 70, 80, 100, 120, 150, 200, 250, 300, 400, 500, 1000, 2000, 3000, 5000, 1e4];
const SPRUENGE = { v: [15, 30, 60], i: [1, 2, 5], p: [20, 50, 100], s: [15, 50, 100] };
function groessenwahl() {
  const l = artenHier().filter(a => a.laenge), m = l.length ? l.map(mitte) : [10, 100], st = STUFEN.slice(Math.max(0, STUFEN.findLastIndex(x => x <= Math.min(...m))), STUFEN.findIndex(x => x >= Math.max(...m)) + 1), N = st.length - 1, d = neu('div', 'vonbis'), kopf = neu('p'), bahn = neu('div', 'bahn'), i = [0, 1].map(k => { const e = neu('input'); e.type = 'range'; e.min = 0; e.max = N; e.step = 1; e.setAttribute('aria-label', k ? 'Größte Länge' : 'Kleinste Länge'); return e; });
  const iv = cm.von == null ? 0 : st.indexOf(cm.von), ib = cm.bis == null ? N : st.indexOf(cm.bis); i[0].value = iv < 0 ? 0 : iv; i[1].value = ib < 0 ? N : ib;
  const zeig = () => { const a = +i[0].value, b = +i[1].value; bahn.style.setProperty('--a', a / N); bahn.style.setProperty('--b', b / N); const n = artenHier().filter(x => cmPasst(x) && FOTOS.some(f => f.art === x.id && passt(f))).length; kopf.replaceChildren(neu('b', '', cmAn() ? cmText() : 'Alle Größen'), neu('span', '', n + (n === 1 ? ' Art' : ' Arten'))); i[0].style.zIndex = a > N / 2 ? 2 : 1; };
  i.forEach((e, k) => { e.oninput = () => { let a = +i[0].value, b = +i[1].value; if (a >= b) { if (k) e.value = b = a + 1; else e.value = a = b - 1; } cm.von = a ? st[a] : null; cm.bis = b < N ? st[b] : null; zeig(); clearTimeout(groessenwahl.uhr); groessenwahl.uhr = setTimeout(() => { liste = holen(); leiste(); seite === 'tafel' ? tafel() : wand(); fertigText(); }, 60); }; });
  bahn.append(...i); const c = neu('div', 'chips'); const kl = [...new Set(l.map(a => a.k))], sp = kl.length === 1 && SPRUENGE[kl[0]] || []; for (const [a, b] of sp.length ? [null, ...sp].map((x, i) => [x, sp[i] ?? null]) : []) { const n = bereich(a, b), an = cm.von === a && cm.bis === b, x = neu('button', 'chip' + (an ? ' an' : ''), n); x.setAttribute('aria-pressed', an); x.onclick = () => { cm.von = an ? null : a; cm.bis = an ? null : b; neuzeichnen(); }; c.append(x); } d.append(kopf, bahn, c); zeig(); return d;
}
function fertigText() { const j = document.querySelector('#fertig .ja'); if (!j) return; const n = seite === 'tafel' ? new Set(belegung().map(x => x.a.id)).size : liste.length, w = seite === 'tafel' ? ['Art', 'Arten'] : ['Bild', 'Bilder']; j.textContent = n + ' ' + w[n === 1 ? 0 : 1] + ' zeigen'; }
const still = f => { aendern(f, { schritt: false }); if (offen) inhalt(); }, gleit = f => aendern(f, { schritt: false, ruhig: true });

// ---------- Inhalte ----------
const themaReihe = () => wahlreihe([['hell', 'Hell'], ['dunkel', 'Dunkel'], ['schwarz', 'Schwarz'], ['auto', 'Auto']], S.thema, k => still(s => { s.thema = k; }), 'farben');
// Untertitel und Kacheln
function aussehenTeile() {
  const teile = [];
  teile.push(schalter('Untertitel', S.ut.an, () => still(s => { s.ut.an = !s.ut.an; if (s.ut.an && !(s.ut.name || s.ut.lat || s.ut.ort || s.ut.datum)) s.ut.name = true; })));
  if (S.ut.an) { const c = neu('div', 'chips'); for (const [k, n] of [['name', 'Name'], ['lat', 'Lateinisch'], ['ort', 'Ort'], ['datum', 'Datum']]) { const b = neu('button', 'chip' + (S.ut[k] ? ' an' : ''), n); b.setAttribute('aria-pressed', S.ut[k]); b.onclick = () => still(s => { s.ut[k] = !s.ut[k]; }); c.append(b); } teile.push(c, wahlreihe([['im', 'Im Bild'], ['unter', 'Unter dem Bild']], S.ut.lage, k => still(s => { s.ut.lage = k; }))); if (S.ut.lage === 'im') teile.push(wahlreihe([['immer', 'Immer'], ['hover', 'Nur bei Hover']], S.ut.wann, k => still(s => { s.ut.wann = k; }), 'zweite')); }
  teile.push(neu('h3', '', 'Kacheln'), wahlreihe([['mosaik', 'Mosaik', I.mosaik], ['raster', 'Gleich', I.raster], ['ganz', 'Ganz', I.ganz], ['frei', 'Frei', I.frei]], S.layout, k => { aendern(s => { if (k === 'frei') eigen(s); else s.layout = k; }); inhalt(); }, 'bilder'));
  if (S.layout === 'raster') teile.push(wahlreihe([['quer', 'Quer'], ['quadrat', 'Quadrat'], ['hoch', 'Hoch']], S.format, k => still(s => { s.format = k; })));
  teile.push(schieber('Größe', -2, 2, 1, S.gross, v => gleit(s => { s.gross = v; })), schieber('Abstand', 0, 40, 1, S.abstand, v => gleit(s => { s.abstand = v; }), v => v), schieber('Ecken', 0, 24, 1, S.ecken, v => gleit(s => { s.ecken = v; }), v => v));
  return teile;
}
function inhalt() {
  const f = $('feld'), hoch = f.scrollTop, feld = f.querySelector('#suchfeld'), fokus = feld && document.activeElement === feld, teile = [], q = suche.trim().toLowerCase();
  const sucht = a => !q || (a.name + ' ' + a.lat + ' ' + a.gruppe + ' ' + (a.auch || '')).toLowerCase().includes(q), nachArt = l => l.sort((a, b) => nachName(a.name, b.name));
  const arten = () => gruppenHier().flatMap(g => { const m = nachArt(inGruppe(g).filter(sucht)); if (!m.length) return []; const st = teilweise(m, a => wahl.art.has(a.id)); return gruppenzeile('g' + g, g, m.reduce((s, a) => s + anzahl('art', a.id), 0), st, () => { for (const a of m) st === 1 ? wahl.art.delete(a.id) : wahl.art.add(a.id); neuzeichnen(); }, () => m.map(a => option('art', a.id)), q); });
  // Auswahl für die Tafel: alle Arten mit allen Fotos, beliebig viele je Art
  const auswahl = () => gruppenHier().flatMap(g => { const m = nachArt(inGruppe(g).filter(a => !a.ohne && sucht(a) && (!nurOffen || !tafelfotos(a).length))); if (!m.length) return []; const da = a => tafelfotos(a).length > 0, moeglich = m.filter(a => a.foto || da(a)), st = moeglich.length ? teilweise(m, da) : 0, n = m.reduce((s, a) => s + tafelfotos(a).length, 0);
    return gruppenzeile('w' + g, g, n || '', st, () => { if (!moeglich.length) { aufgeklappt.add('w' + g); return inhalt(); } aendern(s => { for (const a of moeglich) if (moeglich.every(da)) s.tafel.fotos[a.id] = []; else if (!da(a)) delete s.tafel.fotos[a.id]; }); }, () => m.flatMap(a => { const fs = FOTOS.filter(f => f.art === a.id), drin = tafelfotos(a).map(f => f.id), dazu = id => aendern(s => tafelSetzen(s, a, [...tafelfotos(a).map(f => f.id).filter(x => x !== id), id]));
      const h = haken(a.name, da(a), () => { if (!da(a) && !a.foto) { const f = fs.find(f => f.t && !f.ab) || fs.find(f => f.t); return f ? messen(f.id, () => dazu(f.id)) : melden('Von dieser Art ist noch nichts freigestellt.'); } aendern(s => { if (da(a)) s.tafel.fotos[a.id] = []; else delete s.tafel.fotos[a.id]; }); }, laenge(a));
      return [h, streifen('', [...fs].sort((x, y) => (y.id === a.foto) - (x.id === a.foto) || !x.t - !y.t || (x.ab || 0) - (y.ab || 0)).map(f => ({ bild: f.t ? bildT(f) : bildK(f), papier: f.t, an: drin.includes(f.id), haken: 1, name: !f.t ? 'Freistellen' : !f.ok ? 'Messen' : f.ab ? 'Nicht ganz im Bild' : '', tu: () => { if (!f.t) return freistellenJetzt(f); if (!f.ok) return messen(f.id, () => dazu(f.id)); aendern(s => tafelSetzen(s, a, drin.includes(f.id) ? drin.filter(x => x !== f.id) : [...drin, f.id])); } })))]; }), q); });
  const orte = () => [...new Set(FOTOS.map(x => x.ort))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'de')).filter(o => !q || offen !== 'alle' || o.toLowerCase().includes(q)).map(o => option('ort', o));
  const zeiten = () => { const z = [...new Set(FOTOS.map(zeitvon))].filter(Boolean).sort().reverse(), jahre = [...new Set(z.map(x => x.slice(0, 4)))]; return jahre.flatMap(j => klapp('j' + j, j, z.filter(x => x.startsWith(j)).reduce((s, x) => s + anzahl('zeit', x), 0), () => z.filter(x => x.startsWith(j)).reverse().map(x => option('zeit', x)), jahre.length === 1)); };
  const sort = () => [...Object.entries(SORT).map(([k, n]) => haken(n, S.sort === k, () => still(s => { if (k === 'zufall') s.saat++; if (s.layout === 'frei' && k !== 'eigen') s.layout = 'mosaik'; s.sort = k; }), null, true))];
  const gruppe = () => wahlreihe([['', 'Keine'], ['art', 'Art'], ['kat', 'Kategorie'], ['ort', 'Ort'], ['zeit', 'Zeit']], S.gruppe, k => still(s => { s.gruppe = k; if (k && s.layout === 'frei') s.layout = 'mosaik'; }));
  const sucher = t => { const s = neu('div', 'suche'), i = feld || neu('input'); i.id = 'suchfeld'; i.type = 'search'; i.placeholder = t; i.setAttribute('aria-label', t); i.oninput = () => { suche = i.value; inhalt(); }; s.append(i); return s; };
  if (offen === 'gast') { if (Gast.wahl && $('gsuche')) return Gast.zeichen(); teile.push(...(Gast.wahl ? gastBilder() : gastTeile())); } else if (PFELD[offen]) teile.push(...PFELD[offen](f, sucher, q)); else if (offen === 'art') teile.push(sucher('Art oder Gruppe suchen'), ...arten()); else if (offen === 'cm') teile.push(groessenwahl()); else if (offen === 'voegel') { const n = artenHier().reduce((s, a) => s + tafelfotos(a).length, 0); const ohne = artenHier().filter(a => !a.ohne && !tafelfotos(a).length).length; teile.push(sucher('Art oder Gruppe suchen')); if (ohne) { const c = neu('div', 'chips oben'), b = neu('button', 'chip' + (nurOffen ? ' an' : ''), 'Noch nicht auf der Tafel: ' + ohne); b.setAttribute('aria-pressed', nurOffen); b.onclick = () => { nurOffen = !nurOffen; inhalt(); }; c.append(b); teile.push(c); } else nurOffen = false; teile.push(...auswahl()); const u = neu('div', 'wfuss'), j = neu('button', 'ja', 'Fertig'); j.onclick = () => schliess(); u.append(neu('span', '', n + ' auf der Tafel'), j); teile.push(u); } else if (offen === 'kat') teile.push(...katListe(''), ...(alsGast() ? [] : [katFuss()])); else if (offen === 'ort') teile.push(...orte()); else if (offen === 'zeit') teile.push(...zeiten());
  else if (offen === 'sort') teile.push(...sort(), neu('h3', '', 'Überschriften'), gruppe());
  else if (offen === 'alle') {
    const darf = gastWahl().filter, wenn = (k, f) => darf[k] ? f() : [], such = [['art', 'Art'], ['kat', 'Kategorie'], ['ort', 'Ort']].filter(x => darf[x[0]]).map(x => x[1]); if (such.length) teile.push(sucher(such.join(', ').replace(/, ([^,]*)$/, ' oder $1') + ' suchen'));
    if (q) teile.push(...wenn('kat', () => katListe(q)), ...wenn('art', arten), ...wenn('ort', orte)); else teile.push(...wenn('art', () => klapp('art', 'Art', wahl.art.size || '', arten)), ...wenn('kat', () => S.kat.length || !alsGast() ? klapp('kat', 'Kategorie', wahl.kat.size || '', () => [...katListe(''), ...(alsGast() ? [] : [katFuss()])]) : []), ...wenn('cm', () => klapp('cm', 'Größe', cmAn() ? cmText() : '', () => [groessenwahl()])), ...wenn('ort', () => klapp('ort', 'Ort', wahl.ort.size || '', orte)), ...wenn('zeit', () => klapp('zeit', 'Zeit', wahl.zeit.size || '', zeiten)), ...(seite === 'bilder' && darf.sort ? [...klapp('sort', 'Sortieren', '', sort), ...klapp('ub', 'Überschriften', '', () => [gruppe()])] : []));
    const u = neu('div'); u.id = 'fertig'; if (gefiltert()) { const l = neu('button', '', 'Zurücksetzen'); l.onclick = () => { leeren(); neuzeichnen(); }; u.append(l); } const j = neu('button', 'ja'); j.onclick = () => schliess(); u.append(j); teile.push(u);
  } else if (offen === 'ansicht') {
    teile.push(neu('h3', '', 'Hintergrund'), themaReihe());
    if (seite === 'tafel') teile.push(...lueckenKnopf(), neu('h3', '', 'Darstellung'), wahlreihe([['blatt', 'Zeichnung'], ['natur', 'Originalfoto']], S.tafel.bild, k => still(s => { s.tafel.bild = k; })), neu('h3', '', 'Anordnung'), wahlreihe([['frei', 'Verteilt'], ['reihe', 'Der Größe nach']], S.tafel.lage, k => still(s => { s.tafel.lage = k; })), neu('h3', '', 'Beschriftung'), ...[['lat', 'Lateinischer Name'], ['cm', 'Größe in cm'], ['leiste', 'Maßstab']].map(([k, n]) => schalter(n, S.tafel[k], () => still(s => { s.tafel[k] = !s.tafel[k]; }))));
    else teile.push(...aussehenTeile());
  }
  if (offen === 'ansicht' && !alsGast()) { const zeile = (name, z, tu) => { const b = neu('button', 'kzeile'); b.append(neu('span', '', name), neu('span', 'z', z)); b.insertAdjacentHTML('beforeend', I.rechts); b.onclick = tu; return b; }; teile.push(zeile('Gästeansicht', S.gast.an ? 'Eigene' : 'Wie bei dir', gastAuf)); if (seite === 'bilder') teile.push(zeile('Bühne auf der Startseite', S.buehne.an ? 'An' : 'Aus', buehneAuf), geschichtenSchalter()); }
  if (offen === 'ansicht') teile.push(...kontoTeile());
  f.replaceChildren(...teile); fertigText(); f.scrollTop = hoch; if (fokus) f.querySelector('#suchfeld')?.focus();
}

// ---------- Bearbeiten ----------
function umschalten(an = !bearbeiten) { bearbeiten = an; gewaehlt = vogelwahl = null; zuschneiden = false; document.body.classList.toggle('edit', an); schliess(); neuzeichnen(true); }
function dock() {
  const d = $('dock'); d.hidden = !bearbeiten; if (!bearbeiten) return; const z0 = neu('div', 'dz'), z1 = neu('div', 'dz tun'), z2 = neu('div', 'dz unten2'), tk = (bild, name, tu, k = '') => { const b = neu('button', 'tk ' + k); if (bild) b.innerHTML = bild; b.append(neu('span', '', name)); b.onclick = tu; return b; };
  const fuss = () => { const r = tk(I.rueck, 'Rückgängig', zurueck, 'nurbild'); r.disabled = !Verlauf.length; r.title = 'Rückgängig'; z2.append(r, tk('', 'Zurücksetzen', () => aendern(s => { if (seite === 'tafel') s.tafel = kopie(GRUND.tafel); else if (Gast.an) Object.assign(s, Object.fromEntries(Object.entries(sichtVon(Echt)).filter(([k]) => ['reihe', 'groesse', 'schnitt', 'layout', 'sort'].includes(k)))); else Object.assign(s, { reihe: [...GRUND.reihe], groesse: {}, schnitt: {}, weg: [], layout: 'mosaik', sort: 'eigen' }); gewaehlt = vogelwahl = null; })), tk('', 'Fertig', () => umschalten(false), 'ja')); };
  if (seite === 'bilder') {
    if (gewaehlt && FOTO[gewaehlt] && liste.some(f => f.id === gewaehlt)) {
      const f = FOTO[gewaehlt], g = S.layout === 'frei' ? spanne(f, 99) : null, gr = neu('div', 'groessen'); const setz = (w, h) => aendern(s => { eigen(s); s.groesse[f.id] = [w, h]; });
      for (const [w, h, n] of [[1, 1, 'Klein'], [2, 1, 'Breit'], [1, 2, 'Hoch'], [2, 2, 'Groß'], [99, 3, 'Volle Breite']]) { const b = neu('button', g && g[0] === w && g[1] === h ? 'an' : ''); b.title = n; b.setAttribute('aria-label', n); const i = neu('i'); i.style.cssText = `width:${w === 99 ? 30 : w * 11}px;height:${w === 99 ? 15 : h * 9}px`; b.append(i); b.onclick = () => setz(w, h); gr.append(b); } z1.append(gr);
      z1.append(tk(I.schnitt, 'Ausschnitt', () => { zuschneiden = !zuschneiden; wand(true); dock(); }, zuschneiden ? 'an' : ''), tk(I.weg, 'Ausblenden', () => { const id = gewaehlt; gewaehlt = null; aendern(s => { s.weg.push(id); }); }));
      if (zuschneiden) { const z = neu('div', 'dz zoom'); z.addEventListener('pointerdown', e => { if (e.target.type === 'range') Verlauf.push(merk()); }); z.append(schieber('Zoom', 1, 4, .05, klemm(zoomwert(f.id), 1, 4), v => zoomen(f.id, v)), tk('', 'Automatisch', () => aendern(s => { delete s.schnitt[f.id]; }))); d.replaceChildren(z1, z, z2); fuss(); document.body.classList.add('schneidet'); return; }
    } else if (S.weg.some(i => FOTO[i])) z1.append(streifen('Ausgeblendet', S.weg.filter(i => FOTO[i]).map(id => ({ id, bild: bildK(FOTO[id]), name: ART[FOTO[id].art].name, tu: () => aendern(s => { s.weg = s.weg.filter(x => x !== id); }) }))));
    else z1.append(neu('p', '', 'Kachel ziehen oder antippen'));
    if (!gewaehlt) z1.append(tk(I.vorn, 'Bühne', buehneAuf));
  } else {
    const f = FOTO[vogelwahl], a = f && ART[f.art];
    if (a && voegel.has(f.id)) {
      const fs = FOTOS.filter(x => x.art === a.id && x.t).sort((x, y) => (x.ab || 0) - (y.ab || 0)); z0.append(streifen('', fs.map(x => ({ bild: bildT(x), papier: 1, an: x.id === f.id, name: !x.ok ? 'Messen' : x.ab ? 'Nicht ganz im Bild' : '', tu: () => { const alt = vogelwahl, tu = () => { vogelwahl = x.id; tauschen(alt, x.id); }; x.ok ? tu() : messen(x.id, tu); } }))));
      z1.append(tk(I.mass, 'Nachmessen', () => messen(f.id)), tk(I.spiegel, 'Spiegeln', () => aendern(s => { s.tafel.spiegel[f.id] = !s.tafel.spiegel[f.id]; })), tk(I.vorn, 'Nach vorn', () => aendern(s => { s.tafel.vorn = [...s.tafel.vorn.filter(x => x !== f.id), f.id]; })), tk(I.weg, 'Entfernen', () => { vogelwahl = null; aendern(s => tafelSetzen(s, a, tafelfotos(a).map(x => x.id).filter(x => x !== f.id))); }));
    } else { z1.append(tk(I.voegel, KLASSEN[Reich] + ' auswählen', () => auf('voegel', $('k-edit')))); z1.append(...lueckenKnopf()); if (S.tafel.fest[Blatt.name]) z1.append(tk(I.neu, 'Neu anordnen', () => aendern(s => { delete s.tafel.fest[Blatt.name]; }))); }
  }
  document.body.classList.toggle('schneidet', zuschneiden); fuss(); const rolle = () => { const n = d.querySelector('.streif'); return n && (getComputedStyle(n).overflowX === 'visible' ? n.parentNode : n); }, alt = rolle()?.scrollLeft || 0; d.replaceChildren(...(z0.firstChild ? [z0] : []), z1, z2); const n = rolle(); if (n) { n.scrollLeft = alt; const m = n.querySelector('.an'); if (m) { const a = n.getBoundingClientRect(), b = m.getBoundingClientRect(); if (b.left < a.left || b.right > a.right) n.scrollLeft += b.left - a.left - (a.width - b.width) / 2; } }
}
function streifen(titel, l) { const s = neu('div', 'streif'); if (titel) s.append(neu('p', '', titel)); for (const x of l) { const b = neu('button', 'mini' + (x.an ? ' an' : '') + (x.papier ? ' papier' : '')), i = neu('img'); i.src = x.bild; i.alt = x.name || ''; i.draggable = false; b.append(i); if (x.haken) { const k = neu('i'); k.innerHTML = I.haken; b.append(k); b.setAttribute('aria-pressed', !!x.an); } i.loading = 'lazy'; if (x.name) { b.title = x.name; if (x.papier) b.append(neu('span', '', x.name)); } b.onclick = x.tu; s.append(b); } return s; }
