#!/bin/zsh
# mobrow.sh <out.png> <유닛...> : 유닛마다 한 줄(서기 2칸 + 걷기 3칸 + 공격 4칸, 남서 방향)로 미리보기를 만든다.
F=~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg
D=/Volumes/Workspace/게임작업/rpg/붉은물약/art-source/새그림판/3D
T=$(dirname $1)/_mobrow; mkdir -p $T
out=$1; shift
rows=()
for u in "$@"; do
  $F -v error -y -i $D/$u/시트/${u}_idle.png -i $D/$u/시트/${u}_walk.png -i $D/$u/시트/${u}_atkA.png -filter_complex "[0]crop=256:128:0:128[a];[1]crop=384:128:0:128[b];[2]crop=512:128:256:128[c];[a][b][c]hstack=3" -frames:v 1 $T/$u.png
  rows+=(-i $T/$u.png)
done
n=$#
$F -v error -y $rows -filter_complex "vstack=$n,scale=iw*2:ih*2:flags=neighbor[x];color=0x6b7a4f:s=2304x$((n*256))[bg];[bg][x]overlay=shortest=1" -frames:v 1 $out
