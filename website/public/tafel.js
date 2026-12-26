// Tafel „Echte Größe“: alles in cm, ein Maßstab für alles auf dem Blatt
const linie = p => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
const messung = f => f.mess;
const jecm = (f, m = messung(f)) => linie(m.p) / teilcm(artFuer(f), m.teil, m.k, m.p) * (1 + (m.fein || 0) / 100);
const mitMass = (f, m) => { const s = jecm(f, m); return [f.tafel[2] / s, f.tafel[3] / s]; };

// ---------- Welche Fotos auf der Tafel stehen ----------
const tafelVorschlag = a => [...new Set([a.foto, a.jfoto])].filter(Boolean);
const tafelfotos = a => (S.tafel.fotos[a.id] || tafelVorschlag(a)).map(id => FOTO[id]).filter(f => f?.t && f.ok);
const aufTafel = id => tafelfotos(ART[FOTO[id].art]).some(f => f.id === id);
function tafelSetzen(s, a, ids) { const g = tafelVorschlag(a); if (ids.length && ids.length === g.length && g.every(i => ids.includes(i))) delete s.tafel.fotos[a.id]; else s.tafel.fotos[a.id] = ids; }
// Anderes Foto an dieselbe Stelle; war das neue schon da, tauscht nichts
function tauschen(alt, neu) { if (alt === neu) return; aendern(s => { const a = ART[FOTO[alt].art], l = tafelfotos(a).map(f => f.id); tafelSetzen(s, a, l.includes(neu) ? l.filter(x => x !== alt) : l.map(x => x === alt ? neu : x)); for (const p of Object.values(s.tafel.fest)) if (p.v[alt] && !p.v[neu]) { p.v[neu] = [p.v[alt][0], p.v[alt][1], 0, null, '']; delete p.v[alt]; } }); }

