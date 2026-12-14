"""cut_prop.py <raw.png> <out.png> [scale=0.22] : 단색(청회색) 바탕의 소품 원본에서 바탕과 바닥 그림자를 지우고 게임 크기로 줄인다.
바탕 판정: 테두리에서 이어진 픽셀 중 '청회색 계열'(파랑이 빨강보다 뚜렷이 큼, 채도 낮음)만 지운다. 물체 안쪽의 비슷한 색은 남는다."""
import sys, os, subprocess, re, numpy as np
from collections import deque
FF = os.path.expanduser('~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg')
src, out = sys.argv[1], sys.argv[2]; sc = float(sys.argv[3]) if len(sys.argv) > 3 else 0.22
e = subprocess.run([FF, '-i', src], capture_output=True, text=True).stderr
w, h = map(int, re.search(r'Video:.*?, (\d+)x(\d+)', e).groups())
a = np.frombuffer(subprocess.run([FF, '-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout, np.uint8).reshape(h, w, 3).astype(int)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
edge = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]); bg = np.median(edge, 0)
d = np.abs(a - bg).sum(2)
hue_like = (b - r > 14) & (g >= r - 4) & (b >= g - 6) & ((b - r) < 90)      # 청회색 계열(밝기 무관 → 그림자 포함)
# STRICT=<허용오차>: 물체가 청회색·무쇠색이면 색상 규칙을 끄고 바탕색과 가까운 픽셀만 지운다(그림자는 조금 남을 수 있음)
T = os.environ.get('STRICT')
cand = (d < int(T)) if T else ((d < 60) | (hue_like & (a.max(2) > 55)))
seen = np.zeros((h, w), bool); q = deque()
for x in range(w):
    for y in (0, h - 1):
        if cand[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
for y in range(h):
    for x in (0, w - 1):
        if cand[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
while q:
    y, x = q.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        yy, xx = y + dy, x + dx
        if 0 <= yy < h and 0 <= xx < w and cand[yy, xx] and not seen[yy, xx]: seen[yy, xx] = True; q.append((yy, xx))
alpha = ~seen
# 작은 떨어진 조각(글자 흔적·먼지) 지우기: 가장 큰 덩어리의 2% 미만은 버린다
lab = np.zeros((h, w), int); sizes = [0]; n = 0
for y0, x0 in zip(*np.nonzero(alpha)):
    if lab[y0, x0]: continue
    n += 1; lab[y0, x0] = n; q.append((y0, x0)); c = 0
    while q:
        y, x = q.popleft(); c += 1
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < h and 0 <= xx < w and alpha[yy, xx] and not lab[yy, xx]: lab[yy, xx] = n; q.append((yy, xx))
    sizes.append(c)
big = max(sizes); keep = np.array([s >= big * 0.02 for s in sizes]); alpha &= keep[lab]
ys, xs = np.nonzero(alpha); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
# HOLES=<허용오차>: 테두리와 이어지지 않은 안쪽 구멍(수레 덮개 틀 사이 등)에 남은 바탕색도 지운다
if os.environ.get('HOLES'):
    alpha &= ~(d < int(os.environ['HOLES']))
# NODIRT=<비율>: 물체 아래쪽 그 비율만큼에서 밝은 흙색 받침을 지운다(바퀴·나무는 어두워서 남는다)
if os.environ.get('NODIRT'):
    cutd = int(y1 - (y1 - y0) * float(os.environ['NODIRT']))
    dm = (r > 135) & (r > g + 12) & (g > b + 12); dm[:cutd] = False; alpha &= ~dm
# NOGREEN=<비율>: 물체 아래쪽 그 비율만큼에서 풀색 받침을 지운다(수레·목책처럼 풀 받침이 딸려 나온 그림용)
if os.environ.get('NOGREEN'):
    cut = int(y1 - (y1 - y0) * float(os.environ['NOGREEN']))
    gm = (g > r + 6) & (g > b + 8); gm[:cut] = False; alpha &= ~gm
    ys, xs = np.nonzero(alpha); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
# TRIMB=<비율>: 물체 아래쪽 그 비율만큼을 잘라 버린다(받침 판의 앞 모서리 제거용)
if os.environ.get('TRIMB'):
    alpha[int(y1 - (y1 - y0) * float(os.environ['TRIMB'])):] = False
    ys, xs = np.nonzero(alpha); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
# TW/TH: 결과가 이 폭·높이 안에 들어가게 배율을 정한다(scale 인자 대신)
if os.environ.get('TW'):
    sc = min(float(os.environ['TW']) / (x1 - x0), float(os.environ.get('TH', 1e9)) / (y1 - y0))
rgba = np.dstack([a, alpha * 255])[y0:y1, x0:x1].astype(np.uint8)
ow, oh = max(8, round((x1 - x0) * sc)), max(8, round((y1 - y0) * sc))
tmp = out + '.raw.png'
subprocess.run([FF, '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{x1-x0}x{y1-y0}', '-i', '-', tmp], input=rgba.tobytes(), check=True)
subprocess.run([FF, '-v', 'error', '-y', '-i', tmp, '-vf', f'premultiply=inplace=1,scale={ow}:{oh}:flags=area,unpremultiply=inplace=1,geq=r=r(X\\,Y):g=g(X\\,Y):b=b(X\\,Y):a=if(gt(alpha(X\\,Y)\\,128)\\,255\\,0)', out], check=True)
os.remove(tmp); print(os.path.basename(out), ow, oh)
