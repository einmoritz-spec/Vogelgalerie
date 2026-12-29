// Artenliste (#arten, im Menü): jede Art mit Bild und Anzahl der Fotos, nach erster Aufnahme sortiert mit deren Datum. Oben stehen nur Titel, Lupe und Sortieren, die Bereiche sind hier Gruppen zum Zuklappen. Filter gelten auch hier.
// Alles kommt aus FOTOS, Gäste sehen also nur Arten und Zahlen, die zu ihren Bildern gehören. Abschalten kann der Besitzer sie in der Gästeansicht (gast.liste).
const Artenliste = { such: '', auf: false, nach: 'name', zu: new Set() };
const artenDa = () => gastWahl().liste && ARTEN.some(a => !a.ohne);
function artenAuf() { leeren(); klasse = ''; Artenliste.such = ''; Artenliste.auf = false; geh('arten'); }
// Das Bild ist das erste in der eigenen Reihenfolge, die erste Aufnahme das älteste Foto mit Datum
function artenEintraege() {
  const m = new Map(); for (const f of auftaktFotos()) { const a = ART[f.art]; if (a.ohne || !passt(f)) continue; const e = m.get(a.id) || m.set(a.id, { a, f, n: 0, erst: null }).get(a.id); e.n++; if (f.jahr && (!e.erst || datumVon(f) < datumVon(e.erst))) e.erst = f; }
  return [...m.values()];
}
function artenGruppen(l) {
  const nach = Artenliste.nach, name = (x, y) => nachName(x.a.name, y.a.name), zeit = e => e.erst ? datumVon(e.erst) : ''; if (nach === 'anzahl') return [['', l.sort((x, y) => y.n - x.n || name(x, y))]];
  l.sort(nach === 'zeit' ? (x, y) => zeit(y).localeCompare(zeit(x)) || name(x, y) : (x, y) => KRANG[x.a.k] - KRANG[y.a.k] || name(x, y)); 
  const m = new Map(); for (const e of l) { const k = nach === 'zeit' ? String(e.erst?.jahr || 'Ohne Datum') : KLASSEN[e.a.k], s = nach + ':' + k; m.has(s) || m.set(s, [k, [], s]); m.get(s)[1].push(e); } return nach === 'name' && m.size === 1 ? [['', l]] : [...m.values()];
}
function artenZeile({ a, f, n, erst }) {
  const b = neu('button', 'alz'), r = neu('span', 'albild'), i = neu('img'), t = neu('span', 'altext'), g = mobil() ? 76 : 96, c = schnitt(f, g, g); b.type = 'button'; i.alt = ''; i.loading = 'lazy'; i.draggable = false; i.src = bildK(f); i.style.cssText = `width:${c.w}px;height:${c.h}px;left:${c.l}px;top:${c.t}px`; r.append(i);
  t.append(neu('b', '', a.name), ...(a.lat ? [neu('i', '', a.lat)] : []), neu('span', '', Artenliste.nach === 'zeit' ? erst ? aufnahme(erst) : 'Ohne Datum' : n + (n === 1 ? ' Foto' : ' Fotos'))); b.append(r, t); b.onclick = () => artAuf(a.id); return b;
}
function artenMalen() {
  const q = Artenliste.such.trim().toLowerCase(), l = artenEintraege().filter(({ a }) => !q || [a.name, a.lat, a.gruppe, a.auch || ''].join(' ').toLowerCase().includes(q)), n = l.length;
  document.querySelector('#artenliste h1').textContent = n + (n === 1 ? ' Art' : ' Arten');
  $('alliste').replaceChildren(...(n ? artenGruppen(l).flatMap(([name, es, schl]) => {
    const G = neu('div', 'alg'); G.append(...es.map(artenZeile)); if (!name) return [G]; const h = neu('h2'), b = neu('button'), zu = !q && Artenliste.zu.has(schl); G.hidden = zu; b.type = 'button'; b.innerHTML = I.rechts; b.append(neu('span', '', name), neu('small', '', es.length)); b.setAttribute('aria-expanded', !zu);
    b.onclick = () => { const weg = !G.hidden; G.hidden = weg; b.setAttribute('aria-expanded', !weg); Artenliste.zu[weg ? 'add' : 'delete'](schl); }; h.append(b); return [h, G];
  }) : [neu('p', 'alnix', q ? 'Nichts gefunden.' : 'Dazu gibt es noch keine Bilder.')]));
}
const ARTNACH = { name: 'Name', zeit: 'Erste Aufnahme', anzahl: 'Anzahl der Fotos' };
// Das Feld wächst aus der Lupe heraus (nur Klasse und CSS). Die Liste wird dabei nicht neu gemalt, sonst ruckelt es; nach dem Schließen erst, wenn das Feld zu ist
function artenSucheAuf(auf) {
  const s = $('alsuche'), k = $('artenliste').firstChild; Artenliste.auf = auf; clearTimeout(Artenliste.spaeter); k.classList.toggle('sucht', auf); if (auf) return s.focus({ preventScroll: true }); $('allupe').focus({ preventScroll: true, focusVisible: false }); if (!Artenliste.such) return;
  Artenliste.such = ''; const malen = () => { s.value = ''; artenMalen(); if (sanftJa()) $('alliste').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); }; sanftJa() ? Artenliste.spaeter = setTimeout(malen, 300) : malen();
}
// Kleines Feld unter dem Knopf. Als popover schließt es von selbst, auch mit „Zurück“ bei Android
function artenSortieren(knopf) {
  const F = $('alsort'), r = knopf.getBoundingClientRect(); F.replaceChildren(...Object.entries(ARTNACH).map(([k, n]) => {
    const b = neu('button'), an = k === Artenliste.nach; b.type = 'button'; b.setAttribute('role', 'menuitemradio'); b.setAttribute('aria-checked', an); b.append(neu('span', '', n)); if (an) b.insertAdjacentHTML('beforeend', I.haken);
    b.onclick = () => { F.hidePopover(); Artenliste.nach = k; artenMalen(); if (sanftJa()) $('alliste').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); }; return b;
  })); F.style.top = r.bottom + 6 + 'px'; F.style.right = document.documentElement.clientWidth - r.right + 'px';
}
function artenListe() {
  const A = $('artenliste'); if (!A.firstChild) {
    const k = neu('div', 'alkopf'), s = neu('input'), L = neu('div'), F = neu('div'), knopf = (id, bild, name, tu) => { const b = neu('button', 'sym'); b.type = 'button'; b.id = id; b.innerHTML = I[bild]; b.setAttribute('aria-label', name); b.onclick = () => tu(b); return b; };
    s.id = 'alsuche'; s.type = 'search'; s.placeholder = 'Art oder Gruppe suchen'; s.setAttribute('aria-label', s.placeholder); s.oninput = () => { Artenliste.such = s.value; artenMalen(); }; s.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); artenSucheAuf(false); } };
    L.id = 'alliste'; F.id = 'alsort'; F.className = 'blase'; F.popover = 'auto'; F.setAttribute('role', 'menu'); addEventListener('scroll', () => F.matches(':popover-open') && F.hidePopover(), { passive: true });
    const o = knopf('alnach', 'ordnen', 'Sortieren', artenSortieren); o.popoverTargetElement = F; // öffnet und schließt es
    const f = neu('div'); f.id = 'alfeld'; f.append(knopf('allupe', 'lupe', 'Suchen', () => artenSucheAuf(true)), s);
    k.append(neu('h1'), f, o, knopf('alzu', 'zu', 'Suche schließen', () => artenSucheAuf(false))); A.append(k, L, F);
  }
  const s = $('alsuche'); if (s.value !== Artenliste.such) s.value = Artenliste.such; A.firstChild.classList.toggle('sucht', !!(Artenliste.auf || Artenliste.such)); artenMalen();
}
