#!/usr/bin/env python3
"""넓은 들판 밸런스 2안(절충): 졸개 체력 2배·사수 1.8배·정예 2.5배, 물기 피해 0.55배. 값은 wideHorde.tune. 여러 번 돌려도 같다."""
import sys,pathlib
g=pathlib.Path(sys.argv[1])
def sub(path,pairs):
    s=path.read_text();n=0
    for a,b in pairs:
        if b in s: continue
        if a not in s: sys.exit('못 찾음: '+a[:60])
        s=s.replace(a,b,1);n+=1
    path.write_text(s);print(path.name,'patched' if n else 'already')
sub(g/'js/data.js',[
 ("      loop:{killGold:","      tune:{hp:2,shooterHp:1.8,eliteHp:2.5,bite:.55}, // 2안(절충) 2026-12-07\n      loop:{killGold:"),
])
sub(g/'js/game.js',[
 ("h.bite=HordeTrial.biteDamage(potHeal('red',{lv:config.level,up:{conc:0}}));","h.bite=HordeTrial.biteDamage(potHeal('red',{lv:config.level,up:{conc:0}}))*(config.tune?.bite??1);"),
 ("Object.assign(d,{xp:config.xp*weight,","if(config.tune) d.hp=Math.round(d.hp*(elite?config.tune.eliteHp:slot?.role==='shooter'?config.tune.shooterHp:config.tune.hp));\n        Object.assign(d,{xp:config.xp*weight,"),
])
sub(g/'js/data.js',[
 ("wakeRadius:34,xp:2.8,gold:2.3,loot:.12,","wakeRadius:34,xp:4.45,gold:2.3,loot:.19,"),
 ("loop:{killGold:1.95,","loop:{killGold:3.4,"),
])
