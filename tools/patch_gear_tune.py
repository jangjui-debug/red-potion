#!/usr/bin/env python3
"""장비 숫자 조정(2026-12-07 사용자: "가 조금만 올려~ 나 추천대로, 다 한꺼번에 바꿔줘", 근거: 설계_장비숫자검토_v183_안티그라비티.md).
기사 장비만: 강화 성공률 조금 상향, 여분 장비 무게, 제작 재료·골드, 능력 11종. 사용: python3 patch_gear_tune.py game (여러 번 돌려도 같다)"""
import sys,pathlib
g=pathlib.Path(sys.argv[1])
def sub(path,pairs):
    s=path.read_text();n=0
    for a,b in pairs:
        if b in s: continue
        if a not in s: sys.exit('못 찾음: '+path.name+' :: '+a[:70])
        s=s.replace(a,b,1);n+=1
    path.write_text(s);print(path.name,'patched' if n else 'already')
sub(g/'js/data.js',[
 ("capacity:8, shieldScale:.5, callDuration:1,bareDamage:.25, calloutGap:3, hungerKills:5, frostSpeed:.6,",
  "capacity:8, shieldScale:.5, callDuration:1.5,bareDamage:.25, calloutGap:3, hungerKills:3, frostSpeed:[.75,.6], boilCooldown:6, callTaken:[.9,.8], dealerElite:1,\n  // 기사 장비 강화 성공률(+0→+7). 그 위 단계와 다른 직업은 GEAR.rate 그대로. 사용자 \"조금만 올려\"(2026-12-07): 70·55·40·30·18·10·6 → 아래\n  rate:[.75,.62,.48,.38,.25,.15,.10], rateOf:lv=>DATA.KNIGHT_GEAR.rate[lv] ?? DATA.GEAR.rate[lv],"),
 ("bagWeights:{greatsword:4,spear:3.5,sword:2.5,shield:3,armor:5,belt:.5},","bagWeights:{greatsword:3,spear:2.5,sword:1.5,shield:1.5,armor:3,belt:.5},"),
 ("    wide:['넓은 날 양손검','greatsword',{east:8},200,[1,2],'평타 대상 +1 / +2'],","    wide:['넓은 날 양손검','greatsword',{east:16},400,[.5,1],'2타마다 평타 대상 +1 / 항상 +1'],"),
 ("    hunger:['굶주린 양손검','greatsword',{south:8},200,[.02,.04],'한 번에 5마리 처치 시 체력 2% / 4% 회복'],","    hunger:['굶주린 양손검','greatsword',{south:16},400,[.03,.06],'한 번에 3마리 처치 시 체력 3% / 6% 회복'],"),
 ("    pierce:['꿰는 창','spear',{north:8},200,[1,2],","    pierce:['꿰는 창','spear',{north:16},400,[1,2],"),
 ("    hook:['갈고리 창','spear',{east:4,south:4},200,[.5,1],'찌른 졸개를 0.5 / 1칸 당김'],","    hook:['갈고리 창','spear',{east:8,south:8},400,[.5,1],'찌른 졸개를 0.5 / 1칸 더 밀침'],"),
 ("    frost:['서리 날 한손검','sword',{north:4,west:4},200,[2,3],'마무리 일격에 맞은 졸개 2 / 3초 감속'],","    frost:['서리 날 한손검','sword',{north:8,west:8},400,[2.5,3.5],'마무리 일격에 맞은 졸개 2.5초 75% / 3.5초 60%로 느려짐'],"),
 ("    call:['부르는 방패','shield',{west:8},200,[.5,1],'도발 반경 +0.5 / +1칸 · 각성 시 지속 +1초'],","    call:['부르는 방패','shield',{west:16},400,[1,2],'도발 반경 +1 / +2칸 · 도발 중 받는 피해 −10% / −20% · 각성 시 지속 +1.5초'],"),
 ("    ring:['울리는 방패','shield',{west:4,north:4},200,[.2,.5],'방패 밀치기 기절 +0.2 / +0.5초'],","    ring:['울리는 방패','shield',{west:8,north:8},400,[.6,1.2],'방패 밀치기 기절 +0.6 / +1.2초'],"),
 ("    thick:['두꺼운 갑옷','armor',{west:6,south:6},300,[1,2],'동시에 무는 수 −1 / −2'],","    thick:['두꺼운 갑옷','armor',{west:12,south:12},600,[3,5],'동시에 무는 수 −3 / −5'],"),
 ("    roomy:['넉넉한 띠','belt',{south:6},150,[5],'귀환 안내 기준 −5병'],","    roomy:['넉넉한 띠','belt',{south:20},500,[8],'들 수 있는 무게 +8'],"),
 ("    boil:['끓는 띠','belt',{east:6},150,[1.5],'음용 후 1.5초간 평타 대상 +1'],","    boil:['끓는 띠','belt',{east:20},500,[1.5],'음용 후 1.5초간 평타 대상 +1 (6초마다)'],"),
 ("    dealer:['약장수의 띠','belt',{north:6},150,[1],'군락 정리 시 물약 +1']","    dealer:['약장수의 띠','belt',{north:20},500,[3],'군락 정리 시 물약 +3 · 정예 처치 시 +1']"),
 ("    const n=C.materialCount[type];\n    p.inv[sector]=(p.inv[sector] || 0)+n;","    const n=C.materialCount[type];\n    if(type==='elite' && power(p,'dealer')) p.inv.red+=C.dealerElite; // 약장수의 띠\n    p.inv[sector]=(p.inv[sector] || 0)+n;"),
])
sub(g/'js/horde.js',[
 ("    if(time && (w.fieldHorde || w.horde?.escape)) {p.boilUntil=w.t+time;gearCall(p,w,'boil');}",
  "    if(time && (w.fieldHorde || w.horde?.escape) && w.t>=(p.boilReady || 0)) {p.boilUntil=w.t+time;p.boilReady=w.t+K.boilCooldown;gearCall(p,w,'boil');}"),
 ("      if(length && !power(p,w,'hook')) {shove(h,m,dx,dy,length,w.t);m.staggerUntil=w.t+C.chainStun;}","      if(length) {shove(h,m,dx,dy,length,w.t);m.staggerUntil=w.t+C.chainStun;}"),
 ("    move(m,(p.x-m.x)*step/d,(p.y-m.y)*step/d);index(h,m);gearCall(p,w,'hook');","    move(m,(m.x-p.x)*amount/d,(m.y-p.y)*amount/d);index(h,m);gearCall(p,w,'hook'); // 갈고리 창: 더 밀침(2026-12-07)"),
 ("    const extra=power(p,w,'wide')+(finish?0:power(p,w,'pierce'))+Number(p.boilUntil>w.t && !!power(p,w,'boil'));",
  "    const wideGain=power(p,w,'wide'),wide=wideGain>=1?wideGain:wideGain && !attack.counter?((p.wideSwing=(p.wideSwing|0)+1)%2===0?1:0):0; // +4는 2타마다\n    const extra=wide+(finish?0:power(p,w,'pierce'))+Number(p.boilUntil>w.t && !!power(p,w,'boil'));"),
 ("        if(frost) {slow(m,w,frost,K.frostSpeed);gearCall(p,w,'frost');}","        if(frost) {slow(m,w,frost,K.frostSpeed[frost===K.recipes.frost[4][1]?1:0]);gearCall(p,w,'frost');}"),
 ("    if(extra && foes.length>max) gearCall(p,w,power(p,w,'wide')?'wide':power(p,w,'pierce')?'pierce':'boil');","    if(extra && foes.length>max) gearCall(p,w,wide?'wide':power(p,w,'pierce')?'pierce':'boil');"),
 ("    if(p.tauntingUntil>w.t && (w.horde || fieldKnight(p,w))) value*=C.shield.tauntTaken;",
  "    if(p.tauntingUntil>w.t && (w.horde || fieldKnight(p,w))) {\n      value*=C.shield.tauntTaken;\n      const call=power(p,w,'call');if(call) value*=K.callTaken[call===K.recipes.call[4][1]?1:0]; // 부르는 방패\n    }"),
 ("    const supply=p.inv.red<h.loop.low-KnightGear.power(p,'roomy');","    const supply=p.inv.red<h.loop.low;"),
])
sub(g/'js/game.js',[
 ("    const rate = G.rate[g.lv];","    const rate = p.cls==='knight' ? D.KNIGHT_GEAR.rateOf(g.lv) : G.rate[g.lv];"),
 ("    return Math.round(pocket+D.STR.base+(strength-extra/2)*D.STR.perStr+(D.ALCHEMY.bag.max[p.up.bag]-D.ALCHEMY.bag.max[0])*3);",
  "    return Math.round(pocket+D.STR.base+(strength-extra/2)*D.STR.perStr+(D.ALCHEMY.bag.max[p.up.bag]-D.ALCHEMY.bag.max[0])*3)+(p.cls==='knight' && p.gear?.belt ? KnightGear.power(p,'roomy') : 0); // 넉넉한 띠"),
])
# 강화 화면의 성공 확률 표시도 기사 표를 쓴다
p=g/'js/ui.js';s=p.read_text()
if "D.KNIGHT_GEAR.rateOf(g.lv)" not in s:
    s=s.replace("D.GEAR.rate[g.lv]","(G.S.p.cls==='knight' ? D.KNIGHT_GEAR.rateOf(g.lv) : D.GEAR.rate[g.lv])");p.write_text(s);print('ui.js patched')
else: print('ui.js already')
