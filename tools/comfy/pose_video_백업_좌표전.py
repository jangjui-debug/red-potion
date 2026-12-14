#!/usr/bin/env python3
"""막대인간(자세 안내) 영상 만들기: pose_video.py <out.mp4> <동작: slash|idle>
5등신 사람 뼈대를 코드로 그려 Wan VACE의 자세 안내로 쓴다. PIL 없이 ffmpeg에 생 화소를 보낸다."""
import sys, subprocess, os, math
FF=os.path.expanduser('~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg'); W=H=480; N=33
import builtins
out,act=sys.argv[1],(sys.argv[2] if len(sys.argv)>2 else 'slash')
BASE=dict(nose=(256,152),reye=(244,140),leye=(266,142),rear=(226,148),neck=(240,196),rs=(212,202),ls=(264,204),re=(200,246),rw=(224,282),le=(282,250),lw=(292,286),
          rh=(224,296),lh=(254,296),rk=(214,350),ra=(208,404),lk=(266,348),la=(276,404))
WIDE=float(os.environ.get('WIDE','1.3')); CX=240
BASE={k:((CX+(v[0]-CX)*WIDE, v[1]) if k not in ('nose','reye','leye','rear') else v) for k,v in BASE.items()}
BACK=os.environ.get('BACK')=='1'   # 뒷모습: 얼굴 점(코·눈)을 그리지 않는다(뒤에서는 얼굴이 안 보인다).
LIMBS=[('neck','rs',(255,0,0)),('neck','ls',(255,85,0)),('rs','re',(255,170,0)),('re','rw',(255,255,0)),('ls','le',(170,255,0)),('le','lw',(85,255,0)),
       ('neck','rh',(0,255,0)),('rh','rk',(0,255,85)),('rk','ra',(0,255,170)),('neck','lh',(0,255,255)),('lh','lk',(0,170,255)),('lk','la',(0,85,255)),('neck','nose',(0,0,255)),('nose','reye',(85,0,255)),('nose','leye',(170,0,255)),('reye','rear',(255,0,255))]
def K(**kw): d=dict(BASE); d.update(kw); return d
def shift(d,dx,names): return {k:((v[0]+dx,v[1]) if k in names else v) for k,v in d.items()}
UP=('nose','reye','leye','rear','neck','rs','ls','le','lw')
if act=='slash':
    keys=[(0,K()),(5,K(re=(192,176),rw=(176,128))),(9,shift(K(re=(218,160),rw=(236,108)),4,UP)),
          (12,shift(K(re=(268,214),rw=(326,214),lk=(274,344)),14,UP)),(15,shift(K(re=(266,252),rw=(320,296),lk=(276,342)),16,UP)),
          (22,shift(K(re=(238,254),rw=(274,288)),6,UP)),(32,K())]
