// Gästeansicht: Der Besitzer stellt ein, was alle anderen sehen, und zwar auf der Seite selbst, die dabei aussieht wie bei ihnen.
// Gespeichert im Stand unter gast = { an, name, titel, text, filter, ansicht, reiche, tafel, karte, zahl, mehr, neue, sicht }.
// sicht = eigene Fassung der Felder aus SICHT. Solange an nicht gesetzt ist, sehen Gäste dieselbe Ansicht wie der Besitzer.
// Beim Einstellen ist S eine Sicht auf Echt, die diese Felder aus gast.sicht nimmt. Dadurch arbeiten Anordnen, Bühne und „Aussehen“ von selbst für die Gäste.
// Was Gäste wirklich bekommen, entscheidet der Server (gastStand und gastDarf in src/auswahl.js).
const SICHT = ['thema', 'ut', 'layout', 'format', 'gross', 'abstand', 'ecken', 'sort', 'gruppe', 'saat', 'reihe', 'groesse', 'schnitt', 'weg', 'buehne', 'start'], SICHTDA = new Set(SICHT);
// an = der Besitzer sieht gerade die Gästeansicht, fotos = alle seine Fotos (FOTOS enthält dann nur die für Gäste), alle = Bilder auf der Startseite ohne Grenze
const Gast = { an: false, fotos: null, alle: 0, mehr: false, wahl: false, such: '', klasse: '', sicher: false };
const alsGast = () => Gast.an || !besitzer();
// Was für den gilt, der gerade schaut. Der Besitzer selbst hat keine Grenzen
const gastWahl = () => alsGast() ? S.gast : GRUND.gast;
const NAME = 'Moritz Müller', filterDa = () => ['art', 'kat', 'cm', 'ort', 'zeit'].filter(k => gastWahl().filter[k]);
const startseite = () => seite === 'bilder' && !klasse && !gefiltert();
const tafelDa = () => !alsGast() || S.gast.tafel && ARTEN.some(a => tafelfotos(a).length); // ohne Tiere darauf etwa bei einem Link nur für Landschaften

// ---------- Stand ----------
const sichtVon = s => kopie({ ...Object.fromEntries(SICHT.map(k => [k, s[k]])), weg: [] }); // was der Besitzer für sich ausblendet, bleibt für Gäste sowieso weg
const gastSicht = () => Echt.gast.sicht ||= sichtVon(Echt);
const gastBlick = () => new Proxy(Echt, { get: (t, k) => SICHTDA.has(k) ? gastSicht()[k] : t[k], set: (t, k, v) => { (SICHTDA.has(k) ? gastSicht() : t)[k] = v; return true; } });
// Neue Fotos kommen nach vorn, auf Wunsch aber erst einmal verborgen
function sichtDazu(g, s, da) { const fehlt = GRUND.reihe.filter(i => !s.reihe.includes(i)); s.reihe = [...fehlt, ...s.reihe.filter(da)]; s.weg = [...s.weg.filter(da), ...(g.neue ? [] : fehlt.filter(i => !s.weg.includes(i)))]; }
function gastErgaenzt(g, da) {
  const n = { ...kopie(GRUND.gast), ...(g || {}) }; n.filter = { ...GRUND.gast.filter, ...n.filter }; if (!n.an && n.ansicht === true) n.ansicht = 'thema'; /* „Alles“ gilt nur, wenn der Besitzer es selbst eingestellt hat */ if (!n.sicht) return n;
  const s = n.sicht = { ...sichtVon(GRUND), ...kopie(n.sicht) }; s.ut = { ...GRUND.ut, ...s.ut }; s.buehne = { ...kopie(GRUND.buehne), ...s.buehne }; s.start = startVoll(s.start); sichtDazu(n, s, da); return n;
}
// Dieselbe Regel wie gastDarf auf dem Server: Ausgeblendetes bleibt nur in „Echte Größe“ und auf der von Hand bestückten Bühne. Was für Gäste abgewählt ist, fehlt überall
function gastFotos(l) {
  const s = gastSicht(), zu = new Set(s.weg), weg = new Set(Echt.weg), da = l.filter(f => !zu.has(f.id)); if (!weg.size) return da;
  const t = Echt.gast.tafel ? Echt.tafel.fotos : {}, zeigt = new Set(Object.values(t).flat()), dran = new Set(Object.keys(t)); if (s.buehne.an && !s.buehne.auto && s.start.art === 'wand') for (const i of s.buehne.fotos) zeigt.add(i);
  if (Echt.gast.tafel) { const erst = new Set(); for (const f of da) { const k = (f.jung ? 'j:' : 'a:') + f.art; if (f.t && f.ok && !f.ab && !dran.has(f.art) && !erst.has(k)) { erst.add(k); zeigt.add(f.id); } } }
  return da.filter(f => !weg.has(f.id) || zeigt.has(f.id));
}
// Aus datenSetzen: alle Fotos des Besitzers, auch wenn FOTOS gerade nur die der Gäste enthält
function gastAlle(fotos) {
  if (!Gast.an) return fotos || FOTOS; if (fotos) return Gast.fotos = fotos;
  const m = new Map(FOTOS.map(f => [f.id, f])), alt = new Set(Gast.fotos.map(f => f.id)); return Gast.fotos = [...FOTOS.filter(f => !alt.has(f.id)), ...Gast.fotos.map(f => m.get(f.id) || f)];
}
// Bilder, die Gäste ohne eigene Auswahl nicht bekommen, für die Zahlen im Fenster „Neuer Link“
const gastZu = id => !!Echt.gast.an && !!Echt.gast.sicht?.weg.includes(id);

