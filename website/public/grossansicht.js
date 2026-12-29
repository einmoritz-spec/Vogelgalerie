// Großansicht: „Zurück“ am Gerät schließt nur das Foto, dazu Zoom mit zwei Fingern, Doppeltippen, Mausrad oder + und -.
// ---------- Zurück ----------
// Jedes geöffnete Foto ist ein eigener Schritt im Verlauf. Wer nach dem Schließen woandershin will: zu(() => geh('tafel')), sonst kreuzen sich die beiden Schritte.
let schrittWeg = null; // Schließen per Knopf nimmt den Schritt selbst zurück, das meldet der Browser erst etwas später
// Jedes Foto hat dabei seine eigene Adresse, #foto-<id>. von = Adresse der Seite darunter, dorthin führt das Schließen auch nach dem Neuladen
const FOTOHASH = /^#foto-([\w-]+)$/, fotoAusHash = () => location.hash.match(FOTOHASH)?.[1] || '', seitenHash = () => fotoAusHash() ? history.state?.von || '' : location.hash;
const fotoSchritt = id => { if (!schrittWeg) history.pushState({ schau: id, von: seitenHash() }, '', '#foto-' + id); };
function fotoSchrittWeg(dann) { if (history.state?.schau && !schrittWeg) { schrittWeg = [dann]; history.back(); } else if (schrittWeg) schrittWeg.push(dann); else dann?.(); }
addEventListener('popstate', e => {
  const da = e.state?.schau, auf = !$('schau').hidden;
  if (schrittWeg) { const l = schrittWeg; schrittWeg = null; if (auf) fotoSchritt(liste[nr].id); l.forEach(f => f?.()); return; } // inzwischen ist schon das nächste Foto offen
  if (auf && !da) { if ($('fenster')?.open) { if ($('fenster').dispatchEvent(new Event('cancel', { cancelable: true }))) $('fenster').close(); /* ungespeicherter Text bleibt offen */ fotoSchritt(liste[nr].id); } else fluss(() => zuklappen()); }
  else if (!auf && da) fotoAusAdresse();
});
// Beim Blättern zieht die Adresse mit, aber erst wenn es ruhig ist: Browser erlauben nur wenige Wechsel in kurzer Zeit
let adressUhr = 0;
function fotoAdresse() { clearTimeout(adressUhr); adressUhr = setTimeout(() => { const id = liste[nr]?.id, s = history.state; if (id && s?.schau && s.schau !== id && !schrittWeg && !$('schau').hidden) history.replaceState({ ...s, schau: id }, '', '#foto-' + id); }, 200); }
// Öffnet das Foto aus der Adresse: eingefügter Link, Neuladen oder „Vorwärts“. FOTO kennt nur, was der Server diesem Besucher gibt.
// Ob es ein anderes Foto nicht gibt oder ob es verborgen ist, sagt die Meldung absichtlich nicht
function fotoAusAdresse() {
  const id = fotoAusHash(), f = FOTO[id]; if (!id || !$('schau').hidden) return; const s = ausHash(); if (history.state?.schau && woanders(s)) geh(s, false);
  const vorn = f && !$('buehne').hidden ? buehneFotos() : [], da = f && (sichtbar(f) || !alsGast() || vorn.includes(f)), aus = liste.includes(f) ? null : vorn.includes(f) ? vorn : [f];
  if (da && history.state?.schau) return zeigen(id, aus, true);
  history.replaceState(null, '', history.state?.schau ? seitenHash() || '#' + HASH.bilder : '#' + seitenName(seite)); if (da) zeigen(id, aus); else melden('Dieses Foto ist hier nicht zu sehen.');
}

// ---------- Neu zeichnen, während ein Foto offen ist ----------
// seiteZeichnen() stellt liste auf die Seite darunter um. Dort fehlen Startbild, Bilder eines Albums oder solche, die nach dem Speichern nicht mehr zum Filter passen: also die eigenen Bilder behalten, nur mit den neuen Angaben
function schauBehalten(ids) {
  const da = ids.filter(id => FOTO[id]), v = vorher; liste = da.map(id => FOTO[id]); if (da.length === ids.length) return; if (!da.length) return zu();
  zeigen(ids.slice(nr).find(id => FOTO[id]) || da.at(-1), liste, true); vorher = v; // inzwischen gelöscht, etwa am anderen Gerät: weiter mit dem nächsten
}

