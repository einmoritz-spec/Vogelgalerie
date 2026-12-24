// Freigabe-Links für eine Auswahl: welche Fotos dazugehören und was vom gespeicherten Stand dann noch hinausgeht.
// Eine Auswahl ist { k: [Bereiche] }, { ort: [Orte] } oder { f: [Foto-Kennungen] }. Bei Bereichen und Orten kommen neue Fotos von selbst dazu.
// null = alles. Ausgeblendete Fotos gehören nie zu einer Auswahl.
import VOEGEL from '../public/daten/arten.json' with { type: 'json' };
const BEREICHE = 'vipsrawzl', OHNE = { landschaft: 'l', verschiedene: 'v', verschiedene_i: 'i', verschiedene_p: 'p' }, VOGEL = new Map(VOEGEL.map(a => [a.id, a]));
const alsListe = x => Array.isArray(x) ? x : [], alsDing = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
const nur = (o, gut) => Object.fromEntries(Object.entries(alsDing(o)).filter(([k]) => gut(k)));

// Eingabe prüfen: gibt die bereinigte Auswahl zurück, null für alles, undefined wenn sie ungültig ist
export function auswahlPruefen(x) {
  if (x == null) return null; if (typeof x !== 'object' || Array.isArray(x)) return; const [art, zuviel] = Object.keys(x); if (zuviel || !['k', 'ort', 'f'].includes(art)) return;
  const l = [...new Set(alsListe(x[art]))], gut = { k: v => v.length === 1 && BEREICHE.includes(v), ort: v => v.length > 0 && v.length <= 200, f: v => /^[a-z0-9_]{2,60}$/.test(v) }[art];
  return l.length && l.length <= 5000 && l.every(v => typeof v === 'string' && gut(v)) ? { [art]: l } : undefined;
}
// Was in der Datenbank steht. Ist es unlesbar, zeigt der Link lieber nichts als alles
export function auswahlLesen(t) { if (t == null) return null; try { return auswahlPruefen(JSON.parse(t)) || { f: [] }; } catch { return { f: [] }; } }

// eigene = Arten aus der Datenbank; die übrigen Vögel stehen im Verzeichnis
const artDaten = eigene => { const m = new Map(eigene.map(a => [a.id, a])); return id => { const a = m.get(id), v = VOGEL.get(id); return { k: a?.k || OHNE[id] || 'v', gruppe: a?.gruppe || v?.gruppe || 'Weitere', raum: a?.raum ?? v?.raum ?? '' }; }; };
export function auswahlFotos(wahl, fotos, eigene, weg) {
  const [art] = Object.keys(wahl), drin = new Set(wahl[art]), aus = new Set(alsListe(weg)), a = artDaten(eigene);
  return fotos.filter(f => !aus.has(f.id) && drin.has(art === 'k' ? a(f.art).k : art === 'ort' ? f.ort : f.id));
}
// Nur bekannte Felder, und darin nur, was die Fotos der Auswahl betrifft. Ein neues Feld im Stand fehlt hier also, bis es jemand bewusst dazunimmt
const EINFACH = ['v', 'zeit', 'thema', 'ut', 'layout', 'format', 'gross', 'abstand', 'ecken', 'sort', 'gruppe', 'saat'];
export function auswahlStand(s, fotos, eigene) {
  if (!s) return null; const da = new Set(fotos.map(f => f.id)), arten = new Set(fotos.map(f => f.art)), a = artDaten(eigene), foto = i => da.has(i), n = {}; for (const k of EINFACH) if (k in s) n[k] = s[k];
  n.reihe = alsListe(s.reihe).filter(foto); n.weg = []; n.groesse = nur(s.groesse, foto); n.schnitt = nur(s.schnitt, foto);
  const gruppe = id => { const x = a(id); return x.k + ':' + x.gruppe; }, gruppen = new Set([...arten].map(gruppe));
  // Kategorien ohne ein einziges Foto der Auswahl bleiben ganz weg, auch ihr Name
  if (Array.isArray(s.kat)) n.kat = s.kat.map(c => ({ id: c.id, name: c.name, g: nur(c.g, g => gruppen.has(g)), a: nur(c.a, i => arten.has(i)), f: nur(c.f, foto) })).filter(c => fotos.some(f => c.f[f.id] ?? c.a[f.art] ?? c.g[gruppe(f.art)] ?? a(f.art).raum.includes(c.id)));
  if (s.tafel) { const t = s.tafel, l = {}; for (const [i, x] of Object.entries(alsDing(t.fotos))) if (arten.has(i)) { const y = alsListe(x).filter(foto); if (y.length || !alsListe(x).length) l[i] = y; } n.tafel = { fotos: l, spiegel: nur(t.spiegel, foto), vorn: alsListe(t.vorn).filter(foto), fest: {}, ...nur(t, k => ['lage', 'lat', 'cm', 'leiste', 'bild'].includes(k)) }; }
  if (s.buehne) n.buehne = { ...nur(s.buehne, k => ['an', 'art', 'auto', 'hoehe', 'rand', 'titel', 'text', 'namen', 'weiter', 'doppelt'].includes(k)), fotos: alsListe(s.buehne.fotos).filter(foto), punkt: nur(s.buehne.punkt, foto) };
  return n;
}

// Gäste ohne Auswahl: alle Fotos außer den ausgeblendeten. Was der Besitzer auf der Bühne oder in „Echte Größe“ zeigt, bleibt dabei, sonst fehlte es dort.
// fotos = [{ id, art, gut }], neueste zuerst; gut = freigestellt, gemessen und ganz zu sehen, also als Vorschlag für die Tafel geeignet (wie a.foto in stand.js)
export function gastDarf(fotos, s) {
  const weg = new Set(alsListe(s?.weg)), alle = new Set(fotos.map(f => f.id)); if (!weg.size) return alle;
  const t = alsDing(s.tafel?.fotos), zeigt = new Set(Object.values(t).flatMap(alsListe)), dran = new Set(Object.keys(t)); if (s.buehne?.an && !s.buehne.auto) for (const i of alsListe(s.buehne.fotos)) zeigt.add(i);
  for (const f of fotos) if (f.gut && !dran.has(f.art)) { dran.add(f.art); zeigt.add(f.id); }
  for (const i of weg) if (!zeigt.has(i)) alle.delete(i); return alle;
}
