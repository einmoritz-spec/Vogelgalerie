// Angaben laden, dann loslegen
let geladen = 0;
async function laden() {
  const [d, alle] = await Promise.all([api('daten'), ALLE.length ? null : fetch('daten/arten.json').then(r => r.json()), herzenLaden()]); ROLLE = d.rolle; laden.code = !!d.code; KORB = d.korb || []; geschichtenAn = !!d.geschichten; geladen = Date.now(); if (alle) laden.alle = alle; laden.arten = d.arten; gesichert.clear(); for (const a of d.arten) gesichert.add(a.id);
  datenSetzen({ fotos: d.fotos, arten: d.arten, alle: laden.alle }); Speicher.laden(d.stand); datenSetzen({});
}
(async () => {
  try { await laden(); } catch (e) { document.body.classList.add('bereit'); melden(e.message); return; } document.body.classList.add('bereit'); document.body.classList.toggle('mein', besitzer()); document.body.classList.toggle('gast', !besitzer()); document.querySelector('[data-geh=tafel]').hidden = !besitzer() && !ARTEN.some(a => tafelfotos(a).length); // etwa bei einem Link nur für Landschaften
  await linkAusAdresse(); geh(ausHash(), false);
  Promise.all(['16px "Old Standard"', 'italic 16px "Old Standard"'].map(x => document.fonts?.load(x))).then(() => { gelegt.clear(); if (seite === 'tafel') tafel(true); });
  if (besitzer()) { nachholen(); if (location.hash === '#passwort') { history.replaceState(null, '', '/'); passwortFenster(); } }
  // Neues von anderen Geräten holen, wenn die Seite wieder nach vorn kommt
  document.addEventListener('visibilitychange', async () => { if (document.hidden || Date.now() - geladen < 20000 || laufend || bearbeiten || Mess || hochAn || Speicher.uhr) return; try { await laden(); neuzeichnen(true); } catch { } });
  addEventListener('pagehide', () => { if (Speicher.uhr && besitzer()) fetch('/api/stand', { method: 'PUT', body: JSON.stringify(S), keepalive: JSON.stringify(S).length < 60000 }); });
})();
for (const t of ['dragover', 'drop']) addEventListener(t, e => { if (!besitzer?.() || ![...(e.dataTransfer?.types || [])].includes('Files')) return; e.preventDefault(); if (t === 'drop') { if (!hochAn) hochladenAuf(); dateienDazu(e.dataTransfer.files); } });
