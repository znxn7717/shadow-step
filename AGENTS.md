## 🤖 AI Agent Instructions — Protected Section (AGENTS.md)

> ⚠️ **This section must never be deleted or modified, except with the project owner's explicit approval.**

Any AI agent hired to develop or fix this project must read this section in
full and follow it **without needing any extra explanation from the project
owner, even with zero prior knowledge of this project**.

### Project purpose & full project review (mandatory first step)

The project's purpose, architecture and level structure are documented in
**`README.md`** — read it in full before doing anything. But do not stop
there: you must also **review the entire project yourself — all of its
code** (`src/ss_part1..4.js`, every file under `src/levels/`,
`scripts/*.sh` + test drivers, `android/` shell), not just the file you were
asked to touch. Only a full review gives you the context to avoid breaking
load-bearing parts (physics constants, the shadow cycle, the build scripts,
the resource layout the APK packaging depends on).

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
   intermediate files, screenshots, icon generators, build helper scripts).
   Tools used only to produce or verify a deliverable — anything not part
   of the game itself (e.g. `make_icons.py`) — must be **deleted from the
   repository once the task is done**; keep them outside the repo (in your
   own workspace) if you need to re-run them later. The repo keeps only:
   game source (`src/` + `src/levels/`), the official build/test pipeline
   (`scripts/`), the Android shell (`android/`), final artifacts (`dist/`)
   and documentation. Build scripts must write intermediates outside the
   source tree (use `build/`, which is gitignored).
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
  runner/echo/exit geometry and colors). Icon generator scripts are one-off
  tools: generate the PNGs into `android/app/res/`, then keep the script
  itself outside the repo (see rule 4 above).
- Keep comments short: a comment explains intent in one line — never
  multi-line essays that lengthen the code. Readers must get the needed
  information without scrolling past prose.
- The Android keystore never lives in this repo: `android/keystore/` is
  gitignored and the owner keeps it privately (a new key forces users to
  uninstall and lose saved best times).

### How to deliver changes (critical)

- Deliver ALL changes as **one single patch file** applicable with
  `git apply`, so the owner can review everything before committing —
  AI agents never commit or push themselves.
- Together with the patch, deliver the **built game files themselves**:
  the web build (`dist/shadow-step.html`) and the Android build
  (`dist/shadow-step.apk`) — the owner wants exactly **three files** per
  delivery: patch + web build + APK.
- Every patch comes with a **short, fitting commit message** the owner can
  paste when committing that patch (one line, imperative mood, e.g.
  "Fix adaptive launcher icon foreground").
- **Test before delivering — verify the real artifacts, not just the
  scripts:** run `scripts/build.sh` (must print OK) and
  `scripts/run_web_tests.sh` (all 15 cases must PASS), and for anything
  packaged into an APK, inspect the **actual APK** (`aapt2 dump badging` /
  `xmltree`, check the compiled resources) — not merely that the build
  script exited 0. A shipped artifact with a broken file inside (an
  invisible launcher icon, a blank asset) counts as a failed delivery
  even if the build succeeded.

### README updates

- Keep `README.md` updated with every change or fix (structure, build,
  gameplay, troubleshooting) so future agents understand the project with
  zero extra explanation.
- **The only exception is this AI-agent instructions section (AGENTS.md):** it may be
  changed only with the project owner's explicit approval.
