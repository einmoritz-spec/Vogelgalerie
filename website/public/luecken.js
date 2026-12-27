// Arten, die in „Echte Größe“ fehlen, weil noch keines ihrer Fotos bestätigt ist: eine nach der anderen, mit dem besten Foto zuerst
// Jungtiere zählen getrennt
const luecken = () => ARTEN.filter(a => !a.ohne).flatMap(a => [false, true].map(jung => ({ a, jung }))).filter(x => { const l = lueckenFotos(x); return l.length && !l.some(f => f.ok); });
const lueckenText = n => n === 1 ? '1 Art fehlt noch' : n + ' Arten fehlen noch';
const lueckenFotos = ({ a, jung }) => FOTOS.filter(f => f.art === a.id && f.t && !!f.jung === jung).sort((x, y) => (x.ab || 0) - (y.ab || 0) || y.tafel[2] * y.tafel[3] - x.tafel[2] * x.tafel[3]);
function lueckenReihe() {
  const l = luecken(); let i = -1, neue = 0; schliess();
  const weiter = () => { i++; if (i < l.length) return zeig(lueckenFotos(l[i])[0].id); const n = luecken().length; if (bearbeiten) umschalten(false); geh('tafel'); melden(n ? `${neue} dazugekommen, ${lueckenText(n)}.` : 'Alle Arten sind jetzt im „Größenvergleich“.'); };
  const zeig = id => {
    const { a, jung } = l[i], fs = lueckenFotos(l[i]), k = neu('div', 'mfolge'), z = neu('div', 'mfz'), x = neu('button', 'sym'); x.innerHTML = I.kreuz; x.title = 'Beenden'; x.setAttribute('aria-label', 'Beenden'); x.onclick = () => { messenZu(); if (neue) geh('tafel'); else neuzeichnen(); };
    z.append(neu('b', '', artFuer(fs[0]).name), neu('span', '', `${i + 1} von ${l.length}`), x); k.append(z); if (fs.length > 1) k.append(streifen('', fs.map(f => ({ bild: bildT(f), papier: 1, an: f.id === id, name: f.ab ? 'Nicht ganz im Bild' : '', tu: () => { messenZu(); zeig(f.id); } }))));
    messen(id, () => { neue++; const x = ART[a.id]; if (a.id in S.tafel.fotos || !tafelVorschlag(x).includes(id)) aendern(s => tafelSetzen(s, x, [...tafelfotos(x).filter(f => !!f.jung !== jung).map(f => f.id), id])); weiter(); }, { kopf: k, weiter: () => { messenZu(); weiter(); } }); k.querySelector('.mini.an')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  };
  weiter();
}
// Knopf für „Aussehen“ und die Leiste zum Bearbeiten
function lueckenKnopf() { const n = !alsGast() ? luecken().length : 0; if (!n) return []; const b = neu('button', 'tk lueckenk'); b.innerHTML = I.mass; b.append(neu('span', '', lueckenText(n))); b.onclick = lueckenReihe; return [b]; }
