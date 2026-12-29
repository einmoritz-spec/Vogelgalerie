// Übergänge: Ein Foto wächst aus seiner Kachel und schrumpft wieder hinein, Seiten blenden weich ineinander, der Kopf bleibt dabei stehen.
// Grundlage sind die View Transitions des Browsers. Kann er das nicht oder will das Gerät keine Bewegung, wechselt alles sofort.
const Fluss = { namen: [], jetzt: null };
const fotoIn = i => (i?.currentSrc || i?.getAttribute('srcset') || i?.src || '').match(/\/bild\/([\w-]+)\//)?.[1];
const imBild = e => { const r = e.getBoundingClientRect(); return r.width > 20 && r.height > 20 && r.bottom > $('kopf').offsetHeight + 8 && r.top < innerHeight - 8 && r.right > 8 && r.left < innerWidth - 8; };
const flussName = i => { i.style.viewTransitionName = 'foto'; i.closest('#buehne .bk')?.querySelector('.btext')?.classList.add('obenauf'); Fluss.namen.push(i); }, flussLeer = () => { for (const i of Fluss.namen.splice(0)) { i.style.viewTransitionName = ''; i.closest('.bk')?.querySelector('.btext')?.classList.remove('obenauf'); } };
// Das Bild, von dem es losgeht, wenn keines angetippt wurde: das offene Foto oder das große Bild der Seite
const flussVon = () => { const i = !$('schau').hidden ? $('band').children[nr]?.firstChild : kinoFlaeche()?.querySelector(':is(.artgross,.albtitelbild) img'); return i && imBild(i) ? i : null; };
// Dasselbe Foto auf der neuen Seite, das größte, falls es mehrere gibt
function flussNach(id) {
  if (!$('schau').hidden) { const i = $('band').children[nr]?.firstChild; return i && liste[nr].id === id ? i : null; }
  const l = [...document.querySelectorAll($('karte').hidden ? 'main img' : '#karte img')].filter(i => fotoIn(i) === id && imBild(i)), g = i => i.offsetWidth * i.offsetHeight; return l.reduce((a, b) => !a || g(b) > g(a) ? b : a, null);
}
// In der Großansicht füllt das Bildfeld den Schirm und das Foto sitzt mittig darin. Für die Bewegung bekommt es genau die Maße des Fotos
function flussMass(i) { const f = liste[nr], g = i.parentNode, c = getComputedStyle(g), W = g.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight), H = g.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom), s = Math.min(W / f.w, H / f.h); Object.assign(i.style, { width: f.w * s + 'px', height: f.h * s + 'px', placeSelf: 'center' }); return () => Object.assign(i.style, { width: '', height: '', placeSelf: '' }); }
function fluss(tun, von) {
  if (!document.startViewTransition || !sanftJa() || document.hidden) return tun();
  flussLeer(); const R = document.documentElement, alt = von || flussVon(), id = fotoIn(alt), quelle = alt?.currentSrc, auf = [], schau = !$('schau').hidden; if (alt) { if (schau) auf.push(flussMass(alt)); flussName(alt); } R.dataset.fluss = 1;
  const t = Fluss.jetzt = document.startViewTransition(() => {
    flussLeer(); auf.splice(0).forEach(f => f()); tun(); const i = id && flussNach(id); if (!i) return; if (!$('schau').hidden) auf.push(flussMass(i)); flussName(i);
    if (!i.complete || !i.naturalWidth) { i.style.background = `url("${quelle}") ${getComputedStyle(i).objectPosition}/${$('schau').hidden ? 'cover' : 'contain'} no-repeat`; i.addEventListener('load', () => { i.style.background = ''; }, { once: true }); } // bis die große Fassung da ist, steht die kleine an ihrer Stelle
  });
  t.ready.catch(() => { }); t.updateCallbackDone.catch(e => { throw e; }); t.finished.finally(() => { auf.forEach(f => f()); if (Fluss.jetzt !== t) return; flussLeer(); delete R.dataset.fluss; Fluss.jetzt = null; });
}
// Alles, was ein Foto oder eine andere Seite öffnet. Der Tipp wird im Übergang wiederholt, die Knöpfe selbst wissen davon nichts
const FLUSSKNOPF = '.bild,.bk,.artgross,.albtitelbild,.albkarte,.alz,.artnb,.alballe,.ko-bilder button,.nbreihe button,#text b button,#zu,#heim,#m-alben,#m-arten,#m-karte,#m-plakate';
document.addEventListener('click', e => {
  const k = e.isTrusted && e.target.closest?.(FLUSSKNOPF); if (!k || k.disabled || bearbeiten || buehneStellen() || !document.startViewTransition || !sanftJa()) return;
  if (k.id === 'heim' && (seite === 'art' && Artseite.von || seite === 'alben' && Album.von)) return; // geht über den Verlauf, der Übergang beginnt dann in hashchange
  const i = k.querySelector('img'); if (k.classList.contains('bk') && k.parentNode.scrollLeft % k.offsetWidth > 2) return; e.preventDefault(); e.stopPropagation(); fluss(() => k.click(), i && k.id !== 'zu' && imBild(i) ? i : null);
}, true);

