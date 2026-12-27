# Shadow Step

A minimal platformer about **racing your own past**. Every few seconds the game
records your moves and replays them as a "shadow" that hunts you down —
outrun it, or team up with it (record a shadow and let it hold doors open).
Reach the exit before your own history catches up.

Structure: game source lives in `src/` (four parts) plus per-level
components in `src/levels/`; `scripts/build.sh` concatenates everything into
**one single HTML file**. The Android build is a thin WebView shell around
that same file. No frameworks, no npm, no Gradle — the whole game is ~42 KB.

This public repository contains the **free** part of the game only.

## Project purpose (zero-knowledge intro)

Shadow Step is a single-file HTML5 platformer about racing your own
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

## Play (browser)

Open `dist/shadow-step.html` in any browser — that's the whole game. It is
fully offline with no server dependency; host the single file anywhere you
like (GitHub Pages, any static host).

## Install on Android

Sideload `dist/shadow-step.apk` (Android 5.0+):

1. Copy the APK to your phone and tap it in your file manager.
2. If asked, allow "install unknown apps" for that file manager and continue.
3. A **Google Play Protect** screen may appear: *"Play Protect hasn't seen
   an app from this developer before."* This is **normal for every
   sideloaded APK** — not a defect in this file. Choose **"Install anyway"**
   (or *More details → Install anyway*). Play Protect remembers the
   certificate, so later updates install quietly.
4. No-install alternative: open `dist/shadow-step.html` in mobile Chrome.

The warning only goes away by publishing on Google Play (one-time $25 fee,
which vouches for the developer account) or by that first "Install anyway".
Correct signing does not remove it — Play Protect talks about *developer
identity*, not file integrity. This APK is signed with all three modern
schemes (v1 JAR + v2 + v3) and verifies cleanly.

## Build from source

```bash
# web (node needed for the syntax check only)
scripts/build.sh                 # -> dist/shadow-step.html  (must print JS SYNTAX OK)

# android (fetch tools once: java + curl + unzip)
scripts/fetch_android_tools.sh   # ecj.jar + build-tools 34 + platform-34 (~440 MB)
scripts/build_apk.sh             # -> dist/shadow-step.apk

# gameplay regression suite (15 cases, headless browser)
scripts/run_web_tests.sh
```

The Android path is deliberately toolchain-minimal: ECJ compiles the single
`MainActivity.java`, `d8` dexes it, `aapt2` packages, `apksigner` signs
(v1+v2+v3). No SDK manager, no Gradle. The keystore is NOT kept in this
repository — `build_apk.sh` creates one on first run or reuses the path you
set in `SHADOWSTEP_KS` / `SHADOWSTEP_KS_PASS`; keep it privately, because
updates over an existing install require the same key (a new key forces an
uninstall and players lose their saved best times).

## Level architecture (components)

Every level is an independent **component**, so new levels — including
future paid ones — can be added without touching the engine:

```
src/levels/
  level_1.js ... level_5.js   one file per level: name, platforms, hazards, texts
  levels_manifest.js          LEVEL_PACKS: the "free" pack assembles LEVELS
```

The engine (`ss_part3/4.js`) only knows the `LEVELS` array, which is filled
from the manifest; adding a sixth level means one new file plus one line in
the manifest. **This repo holds the free levels only**; premium level packs
live in a separate private repository and follow the same component
contract.

Level file fields: `name`, `hint`, `maxEcho`, `echoEvery`, `freeRec`,
`lethalEcho`, `needGems`, `spawn`, `exit`, `p` (platform [x,y,w,h]), `sp`
(spike), `d` (door), `b` (floor button), `gem`, `txt` (sign text).

## Current free levels

| # | Level | Mechanic |
|---|---|---|
| 1 | Hello Shadows | walk, jump; safe shadow recording intro |
| 2 | First Shadow | periodic lethal shadows, 6s behind — keep moving |
| 3 | No Standing | 5s delay + spikes; short hop by releasing Space early |
| 4 | Team Up | record a shadow with E to hold the door — shadows are friendly here |
| 5 | Treasure Box | prototype finale: 4s delay, 3 gems gate the exit |

## Repository layout

```
src/                  game source (four parts, concatenated by build.sh)
  ss_part1.html       markup + CSS (HUD, panels, flat touch buttons)
  ss_part2.js         constants, synth audio, input, levels manifest slot
  ss_part3.js         physics, shadows, collisions, recording
  ss_part4.js         rendering, panels, save system, main loop
  levels/             per-level components + manifest (see above)
scripts/
  build.sh            concat parts + inject levels -> dist/shadow-step.html
  build_apk.sh        full APK build (compile/dex/package/align/sign)
  fetch_android_tools.sh   minimal Android toolchain download (run once)
  run_web_tests.sh    15-case headless suite (agent-browser or any headless chrome)
  run_tests.js + ss_test.js   driver and the gameplay test cases
android/
  app/                manifest, res/ (launcher icons, strings), src/ (MainActivity.java)
dist/                 final artifacts (single-file HTML and APK)
```

The launcher icon is a scene drawn with the game's own art (runner, echo,
exit). Generator scripts for it are one-off tools and stay **out of
the repo** — only the generated PNGs under `android/app/res/` are versioned.

## Development rules (humans and AI agents)

In short: never edit `dist/` directly (fix the source and rebuild); never
change physics without consciously updating the tests; UI icons stay inline
SVG; the visual style stays flat — no glow, shadows, gradients or blur. **The complete, binding agent
instructions live in [AGENTS.md](AGENTS.md)** — read them before any change;
they change only with the owner's explicit approval.

## License

MIT — do whatever you want, attribution appreciated.
