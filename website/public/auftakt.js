// Auftakt: womit die Startseite beginnt. Bilderwand (mit oder ohne Bühne), Käfer bis Schwan, Jahreskreis oder Farben, eingestellt vom Besitzer, für Gäste getrennt.
// S.start = { art, darunter, groesse, jahr, farben }, siehe GRUND in stand.js. Jede Art steht in einer eigenen Datei auftakt-<art>.js und trägt sich in Auftakte ein:
// { name, bild, fehlt(), schl() (was außer den Einstellungen neu zeichnen lässt), bauen(E, M) gibt weg() zum Aufräumen zurück, feld() }
const Auftakte = {}, Auf = { schl: '', weg: null, wahl: false, such: '', uhr: 0 };
const auftaktRuhig = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const auftaktDa = () => startseite() && !bearbeiten && Auftakte[S.start.art] && !Auftakte[S.start.art].fehlt() ? S.start.art : '';
// Fotos in der eigenen Reihenfolge, ohne Ausgeblendetes
const auftaktFotos = () => { const r = new Map(S.reihe.map((id, i) => [id, i])); return FOTOS.filter(sichtbar).sort((a, b) => r.get(a.id) - r.get(b.id)); };
// Schirmfassung: die kleinste, die für so viele Punkte Breite reicht
const auftaktBild = (f, breit) => breit <= stufe(f, 800) * 1.15 ? bildK(f) : f.m && breit <= stufe(f, 1600) * 1.15 ? `/bild/${f.id}/${f.m}` : f.d ? `/bild/${f.id}/${f.d}` : bildG(f);
const farbeVon = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

function auftakt() {
  const A = $('auftakt'), art = auftaktDa(), K = document.body.classList, R = document.documentElement, alt = A.hidden ? 0 : A.offsetHeight, papier = art === 'groesse' && S.start.groesse.grund === 'papier';
  if (papier) R.dataset.auftakt = 'papier'; else delete R.dataset.auftakt; K.toggle('aufohne', !!art && !S.start.darunter || art === 'farben' && auftaktFotos().length <= S.start.farben.zahl);
  const T = $('titel'), wo = art ? A : $('bilder'); if (T.parentNode !== wo) wo.prepend(T);
  if (!art) { if (Auf.weg) { Auf.weg(); Auf.weg = null; $('aufbau').replaceChildren(); const y = scrollY; A.hidden = true; if (y > alt && seite === 'bilder') scrollTo(0, y - alt); } A.hidden = true; Auf.schl = ''; return; }
  A.hidden = false; A.className = 'a-' + art; const M = auftaktMass(), schl = JSON.stringify([art, S.start[art], S.start.darunter, S.thema, R.dataset.thema, M, kurzwert(JSON.stringify([auftaktFotos().map(f => [f.id, f.k, f.t, f.art]), Auftakte[art].schl?.()]))]); if (schl === Auf.schl) return;
  Auf.schl = schl; Auf.weg?.(); const E = $('aufbau'); E.replaceChildren(); E.removeAttribute('style'); Auf.weg = Auftakte[art].bauen(E, M);
}
// Höhe wie beim Laden, damit am Handy nichts springt, wenn die Leiste des Browsers verschwindet
function auftaktMass() {
  const p = neu('i', 'aufprobe'); document.body.append(p); const h = p.offsetHeight; p.remove(); const st = getComputedStyle(document.documentElement);
  return { W: $('auftakt').clientWidth, H: h, kopf: $('kopf').offsetHeight, fuss: mobil() ? parseFloat(st.getPropertyValue('--fusspx')) || document.querySelector('nav').offsetHeight : 0, eng: innerWidth <= 760 };
}
{ let u = 0; addEventListener('resize', () => { clearTimeout(u); u = setTimeout(() => { if (Auf.weg) auftakt(); }, 140); }); }
const auftaktZurWand = () => { const R = $('reiche'), z = R.hidden ? $('bilder') : R; scrollTo({ top: z.getBoundingClientRect().top + scrollY - $('kopf').offsetHeight, behavior: 'instant' }); };
// Tasten gelten der Startseite nur, wenn nichts anderes offen ist und sie zu sehen ist
const auftaktTaste = e => $('schau').hidden && !hochAn && !document.querySelector('dialog[open]') && !e.target.closest?.('input,textarea,select,#feld,#dock') && !e.ctrlKey && !e.metaKey && !e.altKey && $('aufbau').getBoundingClientRect().bottom > innerHeight * .4;

