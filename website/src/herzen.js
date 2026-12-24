// Herzen von Gästen: das Einzige, was Gäste speichern dürfen, und nur, solange der Besitzer es eingeschaltet hat.
// Wer ein Herz gibt, steht nur als zufällige Kennung in einem eigenen Keks. So zählt jedes Gerät einmal je Foto, Namen werden nicht gespeichert.
export const HERZEN = 'CREATE TABLE IF NOT EXISTS herzen (foto TEXT NOT NULL, wer TEXT NOT NULL, zeit INTEGER NOT NULL, PRIMARY KEY (foto, wer)) WITHOUT ROWID';
const MAX = 20000, DAUER = 400 * 86400; // Obergrenze, damit niemand die Datenbank vollschreibt
export const herzenAn = async env => (await env.DB.prepare("SELECT wert FROM werte WHERE name = 'herzen'").first())?.wert === '1';
// Kennung aus dem Keks, nur wenn die Unterschrift stimmt
async function kennungVon(req, hm) { const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-herz=([\w-]{16,40})\.([\w-]+)/); return m && await hm('herz|' + m[1]) === m[2] ? m[1] : null; }
// Der Besitzer sieht die Anzahl je Foto, ein Gast nur seine eigenen Herzen
export async function herzenLesen(req, env, b, hm) {
  const an = await herzenAn(env); if (b) return { an, zahl: Object.fromEntries((await env.DB.prepare('SELECT foto, COUNT(*) n FROM herzen GROUP BY foto').all()).results.map(r => [r.foto, r.n])) };
  const wer = an && await kennungVon(req, hm); return { an, mein: wer ? (await env.DB.prepare('SELECT foto FROM herzen WHERE wer = ?1').bind(wer).all()).results.map(r => r.foto) : [] };
}
// Liefert den Keks zum Mitschicken oder eine Zahl als Fehler: 403 = ausgeschaltet, 404 = Foto gibt es nicht, 409 = Obergrenze
export async function herzSetzen(req, env, foto, an, hm, zufall) {
  if (!await herzenAn(env)) return 403; const wer = await kennungVon(req, hm) || (an ? zufall(16) : null);
  if (!an) { if (wer) await env.DB.prepare('DELETE FROM herzen WHERE foto = ?1 AND wer = ?2').bind(foto, wer).run(); }
  else {
    if (!await env.DB.prepare("SELECT 1 FROM fotos WHERE id = ?1 AND daten != ''").bind(foto).first()) return 404;
    if ((await env.DB.prepare('SELECT COUNT(*) n FROM herzen').first()).n >= MAX) return 409;
    await env.DB.prepare('INSERT OR IGNORE INTO herzen (foto, wer, zeit) VALUES (?1, ?2, ?3)').bind(foto, wer, Date.now()).run();
  }
  return wer ? `__Host-herz=${wer}.${await hm('herz|' + wer)}; Path=/; Max-Age=${DAUER}; HttpOnly; Secure; SameSite=Lax` : '';
}
