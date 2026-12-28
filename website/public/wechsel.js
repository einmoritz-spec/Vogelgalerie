// Weicher Knopf (Pille) in einer Mulde: gleitet unter die gewählte Seite (Umschalter im Kopf) oder den gewählten Bereich (reiche in menue.js) und lässt sich mit Finger oder Maus dorthin ziehen
const sanftJa = () => !matchMedia('(prefers-reduced-motion:reduce)').matches;
const Pille = { uhr: 0, blenden: [] };
function gleiter(n) {
  const i = n.firstElementChild, gewaehlt = () => n.querySelector('[aria-current]'), knoepfe = () => [...n.querySelectorAll('button')].filter(b => b.offsetWidth), schiebbar = () => n.scrollWidth > n.clientWidth + 1; let zug = null;
  const legen = () => { if (zug?.los) return; const b = gewaehlt(); i.style.opacity = b ? 1 : 0; n.classList.toggle('breit', schiebbar()); if (!b || !b.offsetWidth) return; i.style.width = b.offsetWidth + 'px'; i.style.translate = b.offsetLeft + 'px'; if (!n.classList.contains('da')) requestAnimationFrame(() => requestAnimationFrame(() => n.classList.add('da'))); };
  new MutationObserver(legen).observe(n, { subtree: true, attributes: true, attributeFilter: ['aria-current', 'hidden'] });
  const r = new ResizeObserver(legen); for (const b of n.querySelectorAll('button')) r.observe(b); // auch wenn die Schrift erst nachlädt

  // ---------- Ziehen ----------
  const mitte = b => b.offsetLeft + b.offsetWidth / 2, imFeld = x => x - n.getBoundingClientRect().left + n.scrollLeft;
  // Unter jeder Stelle hat die Pille die passende Breite, zwischen zwei Knöpfen fließend
  const breite = (l, m) => { const k = l.findIndex(b => mitte(b) >= m); if (k <= 0) return (k ? l.at(-1) : l[0]).offsetWidth; const a = l[k - 1], b = l[k], t = (m - mitte(a)) / (mitte(b) - mitte(a)); return a.offsetWidth + (b.offsetWidth - a.offsetWidth) * t; };
  const nah = (l, m) => l.reduce((a, b) => Math.abs(mitte(b) - m) < Math.abs(mitte(a) - m) ? b : a);
  const folgen = () => {
    const z = zug; if (!z?.los) return; const l = z.l;
    if (schiebbar()) { const k = n.getBoundingClientRect(), rand = 36, v = z.x < k.left + rand ? z.x - k.left - rand : z.x > k.right - rand ? z.x - k.right + rand : 0; if (v) n.scrollLeft += klemm(v / 5, -9, 9); }
    const ziel = klemm(imFeld(z.x) - z.griff, mitte(l[0]), mitte(l.at(-1))); z.m += (ziel - z.m) * (z.fest ? .55 : .3); if (Math.abs(ziel - z.m) < 2) z.fest = true; const w = breite(l, z.m); i.style.width = w + 'px'; i.style.translate = z.m - w / 2 + 'px';
    const b = nah(l, z.m); if (b !== z.nah) { z.nah?.classList.remove('nah'); b.classList.add('nah'); z.nah = b; } z.lauf = requestAnimationFrame(folgen);
  };
  // Passen alle Knöpfe hinein, geht das Ziehen von überall. Sonst nur an der Pille, daneben schiebt der Finger die Leiste
  n.addEventListener('pointerdown', e => {
    const b = e.target.closest('button'), g = gewaehlt(); if (e.button || zug || !g?.offsetWidth || schiebbar() && b !== g) return; zug = { p: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, l: knoepfe(), m: mitte(g), griff: b === g ? imFeld(e.clientX) - mitte(g) : 0, fest: b === g };
  });
  addEventListener('pointermove', e => {
    const z = zug; if (!z || e.pointerId !== z.p) return; z.x = e.clientX; if (z.los || z.l.length < 2) return; const dx = Math.abs(z.x - z.x0); if (dx < 5 || dx < Math.abs(e.clientY - z.y0)) return;
    z.los = true; try { n.setPointerCapture(z.p); } catch { } n.classList.add('zieht'); z.lauf = requestAnimationFrame(folgen);
  });
  const ende = e => {
    const z = zug; if (!z || e.pointerId !== z.p) return; if (!z.los) return void (zug = null); cancelAnimationFrame(z.lauf); z.nah?.classList.remove('nah'); n.classList.remove('zieht'); zug = null; i.offsetWidth; // ab hier gleitet die Pille wieder von selbst
    n.dataset.eben = 1; setTimeout(() => delete n.dataset.eben, 60); const b = e.type === 'pointerup' && nah(z.l, klemm(imFeld(z.x) - z.griff, mitte(z.l[0]), mitte(z.l.at(-1)))); if (b && b !== gewaehlt()) b.click(); legen();
  };
  addEventListener('pointerup', ende); addEventListener('pointercancel', ende);
  n.addEventListener('click', e => { if (n.dataset.eben && e.isTrusted) { e.stopPropagation(); e.preventDefault(); } }, true); // der Klick, den der Browser nach dem Ziehen noch schickt
}
// Erst gleitet die Pille und die alten Bilder gehen weg, dann wird neu gezeichnet. Beides zugleich ließe die Pille ruckeln
function pilleDann(knopf, weg, dann) {
  const m = knopf.parentNode; for (const b of m.querySelectorAll('button')) if (b !== knopf) b.removeAttribute('aria-current'); knopf.setAttribute('aria-current', m.id === 'wechsel' ? 'page' : 'true'); if (m.scrollWidth > m.clientWidth) m.scrollTo({ left: knopf.offsetLeft - (m.clientWidth - knopf.offsetWidth) / 2, behavior: sanftJa() ? 'smooth' : 'instant' });
  clearTimeout(Pille.uhr); if (!sanftJa()) return dann(); const alt = Pille.blenden; Pille.blenden = weg.filter(Boolean).map(e => e.animate([{ opacity: getComputedStyle(e).opacity }, { opacity: 0 }], { duration: 170, easing: 'ease-out', fill: 'forwards' })); alt.forEach(a => a.cancel());
  Pille.uhr = setTimeout(() => { try { dann(); } finally { Pille.blenden.forEach(a => a.cancel()); Pille.blenden = []; } }, 310);
}
// Bilder / Größenvergleich
function seiteWechsel(knopf) {
  const s = knopf.dataset.geh, von = seite, M = document.querySelector('main'); if (knopf.hasAttribute('aria-current') || !sanftJa()) return geh(s);
  pilleDann(knopf, [M], () => { if (seite !== von) return; geh(s); M.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); });
}
gleiter($('wechsel'));
