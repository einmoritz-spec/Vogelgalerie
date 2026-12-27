import { groesseLesen, jungLesen } from './groesse.js';
import { raumLesen } from './lebensraum.js';
import { kachel } from './kacheln.js';
import { HERZEN, herzenLesen, herzSetzen } from './herzen.js';
import { besuch } from './besuch.js';
import { auswahlPruefen, auswahlLesen, auswahlFotos, auswahlStand, gastDarf, gastStand, gastAlben, orteGrob } from './auswahl.js';
// Private Vogel-Website. Ohne Anmeldung gibt es nur die Anmeldeseite, sonst nichts.
const TAG = 86400, GUELTIG = 400 * TAG, GRENZE_GB = 9; // Vorgabe für die Upload-Grenze; kostenlos sind 10 GB im ganzen Konto, der Besitzer kann sie selbst verstellen
const OFFEN = new Set(['/anmelden.css', '/anmelden.js', '/mona.woff2', '/old-standard-tt-latin-400-normal.woff2', '/symbol-192.png', '/symbol-512.png', '/app.webmanifest', '/logo/stich-symbol.png', '/logo/stich-dunkel.webp', ...['lino', 'farbe'].flatMap(l => [`/logo/${l}-192.png`, `/logo/${l}-512.png`, `/logo/${l}.webmanifest`]), '/robots.txt']);
const enc = new TextEncoder();
class Halt extends Error { constructor(status, text) { super(text); this.status = status; } }
const json = (d, status = 200, h = {}) => new Response(typeof d === 'string' ? d : JSON.stringify(d), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...h } });
const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const zufall = n => b64(crypto.getRandomValues(new Uint8Array(n)));

export default {
  async fetch(req, env, ctx) {
    let r; try { r = await wege(req, env, ctx); } catch (e) { if (!(e instanceof Halt)) console.error(e.stack || e); r = json({ fehler: e instanceof Halt ? e.message : 'Da ist etwas schiefgegangen.' }, e.status || 500); }
    const h = new Headers(r.headers); h.set('x-robots-tag', 'noindex, nofollow, noarchive, noimageindex'); h.set('referrer-policy', 'no-referrer'); h.set('x-content-type-options', 'nosniff'); h.set('strict-transport-security', 'max-age=31536000');
    if ((h.get('content-type') || '').includes('text/html')) { h.set('cache-control', 'no-cache'); h.set('vary', 'cookie'); h.set('content-security-policy', "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; script-src 'self'; worker-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"); }
    return new Response(r.body, { status: r.status, headers: h });
  }
};

