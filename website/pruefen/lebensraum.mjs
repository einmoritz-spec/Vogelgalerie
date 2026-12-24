import { raumLesen } from '../src/lebensraum.js';
const T = [
 ['Tagpfauenauge', 'Tagfalter', 'Das Tagpfauenauge ist ein Schmetterling. Die Falter kommen sowohl in lichten Wäldern, an Waldrändern als auch auf Wiesen, in Parks und Gärten vor. Sie sind in Mitteleuropa bis in 2500 Meter Höhe in den Alpen anzutreffen. Die Raupen leben an Brennnesseln am Ufer von Bächen.', 'fbds'],
 ['Klatschmohn', 'Mohngewächse', 'Der Klatschmohn wächst auf Äckern, auf Schuttplätzen und an Wegrändern. Er gedeiht auf stickstoffreichen Böden in Getreidefeldern. In Wäldern kommt er nicht vor.', 'f'],
 ['Blaugrüne Mosaikjungfer', 'Libellen', 'Man findet sie an Teichen und Seen, auch an Gartenteichen, weit entfernt vom Wasser auf Waldwegen.', 'w'],
 ['Strand-Grasnelke', 'Bleiwurzgewächse', 'Die Art gedeiht auf Salzwiesen und an der Küste der Nordsee. Sie ist vor allem in den Dünen zu finden.', 'k'],
 ['Damhirsch', 'Hirsche', 'Damhirsche bevorzugen lichte Wälder mit angrenzenden Wiesen und Feldern. Ihr Lebensraum sind Parklandschaften.', 'fd'],
 ['Nichts', 'Käfer', 'Der Käfer wird 5 bis 7 Millimeter lang. Die Flügeldecken sind rot.', ''],
 ['Sumpfdotterblume', 'Hahnenfußgewächse', 'Die Sumpfdotterblume wächst in Sumpfwiesen, an Quellen, Bächen und Gräben, seltener in Auwäldern. Standorte sind feuchte Wiesen und Bruchwälder.', 'wrfd'],
];
let g = 0; for (const [n, gr, t, soll] of T) { const r = [...raumLesen(t, gr)].sort().join(''), s = [...soll].sort().join(''); if ([...s].every(c => r.includes(c)) && r.length <= s.length + 1) g++; else console.log('ANDERS', n, r, 'statt', s); } console.log(g + ' von ' + T.length);
