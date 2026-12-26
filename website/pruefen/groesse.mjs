import { groesseLesen as g, jungLesen as jl } from '../src/groesse.js';
const T = [
 ['i','Nachtfalter','Die Falter erreichen eine Flügelspannweite von 36 bis 50 Millimetern und wiegen etwa 0,3 g. Die Raupen werden bis zu 60 Millimeter lang.','w',3.6,5],
 ['i','Tagfalter','Das Tier hat eine Flügelspannweite von 50 bis 55 Millimetern.','w',5,5.5],
 ['i','Bienen','Die Königinnen haben eine Körperlänge von 20 bis 22 Millimetern und eine Flügelspannweite von 37 bis 40 Millimetern.','k',2,2.2],
 ['i','Käfer','Die Käfer werden 5 bis 8 Millimeter lang und sind rot.','k',.5,.8],
 ['i','Käfer','Mit einer Körperlänge von 25 bis 75 Millimetern (Männchen) bzw. 30 bis 45 Millimetern (Weibchen) ist er sehr groß.','k',2.5,7.5],
 ['i','Fliegen','Die Larven werden 40 mm lang. Die Schwebfliege wird 10–14 mm lang.','k',1,1.4],
 ['p','','Die Pflanze kommt in Höhenlagen bis 2000 Meter vor. Sie erreicht Wuchshöhen von 30 bis 90 Zentimetern.','h',30,90],
 ['p','','Der Klatschmohn ist eine einjährige, 20 bis 90 cm hohe Pflanze.','h',20,90],
 ['p','','Die Rotbuche ist ein sommergrüner Baum und kann Wuchshöhen von bis zu 30 Metern erreichen, im dichten Bestand bis 45 Meter.','h',3000,3000],
 ['p','','Es wird meist 4 bis 15 (selten bis 20) Zentimeter hoch.','h',4,15],
 ['p','','In den Alpen steigt sie bis in 1800 Meter Höhe. Sie ist eine ausdauernde krautige Pflanze, die 10 bis 40 cm hoch wird.','h',10,40],
 ['s','','Die Kopf-Rumpf-Länge beträgt 118 bis 175 cm, die Schwanzlänge 15 bis 23 cm.','r',118,175],
 ['r','','Die Weibchen werden bis 11 Zentimeter, die Männchen bis 9 Zentimeter lang.','k',9,11],
 ['z','','Der Hut ist 6–15 cm breit und jung kugelig.','b',6,15],
 ['a','','Die Körperlänge der Weibchen beträgt 14 bis 17 mm, die der Männchen nur 4 bis 6 mm.','k',.4,1.7],
 ['i','Libellen','Die Art erreicht Flügelspannweiten von 9 bis 11 Zentimeter und eine Körperlänge von 7 bis 8 Zentimeter.','k',7,8],
 ['i','Heuschrecken','Das Grüne Heupferd erreicht Körperlängen von 28 bis 36 Millimeter bei den Männchen, 32 bis 42 Millimeter bei den Weibchen.','k',2.8,4.2],
 ['p','','Das Gänseblümchen ist eine ausdauernde krautige Pflanze und erreicht Wuchshöhen von 4 bis 15 (selten bis 20) Zentimeter.','h',4,15],
 ['i','Bienen','Steinhummeln erreichen eine Körperlänge von 12 bis 16 Millimetern (Arbeiterin), 14 bis 16 Millimetern (Drohne) bzw. 20 bis 22 Millimetern (Königin).','k',1.2,2.2],
 ['i','Fliegen','Männchen besitzen eine Körperlänge von 16 bis 18, Weibchen von 19 bis 25 Millimeter.','k',1.6,2.5],
 ['r','Amphibien','Die Grundfarbe ist braun; die Gesamtlänge erreicht zuletzt etwa 46 Millimeter. Die Kopf-Rumpf-Länge beträgt 7 bis 9 Zentimeter.','k',7,9],
];
let f = 0; for (const [k, gr, t, m, a, b] of T) { const r = g(t, k, gr), ok = r && r.mass === m && Math.abs(r.laenge[0] - a) < .011 && Math.abs(r.laenge[1] - b) < .011; if (!ok) { f++; console.log('FALSCH', t.slice(0, 80), JSON.stringify(r)); } } console.log(T.length - f, 'von', T.length);
// Jungtiere: Sätze aus der deutschen Wikipedia
const J = [
 ['i','Die Falter erreichen eine Flügelspannweite von 50 bis 55 Millimetern. Nach zwei bis drei Wochen schlüpfen die circa drei Millimeter langen Raupen. Die Raupen werden circa 42 Millimeter lang.',4.2,4.2],
 ['i','Die Raupen werden ca. 15 Millimeter lang.',1.5,1.5],
 ['i','Im zweiten Raupenstadium sind die Tiere 12 bis 17 mm lang. Die Raupen erreichen eine Körperlänge von 120 bis 130 mm. Die Puppe ist beim Männchen 50 bis 65 mm lang.',12,13],
 ['i','Die Raupen haben ein Horn, das 5 bis 7 mm lang ist. Die Käfer werden 9 mm lang.',null],
 ['i','Bei den Larven, die in Gängen von 8 mm Breite leben, sind die Fühler 3 mm lang.',null],
 ['r','Weibchen werden bis 110 cm lang. Die Jungtiere sind beim Schlupf 14 bis 18 cm lang.',14,18],
 ['s','Die Neugeborenen haben eine Länge von 6 cm und sind nackt.',6,6],
 ['p','Die Pflanze wird 30 cm hoch.',null],
];
let jf = 0; for (const [k, t, a, b] of J) { const r = jl(t, k), ok = a == null ? !r : r && Math.abs(r.laenge[0] - a) < .011 && Math.abs(r.laenge[1] - b) < .011; if (!ok) { jf++; console.log('FALSCH', t.slice(0, 80), JSON.stringify(r)); } } console.log(J.length - jf, 'von', J.length, 'Jungtiere');
