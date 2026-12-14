#!/bin/zsh
COMFY=${COMFY_URL:-http://COMFY_HOST:8188}   # set COMFY_URL to your ComfyUI server
# 사용: tools/make3d.sh <유닛> "<영문 외형 설명>" [seed=7]
# 기준 그림(art-source/새그림판/기준/<유닛>_a.png) → Kontext 3D 렌더(무기·망토 없이, 팔 벌린 자세) → 배경 지우기
# → TRELLIS 2 텍스처 굽기 → Mixamo용 FBX. 결과: art-source/새그림판/3D/<유닛>/
set -e
U=$1; DESC=$2; SEED=${3:-7}
cd /Volumes/Workspace/게임작업/rpg/붉은물약
D=art-source/새그림판/3D/$U; mkdir -p $D/mixamo
F=~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg
SCR=/private/tmp/claude-501/-Users-jangjui-Desktop-Workspace/0d0bb741-dde1-42dc-ad25-2b0dbbb339d4/scratchpad
P="Convert this pixel art character into a high quality 3D rendered game character model with smooth shading and soft studio lighting. ${DESC}. Remove any cape and remove all weapons, bows, quivers and shields, hands empty with closed fists. Standing straight upright in a T-pose: both arms stretched straight out horizontally to the sides at shoulder height with a clear gap between arms and body, fists closed, legs slightly apart. Full body, front view, plain white background, no shadow on the ground."
if [ -n "$SRC3D" ]; then cp "$SRC3D" $D/${U}_3d.png; else LORA=0 GUID=2.5 python3 tools/comfy/gen_kontext.py art-source/새그림판/기준/${U}_a.png - "$P" $D/${U}_3d.png 1.0 $SEED | tail -1; fi   # SRC3D=이미 만든 3D 그림
# 배경 지우기
WH=$($F -i $D/${U}_3d.png 2>&1 | grep -oE 'Video:.*' | grep -oE ', [0-9]+x[0-9]+' | head -1 | tr -d ', '); W=${WH%x*}; H=${WH#*x}
$F -v error -y -i $D/${U}_3d.png -f rawvideo -pix_fmt rgb24 $SCR/$U.rgb
python3 - $SCR/$U.rgb $W $H $SCR/$U.rgba <<'E'
import sys, numpy as np
p, W, H, o = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
a = np.fromfile(p, np.uint8).reshape(H, W, 3).astype(int)
mx = a.max(2); mn = a.min(2); cand = (mx > 185) & ((mx - mn) < 30)
m = np.zeros((H, W), bool); m[0] = cand[0]; m[-1] = cand[-1]; m[:, 0] = cand[:, 0]; m[:, -1] = cand[:, -1]
cand2 = cand.copy(); cand2[int(H * .8):] |= ((mx > 140) & ((mx - mn) < 55))[int(H * .8):]   # 발밑 푸르스름한 그림자
cand = cand2
m[int(H * .75):] |= cand[int(H * .75):]
while True:
    n = m.copy(); n[1:] |= m[:-1]; n[:-1] |= m[1:]; n[:, 1:] |= m[:, :-1]; n[:, :-1] |= m[:, 1:]; n &= cand
    if (n == m).all(): break
    m = n
np.dstack([a.astype(np.uint8), np.where(m, 0, 255).astype(np.uint8)]).tofile(o)
E
$F -v error -y -f rawvideo -pix_fmt rgba -s ${W}x${H} -i $SCR/$U.rgba $D/${U}_3d_cut.png
curl -s -m 60 -F "image=@$D/${U}_3d_cut.png;filename=redpotion_${U}_cut.png" -F overwrite=true $COMFY/upload/image > /dev/null
python3 - $SCR/trellis_v2.json $SCR/trellis_$U.json $U <<'E'
import sys, json
d = json.load(open(sys.argv[1])); G = d['prompt']; u = sys.argv[3]
G['1']['inputs']['image'] = f'redpotion_{u}_cut.png'
G['56']['inputs']['filename_prefix'] = f'3d/redpotion_{u}_tex'
G['57']['inputs']['filename_prefix'] = f'redpotion_{u}_basecolor'
json.dump(d, open(sys.argv[2], 'w'))
E
ID=$(curl -s -m 30 -X POST -H 'Content-Type: application/json' --data @$SCR/trellis_$U.json $COMFY/prompt | python3 -c "import sys,json;print(json.load(sys.stdin)['prompt_id'])")
for i in $(seq 1 120); do
  r=$(curl -s -m 10 $COMFY/history/$ID); echo "$r" | grep -q '"status_str"' && break; sleep 10
done
GLB=$(echo "$r" | python3 -c "
import sys,json; d=list(json.loads(sys.stdin.read(),strict=False).values())[0]
print(d['status']['status_str'])
for v in d['outputs'].values():
  for x in v.get('3d',[]): print(x['filename'])" | tail -1)
curl -s "$COMFY/view?filename=$GLB&subfolder=3d&type=output" -o $D/${U}_tex.glb
B=/Applications/Blender.app/Contents/MacOS/Blender
$B -b -P tools/blender/preview_glb.py -- $D/${U}_tex.glb $D/미리보기 > /dev/null 2>&1
$F -v error -y -i $D/미리보기/front.png -i $D/미리보기/q34.png -i $D/미리보기/side.png -i $D/미리보기/back.png -filter_complex "[0][1][2][3]hstack=4,scale=1536:-1" $D/_${U}_4면.png
$B -b -P tools/blender/prep_mixamo.py -- $D/${U}_tex.glb $D/mixamo/${U}_for_mixamo.fbx 40000 2>&1 | grep -E "FACES|SAVED"
echo "DONE $U"
