#!/usr/bin/env python3
"""한 캐릭터의 모든 동작 장면을 바둑판 한 장으로 붙여 Flux로 한꺼번에 다시 그린다(생김새를 동작 전체에서 통일).
쓰기: unify_grid.py <다시그리기 폴더> "<프롬프트>" <denoise> 동작:장수 동작:장수 ...
입력: <폴더>/<동작>_<번호>_in.png (384칸) → 출력: <폴더>/<동작>_<번호>_r.png (768, 덮어씀). 원래 r은 <폴더>/_낱개r/ 로 옮겨 둔다."""
import sys, os, subprocess, shutil, math
FF=os.path.expanduser('~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg')
d, prompt, den = sys.argv[1], sys.argv[2], sys.argv[3]
items=[]
for spec in sys.argv[4:]:
    a,n=spec.split(':'); items+= [(a,j) for j in range(1,int(n)+1)]
C=256; cols=8; rows=math.ceil(len(items)/cols)
ins=[]; lay=[]
for i,(a,j) in enumerate(items):
    ins+=['-i',f'{d}/{a}_{j}_in.png']; lay.append(f'{(i%cols)*C}_{(i//cols)*C}')
pad=cols*rows-len(items)
for k in range(pad): ins+=['-i',f'{d}/{items[-1][0]}_{items[-1][1]}_in.png']; i=len(items)+k; lay.append(f'{(i%cols)*C}_{(i//cols)*C}')
n=len(lay); fc=''.join(f'[{k}]scale={C}:{C}:flags=area[s{k}];' for k in range(n))+''.join(f'[s{k}]' for k in range(n))+f"xstack=inputs={n}:layout={'|'.join(lay)}"
grid=f'{d}/_통합_in.png'; out=f'{d}/_통합_r.png'
subprocess.run([FF,'-y','-loglevel','error',*ins,'-filter_complex',fc,'-frames:v','1',grid],check=True)
here=os.path.dirname(os.path.abspath(__file__))
subprocess.run(['python3',f'{here}/gen_i2i.py',grid,'character sprite sheet, a grid of frames of the exact same character with identical armor, helmet, cloth and colors in every frame, '+prompt,out,den,'7'],check=True,cwd=here)
os.makedirs(f'{d}/_낱개r',exist_ok=True)
for i,(a,j) in enumerate(items):
    r=f'{d}/{a}_{j}_r.png'
    if os.path.exists(r) and not os.path.exists(f'{d}/_낱개r/{a}_{j}_r.png'): shutil.copy(r,f'{d}/_낱개r/')
    x,y=(i%cols)*C,(i//cols)*C
    subprocess.run([FF,'-y','-loglevel','error','-i',out,'-vf',f'crop={C}:{C}:{x}:{y},scale=768:768:flags=neighbor','-frames:v','1',r],check=True)
print('통합 완료',len(items),'장',f'{cols}x{rows}')
