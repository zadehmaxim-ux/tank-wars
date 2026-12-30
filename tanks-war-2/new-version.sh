#!/bin/sh
# Raises the version number of Tank Valor Arena in both places and checks the code. Run it once before every push.
set -e
cd "$(dirname "$0")"
old=$(sed -n 's/^window\.tankV=\([0-9]*\);.*/\1/p' link.js)
new=$((old + 1))
sed -i.bak "s/^window\.tankV=$old;/window.tankV=$new;/" link.js
sed -i.bak "s/\.js?v=[0-9]*\"/.js?v=$new\"/g" index.html
rm -f link.js.bak index.html.bak
for f in link game lang world sound heroes; do node --check "$f.js"; done
grep -q "^window.tankV=$new;" link.js
grep -q "game.js?v=$new\"" index.html
echo "Tank Valor Arena is now version $new"
