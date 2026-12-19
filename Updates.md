# Red Potion (붉은 물약) — Updates

One line per version, newest first. The detailed note for each version (Korean) is in `game/`, named `v<version>_변경내역.md`; versions v2.22f–v2.29h all live in one file, `game/v2.22_변경내역.md`, and v2.30a on in `game/v2.30_변경내역.md`.

**How to add an entry:** when a version goes into `game/`, add one line at the top of the right section: `| version | date | what changed | note file |`. Keep it to one sentence a player or a new teammate would understand. Detailed numbers and test results go in the change note, not here.

Dates before 2026-12-14 are taken from the note files' timestamps (close, not exact).

## v2.x — two-button combat, outer lands, guild auto-hunt, dungeon engine (Dec 9 – Dec 15)

| Version | Date | What changed | Note |
|---|---|---|---|
| v2.41p | 2026-12-18 | Demon-army monsters defined with new art: obsidian guard, chain enforcer, abyss mage, hex bellringer, iron breaker (boss) | `game/v2.30_변경내역.md` |
| v2.41o | 2026-12-18 | World map: [open gate] button for the three demon-castle siege routes (materials taken only on tap; boss material can replace field tokens) | `game/v2.30_변경내역.md` |
| v2.41n | 2026-12-18 | World map: storm clouds over the north-west demon lands (3 states) with teal lightning over the spire | `game/v2.30_변경내역.md` |
| v2.41m | 2026-12-18 | Max level 54 → 60 (demon-castle stage 1); XP table extended with the same curve | `game/v2.30_변경내역.md` |
| v2.41f | 2026-12-17 | Map tour detects cave/pass/tower sub-maps (size change or big jump) and exits them before returning | `game/v2.30_변경내역.md` |
| v2.41l | 2026-12-17 | Phone memory: web build ships new-style sheets at half size; old sheet packs no longer preloaded for units drawn in the new style | `game/v2.30_변경내역.md` |
| v2.41k | 2026-12-17 | Map tour reloads every 60 legs; crash report shows how many big new-style sheets were decoded | `game/v2.30_변경내역.md` |
| v2.41j | 2026-12-17 | Map tour reloads every 120 legs inside a land too; player long-route pathfinding around long cliffs (whole-map window) | `game/v2.30_변경내역.md` |
| v2.41i | 2026-12-17 | Map tour reloads the page after each land and resumes (and skips a land if the page dies); boss-gate loop fix; batch-4 monsters (5 species) new art | `game/v2.30_변경내역.md` |
| v2.41h | 2026-12-17 | Map tour saves a running report every 10 legs; if the page dies mid-tour the report is shown after restore; clears piled-up ground drops | `game/v2.30_변경내역.md` |
| v2.41e | 2026-12-17 | Map tour returns to the land when it walks through an exit/town/building and skips that spot | `game/v2.30_변경내역.md` |
| v2.41d | 2026-12-17 | Map tour now walks every land corner to corner (18-cell grid, game pathfinding) at max level, auto-fighting nearby mobs; reports unreachable pockets, path failures, jumps, cave/boss entries | `game/v2.30_변경내역.md` |
| v2.41c | 2026-12-17 | Map tour button: tap twice instead of a confirm dialog (the artifact viewer blocks confirm) | `game/v2.30_변경내역.md` |
| v2.41b | 2026-12-17 | Test button 'full map tour (auto combat)': visits every open land, auto-hunts and walks at 16 points each, reports errors/stuck/wall-walking/slow steps, then restores the save | `game/v2.30_변경내역.md` |
| v2.41a | 2026-12-17 | Demon castle on the world map: north-west Abyss peninsula with five locked lands, spire icon, eight named routes (map only, stage 1 task 1) | `game/v2.30_변경내역.md` |
| v2.40v | 2026-12-17 | Raid fixes: chase is blocked by which side of a barrier each unit is on, guards fall back to a blocking line 3 cells out from the keep | `game/v2.30_변경내역.md` |
| v2.40u | 2026-12-17 | Wreck brute and prism caster art (batch 3 complete, 6/6); demon-castle endgame design (part 25) arrived and its location and five questions were decided | `game/v2.30_변경내역.md` |
| v2.40t | 2026-12-17 | Thorn brute and brine hound art (batch 3, species 3–4); gate guards now hold a line just outside the gate and fall back to the keep when it breaks; owner decisions for parts 23/24 recorded | `game/v2.30_변경내역.md` |
| v2.40s | 2026-12-17 | Potion-drinking effect is visible again: two-button potions now draw the bottle/glow/ring, scaled up for the tall new-style characters | `game/v2.30_변경내역.md` |
| v2.40r | 2026-12-17 | Re-review (part 22) fixes, round 1: leaving the basin shelves the raid (no flee-win), save load no longer rewrites gate HP, raider list no longer returns corpses, guard cap/assignment/wall-walk fixes | `game/v2.30_변경내역.md` |
| v2.40q | 2026-12-17 | Jungle stalker and blowgunner get their own new-style art (first two of monster batch 3) | `game/v2.30_변경내역.md` |
| v2.40p | 2026-12-17 | New-castle gate guards (4 sentries: posts, deploy to the attacked gate, 20 s return from the barracks) and a free [수비 N/4] raid-bar button; owner decisions for parts 19/21 and the monster brief recorded | `game/v2.30_변경내역.md` |
| v2.40o | 2026-12-17 | Raid review fixes, round 4: raid bar reuses its buttons (no vanished taps on phones), raiders counted once per frame and included in the active-mob cap | `game/v2.30_변경내역.md` |
| v2.40n | 2026-12-17 | Raid review fixes, round 3: raid clock freezes inside dungeons, leaving the basin ends the raid as a retreat, bar hidden outside the basin, mid-fight saves load cleanly | `game/v2.30_변경내역.md` |
| v2.40m | 2026-12-17 | Raid review fixes, round 2: raiders no longer chase targets across a standing palisade or closed gate; west-gate inner point moved out of a wall; stuck raiders re-path | `game/v2.30_변경내역.md` |
| v2.40l | 2026-12-17 | Raid review fixes, round 1: two-button combat now works inside the castle during a raid; in a two-gate raid a party shares its leader's gate | `game/v2.30_변경내역.md` |
| v2.40k | 2026-12-17 | Carapace crab and sulfur bomber get new-style sheets; all 12 species of design batches 1–2 are in | `game/v2.30_변경내역.md` |
| v2.40j | 2026-12-17 | Frost troll and marsh javelineer get new-style sheets | `game/v2.30_변경내역.md` |
| v2.40i | 2026-12-17 | Shell toad, stone spirit, canyon wolf rider (dark-armoured rider) and ice stag get new-style sheets | `game/v2.30_변경내역.md` |
| v2.40h | 2026-12-17 | New-castle raid results: win rewards (tokens, gold, race materials, scroll chance, streak bonus); a breached gate becomes a half-health temporary door with an instant repair button | `game/v2.30_변경내역.md` |
| v2.40g | 2026-12-17 | Graveyard mummy and iron shielder get new-style sheets; castle raiders now strike party members standing in front of them | `game/v2.30_변경내역.md` |
| v2.40f | 2026-12-17 | Desert scorpion and sand bandit get their own new-style sheets (first two other-land species with dedicated art) | `game/v2.30_변경내역.md` |
| v2.40e | 2026-12-17 | Invasion warning band with 3 instant buttons (rally / palisade 60G / turrets 80G); auto-hunt parties gather at the attacked gate and can now actually hit raiders | `game/v2.30_변경내역.md` |
| v2.40d | 2026-12-17 | New-castle invasions are live: waves gather outside the threatened gate, break it and run for the keep (win/lose/timeout, far field sleeps); beast stronghold buildings redrawn | `game/v2.30_변경내역.md` |
| v2.40c | 2026-12-17 | New-style dungeon entrances (8) and orc/undead stronghold buildings; knights now show greatsword-warrior or lancer art by weapon (greatsword attack redrawn as an overhead cleave); classes renamed 양손검 전사 / 창기사; new-castle gates, palisades and 8 wall turrets now exist in the live game (turrets shoot enemies that reach the walls) | `game/v2.30_변경내역.md` |
| v2.40b | 2026-12-17 | New-style camp and graveyard props (tents, fences, banners, graves — Codex 71), goblin stronghold buildings (Codex 72), javelin raider, and greatsword warrior + lancer hero art (3 directions; not hireable yet) | `game/v2.30_변경내역.md` |
| v2.40a | 2026-12-17 | Realistic field props (trees, bushes, flowers, rocks — Codex 70) in the new style; new-castle invasion logic part 1–2 (gate threat gauges, not yet live) | `game/v2.30_변경내역.md` |
| v2.39v | 2026-12-17 | Steppe art: bison, mounted raider, hound (Codex 64–66); web build drops old colour-variant sheets (250→193 MB) | `game/v2.30_변경내역.md` |
| v2.39u | 2026-12-17 | Other-land monsters use tinted new-style base art (no new files); auto-hunt stall/escape fixes from Codex review | `game/v2.30_변경내역.md` |
| v2.39t | 2026-12-17 | Auto-hunt no longer chases monsters across a river (melee picks only walk-reachable goals) | `game/v2.30_변경내역.md` |
| v2.39s | 2026-12-17 | Ram crew on new-style art (Codex 63) — all 30 base monsters now new style | `game/v2.30_변경내역.md` |
| v2.39r | 2026-12-17 | Grave giant, soul-jar skeleton, venom slime on new-style art (Codex 60–62); pale ghoul shares the ghoul art | `game/v2.30_변경내역.md` |
| v2.39q | 2026-12-17 | Quillboar, silver alpha wolf, scrap-shield goblin on new-style art (Codex 57–59) | `game/v2.30_변경내역.md` |
| v2.39p | 2026-12-17 | Orc shieldbearer, orc horn blower, orc wolf rider on new-style art (Codex 54–56) | `game/v2.30_변경내역.md` |
| v2.39o | 2026-12-17 | New-castle map audit: low walls around four invisible blocked lots, trainer moved off a door spot; audit tool added | `game/v2.30_변경내역.md` |
| v2.39n | 2026-12-17 | New-style frames drawn from small per-cell cuts instead of 30–56 MB sheets (phone: 20 ms frames but 3–7 fps) | `game/v2.30_변경내역.md` |
| v2.39m | 2026-12-17 | Phone 'light' toggle (30 fps cap, 1.5x pixel ratio) and on-screen speed readout, both on the HQ board test row | `game/v2.30_변경내역.md` |
| v2.39l | 2026-12-17 | Ghoul, goblin chief, goblin drummer on new-style art (Codex 51–53, `field7.png`); not yet uploaded | `game/v2.30_변경내역.md` |
| v2.39k | 2026-12-17 | Silhouette mask cache sized for new-style art (was re-baking every frame); phone lag cause not fully confirmed | `game/v2.30_변경내역.md` |
| v2.39j | 2026-12-17 | Wild dog on new-style art (Codex batch 50), packed into `field5.png` | `game/v2.30_변경내역.md` |
| v2.39i | 2026-12-17 | Nine more field monsters use the new-style art already painted for the gate defence (4 new sheets `field3–6.png`) | `game/v2.30_변경내역.md` |
| v2.39h | 2026-12-17 | HQ board card draws new-style units at half size (heads were cut off) | `game/v2.30_변경내역.md` |
| v2.39g | 2026-12-16 | Party members now face where they move/attack and play the attack motion; heroes and castle folk rebuilt at 0.88× height | `game/v2.30_변경내역.md` |
| v2.39f | 2026-12-16 | Fix: with the new castle on, old-gate invasions (nest sorties, overflow, saved fronts) are switched off and cleared — they pulled auto-hunt parties in between the new walls | `game/v2.30_변경내역.md` |
| v2.39e | 2026-12-16 | Fix: siege commander ring called `ellipse` with too few arguments (real cause of the phone black screen) | `game/v2.30_변경내역.md` |
| v2.39d | 2026-12-16 | Game loop survives errors and shows them in an on-screen box (phone debugging) | `game/v2.30_변경내역.md` |
| v2.39c | 2026-12-16 | Main game with the new castle no longer loads the raid mob/boss sheets (13 → 5 sheets) | `game/v2.30_변경내역.md` |
| v2.39b | 2026-12-16 | New art style loads sheets on demand instead of all 13 at once (phone black screen) | `game/v2.30_변경내역.md` |
| v2.39a | 2026-12-16 | Guild HQ board gets a row of test buttons (new castle, new art style, gate defence) for phones | `game/v2.30_변경내역.md` |
| v2.39 | 2026-12-16 | Web build drops the oldest video-based art (web size limit 256 MB) | `game/v2.30_변경내역.md` |
| v2.38z | 2026-12-16 | Web bundle: siege prop art was missing from the web build | `game/v2.30_변경내역.md` |
| v2.38y | 2026-12-16 | Field wolf and boar drawn at 0.8× | `game/v2.30_변경내역.md` |
| v2.38x | 2026-12-16 | New-style test: field wolf, boar, skeleton soldier reuse the raid art (new file `field2.png`) | `game/v2.30_변경내역.md` |
| v2.38w | 2026-12-16 | New-style test: wizard hero sprites (5 directions, 6 actions) | `game/v2.30_변경내역.md` |
| v2.38v | 2026-12-16 | New-style test: crossbow hero sprites (5 directions, 6 actions) | `game/v2.30_변경내역.md` |
| v2.38u | 2026-12-16 | New castle: four more townsfolk in the new style (sentry, villagers m/f, guild adventurer) | `game/v2.30_변경내역.md` |
| v2.38t | 2026-12-16 | New-style test: archer hero sprites (5 directions, 6 actions) | `game/v2.30_변경내역.md` |
| v2.38s | 2026-12-16 | Web bundle: dungeon entrance sprites moved into art_pack.js, freeing 8 file slots (511 → 503) | `game/v2.30_변경내역.md` |
| v2.38r | 2026-12-16 | Castle lab (test): west-gate boss (ogre lord) art — all four gate bosses now have their own sprites | `game/v2.30_변경내역.md` |
| v2.38q | 2026-12-16 | Castle lab (test): towers focus a boss during windup/stagger, guards slow the boss (part 16 §7) | `game/v2.30_변경내역.md` |
| v2.38p | 2026-12-16 | New-style art for five townsfolk (merchant, smith, alchemist, captain, coachman), packed into `mobs.png` | `game/v2.30_변경내역.md` |
| v2.38o | 2026-12-16 | Castle lab (test): north summon + chill, south charge, west line slam (part 16 tasks 4-5) | `game/v2.30_변경내역.md` |
| v2.38n | 2026-12-16 | Castle lab (test): east boss triple barrel throw + knock-back reflect (part 16 task 3) | `game/v2.30_변경내역.md` |
| v2.38m | 2026-12-16 | Castle lab (test): boss signature-attack frame (windup/stagger bar/recovery), part 16 task 1 | `game/v2.30_변경내역.md` |
| v2.38l | 2026-12-16 | Castle lab (test): south-gate bear boss art (`raid_boss2.png`) | `game/v2.30_변경내역.md` |
| v2.38k | 2026-12-16 | Design part 16 (boss signature attacks) arrived; no code | `game/v2.30_변경내역.md` |
| v2.38j | 2026-12-16 | New castle (test): all twelve standing townspeople (borrowed old art); bear boss design approved, motions ordered | `game/v2.30_변경내역.md` |
| v2.38i | 2026-12-16 | New castle (test): five standing townspeople by the doors | `game/v2.30_변경내역.md` |
| v2.38h | 2026-12-16 | Boss art repacked into its own file; two web-build file slots freed | `game/v2.30_변경내역.md` |
| v2.38g | 2026-12-16 | North boss (skeleton lord) art built into the lab; design part 15 (people in the castle) | `game/v2.30_변경내역.md` |
| v2.38f | 2026-12-16 | New castle (test): automated check, no field mobs inside the outer ring, background engine gets the flag | `game/v2.30_변경내역.md` |
| v2.38e | 2026-12-16 | New castle (test): old-style sieges paused; north boss motions ordered | `game/v2.30_변경내역.md` |
| v2.38d | 2026-12-16 | New castle (test): field packs kept away from the stair; windows open check | `game/v2.30_변경내역.md` |
| v2.38c | 2026-12-16 | East boss shown 1.3× in the lab; north boss design ordered | `game/v2.30_변경내역.md` |
| v2.38b | 2026-12-16 | New castle (test): building-door spots moved to the new castle | `game/v2.30_변경내역.md` |
| v2.38a | 2026-12-16 | New castle in the live game, step 1 first slice (behind a test button): the castle stands and can be walked | `game/v2.30_변경내역.md` |
| v2.37k | 2026-12-16 | New-castle lab: east-gate boss art; part 14 design (raid-time screen display) | `game/v2.30_변경내역.md` |
| v2.37j | 2026-12-16 | New-castle lab: part-13 plan B balance for levels 4 and 5 | `game/v2.30_변경내역.md` |
| v2.37i | 2026-12-16 | Part 13 design (why level 3 falls more than level 4); owner decisions recorded | `game/v2.30_변경내역.md` |
| v2.37h | 2026-12-16 | Part 12 design (step 2 of moving the castle into the live game); note that step 1 is much bigger than estimated | `game/v2.30_변경내역.md` |
| v2.37g | 2026-12-16 | New-castle lab: orc javelin thrower and wraith art (all planned minions drawn); east boss design image received | `game/v2.30_변경내역.md` |
| v2.37f | 2026-12-16 | New-castle lab: second balance pass (level 5 held 3 of 10) | `game/v2.30_변경내역.md` |
| v2.37e | 2026-12-16 | New-castle lab: first balance pass from part 10 (level 5 still not held); owner decisions on parts 9–11 recorded | `game/v2.30_변경내역.md` |
| v2.37d | 2026-12-16 | New-castle lab: bear (south) and orc warrior (west) art | `game/v2.30_변경내역.md` |
| v2.37c | 2026-12-16 | New-castle lab: south gate brings wolves and boars; part 11 design (boss art order) | `game/v2.30_변경내역.md` |
| v2.37b | 2026-12-16 | Part 10 design (first balance table) added; nothing applied to code | `game/v2.30_변경내역.md` |
| v2.37a | 2026-12-16 | New-style knight sheets merged into one file (frees another web-bundle slot) | `game/v2.30_변경내역.md` |
| v2.36z | 2026-12-16 | New-castle lab: north gate brings skeleton soldiers and archers; part 9 design (step 1 of moving the castle into the live game) | `game/v2.30_변경내역.md` |
| v2.36y | 2026-12-16 | New-style goblin and slime sheets merged into one file to free a slot under the 512-file web limit | `game/v2.30_변경내역.md` |
| v2.36x | 2026-12-16 | New-castle test: ogre and wolf rider sprites, raid sprite pack trimmed to about half the memory; part 8 design (outside the castle) added | `game/v2.30_변경내역.md` |
| v2.36w | 2026-12-16 | New-castle test: bomber redrawn in blue-grey, goblin slinger added, raid sprites packed into one file per race | `game/v2.30_변경내역.md` |
| v2.36v | 2026-12-16 | Part 7 design added (building action strips, one-tap resupply, building-to-defence links); no code change | `game/v2.30_변경내역.md` |
| v2.36u | 2026-12-16 | New-castle test: goblin bomber sprite (Codex) replaces the yellow marker for gate breakers; part 6 owner decisions recorded | `game/v2.30_변경내역.md` |
| v2.36t | 2026-12-16 | New-castle test: bombers from the east and north gates blow up on the first structure they reach; part 6 design (raids per race, enemy art order) added | `game/v2.30_변경내역.md` |
| v2.36s | 2026-12-16 | New-castle test: the forge is redrawn with its front on the east side, since the barracks now covers its south face | `game/v2.30_변경내역.md` |
| v2.36r | 2026-12-16 | New-castle test: level 5 raids bring a second boss mid-raid; owner decisions on the part-5 questions recorded | `game/v2.30_변경내역.md` |
| v2.36q | 2026-12-16 | New-castle test: the well and the potion yard dock (desk, cart, crane, awning, flag by fill stage) are painted art | `game/v2.30_변경내역.md` |
| v2.36p | 2026-12-16 | New-castle test: the barracks and the weapon rack court swapped places so the racks and light beams are in front | `game/v2.30_변경내역.md` |
| v2.36o | 2026-12-16 | New-castle test: the weapon racks are painted art, and the barracks in front of them is drawn see-through | `game/v2.30_변경내역.md` |
| v2.36n | 2026-12-16 | New-castle test: the potion yard pallets are now painted art (5 stack heights) instead of brown boxes | `game/v2.30_변경내역.md` |
| v2.36m | 2026-12-16 | New-castle test: a raid now ends with rewards, or with potions looted from the yard on a loss | `game/v2.30_변경내역.md` |
| v2.36l | 2026-12-16 | New-castle test: a boss leads the last wave from wall level 3, and a rally horn calls half the guards to the knight | `game/v2.30_변경내역.md` |
| v2.36k | 2026-12-16 | New-castle test: three enemy roles — breachers go straight for barriers, ranged stop and shoot, raiders torch buildings | `game/v2.30_변경내역.md` |
| v2.36j | 2026-12-16 | New-castle test: raids now come in waves from changing gates, with a direction forecast and a call-next button | `game/v2.30_변경내역.md` |
| v2.36i | 2026-12-16 | New-castle test: all eight buildings painted, grey filler boxes replaced; raid-wave design written | `game/v2.30_변경내역.md` |
| v2.36h | 2026-12-16 | New-castle test: painted art for four buildings (shop, forge, alchemy, guild) | `game/v2.30_변경내역.md` |
| v2.36g | 2026-12-16 | New-castle test: the eight town buildings take their places with name tags | `game/v2.30_변경내역.md` |
| v2.36f | 2026-12-16 | New-castle test: open weapon court by the smithy with light beams on the best gear | `game/v2.30_변경내역.md` |
| v2.36e | 2026-12-16 | New-castle test: back walls mix plain, mossy, buttressed and ringed pieces | `game/v2.30_변경내역.md` |
| v2.36d | 2026-12-16 | New-castle test: north and west walls and gates now show their inside face | `game/v2.30_변경내역.md` |
| v2.36c | 2026-12-16 | New-castle test: potion stockyards in the keep that fill up tier by tier with the amount stored | `game/v2.30_변경내역.md` |
| v2.36b | 2026-12-16 | New-castle test: guards and the knight hold the keep gate, last stand, free-potion barrel, buildings get scorched | `game/v2.30_변경내역.md` |
| v2.36a | 2026-12-16 | New-castle test: chain gates open and close from one button, plus spike traps and lure bells in the alleys | `game/v2.30_변경내역.md` |
| v2.35z | 2026-12-16 | New-castle test: streets inside the walls (building blocks, chicane avenue, alleys) and road chokes that reroute the horde | `game/v2.30_변경내역.md` |
| v2.35y | 2026-12-16 | New-castle test: the east and south walls are raised to a mid height (they looked sunk into the ground) | `game/v2.30_변경내역.md` |
| v2.35x | 2026-12-16 | New-castle test: gate pieces straightened to the tile angle, and the horde is drawn with the new-style goblin | `game/v2.30_변경내역.md` |
| v2.35w | 2026-12-16 | The new-castle test screen now draws real stone walls, towers, gates, palisade and moat from Codex's wall pieces | `game/v2.30_변경내역.md` |
| v2.35v | 2026-12-16 | In the new-castle test screen, tap a defence slot to choose its turret and see its range | `game/v2.30_변경내역.md` |
| v2.35u | 2026-12-16 | A test screen for the new 46×36 castle perimeter (coloured shapes): watch hordes funnel over the bridges into the barbican under 30 defence slots | `game/v2.30_변경내역.md` |
| v2.35t | 2026-12-16 | The new-style trial button now also swaps goblins and slimes, to judge a realistic horde next to the knight | `game/v2.30_변경내역.md` |
| v2.35s | 2026-12-16 | Trial knight art now covers 5 directions × 10 motions (diagonals, run, thrust, rising cut, heavy attack), packed into two sheets | `game/v2.30_변경내역.md` |
| v2.35r | 2026-12-16 | Trial button for a new realistic knight (Codex "Astra" art, 192-px cells): off by default, front/side/back views | `game/v2.30_변경내역.md` |
| v2.35q | 2026-12-16 | Phone layout fixes for the new lands, raid and world map; auto-battle can now beat the basin boss | `game/v2.30_변경내역.md` |
| v2.35p | 2026-12-16 | Save and economy audit: closed gold, gear and material duplication and loss paths, old-save repairs, storage caps that keep overflow instead of deleting | `game/v2.30_변경내역.md` |
| v2.35o | 2026-12-16 | Killing a flood captain makes all its grunts flee again, as before; the new commander morale rules stay for regular invasions | `game/v2.30_변경내역.md` |
| v2.35n | 2026-12-16 | The party of the leader you are watching now goes into dungeons with them as real characters; each adventurer save lives in exactly one place | `game/v2.30_변경내역.md` |
| v2.35m | 2026-12-16 | Siege AI part 5: enemy commanders lead big invasions with an aura and orders; killing one breaks morale, enemies retreat and regroup | `game/v2.30_변경내역.md` |
| v2.35l | 2026-12-16 | Raid core duty passes on when a leader falls, HQ raid HP display fixed, late field bosses get more HP in 4-player fights | `game/v2.30_변경내역.md` |
| v2.35k | 2026-12-16 | The four-guardian field raid now opens on a lost-island atoll after the monolith boss; old saves carry over | `game/v2.30_변경내역.md` |
| v2.35j | 2026-12-16 | Fixed 14 bugs from Codex: ranged party freezing at a boss, dungeon auto-hunt stuck on a corner, monolith boss guards with wrong stats, summoner skill mismatches and more | `game/v2.30_변경내역.md` |
| v2.35i | 2026-12-16 | Late lands give more XP and gold per kill, late bosses tougher, auto-hunt can now challenge the level-54 boss | `game/v2.30_변경내역.md` |
| v2.35h | 2026-12-16 | Field raid part 2: guardian blessings, remnant cores in phase 3, harder numbers | `game/v2.30_변경내역.md` |
| v2.35g | 2026-12-16 | New land 3: Cloudridge Wind Terraces (Lv49–54), opened by the Star Colossus through a new east path from the Ash Plateau — five monsters, updraft vents, the Cloudridge Storm Lord field boss (lightning lines, back-and-forth gale charges, storm rings), Sky Plume Stone material, and the 2-floor Cloudridge Windmill Fort (tier 5). The lands now run to level 54. | No new art: recolored monsters, frosty grass and limestone floors. |
| v2.35f | 2026-12-16 | New land 2: Starlit Monolith Field (Lv43–48), opened by the Salt King Crab — five monsters, star pillars that topple onto enemies, the Star Colossus field boss (cross and eight-way light beams, gravity rings), Starlit Meteor Iron material, and the 10-floor Buried Observatory Hall (tier 5). | No new art: recolored monsters, moss and blue-grey flagstone floors. |
| v2.35e | 2026-12-16 | Fixed the 15 issues from the Codex review of v2.35a–d: the summoner's skill window no longer crashes; skeletons vanish when their owner falls, enters a cave or drops to a lower cap, and three summoners now share skeleton slots; field-raid guardians use only their boss patterns; raid call-up counting, tier-5 salvage, max-level XP, vault storage for Salt Bloom, the salt flats map card, and leftover skill points. Guild barracks get two more upgrade steps (cap 18) so a 16-person field raid is reachable. | |
| v2.35d | 2026-12-16 | New land 1: White Salt Flats (Lv38–43), opened by the Deep Jungle boss — five monsters, salt crystal pillars, the Great Salt King Crab field boss, Salt Bloom material, and the 4-floor Flooded Salt Mine (tier 5). Level cap 30 → 54; new tier-5 "Platinum" gear. | No new art: recolored monsters and a whitened sand floor. Art to draw is listed in docs/design/그릴_그림_목록.md. |
| v2.35c | 2026-12-15 | Summoner keeps 3 skeletons in a party (was 2), so as a party member it now deals 17–23% of the damage (wizard level) instead of 11–14%. | Solo unchanged. |
| v2.35b | 2026-12-15 | Field raid "Altar of the Four Guardians" part 1 (guild HQ only, opens after clearing the Jungle Altar raid, 8–16 adventurers): a round island with four guardians and escorts; a guardian revives after 210 s unless all four fall; then the central titan. Each party leader takes a direction; members follow their own leader. Fixed raid parties splitting across workers on the same land (all raids). | Headless: 16 at Lv40 clear in ~5.5 min, 8 also clear. Blessings, remnant cores, titles, direction badges, tier-5 gear and art are later. |
| v2.35a | 2026-12-15 | Summoner (bone legion commander) returns as a two-button class: creation screen, three grimoires, HQ hiring; skeleton spearmen/archers/giant summoned by the combo and finishers, ordered to charge/volley/slam; getting hit or drinking a potion empowers and heals the skeletons. Reuses the existing skeleton sheets with a teal ally ring. | Solo 3-min ≈9.3k (skeletons 67%). Four tests switched their legacy stand-in from mage to dual blades. v226c had been failing since v2.34r (misread as load noise) — fixed the test's leftover hook and relaxed the knight-leader kill check. |
| v2.34s | 2026-12-15 | Codex re-check fixes (15): defense payouts settle once per event (last stand, sanctum fall) with event numbers; streak bonuses no longer depend on which gate ends first; chest numbers so bonuses hit this battle's chest; debt ignores vault transfers; offline well penalty and camp fall time survive saves; posts card shows moves, uses the same guard count as scouting; party followers stay near the leader and stop old moves; chain lightning, ram facing and prop draw order fixed. | New check `v234s-cx14` (19). |
| v2.34r | 2026-12-15 | Class balance pass 1 (Antigravity design): wizard buffed (range, chain count, faster charge, mana regen, combo/finisher damage), crossbow's temporary ×4 boost removed and its coefficients normalised, archer's storm-volley finisher trimmed, ranged party members stand 4.5 tiles off. Solo 3-minute damage spread went from 2.04× to 1.31× (crossbow 9.7k, wizard 9.6k, archer 9.0k, knight 7.4k). | Archer base attack/range cut was left out (it shook the legacy archer and prologue). In parties the leader still takes 60–70% whoever it is — a party-AI issue for later. |
| v2.34q | 2026-12-15 | Codex's 12 findings on v2.34l–n: aftermath no longer revives or stretches after loading a save; a two-gate invasion charges the emergency repair fee and moves the iron-wall streak only once; wall debt is repaid only from newly earned gold (not your whole purse next tick); only camps razed after the loss settle the aftermath; offline well output is reduced only for the aftermath's remaining time; drum/streak chest bonuses go to that gate's chest; ranged party members don't chase far targets or walk back to the leader when idle; caves show other members' spell and crossbow effects; off-screen effects are skipped. | Committed together with v2.34p. |
| v2.34p | 2026-12-15 | ComfyUI art: siege specials now carry real sprites (battering ram cart, wheeled catapult, lilac banner, ladder, tunnel mound) instead of tiny shapes, and they are drawn on top of the soldier — before, in the field the soldier sprite covered the old shapes almost completely. Desert pyramid gets sandstone floor tiles and the jungle temple/altar mossy brick floors instead of the grey crypt floor. | Fairy-village building art generated and parked outside the repo until that village exists. |
| v2.34o | 2026-12-15 | Defense D-3 part 2b: a 🛡 posts card in the command post's scouting room — each gate's two wall seats can be filled from there (tap a seat, tap a ranged guild member; melee members are not listed) or cleared, and an idle guild party can be sent to guard that gate in one tap. Wall-seat members now count as defenders for scouting, so a watchpost plus two posted members gives scouting level 3. Posting the HQ's auto-hunting adventurers (worker side) is left for later. | `docs/design/설계_D3_초소배정화면_안티그라비티.md` |
| v2.34n | 2026-12-15 | Defense D-3 part 2a, loss aftermath (no potion, gear or tower losses): a hard defense slows that gate's guard respawn by 6 s for 60 s; an outer-wall fall cuts well output 25% for 90 s; an inner-castle fall charges a 180G emergency repair (15% of your gold now, capped at 200, the rest as the existing wall debt) and cuts the well 40% for 180 s. Enemies no longer steal potions from the storehouse or cauldron at all (owner's decision; `DEFENSE.noPotionLoot`). The command post shows the aftermath with a settle button (60G / 90G); handing over repairs clears steps 1–2 and clearing an enemy camp on that side clears steps 2–3. Saved with the wall. Also from the owner's play-test: auto-hunt party members now aim at the group a ranged leader is shooting (not just the leader's side), ranged members stop at casting distance and don't trail the leader as tightly — with an archer leading, the wizard's share of party damage went from ~12% to ~20% and party kills from 240 to 271 in 3 minutes; wizard spell effects are thicker and brighter (glow, white core, filled burst, 0.34 s) and crossbow shots have an outer glow and an impact flash. | `docs/design/설계_디펜스D3_공성AI5_안티그라비티.md` §1-3 |
| v2.34m | 2026-12-15 | Codex's 11 findings on v2.34i–k: a held-back second wave no longer arrives after the inner castle falls; the weak-spot read uses the new enemy-mix table (no false tunnel warning at the west gate); a banner bearer killed mid-tick stops shielding at once; a late joiner to a squad that already flanked follows it; gimmick alert spacing is kept per world; drum/scout alerts are saved and wait while you are in a dungeon; the opened ledger stays open on refresh; the command post counts a pending second wave as combat and only that gate's repairs; corner ballistae really get the +1.5 range; leftover orange on the gate danger ring, screen-edge flash and fall alerts is now purple/gold; scouting is computed once per redraw. | `docs/reviews/코덱스_검토_v234i-k_편성캐시UX.md` |
| v2.34l | 2026-12-15 | Defense D-3 part 1: a third scouting level (watchpost plus 2 or more gate defenders) reveals the exact enemy count, threat ★, each special unit type and the second-wave chance from 65% instead of 85%; and an iron-wall streak — winning with the gate at 70%+ and no breach adds a step (max 5) and each step adds 4% to the victory chest's gold and materials, while hard wins, breaches and falls only shave or reset the streak (no potion, gear or tower losses). | `docs/design/설계_디펜스D3_공성AI5_안티그라비티.md` |
| v2.34k | 2026-12-15 | Player-eye fixes from Antigravity's review (its TOP 8): enemy alerts no longer use red or deep orange anywhere (invasion band, defense summary, minimap arrow, gate-collapse/flood/charge lines, commander danger, threat ★3); the command post opens on a renamed 정찰·정비 tab when there are signs or repairs; scout lines fit one phone line; a one-time drum notice at 70%; siege-kit alerts are throttled per gate and kind, ladder breaks float in place, and a new line announces a squad flanking; tower cards show their matchups and the corner +1.5 range; the scout card is reordered with a one-line ledger; the weak-spot read works at 85% even without a watchpost; and the ladder, tunnel, catapult impact and poison cloud are drawn more distinctly. | `docs/design/점검_공성디펜스_플레이어눈_안티그라비티.md` |
| v2.34j | 2026-12-15 | Performance fixes from Codex's check of v2.34a–h: flanking wolves no longer split into one squad each (40 wolves made 37 squads and 37 path searches in one tick; now 4–5), the wall-section sync only runs when wall health, breach or max changes (it ran thousands of times a tick), and the per-gate enemy lists and shield-banner lists are built once per tick. | `docs/reviews/코덱스_성능점검_v234a-h.md` |
| v2.34i | 2026-12-15 | Siege AI part 4: each gate now has its own invasion personality by threat ★0–3 (from invasion size 24/40/60): east goblins bring ladders, tunnels and decoys; west orcs bring rams and banners head-on; south beasts flank with ladders and tunnels; north skeletons bring catapults and poison. The table sets how many of each special unit come, nudges squad plans, the decoy chance and a delayed second wave (part of the force held back 12–22 s). Scouting reports show the threat ★. Cave eruptions still arrive all at once. | `docs/design/설계_공성AI4_디펜스D2_수치표_안티그라비티.md` |
| v2.34h | 2026-12-15 | Fixed the 12 Codex findings on v2.34e–g: rams and banner bearers no longer change the shared monster definition (orc HP kept growing), a retried gear save no longer swallows the rest/stop reply and keeps retrying every 5 s, a full repair of a breached wall restores every section, flanking enemies are fought by the gate they reached, ladder and tunnel entrants land in the outer yard instead of skipping the inner wall, ladders are removed when their siege ends and resume after loading, a front with a tunnel in progress is not won early, tunnels, rock warnings, poison clouds, oil strip and decoys survive save/load, decoys march faster for real, and the weak-spot readout can recommend magic towers. | `docs/reviews/코덱스_검토_v234e-g_특수병상성.md` |
| v2.34g | 2026-12-15 | Defense D-2: tower × enemy-class damage matchups (bow, magic, stone, blade, oil vs shield, archer, rush, breaker and the five siege specials), the ram's arrow reduction now lives only in that table, burning oil strips shield and banner protection for 5 s, corner tower slots get +1.5 range, and the command post's scouting card shows a one-line expected weak spot with one recommended tower. | `docs/design/설계_공성AI4_디펜스D2_수치표_안티그라비티.md` |
| v2.34f | 2026-12-15 | Fixed the 12 Codex findings on v2.34a–d: gear can no longer duplicate when a background save fails, rapid view switching is queued, a failed worker join releases locks, a breached wall must be properly repaired (no instant top-up, no upgrade), only one wall hole at a time, wall upgrades keep sections consistent, flanking squads use their new gate everywhere and survive save/load, repair-all no longer double-charges or runs during a siege, and the drum gold bonus survives reloading. | `docs/reviews/코덱스_검토_v234a-d_성벽분대본부D1.md` |
| v2.34e | 2026-12-15 | Siege AI part 3: invasions of 20–40+ now mix in a battering ram, a shield-banner bearer, a ladder crew (climbers hit the towers; break the ladder to drop them), a tunneller (digs outside, then pops up inside) and a field catapult (impact warning, knocks out towers); ranged squads throw a poison cloud at well-guarded gates; big invasions may send a fast decoy to a neighbouring gate first. Drawn with simple shapes, no new art. | `docs/design/설계_공성몬스터AI_안티그라비티.md` §4 |
| v2.34d | 2026-12-15 | Defense D-1: scouting reports from camp pressure (65% sign, 85% confirmed; a watchpost or gate defenders reveal more), the early-call drum in the command post from 70% (enemies set out 2 s later, kill gold and the victory chest +15%), and the defense ledger plus a repair-everything button in the command post. | `docs/design/설계_찐디펜스_지휘소_안티그라비티.md` §9 D-1 |
| v2.34c | 2026-12-15 | Fixed all 10 Codex findings on the HQ workshop, gear hand-out and reroll: no more gear duplication from double taps or late worker replies, no lost gear from save order, rerolls stick while watching an adventurer, HQ-locked gear can't be taken from the town vault, materials beyond the store cap stay where they were, raid ★ drops remember their raid. | `docs/reviews/코덱스_검토_v231a-c_공방장비재련.md` |
| v2.34b | 2026-12-15 | Siege AI part 2: attackers move in squads that pick a plan every 3 seconds and stick to it for 9 — rush the gate, break the weaker wall section, snipe towers first, or (fast units) circle outside the castle once to an unguarded neighbouring gate. | `game/v2.30_변경내역.md` |
| v2.34a | 2026-12-15 | Siege AI part 1: the castle wall is now eight sections beside the gates. Ranged attackers wear down the section they face, ogres and bombers go round to break the weaker wall when the gate is crowded, a fallen section opens a breach on that side, and towers on it stop until it is repaired. The command post map and drawer show each section. | `game/v2.30_변경내역.md` |
| v2.33e | 2026-12-15 | The castle defense window is now a command post: a castle plan on top with the four gates as pieces (ring = gate health, purple markers and a count where enemies are closing in), and a drawer below for the chosen gate split into forge, towers and upkeep. Antigravity's hard-mode defense design is in `docs/design/`. | `game/v2.30_변경내역.md` |
| v2.33d | 2026-12-15 | The guild roster is now a ledger page: one line per adventurer with portrait, status dot and health bar, and a single action (watch or send); tap a line to open the rest of its buttons. | `game/v2.30_변경내역.md` |
| v2.33c | 2026-12-15 | The guild HQ's single management page is split into rooms on the bottom bar — status board, roster, hiring, storage (rack and workshop, with a count of adventurers who have better gear waiting) and facilities — and its buttons lost their emoji. | `game/v2.30_변경내역.md` |
| v2.33b | 2026-12-15 | The six long-broken phone checks pass again (Codex), and the blacksmith no longer overflows sideways by 8px on landscape phones. | `game/v2.30_변경내역.md` |
| v2.33a | 2026-12-15 | The guild HQ now opens on a status board: one side-scrolling summary strip per running party showing its real land, monsters and boss with HP, each member's health bar, hits, potions, level-ups and loot beams, with the most urgent party called out on top; the old HQ page moved to a 관리 room. Also fixes six raid bugs from Codex's review (seals spent, entering with fewer than 8, stuck call-ups, raids outside workers, late joiners vs boss HP, multi-hit dodging). | `game/v2.30_변경내역.md` |
| v2.32a | 2026-12-15 | The town shop's nine tabs became places: each opens with its room picture on top and a route strip of pixel icons at the bottom; the potion shop, alchemy and potion storage share one 물약방 with three tools; the blacksmith got lifted tool tabs and one large hammer button. | `game/v2.30_변경내역.md` |
| v2.31c | 12-15 | HQ option reroll (D5c): reroll one option line of guild-storage gear with HQ ash (same cost as personal tempering), or a precise reroll with a raid material that only rolls the upper half of the range; pick old or new afterwards; rerolling (at the blacksmith and in the HQ) now plays a hammer-and-anvil animation with sparks, a slot-style reel and a gold burst for top rolls | v2.30_변경내역.md |
| v2.31b | 12-15 | HQ gear (D5b): each adventurer has a ⚔ gear sheet to equip guild-storage gear in one tap (even while hunting, without stopping), one-tap 'stronger gear' auto-equip, guild-wide hand-out by level (replaced gear passes down), and bulk breakdown of low-tier storage gear | v2.30_변경내역.md |
| v2.31a | 12-15 | HQ workshop (D5a): raids also pay the guild a share of ash and raid materials; the HQ turns ash and materials into potions, upgrade scrolls, tier 2–4 gear and ★ raid gear for the guild storage, and can break storage gear down into ash | v2.30_변경내역.md |
| v2.30b | 12-15 | Two more raids (Volcano Caldera Lv30, Jungle Altar Lv38), boss mechanics for all three raids, auto-hunters now dodge boss warnings, dungeon boss warnings use the new effects, HQ raid picker and raid progress line | v2.30_변경내역.md |
| v2.30a | 12-15 | First raid: the Iron Smelter in the wasteland (8–12 adventurers, 2 floors, ★ raid gear); HQ can call several parties into it and they return to their old jobs afterwards; charge lines and boss area warnings redrawn on the ground with a fill-up timer; fixes from Codex's review of v2.29g–h | v2.30_변경내역.md |
| v2.29h | 12-15 | Dungeon loot bag: gear that doesn't fit a full gear bag becomes ash with a notice, instead of silently vanishing | v2.22_변경내역.md |
| v2.29g | 12-15 | HQ: when a land's field is full, a 4th party opens a second channel on that land (or goes to that land's dungeon) instead of waiting forever; auto-hunt now walks to the basin dungeon entrances instead of entering on the spot; dungeon gear visibly flies into the adventurer (it was already in the loot bag) | v2.22_변경내역.md |
| v2.29f | 12-15 | Fixes from Antigravity's code review of v2.28–v2.29e (12 findings, all confirmed) | v2.22_변경내역.md |
| v2.29e | 12-15 | D3c-1: HQ send-screen dungeon cards, policies pick level-matched dungeons and stay within the worker count | v2.22_변경내역.md |
| v2.29d | 12-15 | D3b done: 토벌 인장 dungeon seals (earn, auto-use on entry, ×1.5 rewards) and basin boss specials on seal runs | v2.22_변경내역.md |
| v2.29c | 12-15 | D3b part 1: final bosses of tier 2+ dungeons drop gear with forge special effects (per-dungeon pools) | v2.22_변경내역.md |
| v2.29b | 12-15 | Three long-failing checks fixed (their expectations predated later game changes); no game changes | v2.22_변경내역.md |
| v2.29a | 12-15 | Six new dungeons in the desert, canyon, taiga, swamp, ice field and jungle (deep, delve and wide types), guild parties can be sent to them, and gear from tougher dungeons comes in tiers 2–4 | v2.22_변경내역.md |
| v2.28 | 12-15 | Quarry boss kills now count as quarry wins, totem gate at the steppe wide dungeon, new 24-adventurer performance check for wide dungeons | v2.22_변경내역.md |
| v2.27c | 12-14 | "Wide sweep" auto-hunt aim: guild parties walk to the steppe/plateau wide dungeon, clear it in one loop, restock and go again; HQ can send them | v2.22_변경내역.md |
| v2.27b | 12-14 | Two wide dungeons (80×84 maps, 250–300 monsters that wake as you approach, kill gauge opens the boss gate at 75%, breakable nodes, hidden chests) | v2.22_변경내역.md |
| v2.27a | 12-14 | Groundwork for wide dungeons: 1–2-floor dungeons, crash guards for outer-land dungeons, big maps draw only the visible area (iPhone memory) | v2.22_변경내역.md |
| v2.26g | 12-14 | Auto-hunt parties share kill XP | v2.22_변경내역.md |
| v2.26f | 12-14 | 3-hour idle soak test; fixed potion overflow halting adventurers and an event list that grew forever | v2.22_변경내역.md |
| v2.26e | 12-14 | Boss help: after two wipes a party calls for help and other parties in the same land join mid-dungeon (up to 12) | v2.22_변경내역.md |
| v2.26d | 12-14 | Deep dungeon (10 floors, gatekeepers on 3 and 6, elevator unlocks, deeper = tougher and richer) | v2.22_변경내역.md |
| v2.26c | 12-14 | Parties enter dungeons together; fields and dungeons of one land share one worker | v2.22_변경내역.md |
| v2.26b | 12-14 | Engine: one world can host many dungeon instances | v2.22_변경내역.md |
| v2.26a | 12-14 | Guest adventurers restore body only (memory fix groundwork) | v2.22_변경내역.md |
| v2.25f | 12-14 | Crossbow damage raised temporarily; elite leash reset dropped | v2.22_변경내역.md |
| v2.25e | 12-14 | Fix: auto-combat not turning back on after auto-hunt "get unstuck" | v2.22_변경내역.md |
| v2.25d | 12-14 | Fix: each guest adventurer leaked ~10 MB | v2.22_변경내역.md |
| v2.25c | 12-14 | Faster adventurer joins + stress-test tool for full parties | v2.22_변경내역.md |
| v2.25b | 12-14 | Fix: 3-person party showing 1 member / slow to open | v2.22_변경내역.md |
| v2.25a | 12-14 | Idle-game balance pass 1 | v2.22_변경내역.md |
| v2.24a | 12-14 | Elite escort squads at outer-land strongholds | v2.22_변경내역.md |
| v2.22w | 12-14 | Guild HQ runs cooler (less phone heat) | v2.22_변경내역.md |
| v2.22v | 12-14 | Channels refill monsters | v2.22_변경내역.md |
| v2.22u | 12-14 | Two channel bugs fixed | v2.22_변경내역.md |
| v2.22t | 12-14 | Offline progress also gives materials, scrolls and gear | v2.22_변경내역.md |
| v2.22s | 12-14 | Automatic channel tests; Mac "small strip" window draft | v2.22_변경내역.md |
| v2.22r | 12-14 | Offline progress + notification strip on the small view | v2.22_변경내역.md |
| v2.22q | 12-14 | "Small strip" view (Steam idle-mode draft) | v2.22_변경내역.md |
| v2.22p | 12-14 | Channel map in HQ | v2.22_변경내역.md |
| v2.22o | 12-14 | Monster bite scales with level gap; channels share hunting grounds; worker crash safety | v2.22_변경내역.md |
| v2.22n | 12-14 | Newly hired adventurers join a channel immediately | v2.22_변경내역.md |
| v2.22m | 12-14 | Real parties (stage D); HQ list sorted by party | v2.22_변경내역.md |
| v2.22l | 12-14 | Many adventurers in one world, stages B–C: channels | v2.22_변경내역.md |
| v2.22k | 12-14 | Many adventurers in one world, stage A | v2.22_변경내역.md |
| v2.22j | 12-14 | Smarter auto-hunt combat (fewer deaths) | v2.22_변경내역.md |
| v2.22i | 12-14 | Guild shared storage; hang gear on the rack from the smithy | v2.22_변경내역.md |
| v2.22h | 12-14 | HQ mini-view follows what the adventurer is really doing | v2.22_변경내역.md |
| v2.22g | 12-14 | Auto-hunt safety net, result card, material gathering, elite/boss aim | v2.22_변경내역.md |
| v2.22f | 12-14 | Auto-hunt "aims" (gold, rare gear, scrolls, defend…) | v2.22_변경내역.md |
| v2.21 | 12-13 | Auto-hunt | v2.21_변경내역.md |
| v2.20 | 12-13 | Elite affixes + reworked old bosses | v2.20_변경내역.md |
| v2.19 | 12-13 | New land: Eternal Ice Field | v2.19_변경내역.md |
| v2.18 | 12-13 | New land: Ember Volcano | v2.18_변경내역.md |
| v2.17 | 12-13 | Canyon monster art; new land materials and their uses | v2.17_변경내역.md |
| v2.16 | 12-13 | All lands 512 tiles; Golden Desert opened | v2.16_변경내역.md |
| v2.15 | 12-13 | Outer-land minimap; plateau, wasteland, snow forest and swamp enlarged | v2.15_변경내역.md |
| v2.14 | 12-13 | Windy Steppe enlarged | v2.14_변경내역.md |
| v2.13 | 12-13 | Two-button horde fights in all five outer lands | v2.13_변경내역.md |
| v2.12b | 12-13 | Test fixes | v2.12b_변경내역.md |
| v2.12 | 12-13 | Basin expansion (outposts, roadside animals, east road) | v2.12_변경내역.md |
| v2.11s | 12-13 | Third outfit (D) for 18 monster types | v2.11s_변경내역.md |
| v2.11p–r | 12-12 | Codex batch work merged (3 rounds) | v2.11p/q/r_변경내역.md |
| v2.11o | 12-12 | Knight picks a starting weapon | v2.11o_변경내역.md |
| v2.11n | 12-12 | Old-style classes hidden on the create screen | v2.11n_변경내역.md |
| v2.11c–m | 12-12 | Combo attack animations, rounds 1–14 (per hit, per weapon, finishers) | v2.11c…m_변경내역.md |
| v2.11b | 12-12 | Combo becomes default (blue potion source, fever off) | v2.11b_변경내역.md |
| v2.11a | 12-12 | Longbow archer becomes a combo class | v2.11a_변경내역.md |
| v2.10i | 12-12 | Combo is the default | v2.10i_변경내역.md |
| v2.10h | 12-12 | Party command button "follow ↔ hold here" | v2.10h_변경내역.md |
| v2.10g | 12-12 | Combo numbers + screen cleanup (Antigravity review) | v2.10g_변경내역.md |
| v2.10f | 12-12 | Weapon select: two-button/combo weapons first | v2.10f_변경내역.md |
| v2.10e | 12-12 | Crossbow and wizard combos (test) | v2.10e_변경내역.md |
| v2.10d | 12-12 | Per-hit sword trails and hit art | v2.10d_변경내역.md |
| v2.10c | 12-12 | Combo 1+1 removed; touch freeze and sudden zoom fixed | v2.10c_변경내역.md |
| v2.10b | 12-12 | Combo: potion buttons split (test) | v2.10b_변경내역.md |
| v2.10a | 12-11 | Combo system (test, knight first) | v2.10a_변경내역.md |
| v2.08b | 12-11 | Castle defense 2: towers and gatekeepers upgrade +1~+7 | v2.08b_변경내역.md |
| v2.08a | 12-11 | Castle defense 1: armored gatekeepers, basic towers | v2.08a_변경내역.md |
| v2.07a | 12-10 | Party button on the home bar | v2.07a_변경내역.md |
| v2.06b | 12-10 | Special weapons for crossbow and wizard at the smithy | v2.06b_변경내역.md |
| v2.06a | 12-10 | Smithy enhancement screen | v2.06a_변경내역.md |
| v2.05e | 12-10 | Window hints in the prologue tutorial | v2.05e_변경내역.md |
| v2.05d | 12-10 | No mid-boss alert after skipping prologue | v2.05d_변경내역.md |
| v2.05c | 12-10 | Notification dots on the home bar | v2.05c_변경내역.md |
| v2.05b | 12-09 | Gear / stats / skills / map windows | v2.05b_변경내역.md |
| v2.05a | 12-09 | Field screen: bottom bar hidden, name tag menu | v2.05a_변경내역.md |
| v2.04a | 12-09 | Prologue as a two-button tutorial with rescued villagers | v2.04a_변경내역.md |
| v2.03b | 12-09 | Prologue cell tutorial | v2.03b_변경내역.md |
| v2.03a | 12-09 | New monster variants and large monsters | v2.03a_변경내역.md |
| v2.03 | 12-09 | Town defense gimmicks (palisades, gates) | v2.03_변경내역.md |
| v2.02 | 12-09 | Four cave layouts (maze, plaza, nest, strip) | v2.02_변경내역.md |
| v2.01 | 12-09 | Strongholds: population, neglect stages | v2.01_변경내역.md |
| v2.00 | 12-09 | Strongholds and overflow invasions, system first | v2.00_변경내역.md |

