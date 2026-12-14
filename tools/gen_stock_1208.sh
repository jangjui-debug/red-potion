#!/bin/zsh
# gen_stock_1208.sh : ComfyUI PC를 못 쓰는 주간을 대비한 그림 비축(가마솥·장비·재료·던전 소품·물약·상자).
cd /Volumes/Workspace/게임작업/rpg/붉은물약
R=art-source/새그림판/비축_1208
BG="top-left lighting, crisp dark brown pixel outlines, centered on a flat solid #5C768D blue-grey background"
TO="$BG, isolated single object, no base tile, no platform, no grass patch, no floor, no ground shadow, no characters, no text, no letters."
IC="retro 16-bit pixel art game inventory icon of $BG"
# o <폴더> <이름> <크기> <씨앗> <글>
o() { mkdir -p $R/$1; [ -f $R/$1/$2_s$4.png ] || LORA=0.85 python3 tools/comfy/gen.py "$5" $R/$1/$2_s$4.png $3 $3 $4 | tail -1; }
p() { for s in 7 19 31; do o $1 $2 1024 $s "Isometric 2:1 retro 16-bit pixel art $3, $TO"; done; }
i() { for s in 7 19; do o $1 $2 768 $s "Retro 16-bit pixel art game inventory icon, $3, single item, bold readable silhouette, $TO"; done; }

# 1. 가마솥 (마을 자동 물약 제작)
p 가마솥 cauldron_cold "large black iron alchemy cauldron on three stubby legs over unlit firewood logs, empty, small wooden ladle resting on the rim, detailed"
p 가마솥 cauldron_boil "large black iron alchemy cauldron on three stubby legs over a bright orange campfire, bubbling orange liquid, white steam puffs rising, wooden ladle, detailed"
p 가마솥 cauldron_full "large black iron alchemy cauldron over glowing embers, brimming with glowing amber liquid, a row of small filled glass potion bottles beside it, detailed"
p 가마솥 cauldron_bench "wooden alchemy workbench with glass flasks, mortar and pestle, hanging dried herbs and a small copper still with coiled pipe, detailed"
p 가마솥 potion_crate "open wooden crate packed with rows of small round glass potion bottles with cork stoppers, straw padding, detailed"
p 가마솥 water_pipe "short wooden water trough pipe section with flowing blue water, stone supports, detailed"

# 2. 던전 2회차 소품: 광산
p 광산 mine_cart "old wooden mine cart on a short piece of rail track, filled with grey ore chunks with pale blue crystals, detailed"
p 광산 mine_cart_empty "old empty wooden mine cart with iron bands on a short piece of rail track, detailed"
p 광산 mine_support "wooden mine tunnel support frame of two thick posts and a crossbeam with a hanging oil lantern glowing warm yellow, detailed"
p 광산 ore_vein "rough grey rock outcrop with veins of pale blue and teal glowing crystal ore, detailed"
p 광산 ore_gold "rough grey rock outcrop with veins of yellow gold ore nuggets, detailed"
p 광산 pick_pile "pile of mining tools, pickaxes shovel and coiled rope leaning on a wooden barrel, detailed"
p 광산 mine_lift "wooden mine shaft lift platform with rope pulley and winch frame, detailed"
p 광산 rubble_block "heap of collapsed boulders and broken wooden beams blocking a path, detailed"

# 3. 던전 2회차 소품: 묘지
p 묘지 tomb_plain "weathered grey stone tombstone with rounded top, moss patches, cracked, detailed"
p 묘지 tomb_cross "tall weathered stone grave marker with a carved ring top, ivy vines, detailed"
p 묘지 tomb_broken "broken toppled stone tombstone in pieces with pale blue ghostly wisps, detailed"
p 묘지 coffin_open "old open wooden coffin lying on the ground, lid aside, cobwebs, pale teal glow inside, detailed"
p 묘지 crypt_door "small stone crypt mausoleum entrance with heavy iron door and two unlit stone braziers, detailed"
p 묘지 bone_pile "heap of old bones and skulls with a rusty helmet and broken shield, detailed"
p 묘지 grave_lantern "wrought iron graveyard lantern post with a pale blue flame, detailed"
p 묘지 dead_tree "leafless twisted dead grey tree with gnarled branches, detailed"
p 묘지 iron_fence "short section of old wrought iron graveyard fence with pointed bars, slightly bent, detailed"
p 묘지 stone_statue "weathered stone statue of a hooded figure holding a bowl, mossy pedestal, detailed"

