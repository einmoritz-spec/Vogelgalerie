const form = document.getElementById('form'), feld = document.getElementById('code'), text = document.getElementById('text'), knopf = form.querySelector('button');
async function rein(d) { knopf.disabled = true; text.textContent = ''; try { const r = await fetch('/api/anmelden', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) }); if (r.ok) { location.replace(d.start ? '/#passwort' : '/'); if (d.start || location.pathname === '/') location.reload(); return; } text.textContent = (await r.json().catch(() => ({}))).fehler || 'Das hat nicht geklappt.'; } catch { text.textContent = 'Keine Verbindung.'; } knopf.disabled = false; document.body.classList.remove('warte'); feld.select(); }
form.onsubmit = e => { e.preventDefault(); rein({ code: feld.value }); };
// Einladungslink: Der Code steht hinter dem # und landet so in keinem Protokoll
function ausLink() { const h = location.hash.match(/^#(code|start|link)=([\w-]+)$/); if (h) { document.body.classList.add('warte'); history.replaceState(null, '', location.pathname); rein({ [h[1]]: h[2] }); } }
ausLink(); addEventListener('hashchange', ausLink);
