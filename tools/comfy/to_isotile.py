#!/usr/bin/env python3
"""이음새 없는 정사각 무늬(seamless.py 출력) → 64×32 쿼터뷰 마름모 바닥 타일.
쓰기: to_isotile.py <in.png> <out.png> [시작u 0~1] [시작v 0~1] [무늬 칸 크기 비율 0.25]
- 마름모 한 칸이 무늬의 (비율×비율) 정사각 조각을 45도 돌려 세로로 반 누른 모양이 되게 뽑는다(가장 가까운 점, 바깥은 투명)."""
import sys, subprocess, os, numpy as np
FF=os.path.expanduser('~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg')
src,dst=sys.argv[1],sys.argv[2]
u0=float(sys.argv[3]) if len(sys.argv)>3 else 0; v0=float(sys.argv[4]) if len(sys.argv)>4 else 0
k=float(sys.argv[5]) if len(sys.argv)>5 else .25
out=subprocess.run([FF,'-i',src],capture_output=True,text=True).stderr
import re; w,h=map(int,re.search(r'(\d{2,5})x(\d{2,5})',out).groups())
raw=subprocess.run([FF,'-loglevel','error','-i',src,'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
a=np.frombuffer(raw,np.uint8).reshape(h,w,3)
W,H=64,32; o=np.zeros((H,W,4),np.uint8)
for y in range(H):
  for x in range(W):
    dx=(x+.5-32)/32; dy=(y+.5-16)/16
    if abs(dx)+abs(dy)>1: continue
    s=(dx+dy+1)/2; t=(dy-dx+1)/2           # 마름모 안 0~1 좌표
    u=(u0+s*k)%1; v=(v0+t*k)%1
    o[y,x,:3]=a[int(v*h)%h,int(u*w)%w]; o[y,x,3]=255
subprocess.run([FF,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',f'{W}x{H}','-i','-','-frames:v','1',dst],input=o.tobytes(),check=True)
print(dst)
