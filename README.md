# Shadow Step

A neon platformer about racing your own past. Every few seconds the game records
a "shadow" that replays your previous moves exactly — and kills you on contact.
Reach the exit before your own history catches up.

Single-file web build, plus a tiny native Android shell (WebView) around it.
No frameworks, no bundler, no Gradle — the whole game is ~46 KB of HTML/CSS/JS.

## Features

- 5 hand-built levels introducing one mechanic at a time
  (walk/jump → lethal shadows → spikes → free recording → gem gates)
- Shadow system: periodic echoes (levels 2-3) and player-recorded shadows (levels 4-5)
- Neon silhouette art style, all icons are inline SVG (no emoji/font glyphs)
- Frosted-glass touch controls on mobile — translucent so the level stays visible
- Persian digit rendering, on-screen tutorial hints, pause menu
- Best time per level, saved to `localStorage`
- 15-case headless gameplay regression suite (`scripts/run_web_tests.sh`)

## Play now (web)

Open `dist/shadow-step.html` in any browser — that's the whole game.

## Install on Android

Sideload `dist/shadow-step.apk` (Android 5.0+). You will meet a
**Google Play Protect** "unknown developer" warning — that is expected for
every APK installed outside Play Store, not a defect in this build.
See [INSTALL.md](INSTALL.md) for the exact steps and your options.

## Build from source

```bash
# web (needs node for the syntax check only)
scripts/build.sh                 # -> dist/shadow-step.html

# android (needs java + curl + unzip; run once)
scripts/fetch_android_tools.sh   # downloads ecj.jar + build-tools 34 + platform-34
scripts/build_apk.sh             # -> dist/shadow-step.apk

# regression tests (needs agent-browser or any headless chrome)
scripts/run_web_tests.sh         # 15 cases against dist/shadow-step.html
```

The Android path is deliberately toolchain-minimal: ECJ compiles the single
`MainActivity.java`, `d8` dexes it, `aapt2` packages, `apksigner` signs
(v1+v2+v3). No SDK manager, no Gradle, ~440 MB of tools instead of ~4 GB.

## Repository layout

```
src/                  game source, concatenated by build.sh into one HTML file
  ss_part1.html       markup + CSS (HUD, panels, frosted touch buttons)
  ss_part2.js         constants, level definitions, input state
  ss_part3.js         physics, shadows, collisions, recording
  ss_part4.js         rendering, UI panels, save system, main loop
scripts/              build + test + icon pipeline
  build.sh            concat parts -> dist/shadow-step.html
  build_apk.sh        full APK build (compile/dex/package/align/sign)
  fetch_android_tools.sh
  run_web_tests.sh    15-case headless suite
  run_tests.js        drives agent-browser
  ss_test.js          the test cases themselves
  check_frosted.py    pixel check: touch buttons must stay translucent
  render_check.js     pixel checks for neon rendering
android/
  app/                manifest, res/ (icons, strings), src/ (MainActivity.java)
  icons/make_icons.py neon launcher icon generator (Pillow)
  keystore/           signing key (created on first build; KEEP for updates)
dist/                 built artifacts (committed for convenience)
tools/                Android build toolchain (downloaded, not committed)
```

## Level design

| # | Name | Mechanic introduced |
|---|------|---------------------|
| 1 | Hello | walk, jump, exit |
| 2 | Echoes | periodic lethal shadows, restart after death |
| 3 | Spikes | hazards + shadows together |
| 4 | Recorder | record your own shadow (E / REC button) |
| 5 | Heist | gems gate the exit; shadows open doors |

## License

MIT — do whatever you want, attribution appreciated.
