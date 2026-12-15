// game/에서 jsc tools/v235f-monolith.js -- .
// v2.35f 새 땅 2 별빛 거석원(Lv43~48): 집게왕 뒤 소금벌 남쪽 고대 해안 석교로 열림, 성좌 기둥(낙석 기둥 재사용),
//   몹 5종, 천문대장 성좌거신, 별빛 운석철, 파묻힌 천문 회랑(심층 10층·5티어).
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
function start(){
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(2356);
  G.newGame('knight',null,{seed:2356,selection:true});
  const p=G.S.p;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};if(p.prologue)p.prologue.done=true;return p;
}
const R=D.WORLD_REGIONS.monolith,W=R.wide,K=['bronzeSentinel','prismCaster','ruinPanther','lodestoneOrb','monolithGolem'];
ok(W.size===512 && W.holds.length===9 && R.levels.entry===43 && R.levels.boss===48,'거석원 크기·레벨');
ok(D.WORLD_REGIONS.saltflat.links.some(l=>l.to==='monolith' && l.at) && R.links.some(l=>l.to==='saltflat' && l.at),'해안 석교 길목');
ok(!!R.outerHorde && D.HQ_GUARD.roster.monolith && D.HQ_GUARD.matByRegion.monolith.key==='starIron' && D.LAND_MATS.starIron && D.VAULT_BOX.storableItems.includes('starIron'),'물량 난전·호위대·재료');
for(const k of [...K,'starColossus'])ok(D.WASTE_MONSTERS[k] && DIR8.unitActs(k),'몹 정의·그림 '+k);
const cfg=CaveRooms.config.monolith_vault;
ok(cfg?.kind==='deep' && cfg.tier===5 && cfg.maxDepth===10 && D.DEEP_DUNGEON_BY_LAND.monolith==='monolith_vault' && R.dungeonSite?.dungeon==='monolith_vault' && DATA.DUNGEON_SPECIAL.pools.monolith_vault?.length>=5 && cfg.floorShapes,'천문 회랑 설정');
{ const p=start(); ok(!p.regions.monolith.open,'처음엔 닫힘'); }
// 땅: 걸을 자리, 몹 무리, 소금 결정 기둥
{
  const p=start();G.dev.moveRegion('monolith',false,true,R.camp);for(let i=0;i<5;i++)G.update(dt);
  const h=G.S.world.fieldHorde;
  ok(F.walkable(...R.camp) && F.walkable(...D.MONOLITH_BOSS.gate) && F.walkable(...D.MONOLITH_BOSS.arena) && F.walkable(...R.dungeonSite.approach),'야영지·보스·광갱 자리');
  ok(h.groups.length>400 && h.groups.every(g=>g.members.length>=4),'거석원 무리 '+h.groups.length);
  const kinds=new Set(h.groups.flatMap(g=>g.members.map(m=>m.kind)));
  ok(K.every(k=>kinds.has(k)),'거석원 종 '+[...kinds].join('/'));
  ok(W.pillars?.length>=10 && G.S.mons.filter(m=>m.canyonPillar && !m.iceCrystal && !m.bloom).length>=W.pillars.length,'성좌 기둥 '+W.pillars?.length);
}
// 보스: 세 단계·호위·보상 → 처음 잡으면 결정 소금꽃 5
{
  const p=start(),b=D.MONOLITH_BOSS;
  ok(R.boss?.def===b,'거석원 보스 등록');
  G.dev.moveRegion('monolith',false,true,R.camp);
  [p.x,p.y]=b.gate;for(let i=0;i<5;i++)G.update(dt);
  ok(G.S.steppeFight?.m.dungeonBoss===b && G.S.steppeFight.m.kind==='starColossus','성좌거신 보스전 시작');
  let phase=0,adds=0;const gold=p.gold;
  for(let i=0;i<16000 && G.S.steppeFight;i++){
    p.hp=p.maxhp;if(Math.hypot(p.x-b.arena[0],p.y-b.arena[1])>6)[p.x,p.y]=[b.arena[0]+1,b.arena[1]];
    const c=G.S.steppeFight;phase=Math.max(phase,c.phase);adds=Math.max(adds,c.adds.filter(o=>!o.dead).length);
    if(i%30===0)F.hurtMon(c.m,Math.ceil(c.m.max*.02),{ref:p,primary:true});
    G.update(dt);
  }
  ok(!G.S.steppeFight && phase===2 && adds===5,'성좌거신 세 단계 '+phase+'/'+adds);
  ok(p.regions.monolith.bossFirst && p.gold-gold>=b.reward.gold && p.res.starIron===5,'성좌거신 보상 '+p.res.starIron);
}
// 열림: 집게왕 처치 순간
{
  const p=start(),b=D.SALT_BOSS;p.regions.saltflat.open=true;G.dev.moveRegion('saltflat',false,true,D.WORLD_REGIONS.saltflat.camp);
  [p.x,p.y]=b.gate;for(let i=0;i<5;i++)G.update(dt);
  for(let i=0;i<16000 && G.S.steppeFight;i++){p.hp=p.maxhp;if(Math.hypot(p.x-b.arena[0],p.y-b.arena[1])>6)[p.x,p.y]=[b.arena[0]+1,b.arena[1]];const c=G.S.steppeFight;if(i%30===0)F.hurtMon(c.m,Math.ceil(c.m.max*.02),{ref:p,primary:true});G.update(dt);}
  ok(p.regions.saltflat.bossFirst && p.regions.monolith.open,'집게왕 뒤 거석원 열림');
}
print('v235f-monolith 통과 · 단언 '+n+'개');
