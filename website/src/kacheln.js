// Kartenkacheln für die genaue Karte des Besitzers. Kostenlos und ohne Schlüssel von OpenFreeMap (Daten: OpenStreetMap).
// Der Browser fragt nur diese Seite; nach außen geht allein die Kachelnummer, ohne Cookie, Adresse oder Kennung.
const QUELLE = 'https://tiles.openfreemap.org/'; let vorlage = null, bis = 0;
export async function kachel(z, x, y, env) {
  if (![z, x, y].every(v => /^\d{1,5}$/.test(v || '')) || +z > 14 || +x >= 2 ** z || +y >= 2 ** z) return 400; const basis = env.KARTE_TEST || QUELLE;
  // Die Adresse der Kacheln wechselt mit jedem neuen Datenstand und steht in planet
  if (!vorlage || Date.now() > bis) { const r = await fetch(basis + 'planet', { signal: AbortSignal.timeout(8000) }); if (!r.ok) return 502; const t = (await r.json()).tiles?.[0]; if (typeof t !== 'string' || !t.startsWith(basis)) return 502; vorlage = t; bis = Date.now() + 6 * 3600e3; }
  const r = await fetch(vorlage.replace('{z}', +z).replace('{x}', +x).replace('{y}', +y), { signal: AbortSignal.timeout(12000), cf: { cacheEverything: true, cacheTtl: 604800 } }); if (r.status === 404 || r.status === 204) return new Response(null, { status: 200, headers: { 'cache-control': 'private, max-age=86400' } }); if (!r.ok) { vorlage = null; return 502; }
  return new Response(r.body, { headers: { 'content-type': 'application/x-protobuf', 'cache-control': 'private, max-age=2592000' } });
}
