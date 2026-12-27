## 🤖 AI Agent Instructions — Protected Section (AGENTS.md)

> ⚠️ **This section must never be deleted or modified, except with the project owner's explicit approval.**

Any AI agent hired to develop or fix this project must read this section in
full and follow it **without needing any extra explanation from the project
owner, even with zero prior knowledge of this project**.

### Project purpose (zero-knowledge intro)

Shadow Step is a single-file HTML5 neon platformer about racing your own
past: every few seconds the player's moves are recorded and replayed as a
"shadow" echo — lethal in some levels, a teammate in others (record with E
and let it hold doors open). The game source lives in four parts under
`src/ss_part1..4`; `scripts/build.sh` concatenates them — plus per-level
components — into the single-file build `dist/shadow-step.html` (no
frameworks, no npm, no build tooling beyond concat; node is used only for
`node --check`). The Android app is a minimal WebView shell around that same
file, built by `scripts/build_apk.sh` without Gradle. Levels are components:
one file per level in `src/levels/`, assembled by
`src/levels/levels_manifest.js` into the `LEVELS` array the engine consumes.

### Mandatory rules before doing anything

1. **Always inspect the latest project state before starting:**
   - By default, the **latest version on GitHub**
     (`https://github.com/znxn7717/shadow-step`) is the basis for all work —
     **not** the latest local copy you may have sitting in your workspace.
   - The only exception: the owner explicitly tells you to start from a
     local copy.
   - In practice: start every task with a fresh `git clone` of the repo URL
     (or `git fetch` + confirm `git rev-parse origin/main` against
     `git ls-remote`); verify your patch only on a real fresh clone, never
     on a local path.
   - Look at the commit history (`git log`), `git status` and the current
     files so you know about recent edits (possibly by another AI agent);
     never rebuild something already solved, never break it.
   - If a previous patch of yours was never applied/pushed, do not assume
     it landed: re-derive everything from the actual GitHub state and make
     the new patch cumulative against that HEAD.
2. **Only the owner's latest request counts:**
   - Always implement the owner's **latest** request, not earlier requests
     they did not apply.
   - If earlier patches were not applied, that means the owner does not
     want them right now: do not piggyback old un-applied changes onto the
     new patch. Keep each patch strictly scoped to the latest request.
   - Before delivering, re-read your patch and ask: "does this contain
     anything the latest request did not ask for?" If yes, remove it.
3. **Free/paid boundary — release policy:** this public repo contains only
   the **free** part of the game. Anything monetization-related (premium
   level packs, payment logic, activation keys) **never belongs in this
   repo or in public patches**; their place is the owner's future private
   repo. The architectural connection point is `LEVEL_PACKS` in
   `src/levels/levels_manifest.js`: the free pack lives here, premium packs
   will be added as extra entries in the private repo using the same level
   component contract. Never write code or docs about how paid content is
   obtained or validated into this repo.
4. **Repository cleanliness — leave no trace:** never leave one-off files
   in the project (manual test scripts, temporary pixel probes, scratch or
   intermediate files, screenshots). Anything you created for a task that
   has no lasting value must be deleted before delivery. The repo keeps
   only: game source (`src/` + `src/levels/`), the official build/test
   pipeline (`scripts/`), the Android shell (`android/`), final artifacts
   (`dist/`) and documentation. Build scripts must write intermediates
   outside the source tree (use `build/`, which is gitignored).
5. **Versioning:** do no version bumping for now; the owner decides
   versions personally, later. `versionCode`/`versionName` stay untouched
   in patches.

### Code rules

- Single final file, framework-free: no npm packages, no imports, no build
  tooling beyond concat. Node is only used for the syntax check.
- Levels are **components**: one file `src/levels/level_<n>.js` with the
  fixed schema (name, hint, maxEcho, echoEvery, freeRec, lethalEcho,
  needGems, spawn, exit, p, sp, d, b, gem, txt). Play order comes only from
  `levels_manifest.js`; to add a level, create one component file and list
  it in `LEVEL_PACKS.free`. **Never edit `dist/` directly** — edit the
  source part and run `scripts/build.sh` (it must print `JS SYNTAX OK`).
- Physics numbers (GRAV/MOVE/ACC/FRICT/JUMPV and the shadow cycle) are
  load-bearing: the 15-case suite in `scripts/run_web_tests.sh` replays
  fixed inputs and asserts exact outcomes. If you change physics, update
  the tests consciously — deleting tests is forbidden. Add one
  `L<level>-<behavior>` test per new mechanic.
- UI icons stay inline SVG — never substitute text glyphs/emoji. Touch
  buttons stay **frosted glass** (translucent fill + backdrop-filter).
- The launcher icon must stay a faithful scene of the in-game art (same
  runner/echo/exit geometry and colors); regenerate with
  `android/icons/make_icons.py` when the in-game art changes.
- The Android keystore never lives in this repo: `android/keystore/` is
  gitignored and the owner keeps it privately (a new key forces users to
  uninstall and lose saved best times).

### How to deliver changes (critical)

- Deliver ALL changes as **one single patch file** applicable with
  `git apply`, so the owner can review everything before committing —
  AI agents never commit or push themselves.
- Verify before delivering: `scripts/build.sh` (must print OK) and
  `scripts/run_web_tests.sh` (all 15 cases must PASS). For visual changes,
  screenshot and check for blank areas or fallback glyphs. Verify the
  patch applies on a fresh GitHub clone, not on your local tree.

### README updates

- Keep `README.md` updated with every change or fix (structure, build,
  gameplay, troubleshooting) so future agents understand the project with
  zero extra explanation.
- **The only exception is this AI-agent instructions section:** it may be
  changed only with the project owner's explicit approval.