elif act in ('slash2','thrust2','hslash2','slash3','upslash','heavy'):
    # 몸통을 함께 쓰는 동작: 어깨·골반·무릎·머리를 따로 움직인다. 화면 오른쪽(+x)이 치는 방향.
    def body(lean=0, twist=0, drop=0, step=0, arm=None, larm=None):
        d=dict(BASE)
        # 기울기(lean): 위로 갈수록 +x로 더 민다. 비틀기(twist): 칼 든 어깨(rs)는 +x, 반대 어깨(ls)는 -x.
        for k in ('nose','reye','leye','rear'): d[k]=(BASE[k][0]+lean*1.25, BASE[k][1]+drop+abs(lean)*.12)
        d['neck']=(BASE['neck'][0]+lean, BASE['neck'][1]+drop+abs(lean)*.10)
        d['rs']=(BASE['rs'][0]+lean+twist, BASE['rs'][1]+drop+max(0,twist)*.22-min(0,twist)*.10)
        d['ls']=(BASE['ls'][0]+lean-twist*.75, BASE['ls'][1]+drop-max(0,twist)*.10)
        d['rh']=(BASE['rh'][0]+lean*.25+twist*.35, BASE['rh'][1]+drop*.6)
        d['lh']=(BASE['lh'][0]+lean*.25-twist*.25, BASE['lh'][1]+drop*.6)
        # 디딤(step): 앞발(la)이 나가고 앞무릎이 굽는다. 뒷발 뒤꿈치가 들린다.
        d['la']=(BASE['la'][0]+step, BASE['la'][1]); d['lk']=(BASE['lk'][0]+step*.9+lean*.2, BASE['lk'][1]+drop*.5)
        d['rk']=(BASE['rk'][0]+lean*.15, BASE['rk'][1]+drop*.3); d['ra']=(BASE['ra'][0]-step*.15, BASE['ra'][1]-max(0,step)*.25)
        sx,sy=d['rs']
        if arm: d['re']=(sx+arm[0],sy+arm[1]); d['rw']=(sx+arm[2],sy+arm[3])
        else: d['re']=(sx-12,sy+44); d['rw']=(sx+12,sy+80)
        lx,ly=d['ls']
        if larm: d['le']=(lx+larm[0],ly+larm[1]); d['lw']=(lx+larm[2],ly+larm[3])
        else: d['le']=(lx+18,ly+46); d['lw']=(lx+28,ly+82)
        return d
    if act=='slash3':
        # 연구노트 12의 한손검 내려치기: 준비 1~9장 → 가속 10~13 → 타격 14~16(거의 정지) → 따라가기 17~22 → 복귀 23~33.
        # 골반(hip)이 어깨(twist)보다 2~3장 먼저 돈다. 방패 손(larm)은 타격 때 옆구리 뒤로 당긴다.
        def b3(lean,twist,hip,drop,step,arm,larm):
            d=body(lean=lean,twist=twist,drop=drop,step=step,arm=arm,larm=larm)
            d['rh']=(BASE['rh'][0]+lean*.25+hip*.45, BASE['rh'][1]+drop*.6+max(0,hip)*.10)
            d['lh']=(BASE['lh'][0]+lean*.25-hip*.30, BASE['lh'][1]+drop*.6)
            return d
        guard=(26,30,50,34)          # 방패를 가슴 앞에
        open_=(8,40,-14,60)          # 방패를 옆구리 쪽으로 당김
        back=(-6,44,-26,70)          # 옆구리 뒤로 강하게
        keys=[(0,b3(0,0,0,0,0,None,guard)),
              (4,b3(-8,-14,-8,4,0,(-20,-6,-30,-44),guard)),
              (8,b3(-14,-24,-14,6,-2,(-14,-40,-10,-92),guard)),          # 최고점에서 잠깐 머묾
              (9,b3(-13,-22,-6,6,2,(-12,-42,-6,-92),guard)),             # 골반이 먼저 돌기 시작
              (11,b3(4,-2,16,6,14,(22,-34,50,-56),open_)),               # 어깨가 정면을 통과
              (13,b3(20,22,20,14,24,(46,8,98,18),back)),                 # 타격 시작
              (14,b3(22,24,20,15,24,(46,12,97,24),back)),(15,b3(22,24,20,15,24,(46,13,97,25),back)),  # 정지
              (18,b3(26,28,20,18,24,(40,34,84,62),back)),                # 따라가기: 조금 더 처짐
              (21,b3(22,22,16,16,22,(34,40,70,70),open_)),
              (27,b3(6,6,4,4,8,None,guard)),(32,b3(0,0,0,0,0,None,guard))]
    elif act=='upslash':
        # 올려 베기: 칼을 아래 뒤로 늘어뜨렸다가 허리를 먼저 틀며 아래에서 위로 사선으로 베어 올린다.
        keys=[(0,body()),
              (5,body(lean=-4,twist=-18,drop=10,step=-2,arm=(-24,40,-46,74),larm=(24,30,48,36))),
              (9,body(lean=-2,twist=-22,drop=14,step=0,arm=(-26,44,-50,80),larm=(24,30,48,36))),
              (12,body(lean=10,twist=10,drop=8,step=16,arm=(30,26,70,46),larm=(10,40,-6,60))),
              (14,body(lean=8,twist=26,drop=-6,step=22,arm=(36,-30,70,-78),larm=(-4,42,-20,68))),
              (17,body(lean=8,twist=28,drop=-8,step=22,arm=(34,-34,66,-84),larm=(-4,42,-20,68))),
              (22,body(lean=4,twist=14,drop=-2,step=12,arm=(20,-10,44,-40))),(32,body())]
    elif act=='heavy':
        # 강타: 두 손으로 칼을 머리 뒤까지 크게 들고(긴 예비 동작) 몸을 크게 숙이며 내리찍는다. 타격 정지를 길게.
        keys=[(0,body()),
              (6,body(lean=-10,twist=-12,drop=6,step=-4,arm=(-12,-30,-30,-70),larm=(-4,-28,-24,-66))),
              (11,body(lean=-18,twist=-18,drop=-2,step=-6,arm=(-20,-44,-46,-90),larm=(-12,-42,-40,-86))),
              (14,body(lean=-16,twist=-14,drop=-4,step=-4,arm=(-18,-46,-44,-92),larm=(-10,-44,-38,-88))),
              (16,body(lean=10,twist=10,drop=4,step=18,arm=(26,-36,60,-60),larm=(30,-30,58,-52))),
              (18,body(lean=30,twist=18,drop=22,step=30,arm=(44,22,84,64),larm=(40,26,76,66))),
              (23,body(lean=32,twist=18,drop=24,step=30,arm=(44,24,84,66),larm=(40,28,76,68))),
              (28,body(lean=12,twist=6,drop=8,step=14,arm=(20,40,44,74))),(32,body())]
    elif act=='slash2':
        keys=[(0,body()),
              (4,body(lean=-6,twist=-10,drop=2,arm=(-22,10,-40,-22))),            # 준비: 어깨를 뒤로
              (8,body(lean=-12,twist=-18,drop=-4,step=-4,arm=(-10,-40,6,-86),larm=(24,30,44,52))),  # 칼을 높이 든다, 몸이 젖혀짐
              (10,body(lean=-6,twist=-6,drop=-2,step=6,arm=(16,-44,44,-80))),       # 내려오기 시작
              (12,body(lean=18,twist=22,drop=10,step=22,arm=(46,6,96,20),larm=(-4,40,-18,70))),     # 타격: 어깨가 앞으로, 무릎 굽힘
              (14,body(lean=24,twist=28,drop=16,step=24,arm=(40,34,82,74),larm=(-6,42,-22,72))),    # 끝까지 베어 내림
              (19,body(lean=16,twist=16,drop=10,step=20,arm=(30,40,60,78))),        # 반동
              (26,body(lean=4,twist=4,drop=2,step=6)),(32,body())]
    elif act=='thrust2':
        keys=[(0,body()),
              (5,body(lean=-10,twist=-20,drop=4,step=-4,arm=(-30,22,-34,56),larm=(26,26,52,34))),   # 당기기
              (8,body(lean=-12,twist=-22,drop=6,step=-2,arm=(-32,20,-30,52),larm=(28,24,56,30))),
              (11,body(lean=22,twist=30,drop=10,step=26,arm=(48,10,104,8),larm=(-8,40,-24,66))),   # 찌르기: 어깨·골반이 같이 나감
              (15,body(lean=24,twist=32,drop=12,step=28,arm=(50,10,106,8),larm=(-8,40,-24,66))),
              (22,body(lean=8,twist=8,drop=4,step=10,arm=(8,40,34,70))),(32,body())]
    else:
        keys=[(0,body()),
              (5,body(lean=-10,twist=-24,drop=2,step=-4,arm=(-34,8,-70,-4),larm=(26,28,50,40))),    # 옆으로 크게 젖힘
              (8,body(lean=-12,twist=-28,drop=4,step=-2,arm=(-36,10,-74,0),larm=(26,28,50,40))),
              (11,body(lean=12,twist=18,drop=8,step=20,arm=(44,14,96,18),larm=(-6,40,-20,66))),    # 허리 회전으로 가로 베기
              (14,body(lean=18,twist=30,drop=10,step=24,arm=(40,30,70,62),larm=(-10,40,-28,62))),  # 몸 앞을 지나 반대편으로
              (20,body(lean=10,twist=14,drop=6,step=14,arm=(20,40,44,74))),(32,body())]
