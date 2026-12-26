// Kategorien ordnen: Lebensräume sind vorbelegt, alles lässt sich ändern, umbenennen, löschen und ergänzen
const katAendern = f => aendern(f, { schritt: false, ruhig: true });
// Weicht die Wahl nicht von der Vorgabe ab, wird auch nichts gespeichert
const setzArt = (c, a, an) => { an === !!katVor(c, a) ? delete c.a[a.id] : c.a[a.id] = an ? 1 : 0; }, setzFoto = (c, f, an) => { an === !!katArt(c, ART[f.art]) ? delete c.f[f.id] : c.f[f.id] = an ? 1 : 0; };
function setzGruppe(c, l, an) { const k = gruppeSchl(l[0]); for (const a of l) delete c.a[a.id]; delete c.g[k]; if (l.some(a => !!katVor(c, a) !== an)) c.g[k] = an ? 1 : 0; }
const katFotos = c => FOTOS.filter(f => inKat(c, f));

// Auswahl im Filter
const katListe = q => [...S.kat, ...(FOTOS.some(f => f.jung) || wahl.kat.has(JUNGKAT.id) ? [JUNGKAT] : [])].filter(c => (!q || c.name.toLowerCase().includes(q)) && (wahl.kat.has(c.id) || anzahl('kat', c.id) || !q && !alsGast())).map(c => option('kat', c.id));
function katFuss() { const b = neu('button', 'tk katfuss'); b.innerHTML = I.stift; b.append(neu('span', '', 'Kategorien bearbeiten')); b.onclick = () => { schliess(); katFenster(); }; return b; }

// Chips zum Zuordnen einer Art oder eines einzelnen Fotos
function katChips(ist, tu) {
  const l = neu('div', 'fe'), c = neu('div', 'chips'); l.append(neu('span', '', 'Kategorien'), c);
  const mal = () => c.replaceChildren(...S.kat.map(k => { const an = ist(k), b = neu('button', 'chip' + (an ? ' an' : ''), k.name); b.type = 'button'; b.setAttribute('aria-pressed', an); b.onclick = () => { tu(k, !an); mal(); }; return b; })); mal(); l.mal = mal; l.hidden = !S.kat.length; return l;
}