// ---------- Kleine Fassungen: quadratischer Ausschnitt ums Tier und fünf Hauptfarben, im Browser gerechnet ----------
const KLEIN = 200, Klein = { da: new Map(), warten: [], laeuft: 0, farben: null, uhr: 0 };
const FARBSTAND = 1; // erhöhen, wenn sich hauptfarben() ändert
function farbSpeicher() { if (!Klein.farben) { try { const d = JSON.parse(localStorage.getItem('natur-farben')); Klein.farben = d?.v === FARBSTAND ? d.l : {}; } catch { Klein.farben = {}; } } return Klein.farben; }
const farbenVon = f => farbSpeicher()[f.id + '/' + f.k];
function farbenMerken() { clearTimeout(Klein.uhr); Klein.uhr = setTimeout(() => { const da = new Set((Gast.fotos || FOTOS).map(f => f.id + '/' + f.k)), l = Klein.farben; for (const k in l) if (!da.has(k)) delete l[k]; try { localStorage.setItem('natur-farben', JSON.stringify({ v: FARBSTAND, l })); } catch { } }, 800); }
// Gibt die kleine Fassung zurück oder null, dann ruft sie dann(), sobald sie da ist
function kleinHolen(f, dann, vorn) {
  const s = f.id + '/' + f.k; let e = Klein.da.get(s); if (e?.c) return e.c; if (e?.kaputt) return null;
  if (!e) { e = { f, s, dann: new Set() }; Klein.da.set(s, e); vorn ? Klein.warten.unshift(e) : Klein.warten.push(e); } if (dann) e.dann.add(dann); kleinWeiter(); return null;
}
function kleinWeiter() {
  while (Klein.laeuft < 6 && Klein.warten.length) {
    const e = Klein.warten.shift(), i = new Image(); Klein.laeuft++; i.decoding = 'async'; i.src = bildK(e.f);
    i.decode().then(() => { e.c = ausschnittKlein(e.f, i); if (!farbenVon(e.f)) { farbSpeicher()[e.s] = hauptfarben(e.f, i); farbenMerken(); } }, () => { e.kaputt = true; }).finally(() => { Klein.laeuft--; for (const d of e.dann) d(e.f); e.dann.clear(); kleinWeiter(); });
  }
}
function ausschnittKlein(f, i) {
  const c = neu('canvas'), z = i.naturalWidth / f.w, [x, y, w, h] = f.bx || [f.w / 2, f.h / 2, f.w, f.h], g = klemm(Math.max(w, h) * 1.15, Math.min(f.w, f.h) * .35, Math.min(f.w, f.h)); c.width = c.height = KLEIN;
  c.getContext('2d').drawImage(i, klemm(x - g / 2, 0, f.w - g) * z, klemm(y - g / 2, 0, f.h - g) * z, g * z, g * z, 0, 0, KLEIN, KLEIN); return c;
}
const labVon = (r, g, b) => { const c = [r, g, b].map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), l = Math.cbrt(.4122 * c[0] + .5363 * c[1] + .0514 * c[2]), m = Math.cbrt(.2119 * c[0] + .6807 * c[1] + .1074 * c[2]), s = Math.cbrt(.0883 * c[0] + .2817 * c[1] + .63 * c[2]); return [.2105 * l + .7936 * m - .0041 * s, 1.978 * l - 2.4286 * m + .4506 * s, .0259 * l + .7828 * m - .8087 * s]; };
const hexZahl = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), labHex = h => labVon(...hexZahl(h)), alsHex = c => '#' + c.map(v => Math.round(klemm(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const grundRgb = f => { const [h, s, l] = f.farbe || [0, 0, 40], a = s / 100 * Math.min(l / 100, 1 - l / 100), k = n => { const q = (n + h / 30) % 12; return 255 * (l / 100 - a * Math.max(-1, Math.min(q - 3, 9 - q, 1))); }; return [k(0), k(8), k(4)]; };
// Fünf Farben mit Anteil, die auffälligste zuerst. Das Tier zählt mehr als der Hintergrund
function hauptfarben(f, i) {
  const n = 44, c = neu('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data, P = [], [bx, by, bw, bh] = f.bx || [0, 0, 0, 0];
  for (let k = 0; k < n * n; k++) { const px = (k % n + .5) / n * f.w, py = ((k / n | 0) + .5) / n * f.h, rgb = [d[k * 4], d[k * 4 + 1], d[k * 4 + 2]]; P.push({ l: labVon(...rgb), rgb, g: Math.abs(px - bx) < bw * .4 && Math.abs(py - by) < bh * .4 ? 2.5 : 1 }); }
  const weit = (a, b) => ((a[0] - b[0]) * .7) ** 2 + ((a[1] - b[1]) * 2) ** 2 + ((a[2] - b[2]) * 2) ** 2, M = [P.reduce((a, p) => Math.hypot(p.l[1], p.l[2]) > Math.hypot(a.l[1], a.l[2]) ? p : a).l];
  while (M.length < 5) { let b = P[0], w = -1; for (const p of P) { const q = Math.min(...M.map(m => weit(m, p.l))) * p.g; if (q > w) { w = q; b = p; } } M.push(b.l); } let S5;
  for (let lauf = 0; lauf < 8; lauf++) { S5 = M.map(() => [0, 0, 0, 0, 0, 0, 0]); for (const p of P) { let b = 0, w = 1e9; M.forEach((m, j) => { const q = weit(m, p.l); if (q < w) { w = q; b = j; } }); const s = S5[b]; for (let j = 0; j < 3; j++) { s[j] += p.l[j] * p.g; s[3 + j] += p.rgb[j] * p.g; } s[6] += p.g; } S5.forEach((s, j) => { if (s[6]) M[j] = [s[0] / s[6], s[1] / s[6], s[2] / s[6]]; }); }
  const alle = P.reduce((s, p) => s + p.g, 0), l = S5.map((s, j) => ({ h: alsHex([s[3] / (s[6] || 1), s[4] / (s[6] || 1), s[5] / (s[6] || 1)]), a: s[6] / alle, m: Math.hypot(M[j][1], M[j][2]) * Math.min(1, s[6] / alle * 25) * (s[6] / alle) ** .25 })).filter(x => x.a > 0).sort((a, b) => b.a - a.a), v = l.reduce((a, b) => b.m > a.m ? b : a);
  return [v, ...l.filter(x => x !== v)].map(x => [x.h, Math.round(x.a * 1000) / 1000]);
}

// ---------- Einstellen ----------
const startName = () => S.start.art === 'wand' ? 'Bilderwand' : Auftakte[S.start.art]?.name || 'Bilderwand';
function startAuf() { if (seite !== 'bilder') geh('bilder'); if (bearbeiten) umschalten(false); leeren(); klasse = ''; schliess(false); scrollTo(0, 0); Auf.wahl = false; Auf.such = ''; auf('start', feldAnker()); neuzeichnen(true); }
function startAendern(f) { f(S.start); Speicher.merken(); neuzeichnen(true); }
// Regler: das Feld bleibt stehen, nur die Seite dahinter ändert sich
const startRegler = (name, a, b, w, setz, zeig = v => v) => schieber(name, a, b, 1, w, v => { setz(v); Speicher.merken(); clearTimeout(Auf.uhr); Auf.uhr = setTimeout(() => neuzeichnen0(), 160); }, zeig), neuzeichnen0 = () => { auftakt(); wand(true); };
const startSchalter = (name, art, k) => schalter(name, S.start[art][k], () => startAendern(s => { s[art][k] = !s[art][k]; }));
const startReihe = (l, art, k) => wahlreihe(l, S.start[art][k], v => startAendern(s => { s[art][k] = v; }));
const startIcon = p => `<svg viewBox="0 0 24 24" class="i24">${p}</svg>`;
PFELD.start = () => {
  const s = S.start, A = Auftakte[s.art]; if (Auf.wahl && A?.wahl) return A.wahl(); const teile = [neu('h3', '', 'Startseite')], zeile = (name, z, tu) => { const b = neu('button', 'kzeile'); b.type = 'button'; b.append(neu('span', '', name), neu('span', 'z', z)); b.insertAdjacentHTML('beforeend', I.rechts); b.onclick = tu; return b; };
  teile.push(wahlreihe([['wand', 'Bilderwand', I.mosaik], ...['groesse', 'jahr', 'farben'].map(k => [k, Auftakte[k].name, startIcon(Auftakte[k].bild)])], s.art, k => { startAendern(s => { s.art = k; }); scrollTo(0, 0); }, 'bilder aufarten'));
  if (!A) teile.push(zeile('Bühne', S.buehne.an ? 'An' : 'Aus', buehneAuf)); else { const f = A.fehlt(); if (f) teile.push(neu('p', 'aufhin', f)); teile.push(...A.feld(zeile)); if (s.art !== 'farben' || auftaktFotos().length > s.farben.zahl) teile.push(schalter('Bilderwand darunter', s.darunter, () => startAendern(s => { s.darunter = !s.darunter; }))); }
  const u = neu('div', 'wfuss'), j = neu('button', 'ja', 'Fertig'); j.type = 'button'; j.onclick = () => schliess(); u.append(neu('span'), j); return [...teile, u];
};
