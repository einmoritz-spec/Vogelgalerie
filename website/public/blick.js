// Zeigt die Maus in „Echte Größe“ auf ein Tier, hebt es sich vom Papier ab und alle anderen treten zurück.
// Gezählt wird der wirkliche Umriss, nicht das Rechteck: neben dem Hals des Reihers liegt man auf dem Vogel dahinter.
const Blick = (() => {
  const R = $('blatt'); let lage = [], an = null, uhr = 0, soll = null, taste = false; const masken = new Map();
  const maske = um => { let m = masken.get(um); if (!m) { const [w, x] = um.split(' '); m = { w: +w, h: 0, bit: i => parseInt(x[i >> 2] || '0', 16) >> 3 - (i & 3) & 1 }; m.h = Math.floor(x.length * 4 / m.w); masken.set(um, m); } return m; };
  function trifft(v, x, y) {
    const u = (v.spiegel ? 1 - (x - v.x) / v.w : (x - v.x) / v.w), t = (y - v.y) / v.h, rand = 7; if (x < v.x - rand || y < v.y - rand || x > v.x + v.w + rand || y > v.y + v.h + rand) return false; if (!v.um || Math.max(v.w, v.h) < 46) return true;
    const m = maske(v.um), a = Math.floor(u * m.w), b = Math.floor(t * m.h), ra = Math.min(3, Math.ceil(rand / v.w * m.w)), rb = Math.min(3, Math.ceil(rand / v.h * m.h)); for (let j = b - rb; j <= b + rb; j++) for (let i = a - ra; i <= a + ra; i++) if (i >= 0 && j >= 0 && i < m.w && j < m.h && m.bit(j * m.w + i)) return true; return false;
  }
  function finde(e) { const t = e.target.closest?.('.bz'); if (t) return t.dataset.id; const r = R.getBoundingClientRect(), x = e.clientX - r.left - R.clientLeft, y = e.clientY - r.top - R.clientTop; return lage.find(v => trifft(v, x, y))?.id || null; }
  function setzen(id) {
    clearTimeout(uhr); uhr = 0; soll = id; if (an === id) return; for (const x of R.querySelectorAll('.ist')) x.classList.remove('ist'); an = id; const e = id && voegel.get(id); R.classList.toggle('schaut', !!e); if (e) { e.b.classList.add('ist'); e.t.classList.add('ist'); }
  }
  // Kurz warten, damit beim Darüberfahren nichts flackert; von Tier zu Tier geht es schneller
  function wunsch(id) { if (id === soll) return; soll = id; clearTimeout(uhr); if (id === an) return; uhr = setTimeout(() => setzen(id), id ? an ? 40 : 90 : 160); }
  const aus = () => bearbeiten || Zieht;
  R.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; taste = false; const id = aus() ? null : finde(e); R.classList.toggle('zeigt', !!id); wunsch(id); });
  R.addEventListener('pointerleave', () => { R.classList.remove('zeigt'); if (!taste) wunsch(null); });
  R.addEventListener('focusin', e => { const b = e.target.closest('.v'); if (b && !aus() && b.matches(':focus-visible')) { taste = true; setzen(b.dataset.id); } }); R.addEventListener('focusout', () => { if (taste) { taste = false; wunsch(null); } });
  // Ein Klick gilt dem Tier, das hervorgehoben ist, nicht dem Rechteck, das zufällig oben liegt
  R.addEventListener('click', e => { if (aus() || !e.detail || !e.target.closest('.v')) return; const id = finde(e), b = e.target.closest('.v'); if (id === b.dataset.id) return; e.stopPropagation(); if (id) voegel.get(id)?.b.onclick(); }, true);
  return {
    finde,
    neu(l, s, rand, P) {
      lage = l.map((v, i) => { const p = P.v[v.id]; const w = v.w * s, h = v.h * s, e = voegel.get(v.id); e.b.style.setProperty('--hub', (1 + klemm(9 / Math.max(w, h), .02, .08)).toFixed(3)); return { id: v.id, um: v.um, spiegel: v.spiegel, x: rand + (p[0] - v.w / 2) * s, y: (p[1] - v.h / 2) * s, w, h, z: S.tafel.vorn.indexOf(v.id), i }; }).sort((a, b) => b.z - a.z || b.i - a.i);
      const id = soll; an = undefined; // soll, nicht an: verlässt die Maus das Blatt gerade, darf nichts hängen bleiben
      setzen(!bearbeiten && id && voegel.has(id) ? id : null);
    }
  };
})();
