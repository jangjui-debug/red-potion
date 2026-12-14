// jsc tools/v183b-bag-tidy.js -- .   (Claude 2026-12-07, 노트 39: 여분 장비 무게 + 한 번에 정리)
const root=arguments[0]||'.';
load(root+'/tools/party-engine.js');
localStorage.data.clear(); Math.random=rng(131);
G.newGame('knight',null,{seed:131});
const p=G.S.world.localActor,C=D.KNIGHT_GEAR;
[p.x,p.y]=D.FIELD1.spawn;
// 1) 여분 장비 무게: 착용한 것은 0, 가방 속만 센다.
const w0=G.weight(p);
p.gearBag.push(KnightGear.item(p,'spear'));
check(Math.abs(G.weight(p)-w0-C.bagWeights.spear)<1e-9,'가방 속 창 무게');
p.gearBag.push(KnightGear.item(p,'shield'));
check(Math.abs(G.weight(p)-w0-C.bagWeights.spear-C.bagWeights.shield)<1e-9,'가방 속 방패 무게');
// 2) 한 번에 정리: 전리품을 팔고 빨간 물약을 목표까지 채운다.
check(G.tidyTarget()===C.tidyRed.base,'기본 목표 병수');
G.S.world.bld.shop=Math.max(1,G.S.world.bld.shop||0);
Object.assign(p.inv,{red:12,jelly:30,fang:10});p.gold=0;for(const k in p.up) p.up[k]=3; // 강화 재료 남김이 없도록 최고 단계
const worth=30*D.LOOT.jelly.price+10*D.LOOT.fang.price;
G.tidyUp();
if(G.inTown(p.x,p.y)) {
  const spent=worth-p.gold;
  check(p.inv.jelly===0 && p.inv.fang===0,'전리품 판매');
  check(p.inv.red>12 && p.inv.red<=C.tidyRed.base && spent>0,'물약 채움 '+p.inv.red+'병, '+spent+'골드');
  print('정리 결과: 전리품',worth,'골드 → 빨간 물약',p.inv.red,'병, 남은 골드',p.gold);
} else throw Error('시작 위치가 마을 안이 아니다');
// 3) 목표 조절은 범위를 벗어나지 않는다.
let n=G.tidyTarget(1);check(n===C.tidyRed.base+C.tidyRed.step,'목표 +');
for(let i=0;i<60;i++) n=G.tidyTarget(1);check(n===C.tidyRed.max,'목표 상한');
for(let i=0;i<60;i++) n=G.tidyTarget(-1);check(n===C.tidyRed.min,'목표 하한');
print('v183b-bag-tidy 통과');
