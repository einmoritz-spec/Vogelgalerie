# Vogel-Website

Private Galerie auf Cloudflare. Sie läuft im Zweig `website`, das frühere Pixieset-Werkzeug liegt unverändert in `main`.

- `src/worker.js`: Anmeldung, Bilder (R2), Angaben (D1), Freistellen (Cloudflare Images)
- `public/`: die Seite. `daten/arten.json` ist das Artenverzeichnis, erzeugt mit `arten.py`
- Jeder Push auf `website` geht automatisch online

Im Repo liegen keine Fotos und keine Zugangsdaten.

Artenverzeichnis: Körperlängen nach Storchová & Hořák 2018 (Dryad, doi:10.5061/dryad.n6k3n) und den NABU-Vogelporträts, Körpermaße nach AVONET (Tobias u. a. 2022, CC BY 4.0), Namen und Autoren nach AviList 2025 (CC BY 4.0), deutsche Namen nach BirdNET/eBird. Orte: GeoNames (CC BY 4.0).
