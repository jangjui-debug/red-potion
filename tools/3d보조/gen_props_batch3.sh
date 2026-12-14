#!/bin/zsh
# gen_props_batch3.sh : 남은 소품(받침 없는 뼈 더미, 바위·무덤 추가 변형, 돌계단)의 원본을 뽑는다.
cd /Volumes/Workspace/게임작업/rpg/붉은물약
D=art-source/새그림판/새마을/raw4; mkdir -p $D
BG="top-left lighting, crisp dark brown pixel outlines, centered on a flat solid #5C768D blue-grey background"
TO="$BG, isolated single object, no base tile, no platform, no grass patch, no floor, no ground shadow, no characters, no text, no letters."
o() { [ -f $D/$2_s$3.png ] || LORA=0.85 python3 tools/comfy/gen.py "Isometric 2:1 retro 16-bit pixel art $1, $TO" $D/$2_s$3.png 1024 1024 $3 | tail -1; }
for s in 31 43 57; do
o "loose scattered old bones and one cracked skull lying directly on the ground, nothing underneath, detailed" bone_heap $s
o "single mossy grey boulder rock with cracks, detailed" rock $s
o "weathered stone gravestone with a rounded top and a carved cross mark, moss, slightly tilted, detailed" grave $s
done
for s in 7 19; do
o "short flight of worn stone stairs going up, four steps with low stone side walls, detailed" stairs_up $s
o "short flight of worn stone stairs going down into a dark opening in the ground, four steps with a stone rim, detailed" stairs_down $s
done
echo BATCH3_DONE