## v1.x — art overhaul, prologue, horde fields, potion two-button (Nov 30 – Dec 9)

| Version | Date | What changed | Note |
|---|---|---|---|
| v1.98 | 12-09 | Two-button combat in caves | v1.98 |
| v1.97 | 12-09 | Potion two-button | v1.97 |
| v1.96 | 12-09 | Two-button "three laps" | v1.96 |
| v1.95 | 12-08 | Two-button test for three classes | v1.95 |
| v1.94 | 12-08 | Knight potion two-button | v1.94 |
| v1.93 | 12-08 | Area wizard, round 1 | v1.93 |
| v1.92 | 12-08 | Crossbowman, round 1 | v1.92 |
| v1.91 | 12-08 | Alchemy cauldron, round 2 | v1.91 |
| v1.90 | 12-08 | Mine and crypt horde fights | v1.90 |
| v1.89 | 12-08 | Underground cave, round 2 | v1.89 |
| v1.88 | 12-08 | Knight gear, round 2 | v1.88 |
| v1.87 | 12-08 | Alchemy cauldron | v1.87 |
| v1.86 | 12-08 | Underground cave lockdown fights | v1.86 |
| v1.85 | 12-08 | From the castle gate to town | v1.85 |
| v1.84 | 12-07 | Knight prologue, round 2 | v1.84 |
| v1.83 | 12-07 | Knight gear and crafting | v1.83 |
| v1.82 | 12-07 | Knight prologue part 1: solo escape | v1.82 |
| v1.81 | 12-07 | Wide field hunting loop | v1.81 |
| v1.80 | 12-07 | Basin patrols and sentries | v1.80 |
| v1.79 | 12-07 | Basin squads and clusters | v1.79 |
| v1.78 | 12-06 | Basin field horde fights | v1.78 |
| v1.77 | 12-06 | Knight weapons and skills in town fields | v1.77 |
| v1.76 | 12-06 | Horde test ground: weapons and shield skills | v1.76 |
| v1.75 | 12-06 | First basin field horde fight | v1.75 |
| v1.74 | 12-05 | Horde test ground | v1.74 |
| v1.73 | 12-05 | Prologue main fight and conga-line party | v1.73 |
| v1.72 | 12-05 | Prologue pathfinding and collisions | v1.72 |
| v1.71 | 12-04 | Prologue prison rework | v1.71 |
| v1.70 | 12-04 | Prologue, round 2 | v1.70 |
| v1.69 | 12-04 | Prologue, round 1 | v1.69 |
| v1.68 | 12-04 | Camera and phone screen | v1.68 |
| v1.67 | 12-04 | Companion outdoor hunting and basic cart | v1.67 |
| v1.66 | 12-04 | South/west gate sieges, threat levels on four sides | v1.66 |
| v1.65 | 12-04 | Solo hunting, round 1 | v1.65 |
| v1.64 | 12-04 | Companions, sieges, saves (siege checks still short) | v1.64 |
| v1.61–1.63 | 12-04 | Switch to 128-px art, rounds 1–3 | v1.61–1.63 |
| v1.60 | 12-04 | Public donation box and ledger | v1.60 |
| v1.59 | 12-04 | 21 new art sheets measured | v1.59 |
| v1.58 | 12-04 | Fixes round 3 (outdoor pressure still short) | v1.58 |
| v1.57 | 12-03 | Red Spring great well art by level | v1.57 |
| v1.56 | 12-03 | Durability and repair | v1.56 |
| v1.55 | 12-03 | Hashes and numbers check | v1.55 |
| v1.54 | 12-03 | MMO preparation, round 1 | v1.54 |
| v1.53 | 12-03 | Combined bug fixes | v1.53 |
| v1.52 | 12-03 | New land: Misty Swamp | v1.52 |
| v1.51 | 12-03 | East gate supply loop | v1.51 |
| v1.50 | 12-03 | New land: Frost Pine Forest | v1.50 |
| v1.49 | 12-03 | New land: Iron Wasteland | v1.49 |
| v1.48 | 12-03 | Balance touch-ups | v1.48 |
| v1.47 | 12-03 | Balance pass 2, step 3 | v1.47 |
| v1.46 | 12-03 | Balance pass 2 | v1.46 |
| v1.45 | 12-02 | Knight normal-gear comparison | v1.45 |
| v1.43 | 12-02 | Frostpine village | v1.43 |
| v1.41 | 12-02 | Reed-pole village | v1.41 |
| v1.40 | 12-02 | Ironforge hamlet | v1.40 |
| v1.39 | 12-02 | Castle gate threat stages | v1.39 |
| v1.38 | 12-02 | Windtent village | v1.38 |
| v1.37 | 12-02 | Class gaps and peddler expedition | v1.37 |
| v1.36 | 12-02 | Castle defense rework | v1.36 |
| v1.34 | 12-02 | Prologue overflow on the east gate | v1.34 |
| v1.32 | 12-02 | 40-minute web demo | v1.32 |
| v1.31 | 12-02 | Anvil Ledge village | v1.31 |
| v1.29 | 12-02 | First-sortie guide | v1.29 |
| v1.28 | 12-02 | More sound effects | v1.28 |
| v1.26 | 12-02 | Web save backup | v1.26 |
| v1.24 | 12-02 | Red Spring well | v1.24 |
| v1.22 | 12-02 | Hunting grounds, dungeons, bosses | v1.22 |
| v1.20 | 12-02 | Potion numbers rework | v1.20 |
| v1.19 | 12-01 | Balance pass 1 | v1.19 |
| v1.18 | 12-01 | Reinforcements for gates in danger | v1.18 |
| v1.17 | 12-01 | Guard captain's mobile squad | v1.17 |
| v1.16 | 12-01 | Knight multi-hit and cleave rules | v1.16 |
| v1.15 | 12-01 | Hit feel | v1.15 |
| v1.14 | 12-01 | Potion animation and parry | v1.14 |
| v1.13 | 12-01 | Living town and large invasions | v1.13 |
| v1.12 | 12-01 | Town fortification, step 1 | v1.12 |
| v1.11 | 12-01 | Front-line members split enemy aggro | v1.11 |
| v1.10 | 12-01 | Dwarves and Ash Plateau | v1.10 |
| v1.09 | 12-01 | Peddler boss (cauldron refills) | v1.09 |
| v1.08 | 12-01 | Enemy attack warnings | v1.08 |
| v1.07 | 12-01 | New male/female knight art (Kontext) | v1.07 |
| v1.06 | 11-30 | Per-class skill effects | v1.06 |
| v1.05 | 11-30 | Hit feel per attack type | v1.05 |
| v1.04 | 11-30 | Switch between old/new character art | v1.04 |
| v1.03 | 11-30 | Phone combat screen | v1.03 |
| v1.02 | 11-30 | Gendered art and knight combos | v1.02 |
| v1.01 | 11-30 | Fonts and screen colors | v1.01 |
| v1.00 | 11-30 | Choose your hero | v1.00 |

