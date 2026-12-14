// game/에서 jsc tools/v216-lands.js -- .
// v2.16 넓은 바깥 땅 여섯 곳(대초원·사막·고원·황무지·설림·늪, 분지와 같은 512칸).
// 크기, 옛 자리(야영지·보스·입구·길목·옛 둥지)가 걸을 수 있는지, 거점 9곳, 띠 둥지와 레벨,
// 먼 무리는 잠듦, 다가가면 깨어나 두 단추, 본거지 보상 배수·재생성, 사막 열림.
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
const size=D.FIELD1.size;
check(size===512,'분지 크기');
const lands={steppe:3,desert:0,canyon:0,volcano:0,ice:0,plateau:4,waste:4,taiga:4,swamp:4};   // 맨 앞에 남는 옛 둥지 수
function start(){
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde','1');
  Math.random=rng(216);
  G.newGame('knight',null,{seed:216,selection:true});
  const p=G.S.p;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
  if(p.prologue)p.prologue.done=true;
  return p;
}
for(const [id,lead] of Object.entries(lands)){
  const p=start(),R=D.WORLD_REGIONS[id],M=R.meadow,W=R.wide;
  check(M.size===size && M.chunked && W.size===size,'설정 '+id);
  G.dev.moveRegion(id,false,true,R.camp || M.entry);
  const w=G.S.world,h=w.fieldHorde;
  check(G.tiles.length===size && G.tiles[0].length===size,'타일 '+id);
  const walk=([x,y])=>F.walkable(x,y);
  const spots=[['야영지',R.camp],['입구',M.entry],...R.links.filter(l=>l.at).map(l=>['길목 '+l.to,l.at])];
  for(const key of ['quarry','smelter','frostroot','sunken']) if(R[key]) spots.push([key,R[key].approach]);
  if(R.boss?.def?.arena) spots.push(['보스 터',R.boss.def.arena]);
  if(id==='steppe') spots.push(['족장 문',D.STEPPE_CHIEF.gate],['족장 터',D.STEPPE_CHIEF.arena],['갈대장대 나루터',D.HOMELANDS.reed_stilt.parentLink.viaAt]);
  for(const [name,at] of spots) check(walk(at),id+' '+name+' 걸을 수 있음 '+at);
  if(['waste','taiga','swamp'].includes(id)) check(R.pillars.every(([x,y])=>!walk([x+.5,y+.5])),'기둥은 그대로 막힘 '+id);
  if(id==='steppe') check(M.nests.slice(0,3).map(n=>n.name).join()===W.classic.map(n=>n.name).join(),'옛 앞 둥지 셋 순서');
  else check(M.nests.slice(0,lead).every(n=>!n.quiet && !n.tier && n.at[0]<56 && n.at[1]<56),'옛 둥지 앞쪽 '+id);
  const holds=M.nests.filter(n=>n.tier);
  check(holds.length===9 && ['outpost','village','hq'].every(t=>holds.filter(n=>n.tier===t).length===3),'거점 9곳 '+id);
  const fresh=M.nests.filter(n=>n.quiet);
  check(fresh.length>=150 && [0,1,2].every(b=>fresh.some(n=>n.band===b)),'띠 둥지 '+id+' '+fresh.length);
  check(fresh.every(n=>n.level===W.levels[n.band] && n.mult.hp>=1),'띠별 레벨 '+id);
  check(M.nests.filter(n=>!n.party).every(n=>walk([n.at[0]+.5,n.at[1]+.5])),'둥지 자리 '+id);
  check(h && h.outer && h.groups.length===R.outerHorde.groups.length,'무리 설치 '+id);
  const total=h.groups.reduce((n,g)=>n+g.members.length,0),awake=h.groups.filter(g=>!g.asleep).length;
  check(total>=3000 && total<=8000 && awake<=12,'마릿수·잠듦 '+id+' '+total+'/'+awake);
  const g=h.groups.find(g=>g.tier==='hq');
  p.x=g.x-1.5;p.y=g.y;for(let i=0;i<20;i++)G.update(dt);
  check(!g.asleep && HordeTrial.twoActive(p,w),'거점 깨어남·두 단추 '+id);
  const red0=p.inv.red,last=g.members[g.members.length-1];
  for(const m of g.members){m.hp=0;m.dead=true;m.fell=w.t;}
  HordeTrial.huntKill(p,w,last);
  check(p.inv.red-red0===Math.round(h.loop.squadRed*W.tiers.hq.reward),'본거지 보상 '+id);
  check(Math.abs(g.respawnAt-(w.t+W.tiers.hq.respawn))<1e-6,'본거지 재생성 '+id);
  // 표석: 여섯 곳이 길 위에서 걸을 수 있고, 밟으면 열리며, 야영지와 오간다. 교전 중엔 막힌다. 저장된다.
  check(W.stones.length===6 && W.stones.every(st=>walk(st.at) && W.roadDistance(...st.at)<1.4),'표석 자리 '+id);
  for(const m of w.monsters)if(!m.dead){m.hp=0;m.dead=true;}
  const hub=R.camp || M.entry;[p.x,p.y]=hub;G.update(dt);
  check(G.waystoneTargets(p,w).length===0,'처음엔 갈 곳 없음 '+id);
  const st=W.stones[3];[p.x,p.y]=st.at;G.update(dt);
  check(p.landStones?.[G.mapRegion]?.includes(st.id),'밟으면 열림 '+id);
  check(G.waystoneTargets(p,w).map(t=>t[0]).join()==='castle','표석에선 귀환만 '+id);
  check(G.dispatch({type:'waystone',side:'castle'}) && Math.hypot(p.x-hub[0],p.y-hub[1])<1,'야영지로 귀환 '+id);
  check(G.waystoneTargets(p,w).some(t=>t[0]===st.id) && !G.dispatch({type:'waystone',side:W.stones[0].id}),'안 연 표석은 못 감 '+id);
  check(G.dispatch({type:'waystone',side:st.id}) && Math.hypot(p.x-st.at[0],p.y-st.at[1])<1,'표석으로 이동 '+id);
  const key=G.mapRegion;G.saveGame();check(G.loadGame() && G.S.p.landStones?.[key]?.includes(st.id),'표석 저장 '+id);
  print(id,'둥지',M.nests.length,'띠',[0,1,2].map(b=>fresh.filter(n=>n.band===b).length).join('/'),'무리',h.groups.length,'마리',total);
  G.dev.moveRegion(1,false,true);
  check(!G.S.world.fieldHorde?.outer,'분지로 돌아오면 정리 '+id);
}
// 사막: 대초원과 같은 때(동쪽 두 굴 보스) 열리고, 분지 남쪽 길목으로 이어진다.
{
  const p=start();
  check(!p.regions.desert.open,'처음엔 닫힘');
  G.saveGame();const save=G.readSave();save.dungeons={cave:{wins:1},lookout:{wins:1}};
  localStorage.setItem('red-potion-save-v1',JSON.stringify(save));
  check(G.loadGame() && G.S.p.regions.desert.open && G.S.p.regions.steppe.open,'동쪽 두 보스 뒤 열림');
  const link=D.WORLD_REGIONS.basin.links.find(l=>l.to==='desert');
  check(link && link.at && link.arrival,'분지 남쪽 길목');
  check(Object.keys(D.DESERT_MONSTERS).every(k=>D.WASTE_MONSTERS[k]),'사막 종 찾기 표');
}
// 붉은 협곡: 무쇠 대족장을 잡으면 열리고, 황무지 남쪽 길목으로 이어진다. 보스는 벼랑의 철갑기수.
{
  const p=start();
  check(!p.regions.canyon.open,'협곡 처음엔 닫힘');
  const wl=D.WORLD_REGIONS.waste.links.find(l=>l.to==='canyon'),cl=D.WORLD_REGIONS.canyon.links.find(l=>l.to==='waste');
  check(wl?.at && wl.arrival && cl?.at && cl.arrival,'황무지↔협곡 길목');
  G.dev.moveRegion('waste',false,true,D.WORLD_REGIONS.waste.camp);
  check(F.walkable(...wl.at) && F.walkable(...wl.arrival),'황무지 남쪽 길목 걸을 수 있음');
  check(D.WORLD_REGIONS.canyon.boss?.def===D.CANYON_RIDER && Object.keys(D.CANYON_MONSTERS).every(k=>D.WASTE_MONSTERS[k]),'협곡 보스·종 등록');
  const b=D.WASTE_WARLORD;[p.x,p.y]=b.gate;for(let i=0;i<5;i++)G.update(dt);
  const f=G.S.steppeFight;check(f && f.m.dungeonBoss===b,'무쇠 대족장 시작');
  f.m.hp=1;F.hurtMon(f.m,50,{ref:p,primary:true});
  check(!G.S.steppeFight && p.regions.waste.bossFirst && p.regions.canyon.open,'대족장 처치 뒤 협곡 열림');
  G.saveGame();check(G.loadGame() && G.S.p.regions.canyon.open,'협곡 열림 저장');
}
// 사막 보스: 문 앞에 서면 시작, 세 단계(호위·보급 수레 포함), 이기면 첫 처치 기록과 보상.
{
  const p=start(),b=D.DESERT_KING;
  check(D.WORLD_REGIONS.desert.boss?.def===b,'사막 보스 등록');
  G.dev.moveRegion('desert',false,true,D.WORLD_REGIONS.desert.camp);
  check(F.walkable(...b.gate) && F.walkable(...b.arena),'보스 문·터 걸을 수 있음');
  [p.x,p.y]=b.gate;for(let i=0;i<5;i++)G.update(dt);
  const f=G.S.steppeFight;
  check(f && f.m.dungeonBoss===b && f.m.kind==='desertScorpion','보스전 시작');
  let phase=0,adds=0,cart=false;const gold=p.gold;
  for(let i=0;i<9000 && G.S.steppeFight;i++){
    p.hp=p.maxhp;if(Math.hypot(p.x-b.arena[0],p.y-b.arena[1])>6)[p.x,p.y]=[b.arena[0]+1,b.arena[1]];const c=G.S.steppeFight;phase=Math.max(phase,c.phase);adds=Math.max(adds,c.adds.filter(o=>!o.dead).length);cart=cart||!!c.cart;
    if(i%30===0)F.hurtMon(c.m,Math.ceil(c.m.max*.02),{ref:p,primary:true});
    G.update(dt);
  }
  check(!G.S.steppeFight && phase===2 && adds===3 && cart,'세 단계·호위·수레 '+phase+'/'+adds+'/'+cart+' '+(G.S.steppeFight?.m.hp|0)+' '+p.dead);
  check(p.res.stormGlass===5,'폭풍유리 첫 처치 5 '+p.res.stormGlass);
  check(p.regions.desert.bossFirst && p.gold-gold>=b.reward.gold,'첫 처치 보상 '+(p.gold-gold)+' first '+p.regions.desert.bossFirst+' same '+(p===G.S.p)+' dist '+Math.hypot(G.S.p.x-b.arena[0],G.S.p.y-b.arena[1]).toFixed(1));
}
// 협곡 석회 낙석 기둥: 걸을 수 있는 자리에 서고, 세 번 치면 무너져 둘레 몬스터만 다치며, 90초 뒤 다시 선다.
{
  const p=start(),W=D.WORLD_REGIONS.canyon.wide,spec=D.CANYON_PILLAR;
  G.dev.moveRegion('canyon',false,true,D.WORLD_REGIONS.canyon.camp);
  const pil=G.S.mons.filter(m=>m.canyonPillar);
  check(W.pillars.length>=30 && pil.length===W.pillars.length && W.pillars.every(a=>F.walkable(...a)),'기둥 자리 '+pil.length);
  const m=pil[0];[p.x,p.y]=[m.x-1,m.y];for(let i=0;i<30;i++)G.update(dt);
  const near=G.S.mons.filter(o=>!o.dead && !o.canyonPillar && !o.supplyCart && o.packId!=null).slice(0,6);
  for(const o of near){o.x=m.x+1;o.y=m.y+1;}
  const hp0=near.map(o=>o.hp),php=p.hp;
  F.hurtMon(m,50,{ref:p,primary:true});F.hurtMon(m,50,{ref:p,primary:true});
  check(!m.dead && m.hp===1,'두 번 쳐도 서 있음');
  F.hurtMon(m,50,{ref:p,primary:true});
  check(m.dead && near.length===6 && near.every((o,i)=>o.dead || o.hp<hp0[i]) && p.hp===php,'무너지며 둘레만 피해');
  for(let i=0;i<60*(spec.respawn+1);i++){p.hp=p.maxhp;G.update(dt);}
  check(!m.dead && m.hp===spec.hits,'다시 섬');
}
// 협곡 보스: 세 단계, 호위 넷, 메아리 북, 보급 수레, 첫 처치 보상.
{
  const p=start(),b=D.CANYON_RIDER;
  G.dev.moveRegion('canyon',false,true,D.WORLD_REGIONS.canyon.camp);
  check(F.walkable(...b.gate) && F.walkable(...b.arena),'협곡 보스 문·터');
  [p.x,p.y]=b.gate;for(let i=0;i<5;i++)G.update(dt);
  check(G.S.steppeFight?.m.dungeonBoss===b,'협곡 보스전 시작');
  let phase=0,adds=0,cart=false,prop=false;const gold=p.gold;
  for(let i=0;i<9000 && G.S.steppeFight;i++){
    p.hp=p.maxhp;if(Math.hypot(p.x-b.arena[0],p.y-b.arena[1])>6)[p.x,p.y]=[b.arena[0]+1,b.arena[1]];
    const c=G.S.steppeFight;phase=Math.max(phase,c.phase);adds=Math.max(adds,c.adds.filter(o=>!o.dead).length);cart=cart||!!c.cart;prop=prop||!!c.prop;
    if(i%30===0)F.hurtMon(c.m,Math.ceil(c.m.max*.02),{ref:p,primary:true});
    G.update(dt);
  }
  check(!G.S.steppeFight && phase===2 && adds===4 && cart && prop,'협곡 보스 세 단계 '+phase+'/'+adds+'/'+cart+'/'+prop);
  check(p.regions.canyon.bossFirst && p.gold-gold>=b.reward.gold && p.res.faultTopaz===5 && p.regions.volcano.open,'협곡 보스 보상·화산 열림');
}
// v2.17 화산 보스: 세 단계, 호위 여섯, 유황핵, 보급 수레, 백열 유황 5.
{
  const p=start(),b=D.VOLCANO_GIANT;
  check(D.WORLD_REGIONS.volcano.boss?.def===b,'화산 보스 등록');
  G.dev.moveRegion('volcano',false,true,D.WORLD_REGIONS.volcano.camp);
  check(F.walkable(...b.gate) && F.walkable(...b.arena),'화산 보스 문·터');
  [p.x,p.y]=b.gate;for(let i=0;i<5;i++)G.update(dt);
  check(G.S.steppeFight?.m.dungeonBoss===b && G.S.steppeFight.m.kind==='cinderGiant','화산 보스전 시작');
  let phase=0,adds=0,cart=false,prop=false;const gold=p.gold;
  for(let i=0;i<9000 && G.S.steppeFight;i++){
    p.hp=p.maxhp;if(Math.hypot(p.x-b.arena[0],p.y-b.arena[1])>6)[p.x,p.y]=[b.arena[0]+1,b.arena[1]];
    const c=G.S.steppeFight;phase=Math.max(phase,c.phase);adds=Math.max(adds,c.adds.filter(o=>!o.dead).length);cart=cart||!!c.cart;prop=prop||!!c.prop;
    if(i%30===0)F.hurtMon(c.m,Math.ceil(c.m.max*.02),{ref:p,primary:true});
    G.update(dt);
  }
  check(!G.S.steppeFight && phase===2 && adds===6 && cart && prop,'화산 보스 세 단계 '+phase+'/'+adds+'/'+cart+'/'+prop);
  check(p.regions.volcano.bossFirst && p.gold-gold>=b.reward.gold && p.res.whiteSulfur===5,'화산 보스 보상');
  check(p.regions.ice.open,'화산 보스 뒤 빙원 열림');
  // v2.19 백열 연마 주문서: 다시 잡으면 30%로 바로 읽힘(3분 공+3·이동+10%). 운을 고정해 확인.
  const P=D.WHITE_POLISH,atk0=G.gearAtk?G.gearAtk(p):F.gearAtk(p),move0=KnightGear.bonus(p,'move'),rngOld=G.S.world.rng;
  G.S.world.rng=()=>0;
  [p.x,p.y]=[b.gate[0]+12,b.gate[1]+12];for(let i=0;i<5;i++)G.update(dt);
  [p.x,p.y]=b.gate;for(let i=0;i<5;i++)G.update(dt);
  check(G.S.steppeFight,'화산 보스 다시 도전');
  for(let i=0;i<9000 && G.S.steppeFight;i++){p.hp=p.maxhp;if(Math.hypot(p.x-b.arena[0],p.y-b.arena[1])>6)[p.x,p.y]=[b.arena[0]+1,b.arena[1]];const c=G.S.steppeFight;if(i%30===0)F.hurtMon(c.m,Math.ceil(c.m.max*.02),{ref:p,primary:true});G.update(dt);}
  G.S.world.rng=rngOld;
  check(p.polishBuff && Math.abs(p.polishBuff.until-G.S.t-P.dur)<60,'백열 연마 주문서 받음');
  check((G.gearAtk?G.gearAtk(p):F.gearAtk(p))-atk0===P.buff.atk && KnightGear.bonus(p,'move')-move0===P.buff.move,'백열 연마 공·이동');
  p.polishBuff.until=G.S.t-.01;G.update(dt);
  check(!p.polishBuff && KnightGear.bonus(p,'move')===move0,'백열 연마 끝남');
}
// v2.19 쇄빙 수정: 두 단추로 두 번 치면 깨져 둘레 몹 피해·살얼음 금, 깬 사람 이동 +20%. 금 간 몹이 죽으면 이어 터진다.
{
  const p=start(),W=D.WORLD_REGIONS.ice.wide,spec=D.ICE_CRYSTAL;
  check(W.crystals?.length>=20,'수정 자리 '+(W.crystals||[]).length);
  G.dev.moveRegion('ice',false,true,D.WORLD_REGIONS.ice.camp);
  const w=G.S.world,h=w.fieldHorde,cr=G.S.mons.filter(m=>m.iceCrystal);
  check(cr.length===W.crystals.length && cr.every(m=>m.canyonPillar && m.hp===2),'수정 생성 '+cr.length);
  const m=cr.find(m=>!h.members.some(o=>!o.dead && Math.hypot(o.x-m.x,o.y-m.y)<12)) || cr[0];
  [p.x,p.y]=[m.x-1,m.y];for(let i=0;i<20;i++)G.update(dt);
  // 몹 둘: 하나는 2칸(맞고 금), 하나는 금 간 몹 옆 1.5칸(수정 반경 밖, 이어 터지기로만 맞음).
  const live=h.members.filter(o=>!o.dead);const a=live[0],b=live[1];
  a.d={...a.d,spd:0,atk:0};b.d={...b.d,spd:0,atk:0};
  const place=()=>{a.x=m.x+2;a.y=m.y;b.x=m.x+2+spec.radius-1;b.y=m.y+1.8;G.dev?.index?.(a);};
  a.hp=a.max;b.hp=b.max;
  let taps=0;const move0=KnightGear.bonus(p,'move');
  while(!m.dead && taps<5){place();p.hp=p.maxhp;G.dispatch({type:'twoPress',color:'red',phase:'tap'});taps++;for(let i=0;i<25;i++){place();G.update(dt);}}
  check(m.dead && taps===2,'수정 두 번에 깨짐 '+taps);
  check(a.dead || a.max-a.hp>=spec.damage*.5,'수정 피해 '+(a.max-a.hp)+'/'+a.max);
  check(a.dead || a.iceMarkUntil>G.S.t,'살얼음 금');
  check(KnightGear.bonus(p,'move')-move0>=20,'쇄빙 질주 이동 +20 '+(KnightGear.bonus(p,'move')-move0));
  if(!a.dead){const hb=b.hp;a.hp=1;F.hurtMon(a,50,{ref:p,primary:true});for(let i=0;i<3;i++)G.update(dt);check(a.dead && G.S.iceChain>0,'금 간 몹 죽으면 이어 터짐 '+G.S.iceChain);}
  else check(G.S.iceChain>0,'이어 터짐 '+G.S.iceChain);
  for(let i=0;i<Math.ceil((spec.respawn+2)/dt);i++)G.update(dt);
  check(!m.dead && m.hp===2,'수정 20초 뒤 다시 '+m.dead+' '+m.hp);
}
// v2.19 빙원 보스: 세 단계, 호위 다섯, 공명주, 보급 수레, 청빙 결정 5. 살얼음 응집체는 죽으면 조각 둘.
{
  const p=start(),b=D.ICE_COLOSSUS;
  check(D.WORLD_REGIONS.ice.boss?.def===b && D.WORLD_REGIONS.taiga.links.some(l=>l.to==='ice' && l.at),'빙원 보스·길목 등록');
  G.dev.moveRegion('ice',false,true,D.WORLD_REGIONS.ice.camp);
  check(F.walkable(...b.gate) && F.walkable(...b.arena),'빙원 보스 문·터');
  [p.x,p.y]=b.gate;for(let i=0;i<5;i++)G.update(dt);
  check(G.S.steppeFight?.m.dungeonBoss===b && G.S.steppeFight.m.kind==='glacierColossus','빙원 보스전 시작');
  let phase=0,adds=0,cart=false,prop=false;const gold=p.gold;
  for(let i=0;i<12000 && G.S.steppeFight;i++){
    p.hp=p.maxhp;if(Math.hypot(p.x-b.arena[0],p.y-b.arena[1])>6)[p.x,p.y]=[b.arena[0]+1,b.arena[1]];
    const c=G.S.steppeFight;phase=Math.max(phase,c.phase);adds=Math.max(adds,c.adds.filter(o=>!o.dead).length);cart=cart||!!c.cart;prop=prop||!!c.prop;
    if(i%30===0)F.hurtMon(c.m,Math.ceil(c.m.max*.02),{ref:p,primary:true});
    G.update(dt);
  }
  check(!G.S.steppeFight && phase===2 && adds===5 && cart && prop,'빙원 보스 세 단계 '+phase+'/'+adds+'/'+cart+'/'+prop);
  check(p.regions.ice.bossFirst && p.gold-gold>=b.reward.gold && p.res.iceCrystal===5,'빙원 보스 보상');
  check(D.ICE_MONSTERS.iceSlime.deathSplit?.kind==='iceShard' && D.WASTE_MONSTERS.iceShard,'응집체 쪼개짐');
}
// v2.17 화산 분출구: 밟으면 둘레 몹이 밀리고 6초 과열(이동·공속 +20%), 25초 동안 다시 안 터진다.
{
  const p=start(),W=D.WORLD_REGIONS.volcano.wide,spec=D.HEAT_VENT;
  G.dev.moveRegion('volcano',false,true,D.WORLD_REGIONS.volcano.camp);
  check(W.vents.length>=15 && W.vents.length<=24 && W.vents.every(v=>F.walkable(...v.at)),'분출구 '+W.vents.length);
  const v=W.vents[0],h=G.S.world.fieldHorde;
  const near=h.members.filter(o=>!o.dead).slice(0,4);near.forEach((o,i)=>{o.x=v.at[0]+1.5;o.y=v.at[1]+(i-1.5)*.4;HordeTrial.index(h,o);});
  const move0=KnightGear.bonus(p,'move');
  [p.x,p.y]=v.at;G.update(dt);
  check(p.heatBuff && KnightGear.bonus(p,'move')-move0===20 && KnightGear.bonus(p,'speed')>=20,'과열 버프');
  check(near.every(o=>Math.hypot(o.x-v.at[0],o.y-v.at[1])>2.5),'둘레 밀침 '+near.map(o=>Math.hypot(o.x-v.at[0],o.y-v.at[1]).toFixed(1)).join('/'));
  const until=p.heatBuff.until;p.x+=3;G.update(dt);[p.x,p.y]=v.at;G.update(dt);
  check(p.heatBuff.until===until,'25초 동안 다시 안 터짐');
  for(let i=0;i<60*(spec.dur+.5);i++){p.hp=p.maxhp;p.x=v.at[0]+3;G.update(dt);}
  check(!p.heatBuff && KnightGear.bonus(p,'move')===move0,'과열 끝');
}
// v2.17 두 단추 빨강 세 번이면 낙석 기둥이 무너진다(무리 밖 물체도 맞음).
{
  const p=start();
  G.dev.moveRegion('canyon',false,true,D.WORLD_REGIONS.canyon.camp);
  const w=G.S.world,h=w.fieldHorde,pil=G.S.mons.filter(m=>m.canyonPillar);
  const m=pil.find(m=>!h.members.some(o=>!o.dead && Math.hypot(o.x-m.x,o.y-m.y)<10)) || pil[0];
  [p.x,p.y]=[m.x-1,m.y];for(let i=0;i<20;i++)G.update(dt);
  let taps=0;
  while(!m.dead && taps<6){p.hp=p.maxhp;G.dispatch({type:'twoPress',color:'red',phase:'tap'});taps++;for(let i=0;i<25;i++)G.update(dt);}
  check(HordeTrial.twoActive(p,w) && m.dead && taps===3,'두 단추로 기둥 '+taps);
}
// v2.17 모래바람 각인: 폭풍유리 5개+골드로 무기·갑옷에 새기고, 공속·범위·이동이 오르며 저장에 남는다.
{
  const p=start();p.res.stormGlass=12;p.gold=5000;
  const spd0=F.classSpeed?F.classSpeed(p):null,move0=KnightGear.bonus(p,'move'),range0=KnightGear.bonus(p,'range');
  const okW=G.dispatch({type:'engrave',slot:'weapon',id:'sandwind'}),okA=G.dispatch({type:'engrave',slot:'armor',id:'sandwind'});
  check(okW && okA && p.res.stormGlass===2 && p.gold===5000-650,'각인 비용 '+okW+okA+' '+p.res.stormGlass+' '+p.gold);
  check(!G.dispatch({type:'engrave',slot:'weapon',id:'sandwind'}),'같은 각인 두 번 안 됨');
  check(KnightGear.bonus(p,'move')-move0===10 && KnightGear.bonus(p,'range')-range0===15 && KnightGear.bonus(p,'speed')>=10,'각인 효과');
  G.saveGame();check(G.loadGame() && G.S.p.engrave?.weapon==='sandwind' && G.S.p.engrave?.armor==='sandwind','각인 저장');
}
// v2.17 황옥 금고: 4단계 금고에서 단층 황옥 10개+1200골드로 72칸.
{
  const p=start();p.vault.lv=4;p.res.faultTopaz=10;p.gold=1500;
  const before=JSON.stringify(D.VAULT_BOX.levels[5]);
  const spot=G.townSpots().find(s=>s.id==='treasury');[p.x,p.y]=[spot.x,spot.y];
  const r=G.dispatch({type:'vaultOp',op:'upgrade'});
  check(p.vault.lv===5 && p.res.faultTopaz===0 && p.gold===300 && D.VAULT_BOX.levels[5].slots===72,'황옥 금고 '+r+' '+p.vault.lv+' '+before);
}
// v2.17 지진파 각인: 무기는 여섯 번째 공격마다 둘레 충격파(뒤쪽 몹도 맞음)·기둥 두 번, 갑옷은 받는 피해 -8%.
{
  const p=start();p.res.faultTopaz=20;p.gold=5000;
  check(G.dispatch({type:'engrave',slot:'weapon',id:'quake'}) && G.dispatch({type:'engrave',slot:'armor',id:'quake'}) && p.res.faultTopaz===2,'지진파 각인 비용');
  check(KnightGear.engraveBonus(p,'cut')===8,'갑옷 피해 감소');
  G.dev.moveRegion('canyon',false,true,D.WORLD_REGIONS.canyon.camp);
  const w=G.S.world,h=w.fieldHorde,pil=G.S.mons.filter(m=>m.canyonPillar);
  const m=pil.find(m=>!h.members.some(o=>!o.dead && Math.hypot(o.x-m.x,o.y-m.y)<10)) || pil[0];
  [p.x,p.y]=[m.x-1,m.y];for(let i=0;i<20;i++)G.update(dt);
  let taps=0;
  while(!m.dead && taps<6){p.hp=p.maxhp;G.dispatch({type:'twoPress',color:'red',phase:'tap'});taps++;for(let i=0;i<25;i++)G.update(dt);}
  check(m.dead && taps===2,'지진파로 기둥 두 번 '+taps);
  // 3.2칸 떨어진 몹 하나: 평타는 닿지 않고 충격파(3.5칸)만 닿는다.
  const far=h.members.find(o=>!o.dead);far.d={...far.d,spd:0,atk:0};far.hp=far.max;
  const tap=count=>{for(let i=0;i<40;i++){far.x=p.x+3.2;far.y=p.y;p.hp=p.maxhp;G.update(dt);}const hp0=far.hp;p.quakeCount=count;G.dispatch({type:'twoPress',color:'red',phase:'tap'});for(let i=0;i<3;i++)G.update(dt);return hp0-far.hp;};
  const plain=tap(0),quake=tap(5);
  check(p.quakeCount===0 && quake>plain && quake>=p.atk,'충격파 '+plain+' → '+quake+' atk '+p.atk);
  // v2.18 지진파 갑옷: 여덟 번 맞으면 둘레 3칸 몹 경직.
  far.x=p.x+2;far.y=p.y;far.staggerUntil=0;p.quakeHits=0;
  for(let i=0;i<7;i++){p.hp=p.maxhp;F.hurtPlayer?F.hurtPlayer(5,far):G.hurtPlayer(5,far);}
  const before=far.staggerUntil||0;
  p.hp=p.maxhp;F.hurtPlayer?F.hurtPlayer(5,far):G.hurtPlayer(5,far);
  check(!(before>G.S.t) && far.staggerUntil>G.S.t && p.quakeHits===0,'지진파 갑옷 경직 '+before+' '+far.staggerUntil+' '+p.quakeHits);
}
// v2.17 가벼운 유리 약병: 폭풍유리 6개+450골드로 빨간 물약 15병만큼 더 든다.
{
  const p=start();p.res.stormGlass=6;p.gold=1000;
  const room=G.bagSpace?G.bagSpace('red'):null,max0=G.carryMax?G.carryMax(p):null;
  check(G.dispatch({type:'glassVial'}) && p.cross.glassVial && p.res.stormGlass===0 && p.gold===550,'약병 비용');
  check(!G.dispatch({type:'glassVial'}),'약병 한 번만');
  if(max0!=null)check(Math.abs(G.carryMax(p)-max0-1.5)<1e-9,'약병 무게 +1.5');
  G.saveGame();check(G.loadGame() && G.S.p.cross.glassVial,'약병 저장');
}
// v2.18 백열 유황 단조: 연꽃 단조 다음에만, 무기 공+3·갑옷 방+2, 저장에 남는다.
{
  const p=start();p.res.whiteSulfur=40;p.gold=10000;
  check(!G.dispatch({type:'forgeSulfur',slot:'weapon'}),'연꽃 단조 전엔 안 됨');
  Object.assign(p.cross ||= {},{ironWeapon:true,frostWeapon:true,mireWeapon:true,ironArmor:true,frostArmor:true,mireArmor:true});(F.refreshStats||G.dev?.refreshStats)(p);
  const atk0=p.atk,def0=p.def;
  check(G.dispatch({type:'forgeSulfur',slot:'weapon'}) && G.dispatch({type:'forgeSulfur',slot:'armor'}),'유황 단조');
  check(p.atk-atk0===3 && p.def-def0===2 && p.res.whiteSulfur===12 && p.gold===10000-2750,'유황 단조 효과 '+(p.atk-atk0)+'/'+(p.def-def0)+' '+p.res.whiteSulfur+' '+p.gold);
  check(!G.dispatch({type:'forgeSulfur',slot:'weapon'}),'유황 단조 한 번');
  // 과열 증류기: 물약 마시면 둘레 열풍 + 6초 공격 +4, 14초마다.
  check(G.dispatch({type:'overheatStill'}) && p.cross.overheat && p.res.whiteSulfur===2,'과열 증류기');
  G.saveGame();check(G.loadGame() && G.S.p.cross.sulfurWeapon && G.S.p.cross.overheat,'유황 저장');
  const q=G.S.p;G.dev.moveRegion('volcano',false,true,D.WORLD_REGIONS.volcano.camp);
  const h=G.S.world.fieldHorde,v0=D.WORLD_REGIONS.volcano.wide.holds[0];[q.x,q.y]=[v0.at[0]+8,v0.at[1]+8];
  for(let i=0;i<30;i++){q.hp=q.maxhp;G.update(dt);}
  const mob=G.S.world.monsters.find(o=>!o.dead && o.packId!=null);mob.d={...mob.d,spd:0,atk:0};mob.hp=mob.max;q.overheatReady=0;
  [mob.x,mob.y]=[q.x+2.5,q.y];HordeTrial.index(h,mob);const hp0=mob.hp,atk1=q.atk;
  q.hp=Math.round(q.maxhp*.4);G.dispatch({type:'twoPress',color:'red',phase:'potion'});   // 진짜 물약 단추로 마신다
  check(mob.hp<hp0 && q.atk-atk1===4,'과열 열풍·공격 '+(hp0-mob.hp)+' '+(q.atk-atk1));
  const until=q.overheatUntil;G.overheatDrink(q,G.S.world);check(q.overheatUntil===until,'14초 안엔 다시 안 됨');
  for(let i=0;i<60*7;i++){q.hp=q.maxhp;G.update(dt);}
  check(q.atk===atk1,'과열 끝');
}
// v2.19 청빙 결정: 극한 단조(유황 단조 다음)·한기 각인·급속 냉각 증류기.
{
  const p=start();p.res.iceCrystal=40;p.res.frostResin=10;p.gold=20000;
  check(!G.dispatch({type:'forgeIce',slot:'weapon'}),'유황 단조 전엔 안 됨');
  Object.assign(p.cross ||= {},{ironWeapon:true,frostWeapon:true,mireWeapon:true,sulfurWeapon:true,ironArmor:true,frostArmor:true,mireArmor:true,sulfurArmor:true});(F.refreshStats||G.dev?.refreshStats)(p);
  const atk0=p.atk,def0=p.def,hp0=p.maxhp,spd0=KnightGear.bonus(p,'speed');
  check(G.dispatch({type:'forgeIce',slot:'weapon'}) && G.dispatch({type:'forgeIce',slot:'armor'}),'극한 단조');
  check(p.atk-atk0===5 && p.def-def0===4 && Math.abs(p.maxhp-Math.round(hp0*1.1))<=1 && KnightGear.bonus(p,'speed')-spd0===5,'극한 단조 효과 '+(p.atk-atk0)+'/'+(p.def-def0)+' '+hp0+'→'+p.maxhp+' 공속'+(KnightGear.bonus(p,'speed')-spd0));
  check(p.res.iceCrystal===26 && p.gold===20000-3450 && !G.dispatch({type:'forgeIce',slot:'weapon'}),'극한 단조 비용·한 번 '+p.res.iceCrystal+' '+p.gold);
  check(G.dispatch({type:'engrave',slot:'weapon',id:'chill'}) && G.dispatch({type:'engrave',slot:'armor',id:'chill'}) && p.res.iceCrystal===18,'한기 각인 비용');
  check(KnightGear.engraveBonus(p,'cut')===8,'한기 갑옷 피해 감소');
  check(G.dispatch({type:'coolingStill'}) && p.cross.coolingStill && p.res.iceCrystal===13 && p.res.frostResin===7,'냉각 증류기 비용');
  G.saveGame();check(G.loadGame() && G.S.p.cross.iceWeapon && G.S.p.cross.coolingStill && G.S.p.engrave.weapon==='chill','청빙 저장');
  const q=G.S.p;G.dev.moveRegion('ice',false,true,D.WORLD_REGIONS.ice.camp);
  const h=G.S.world.fieldHorde,v0=D.WORLD_REGIONS.ice.wide.holds[0];[q.x,q.y]=[v0.at[0]+8,v0.at[1]+8];
  for(let i=0;i<30;i++){q.hp=q.maxhp;G.update(dt);}
  const mob=G.S.world.monsters.find(o=>!o.dead && o.packId!=null && !o.elite);mob.d={...mob.d,spd:0,atk:0};mob.hp=mob.max;
  // 한기 무기: 같은 몹에게 각인 있을 때와 없을 때 한 번 치는 피해 비교, 이동 느려짐.
  const plain=(()=>{const e=q.engrave.weapon;q.engrave.weapon=null;const d=G.tapDamage?G.tapDamage(q,G.S.world,mob,1):null;q.engrave.weapon=e;return d;})();
  const chill=G.tapDamage?G.tapDamage(q,G.S.world,mob,1):null;
  if(plain!=null)check(chill>plain && mob.slowUntil>G.S.world.t && mob.slowMul<=.85,'한기 무기 '+plain+'→'+chill+' 느려짐 '+mob.slowMul);
  // 한기 갑옷: 맞으면 둘레 3칸 반격, 1.5초 안엔 한 번만.
  [mob.x,mob.y]=[q.x+2,q.y];HordeTrial.index(h,mob);mob.hp=mob.max;q.chillReady=0;
  const hurt=F.hurtPlayer||G.hurtPlayer;q.hp=q.maxhp;hurt(5,mob);const m1=mob.hp;
  q.hp=q.maxhp;hurt(5,mob);
  check(m1<mob.max && mob.hp===m1,'한기 반격 '+(mob.max-m1)+' 두 번째 '+(m1-mob.hp));
  // 냉각 증류기: 빨간 물약 회복 +15%, 마시면 3초 받는 피해 -8%.
  const heal=G.potHeal?G.potHeal('red',q):null;
  if(heal!=null){q.cross.coolingStill=false;const raw=G.potHeal('red',q);q.cross.coolingStill=true;check(heal===Math.round(raw*1.15),'냉각 회복 '+raw+'→'+heal);}
  q.coolReady=0;q.hp=Math.round(q.maxhp*.4);G.dispatch({type:'twoPress',color:'red',phase:'potion'});
  check(q.coolGuardUntil>G.S.world.t,'냉각 보호 켜짐');
}
print('v216-lands 통과');
