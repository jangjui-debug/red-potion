#!/bin/zsh
# 사용: tools/render_class.sh <유닛> <FRONT> "<동작이름:파일:장수:루프 ...>"
# 예: tools/render_class.sh archer 0 "idle:-:6:1 walk:walking:8:1 atkA:standing_draw_arrow:atk8:0"
cd /Volumes/Workspace/게임작업/rpg/붉은물약
U=$1; FR=$2; LIST=(${=3})
M=art-source/새그림판/3D/$U/mixamo; O=art-source/새그림판/3D/$U/anim; mkdir -p $O art-source/새그림판/3D/$U/시트
run(){ local n=$1 f=$2 c=$3 l=$4; local mf=-; [ "$f" != "-" ] && mf=$M/motions/$f.fbx
  GEARSET=$U FRONT=$FR HEAD=${HEAD:-1.8} LEG=${LEG:-0.85} ORTHO=${ORTHO:-2.15} BR=${BR:-1.1} ${GROUND:+GROUND=$GROUND} \
  /Applications/Blender.app/Contents/MacOS/Blender -b -P tools/blender/render_anim.py -- $M/idle_skin.fbx $mf $O/$n $c $l 2>&1 | grep -E "DONE|rror" | sed "s/^/$U $n /"; }
i=0
for it in $LIST; do parts=(${(s/:/)it}); run $parts[1] $parts[2] $parts[3] $parts[4] & i=$((i+1)); (( i % 4 == 0 )) && wait; done; wait
for it in $LIST; do parts=(${(s/:/)it}); python3 tools/blender/to64.py $O/$parts[1] art-source/새그림판/3D/$U/시트/${U}_$parts[1].png ${PAL:-auto24} > /dev/null; done   # 기준 그림 팔레트는 너무 어두워 기본은 렌더 k-평균
echo "SHEETS $U"
