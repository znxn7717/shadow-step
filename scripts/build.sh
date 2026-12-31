#!/bin/bash
# Build: concat parts into the final single-file HTML game.
# Level components (src/levels/level_*.js) are assembled by src/levels/levels_manifest.js
# and injected where ss_part2.js has the //__LEVELS_MANIFEST__ marker.
# Premium (paid) levels live only in the PRIVATE repo as extra pack entries —
# the public build must never include them.
# Output: dist/shadow-step.html
# PRIVATE=1 builds the private edition instead (dist/shadow-step-private.html): the series 2 level data is read
# from the server database (python3 with the server/requirements.txt packages) and embedded, so every stage
# plays without the server. The private edition is gitignored: it is delivered as a file, never committed.
set -e
cd "$(dirname "$0")/.."
PRIVATE="${PRIVATE:-}"
OUT="dist/shadow-step${PRIVATE:+-private}.html"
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

# 3. the private edition: embed the series 2 data right after the manifest. Appended here, not passed
#    through awk, because the JSON carries backslash escapes that awk -v would rewrite.
if [ -n "$PRIVATE" ]; then
  PART2="$PART2
$(python3 -I -c "import json,os;from dotenv import load_dotenv;from sqlcipher3 import dbapi2 as s;q=chr(39);load_dotenv('server/.env');load_dotenv('server/env.example');c=s.connect('server/shadowstep.sqlite');c.execute('PRAGMA key = '+q+os.environ['DB_PASSWORD'].replace(q,q*2)+q);d={str(i):json.loads(t) for i,t in c.execute('select id,data from levels')};print('/* PRIVATE EDITION: series 2 level data from the server database, embedded so every stage plays without the server */');print('(()=>{const D='+json.dumps(d).replace('<',chr(92)+'u003c')+';for(const k in D)Object.assign(LEVELS[k-1],D[k]);})();')")"
fi

# 3. SS_API / SS_API_KEY are never written into the source: they are read from server/env.example (a value in
#    server/.env wins) and inserted at the //__SS_API__ marker of ss_part4.js — through a file, not awk -v,
#    which would rewrite backslash escapes in them.
envval() { local v=''; for f in server/env.example server/.env; do
  [ -f "$f" ] && v=$(grep "^$1=" "$f" | tail -n 1 | cut -d= -f2-)
done; case $v in \"*\") v=${v#\"}; v=${v%\"};; \'*) v=${v#\'}; v=${v%\'};; esac; printf '%s' "$v"; } # KEY=VALUE from the env files, surrounding quotes dropped
jsstr() { local v=$1; v=${v//\\/\\\\}; v=${v//\'/\\\'}; printf "'%s'" "$v"; } # value -> single-quoted JS string
mkdir -p build
printf "let SS_API=%s, SS_API_KEY=%s; // server base URL for the sync ('' = the page's own origin; file:// copies need one) and its optional X-API-Key\n" \
  "$(jsstr "$(envval SS_API)")" "$(jsstr "$(envval SS_API_KEY)")" > build/ss_api.js
PART4=$(awk -v f=build/ss_api.js '$0=="//__SS_API__"{getline l<f;print l;next}{print}' src/ss_part4.js)
rm -f build/ss_api.js

# 4. concat all parts into the single-file build
{
  cat src/ss_part1.html
  printf '%s\n' "$PART2"
  cat src/ss_part3.js
  printf '%s\n' "$PART4"
  echo '</script></body></html>'
} > "$OUT.tmp"

# 5. syntax check the JS portion
{
  printf '%s\n' "$PART2"
  cat src/ss_part3.js
  printf '%s\n' "$PART4"
} > scripts/_check.js
node --check scripts/_check.js && echo "JS SYNTAX OK"
rm -f scripts/_check.js

mv "$OUT.tmp" "$OUT"
echo "BUILT: $OUT ($(wc -c < "$OUT") bytes, $(grep -c "^const level_" "$OUT") levels)"
