#!/bin/zsh
# build_unit_k4.sh <유닛> <F|B> <영상> <동작=프레임,...> ...  — 4차(코덱스·안티 의견 반영)
# 바뀐 점: 뒷모습 기준 그림은 좌우 반전판(<유닛>_back_m.png), 묘사에 '없어야 할 것' 명시, 칠하기 횟수·강도는 PASSES로,
#          축소는 to_sprite2(칸마다 발 맞춤 + 기준 그림 고정 팔레트). 결과: 다시그리기K4${WSUF}/, 시트K4/
cd /Volumes/Workspace/게임작업/rpg/붉은물약/tools/comfy
F=~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg; N=../../art-source/새그림판; U=$1; D=$2; V=$3; shift 3
W=$N/다시그리기K4${WSUF}/${U}_$D; OUT=$N/시트K4${WSUF}; mkdir -p $W $OUT
if [ $D = F ]; then REF=$N/기준/${U}_a.png; else REF=$N/기준/${U}_back_m.png; fi
DESC=${DESC:-the character}
NEG=${NEG:-"no horns, no spikes, no wings, no plume on the helmet, no white cloth, no second sword, no round shield"}
GRIP="the sword hilt is gripped firmly in the right fist, the shield is strapped to the outside of the left forearm with its face pointing outward"
if [ $D = F ]; then
  P="Redraw this frame as the exact same pixel-art character from the reference image ($DESC). Front three-quarter view. $GRIP. Keep the exact body pose, arm angles and weapon position of this frame. $NEG. Crisp retro 16-bit pixel art, full body, plain flat grey background."
else
  P="Redraw as the exact same pixel-art character from the reference image ($DESC), seen from directly BEHIND: we see the smooth closed back of the helmet and the long red cape covering the back between the shoulders. Face and chest are NOT visible. The sword is in the right hand on the right side of the picture, the shield on the left forearm on the left side of the picture. Keep the same stance and arm and weapon angles as this frame. $NEG. Crisp retro 16-bit pixel art, full body, plain flat grey background."
fi
PS=(${(s:,:)${PASSES:-0.65,0.6,0.55}}); SD=(${=SEEDS:-13 17 19 23})
for spec in "$@"; do act=${spec%%=*}; frames=(${(s:,:)${spec#*=}}); i=0; ins=()
  for fr in $frames; do i=$((i+1)); k=$W/${act}_$i
    if [ ! -s ${k}_r.png ]; then
      $F -y -loglevel error -i $V -vf "select=eq(n\,$fr),crop=400:400:40:40,scale=768:768:flags=lanczos" -frames:v 1 ${k}_in.png
      prev=${k}_in.png; j=0
      for dn in $PS; do j=$((j+1))
        GUID=${GUIDV:-3.0} python3 gen_kontext.py $REF $prev "$P" ${k}_k$j.png $dn ${SD[$j]} >/dev/null 2>&1
        prev=${k}_k$j.png
      done
      cp $prev ${k}_r.png
    fi
    $F -y -loglevel error -i ${k}_r.png -filter_complex "[0]split[x][y];[x]crop=6:6:2:2,scale=480:480:flags=neighbor,boxblur=20[bg];[y]scale=400:400:flags=area[a];[bg][a]overlay=40:40" -frames:v 1 ${k}_c.png; ins+=(${k}_c.png)
  done
  n=${#ins}
  $F -y -loglevel error -framerate 16 -start_number 1 -i $W/${act}_%d_c.png -frames:v $n -c:v libx264 -qp 0 -pix_fmt yuv444p -r 16 $W/$act.mp4
  FOOTALIGN=1 PALREF=$N/기준/${U}_a.png python3 to_sprite2.py $W/$act.mp4 $OUT/${U}_${act}_$D.png $n 0 -1 32 ${SCALE:-0.2} | tail -1
done
