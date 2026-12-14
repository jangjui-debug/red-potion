#!/bin/zsh
# gen_stock_1208b.sh : 비축 2차(지역 건물·자연물·초상·보스·장면·기술 그림·마을 꾸밈·공성). 1차가 끝난 뒤 시작.
cd /Volumes/Workspace/게임작업/rpg/붉은물약
until grep -q STOCK_DONE _stock_1208.log; do sleep 30; done
R=art-source/새그림판/비축_1208
BG="top-left lighting, crisp dark brown pixel outlines, centered on a flat solid #5C768D blue-grey background"
TO="$BG, isolated single object, no base tile, no platform, no grass patch, no floor, no ground shadow, no characters, no text, no letters."
BT="top-left lighting, crisp dark outlines, thin flat square base of grey cobblestone paving, no grass, plain flat solid bright blue background, centered single game sprite, no characters, no text, no letters."
o() { mkdir -p $R/$1; [ -f $R/$1/$2_s$5.png ] || LORA=0.85 python3 tools/comfy/gen.py "$6" $R/$1/$2_s$5.png $3 $4 $5 | tail -1; }
p() { for s in 7 19 31; do o $1 $2 1024 1024 $s "Isometric 2:1 retro 16-bit pixel art $3, $TO"; done; }
b() { for s in 7 19 31; do o $1 $2 1024 1024 $s "Isometric 2:1 view retro 16-bit pixel art $3, $BT"; done; }
i() { for s in 7 19; do o $1 $2 768 768 $s "Retro 16-bit pixel art game icon, $3, single item, bold readable silhouette, $TO"; done; }
f() { for s in 7 19 31; do o $1 $2 768 768 $s "Retro 16-bit pixel art character portrait, head and shoulders bust, facing slightly left, $3, plain flat dark teal background, no text, no letters, no frame."; done; }
w() { for s in 7 19; do o $1 $2 1152 768 $s "Retro 16-bit pixel art wide scene illustration, $3, detailed, atmospheric, no text, no letters, no user interface."; done; }

