#!/bin/zsh
# gen_fx_1208.sh : 두 단추 바퀴 기술(18개)의 효과 그림 원본. 검은 바탕 위 빛 효과(게임에서 '밝게 더하기'로 그린다). 빨강 없음.
cd /Volumes/Workspace/게임작업/rpg/붉은물약
D=art-source/새그림판/비축_1208/기술효과; mkdir -p $D
TO="game visual effect sprite, glowing energy on a pure solid black background, centered, isolated, top-down three-quarter view, crisp pixel art, high contrast, no characters, no weapons, no text, no red color, no ground, no frame."
o() { [ -f $D/$2_s$3.png ] || LORA=0.8 python3 tools/comfy/gen.py "Retro 16-bit pixel art $1, $TO" $D/$2_s$3.png 1024 1024 $3 | tail -1; }
for s in 7 19 31; do
o "wide crescent sword slash arc, bright white and pale gold swoosh trail, sharp leading edge" slash_arc $s
o "full circular spinning sword slash ring, white and gold whirlwind blade trail forming a complete circle seen from above" slash_ring $s
o "triple layered spinning slash vortex, three concentric white gold and violet blade rings, powerful" slash_vortex $s
o "straight forward dash streak, long horizontal white and cyan speed line with sparks" dash_streak $s
o "golden battle aura burst, rising gold light rays and small sparks in a circle seen from above" aura_gold $s
o "steel blue shield barrier dome, hexagon plates of pale cyan light, defensive ward seen from above" ward_cyan $s
o "violet and gold rage aura explosion, radiating violet flames and gold sparks in a ring" aura_violet $s
o "ground shockwave ring expanding, cracked dust ring of white and pale yellow light seen from above" shock_ring $s
o "fan shaped burst of many small glowing crossbow bolts spreading forward, pale yellow streaks" bolt_fan $s
o "single long piercing energy bolt streak, bright cyan white lance of light, horizontal" bolt_pierce $s
o "explosion blast of yellow white and teal smoke puff, round burst with sparks, no red no orange" blast_yellow $s
o "rain of many glowing arrows falling down from the sky, pale gold streaks falling vertically with impact sparks" arrow_rain $s
o "round arcane shield bubble refilling, cyan and white rune circle with sparkles seen from above" mana_ward $s
o "frost nova burst, ice crystal shards radiating in a circle, pale blue and white snowflakes" frost_nova $s
o "frost aura ring of drifting ice crystals and cold mist, pale cyan, seen from above" frost_aura $s
o "arcane overcharge flare, swirling violet and cyan magic energy vortex with stars" arcane_flare $s
o "magic pulse ring, expanding sky blue and white circular wave of light seen from above" pulse_ring $s
o "multiple lightning bolts striking down, bright yellow white forked lightning with impact flashes" lightning_strike $s
o "huge arcane explosion, giant sphere of white violet and cyan light with rune ring and star sparks" arcane_nova $s
o "magic rune circle on the floor, glowing teal and violet spiral glyph seen from above" rune_circle $s
o "chain lightning arc jumping, zigzag yellow white electric arc, horizontal" chain_arc $s
o "small impact hit spark, white and pale yellow star burst" hit_spark $s
o "level up ring flare, thin bright ring of light with rising particles, silver white" ring_silver $s
o "level up ring flare, thin bright ring of light with rising particles, lime green" ring_green $s
o "level up ring flare, thin bright ring of light with rising particles, violet purple" ring_violet $s
done
echo FX_DONE