elif act=='thrust':
    keys=[(0,K()),(6,K(re=(196,236),rw=(186,262))),(10,shift(K(re=(264,226),rw=(326,222),lk=(276,342)),14,UP)),(16,shift(K(re=(264,226),rw=(326,222),lk=(276,342)),14,UP)),(24,shift(K(re=(236,250),rw=(270,280)),5,UP)),(32,K())]
elif act=='hslash':
    keys=[(0,K()),(6,shift(K(re=(184,222),rw=(162,204)),-6,UP)),(11,shift(K(re=(270,226),rw=(332,232),lk=(274,344)),10,UP)),(15,shift(K(re=(282,236),rw=(318,268)),12,UP)),(24,shift(K(re=(240,252),rw=(276,286)),4,UP)),(32,K())]
elif act=='shoot':
    aim=dict(le=(304,208),lw=(340,206))
    keys=[(0,K()),(7,K(re=(276,216),rw=(318,208),**aim)),(15,K(re=(216,198),rw=(244,202),**aim)),(20,K(re=(216,198),rw=(244,202),**aim)),(22,K(re=(226,202),rw=(264,206),**aim)),(27,K(re=(226,202),rw=(264,206),**aim)),(32,K())]
elif act=='cast':
    up=dict(re=(206,176),rw=(232,130),le=(286,180),lw=(300,136))
    fw=dict(re=(262,214),rw=(322,206),le=(300,222),lw=(336,218))
    keys=[(0,K()),(8,K(**up)),(12,K(**up)),(16,shift(K(**fw),8,UP)),(23,shift(K(**fw),8,UP)),(32,K())]
