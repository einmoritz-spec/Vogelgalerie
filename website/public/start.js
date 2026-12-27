// Angaben laden, dann loslegen
let geladen = 0;
const beschaeftigtHier = () => laufend || bearbeiten || Gast.an || Mess || hochAn || Bekannt.laeuft || $('fenster') || $('loesch') || $('albfenster') || $('zwist') || !$('schau').hidden || Speicher.offen();
// immer = auch mitten in der Arbeit, etwa nach dem Einspielen einer Sicherung
async function laden(immer) {
  const [d, alle] = await Promise.all([api('daten'), ALLE.length ? null : fetch('daten/arten.json').then(r => r.json()), herzenLaden(), jungLaden()]); if (geladen && !immer && beschaeftigtHier()) return; ROLLE = d.rolle; laden.orte = d.orte; laden.code = !!d.code; KORB = d.korb || []; geladen = Date.now(); if (alle) laden.alle = alle; laden.arten = d.arten; gesichert.clear(); for (const a of d.arten) gesichert.add(a.id);
  datenSetzen({ fotos: d.fotos, arten: d.arten, alle: laden.alle }); Bekannt.merken(d); Speicher.laden(d.stand, d.nr); datenSetzen({}); neuesMerken(d.besuch);
}
(async () => {
  try { await laden(); } catch (e) { document.body.classList.add('bereit'); melden(e.message); return; } document.body.classList.add('bereit'); gastRahmen();
  await linkAusAdresse(); { const karte = location.hash === '#karte'; geh(ausHash(), false); karte ? karteAuf(true) : fotoAusAdresse(); }
  Promise.all(['16px "Old Standard"', 'italic 16px "Old Standard"'].map(x => document.fonts?.load(x))).then(() => { gelegt.clear(); if (seite === 'tafel') tafel(true); });
  abgleichStarten(); if (besitzer()) { nachholen(); if (location.hash === '#passwort') { history.replaceState(null, '', '/'); passwortFenster(); } }
  // Neues von anderen Geräten holen, wenn die Seite wieder nach vorn kommt
  const auffrischen = async () => { if (document.hidden || Date.now() - geladen < 20000 || beschaeftigtHier()) return; geladen = Date.now(); try { await laden(); Speicher.zeichnen(); } catch { } };
  document.addEventListener('visibilitychange', auffrischen); addEventListener('focus', auffrischen);
})();
for (const t of ['dragover', 'drop']) addEventListener(t, e => { if (!besitzer?.() || ![...(e.dataTransfer?.types || [])].includes('Files')) return; e.preventDefault(); if (t === 'drop') { if (!hochAn) hochladenAuf(); dateienDazu(e.dataTransfer.files); } });
