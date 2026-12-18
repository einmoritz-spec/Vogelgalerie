/* Vogelgalerie – Editor */
{
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const { anordnen } = Vogelgalerie;
const PAGES = 'https://einmoritz-spec.github.io/vogelgalerie/';
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const LAYOUTS = { 2: [[2], [1, 1]], 3: [[3], [1, 2], [2, 1], [1, 1, 1]], 4: [[4], [2, 2], [1, 3], [3, 1]], 5: [[2, 3], [3, 2]], 6: [[3, 3], [2, 2, 2]] };
const ICON_X = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ICON_PFEIL = '<svg viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg>';

/* ---------- Speicher ---------- */
const lies = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast('Speicher voll – bitte veröffentlichen'); } };
const einst = () => lies('vg:einst', { token: '', repo: 'einmoritz-spec/vogelgalerie' });

let liste = [];          // veröffentlichte Galerien [{slug, titel}]
let G = null;            // offene Galerie
let schluessel = '';     // Speicherschlüssel des Entwurfs
let verlauf = [], zukunft = [];
const auswahl = [];      // ausgewählte Bild-URLs in Reihenfolge
let namen = lies('vg:namen', {}); // Deutsch → Latein

const leer = titel => ({ titel: titel || 'Neue Galerie', ort: '', jahr: '', folien: [], bibliothek: [] });

/* ---------- Hilfen ---------- */
function klein(b) {
  if (b.s) { const l = b.s.split(',').map(x => x.trim().split(' ')).filter(x => x[1]).sort((a, c) => parseInt(a[1]) - parseInt(c[1])); if (l[0]) return l[0][0]; }
  if (/-xxlarge\.jpg/.test(b.u)) return b.u.replace('-xxlarge.', '-medium.');
  return b.u;
}
const bibVon = u => G.bibliothek.find(b => b.u === u);
const benutzt = () => new Set(G.folien.flatMap(f => f.bilder.map(b => b.u)));
function slugAus(t) {
  return (t || 'galerie').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'galerie';
}
// Datum aus Olympus-Dateinamen (P + Monat 1–9/A–C + Tag)
function tagAus(n) {
  const m = /^P([1-9ABC])(\d\d)\d{3}/i.exec(n || ''); if (!m) return null;
  const mon = parseInt(m[1], 16), tag = +m[2];
  return mon >= 1 && mon <= 12 && tag >= 1 && tag <= 31 ? { mon, tag } : null;
}
function ortText(bilder) {
  const d = bilder.map(b => tagAus(quelle(b.u).n)).filter(Boolean);
  const j = G.jahr ? ' ' + G.jahr : '';
  let datum = '';
  if (d.length && d.every(x => x.mon === d[0].mon)) datum = d.every(x => x.tag === d[0].tag) ? `${d[0].tag}. ${MONATE[d[0].mon - 1]}${j}` : `${MONATE[d[0].mon - 1]}${j}`;
  return [G.ort, datum].filter(Boolean).join(' · ');
}
function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('an'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('an'), 2200); }
function status(t, offen) { $('status').textContent = t; $('status').classList.toggle('offen', !!offen); }

/* ---------- Verlauf & Entwurf ---------- */
let speicherT;
function geaendert(render = true) {
  tippAktiv = false;
  verlauf.push(G.__vorher); if (verlauf.length > 80) verlauf.shift(); zukunft = [];
  G.__vorher = schnapp();
  G.offen = true;
  clearTimeout(speicherT); speicherT = setTimeout(entwurf, 300);
  status('Nicht veröffentlicht', true);
  knoepfe();
  if (render) alles();
}
function schnapp() { const { __vorher, ...rest } = G; return JSON.stringify(rest); }
function entwurf() { const { __vorher, ...rest } = G; schreib(schluessel, rest); }
function knoepfe() { $('bZurueck').disabled = !verlauf.length; $('bVor').disabled = !zukunft.length; }
function zurueck() { if (!verlauf.length) return; zukunft.push(G.__vorher); setzen(JSON.parse(verlauf.pop())); }
function vor() { if (!zukunft.length) return; verlauf.push(G.__vorher); setzen(JSON.parse(zukunft.pop())); }
function setzen(d) { G = d; G.__vorher = schnapp(); entwurf(); status(G.offen ? 'Nicht veröffentlicht' : 'Veröffentlicht', G.offen); knoepfe(); alles(); }
// Tippen: ein Rückgängig-Schritt pro Tipp-Pause
let tippT, tippAktiv = false;
function getippt() {
  if (!tippAktiv) { verlauf.push(G.__vorher); if (verlauf.length > 80) verlauf.shift(); zukunft = []; tippAktiv = true; }
  clearTimeout(tippT); tippT = setTimeout(() => tippAktiv = false, 700);
  G.offen = true; G.__vorher = schnapp();
  status('Nicht veröffentlicht', true); knoepfe();
  clearTimeout(speicherT); speicherT = setTimeout(entwurf, 300);
}