elif act=='dual':
    keys=[(0,K()),(5,K(re=(186,220),rw=(166,200),le=(300,214),lw=(326,196))),(9,shift(K(re=(268,226),rw=(328,236),le=(300,214),lw=(326,196)),8,UP)),(13,shift(K(re=(262,244),rw=(300,272),le=(236,220),lw=(196,236)),10,UP)),(18,shift(K(re=(268,226),rw=(328,222),le=(300,236),lw=(332,248)),10,UP)),(25,K()),(32,K())]
elif act=='hitdie':
    N=49
    back=lambda d,dx,dy:{k:((v[0]+dx,v[1]+dy) if k in UP+('re','rw') else v) for k,v in d.items()}
    kneel=back(K(rh=(224,330),lh=(254,330),rk=(232,372),lk=(276,372),ra=(206,404),la=(250,404)),-6,40)
    lie=dict(nose=(150,388),reye=(144,380),leye=(152,378),rear=(140,390),neck=(186,392),rs=(190,380),ls=(190,402),re=(214,372),rw=(240,378),le=(214,408),lw=(240,406),
             rh=(262,388),lh=(262,400),rk=(304,384),ra=(346,392),lk=(304,404),la=(346,404))
    keys=[(0,K()),(3,back(K(),-16,4)),(8,back(K(),-8,2)),(14,K()),(18,K()),(27,kneel),(36,lie),(48,lie)]
elif act=='walk':
    keys=[]
    for f in range(33):
        a=2*math.pi*f/16; sw=math.sin(a); d=dict(BASE)
        d['ra']=(208+20*sw,404-max(0,9*math.cos(a))); d['la']=(276-20*sw,404-max(0,-9*math.cos(a)))
        d['rk']=(214+12*sw,350-max(0,5*math.cos(a))); d['lk']=(266-12*sw,348-max(0,-5*math.cos(a)))
        d['rw']=(224-12*sw,282); d['lw']=(292+12*sw,286); d['re']=(200-6*sw,246); d['le']=(282+6*sw,250)
        b=2*abs(math.cos(a)); d={k:((v[0],v[1]-b) if k in UP or k in('re','rw') else v) for k,v in d.items()}
        keys.append((f,d))
else:
    keys=[(0,K()),(16,{k:((v[0],v[1]+(3 if k in UP+('re','rw') else 0))) for k,v in BASE.items()}),(32,K())]
def pose(f):
    for (a,pa),(b,pb) in zip(keys,keys[1:]):
        if a<=f<=b:
            t=(f-a)/(b-a) if b>a else 0; t=t*t*(3-2*t)
            return {k:(pa[k][0]+(pb[k][0]-pa[k][0])*t, pa[k][1]+(pb[k][1]-pa[k][1])*t) for k in pa}
    return keys[-1][1]
def disc(buf,x,y,r,c):
    for yy in range(int(y-r),int(y+r)+1):
        for xx in range(int(x-r),int(x+r)+1):
            if 0<=xx<W and 0<=yy<H and (xx-x)**2+(yy-y)**2<=r*r:
                i=(yy*W+xx)*3; buf[i:i+3]=bytes(c)
def line(buf,a,b,c,r=5):
    n=int(max(abs(b[0]-a[0]),abs(b[1]-a[1])))+1
    for s in range(n+1): disc(buf,a[0]+(b[0]-a[0])*s/n,a[1]+(b[1]-a[1])*s/n,r,c)
p=subprocess.Popen([FF,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','16','-i','-','-pix_fmt','yuv420p',out],stdin=subprocess.PIPE)
for f in range(N):
    buf=bytearray(W*H*3); P=pose(f)
    FACE=('nose','reye','leye')
    for a,b,c in LIMBS:
        if BACK and (a in FACE or b in FACE): continue
        line(buf,P[a],P[b],c)
    for k,v in P.items():
        if BACK and k in FACE: continue
        disc(buf,v[0],v[1],7,(255,255,255) if k!='nose' else (255,0,255))
    p.stdin.write(buf)
p.stdin.close(); p.wait(); print('saved',out)
