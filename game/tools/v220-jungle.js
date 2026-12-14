// game/에서 jsc tools/v220-jungle.js -- .
// v2.20 깊은 밀림: 빙원 보스 뒤 사막 동쪽 끝 해안 항로로 열림, 512칸·거점 9곳, 독포자 꽃, 고목 수호자, 밀림 수액 단조·독포자 각인.
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
function start(){
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(220);
  G.newGame('knight',null,{seed:220,selection:true});
  const p=G.S.p;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};if(p.prologue)p.prologue.done=true;return p;
}
const R=D.WORLD_REGIONS.jungle,W=R.wide;
check(W.size===512 && W.holds.length===9 && R.levels.entry===34 && R.levels.boss===37,'밀림 크기·레벨');
check(D.WORLD_REGIONS.desert.links.some(l=>l.to==='jungle' && l.at) && R.links.some(l=>l.to==='desert' && l.at),'해안 항로 길목');
check(!D.OUTER_HORDE || D.OUTER_HORDE.regions.includes('jungle'),'밀림 물량 난전');
{ const p=start(); check(!p.regions.jungle.open,'처음엔 닫힘'); }
// 땅: 걸을 수 있는 자리, 몹 무리, 독포자 꽃
{
  const p=start();G.dev.moveRegion('jungle',false,true,R.camp);for(let i=0;i<5;i++)G.update(dt);
  const h=G.S.world.fieldHorde;
  check(F.walkable(...R.camp) && F.walkable(...D.JUNGLE_TREANT.gate) && F.walkable(...D.JUNGLE_TREANT.arena),'야영지·보스 자리');
  check(h.groups.length>500 && h.groups.every(g=>g.members.length>=4),'밀림 무리 '+h.groups.length);
  const kinds=new Set(h.groups.flatMap(g=>g.members.map(m=>m.kind)));
  check(['vineSlime','jungleStalker','blowgunner','thornBrute','barkShield'].every(k=>kinds.has(k)),'밀림 종 '+[...kinds].join('/'));
  const bl=G.S.mons.filter(m=>m.bloom);
  check(W.blooms.length>=20 && bl.length===W.blooms.length && bl.every(m=>m.canyonPillar && m.hp===2),'독포자 꽃 '+bl.length);
  const spec=D.JUNGLE_BLOOM,m=bl.find(m=>!h.members.some(o=>!o.dead && Math.hypot(o.x-m.x,o.y-m.y)<12)) || bl[0];
  [p.x,p.y]=[m.x-1,m.y];for(let i=0;i<20;i++)G.update(dt);
  const a=h.members.find(o=>!o.dead);a.d={...a.d,spd:0,atk:0};const place=()=>{a.x=m.x+1.5;a.y=m.y;HordeTrial.index(h,a);};
  a.hp=a.max;p.hp=Math.round(p.maxhp*.5);const hp0=p.hp;
  let taps=0;while(!m.dead && taps<5){place();G.dispatch({type:'twoPress',color:'red',phase:'tap'});taps++;for(let i=0;i<25;i++){place();G.update(dt);}}
  check(m.dead && taps===2,'꽃 두 번에 터짐 '+taps);
  check(p.hp>=hp0+Math.round(p.maxhp*spec.heal/100)*.9,'포자 숨결 회복 '+(p.hp-hp0));
  const hpA=a.hp;for(let i=0;i<60*4;i++){place();p.hp=p.maxhp;G.update(dt);}
  check(a.dead || hpA-a.hp>=spec.damage*2,'독구름 피해 '+(hpA-a.hp));
  for(let i=0;i<60*(spec.respawn+2);i++){p.hp=p.maxhp;G.update(dt);}
  check(!m.dead && m.hp===2 && !(G.S.bloomClouds||[]).length,'꽃 다시 피고 구름 사라짐');
}
// 보스: 세 단계, 호위 다섯, 포자 둥지, 보급 수레, 독포자 수액 5, 주문서
{
  const p=start(),b=D.JUNGLE_TREANT;
  check(R.boss?.def===b,'밀림 보스 등록');
  G.dev.moveRegion('jungle',false,true,R.camp);
  [p.x,p.y]=b.gate;for(let i=0;i<5;i++)G.update(dt);
  check(G.S.steppeFight?.m.dungeonBoss===b && G.S.steppeFight.m.kind==='ancientTreant','밀림 보스전 시작');
  let phase=0,adds=0,cart=false,prop=false;const gold=p.gold;
  for(let i=0;i<14000 && G.S.steppeFight;i++){
    p.hp=p.maxhp;if(Math.hypot(p.x-b.arena[0],p.y-b.arena[1])>6)[p.x,p.y]=[b.arena[0]+1,b.arena[1]];
    const c=G.S.steppeFight;phase=Math.max(phase,c.phase);adds=Math.max(adds,c.adds.filter(o=>!o.dead).length);cart=cart||!!c.cart;prop=prop||!!c.prop;
    if(i%30===0)F.hurtMon(c.m,Math.ceil(c.m.max*.02),{ref:p,primary:true});
    G.update(dt);
  }
  check(!G.S.steppeFight && phase===2 && adds===5 && cart && prop,'밀림 보스 세 단계 '+phase+'/'+adds+'/'+cart+'/'+prop);
  check(p.regions.jungle.bossFirst && p.gold-gold>=b.reward.gold && p.res.venomSap===5,'밀림 보스 보상');
}
// 열림 확인: 빙원 보스 처치 순간
{
  const p=start(),b=D.ICE_COLOSSUS;G.dev.moveRegion('ice',false,true,D.WORLD_REGIONS.ice.camp);
  [p.x,p.y]=b.gate;for(let i=0;i<5;i++)G.update(dt);
  for(let i=0;i<14000 && G.S.steppeFight;i++){p.hp=p.maxhp;if(Math.hypot(p.x-b.arena[0],p.y-b.arena[1])>6)[p.x,p.y]=[b.arena[0]+1,b.arena[1]];const c=G.S.steppeFight;if(i%30===0)F.hurtMon(c.m,Math.ceil(c.m.max*.02),{ref:p,primary:true});G.update(dt);}
  check(p.regions.ice.bossFirst && p.regions.jungle.open,'빙원 보스 뒤 밀림 열림');
}
// 단조·각인: 청빙 단조 다음 단계, 숫자만 오름
{
  const p=start(),f=D.JUNGLE_FORGE;
  check(!G.dispatch({type:'forgeJungle',slot:'weapon'}),'청빙 단조 전에는 못 함');
  p.cross={...(p.cross||{}),iceWeapon:true,iceArmor:true,sulfurWeapon:true,sulfurArmor:true};p.res.venomSap=30;p.gold=99999;
  const atk0=G.gearAtk(p),hp0=p.maxhp,sp0=KnightGear.bonus(p,'speed');
  const ok=G.dispatch({type:'forgeJungle',slot:'weapon'}) && G.dispatch({type:'forgeJungle',slot:'armor'});
  if(ok){
    check(G.gearAtk(p)-atk0===f.atk && KnightGear.bonus(p,'speed')-sp0===f.speed,'밀림 단조 무기');
    check(p.maxhp>hp0,'밀림 단조 갑옷 체력');
    check(p.res.venomSap===30-2*f.count,'밀림 단조 재료');
  } else check(false,'밀림 단조');
  check(D.ENGRAVINGS.venom?.weapon?.bonus?.atk===4,'독포자 각인 정의');
}
print('v2.20 깊은 밀림 통과');