// ---------- Zugang ----------
let bereit = null, stand = null, standZeit = 0;
const tabellen = env => bereit ||= env.DB.batch([
  'CREATE TABLE IF NOT EXISTS fotos (id TEXT PRIMARY KEY, daten TEXT NOT NULL, angelegt INTEGER NOT NULL, bytes INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS arten (id TEXT PRIMARY KEY, daten TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS werte (name TEXT PRIMARY KEY, wert TEXT NOT NULL)',
  // Gelöschte Fotos: die Zeile zieht um, die Bilder bleiben bis zum endgültigen Löschen in R2 liegen. weg = Zeitpunkt des Löschens
  'CREATE TABLE IF NOT EXISTS papierkorb (id TEXT PRIMARY KEY, daten TEXT NOT NULL, angelegt INTEGER NOT NULL, bytes INTEGER NOT NULL DEFAULT 0, weg INTEGER NOT NULL)',
  // Freigabe-Links: nr wird nie neu vergeben, bis = 0 heißt ohne Ende (sonst Sekunden). Die Spalte auswahl kommt in spalten() dazu
  'CREATE TABLE IF NOT EXISTS links (nr INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, geheim TEXT NOT NULL UNIQUE, angelegt INTEGER NOT NULL, bis INTEGER NOT NULL DEFAULT 0)',
  HERZEN
].map(s => env.DB.prepare(s))).then(() => spalten(env)).catch(e => { bereit = null; throw e; });
// auswahl = was ein Link zeigt (siehe auswahl.js), NULL heißt alles
async function spalten(env) {
  if (await env.DB.prepare("SELECT 1 FROM pragma_table_info('links') WHERE name = 'auswahl'").first()) return;
  try { await env.DB.prepare('ALTER TABLE links ADD COLUMN auswahl TEXT').run(); } catch (e) { if (!/duplicate column/i.test(e.message)) throw e; }
}
async function zugang(env, frisch) {
  if (stand && !frisch && Date.now() - standZeit < 60000) return stand; await tabellen(env);
  const z = Object.fromEntries((await env.DB.prepare("SELECT name, wert FROM werte WHERE name IN ('gastcode','gast_v','besitzer','besitzer_v')").all()).results.map(r => [r.name, r.wert]));
  if (!z.gastcode) { z.gastcode = neuerCode(); await setze(env, { gastcode: z.gastcode }); }
  const links = new Map((await env.DB.prepare('SELECT nr, bis, auswahl FROM links').all()).results.map(l => [l.nr, { bis: l.bis, auswahl: auswahlLesen(l.auswahl) }]));
  const korb = new Set((await env.DB.prepare('SELECT id FROM papierkorb').all()).results.map(r => r.id));
  stand = { links, korb, gastcode: z.gastcode, gast_v: +(z.gast_v || 1), besitzer: z.besitzer || '', besitzer_v: +(z.besitzer_v || 1) }; standZeit = Date.now(); return stand;
}
const setze = async (env, o) => { await tabellen(env); await env.DB.batch(Object.entries(o).map(([n, w]) => env.DB.prepare('INSERT INTO werte (name, wert) VALUES (?1, ?2) ON CONFLICT(name) DO UPDATE SET wert = ?2').bind(n, String(w)))); };
// Ohne verwechselbare Zeichen (0/O, 1/I/L)
function neuerCode() { const Z = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s = ''; while (s.length < 8) { const b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < Z.length * 8) s += Z[b % Z.length]; } return s; }
const hm = async (env, t) => { if (!env.SCHLUESSEL) throw new Halt(503, 'Die Seite wird gerade eingerichtet.'); const k = await crypto.subtle.importKey('raw', enc.encode(env.SCHLUESSEL), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return b64(await crypto.subtle.sign('HMAC', k, enc.encode(t))); };
const gleich = async (env, a, b) => await hm(env, 'vgl|' + a) === await hm(env, 'vgl|' + b);
const linkGilt = (z, nr) => z.links.has(nr) && (!z.links.get(nr).bis || z.links.get(nr).bis > Date.now() / 1000);
// Rollen im Keks: b = Besitzer, g = Gast mit Code, l = Gast über einen Freigabe-Link (dann steht dessen Nummer an zweiter Stelle)
async function keks(env, rolle, link) { const z = await zugang(env, true), t = `${rolle}.${rolle === 'b' ? z.besitzer_v : rolle === 'l' ? link : z.gast_v}.${Math.floor(Date.now() / 1000)}`; return `__Host-vogel=${t}.${await hm(env, 'keks|' + t)}; Path=/; Max-Age=${GUELTIG}; HttpOnly; Secure; SameSite=Lax`; }
async function werIstDa(req, env) {
  const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-vogel=(([bgl])\.(\d+)\.(\d+))\.([\w-]+)/); if (!m) return null; if (await hm(env, 'keks|' + m[1]) !== m[5] || +m[4] + GUELTIG < Date.now() / 1000) return null;
  let z = await zugang(env); const alt = Date.now() / 1000 - m[4]; if (m[2] === 'l') { const nr = +m[3]; if (!z.links.has(nr)) z = await zugang(env, true); return linkGilt(z, nr) ? { rolle: 'g', link: nr, alt, auswahl: z.links.get(nr).auswahl } : null; }
  return +m[3] === (m[2] === 'b' ? z.besitzer_v : z.gast_v) ? { rolle: m[2], alt } : null;
}
async function anmelden(req, env) {
  const { success } = await env.GRENZE.limit({ key: req.headers.get('cf-connecting-ip') || 'x' }); if (!success) throw new Halt(429, 'Zu viele Versuche. Warte eine Minute.');
  const { code = '', start = '', link = '' } = await req.json(), z = await zugang(env, true); let rolle = null;
  if (link) { const l = typeof link === 'string' && await env.DB.prepare('SELECT nr FROM links WHERE geheim = ?1').bind(link).first(); if (!l || !linkGilt(z, l.nr)) throw new Halt(403, 'Dieser Link gilt nicht mehr.'); return json({ rolle: 'g' }, 200, { 'set-cookie': await keks(env, 'l', l.nr) }); }
  if (start) { if (env.START && !z.besitzer && await gleich(env, start, env.START)) rolle = 'b'; else throw new Halt(403, 'Dieser Link gilt nicht mehr.'); }
  else if (typeof code === 'string' && code) { if (await gleich(env, code.toUpperCase().replace(/[\s-]/g, ''), z.gastcode)) rolle = 'g'; else if (z.besitzer) { const [salz, h] = z.besitzer.split('|'); if (await hm(env, `pw|${salz}|${code}`) === h) rolle = 'b'; } }
  if (!rolle) throw new Halt(403, 'Der Code stimmt nicht.'); return json({ rolle }, 200, { 'set-cookie': await keks(env, rolle) });
}

