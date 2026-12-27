// Logo oben links und im Browser-Tab: ein Zaunkönig in drei Fassungen. Welche gilt, stellt nur der Besitzer unter „Aussehen“ ein, zu sehen ist sie für alle.
// Gespeichert im Stand unter logo. Bilder in logo/ je für dunklen und hellen Grund (logo.css), dazu Symbole. Die App-Symbole des ersten sind symbol-192 und symbol-512
const LOGOS = { stich: 'Kupferstich', lino: 'Linoldruck', farbe: 'Zweifarbig' };
const logoIst = () => LOGOS[S.logo] ? S.logo : 'stich';
function logoRahmen() {
  const l = logoIst(), R = document.documentElement; if (R.dataset.logo === l) return; R.dataset.logo = l; const setz = (rel, w) => { const e = document.querySelector(`link[rel=${rel}]`); if (e.getAttribute('href') !== w) e.href = w; };
  setz('icon', `logo/${l}-symbol.png`); setz('apple-touch-icon', l === 'stich' ? 'symbol-192.png' : `logo/${l}-192.png`); setz('manifest', l === 'stich' ? 'app.webmanifest' : `logo/${l}.webmanifest`);
}
function logoTeil() {
  const d = wahlreihe(Object.entries(LOGOS), logoIst(), k => still(s => { s.logo = k; }), 'logos');
  [...d.children].forEach((b, i) => { const x = neu('i', 'logobild'); x.dataset.logo = Object.keys(LOGOS)[i]; b.prepend(x); }); return [neu('h3', '', 'Logo'), d];
}
