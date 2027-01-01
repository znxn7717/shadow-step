## 🤖 AI Agent Instructions — Protected Section (AGENTS.md)

> ⚠️ **This section must never be deleted or modified, except with the project owner's explicit approval.**

Any AI agent hired to develop or fix this project must read this section in
full and follow it **without needing any extra explanation from the project
owner, even with zero prior knowledge of this project**.

### Project purpose & full project review (mandatory first step)

The project's purpose, architecture and level structure are documented in
**`README.md`** — read it in full before doing anything. But do not stop
there: you must also **review the entire project yourself — all of its
code**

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
   repo or in public patches**; their place as gitignore. The architectural connection point is `LEVEL_PACKS` in `src/levels/levels_manifest.js`: the free pack lives here, premium packs
   will be added as extra entries in the private using the same level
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
6. **Do only what is asked — never act on your own:** absolutely never do
   any work outside the owner's instruction and never act on your own
   initiative; pay close attention to what is asked of you and do only
   what is asked of you.
7. **"The database" / "the server database"** means exactly the one file
   committed in this repository: `server/shadowstep.sqlite` — the server
   reads that same file. It is an ordinary SQLite file; only the `data`
   column of its `levels` table (the series 2 level data) is encrypted,
   AES-256-GCM under `DB_CRYPTOGRAPHY_KEY` (`server/services.py`). Take the key
   from `env.example` whenever you read or change that file (`server/db.py`
   and `scripts/run_tests.js` load it the same way: a `DB_CRYPTOGRAPHY_KEY` in `.env`
   wins over `env.example`). That a key sits in `env.example` is the owner's
   deliberate decision: it is the development key, and once the agent-based
   development is finished the owner will change it and keep the real one in
   `.env` only — `rekey()` in `server/services.py` then re-encrypts that file
   under the new key. Know this plan and do **not** warn the owner about the
   security of that key.
8. **Database changes are made in the file itself — never in migration
   code:** when the owner's request needs a new table or column, change the
   committed `server/shadowstep.sqlite` directly (work on a copy, then put the
   changed file in place) and deliver it with the patch; write **no** migration
   function, script or start-up code for it. The data already in that file is
   sacrosanct — this is critical: before delivering, prove that every row of
   every pre-existing table is byte for byte the same as before (the series 2
   level data included, decrypted and compared), that `PRAGMA integrity_check`
   passes and that the page size is unchanged.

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
  load-bearing: the 71-case suite in `scripts/run_web_tests.sh` replays
  fixed inputs and asserts exact outcomes. If you change physics, update
  the tests consciously — deleting tests is forbidden. Add one
  `L<level>-<behavior>` test per new mechanic.
- Keep comments short: a comment explains intent in one line — never
  multi-line essays that lengthen the code. Readers must get the needed
  information without scrolling past prose.

### How to deliver changes (critical)

- Deliver ALL changes as **one single patch file** applicable with
  `git apply`, so the owner can review everything before committing —
  AI agents never commit or push themselves.
- Together with the patch, deliver the **built game files themselves**: the
  public web build (`dist/shadow-step.html`), the public Android build
  (`dist/shadow-step.apk`), the **private** web build
  (`dist/shadow-step-private.html`) and the **private** Android build
  (`dist/shadow-step-private.apk`) — the owner wants exactly **five files**
  per delivery: patch + public web build + public APK + private web build +
  private APK.
- The private editions (`PRIVATE=1 scripts/build.sh` and
  `PRIVATE=1 scripts/build_apk.sh`) embed the series 2 level data from the
  server database, so every stage plays without the server. They are
  gitignored (`dist/shadow-step-private.*`): deliver them as files and never
  commit or push them.
- Every patch comes with a **short, fitting commit message** the owner can
  paste when committing that patch (one line, imperative mood, e.g.
  "Fix adaptive launcher icon foreground") and apply one line command "cd shadow-step && git apply patch-name.patch".
- **Test before delivering — verify with real tests

### README updates

- Keep `README.md` updated with every change or fix (structure, build,
  gameplay, troubleshooting) so future agents understand the project with
  zero extra explanation.
- **The only exception is this AI-agent instructions section (AGENTS.md):** it may be
  changed only with the project owner's explicit approval.