// Während eines Übergangs nimmt der Browser keine Tipps an. Wer schneller ist, beendet ihn und der Tipp gilt trotzdem
addEventListener('pointerdown', e => { Fluss.tipp = null; if (!Fluss.jetzt) return; Fluss.jetzt.skipTransition(); Fluss.tipp = performance.now(); }, true);
addEventListener('click', e => { if (!e.isTrusted || e.target !== document.documentElement || !(performance.now() - Fluss.tipp < 600)) return; Fluss.tipp = null; const x = e.clientX, y = e.clientY; requestAnimationFrame(() => document.elementFromPoint(x, y)?.closest('button,a')?.click()); }, true);

// ---------- Fotos blenden ein, wenn sie geladen sind ----------
Fluss.da = new Set();
document.addEventListener('load', e => {
  const i = e.target; if (i.tagName !== 'IMG' || Fluss.jetzt) return; const s = fotoIn(i); if (!s || Fluss.da.has(s)) return; Fluss.da.add(s); if (sanftJa() && i.closest('#wand,#artseite,#albseite,#albreihe,#neues,#artenliste')) i.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
}, true);

// ---------- Felder ----------
// Wechselt das Menü zu einer Unterseite, gleitet der Inhalt zur Seite und die Höhe wächst mit
function feldWechsel(f, h0, zurueck) {
  if (!h0 || !sanftJa()) return; const h1 = f.offsetHeight, x = zurueck ? -18 : 18, w = { duration: 260, easing: 'cubic-bezier(.32,.72,0,1)' }; if (Math.abs(h1 - h0) > 2) f.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], w);
  for (const e of f.children) e.animate([{ opacity: 0, translate: x + 'px 0' }, { opacity: 1, translate: '0 0' }], w);
}
// Schalter mit mehreren Möglichkeiten werden nach jedem Tipp neu gezeichnet. Die Pille gleitet trotzdem von der alten zur neuen Stelle, das Häkchen am Schalter ebenso
const Gleit = { schl: '', x: 0, w: 0, zeit: 0 };
function reiheGleitet(d, schl) {
  d.addEventListener('click', () => { const b = d.querySelector('.an'); if (b?.offsetWidth) Object.assign(Gleit, { schl, x: b.offsetLeft, w: b.offsetWidth, zeit: performance.now() }); }, true);
  if (Gleit.schl !== schl || performance.now() - Gleit.zeit > 400) return; const { x, w } = Gleit; queueMicrotask(() => {
    const b = d.querySelector('.an'); if (!d.isConnected || !b || b.offsetLeft === x || !sanftJa()) return; Gleit.schl = ''; b.animate([{ translate: x - b.offsetLeft + 'px 0', width: w + 'px' }, { translate: '0 0', width: b.offsetWidth + 'px' }], { duration: 340, easing: 'cubic-bezier(.32,.72,0,1)', pseudoElement: '::before' });
  });
}
function schalterGleitet(b, name, an) {
  b.addEventListener('click', () => { Object.assign(Gleit, { schl: 's:' + name + an, zeit: performance.now() }); }, true); if (Gleit.schl !== 's:' + name + !an || performance.now() - Gleit.zeit > 400) return; Gleit.schl = '';
  queueMicrotask(() => { if (b.isConnected && sanftJa()) b.lastChild.animate([{ translate: an ? '-17px 0' : '17px 0' }, { translate: '0 0' }], { duration: 240, easing: 'cubic-bezier(.32,.72,0,1)', pseudoElement: '::after' }); });
}