# 4. 던전 공용: 상자·함정·제단
p 던전공용 chest_wood "closed small wooden treasure chest with iron bands, detailed"
p 던전공용 chest_iron "closed sturdy iron treasure chest with rivets and a pale blue gem lock, detailed"
p 던전공용 chest_gold "closed ornate golden treasure chest with teal gems, sparkling, detailed"
p 던전공용 chest_gold_open "open ornate golden treasure chest overflowing with gold coins and scrolls, sparkling, detailed"
p 던전공용 spike_trap "square stone floor trap plate with rows of steel spikes sticking up, detailed"
p 던전공용 arrow_trap "stone wall block with carved face and dark holes shooting arrows, dungeon trap, detailed"
p 던전공용 rune_altar "low round stone altar with glowing pale yellow runes and a floating blue crystal, detailed"
p 던전공용 war_drum "large tribal war drum of hide stretched on a wooden frame with bone decorations and two drumsticks, detailed"
p 던전공용 banner_pole "tattered tribal war banner of olive and tan cloth on a crooked wooden pole with feathers and bones, detailed"
p 던전공용 barricade "crude wooden spiked barricade of sharpened logs lashed with rope, detailed"
p 던전공용 portal_stone "ancient stone archway with a swirling pale blue and white magic portal, detailed"
p 던전공용 campfire_rest "cozy small campfire with a cooking pot, a bedroll and a supply pack, dungeon rest spot, detailed"

# 5. 장비 그림(가방 칸) — 3등급
for g in "plain worn iron:g1" "fine polished steel with blue trim:g2" "masterwork ornate golden and teal glowing:g3"; do
  d=${g%%:*}; t=${g##*:}
  i 장비 greatsword_$t "a $d two-handed greatsword, diagonal"
  i 장비 sword_$t "a $d one-handed arming sword, diagonal"
  i 장비 spear_$t "a $d long spear with leaf-shaped blade, diagonal"
  i 장비 shield_$t "a $d round-topped kite shield, front view"
  i 장비 armor_$t "a $d knight chest armor cuirass, front view"
  i 장비 belt_$t "a $d leather belt with buckle and pouches"
  i 장비 helmet_$t "a $d knight helmet with visor and plume, three quarter view"
  i 장비 boots_$t "a pair of $d knight greaves boots"
  i 장비 gloves_$t "a pair of $d knight gauntlets"
  i 장비 ring_$t "a $d finger ring with a small gem"
done

# 6. 재료·전리품·주문서 그림
i 재료 slime_jelly "a wobbly blob of green slime jelly"
i 재료 fang "a pair of sharp white beast fangs"
i 재료 hide "a rolled brown animal hide pelt tied with cord"
i 재료 claw "three curved dark beast claws"
i 재료 tusk "a large curved ivory boar tusk"
i 재료 feather_rag "a tattered olive cloth scrap with a grey feather tied to it"
i 재료 iron_shard "a jagged dark iron armor shard"
i 재료 old_bone "an old yellowed cracked bone fragment"
i 재료 sinew "a coil of tough tan animal sinew cord"
i 재료 ghost_dust "a small heap of glowing pale blue spirit dust in a cloth"
i 재료 swamp_moss "a clump of dark teal swamp moss with tiny glowing spores"
i 재료 frost_shard "a sharp pale blue ice crystal shard"
i 재료 ash_ember "a grey ash covered coal with a faint orange ember glow"
i 재료 horn "a dark spiraled bison horn"
i 재료 bear_paw "a large brown bear paw with claws"
i 재료 crystal_ore "a chunk of grey rock with teal crystal ore"
i 재료 gold_ore "a chunk of rock with gold ore nuggets"
i 재료 herb_bundle "a bundle of green healing herbs tied with string"
i 재료 king_crown_shard "a broken piece of a crude goblin king crown, gold with a teal gem"
i 재료 elite_badge "a bronze war chief medal badge with ribbon in olive and tan"
i 재료 scroll_weapon "a rolled parchment enchant scroll with a blue wax seal and a sword emblem"
i 재료 scroll_armor "a rolled parchment enchant scroll with a blue wax seal and a shield emblem"
i 재료 scroll_gold "a glowing golden rolled parchment enchant scroll with a teal ribbon"
i 재료 whetstone "a grey whetstone sharpening stone with pale blue sparkle"
i 재료 field_token "a round bronze token coin stamped with a wheat sheaf"
i 재료 coin_pile "a small pile of shiny gold coins"
i 재료 coin_bag "a tied leather pouch overflowing with gold coins"
i 재료 material_pouch "an open leather material pouch with compartments holding bones, feathers and shards"

# 7. 물약 그림
i 물약 potion_red "a round glass potion bottle with bright red liquid and cork"
i 물약 potion_orange "a tall glass potion bottle with thick orange liquid and cork"
i 물약 potion_blue "a round glass potion bottle with blue liquid and cork"
i 물약 potion_green "a slim glass potion bottle with green fizzy liquid and cork"
i 물약 potion_amber "a squat glass potion bottle with golden amber liquid and an iron band, cork"
i 물약 potion_purple "a spiky shaped glass potion bottle with purple bubbling liquid, cork"
i 물약 potion_white "a small glass vial with glowing white swirling liquid, cork"
i 물약 potion_bundle "a bundle of five small red potion bottles tied together with twine"
echo STOCK_DONE
