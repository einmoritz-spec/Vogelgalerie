// Schriftsatz für die Plakate: Breiten und Unterschneidung kommen aus der Schriftdatei selbst.
// Vorschau und PDF setzen damit jeden Buchstaben an dieselbe Stelle.
const Satz = {
  F: null, warten: null, zeilen: new Map(),
  laden() { return this.warten ||= (async () => { const d = await (await fetch('schrift/schriften.json')).json(); for (const f of Object.values(d)) { f.nr = new Map([...f.z].map((c, i) => [c, i])); f.paar = new Map(); for (const a in f.k) for (const v in f.k[a]) for (const b of f.k[a][v]) f.paar.set(a + b, +v); } await Promise.all(Object.keys(d).map(k => document.fonts.load(`20px "Blatt ${k}"`))); this.F = d; })().catch(e => { this.warten = null; throw e; }); },
  // Zeichen, die der Schrift fehlen, werden zum Grundbuchstaben (ř wird r), alles andere fällt weg
  sauber(t, f) { return [...String(t).normalize('NFC')].flatMap(c => f.nr.has(c) ? [c] : [...c.normalize('NFD')].filter(x => f.nr.has(x)).slice(0, 1)); },
  // Lage jedes Buchstabens in Geviert (1 = Schriftgröße)
  setzen(t, art, sperr = 0) {
    const schl = art + sperr + '|' + t; let z = this.zeilen.get(schl); if (z) return z; const f = this.F[art], l = this.sauber(t, f), x = []; let p = 0;
    l.forEach((c, i) => { if (i) p += (f.paar.get(l[i - 1] + c) || 0) / 1000 + sperr; x.push(p); p += f.w[f.nr.get(c)] / 1000; }); z = { l, x, b: p }; if (this.zeilen.size > 4000) this.zeilen.clear(); this.zeilen.set(schl, z); return z;
  },
  breite(t, art, s, sperr = 0) { return this.setzen(t, art, sperr).b * s; },
  // Grundlinie einer Zeile, die bei „oben“ beginnt und L Schriftgrößen hoch ist
  grund(oben, art, s, L = 1) { const f = this.F[art]; return oben + s * (L / 2 + (f.auf - f.ab) / 2000); }
};
