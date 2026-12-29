# Moritz' Foto-Website „natur“

Private Galerie für seine Tier- und Pflanzenfotos, Ersatz für Pixieset. Adresse: https://natur.einmoritz.workers.dev, nur mit Zugang (Besitzer oder Familienlink).
Antworten auf Deutsch, kurz, er liest meist am Handy. Aufbau und Datenquellen stehen in `website/README.md`.

## Zweige
- `website`: die Seite, alles in `website/`. **Das ist der Ausgangspunkt für jede Arbeit.**
- `main`: altes Pixieset-Werkzeug, läuft über GitHub Pages. Nicht verändern.

## Mehrere Threads gleichzeitig
1. Eigener Zweig: `git fetch origin website && git switch -c website-<thema> FETCH_HEAD`. Nicht von `main` abzweigen.
2. Nur anfassen, was zum Thema gehört. Neue Funktionen in neue Dateien (`public/<thema>.js`), in `index.html` einhängen.
3. Fertig heißt: Rundgang unten ohne Fehler, eigene Bilder angesehen (PC, Tablet, Handy).
4. Online stellen: `git fetch origin website && git rebase FETCH_HEAD`, noch einmal testen, `git push origin HEAD:website`, dann Build anstoßen. Wird der Push abgelehnt, war ein anderer Thread schneller: neu rebasen, nie mit `--force`.
5. Danach `website-<thema>` auf GitHub löschen, falls dort angelegt.

## Testen
```bash
bash website/pruefen/start.sh      # Seite auf http://localhost:8787, leere Datenbank, ohne Cloudflare
python3 website/pruefen/seite.py   # anmelden, Testbilder hochladen, alle Ansichten ablichten (/tmp/pruefung)
python3 website/pruefen/qualitaet.py   # Qualitätsstufen, Speicheranzeige, Upload-Grenze (nach seite.py)
python3 website/pruefen/freigabe.py # nach seite.py: Freigabe-Links und was Gäste dürfen
python3 website/pruefen/sicherung.py   # Papierkorb, ZIP-Sicherung (nach seite.py)
python3 website/pruefen/loeschen.py    # Löschen einzeln und viele, Nachfrage, Rückgängig, Gäste (nach seite.py)
python3 website/pruefen/einspielen.py  # Sicherung einspielen, fehlende Arten in „Echte Größe“ (nach seite.py)
python3 website/pruefen/herzen.py      # Herzen von Gästen (nach seite.py)
python3 website/pruefen/grossansicht.py # Großansicht: Zurück, Zoom, kein Original für Gäste (nach seite.py)
python3 website/pruefen/fotolink.py    # Adresse je Foto, wer sie öffnen darf, Artseite: Menü und nächste Art, Zähler am PC (nach seite.py)
python3 website/pruefen/buehne.py      # Bühne auf der Startseite (nach seite.py)
python3 website/pruefen/startseite.py  # Käfer bis Schwan, Jahreskreis, Farben, auch als Gast (nach buehne.py)
python3 website/pruefen/kino.py        # Startbild über den ganzen Schirm, Kopf und Bereiche darauf (nach seite.py)
python3 website/pruefen/fluss.py       # Übergänge, Menü, Pille in Schaltern, großes Bild auf Artseite und Album (nach seite.py)
python3 website/pruefen/blick.py       # „Echte Größe“: Zeichnung, Originalfoto, Hervorheben (nach seite.py)
python3 website/pruefen/druecken.py    # Größenvergleich: langes Drücken und Rechtsklick öffnen das Bearbeiten (nach seite.py)
python3 website/pruefen/messhilfe.py   # Nachmessen von Vögeln: Zeichnung, biegbare Linie, „Größen prüfen“ (nach seite.py)
python3 website/pruefen/ausbessern.py  # Freisteller mit dem Pinsel ausbessern, alte einmal neu schneiden (direkt nach seite.py)
python3 website/pruefen/geschichten.py  # Geschichten zu Bildern (nach seite.py)
python3 website/pruefen/jung.py        # Jungtiere: Hochladen, Angaben, Größenvergleich, Gäste (nach seite.py und blick.py)
python3 website/pruefen/abgleich.py    # PC und Handy gleichzeitig (nach seite.py)
python3 website/pruefen/neues.py       # „Neu seit deinem letzten Besuch“ und Artenliste, auch als Gast (direkt nach seite.py)
python3 website/pruefen/artseite.py    # Seite je Art, auch als Gast (direkt nach seite.py, vor buehne.py)
python3 website/pruefen/ordner.py      # Artname nur einmal je Galerie, Ort und Tag anklicken (nach buehne.py)
python3 website/pruefen/alben.py       # Alben: anlegen, bearbeiten, Zurück, Gäste, zwei Geräte (nach buehne.py)
python3 website/pruefen/auswahl.py     # Links für eine Auswahl (nach buehne.py)
python3 website/pruefen/gaeste.py      # Gästeansicht einstellen, Vorschau gleich Gast (nach buehne.py)
python3 website/pruefen/menue.py       # Menü oben rechts, Umschalter, Filter, flacher Kopf (nach seite.py)
python3 website/pruefen/suche.py       # Suche im Menü, „Teilen“ und „Verwaltung“, Gäste nur Hell/Dunkel (nach buehne.py)
python3 website/pruefen/logo.py        # Logo oben links, umstellen, Gäste (nach seite.py)
python3 website/pruefen/design.py      # Gleiche Titel und Ränder, Startbild, Pfeil zurück, Umstellung alter Stände, Anmeldeseite (direkt nach seite.py)
python3 website/pruefen/karte.py       # Karte der Fotoorte, Gäste nur grob (direkt nach seite.py, ändert Orte)
python3 website/pruefen/standort.py    # Genauer Aufnahmeort nur für den Besitzer, genaue Karte, Nachtragen, Gäste nicht (direkt nach seite.py, ändert Orte)
python3 website/pruefen/umschalten.py  # Zwischen den Bereichen umschalten, ohne dass etwas springt (nach seite.py)
python3 website/pruefen/ziehen.py      # Pille in den Umschaltern: gleiten, ziehen, Text nicht markierbar (nach seite.py)
python3 website/pruefen/handy.py       # Handy: Leisten, Wegziehen, Zurück (nach seite.py)
node website/pruefen/groesse.mjs; node website/pruefen/lebensraum.mjs; node website/pruefen/auswahl.mjs
```
Zustand im Browser lesen: `S` (gespeicherter Stand), `FOTOS`, `ARTEN`, `ALLEID`, `geh('tafel')`. Playwrights `wait_for_function` geht wegen der CSP nicht, stattdessen `evaluate` in einer Schleife.

