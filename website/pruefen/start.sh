#!/usr/bin/env bash
# Startet die Seite zum Testen auf http://localhost:8787, mit leerer Datenbank und ohne Verbindung zu Cloudflare.
# Aufruf: bash website/pruefen/start.sh        Danach: python3 website/pruefen/seite.py
set -e; cd "$(dirname "$0")/.."
[ -x /tmp/wr/node_modules/.bin/wrangler ] || { mkdir -p /tmp/wr; (cd /tmp/wr && npm init -y >/dev/null && npm i wrangler@4 >/dev/null 2>&1); }
python3 -c "import rembg, onnxruntime" 2>/dev/null || pip install -q --break-system-packages rembg onnxruntime
[ -f .dev.vars ] || printf 'SCHLUESSEL=%s\nSTART=lokalstart\nFREI_TEST=http://127.0.0.1:9000\n' "$(head -c 24 /dev/urandom | base64 | tr -d '+/=')" > .dev.vars
grep -q KARTE_TEST .dev.vars || echo 'KARTE_TEST=http://127.0.0.1:9001/' >> .dev.vars
curl -s -o /dev/null localhost:9001/planet || (setsid python3 pruefen/kacheln.py >/tmp/kacheln.log 2>&1 &)
curl -s -o /dev/null localhost:9000 || (setsid python3 pruefen/frei.py >/tmp/frei.log 2>&1 &)
curl -s -o /dev/null localhost:8787 || (setsid /tmp/wr/node_modules/.bin/wrangler dev --port 8787 --ip 127.0.0.1 >/tmp/wrangler.log 2>&1 &)
for i in $(seq 90); do grep -q bereit /tmp/frei.log 2>/dev/null && curl -s -o /dev/null localhost:8787 && { echo "läuft: http://localhost:8787/#start=lokalstart"; exit 0; }; sleep 1; done; echo "startet nicht, siehe /tmp/wrangler.log und /tmp/frei.log"; exit 1
