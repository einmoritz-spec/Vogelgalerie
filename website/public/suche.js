// Suche ganz oben im Menü: Arten, Orte und Kategorien in einem Feld. Ein Treffer wirkt wie ein Haken im Filter.
// Gesucht wird in allen Bereichen. Passt ein Treffer nicht zu Bereich und Filtern, die gerade gelten, ersetzt er sie, statt ins Leere zu führen.
const Suche = (() => {
  const da = () => [['art', 'Art'], ['ort', 'Ort'], ['kat', 'Kategorie']].filter(([k]) => filterDa().includes(k) && (k !== 'kat' || S.kat.length || FOTOS.some(f => f.jung)));
  const hinweis = () => da().map(x => x[1]).join(', ').replace(/, ([^,]*)$/, ' oder $1') + ' suchen';
  const fotos = () => FOTOS.filter(f => sichtbar(f) && (seite !== 'tafel' || !ART[f.art].ohne));
  const klein = s => (s || '').toLowerCase();
  function treffer(q) {
    const alle = fotos(), drin = new Set(alle.map(f => f.art)), l = { art: [], ort: [], kat: [] }, dazu = (k, name, werte, hat) => { const m = alle.filter(hat), hier = m.filter(f => passt(f, k)).length; if (m.length) l[k].push({ k, name, werte, erstes: m[0], hier, n: hier || m.length, an: werte.every(v => wahl[k].has(v)) }); };
    const arten = ARTEN.filter(a => drin.has(a.id)), darf = new Set(da().map(x => x[0]));
    if (darf.has('art')) {
      const gruppen = new Map(); for (const a of arten) gruppen.set(a.gruppe, [...(gruppen.get(a.gruppe) || []), a]);
      for (const [g, m] of gruppen) if (m.length > 1 && klein(g).includes(q)) dazu('art', g, m.map(a => a.id), f => ART[f.art].gruppe === g);
      for (const a of arten) if (klein([a.name, a.lat, a.auch, gruppen.get(a.gruppe).length === 1 && a.gruppe].filter(Boolean).join(' ')).includes(q)) dazu('art', a.name, [a.id], f => f.art === a.id);
    }
    if (darf.has('ort')) for (const o of new Set(alle.map(f => f.ort).filter(Boolean))) if (klein(o).includes(q)) dazu('ort', o, [o], f => f.ort === o);
    if (darf.has('kat')) for (const c of [...S.kat, JUNGKAT]) if (klein(c.name).includes(q)) dazu('kat', c.name, [c.id], f => inKat(c, f));
    // Was mit dem Gesuchten anfängt, steht vorn, eine ganze Gruppe vor ihren Arten
    const vorn = t => klein(t.name).startsWith(q); for (const k in l) l[k].sort((a, b) => vorn(b) - vorn(a) || (b.werte.length > 1) - (a.werte.length > 1) || nachName(a.name, b.name)); return l;
  }
  function waehlen(t) {
    if (t.an) for (const v of t.werte) wahl[t.k].delete(v);
    else { if (!t.hier) { leeren(); klasse = seite === 'tafel' ? ART[t.erstes.art].k : ''; } for (const v of t.werte) wahl[t.k].add(v); }
    vogelwahl = null; ['art', 'alben'].includes(seite) ? geh('bilder') : neuzeichnen(); // dort wirken keine Filter
  }
  function teile(q) {
    const l = treffer(q), aus = da().filter(([k]) => l[k].length).flatMap(([k, name]) => [neu('h3', '', name), ...l[k].map(t => haken(t.name, t.an, () => waehlen(t), t.n))]);
    return aus.length ? aus : [neu('p', 'sunix', 'Nichts gefunden.')];
  }
  return { da, hinweis, teile };
})();
