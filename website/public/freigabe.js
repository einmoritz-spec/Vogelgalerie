// Freigabe-Links: ansehen ohne Passwort, einzeln befristet und beendbar. Dazu der Bilderschutz für alle Gäste.
let Links = [];
// Das Geheimnis steht hinter dem # und landet so in keinem Protokoll
const linkAdresse = l => location.origin + '/#link=' + l.geheim, linkVorbei = l => !!l.bis && l.bis * 1000 < Date.now();
const linkStand = l => !l.bis ? 'unbefristet' : linkVorbei(l) ? 'abgelaufen' : 'bis ' + new Date(l.bis * 1000).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
function linkTeile() {
  const l = neu('div', 'links'), r = neu('div', 'kz'), n = neu('button', 'tk'); n.innerHTML = I.plus; n.append(neu('span', '', 'Neuer Link')); n.onclick = linkNeu; r.append(n);
  for (const x of Links) { const b = neu('button', 'lz' + (linkVorbei(x) ? ' vorbei' : '')); if (x.auswahl) { const t = neu('span', 'lt'); t.append(neu('span', '', x.name || 'Ohne Namen'), neu('small', '', auswahlText(x.auswahl))); b.append(t); } else b.append(neu('span', '', x.name || 'Ohne Namen')); b.append(neu('small', '', linkStand(x))); b.insertAdjacentHTML('beforeend', I.rechts); b.onclick = () => linkFenster(x); l.append(b); }
  return [neu('h3', '', 'Links zum Anschauen'), ...(Links.length ? [l] : []), r];
}
const linksNeuZeichnen = () => { if (offen === 'ansicht') inhalt(); };
function linkNeu() {
  let tage = 30; const [feld, name] = zeileFeld('Für wen?', 'text'), dauer = neu('div', 'fe'), malen = () => dauer.replaceChildren(neu('span', '', 'Gültig'), wahlreihe([[1, '1 Tag'], [7, '7 Tage'], [30, '30 Tage'], [0, 'Immer']], tage, k => { tage = k; malen(); })); malen(); name.maxLength = 60; name.placeholder = 'z. B. Oma'; let laeuft = false, f = null;
  const zeigt = auswahlWahl(() => { if (f) f.querySelector('.kr .ja').disabled = zeigt.wert() === undefined; });
  const los = async () => { if (laeuft || zeigt.wert() === undefined) return; laeuft = true; try { const l = await jpost('links', { name: name.value, tage, auswahl: zeigt.wert() }); Links.unshift(l); linksNeuZeichnen(); f.close(); linkFenster(l); } catch (e) { laeuft = false; melden(e.message); } };
  name.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); los(); } }; f = fenster('Neuer Link', feld, dauer, zeigt.teil, knopfreihe(['Abbrechen', () => f.close()], ['Erstellen', los, 'ja'])); f.classList.add('hoch'); name.focus();
}
function linkFenster(l) {
  const [feld, i] = zeileFeld((l.auswahl ? 'Nur ' + auswahlText(l.auswahl) : 'Nur anschauen') + ', ' + linkStand(l), 'text', linkAdresse(l)); i.readOnly = true; i.onfocus = () => i.select(); let sicher = false;
  const kopieren = async () => { try { await navigator.clipboard.writeText(i.value); melden('Link kopiert.'); } catch { i.focus(); melden('Bitte den markierten Link selbst kopieren.'); } }, teilen = async () => { try { await navigator.share({ title: 'Moritz Müller', url: i.value }); } catch (e) { if (e.name !== 'AbortError') kopieren(); } };
  const weg = async e => { if (!sicher) { sicher = true; e.target.textContent = 'Wirklich beenden?'; return; } try { await api('links/' + l.nr, { method: 'DELETE' }); Links = Links.filter(x => x !== l); linksNeuZeichnen(); f.close(); melden('Link beendet.'); } catch (e) { melden(e.message); } };
  const f = fenster(l.name || 'Link', ...(linkVorbei(l) ? [neu('p', '', 'Dieser Link ist abgelaufen.')] : [feld]), knopfreihe(['Link beenden', weg, 'rot weg'], ...(linkVorbei(l) ? [['Schließen', () => f.close()]] : navigator.share ? [['Kopieren', kopieren], ['Teilen', teilen, 'ja']] : [['Kopieren', kopieren, 'ja']])));
}
// Wer schon über einen Link da ist und einen neuen öffnet, wechselt auf diesen und lädt neu, denn der neue zeigt vielleicht etwas anderes.
// Der Besitzer bleibt Besitzer, und wer den Code für die Familie hat, verliert dadurch nicht den Zugang zu allem.
async function linkAusAdresse() {
  const h = location.hash.match(/^#link=([\w-]+)$/); if (!h) return; history.replaceState(null, '', location.pathname);
  if (!besitzer() && !laden.code) try { await jpost('anmelden', { link: h[1] }); location.reload(); await new Promise(() => { }); } catch (e) { melden(e.message); }
}
addEventListener('hashchange', linkAusAdresse);

// ---------- Bilderschutz für Gäste ----------
// Kein Kontextmenü, kein Herausziehen, kein Speichern oder Drucken der Seite. Bildschirmfotos kann keine Website verhindern.
const gast = () => document.body.classList.contains('gast'), eingabe = e => e.target.closest?.('input,textarea');
addEventListener('contextmenu', e => { if (gast() && !eingabe(e)) e.preventDefault(); });
addEventListener('dragstart', e => { if (gast() && !eingabe(e)) e.preventDefault(); });
addEventListener('keydown', e => { if (gast() && (e.ctrlKey || e.metaKey) && ['s', 'p'].includes(e.key.toLowerCase())) e.preventDefault(); }, true);
