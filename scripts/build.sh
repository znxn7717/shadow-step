#!/bin/bash
# Build: concat parts into the final single-file HTML game.
# Output: dist/shadow-step.html
set -e
cd "$(dirname "$0")/.."
OUT=dist/shadow-step.html
mkdir -p dist
cat src/ss_part1.html src/ss_part2.js src/ss_part3.js src/ss_part4.js > "$OUT.tmp"
echo '</script></body></html>' >> "$OUT.tmp"
# syntax check the JS portion
cat src/ss_part2.js src/ss_part3.js src/ss_part4.js > scripts/_check.js
node --check scripts/_check.js && echo "JS SYNTAX OK"
rm -f scripts/_check.js
mv "$OUT.tmp" "$OUT"
echo "BUILT: $OUT ($(wc -c < "$OUT") bytes)"
