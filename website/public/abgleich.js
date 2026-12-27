// Abgleich zwischen Geräten: Ist die Seite am PC und am Handy offen, werden beide Änderungen zusammengeführt statt überschrieben.
// Verglichen wird immer dreifach: gemeinsamer Ausgangspunkt (b), dieses Gerät (m), anderes Gerät (t). Gefragt wird nur, wenn beide dasselbe geändert haben.
const Abgleich = (() => {
  const reich = x => !!x && typeof x === 'object' && !Array.isArray(x), hat = (o, k) => Object.hasOwn(o, k);
  function gleich(a, b) {
    if (a === b) return true; if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => gleich(x, b[i]));
    if (!reich(a) || !reich(b)) return false; const k = Object.keys(a).filter(k => a[k] !== undefined), l = Object.keys(b).filter(k => b[k] !== undefined); return k.length === l.length && k.every(x => hat(b, x) && gleich(a[x], b[x]));
  }
  // Was von b nach m verschoben wurde: alles, was nicht in der längsten unverändert geordneten Folge steht
  function bewegt(b, m) {
    const da = new Set(m), wo = new Map(b.filter(x => da.has(x)).map((x, i) => [x, i])), l = m.filter(x => wo.has(x)), ende = [], vor = [];
    l.forEach((x, i) => { const p = wo.get(x); let a = 0, z = ende.length; while (a < z) { const k = a + z >> 1; if (wo.get(l[ende[k]]) < p) a = k + 1; else z = k; } vor[i] = a ? ende[a - 1] : -1; ende[a] = i; });
    const fest = new Set(); for (let i = ende.at(-1) ?? -1; i >= 0; i = vor[i]) fest.add(l[i]); return new Set(l.filter(x => !fest.has(x)));
  }
  // x kommt in l neben denselben Nachbarn, den es in m hat. Nachbarn, die selbst umgezogen sind (los), taugen nicht als Anhalt
  function einsetzen(l, m, x, los = new Set()) {
    const i = l.indexOf(x), p = m.indexOf(x); if (i >= 0) l.splice(i, 1);
    for (let d = 1; d < m.length; d++) for (const j of [p - d, p + d]) if (j >= 0 && j < m.length && !los.has(m[j])) { const v = l.indexOf(m[j]); if (v >= 0) return l.splice(j < p ? v + 1 : v, 0, x); }
    l.unshift(x);
  }

  const NAMEN = { reihe: 'Anordnung', groesse: 'Bildgröße', schnitt: 'Ausschnitt', tafel: 'Größenvergleich', buehne: 'Bühne', start: 'Startseite', logo: 'Logo', kat: 'Kategorien', alben: 'Alben', plakate: 'Plakate', gast: 'Gästeansicht', orte: 'Karte' }, STILL = new Set(['v', 'zeit', 'saat', 'von']);
  // Diese Einträge gelten nur als Ganzes, halb und halb ergäben sie keinen Sinn
  const GANZ = /^(?:gast\.sicht\.)?(groesse|schnitt)\.|^tafel\.fest\./, inhaltVon = p => { if (!p) return p; const { mini, zeit, ...r } = p; return r; };
  // vor = wessen Fassung bei Streit gilt: 'ich', 'andere' oder 'zurueck' (fürs Rückgängigmachen: meine Schritte, aber der Rest vom anderen bleibt)
  function drei(b, m, t, vor = 'ich') {
    const streit = new Set(), ich = vor !== 'andere';
    const blatt = (b, m, t, name, g = gleich) => g(m, t) || g(b, t) ? m : g(b, m) ? t : (name && streit.add(name), ich ? m : t);
    // alle: es fällt nie etwas heraus (Reihenfolge der Fotos, aufgeräumt wird beim Laden)
    const liste = (b = [], m = [], t = [], name, alle) => {
      const M = bewegt(b, m), T = bewegt(b, t), aus = [...t], inB = new Set(b), inM = new Set(m), inT = new Set(t), beide = m.filter(x => inT.has(x)), anders = !gleich(beide, t.filter(x => inM.has(x))); let quelle = null;
      if (anders && name && vor !== 'zurueck' && [...M].some(x => T.has(x))) { streit.add(name); if (!ich) M.clear(); else quelle = new Set(beide); }
      if (quelle) { const l = beide.values(); aus.forEach((x, i) => { if (quelle.has(x)) aus[i] = l.next().value; }); } else { const los = new Set([...M, ...T]); for (const x of m) if (M.has(x) && inT.has(x)) { einsetzen(aus, m, x, los); if (!T.has(x)) los.delete(x); } }
      for (const x of m) if (!inT.has(x) && (alle || !inB.has(x))) einsetzen(aus, m, x); return alle ? aus : aus.filter(x => inM.has(x) || !inB.has(x));
    };
    const menge = (b = [], m = [], t = []) => [...new Set([...t.filter(x => m.includes(x) || !b.includes(x)), ...m.filter(x => t.includes(x) || !b.includes(x))])];
    const nachId = (b = [], m = [], t = [], name, tief) => {
      const I = l => new Map(l.map(x => [x.id, x])), B = I(b), M = I(m), T = I(t), da = new Map();
      for (const id of new Set([...M.keys(), ...T.keys()])) { const x = B.get(id), y = M.get(id), z = T.get(id), r = tief && y && z ? objekt(x, y, z, name, name) : blatt(x, y, z, name, tief ? gleich : (p, q) => gleich(inhaltVon(p), inhaltVon(q))); if (r) da.set(id, r); }
      const k = l => l.map(x => x.id), l = liste(k(b), k(m), k(t)); for (const id of da.keys()) if (!l.includes(id)) l.push(id); return l.filter(id => da.has(id)).map(id => da.get(id));
    };
    const objekt = (b, m, t, name, pfad) => {
      b = reich(b) ? b : {}; const aus = {};
      for (const k of new Set([...Object.keys(t), ...Object.keys(m)])) {
        const p = (pfad ? pfad + '.' + k : k).replace(/^gast\.sicht\.(?=reihe$|weg$|saat$)/, ''), n = STILL.has(p) ? '' : name || NAMEN[k] || 'Ansicht', x = b[k], y = m[k], z = t[k]; let r;
        if (p === 'von') r = Object.fromEntries([...new Set([...Object.keys(y || {}), ...Object.keys(z || {})])].map(g => [g, Math.max(y?.[g] || 0, z?.[g] || 0)])); else if (p === 'reihe') r = liste(x, y, z, n, true); else if (p === 'tafel.vorn') r = liste(x, y, z); else if (p === 'weg' || p === 'Alben.fotos') r = menge(x, y, z); else if (['kat', 'plakate', 'alben'].includes(p)) r = nachId(x, y, z, n, p !== 'plakate');
        else r = !GANZ.test(p) && reich(y) && reich(z) ? objekt(x, y, z, n, p) : blatt(x, y, z, n);
        if (r !== undefined) aus[k] = r;
      } return aus;
    };
    return { wert: objekt(b, m, t, '', ''), streit: [...streit] };
  }

  // Fotos und Arten: Felder, die zusammengehören, kommen immer vom selben Gerät
  const BILD = ['w', 'h', 'g', 'd', 'm', 'k', 'rev', 'farbe', 'datei'], MESSUNG = ['t', 'fv', 'tafel', 'bx', 'um', 'mess', 'vor', 'ok', 'achse', 'ab', 'leer'];
  const GRUPPEN = { foto: { Bild: BILD, Messung: MESSUNG, Datum: ['jahr', 'monat', 'tag'], Art: ['art'], Alter: ['jung'], Ort: ['ort'] }, art: { Größe: ['laenge', 'mass', 'nurbis', 'quelle', 'seite', 'vonhand', 'gesucht'], 'Größe der Jungtiere': ['jlaenge', 'jquelle', 'jseite', 'jvonhand', 'jgesucht'], Name: ['name'], 'Lateinischer Name': ['lat'], Gruppe: ['k', 'gruppe'] } };
  function dreiFelder(sorte, b, m, t, vor = 'ich') {
    const teil = (o, l) => Object.fromEntries(l.filter(k => o[k] !== undefined).map(k => [k, o[k]])), g = { ...GRUPPEN[sorte] }, streit = [], aus = {};
    // Neue Bilddatei: die Messung gilt nur für genau dieses Bild
    if (sorte === 'foto' && !(gleich(teil(b, BILD), teil(m, BILD)) && gleich(teil(b, BILD), teil(t, BILD)))) { g.Bild = [...BILD, ...MESSUNG]; delete g.Messung; }
    const drin = new Set(Object.values(g).flat()); for (const k of new Set([...Object.keys(b), ...Object.keys(m), ...Object.keys(t)])) if (!drin.has(k)) g[k === 'geschichte' ? 'Geschichte' : k] = [k];
    for (const [name, l] of Object.entries(g)) {
      const x = teil(b, l), y = teil(m, l), z = teil(t, l); let r; if (gleich(y, z) || gleich(x, z)) r = y; else if (gleich(x, y)) r = z;
      else if (name === 'tf') r = z; // rechnet jedes Gerät gleich, siehe tafelbild.js
      else if (name === 'Messung' && !(y.ok && z.ok)) r = z.ok ? z : y; // von selbst Freigestelltes ist keine Frage wert
      else { streit.push(name in GRUPPEN[sorte] || name === 'Geschichte' ? name : 'Angaben'); r = vor === 'ich' ? y : z; } Object.assign(aus, r);
    } return { wert: aus, streit: [...new Set(streit)] };
  }

  // Überträgt q nach z, ohne z oder seine Teile auszutauschen: offene Felder halten Verweise darauf
  function einpflegen(z, q) {
    if (Array.isArray(z)) { const alt = new Map(z.filter(x => x?.id).map(x => [x.id, x])); z.splice(0, z.length, ...q.map(x => x?.id && alt.has(x.id) ? einpflegen(alt.get(x.id), x) : x)); return z; }
    for (const k of Object.keys(z)) if (!hat(q, k)) delete z[k];
    for (const k in q) { if (reich(z[k]) && reich(q[k]) || Array.isArray(z[k]) && Array.isArray(q[k])) einpflegen(z[k], q[k]); else z[k] = q[k]; } return z;
  }

  // Nichts unter dem Finger wegziehen: warten, bis losgelassen ist
  let gedrueckt = false; for (const [e, an] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false], ['dragend', false]]) addEventListener(e, () => { gedrueckt = an; }, true); addEventListener('blur', () => { gedrueckt = false; });
  // Sichern beide im selben Moment, würfelt jedes eine kurze Pause, sonst kämen sie sich immer wieder zuvor
  const pause = n => new Promise(r => setTimeout(r, Math.random() * Math.min(1500, 60 * 2 ** n)));
  const losgelassen = async () => { while (gedrueckt) await new Promise(r => setTimeout(r, 60)); };
  // Eine Frage nach der anderen, auch wenn gerade ein Fenster offen ist
  let reihe = Promise.resolve(); const aufzaehlen = l => l.length < 2 ? l[0] : l.slice(0, -1).join(', ') + ' und ' + l.at(-1);
  const fragen = (streit, wessen = '') => reihe = reihe.then(() => new Promise(ja => {
    const d = neu('dialog'), fertig = w => { d.remove(); ja(w); }; d.id = 'zwist'; d.tabIndex = -1; d.setAttribute('autofocus', ''); d.append(neu('h2', '', 'Auf zwei Geräten geändert'), neu('p', 'zwas', (wessen ? wessen + ': ' : '') + aufzaehlen(streit)), neu('p', '', 'Welche Fassung soll bleiben? Alles andere wird zusammengeführt.'), knopfreihe(['Vom anderen Gerät', () => fertig('andere')], ['Von diesem Gerät', () => fertig('ich'), 'ja']));
    d.addEventListener('cancel', e => e.preventDefault()); d.addEventListener('close', () => d.isConnected && d.showModal()); d.addEventListener('keydown', e => e.stopPropagation()); document.body.append(d); d.showModal(); d.focus({ preventScroll: true });
  }));
  return { drei, dreiFelder, gleich, einpflegen, einsetzen, pause, losgelassen, fragen };
})();

