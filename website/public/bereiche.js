// Umschalten zwischen Alle, Vögel, Insekten … auf der Startseite: Leiste und Bühne bleiben stehen, nur die Bilder wechseln mit einer weichen Blende.
function bereichWaehlen(knopf) {
  klasse = knopf.dataset.k; wahl.art.clear(); cm.von = cm.bis = null; schliess(false); vogelwahl = null;
  pilleDann(knopf, seite === 'bilder' ? [$('albreihe'), $('bilder')] : [], () => seite === 'bilder' ? bereichWechsel() : neuzeichnen());
}
function bereichWechsel() {
  const B = $('buehne'), band = B.hidden ? null : B.firstChild, schl = Buehne.schl, alt = band && sanftJa() ? buehneAbbild(band) : null; neuzeichnen(true); wandAnfang();
  if (alt && !B.hidden && schl !== Buehne.schl) { B.append(alt); buehneBlende(alt, B.firstChild.querySelector('.bk img')); }
  if (sanftJa()) for (const e of [$('albreihe'), $('bilder')]) { e.getAnimations().forEach(a => a.cancel()); e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); }
}
// Was die Bühne gerade zeigt, als stehendes Bild. In der Galerie nur das eine, das zu sehen ist
function buehneAbbild(band) {
  const c = band.cloneNode(true); c.classList.add('balt'); c.inert = true; c.setAttribute('aria-hidden', 'true'); c.style.height = band.offsetHeight + 'px';
  if (S.buehne.art === 'galerie') c.replaceChildren(c.children[Math.round(band.scrollLeft / band.clientWidth)] || c.firstChild); return c;
}
// Das alte Bild geht erst, wenn das neue geladen ist, sonst blitzt der leere Grund durch
async function buehneBlende(alt, bild) {
  await Promise.race([bild.decode().catch(() => { }), new Promise(r => setTimeout(r, 1500))]); if (!alt.isConnected) return;
  alt.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => alt.remove();
}
// Wer weiter unten war, sieht den neuen Bereich von vorn. Die Leiste klebt dabei am Handy an derselben Stelle
function wandAnfang() {
  const R = $('reiche'); if (!mobil() || R.hidden) return; R.style.position = 'static'; const y = R.getBoundingClientRect().top + scrollY - $('kopf').offsetHeight + parseFloat(getComputedStyle(R).marginBottom); R.style.position = ''; if (scrollY > y) scrollTo({ top: y, behavior: 'instant' });
}
