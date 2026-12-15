# Red Potion (붉은 물약) — Handoff

Read this first. It should get a new session (human or AI) working in about five minutes.
Last updated: 2026-12-15, at **v2.34e**.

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
| `archive/` | Leftovers kept after the 2026-12-15 cleanup: `agent-logs.zip` (old agent logs), `work-orders/` (instruction files from 174 old agent jobs), `work-copies/작업_픽셀_*` (raw art output), `backups/` (art originals + last few code snapshots), `old/` (old builds). `MOVES.txt` lists where every file came from. Nothing here is needed to run or build | **no (local only)** |

## Running and testing

- **Play locally:** open `game/index.html` in a browser (Safari/WebKit is the reference). Phone tests use the web build.
- **Web build:** `python3 tools/build_web.py` (bundles small art into data URIs). Publishing to the owner's web address is done only when the owner asks.
- **Headless checks:** each `game/tools/v*.js` is a self-contained check run with macOS JavaScriptCore, from inside `game/`:
  `"/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc" tools/v227-wide.js -- .`
- **All checks:** `tools/run-tests.sh` from the root (about 40 min, 8 in parallel). It prints only failures outside the known list.
- **Known failures (not regressions):**
  - `*-phone`, `v103`, `v108-*`: these need `osascript`/WebKit, not jsc.
  - `v174-horde`, `v176-skills`, `v177-fieldskills`: timing checks that can fail under load; rerun them alone.
  - (v158, v186 and v196 were fixed in v2.29b: their expectations predated later game changes.)
- **Screenshots:** `tools/snap_game.js` (osascript + WebKit). Gotchas: WebKit won't load art through a symlink outside the page folder; optional art loads on first use, so wait and draw again before capturing; name labels are on a separate canvas and don't show in the capture.

## Who does what

- **Claude:** writes the code directly (since 2026-12-14).
- **Antigravity (`agy` CLI):** design docs, analysis and code review. It writes to `docs/design/` or `docs/reviews/` and never edits code. Headless `agy -p` cannot ask for tool permission, so paste the needed docs and code excerpts into the prompt and tell it to use no tools (as `tools/ask_agy_*.sh` do); auto-approving all its tools was refused.
- **Codex:** resting to save usage. Use it only when the owner asks, and only for large code jobs.
- **ComfyUI server** on the home network does pixel art; the Codex image tool was used for cute character sheets.

Workflow per version:
1. Back up (now: a git commit).
2. Implement.
3. Write or extend a `game/tools/vXXX-*.js` check.
4. Run all checks.
5. Write the change note, add one line to `Updates.md`, and commit.

Keep balance numbers as "first values" and log them in `docs/balance/밸런스_나중_목록.md`: systems first, balance later in one pass.

## Current state (v2.29a)

