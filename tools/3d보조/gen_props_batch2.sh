#!/bin/zsh
# gen_props_batch2.sh : 나무 변형(자리마다 섞어 쓰기)과 남은 급 낮은 소품 원본을 뽑는다.
cd /Volumes/Workspace/게임작업/rpg/붉은물약
D=art-source/새그림판/새마을/raw4; mkdir -p $D
BG="top-left lighting, crisp dark brown pixel outlines, centered on a flat solid #5C768D blue-grey background"
TO="$BG, isolated single object, no background scenery, no grass patch, no floor, no ground shadow, no characters, no text, no letters."
o() { [ -f $D/$2_s$3.png ] || LORA=0.85 python3 tools/comfy/gen.py "Isometric 2:1 retro 16-bit pixel art $1, $TO" $D/$2_s$3.png 1024 1024 $3 | tail -1; }
for s in 31 43 57 71; do
o "single leafy broadleaf tree with a round lush green canopy of clustered leaves with light and shadow, thick brown trunk with visible roots, detailed" broadleaf $s
o "single tall pine tree with layered dark green needle branches, brown trunk, detailed" pine $s
o "single snow covered pine tree with layered dark green needle branches heavy with white snow, brown trunk, detailed" snow_pine $s
done
for s in 31 43; do
o "single dead leafless tree with bare twisted grey-brown branches and a cracked trunk, detailed" dead_tree $s
o "small round leafy green bush with tiny berries, detailed" bush $s
o "cluster of wild flowers with green stems, white and pink petals, detailed" flower $s
o "clump of tall green marsh reeds and cattails, detailed" reeds $s
o "mossy grey boulder rock with cracks and a few small stones beside it, detailed" rock $s
o "weathered stone gravestone with a carved cross mark and moss, slightly tilted, detailed" grave $s
done
for s in 7 19; do
o "large jagged grey rock outcrop ridge with several sharp boulders, detailed" ridge $s
o "ruined stone cemetery archway with two cracked pillars and a broken top, moss, detailed" grave_arch $s
o "short section of black wrought iron cemetery fence with pointed spikes, slightly bent, detailed" iron_fence $s
o "tall wooden war banner pole with a tattered brown cloth flag painted with a white skull, bone ornaments, detailed" orc_skull_banner $s
o "small heap of old bones and a skull lying on the ground, detailed" bone_heap $s
o "standing wooden torch on a short pole with a burning orange flame, iron bracket, detailed" torch $s
done
echo BATCH2_DONE
