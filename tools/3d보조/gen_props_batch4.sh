#!/bin/zsh
# gen_props_batch4.sh : 숲에 섞을 새 나무 종류(자작나무·노란 단풍·키 큰 포플러)의 원본을 뽑는다.
cd /Volumes/Workspace/게임작업/rpg/붉은물약
D=art-source/새그림판/새마을/raw4; mkdir -p $D
BG="top-left lighting, crisp dark brown pixel outlines, centered on a flat solid #5C768D blue-grey background"
TO="$BG, isolated single object, no base tile, no platform, no grass patch, no floor, no ground shadow, no characters, no text, no letters."
o() { [ -f $D/$2_s$3.png ] || LORA=0.85 python3 tools/comfy/gen.py "Isometric 2:1 retro 16-bit pixel art $1, $TO" $D/$2_s$3.png 1024 1024 $3 | tail -1; }
for s in 7 19 31; do
o "single birch tree with a slim white bark trunk with dark marks and a light yellow-green airy canopy of small clustered leaves, detailed" birch $s
o "single maple tree with a round golden yellow and olive autumn canopy of clustered leaves with light and shadow, brown trunk with visible roots, detailed" yellow_tree $s
o "single tall narrow poplar tree with a slender column shaped dark green canopy, thin brown trunk, detailed" poplar $s
done
echo BATCH4_DONE
