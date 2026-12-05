#!/usr/bin/env bash
# Deploys the invitation to Netlify (site khaled-basmala-letter).
# Needs a Netlify personal access token in NETLIFY_AUTH_TOKEN (User settings → Applications).
set -euo pipefail
SITE_ID="c9c1386f-abc4-408f-8037-45ba48daad24"
cd "$(dirname "$0")/.."
node scripts/build-ics.mjs
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
cp -r index.html send.html config.js config.sample.js _headers css js assets "$tmp/"
(cd "$tmp" && zip -qr site.zip . -x site.zip)
curl -fsS -X POST \
  -H "Authorization: Bearer ${NETLIFY_AUTH_TOKEN:?set NETLIFY_AUTH_TOKEN}" \
  -H "Content-Type: application/zip" \
  --data-binary @"$tmp/site.zip" \
  "https://api.netlify.com/api/v1/sites/$SITE_ID/deploys" >/dev/null
echo "Deployed: https://khaled-basmala-letter.netlify.app"
