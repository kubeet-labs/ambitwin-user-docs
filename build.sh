#!/bin/sh
# Builds both languages into site/.
set -eu
cd "$(dirname "$0")"

rm -rf site
for language in it en; do
  quarkdown c "$language/main.qd" --out site --out-name "$language" --allow native-content --allow global-read --strict
  cp -r shared/public/. "site/$language/"
done
cp shared/index.html site/
