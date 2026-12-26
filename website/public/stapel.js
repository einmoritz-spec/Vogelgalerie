// Mehrere Bilder beim Hochladen auf einmal benennen: Gruppen nach Art, Auswahl durch Darüberziehen, zuletzt benutzte Arten
const Stapel = { zug: null, unten: false, offen: false, klickAus: 0, zuletzt: [] };
// Fehlerhafte zuerst, dann alles ohne Art, danach je Art eine Gruppe
function hochGruppen() {
  const g = new Map(), dazu = (k, name, q, rang) => { if (!g.has(k)) g.set(k, { name, rang, l: [] }); g.get(k).l.push(q); };
  for (const q of Q) q.status === 'fehler' ? dazu('fehler', 'Nicht geklappt', q, 0) : q.status === 'liest' || q.status === 'bereit' && !q.art ? dazu('ohne', 'Ohne Art', q, 1) : q.status === 'bereit' ? dazu('a' + q.art + (istJung(q) ? '+' : ''), artFuer(q).name, q, 3) : q.status === 'fertig' ? dazu('fertig', 'Fertig', q, 4) : dazu('laedt', 'Wird hochgeladen', q, 2);
  // Arten mit nur einem Bild teilen sich eine Gruppe, sonst bekäme jedes Bild eine eigene Zeile
  const l = [...g.values()], solo = l.filter(x => x.rang === 3 && x.l.length === 1); if (solo.length > 1) { for (const x of solo) l.splice(l.indexOf(x), 1); l.push({ name: 'Einzelne Bilder', rang: 3.5, l: solo.flatMap(x => x.l) }); }
  return l.sort((a, b) => a.rang - b.rang);
}
const hochReihe = () => hochGruppen().flatMap(g => g.l);
function gruppenkopf(g) {
  const l = g.l.filter(q => q.status === 'bereit'), b = neu('button', 'hgr'), alle = l.length > 0 && l.every(q => qw.has(q)); b.type = 'button'; b.disabled = !l.length; if (l.length) { const i = neu('i'); i.innerHTML = I.haken; b.append(i); b.setAttribute('aria-pressed', alle); }
  b.append(neu('b', '', g.name), neu('span', '', g.l.length)); b.onclick = () => { for (const q of l) alle ? qw.delete(q) : qw.add(q); hochMalen(); }; return b;
}
function artGemerkt(id) { Stapel.zuletzt = [id, ...Stapel.zuletzt.filter(x => x !== id)]; }
// Ein Tipp genügt für Arten, die gerade dran waren oder zuletzt hochgeladen wurden
function artChips(jetzt, setz) {
  const l = [...new Set([...Stapel.zuletzt, ...Q.map(q => q.art), ...FOTOS.slice(0, 60).map(f => f.art)])].filter(id => ALLEID[id]).slice(0, 6), d = neu('div', 'chips hzuletzt');
  for (const id of l) { const b = neu('button', 'chip' + (id === jetzt ? ' an' : ''), ALLEID[id].name); b.type = 'button'; b.setAttribute('aria-pressed', id === jetzt); b.onclick = () => setz(id); d.append(b); } return l.length ? d : null;
}
// Neuzeichnen aus dem Hintergrund stört weder Tippen noch Ziehen, es wartet bis danach
const beschaeftigt = () => Stapel.unten || !!document.activeElement?.closest?.('.hseite input');
function hochSpaeter() { Stapel.offen = true; nachgeholt(); }
const nachgeholt = () => setTimeout(() => { if (Stapel.offen && !beschaeftigt()) { Stapel.offen = false; hochMalen(); } }, 80);
$('hoch').addEventListener('focusout', nachgeholt);

// Darüberziehen wählt alles vom ersten bis zum letzten Bild. Am Handy quer ziehen, hoch und runter scrollt weiter.
$('hoch').addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button) return; Stapel.unten = true; const k = e.target.closest('.hk.bereit'); if (!k) return;
  Stapel.zug = { x: e.clientX, y: e.clientY, k, an: !qw.has(k.bild), vorher: new Set(qw), laeuft: false };
});
function zugMalen(x, y) {
  const z = Stapel.zug, k = document.elementFromPoint(x, y)?.closest('.hk'); if (k) z.bis = k; const l = [...$('hoch').querySelectorAll('.hk')], i = l.indexOf(z.k), j = l.indexOf(z.bis || z.k); qw = new Set(z.vorher);
  l.forEach((k, n) => { if (n >= Math.min(i, j) && n <= Math.max(i, j) && k.bild.status === 'bereit') z.an ? qw.add(k.bild) : qw.delete(k.bild); const an = qw.has(k.bild); k.classList.toggle('an', an); k.setAttribute('aria-pressed', an); });
}
addEventListener('pointermove', e => {
  const z = Stapel.zug; if (!z || !e.isPrimary) return; if (!z.laeuft && Math.hypot(e.clientX - z.x, e.clientY - z.y) < 10) return;
  z.jx = e.clientX; z.jy = e.clientY; if (!z.laeuft) { z.laeuft = true; const rollen = () => { if (Stapel.zug !== z) return; const g = $('hoch').querySelector('.hgit'), r = g.getBoundingClientRect(), v = z.jy < r.top + 40 ? -9 : z.jy > r.bottom - 40 ? 9 : 0; if (v) { g.scrollTop += v; zugMalen(z.jx, klemm(z.jy, r.top + 2, r.bottom - 2)); } requestAnimationFrame(rollen); }; rollen(); } zugMalen(z.jx, z.jy);
});
function zugEnde(e) { if (!e.isPrimary) return; const z = Stapel.zug; Stapel.zug = null; Stapel.unten = false; if (z?.laeuft) { Stapel.klickAus = performance.now(); if (e.type === 'pointercancel') qw = z.vorher; Stapel.offen = true; } nachgeholt(); }
addEventListener('pointerup', zugEnde); addEventListener('pointercancel', zugEnde);
$('hoch').addEventListener('click', e => { if (performance.now() - Stapel.klickAus < 60) { e.stopPropagation(); e.preventDefault(); } }, true);
$('hoch').addEventListener('dragstart', e => e.preventDefault());
