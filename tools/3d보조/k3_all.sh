#!/bin/zsh
# 새 기사(knight3) 전체 동작을 128칸으로 렌더하고 게임용 시트 14장을 만든다.
cd /Volumes/Workspace/게임작업/rpg/붉은물약
D=art-source/새그림판/3D/knight3
export K3_SH_ROT=-90,0,90 K3_SH_LOC=0,0.15,-0.06
export LINE=4 TEX=$PWD/$D/tex_base_은색.png RES=512 PITCH=22 HEAD=1.35 LEG=1.0 ORTHO=2.15 BR=1.05 CELL=128 PAL=auto40
tools/render_class.sh knight3 315 "idle:-:6:1 walk:walk:8:1 run:run:8:1 atkA:slash:atk8:0 atkB:slash-2:atk8:0 atkC:attack:atk8:0 atkH:jump_attack:atk8:0 hit:impact:4:0 die:death:6:0" 2>&1 | tail -2
# 이름 src 프레임들
pick() {
  local n=$1 src=$2; shift 2
  mkdir -p $D/anim/$n
  local i=0
  for f in "$@"; do
    for d in S SW W NW N; do cp $D/anim/$src/${d}_0$f.png $D/anim/$n/${d}_0$i.png; done
    i=$((i+1))
  done
  python3 tools/blender/to64.py $D/anim/$n $D/시트/knight3_$n.png auto40 > /dev/null
}
pick hitL hit 1
pick hitM hit 1 2
pick hitH hit 1 2
pick down die 3 4
pick fly die 2 3 5
cp $D/시트/knight3_atkC.png $D/시트/knight3_atkD.png
echo K3DONE
