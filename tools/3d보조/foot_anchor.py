"""foot_anchor.py [--apply] : dir_3d 시트에서 유닛별 발바닥 줄을 재서 units.json 의 ay 와 비교한다.
무기가 아래로 내려온 칸에 속지 않게, 몸 중심(불투명 픽셀 무게중심) 좌우 18칸 안의 가장 아래 줄을 보고
idle·walk 모든 칸의 중앙값을 쓴다. --apply 면 몬스터(직업 4종 제외)의 ay 를 고치고 file 메타도 맞춘다."""
import subprocess, os, re, json, sys, numpy as np
FF = os.path.expanduser('~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg')
R = '/Volumes/Workspace/게임작업/rpg/붉은물약/game/'
d = R + 'art/px/dir_3d/'; U = json.load(open(d + 'units.json'))
HERO = {'knight', 'archer', 'berserker', 'dual'}
def load(p):
    e = subprocess.run([FF, '-i', p], capture_output=True, text=True).stderr
    w, h = map(int, re.search(r'Video:.*?, (\d+)x(\d+)', e).groups())
    return np.frombuffer(subprocess.run([FF, '-v', 'error', '-i', p, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], capture_output=True).stdout, np.uint8).reshape(h, w, 4)
for u, m in U.items():
    c = m['cell']; rows = []
    for act in ('idle', 'walk'):
        p = d + u + '_' + act + '.png'
        if not os.path.exists(p): continue
        a = load(p)[..., 3] > 0
        for r in range(5):
            for f in range(a.shape[1] // c):
                cell = a[r*c:(r+1)*c, f*c:(f+1)*c]
                if not cell.any(): continue
                cx = int(np.nonzero(cell)[1].mean())
                body = cell[:, max(cx-18, 0):cx+19]
                rows.append(int(np.nonzero(body.any(1))[0][-1]))
    foot = int(np.median(rows)); lo, hi = int(np.percentile(rows, 10)), int(np.percentile(rows, 90))
    new = foot + 1
    print(f"{u:12s} ay {m['ay']:3d}  발 중앙값 {foot} (10~90%: {lo}~{hi})  → {new}{'  (직업: 그대로)' if u in HERO else ''}")
    if '--apply' in sys.argv and u not in HERO: m['ay'] = new
if '--apply' in sys.argv:
    s = json.dumps(U, ensure_ascii=False, indent=2)
    open(d + 'units.json', 'w', encoding='utf-8').write(s + '\n')
    open(R + 'js/art_dir3d_file_meta.js', 'w', encoding='utf-8').write('window.DIR_3D_FILE_META = ' + s + ';\n')
    print('APPLIED')
