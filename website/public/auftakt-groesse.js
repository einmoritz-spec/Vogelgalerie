// Käfer bis Schwan: Beim Scrollen zoomt die Seite vom kleinsten zum größten Tier heraus, alle im selben Maßstab.
// Breite und Höhe kommen aus der Messung jedes Fotos (mitMass in tafel.js), nichts ist geschätzt.
const zoomMoeglich = a => { if (!a.laenge || a.ohne) return null; const gut = f => f?.t && !f.jung && f.ok && f.mess && f.tafel && sichtbar(f), f = tafelfotos(a).find(gut) || FOTOS.find(f => f.art === a.id && !f.ab && gut(f)); if (!f) return null; const [w, h] = mitMass(f); return w > 0 && h > 0 && isFinite(w + h) ? { a, f, w, h, cm: mitte(a) } : null; };
const zoomAlle = () => ARTEN.map(zoomMoeglich).filter(Boolean).sort((x, y) => x.cm - y.cm || nachName(x.a.name, y.a.name));
// Von selbst: gleichmäßig über die Größen verteilt, das kleinste und das größte sind immer dabei. Was in „Echte Größe“ abgewählt ist, bleibt weg
function zoomTiere(eng) {
  const g = S.start.groesse, alle = zoomAlle(); if (!g.auto) { const da = new Set(g.arten); return alle.filter(t => da.has(t.a.id)); }
  const l = alle.filter(t => !S.tafel.fotos[t.a.id] || S.tafel.fotos[t.a.id].length), n = Math.min(l.length, eng ? Math.min(g.zahl, 8) : g.zahl); if (n >= l.length) return l;
  const lo = Math.log(l[0].cm), hi = Math.log(l.at(-1).cm), frei = new Set(l), aus = []; for (const k of [0, n - 1, ...Array.from({ length: n - 2 }, (_, i) => i + 1)]) { const z = lo + (hi - lo) * k / (n - 1); let b = null, w = 1e9; for (const t of frei) { const d = Math.abs(Math.log(t.cm) - z); if (d < w || d === w && k === n - 1) { w = d; b = t; } } frei.delete(b); aus.push(b); } return aus.sort((x, y) => l.indexOf(x) - l.indexOf(y));
}
const zoomBild = f => stilDa(f) ? `/bild/${f.id}/${S.start.groesse.bild === 'natur' ? f.tf.n : f.tf.b}` : bildT(f);
Auftakte.groesse = {
  name: 'Käfer bis Schwan', bild: '<path d="M3 20h18"/><circle cx="4.500" cy="18" r="1"/><path d="M8 20v-4h3v4M14 20V5h6v15"/>',
  fehlt: () => zoomTiere(false).length < 2 ? 'Dafür braucht es mindestens zwei gemessene Tiere oder Pflanzen.' : '',
  schl: () => zoomTiere(mobil()).map(t => [t.a.id, t.a.name, t.a.lat, t.a.laenge, t.f.id, zoomBild(t.f), t.w, t.h, !!S.tafel.spiegel[t.f.id]]),
  bauen(E, M) {
    const { W, H, kopf, fuss, eng } = M, g = S.start.groesse, ab = new AbortController(), sig = { signal: ab.signal }, rand = eng ? 16 : 40, buehne = neu('div', 'zbuehne'), mass = neu('canvas', 'zmass'), stift = mass.getContext('2d'), punkt = neu('div', 'zpunkt'), zeiger = neu('div', 'zzeiger'), tafel = neu('div', 'ztafel'), gehen = neu('div', 'zgehen'), ruhig = auftaktRuhig(), tinte = farbeVon('--tinte'), rueck = g.richtung === 'ab';
    const weich = u => u * u * (3 - 2 * u), mix = (a, b, u) => a + (b - a) * u; let x = 0; const T = zoomTiere(mobil()).map((t, i, l) => { const o = { ...t, i }; x += i ? Math.max(t.w * .13, l[i - 1].w * .16) : 0; o.x = x; x += t.w; return o; }), N = T.length, reihe = T.map(t => t.f);
    // ---------- Aufbau ----------
    for (const o of T) {
      const { a, f } = o, zahl = laenge(a).replace(MASSKURZ[massVon(a)] || '\u0000', ''); o.e = neu('button', 'ztier'); o.e.type = 'button'; o.e.setAttribute('aria-label', a.name + ' groß zeigen'); o.img = neu('img'); o.img.alt = ''; o.img.draggable = false; if (S.tafel.spiegel[f.id]) o.img.style.transform = 'scaleX(-1)'; o.img.onerror = () => { o.img.onerror = null; o.img.src = bildT(f); }; o.e.append(o.img); buehne.append(o.e);
      o.t = neu('div', 'zart'); const li = neu('div', 'zli'), mi = neu('div', 'zmi'), k = neu('button', 'zfoto'), m = neu('img'); li.append(neu('h2', '', a.name)); if (a.lat) li.append(neu('div', 'zlat', a.lat)); mi.append(neu('div', 'zzahl', zahl), neu('div', 'zwas', MASSE[massVon(a)])); k.type = 'button'; k.setAttribute('aria-label', 'Foto groß zeigen: ' + a.name); m.alt = ''; m.loading = 'lazy'; m.width = f.w; m.height = f.h; const [px, py] = f.bx ? [f.bx[0] / f.w, f.bx[1] / f.h] : [.5, .5]; m.style.objectPosition = `${px * 100}% ${py * 100}%`; m.src = bildK(f); k.append(m); k.onclick = () => zeigen(f.id, reihe); o.t.append(li, mi, k); tafel.append(o.t);
    }
    punkt.append(neu('i'), neu('span', '', T[0].a.name)); const pf = (d, p, name) => { const b = neu('button', 'zpfeil'); b.type = 'button'; b.innerHTML = `<svg viewBox="0 0 22 22" width="22" height="22"><path d="${p}"/></svg>`; b.setAttribute('aria-label', name); b.onclick = () => hin(vorn + d); return b; };
    const kl = pf(-1, 'M18 11H4M10 5l-6 6 6 6', 'Zum nächstkleineren'), gr = pf(1, 'M4 11h14M12 5l6 6-6 6', 'Zum nächstgrößeren'); gehen.append(kl, gr); if (S.start.darunter) { const w = neu('button', 'zwort', 'Alle Bilder'); w.type = 'button'; w.onclick = auftaktZurWand; gehen.append(w); }
    mass.hidden = !g.leiste; for (const e of [mass, punkt, zeiger]) e.setAttribute('aria-hidden', 'true'); buehne.append(mass, punkt, zeiger, tafel, gehen); E.append(buehne);
    for (const o of T) { const h = o.t.querySelector('h2'); if (h.offsetHeight > parseFloat(getComputedStyle(h).lineHeight) * 1.5) h.classList.add('zlang'); } // lange Namen kleiner statt zweizeilig in die Knöpfe
    // ---------- Kamera: an jedem Halt das Tier und so viele kleinere daneben, wie es verträgt ----------
    const tief = eng ? H - fuss - 232 : Math.round(H < 600 ? H * .6 : Math.min(H * .69, H - 232)), oben = Math.round(kopf + (H - kopf - fuss) * .4), dpr = Math.min(devicePixelRatio || 1, 2.5); mass.width = W * dpr; mass.height = 46 * dpr; stift.setTransform(dpr, 0, 0, dpr, 0, 0); gehen.style.bottom = fuss + (eng ? 10 : 26) + 'px'; punkt.style.setProperty('--lang', (eng ? 92 : 112) + 'px');
    const halt = T.map((o, i) => {
      const s = (j, unten) => { let top = 0; for (let q = j; q <= i; q++) top = Math.max(top, T[q].h); return Math.min((W - 2 * rand) / (o.x + o.w - T[j].x), (unten - kopf - 14) / top); }, ab = unten => { let v = i; while (v > 0 && s(v - 1, unten) >= s(i, unten) * (i === N - 1 ? .3 : .6)) v--; return v; };
      // Am Handy bleibt unter breiten Tieren Platz für ein großes Foto, hohe bekommen fast die ganze Höhe
      let von = ab(tief); const hoch = eng && s(von, oben) >= s(von, tief) * .8, unten = hoch ? oben : tief; if (hoch) von = ab(oben); o.t.style.top = unten + (g.leiste ? eng ? 48 : 62 : 26) + 'px'; o.t.classList.toggle('zhoch', hoch); o.t.style.bottom = fuss + (eng ? 66 : 0) + 'px';
      const m = s(von, unten), breit = o.x + o.w - T[von].x; return { s: m, b: unten, l: T[von].x - (W / m - breit) / 2 };
    });
    T.forEach((o, i) => { const s = o.px = halt[i].s; Object.assign(o.e.style, { width: o.w * s + 'px', height: o.h * s + 'px', top: -o.h * s + 'px' }); });
    const schritt = Math.max(380, H * (eng ? .6 : .75)); E.style.height = schritt * (N - 1) + H * 1.1 + 'px'; buehne.style.height = H + 'px';
    // ---------- Zeichnen ----------
    let t = 0, ziel = 0, laeuft = 0, vorn = -1; const anfang = () => E.getBoundingClientRect().top + scrollY;
    const lesen = () => { let r = klemm((scrollY - anfang()) / schritt, 0, N - 1); if (rueck) r = N - 1 - r; if (ruhig) { ziel = Math.round(r); return; } const i = Math.floor(r), u = r - i; ziel = i + mix(u, weich(weich(u)), .8); };
    const laden = i => { for (let k = Math.max(0, i - 3); k <= Math.min(N - 1, i + 2); k++) if (!T[k].img.getAttribute('src')) T[k].img.src = zoomBild(T[k].f); };
    const malen = () => {
      const i = Math.min(Math.floor(t), N - 2), u = t - i, a = halt[i], b = halt[i + 1], s = Math.exp(mix(Math.log(a.s), Math.log(b.s), u)), n = 1 / b.s - 1 / a.s, l = Math.abs(n) < 1e-6 ? mix(a.l, b.l, u) : mix(a.l, b.l, (1 / s - 1 / a.s) / n), base = mix(a.b, b.b, u); mass.style.transform = `translate3d(0,${base}px,0)`;
      for (const q of T) {
        let o = q.i === 0 ? 1 : weich(klemm((t - q.i + .72) / .34, 0, 1)); q.sx = (q.x - l) * s; q.sw = q.w * s; q.sh = q.h * s; q.sy = base - q.sh; if (q.sx < rand - 3) o *= 1 - weich(klemm((rand - 3 - q.sx) / (q.sw * .45 + 12), 0, 1));
        q.da = o > .4 && q.sx < W && q.sx + q.sw > 0; q.e.style.opacity = o; q.e.style.visibility = o > 0 && q.sx < W + 50 && q.sx + q.sw > -50 ? 'visible' : 'hidden'; q.e.style.transform = `translate3d(${q.sx}px,${base}px,0) scale(${s / q.px})`;
      }
      const k = T[0]; punkt.style.opacity = weich(klemm((24 - k.sw) / 10, 0, 1)) * (k.sx > 8 && k.sx < W * .7 ? 1 : 0); punkt.style.transform = `translate3d(${k.sx + k.sw / 2}px,${base - k.sh - 3}px,0)`; if (g.leiste) lineal(s, l);
      const v = Math.round(t); if (v !== vorn) { T[vorn]?.t.classList.remove('an'); vorn = v; T[v].t.classList.add('an'); kl.disabled = !v; gr.disabled = v === N - 1; zeiger.style.opacity = 0; laden(v); } tafel.style.opacity = klemm(1.25 - Math.abs(base - halt[v].b) / 24, 0, 1);
    };
    const lineal = (s, l) => {
      const c = stift; c.clearRect(0, 0, W, 46); c.fillStyle = tinte; c.fillRect(0, 0, W, 1.5); const min = eng ? 62 : 96, e = Math.floor(Math.log10(min / s)), m = [1, 2, 5, 10].find(k => k * 10 ** e * s >= min) || 10, gross = m * 10 ** e, teil = m === 2 ? 4 : m === 5 ? 5 : 10, fein = gross / teil; c.font = '500 13px Mona,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top';
      for (let n = Math.max(0, Math.ceil(l / fein)); n * fein < l + W / s; n++) { const x = (n * fein - l) * s, voll = n % teil === 0, v = n * fein; c.fillRect(x - .6, 0, 1.2, voll ? 17 : n % (teil / 2) === 0 ? 11 : 6); if (voll && x > 22 && x < W - 24) c.fillText(!n ? '0' : gross < .99 ? zahlDe(v * 10, 2) + ' mm' : v < 99.9 ? zahlDe(v) + ' cm' : zahlDe(v / 100, 2) + ' m', x, 23); }
    };
    const lauf = () => { const d = ziel - t; if (ruhig || Math.abs(d) < .0006) { t = ziel; malen(); laeuft = 0; buehne.classList.remove('bewegt'); return; } t += d * .17; malen(); laeuft = requestAnimationFrame(lauf); };
    const hin = i => { i = klemm(i, 0, N - 1); scrollTo({ top: anfang() + schritt * (rueck ? N - 1 - i : i), behavior: ruhig ? 'instant' : 'smooth' }); };
    addEventListener('scroll', () => { lesen(); if (ziel !== t && !laeuft) { buehne.classList.add('bewegt'); laeuft = requestAnimationFrame(lauf); } }, { passive: true, ...sig });
    addEventListener('keydown', e => { if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && auftaktTaste(e)) { e.preventDefault(); hin(vorn + (e.key === 'ArrowRight' ? 1 : -1)); } }, sig);
    // Auch winzige Tiere treffen: das nächste unter dem Finger, bei Überlappung das kleinere
    const treffer = e => { const r = buehne.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let b = null, w = 1e9; for (const q of T) { if (!q.da) continue; const d = Math.hypot(Math.max(q.sx - x, 0, x - q.sx - q.sw), Math.max(q.sy - y, 0, y - q.sy - q.sh)), v = d * 1000 + Math.sqrt(q.sw * q.sh); if (d <= 24 && v < w) { w = v; b = q; } } return b; };
    buehne.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.classList.contains('ztier')) return; const q = e.detail === 0 && b ? T.find(o => o.e === b) : treffer(e); if (q) zeigen(q.f.id, reihe); });
    if (matchMedia('(hover:hover)').matches) { buehne.addEventListener('pointermove', e => { const q = e.target.closest('.zgehen,.zfoto') ? null : treffer(e); buehne.style.cursor = q ? 'pointer' : ''; if (!q || q.i === vorn) return void (zeiger.style.opacity = 0); zeiger.textContent = q.a.name; const b = zeiger.offsetWidth; zeiger.style.transform = `translate(${klemm(q.sx + q.sw / 2 - b / 2, 8, W - b - 8)}px,${Math.max(kopf + 4, q.sy - 38)}px)`; zeiger.style.opacity = 1; }); buehne.addEventListener('pointerleave', () => { zeiger.style.opacity = 0; }); }
    lesen(); t = ziel; malen(); document.fonts?.ready.then(() => !ab.signal.aborted && malen()); const spaet = setTimeout(() => T.forEach((_, i) => laden(i)), 2500);
    return () => { ab.abort(); clearTimeout(spaet); cancelAnimationFrame(laeuft); };
  },
  feld(zeile) {
    const g = S.start.groesse, n = zoomTiere(false).length, max = Math.min(16, zoomAlle().length);
    return [neu('h3', '', 'Tiere und Pflanzen'), wahlreihe([[true, 'Automatisch'], [false, 'Selbst wählen']], g.auto, k => { if (!k && !g.arten.length) { S.start.groesse.arten = zoomTiere(false).map(t => t.a.id); Auf.wahl = true; } startAendern(s => { s.groesse.auto = k; }); }), ...(g.auto ? max > 3 ? [startRegler('Anzahl', 3, max, klemm(g.zahl, 3, max), v => { S.start.groesse.zahl = v; })] : [] : [zeile('Auswahl', n + (n === 1 ? ' Art' : ' Arten'), () => { Auf.wahl = true; inhalt(); $('feld').scrollTop = 0; })]),
      neu('h3', '', 'Beginnt mit'), startReihe([['auf', 'Dem kleinsten'], ['ab', 'Dem größten']], 'groesse', 'richtung'), neu('h3', '', 'Darstellung'), startReihe([['natur', 'Originalfoto'], ['blatt', 'Zeichnung']], 'groesse', 'bild'), neu('h3', '', 'Hintergrund'), startReihe([['papier', 'Papier'], ['seite', 'Wie die Seite']], 'groesse', 'grund'), startSchalter('Maßstab', 'groesse', 'leiste')];
  },
  wahl() {
    const s = neu('div', 'suche'), e = neu('input'), d = neu('div'), u = neu('div', 'wfuss'), z = neu('span'), ok = neu('button', 'ja', 'Fertig'), alle = zoomAlle().reverse();
    const malen = () => { const q = Auf.such.trim().toLowerCase(), l = alle.filter(t => !q || [t.a.name, t.a.lat, t.a.gruppe].join(' ').toLowerCase().includes(q)), an = t => S.start.groesse.arten.includes(t.a.id); d.replaceChildren(...(l.length ? l.map(t => haken(t.a.name, an(t), () => { const g = S.start.groesse, da = an(t); if (da && zoomTiere(false).length < 3) return melden('Zwei müssen bleiben.'); g.arten = da ? g.arten.filter(i => i !== t.a.id) : [...g.arten, t.a.id]; Speicher.merken(); auftakt(); malen(); }, laenge(t.a))) : [neu('p', 'nix', 'Nichts gefunden.')])); z.textContent = zoomTiere(false).length + ' von ' + alle.length; };
    e.id = 'asuche'; e.type = 'search'; e.placeholder = 'Art oder Gruppe suchen'; e.setAttribute('aria-label', e.placeholder); e.value = Auf.such; e.oninput = () => { Auf.such = e.value; malen(); }; s.append(e); ok.type = 'button'; ok.onclick = () => { Auf.wahl = false; inhalt(); $('feld').scrollTop = 0; }; u.append(z, ok); malen(); return [s, d, u];
  }
};