## Online stellen
Ein Push startet den Build **nicht** von selbst. Mit dem Cloudflare-Connector (`execute`):
```js
async () => {
  const k = `/accounts/${accountId}`, w = (await cloudflare.request({ method: 'GET', path: `${k}/workers/scripts` })).result.find(s => s.id === 'natur');
  const t = (await cloudflare.request({ method: 'GET', path: `${k}/builds/workers/${w.tag}/triggers` })).result[0];
  return (await cloudflare.request({ method: 'POST', path: `${k}/builds/triggers/${t.trigger_uuid}/builds`, body: { branch: 'website' } })).result.build_uuid;
}
```
Dauer 40 bis 90 Sekunden, Stand unter `/builds/workers/{tag}/builds` (`build_outcome: success`). Danach online ansehen.

## Feste Regeln
- Das Repo ist öffentlich: **keine Fotos, keine Zugangsdaten, keine Einladungslinks**. Zum Testen die gezeichneten Bilder aus `pruefen/bilder.py`.
- Im Cloudflare-Konto nur `natur`, die D1 `vogelwebsite` und den R2-Bucket `vogelwebsite-bilder` anfassen. Alles andere gehört zu seinen anderen Werkzeugen. Einzige Ausnahme: `natur` ist an `lernplattform-material` gebunden und zählt dort nur die Belegung, nie schreiben oder löschen. Neue Buckets in `wrangler.jsonc` und in `ANDERE` (`worker.js`) eintragen, damit sie mitzählen.
- Nichts darf Geld kosten. Bremsen: Upload-Grenze 9 GB über alle R2-Buckets des Kontos (Moritz kann sie unter „Verwaltung“ selbst ändern, kostenlos sind 10 GB), 5.000 Umwandlungen im Monat bei Cloudflare Images (etwa 2 je Foto).
- Keine Passwörter eintippen oder erfragen. Das Besitzer-Passwort legt er auf der Seite selbst fest.
- Bilder lädt er selbst hoch. Keine Bilder für ihn übernehmen, außer er bittet darum.
- Commits ohne Claude-Zeilen (kein „Co-Authored-By“, kein Sitzungslink), Autor `einmoritz-spec <einmoritz-spec@users.noreply.github.com>`.
- Zu sichtbaren Änderungen immer Bilder schicken, vorher selbst auf Lücken, Überlappungen und Abgeschnittenes prüfen. Gestaltungsideen als gerenderte Bilder zeigen.

