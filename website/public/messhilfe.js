// Hilfe beim Nachmessen von Vögeln: eine kleine Zeichnung zeigt, wo die Punkte der gewählten Strecke hingehören
const Messhilfe = (() => {
  // Strecken auf der Zeichnung (140 × 84), dieselben Schlüssel wie VOGELTEILE
  const WEG = { koerper: [[8, 25], [35, 23], [72, 42], [133, 63]], rumpf: [[18, 21.500], [36, 23], [70, 41], [104, 53]], fluegel: [[45, 40], [116, 56]], schwanz: [[104, 53], [133, 63]], schnabel: [[8, 25], [18, 21.500]], lauf: [[72, 66], [70, 79]] };
  function bild(teil) {
    const p = WEG[teil]; if (!p) return ''; const l = p.map(q => q.join()).join(' ');
    return `<svg viewBox="0 0 140 84" aria-hidden="true"><g class="vogel"><path d="M8 25 L18 20 C21 13 32 11 38 17 C43 22 47 26 56 29 C76 34 94 44 106 50 L134 61 L132 66 L102 60 C92 66 76 68 64 64 C50 60 39 50 36 39 C34 34 31 31 26 30 C22 29 20 27 19 25.500 Z"/><path class="bein" d="M72 64 L72 66 L70 79 M63 79.500 L73 79.500"/><path class="strich" d="M45 40 C62 36 90 46 116 56 C94 60 58 56 45 40 Z"/><circle class="auge" cx="27" cy="20" r="1.500"/></g><polyline points="${l}"/>${[p[0], p.at(-1)].map(q => `<circle class="ende" cx="${q[0]}" cy="${q[1]}" r="3.200"/>`).join('')}</svg>`;
  }
  // Körper und Rumpf bekommen zwei Punkte dazwischen, damit die Linie einem aufrechten Hals folgen kann. Gerade ändert sich dadurch nichts
  const biegbar = (a, m) => { if (a.k === 'v' && ['koerper', 'rumpf'].includes(m.teil) && m.p.length === 2) { const [a, b] = m.p, t = q => [0, 1].map(i => Math.round((a[i] + (b[i] - a[i]) * q) * 10) / 10); m.p = [a, t(1 / 3), t(2 / 3), b]; } return m; };
  function zeigen(e, a, teil) { const s = a.k === 'v' ? bild(teil) : ''; e.hidden = !s; e.innerHTML = s; }
  // Die Zeichnung steht unten links und weicht der Messlinie in die nächste freie Ecke aus. p in Bildschirmpunkten
  function platz(e, p) {
    if (e.hidden) return; const W = e.parentNode.clientWidth, H = e.parentNode.clientHeight, b = e.offsetWidth + 30, h = e.offsetHeight + 30, q = p.slice(1).flatMap((z, i) => [0, .25, .5, .75, 1].map(t => p[i].map((v, k) => v + (z[k] - v) * t)));
    const drin = ([r, o]) => q.filter(([x, y]) => (r ? x > W - b : x < b) && (o ? y < h : y > H - h)).length, jetzt = [e.classList.contains('rechts'), e.classList.contains('oben')]; if (!drin(jetzt)) return;
    const [r, o] = [[false, false], [true, false], [true, true], [false, true]].sort((x, y) => drin(x) - drin(y))[0]; e.classList.toggle('rechts', r); e.classList.toggle('oben', o);
  }
  // Wie viel der Linie neben dem Tier verläuft (0 bis 1), gemessen am groben Umriss. Viel Luft heißt meist: Sie geht bei einem fliegenden Vogel von Flügel zu Flügel oder schneidet den Hals ab
  function luft(f, m) {
    if (!f.um || !['koerper', 'rumpf'].includes(m.teil)) return 0; const [w0, x] = f.um.split(' '), w = +w0, h = Math.floor(x.length * 4 / w), [X, Y, W, H] = f.tafel, bit = (a, b) => a >= 0 && b >= 0 && a < w && b < h && parseInt(x[(b * w + a) >> 2] || '0', 16) >> 3 - ((b * w + a) & 3) & 1; let n = 0, aus = 0;
    for (let i = 1; i < m.p.length; i++) { const [a, b] = [m.p[i - 1], m.p[i]], z = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(W, H) * 88)); for (let k = 0; k < z; k++) { const t = (k + .5) / z; n++; if (!bit(Math.floor((a[0] + (b[0] - a[0]) * t - X) / W * w), Math.floor((a[1] + (b[1] - a[1]) * t - Y) / H * h))) aus++; } } return n ? aus / n : 0;
  }
  const daneben = (f, m) => ART[f.art]?.k === 'v' && luft(f, m) > .3;
  // Vögel im Größenvergleich, deren Linie wahrscheinlich falsch liegt und die noch niemand mit dieser Warnung bestätigt hat
  const fraglich = () => ARTEN.filter(a => a.k === 'v').flatMap(tafelfotos).filter(f => !f.mess.gut && daneben(f, f.mess));
  function reihe() {
    const l = fraglich().map(f => f.id); let i = -1; schliess(); const ende = () => { messenZu(); neuzeichnen(); };
    const weiter = () => { if (++i >= l.length) return ende(); const k = neu('div', 'mfolge'), z = neu('div', 'mfz'), x = neu('button', 'sym'); x.innerHTML = I.kreuz; x.title = 'Beenden'; x.setAttribute('aria-label', 'Beenden'); x.onclick = ende; z.append(neu('b', '', ART[FOTO[l[i]].art].name), neu('span', '', `${i + 1} von ${l.length}`), x); k.append(z); messen(l[i], weiter, { kopf: k, weiter: () => { messenZu(); weiter(); } }); };
    weiter();
  }
  function knopf() { const n = alsGast() ? 0 : fraglich().length; if (!n) return []; const b = neu('button', 'tk lueckenk'); b.innerHTML = I.mass; b.append(neu('span', '', n === 1 ? '1 Größe prüfen' : n + ' Größen prüfen')); b.onclick = reihe; return [b]; }
  return { biegbar, zeigen, platz, luft, daneben, fraglich, knopf };
})();
