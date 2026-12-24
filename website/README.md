# Foto-Website (natur)

Private Galerie auf Cloudflare. Sie läuft im Zweig `website`, das frühere Pixieset-Werkzeug liegt unverändert in `main`.

- `src/worker.js`: Anmeldung, Bilder (R2), Angaben (D1), Freistellen (Cloudflare Images)
- Fassungen je Foto in R2 (`b/<id>/`): `k` 800 px, `m` 1600 px, `g` groß in der gewählten Qualität, `t` Freisteller. Bei „Original“ liegt statt `g` die unveränderte Kameradatei als `o` (nur für den Besitzer, `f.g` zeigt darauf, Plakate nehmen sie von selbst) und dazu `d` mit 3840 px für den Bildschirm
- `public/`: die Seite. `daten/arten.json` (Vögel), `arten-tiere.json` und `arten-pflanzen.json` sind das Artenverzeichnis, erzeugt in `verzeichnis/`
- Hochladen: `hochladen.js` liest, verkleinert und legt ab, `stapel.js` gruppiert nach Art und wählt mehrere Bilder auf einmal aus
- Zugang: Besitzer (Passwort), Gast mit Code oder Gast über einen Freigabe-Link. `freigabe.js` erstellt und beendet die Links (Tabelle `links`) und sperrt Gästen Rechtsklick, Herausziehen und Speichern. Was Gäste dürfen, prüft immer `worker.js`; Bilder liefert er ihnen nur innerhalb der Seite
- Ein Link kann auch nur eine Auswahl zeigen: Bereiche, Orte (neue Fotos kommen von selbst dazu) oder einzelne Bilder. `public/auswahl.js` ist die Wahl im Fenster, `src/auswahl.js` entscheidet auf dem Server, was dazugehört. Gäste mit so einem Link bekommen Fotos, Arten und Stand über `ausschnitt()`; alles, was sich auf ein einzelnes Foto bezieht, muss vorher `darfSehen()` fragen. Neue Felder im Stand gehen dort erst hinaus, wenn sie in `auswahlStand()` stehen. Ausgeblendete Fotos gehören nie zu einer Auswahl
- Herzen: `herzen.js` lässt Gäste Lieblingsbilder markieren, wenn der Besitzer es unter „Ansicht“ einschaltet (`werte.herzen`, anfangs aus). `src/herzen.js` speichert sie in der Tabelle `herzen`, je Gerät eine zufällige, unterschriebene Kennung im Keks `__Host-herz`. Das ist das Einzige, was Gäste speichern dürfen. Die Anzahl je Foto sieht nur der Besitzer
- Papierkorb: Gelöschte Fotos ziehen in die Tabelle `papierkorb` um, die Bilder bleiben 30 Tage in R2 und zählen beim Speicher mit. `papierkorb.js` holt sie zurück oder löscht sie endgültig
- Sicherung: `sicherung.js` baut im Browser eine ZIP-Datei aus allen Bildern und `Angaben.json`. Neue Bildarten eines Fotos (Feld im Foto wie `g`, `k`, `t`) in `sicherListe` ergänzen. `einspielen.js` liest sie wieder ein: holt fehlende Fotos zurück und setzt auf Wunsch Angaben und Stand zurück. Neue Felder eines Fotos in `angabenZurueck`, neue Teile des Standes je Foto in `standZurueck` ergänzen
- Fehlende Arten in „Echte Größe“: `luecken.js` geht sie nacheinander durch, gemessen wird mit `messen.js`
- Bühne: `buehne.js` zeigt oben auf der Startseite ein Bild, ein Raster oder eine Galerie und das Feld zum Gestalten (Stift oder „Ansicht“). Gespeichert im Stand unter `buehne`, gilt für alle, sichtbar nur ohne Filter und Bereich
- Geschichten: `geschichten.js` zeigt den Text zu einem Foto (Feld `geschichte`) in der Großansicht. Gäste bekommen ihn erst mit dem Schalter unter „Ansicht“ (Wert `geschichten`), vorher lässt `worker.js` das Feld weg. In der Sicherung steht er in `Angaben.json`
- Großansicht: `seite.js` baut und beschriftet sie, `grossansicht.js` macht Zoom und „Zurück“ (jedes offene Foto ist ein Schritt im Verlauf, `zu()` nimmt ihn zurück). Wer nach dem Schließen die Seite wechselt, schreibt `zu(() => geh('tafel'))`. Vergrößert wird höchstens die Bildschirmfassung geladen, nie `o`
- Mehrere Geräte: `abgleich.js` verhindert, dass PC und Handy sich überschreiben. Der Stand trägt eine Nummer (`stand_nr`), Fotos und Arten schicken ihre bisherige Fassung mit. Passt das nicht zum Server, antwortet er mit 409 und dem jetzigen Inhalt, die Seite führt beides zusammen und fragt nur, wenn beide Geräte dasselbe geändert haben. Neue Felder im Stand werden von selbst Eintrag für Eintrag verglichen; was nur als Ganzes gilt, in `GANZ` (Stand) oder `GRUPPEN` (Foto, Art) eintragen. Nicht Gesendetes wartet im Browser und wird beim nächsten Öffnen nachgereicht
- Seite je Art: `artseite.js` zeigt unter `#art-<id>` alle sichtbaren Fotos einer Art mit Größe, Orten und Zeiten, erreichbar über den Namen in der Großansicht. Sie rechnet nur mit `FOTOS`, also nie mit mehr, als der Betrachter sehen darf
- Plakate: `vorlagen.js` beschreibt jedes Blatt als Liste von Bildern, Texten und Flächen in Millimetern (gedacht für 297 mm kurze Seite). `plakat.js` zeichnet sie als SVG, `pdf.js` schreibt dieselbe Liste als PDF. `satz.js` setzt die Buchstaben mit den Maßen aus `schrift/schriften.json`, erzeugt mit `verzeichnis/schriften.py`. Gespeichert werden Plakate im Stand unter `plakate`
- Online geht die Seite über Cloudflare Workers Builds (Worker `natur`, Zweig `website`, Ordner `website`). Nach einem Push den Build dort anstoßen, falls er nicht von selbst startet