// ---------- Ein und aus ----------
function gastAuf() {
  if (!besitzer() || Gast.an) return; if (bearbeiten) umschalten(false); schliess(false); const g = Echt.gast; if (!g.an) g.sicht = sichtVon(Echt);
  Gast.an = true; Gast.fotos = FOTOS; Gast.wahl = Gast.mehr = Gast.sicher = false; Gast.such = Gast.klasse = ''; S = gastBlick(); Verlauf.length = 0; leeren(); klasse = ''; datenSetzen({}); geh('bilder'); gastFeld();
}
function gastEnde() {
  if (!Gast.an) return; if (bearbeiten) umschalten(false); schliess(false); datenSetzen({}); FOTOS = Gast.fotos; Gast.an = false; Gast.fotos = null; Gast.mehr = false; S = Echt; if (!S.gast.an) delete S.gast.sicht;
  Verlauf.length = 0; leeren(); klasse = ''; datenSetzen({}); geh('bilder');
}
function gastFeld() { if (seite !== 'bilder') geh('bilder'); leeren(); klasse = ''; Gast.wahl = Gast.sicher = false; schliess(false); scrollTo(0, 0); auf('gast', feldAnker()); neuzeichnen(true); }
// Felder ohne eigenen Knopf hängen am Menü
const feldAnker = () => $('k-menue') || $('kopf');
function gastAendern(f, ruhig = true) { f(S.gast); Speicher.merken(); neuzeichnen(ruhig); }

// ---------- Rahmen der Seite ----------
function gastRahmen() {
  const K = document.body.classList, g = gastWahl(), name = g.name.trim() || NAME, heim = unterseite(seite) ? 'Zurück' : name; K.toggle('unterseite', unterseite(seite)); K.toggle('mein', !alsGast()); K.toggle('gast', !besitzer()); K.toggle('gastsicht', Gast.an); document.querySelector('[data-geh=tafel]').hidden = !tafelDa();
  if ($('heim').textContent !== heim) $('heim').textContent = heim; document.title = name; logoRahmen();
  let l = $('gastleiste'); if (!Gast.an) l?.remove(); else {
    if (!l) { l = neu('div'); l.id = 'gastleiste'; document.body.append(l); } const k = (name, tu, art = '') => { const b = neu('button', 'tk ' + art, name); b.type = 'button'; b.onclick = tu; return b; };
    l.replaceChildren(neu('span', '', 'Das sehen Gäste'), k('Einstellen', gastFeld, offen === 'gast' ? 'an' : ''), ...(seite === 'bilder' ? [k('Anordnen', () => umschalten(true))] : []), k('Beenden', gastEnde, 'ja'));
  }
  let f = $('gastraus'); const raus = !besitzer() && !g.ansicht; if (!raus) f?.remove(); else if (!f) { f = neu('button', '', 'Abmelden'); f.id = 'gastraus'; f.type = 'button'; f.onclick = abmelden; document.querySelector('main').append(f); }
}
// Startseite: nur die ersten Bilder, der Rest auf Knopfdruck
function gastGrenze(l) { Gast.alle = l.length; const n = alsGast() && startseite() && !Gast.mehr ? S.gast.zahl : 0; return n > 0 && n < l.length ? l.slice(0, n) : l; }
function gastKnopf() { const b = $('gastmehr'), n = Gast.alle; b.hidden = !(alsGast() && startseite() && S.gast.mehr && liste.length < n); b.textContent = `Alle ${n} Bilder`; b.onclick = () => { Gast.mehr = true; neuzeichnen(true); }; }
function gastTitel(T) { const g = gastWahl(), h = g.titel.trim(), t = g.text.trim(); if (!startseite() || !h && !t || buehneDa() && buehneFotos().length) return false; /* mit Bühne steht beides unter dem Bild */ T.hidden = false; T.replaceChildren(...(h ? [neu('h1', '', h)] : []), ...(t ? [neu('p', '', t)] : [])); return true; }