/* ---------- GitHub ---------- */
async function gh(pfad, opt = {}) {
  const e = einst();
  const r = await fetch(`https://api.github.com/repos/${e.repo}/contents/${pfad}`, {
    ...opt, headers: { Authorization: 'Bearer ' + e.token, Accept: 'application/vnd.github+json', ...(opt.headers || {}) }
  });
  return r;
}
const b64 = s => { const b = new TextEncoder().encode(s); let x = ''; for (let i = 0; i < b.length; i += 0x8000) x += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(x); };
const ausB64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, '')), c => c.charCodeAt(0)));
async function holeDatei(pfad) {
  if (einst().token) {
    const r = await gh(pfad); if (r.status === 404) return null;
    if (!r.ok) throw new Error('GitHub antwortet nicht (' + r.status + ')');
    const j = await r.json(); return { daten: JSON.parse(ausB64(j.content)), sha: j.sha };
  }
  const r = await fetch(PAGES + pfad + '?t=' + Date.now()); if (!r.ok) return null;
  return { daten: await r.json() };
}
async function schreibeDatei(pfad, daten, nachricht) {
  const alt = await gh(pfad);
  const sha = alt.ok ? (await alt.json()).sha : undefined;
  const r = await gh(pfad, { method: 'PUT', body: JSON.stringify({ message: nachricht, content: b64(JSON.stringify(daten, null, 1)), sha }) });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(r.status === 401 ? 'GitHub-Zugang ungültig' : r.status === 404 ? 'Kein Schreibrecht für das Repo' : (j.message || 'Fehler ' + r.status)); }
}
async function veroeffentlichen() {
  const e = einst();
  if (!e.token) { $('einstPop').hidden = false; $('eToken').focus(); toast('Zum Veröffentlichen einmal den GitHub-Zugang eintragen'); return; }
  const k = $('bVeroeff'); k.disabled = true; k.textContent = 'Wird veröffentlicht …';
  try {
    if (!G.slug) {
      let s = slugAus(G.titel), n = 2; const vorhanden = new Set(liste.map(x => x.slug));
      while (vorhanden.has(s)) s = slugAus(G.titel) + '-' + n++;
      G.slug = s;
    }
    const { __vorher, offen, ...daten } = G;
    daten.folien = daten.folien.filter(f => f.bilder.length);
    await schreibeDatei(`galerien/${G.slug}.json`, daten, 'Galerie „' + G.titel + '“ aktualisiert');
    const idx = (await holeDatei('galerien/index.json'))?.daten || [];
    const eintrag = idx.find(x => x.slug === G.slug);
    if (eintrag) eintrag.titel = G.titel; else idx.push({ slug: G.slug, titel: G.titel });
    await schreibeDatei('galerien/index.json', idx, 'Galerieliste aktualisiert');
    liste = idx;
    const alterSchluessel = schluessel;
    schluessel = 'vg:g:' + G.slug;
    if (alterSchluessel !== schluessel) localStorage.removeItem(alterSchluessel);
    G.offen = false; G.__vorher = schnapp(); entwurf();
    schreib('vg:zuletzt', schluessel);
    status('Veröffentlicht'); toast('Veröffentlicht – auf der Website in etwa einer Minute sichtbar');
    galListe(); code();
  } catch (err) { toast(err.message); status('Nicht veröffentlicht', true); }
  k.disabled = false; k.textContent = 'Veröffentlichen';
}