// ---------- Wege ----------
async function wege(req, env, ctx) {
  const u = new URL(req.url), p = u.pathname, m = req.method;
  if (m !== 'GET' && m !== 'HEAD' && req.headers.get('origin') !== u.origin) throw new Halt(403, 'Nicht erlaubt.');
  if (p === '/api/anmelden' && m === 'POST') return anmelden(req, env); if (OFFEN.has(p)) return env.ASSETS.fetch(req);
  const wer = await werIstDa(req, env);
  if (!wer) { if (p.startsWith('/api/') || p.startsWith('/bild/')) throw new Halt(401, 'Bitte neu anmelden.'); return /text\/html/.test(req.headers.get('accept') || '') || p === '/' ? env.ASSETS.fetch(new Request(u.origin + '/anmelden', req)) : new Response('', { status: 404 }); }
  if (p.startsWith('/bild/')) return bild(req, env, p, wer); if (!p.startsWith('/api/')) return env.ASSETS.fetch(req);
  const b = wer.rolle === 'b', w = p.slice(5).split('/'), nurB = () => { if (!b) throw new Halt(403, 'Das geht nur mit deinem eigenen Zugang.'); };
  if (w[0] === 'daten' && m === 'GET') { const r = await daten(req, env, wer, ctx); if (wer.alt > 30 * TAG) r.headers.append('set-cookie', await keks(env, wer.link ? 'l' : wer.rolle, wer.link)); return r; }
  if (w[0] === 'abmelden' && m === 'POST') return json({ ok: 1 }, 200, { 'set-cookie': '__Host-vogel=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax' });
  if (w[0] === 'stand' && m === 'GET') return json(wer.auswahl ? (await ausschnitt(env, wer)).stand : b ? await wert(env, 'stand') || 'null' : (await gastFotos(env)).stand);
  if (w[0] === 'herzen' && m === 'GET') { await tabellen(env); const h = await herzenLesen(req, env, b, t => hm(env, t)); if (wer.auswahl) { const l = []; for (const id of h.mein) if (await darfSehen(env, wer, id)) l.push(id); h.mein = l; } return json(h); }
  if (w[0] === 'herz' && (m === 'PUT' || m === 'DELETE')) return herz(req, env, wer, kennung(w[1]), m === 'PUT');
  nurB();
  if (w[0] === 'herzen' && m === 'POST') { const { an } = JSON.parse(await text(req, 100)); if (typeof an !== 'boolean') throw new Halt(400, 'Ungültig.'); await setze(env, { herzen: an ? 1 : 0 }); return json({ an }); }
  if (w[0] === 'stand' && m === 'PUT') return standSichern(env, u.searchParams.get('nr'), await text(req, 900000));
  if (w[0] === 'foto' && m === 'PUT') return eintragSichern(env, 'fotos', kennung(w[1]), await text(req, 60000), 30000);
  if (w[0] === 'foto' && m === 'DELETE') { await umziehen(env, kennung(w[1]), 'fotos', 'papierkorb'); return json({ ok: 1 }); }
  if (w[0] === 'papierkorb' && m === 'POST') { await umziehen(env, kennung(w[1]), 'papierkorb', 'fotos'); return json({ ok: 1 }); }
  if (w[0] === 'papierkorb' && m === 'DELETE') { await tabellen(env); await vernichten(env, kennung(w[1])); return json({ ok: 1 }); }
  if (w[0] === 'gesichert' && m === 'POST') { const gesichert = Date.now(); await setze(env, { gesichert }); return json({ gesichert }); }
  if (w[0] === 'bild' && m === 'PUT') return ablegen(req, env, kennung(w[1]), w[2]);
  if (w[0] === 'art' && m === 'PUT') return eintragSichern(env, 'arten', kennung(w[1]), await text(req, 8000), 4000);
  if (w[0] === 'frei' && m === 'POST') return freistellen(req, env);
  if (w[0] === 'kachel' && m === 'GET') { const r = await kachel(w[1], w[2], w[3], env); if (typeof r === 'number') throw new Halt(r, 'Die Karte lädt nicht.'); return r; }
  if (w[0] === 'holen' && m === 'GET') return holen(u.searchParams.get('u'));
  if (w[0] === 'groesse' && m === 'GET') return json(await groesse(u.searchParams));
  if (w[0] === 'zugang' && m === 'GET') { const z = await zugang(env, true), s = await env.DB.prepare('SELECT COUNT(*) n FROM fotos').first(); return json({ code: z.gastcode, passwort: !!z.besitzer, bilder: s.n, gesichert: +(await wert(env, 'gesichert') || 0), ...await speicher(env) }); }
  if (w[0] === 'links' && m === 'GET') return json(await linkListe(env));
  if (w[0] === 'links' && m === 'POST') {
    const { name = '', tage = 0, auswahl } = JSON.parse(await text(req, 400000)), zeigt = auswahlPruefen(auswahl); if (typeof name !== 'string' || ![0, 1, 7, 30].includes(tage) || zeigt === undefined) throw new Halt(400, 'Ungültig.'); await tabellen(env);
    if ((await env.DB.prepare('SELECT COUNT(*) n FROM links').first()).n >= 100) throw new Halt(409, 'Zu viele Links. Beende zuerst alte.');
    const jetzt = Math.floor(Date.now() / 1000), r = await env.DB.prepare('INSERT INTO links (name, geheim, angelegt, bis, auswahl) VALUES (?1, ?2, ?3, ?4, ?5) RETURNING nr, name, geheim, bis, auswahl').bind(name.trim().slice(0, 60), zufall(16), jetzt, tage ? jetzt + tage * TAG : 0, zeigt && JSON.stringify(zeigt)).first(); stand = null; return json(linkZeile(r));
  }
  if (w[0] === 'links' && m === 'DELETE') { if (!/^\d{1,9}$/.test(w[1] || '')) throw new Halt(400, 'Ungültig.'); await tabellen(env); await env.DB.prepare('DELETE FROM links WHERE nr = ?1').bind(+w[1]).run(); stand = null; return json({ ok: 1 }); }
  if (w[0] === 'zugang' && m === 'POST') { const z = await zugang(env, true), c = neuerCode(); await setze(env, { gastcode: c, gast_v: z.gast_v + 1 }); stand = null; return json({ code: c }); }
  if (w[0] === 'grenze' && m === 'POST') { const { gb } = await req.json(); if (typeof gb !== 'number' || !(gb >= 1 && gb <= 1000)) throw new Halt(400, 'Bitte 1 bis 1.000 GB.'); await setze(env, { grenze: gb }); return json(await speicher(env)); }
  if (w[0] === 'passwort' && m === 'POST') { const { passwort = '' } = await req.json(); if (typeof passwort !== 'string' || passwort.length < 8 || passwort.length > 200) throw new Halt(400, 'Mindestens 8 Zeichen.'); const z = await zugang(env, true), salz = zufall(12); await setze(env, { besitzer: salz + '|' + await hm(env, `pw|${salz}|${passwort}`), besitzer_v: z.besitzer_v + 1 }); stand = null; return json({ ok: 1 }, 200, { 'set-cookie': await keks(env, 'b') }); }
  throw new Halt(404, 'Gibt es nicht.');
}
// Das Einzige, was Gäste speichern dürfen
async function herz(req, env, wer, id, an) {
  if (wer.rolle === 'b') throw new Halt(403, 'Herzen geben nur Gäste.');
  if (!await darfSehen(env, wer, id)) throw new Halt(404, 'Das Bild gibt es nicht mehr.');
  await tabellen(env); const r = await herzSetzen(req, env, id, an, t => hm(env, t), zufall);
  if (typeof r === 'number') throw new Halt(r, { 403: 'Herzen sind gerade ausgeschaltet.', 404: 'Das Bild gibt es nicht mehr.', 409: 'Mehr Herzen passen gerade nicht.' }[r]); return json({ ok: 1 }, 200, r ? { 'set-cookie': r } : {});
}
const linkListe = async env => { await tabellen(env); return (await env.DB.prepare('SELECT nr, name, geheim, bis, auswahl FROM links ORDER BY nr DESC').all()).results.map(linkZeile); };
const linkZeile = l => ({ ...l, auswahl: auswahlLesen(l.auswahl) });
const kennung = s => { if (!/^[a-z0-9_]{2,60}$/.test(s || '')) throw new Halt(400, 'Ungültig.'); return s; };
const text = async (req, max) => { const t = await req.text(); if (t.length > max) throw new Halt(413, 'Zu groß.'); return t; };
const wert = async (env, n) => { await tabellen(env); return (await env.DB.prepare('SELECT wert FROM werte WHERE name = ?1').bind(n).first())?.wert; };

