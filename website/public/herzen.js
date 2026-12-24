// Herzen: Gäste markieren Lieblingsbilder, der Besitzer sieht, welche am besten ankommen. Anfangs aus, einschaltbar unter „Ansicht“.
// mein = eigene Herzen (Gast), zahl = Anzahl je Foto (Besitzer), da = was der Server schon weiß
const Herz = { an: false, mein: new Set(), da: new Set(), zahl: {}, wartet: 0, kette: Promise.resolve() };
const HERZBILD = '<svg viewBox="0 0 24 24" class="i24 herzbild"><path d="M12 20.3C5.6 15.7 3 12.4 3 8.9A4.7 4.7 0 0 1 7.7 4.2c1.8 0 3.4 1 4.3 2.6.9-1.6 2.5-2.6 4.3-2.6A4.7 4.7 0 0 1 21 8.9c0 3.5-2.6 6.8-9 11.4z"/></svg>';
const herzGast = () => Herz.an && alsGast(), herzZahl = id => Herz.zahl[id] || 0;
// Fällt das Laden aus, läuft die Seite ohne Herzen weiter
async function herzenLaden() {
  try { const d = await api('herzen'); if (Herz.wartet) return; Herz.an = d.an; Herz.zahl = d.zahl || {}; Herz.da = new Set(d.mein); Herz.mein = new Set(d.mein); } catch (e) { console.warn('Herzen', e.message); }
}
// Sofort zeigen, dann der Reihe nach speichern. Schnelles Hin und Her endet immer beim zuletzt Gewählten
function herzUm(id) {
  if (Gast.an) return melden('Herzen geben nur Gäste.');
  Herz.mein.has(id) ? Herz.mein.delete(id) : Herz.mein.add(id); herzMalen(id); Herz.wartet++;
  Herz.kette = Herz.kette.then(async () => {
    const soll = Herz.mein.has(id); if (soll !== Herz.da.has(id)) try { await api('herz/' + id, { method: soll ? 'PUT' : 'DELETE' }); soll ? Herz.da.add(id) : Herz.da.delete(id); }
    catch (e) { Herz.da.has(id) ? Herz.mein.add(id) : Herz.mein.delete(id); if (e.status === 403) Herz.an = false; melden(e.message); herzMalen(id); if (!Herz.an) neuzeichnen(true); }
    Herz.wartet--;
  });
}
function herzMalen(id) { const k = kacheln.get(id); if (k) herzKachel(k, FOTO[id]); if (!$('schau').hidden) herzSchau(); }
const herzStand = (b, an) => { b.setAttribute('aria-pressed', an); b.title = an ? 'Herz wegnehmen' : 'Gefällt mir'; b.setAttribute('aria-label', b.title); };
// Auf der Kachel: eigenes Herz immer sichtbar, das leere nur beim Darüberfahren mit der Maus. Am Handy gibt es Herzen in der Großansicht
function herzKachel(k, f) {
  if (!f || !herzGast()) { k._h?.remove(); k._h = null; return; }
  if (!k._h) { const b = k._h = neu('button', 'herzk'); b.innerHTML = HERZBILD; b.tabIndex = -1; b.onclick = () => herzUm(f.id); k.append(b); }
  herzStand(k._h, Herz.mein.has(f.id));
}
// In der Großansicht: Gäste bekommen den Knopf, der Besitzer die Anzahl
function herzSchau() {
  let b = $('herz'); const f = liste[nr], n = f && herzZahl(f.id), da = f && (herzGast() || !alsGast() && n > 0); if (!da) return b?.remove();
  if (!b || (b.tagName === 'BUTTON') !== herzGast()) { b?.remove(); b = neu(herzGast() ? 'button' : 'div'); b.id = 'herz'; b.innerHTML = HERZBILD; if (herzGast()) b.onclick = () => herzUm(liste[nr].id); else b.append(neu('span')); $('schau').append(b); }
  if (herzGast()) herzStand(b, Herz.mein.has(f.id)); else { b.lastChild.textContent = n; b.title = herzText(n); }
}
const herzText = n => n === 1 ? '1 Herz' : n + ' Herzen';

// ---------- Für den Besitzer ----------
const herzListe = () => FOTOS.filter(f => herzZahl(f.id)).sort((a, b) => herzZahl(b.id) - herzZahl(a.id));
function herzSchalter(name = 'Gäste dürfen Herzen geben') { return schalter(name, Herz.an, async () => { try { Herz.an = (await jpost('herzen', { an: !Herz.an })).an; } catch (e) { melden(e.message); } if (offen === 'gast') neuzeichnen(true); else if (offen === 'ansicht') inhalt(); }); }
function herzTeile() {
  const l = herzListe(), t = [neu('h3', '', 'Herzen von Gästen'), herzSchalter()];
  if (l.length) { const b = neu('button', 'kzeile herzz'); b.append(neu('span', '', 'Beliebteste Bilder'), neu('span', 'z', l.length)); b.insertAdjacentHTML('beforeend', I.rechts); b.onclick = herzFenster; t.push(b); }
  return t;
}
function herzFenster() {
  const l = herzListe(), g = neu('div', 'kfotos korb'), kopf = neu('div', 'korbkopf'), x = neu('button', 'sym'); x.type = 'button'; x.innerHTML = I.kreuz; x.title = 'Schließen'; x.setAttribute('aria-label', 'Schließen'); kopf.append(neu('h2', '', 'Beliebteste Bilder'), x);
  g.append(...l.map(f => { const b = neu('button', 'kf'), i = neu('img'), t = neu('span', 'ht'), z = neu('span', 'herzn'); b.type = 'button'; i.src = bildK(f); i.alt = ''; i.loading = 'lazy'; z.innerHTML = HERZBILD; z.append(neu('span', '', herzZahl(f.id))); z.title = herzText(herzZahl(f.id)); t.append(neu('b', '', ART[f.art].name), z); b.append(i, t); b.onclick = () => { w.close(); schliess(); zeigen(f.id, l); }; return b; }));
  const w = fenster('', g); w.querySelector('h2').remove(); w.prepend(kopf); w.classList.add('korbf'); x.onclick = () => w.close();
}
