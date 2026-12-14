#!/usr/bin/env python3
"""ComfyUI 소품·인물 그림(단색 배경) → 작은 스프라이트. to_building.py의 배경 지우기 재사용.
쓰기: to_small.py <in.png> <out.png> <캔버스W> <캔버스H> <발바닥Y> <배율>
- 배경 지우고 불투명 영역을 잘라, 배율로 줄여 캔버스 가운데·발바닥Y(맨 아래 불투명 줄)에 맞춘다. 반투명은 0.5 기준으로 끊는다."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from to_building import read, write, key_background
src, dst, CW, CH, FY, sc = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), float(sys.argv[6])
w, h, px = read(src); key_background(w, h, px)
# 팔 사이처럼 막힌 곳에 남은 배경색도 지운다(모서리 색과 아주 가까운 칸만)
c=[px[0:3], px[(w-1)*4:(w-1)*4+3]]; bg=[sum(v[k] for v in c)//2 for k in range(3)]
for i in range(w*h):
    if px[i*4+3] and sum(abs(px[i*4+k]-bg[k]) for k in range(3)) < int(os.environ.get("INNER_TOL","30")): px[i*4+3]=0
xs = [i % w for i in range(w*h) if px[i*4+3]]; ys = [i // w for i in range(w*h) if px[i*4+3]]
x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
bw, bh = x1-x0+1, y1-y0+1
ow, oh = max(1, round(bw*sc)), max(1, round(bh*sc))
ox, oy = (CW-ow)//2, FY-oh+1
out = bytearray(CW*CH*4)
for Y in range(oh):
    for X in range(ow):
        # 상자 평균(프리멀티)으로 줄이기
        sx0, sx1 = x0+int(X/sc), x0+max(int(X/sc)+1, int((X+1)/sc)); sy0, sy1 = y0+int(Y/sc), y0+max(int(Y/sc)+1, int((Y+1)/sc))
        r=g=b=a=n=0
        for yy in range(sy0, min(sy1, h)):
            for xx in range(sx0, min(sx1, w)):
                i=(yy*w+xx)*4; al=px[i+3]/255; r+=px[i]*al; g+=px[i+1]*al; b+=px[i+2]*al; a+=al; n+=1
        if not n or a/n < .5: continue
        tx, ty = ox+X, oy+Y
        if 0<=tx<CW and 0<=ty<CH:
            j=(ty*CW+tx)*4; out[j:j+4]=bytes((round(r/a), round(g/a), round(b/a), 255))
write(dst, CW, CH, out)
print(os.path.basename(src), '→', os.path.basename(dst), f'{ow}x{oh}', 'in', f'{CW}x{CH}')