// ---------- Zoom ----------
// Das Bild wird um seine Mitte vergrößert (k) und verschoben (x, y)
const ZOOM_MAX = 6, ZOOM_TIPP = 2.5;
let Zoom = { k: 1, x: 0, y: 0 }, Finger = null, schwung = 0, scharfUhr = 0;
function zoomMasse() {
  const g = $('band').children[nr], i = g?.firstChild; if (!i?.naturalWidth) return null; const W = i.offsetWidth, H = i.offsetHeight, s = Math.min(W / i.naturalWidth, H / i.naturalHeight);
  return { i, B: g.offsetWidth, H: g.offsetHeight, cx: i.offsetLeft - g.offsetLeft + W / 2, cy: i.offsetTop - g.offsetTop + H / 2, w: i.naturalWidth * s, h: i.naturalHeight * s };
}
function zoomSetzen(k, x, y, weich) {
  const m = zoomMasse(); if (!m) return; const rand = (v, c, l, L) => { const a = l * k / 2 - c, b = L - c - l * k / 2; return klemm(v, Math.min(a, b), Math.max(a, b)); }, passt = (l, L) => l * k <= L, mitte = (c, L) => (L / 2 - c) * Math.min(1, Math.max(0, k - 1)); // größer als der Bildschirm: bis an den Rand schiebbar, sonst zur Mitte hin
  Zoom = { k, x: rand(passt(m.w, m.B) ? mitte(m.cx, m.B) : x, m.cx, m.w, m.B), y: rand(passt(m.h, m.H) ? mitte(m.cy, m.H) : y, m.cy, m.h, m.H) }; if (k === 1) Zoom.x = Zoom.y = 0;
  m.i.classList.toggle('weich', !!weich); m.i.style.transform = k === 1 ? '' : `translate(${Zoom.x}px,${Zoom.y}px) scale(${k})`; $('schau').classList.toggle('nah', k !== 1); clearTimeout(scharfUhr); if (k > 1) scharfUhr = setTimeout(() => zoomScharf(m.i, m.w * k), 180);
}
// Vergrößern, sodass die Stelle unter dem Finger dort bleibt
function zoomAuf(k, px, py, weich, von = Zoom, qx = px, qy = py) { const m = zoomMasse(); if (!m) return; zoomSetzen(k, px - m.cx - (qx - m.cx - von.x) / von.k * k, py - m.cy - (qy - m.cy - von.y) / von.k * k, weich); }
// Erst jetzt die größere Fassung holen, und erst tauschen, wenn sie fertig ist. bildSatz enthält nie das Original
function zoomScharf(i, breit) {
  const n = Math.ceil(breit / 200) * 200; if (n <= (i._breit || 0)) return; i._breit = n; const g = new Image(); g.sizes = n + 'px'; g.srcset = i.srcset; g.decode().then(() => { if (i._breit === n) i.sizes = g.sizes; }, () => { i._breit = 0; });
}
function zoomAus(weich) { cancelAnimationFrame(schwung); clearTimeout(scharfUhr); Finger = null; if (Zoom.k !== 1) zoomSetzen(1, 0, 0, weich); Zoom = { k: 1, x: 0, y: 0 }; $('schau').classList.remove('nah'); }
const zoomStufe = (d, px = innerWidth / 2, py = innerHeight / 2, weich = true) => { const k = klemm(Zoom.k * d, 1, ZOOM_MAX); k < 1.02 ? zoomAus(weich) : zoomAuf(k, px, py, weich); };