/* ---------- Galerien laden ---------- */
function entwuerfe() {
  const o = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (/^vg:(g|neu):/.test(k)) { const d = lies(k, null); if (d) o.push({ k, titel: d.titel, slug: d.slug, offen: d.offen }); }
  }
  return o;
}
async function oeffnen(k) {
  schluessel = k; schreib('vg:zuletzt', k);
  let d = lies(k, null);
  const slug = k.startsWith('vg:g:') ? k.slice(5) : null;
  if (slug && (!d || !d.offen)) {
    status('Lädt …');
    try { const f = await holeDatei(`galerien/${slug}.json`); if (f) { d = f.daten; d.slug = slug; d.offen = false; } }
    catch (e) { toast(e.message); }
  }
  G = d || leer(); G.bibliothek = G.bibliothek || []; G.folien = G.folien || [];
  verlauf = []; zukunft = []; auswahl.length = 0;
  G.__vorher = schnapp(); entwurf();
  status(G.offen ? 'Nicht veröffentlicht' : (G.slug ? 'Veröffentlicht' : 'Neu'), G.offen);
  knoepfe(); alles(); galListe(); code();
}
function neueGalerie(titel) {
  schluessel = 'vg:neu:' + Date.now().toString(36);
  G = leer(titel); G.offen = true;
  verlauf = []; zukunft = []; auswahl.length = 0;
  G.__vorher = schnapp(); entwurf(); schreib('vg:zuletzt', schluessel);
  status('Neu', true); knoepfe(); alles(); galListe(); code();
}
function galListe() {
  const q = $('galSuche').value.trim().toLowerCase();
  const ent = entwuerfe();
  const zeilen = [];
  liste.forEach(x => { const e = ent.find(y => y.k === 'vg:g:' + x.slug); zeilen.push({ k: 'vg:g:' + x.slug, titel: (e && e.titel) || x.titel, offen: e && e.offen }); });
  ent.filter(e => e.k.startsWith('vg:neu:') || !liste.some(x => 'vg:g:' + x.slug === e.k)).forEach(e => zeilen.push({ k: e.k, titel: e.titel, offen: true, neu: !e.slug }));
  $('galListe').innerHTML = zeilen.filter(z => !q || (z.titel || '').toLowerCase().includes(q))
    .map(z => `<button data-k="${esc(z.k)}" class="${z.k === schluessel ? 'an' : ''}">${esc(z.titel || 'Ohne Titel')}${z.neu ? '<small>Entwurf</small>' : z.offen ? '<small>geändert</small>' : ''}</button>`).join('') || '<div class="klein" style="padding:6px 9px">Keine Galerie gefunden</div>';
  $('galListe').querySelectorAll('button').forEach(b => b.onclick = () => { $('galPop').hidden = true; oeffnen(b.dataset.k); });
}

/* ---------- Darstellung ---------- */
function alles() {
  $('galName').textContent = G.titel || 'Ohne Titel';
  if (document.activeElement !== $('titel')) $('titel').value = G.titel || '';
  $('eOrt').value = G.ort || ''; $('eJahr').value = G.jahr || '';
  bibliothek(); folien(); datalist();
}
function datalist() {
  G.bibliothek.forEach(b => { if (b.de && b.la && !namen[b.de]) namen[b.de] = b.la; });
  $('namen').innerHTML = Object.keys(namen).sort((a, b) => a.localeCompare(b, 'de')).map(n => `<option value="${esc(n)}">`).join('');
}

