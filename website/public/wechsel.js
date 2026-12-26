// Umschalter oben in der Leiste: der helle Knopf gleitet unter die gewählte Seite
{
  const n = $('wechsel'), i = n.firstElementChild;
  const legen = () => { const b = n.querySelector('[aria-current]'); i.style.opacity = b ? 1 : 0; if (!b || !b.offsetWidth) return; i.style.width = b.offsetWidth + 'px'; i.style.translate = b.offsetLeft + 'px'; if (!n.classList.contains('da')) requestAnimationFrame(() => requestAnimationFrame(() => n.classList.add('da'))); };
  new MutationObserver(legen).observe(n, { subtree: true, attributes: true, attributeFilter: ['aria-current', 'hidden'] });
  const r = new ResizeObserver(legen); for (const b of n.querySelectorAll('button')) r.observe(b); // auch wenn die Schrift erst nachlädt
}
