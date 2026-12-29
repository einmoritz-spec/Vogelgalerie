// Großansicht, Wechsel zwischen Bildern und Tafel, Start
const HASH = { bilder: 'bilder', tafel: 'echte-groesse', arten: 'arten', plakat: 'plakate', alben: 'alben' };
// Seiten unterhalb der Bilder: links im Kopf steht statt des Logos der Pfeil zurück
const unterseite = s => ['art', 'arten', 'alben'].includes(s);
const seitenName = s => s === 'art' ? 'art-' + Artseite.id : s === 'alben' && Album.id ? 'album-' + Album.id : HASH[s];
let nr = 0, vorher = null;
// aus = andere Bilder als die der Wand, etwa von der Bühne
// stumm = ohne neuen Schritt im Verlauf
function zeigen(id, aus, stumm) {
  if (aus) liste = aus; else liste = mitBuehne(liste); if ($('schau').hidden && !stumm) fotoSchritt(id); zoomAus();
  vorher = document.activeElement; nr = Math.max(0, liste.findIndex(f => f.id === id)); $('schau').hidden = false; $('schau').classList.remove('pur'); document.documentElement.style.overflow = 'hidden';
  $('band').replaceChildren(...liste.map(f => { const g = neu('figure'), i = neu('img'); i.loading = 'lazy'; i.draggable = false; i.alt = ART[f.art].name; i.sizes = `min(100vw, ${Math.round(f.w / f.h * 1000) / 10}vh)`; i.srcset = bildSatz(f); g.append(i); return g; })); $('band').scrollTo({ left: nr * $('band').clientWidth, behavior: 'instant' }); beschriften(); $('zu').focus({ preventScroll: true });
}
function beschriften() { const f = liste[nr], a = ART[f.art]; $('text').replaceChildren(ortName(f) ? neu('b', '', f.ort) : artName(a), ...(istJung(f) ? [neu('span', 'jmarke', 'Juvenil')] : []), ...(a.lat ? [neu('i', '', a.lat)] : []), ortZeile(f)); $('vor').disabled = !nr; $('nach').disabled = nr === liste.length - 1; geschichteZeigen(f); herzSchau(); farbFelder(f); fotoAdresse(); }
const blaettern = d => { zoomAus(); const n = klemm(nr + d, 0, liste.length - 1); $('band').scrollTo({ left: n * $('band').clientWidth, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' }); };
const zuklappen = () => { zoomAus(); $('schau').hidden = true; liste = holen(); document.documentElement.style.overflow = ''; vorher?.focus({ preventScroll: true }); };
const zu = dann => { zuklappen(); fotoSchrittWeg(dann); }; // dann = was danach kommt, etwa eine andere Seite öffnen
$('band').addEventListener('scroll', () => { const n = Math.round($('band').scrollLeft / $('band').clientWidth); if (n !== nr && liste[n]) { nr = n; beschriften(); } });
$('zu').onclick = () => zu(); $('aendern').onclick = () => fotoAendern(liste[nr]); $('vor').onclick = () => blaettern(-1); $('nach').onclick = () => blaettern(1);
addEventListener('keydown', e => {
  if ($('fenster') || hochAn && e.key !== 'Escape') return; if (hochAn) return hochladenZu();
  if (!$('schau').hidden) { if (e.key === 'Escape') fluss(() => zu()); if (e.key === 'ArrowLeft') { e.preventDefault(); blaettern(-1); } if (e.key === 'ArrowRight') { e.preventDefault(); blaettern(1); } return; }
  if (seite === 'art' && ['ArrowLeft', 'ArrowRight'].includes(e.key) && !offen && !Mess && !document.querySelector('dialog[open]') && !e.altKey && !e.ctrlKey && !e.metaKey && !e.target.closest?.('input,textarea,select')) { const a = artNeben(e.key === 'ArrowRight' ? 1 : -1); if (a) { e.preventDefault(); fluss(() => artWeiter(a.id)); } return; }
  if (e.key === 'Escape') { if (Mess) messenZu(); else if (offen) schliess(); else if (gewaehlt || vogelwahl) { gewaehlt = vogelwahl = null; zuschneiden = false; neuzeichnen(true); } else if (bearbeiten) umschalten(false); }
  if (bearbeiten && !Mess && (e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); zurueck(); }
});

// Zeichnet die Seite neu. Ein offenes Foto bleibt dabei offen, mit den Bildern, durch die gerade geblättert wird
function neuzeichnen(ruhig) { const ids = $('schau').hidden ? null : liste.map(f => f.id); seiteZeichnen(ruhig); if (ids && !$('schau').hidden) schauBehalten(ids); }
function seiteZeichnen(ruhig) {
  if (!document.body.classList.contains('bereit')) return;
  document.documentElement.dataset.thema = S.thema === 'auto' ? (matchMedia('(prefers-color-scheme:light)').matches ? 'hell' : 'dunkel') : S.thema;
  if (Gast.an) datenSetzen({}); gastRahmen(); if (klasse && !klassenDa().includes(klasse)) klasse = ''; if (seite !== 'arten' && $('reiche').parentNode === $('artenliste')) $('albreihe').before($('reiche')); Reich = seite === 'tafel' ? tafelKlasse() : seite === 'arten' && klasse === 'l' ? '' : klasse; liste = holen(); neues(); buehne(); auftakt(); albenReihe(); reiche(); kinoLage(); leiste(); if (offen) inhalt(); if (seite === 'plakat') return plakat(ruhig); if (seite === 'art') { artSeite(); return kinoLage(); } if (seite === 'arten') return artenListe(); if (seite === 'alben') { albenSeite(); return kinoLage(); } seite === 'tafel' ? tafel(ruhig) : wand(ruhig); dock();
}
function geh(s, merken = true) {
  if (s === 'plakat' && alsGast() || s === 'tafel' && !tafelDa() || s === 'arten' && !artenDa()) s = 'bilder'; if ((['plakat', 'art', 'arten', 'alben'].includes(s) || Gast.an) && s !== seite && bearbeiten) umschalten(false); if (s === 'art' && !merken) Artseite.id = artAusHash(); if (s === 'alben' && !merken) Album.id = albumAusHash(); seite = s; pgewaehlt = null; schliess(false); gewaehlt = vogelwahl = null; zuschneiden = false; const y = s === 'tafel' ? tafelWieder() : 0; document.body.dataset.seite = s; $('bilder').hidden = s !== 'bilder'; $('tafel').hidden = s !== 'tafel'; $('plakat').hidden = s !== 'plakat'; $('artseite').hidden = s !== 'art'; $('artenliste').hidden = s !== 'arten'; $('albseite').hidden = s !== 'alben';
  for (const b of document.querySelectorAll('[data-geh]')) b.dataset.geh === (unterseite(s) ? 'bilder' : s) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  scrollTo(0, 0); neuzeichnen(true); if (y && !merken) scrollTo(0, y); if (merken) location.hash = seitenName(s); artStelle(s, merken); albumStelle(s, merken);
}
for (const b of document.querySelectorAll('[data-geh]')) b.onclick = () => seiteWechsel(b);
$('heim').onclick = () => {
  if (seite === 'art') return artZurueck(); if (seite === 'alben') return albumZurueck();
  Gast.mehr = false; leeren(); klasse = ''; geh('bilder'); };
const ausHash = () => artAusHash() ? 'art' : albenAusHash() ? 'alben' : Object.keys(HASH).find(k => '#' + HASH[k] === seitenHash() && (k !== 'plakat' || !alsGast()) && k !== 'alben') || 'bilder';
// Zeigt die Adresse eine andere Seite, eine andere Art oder ein anderes Album?
const woanders = s => s !== seite || s === 'art' && artAusHash() !== Artseite.id || s === 'alben' && albumAusHash() !== Album.id;
addEventListener('hashchange', () => { if (fotoAusHash()) return fotoAusAdresse(); const s = ausHash(); if (woanders(s)) fluss(() => geh(s, false)); });
let letzte = 0; const breite = new ResizeObserver(() => { const w = document.documentElement.clientWidth; if (w !== letzte) { letzte = w; if (!Zug) neuzeichnen(true); Mess?.lege?.(); } }); breite.observe(document.body);
matchMedia('(prefers-color-scheme:light)').addEventListener('change', () => S.thema === 'auto' && neuzeichnen(true));