const zuGruppen = lies('vg:zu', {});
let bibSortables = [];
function bibliothek() {
  bibSortables.forEach(s => s.destroy()); bibSortables = [];
  const B = benutzt(), nurFrei = $('nurFrei').checked;
  const gruppen = new Map();
  G.bibliothek.forEach(b => { const k = b.set || 'Bilder'; if (!gruppen.has(k)) gruppen.set(k, []); gruppen.get(k).push(b); });
  const frei = G.bibliothek.filter(b => !B.has(b.u)).length;
  $('bibZahl').textContent = G.bibliothek.length ? `${G.bibliothek.length} Bilder · ${frei} frei` : 'Bilder';
  if (!G.bibliothek.length) {
    $('bibListe').innerHTML = `<div class="leer">Öffne eine Pixieset-Galerie oder eine Seite deiner Website und klicke dort auf das Lesezeichen.<div class="lz"><a class="lzlink" href="${esc(lesezeichen())}" draggable="true">Bilder holen</a><span class="klein">in die Lesezeichenleiste ziehen</span></div></div>`;
    $('bibListe').querySelector('.lzlink').onclick = e => { e.preventDefault(); toast('In die Lesezeichenleiste ziehen'); };
    return;
  }
  const mehrere = gruppen.size > 1;
  $('bibListe').innerHTML = [...gruppen].map(([name, bs]) => {
    const zu = mehrere ? (zuGruppen[G.titel + '|' + name] ?? true) : false;
    const zeig = nurFrei ? bs.filter(b => !B.has(b.u)) : bs;
    return `<div class="gruppe${zu ? ' zu' : ''}" data-g="${esc(name)}">` +
      (mehrere ? `<button class="gkopf">${ICON_PFEIL}<span>${esc(name)}</span><small>${zeig.length}</small></button>` : '') +
      `<div class="raster">${zeig.map(b => {
        const nr = auswahl.indexOf(b.u);
        return `<div class="bb${B.has(b.u) ? ' benutzt' : ''}${nr >= 0 ? ' gewaehlt' : ''}" data-u="${esc(b.u)}"${nr >= 0 ? ` data-nr="${nr + 1}"` : ''} style="background-image:url('${esc(klein(b))}')" title="${esc([b.de, b.n].filter(Boolean).join(' · '))}">${b.de ? `<span class="nm">${esc(b.de)}</span>` : ''}</div>`;
      }).join('')}</div></div>`;
  }).join('');
  $('bibListe').querySelectorAll('.gkopf').forEach(k => k.onclick = () => {
    const g = k.parentElement, zu = !g.classList.contains('zu'); g.classList.toggle('zu', zu);
    zuGruppen[G.titel + '|' + g.dataset.g] = zu; schreib('vg:zu', zuGruppen);
  });
  $('bibListe').querySelectorAll('.raster').forEach(r => bibSortables.push(new Sortable(r, {
    group: { name: 'bilder', pull: 'clone', put: false }, sort: false, animation: 120, forceFallback: false,
    onStart: e => { if (!auswahl.includes(e.item.dataset.u)) { auswahl.length = 0; auswahlZeigen(); } }
  })));
  auswahlZeigen();
}
function auswahlZeigen() {
  $('auswahl').hidden = !auswahl.length;
  $('auswahlZahl').textContent = auswahl.length === 1 ? '1 Bild gewählt' : auswahl.length + ' Bilder gewählt';
  $('bibListe').querySelectorAll('.bb').forEach(el => {
    const nr = auswahl.indexOf(el.dataset.u);
    el.classList.toggle('gewaehlt', nr >= 0);
    if (nr >= 0) el.dataset.nr = nr + 1; else delete el.dataset.nr;
  });
}
let letzterKlick = null;
$('bibListe').addEventListener('click', e => {
  const el = e.target.closest('.bb'); if (!el) return;
  const u = el.dataset.u;
  if (e.shiftKey && letzterKlick) {
    const alleEl = [...$('bibListe').querySelectorAll('.bb')].map(x => x.dataset.u);
    const a = alleEl.indexOf(letzterKlick), b = alleEl.indexOf(u);
    alleEl.slice(Math.min(a, b), Math.max(a, b) + 1).forEach(x => { if (!auswahl.includes(x)) auswahl.push(x); });
  } else {
    const i = auswahl.indexOf(u); if (i >= 0) auswahl.splice(i, 1); else auswahl.push(u);
  }
  letzterKlick = u; auswahlZeigen();
});
$('bibListe').addEventListener('dblclick', e => {
  const el = e.target.closest('.bb'); if (!el) return;
  auswahl.length = 0; folieAus([el.dataset.u]);
});

// neue Folie aus Bildern der Bibliothek
function bildAus(u) {
  const b = bibVon(u) || G.folien.flatMap(f => f.bilder).find(x => x.u === u) || { u };
  const o = { u: b.u, v: b.v || 0 }; if (b.s) o.s = b.s; return o;
}
const quelle = u => bibVon(u) || {};
function folieAus(us, ohneRender) {
  const bilder = us.map(bildAus);
  const f = { bilder, ort: '' };
  const n = us.map(u => quelle(u).de || '');
  if (n.every(x => x === n[0])) { f.de = n[0]; f.la = quelle(us[0]).la || namen[n[0]] || ''; }
  else { f.einzeln = true; bilder.forEach((b, i) => { const q = quelle(us[i]); b.de = q.de || ''; b.la = q.la || namen[q.de] || ''; }); }
  f.ort = ortText(bilder);
  G.folien.push(f);
  if (!ohneRender) { geaendert(); zeigeFolie(G.folien.length - 1); }
}
function zeigeFolie(i) { requestAnimationFrame(() => { const el = $('folien').children[i]; if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }); }
$('aFolie').onclick = () => { const us = [...auswahl]; auswahl.length = 0; folieAus(us); };
$('aEinzeln').onclick = () => { const us = [...auswahl]; auswahl.length = 0; us.forEach(u => folieAus([u], true)); geaendert(); zeigeFolie(G.folien.length - 1); };
$('aWeg').onclick = () => { auswahl.length = 0; auswahlZeigen(); };
$('nurFrei').onchange = () => { schreib('vg:nurFrei', $('nurFrei').checked); bibliothek(); };
$('nurFrei').checked = lies('vg:nurFrei', false);