// ---------- Fotos und Arten sichern ----------
// Text jedes Eintrags, wie er zuletzt vom Server kam. Er geht beim Sichern mit, so merkt der Server, ob inzwischen ein anderes Gerät dran war
const Bekannt = { foto: new Map(), art: new Map(), laeuft: 0, merken(d) { for (const f of [...d.fotos, ...(d.korb || []).map(k => k.foto)]) this.foto.set(f.id, JSON.stringify(f)); for (const a of d.arten) this.art.set(a.id, JSON.stringify(a)); } };
async function abgeglichenSichern(sorte, d) {
  const B = Bekannt[sorte]; Bekannt.laeuft++;
  try {
    for (let n = 0; ; n++) {
      const text = JSON.stringify(d), basis = B.get(d.id); try { await jpost(`${sorte}/${d.id}`, { neu: d, basis: basis ? JSON.parse(basis) : null }, 'PUT'); B.set(d.id, text); return d; }
      catch (e) { const t = e.daten?.jetzt; if (!t || n > 20) throw e; const b = basis ? JSON.parse(basis) : {}; let r = Abgleich.dreiFelder(sorte, b, d, t); if (r.streit.length) r = Abgleich.dreiFelder(sorte, b, d, t, await Abgleich.fragen(r.streit, sorte === 'art' ? d.name : ALLEID[t.art]?.name)); d = r.wert; B.set(d.id, JSON.stringify(t));
        if (sorte === 'foto' && !ALLEID[d.art]) { laden.arten = (await api('daten')).arten; datenSetzen({ arten: laden.arten, alle: laden.alle }); } } // Art, die es hier noch nicht gab
    }
  } finally { Bekannt.laeuft--; }
}