// ---------- Sichern ohne Überschreiben ----------
// Mehrere Geräte können gleichzeitig offen sein. Angenommen wird nur, was auf dem neuesten Stand aufbaut, sonst kommt 409 mit dem jetzigen Inhalt und abgleich.js führt zusammen
const VERALTET = 'Die Seite wurde erneuert. Bitte neu laden.';
async function standSichern(env, nr, t) {
  JSON.parse(t); await tabellen(env); const n = /^\d{1,12}$/.test(nr || '') ? +nr : -1, passt = "WHERE COALESCE((SELECT CAST(wert AS INTEGER) FROM werte WHERE name = 'stand_nr'), 0) = ?2 ON CONFLICT(name) DO UPDATE SET wert = excluded.wert";
  const [r] = await env.DB.batch([env.DB.prepare(`INSERT INTO werte (name, wert) SELECT 'stand', ?1 ${passt}`).bind(t, n), env.DB.prepare(`INSERT INTO werte (name, wert) SELECT 'stand_nr', ?1 ${passt}`).bind(String(n + 1), n)]); if (r.meta.changes) { gezeigt.clear(); return json({ nr: n + 1 }); }
  if (n < 0) throw new Halt(409, VERALTET); const z = Object.fromEntries((await env.DB.prepare("SELECT name, wert FROM werte WHERE name IN ('stand','stand_nr')").all()).results.map(r => [r.name, r.wert])); return json(`{"fehler":"Ein anderes Gerät war schneller.","nr":${+(z.stand_nr || 0)},"stand":${z.stand || '{}'}}`, 409);
}
async function eintragSichern(env, tab, id, t, max) {
  const d = JSON.parse(t), alt = !d.neu, x = d.neu || d, neu = JSON.stringify(x), basis = d.basis ? JSON.stringify(d.basis) : '', foto = tab === 'fotos'; if (x.id !== id || foto && !x.art) throw new Halt(400, 'Angaben fehlen.'); if (neu.length > max) throw new Halt(413, 'Zu groß.'); await tabellen(env);
  for (let i = 0; i < 4; i++) {
    const da = await env.DB.prepare(`SELECT daten FROM ${tab} WHERE id = ?1`).bind(id).first(); let r;
    if (!da) { r = await (foto ? env.DB.prepare('INSERT INTO fotos (id, daten, angelegt) SELECT ?1, ?2, ?3 WHERE NOT EXISTS (SELECT 1 FROM papierkorb WHERE id = ?1) ON CONFLICT(id) DO NOTHING').bind(id, neu, Date.now()) : env.DB.prepare('INSERT INTO arten (id, daten) VALUES (?1, ?2) ON CONFLICT(id) DO NOTHING').bind(id, neu)).run(); if (!r.meta.changes && foto && await env.DB.prepare('SELECT 1 FROM papierkorb WHERE id = ?1').bind(id).first()) throw new Halt(409, IMKORB); }
    else {
      const jetzt = da.daten && JSON.stringify(JSON.parse(da.daten)); if (jetzt && jetzt !== neu && jetzt !== basis) { if (alt) throw new Halt(409, VERALTET); return json(`{"fehler":"Ein anderes Gerät war schneller.","jetzt":${jetzt}}`, 409); }
      r = await env.DB.prepare(`UPDATE ${tab} SET daten = ?2 WHERE id = ?1 AND daten = ?3`).bind(id, neu, da.daten).run();
    } if (r.meta.changes) { gezeigt.clear(); return json({ ok: 1 }); }
  } throw new Halt(409, 'Gerade wird viel geändert. Bitte noch einmal.');
}

