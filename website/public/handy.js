// Handy: Leisten weichen beim Lesen, Felder und Fotos lassen sich nach unten wegziehen, „Zurück“ am Gerät schließt, was offen ist.
{
  const finger = matchMedia('(hover:none)'), K = document.body.classList;

  // ---------- Leisten ----------
  let y0 = scrollY, weg = 0;
  const leisten = () => {
    const y = scrollY, R = $('reiche'), d = y - y0; y0 = y; if (!mobil()) return K.remove('handyweg');
    const kopf = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--kopf')) || 48; R.classList.toggle('klebt', seite === 'bilder' && R.getBoundingClientRect().top <= kopf + 1);
    weg = Math.sign(d) === Math.sign(weg) ? weg + d : d; const unten = y + innerHeight > document.documentElement.scrollHeight - 40;
    if (y < 90 || unten || offen || bearbeiten || seite === 'plakat') K.remove('handyweg'); else if (weg > 24) K.add('handyweg'); else if (weg < -12) K.remove('handyweg');
  };
  addEventListener('scroll', leisten, { passive: true });

  // Farbe der Android-Leiste oben wie die Seite
  const farbe = () => { document.querySelector('meta[name=theme-color]').content = document.documentElement.dataset.auftakt && $('schau').hidden ? '#cfdcd8' : !$('schau').hidden ? getComputedStyle($('schau')).backgroundColor : { hell: seite === 'tafel' ? '#e5d5b8' : '#ffffff', schwarz: '#000000' }[document.documentElement.dataset.thema] || '#1a1a19'; };
  new MutationObserver(farbe).observe(document.documentElement, { attributes: true, attributeFilter: ['data-thema', 'data-auftakt'] }); new MutationObserver(farbe).observe(document.body, { attributes: true, attributeFilter: ['data-seite'] });

  // ---------- Zurück am Gerät ----------
  // CloseWatcher (Android) fängt „Zurück“ ab, ohne den Verlauf anzufassen. Wo es ihn nicht gibt, bleibt alles wie bisher
  const waechter = (e, da, schliessen) => {
    let w = null; const pruef = () => { const an = da() && finger.matches && mobil(); if (an && !w && window.CloseWatcher) { w = new CloseWatcher(); w.onclose = () => { w = null; if (da()) schliessen(); setTimeout(pruef); }; } else if (!an && w) { const x = w; w = null; x.onclose = null; x.destroy(); } };
    new MutationObserver(pruef).observe(e, { attributes: true, attributeFilter: ['hidden', 'class'] });
  };
  waechter(document.body, () => bearbeiten, () => umschalten(false)); waechter(document.body, () => Gast.an && !bearbeiten, () => gastEnde()); waechter($('feld'), () => !$('feld').hidden, () => schliess()); waechter($('hoch'), () => hochAn, () => hochladenZu());

  // ---------- Nach unten wegziehen ----------
  // darf(e) = hier beginnt ein Zug, zieh(dy), ende(zu) räumt auf
  const ziehbar = (e, darf, zieh, ende) => {
    let z = null; const aus = zu => { if (z?.an) ende(zu); z = null; };
    e.addEventListener('touchstart', v => { if (v.touches.length > 1) return aus(false); const t = v.touches[0]; z = mobil() && darf(v) ? { x: t.clientX, y: t.clientY, an: false, ly: t.clientY, zeit: performance.now(), v: 0 } : null; }, { passive: true });
    e.addEventListener('touchmove', v => {
      if (!z) return; const t = v.touches[0], dx = t.clientX - z.x, dy = t.clientY - z.y; if (!z.an) { if (Math.hypot(dx, dy) < 8) return; if (dy < Math.abs(dx) * 1.3 || !v.cancelable) { z = null; return; } z.an = true; z.y = t.clientY; }
      if (v.cancelable) v.preventDefault(); const jetzt = performance.now(); z.v = z.v * .4 + (t.clientY - z.ly) / Math.max(1, jetzt - z.zeit) * .6; z.ly = t.clientY; z.zeit = jetzt; z.dy = Math.max(0, t.clientY - z.y); zieh(z.dy);
    }, { passive: false });
    e.addEventListener('touchend', () => aus(z?.dy > 110 || z?.dy > 24 && z.v > .5)); e.addEventListener('touchcancel', () => aus(false));
  };
  const zurueckgleiten = e => { e.style.transition = 'translate .22s ease-out'; e.style.translate = ''; setTimeout(() => { e.style.transition = ''; }, 240); };
  const f = $('feld');
  ziehbar(f, v => { if (v.target.closest('input,textarea,select,.halter')) return false; for (let e = v.target; e && e !== f; e = e.parentElement) if (e.scrollTop > 0) return false; return f.scrollTop <= 0; }, dy => { f.style.translate = `0 ${dy}px`; }, zu => { if (!zu) return zurueckgleiten(f); schliess(); f.style.translate = ''; });

  // Wer beim Scrollen auf einem Regler landet, verstellt ihn nicht: Ging die Bewegung hoch oder runter, gilt wieder der alte Wert
  let regler = null; const reglerEnde = v => {
    const r = regler; regler = null; if (!r || v.type === 'pointerup' && Math.abs(v.clientY - r.y) < Math.max(12, Math.abs(v.clientX - r.x))) return;
    setTimeout(() => { if (r.e.value === r.w) return; /* auch wenn das Feld inzwischen neu gemalt ist: der alte Regler meldet noch */  r.e.value = r.w; r.e.dispatchEvent(new Event('input', { bubbles: true })); });
  };
  document.addEventListener('pointerdown', v => { regler = v.pointerType === 'touch' && v.target.type === 'range' ? { e: v.target, w: v.target.value, x: v.clientX, y: v.clientY } : null; }, true);
  for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, reglerEnde, true);

  const s = $('schau'), bild = () => $('band').children[nr];
  ziehbar($('band'), () => Zoom.k === 1, dy => { const g = bild(); s.classList.add('handyzug'); s.style.setProperty('--deck', Math.max(.25, 1 - dy / 500)); g.style.translate = `0 ${dy}px`; g.style.scale = Math.max(.8, 1 - dy / 1600); }, zuK => {
    const g = bild(), auf = () => { s.classList.remove('handyzug'); s.style.removeProperty('--deck'); g.style.scale = ''; }; if (zuK) fluss(() => { auf(); g.style.translate = ''; zu(); }); else { auf(); zurueckgleiten(g); }
  });

  // „3 / 17“ in der Großansicht, auch am PC (grossansicht.css)
  const zahl = neu('div'); zahl.id = 'handyzahl'; s.append(zahl);
  const zaehlen = () => { zahl.textContent = s.hidden || liste.length < 2 ? '' : `${nr + 1} / ${liste.length}`; };
  new MutationObserver(zaehlen).observe($('text'), { childList: true }); new MutationObserver(() => { zaehlen(); farbe(); }).observe(s, { attributes: true, attributeFilter: ['hidden'] });
}
