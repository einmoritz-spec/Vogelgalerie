// Größenvergleich: langes Drücken oder Rechtsklick geht direkt ins Bearbeiten. Trifft es ein Tier, ist es gleich ausgewählt
(() => {
  const R = $('blatt'), LANG = 480; let uhr = 0, von = null;
  function los(id) { if (!bearbeiten) umschalten(true); vogelwahl = voegel.has(id) ? id : null; tafel(true); dock(); }
  // Am Handy darf die Leiste unten das ausgewählte Tier nicht verdecken. Erst nach dem Loslassen, solange der Finger liegt, scrollt nichts
  function freiRuecken() { const e = bearbeiten && voegel.get(vogelwahl)?.b.getBoundingClientRect(), zu = e && Math.min(e.bottom + 14 - $('dock').getBoundingClientRect().top, e.top - 70); if (zu > 0) scrollBy({ top: zu, behavior: 'smooth' }); }
  const halt = () => { clearTimeout(uhr); uhr = 0; von = null; };
  // Das Handymenü zum Bild bleibt immer weg. Android meldet langes Drücken auch als Rechtsklick, dort zählt aber schon die eigene Uhr
  let finger = false; addEventListener('pointerdown', e => { finger = e.pointerType !== 'mouse'; }, true);
  R.addEventListener('contextmenu', e => { if (alsGast()) return; e.preventDefault(); if (!finger && !Zieht) { los(Blick.finde(e)); freiRuecken(); } });
  R.addEventListener('pointerdown', e => {
    halt(); if (e.button || !e.isPrimary || alsGast() || bearbeiten) return; von = [e.clientX, e.clientY]; const id = Blick.finde(e);
    uhr = setTimeout(() => { halt(); if (seite !== 'tafel' || bearbeiten) return; navigator.vibrate?.(12); los(id); const auf = () => { removeEventListener('pointerup', auf); removeEventListener('pointercancel', auf); setTimeout(freiRuecken, 60); }; addEventListener('pointerup', auf); addEventListener('pointercancel', auf); }, LANG);
  });
  addEventListener('pointermove', e => { if (von && Math.hypot(e.clientX - von[0], e.clientY - von[1]) > 10) halt(); }); for (const w of ['pointerup', 'pointercancel', 'scroll']) addEventListener(w, halt);
})();
