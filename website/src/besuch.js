// Wann ein Gast zuletzt da war, für „Neu seit deinem letzten Besuch“. Steht nur im eigenen Keks des Geräts, nicht in der Datenbank.
// Die Seite merkt sich genauer, welche Bilder sie schon gezeigt hat (public/neues.js). Safari löscht das aber nach sieben Tagen ohne Besuch, dann zählt dieser Zeitpunkt.
export const PAUSE = 4 * 3600; // so lange weg (Sekunden), dann beginnt ein neuer Besuch
const DAUER = 400 * 86400;
// zugang = Code oder Nummer des Links: Wer den Zugang wechselt, fängt neu an, sonst gälte alles Übrige als neu
export async function besuch(req, zugang, hm) {
  const schl = (await hm('besuch|' + zugang)).slice(0, 10), m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-besuch=([\w-]{10})\.(\d{1,11})\.(\d{1,11})(?:;|$)/), jetzt = Math.floor(Date.now() / 1000);
  let seit = 0; if (m && m[1] === schl) seit = jetzt - +m[3] > PAUSE ? +m[3] : +m[2]; // seit = 0: noch nie da gewesen
  return { schl, seit, keks: `__Host-besuch=${schl}.${seit}.${jetzt}; Path=/; Max-Age=${DAUER}; HttpOnly; Secure; SameSite=Lax` };
}