/* ---------- Folien ---------- */
let folSortables = [];
function layoutIcon(reihen) {
  const h = 14, g = 1.2, rh = (h - g * (reihen.length - 1)) / reihen.length;
  return `<svg viewBox="0 0 18 14">${reihen.map((n, r) => { const w = (18 - g * (n - 1)) / n; return Array.from({ length: n }, (_, i) => `<rect x="${(i * (w + g)).toFixed(2)}" y="${(r * (rh + g)).toFixed(2)}" width="${w.toFixed(2)}" height="${rh.toFixed(2)}" rx=".8"/>`).join(''); }).join('')}</svg>`;
}
function folien() {
  folSortables.forEach(s => s.destroy()); folSortables = [];
  const F = G.folien;
  $('folien').innerHTML = F.length ? F.map((f, i) => {
    const n = f.bilder.length, opts = LAYOUTS[n] || [];
    const reihenStr = f.reihen ? f.reihen.join() : '';
    return `<section class="folie" data-i="${i}">
      <div class="griff" title="Ziehen zum Verschieben"><svg viewBox="0 0 24 24"><circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/></svg><b>${i + 1}</b></div>
      <div class="vor" title="Vorschau ab dieser Folie"></div>
      <div class="felder">
        <div class="oben">${opts.length ? `<button class="lay${!f.reihen ? ' an' : ''}" data-r="" title="Automatisch">Auto</button>` + opts.map(o => `<button class="lay${reihenStr === o.join() ? ' an' : ''}" data-r="${o.join()}" title="${o.join(' + ')}">${layoutIcon(o)}</button>`).join('') : ''}
          <button class="ic klein weg" data-tipp="Folie löschen" aria-label="Folie löschen"><svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button></div>
        <div class="streifen">${f.bilder.map((b, k) => `<div class="sb" data-u="${esc(b.u)}" style="background-image:url('${esc(klein(b))}')"><button aria-label="Bild entfernen" data-k="${k}">${ICON_X}</button></div>`).join('')}</div>
        ${f.einzeln
          ? f.bilder.map((b, k) => `<div class="cf einzeln"><div class="th" style="background-image:url('${esc(klein(b))}')"></div><input data-f="de" data-k="${k}" list="namen" value="${esc(b.de)}" placeholder="Name" autocomplete="off"><input class="la" data-f="la" data-k="${k}" value="${esc(b.la)}" placeholder="Lateinischer Name" autocomplete="off"></div>`).join('') + `<div class="cf"><input class="ort" data-f="ort" value="${esc(f.ort)}" placeholder="Ort · Datum" autocomplete="off"></div>`
          : `<div class="cf"><input data-f="de" list="namen" value="${esc(f.de)}" placeholder="Name" autocomplete="off"><input class="la" data-f="la" value="${esc(f.la)}" placeholder="Lateinischer Name" autocomplete="off"><input class="ort" data-f="ort" value="${esc(f.ort)}" placeholder="Ort · Datum" autocomplete="off"></div>`}
        ${n > 1 ? `<label class="schalter klein"><input type="checkbox" data-f="einzeln"${f.einzeln ? ' checked' : ''}><i></i>Jedes Bild einzeln beschriften</label>` : ''}
      </div></section>`;
  }).join('') : `<div class="leer">Wähle links Bilder aus und klicke auf „Als Folie“ – oder zieh sie einfach hierher. Ein Doppelklick macht aus einem Bild sofort eine Folie.</div>`;
  $('folien').querySelectorAll('.folie').forEach(el => vorZeichnen(el));
  // Folien verschieben
  if (F.length) folSortables.push(new Sortable($('folien'), {
    handle: '.griff', animation: 150, ghostClass: 'geist', chosenClass: 'zieht',
    onEnd: e => { if (e.oldIndex === e.newIndex) return; const [f] = G.folien.splice(e.oldIndex, 1); G.folien.splice(e.newIndex, 0, f); geaendert(); }
  }));
  // Bilder zwischen Folien verschieben, aus der Bibliothek hinzufügen
  $('folien').querySelectorAll('.streifen').forEach(s => folSortables.push(new Sortable(s, {
    group: { name: 'bilder', pull: true, put: true }, animation: 120,
    onAdd: e => aufnehmen(e), onUpdate: () => abgleichen(), onRemove: () => {}
  })));
  folSortables.push(new Sortable($('neuZone'), { group: { name: 'bilder', pull: false, put: true }, onAdd: e => aufnehmen(e, true) }));
}
function vorZeichnen(el) {
  const f = G.folien[+el.dataset.i], box = el.querySelector('.vor');
  const W = box.clientWidth - 12, H = box.clientHeight - 12;
  box.innerHTML = anordnen(f.bilder.map(b => b.v || 1.5), W, H, 3, 0, f.reihen).map(r => `<img src="${esc(klein(f.bilder[r.i]))}" alt="" style="left:${r.x + 6}px;top:${r.y + 6}px;width:${r.w}px;height:${r.h}px">`).join('');
}
// Bild(er) kommen in einen Streifen oder in die Zone für neue Folien
function aufnehmen(e, neueFolie) {
  const vonBib = e.from.closest('#bibListe');
  let us;
  if (vonBib) {
    const u = e.item.dataset.u;
    us = auswahl.includes(u) ? [...auswahl] : [u];
    e.item.remove(); auswahl.length = 0;
  } else {
    us = [e.item.dataset.u];
  }
  if (neueFolie) {
    if (!vonBib) { e.item.remove(); abgleichen(true); }
    // Namen aus der alten Folie mitnehmen
    folieAus(us); return;
  }
  if (vonBib) {
    const ziel = G.folien[+e.to.closest('.folie').dataset.i];
    ziel.bilder.splice(e.newIndex, 0, ...us.map(u => { const b = bildAus(u); if (ziel.einzeln) { const q = quelle(u); b.de = q.de || ''; b.la = q.la || namen[q.de] || ''; } return b; }));
    geaendert(); return;
  }
  abgleichen();
}
// Reihenfolge der Bilder aus der Seite übernehmen (nach dem Ziehen zwischen Folien)
function abgleichen(ohneRender) {
  const alt = new Map(); G.folien.forEach(f => f.bilder.forEach(b => alt.set(b.u, b)));
  $('folien').querySelectorAll('.folie').forEach(el => {
    const f = G.folien[+el.dataset.i];
    f.bilder = [...el.querySelectorAll('.streifen .sb')].map(s => alt.get(s.dataset.u)).filter(Boolean);
    if (f.reihen && f.reihen.reduce((a, b) => a + b, 0) !== f.bilder.length) delete f.reihen;
  });
  G.folien = G.folien.filter(f => f.bilder.length);
  if (!ohneRender) geaendert();
}
$('folien').addEventListener('click', e => {
  const el = e.target.closest('.folie'); if (!el) return;
  const i = +el.dataset.i, f = G.folien[i];
  const lay = e.target.closest('.lay');
  if (lay) { if (lay.dataset.r) f.reihen = lay.dataset.r.split(',').map(Number); else delete f.reihen; geaendert(); return; }
  if (e.target.closest('.weg')) { G.folien.splice(i, 1); geaendert(); toast('Folie gelöscht – Strg+Z holt sie zurück'); return; }
  const x = e.target.closest('.sb button');
  if (x) { f.bilder.splice(+x.dataset.k, 1); if (f.reihen) delete f.reihen; if (!f.bilder.length) G.folien.splice(i, 1); geaendert(); return; }
  if (e.target.closest('.vor')) vorschau(i);
});
$('folien').addEventListener('input', e => {
  const t = e.target, el = t.closest('.folie'); if (!el || !t.dataset.f || t.type === 'checkbox') return;
  const f = G.folien[+el.dataset.i], obj = t.dataset.k != null ? f.bilder[+t.dataset.k] : f;
  obj[t.dataset.f] = t.value;
  getippt();
});
$('folien').addEventListener('change', e => {
  const t = e.target, el = t.closest('.folie'); if (!el) return;
  const f = G.folien[+el.dataset.i];
  if (t.dataset.f === 'einzeln') {
    f.einzeln = t.checked;
    if (t.checked) f.bilder.forEach(b => { b.de = b.de || f.de || ''; b.la = b.la || f.la || ''; });
    else { f.de = f.de || f.bilder[0].de || ''; f.la = f.la || f.bilder[0].la || ''; f.bilder.forEach(b => { delete b.de; delete b.la; }); }
    geaendert(); return;
  }
  if (t.dataset.f === 'de') {
    const obj = t.dataset.k != null ? f.bilder[+t.dataset.k] : f;
    const la = t.parentElement.querySelector(`.la${t.dataset.k != null ? `[data-k="${t.dataset.k}"]` : ''}`);
    const v = t.value.trim();
    if (v && namen[v] && !obj.la) { obj.la = namen[v]; la.value = namen[v]; getippt(); }
  }
  if (t.dataset.f === 'la') {
    const obj = t.dataset.k != null ? f.bilder[+t.dataset.k] : f;
    if (obj.de && obj.la && namen[obj.de.trim()] !== obj.la.trim()) { namen[obj.de.trim()] = obj.la.trim(); schreib('vg:namen', namen); datalist(); }
  }
});
// Tab im letzten Feld einer Folie springt zum ersten Feld der nächsten
$('folien').addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || e.target.type === 'checkbox') return;
  e.preventDefault();
  const felder = [...$('folien').querySelectorAll('input:not([type=checkbox])')];
  const i = felder.indexOf(e.target); if (felder[i + 1]) felder[i + 1].focus();
});
// Zone für neue Folien hervorheben
document.addEventListener('dragover', e => { const z = e.target.closest && e.target.closest('#neuZone'); $('neuZone').classList.toggle('ziel', !!z); });
document.addEventListener('drop', () => $('neuZone').classList.remove('ziel'));
document.addEventListener('dragend', () => $('neuZone').classList.remove('ziel'));