## v0.x — prototype to full game loop (Nov 22 – Nov 30)

| Version | Date | What changed | Note |
|---|---|---|---|
| v0.99 | 11-30 | Art pass 3 | v0.99 |
| v0.98 | 11-30 | Art pass 2 | v0.98 |
| v0.97 | 11-30 | New town building art + shop interiors | v0.97 |
| v0.96 | 11-29 | Screen distance | v0.96 |
| v0.95 | 11-29 | Guild cart capacity 300/450/600 | v0.95 |
| v0.94 | 11-29 | Expedition measuring tool | v0.94_측정도구 |
| v0.93 | 11-29 | Steppe chieftain; change race after first win | v0.93 |
| v0.92 | 11-29 | Beastfolk and meeting them | v0.92 |
| v0.91 | 11-29 | Windy Steppe opened (Lv 12–15) | v0.91 |
| v0.90 | 11-29 | Guild members use skills; party roles | v0.90 |
| v0.89 | 11-29 | Defense growth tuning | v0.89 |
| v0.88 | 11-29 | All 10 classes have 5 skill slots | v0.88 |
| v0.87 | 11-29 | Longbow and dual blades tuning | v0.87 |
| v0.86 | 11-29 | Lancer and berserker skills | v0.86 |
| v0.85 | 11-29 | Knight and wizard skills | v0.85 |
| v0.84 | 11-29 | Peddler playable (cart + red-potion ledger) | v0.84 |
| v0.83 | 11-29 | Glow and screen edge effects | v0.83 |
| v0.82 | 11-29 | Peddler joins the guild (10th class) | v0.82 |
| v0.81 | 11-29 | Party behavior window | v0.81 |
| v0.80 | 11-29 | Screen effects, round 2 | v0.80 |
| v0.79 | 11-29 | Who hits whom: archer/summoner tuning | v0.79 |
| v0.78 | 11-29 | Wizard (9th class) | v0.78 |
| v0.77 | 11-29 | Screen effects, round 1 | v0.77 |
| v0.76 | 11-29 | Guild window redesign | v0.76 |
| v0.72–0.75 | 11-29 | Dungeon walk-through balance (1,440 runs) | v0.72–0.75 |
| v0.71 | 11-29 | Goblin cave bombers | v0.71 |
| v0.70 | 11-29 | Thrown rocks and spears in mazes | v0.70 |
| v0.69 | 11-29 | Screen check fixes (town gate, dungeon walls) | v0.69 |
| v0.68 | 11-29 | West/north dungeon bosses reworked | v0.68 |
| v0.67 | 11-28 | Boss rework (all 80 fights won) | v0.67 |
| v0.66 | 11-28 | World expansion: regions open by walking | v0.66 |
| v0.65 | 11-28 | World expansion step 0 (cleanup, web bundling) | v0.65 |
| v0.64 | 11-28 | Maze dungeon step 4 (balance) | v0.64 |
| v0.63 | 11-28 | Dungeon devices and props | v0.63 |
| v0.62 | 11-28 | Fights inside mazes | v0.62 |
| v0.61 | 11-28 | Maze dungeons step 1 | v0.61 |
| v0.60a | 11-28 | Attack motion reuse; monster walk stutter fix | v0.60a |
| v0.59 | 11-28 | Dungeon dispatch and return receipts | v0.59 |
| v0.58 | 11-28 | Hire all 8 classes at the guild | v0.58 |
| v0.57 | 11-28 | Town rebuilt | v0.57 |
| v0.54–0.56 | 11-27 | Siege defense steps 1–3 | v0.54–0.56 |
| v0.53a–g | 11-27 | 8-direction sprite engine, all characters | v0.53a–g |
| v0.52a–c | 11-27 | Hit feel steps 1–2 | v0.52a–c |
| v0.51 | 11-27 | New town NPC art; broken potion depot | v0.51 |
| v0.50 | 11-27 | Balance pass 2: potion pressure | v0.50 |
| v0.49/b | 11-27 | Ground tiles; lazy-load old art | v0.49, v0.49b |
| v0.48 | 11-27 | Huge horde floods | v0.48 |
| v0.47 | 11-27 | Map overhaul, dungeon entrances | v0.47 |
| v0.46 | 11-27 | Nest floods, field outbreaks, wall/town damage | v0.46 |
| v0.45 | 11-27 | 5 new classes, 8 new monsters | v0.45 |
| v0.44 | 11-26 | Town rework | v0.44_마을정비 |
| v0.1–0.43 | 11-22 – 11-26 | Prototype: knight combat, potion chugging, hit feel, waves and raids, regions and towers, HD then cute pixel art, castle defense, adventurer guild. No per-version notes; see `docs/ideas/` and `docs/research/` | — |
- v2.54i (12-20) 중간보스 나올 때 오류 고침(v2.54f~h) · 중간보스 전용 그림이 실제로 붙게 고침 · 족장의 전투 들소 그림 · 보스 방 장식(봉인 원판·화로·깃발·잠긴 동안 쇠창살 문)
- v2.54h (12-19) 중간보스 그림 마지막 9종(풍차 요새 수비대장·덩굴 사제·쇳물 감독 오크·흑요석 파수꾼·제물의 사제·네 수호자) — 22/22 완료
- v2.54g (12-19) 중간보스 그림 6종 더(협곡 바람술사·소금 갑각 감독·얼음뿌리 파수꾼·수문 집행관·별자리 수호기·거울 근위대장) — 13/22
- v2.54f (12-19) 중간보스 전용 그림 7종(고블린 돌격대장·은빛 우두머리 늑대·광산 감독 오크·납골당지기 해골기사·검은갈기 백인대장·채석 감독 골렘·왕묘 수호 미라) — 7/22
- v2.54e (12-19) 찐 보스 마지막 3종 그림(얼음 여제·철날개·밀림 수호신) — 15/15 · 레이드 전용 소품 16개(용광로·칼데라·밀림 제단·네 수호자)
- v2.54d (12-19) 찐 보스 4종 그림 더(백각거인·서리 트롤왕·갑각거수·황동거신) — 12/15종
- v2.54c (12-19) 던전 순회 단추가 먹통이던 것 고침(v2.53g 설명 글이 코드를 가려 순회 파일이 안 읽힘) · js 전부 문법 검사 추가
- v2.54b (12-19) 찐 보스 8종 자기 그림(고블린 왕·늑대왕·철턱·리치·대족장·채석 거신·파라오·황옥거인), 그림자 보스도 같은 그림 · 밸런스 정리안 C+A: 찐 보스 인원 맞춤(혼자 체력 ×2·힘 ×1.15, 둘 ×2.5·×1.24, 셋 이상 ×3), 9층 이상 심층 쉼터에서 빨간 물약 +5
- v2.54a (12-19) 레이드 넷 새로: 용광로·칼데라·밀림 제단 3층, 네 수호자 5층(층마다 수호자 중간보스), 마지막 층은 원래 레이드 보스 싸움 그대로
- v2.53g (12-19) 던전 순회: 9~10층 심층은 60분까지 기다림, 보고서 판 번호 v2.53g
- v2.53f (12-19) 새 던전 소품(깃발·거울 등)도 캐릭터와 같은 반 크기로(주인 5827)
- v2.53e (12-19) 남은 바깥 땅 몹 아홉 자기 그림(모래 자칼·칼날멧돼지·벼랑 가시·단층 거인·얼음 조각·덩굴 새싹·새끼 늪슬라임·해협 해골병·해골 궁수)
- v2.53d (12-19) 새 던전에선 판은 그대로 두고 캐릭터·몹 그림만 반 크기로(주인 5819·5823)
- v2.53c (12-19) 던전 땅별 전용 소품 60개(코덱스 188: 고블린 토템·화약통, 폐광 갱목·랜턴, 피라미드 오벨리스크·스핑크스, 소금 기둥, 혼천의·망원경, 얼음 거울, 풍차 톱니·쇠뇌, 뱀 기둥 등)
- v2.53b (12-19) 새 던전 벽·바닥 색을 땅마다 다르게(뿌리굴 청회 얼음, 수문 청록, 천문 보라, 성채 연보라 얼음, 사원 이끼, 야영굴·소금 모래)
- v2.53a (12-19) 던전 15곳(레이드 빼고 전부) 새로: 땅마다 다른 방 조각·길 모양·소품, 모두 4층 이상, 2층마다 중간보스, 마지막 층 보스방과 하루 1번 찐 보스
- v2.52d (12-19) 하루 1번 찐 보스: 피라미드 10층 보스가 오늘(오전 9시 기준) 처음이면 「태양신의 화신 파라오」(체력 3배·큰 보상), 잡은 날엔 약한 그림자 보스
- v2.52c (12-19) 중간보스 방: 피라미드 2·4·…층에 「왕묘 수호 미라」 방, 들어서면 문이 닫히고 잡으면 열림·상자, 계단은 토벌+중간보스 둘 다
- v2.52b (12-19) 던전 에디터(본부 시험 줄): 방 조각·층 틀을 손가락으로 칠하고 검사·조립 미리 보기·저장·내보내기·걸어 보기
- v2.52a (12-19) 40부 던전 새로 시작: 피라미드 1·2층을 손그림 방 조각 + 층 틀로 조립한 큰 판(옛 미로의 약 4배)으로
- v2.51i (12-19) 풍화 거석지대·구름마루 고원 몹 여섯 자기 그림, 소금물 사냥개·난파선 거한 새 그림
- v2.51h (12-19) 본부 시험 줄에 🕳 던전 순회 단추(19곳을 4개씩, 자동전투로 끝까지 훑으며 층마다 맵 검사)
- v2.51g (12-19) 마왕성 맵 점검: 떠 있던 나무 문 없앰, 외성 벽 흑회색, 야영지 정문은 흑요석 문, 인간 성 침공은 새 성 성문·쇠뇌탑 그림
- v2.51f (12-19) 공성 단추가 꺼져 있던 실수·검사 엔진 시트 상한 고침, 전체 검사 통과
- v2.51e (12-19) 침공 지휘 마왕군이 진짜 내 편 무리로 싸움, 돌격·모여 단추
- v2.51d (12-19) 옛 화풍도 그림 메모리 상한(920MB → 168MB)
- v2.51c (12-19) 깊은 밀림·백염 소금벌 몹 일곱이 자기 그림
- v2.51b (12-19) 침공 판에 내 성벽 단계·노획 설비가 적 방어로 반영, 성벽 포대
- v2.51a (12-19) 39부 ③ 침공 지휘: 통치 중 하루 1번, 본성 모양 인간 왕국 성을 마왕군과 함께 쳐서 수호 깃발 꺾기
- v2.50d (12-19) 만년 빙원 몹 다섯이 자기 그림으로(코덱스)
- v2.50c (12-19) 왕좌 지키기: 통치 중 10분마다 떠돌이 용사단이 쳐들어옴, 막으면 공물·지면 퇴위, 자동 사냥도 지킴
- v2.50b (12-19) 마왕 통치 중 머리 위 왕관·발밑 고리, 통치 중 공성 단추 숨김
- v2.50a (12-19) 39부 시작: 왕좌를 깨면 마왕의 자리에 앉기(칭호·깃발·퇴위, 통치 중 내 마왕성 못 침)
- v2.49i (12-19) 화산 몹 넷 자기 그림, 39부 마왕 되기 설계 초안
- v2.49h (12-19) 본부에서 심연 단 골라 보내기, 5단 첫 보상 특화 보장, 보스 발밑 룬 고리
- v2.49g (12-19) 전체 검사 점검(새로 깨진 것 없음), 장비 검사 버그 고침, 심연 화면 폰 촬영 확인
- v2.49f (12-19) 서리 우두머리 자기 그림
- v2.49e (12-19) 자동 사냥이 심연 예고 원을 피하고, 연속 전멸하면 단을 내려 계속 돎, 손님 보상 단 상한, 야영지 심연 비석(37부 5 · 37부 끝)
- v2.49d (12-19) 야영지 심연 단 고르기 단추·이번 주 변주 배지, 대장간 7티어 정밀 뽑기·극한 연마 단추, HUD 단수(37부 4)
- v2.49c (12-19) 심연 단이 높을수록 보상 더(왕좌 첫 보상 주 1회·차액), ★ 심연 장비, 7티어 정밀 뽑기·극한 연마(37부 3)
- v2.49b (12-19) 심연 단수에 따라 마왕성 몹·마왕이 세지고, 주간 축복 6·저주 6이 실제로 터짐(37부 2)
- v2.49a (12-19) 마왕 이후 심연 1~5단: 단 고르기·다음 단 해금·주간 축복/저주 뽑기(37부 1)
- v2.48v (12-19) 침공·보복 중엔 싸우던 들판 무리만 깨어 있음(150 상한), 새 성 1단계 분지에도 4인 동행
- v2.48u (12-19) 잿빛 멧돼지·사슬 늑대기병·수문장 셋(무쇠 대족장·잿빛 엄니왕·고대 늪아귀) 자기 그림
- v2.48t (12-19) 벽 앞 제자리걸음 고침: 막혀서 찾은 길은 끝까지 따라감(철벽령·해협·초소 막힘)
- v2.48s (12-19) 눈늑대·설원 큰곰·거대 늪슬라임·등껍질 방패병 자기 그림, 순회 블랙박스 처음 30초 1초마다
- v2.48r (12-18) 서리 침엽수림·안개 늪 몹 차림 섞기, 폰 메모리 상한 한 번 더(잘라 둔 칸 24MB·도장 12MB·바닥 9장)
- v2.48q (12-18) 노획 설비 소품 3종(기념비·심연 가마솥·노획 포대)을 새 성에 세움
- v2.48p (12-18) 투석꾼·무쇠 오크·화약통 돌격병 자기 그림, 폰 들판 도장 용량 상한, 블랙박스 캔버스 출처
- v2.48o (12-18) 바깥 땅 몹 차림 섞기: 사냥개·들소·모래 도적·미라 B·C
- v2.48n (12-18) 폰 꺼짐: 버린 캔버스 바로 비우기, 순회 4개씩 나눠 돌기
- v2.48m (12-18) 순회 블랙박스: 폰이 꺼지기 직전 메모리를 보고서에
- v2.47n (12-18) 창기사·대검 기사 경장·중갑 새 그림
- v2.47m (12-18) 행상·소환 법사 경장·중갑 새 그림
- v2.48l (12-18) 폰 메모리 더 줄이기(잘라 둔 칸 40MB, 안 그린 큰 그림 놓기, 바닥 조각 10장)
- v2.47l (12-18) 새 화풍 장궁수 경장·중갑
- v2.47k (12-18) 새 화풍 여성 대검 기사
- v2.48k (12-18) 폰 꺼짐 고침: 땅을 옮기면 안 쓰는 큰 그림을 놓음
- v2.47j (12-18) 새 화풍 여성 창기사
- v2.48j (12-18) 1단계 분지도 두 단추: 성밖에선 두 단추, 가까운 무리만 깨어남(38부 작업 1)
- v2.41q (2026-12-18) 재의 철벽령 사냥터 개통: 화산 동쪽 관문길, 마왕군+묶음4 무리, 수문장 강철 파성장 → 흑요석 파편·공성 야영지 열림
- v2.41r (2026-12-18) 철벽령 성벽 잔해 띠 3줄·숨은 구석 4곳, 잠긴 공성로 관문 안내
- v2.41s (2026-12-18) 합동 공성 야영지: 철벽령 동쪽 끝으로 걸어 들어감, 넓은 야영 반경, 야영지 탭 큰 단추 4개(정리·출격·귀환·정찰)
- v2.41t (2026-12-18) 철벽령 숨은 구석 정예 접두사·보급 수레 2대
- v2.41u (2026-12-18) 얼어붙은 해골 해협 개통(빙원 서쪽, 수문장 백골 대공), 다른 땅 야영지 소품 잘못 깔리던 것 고침
- v2.41v (2026-12-18) 검은 파도 초소 개통(환초 동쪽, 수문장 해일 종지기) — 세 전초 지대 완성
- v2.42a (2026-12-18) 마왕성 2단계 시작: 공성 야영지 → 외성 출격(안은 아직 임시), 새 공성 선포, 6티어 흑요석 장비·흑철 공성 쐐기
- v2.47i (2026-12-18) 새 화풍 여성 장궁수
- v2.48i (2026-12-18) 전 맵 순회가 끝에 마왕성(외성~왕좌·보복)까지 자동으로 돈다
- v2.48h (2026-12-18) '마왕성까지 바로'를 본부 현황판 시험 줄(전 맵 순회 아래)에도
- v2.48g (2026-12-18) 시험 단추 '마왕성까지 바로'(설정 창: 외성·날개·내성·왕좌·보복)
- v2.48f (2026-12-18) 마왕성 6단계 화면: 야영지 보복 경보·방어 귀환·자동 방어 켜기·노획 설비 카드, 세계지도 경보 고리
- v2.48e (2026-12-18) 본성 분지에서 자동 사냥 기사가 침공군을 안 치던 것 고침
- v2.47h (2026-12-18) 새 화풍 여성 행상·여성 소환 법사
- v2.47g (2026-12-18) 새 화풍 마법사 차림 3벌(여성·두건·전투 법사), 그림 굽기에서 세 벌이 지워지던 것 고침
- v2.48d (2026-12-18) 자동 공성 중 보복이면 본성으로 귀환해 막고 돌아옴 · 3번째 파티는 약한 문 · 보라 침공 띠 즉시 개전 · 물량 모드에서 새 성 침공군이 안 나오던 것 고침
- v2.48c (2026-12-18) 본성 노획 설비 3종: 흑철 포대 ×1.25 · 심연 화로 물약 ×1.20 · 왕관 기념비(경비병 ×1.15 · 길드 조 +1 · 정원 +4)
- v2.48b (2026-12-18) 마왕군 보복 역침공 전투: 본성 들판에서 두 성문 138마리·대장 2, 승리 대보상, 패배·무시는 보급 수레 절반
- v2.48a (2026-12-18) 마왕성 6단계 시작: 보복 게이지 3칸·공격 성문 고르기·정복 날개 방면 평시 침공 -30%
- v2.47f (2026-12-18) 내성을 깨면 그 자리에서 [👑 왕좌의 방으로]
- v2.47e (2026-12-18) 새 화풍 기사·석궁수 차림 3벌씩(여성·경장/두건·중장/쇠모자)
- v2.47d (2026-12-18) 마왕 첫 토벌 뒤 세계지도 먹구름 완전히 걷힘·첨탑 불 꺼짐
- v2.47c (2026-12-18) 자동 사냥이 내성 다음 왕좌의 방까지 가서 마왕을 잡음
- v2.47b (2026-12-18) 심연 왕좌의 방과 칠흑의 마왕 2형태 결전(마왕성 5단계 2·3)
- v2.47a (2026-12-18) 최고 레벨 65·7티어 심연 장비·심연 핵·왕좌 저장과 입장 규칙(마왕성 5단계 1)
- v2.46d (2026-12-18) 내성 의용대 500G(반대편 다리 봉인륜을 대신 두드림)
- v2.46c (2026-12-18) 내성 두 단장 체력 표시, 세계지도 내성 봉인륜 불빛
- v2.46b (2026-12-18) 행상 약병이 돌며 날아가는 그림(코덱스 131)
- v2.46a (2026-12-18) 마왕성 4단계: 내성 회랑(쌍둥이 봉인륜 45초 공명·친위 광장 사슬·친위 기사단장 2인조), 친위 휘장·공방 ★, 자동 사냥 내성 돌파
- v2.45d (2026-12-18) 행상 두 단추 4: 대장간·보스 특화 무기 셋(약탕기 곤봉·무쇠테 대공이·비취 향로봉)
- v2.45c (2026-12-18) 행상 두 단추 3: 회복은 같은 파티 4명까지, 곤봉+방패 피해 -20%, 자동 사냥(3분 249처치·쓰러짐 0)
- v2.45b (2026-12-18) 행상 두 단추 2: 2타 약병·3타 산성·4타 약재 눈금, 마무리 장판(겹쳐도 15%), 마실 때 약기운 폭발·무료 음용·향기 보급
- v2.45a (2026-12-18) 행상(약장수) 두 단추 1: 새 몸체·무기 셋·콤보·바퀴 기술 데이터, 생성 화면·본부 모집, 옛 수레 장부 끄고 수레 무게 혜택
- v2.44e (2026-12-18) 자동 사냥이 외성→동·북·서·남→집중 날개 차례로, 날개 바닥·벽 4색(코덱스 130), 세계지도 날개 불꽃 넷, 날개가 군단장 전에 끝나던 것 고침
- v2.44d (2026-12-18) 마왕성 서쪽 병기창(쇳물 수로·적 포대)·남쪽 사육장(먹이통 역류 독), 병기창 총감·심연 포식수(새 그림), 네 날개 맞물림
- v2.44c (2026-12-18) 마왕성 북쪽 백골탑(해골 부활 비석)·동쪽 종탑(낙뢰·대종 추락·독 바닥), 백골 대공·흑마력 대종지기
- v2.44b (2026-12-18) 마왕성 네 날개 맵: 봉인 기둥 → 날개 기믹 → 군단장, 같은 주 지름길, 군단 인장 보상
- v2.44a (2026-12-18) 마왕성 네 날개: 저장·주간 초기화·출격 단추(정문 또는 암문·수문 기습), 심연 군단 인장·군단장 ★ 제작식
- v2.43e (2026-12-18) 행상이 걷고 달릴 때 물약 수레를 끌고 다님(5방향)
- v2.43d (2026-12-18) 행상 물약 수레를 새 화풍 그림으로(크게, 빈·반·가득·달이기 4가지)
- v2.43c (2026-12-18) 소환 법사·행상(약장수) 새 화풍 그림 5방향·달리기
- v2.43b (2026-12-18) 소환 법사 여러 명: 채널 퇴장·던전 퇴장 때 소환수 즉시 정리, 층 이동 뒤 주인 곁으로, 자동 사냥 3.8칸, 본부 현황판에 소환수 같이 그림
- v2.43a (2026-12-18) 소환 법사 레벨별 소환수 6구간(Lv1·10·20·30·40·50): 상한 3→4→5기, 영혼색 정예 22종, 혼불 폭탄병 3타 자폭, 레벨 경계에서 즉시 변신·알림
- v2.42e (2026-12-18) 자동 사냥이 합동 공성 야영지에서 외성 역공성으로 들어가 1~4단계를 스스로 깨고, 포대 예고 원을 피하고, 나와 채비해 다시 출격
- v2.42d (2026-12-18) 외성 수문장 철갑 집행관: 보라 집행자 보스 3페이즈(반월추·사슬선·결계·지진추), 66%·33% 친위, 보급 수레, 첫 처치·반복 처치 보상
- v2.42c (2026-12-18) 외성 공성추(진격·긴급 수리 단추)·적 포대 보라 탄막·공성로 수만큼 포대 줄어듦·아군 노포·노획 포대, 코덱스 공성 소품 그림(철문·포대·사슬기둥·흑철 목책·공성추)
- v2.42b (2026-12-18) 마왕성 외성 공성 마당: 목책 → 철문 → 성벽 포대 → 증원 사슬기둥 → 수문장 철갑 집행관, 같은 주엔 단축 토벌