- **Done:** dungeon engine, deep 10-floor dungeon, wide dungeons, wide-sweep auto-hunt (D1–D2, closed in v2.28). **D3a (v2.29a):** six outer-land dungeons — desert `desert_pyramid` (deep 10), canyon `canyon_gorge` (delve 4, no gatekeepers/lifts), taiga `taiga_frostroot` (wide 2), swamp `swamp_sunken` (deep 9), ice `ice_citadel` (deep 10), jungle `jungle_temple` (wide 2); field entrances (taiga/swamp reuse the old cave mouths in horde mode); auto-hunt and HQ send screen for all of them; gear tiers 1–4 (`DATA.GEAR_TIER_TABLE`; tier 1 unchanged). Checks `game/tools/v229a-d3a-dungeons.js` and `m229a-d3a-perf.js`.
- **Web build:** v2.29g uploaded 12-15 (artifact version `1797291184-2a19`, 5 changed files). v2.29f was played on the owner's phone the same day; v2.29g holds the fixes from that test.
- **Screens:** Mac WebKit screenshots of the steppe totem gate, desert and ice entrances, and inside the steppe/plateau wide dungeons, desert pyramid and jungle temple (no errors). Wide floors look bare, and the pyramid and temple reuse grey crypt tiles; worth an art pass when ComfyUI is free (the owner's ComfyUI PC is busy for now).
- **Not done in D3a:** each new entrance sits at (22.5,14.5) in its land (walkable in all four; not hand-picked); the "(N티어)" tag on gear tiles was added after the last full test run.
- **Owner decisions (D3):** basin deep stays the 10-floor crypt (no 해골 첨탑 for now); canyon delve uses existing aims via the HQ land choice; tier prefixes 단련/흑철/고대.
- **D3b:** work order `docs/design/설계_D3b_작업지시_안티.md` (boss special gear per dungeon, 토벌 인장 seals). Its recipe keys were outside the excerpt it saw, so its pool table names recipes by material and effect, marked 추정 (estimate); map them to real `KNIGHT_GEAR.recipes` keys when implementing. Two owner questions in its section 8 (asked 12-15, waiting). **Done in v2.29c:** boss special gear for tier 2+ dungeons (`DATA.DUNGEON_SPECIAL`, real recipe keys; check `v229c-boss-special.js`). **Done in v2.29d:** 토벌 인장 seals (`DATA.DUNGEON_SEAL`, per adventurer in `p.res.dungeonSeal`, cap 30; run flag `c.sealRun`) and basin specials on seal runs; owner chose the recommended answers. Left out on purpose: the +25% monster count (it touches room-clear rules in all three dungeon engines). Next: D3c — work order `docs/design/설계_D3c_작업지시_안티.md` (checked against guild_hq.js: same-land workers already take dungeon parties up to 24; applyPolicy sends every dungeon aim to the basin). It splits D3c-1 (HQ dungeon cards, level-based dungeon choice in policies, keep policies within the worker cap; guild_hq.js only) from optional D3c-2 (remote 4th-land dungeon passengers). Owner chose the recommended answers. **D3c-1 done in v2.29e** (guild_hq.js `bestDungeonFor`/`planPolicy`, send-screen cards; check `v229e-d3c-hq.js`). D3c-2 is on hold, so D3 is closed; next is D4 (raids), not yet ordered. v2.29f fixed all 12 findings of Antigravity's review of v2.28–v2.29e (`docs/reviews/검토_v2.28-v2.29e_안티.md`). v2.29g (owner's first phone test): a party stuck at `대기(붉은샘 분지 정원)` — `startWorker` now opens a second worker on a full land when slots remain, else moves field parties into that land's dungeon; check `v229g-hq-overflow.js`. Also: basin dungeon aims now walk to the nest entrance (`autoHuntApi.nestEntry`). Known limit: a *viewed* leader's party can't follow into dungeons, because the foreground cave is single-actor (`w.horde`); multi-actor rooms (`w.instances`) exist only in workers. The HQ card says so. Making the foreground render instances would be the real fix (not started). v2.29h: `payShare` turns loot-bag gear that doesn't fit a full gear bag into ash (it used to vanish); check `v229g-bag-full.js`. Not uploaded yet. D4 raid work order from Antigravity: `docs/design/설계_D4_작업지시_안티.md` (D4a waste_smelter skeleton → D4b caldera/altar → D4c HQ polish; raids only in workers, viewing auto-switches away; two owner questions in its section 7, asked 12-15). Owner answered 'recommended' (return to the previous task; Lv22/30/38 ladder). **D4a done in v2.30a:** raid dungeon `waste_smelter` (`kind:'raid'`, `DATA.RAID_RULES`, ★ gear `it.raid=1` via `DATA.RAID_GEAR_BONUS`), aim `raid` (lead gathers at the entrance, other leaders attach as raid helpers through `AutoHunt.raidSetup`/`raidLink`; `raidDone` ends it after one run), HQ call-up in the send screen (`GuildHQ.raid`, `st.raid`/`st.raidCd`/`st.raidLog`); checks `v230a-raid-core.js`, `v230a-raid-hq.js`. **D4b done in v2.30b:** `volcano_caldera`, `jungle_altar` (land `raidSite` entrances), raid boss mechanics as `DATA.RAID_BOSS_PHASES` (existing boss parts only; ventPillars stun and shield-break-by-adds replaced by simpler parts), `RAID_RULES.bossHpMul` 30 (boss fights 1.7–3 min at recommended level, nobody falls yet), auto-hunt `dodge` out of boss warnings, HQ raid picker; checks `v230b-raids-all.js`, `v230b-raid-hq.js`. D4c also landed in v2.30b (status line with floor / boss % / survivors from `sim_worker.js` `raidInfo`, banner at the top of the HQ, phone layout checked; check `v230c-raid-status.js`). D4 is done. New warning effects paint a faint base colour first (`TELE[tone].base`); old draw-order checks look for it. Codex review of v2.30a–b running (12-15). Also in v2.30a: fixes for Codex's review `docs/reviews/코덱스_검토_v229g-h.md` (P3 items deferred). Codex survey of making the viewed leader's party follow into dungeons: `docs/design/조사_보기던전_파티동행_코덱스.md` (doable, large; on hold). Owner asked (12-15) for nicer charge-line and area warnings: done in v2.30a with `telegraphLane`/`telegraphCircle` (game.js; used by `drawChargeWarnings`, `drawDungeonLane` with progress, and boss circle warnings); mockup via `GAME.dev.teleDemo`; waiting for the owner's feedback on colours/sizes. **D5 (next big chunk):** Antigravity's direction proposal `docs/design/설계_D5_방향제안_안티.md` — reward uses first (D5a workshop → D5b equip from HQ → D5c option reroll → optional D5d), then D6 guild growth, then D7 the first full balance pass; owner chose the recommended answers (12-15; craft picks weapon/armor). **D5a done in v2.31a:** `DATA.HQ_WORKSHOP`, guild_hq.js `GuildHQ.workshop` (`st.hqRes`, `st.raidClears`, raid clear delivery in `finishRaid`, craft into `st.stash`, salvage storage gear with a second tap for ★/+5, 'collect' takes ash and raid mats only from idle adventurers' saves, the viewed one, and the storage); check `v231a-workshop.js`. **D5b done in v2.31b** (work order `docs/design/설계_D5b_작업지시_안티.md`, owner chose recommended: ★ swapped by score, bulk breakdown skips only ★/+5/locked): `KnightGear.equipDirect`, worker message `equip` → `equipped` (gear changed inside the worker, hunting continues; worker status now carries `gear`), guild_hq.js `GuildHQ.equip` (viewed = foreground, resting = edits `a.blob`, working = worker message; storage settles only on the reply; raid members locked), ⚔ gear sheet per adventurer, guild hand-out and bulk breakdown in the workshop block; checks `v231b-hq-equip.js`, `v231b-worker-equip.js`. Known edge: if a worker replies after the 5 s timeout, the storage is still settled then. **D5c done in v2.31c** (work order `docs/design/설계_D5c_작업지시_안티.md`, owner chose recommended: material picked automatically, precise costs ash 4/8/15 + 1 material): `KnightGear.temperCandidates/rollTemper` take an optional `{highHalf:true}` (no opts = unchanged), guild_hq.js `GuildHQ.temper` with one pending choice `st.hqTemper` (that item is locked from salvage, bulk salvage, equip and other rerolls), '⚒ 옵션 재련' sheet from the workshop block; check `v231c-hq-temper.js`. Also in v2.31c, at the owner's request: reroll animation `game/js/temper_fx.js` (`TemperFX.play`, canvas anvil scene + slot reel + result tier; no image files; SFX `temperHit/temperTick/temperReveal` in game.js), called from ui.js `temperShow` (blacksmith) and guild_hq.js `temperFx`; check `v231d-temper-fx.js`. Offscreen WebView snapshots don't run requestAnimationFrame — shim it with setTimeout to preview. Owner wants real pixel art and motion for it once ComfyUI is free (12-15; step 2 — anvil, hammer, glowing gear frames layered on the canvas scene; add to the ComfyUI art-pass list). D5 is done; Antigravity suggests skipping D5d and going to D6 guild growth (workshop upgrades become an HQ building there). Uploaded to the web 12-15 as artifact version 1797299808-18b5 (v2.30b–v2.31b together); v2.31c uploaded as 1797300931-e08b. **UI split (owner request 12-15):** research `docs/research/연구_UI_창분리_Claude.md` (+ Antigravity `연구_UI_창분리_안티.md`, mockups `docs/research/ui_mockups/`); plan U1 frame → U2 blacksmith → U3 guild hall → U4 command post → U5 board/potion/treasure → U6 hero ledger → U7 ComfyUI art. Owner said go (shop tabs split into places, blacksmith first). **U1+U2 done in v2.32a:** `#shop` is a "place" window — `.place-scene` room art + name (`placeHead`/`PLACES` in ui.js), the `.shop-tabs` buttons moved to a bottom route strip with pixel icons (`#pi-*` SVG symbols in index.html), potion shop/alchemy/depot share 물약방 with a tool row `#potion-tools`, forge tool tabs and one big hammer button; `#shop-close` now sits in the scene header; check `v232a-place-phone.js` (osascript). Owner decisions for U3: every auto-running party must be visible at once (the point of the idle game) — make a separate **auto-play status board** (all parties live), and keep the guild hall for recruiting/roster. Owner then chose the existing side-scrolling summary strips (hq_live.js), not full live rendering, with more realism and real optimization. **Done in v2.33a:** HQ opens on the status board (`hqRoom` 'board'/'manage', `renderBoardHQ`, `boardTick` updates text/bars in place every 0.5 s); hq_live.js has a baked ground strip cache, per-member events (hit/potion/level/drop), boss sprite + HP bar from `liveState().boss`, skips offscreen/hidden, half rate above 4 visible strips; check `v233a-board-phone.js` (offscreen WebView reports `document.hidden` = true — the check overrides it). **v2.33c:** HQ rooms `ROOMS` board · roster · hire · stock · fac (bottom bar `hq-rooms`); roster cards no longer carry live strips. **v2.33d:** roster is a ledger (`ledgerRow`, tap row → `rexp` opens its tools). **v2.33e:** defense sheet is the 지휘소 (castle plan with gate pieces in `#defense-gate-tabs`, drawer rooms `defenseRoom` forge/towers/gate; phone checks use `defRoom(k)`). Antigravity's hard defense design `docs/design/설계_찐디펜스_지휘소_안티그라비티.md` (D-1..D-4, 4 owner questions) and the siege-AI design `설계_공성몬스터AI_안티그라비티.md` (owner: all 7 questions "추천대로"; order AI-1 → AI-2 → D-1 …). **v2.34a = AI-1:** wall is 8 sections `w.segs` (fractions; `w.hp` stays the source others write, `syncSegs` spreads the difference), `breachSeg` picks the breach side, `slotCollapsed` stops towers on a fallen section, ogres/bombers switch to wall sections when the gate is crowded (`D.WALL.seg`). **v2.34b = AI-2:** squads `sg.squads` with `squadThink` every 3 s (`D.SIEGE_PLANS`), plans GATE_RUSH / WALL_BREAKER / TURRET_SNIPE / WEAK_FLANK (`m.flankSide` = new front side; siegeStep uses `fs`). Headless siege checks must keep the hero alive — a dead hero freezes all fronts (`frontClock`). Codex review of v2.31a–c (`docs/reviews/코덱스_검토_v231a-c_공방장비재련.md`): all 10 fixed in v2.34c (`vaultPush` after HQ edits, `viewBusy`, `hqLock`, `eqWaits` per-request settle). **v2.34d = D-1:** `scoutReports/drumCall/repairAll` (game.js near marchReports), scout card in ui.js `renderScoutCard`. **v2.34e = AI-3:** specials via `armSpecial`/`mixSpecials` (game.js block before squad AI), per-front `updateSiegeKit`, drawing `drawSiegeKit`. Codex review of v2.34a–d and Antigravity AI-4/D-2 number tables were started 12-15 (scratchpad cx9_out.md / agy_ai4_out.md). Next: D-2, then AI-4. Codex raid review fixed in v2.33a (`docs/reviews/코덱스_검토_v230a-b_레이드.md`); Codex runs must use `< /dev/null` or they hang waiting on stdin. **v2.33b:** the six old phone checks (v185, v187, v205-sheets, v206a, v206b, v208a) pass again — they now load index.html without `guild_hq.js` (the HQ covers the start screen); run osascript checks with `< /dev/null`.
- **Balance notes:** new first values for the six dungeons and gear tiers are in `docs/balance/밸런스_나중_목록.md` (tier 4 gear scores ~3.7× tier 1).
- **Not measured yet:** real-phone FPS and heat.

## Housekeeping (every session)

These keep the project readable after a crash or a fresh start. Do them as part of the work, not afterwards.

1. **`Updates.md`:** add one line per version to the top of the right table (version, date, one plain sentence, note file).
2. **`HANDOFF.md` (this file):** update the date and version at the top. Rewrite "Current state" so it shows what is done, half-done, untested or odd *now*, and delete lines that are no longer true. If folders, tools, roles or the test list change, update those sections too. Keep the file short; detail goes in the change notes.
3. **Change note:** write or extend `game/v<version>_변경내역.md` (Korean): what changed, how it was checked, and what was left out.
4. **Balance numbers:** log new "first values" in `docs/balance/밸런스_나중_목록.md`.
5. **Tests:** add a `game/tools/vXXX-*.js` check for new systems. Run `tools/run-tests.sh` before committing. Update the known-failures list here if it changes.
6. **Git:**
   - Commit at the end of each version. The commit title is the version number only (e.g. `v2.28`); details go in the commit body and the change note. Add the attribution lines.
   - Pushes go to the public repo `jangjui-debug/red-potion`, and only with the owner watching.
   - Never commit secrets, the home-network address, or the owner's email (commits use the GitHub no-reply address set in this repo).
7. **Loose files:** new design docs go in `docs/design/`, reviews in `docs/reviews/`, and agent logs and scratch output in `archive/` or the scratchpad, never the root. Keep the root to the folders in the table above.
8. **Web build:** when the owner asks for an upload:
   - Build: `python3 tools/build_web.py game <out dir>`.
   - Compare sha256 with the live artifact's file list and upload only the changed files to the main artifact "붉은 물약" (slug `3f7ed80a-2c0e-4a73-a38b-d3900ce0264b`).
   - Note the upload under "Current state".

## Gotchas

- The game folder is on an external SSD; if `/Volumes/Workspace` isn't mounted, nothing works.
- `game/js/game.js` is ~2 MB; search with grep, don't read it whole.
- Static check `v202-caves.js` scans `CaveGround`/`caveRelief` code **and comments** for `S.p`, `Date.now`, `Math.random`, and red hex colors. Red and dark orange are reserved for the player's potions; enemy and warning colors are teal `#73edce`, purple `#c77dff`, gold `#ffd166`, green `#9be37a`.
- ComfyUI scripts in `tools/` read the server address from `COMFY_URL` (e.g. `export COMFY_URL=http://<host>:8188`); the real address is kept out of the repo.
- `docs/ideas` and `docs/design` are in Korean; the owner calls Claude's teammates "코덱스" (Codex) and "안티" (Antigravity).
