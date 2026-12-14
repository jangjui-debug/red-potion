#!/bin/zsh
# build_unit_k.sh <유닛> <F|B> <영상> <동작=프레임,...> ...  — Kontext 판(기준 그림 고정, 3번 겹쳐 칠하기)
# 기준: art-source/새그림판/기준/<유닛>_a.png(F) / <유닛>_back.png(B). 결과: art-source/새그림판/다시그리기K/<유닛>_<방향>/, art-source/새그림판/시트K/<유닛>_<동작>_<방향>.png
cd /Volumes/Workspace/게임작업/rpg/붉은물약/tools/comfy
F=~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg; N=../../art-source/새그림판; U=$1; D=$2; V=$3; shift 3
W=$N/다시그리기K${WSUF}/${U}_$D; mkdir -p $W $N/시트K
if [ $D = F ]; then REF=$N/기준/${U}_a.png; VIEW="front three-quarter view"; else REF=$N/기준/${U}_back.png; VIEW="back view seen from behind, face not visible"; fi
DESC=${DESC:-the character}
P0="Redraw this frame as the exact same pixel-art character from the reference image ($DESC): same helmet or hair, same armor and clothes, same cape and colors, same weapon. $VIEW. Keep the exact body pose, arm angles and weapon position of this frame. Crisp retro 16-bit pixel art, full body, plain flat grey background."
PB="Redraw as the exact same pixel-art character from the reference image ($DESC), seen from directly BEHIND: we see the back of the helmet and the red cape hanging down the back. Face and chest are NOT visible. Keep the same stance, leg positions and arm and weapon angles as this frame, holding the same longsword and shield. Crisp retro 16-bit pixel art, full body, plain flat grey background."
P=$P0; [ $D = B ] && [ -n "$BACKFIX" ] && P=$PB
SD=(${=SEEDS:-13 17 19}); D1=${D1:-0.65}
for spec in "$@"; do act=${spec%%=*}; frames=(${(s:,:)${spec#*=}}); i=0; ins=()
  for fr in $frames; do i=$((i+1)); k=$W/${act}_$i
    if [ ! -s ${k}_r.png ]; then
      $F -y -loglevel error -i $V -vf "select=eq(n\,$fr),crop=400:400:40:40,scale=768:768:flags=lanczos" -frames:v 1 ${k}_in.png
      GUID=3.0 python3 gen_kontext.py $REF ${k}_in.png "$P" ${k}_k1.png $D1 ${SD[1]} >/dev/null 2>&1
      GUID=3.0 python3 gen_kontext.py $REF ${k}_k1.png "$P" ${k}_k2.png 0.6 ${SD[2]} >/dev/null 2>&1
      GUID=3.0 python3 gen_kontext.py $REF ${k}_k2.png "$P" ${k}_r.png 0.55 ${SD[3]} >/dev/null 2>&1
    fi
    $F -y -loglevel error -i ${k}_r.png -filter_complex "[0]split[x][y];[x]crop=6:6:2:2,scale=480:480:flags=neighbor,boxblur=20[bg];[y]scale=400:400:flags=area[a];[bg][a]overlay=40:40" -frames:v 1 ${k}_c.png; ins+=(${k}_c.png)
  done
  n=${#ins}
  $F -y -loglevel error -framerate 16 -start_number 1 -i $W/${act}_%d_c.png -frames:v $n -c:v libx264 -qp 0 -pix_fmt yuv444p -r 16 $W/$act.mp4
  python3 to_sprite.py $W/$act.mp4 $N/시트K/${U}_${act}_$D.png $n 0 -1 32 ${SCALE:-0.2} | tail -1
done
