#!/bin/bash
# Build: concat parts into the final single-file HTML game.
# Level components (src/levels/level_*.js) are assembled by src/levels/levels_manifest.js
# and injected where ss_part2.js has the //__LEVELS_MANIFEST__ marker.
# Premium (paid) levels live only in the PRIVATE repo as extra pack entries —
# the public build must never include them.
# Output: dist/shadow-step.html
set -e
cd "$(dirname "$0")/.."
OUT=dist/shadow-step.html
mkdir -p dist

# 1. assemble the levels payload: components + manifest (order matters)
LEVELS_JS=$(cat src/levels/level_*.js src/levels/levels_manifest.js)

# 2. inject into ss_part2.js at the marker
PART2=$(awk -v inj="$LEVELS_JS" '
  { lines[NR] = $0 }
  END {
    for (i = 1; i <= NR; i++) {
      if (lines[i] ~ /^\/\/__LEVELS_MANIFEST__$/) printf "%s\n", inj
      else print lines[i]
    }
  }' src/ss_part2.js)

# 3. concat all parts into the single-file build
{
  cat src/ss_part1.html
  printf '%s\n' "$PART2"
  cat src/ss_part3.js
  cat src/ss_part4.js
  echo '</script></body></html>'
} > "$OUT.tmp"

# 4. syntax check the JS portion
{
  printf '%s\n' "$PART2"
  cat src/ss_part3.js
  cat src/ss_part4.js
} > scripts/_check.js
node --check scripts/_check.js && echo "JS SYNTAX OK"
rm -f scripts/_check.js

mv "$OUT.tmp" "$OUT"
echo "BUILT: $OUT ($(wc -c < "$OUT") bytes, $(grep -c "^const level_" "$OUT") levels)"
