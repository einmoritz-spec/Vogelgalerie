// Liest aus dem Wikipedia-Artikel einer Art, wo sie lebt oder wächst. Gezählt werden nur Sätze, die vom Lebensraum handeln.
const THEMA = /Lebensr[aä]um|Habitat|[Bb]iotop|besiedel|bewohn|beheimatet|komm(t|en) .{0,220}\bvor\b|vorkommen|anzutreffen|zu finden|findet (man|sich)|wächst|wachsen|gedeiht|Standort|bevorzug|halten sich|hält sich|fliegen .{0,40}\b(in|an|auf)\b|leb(t|en) .{0,60}\b(in|an|auf)\b|[Kk]ulturfolger|verbreitet .{0,30}\b(in|an|auf)\b/;
const NICHT = /\b(nicht|kein(e|er|en)?|meidet|meiden|fehlt|fehlen|gemieden)\b/, FREMD = /Raupe|Larve|Eiablage|Fossil|Nahrungspflanze|Futterpflanze|Weinbau/;
const WORTE = {
  w: /(?<!Meeres)[Gg]ewässer|Teich(?!huhn|frosch|rohr|molch|muschel)|\bSeen?\b|\bSeeufer|Weiher|Tümpel|\bB[aä]ch(e|en|es|s|ufer|läufen?|läufe)?\b|(?<!Aus)Fl[uü]ss(e|en|es|ufer|läufen?|auen?)?\b|\bUfer|Altarm|Gräben|\bGraben/g,
  r: /Moor|[Ss]umpf|[Ss]ümpf|Röhricht|Schilf|\bRied(er|en)?\b|[Ff]eucht(gebiet|wiese|biotop)|Verlandung|Auen\b/g,
  f: /[Ww]iesen?\b|[Vv]iehweide|Weideland|Weiden und Wiesen|(?<=[Ww]iesen(,| und| oder) )Weiden|[Rr]asen\b|Grünland|[ÄA]cker|\bÄckern?|\bFeld(er|ern|rain|raine|rainen|wege|wegen|flur|fluren)\b|Brach(e|en|land|flächen?)\b|Ödland|[Rr]uderal|Offenland|\bHeide(n|land|flächen|landschaften)?\b|Weg(rand|ränder|rändern|raine)|Böschung|[Gg]etreide|Steppe|Grasland/g,
  b: /Hecke|Gebüsch|Gestrüpp|Sträucher|Strauch|Feldgehölz|Waldr[aä]nd|Waldsa?ä?u?m|[Gg]ebüschr/g,
  d: /[Ww]ald(?!meister|rebe|kauz|maus)|[Ww]älder|\bForst|Gehölz/g,
  k: /Küste|Strand(?!ung)|\bDünen?|Salzwiese|\bWatt\b|Wattenmeer|im Meer\b|Meeresboden|Meeresstr/g,
  g: /Fels|Geröll|Schutthald|Schuttflur|Bergwiese|\bAlm(en)?\b|Hochgebirg|alpine[nr]? (Matten|Rasen|Stufe|Rasengesellschaft)|Gebirgswiese|subalpin/g,
  s: /G[aä]rten|\bG[aä]rten\b|Garten\b|\bParks?\b|Parkanlage|Siedlung|[Ss]tädt|Stadt(?!wald)|Dörfer|Gebäude|Friedh[oö]f|\bMauer(n|ritzen)?\b|Häuser/g
};
export function raumLesen(text, gruppe = '') {
  const n = Object.fromEntries(Object.keys(WORTE).map(k => [k, 0]));
  for (const s of text.replace(/\u00a0/g, ' ').split(/\n+|(?<=[a-zäöüß)\]]\.)\s+(?=[A-ZÄÖÜ„])/)) {
    if (!THEMA.test(s) || FREMD.test(s)) continue;
    // Teilsätze mit „nicht“, „meidet“ … zählen nicht mit
    for (const t of s.split(/[;:]|, (?=(?:aber|jedoch|sondern|meidet|fehlt|nicht)\b)/)) if (!NICHT.test(t)) for (const [k, r] of Object.entries(WORTE)) if (r.test(t)) { n[k]++; r.lastIndex = 0; }
  }
  if (/Libellen|Amphibien|Fische/i.test(gruppe)) n.w += 3; const max = Math.max(...Object.values(n));
  return max ? Object.entries(n).filter(([, v]) => v >= Math.max(1, max * .4)).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]).join('') : '';
}