// ---------- Papierkorb ----------
const KORB_TAGE = 30, IMKORB = 'Das Bild liegt im Papierkorb.';
async function umziehen(env, id, von, nach) {
  await tabellen(env); const weg = nach === 'papierkorb';
  const [r] = await env.DB.batch([env.DB.prepare(`INSERT OR REPLACE INTO ${nach} (id, daten, angelegt, bytes${weg ? ', weg' : ''}) SELECT id, daten, angelegt, bytes${weg ? ', ?2' : ''} FROM ${von} WHERE id = ?1`).bind(id, ...(weg ? [Date.now()] : [])), env.DB.prepare(`DELETE FROM ${von} WHERE id = ?1`).bind(id)]);
  stand = null; if (!r.meta.changes) throw new Halt(404, 'Das Bild gibt es nicht mehr.');
}
// Endgültig löschen, aber nur, was wirklich im Papierkorb liegt
async function vernichten(env, id) {
  if (!await env.DB.prepare('SELECT 1 FROM papierkorb WHERE id = ?1').bind(id).first()) return; const o = (await env.BILDER.list({ prefix: `b/${id}/` })).objects; if (o.length) await env.BILDER.delete(o.map(x => x.key));
  await env.DB.batch(['papierkorb WHERE id', 'herzen WHERE foto'].map(x => env.DB.prepare(`DELETE FROM ${x} = ?1`).bind(id))); stand = null;
}

