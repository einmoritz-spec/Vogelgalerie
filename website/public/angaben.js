// Felder für Art, Ort und Datum – beim Hochladen und beim späteren Ändern
function angaben(werte, setz, vorschlaege = []) {
  const d = neu('div', 'angaben'), feld = (n, e) => { const l = neu('label', 'fe'); l.append(neu('span', '', n), e); d.append(l); return l; };
  feld('Art', artfeld(werte.art, v => setz({ art: v })));
  const o = neu('input'); o.value = werte.ort || ''; o.autocomplete = 'off'; o.setAttribute('list', 'ortliste'); if (werte.ort == null) o.placeholder = 'Verschieden'; o.onchange = () => setz({ ort: o.value.trim() });
  const dl = neu('datalist'); dl.id = 'ortliste'; for (const x of [...new Set(FOTOS.map(f => f.ort))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'de'))) { const p = neu('option'); p.value = x; dl.append(p); } d.append(dl); feld('Ort', o);
  if (vorschlaege.length) { const c = neu('div', 'chips'); for (const x of vorschlaege) { const b = neu('button', 'chip' + (werte.ort === x ? ' an' : ''), x); b.type = 'button'; b.onclick = () => { o.value = x; setz({ ort: x }); for (const e of c.children) e.classList.toggle('an', e === b); }; c.append(b); } d.append(c); }
  const t = neu('input'); t.type = 'date'; t.value = werte.datum || ''; t.onchange = () => setz({ datum: t.value }); feld('Datum', t); return d;
}
// Art wählen: tippen oder in den Gruppen blättern
function artfeld(id, setz) {
  const w = neu('div', 'artfeld'), i = neu('input'), l = neu('div', 'artliste'); i.type = 'text'; i.autocomplete = 'off'; i.placeholder = id === null ? 'Verschieden' : 'Suchen'; i.value = id ? ALLEID[id].name : ''; i.setAttribute('role', 'combobox'); l.hidden = true; w.append(i, l); let auf = '', dran = 0;
  const waehl = a => { i.value = a.name; l.hidden = true; i.blur(); setz(a.id); }, zeile = a => { const b = neu('button', 'op'); b.type = 'button'; b.append(neu('span', '', a.name), neu('em', '', a.lat)); b.onpointerdown = e => e.preventDefault(); b.onclick = () => waehl(a); return b; };
  const mal = () => {
    const q = i.value.trim().toLowerCase(), teile = []; if (q && !(id && ALLEID[id]?.name === i.value)) { const t = ALLE.map(a => [a.name.toLowerCase().startsWith(q) ? 0 : a.name.toLowerCase().includes(q) ? 1 : (a.lat + ' ' + (a.auch || '')).toLowerCase().includes(q) ? 2 : 9, ART[a.id] ? 0 : 1, a]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 40).map(x => zeile(x[2])); teile.push(...t); if (t[dran]) t[dran].classList.add('jetzt'); }
    else for (const g of [...new Set(ALLE.map(a => a.gruppe))].sort((a, b) => a.localeCompare(b, 'de'))) { const b = neu('button', 'gr'), k = ALLE.filter(a => a.gruppe === g); b.type = 'button'; b.setAttribute('aria-expanded', auf === g); b.innerHTML = I.rechts; b.append(neu('span', '', g), neu('span', 'z', k.length)); b.onpointerdown = e => e.preventDefault(); b.onclick = () => { auf = auf === g ? '' : g; mal(); }; teile.push(b); if (auf === g) { const u = neu('div', 'unter'); u.append(...k.map(zeile)); teile.push(u); } }
    const n = neu('button', 'op neu'); n.type = 'button'; n.append(neu('span', '', q ? `„${i.value.trim()}“ neu anlegen` : 'Andere Art anlegen')); n.onpointerdown = e => e.preventDefault(); n.onclick = () => { const t = i.value.trim(); l.hidden = true; i.blur(); artNeu(id && ALLEID[id]?.name === t ? '' : t, waehl); }; teile.push(n); const y = l.scrollTop; l.replaceChildren(...teile); l.scrollTop = y; l.hidden = false;
  };
  i.onfocus = () => { i.select(); mal(); }; i.oninput = () => { dran = 0; mal(); }; i.onblur = () => { l.hidden = true; i.value = id ? ALLEID[id]?.name || i.value : i.value; };
  i.onkeydown = e => { const t = [...l.querySelectorAll('.op:not(.neu)')]; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); dran = klemm(dran + (e.key === 'ArrowDown' ? 1 : -1), 0, t.length - 1); mal(); l.querySelector('.jetzt')?.scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter') { e.preventDefault(); t[dran]?.click(); } else if (e.key === 'Escape') { e.stopPropagation(); i.blur(); } };
  const s0 = setz; setz = v => { id = v; s0(v); }; return w;
}
// Fenster in der Mitte
function fenster(titel, ...inhalt) { $('fenster')?.remove(); const f = neu('dialog'); f.id = 'fenster'; f.tabIndex = -1; f.setAttribute('autofocus', ''); f.append(neu('h2', '', titel), ...inhalt); document.body.append(f); f.addEventListener('close', () => f.remove()); f.showModal(); f.focus({ preventScroll: true }); return f; }
const zeileFeld = (n, typ, v = '') => { const l = neu('label', 'fe'), i = neu('input'); i.type = typ; i.value = v; l.append(neu('span', '', n), i); return [l, i]; };
const knopfreihe = (...k) => { const d = neu('div', 'kr'); for (const [t, tu, art] of k) { const b = neu('button', 'tk ' + (art || ''), t); b.type = 'button'; b.onclick = tu; d.append(b); } return d; };
function artNeu(name, danach) {
  const [a, n] = zeileFeld('Name', 'text', name), [b, l] = zeileFeld('Lateinischer Name', 'text'), [c, v] = zeileFeld('Länge von (cm)', 'number'), [e, z] = zeileFeld('bis (cm)', 'number'), zwei = neu('div', 'zwei2'), g = neu('select'), gl = neu('label', 'fe'); zwei.append(c, e); for (const x of [...new Set(ALLE.map(a => a.gruppe))].sort((p, q) => p.localeCompare(q, 'de')).concat('Weitere')) { const o = neu('option', '', x); if (x === 'Weitere') o.selected = true; g.append(o); } gl.append(neu('span', '', 'Gruppe'), g);
  const f = fenster('Neue Art', a, b, zwei, gl, knopfreihe(['Abbrechen', () => f.close()], ['Anlegen', async () => {
    const von = +v.value, bis = +z.value || von; if (!n.value.trim() || !(von > 0)) return melden('Name und Länge fehlen noch.'); const t = n.value.trim(), id = 'x_' + t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z]+/g, '_').slice(0, 40); const art = { id, name: t, lat: l.value.trim(), autor: '', laenge: [Math.min(von, bis), Math.max(von, bis)], gruppe: g.value };
    try { await jpost('art/' + id, art, 'PUT'); } catch (x) { return melden(x.message); } ALLE = [...ALLE.filter(a => a.id !== id), art].sort((p, q) => p.name.localeCompare(q.name, 'de')); ALLEID[id] = art; f.close(); danach(art);
  }, 'ja']));
}
async function fotoSichern(f) { await jpost('foto/' + f.id, f, 'PUT'); const i = FOTOS.findIndex(x => x.id === f.id); if (i < 0) FOTOS.unshift(f); else FOTOS[i] = f; datenSetzen({}); }
const datumVon = f => f.jahr ? `${f.jahr}-${String(f.monat || 1).padStart(2, '0')}-${String(f.tag || 1).padStart(2, '0')}` : '', datumTeile = d => { const [j, m, t] = (d || '').split('-').map(Number); return j ? { jahr: j, monat: m, tag: t } : { jahr: null, monat: null, tag: null }; };
// Angaben eines Bildes in der Großansicht ändern
function fotoAendern(f) {
  const w = { art: f.art, ort: f.ort || '', datum: datumVon(f) }, n = {}; let sicher = false; const weg = neu('button', 'tk weg'); weg.type = 'button'; weg.innerHTML = I.muell; weg.append(neu('span', '', 'Löschen'));
  weg.onclick = async () => { if (!sicher) { sicher = true; weg.lastChild.textContent = 'Wirklich löschen?'; weg.classList.add('rot'); return; } try { await api('foto/' + f.id, { method: 'DELETE' }); } catch (e) { return melden(e.message); } FOTOS = FOTOS.filter(x => x.id !== f.id); datenSetzen({}); d.close(); zu(); neuzeichnen(); };
  const u = knopfreihe(['Abbrechen', () => d.close()], ['Speichern', async () => { const { datum, ...r } = n, x = { ...f, ...r, ...(datum !== undefined ? datumTeile(datum) : {}) }; if (r.art && r.art !== f.art) x.ok = 0; try { await fotoSichern(x); } catch (e) { return melden(e.message); } d.close(); neuzeichnen(); const i = liste.findIndex(y => y.id === f.id); if (i < 0) zu(); else { nr = i; beschriften(); } }, 'ja']); u.prepend(weg);
  const d = fenster('Angaben', angaben(w, x => Object.assign(n, x)), u);
}
