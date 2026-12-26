// Was Vögel, Insekten, Pflanzen und die übrigen voneinander unterscheidet: Bereiche, Maße, Verzeichnis
const KLASSEN = { v: 'Vögel', i: 'Insekten', p: 'Pflanzen', s: 'Säugetiere', r: 'Amphibien und Reptilien', a: 'Spinnentiere', w: 'Weitere Tiere', z: 'Pilze', l: 'Landschaften' };
const MASSE = { k: 'Körperlänge', w: 'Flügelspannweite', f: 'Vorderflügel', r: 'Kopf bis Rumpf', h: 'Höhe', b: 'Hutbreite' }, MASSKURZ = { w: 'Spannweite ', f: 'Vorderflügel ', h: 'Höhe ', b: 'Hut ' };
const MASSVON = { p: 'h', s: 'r', z: 'b' }, massVon = a => a.mass || MASSVON[a.k] || (/falter/i.test(a.gruppe) ? 'w' : 'k');
// Bilder, zu denen keine einzelne Art gehört: ohne Größe, nie freigestellt, nie auf der Tafel
const OG = 'Ohne einzelne Art', OHNE = [['landschaft', 'Landschaft', 'l', 'Landschaften'], ['verschiedene', 'Verschiedene Vögel', 'v', OG], ['verschiedene_i', 'Verschiedene Insekten', 'i', OG], ['verschiedene_p', 'Verschiedene Pflanzen', 'p', OG]].map(([id, name, k, gruppe]) => ({ id, name, lat: '', autor: '', k, gruppe, ohne: 1 }));
const nachName = new Intl.Collator('de').compare, nachGruppe = (a, b) => (a === OG) - (b === OG) || nachName(a, b), KRANG = Object.fromEntries(Object.keys(KLASSEN).map((k, i) => [k, i]));
const artVoll = a => ({ k: 'v', lat: '', autor: '', gruppe: 'Weitere', ...a });

// ---------- Größen ----------
const zahlDe = (v, n = 1) => v.toLocaleString('de-DE', { maximumFractionDigits: n });
const einheitVon = a => 'ia'.includes(a.k) ? 'mm' : a.laenge?.[1] >= 200 && a.k === 'p' ? 'm' : a.laenge?.[1] < 1 ? 'mm' : 'cm', FAKTOR = { mm: 10, cm: 1, m: .01 };
function laenge(a) { if (!a.laenge) return ''; const e = einheitVon(a), [x, y] = a.laenge.map(v => { const z = v * FAKTOR[e]; return zahlDe(z, e === 'mm' && z < 10 || e !== 'mm' ? 1 : 0); }); return (MASSKURZ[massVon(a)] || '') + (a.nurbis ? 'bis ' + y : x === y ? x : x + '–' + y) + ' ' + e; }
const mitte = a => a.typ ? a.typ : a.laenge ? (a.laenge[0] + a.laenge[1]) / 2 : 0;
const masszahl = v => v < 1 ? zahlDe(v * 10) + ' mm' : v >= 200 ? zahlDe(v / 100) + ' m' : zahlDe(v) + ' cm';

// ---------- Lebensräume ----------
// Damit sind die Kategorien vorbelegt. Die Buchstaben stehen als „raum“ bei jeder Art.
const RAUM = [['w', 'Wasser'], ['r', 'Schilf und Moor'], ['f', 'Wiese und Feld'], ['b', 'Hecke und Gebüsch'], ['d', 'Wald'], ['k', 'Küste und Meer'], ['g', 'Gebirge und Fels'], ['s', 'Stadt und Garten']];

