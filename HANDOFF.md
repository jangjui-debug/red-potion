# Red Potion (붉은 물약) — Handoff

Read this first. It should get a new session (human or AI) working in about five minutes.
Last updated: 2026-12-15, at **v2.27c**.

## What the game is

A single-player action RPG with the feel of a classic Korean MMORPG (original IP only: no names, art or systems copied from any existing game). It runs in the browser, is tested phone-first, and is headed for Steam and later a small channel-based MMO.

Two pillars decide every change:
1. **Hit feel:** big, snappy attacks with hit-stop, knockback and sound.
2. **Chugging red potions to survive:** monsters always come in large hordes; you tank them by drinking potions nonstop. Balance target: "barely survive on potions."

The current direction is a **guild-master idle game**. You hire adventurers at HQ, send them to auto-hunt fields and dungeons (with aims such as gold, rare gear or wide sweep), and can switch the camera to any of them and play by hand. A "small strip" view (for idling at work) and offline progress exist.

The owner writes in Korean, plays-tests on a phone, and decides direction. Wording in game and in notes is plain Korean.

## Folder layout

Root: `/Volumes/Workspace/게임작업/rpg/붉은물약` (external SSD; `~/Desktop/Workspace/games` is a symlink to `/Volumes/Workspace/게임작업`).

| Folder | What | In git? |
|---|---|---|
| `game/` | **The game.** `index.html`, `js/` (code), `art/`, `css/`, `tools/` (headless checks), `v*_변경내역.md` (per-version change notes, Korean) | yes (screenshots in `game/검사화면*` ignored) |
| `docs/design/` | Design docs and work orders (`설계_`, `명세_`, `지시서_`, `기획서_`, `업무분장.md`…). Newest D1/D2/help docs are `설계_*_안티.md` | yes |
| `docs/design/early-orders/` | Week-1 work orders (v0.4–v0.22) and parked orders | yes |
| `docs/reviews/` | Reviews, audits, analyses, phone test sheets | yes |
| `docs/ideas/` | Idea notes 01–… with Claude/Codex/Antigravity opinions and the decisions made | yes |
| `docs/research/` | Research notes (hit feel, art pipeline, 3D) | yes |
| `docs/balance/` | Balance principles, old Codex balance passes, **`밸런스_나중_목록.md` = numbers deliberately left for a later balance pass** | yes |
| `tools/` | Build/art scripts: `build_web.py` (web bundle), `pixel_patch.py`, ComfyUI (`comfy/`), Blender/3D (`blender/`, `3d보조/`), agent prompt scripts (`ask_agy_*.sh`), **`run-tests.sh`** | yes |
| `desktop-strip/` | Mac "small strip" app draft (Swift) | source only |
| `art-source/` | Art originals: AI/3D pipeline (`새그림판/`, 7 GB), reference images, concepts, world map, knight FBX | **no (local only, large)** |
| `archive/` | Old agent logs, 322 agent sandbox copies, 307 version snapshots (`backups/`), old builds. Nothing here is needed to run or build. `archive/MOVES.txt` lists where every file came from | **no (local only)** |

## Running and testing

- **Play locally:** open `game/index.html` in a browser (Safari/WebKit is the reference). Phone tests use the web build.
- **Web build:** `python3 tools/build_web.py` (bundles small art into data URIs). Publishing to the owner's web address is done only when the owner asks.
- **Headless checks:** each `game/tools/v*.js` is a self-contained check run with macOS JavaScriptCore, from inside `game/`:
  `"/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc" tools/v227-wide.js -- .`
- **All checks:** `tools/run-tests.sh` from the root (about 40 min, 8 in parallel). It prints only failures outside the known list.
- **Known failures (not regressions):**
  - `*-phone`, `v103`, `v108-*`: these need `osascript`/WebKit, not jsc.
  - `v158-party-line`, `v176-skills`, `v186-horde-cave`, `v196-laps`: already failing before v2.27.
  - `v174-horde`: a timing check that can fail under load; rerun it alone.
- **Screenshots:** `tools/snap_game.js` (osascript + WebKit). Gotcha: WebKit won't load art through a symlink outside the page folder.

## Who does what

- **Claude:** writes the code directly (since 2026-12-14).
- **Antigravity (`agy` CLI):** design docs, analysis and code review. It writes to `docs/design/` or `docs/reviews/` and never edits code.
- **Codex:** resting to save usage. Use it only when the owner asks, and only for large code jobs.
- **ComfyUI server** on the home network does pixel art; the Codex image tool was used for cute character sheets.

Workflow per version:
1. Back up (now: a git commit).
2. Implement.
3. Write or extend a `game/tools/vXXX-*.js` check.
4. Run all checks.
5. Write the change note, add one line to `Updates.md`, and commit.

Keep balance numbers as "first values" and log them in `docs/balance/밸런스_나중_목록.md`: systems first, balance later in one pass.

## Current state (v2.27c)

- **Done today:** dungeon engine (many instances per world, parties enter together, boss help with mid-dungeon joining), deep 10-floor dungeon, and two **wide dungeons** (Steppe "검은갈기 약탈 야영굴" with 1 floor, Plateau "옛 난쟁이 대채석장" with 2 floors), plus the "wide sweep" auto-hunt aim and HQ dispatch. All checks pass apart from the known list.
- **Not uploaded:** v2.27 is not on the web build yet.
- **Not seen on a real screen:** the wide dungeons were checked headless only (no screenshot).
- **Open items from D2** (`docs/design/설계_D2_광역던전_작업지시_안티.md`):
  - steppe totem-gate prop at the entrance
  - `dungeons.quarry.wins` on boss kill
  - the 4-room/24-adventurer perf check `m227b`
  - real-phone FPS and heat
- **Odd result to look at:** in `game/tools/v227c-wide-auto.js`, changing the party level (40 → 16) gave identical results. Check that level is actually applied before using that test for balance.
- **Next on the roadmap:** D3 and later in `docs/design/설계_던전고도화_안티.md` (raids, rifts, 15 dungeons per land). Balance pass later.

## Gotchas

- The game folder is on an external SSD; if `/Volumes/Workspace` isn't mounted, nothing works.
- `game/js/game.js` is ~2 MB; search with grep, don't read it whole.
- Static check `v202-caves.js` scans `CaveGround`/`caveRelief` code **and comments** for `S.p`, `Date.now`, `Math.random`, and red hex colors. Red and dark orange are reserved for the player's potions; enemy and warning colors are teal `#73edce`, purple `#c77dff`, gold `#ffd166`, green `#9be37a`.
- ComfyUI scripts in `tools/` read the server address from `COMFY_URL` (e.g. `export COMFY_URL=http://<host>:8188`); the real address is kept out of the repo.
- `docs/ideas` and `docs/design` are in Korean; the owner calls Claude's teammates "코덱스" (Codex) and "안티" (Antigravity).
