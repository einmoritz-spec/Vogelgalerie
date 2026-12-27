// Artenliste (#arten, im Menü): jede Art mit Bild, Anzahl der Fotos und erster Aufnahme. Bereich und Filter gelten auch hier.
// Alles kommt aus FOTOS, Gäste sehen also nur Arten und Zahlen, die zu ihren Bildern gehören. Abschalten kann der Besitzer sie in der Gästeansicht (gast.liste).
const Artenliste = { such: '', nach: 'name', zu: new Set() };
const artenDa = () => gastWahl().liste && ARTEN.some(a => !a.ohne);
function artenAuf() { leeren(); klasse = ''; Artenliste.such = ''; geh('arten'); }
// Das Bild ist das erste in der eigenen Reihenfolge, die erste Aufnahme das älteste Foto mit Datum
function artenEintraege() {
  const m = new Map(); for (const f of auftaktFotos()) { const a = ART[f.art]; if (a.ohne || !passt(f)) continue; const e = m.get(a.id) || m.set(a.id, { a, f, n: 0, erst: null }).get(a.id); e.n++; if (f.jahr && (!e.erst || datumVon(f) < datumVon(e.erst))) e.erst = f; }
  return [...m.values()];
}
function artenGruppen(l) {
  const nach = Artenliste.nach, name = (x, y) => nachName(x.a.name, y.a.name), zeit = e => e.erst ? datumVon(e.erst) : ''; if (nach === 'anzahl') return [['', l.sort((x, y) => y.n - x.n || name(x, y))]];
  l.sort(nach === 'zeit' ? (x, y) => zeit(y).localeCompare(zeit(x)) || name(x, y) : (x, y) => KRANG[x.a.k] - KRANG[y.a.k] || name(x, y)); if (nach === 'name' && Reich) return [['', l]];
  const m = new Map(); for (const e of l) { const k = nach === 'zeit' ? String(e.erst?.jahr || 'Ohne Datum') : KLASSEN[e.a.k], s = nach + ':' + k; m.has(s) || m.set(s, [k, [], s]); m.get(s)[1].push(e); } return [...m.values()];
}
function artenZeile({ a, f, n, erst }) {
  const b = neu('button', 'alz'), r = neu('span', 'albild'), i = neu('img'), t = neu('span', 'altext'), g = mobil() ? 76 : 96, c = schnitt(f, g, g); b.type = 'button'; i.alt = ''; i.loading = 'lazy'; i.draggable = false; i.src = bildK(f); i.style.cssText = `width:${c.w}px;height:${c.h}px;left:${c.l}px;top:${c.t}px`; r.append(i);
  t.append(neu('b', '', a.name), ...(a.lat ? [neu('i', '', a.lat)] : []), neu('span', '', n + (n === 1 ? ' Foto' : ' Fotos') + (erst ? (n === 1 ? ', ' : ', zuerst ') + aufnahme(erst) : ''))); b.append(r, t); b.onclick = () => artAuf(a.id); return b;
}
function artenMalen() {
  const q = Artenliste.such.trim().toLowerCase(), l = artenEintraege().filter(({ a }) => !q || [a.name, a.lat, a.gruppe, a.auch || ''].join(' ').toLowerCase().includes(q)), n = l.length;
  document.querySelector('#artenliste h1').textContent = n + (n === 1 ? ' Art' : ' Arten');
  $('alliste').replaceChildren(...(n ? artenGruppen(l).flatMap(([name, es, schl]) => {
    const G = neu('div', 'alg'); G.append(...es.map(artenZeile)); if (!name) return [G]; const h = neu('h2'), b = neu('button'), zu = !q && Artenliste.zu.has(schl); G.hidden = zu; b.type = 'button'; b.innerHTML = I.rechts; b.append(neu('span', '', name), neu('small', '', es.length)); b.setAttribute('aria-expanded', !zu);
    b.onclick = () => { const weg = !G.hidden; G.hidden = weg; b.setAttribute('aria-expanded', !weg); Artenliste.zu[weg ? 'add' : 'delete'](schl); }; h.append(b); return [h, G];
  }) : [neu('p', 'alnix', q ? 'Nichts gefunden.' : 'Dazu gibt es noch keine Bilder.')]));
}
function artenListe() {
  const A = $('artenliste'); if (!A.firstChild) { const k = neu('div', 'alkopf'), s = neu('input'), w = neu('div', 'alnach'), L = neu('div'); s.id = 'alsuche'; s.type = 'search'; s.placeholder = 'Art oder Gruppe suchen'; s.setAttribute('aria-label', s.placeholder); s.oninput = () => { Artenliste.such = s.value; artenMalen(); }; L.id = 'alliste'; k.append(neu('h1'), s, w); A.append(k, L); }
  A.firstChild.after($('reiche')); // die Bereiche gehören hier unter Titel und Suche
  const s = $('alsuche'); if (s.value !== Artenliste.such) s.value = Artenliste.such;
  A.querySelector('.alnach').replaceChildren(wahlreihe([['name', 'Name'], ['zeit', 'Erste Aufnahme'], ['anzahl', 'Anzahl']], Artenliste.nach, k => { Artenliste.nach = k; artenListe(); })); artenMalen();
}