// Teile, an denen sich ein Foto ausmessen lässt: Name und zugehörige Länge in cm
// Die Körperlänge ist am gestreckten Vogel gemessen. Eine gerade Linie vom Schnabel zum Schwanz ist beim sitzenden kürzer, daher der Abzug.
// Folgt die Linie Hals und Rücken, misst sie schon selbst gestreckt: ab 5 % Umweg fällt der Abzug weg, dazwischen gleitend
const HALTUNG = .95, haltung = p => { const g = Math.hypot(p.at(-1)[0] - p[0][0], p.at(-1)[1] - p[0][1]) || 1, l = p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0); return Math.min(1, HALTUNG + Math.max(0, l / g - 1)); };
const VOGELTEILE = { koerper: 'Schnabel bis Schwanzende', rumpf: 'Stirn bis Schwanzansatz', fluegel: 'Flügel', schwanz: 'Schwanz', schnabel: 'Schnabel', lauf: 'Lauf' };
function teileVon(a) {
  if (a.k === 'v') return [...Object.entries(VOGELTEILE).filter(([k]) => a.laenge && (k === 'koerper' || a.teile)), ['eigen', 'Eigene Strecke']];
  const m = massVon(a), l = []; if (a.laenge) l.push({ w: ['spann', 'Flügelspannweite'], f: ['vfluegel', 'Vorderflügel'], h: ['hoehe', 'Ganze Pflanze'], b: ['hut', 'Hutbreite'], r: ['koerper', 'Kopf bis Rumpf'] }[m] || ['koerper', 'Ganzer Körper']);
  if (a.teile?.vfluegel && m !== 'f') l.push(['vfluegel', 'Vorderflügel']); if (a.teile?.hfluegel) l.push(['hfluegel', 'Hinterflügel']); return [...l, ['eigen', 'Eigene Strecke']];
}
function teilcm(a, t, k = mitte(a), p = null) {
  if (t === 'eigen') return k || 1; const m = mitte(a) || 1; if (a.k !== 'v') return t === 'hfluegel' || t === 'vfluegel' && massVon(a) !== 'f' ? a.teile[t] * k / m : k;
  return t === 'koerper' ? k * (p ? haltung(p) : HALTUNG) : t === 'rumpf' ? k - a.teile.schwanz - a.teile.schnabel * .8 : a.teile[t] * k / m;
}
// Spanne, in der sich ein einzelnes Tier oder eine einzelne Pflanze einstellen lässt
const spanneVon = a => a.laenge[1] / a.laenge[0] < 1.12 || a.nurbis ? [a.laenge[0] * (a.nurbis ? .3 : .85), a.laenge[1] * 1.15] : a.laenge;
// Erster Vorschlag für die Messlinie: beim Körper die gefundene Längsachse, sonst quer oder hoch über das ganze Bild
function linieFuer(teil, [x, y, w, h], achse) { return teil === 'spann' || teil === 'hut' ? [[x, y + h * .4], [x + w, y + h * .4]] : teil === 'hoehe' ? [[x + w / 2, y + h], [x + w / 2, y]] : teil === 'koerper' || teil === 'eigen' ? achse || [.1, .37, .63, .9].map(t => [x + w * t, y + h * (.25 + t * .5)]) : [[x + w * .35, y + h * .4], [x + w * .65, y + h * .6]]; }

// ---------- Verzeichnis ----------
// Die Vögel kommen immer mit. Alles Übrige (gut 14.000 Arten) wird erst geladen, wenn der Besitzer eine Art sucht.
const gesichert = new Set(); let verz = null;
const verzeichnis = () => verz ||= Promise.all(['tiere', 'pflanzen'].map(n => fetch(`daten/arten-${n}.json`).then(r => { if (!r.ok) throw new Error('Das Artenverzeichnis lädt nicht.'); return r.json(); }))).then(l => { laden.alle = [...laden.alle, ...l.flat()]; datenSetzen({ arten: laden.arten, alle: laden.alle }); }).catch(e => { verz = null; throw e; });
// Benutzte Arten liegen mit in der Datenbank, damit Besucher das große Verzeichnis nicht brauchen
async function artSichern(a) { const { s, s2, s3, foto, jfoto, ...r } = a, n = await abgeglichenSichern('art', r); gesichert.add(a.id); laden.arten = [...laden.arten.filter(x => x.id !== a.id), n]; datenSetzen({ arten: laden.arten, alle: laden.alle }); return ALLEID[a.id]; }
// Fehlen Größe oder Lebensraum, werden sie im Wikipedia-Artikel der Art nachgeschlagen
async function artBereit(id) {
  let a = ALLEID[id]; if (!a || a.ohne || a.k === 'v' && !a.id.startsWith('x_')) return a; const ohneGr = (!a.laenge || a.mass === 'f') && !a.gesucht && !a.vonhand; if (gesichert.has(id) && !ohneGr && a.raum != null) return a;
  if ((ohneGr || a.raum == null) && a.lat) { let r = null; try { r = await api('groesse?' + new URLSearchParams({ lat: a.lat, name: a.name, k: a.k, gruppe: a.gruppe })); } catch (e) { console.error('Größe', e); } if (r) { a = { ...a, raum: a.raum ?? (r.raum || '') }; if (ohneGr) a.gesucht = 1; if (ohneGr && r.laenge && !(a.mass === 'f' && r.mass !== 'w')) a = { ...a, laenge: r.laenge, mass: r.mass, ...(r.nurbis ? { nurbis: 1 } : {}), quelle: r.satz, seite: r.seite }; } }
  return artSichern(a);
}
