// Kino: Startbild über den ganzen Schirm (S.buehne.hoehe 'voll'), Kopf und Bereiche liegen darauf. Raster und „Mit Rand“ sind keine Schirmfüller, dort gilt „Hoch“
const kinoForm = b => b.hoehe === 'voll' && b.art !== 'raster' && !b.rand;
// Hochkant gehaltene Geräte bekommen zuerst hochkante Fotos, sonst bliebe vom Querformat nur ein schmaler Streifen
const kinoHoch = () => kinoForm(S.buehne) && innerHeight > innerWidth;
function kinoLage() {
  const B = $('buehne'), R = $('reiche'), N = $('neues'), K = document.body.classList, an = !B.hidden && kinoForm(S.buehne); K.toggle('kino', an);
  if (an !== (N.previousElementSibling === R)) an ? R.after(N) : B.before(N); // das große Bild steht ganz oben, Neues folgt darunter
  const kopf = $('kopf').offsetHeight, bis = B.getBoundingClientRect().bottom - (mobil() && !R.hidden ? R.offsetHeight + parseFloat(getComputedStyle(R).marginBottom) - 14 : 0);
  K.toggle('aufbild', an && bis > kopf + 1);
}
addEventListener('scroll', () => { if (document.body.classList.contains('kino')) kinoLage(); }, { passive: true });
{ let hoch = innerHeight > innerWidth; addEventListener('resize', () => { const h = innerHeight > innerWidth; if (h !== hoch) { hoch = h; if (document.body.classList.contains('kino')) neuzeichnen(true); } kinoLage(); }); }