// Abgebrochene Uploads hinterlassen Bilder ohne Angaben; nach einem Tag wieder weg damit
async function aufraeumen(env) {
  const l = (await env.DB.prepare("SELECT id FROM fotos WHERE daten = '' AND angelegt < ?1 LIMIT 20").bind(Date.now() - TAG * 1000).all()).results;
  for (const { id } of l) { const o = (await env.BILDER.list({ prefix: `b/${id}/` })).objects; if (o.length) await env.BILDER.delete(o.map(x => x.key)); await env.DB.prepare("DELETE FROM fotos WHERE id = ?1 AND daten = ''").bind(id).run(); }
  for (const { id } of (await env.DB.prepare('SELECT id FROM papierkorb WHERE weg < ?1 LIMIT 20').bind(Date.now() - KORB_TAGE * TAG * 1000).all()).results) await vernichten(env, id);
}
// Die Angaben liegen schon als fertiger Text vor und werden nur aneinandergehängt. Gäste bekommen sie ohne die Koordinaten der Aufnahme (wo)
const GASTDATEN = "json_remove(daten, '$.wo') daten";
// Gäste mit einem Link für eine Auswahl bekommen nur diese Fotos, deren Arten und den passenden Teil des Standes
async function daten(req, env, wer, ctx) {
  const b = wer.rolle === 'b'; if (wer.auswahl) { const a = await ausschnitt(env, wer), n = await neuesFuer(req, env, wer, new Set(a.fotos.map(f => f.id))); return json({ rolle: 'g', besuch: n.besuch, ...a }, 200, n.kopf); }
  const gast = b ? null : await gastFotos(env), n = b ? null : await neuesFuer(req, env, wer, gast.ids); await tabellen(env); const [f, a, s, k] = await env.DB.batch([env.DB.prepare(`SELECT ${b ? 'daten' : 'id, ' + GASTDATEN} FROM fotos WHERE daten != '' ORDER BY angelegt DESC, id`), env.DB.prepare('SELECT daten FROM arten'), env.DB.prepare(`SELECT name, wert FROM werte WHERE name IN (${b ? "'stand'," : ''}'stand_nr')`), ...(b ? [env.DB.prepare("SELECT daten, weg FROM papierkorb WHERE daten != '' ORDER BY weg DESC")] : [])]);
  if (b) ctx.waitUntil(aufraeumen(env).catch(e => console.error('Aufräumen', e.message)));
  const z = Object.fromEntries(s.results.map(r => [r.name, r.wert]));
  return json(`{"rolle":"${b ? 'b' : 'g'}",${b || wer.link ? '' : '"code":true,'}${b ? '' : `"besuch":${JSON.stringify(n.besuch)},"orte":${JSON.stringify(gast.orte)},`}"nr":${+(z.stand_nr || 0)},"stand":${(b ? z.stand : gast.stand) || 'null'},"arten":[${a.results.map(r => r.daten).join(',')}],"fotos":[${(b ? f.results : f.results.filter(r => gast.ids.has(r.id))).map(r => r.daten).join(',')}]${k ? `,"korb":[${k.results.map(r => `{"weg":${r.weg},"foto":${r.daten}}`).join(',')}]` : ''}}`, 200, n?.kopf);
}
// Was seit dem letzten Besuch dazukam, nur aus den Fotos, die dieser Gast sehen darf
async function neuesFuer(req, env, wer, ids) {
  const { schl, seit, keks } = await besuch(req, wer.link || 'code', t => hm(env, t)), l = seit ? (await env.DB.prepare("SELECT id FROM fotos WHERE daten != '' AND angelegt > ?1").bind(seit * 1000).all()).results.map(r => r.id).filter(i => ids.has(i)) : [];
  return { besuch: { schl, neu: l }, kopf: { 'set-cookie': keks } };
}

// ---------- Auswahl eines Links ----------
const gezeigt = new Map(); // Nummer des Links (oder 'alle') → { ids, zeit }, damit nicht jedes Bild die Datenbank fragt
async function ausschnitt(env, wer) {
  await tabellen(env); const wo = new Map(), [f, a, s] = (await env.DB.batch([`SELECT ${GASTDATEN}, json_extract(daten, '$.wo') wo FROM fotos WHERE daten != '' ORDER BY angelegt DESC, id`, 'SELECT daten FROM arten', "SELECT wert daten FROM werte WHERE name = 'stand'"].map(q => env.DB.prepare(q)))).map(r => r.results.map(x => { const d = JSON.parse(x.daten); if (x.wo) wo.set(d.id, JSON.parse(x.wo)); return d; }));
  const eigene = a, { stand, zu } = gastStand(s[0], f), weg = [...s[0]?.weg || [], ...(wer.auswahl.f ? [] : zu)], fotos = auswahlFotos(wer.auswahl, f, eigene, weg), arten = new Set(fotos.map(x => x.art)); gezeigt.set(wer.link, { ids: new Set(fotos.map(x => x.id)), zeit: Date.now() });
  return { orte: orteGrob(fotos.map(x => ({ ort: x.ort, wo: wo.get(x.id) })), s[0]), stand: auswahlStand(stand, fotos, eigene), arten: eigene.filter(x => arten.has(x.id)), fotos };
}
// Alle anderen Gäste: jedes Foto außer den ausgeblendeten (siehe gastDarf in auswahl.js). Dazu der Stand, wie sie ihn bekommen: ohne die Plakate, die sind nur für den Besitzer
async function gastFotos(env) {
  await tabellen(env); const [f, s] = (await env.DB.batch([
    "SELECT id, json_extract(daten, '$.art') art, CASE WHEN json_extract(daten, '$.t') IS NOT NULL AND json_extract(daten, '$.ok') AND NOT COALESCE(json_extract(daten, '$.ab'), 0) THEN 1 ELSE 0 END gut, json_extract(daten, '$.jung') jung, json_extract(daten, '$.ort') ort, json_extract(daten, '$.wo') wo FROM fotos WHERE daten != '' ORDER BY angelegt DESC, id",
    "SELECT wert FROM werte WHERE name = 'stand'"
  ].map(q => env.DB.prepare(q)))).map(r => r.results);
  const roh = s[0] && JSON.parse(s[0].wert), { stand, zu } = gastStand(roh, f), ids = gastDarf(f, stand, zu); if (stand) stand.alben = gastAlben(stand.alben, ids, stand.weg); gezeigt.set('alle', { ids, zeit: Date.now() }); return { ids, stand: JSON.stringify(stand), orte: orteGrob(f.filter(x => x.ort && ids.has(x.id)).map(x => ({ ort: x.ort, wo: x.wo && JSON.parse(x.wo) })), roh) };
}
// Darf diese Person dieses Foto sehen? Gilt auch für alles, was Gäste zu einem Foto abrufen oder schicken
async function darfSehen(env, wer, id) {
  if (wer.rolle === 'b') return true; if ((await zugang(env)).korb.has(id)) return false;
  const nr = wer.auswahl ? wer.link : 'alle', g = gezeigt.get(nr), alt = g ? Date.now() - g.zeit : Infinity; if (alt < 60000 && (g.ids.has(id) || alt < 3000)) return g.ids.has(id);
  if (!wer.auswahl) return (await gastFotos(env)).ids.has(id); await ausschnitt(env, wer); return gezeigt.get(nr).ids.has(id);
}

