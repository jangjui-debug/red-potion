#!/bin/zsh
# gen_fx_1209.sh : 바퀴별 평타 변화(v1.97)용 효과 그림 원본. 검은 바탕 위 빛 효과. 빨강 없음.
cd /Volumes/Workspace/게임작업/rpg/붉은물약
D=art-source/새그림판/비축_1208/기술효과; mkdir -p $D
TO="game visual effect sprite, glowing energy on a pure solid black background, centered, isolated, top-down three-quarter view, crisp pixel art, high contrast, no characters, no weapons, no text, no red color, no ground, no frame."
o() { [ -f $D/$2_s$3.png ] || LORA=0.8 python3 tools/comfy/gen.py "Retro 16-bit pixel art $1, $TO" $D/$2_s$3.png 1024 1024 $3 | tail -1; }
for s in 7 19 31; do
o "small short single sword cut, one thin bright white diagonal slash line with tiny sparks" slash_small $s
o "two crossing sword cuts forming an X, thin bright white and pale gold slash lines" slash_cross $s
o "flying crescent blade wave projectile, single bright white and cyan crescent moon shaped energy wave moving forward" sword_wave $s
o "single small glowing crossbow bolt projectile, short pale yellow streak with a bright tip, horizontal" bolt_single $s
o "small round impact pop, tiny burst of white and teal sparks and smoke ring" bolt_pop $s
o "single small magic missile orb, glowing sky blue and white ball of energy with a short comet tail, horizontal" orb_shot $s
o "three curving homing magic missiles, three sky blue and violet comet orbs with long curved trails spreading" orb_homing $s
o "frozen ground patch, round patch of pale blue ice crystals and frost mist seen from above" frost_patch $s
done
echo FX_DONE
