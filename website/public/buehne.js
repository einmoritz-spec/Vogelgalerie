// Bühne: der große Auftritt oben auf der Startseite. Ein Bild, mehrere im Raster oder eine Galerie zum Wischen, gestaltet vom Besitzer, gleich für alle.
// S.buehne = { an, art, auto (Bilder selbst suchen), fotos, punkt (Ausschnitt je Foto, 0 bis 1), hoehe, rand, titel, text, namen, weiter, doppelt }
const Buehne = { schl: '', i: 0, uhr: 0, ruhe: false, dran: null, wahl: false, such: '' };
const BUEHNE_MAX = { bild: 1, raster: 9, galerie: 12 }, BUEHNE_AUTO = { bild: 1, raster: 5, galerie: 6 };
const buehneStellen = () => offen === 'buehne';
// Zu sehen nur auf der Startseite, nicht wenn gefiltert ist. In einem Bereich bleibt sie stehen und zeigt Bilder daraus, sonst spränge beim Umschalten die ganze Seite
const buehneDa = () => S.buehne.an && S.start.art === 'wand' && seite === 'bilder' && !gefiltert();
// Alle gewählten Fotos, auch die, für die in der jetzigen Form kein Platz ist
const buehneGewaehlt = () => S.buehne.fotos.map(i => FOTO[i]).filter(Boolean);
function buehneFotos() {
  const b = S.buehne, eigen = b.auto ? [] : buehneGewaehlt().slice(0, BUEHNE_MAX[b.art]); if (!b.auto && !klasse) return eigen;
  const hier = f => !klasse || ART[f.art].k === klasse, l = S.reihe.map(i => FOTO[i]).filter(f => f && sichtbar(f) && hier(f)), r = [...new Set([...eigen.filter(hier), ...l.filter(f => quer(f) !== kinoHoch()), ...l.filter(f => quer(f) === kinoHoch())])].slice(0, b.auto ? BUEHNE_AUTO[b.art] : eigen.length);
  return r.length ? r : eigen;
}
// Was oben steht, kann unten wegbleiben. Leer wird die Wand dadurch nie, und ein kleiner Bereich bleibt vollständig.
function ohneBuehne(l) { if (!buehneDa() || S.buehne.doppelt) return l; const oben = new Set(buehneFotos().map(f => f.id)), r = l.filter(f => !oben.has(f.id)); return r.length >= (klasse ? oben.size : 1) ? r : l; }
// Ohne eigenen Ausschnitt sitzt das Tier in der Mitte. Ist es höher als die Bühne, bleibt der Kopf im Bild
function buehnePunkt(f, k) {
  if (S.buehne.punkt[f.id]) return S.buehne.punkt[f.id]; if (!f.bx) return [.5, quer(f) ? .4 : .3]; const [cx, cy, bw, bh] = f.bx, s = Math.max(k.clientWidth / f.w, k.clientHeight / f.h) || 1, v = k.clientHeight / s, b = k.clientWidth / s;
  const oben = bh * 1.12 > v ? cy - bh / 2 - v * .06 : cy - v / 2; return [f.w - b > 1 ? klemm((cx - b / 2) / (f.w - b), 0, 1) : .5, f.h - v > 1 ? klemm(oben / (f.h - v), 0, 1) : .5];
}
const buehneLage = (i, f) => { const [x, y] = buehnePunkt(f, i.parentNode); i.style.objectPosition = `${x * 100}% ${y * 100}%`; };

