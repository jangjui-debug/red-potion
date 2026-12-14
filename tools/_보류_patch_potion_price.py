#!/usr/bin/env python3
"""회복 물약(빨강·주황) 가격을 5레벨부터 5.5배로(빨강 2→11골드). 1~4레벨은 그대로. 값: DATA.POTION_PRICE. 여러 번 돌려도 같다."""
import sys,pathlib
g=pathlib.Path(sys.argv[1])
def sub(path,pairs):
    s=path.read_text();n=0
    for a,b in pairs:
        if b in s: continue
        if a not in s: sys.exit('못 찾음: '+a[:60])
        s=s.replace(a,b,1);n+=1
    path.write_text(s);print(path.name,'patched' if n else 'already')
sub(g/'js/game.js',[
 ("  function potPrice(kind, n,p=S.world.localActor,world=S.world) {\n",
  "  // 회복 물약 가격(Claude 2026-12-07): 넓은 들판이 열리는 레벨부터 비싸진다. 초반은 그대로.\n  function potPrice(kind, n,p=S.world.localActor,world=S.world) {\n    const base=potPriceBase(kind,n,p,world),rule=D.POTION_PRICE;\n    return rule && (kind==='red' || kind==='orange') && (p?.lv||1)>=rule.fromLv ? Math.round(base*rule.mul) : base;\n  }\n  function potPriceBase(kind, n,p=S.world.localActor,world=S.world) {\n"),
 ("    if (kind === 'red' && n === 200) return B.red200[sl] || potPrice('red',100,p,world) * 2;","    if (kind === 'red' && n === 200) return B.red200[sl] || potPriceBase('red',100,p,world) * 2;"),
])
s=(g/'js/data.js').read_text()
if 'POTION_PRICE' not in s:
    a="    red:    { name: '빨간 물약'"
    i=s.index(a); j=s.rfind('\n',0,s.rfind('\n',0,i))  # POTIONS 선언 줄 앞
    k=s.rfind('\n',0,i)
    decl=s[s.rfind('\n',0,k)+1:k]
    print('선언 줄:',decl.strip()[:60])
    name=decl.split('=')[0].strip().split()[-1].split('.')[-1] if '=' in decl else None
    # 데이터 객체에 직접 단다: 파일 끝의 DATA 노출에 의존하지 않게 POTIONS에 숨은 속성으로 두지 않고 window.DATA 뒤에 붙인다
    s+="\n// 회복 물약 가격 규칙(Claude 2026-12-07): fromLv 레벨부터 빨강·주황 가격 ×mul\nwindow.DATA.POTION_PRICE={fromLv:5,mul:5.5};\n"
    (g/'js/data.js').write_text(s);print('data.js patched')
else: print('data.js already')
