// Ort und Tag in der Großansicht öffnen alle Bilder von dort. „Zurück“ am Gerät führt wieder dahin, wo man war.
const tagvon = f => zeitvon(f) && f.tag ? zeitvon(f) + '-' + String(f.tag).padStart(2, '0') : zeitvon(f);
const ortUndTag = (ort, zeit) => [ort, zeit && ftext.zeit(zeit)].filter(Boolean).join(', ');
// jetzt = geöffneter Ordner, von = Ansicht davor
const Ordner = { jetzt: '', von: null };
const nurDas = (s, v) => v ? s.size === 1 && s.has(v) : !s.size;
function ortZeile(f) {
  const z = neu('span'), zeit = tagvon(f), text = ortUndTag(ortName(f) ? '' : f.ort, zeit); if (!text) return z;
  if (seite === 'bilder' && nurDas(wahl.ort, f.ort) && nurDas(wahl.zeit, zeit) || f.ort && !gastWahl().filter.ort || zeit && !gastWahl().filter.zeit) { z.textContent = text; return z; } // man ist schon dort, oder Gäste sollen danach nicht filtern
  const b = neu('button', 'ortz', text); b.type = 'button'; b.title = 'Alle Bilder von hier'; b.onclick = () => zu(() => ordnerAuf({ ort: f.ort || '', zeit })); z.append(b); return z;
}
function ordnerSetzen(o) { leeren(); klasse = ''; if (o.ort) wahl.ort.add(o.ort); if (o.zeit) wahl.zeit.add(o.zeit); Ordner.jetzt = JSON.stringify(o); if (seite === 'bilder') neuzeichnen(true); else geh('bilder', false); scrollTo(0, 0); }
function ordnerAuf(o) {
  if (!Ordner.jetzt) Ordner.von = { wahl: Object.entries(wahl).map(([k, s]) => [k, [...s]]), cm: { ...cm }, klasse, y: scrollY, hash: location.hash };
  history.pushState({ ordner: o }, '', '#' + HASH.bilder); karteAus(); schliess(false); ordnerSetzen(o);
}
addEventListener('popstate', () => {
  const s = history.state; if (s?.schau) return; // nur ein Foto auf- oder zugemacht
  if (s?.ordner) { const o = s.ordner; if (nurDas(wahl.ort, o.ort) && nurDas(wahl.zeit, o.zeit)) Ordner.jetzt = JSON.stringify(o); /* Filter stehen noch, etwa zurück von einer Artseite: Stelle behalten */ else ordnerSetzen(o); return; }
  const v = Ordner.von; if (Ordner.jetzt && v?.hash === location.hash) { leeren(); for (const [k, l] of v.wahl) l.forEach(x => wahl[k].add(x)); Object.assign(cm, v.cm); klasse = v.klasse; neuzeichnen(true); scrollTo(0, v.y); }
  Ordner.jetzt = '';
});
// Überschrift der Wand: die Art, wenn nur eine zu sehen ist (außer „Landschaft“ im Bereich Landschaften, das steht schon in der Leiste), sonst der gewählte Ort und die Zeit
function wandTitel(eine) {
  const T = $('titel'); if (gastTitel(T)) return; const ein = s => s.size === 1 ? [...s][0] : '', wo = [ein(wahl.ort), ein(wahl.zeit) && ftext.zeit(ein(wahl.zeit))].filter(Boolean), h = eine && !(eine.ohne && klasse) ? eine.name : wo.shift(); T.hidden = !h; if (!h) return;
  T.replaceChildren(neu('h1', '', h), ...(eine?.lat ? [neu('p', '', eine.lat)] : []), ...(wo.length ? [neu('p', 'wo', wo.join(', '))] : []));
}