// ---------- Stand sichern ----------
// Speicher.nr = Nummer des Standes, auf dem dieses Gerät aufbaut, basis = sein Inhalt. Der Server nimmt nur Änderungen am neuesten Stand an
const OFFEN = 'natur-offen-';
Object.assign(Speicher, {
  nr: 0, lauf: 0, basis: '', ich: Math.random().toString(36).slice(2, 10), gesendet: new Map(), fremd: null, fehl: false, geladen: false,
  offen() { return !!(this.uhr || this.laeuft || this.fehl); },
  // Fotos, die das andere Gerät gerade hochgeladen hat und die hier noch fehlen, behalten ihren Platz
  jetzt() { const s = kopie(Echt), r = this.fremd; if (r) { for (const [z, q] of [[s, r], [s.gast.sicht, r.gast?.sicht]]) if (z && q) { for (const i of q.reihe) if (!kennt(i) && !z.reihe.includes(i)) Abgleich.einsetzen(z.reihe, q.reihe, i); for (const i of q.weg) if (!kennt(i) && !z.weg.includes(i)) z.weg.push(i); } for (const c of r.kat) { const z = s.kat.find(x => x.id === c.id); if (z) for (const i in c.f) if (!kennt(i)) z.f[i] = c.f[i]; } } return s; },
  text() { const lauf = this.lauf = Math.max(Date.now(), this.lauf + 1), s = this.jetzt(); s.von = Object.fromEntries(Object.entries({ ...s.von, [this.ich]: lauf }).sort((a, b) => b[1] - a[1]).slice(0, 8)); Echt.von = s.von; const t = JSON.stringify(s); this.gesendet.set(lauf, t); for (const k of this.gesendet.keys()) if (this.gesendet.size > 8) this.gesendet.delete(k); return t; },
  // Neuen Inhalt an Ort und Stelle einsetzen. Rückgängig nimmt danach nur eigene Schritte zurück, nicht die des anderen Geräts
  uebernehmen(neuer, still) {
    const alt = kopie(Echt), n = kopie(neuer), ohne = ({ zeit, von, ...r }) => r; n.reihe = n.reihe.filter(kennt); n.weg = n.weg.filter(kennt); if (n.gast.sicht) sichtDazu(n.gast, n.gast.sicht, kennt); for (const c of n.kat) for (const i in c.f) if (!kennt(i)) delete c.f[i]; const anders = !Abgleich.gleich(ohne(alt), ohne(n)); Abgleich.einpflegen(Echt, n); if (!anders) return false;
    const teil = s => { const q = Gast.an ? { ...s, ...s.gast.sicht } : s; return Object.fromEntries(TEIL_S.map(k => [k, q[k]])); }; Verlauf.forEach((t, i) => { Verlauf[i] = JSON.stringify(Abgleich.drei(teil(alt), JSON.parse(t), teil(kopie(Echt)), 'zurueck').wert); });
    const plakat = (s, id) => { const { mini, zeit, ...r } = s.plakate.find(p => p.id === id) || {}; return r; }; for (let i = PVerlauf.length; i--;) { const id = JSON.parse(PVerlauf[i]).id; if (!Abgleich.gleich(plakat(alt, id), plakat(S, id))) PVerlauf.splice(i, 1); }
    if (!still) { this.zeichnen(); melden('Änderungen vom anderen Gerät übernommen.'); } return true;
  },
  // Wer gerade tippt, verliert den Cursor nicht, und in der Großansicht springt nichts
  zeichnen() { if (!$('schau').hidden) { setTimeout(() => this.zeichnen(), 500); return; } const e = document.activeElement; if (e?.matches?.('input:not([type=range]),textarea') && e.closest('#feld,#fenster,#pleiste')) return e.addEventListener('focusout', () => setTimeout(() => this.zeichnen(), 80), { once: true }); neuzeichnen(true); katMalen?.(); },
  async zusammen(b, andere, meins) {
    let r = Abgleich.drei(b, meins(), andere), wer = 'ich'; if (r.streit.length) wer = await Abgleich.fragen(r.streit); await Abgleich.losgelassen(); r = Abgleich.drei(b, meins(), andere, wer); this.uebernehmen(r.wert);
  },
  async senden() {
    clearTimeout(this.uhr); this.uhr = 0; if (this.laeuft) { this.nochmal = true; return; } this.laeuft = true; this.nochmal = false;
    try {
      for (let n = 0; ; n++) {
        const t = this.text(); try { this.nr = (await api('stand?nr=' + this.nr, { method: 'PUT', body: t })).nr; this.basis = t; break; }
        catch (e) {
          if (!e.daten?.stand || n > 20) throw e; if (n) await Abgleich.pause(n); const roh = e.daten.stand, andere = ergaenzt(roh, true), bis = roh.von?.[this.ich], alt = JSON.parse(this.basis), meiner = bis !== alt.von?.[this.ich] && this.gesendet.get(bis); // kam eine Sendung an, deren Antwort verloren ging, ist sie der gemeinsame Ausgangspunkt
          if ([...roh.reihe || [], ...roh.weg || []].some(i => !kennt(i))) { this.fremd = kopie(andere); await this.fotosHolen(); }
          await this.zusammen(meiner ? JSON.parse(meiner) : alt, andere, () => this.jetzt()); this.basis = JSON.stringify(andere); this.nr = e.daten.nr; clearTimeout(this.uhr); this.uhr = 0; this.nochmal = false;
        }
      } this.fehl = false; if (!this.nochmal) this.ausparken();
    } catch (e) { if (!e.status) console.error(e); this.fehl = true; this.parken(); melden(e.message); }
    this.laeuft = false; if (this.nochmal) { this.nochmal = false; this.senden(); }
  },
  // Das andere Gerät hat Fotos hochgeladen oder gelöscht
  async fotosHolen() { if (laufend || Bekannt.laeuft || Mess || $('fenster')) return; try { const d = await api('daten'); if (laufend || Bekannt.laeuft || Mess || $('fenster')) return; Bekannt.merken(d); laden.arten = d.arten; KORB = d.korb || []; for (const a of d.arten) gesichert.add(a.id); datenSetzen({ fotos: d.fotos, arten: d.arten, alle: laden.alle }); this.fremd = null; } catch { } },
  // Noch nicht Gesendetes bleibt auf dem Gerät liegen, falls die Seite vorher zugeht oder das Netz fehlt
  parken() { try { const t = this.text(); localStorage.setItem(OFFEN + this.ich, JSON.stringify({ lauf: Echt.von[this.ich], basis: this.basis, stand: t })); return t; } catch { return null; } },
  ausparken() { try { localStorage.removeItem(OFFEN + this.ich); } catch { } },
  async nachreichen() {
    let l = []; try { l = Object.keys(localStorage).filter(k => k.startsWith(OFFEN) && k !== OFFEN + this.ich); } catch { }
    for (const k of l) { let o = null; try { o = JSON.parse(localStorage.getItem(k)); } catch { } if (o && Date.now() - o.lauf < 30 * 864e5 && !((Echt.von?.[k.slice(OFFEN.length)] || 0) >= o.lauf)) { const m = JSON.parse(o.stand); await this.zusammen(JSON.parse(o.basis), kopie(Echt), () => m); this.parken(); await this.senden(); } localStorage.removeItem(k); }
  }
});
function abgleichStarten() {
  if (!besitzer()) return; Speicher.nachreichen();
  const weg = () => { if (!Speicher.offen()) return; const t = Speicher.parken() || JSON.stringify(Speicher.jetzt()); if (!Speicher.laeuft) fetch('/api/stand?nr=' + Speicher.nr, { method: 'PUT', body: t, keepalive: new Blob([t]).size < 60000 }).catch(() => { }); };
  addEventListener('pagehide', weg); document.addEventListener('visibilitychange', () => { if (document.hidden && Speicher.offen()) { Speicher.parken(); if (Speicher.uhr) Speicher.senden(); } }); addEventListener('online', () => { if (Speicher.fehl) Speicher.senden(); });
}