/* ---------- Vorschau ---------- */
let vStart = 0;
function vorschau(start = 0) {
  vStart = start;
  $('vorschau').hidden = false;
  const fr = $('vFrame');
  if (!fr.src) fr.src = 'ansicht.html'; else senden();
}
function senden() {
  const { __vorher, ...daten } = G;
  $('vFrame').contentWindow.postMessage({ typ: 'vg-vorschau', daten, start: vStart }, location.origin);
}
addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.typ === 'vg-bereit') senden(); });
$('vZu').onclick = () => $('vorschau').hidden = true;
$('geraete').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  $('geraete').querySelectorAll('button').forEach(x => x.classList.toggle('an', x === b));
  $('vFrame').style.width = b.dataset.b;
  setTimeout(senden, 300);
});

/* ---------- Einbettcode, Einstellungen, Lesezeichen ---------- */
function lesezeichen() {
  return `javascript:(()=>{window.__vgFenster=window.open('${PAGES}#import','vogelgalerie');const s=document.createElement('script');s.src='${PAGES}import.js?'+Date.now();document.body.appendChild(s)})()`;
}
function code() {
  const slug = G.slug || slugAus(G.titel);
  $('code').textContent = `<div data-vogelgalerie="${slug}"></div>\n<script src="${PAGES}einbetten.js" defer></script>`;
  $('codeHinweis').textContent = G.slug ? '' : 'Erst nach dem Veröffentlichen sichtbar';
}
$('codeKopie').onclick = async () => { try { await navigator.clipboard.writeText($('code').textContent); toast('Code kopiert'); } catch (e) { toast('Kopieren nicht möglich – bitte markieren'); } };
$('lesezeichen').href = lesezeichen();
$('lesezeichen').onclick = e => { e.preventDefault(); toast('In die Lesezeichenleiste ziehen'); };
const e0 = einst(); $('eToken').value = e0.token || ''; $('eRepo').value = e0.repo || '';
$('eToken').onchange = $('eRepo').onchange = () => { schreib('vg:einst', { token: $('eToken').value.trim(), repo: $('eRepo').value.trim() || 'einmoritz-spec/vogelgalerie' }); toast('Gespeichert'); };
$('eOrt').oninput = () => { G.ort = $('eOrt').value; getippt(); };
$('eJahr').oninput = () => { G.jahr = $('eJahr').value; getippt(); };
$('titel').oninput = () => { G.titel = $('titel').value; $('galName').textContent = G.titel || 'Ohne Titel'; getippt(); code(); };