// ---------- Einstellen ----------
function gastBilder() {
  const s = neu('div', 'suche'), e = neu('input'), c = neu('div', 'chips'), g = neu('div', 'kfotos'), zahl = neu('span'), u = neu('div', 'wfuss'), ok = neu('button', 'ja', 'Fertig'), alle = neu('button', 'tk gastalle'), l = Gast.fotos.filter(f => !Echt.weg.includes(f.id)), da = Object.keys(KLASSEN).filter(k => l.some(f => ALLEID[f.art].k === k)); let fs = [];
  const an = f => !S.weg.includes(f.id), setz = (l, zeigen) => { const m = new Set(l.map(f => f.id)); S.weg = S.weg.filter(i => !m.has(i)); if (!zeigen) S.weg.push(...m); Speicher.merken(); neuzeichnen(true); };
  const zeichen = () => { for (const k of g.querySelectorAll('.kf')) k.setAttribute('aria-pressed', an(k._f)); alle.textContent = fs.length && fs.every(an) ? 'Alle abwählen' : 'Alle auswählen'; alle.disabled = !fs.length; zahl.textContent = `${l.filter(an).length} von ${l.length}`; };
  const malen = () => {
    const q = Gast.such.trim().toLowerCase(), A = f => ALLEID[f.art]; fs = l.filter(f => (!Gast.klasse || A(f).k === Gast.klasse) && (!q || [A(f).name, A(f).lat, A(f).gruppe, f.ort].join(' ').toLowerCase().includes(q))).sort((a, b) => nachName(A(a).name, A(b).name) || zeitvon(b).localeCompare(zeitvon(a)));
    c.replaceChildren(...['', ...da].map(k => { const an = Gast.klasse === k, b = neu('button', 'chip' + (an ? ' an' : ''), k ? KLASSEN[k] : 'Alle'); b.type = 'button'; b.setAttribute('aria-pressed', an); b.onclick = () => { Gast.klasse = k; malen(); }; return b; }));
    g.replaceChildren(...(fs.length ? fs.map(f => { const k = neu('button', 'kf'), i = neu('img'), h = neu('i'); k.type = 'button'; k._f = f; i.loading = 'lazy'; i.src = bildK(f); i.alt = A(f).name; h.innerHTML = I.haken; k.title = [A(f).name, f.ort].filter(Boolean).join(', '); k.append(i, h); k.onclick = () => { setz([f], !an(f)); }; return k; }) : [neu('p', 'nix', 'Nichts gefunden.')])); zeichen();
  };
  e.id = 'gsuche'; e.type = 'search'; e.placeholder = 'Art oder Ort suchen'; e.setAttribute('aria-label', e.placeholder); e.value = Gast.such; e.oninput = () => { Gast.such = e.value; malen(); }; s.append(e); c.hidden = da.length < 2; alle.type = ok.type = 'button'; alle.onclick = () => setz(fs, !fs.every(an)); ok.onclick = () => { Gast.wahl = false; inhalt(); $('feld').scrollTop = 0; }; u.append(zahl, alle, ok); malen(); Gast.zeichen = zeichen; return [s, c, g, u];
}
function gastTeile() {
  const g = S.gast, zeile = (name, z, tu) => { const b = neu('button', 'kzeile'); b.type = 'button'; b.append(neu('span', '', name), neu('span', 'z', z)); b.insertAdjacentHTML('beforeend', I.rechts); b.onclick = tu; return b; };
  // Beim Tippen bleibt das Feld stehen, nur die Seite dahinter ändert sich
  const text = (name, k, max, hin) => { const [l, i] = zeileFeld(name, 'text', g[k]); i.maxLength = max; if (hin) i.placeholder = hin; i.oninput = () => { S.gast[k] = i.value; Speicher.merken(); gastRahmen(); wand(true); }; return l; };
  const auswahl = (name, o, ist, tu) => { const l = neu('label', 'fe'), s = neu('select'); for (const [k, n] of o) { const x = neu('option', '', n); x.value = k; s.append(x); } s.value = ist; s.onchange = () => tu(s.value); l.append(neu('span', '', name), s); return l; };
  const da = Gast.fotos.filter(f => !Echt.weg.includes(f.id)), n = da.filter(f => !S.weg.includes(f.id)).length, um = (name, k) => schalter(name, g[k], () => gastAendern(g => { g[k] = !g[k]; })), t = neu('div', 'btexte'), r = neu('div', 'btexte'), c = neu('div', 'chips');
  t.append(text('Name im Browser-Tab', 'name', 30, NAME), text('Titel', 'titel', 60), text('Text dazu', 'text', 160));
  const max = Math.max(1, Math.min(Gast.alle, 100)), zahl = klemm(g.zahl || 12, 1, max);
  r.append(auswahl('Reihenfolge', Object.entries(SORT), S.sort, k => still(s => { if (k === 'zufall') s.saat++; if (s.layout === 'frei' && k !== 'eigen') s.layout = 'mosaik'; s.sort = k; })), auswahl('Zwischenüberschriften', [['', 'Keine'], ['art', 'Art'], ['kat', 'Kategorie'], ['ort', 'Ort'], ['zeit', 'Zeit']], S.gruppe, k => still(s => { s.gruppe = k; if (k && s.layout === 'frei') s.layout = 'mosaik'; })));
  for (const [k, name] of [...Object.entries(FNAME), ['sort', 'Sortieren']]) { const b = neu('button', 'chip' + (g.filter[k] ? ' an' : ''), name); b.type = 'button'; b.setAttribute('aria-pressed', !!g.filter[k]); b.onclick = () => gastAendern(g => { g.filter[k] = !g.filter[k]; }); c.append(b); }
  const u = neu('div', 'wfuss'), wie = neu('button', 'tk', Gast.sicher ? 'Wirklich alles?' : 'Wie bei mir'), ok = neu('button', 'ja', 'Fertig'); wie.type = ok.type = 'button'; wie.disabled = !g.an; wie.title = 'Gäste sehen wieder dieselbe Ansicht wie du'; ok.onclick = () => schliess();
  wie.onclick = () => { if (!Gast.sicher) { Gast.sicher = true; return inhalt(); } Gast.sicher = false; Speicher.merken(); Echt.gast = kopie(GRUND.gast); Verlauf.length = 0; neuzeichnen(); }; u.append(wie, ok);
  return [zeile('Startseite', startName(), startAuf), ...(S.start.art === 'wand' ? [zeile('Bühne', S.buehne.an ? 'An' : 'Aus', buehneAuf)] : []), neu('h3', '', 'Überschrift'), t,
    neu('h3', '', 'Bilder'), zeile('Welche Bilder', `${n} von ${da.length}`, () => { Gast.wahl = true; inhalt(); $('feld').scrollTop = 0; }), zeile('Reihenfolge und Größe einzeln', '', () => umschalten(true)), um('Neue Bilder gleich zeigen', 'neue'),
    neu('h3', '', S.start.art === 'wand' ? 'Auf der Startseite' : 'Bilderwand darunter'), wahlreihe([[false, 'Alle Bilder'], [true, 'Nur die ersten']], g.zahl > 0, k => gastAendern(g => { Gast.mehr = false; g.zahl = k ? Math.min(12, max) : 0; })), ...(g.zahl > 0 ? [schieber('Anzahl', 1, max, 1, zahl, v => { Gast.mehr = false; S.gast.zahl = v; Speicher.merken(); liste = holen(); wand(true); }, v => v), um('Knopf „Alle Bilder“', 'mehr')] : []),
    um('Neues seit letztem Besuch', 'neues'), neu('h3', '', 'Farbe'), themaReihe(), ...aussehenTeile(), r,
    neu('h3', '', 'Filter'), c,
    neu('h3', '', 'Gäste dürfen'), um('Bereiche wählen', 'reiche'), um('Artenliste ansehen', 'liste'), um('Größenvergleich ansehen', 'tafel'), um('Karte ansehen, Orte nur ungefähr', 'karte'), herzSchalter('Herzen geben'), neu('h3', '', 'Aussehen umstellen'), wahlreihe([[false, 'Nichts'], ['thema', 'Hell/Dunkel'], [true, 'Alles']], g.ansicht, k => gastAendern(g => { g.ansicht = k; })), u];
}
