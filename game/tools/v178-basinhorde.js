// jsc tools/v178-basinhorde.js -- .
const root=arguments[0]||'.';
load(root+'/tools/party-engine.js');
const dt=.05;
load(root+'/tools/basin-fixture.js');
if(D.WORLD_REGIONS.basin.wideHorde.version===200){
  const w=enter(2),p=w.localActor,h=w.fieldHorde;
  const peer={...p,id:'peer',x:h.camps[12].x,y:h.camps[12].y};
  G.S.players.set(peer.id,peer);
  Object.assign(p,{x:h.camps[0].x,y:h.camps[0].y});h.refreshGroups(true);
  check(h.camps[0].groups.some(g=>!g.asleep) && h.camps[12].groups.some(g=>!g.asleep),'두 생존자');
  roster(w);G.S.players.delete(peer.id);h.refreshGroups(true);
  check(h.camps[12].groups.every(g=>g.asleep),'퇴장 후 수면');
  const sg=G.startSiege([['goblin',p.x,p.y]],{side:'east'});
  G.update(dt);
  check(sg && !h.paused && h.active+h.siegeCount<=180,'공성 병력과 명단 공유');roster(w);
  G.endSiege('guide',sg,false);
  check(G.dispatch({type:'fieldHordeToggle'}) && h.paused,'물량 끄기');
  check(G.dispatch({type:'fieldHordeToggle'}) && !h.paused,'다시 켜기');roster(w);
  print('PASS v178 들판 회귀 · 다중 생존자와 명단');quit();
}
localStorage.setItem('redpotion.fieldHorde','0');
check(snapshot('basin')===2102608688 && snapshot('wide')===281719962,'두 단계 끔 · v1.77 60초 대조');

