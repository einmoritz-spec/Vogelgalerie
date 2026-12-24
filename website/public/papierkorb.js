// Papierkorb: gelöschte Fotos bleiben 30 Tage liegen und lassen sich zurückholen. KORB = [{ weg: Zeitpunkt, foto }], neueste zuerst
let KORB = [];
const restTage = k => Math.max(1, Math.ceil((k.weg + 30 * 864e5 - Date.now()) / 864e5)), tageText = n => n === 1 ? 'noch 1 Tag' : `noch ${n} Tage`;
function insPapier(f) { KORB.unshift({ weg: Date.now(), foto: f }); FOTOS = FOTOS.filter(x => x.id !== f.id); Zugang = null; datenSetzen({}); }
function korbFenster() {
  const an = new Set(), g = neu('div', 'kfotos korb'), alle = neu('button', 'tk'), weg = neu('button', 'tk weg'), her = neu('button', 'tk ja', 'Zurückholen'); let sicher = false, laeuft = false; for (const b of [alle, weg, her]) b.type = 'button';
  const malen = () => {
    const leer = !KORB.length; for (const id of an) if (!KORB.some(k => k.foto.id === id)) an.delete(id);
    g.replaceChildren(...(leer ? [neu('p', 'nix', 'Der Papierkorb ist leer.')] : KORB.map(k => { const f = k.foto, b = neu('button', 'kf'), i = neu('img'), h = neu('i'), t = neu('span', 'ht'), name = ALLEID[f.art]?.name || 'Unbekannt'; b.type = 'button'; i.src = bildK(f); i.alt = name; i.loading = 'lazy'; h.innerHTML = I.haken; t.append(neu('b', '', name), neu('span', '', tageText(restTage(k)))); b.append(i, h, t); b.setAttribute('aria-pressed', an.has(f.id)); b.onclick = () => { if (laeuft) return; an.has(f.id) ? an.delete(f.id) : an.add(f.id); sicher = false; b.setAttribute('aria-pressed', an.has(f.id)); knoepfe(); }; return b; })));
    knoepfe();
  };
  const knoepfe = () => { u.hidden = !KORB.length; alle.textContent = an.size === KORB.length ? 'Keins' : 'Alle'; weg.replaceChildren(sicher ? 'Für immer löschen?' : 'Endgültig löschen'); weg.classList.toggle('rot', sicher); weg.disabled = her.disabled = laeuft || !an.size; alle.disabled = laeuft; };
  const machen = async (method, danach) => {
    laeuft = true; knoepfe(); try { for (const id of [...an]) { const k = KORB.find(k => k.foto.id === id); await api('papierkorb/' + id, { method }); KORB = KORB.filter(x => x !== k); danach(k); } } catch (e) { melden(e.message); }
    laeuft = sicher = false; Zugang = null; datenSetzen({}); neuzeichnen(true); if (f.isConnected) malen(); if (offen === 'ansicht') inhalt();
  };
  alle.onclick = () => { const v = an.size === KORB.length; an.clear(); if (!v) KORB.forEach(k => an.add(k.foto.id)); sicher = false; malen(); };
  her.onclick = () => machen('POST', k => FOTOS.unshift(k.foto)); weg.onclick = () => { if (!sicher) { sicher = true; return knoepfe(); } machen('DELETE', () => { }); };
  const kopf = neu('div', 'korbkopf'), x = neu('button', 'sym'), u = neu('div', 'kr'); x.type = 'button'; x.innerHTML = I.kreuz; x.title = 'Schließen'; x.setAttribute('aria-label', 'Schließen'); kopf.append(neu('h2', '', 'Papierkorb'), x); u.append(alle, weg, her);
  const f = fenster('', g, u); f.querySelector('h2').remove(); f.prepend(kopf); f.classList.add('korbf'); x.onclick = () => f.close(); malen();
}
