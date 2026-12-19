globalThis.RP_OLD_DUNGEONS=true;   // v2.53a 40부 전 작은 판(3층·옛 모양)을 그대로 검사한다 — 새 판은 v252a~v253b
// game/에서 jsc tools/v235g-skyridge.js -- .
// v2.35g 새 땅 3 구름마루 바람단구(Lv49~54): 성좌거신 뒤 잿빛 고원 동쪽 구름계단 산길로 열림, 바람구멍(열기 분출구 재사용),
//   몹 5종, 구름마루 폭풍군주, 창공 깃털석, 구름마루 풍차 요새(광역 2층·5티어).
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
function start(){
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(2357);
  G.newGame('knight',null,{seed:2357,selection:true});
  const p=G.S.p;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};if(p.prologue)p.prologue.done=true;return p;
}
const R=D.WORLD_REGIONS.skyridge,W=R.wide,K=['cragIbex','galeRider','stormJavelineer','bastionWard','tempestRoc'];
ok(W.size===512 && W.holds.length===9 && R.levels.entry===49 && R.levels.boss===54,'구름마루 크기·레벨');
ok(D.WORLD_REGIONS.plateau.links.some(l=>l.to==='skyridge' && l.at) && R.links.some(l=>l.to==='plateau' && l.at),'구름계단 산길');
ok(!!R.outerHorde && D.HQ_GUARD.roster.skyridge && D.HQ_GUARD.matByRegion.skyridge.key==='skyPlume' && D.LAND_MATS.skyPlume && D.VAULT_BOX.storableItems.includes('skyPlume'),'물량 난전·호위대·재료');
for(const k of [...K,'skyridgeLord'])ok(D.WASTE_MONSTERS[k] && DIR8.unitActs(k),'몹 정의·그림 '+k);
const cfg=CaveRooms.config.skyridge_bastion;
ok(cfg?.kind==='wide' && cfg.tier===5 && cfg.maxDepth===2 && D.WIDE_DUNGEON_BY_LAND.skyridge==='skyridge_bastion' && R.dungeonSite?.dungeon==='skyridge_bastion' && DATA.DUNGEON_SPECIAL.pools.skyridge_bastion?.length>=5 && cfg.floorShapes,'풍차 요새 설정');
{ const p=start(); ok(!p.regions.skyridge.open,'처음엔 닫힘'); }
// 땅: 걸을 자리, 몹 무리, 소금 결정 기둥
{
  const p=start();G.dev.moveRegion('skyridge',false,true,R.camp);for(let i=0;i<5;i++)G.update(dt);
  const h=G.S.world.fieldHorde;
  ok(F.walkable(...R.camp) && F.walkable(...D.SKYRIDGE_BOSS.gate) && F.walkable(...D.SKYRIDGE_BOSS.arena) && F.walkable(...R.dungeonSite.approach),'야영지·보스·광갱 자리');
  ok(h.groups.length>400 && h.groups.every(g=>g.members.length>=4),'구름마루 무리 '+h.groups.length);
  const kinds=new Set(h.groups.flatMap(g=>g.members.map(m=>m.kind)));
  ok(K.every(k=>kinds.has(k)),'구름마루 종 '+[...kinds].join('/'));
  ok(W.vents?.length>=10,'바람구멍 '+W.vents?.length);
}
// 보스: 세 단계·호위·보상 → 처음 잡으면 결정 소금꽃 5
{
  const p=start(),b=D.SKYRIDGE_BOSS;
  ok(R.boss?.def===b,'구름마루 보스 등록');
  G.dev.moveRegion('skyridge',false,true,R.camp);
  [p.x,p.y]=b.gate;for(let i=0;i<5;i++)G.update(dt);
  ok(G.S.steppeFight?.m.dungeonBoss===b && G.S.steppeFight.m.kind==='skyridgeLord','폭풍군주 보스전 시작');
  let phase=0,adds=0;const gold=p.gold;
  for(let i=0;i<16000 && G.S.steppeFight;i++){
    p.hp=p.maxhp;if(Math.hypot(p.x-b.arena[0],p.y-b.arena[1])>6)[p.x,p.y]=[b.arena[0]+1,b.arena[1]];
    const c=G.S.steppeFight;phase=Math.max(phase,c.phase);adds=Math.max(adds,c.adds.filter(o=>!o.dead).length);
    if(i%30===0)F.hurtMon(c.m,Math.ceil(c.m.max*.02),{ref:p,primary:true});
    G.update(dt);
  }
  ok(!G.S.steppeFight && phase===2 && adds===5,'폭풍군주 세 단계 '+phase+'/'+adds);
  ok(p.regions.skyridge.bossFirst && p.gold-gold>=b.reward.gold && p.res.skyPlume===5,'폭풍군주 보상 '+p.res.skyPlume);
}
// 열림: 성좌거신 처치 순간
{
  const p=start(),b=D.MONOLITH_BOSS;p.regions.monolith.open=true;G.dev.moveRegion('monolith',false,true,D.WORLD_REGIONS.monolith.camp);
  [p.x,p.y]=b.gate;for(let i=0;i<5;i++)G.update(dt);
  for(let i=0;i<16000 && G.S.steppeFight;i++){p.hp=p.maxhp;if(Math.hypot(p.x-b.arena[0],p.y-b.arena[1])>6)[p.x,p.y]=[b.arena[0]+1,b.arena[1]];const c=G.S.steppeFight;if(i%30===0)F.hurtMon(c.m,Math.ceil(c.m.max*.02),{ref:p,primary:true});G.update(dt);}
  ok(p.regions.monolith.bossFirst && p.regions.skyridge.open,'성좌거신 뒤 구름마루 열림');
}
print('v235g-skyridge 통과 · 단언 '+n+'개');
