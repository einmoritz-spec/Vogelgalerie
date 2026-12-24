// Liest die Größe einer Art aus dem Text ihres Wikipedia-Artikels: „Flügelspannweite von 36 bis 50 Millimetern“, „Wuchshöhen von 30 bis 90 Zentimetern“ …
const Z = '(\\d{1,4}(?:[.,]\\d{1,2})?)', VOR = '(?:(?:etwa|ungefähr|circa|ca\\.|rund|über|maximal|höchstens|zu|knapp|meist|selten|fast|gut) )*';
const BEREICH = () => new RegExp(`(bis (?:zu )?${VOR})?${Z}(?:\\s*(?:mm|cm|m|Millimetern?|Zentimetern?|Metern?)?\\s*(?:bis|–|—|-|und|oder)\\s*${VOR}${Z})?(?:\\s*\\((?:selten |maximal |bis |zu |max\\. |ausnahmsweise |manchmal )*\\d[^)]{0,20}\\))?\\s*(Millimetern?|mm|Zentimetern?|cm|Metern?|m)(?![a-zäöüß²³/])`, 'gi');
const EINHEIT = e => /^mi|^mm/i.test(e) ? .1 : /^z|^cm/i.test(e) ? 1 : 100, zahl = t => +t.replace(',', '.');
// Je Klasse: welches Maß, welches Stichwort. „nach“ = Zahl steht hinter dem Wort, „vor“ = Zahl steht davor („5 mm lang“)
const NACH = (m, r) => [m, r, 'nach'], DAVOR = (m, r) => [m, r, 'vor'];
const LANG = DAVOR('k', /\b(lang|langen?|langer|große?[nrs]?|groß)\b/gi), KOERPER = NACH('k', /(Körperlänge|Körpergröße|Gesamtlänge|Körper-?Länge|Kopf-?Rumpf-?Länge|Länge|Größe)n?\b/g);
const SUCHE = {
  falter: [NACH('w', /(Flügel)?[Ss]pannweite/g), NACH('f', /Vorderflügellänge/g), KOERPER], i: [NACH('k', /(Körperlänge|Körpergröße|Gesamtlänge|Körper-?Länge)n?\b/g), LANG, KOERPER, NACH('w', /(Flügel)?[Ss]pannweite/g)], a: [NACH('k', /(Körperlänge|Körpergröße)n?\b/g), LANG, KOERPER],
  p: [NACH('h', /(Wuchs|Pflanzen|Baum|Stängel|Halm|Spross)höhen?/g), DAVOR('h', /\b(hoch|hohe[nrsm]?)\b/gi), NACH('h', /\bHöhen? (von|zwischen|bis)/g), DAVOR('h', /\bHöhe\b/g)], s: [NACH('r', /Kopf-?[Rr]umpf-?[Ll]änge/g), KOERPER, LANG], r: [KOERPER, LANG], lurch: [NACH('k', /Kopf-?[Rr]umpf-?[Ll]änge/g), LANG, KOERPER], w: [KOERPER, LANG, DAVOR('k', /\b(hoch|breit)\b/gi), NACH('k', /Durchmesser/g)],
  z: [NACH('b', /Hutdurchmesser|Hutbreite|Hut\b(?=[^.]{0,120}(breit|Durchmesser|groß|messend))/g), DAVOR('b', /\bbreite[rn]? Hut/g), NACH('b', /Fruchtkörper/g)]
};
const NICHT = { i: /Raupe|Larve|Puppe|Kokon|\bEi(er|ern)?\b|Eigelege|Fühler|Legebohrer|Rüssel|Gespinst|Galle|Fossil/, a: /Beine? |Netz|Kokon|Eier/, p: /Höhenlage|Meeresspiegel|Höhenmeter|Höhenstufe|Meereshöhe|ü\. ?(M|NN)|Vorkommen|verbreitet|Seehöhe|steigt sie|steigt er|Meter Höhe|Durchmesser von/, s: /Schwanzlänge von [^.]*$^|Wurf|Bau\b/, r: /Laich|Kaulquapp|Larve|Eier|[Ss]chlüpf|zuletzt|Jungtier/, w: /Eier|Larve/, z: /^$/ };
const PASST = { i: [.05, 16], a: [.05, 12], p: [.3, 6500], s: [3, 2000], r: [2, 250], w: [.1, 600], z: [.2, 80] };
// „Männchen 16 bis 18, Weibchen 19 bis 25 Millimeter“: die ersten Zahlen erben die Einheit
const ohneEinheit = (s, r) => [...s.matchAll(new RegExp(Z + '\\s*(?:bis|–|-)\\s*' + Z + '(?=\\s*(?:[,;(]|bei|und|bzw))', 'g'))].map(m => { const f = r.f, x = zahl(m[1]) * f, y = zahl(m[2]) * f; return { a: Math.min(x, y), b: Math.max(x, y) }; });
const saetze = t => t.replace(/\u00a0/g, ' ').split(/\n+|(?<=[a-zäöüß)\]]\.)(?<!\b(?:[zudov]|bzw|ca|max|min|ssp|subsp|var|St|Dr|sog|vgl)\.)\s+(?=[A-ZÄÖÜ„])/).map(s => s.trim()).filter(s => s.length > 12 && /\d/.test(s));

export function groesseLesen(text, k, gruppe = '') {
  const falter = /falter/i.test(gruppe), such = SUCHE[falter ? 'falter' : /amphib/i.test(gruppe) ? 'lurch' : k]; if (!such) return null; const alle = saetze(text), [kl, gr] = PASST[k];
  for (const [mass, wort, lage] of such) for (const s of alle) {
    if (NICHT[k]?.test(s)) continue; const b = [...s.matchAll(BEREICH())].map(m => { const f = EINHEIT(m[4]), x = zahl(m[2]) * f, y = m[3] ? zahl(m[3]) * f : x; return { f, von: m.index, bis: m.index + m[0].length, a: Math.min(x, y), b: Math.max(x, y), nur: !m[3] && !!m[1] }; }).filter(r => r.a >= kl && r.b <= gr && r.b / r.a < 30); if (!b.length) continue;
    for (const w of s.matchAll(wort)) {
      const p = w.index, e = p + w[0].length; let r = lage === 'nach' ? b.find(r => r.von >= e - 4 && r.von - e < 130) || (/\b(Spannweite|Höhe|Länge)/.test(w[0]) || lage ? b.filter(r => r.bis <= p && p - r.bis < 14).at(-1) : null) : b.filter(r => r.bis <= p && p - r.bis < 9).at(-1); if (!r) continue;
      // Männchen und Weibchen (oder Königin, Arbeiterin, Drohne) getrennt angegeben: beide zusammen ergeben die Spanne
      let { a, b: c } = r; if (mass !== 'h' && (/Männchen/.test(s) && /Weibchen/.test(s) || /Königin/.test(s))) for (const q of [...b.filter((q, i) => !/pannweite|Flügel|Schwanz/.test(s.slice(i ? b[i - 1].bis : 0, q.von))), ...ohneEinheit(s, r)]) if (q.a > a * .2 && q.b < c * 5) { a = Math.min(a, q.a); c = Math.max(c, q.b); }
      const rund = v => Math.round(v * 100) / 100; return { laenge: [rund(a), rund(c)], mass, ...(r.nur && a === c ? { nurbis: 1 } : {}), satz: s.length > 260 ? '… ' + s.slice(Math.max(0, r.von - 110), r.bis + 90).trim() + ' …' : s };
    }
  }
  return null;
}
