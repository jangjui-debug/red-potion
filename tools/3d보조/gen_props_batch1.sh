#!/bin/zsh
# gen_props_batch1.sh : 급 낮은 소품 1차 교체용 원본을 뽑는다(나무 4종, 수레 2·3단계, 모닥불, 창 더미, 목책).
cd /Volumes/Workspace/게임작업/rpg/붉은물약
D=art-source/새그림판/새마을/raw4; mkdir -p $D
BG="top-left lighting, crisp dark brown pixel outlines, centered on a flat solid #5C768D blue-grey background"
TO="$BG, isolated single object, no background scenery, no grass patch, no floor, no ground shadow, no characters, no text, no letters."
o() { LORA=0.85 python3 tools/comfy/gen.py "Isometric 2:1 retro 16-bit pixel art $1, $TO" $D/$2_s$3.png 1024 1024 $3 | tail -1; }
for s in 7 19; do
o "single leafy broadleaf tree with a round lush green canopy of clustered leaves with light and shadow, thick brown trunk with visible roots, detailed" broadleaf $s
o "single tall pine tree with layered dark green needle branches, brown trunk, detailed" pine $s
o "single huge ancient oak tree with a wide gnarled trunk, twisting branches and a broad dark green canopy, detailed" old_oak $s
o "single dead leafless tree with bare twisted grey-brown branches and a cracked trunk, detailed" dead_tree $s
o "small wooden two-wheeled supply cart with tall side rails, loaded with many wooden crates of red potion bottles under a canvas cover, spoked wooden wheels with iron rims, two pull handles resting on the ground, a lantern hanging on the side, detailed" cart_lv2 $s
o "sturdy large wooden two-wheeled supply wagon with an arched canvas roof cover, reinforced iron bands, stacked crates of red potion bottles inside, big spoked wheels, two pull handles resting on the ground, a brass lantern, detailed" cart_lv3 $s
o "small campfire with burning logs in a ring of stones, warm orange flames and glowing embers, detailed" campfire $s
o "pile of wooden spears stuck upright in the ground leaning together with a round wooden shield and a small skull at the base, detailed" spear_heap $s
o "short section of a sturdy wooden palisade wall made of sharpened log stakes lashed with rope, detailed" orc_palisade $s
done
echo BATCH1_DONE
