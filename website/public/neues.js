// „Neu seit deinem letzten Besuch“: eine Reihe ganz oben auf der Startseite, nur für Gäste. Abschalten kann sie der Besitzer in der Gästeansicht (gast.neues).
// Das Gerät merkt sich, welche Bilder es schon gezeigt hat. Neu ist auch, was erst später freigegeben wurde. Fehlt der Merkzettel, gilt der Zeitpunkt vom Server (src/besuch.js).
// Gerechnet wird nur mit FOTOS, ein Gast mit einer Auswahl erfährt also nichts über den Rest.
const Neues = { ids: new Set(), zu: false, ort: '', schl: '' }, BESUCHSPAUSE = 4 * 36e5;
function neuesMerken(b) {
  Neues.ids = new Set(); if (!b || besitzer()) return; Neues.ort = 'natur-besuch-' + b.schl; let a = null; try { a = JSON.parse(localStorage.getItem(Neues.ort)); } catch { }
  const da = FOTOS.filter(sichtbar).map(f => f.id), alle = new Set(a?.alle), dazu = a ? da.filter(i => !alle.has(i)) : b.neu, weiter = a && Date.now() - a.zeit < BESUCHSPAUSE;
  Neues.ids = new Set([...(weiter ? a.neu : []), ...dazu]); Neues.zu = !!weiter && a.zu && !dazu.length; neuesSichern([...new Set([...alle, ...da])]);
}
function neuesSichern(alle) { try { alle ||= JSON.parse(localStorage.getItem(Neues.ort)).alle; localStorage.setItem(Neues.ort, JSON.stringify({ zeit: Date.now(), zu: Neues.zu, neu: [...Neues.ids], alle })); } catch { } }
function neuesFotos() {
  if (besitzer() || !S.gast.neues || Neues.zu || !Neues.ids.size || seite !== 'bilder' || gefiltert()) return []; const da = FOTOS.filter(sichtbar), l = da.filter(f => Neues.ids.has(f.id)); return l.length < da.length ? l : []; // ist alles neu, sagt die Reihe nichts
}
function neues() {
  const N = $('neues'), fs = neuesFotos(), schl = fs.map(f => f.id + f.k).join(); N.hidden = !fs.length; if (schl === Neues.schl) return; Neues.schl = schl; if (!fs.length) return N.replaceChildren(); // sonst bleibt die Reihe stehen, wo man sie hingeschoben hat
  const kopf = neu('div', 'nbkopf'), x = neu('button', 'sym'), R = neu('div', 'nbreihe'); x.type = 'button'; x.innerHTML = I.zu; x.title = 'Ausblenden'; x.setAttribute('aria-label', 'Neue Bilder ausblenden'); x.onclick = () => { Neues.zu = true; neuesSichern(); neues(); };
  kopf.append(neu('h2', '', 'Neu seit deinem letzten Besuch'), neu('span', '', fs.length + (fs.length === 1 ? ' Bild' : ' Bilder')), x);
  R.append(...fs.map(f => { const a = artFuer(f), b = neu('button', 'nbk'), r = neu('span', 'nbild'), i = neu('img'); b.type = 'button'; b.style.setProperty('--v', klemm(f.w / f.h, .7, 1.6)); b.setAttribute('aria-label', [a.name, f.ort].filter(Boolean).join(', ')); i.alt = ''; i.loading = 'lazy'; i.draggable = false; i.src = bildK(f); if (f.bx) i.style.objectPosition = `${klemm(f.bx[0] / f.w, 0, 1) * 100}% ${klemm(f.bx[1] / f.h, 0, 1) * 100}%`; r.append(i); b.append(r, neu('span', 'nbname', a.name)); b.onclick = () => zeigen(f.id, fs); return b; }));
  N.replaceChildren(kopf, R);
}
