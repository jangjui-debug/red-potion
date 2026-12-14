#!/usr/bin/env python3
"""ComfyUI 건물 그림(단색 배경 + 돌바닥 받침) → 게임 마을 건물 스프라이트.

쓰기:  to_building.py <in.png> <out.png> [--like 기존.png] [--size 240] [--measure]
- 배경은 가장자리에서 번져 들어가며 지운다(건물 안의 파란 창문은 남는다).
- 받침 마름모의 좌·우 꼭짓점을 찾아, 기존 게임 건물(--like)의 받침 폭·위치에 맞춘다.
- PIL 없이 ffmpeg로 읽고 쓴다.
"""
import subprocess, sys, os
from collections import deque

FF = os.path.expanduser('~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg')

def size_of(path):
    out = subprocess.run([FF, '-i', path], capture_output=True, text=True).stderr
    for tok in out.replace(',', ' ').split():
        if 'x' in tok and tok.replace('x', '').isdigit():
            w, h = tok.split('x'); return int(w), int(h)
    raise SystemExit('크기를 못 읽음 ' + path)

def read(path):
    w, h = size_of(path)
    raw = subprocess.run([FF, '-loglevel', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'],
                         capture_output=True).stdout
    assert len(raw) == w * h * 4, (len(raw), w, h)
    return w, h, bytearray(raw)

def write(path, w, h, buf):
    subprocess.run([FF, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{w}x{h}',
                    '-i', '-', '-frames:v', '1', path], input=bytes(buf), check=True)

def key_background(w, h, px, tol=58):
    """가장자리에서 시작해 배경색과 비슷한 칸을 투명하게."""
    def col(i): return px[i*4], px[i*4+1], px[i*4+2]
    corners = [col(0), col(w-1), col((h-1)*w), col(h*w-1), col(w//2), col((h-1)*w + w//2)]
    bg = tuple(sorted(c[k] for c in corners)[len(corners)//2] for k in range(3))
    tol = int(os.environ.get("BG_TOL", tol)); shadow = not os.environ.get("NO_SHADOW")
    def like(i):
        r, g, b = col(i)
        if abs(r-bg[0]) + abs(g-bg[1]) + abs(b-bg[2]) < tol: return True
        # 배경 위에 드리운 옅은 그림자: 색 비율은 배경과 같고 조금 어둡다
        if not shadow: return False
        s, t = r+g+b, sum(bg)
        if s < 60 or s > t: return False
        k = s / t
        return k > 0.62 and abs(r-bg[0]*k) + abs(g-bg[1]*k) + abs(b-bg[2]*k) < 34
    seen = bytearray(w*h); q = deque()
    for x in range(w):
        for y in (0, h-1): q.append(y*w+x)
    for y in range(h):
        for x in (0, w-1): q.append(y*w+x)
    while q:
        i = q.popleft()
        if seen[i]: continue
        seen[i] = 1
        if px[i*4+3] and not like(i): continue
        px[i*4+3] = 0
        x, y = i % w, i // w
        if x > 0: q.append(i-1)
        if x < w-1: q.append(i+1)
        if y > 0: q.append(i-w)
        if y < h-1: q.append(i+w)
    # 외톨이 점 지우기
    for _ in range(2):
        kill = []
        for y in range(1, h-1):
            for x in range(1, w-1):
                i = y*w+x
                if px[i*4+3] and sum(1 for d in (-1, 1, -w, w) if px[(i+d)*4+3]) <= 1: kill.append(i)
        for i in kill: px[i*4+3] = 0
    # 테두리에 남은 배경색 물(파란 띠) 벗기기: 투명 칸과 닿은 칸 중 배경 빛깔이 도는 것
    def tinted(i):
        r, g, b = col(i); m = max(bg); k = bg.index(m)
        c = (r, g, b); others = [c[j] for j in range(3) if j != k]
        return c[k] > max(others) + 18 and abs(r-bg[0]) + abs(g-bg[1]) + abs(b-bg[2]) < 330
    rows = [y for y in range(h) if any(px[(y*w+x)*4+3] for x in range(0, w, 4))]
    half = (rows[0] + rows[-1]) // 2 if rows else 0   # 위쪽(굴뚝·깃발)은 건드리지 않는다
    for _ in range(60):
        kill = []
        for y in range(max(1, half), h-1):
            for x in range(1, w-1):
                i = y*w+x
                if px[i*4+3] and tinted(i) and any(not px[(i+d)*4+3] for d in (-1, 1, -w, w)): kill.append(i)
        if not kill: break
        for i in kill: px[i*4+3] = 0
    # 가장 큰 덩어리만 남긴다(서명 낙서, 떨어진 돌 조각 제거)
    lab = [0]*(w*h); best = (0, 0); n = 0
    for s0 in range(w*h):
        if not px[s0*4+3] or lab[s0]: continue
        n += 1; lab[s0] = n; q = deque([s0]); c = 0
        while q:
            i = q.popleft(); c += 1; x = i % w
            for j in (i-1 if x else -1, i+1 if x < w-1 else -1, i-w, i+w):
                if 0 <= j < w*h and px[j*4+3] and not lab[j]: lab[j] = n; q.append(j)
        if c > best[0]: best = (c, n)
    for i in range(w*h):
        if lab[i] and lab[i] != best[1]: px[i*4+3] = 0
    return bg

def base_of(w, h, px):
    """받침 마름모: 맨 왼쪽·맨 오른쪽 불투명 칸과 맨 아래 줄."""
    xs = [w, -1]; ys = [0, 0]; top = h; bot = -1
    for y in range(h):
        row = [x for x in range(w) if px[(y*w+x)*4+3] > 127]
        if not row: continue
        top = min(top, y); bot = y
        if row[0] < xs[0]: xs[0], ys[0] = row[0], y
        if row[-1] > xs[1]: xs[1], ys[1] = row[-1], y
    if bot < 0: raise SystemExit('그림이 비었음')
    return {'left': (xs[0], ys[0]), 'right': (xs[1], ys[1]), 'top': top, 'bottom': bot,
            'width': xs[1]-xs[0]+1, 'cx': (xs[0]+xs[1])/2, 'cy': (ys[0]+ys[1])/2}

def resample(w, h, px, scale, ox, oy, W, H):
    """영역 평균으로 줄여서 (ox,oy)에 놓는다. 알파는 반 넘으면 불투명."""
    out = bytearray(W*H*4); inv = 1/scale
    for Y in range(H):
        y0 = (Y-oy)*inv; y1 = y0+inv
        if y1 <= 0 or y0 >= h: continue
        for X in range(W):
            x0 = (X-ox)*inv; x1 = x0+inv
            if x1 <= 0 or x0 >= w: continue
            r = g = b = a = n = 0
            for sy in range(max(0, int(y0)), min(h, int(y1)+1)):
                for sx in range(max(0, int(x0)), min(w, int(x1)+1)):
                    i = (sy*w+sx)*4; n += 1
                    if px[i+3] > 127: r += px[i]; g += px[i+1]; b += px[i+2]; a += 1
            if n and a*2 > n:
                o = (Y*W+X)*4; out[o], out[o+1], out[o+2], out[o+3] = r//a, g//a, b//a, 255
    return out

def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    opt = {a.split('=')[0]: (a.split('=')[1] if '=' in a else True) for a in sys.argv[1:] if a.startswith('--')}
    if '--measure' in opt:
        for p in args:
            w, h, px = read(p); print(os.path.basename(p), w, h, base_of(w, h, px))
        return
    src, dst = args[0], args[1]
    W = H = int(opt.get('--size', 240))
    like = opt.get('--like')
    if like: lw, lh, lp = read(like); ref = base_of(lw, lh, lp); W, H = lw, lh
    else: ref = {'width': 190, 'cx': 108, 'cy': 184, 'top': 20}
    w, h, px = read(src); key_background(w, h, px); b = base_of(w, h, px)
    scale = ref['width'] / b['width'] * float(opt.get('--grow', 1))
    # 키가 캔버스 위로 넘치면 줄인다
    room = ref['cy'] - 2
    tall = (b['cy'] - b['top']) * scale
    if tall > room: scale *= room / tall
    ox = ref['cx'] - b['cx']*scale; oy = ref['cy'] - b['cy']*scale
    out = resample(w, h, px, scale, ox, oy, W, H)
    write(dst, W, H, out)
    print(f"{os.path.basename(src)} → {os.path.basename(dst)}  배율 {scale:.3f}  받침폭 {b['width']}→{round(b['width']*scale)}")

if __name__ == '__main__': main()