// Aufklapper
const pops = [['galKnopf', 'galPop'], ['bCode', 'codePop'], ['bEinst', 'einstPop']];
pops.forEach(([k, p]) => $(k).onclick = ev => {
  ev.stopPropagation(); const zu = !$(p).hidden;
  pops.forEach(([, q]) => $(q).hidden = true);
  $(p).hidden = zu;
  if (!zu && p === 'galPop') { $('galSuche').value = ''; galListe(); $('galSuche').focus(); }
});
document.addEventListener('click', e => { pops.forEach(([, p]) => { if (!$(p).contains(e.target)) $(p).hidden = true; }); });
$('galSuche').oninput = galListe;
$('galNeu').onclick = () => { $('galPop').hidden = true; neueGalerie(); $('titel').select(); };
$('bZurueck').onclick = zurueck; $('bVor').onclick = vor;
$('bVorschau').onclick = () => vorschau(0);
$('bVeroeff').onclick = veroeffentlichen;

addEventListener('keydown', e => {
  const imFeld = /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
  if (e.key === 'Escape') {
    if (!$('vorschau').hidden) { $('vorschau').hidden = true; return; }
    pops.forEach(([, p]) => $(p).hidden = true);
    if (auswahl.length) { auswahl.length = 0; auswahlZeigen(); }
    return;
  }
  if ((e.ctrlKey || e.metaKey) && !imFeld && !e.altKey) {
    if (e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); zurueck(); }
    else if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) { e.preventDefault(); vor(); }
  }
});
addEventListener('resize', () => $('folien').querySelectorAll('.folie').forEach(vorZeichnen));