// ---------- Speicher ----------
// Abgerechnet wird der R2-Speicher des ganzen Kontos. Die übrigen Buckets (Bindungen in ANDERE) werden nur gezählt, nie verändert, höchstens einmal je Stunde
const ANDERE = ['ANDERE_LERN'];
async function speicher(env) {
  await tabellen(env); const [f, w] = await env.DB.batch([env.DB.prepare('SELECT COALESCE(SUM(bytes), 0) b FROM (SELECT bytes FROM fotos UNION ALL SELECT bytes FROM papierkorb)'), env.DB.prepare("SELECT name, wert FROM werte WHERE name IN ('grenze','andere','andere_zeit')")]), z = Object.fromEntries(w.results.map(r => [r.name, +r.wert]));
  let andere = z.andere; if (!(Date.now() - z.andere_zeit < 3600e3)) try { andere = 0; for (const n of ANDERE) for (let cursor, l; !l || l.truncated; cursor = l.cursor) { l = await env[n].list({ cursor }); for (const o of l.objects) andere += o.size; } await setze(env, { andere, andere_zeit: Date.now() }); }
  catch (e) { console.error('Speicher zählen', e.message); if (!(z.andere >= 0)) throw new Halt(503, 'Der Speicher lässt sich gerade nicht prüfen.'); andere = z.andere; }
  return { bytes: f.results[0].b, andere, max: (z.grenze || GRENZE_GB) * 1e9 };
}