// Fenster: erst alle Kategorien, dann eine davon im Einzelnen
let katMalen = null;
function katFenster(id) {
  let teil = 'arten', such = '', sicher = false; const f = fenster('Kategorien'); f.classList.add('kat'); aufgeklappt = new Set();
  const sym = (bild, name, tu, k = '') => { const b = neu('button', 'sym ' + k); b.type = 'button'; b.innerHTML = bild; b.title = name; b.setAttribute('aria-label', name); b.onclick = tu; return b; };
  const auf = i => { id = i; teil = 'arten'; such = ''; sicher = false; aufgeklappt = new Set(); mal(); f.querySelector('.katl')?.scrollTo(0, 0); };
  const anlegen = (name, i) => { const c = { id: i || 'x' + Date.now().toString(36), name, g: {}, a: {}, f: {} }; katAendern(s => s.kat.push(c)); auf(c.id); if (!name) f.querySelector('.kname').focus(); };
  // Ohne Namen angefangen und nichts ausgewählt: gleich wieder weg
  const aufraeumen = () => { const c = KAT(id); if (!c || c.name.trim()) return; const leer = !katFotos(c).length; katAendern(s => { if (leer) s.kat = s.kat.filter(x => x !== c); else c.name = 'Ohne Namen'; }); };
  const alle = () => {
    const l = neu('div', 'katl'), n = neu('button', 'tk knew'); n.type = 'button'; n.innerHTML = I.plus; n.append(neu('span', '', 'Neue Kategorie')); n.onclick = () => anlegen('');
    l.append(...S.kat.map(c => { const z = neu('div', 'kz2'), g = sym(I.griff, c.name + ' verschieben', null, 'halter'), b = neu('button', 'kzeile'); z.dataset.id = c.id; b.type = 'button'; b.append(neu('span', '', c.name), neu('span', 'z', katFotos(c).length || '')); b.insertAdjacentHTML('beforeend', I.rechts); b.onclick = () => auf(c.id); g.onpointerdown = e => ziehen(e, l, z); g.onkeydown = e => { const d = { ArrowUp: -1, ArrowDown: 1 }[e.key], i = S.kat.indexOf(c); if (!d || !S.kat[i + d]) return; e.preventDefault(); katAendern(s => { s.kat.splice(i, 1); s.kat.splice(i + d, 0, c); }); mal(); f.querySelector(`[data-id="${c.id}"] .halter`).focus(); }; z.append(g, b); return z; }));
    const fehlt = RAUM.filter(([i]) => !KAT(i)), chips = neu('div', 'chips'); for (const [i, name] of fehlt) { const b = neu('button', 'chip', name); b.type = 'button'; b.onclick = () => { anlegen(name, i); }; chips.append(b); }
    return [neu('h2', '', 'Kategorien'), l, n, ...(fehlt.length ? [chips] : []), knopfreihe(['Fertig', () => f.close(), 'ja'])];
  };
  const eine = c => {
    const kopf = neu('div', 'kkopf'), i = neu('input', 'kname'), weg = neu('button', 'tk weg' + (sicher ? ' rot' : '')); i.value = c.name; i.placeholder = 'Name'; i.setAttribute('aria-label', 'Name der Kategorie'); i.maxLength = 40; i.oninput = () => { c.name = i.value; Speicher.merken(); leiste(); }; i.onkeydown = e => { if (e.key === 'Enter') i.blur(); };
    weg.type = 'button'; weg.innerHTML = I.muell; weg.append(neu('span', '', sicher ? 'Wirklich löschen?' : 'Löschen')); weg.onclick = () => { if (!sicher) { sicher = true; return mal(); } wahl.kat.delete(c.id); katAendern(s => { s.kat = s.kat.filter(x => x !== c); }); id = null; sicher = false; mal(); };
    kopf.append(sym(I.links, 'Alle Kategorien', () => { aufraeumen(); id = null; mal(); }), i);
    const q = such.trim().toLowerCase(), s = neu('div', 'suche'), e = neu('input'); e.type = 'search'; e.id = 'katsuche'; e.value = such; e.placeholder = teil === 'arten' ? 'Art oder Gruppe suchen' : 'Art oder Ort suchen'; e.setAttribute('aria-label', e.placeholder); e.oninput = () => { such = e.value; mal(); }; s.append(e);
    const l = neu('div', 'katl' + (teil === 'fotos' ? ' kfotos' : '')), zahl = neu('span', 'kzahl'), zaehl = () => { const n = katFotos(c), a = new Set(n.map(f => f.art)).size; zahl.textContent = `${a} ${a === 1 ? 'Art' : 'Arten'}, ${n.length} ${n.length === 1 ? 'Bild' : 'Bilder'}`; }; zaehl();
    if (teil === 'arten') for (const k of klassenDa()) {
      const gr = GRUPPEN.map(g => [g, ARTEN.filter(a => a.k === k && a.gruppe === g && (!q || (a.name + ' ' + a.lat + ' ' + g + ' ' + (a.auch || '')).toLowerCase().includes(q))).sort((a, b) => nachName(a.name, b.name))]).filter(x => x[1].length); if (!gr.length) continue; if (klassenDa().length > 1) l.append(neu('h3', '', KLASSEN[k]));
      for (const [g, m] of gr) { const st = teilweise(m, a => katArt(c, a)), einzeln = a => haken(a.name, !!katArt(c, a), () => { katAendern(() => setzArt(c, a, !katArt(c, a))); mal(); }); if (m.length === 1 && !q && ARTEN.filter(a => a.k === k && a.gruppe === g).length === 1) { const h = einzeln(m[0]); h.classList.add('solo'); l.append(h); continue; } l.append(...gruppenzeile('k' + k + g, g, m.length, st, () => { katAendern(() => { if (q) for (const a of m) setzArt(c, a, st !== 1); else setzGruppe(c, m, st !== 1); }); mal(); }, () => m.map(einzeln), q)); }
    } else {
      const fs = FOTOS.filter(f => !q || [ART[f.art].name, ART[f.art].lat, f.ort].join(' ').toLowerCase().includes(q)).sort((a, b) => nachName(ART[a.art].name, ART[b.art].name) || zeitvon(b).localeCompare(zeitvon(a)));
      l.append(...fs.map(x => { const b = neu('button', 'kf'), p = neu('img'), h = neu('i'), an = () => b.setAttribute('aria-pressed', inKat(c, x)); b.type = 'button'; p.loading = 'lazy'; p.src = bildK(x); p.alt = ART[x.art].name; h.innerHTML = I.haken; b.title = [ART[x.art].name, x.ort].filter(Boolean).join(', '); b.append(p, h); an(); b.onclick = () => { katAendern(() => setzFoto(c, x, !inKat(c, x))); an(); zaehl(); }; return b; }));
    }
    if (!l.firstChild) l.append(neu('p', 'nix', 'Nichts gefunden.'));
    const fuss = neu('div', 'kr'), ok = neu('button', 'tk ja', 'Fertig'); ok.type = 'button'; ok.onclick = () => f.close(); fuss.append(weg, zahl, ok);
    return [kopf, wahlreihe([['arten', 'Arten'], ['fotos', 'Einzelne Bilder']], teil, k => { teil = k; such = ''; mal(); f.querySelector('.katl').scrollTo(0, 0); }), s, l, fuss];
  };
  function mal() {
    const alt = f.querySelector('.katl'), hoch = alt?.scrollTop || 0, tippt = document.activeElement?.id === 'katsuche', pos = tippt && document.activeElement.selectionStart, c = id && KAT(id); f.replaceChildren(...(c ? eine(c) : alle())); f.classList.toggle('eine', !!c);
    const l = f.querySelector('.katl'); if (l) l.scrollTop = hoch; if (tippt) { const e = f.querySelector('#katsuche'); e?.focus(); e?.setSelectionRange(pos, pos); }
  }
  // Zeile am Griff an eine andere Stelle ziehen
  function ziehen(e, l, z) {
    if (e.button) return; e.preventDefault(); const g = e.currentTarget; g.setPointerCapture(e.pointerId); z.classList.add('zieht'); let y0 = e.clientY;
    g.onpointermove = x => { let d = x.clientY - y0; const r = z.getBoundingClientRect().height, n = z.nextElementSibling, v = z.previousElementSibling; if (d > r / 2 && n) { n.after(z); y0 += r; d -= r; } else if (d < -r / 2 && v) { v.before(z); y0 -= r; d += r; } z.style.transform = `translateY(${d}px)`; };
    g.onpointerup = g.onpointercancel = () => { g.onpointermove = g.onpointerup = g.onpointercancel = null; z.classList.remove('zieht'); z.style.transform = ''; const reihe = [...l.children].map(x => x.dataset.id); if (reihe.join() !== S.kat.map(c => c.id).join()) katAendern(s => s.kat.sort((a, b) => reihe.indexOf(a.id) - reihe.indexOf(b.id))); };
  }
  katMalen = mal; f.addEventListener('close', () => { katMalen = null; aufgeklappt = new Set(); aufraeumen(); neuzeichnen(); }); mal(); return f;
}