let Blatt = { s: 1, rand: 0, P: null, name: '' }, vogelwahl = null; const voegel = new Map(), gelegt = new Map();
function belegung() {
  const da = new Set(FOTOS.filter(f => passt(f)).map(f => f.art));
  return ARTEN.filter(a => da.has(a.id) && imReich(a)).flatMap(a => tafelfotos(a).filter(f => !wahl.kat.has(JUNGKAT.id) || wahl.kat.size > 1 || f.jung).map(f => { const [w, h] = mitMass(f), b = istJung(f) ? jungTafel(f) : a; return { id: f.id, um: f.um, cm: b.jung ? Math.max(w, h) : mitte(a), f, a: b, w, h, spiegel: !!S.tafel.spiegel[f.id], zusatz: f.zusatz ? ', ' + f.zusatz : '' }; }));
}
// Fertige Anordnungen bleiben auf dem Gerät, am Handy dauert das Rechnen sonst bei jedem Besuch einige Sekunden
const LEGEN = 1; // erhöhen, wenn sich anordnen.js ändert
// Alles, was die Anordnung bestimmt, als kurze Zahl: auch Umriss und Breite der Schrift, die vor dem Laden der Schriftart noch anders ist
const kurzwert = t => { let a = 5381, b = 52711; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a, 33) ^ c; b = Math.imul(b, 31) + c | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
const tafelMerk = {
  alle() { try { const d = JSON.parse(localStorage.getItem('natur-tafel')); return d?.v === LEGEN && Array.isArray(d.l) ? d.l : []; } catch { return []; } },
  lesen(schl) { const P = this.alle().find(x => x[0] === schl)?.[1]; if (P) gelegt.set(schl, P); return P; },
  schreiben(schl, P) { try { localStorage.setItem('natur-tafel', JSON.stringify({ v: LEGEN, l: [[schl, P], ...this.alle().filter(x => x[0] !== schl)].slice(0, 6) })); } catch { } }
};
// Das Anordnen läuft nebenher, damit bei vielen Vögeln nichts stockt
let rechner = null, offenes = null; const gescheitert = new Set();
function legen(schl, art, l, o) {
  const da = gelegt.get(schl) || tafelMerk.lesen(schl); if (da) return da; if (gescheitert.has(schl)) return null;
  if (!rechner) { rechner = new Worker('anordnen.js'); rechner.onmessage = e => { const { schl, P } = e.data; if (P) { if (gelegt.size > 60) gelegt.clear(); gelegt.set(schl, P); tafelMerk.schreiben(schl, P); } else gescheitert.add(schl); if (offenes === schl) { offenes = null; if (seite === 'tafel' && !Zieht) { tafel(!voegel.size); dock(); } } }; }
  if (offenes !== schl) { offenes = schl; rechner.postMessage({ schl, art, l: l.map(({ id, um, w, h, cm, spiegel, schild }) => ({ id, um, w, h, cm, spiegel, schild })), o }); } return null;
}
// Von einem Tier zu seinen Bildern und zurück: die Tafel zeigt wieder, was vorher darauf stand. Wer inzwischen anders gefiltert hat, behält seine Filter
let Zieht = false, Tafelweg = null;
function tafelWieder() {
  const v = Tafelweg; Tafelweg = null; if (!v || cmAn() || Object.entries(wahl).some(([k, s]) => k === 'art' ? s.size !== 1 || !s.has(v.art) : s.size)) return 0;
  leeren(); for (const [k, l] of v.wahl) l.forEach(x => wahl[k].add(x)); Object.assign(cm, v.cm); return v.y;
}
function tafel(ruhig) {
  const R = $('blatt'), W = R.clientWidth; if (W < 50) return; const mob = innerWidth <= 900, l = belegung(), T = S.tafel, name = (mob ? 'h' : 'b') + (T.lage === 'reihe' ? 'r' : '') + auswahlname();
  const frei = mob ? innerHeight * 1.45 : Math.max(380, innerHeight - R.getBoundingClientRect().top - scrollY - 42), viele = l.length > 26; R.classList.toggle('ruhig', !!ruhig || !voegel.size);
  if (!l.length) { voegel.clear(); const p = neu('p', 'keine', gefiltert() ? 'Nichts in dieser Auswahl.' : 'Hier ist noch nichts gemessen.'), b = neu('button', '', gefiltert() ? 'Alle zeigen' : KLASSEN[Reich] + ' auswählen'); b.onclick = () => { if (gefiltert()) { leeren(); neuzeichnen(); } else { umschalten(true); auf('voegel', feldAnker()); } }; if (gefiltert() || !alsGast()) p.append(b); R.style.height = '340px'; R.replaceChildren(p); Blatt = { P: null }; return; }
  const o = { B: W, H: frei, mob, lat: T.lat, cm: T.cm, leiste: T.leiste, autor: !mob, fs: mob ? (W < 600 ? 15 : 18) : klemm(W / (viele ? 88 : 76), 14, viele ? 18 : 23), smin: Math.max(...[(mob ? 40 : 52) / Math.min(...l.map(v => Math.max(v.w, v.h)))]), smax: Math.min(Math.max(mob ? 16 : 26, (mob ? 170 : 330) / Math.max(...l.map(v => Math.max(v.w, v.h)))), Math.min(...l.map(v => jecm(v.f))) * 3) };
  for (const v of l) v.schild = Anordnen.schild(v.a, { ...o, zusatz: v.zusatz });
  let P = T.fest[name];
  if (P) { const neue = l.filter(v => !P.v[v.id]); if (neue.length) { const fs = P.f * W / P.b; for (const v of l) v.schild = Anordnen.schild(v.a, { ...o, fs, zusatz: v.zusatz }); P = Anordnen.nachsetzen(P, l.filter(v => P.v[v.id]), neue, o); } }
  else { P = legen(JSON.stringify([name, Math.round(W), Math.round(frei / 24), o.lat, o.cm, o.leiste, kurzwert(JSON.stringify(l.map(v => [v.id, v.w.toFixed(1), v.h.toFixed(1), v.spiegel, v.um, v.schild])))]), T.lage === 'reihe' ? 'gereiht' : 'verteilt', l, o); R.parentNode.classList.toggle('rechnet', !P); if (!P) return; }
  let s = W / P.b; if (!mob) s = Math.min(s, Math.max(frei / P.h, s * .84)); const rand = (W - P.b * s) / 2, fs = P.f * s; Blatt = { s, rand, P, name };
  R.style.setProperty('--f', fs + 'px'); R.style.height = P.h * s + 'px'; const da = new Set();
  for (const v of l) {
    const { f, a } = v, p = P.v[f.id], id = f.id; da.add(id); let e = voegel.get(id);
    if (!e) { e = { b: neu('button', 'v'), t: neu('div', 'bz') }; e.b.append(neu('img')); e.b.setAttribute('aria-label', a.name); e.b.dataset.id = id; voegel.set(id, e); R.append(e.b, e.t); }
    const { b, t } = e; tafelbildSetzen(e, f, v.spiegel); b.className = 'v' + (bearbeiten && vogelwahl === id ? ' dran' : ''); const by = p[3] ?? v.h / 2 + P.f * .3;
    b.style.cssText = `left:${rand + (p[0] - v.w / 2) * s}px;top:${(p[1] - v.h / 2) * s}px;width:${v.w * s}px;height:${v.h * s}px;z-index:${1 + T.vorn.indexOf(id) + 1}`;
    t.className = 'bz ' + p[4]; t.replaceChildren(neu('span', 'nm', a.name)); t.dataset.id = id; if (T.lat) { const m = neu('em', '', a.lat); if (a.autor || v.zusatz) m.append(neu('span', '', ' ' + a.autor + v.zusatz)); t.append(m); } if (T.cm) t.append(neu('small', '', laenge(a)));
    t.style.cssText = `left:${rand + (p[0] + p[2]) * s}px;top:${(p[1] + by) * s}px;z-index:${40}`;
    const hin = () => { if (bearbeiten) return; Tafelweg = { wahl: Object.entries(wahl).map(([k, s]) => [k, [...s]]), cm: { ...cm }, art: a.id, y: scrollY }; leeren(); wahl.art.add(a.id); geh('bilder'); }; b.onclick = hin; t.onclick = hin; b.onpointerdown = bearbeiten ? x => schieben(x, v, 'pos', b, t) : null; t.onpointerdown = bearbeiten ? x => schieben(x, v, 'bez', b, t) : null;
    b.onkeydown = bearbeiten ? x => { if (x.key === 'Enter' || x.key === ' ') { x.preventDefault(); vogelwahl = id; tafel(true); dock(); } } : null;
  }
  for (const [id, e] of voegel) if (!da.has(id)) { voegel.delete(id); for (const x of [e.b, e.t]) { x.classList.add('fort'); setTimeout(() => x.remove(), ruhig ? 0 : 260); } }
  Blick.neu(l, s, rand, P); tafelbilderSpaeter(); R.querySelector('.mst')?.remove(); R.querySelector('.keine')?.remove();
  if (T.leiste) {
    const m = neu('div', 'mst'), { st, n } = Anordnen.leisteFuer(s, W, mob), u = st * s, k = fs * .72, [fk, eh] = st * n < 2 ? [10, 'mm'] : st >= 50 ? [.01, 'm'] : [1, 'cm']; m.style.cssText = `left:${W / 2}px;top:${P.h * s - k * 2.2}px`;
    m.innerHTML = `<svg width="${n * u}" height="${k * 1.6}" stroke-width="1">${Array.from({ length: n }, (_, i) => `<rect x="${i * u}" y="0" width="${u}" height="${k * .3}" fill="${i % 2 ? 'none' : '#3a2c1c'}"/>`).join('')}${Array.from({ length: n + 1 }, (_, i) => `<text x="${i * u}" y="${k * 1.35}" text-anchor="middle" fill="#3a2c1c" stroke="none">${zahlDe(i * st * fk)}${i === n ? ' ' + eh : ''}</text>`).join('')}</svg>`; R.append(m);
  }
}
// Sobald etwas von Hand verschoben wird, bleibt diese Tafel genau so liegen
function schieben(e, v, was, b, t) {
  if (e.button) return; e.preventDefault(); const { s, rand, P, name } = Blatt, id = v.f.id, p = [...P.v[id]]; p[3] ??= v.h / 2 + P.f * .3; let weit = false, F = null; Zieht = true; vogelwahl = id; document.querySelectorAll('.v.dran').forEach(x => x.classList.remove('dran')); b.classList.add('dran');
  const zug = m => {
    if (!weit && Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 4) return; if (!weit) { weit = true; Verlauf.push(merk()); F = S.tafel.fest[name] = kopie(P); }
    const dx = (m.clientX - e.clientX) / s, dy = (m.clientY - e.clientY) / s, n = F.v[id] = [...p]; if (was === 'pos') { n[0] = klemm(p[0] + dx, 0, P.b); n[1] = klemm(p[1] + dy, 0, P.h); } else { n[2] = p[2] + dx; n[3] = p[3] + dy; }
    b.style.left = rand + (n[0] - v.w / 2) * s + 'px'; b.style.top = (n[1] - v.h / 2) * s + 'px'; t.style.left = rand + (n[0] + n[2]) * s + 'px'; t.style.top = (n[1] + n[3]) * s + 'px';
  };
  const ende = () => { removeEventListener('pointermove', zug); removeEventListener('pointerup', ende); removeEventListener('pointercancel', ende); Zieht = false; if (weit) Speicher.merken(); tafel(true); dock(); };
  addEventListener('pointermove', zug); addEventListener('pointerup', ende); addEventListener('pointercancel', ende);
}