// Finger: zwei vergrößern, einer schiebt das vergrößerte Bild. Unvergrößert blättert ein Finger wie gewohnt.
function fingerLegen(t) {
  cancelAnimationFrame(schwung); if (t.length > 1) { const [a, b] = t; Finger = { n: 2, d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2, von: { ...Zoom } }; }
  else Finger = t.length && Zoom.k !== 1 ? { n: 1, x: t[0].clientX, y: t[0].clientY, von: { ...Zoom }, vx: 0, vy: 0, lx: t[0].clientX, ly: t[0].clientY, zeit: performance.now() } : null;
}
$('band').addEventListener('touchstart', e => { if (e.touches.length > 1 && Zoom.k === 1) $('band').scrollTo({ left: nr * $('band').clientWidth, behavior: 'instant' }); fingerLegen(e.touches); }, { passive: true });
$('band').addEventListener('touchmove', e => {
  const f = Finger, [a, b] = e.touches; if (!f) return;
  if (f.n === 2 && b) { if (e.cancelable) e.preventDefault(); const k = klemm(f.von.k * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / f.d, .8, ZOOM_MAX); zoomAuf(k, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2, false, f.von, f.x, f.y); return; }
  if (f.n !== 1 || !f.zieht && Math.hypot(a.clientX - f.x, a.clientY - f.y) < 7) return; if (e.cancelable) e.preventDefault(); if (!f.zieht) { f.zieht = true; f.x = a.clientX; f.y = a.clientY; }
  const t = performance.now(), dt = Math.max(1, t - f.zeit); f.vx = f.vx * .4 + (a.clientX - f.lx) / dt * .6; f.vy = f.vy * .4 + (a.clientY - f.ly) / dt * .6; f.lx = a.clientX; f.ly = a.clientY; f.zeit = t; zoomSetzen(Zoom.k, f.von.x + a.clientX - f.x, f.von.y + a.clientY - f.y);
}, { passive: false });
function fingerWeg(e) {
  const f = Finger; if (e.touches.length) return fingerLegen(e.touches); Finger = null; if (Zoom.k !== 1 && Zoom.k < 1.08) return zoomAus(true);
  if (f?.zieht && performance.now() - f.zeit < 60 && !matchMedia('(prefers-reduced-motion:reduce)').matches) { let { vx, vy } = f, vor = performance.now(); const lauf = t => { const dt = Math.min(40, Math.max(0, t - vor)); vor = t; zoomSetzen(Zoom.k, Zoom.x + vx * dt, Zoom.y + vy * dt); vx *= .995 ** dt; vy *= .995 ** dt; if (Math.hypot(vx, vy) > .03) schwung = requestAnimationFrame(lauf); }; schwung = requestAnimationFrame(lauf); }
}
for (const t of ['touchend', 'touchcancel']) $('band').addEventListener(t, fingerWeg);

// Maus: Rad vergrößert, Ziehen schiebt
$('band').addEventListener('wheel', e => { if (!e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY)) { if (Zoom.k !== 1) { e.preventDefault(); zoomSetzen(Zoom.k, Zoom.x - e.deltaX, Zoom.y - e.deltaY); } return; } e.preventDefault(); zoomStufe(Math.exp(-klemm(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * (e.ctrlKey ? .01 : .002)), e.clientX, e.clientY, false); }, { passive: false });
let gezogen = false;
$('band').addEventListener('pointerdown', e => {
  gezogen = false; if (e.pointerType !== 'mouse' || e.button || Zoom.k === 1) return; e.preventDefault(); const von = { ...Zoom }; $('schau').classList.add('greift');
  const zug = v => { if (!gezogen && Math.hypot(v.clientX - e.clientX, v.clientY - e.clientY) < 5) return; gezogen = true; zoomSetzen(Zoom.k, von.x + v.clientX - e.clientX, von.y + v.clientY - e.clientY); }, ende = () => { removeEventListener('pointermove', zug); for (const t of ['pointerup', 'pointercancel']) removeEventListener(t, ende); $('schau').classList.remove('greift'); };
  addEventListener('pointermove', zug); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, ende);
});
// Einmal antippen blendet die Schrift aus und ein, zweimal vergrößert. Das einmalige wartet kurz, ob noch eins kommt.
let Tipp = null;
$('band').onclick = e => {
  if (gezogen) { gezogen = false; return; } const v = Tipp; Tipp = null; clearTimeout(v?.uhr);
  if (v && Math.hypot(e.clientX - v.x, e.clientY - v.y) < 40) return Zoom.k !== 1 ? zoomAus(true) : zoomAuf(ZOOM_TIPP, e.clientX, e.clientY, true);
  Tipp = { x: e.clientX, y: e.clientY, uhr: setTimeout(() => { Tipp = null; if (Zoom.k === 1 && !$('schau').hidden) $('schau').classList.toggle('pur'); }, 280) };
};
addEventListener('keydown', e => { if ($('schau').hidden || $('fenster') || e.ctrlKey || e.metaKey || !['+', '-', '0'].includes(e.key)) return; e.preventDefault(); e.key === '0' ? zoomAus(true) : zoomStufe(e.key === '+' ? 1.5 : 1 / 1.5); });
addEventListener('resize', () => { if (Zoom.k !== 1) zoomAus(); });
