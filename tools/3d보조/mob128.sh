#!/bin/zsh
# mob128.sh <유닛> <FRONT> : 몬스터를 128칸으로 렌더하고 게임용 시트 11장을 만든다(적 빨강은 호박색으로 바꿈).
# 필요한 동작: mixamo/idle_skin.fbx, motions/walk run atkA atkB death (.fbx)
U=$1
FR=${2:-0}
S=/private/tmp/claude-501/-Users-jangjui-Desktop-Workspace/0d0bb741-dde1-42dc-ad25-2b0dbbb339d4/scratchpad
cd /Volumes/Workspace/게임작업/rpg/붉은물약
D=art-source/새그림판/3D/$U
export GEAR=${GEAR:-0} LINE=4 RES=512 PITCH=22 HEAD=${HEAD:-1.15} LEG=1.0 ORTHO=${ORTHO:-2.15} BR=1.05 CELL=128 PAL=auto40
tools/render_class.sh $U $FR "idle:-:6:1 walk:walk:8:1 run:run:8:1 atkA:atkA:atk8:0 atkB:atkB:atk8:0 die:death:6:0" 2>&1 | tail -1
pick() {
  local n=$1 src=$2; shift 2
  mkdir -p $D/anim/$n
  local i=0
  for f in "$@"; do
    for d in S SW W NW N; do cp $D/anim/$src/${d}_0$f.png $D/anim/$n/${d}_0$i.png; done
    i=$((i+1))
  done
  python3 tools/blender/to64.py $D/anim/$n $D/시트/${U}_$n.png auto40 > /dev/null
}
pick hitL die 1
pick hitM die 1 2
pick hitH die 1 2
pick down die 3 4
pick fly die 2 3 5
python3 /Volumes/Workspace/게임작업/rpg/붉은물약/tools/3d보조/nored.py $D/시트
echo MOBDONE $U
