#!/usr/bin/env python3
"""사수가 뒤로 도망가지 않게 한다(붙으면 그 자리에서 버팀) + 사수 체력은 낮은 쪽. 여러 번 돌려도 같다."""
import sys,pathlib
g=pathlib.Path(sys.argv[1])
def sub(path,pairs):
    s=path.read_text();n=0
    for a,b in pairs:
        if b in s: continue
        if a not in s: sys.exit('못 찾음: '+a[:50])
        s=s.replace(a,b,1);n+=1
    path.write_text(s);print(path.name,'patched' if n else 'already')
sub(g/'js/horde.js',[
 ("    if(d<b.min) m.rangeMove=-1;\n    else if(d>b.max)","    if(d<b.min) {m.rangeMove=0;return;} // 붙으면 도망가지 않고 그 자리에 선다\n    else if(d>b.max)"),
])
sub(g/'js/game.js',[
 ("d=HordeTrial.grade(D.MONSTERS[kind],config.level,elite,i);","d=HordeTrial.grade(D.MONSTERS[kind],config.level,elite,slot?.role==='shooter'?0:i);"),
])
sub(g/'js/data.js',[
 ("wakeRadius:34,xp:6.8,gold:6,loot:.33,","wakeRadius:34,xp:2.8,gold:2.3,loot:.12,"),
])
# 2026-12-07 사거리 줄이기: 3~5칸 → 2~3.5칸 (앞줄과 함께 쓸리게)
sub(g/'js/horde.js',[
 ("shot:{min:3,max:5,inner:3.3,outer:4.7,","shot:{min:2,max:3.5,inner:2.3,outer:3.2,"),
])
