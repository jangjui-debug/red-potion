// game/에서 jsc tools/v235d-saltflat.js -- .
// v2.35d 새 땅 1 백염 소금벌(Lv38~43): 고목 수호자 뒤 밀림 동쪽 갯벌 물길로 열림, 512칸·거점 9곳, 소금 결정 기둥(쇄빙 수정 재사용),
//   몹 5종, 백염 거대 집게왕, 결정 소금꽃, 침수된 소금 광갱(돌파 4층·5티어), 레벨 상한 54, 5티어 백금.
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
function start(){
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(235);
  G.newGame('knight',null,{seed:235,selection:true});
  const p=G.S.p;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};if(p.prologue)p.prologue.done=true;return p;
}
// 레벨·티어
ok(D.MAX_LV===65 && D.XP_NEXT.length===64 && D.XP_NEXT[29]===D.STATS.xpNext50[29] && D.XP_NEXT[48]===D.STATS.xpNext50[48] && D.XP_NEXT.every((x,i)=>!i || x>D.XP_NEXT[i-1]),'레벨 상한 65(v2.47a)·경험치표 이어짐');
ok(DATA.GEAR_TIER_TABLE[5]?.prefix==='백금 ' && DATA.HQ_WORKSHOP.salvage.tier[5]===14,'5티어 백금');
const R=D.WORLD_REGIONS.saltflat,W=R.wide,K=['brineCrab','saltHarpooner','brineHound','crystalCaller','wreckBrute'];
ok(W.size===512 && W.holds.length===9 && R.levels.entry===38 && R.levels.boss===43,'소금벌 크기·레벨');
ok(D.WORLD_REGIONS.jungle.links.some(l=>l.to==='saltflat' && l.at) && R.links.some(l=>l.to==='jungle' && l.at),'갯벌 물길 길목');
ok(!!R.outerHorde && D.HQ_GUARD.roster.saltflat && D.HQ_GUARD.matByRegion.saltflat.key==='saltBloom' && D.LAND_MATS.saltBloom,'물량 난전·호위대·재료');
for(const k of [...K,'saltKingCrab'])ok(D.WASTE_MONSTERS[k] && DIR8.unitActs(k),'몹 정의·그림 '+k);
const cfg=CaveRooms.config.saltflat_mine;
ok(cfg?.kind==='delve' && cfg.tier===5 && cfg.maxDepth===4 && D.DELVE_DUNGEON_BY_LAND.saltflat==='saltflat_mine' && R.dungeonSite?.dungeon==='saltflat_mine' && DATA.DUNGEON_SPECIAL.pools.saltflat_mine?.length>=5,'소금 광갱 설정');
{ const p=start(); ok(!p.regions.saltflat.open,'처음엔 닫힘'); }
// 땅: 걸을 자리, 몹 무리, 소금 결정 기둥
{
  const p=start();G.dev.moveRegion('saltflat',false,true,R.camp);for(let i=0;i<5;i++)G.update(dt);
  const h=G.S.world.fieldHorde;
  ok(F.walkable(...R.camp) && F.walkable(...D.SALT_BOSS.gate) && F.walkable(...D.SALT_BOSS.arena) && F.walkable(...R.dungeonSite.approach),'야영지·보스·광갱 자리');
  ok(h.groups.length>400 && h.groups.every(g=>g.members.length>=4),'소금벌 무리 '+h.groups.length);
  const kinds=new Set(h.groups.flatMap(g=>g.members.map(m=>m.kind)));
  ok(K.every(k=>kinds.has(k)),'소금벌 종 '+[...kinds].join('/'));
  ok(W.crystals?.length>=10 && G.S.mons.filter(m=>m.canyonPillar).length>=W.crystals.length,'소금 결정 기둥 '+W.crystals?.length);
}
// 보스: 세 단계·호위·보상 → 처음 잡으면 결정 소금꽃 5
{
  const p=start(),b=D.SALT_BOSS;
  ok(R.boss?.def===b,'소금벌 보스 등록');
  G.dev.moveRegion('saltflat',false,true,R.camp);
  [p.x,p.y]=b.gate;for(let i=0;i<5;i++)G.update(dt);
  ok(G.S.steppeFight?.m.dungeonBoss===b && G.S.steppeFight.m.kind==='saltKingCrab','집게왕 보스전 시작');
  let phase=0,adds=0;const gold=p.gold;
  for(let i=0;i<16000 && G.S.steppeFight;i++){
    p.hp=p.maxhp;if(Math.hypot(p.x-b.arena[0],p.y-b.arena[1])>6)[p.x,p.y]=[b.arena[0]+1,b.arena[1]];
    const c=G.S.steppeFight;phase=Math.max(phase,c.phase);adds=Math.max(adds,c.adds.filter(o=>!o.dead).length);
    if(i%30===0)F.hurtMon(c.m,Math.ceil(c.m.max*.02),{ref:p,primary:true});
    G.update(dt);
  }
  ok(!G.S.steppeFight && phase===2 && adds===5,'집게왕 세 단계 '+phase+'/'+adds);
  ok(p.regions.saltflat.bossFirst && p.gold-gold>=b.reward.gold && p.res.saltBloom===5,'집게왕 보상 '+p.res.saltBloom);
}
// 열림: 고목 수호자 처치 순간
{
  const p=start(),b=D.JUNGLE_TREANT;G.dev.moveRegion('jungle',false,true,D.WORLD_REGIONS.jungle.camp);
  [p.x,p.y]=b.gate;for(let i=0;i<5;i++)G.update(dt);
  for(let i=0;i<16000 && G.S.steppeFight;i++){p.hp=p.maxhp;if(Math.hypot(p.x-b.arena[0],p.y-b.arena[1])>6)[p.x,p.y]=[b.arena[0]+1,b.arena[1]];const c=G.S.steppeFight;if(i%30===0)F.hurtMon(c.m,Math.ceil(c.m.max*.02),{ref:p,primary:true});G.update(dt);}
  ok(p.regions.jungle.bossFirst && p.regions.saltflat.open,'고목 수호자 뒤 소금벌 열림');
}
// 최고 레벨까지 오름(v2.41m 54 → 60)
{
  const p=start();G.dev.setLevel?G.dev.setLevel(59):(p.lv=59);p.xp=0;
  G.gainXp?G.gainXp(p,D.XP_NEXT[58]+10):(p.xp=D.XP_NEXT[58]);
  ok(p.lv<=60,'상한 60 '+p.lv);
}
print('v235d-saltflat 통과 · 단언 '+n+'개');