## Gestaltung
Schlicht, professionell, dunkel als Vorgabe und umstellbar. Fotos stehen im Vordergrund, Bedienung ohne Erklärtexte. „Echte Größe“ und Plakate sehen aus wie alte Bestimmungstafeln (Old Standard, Papier, feiner Rahmen). Größen müssen fachlich stimmen, Quelle ist das Artenverzeichnis, nie geschätzt. Alles gilt für Vögel, Insekten, Pflanzen und den Rest gleichermaßen. Lange Listen haben Suche und zuklappbare Gruppen.

Durchgängig (Moritz, 27.12.2026, Maße in `design.css`): jede Seite beginnt gleich (großes Bild, Titel, eine Zeile, Inhalt), ein Seitenrand `--rd`, nur fünf Schriftgrößen (`--titel`, `--ab`, `--name`, `--text`, `--klein`). Fotos kantig, Bedienung rund, Schalter (`.reihe`) und Suchfelder als weiche Mulde wie der Umschalter im Kopf. Text unter die Fotos, nicht darauf: nur der Name, bei Landschaften der Ort. Ausnahme (Moritz, 28.12.2026, „Kino“, Maße in `kino.css`): das Startbild füllt den ganzen Schirm, darauf liegen Kopf, unten groß der Artname, Striche statt Punkte und die Bereiche, am Handy über die ganze Breite. Auf dem Bild ist die Bedienung weiß, die Pille auch. Seit 29.12.2026 ebenso die Seite einer Art, ein Album (`.kinobild`, etwas niedriger, damit der Inhalt darunter hervorschaut) und die Karten der Alben. Nichts wechselt hart: neue Seiten und Fotos öffnen über `fluss()`. Kein „Moritz Müller“ unter dem Bild. Auf Unterseiten steht links im Kopf statt des Logos der Pfeil zurück (`unterseite()` in `seite.js`), keine weiteren Zurück-Knöpfe, und der Umschalter „Bilder / Größenvergleich“ fehlt dort (Moritz, 29.12.2026: nicht überladen). Über einer Liste höchstens Titel und zwei Zeichen, keine gestapelten Schalter. Selten Gebrauchtes steht in einem kleinen Feld hinter einem Knopf (`.blase`), auch auf der Karte, die wie Kino den ganzen Schirm füllt. Neues nimmt diese Maße, statt eigene mitzubringen. Text ist nirgends markierbar außer in Eingabefeldern.

Am Handy (bis 900 px, `handy.css`, `handy.js`): Kopf eine Zeile mit Umschalter, unten keine Leiste, Felder als Blatt von unten. Was am unteren Rand steht, rechnet `--leiste` mit ein.

## Code
Reines JavaScript ohne Bibliotheken und Bauschritt, deutsche Namen. CSP: nur eigene Dateien, kein `eval`, keine fremden Adressen. Änderungen am Stand laufen über `stand.js`, gesichert wird nur über `Speicher.merken()`, `fotoSichern` und `artSichern` (`abgleich.js` gleicht dabei mit anderen Geräten ab), nie mit eigenem PUT. Schreiben darf nur der Besitzer (`worker.js` prüft das), einzige Ausnahme sind die Herzen von Gästen. Neue Bilder sehen Gäste genauso (außer Moritz schaltet das in der Gästeansicht ab), Bearbeiten-Knöpfe nie. Für Anzeigen `alsGast()` fragen statt `besitzer()`, damit die Vorschau der Gästeansicht stimmt; gespeichert wird immer `Echt`, nicht `S`. Plakate sind nur für den Besitzer. Eine Änderung am Aussehen eines Plakats gehört in `vorlagen.js`, dann stimmen Vorschau, kleine Vorschaubilder und PDF von selbst überein.

## Offen
- Von Pixieset fehlen noch: Buntspecht-Nachwuchs, Plothen, Taunus, beide Erfurt-Galerien, einzelne Texel-Bilder. Er lädt sie selbst hoch.
- Pixieset erst kündigen, wenn alles Wichtige drüben ist.
