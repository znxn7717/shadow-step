# AGENTS.md — notes for AI coding agents working on this repo

Shadow Step is a single-file HTML5 game with a tiny Android WebView shell.
An agent's job here is usually: change gameplay/UI in `src/`, rebuild,
run the regression suite, and (when asked) rebuild the APK.

## Source model — do not edit the build output

- The game lives in **four parts** under `src/` that are concatenated, in
  this exact order, into `dist/shadow-step.html`:
  1. `ss_part1.html` — DOCTYPE, CSS, HUD/panels markup, `<script>` opener
  2. `ss_part2.js` — constants, `LEVELS`, input
  3. `ss_part3.js` — physics, shadows, recording, collisions
  4. `ss_part4.js` — rendering, panels, save, main loop (closes `</script>`)
- **Never edit `dist/shadow-step.html` directly.** Edit the part, then
  `scripts/build.sh`. The same file is copied into the APK as
  `android/app/assets/index.html` by `scripts/build_apk.sh`.
- Keep the game framework-free: no npm packages, no imports, no build
  tooling beyond concat. Node is used only for a syntax check.

## Hard constraints

- Physics numbers (gravity, jump velocity, shadow cycle) are load-bearing:
  the 15-case test suite replays fixed input sequences and asserts exact
  outcomes. If you change physics, expect failures and fix the tests
  consciously, not by deleting them.
- Persian digits: user-visible numbers go through `faNum()`. HUD text
  lives inside `<span>` children of `.hudBox` elements (updateHUD writes
  to `querySelector('#id span')`) — do not flatten that markup.
- UI icons must stay inline SVG. Never substitute text glyphs/emoji — the
  neon look was specifically built to replace them.
- Touch buttons are deliberately **frosted glass**: translucent fill +
  `backdrop-filter: blur(3px)` so the level shows through.
  `scripts/check_frosted.py` pixel-verifies this — keep interior luminance
  variance above its threshold after restyling.

## Workflow

1. Edit `src/` parts.
2. `scripts/build.sh` — must print `JS SYNTAX OK`.
3. `scripts/run_web_tests.sh` — all 15 cases must PASS (headless browser;
   if `agent-browser` is unavailable, open the page and run the contents
   of `scripts/ss_test.js` in the console manually).
4. Visual check after UI changes: screenshot title + gameplay, confirm
   no blank areas, no fallback-glyph rendering.
5. APK only when asked: `scripts/build_apk.sh` (requires `tools/`,
   see `scripts/fetch_android_tools.sh`). Version lives in
   `android/app/AndroidManifest.xml` — bump `versionCode`/`versionName`
   for every user-visible change.
6. The keystore in `android/keystore/` must never be regenerated once it
   has signed a released APK; same key = update-in-place, new key = forced
   uninstall (users lose saved times).

## Testing details

- `scripts/ss_test.js` drives the real page: `startLevel(i)`, synthetic
  keydown/up, `wait()` for shadow cycles, direct `G`/`P` state asserts.
  Add a test per new mechanic — named `L<level>-<behavior>`.
- Pixel probes (`check_frosted.py`, `render_check.js`) run against
  screenshots; treat their output as part of the check, not decoration.

## Release checklist

- [ ] 15/15 tests pass
- [ ] `versionCode` bumped in `android/app/AndroidManifest.xml`
- [ ] built APK re-verified: `apksigner verify --verbose` shows v1+v2+v3 true,
      `aapt2 dump badging` shows the new versionCode
- [ ] `dist/` artifacts rebuilt and committed
- [ ] README/INSTALL updated if user-facing behavior changed