# 1. 지역별 건물 (7지역 × 집·가게·대장간·망루·창고·회관)
for rg in "grassland steppe nomad style of hide tents and wooden frames with feather totems:steppe" \
          "highland mountain style of stacked grey stone with slate roofs and iron braces:highland" \
          "misty swamp style on wooden stilts with reed thatch roofs and hanging lanterns:swamp" \
          "snowy taiga style of dark log cabins with snow covered steep roofs:taiga" \
          "dry wasteland style of sun-baked adobe clay with canvas awnings:waste" \
          "ashen volcanic style of black basalt stone with glowing orange vents and iron chimneys:ash" \
          "red spring basin farmland style of timber frame walls with warm brown tile roofs:basin"; do
  d=${rg%%:*}; t=${rg##*:}
  b 지역건물_$t house "small village house in $d"
  b 지역건물_$t shop "potion shop with shelves of bottles and a hanging sign board without letters in $d"
  b 지역건물_$t smith "blacksmith forge with anvil, bellows and glowing furnace in $d"
  b 지역건물_$t tower "tall wooden and stone watchtower with a lookout platform in $d"
  b 지역건물_$t depot "storehouse warehouse with barrels and crates stacked outside in $d"
  b 지역건물_$t hall "large chieftain meeting hall, grand entrance, banners of olive and tan in $d"
  b 지역건물_$t well "village water well with roof and bucket in $d"
  b 지역건물_$t gate "fortified village gate with two towers and closed wooden doors in $d"
  b 지역건물_$t inn "two story inn tavern with warm glowing windows in $d"
done

# 2. 지역별 자연물
for rg in "steppe grassland:steppe" "rocky highland:highland" "misty swamp:swamp" "snowy taiga:taiga" "dry wasteland:waste" "ashen volcanic land:ash"; do
  d=${rg%%:*}; t=${rg##*:}
  p 지역자연_$t tree_a "single large tree typical of a $d, detailed canopy and trunk"
  p 지역자연_$t tree_b "single small tree or tall bush typical of a $d"
  p 지역자연_$t rock_a "large boulder rock formation typical of a $d"
  p 지역자연_$t rock_b "cluster of three small rocks typical of a $d"
  p 지역자연_$t plant "small ground plant cluster typical of a $d"
  p 지역자연_$t landmark "ancient ruined stone monument landmark half buried in a $d"
  p 지역자연_$t nest "monster nest lair entrance made of materials found in a $d, dark opening"
done

# 3. NPC 초상
f 초상 potion_seller "cheerful young woman potion seller with braided hair, apron and small glass vials on a bandolier"
f 초상 alchemist "eccentric old alchemist man with round goggles on forehead, messy white hair and stained robe"
f 초상 blacksmith "burly bearded blacksmith with leather apron, soot on face, kind eyes"
f 초상 guard_captain "stern village guard captain woman in steel helmet with nose guard and blue tabard"
f 초상 elder "wise village elder man with long grey beard, brown hooded cloak and wooden staff"
f 초상 innkeeper "plump friendly innkeeper woman with headscarf holding a wooden mug"
f 초상 coachman "weathered wagon coachman with wide brim hat and scarf"
f 초상 merchant "sly traveling merchant with turban, big backpack and gold tooth grin"
f 초상 child "small village boy with messy hair, wooden toy sword and big grin"
f 초상 farmer "tired farmer woman with straw hat and hoe over shoulder"
f 초상 hunter "quiet ranger hunter with green hood and quiver"
f 초상 priest "gentle healer in white and pale blue robes with a small bell"
f 초상 knight_hero "small cute chibi knight in rounded steel helmet with blue plume, visor up, determined eyes"
f 초상 archer_hero "small cute chibi archer girl in green hooded cloak with a bow"
f 초상 mage_hero "small cute chibi elemental mage with big pointed blue hat and glowing staff"
f 초상 orc_chief "massive green-grey orc war chief with tusks, bone necklace and iron jaw guard"
f 초상 goblin_king "greedy goblin king with a crooked golden crown, patchwork cape and wide grin"
f 초상 skeleton_lord "ancient skeleton lord in tarnished bronze crown and tattered teal cloak, pale blue eye glow"
f 초상 swamp_witch "old swamp witch with moss in hair, wide hat and glowing teal lantern"
f 초상 frost_giant "bearded frost giant with ice crystals in beard and fur mantle"
f 초상 ash_warlord "armored ashen warlord in black basalt armor with glowing orange cracks, horned helm"
f 초상 dwarf_miner "stout dwarf miner with braided beard, helmet lamp and pickaxe"
f 초상 nomad_elder "steppe nomad elder woman with feathered headdress and beaded necklaces"
f 초상 rescued_villager "relieved villager man with bandaged arm and grateful smile"

# 4. 보스·정예 정지 그림 (빨강 없이)
for bs in "giant goblin king on a throne of junk with an oversized club and crooked gold crown, olive green skin:goblin_king" \
          "huge armored orc warlord with a two-handed cleaver and iron plates, grey-green skin, tan war banner on back:orc_warlord" \
          "towering ogre brute with a tree trunk club and patchwork hide armor, blue-grey skin:ogre" \
          "skeleton lord knight in tarnished bronze armor with a huge rusted greatsword, pale blue ghost flames:skeleton_lord" \
          "giant grey tusked boar king with stone plates on its back, ash dust around hooves:tusk_king" \
          "swamp hydra with three moss covered heads rising from murky teal water:swamp_hydra" \
          "frost bear giant with ice spikes on its back and pale blue breath:frost_bear" \
          "wasteland sand worm bursting from cracked earth with ringed armored segments, tan and brown:sand_worm" \
          "ashen golem of black basalt with glowing orange core and molten cracks:ash_golem" \
          "giant slime king, a huge translucent green blob wearing a tiny crown with small slimes around:slime_king" \
          "wolf rider chieftain, a goblin in bone armor riding a giant grey dire wolf, holding a hooked spear:wolf_rider" \
          "bison stampede leader, a massive shaggy brown bison with painted white tribal marks and huge horns:bison" \
          "ghost wraith queen in tattered pale teal robes floating with a lantern of blue fire:wraith" \
          "siege ram crew machine, a wooden battering ram on wheels with hide roof and iron ram head:siege_ram" \
          "mine foreman troll with a mining helmet lamp, huge pickaxe and ore sack, grey skin:mine_troll" \
          "crypt keeper necromancer in dark teal hooded robes with a staff of bones and floating skulls with blue glow:crypt_keeper"; do
  d=${bs%%:*}; t=${bs##*:}
  for s in 7 19 31; do o 보스 $t 1024 1024 $s "Retro 16-bit pixel art boss monster, $d, three quarter view facing lower left, full body, menacing but slightly cute chibi proportions, top-left lighting, crisp dark outlines, centered on a flat solid #5C768D blue-grey background, no text, no letters."; done
done

# 5. 장면 그림 (프롤로그·지역 소개·불러오는 화면)
w 장면 title "a tiny chibi knight with blue plume holding up a glowing red potion bottle on a hill at dawn, a huge horde of goblins and orcs on the plain below, walled village behind"
w 장면 village_peace "peaceful walled farming village in a green basin at morning, timber houses with brown tile roofs, well in the square, villagers working"
w 장면 village_raid "walled village gate at night under attack by a horde of goblins with torches, defenders on the wall, dramatic"
w 장면 village_ruin "burned ruined village at grey dawn, broken gate, smoke, a lone small knight standing in the square"
w 장면 wagon_road "supply wagon pulled by an ox on a dirt road through grassland, crates of potion bottles, small knight walking beside"
w 장면 cave_entrance "dark cave entrance in a rocky hillside with crude goblin totems and torches, small knight at the entrance"
w 장면 cave_horde "underground cave hall packed with a horde of goblins charging at a small knight standing by a burning brazier"
w 장면 mine "abandoned underground mine tunnel with rails, carts, wooden supports and glowing teal crystals"
w 장면 graveyard "foggy old graveyard at night with crooked tombstones, a stone crypt and pale blue lanterns"
w 장면 tower "tall ancient stone tower rising from a misty plain, spiral windows glowing pale yellow"
w 장면 steppe "vast grassland steppe with nomad hide tents, bison herd in the distance, big sky"
w 장면 highland "rocky highland pass with stone watch posts, pine trees and distant snowy peaks"
w 장면 swamp "misty swamp with stilt huts, hanging lanterns, twisted trees and teal water"
w 장면 taiga "snowy pine forest with log cabins, smoke from chimneys, northern lights"
w 장면 wasteland "cracked dry wasteland with bleached bones, adobe ruins and a dust storm on the horizon"
w 장면 ashland "ashen volcanic land with black rock, rivers of orange lava glow in the distance, grey sky"
w 장면 alchemy_room "cozy alchemy workshop interior with a big bubbling cauldron, shelves of potions, herbs hanging, warm light, shopkeeper on the left third, right half plain wall"
w 장면 smithy_room "blacksmith workshop interior with glowing forge, anvil, weapon racks, smith on the left third, right half plain stone wall"
w 장면 depot_room "village storehouse interior stacked with crates of potion bottles and barrels, clerk on the left third, right half plain wooden wall"
w 장면 victory "small knight raising a greatsword on a pile of defeated goblin gear at sunrise, villagers cheering, golden light"
w 장면 defeat "exhausted small knight carried on a stretcher by two villagers toward the village gate at dusk"
w 장면 boss_gate "enormous stone dungeon boss door with glowing pale yellow runes, small knight standing before it"
w 장면 campfire "small knight resting at a campfire at night in a dungeon rest room, potion bottles lined up, supply wagon nearby"
w 장면 worldmap "fantasy world map parchment showing a central green basin surrounded by grassland, highland, swamp, snowy forest, wasteland and volcanic ash regions"

# 6. 기술·상태 그림
i 기술 slash_wide "a wide white and gold crescent sword slash arc"
i 기술 charge "a knight boot dashing forward with white speed lines"
i 기술 rage "a golden roaring lion face with orange aura"
i 기술 shield_bash "a steel shield slamming forward with white impact star"
i 기술 shield_wall "a steel shield with a pale blue protective dome"
i 기술 spear_thrust "a spear tip piercing forward with white streak lines"
i 기술 spear_sweep "a spear sweeping in a circle with white arc"
i 기술 ground_slam "a greatsword stabbed into cracked ground with yellow shockwave"
i 기술 war_cry "a war horn with yellow sound waves"
i 기술 whirlwind "a spinning sword surrounded by a white whirlwind"
i 기술 potion_boost "a red potion bottle with a golden plus sign sparkle"
i 기술 haste "a winged boot with green wind"
i 기술 iron_skin "a flexed arm covered in steel plates with amber glow"
i 기술 thorns "a round shield covered in purple spikes"
i 기술 heal_on_kill "a green heart with a small sword"
i 기술 frost "a pale blue snowflake on a sword blade"
i 기술 weight "a heavy leather backpack with a kettlebell weight"
i 기술 auto_skill "two gears with a golden lightning bolt"
i 기술 weapon_swap "a sword and a spear crossed with two circular arrows"
i 기술 return_home "a small house with a curved blue arrow"
i 기술 next_floor "stone stairs going down with a yellow arrow"
i 기술 tidy "a broom sweeping gold coins into a sack"
i 기술 enhance "a hammer striking an anvil with blue sparks"
i 기술 broken "a sword blade snapped in two pieces with grey dust"

# 7. 마을 꾸밈·성벽·공성
p 마을꾸밈 fountain "round stone village fountain with flowing blue water"
p 마을꾸밈 market_stall "market stall with striped tan and blue awning, baskets of vegetables and bread"
p 마을꾸밈 notice_board "wooden village notice board with pinned blank parchment papers and a small roof"
p 마을꾸밈 hay_cart "wooden farm cart loaded with golden hay bales"
p 마을꾸밈 barrels "cluster of three wooden barrels and a crate with a lantern on top"
p 마을꾸밈 flower_bed "stone edged flower bed with yellow, white and blue flowers"
p 마을꾸밈 lamp_post "iron village street lamp post with warm yellow glowing lantern"
p 마을꾸밈 bench "wooden park bench with a small potted plant beside"
p 마을꾸밈 training_dummy "straw training dummy on a wooden post with a dented helmet and wooden shield"
p 마을꾸밈 weapon_rack "wooden weapon rack holding swords, spears and a round shield"
p 마을꾸밈 statue_hero "stone statue of a small knight raising a potion bottle on a pedestal"
p 마을꾸밈 scarecrow "farm scarecrow with straw hat and patched tan coat in a small wheat patch"
p 마을꾸밈 windmill "small wooden windmill with cloth sails and stone base"
p 마을꾸밈 chicken_coop "small wooden chicken coop with a ramp and two white chickens"
p 마을꾸밈 laundry "two wooden poles with a clothesline of white and blue laundry"
p 마을꾸밈 tent_refugee "patched canvas refugee tent with a bedroll and cooking pot outside"
p 마을꾸밈 supply_wagon "covered supply wagon with canvas top, wooden wheels and crates of potion bottles in the back"
p 마을꾸밈 potion_depot "small stone potion storehouse with a round door and stacked crates of bottles outside"
p 공성 ballista "wooden ballista siege crossbow on a swivel base with a loaded bolt"
p 공성 catapult "small wooden catapult with a stone in the bucket"
p 공성 oil_pot "iron cauldron of boiling oil on a tilting wooden frame for wall defense"
p 공성 spike_wall "row of sharpened wooden stakes defense line"
p 공성 siege_tower "tall wooden siege tower on wheels covered in hides"
p 공성 ladder "long crude wooden siege ladder with hooks"
p 공성 bomb_barrel "wooden gunpowder barrel with a lit fuse and iron bands"
p 공성 war_horn_tower "wooden signal tower with a big hanging war horn and a bell"
p 공성 broken_gate "smashed wooden village gate doors with splintered planks and bent iron bands"
p 공성 goblin_camp_tent "crude goblin war camp tent of patched hides with bone totems and a cooking fire"
p 공성 orc_camp_palisade "orc war camp palisade section of thick sharpened logs with a skull-less tribal banner in tan and olive"
p 공성 loot_pile "pile of dropped goblin loot, dented helmets, clubs, small sacks and coins"
echo STOCK2_DONE
