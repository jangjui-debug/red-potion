#!/usr/bin/env python3
"""make_inner_wall.py <game dir> [K=30] : 돌 성벽 조각(castle/lv4_fort/wall_ne·nw)의 윗부분 K픽셀만 남겨
바닥에 내려 붙인 '낮은 내성 벽'(castle/inner_wall_ne·nw.png)을 만든다. 캔버스·기준점은 원본과 같다."""
import sys, os, subprocess, numpy as np
FF = os.path.expanduser('~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg')
g = sys.argv[1]; K = int(sys.argv[2]) if len(sys.argv) > 2 else 26
def read(p):
    import re
    e = subprocess.run([FF, '-i', p], capture_output=True, text=True).stderr
    w, h = map(int, re.search(r'Video:.*?, (\d+)x(\d+)', e).groups())
    a = np.frombuffer(subprocess.run([FF, '-v', 'error', '-i', p, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], capture_output=True).stdout, np.uint8).reshape(h, w, 4).copy()
    return a
def write(a, p):
    h, w = a.shape[:2]
    subprocess.run([FF, '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{w}x{h}', '-i', '-', p], input=a.tobytes(), check=True)
for d in ('ne', 'nw'):
    a = read(f'{g}/art/px/castle/lv4_fort/wall_{d}.png'); h, w = a.shape[:2]; out = np.zeros_like(a)
    for x in range(w):
        ys = np.nonzero(a[:, x, 3] > 40)[0]
        if not len(ys): continue
        y0, y1 = ys[0], ys[-1]
        B = 14                                   # 아래쪽 돌 면은 그대로 두고, 가운데를 덜어 낸다
        if y1 - y0 + 1 <= K + B: out[y0:y1 + 1, x] = a[y0:y1 + 1, x]; continue
        out[y1 - B + 1:y1 + 1, x] = a[y1 - B + 1:y1 + 1, x]
        out[y1 - B - K + 1:y1 - B + 1, x] = a[y0:y0 + K, x]
    write(out, f'{g}/art/px/castle/inner_wall_{d}.png')
    print('inner_wall_' + d, w, h)

# 내성 문: 돌 성문 그림을 그대로(또는 CUT 픽셀 낮춰) 쓴다. 문 위쪽 돌 띠를 열마다 CUT 만큼 덜어 낸다.
CUT = int(sys.argv[3]) if len(sys.argv) > 3 else 0
for side in ('east', 'south', 'west', 'north'):
    a = read(f'{g}/art/px/castle/lv4_fort/gate_{side}.png'); h, w = a.shape[:2]; out = np.zeros_like(a)
    for x in range(w):
        ys = np.nonzero(a[:, x, 3] > 40)[0]
        if not len(ys): continue
        y0, y1 = ys[0], ys[-1]; keep = 58                      # 바닥에서 문 높이만큼은 그대로
        if CUT <= 0 or y1 - y0 + 1 <= keep + CUT + 8: out[y0:y1 + 1, x] = a[y0:y1 + 1, x]; continue
        out[y1 - keep + 1:y1 + 1, x] = a[y1 - keep + 1:y1 + 1, x]
        top = a[y0:y1 - keep - CUT + 1, x]
        out[y1 - keep - len(top) + 1:y1 - keep + 1, x] = top
    write(out, f'{g}/art/px/castle/inner_gate_{side}.png'); print('inner_gate_' + side, w, h)
