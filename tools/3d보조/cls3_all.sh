#!/bin/zsh
# cls3_all.sh : 새 궁수·광전사·쌍검(archer3 등) 전체 동작을 128칸으로 렌더해 시험 사본의 archer/berserker/dual 자리에 넣는다.
cd /Volumes/Workspace/게임작업/rpg/붉은물약
T=작업_Claude_v145_3D그림/game
export LINE=4 RES=512 CELL=128 PAL=auto40 PITCH=22 HEAD=1.15 LEG=1.0 ORTHO=2.15 BR=1.05
pick() {
  local U=$1 n=$2 src=$3; shift 3
  local D=art-source/새그림판/3D/$U
  mkdir -p $D/anim/$n
  local i=0
  for f in "$@"; do
    for d in S SW W NW N; do cp $D/anim/$src/${d}_0$f.png $D/anim/$n/${d}_0$i.png; done
    i=$((i+1))
  done
  python3 tools/blender/to64.py $D/anim/$n $D/시트/${U}_$n.png auto40 > /dev/null
}
finish() {
  local U=$1 G=$2
  local D=art-source/새그림판/3D/$U
  pick $U hitL hit 0
  pick $U hitM hit 0 1
  pick $U hitH hit 0 1
  pick $U down die 3 4
  pick $U fly die 2 3 5
  for n in idle walk run atkA atkB atkC atkD die hitL hitM hitH down fly; do cp $D/시트/${U}_$n.png $T/art/px/dir_3d/${G}_$n.png; done
  echo FIN $U
}
D3=$PWD/art-source/새그림판/3D
TEX=$D3/archer3/tex_base_밝게.png tools/render_class.sh archer3 0 "idle:-:6:1 walk:walking:8:1 run:running:8:1 atkA:standing_draw_arrow:atk8:0 atkB:standing_aim_recoil:atk8:0 hit:hit_reaction:2:0 die:dying:6:0" 2>&1 | tail -1
cp art-source/새그림판/3D/archer3/시트/archer3_atkA.png art-source/새그림판/3D/archer3/시트/archer3_atkC.png
cp art-source/새그림판/3D/archer3/시트/archer3_atkB.png art-source/새그림판/3D/archer3/시트/archer3_atkD.png
finish archer3 archer
TEX=$D3/berserker3/tex_base_밝게.png tools/render_class.sh berserker3 0 "idle:-:6:1 walk:walk:8:1 run:run:8:1 atkA:slash:atk8:0 atkB:slash-2:atk8:0 atkC:jump_attack:atk8:0 hit:impact:2:0 die:death:6:0" 2>&1 | tail -1
cp art-source/새그림판/3D/berserker3/시트/berserker3_atkC.png art-source/새그림판/3D/berserker3/시트/berserker3_atkD.png
finish berserker3 berserker
TEX=$D3/dual3/tex_base_밝게.png tools/render_class.sh dual3 0 "idle:-:6:1 walk:walk:8:1 run:run:8:1 atkA:slash:atk8:0 atkB:slash-2:atk8:0 atkC:attack:atk8:0 hit:impact:2:0 die:death:6:0" 2>&1 | tail -1
cp art-source/새그림판/3D/dual3/시트/dual3_atkC.png art-source/새그림판/3D/dual3/시트/dual3_atkD.png
finish dual3 dual
echo CLS3DONE