// Die Großansicht blättert durch beides: erst die Bühne, dann was darunter steht
const mitBuehne = l => buehneDa() ? [...buehneFotos().filter(f => !l.includes(f)), ...l] : l;
// Titel und Zeile unter den Punkten, nur wenn selbst etwas eingetragen ist
const buehneText = () => ['titel', 'text'].map(k => S.buehne[k].trim() || gastWahl()[k].trim());
function buehne() {
  const B = $('buehne'), b = S.buehne, fs = buehneDa() ? buehneFotos() : []; B.hidden = !fs.length; if (B.hidden) { B.replaceChildren(); Buehne.schl = ''; kinoLage(); return; }
  B.className = `b-${b.art} h-${b.hoehe === 'voll' ? 'hoch' : b.hoehe}` + (b.rand ? ' rand' : '') + (buehneStellen() ? ' stellt' : ''); kinoLage(); B.style.setProperty('--ecken', S.ecken + 'px'); B.style.setProperty('--luft', Math.round(Math.min(S.abstand, 24) * (innerWidth <= 700 ? .6 : 1)) + 'px');
  const schl = JSON.stringify([b.art, buehneText(), b.namen, fs.map(f => [f.id, f.k, f.art, ortName(f), ART[f.art].name, ART[f.art].lat])]);
  if (schl !== Buehne.schl) {
    Buehne.schl = schl; Buehne.i = Math.max(0, fs.findIndex(f => f.id === Buehne.dran)); const band = neu('div', 'bband'), n = fs.length, [h, p] = buehneText(), unten = neu('div', 'bunter'); if (h) unten.append(neu('h1', '', h)); if (p) unten.append(neu('p', '', p));
    band.append(...fs.map(f => {
      const k = neu('button', 'bk'), i = neu('img'), name = ART[f.art].name; k.type = 'button'; k.setAttribute('aria-label', name); i.alt = ''; i.draggable = false; k._f = f; k._i = i; k.append(i);
      if (b.art === 'raster' && b.namen) { const d = neu('span', 'drauf fest'), u = neu('span', 'ut'), l = neu('span', 'ut1'); l.append(neu('b', '', name)); u.append(l); d.append(u); k.append(d); }
      if (b.art !== 'raster' && b.namen) { const t = neu('span', 'btext'), a = ART[f.art]; t.append(neu('b', '', ortName(f) || a.name), ...(a.lat ? [neu('i', '', a.lat)] : [])); k.append(t); }
      k.onclick = () => { if (buehneStellen()) return; if (bearbeiten) return buehneAuf(); zeigen(f.id); }; k.addEventListener('pointerdown', e => buehneZiehen(e, k)); return k;
    }));
    const teile = [band];
    if (b.art === 'raster') { const gross = n % 2 && n > 1; band.classList.toggle('gross', !!gross); band.style.setProperty('--sp', gross ? 2 + (n - 1) / 2 : n < 4 ? n : n / 2); band.style.setProperty('--zl', n < 3 ? n : gross ? 2 + (n - 1) / 2 : n / 2); band.classList.toggle('eine', n < 3); }
    if (b.art === 'galerie' && n > 1) {
      for (const [d, bild, name] of [[-1, '<path d="M15 4l-8 8 8 8"/>', 'Vorheriges Bild'], [1, '<path d="M9 4l8 8-8 8"/>', 'Nächstes Bild']]) { const p = neu('button', 'bpf ' + (d < 0 ? 'li' : 're')); p.type = 'button'; p.innerHTML = `<svg viewBox="0 0 24 24">${bild}</svg>`; p.setAttribute('aria-label', name); p.onclick = () => { Buehne.ruhe = true; buehneZu(Buehne.i + d); }; teile.push(p); }
      band.addEventListener('scroll', () => { const i = Math.round(band.scrollLeft / band.clientWidth); if (i !== Buehne.i && fs[i]) { Buehne.i = i; buehnePunkte(); } }, { passive: true });
    }
    if (b.art === 'galerie' && (n > 1 || klasse)) { const p = neu('div', 'bpunkte'); if (n > 1) p.append(...fs.map(() => neu('i'))); teile.push(p); } // im Bereich bleibt die Zeile auch bei einem Bild, damit nichts verrutscht
    B.replaceChildren(...teile, ...(h || p ? [unten] : [])); buehnePunkte();
  }
  for (const k of B.firstChild.querySelectorAll('.bk')) { // erst messen, dann laden: so holt der Browser gleich die passende Größe
    const f = k._f = FOTO[k._f.id], z = Math.ceil(Math.max(k.clientWidth, k.clientHeight * f.w / f.h)) + 'px'; buehneLage(k._i, f); if (k._i.sizes !== z) k._i.sizes = z; const satz = bildSatz(f); if (k._satz !== satz) { k._i.loading = b.art === 'galerie' && k !== k.parentNode.firstChild ? 'lazy' : 'eager'; k._i.srcset = k._satz = satz; } k.classList.toggle('dran', buehneStellen() && b.art === 'raster' && f.id === Buehne.dran);
  }
  if (b.art === 'galerie') { const d = B.firstChild, x = Buehne.i * d.clientWidth; if (Math.abs(d.scrollLeft - x) > 1 && !Buehne.faehrt) d.scrollTo({ left: x, behavior: 'instant' }); }
  kinoLage(); buehneTakt();
}
const buehnePunkte = () => $('buehne').querySelectorAll('.bpunkte i').forEach((p, i) => p.classList.toggle('an', i === Buehne.i));
function buehneZu(i, sanft = true) {
  const d = $('buehne').querySelector('.bband'), n = d?.children.length; if (!n || S.buehne.art !== 'galerie') return; i = (i + n) % n; clearTimeout(Buehne.faehrt); Buehne.faehrt = setTimeout(() => { Buehne.faehrt = 0; }, 900);
  d.scrollTo({ left: i * d.clientWidth, behavior: sanft && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'instant' });
}
// Blättert nur weiter, solange niemand selbst wischt, die Maus darauf steht oder etwas anderes offen ist
function buehneTakt() {
  clearInterval(Buehne.uhr); if (!S.buehne.weiter || S.buehne.art !== 'galerie' || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  Buehne.uhr = setInterval(() => { const B = $('buehne'); if (Buehne.ruhe || B.hidden || document.hidden || offen || bearbeiten || !$('schau').hidden || $('fenster') || B.matches(':hover,:focus-within') || B.getBoundingClientRect().bottom < 120) return; buehneZu(Buehne.i + 1); }, 6000);
}

// ---------- Gestalten ----------
function buehneAendern(f) { f(S.buehne); Speicher.merken(); neuzeichnen(true); }
function buehneAuf() {
  if (S.start.art !== 'wand') return startAuf(); // die Bühne gehört zur Bilderwand
  if (seite !== 'bilder') geh('bilder'); leeren(); klasse = ''; schliess(false); scrollTo(0, 0); Buehne.wahl = false; Buehne.such = ''; auf('buehne', feldAnker()); neuzeichnen(true);
}
// Bei offenem Feld lässt sich jedes Bild auf der Bühne mit Maus oder Finger zurechtrücken
function buehneZiehen(e, k) {
  Buehne.ruhe = true; if (!buehneStellen() || e.button || !e.isPrimary) return; e.preventDefault(); const f = k._f, i = k._i, s = Math.max(k.clientWidth / f.w, k.clientHeight / f.h), ux = f.w * s - k.clientWidth, uy = f.h * s - k.clientHeight, [x, y] = buehnePunkt(f, k); let neuP = null;
  if (Buehne.dran !== f.id) { Buehne.dran = f.id; buehne(); inhalt(); } k.setPointerCapture(e.pointerId);
  const zug = v => { if (v.pointerId !== e.pointerId) return; neuP = [ux > 1 ? klemm(x - (v.clientX - e.clientX) / ux, 0, 1) : x, uy > 1 ? klemm(y - (v.clientY - e.clientY) / uy, 0, 1) : y].map(z => Math.round(z * 1000) / 1000); S.buehne.punkt[f.id] = neuP; buehneLage(i, f); };
  const ende = v => { if (v.pointerId !== e.pointerId) return; k.removeEventListener('pointermove', zug); k.removeEventListener('pointerup', ende); k.removeEventListener('pointercancel', ende); if (neuP) Speicher.merken(); };
  k.addEventListener('pointermove', zug); k.addEventListener('pointerup', ende); k.addEventListener('pointercancel', ende);
}
// Wer von Hand etwas ändert, übernimmt zuerst die automatisch gewählten Bilder
function buehneEigen(b) { if (!b.auto) return; b.fotos = buehneFotos().map(f => f.id); b.auto = false; }
function buehneWahl() {
  const b = S.buehne, max = BUEHNE_MAX[b.art], q = Buehne.such.trim().toLowerCase(), s = neu('div', 'suche'), e = neu('input'), g = neu('div', 'kfotos'), zahl = neu('span'), u = neu('div', 'wfuss'), ok = neu('button', 'ja', 'Fertig');
  const zaehl = () => { const n = buehneFotos().length; zahl.textContent = b.art === 'bild' ? '1 Bild' : `${n} von höchstens ${max}`; };
  const malen = () => {
    const q = Buehne.such.trim().toLowerCase(), fs = FOTOS.filter(f => !q || [ART[f.art].name, ART[f.art].lat, ART[f.art].gruppe, f.ort].join(' ').toLowerCase().includes(q)).sort((a, c) => nachName(ART[a.art].name, ART[c.art].name) || zeitvon(c).localeCompare(zeitvon(a)));
    const drin = f => buehneFotos().includes(f), zeichen = () => { for (const k of g.querySelectorAll('.kf')) k.setAttribute('aria-pressed', drin(FOTO[k.dataset.id])); zaehl(); };
    g.replaceChildren(...(fs.length ? fs.map(f => { const k = neu('button', 'kf'), i = neu('img'), h = neu('i'); k.type = 'button'; k.dataset.id = f.id; i.loading = 'lazy'; i.src = bildK(f); i.alt = ART[f.art].name; h.innerHTML = I.haken; k.title = [ART[f.art].name, f.ort].filter(Boolean).join(', '); k.append(i, h);
      k.onclick = () => { const an = drin(f); if (an && buehneFotos().length < 2) return melden('Ein Bild muss bleiben.'); if (!an && b.art !== 'bild' && buehneFotos().length >= max) return melden(`Mehr als ${max} passen nicht.`); buehneEigen(b); b.fotos = b.fotos.filter(x => x !== f.id && FOTO[x]); if (!an) b.art === 'bild' ? b.fotos.unshift(f.id) : b.fotos.push(f.id); Buehne.dran = an ? null : f.id; Speicher.merken(); liste = holen(); buehne(); wand(true); zeichen(); }; return k; }) : [neu('p', 'nix', 'Nichts gefunden.')])); zeichen();
  };
  e.id = 'bsuche'; e.type = 'search'; e.placeholder = 'Art oder Ort suchen'; e.setAttribute('aria-label', e.placeholder); e.value = Buehne.such; e.oninput = () => { Buehne.such = e.value; malen(); }; s.append(e); malen(); ok.onclick = () => { Buehne.wahl = false; inhalt(); $('feld').scrollTop = 0; }; u.append(zahl, ok); return [s, g, u];
}
PFELD.buehne = () => {
  const b = S.buehne; if (Buehne.wahl) return buehneWahl(); const teile = [schalter('Bühne', b.an, () => buehneAendern(b => { b.an = !b.an; }))], tk = (bild, name, tu, aus) => { const k = neu('button', 'tk'); k.type = 'button'; k.innerHTML = bild; k.append(neu('span', '', name)); k.disabled = !!aus; k.onclick = tu; return k; };
  const fuss = () => { const u = neu('div', 'wfuss'), j = neu('button', 'ja', 'Fertig'); j.onclick = () => schliess(); u.append(neu('span'), j); return u; };
  if (!b.an || !FOTOS.length) return [...teile, fuss()]; const fs = buehneFotos(), text = (name, k, max) => { const [l, i] = zeileFeld(name, 'text', b[k]); i.maxLength = max; i.placeholder = b[k] ? '' : buehneText()[k === 'titel' ? 0 : 1]; i.oninput = () => { b[k] = i.value; Speicher.merken(); buehne(); }; return l; };
  teile.push(wahlreihe([['bild', 'Ein Bild', '<svg viewBox="0 0 24 24" class="i24"><path d="M3 5h18v14H3z"/></svg>'], ['raster', 'Raster', I.mosaik], ['galerie', 'Galerie', '<svg viewBox="0 0 24 24" class="i24"><path d="M6 5h12v11H6zM2.500 7.500v6M21.500 7.500v6"/><path d="M9 20h.01M12 20h.01M15 20h.01"/></svg>']], b.art, k => buehneAendern(b => { b.art = k; Buehne.i = 0; }), 'bilder'));
  teile.push(neu('h3', '', 'Bilder'), wahlreihe([['auto', 'Automatisch'], ['eigen', 'Selbst wählen']], b.auto ? 'auto' : 'eigen', k => { if (k === 'eigen') { Buehne.wahl = b.auto && !buehneGewaehlt().length; } buehneAendern(b => { if (k === 'auto') b.auto = true; else if (buehneGewaehlt().length) b.auto = false; else buehneEigen(b); }); $('feld').scrollTop = 0; }));
  const st = streifen('', fs.map(f => ({ bild: bildK(f), name: ART[f.art].name, an: f.id === Buehne.dran, tu: () => { Buehne.dran = Buehne.dran === f.id ? null : f.id; buehneZu(fs.indexOf(f)); buehne(); inhalt(); } }))); teile.push(st);
  const d = fs.findIndex(f => f.id === Buehne.dran), z = neu('div', 'kz btun');
  if (!b.auto) {
    if (d >= 0 && b.art !== 'bild') { const rueck = n => buehneAendern(b => { const l = buehneGewaehlt().map(f => f.id), [x] = l.splice(d, 1); l.splice(d + n, 0, x); b.fotos = l; }); z.append(tk(I.links, 'Vor', () => rueck(-1), !d), tk(I.rechts, 'Zurück', () => rueck(1), d === fs.length - 1), tk(I.kreuz, 'Weg', () => { const id = Buehne.dran; Buehne.dran = null; buehneAendern(b => { b.fotos = b.fotos.filter(x => x !== id); }); }, fs.length < 2)); }
    else z.append(tk(I.plus, 'Bilder wählen', () => { Buehne.wahl = true; inhalt(); $('feld').scrollTop = 0; }));
  }
  if (z.firstChild) teile.push(z); teile.push(neu('p', 'bhin', 'Bild auf der Bühne ziehen: Ausschnitt'));
  teile.push(neu('h3', '', 'Höhe'), wahlreihe([['flach', 'Flach'], ['mittel', 'Mittel'], ['hoch', 'Hoch'], ['voll', 'Voll']], b.hoehe, k => buehneAendern(b => { b.hoehe = k; })), neu('h3', '', 'Breite'), wahlreihe([[false, 'Randlos'], [true, 'Mit Rand']], b.rand, k => buehneAendern(b => { b.rand = k; })));
  const t = neu('div', 'btexte'); t.append(text('Titel', 'titel', 60), text('Text darunter', 'text', 160)); teile.push(neu('h3', '', 'Schrift'), t, schalter('Artnamen', b.namen, () => buehneAendern(b => { b.namen = !b.namen; })));
  if (b.art === 'galerie') teile.push(schalter('Von selbst blättern', b.weiter, () => { Buehne.ruhe = false; buehneAendern(b => { b.weiter = !b.weiter; }); })); teile.push(schalter('Bilder auch unten zeigen', b.doppelt, () => buehneAendern(b => { b.doppelt = !b.doppelt; })), fuss()); return teile;
};
