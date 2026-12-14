#!/bin/zsh
# resheet_all.sh : Blender 재렌더 없이, 남아 있는 anim/ 렌더로 128칸 시트를 다시 굽고(외곽선 2칸) 본판 dir_3d 에 넣는다.
# 여러 번 돌려도 결과가 같다. 코덱스 작업본을 본판에 넣은 뒤에는 한 번 더 돌린다(옛 시트로 덮였을 수 있음).
cd /Volumes/Workspace/게임작업/rpg/붉은물약
G=${1:-game}/art/px/dir_3d
export CELL=128
bake() {  # 유닛 게임이름 적여부
  local U=$1 N=$2 MOB=$3 D=art-source/새그림판/3D/$1
  for s in $D/시트/${U}_*.png; do
    case $s in *_x4.png) continue;; esac
    local a=${${s:t:r}#${U}_}
    [ -d $D/anim/$a ] && python3 tools/blender/to64.py $D/anim/$a $s auto40 > /dev/null
  done
  case $U in
    knight3|berserker3|dual3) cp $D/시트/${U}_atkC.png $D/시트/${U}_atkD.png;;
    archer3) cp $D/시트/${U}_atkA.png $D/시트/${U}_atkC.png; cp $D/시트/${U}_atkB.png $D/시트/${U}_atkD.png;;
  esac
  [ "$MOB" = 1 ] && python3 tools/3d보조/nored.py $D/시트 > /dev/null
  local n=0
  for g in $G/${N}_*.png; do
    local a=${${g:t:r}#${N}_}
    [ -f $D/시트/${U}_$a.png ] && cp $D/시트/${U}_$a.png $g && n=$((n+1))
  done
  echo "$N ${n}장"
}
bake knight3 knight 0
bake archer3 archer 0
bake berserker3 berserker 0
bake dual3 dual 0
for u in goblin orc orcSpear ogre gobChief rockGob skeleton skelSoldier skelarcher; do bake $u $u 1; done
echo RESHEET_DONE