// ---------- Bilder ----------
// k, m, g = klein, mittel, groß; t = Freisteller; n, b = Ausschnitt für „Echte Größe“ unverändert und als Zeichnung (tafelbild.js); o = unveränderte Kameradatei (dann ist d die große Fassung für den Bildschirm)
const NAME = /^[kgmtodnb]\d{0,6}\.(webp|jpg|png|avif)$/, ART = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', avif: 'image/avif' }, LOEST_AB = { g: 'god', o: 'og' };
// Gäste bekommen Bilder nur innerhalb der Seite, nicht als eigene Adresse im Browser. „vary“ sorgt dafür, dass auch der Zwischenspeicher das nicht umgeht.
async function bild(req, env, p, wer) {
  const b = wer.rolle === 'b', ziel = req.headers.get('sec-fetch-dest'), von = req.headers.get('sec-fetch-site'); if (!b && (ziel && ziel !== 'image' || von && von !== 'same-origin')) throw new Halt(403, 'Bilder gibt es nur auf der Seite.');
  const [, , id, n] = p.split('/'); if (!NAME.test(n || '')) throw new Halt(404, 'Gibt es nicht.'); if (n[0] === 'o' && !b) throw new Halt(403, 'Originale sieht nur der Besitzer.'); /* darin steht auch der genaue Aufnahmeort */ if (!await darfSehen(env, wer, id)) throw new Halt(404, 'Gibt es nicht.'); const o = await env.BILDER.get(`b/${kennung(id)}/${n}`, { onlyIf: req.headers }); if (!o) throw new Halt(404, 'Gibt es nicht.');
  const h = { 'cache-control': 'private, max-age=31536000, immutable', etag: o.httpEtag, 'content-type': o.httpMetadata?.contentType || 'image/jpeg', 'cross-origin-resource-policy': 'same-origin', ...(b ? {} : { vary: 'sec-fetch-dest, sec-fetch-site' }) }; return o.body ? new Response(o.body, { headers: { ...h, 'content-length': String(o.size) } }) : new Response(null, { status: 304, headers: h });
}
async function ablegen(req, env, id, n) {
  if (!NAME.test(n || '')) throw new Halt(400, 'Ungültig.'); const l = +req.headers.get('content-length'); if (!(l > 0 && l < (n[0] === 'o' ? 95e6 : 15e6))) throw new Halt(413, 'Das Bild ist zu groß.'); await tabellen(env);
  const s = await speicher(env); if (s.bytes + s.andere + l > s.max) throw new Halt(507, 'Die Upload-Grenze ist erreicht. Du kannst sie unter „Verwaltung“ ändern.');
  // Dieselbe Datei noch einmal hochgeladen: das neue große Bild ersetzt die Fassung im Papierkorb. Nachzügler wie Freisteller dürfen das nicht
  if (await env.DB.prepare('SELECT 1 FROM papierkorb WHERE id = ?1').bind(id).first()) { if (!'go'.includes(n[0])) throw new Halt(409, IMKORB); await vernichten(env, id); }
  const alt = (await env.BILDER.list({ prefix: `b/${id}/` })).objects.filter(o => (LOEST_AB[n[0]] || n[0]).includes(o.key.split('/')[2][0])); await env.BILDER.put(`b/${id}/${n}`, req.body, { httpMetadata: { contentType: ART[n.split('.').pop()] } });
  const weg = alt.filter(o => o.key !== `b/${id}/${n}`); if (weg.length) await env.BILDER.delete(weg.map(o => o.key)); const d = l - alt.reduce((a, o) => a + o.size, 0);
  await env.DB.prepare("INSERT INTO fotos (id, daten, angelegt, bytes) VALUES (?1, '', ?3, ?2) ON CONFLICT(id) DO UPDATE SET bytes = MAX(0, bytes + ?2)").bind(id, d, Date.now()).run(); return json({ ok: 1 });
}
// Vogel vom Hintergrund lösen (Cloudflare Images, bis 5.000 im Monat kostenlos)
async function freistellen(req, env) {
  if (!(+req.headers.get('content-length') < 12e6)) throw new Halt(413, 'Das Bild ist zu groß.'); if (env.FREI_TEST) return fetch(env.FREI_TEST, { method: 'POST', body: await req.arrayBuffer() });
  try { const o = (await env.IMAGES.input(req.body).transform({ segment: 'foreground' }).output({ format: 'image/webp', quality: 90 })).response(); return new Response(o.body, { headers: { 'content-type': 'image/webp', 'cache-control': 'no-store' } }); }
  catch (e) { console.error('Freistellen', e.code, e.message); throw new Halt(e.code === 9422 ? 429 : 502, e.code === 9422 ? 'Für diesen Monat ist das kostenlose Freistellen aufgebraucht.' : 'Freistellen hat nicht geklappt.'); }
}
// Eigene Bilder von der bisherigen Pixieset-Seite übernehmen
async function holen(x) {
  let z; try { z = new URL(x); } catch { throw new Halt(400, 'Adresse fehlt.'); } if (z.protocol !== 'https:' || !/^(images[a-z0-9-]*\.pixieset\.com|[a-z0-9-]+\.mypixieset\.com|[a-z0-9-]+\.pixieset\.com)$/.test(z.hostname)) throw new Halt(400, 'Das geht nur mit Pixieset-Adressen.');
  const r = await fetch(z, { headers: { 'user-agent': 'Mozilla/5.0' }, redirect: 'manual' }); if (!r.ok) throw new Halt(502, 'Pixieset antwortet nicht (' + r.status + ').'); const t = r.headers.get('content-type') || ''; if (!/^(image\/(jpeg|png|webp)|text\/html)/.test(t)) throw new Halt(502, 'Kein Bild.'); return new Response(r.body, { headers: { 'content-type': t.startsWith('text') ? 'text/plain; charset=utf-8' : t, 'cache-control': 'no-store' } });
}

// Größe und Lebensraum einer Art nachschlagen, für die nichts hinterlegt ist: Artikel der deutschen Wikipedia, erst unter dem lateinischen, dann unter dem deutschen Namen
async function groesse(q) {
  const lat = (q.get('lat') || '').slice(0, 80), name = (q.get('name') || '').slice(0, 80), k = q.get('k') || '';
  for (const t of [lat, name].filter(x => x.length > 2)) {
    const r = await fetch('https://de.wikipedia.org/w/api.php?' + new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', prop: 'extracts|pageprops', explaintext: '1', exsectionformat: 'plain', redirects: '1', titles: t }), { headers: { 'user-agent': 'Natur-Fotogalerie/1.0 (privat; https://natur.einmoritz.workers.dev)' }, cf: { cacheTtl: 86400, cacheEverything: true } });
    if (!r.ok) throw new Halt(502, 'Wikipedia antwortet nicht.'); const s = (await r.json()).query?.pages?.[0]; if (!s?.extract || s.pageprops?.disambiguation !== undefined) continue;
    if (lat && !s.extract.includes(lat.split(' ')[0])) continue; const x = s.extract.slice(0, 30000); if (q.get('jung')) { const j = jungLesen(x, k); if (j || t === lat) return { ...j, seite: s.title }; continue; } const gr = q.get('gruppe') || '', g = groesseLesen(x, k, gr), raum = raumLesen(x, gr); if (g || t === lat || raum) return { ...g, raum, seite: s.title };
  }
  return {};
}
