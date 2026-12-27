// „Teilen“ (Links, Code, was Gäste sehen) und „Verwaltung“ (eigenes Passwort, Speicher, Sicherung) im Menü, nur für den Besitzer
let Zugang = null;
async function abmelden() { if (Gast.an) return; await api('abmelden', { method: 'POST' }).catch(() => { }); location.replace('/'); }
function zugangDa() { if (Zugang) return true; Promise.all([api('zugang'), api('links')]).then(([z, l]) => { Zugang = z; Links = l; feldNeu(); }).catch(e => melden(e.message)); return false; }
const kontoBlock = (...l) => { const d = neu('div', 'konto'); d.append(...l); return d; }, kontoWarten = () => [neu('p', 'speicher', 'Lädt …')];
function teilenTeile() {
  const gast = neu('button', 'kzeile'); gast.append(neu('span', '', 'Gästeansicht'), neu('span', 'z', S.gast.an ? 'Eigene' : 'Wie bei dir')); gast.insertAdjacentHTML('beforeend', I.rechts); gast.onclick = gastAuf; if (!zugangDa()) return [gast, ...kontoWarten()]; let sicher = false;
  const code = neu('div', 'code', Zugang.code.replace(/(.{4})/, '$1 ')), teilen = neu('button', 'tk'), neuer = neu('button', 'tk', 'Neuer Code'); teilen.innerHTML = I.teilen; teilen.append(neu('span', '', 'Code teilen'));
  teilen.onclick = async () => { const url = location.origin + '/#code=' + Zugang.code; if (navigator.share) { try { await navigator.share({ title: 'Moritz Müller', url }); return; } catch (e) { if (e.name === 'AbortError') return; } } await navigator.clipboard.writeText(url); melden('Link kopiert.'); };
  neuer.onclick = async () => { if (!sicher) { sicher = true; neuer.textContent = 'Alle mit altem Code abmelden?'; return; } try { Zugang.code = (await jpost('zugang', {})).code; inhalt(); } catch (e) { melden(e.message); } }; const r1 = neu('div', 'kz'); r1.append(teilen, neuer);
  return [gast, kontoBlock(...linkTeile(), neu('h3', '', 'Code für Familie und Freunde'), code, r1, ...herzTeile())];
}
function verwaltungTeile() {
  if (!zugangDa()) return kontoWarten(); const pw = neu('button', 'tk', Zugang.passwort ? 'Passwort ändern' : 'Passwort festlegen'), raus = neu('button', 'tk', 'Abmelden'), r = neu('div', 'kz'); pw.onclick = passwortFenster; raus.onclick = abmelden; r.append(pw, raus); const gb = v => zahlDe(v / 1e9, 2) + ' GB', grenzeK = neu('button', 'tk grenzek', `Upload-Grenze: ${gb(Zugang.max)}`); grenzeK.onclick = grenzeFenster;
  return [kontoBlock(neu('h3', '', 'Dein Zugang'), r, neu('h3', '', 'Speicher'), speicherBalken(Zugang), neu('p', 'speicher', `${Zugang.bilder} Bilder, noch ${gb(Math.max(0, Zugang.max - Zugang.bytes - Zugang.andere))} frei`), grenzeK, ...sicherTeile())];
}
function passwortFenster() { const [a, p] = zeileFeld('Neues Passwort', 'password'), [b, q] = zeileFeld('Noch einmal', 'password'); p.autocomplete = q.autocomplete = 'new-password'; const f = fenster('Dein Passwort', a, b, knopfreihe(['Später', () => f.close()], ['Speichern', async () => { if (p.value.length < 8) return melden('Mindestens 8 Zeichen.'); if (p.value !== q.value) return melden('Die beiden sind nicht gleich.'); try { await jpost('passwort', { passwort: p.value }); Zugang = null; f.close(); melden('Gespeichert.'); } catch (e) { melden(e.message); } }, 'ja'])); p.focus(); }
