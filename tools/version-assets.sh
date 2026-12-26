#!/bin/sh
# Stamps the stylesheet and script URLs in index.html with a hash of their content
# (style.css?v=1a2b3c4d), so a browser never pairs a new page with a cached old file.
# Run after editing either file. --check changes nothing and fails if a stamp is out of date.
set -eu
cd "$(dirname "$0")/.."

new=$(mktemp)
trap 'rm -f "$new" "$new.next"' EXIT
cp index.html "$new"
for f in assets/css/style.css assets/js/main.js; do
  v=$(git hash-object --no-filters "$f" | cut -c1-8)
  sed "s|\"$f[^\"]*\"|\"$f?v=$v\"|" "$new" > "$new.next"
  mv "$new.next" "$new"
  grep -qF "\"$f?v=$v\"" "$new" || { echo "index.html does not load $f" >&2; exit 1; }
done

if cmp -s "$new" index.html; then echo "asset versions are current"; exit 0; fi
if [ "${1:-}" = "--check" ]; then
  echo "asset versions are out of date: run tools/version-assets.sh and commit index.html" >&2
  exit 1
fi
cat "$new" > index.html
echo "updated the asset versions in index.html"