const stages=D.STAGES.map((_,i)=>i+1);
for(const stage of stages) {
  const w=enter(stage),p=w.localActor,h=w.fieldHorde,castle=D.FIELD1.town,c=D.FIELD1.center;
  const gates=[[castle.x0,c],[castle.x1+1,c],[c,castle.y0],[c,castle.y1+1],D.BOSS1.arena,
    D.FIELD1.link.gate,...D.FIELD1.entrances.map(e=>e.at),...D.WORLD_REGIONS.basin.links.map(l=>l.at),
    ...Object.values(D.HOMELANDS).flatMap(k=>[k.parentRegion==='basin' && k.parentLink?.parentAt,k.parentLink?.basinAt])].filter(Boolean);
  const level=D.STAGES[stage-1].unlockLv || 1;
  const atk=G.dev.statsFor('knight',level).atk;
  const bottle=G.potHeal('red',{lv:level,up:{conc:0}});
  const tune=stage===2 && D.WORLD_REGIONS.basin.wideHorde.tune || {hp:1,shooterHp:1,eliteHp:1,bite:1}; // 넓은 들판 2안 배수
  check(close(h.bite/tune.bite*16*3.5/.8,bottle),'단계 레벨의 물기 피해');
  const kinds=new Set(h.groups.flatMap(g=>g.members.map(m=>m.kind)));
  check(h.original.every(m=>kinds.has(m.kind) && !w.monsters.includes(m)),'기존 일반 종 전체 교체');
  for(const g of h.groups) {
    check(g.members.every((m,i)=>m.max===Math.round(Math.round(atk*(m.elite?18:i%2&&m.role!=='shooter'?1.15:.78))*(m.elite?tune.eliteHp:m.role==='shooter'?tune.shooterHp:tune.hp)) &&
      (stage===2 || m.kind===g.members[0].kind)),'종·레벨별 체력과 정예');
    check(F.walkable(g.x,g.y) && gates.every(([x,y])=>Math.hypot(x-g.x,y-g.y)>4),'무리 중심 '+g.x+','+g.y);
    for(const m of g.members) check(F.walkable(m.homeX,m.homeY) &&
      gates.every(([x,y])=>Math.hypot(x-m.homeX,y-m.homeY)>4),'안전거리 '+m.id);
    p.x=g.x;p.y=g.y;tick(D.HORDE.farTicks);
    check(g.members.every(m=>w.monsters.includes(m)),'방문 무리 전체 활성화');roster(w);
  }
  if(stage===2) check(h.groups.some(g=>g.asleep) && h.groups.flatMap(g=>g.members).length>200,'먼 무리 수면');
  const g=h.groups.at(-1),m=g.members[0];
  strike(m);check(m.dead,'무리 처치');
  if(stage===2) {[p.x,p.y]=D.FIELD1.spawn;tick(D.HORDE.farTicks);check(g.asleep,"처치한 무리 수면");}
  // Sleeping patrol slots are materialized on demand. Compare both at the save instant.
  for(const g of h.patrols || []) if(g.state==='idle') HordeTrial.placePatrol(h,g,w.t,true);
  const layout=h.groups.map(g=>g.members.map(m=>[m.id,m.kind,m.homeX,m.homeY,m.dead]));
  G.saveGame();check(G.loadGame() && G.S.stage===stage,'저장한 단계 복원');
  const restored=G.S.world;
  check(JSON.stringify(layout)===JSON.stringify(restored.fieldHorde.groups.map(g=>g.members.map(m=>[m.id,m.kind,m.homeX,m.homeY,m.dead]))),'무리 배치·처치 복원');
  roster(restored);
  const packs=restored.fieldHorde;
  for(const mode of ['raid','siege','toggle']) {
    let siege;
    if(mode==='raid') G.toggleRaid();
    else if(mode==='siege') siege=G.startSiege([['goblin',120,96]],{side:'east'});
    else G.dispatch({type:'fieldHordeToggle'});
    check(packs.paused && packs.original.every(m=>restored.monsters.includes(m)) && !restored.monsters.some(m=>m.packId!=null),mode+' 옛 배치');
    if(mode==='raid') G.toggleRaid();
    else if(mode==='siege') G.endSiege('guide',siege,false);
    else G.dispatch({type:'fieldHordeToggle'});
    check(!packs.paused,mode+' 종료');roster(restored);
  }
  for(let weapon=0;weapon<3;weapon++) {
    const actor=enter(stage).localActor;
    for(const kind of ['spear','sword','shield']) actor.gearBag.push(KnightGear.item(actor,kind));
    for(let i=0;i<weapon;i++) check(G.dispatch({type:'fieldSkill',key:'weapon'}),'무기 변경');
    for(let slot=0;slot<3;slot++) check(G.dispatch({type:'fieldSkill',slot}),'무기별 기술 '+slot);
  }
  for(const cls of Object.keys(D.CLASSES).filter(cls=>cls!=='knight')) {
    const other=enter(stage,cls),actor=other.localActor;
    check(!G.dispatch({type:'fieldSkill',slot:0}),'기존 직업 기술 경로 '+cls);
    if(['archer','lancer','mage'].includes(cls)) {
      const near=other.fieldHorde.groups[0];
      actor.x=near.x;actor.y=near.y;other.fieldHorde.refreshGroups?.();actor.target=near.members[0];actor.autoPot=true;
      for(let i=0;i<400 && !actor.kills;i++) tick(1); // 넓은 들판 체력 2배에 맞춰 여유를 늘림
      check(actor.kills>0,'기존 직업 평타로 무리 처치 '+cls);
    }
  }
  enter(stage);
  G.S.p.guide={active:true,step:'parryCaptain'};
  G.saveGame();G.loadGame();
  const scout=G.S.mons.find(m=>m.guideScout);
  check(scout && scout.packId==null && scout.kind==='gobChief','의뢰 대장');
  strike(scout);check(scout.dead && G.S.p.guide.step==='returnDepot','의뢰 대장 처치');
  if(stage===2) {
    G.S.p.cleared[10]=true;Object.assign(G.S.world.bld,{bench:2,shop:2});
    check(G.startBoss() && G.S.boss.m.packId==null,'늪의 왕 슬라임 도전');
    for(let i=0;i<12 && G.S.boss;i++) {
      for(const m of G.S.mons.filter(m=>!m.dead && (m.boss || m.minion))) strike(m);
      tick(1);
    }
    check(!G.S.boss && G.S.p.bossWinCur,'분열체·필드 보스 처치');roster(G.S.world);
  }
  const before=hunt(false,stage),after=hunt(true,stage);
  const perMinute=run=>Object.values(run).map(n=>(n/3).toFixed(2)).join(' / ');
  print(stage+'단계 분당 처치·경험치·골드·전리품·물약·사망',perMinute(before),'→',perMinute(after));
  for(const k of ['xp','gold','loot']) check(Math.abs(after[k]/before[k]-1)<=.15,'3분 보상 '+stage+'/'+k);
}
// Old expanded-field saves have no pack rows. Rebuild them at the saved destination.
{
  localStorage.setItem('redpotion.fieldHorde','0');
  G.newGame('knight',null,{seed:131});G.unlockStage(2,true);
  G.S.p.x=107.5;G.S.p.y=169.5;G.saveGame();
  check(!G.readSave().fieldPacks,'옛 형식 저장');
  localStorage.setItem('redpotion.fieldHorde','1');
  check(G.loadGame() && G.S.stage===2,'넓은 들판 저장 이행');
  const w=G.S.world,h=w.fieldHorde,remote=h.groups[0],local=h.groups.at(-1);
  check(!local.asleep && remote.asleep,'저장한 좌표 주변 활성화');
  const peer={...w.localActor,id:'peer',x:remote.x,y:remote.y};
  G.S.players.set(peer.id,peer);h.refreshGroups();
  check(!local.asleep && !remote.asleep,'두 생존자 주변 활성화');roster(w);
  G.S.players.delete(peer.id);h.refreshGroups();
  check(remote.asleep,'먼 생존자 퇴장');roster(w);
}
// Exercise ordinary progression and escort attacks on the expanded field.
{
  const w=enter(1),p=w.localActor;
  p.raid5=true;
  G.dev.gainXp(D.XP_NEXT.slice(0,4).reduce((sum,x)=>sum+x,0));
  check(G.S.stage===2 && w.fieldHorde.groups.length>6,'레벨 5와 습격 기록으로 자연 해금');
  [p.x,p.y]=D.FIELD1.spawn;p.gold=10000;G.depotOf().red=100;
  while(G.guildOf().level<3) check(G.guildUpgrade(),'길드 승급');
  const ally=hire('archer',15,'hero');
  check(G.guildOrder(0,'escort'),'호위대 출정');
  const h=w.fieldHorde,g=h.groups.find(g=>g.id==='west-squad-4/1');
  for(const key in D.NESTS) G.nestSt(key).peace=3600;
  p.autoPot=true;
  p.x=g.x-2;p.y=g.y;F.alignEscort(G.escortParty());ally.x=g.x;ally.y=g.y;
  for(const m of g.members) if(!m.elite) m.hp=1; // 한 발에 처치되는 졸개로 호위대 막타의 본편 집계를 확인한다.
  let bitten=false;
  for(let i=0;i<400 && !(bitten && p.kills);i++) {
    tick(1);bitten ||= ally.hordeBites?.length>0;
  }
  check(bitten && p.kills && !h.totals.swings,'2단계 호위대 피격·처치');
  const home=g.members[0];
  for(const m of g.members) if(!m.dead) strike(m);
  tick(1);[p.x,p.y]=D.FIELD1.spawn;tick(920);
  check(g.asleep && g.members.every(m=>!m.dead && !h.byId.has(m.id)),'수면 중 화면 밖 재생성');
  p.x=g.x;p.y=g.y;tick(D.HORDE.farTicks);
  check(h.byId.get(home.id)===home && home.hp===home.max,'재생성 뒤 다시 활성');roster(w);
  p.autoPot=false;p.hp=.001;tick(80);check(p.dead,'2단계 사망');
  G.respawn();tick(1);check(!p.dead && !h.paused,'부활 후 배치');roster(w);
  G.dev.moveRegion(1,true,true);check(!w.fieldHorde,'어려움 제외');
  G.dev.moveRegion('steppe',false,true);check(!w.fieldHorde,'대초원 제외');
}
const trials=[[],[]];
for(let i=0;i<5;i++) for(const k of [i%2,1-i%2]) trials[k].push(bench(k+1,true));
const timings=trials.map(rows=>[0,1].map(k=>rows.map(r=>r[k]).sort((a,b)=>a-b)[2]));
print('200마리 400틱 평균·최대 ms (5회 중앙값)',JSON.stringify(timings),'분산 평균',bench(2,false)[0]);
check(timings[1].every((ms,k)=>ms<=1.5*timings[0][k]),'v1.75 방식 대비 1.5배');
print('v178-basinhorde 통과');
