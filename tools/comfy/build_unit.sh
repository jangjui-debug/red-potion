#!/bin/zsh
# build_unit.sh <유닛> <방향 F|B> <영상> <"프롬프트"> <동작=프레임,프레임,...> ...
# 영상에서 장면을 골라 Flux로 다시 그리고(자세 유지, 그림풍 복원) 64칸 한 줄 그림으로 만든다 → art-source/새그림판/시트/<유닛>_<동작>_<방향>.png
cd /Volumes/Workspace/게임작업/rpg/붉은물약/tools/comfy
F=~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg; N=../../art-source/새그림판; U=$1; D=$2; V=$3; PR=$4; shift 4
W=$N/다시그리기/${U}_$D; mkdir -p $W $N/시트
for spec in "$@"; do act=${spec%%=*}; frames=(${(s:,:)${spec#*=}}); i=0; ins=()
  # GRID=1: 한 동작의 장면들을 바둑판 한 장으로 붙여 한꺼번에 다시 그린다(장면마다 투구·소품이 달라지는 것을 줄인다).
  if [ -n "$GRID" ] && [ ! -s $W/${act}_1_r.png ]; then
    n=${#frames}; cols=4; [ $n -le 6 ] && cols=3; [ $n -le 2 ] && cols=2; rows=$(( (n+cols-1)/cols )); gi=""; j=0
    for fr in $frames; do j=$((j+1)); $F -y -loglevel error -i $V -vf "select=eq(n\,$fr),crop=400:400:40:40,scale=384:384:flags=lanczos" -frames:v 1 $W/${act}_${j}_in.png
      [ -n "$SAT" ] && { $F -y -loglevel error -i $W/${act}_${j}_in.png -vf "eq=saturation=0.8" -frames:v 1 $W/${act}_${j}_p.png && mv $W/${act}_${j}_p.png $W/${act}_${j}_in.png; }
      gi="$gi -i $W/${act}_${j}_in.png"; done
    while [ $j -lt $((cols*rows)) ]; do j=$((j+1)); gi="$gi -i $W/${act}_${n}_in.png"; done
    $F -y -loglevel error ${=gi} -filter_complex "xstack=grid=${cols}x${rows}" -frames:v 1 $W/${act}_grid_in.png 2>/dev/null || $F -y -loglevel error ${=gi} -filter_complex "hstack=$cols" -frames:v 1 $W/${act}_grid_in.png
    python3 gen_i2i.py $W/${act}_grid_in.png "sprite sheet, a grid of frames of the same character with identical equipment in every frame, $PR" $W/${act}_grid_r.png ${DEN:-0.45} 7 >/dev/null 2>&1
    j=0; for fr in $frames; do j=$((j+1)); cx=$(( ((j-1)%cols)*384 )); cy=$(( ((j-1)/cols)*384 )); $F -y -loglevel error -i $W/${act}_grid_r.png -vf "crop=384:384:$cx:$cy,scale=768:768:flags=neighbor" -frames:v 1 $W/${act}_${j}_r.png; done
  fi
  for fr in $frames; do i=$((i+1)); k=$W/${act}_$i
    [ -s ${k}_r.png ] || { $F -y -loglevel error -i $V -vf "select=eq(n\,$fr),crop=400:400:40:40,scale=768:768:flags=lanczos" -frames:v 1 ${k}_in.png; [ -n "$PAL" ] && { $F -y -loglevel error -i ${k}_in.png -i $PAL -lavfi paletteuse=dither=none -frames:v 1 ${k}_p.png && mv ${k}_p.png ${k}_in.png; }; python3 gen_i2i.py ${k}_in.png "$PR" ${k}_r.png ${DEN:-0.52} 7 >/dev/null 2>&1; }
    $F -y -loglevel error -i ${k}_r.png -filter_complex "[0]split[x][y];[x]crop=6:6:2:2,scale=480:480:flags=neighbor,boxblur=20[bg];[y]scale=400:400:flags=area[a];[bg][a]overlay=40:40" -frames:v 1 ${k}_c.png; ins+=(${k}_c.png)
  done
  n=${#ins}
  $F -y -loglevel error -framerate 16 -start_number 1 -i $W/${act}_%d_c.png -frames:v $n -c:v libx264 -qp 0 -pix_fmt yuv444p -r 16 $W/$act.mp4
  python3 to_sprite.py $W/$act.mp4 $N/시트/${U}_${act}_$D.png $n 0 -1 32 ${SCALE:-0.2} | tail -1
done
