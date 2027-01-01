# Shadow Step

A minimal platformer about **racing your own past**. Every few seconds the game
records your moves and replays them as a "shadow" that hunts you down —
outrun it, or team up with it (record a shadow and let it hold doors open).
Reach the exit before your own history catches up.

Structure: game source lives in `src/` (four parts) plus per-level
components in `src/levels/`; `scripts/build.sh` concatenates everything into
**one single HTML file**. The Android build is a thin WebView shell around
that same file. No frameworks, no npm, no Gradle — the whole game is ~52 KB.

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

Open `dist/shadow-step.html` in any browser — that's the whole game. Series 1 is
fully offline. The ten **series 2** stages are **locked** in the public build:
they keep their data and build formula out of the public files (it lives in the
server database), their stage cards carry a lock, and clicking one opens the
**payment page** of the series — one payment of 2 USDC (Polygon) is for all
ten stages (see [Payment page](#payment-page-locked-stages)). The server-side
payment check is not built yet: the page shows the payment, nothing unlocks a
stage for now.
Series 1 can be hosted anywhere you like (GitHub Pages, any static host) with no
server at all; the touch-layout sync and ProPlay need one — a copy served over
http(s) uses its own origin, a copy opened from a file (the APK) needs `SS_API`
set to the server URL. The **private editions**
(`dist/shadow-step-private.html` / `dist/shadow-step-private.apk`, see
[Build from source](#build-from-source)) embed the series 2 data, so every
stage plays there without a server and without a payment.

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

**Updating an installed copy:** just sideload the new APK — Android
installs it over the existing app like a regular update (same package
`com.zai.shadowstep`, same committed signing key, constant version code), so
never uninstall first: that is unnecessary and wipes saved best times.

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

# private editions: the series 2 level data is read and decrypted from the server
# database (python3 with the server/requirements.txt packages) and embedded, so
# every stage plays without the server; they are gitignored — deliver them as
# files, never commit them
PRIVATE=1 scripts/build.sh       # -> dist/shadow-step-private.html
PRIVATE=1 scripts/build_apk.sh   # -> dist/shadow-step-private.apk

# gameplay regression suite (119 cases, headless browser; reads the series 2 levels
# from server/shadowstep.sqlite and decrypts them with DB_CRYPTOGRAPHY_KEY, so python3 with
# the packages of server/requirements.txt is needed too)
scripts/run_web_tests.sh
```

`SS_API` / `SS_API_KEY` are baked into every build at build time, so the
committed `dist/` builds must be rebuilt after they change —
`scripts/build_apk.sh` refreshes the web build and the APK together.

The Android path is deliberately toolchain-minimal: ECJ compiles the single
`MainActivity.java`, `d8` dexes it, `aapt2` packages, `apksigner` signs
(v1+v2+v3). No SDK manager, no Gradle. The signing keystore IS committed
(`android/keystore/shadowstep.keystore`) on purpose: Android installs an
APK over an existing copy only when package, version code and signing key
all match — one shared key guarantees every build, from any machine,
updates any previous one without an uninstall. Do not delete or regenerate
it. `SHADOWSTEP_KS` / `SHADOWSTEP_KS_PASS` still override for private keys.

## Level architecture (components)

Every level is an independent **component**, so new levels — including
future paid ones — can be added without touching the engine:

```
src/levels/
  level_1.js ... level_10.js   series 1: one file per level with all of its data
  level_11.js ... level_20.js  series 2: the level's name only — its data and build formula
                               live in the server database (see "Server"); in the public build
                               the stages are locked and open the payment page on click
  levels_manifest.js           LEVEL_PACKS: the "free" pack assembles LEVELS; SERIES_NAMES titles each series
```

The engine (`ss_part3/4.js`) only knows the `LEVELS` array, which is filled
from the manifest; adding a series 1 level means one new file plus one line in
the manifest. **This repo holds the free levels only**; premium level packs
live in a separate private repository and follow the same component
contract.

**Series 2 levels are locked server levels.** Their public component files carry
the `name` alone — that is what the stage cards show — and nothing else, so the
public build cannot build those stages. In the public build every series 2 stage
is locked: its card shows a lock and a click opens the payment page (see
[Payment page](#payment-page-locked-stages)) instead of loading anything. The
server-level loader (`lvStart()` → `lvLoad()` in `src/ss_part4.js`) is kept as
the path an unlocked stage takes: `GET /api/level/<n>` reads the level's data
(every other field of the level component) from the `levels` table of
`server/shadowstep.sqlite` and answers it AES-GCM encrypted — it never leaves the
server in plain text; the game opens it in memory, merges it into `LEVELS[i]`
for the session and caches the encrypted record as received (see
[Server](#server-touch-layout-sync-and-series-2-levels)). Nothing calls it
until the server checks the payment. The private editions embed the data, so
their cards carry no lock and a click starts the stage. Series 1 is untouched
by this.

Level file fields: `name`, `hint`, `maxEcho`, `echoEvery`, `freeRec`,
`lethalEcho`, `needGems`, `par` (target time in seconds), `spawn`, `exit`,
`p` (platform [x,y,w,h]), `sp`
(spike), `d` (door), `b` (floor button), `gem`, `txt` (sign text), plus the
moving hazards `saw` ({x,y,range,v,vert?} — patrolling blade), `crush`
({x,y,w,range,v} — slamming block), `laser` ({x,y,len,per,on,vert?} —
beam ON `on` seconds of every `per` seconds) and, from series 2 on,
`pend` ({x,y,len,amp,per} — blade swinging ±`amp` rad on a rod under the
pivot), `rot` ({x,y,len,per} — beam pivoting at (x,y), one turn every `per`
s), `shot` ({x,y,dir,per,len,v?} — sentry firing a bolt every `per` s that
flies `len` px in direction `dir` l/r/u/d), `drop` ({x,y} — spike hanging
under a surface that falls once the player stands beneath it) and `mine`
({x,y} — arms within 120 px, detonates 0.8 s later with a 110 px blast).
Every periodic hazard takes an optional `off` (phase shift in seconds). All
hazards are lethal to the player and move on a fixed rhythm derived from
level time.

## Scoring

Score = `base + speed + flawless - penalty` (no floor — it can go
**below zero**) where `base = 500 + 150*level#` (difficulty),
`speed = 1200*par/(par + seconds)` against the level's target time `par`,
`flawless = 500` for a deathless run, and `penalty = 100*d^2 + 50*d` for
`d` deaths — an **escalating** cost (150, 500, 1050, 1800, …) so every
repeat death bites harder. Fast, clean runs on hard levels pay the most;
dying costs twice (the penalty plus the lost flawless bonus). Every clear
**replaces** the level's standing — play better to raise it, play worse to
lower it (even into the negatives) — and the HUD's one-row trophy icon
always shows the **running total across all cleared levels**, so the total
can drop too (it turns red while negative). The win panel prints the
full breakdown (base, speed vs par, flawless, deaths) plus the change
against the previous standing.

## Menus and records

The title menu shows **one card per 10-stage series** — the series
**name** (`First Steps`, `Deeper Shadows`), the range (`LEVELS 1-10`) and the series'
**latest total score** — so more series can be added later without
crowding the menu. Names live in `SERIES_NAMES` in
`src/levels/levels_manifest.js` (one entry per 10-stage series, in
order; a series without a name falls back to the plain range); `SERIES_TAGS`
beside it puts a line in the same font right under a series' name — series 1,
the free one, shows `(Free)`. Clicking
the card opens that series' **stage list** in its own page, titled
`LEVELS 1-10 · FIRST STEPS`: each completed stage card shows the
stage's latest standing score (trophy icon, red when negative)
instead of the best time; the LEVELS buttons in the win and pause
panels jump straight to the current series' list, and BACK returns
to the title. Both card kinds are flex columns that keep their
content centered horizontally and vertically: every card of a row
stretches to the tallest one (a wrapped series title or level name,
which phones with enlarged WebView text produce), and the content
stays on the stretched card's center (equal top/bottom padding)
instead of sticking to its top. A series 2 stage card of the public build carries
a **lock** between its number and its name — the stage is locked, a click opens
the payment page; series 1 cards and every card of the private editions show none.

## Responsive stage, HUD and screen edges

The stage is the whole window: `fit()` scales the 1280×720 level grid
uniformly and anchors it bottom-center, so the game fills any screen with no
bars and no distortion. A window wider than 16:9 gets extra floor width on
both sides (platforms touching the designed edge stretch to the screen
edge), a taller one gets extra sky above the level; the canvas renders at the
device resolution (up to 2× DPR). The menus scale with the window — 16 px up
to 1280×720, larger on bigger screens — and the title card is always a
single column; when a screen is too short for it, the card scrolls inside
without a visible scrollbar.

All run info sits in **one compact row** at the top — level · time · deaths ·
shadows · total score — with thin dividers, scaled to the window; on narrow
phone stages the level name and the REC label hide so the row never wraps.
The pause button sits 10 px lower and further left than the HUD's own corner
padding and is a quarter bigger than before (`2.875em`), so it reads clearly
beside the HUD row — **on web and touch alike**; on narrow stages it drops below
the row as before, and `Esc` still toggles pause. The left and right screen
edges are solid walls: the player can never leave the screen sideways — nothing
happens there, no wrap, no death — while falling through the bottom of a level
remains lethal (the void).

## Touch buttons and their layout editor

Touch devices (anything reporting touch input) get the flat outlined movement
buttons — LEFT, RIGHT, JUMP and, on levels with free recording, RECORD — at the
bottom corners of the stage. **On those touch builds only**, both menus offer
`CUSTOMIZE BUTTONS` (a small button next to Sound/EXIT under the series cards
on the title, a plain button next to LEVELS in the pause panel). It opens the
**layout editor**: the real stage frozen behind the real buttons — the level in
progress when opened from the pause panel, the last played stage from the title
— with the HUD hidden and a small bar on top. Every button is customized
independently: drag it anywhere on the stage; drag its corner handle, pinch it
with two fingers, or tap it and use − / + to resize it (50–300 % of its default
size); a button always stays fully on the stage. `SAVE` keeps the layout and
returns to the menu, `BACK` discards the edits, and `RESET` puts every
button back to the regular CSS layout right there (and forgets the saved one).

A layout is `{<button id>:{x,y,s}}` — the button center as a fraction of the
stage, the size × the CSS default — kept in two places: the **cache**
(`ss_tlayout` in `localStorage`, applied at once) and the **server** (best-effort,
see [Server](#server-touch-layout-sync)). At start-up the cache is applied first
and then reconciled with the server copy by time stamp — the newer record wins —
so a layout edited offline is re-uploaded, a reset made offline deletes the
server copy, and a fresh install pulls its saved layout back. Saving a layout
that equals the defaults is the same as resetting it; the CSS alone defines the
default positions and sizes.

## Server: touch-layout sync and series 2 levels

`server/` is a small FastAPI app on the SQLite database `server/shadowstep.sqlite`
— an ordinary SQLite file, except for the `data` column of its `levels` table,
which holds the series 2 level data AES-256-GCM encrypted under `DB_CRYPTOGRAPHY_KEY` (a
root `.env` wins over the committed root `env.example`; see
`server/services.py`); `create_all_tables()` adds any missing table at
start-up, so deploying the sync needs no migration. The root
`docker-compose.yml` builds `server/` and hands both env files to the container as
environment variables. In the container `/app` is the image's copy of `server/`
(replaced by every rebuild), so the compose file bind-mounts the database file
(`./server/shadowstep.sqlite`) and the promoter build folders (`./server/builds`)
there: records and builds land in the repo's own files on the host and survive a
rebuild. After a `git pull` or checkout that rewrote the database file, run
`docker compose up -d --build --force-recreate` so the container reads the new
file. The game uses ten client endpoints, each behind the
optional `X-API-Key` (`API_KEY` in `.env`):

**Changing `DB_CRYPTOGRAPHY_KEY`:** put the new key into the root `.env` (the
development key stays in `env.example`) and run `cd server && python3 services.py`
— `rekey()` in `server/services.py` decrypts every `levels` row with the old key
and encrypts it again with the new one, in place — the file is not replaced, so
the container's bind mount stays valid — and a wrong old key aborts before
anything is written. Then run `docker compose up -d --force-recreate` so the
server starts with the new key. `rekey(old, new)` takes any pair of keys for other
cases.

| Endpoint | Purpose |
|---|---|
| `GET /api/layout/{device_id}` | the device's saved layout (`layout: null` = default buttons) |
| `PUT /api/layout/{device_id}` with `{layout, ts}` | save it; an older `ts` never overwrites a newer record |
| `DELETE /api/layout/{device_id}` | back to the defaults |
| `GET /api/level/{n}` | level `n`'s data and build formula (series 2) from the `levels` table, AES-256-GCM encrypted under the key of `GET /api/levels/key` — `{id, iv, ct}`, never plain text; 404 for a level the database does not hold. Only an unlocked stage asks for it (see [Payment page](#payment-page-locked-stages)) — the public build has none yet |
| `GET /api/levels/key` | the AES-256-GCM key the game encrypts its level cache with (asked for together with the level above) |
| `POST /api/proplay/run` with `{address}` | register the promoter's EVM wallet (EIP-55: mixed-case input must carry its checksum), write its build folder `builds/<address>/` and answer `{address, balance}`; one build a minute per address (422 `invalid EVM address`, 429 `too many builds`) |
| `POST /api/proplay/visit` with `{device, address}` | a promoter's build reports its device at start and every minute while open: the device counts as a **referral** of that promoter and as **online** for 120 s after each report (422 `invalid device id`, `invalid EVM address`) |
| `GET /api/proplay/stats/{address}` | the record of that address: `{address, balance, share, referrals, online, purchased}` (zeros and `share` 50 for an address that never ran) — what the ProPlay page shows instead of the balance alone |
| `GET /api/proplay/file/{address}/web` | that promoter's web build, from `builds/<address>/shadow-step.html`: the public `dist/shadow-step.html` with the address embedded as `SS_REFERRER` (a folder that is missing, or older than `dist/`, is rebuilt on demand) |
| `GET /api/proplay/file/{address}/apk` | the public `dist/shadow-step.apk` as is, from `builds/<address>/` — a personalized APK would have to be re-signed, which the server image has no toolchain for |

The `levels` table (`id` = level number, `data` = the level's fields as JSON
without `name`, `updated_at`) is filled by hand — the series 2 levels 11–20 are
committed in `server/shadowstep.sqlite`, and the server reads that file. The
cache key is derived from `LEVEL_CACHE_SECRET` in the root `.env` (set a long
random string so caches survive restarts); without it every server process
starts with a fresh random key, and caches written under an older key simply
fail to decrypt and are fetched again.

**ProPlay** (the promoter program of the title, `src/ss_part4.js`) uses the
`promoters` table of the same database: `address` (EIP-55 form — the referral
code of that promoter's builds), `balance` (micro-USDC), `built_at` (server
time of the last RUN), `share` (the promoter's percent of a purchase made
inside its build — 50 by default, the owner may raise it per promoter by
editing the row), `purchased` (micro-USDC the promoter earned from its
referrals' purchases so far = paid out + balance: a purchase counts once it has
reached the full price — a surplus stays the owner's, a shortfall waits for the
rest — and the share is taken of that price alone), `proxy` (the promoter's
payment proxy address: the address of the key `keccak(WALLET_PRIVATE_KEY ":"
address)`, so the owner can always derive that key again and collect the
payments made inside that promoter's build; `''` while `WALLET_PRIVATE_KEY`
— the deposit wallet's key, kept in `.env` only, never in `env.example` — is
not set), `updated_at`. The `referrals` table holds one row per device that
opened a promoter's build: `device_id` (the game's `ss_tdev` id),
`address` (the promoter whose build it opened last), `first_seen`,
`last_seen`. A promoter presses RUN with an EVM wallet
address, `POST /api/proplay/run` registers it and writes the promoter's folder
`server/builds/<address>/` — `shadow-step.html` with the address as
`SS_REFERRER` and the public `shadow-step.apk` — and the page links the
downloads (`WEB VERSION (ZERO INSTALL)` with the HTML5 mark, `ANDROID (APK)`
with the Android robot — inline SVG), which the two `file` endpoints serve
from that folder. A promoter's web build reports its device (`POST /api/proplay/visit`) at start
and every minute while open, so the public build (`SS_REFERRER` empty) and the
APK — the public one, handed out as is — report nothing. The ProPlay page
shows the record of the entered address (`GET /api/proplay/stats/{address}`,
kept in the cache `ss_ppstats` for the next visit): balance, share, referrals,
the ones online now and what it earned — under the downloads, explained by its
third fact card `STATISTICS`. Both builds
come from `dist/`, which `docker-compose.yml` mounts into the server read-only;
the build folders are gitignored run-time files.

**Database changes go into the file, never into code:** when a change needs a
new table or column, the committed `server/shadowstep.sqlite` itself is changed
(the columns added with `ALTER TABLE … ADD COLUMN`, a table created by the
server's own models) and delivered — no migration function, script or start-up
code is written for it, and the rows already in the file stay untouched.
`create_all_tables()` still creates a table missing from an older copy of the
file at start-up, but never a column: a copy with its own data needs the same
`ALTER TABLE` statements, run by hand.

## Payment page (locked stages)

The ten **series 2** stages are paid content of the public build: every one of
them is **locked**. Their stage cards show a lock between the number and the
name, and a click — `NEXT LEVEL` after stage 10 included — opens the
**payment page of the series** (`#payPanel` in `src/ss_part1.html`; the `PAY`
constant and `showPay()` in `src/ss_part4.js`): one payment unlocks the whole
series, so any of its stages opens the same page, titled `UNLOCK LEVELS 11-20`
with the series name. In the flat card rhythm of the ProPlay page:

- one **light card** — the **QR code** of the recipient wallet (an embedded
  bitmap of the game, a data URI in the markup, 872 px square, it decodes to
  the wallet address), the price `2 USDC (POLYGON)` with the **token logo**
  in front of it (the second embedded bitmap: a 128 px data URI in the CSS,
  `.tok`; the ProPlay payout hint shows the same logo beside `USDC`) and the
  recipient wallet `0x05120b2bF9a11AadBd0267466Eb41E874A8E4be1` (`SEND TO`),
  so the code visibly belongs to that address. A **copy icon** at the right of
  the label copies it (the clipboard API where the page may use it, a hidden
  field + `execCommand` elsewhere — a WebView) and turns into a tick with
  `COPIED` beside it for two seconds; a tap on the address selects it whole;
- the **payment status** box: `PAYMENT STATUS · WAITING FOR PAYMENT`;
- the three rules: `TOKEN CONTRACT` — the USDC token contract
  `0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359` as plain text (USDC on
  Polygon only, another token cannot be detected): an explanation only,
  without a copy button; `CONFIRMATION` — once the payment is confirmed in
  5 blocks, the lock of the series opens automatically; `ALREADY PAID?` —
  cleared the game cache? No need to pay again, just open the game online
  and the lock opens;
- `BACK`, to the stage list the click came from.

**This is the appearance only.** The server-side payment check is not built
yet: the page requests nothing, the status never changes and no stage unlocks
in the public build. `lvStart()` is the path an unlocked stage takes once that
check exists. The private editions embed the series 2 data: their cards carry
no lock and a click starts the stage. Layout: the light card with the status
box under it, the three rules below; the QR sits beside the price and the
address (above them on portrait phones), and on landscape phones the status
box moves up beside the light card so the rules keep one row — everything is
in view from a 640×360 landscape phone up to a desktop window; only portrait
phones scroll inside the card, like the ProPlay page.

Series 2 data is **encrypted all the way into the game**: the server answers
`GET /api/level/<n>` with AES-256-GCM ciphertext (`{iv, ct}`) under the key of
`GET /api/levels/key`, a key the game keeps in memory for the session only — it
is written neither to the cache nor anywhere else on the device. In the public
build every series 2 stage is locked (see Payment page), so nothing asks for a
level until the server checks the payment; the mechanism below is the path an
unlocked stage takes. The game's
level cache (`ss_lv2` in `localStorage`) is the one place series 2 data touches
the device, so it holds exactly that encrypted record: neither a captured
answer nor the cache alone can build a level. On a later session the game asks
the server for the key again and opens the cache locally (no level
re-download); without the server the cache stays ciphertext and cannot build a
level. The module lives in `src/ss_part4.js` ("server levels"); without Web
Crypto (no secure context) a series 2 stage cannot load at all — nothing is
ever requested, received or written in plain text.

`device_id` is a random id the game keeps in its cache (`ss_tdev`, 16–128 chars
of `[A-Za-z0-9_-]`); a layout is validated button by button (`x`, `y` in 0..1,
`s` in 0.3..4, ids of `[A-Za-z]{1,8}`). The server address and key are never
written into the source: `scripts/build.sh` reads them from the root `env.example`
(a value in `.env` wins) and builds them in at the `//__SS_API__` marker
of the layout module in `src/ss_part4.js` — the series 2
level requests go through the same ones: `SS_API` (empty
= the page's own origin when the game is served over http(s); an `https://` URL
must be set for copies opened from a file — the APK — otherwise the sync is off
and only the cache is used) and `SS_API_KEY` (sent when non-empty). The sync is
best-effort: series 1 is fully playable offline, the cache alone restores the
layout, and the APK declares the `INTERNET` permission for exactly this and
the series 2 level requests.

## Timing

The simulation runs at a fixed 60 Hz: every animation frame adds the real
elapsed time (capped at 50 ms) to an accumulator and drains it in `TICK`
steps, so the level clock, physics, hazards and shadow recordings stay in
lock-step at real speed on any refresh rate (30–240 Hz) and across frame
drops — times and scores are comparable on every display.

## Level intro, death message and wall signs

Every stage opens with an **intro card**: `LEVEL n: <name>` plus the level's
`hint`, on a dark veil (`DIM` in `src/ss_part4.js`: 90% black, so 10% of the
stage stays visible) so both read clearly. It stays fully visible for 1.6 s
and then fades out over 0.4 s (`INTRO_HOLD` / `INTRO_FADE`). The run starts
only once the card has faded out completely: the level clock, physics, hazards
and shadow recordings all stay at zero until then — the intro is drained in the
same 60 Hz ticks, so it lasts the same on any refresh rate. Jump/record presses
made during the card are discarded (held direction keys carry over), pause
freezes it and `R` restarts it. The bottom hint bar (`#hint`) is no longer
shown at level start; it only carries in-run feedback such as the recording
messages.

The **death message** (`YOU KILLED YOURSELF` …) is drawn over the same veil:
while the player is dead the canvas is dimmed with `DIM`, so the message reads
clearly while the stage stays visible behind it; the veil is gone as soon as
the level restarts.

**Wall signs** (`txt`) sit only in empty parts of the stage: none overlaps a
platform, spikes, gems, the EXIT label, another sign, the intro card's text or
any hazard — including the sampled swing of pendulums/rotors and laser beams,
which is why series 2 keeps its two signs in the top band above the pivots and
crusher heads. Where the gaps between hazards are narrower than the text
(level 12: three full-height lasers), a sign is split over two lines.

## The twenty levels

Series 1 — *First Steps*

| # | Level | Par | Mechanic |
|---|---|---|---|
| 1 | Hello Shadows | 15s | walk, jump; safe shadow recording intro |
| 2 | First Shadow | 20s | periodic lethal shadows, 6s behind — keep moving |
| 3 | No Standing | 20s | 5s delay + spikes; short hop by releasing Space early |
| 4 | Team Up | 25s | record a shadow with E to hold the door — shadows are friendly here |
| 5 | Treasure Box | 30s | prototype finale: 4s delay, 3 gems gate the exit |
| 6 | Rolling Shadow | 20s | first **saw**: patrol blade on the floor, two routes past it |
| 7 | Crusher Hall | 25s | three **crushers** with different rhythms + spikes between |
| 8 | Laser Gap | 25s | first **lasers**: blinking beams gate crossings; 2 gems |
| 9 | Gauntlet | 30s | saws + laser together, 4s lethal echoes, platform climb |
| 10 | Final Trial | 35s | everything combined, 3s echo delay, 3 gems — hardest |

Series 2 — *Deeper Shadows* (every stage keeps the lethal echoes close, adds
a sentry bolt stream along the floor or at head height, and phases its
gates independently of each other; the stages are **locked server levels** —
only their names are public, the data lives in the server database; in the
public build they are locked behind the payment page)

| # | Level | Par | Mechanic |
|---|---|---|---|
| 11 | Pendulum Pass | 45s | first **pendulums** under low ceilings, two saws, bolts to hop |
| 12 | Under Fire | 55s | three laser gates, bolts at both heights, downward sentries |
| 13 | Stalactite Halls | 60s | first **falling spikes** under every ledge, three crushers, climb |
| 14 | Minefield | 55s | first **mines** between two laser gates, head-height bolts |
| 15 | Spin Cycle | 65s | first **rotor beams** over the gaps, laser gate, climb |
| 16 | Crossfire | 65s | bolt crossfire + two pendulums under ceilings; 2 gems |
| 17 | Collapse | 70s | falling spikes, rotor over the gap, two crushers; 2 gems |
| 18 | Deadlock | 75s | mines, bolts at both heights, pendulum, two lasers; 3 gems |
| 19 | Gauntlet II | 80s | saws, bolts, rotor, spikes, lasers, 2.5s echoes; 3 gems |
| 20 | The Last Step | 90s | every hazard, 2s echoes; 4 gems |

Difficulty ramps with the level number: later levels combine more hazards,
shorter lethal-echo intervals, gem requirements and tighter par times. The
old best-run "ghost" (a dashed figure that froze in place once you passed
your best time) was removed — it looked like a stuck shadow; lag echoes
alone carry the race-your-past mechanic.

## Repository layout

```
src/                  game source (four parts, concatenated by build.sh)
  ss_part1.html       markup + CSS (HUD, panels, flat touch buttons, layout editor bar)
  ss_part2.js         constants, synth audio, input, levels manifest slot
  ss_part3.js         physics, shadows, collisions, recording
  ss_part4.js         rendering, panels, save system, main loop, touch-layout editor, server levels, ProPlay, payment page
  levels/             per-level components + manifest (see above)
scripts/
  build.sh            concat parts + inject levels -> dist/shadow-step.html (PRIVATE=1: + series 2 data -> dist/shadow-step-private.html)
  build_apk.sh        full APK build (compile/dex/package/align/sign; PRIVATE=1 -> dist/shadow-step-private.apk)
  fetch_android_tools.sh   minimal Android toolchain download (run once)
  run_web_tests.sh    119-case headless suite (agent-browser or any headless chrome)
  run_tests.js + ss_test.js   driver and the gameplay test cases
android/
  app/                manifest, res/ (launcher icons, strings), src/ (MainActivity.java)
server/               FastAPI API + database: touch-button layout sync, series 2 level data, ProPlay promoters (see "Server")
  builds/             gitignored run-time folders, one per promoter address (<address>/shadow-step.html + .apk), bind-mounted into the container and kept out of the image by server/.dockerignore
docker-compose.yml    Compose file for the server: builds server/, hands env.example/.env to the container as environment variables, bind-mounts the database file and server/builds into it
env.example           committed env values (DB_CRYPTOGRAPHY_KEY, SS_API, SS_API_KEY); an untracked .env beside it overrides them
dist/                 final artifacts (single-file HTML and APK; the gitignored private editions are built here too)
```

The launcher icon is minimal and monochrome: a white runner with its gray
echo on a black background, matching the game's palette. It uses the
standard Android adaptive-icon structure — vector drawables
(`drawable/ic_launcher_{bg,fg,mono}.xml`), a `<monochrome>` layer for
Android 13+ themed icons, and legacy PNGs at every density bucket
(`mipmap-mdpi..xxxhdpi`, 48–192 px). The old PNG-only icon drew thin,
low-contrast lines that became invisible at launcher sizes (it looked like
"only a background color") and had no themed-icon support. Generator
scripts for it are one-off tools and stay **out of the repo** — only the
generated PNGs under `android/app/res/` are versioned. The same glyph —
white runner with gray echo — is reused for every other mark the game
shows: in-game menu logo and browser favicon, so the app presents one
identical icon everywhere.

## Development rules (humans and AI agents)

In short: never edit `dist/` directly (fix the source and rebuild); never
change physics without consciously updating the tests; UI icons stay inline
SVG (the payment QR code and the token logo are the two embedded bitmaps, data URIs); the visual
style stays flat and strictly minimal — pure black
backgrounds, fully opaque black menus (only in-game overlays like the HUD,
touch buttons and hints are transparent), monochrome art (white/grays) with a
single red accent used only where distinction is essential (spikes, deaths,
locked exit); no glow, shadows, gradients or blur. **The complete, binding agent
instructions live in [AGENTS.md](AGENTS.md)** — read them before any change;
they change only with the owner's explicit approval.

## License

MIT — do whatever you want, attribution appreciated.
