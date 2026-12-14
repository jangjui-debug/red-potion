# 빗장 문 한 짝(bolt_door_0/1) 그림에서 3칸짜리 큰 문(bolt_gate3_0/1)을 만든다. usage: make_bolt_gate3.py <game dir> <pngio dir>
# 원본 문은 기울기가 1/4이라, 이어 붙인 뒤 칸 줄의 기울기(1/2)에 맞게 한 번 더 기울인다. 기준점 [56,90].
import sys; sys.path.insert(0,sys.argv[2]); import pngio
d=sys.argv[1]+'/art/px/maze/common/'
def build(n,segs,W,H=124,top=8,cx=56):
    w,h,src=pngio.read(d+'bolt_door_%d.png'%n)
    out=[[(0,0,0,0)]*W for _ in range(H)]
    X=0
    for a,b in segs:
        for sx in range(a,b+1):
            dy=(X-sx)//4+(X-cx)//4+top
            for y in range(h):
                p=src[y][sx]
                if p[3] and 0<=y+dy<H: out[y+dy][X]=p
            X+=1
    assert X==W,(X,W)
    pngio.write(d+'bolt_gate3_%d.png'%n,W,H,out); print('wrote',n,W,H)
build(0,[(24,33),(34,57),(34,57),(34,57),(34,49),(58,71)],112)
build(1,[(24,33),(34,57),(34,57),(34,57),(34,49),(58,79)],120)