Im Repo liegen keine Fotos und keine Zugangsdaten.

Artenverzeichnis: Körperlängen nach Storchová & Hořák 2018 (Dryad, doi:10.5061/dryad.n6k3n) und den NABU-Vogelporträts, Körpermaße nach AVONET (Tobias u. a. 2022, CC BY 4.0), Namen und Autoren nach AviList 2025 (CC BY 4.0), deutsche Namen nach BirdNET/eBird. Orte: GeoNames (CC BY 4.0).
Insekten, Pflanzen und alles Übrige: deutsche und lateinische Namen aus Naturblick, Museum für Naturkunde Berlin (MIT). Größen: OdonTraits Europe (De Knijf u. a. 2026), European & Maghreb Butterfly Traits (Middleton-Welling u. a. 2020), Gossner u. a. 2015. Fehlt eine Größe, liest `src/groesse.js` sie aus dem Artikel der deutschen Wikipedia.
Lebensräume (Vorgabe für die Kategorien): Vögel nach Storchová & Hořák 2018, für Mitteleuropa ergänzt in `verzeichnis/lebensraum.txt`, eingetragen mit `verzeichnis/lebensraum.py` (nach `voegel.py` laufen lassen). Bei allen übrigen Arten liest `src/lebensraum.js` sie aus dem Artikel der deutschen Wikipedia.

Testen ohne Cloudflare: `bash website/pruefen/start.sh`, dann `python3 website/pruefen/seite.py`. Arbeitsregeln stehen in `CLAUDE.md`.

Schriften: Old Standard TT und Mona Sans, beide SIL Open Font License.
