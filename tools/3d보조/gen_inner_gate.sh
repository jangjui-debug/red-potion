#!/bin/zsh
# gen_inner_gate.sh : 내성(안쪽 성벽) 문·낮은 성벽 원본 후보를 뽑는다. (맵 점검 2026-12-08)
cd /Volumes/Workspace/게임작업/rpg/붉은물약
D=art-source/새그림판/내성/raw; mkdir -p $D
BG="top-left lighting, crisp dark brown pixel outlines, centered on a flat solid #5C768D blue-grey background"
TO="$BG, isolated single object, no base tile, no platform, no grass patch, no floor, no ground shadow, no characters, no text, no letters, no flags."
o() { [ -f $D/$2_s$3.png ] || LORA=0.85 python3 tools/comfy/gen.py "Isometric 2:1 retro 16-bit pixel art $1, $TO" $D/$2_s$3.png 1024 1024 $3 | tail -1; }
for s in 7 19 31 43; do
o "small open stone archway gate in a low castle wall, warm beige sandstone blocks, the wall runs diagonally from the upper left to the lower right in true isometric dimetric projection, open round arch passage with no door, two short square pillars with crenellated tops beside the arch, a short piece of low crenellated wall on each side, small golden lantern above the keystone, detailed" gate_a $s
o "isometric game asset of an open stone gate arch seen from a three-quarter dimetric angle, thick beige sandstone wall segment running along the diagonal from top-left to bottom-right, round open passage through the wall showing its depth, battlements on top, two stout corner pillars, detailed, clean" gate_b $s
o "straight long segment of a low waist-high castle parapet wall with crenellated battlements, warm beige sandstone blocks, running diagonally from the upper left to the lower right in true isometric dimetric projection, seamless ends, detailed" wall_a $s
done
echo INNER_DONE
