// Was ein Freigabe-Link zeigt: alles, ganze Bereiche, Orte oder einzelne Bilder. Was davon hinausgeht, entscheidet der Server (src/auswahl.js).
const auswahlFotos = w => { const l = FOTOS.filter(f => sichtbar(f) && (w?.f || !gastZu(f.id))); return !w ? l : w.k ? l.filter(f => w.k.includes(ART[f.art].k)) : w.ort ? l.filter(f => w.ort.includes(f.ort)) : l.filter(f => w.f.includes(f.id)); };
const bilderZahl = n => n + (n === 1 ? ' Bild' : ' Bilder');
function auswahlText(w) { if (!w) return 'Alles'; const l = w.k ? w.k.map(k => KLASSEN[k]) : w.ort; return !l ? bilderZahl(auswahlFotos(w).length) : l.length > 2 ? l[0] + ' + ' + (l.length - 1) : l.join(' und '); }
// Baustein fürs Fenster „Neuer Link“. geaendert() meldet, dass sich die Auswahl geändert hat; wert() gibt null für alles, undefined wenn noch nichts gewählt ist
function auswahlWahl(geaendert) {
  let art = '', such = ''; const drin = { k: new Set(), ort: new Set(), f: new Set() }, d = neu('div', 'awahl');
  const wert = () => !art ? null : drin[art].size ? { [art]: [...drin[art]] } : undefined, dreh = (s, x) => { s.has(x) ? s.delete(x) : s.add(x); };
  const orte = [...new Set(FOTOS.filter(sichtbar).map(f => f.ort).filter(Boolean))].sort(nachName), bereiche = Object.keys(KLASSEN).filter(k => FOTOS.some(f => sichtbar(f) && ART[f.art].k === k));
  const sucher = (t, malen) => { const s = neu('div', 'suche'), i = neu('input'); i.type = 'search'; i.placeholder = t; i.setAttribute('aria-label', t); i.value = such; i.oninput = () => { such = i.value; malen(); }; s.append(i); return s; };
  const passtSuche = x => !such.trim() || x.toLowerCase().includes(such.trim().toLowerCase()), fertig = () => { zahl.textContent = wert() ? bilderZahl(auswahlFotos(wert()).length) + (art === 'f' ? '' : ', neue kommen dazu') : art ? 'Noch nichts gewählt' : bilderZahl(auswahlFotos(null).length); geaendert(); };
  const zahl = neu('p', 'azahl');
  const haekchen = (l, name) => { const g = neu('div', 'aliste'), malen = () => { const m = l.filter(x => passtSuche(name(x))); g.replaceChildren(...(m.length ? m.map(x => { const h = haken(name(x), drin[art].has(x), () => { dreh(drin[art], x); h.setAttribute('aria-checked', drin[art].has(x)); fertig(); }, auswahlFotos({ [art]: [x] }).length); h.type = 'button'; return h; }) : [neu('p', 'nix', 'Nichts gefunden.')])); }; malen(); return [...(l.length > 8 ? [sucher('Ort suchen', malen)] : []), g]; };
  const bilder = () => {
    const g = neu('div', 'kfotos aliste'), alle = neu('button', 'tk aalle'); alle.type = 'button'; let da = [];
    const zeichen = () => { for (const k of g.querySelectorAll('.kf')) k.setAttribute('aria-pressed', drin.f.has(k.dataset.id)); alle.textContent = da.length && da.every(f => drin.f.has(f.id)) ? 'Keine' : such.trim() ? 'Alle gefundenen' : 'Alle'; alle.disabled = !da.length; fertig(); };
    const malen = () => {
      da = FOTOS.filter(f => sichtbar(f) && passtSuche([ART[f.art].name, ART[f.art].lat, ART[f.art].gruppe, f.ort, f.jahr].join(' '))).sort((a, b) => nachName(ART[a.art].name, ART[b.art].name) || zeitvon(b).localeCompare(zeitvon(a)));
      g.replaceChildren(...(da.length ? da.map(f => { const k = neu('button', 'kf'), i = neu('img'), h = neu('i'); k.type = 'button'; k.dataset.id = f.id; i.loading = 'lazy'; i.src = bildK(f); i.alt = ART[f.art].name; h.innerHTML = I.haken; k.title = [ART[f.art].name, f.ort].filter(Boolean).join(', '); k.append(i, h); k.onclick = () => { dreh(drin.f, f.id); zeichen(); }; return k; }) : [neu('p', 'nix', 'Nichts gefunden.')])); zeichen();
    };
    alle.onclick = () => { const weg = da.every(f => drin.f.has(f.id)); for (const f of da) weg ? drin.f.delete(f.id) : drin.f.add(f.id); zeichen(); };
    const z = neu('div', 'asuch'); z.append(sucher('Art oder Ort suchen', malen), alle); malen(); return [z, g];
  };
  const mal = () => {
    d.replaceChildren(neu('span', 'akopf', 'Zeigt'), wahlreihe([['', 'Alles'], ...(bereiche.length > 1 ? [['k', 'Bereiche']] : []), ...(orte.length ? [['ort', 'Orte']] : []), ['f', 'Bilder']], art, k => { art = k; such = ''; mal(); }), ...(art === 'k' ? haekchen(bereiche, k => KLASSEN[k]) : art === 'ort' ? haekchen(orte, o => o) : art === 'f' ? bilder() : []), zahl); d.closest('#fenster')?.classList.toggle('weit', art === 'f'); fertig();
  };
  mal(); return { teil: d, wert };
}
