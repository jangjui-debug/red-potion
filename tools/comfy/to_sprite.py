#!/usr/bin/env python3
"""ComfyUI 모션 영상(webm) → 게임 사양 스프라이트 줄(64×64칸, N장, 투명 배경, 색 수 제한).
사용: python3 to_sprite.py <in.webm> <out.png> [장수 6] [시작프레임 0] [끝프레임 -1] [색 수 28]
한 방향 한 줄만 만든다. 발을 칸 아래 가운데에 맞춘다(게임 시트와 같은 기준)."""
import sys, subprocess, numpy as np
FF = '/Users/jangjui/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg'
src, out = sys.argv[1], sys.argv[2]
n = int(sys.argv[3]) if len(sys.argv) > 3 else 6
a = int(sys.argv[4]) if len(sys.argv) > 4 else 0
b = int(sys.argv[5]) if len(sys.argv) > 5 else -1
ncol = int(sys.argv[6]) if len(sys.argv) > 6 else 28
fixed = float(sys.argv[7]) if len(sys.argv) > 7 else 0   # 고정 배율(동작끼리 몸 크기를 맞춘다). 0이면 칸에 맞춤
import os
W = H = 480; CELL = int(os.environ.get('CELL', 64)); GAMMA = float(os.environ.get('GAMMA', 1))
raw = subprocess.run([FF, '-loglevel', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.float32)
if b < 0: b = len(fr) - 1
idx = np.round(np.linspace(a, b, n)).astype(int)
fr = fr[idx]
# 배경색: 프레임마다 네 귀퉁이의 중앙값. 배경과의 색 거리로 알파를 만든다.
masks = []
for f in fr:
    cs = np.concatenate([f[:24, :24].reshape(-1, 3), f[:24, -24:].reshape(-1, 3), f[-24:, :24].reshape(-1, 3), f[-24:, -24:].reshape(-1, 3)])
    bg = np.median(cs, axis=0)
    d = np.sqrt(((f - bg) ** 2).sum(-1))
    m = d > 34
    # 바닥 그림자(배경보다 조금 어두운 무채색 띠)는 뺀다
    sat = f.max(-1) - f.min(-1)
    shadow = (d <= 70) & (sat < 26) & (f.mean(-1) < bg.mean()) & (f.mean(-1) > bg.mean() - 80)
    m &= ~shadow
    masks.append(m)
masks = np.array(masks)
ys, xs = np.where(masks.any(0))
y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
bw, bh = x1 - x0, y1 - y0
scale = fixed or min((CELL - 2) / bw, (CELL - 2) / bh)
# 발 위치(아래 20% 높이의 가로 중앙값)를 칸 가운데에 맞춘다
fy, fx = np.where(masks[:, int(y1 - (y1 - y0) * .2):y1, :].any(0))
foot = (np.median(fx) - x0) * scale if len(fx) else bw * scale / 2
tw, th = max(1, int(round(bw * scale))), max(1, int(round(bh * scale)))
def area(img, tw, th):
    h, w = img.shape[:2]
    yi = (np.arange(h) * th // h); xi = (np.arange(w) * tw // w)
    o = np.zeros((th, tw) + img.shape[2:], np.float64); c = np.zeros((th, tw), np.float64)
    np.add.at(o, (yi[:, None], xi[None, :]), img); np.add.at(c, (yi[:, None], xi[None, :]), 1)
    return o / c.reshape((th, tw) + (1,) * (img.ndim - 2))
cells = []
for f, m in zip(fr, masks):
    f = f[y0:y1, x0:x1]; m = m[y0:y1, x0:x1].astype(np.float64)
    al = area(m, tw, th)
    rgb = area(f * m[..., None], tw, th) / np.maximum(al, 1e-6)[..., None]
    cells.append((rgb, al > 0.45))
# 색 수 줄이기: 전체 프레임의 불투명 픽셀로 간단한 k-means
px = np.concatenate([r[m] for r, m in cells])
rng = np.random.default_rng(1)
cen = px[rng.choice(len(px), min(ncol, len(px)), replace=False)].copy()
for _ in range(14):
    lab = ((px[:, None, :] - cen[None]) ** 2).sum(-1).argmin(1)
    for k in range(len(cen)):
        if (lab == k).any(): cen[k] = px[lab == k].mean(0)
sheet = np.zeros((CELL, CELL * n, 4), np.uint8)
ox, oy = int(round(CELL / 2 - foot)), CELL - 2 - th
for i, (rgb, m) in enumerate(cells):
    lab = ((rgb[:, :, None, :] - cen[None, None]) ** 2).sum(-1).argmin(-1)
    q = cen[lab]
    full = np.zeros((CELL, CELL, 4), np.uint8)
    sy0, sx0 = max(0, -oy), max(0, -ox); dy0, dx0 = max(0, oy), max(0, ox)
    hh, ww = min(th - sy0, CELL - dy0), min(tw - sx0, CELL - dx0)
    if hh > 0 and ww > 0:
        mm = m[sy0:sy0 + hh, sx0:sx0 + ww]
        full[dy0:dy0 + hh, dx0:dx0 + ww, :3] = np.clip(q[sy0:sy0 + hh, sx0:sx0 + ww], 0, 255).astype(np.uint8) * mm[..., None]
        full[dy0:dy0 + hh, dx0:dx0 + ww, 3] = mm * 255
    sheet[:, i * CELL:(i + 1) * CELL] = full
if GAMMA != 1:  # 어두운 색을 들어 올린다(바닥에 묻히지 않게)
    rgb = sheet[..., :3].astype(np.float64) / 255; sheet[..., :3] = np.clip((rgb ** GAMMA) * 255 + .5, 0, 255).astype(np.uint8)
subprocess.run([FF, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{CELL*n}x{CELL}', '-i', '-', out], input=sheet.tobytes())
print('saved', out, f'{n}장', f'원본 몸 {bw}×{bh}px → {tw}×{th}px', f'색 {len(cen)}')
