// Geschichte zum Bild: ein freier Text je Foto (Feld „geschichte“ im Foto), zu lesen in der Großansicht.
// Lesen können sie alle, schreiben nur der Besitzer (Fenster „Angaben“).
const GESCHICHTE_MAX = 4000;
// Unter dem Namen stehen zwei Zeilen, „Mehr“ klappt den Rest auf
function geschichteZeigen(f) {
  const T = $('text'); T.classList.remove('gauf'); [...$('band').children].forEach((g, i) => g.classList.toggle('mitg', !!liste[i]?.geschichte)); if (!f.geschichte) return;
  const d = neu('div', 'gesch'), p = neu('p', '', f.geschichte), fuss = neu('div', 'gfuss'), mehr = neu('button', '', 'Mehr'); mehr.type = 'button'; mehr.setAttribute('aria-expanded', false);
  mehr.onclick = () => { const an = T.classList.toggle('gauf'); mehr.textContent = an ? 'Weniger' : 'Mehr'; mehr.setAttribute('aria-expanded', an); p.scrollTop = 0; if (an) p.tabIndex = 0; else p.removeAttribute('tabindex'); };
  fuss.append(mehr); d.append(p, fuss); T.append(d); mehr.hidden = p.scrollHeight <= p.clientHeight + 1;
}
// Feld im Fenster „Angaben“
function geschichteFeld(f, setz) {
  const l = neu('label', 'fe'), t = neu('textarea'); t.rows = 3; t.maxLength = GESCHICHTE_MAX; t.value = f.geschichte || ''; t.oninput = () => setz(t.value.trim()); l.append(neu('span', '', 'Geschichte'), t); return l;
}