/* ---------- Import vom Lesezeichen ---------- */
addEventListener('message', e => {
  if (!/^https:\/\/([a-z0-9-]+\.)*(pixieset\.com|mypixieset\.com)$/.test(e.origin)) return;
  const d = e.data; if (!d || d.typ !== 'vg-import' || !Array.isArray(d.bilder)) return;
  try { e.source.postMessage({ typ: 'vg-ok' }, e.origin); } catch (x) {}
  if (importiert.has(d.quelle + d.bilder.length)) return; importiert.add(d.quelle + d.bilder.length);
  if (!G) neueGalerie(d.titel);
  const da = new Set(G.bibliothek.map(b => b.u)); let neu = 0;
  d.bilder.forEach(b => {
    if (typeof b.u !== 'string' || !/^https:\/\/images(-pw)?\.pixieset\.com\//.test(b.u) || da.has(b.u)) return;
    const o = { u: b.u, v: +b.v || 0, n: String(b.n || '').slice(0, 60), set: String(b.set || d.titel || 'Bilder').slice(0, 80) };
    if (typeof b.s === 'string' && b.s.includes('images-pw.pixieset.com')) o.s = b.s;
    if (b.de) o.de = String(b.de).slice(0, 80); if (b.la) o.la = String(b.la).slice(0, 80);
    G.bibliothek.push(o); da.add(b.u); neu++;
  });
  if ((!G.titel || G.titel === 'Neue Galerie') && d.titel) G.titel = String(d.titel).slice(0, 100);
  zuGruppen[G.titel + '|' + (d.bilder[0] && d.bilder[0].set)] = false; schreib('vg:zu', zuGruppen);
  geaendert();
  toast(neu ? `${neu} Bilder übernommen` : 'Alle Bilder waren schon da');
  if (location.hash === '#import') history.replaceState(null, '', location.pathname);
  window.focus();
});
const importiert = new Set();

/* ---------- Start ---------- */
(async () => {
  try { const f = await holeDatei('galerien/index.json'); liste = (f && f.daten) || []; } catch (e) { liste = []; }
  const z = lies('vg:zuletzt', null);
  const k = z && (lies(z, null) || liste.some(x => 'vg:g:' + x.slug === z)) ? z : (liste[0] ? 'vg:g:' + liste[0].slug : null);
  if (k) await oeffnen(k); else neueGalerie();
})();
}
