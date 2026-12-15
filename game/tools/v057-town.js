// game/ 안에서 jsc tools/v057-town.js -- .
const root = arguments[0] || '.';
const loadOriginal = load;
const requests = new Map();
globalThis.load = path => {
  if (path.endsWith('/js/art_px.js')) {
    globalThis.Image = class {
      set src(url) {
        requests.set(url, this);
      }
    };
  }
  if (!path.endsWith('/js/game.js')) return loadOriginal(path);
  const marker = '  window.GAME = {';
  (0, eval)(readFile(path).replace(marker, '  window.townTest = { findPath, walkable, wallOpening, wallOpeningTiles, gate:side=>castle().gates[side], townBlockCenter, townStructure, practiceDummy, trainingStations, drawStorehouse, drawTrainingItem, drawTownMapItem, buildTownMapItems, townSpotAtPointer, toScreen, drawWallSeg, drawWallPost, center(x,y) { [camX,camY] = toScreenRaw(x,y); VW=1024; VH=768; }, PIXEL_WALL_ITEMS };\n' + marker));
};
load(root + '/tools/headless-engine.js');
DATA.DEFENSE.noPotionLoot=false;   // v2.34n 물약 약탈은 기본 꺼짐 — 이 검사는 약탈 계산 자체를 본다
const T = DATA.TOWNMAP, F = townTest, origin = DATA.FIELD1.town.x0;
const world = local => local.map(v => v + origin);
const key = 'red-potion-save-v1';
function check(value, message) { if (!value) throw Error(message); }
function fresh() {
  Math.random = rng(57);
  GAME.newGame('knight'); GAME.unlockStage(2, true);
  GAME.S.mons.length = 0;
  for (const k of Object.keys(DATA.NESTS)) GAME.nestSt(k).peace = 3600;
  return GAME.S.p;
}
const tick = (sec, recruit = .05) => {
  for (let i = 0; i < Math.round(sec * 20); i++) GAME.update(.05, recruit);
};
const fronts = { north: [18,0], east: [37,19], south: [19,37], west: [0,18] };
{
  const p = fresh();
  const atSpawn = () => p.x === DATA.FIELD1.spawn[0] && p.y === DATA.FIELD1.spawn[1];
  check(atSpawn() && GAME.wallOf().lv === 1, '새 게임 시작점과 성벽');
  [p.x,p.y] = world([40,19]);
  check(GAME.townReturn(), '성 밖 귀환'); tick(2); check(atSpawn(),'귀환 좌표');
  p.dead=true; GAME.respawn(); check(atSpawn(),'부활 좌표');
}
const finalBlocks = {well:[20,20,3,3],depot:[10,11,6,5],inn:[13,3,3,3],treasury:[4,5,3,3],tower:[21,3,3,3],
  regionalTower:[31,2,4,4],guild:[3,22,3,3],melee1:[4,29,1,1],melee2:[4,32,1,1],
  target1:[8,29,1,1],target2:[8,32,1,1],stall:[29,21,2,2],cart:[21,29,2,2],
  smithy:[33,12,3,3],shop:[28,14,3,3],bench:[13,29,3,3]};
for (const [name,box] of Object.entries(finalBlocks)) check(String(T.blocks[name])===String(box),'2차 블록 '+name);
function distances(start, width) {
  const clear = (x,y) => {
    for (let dy=0; dy<width; dy++) for (let dx=0; dx<width; dx++)
      if (x+dx<0 || x+dx>=38 || y+dy<0 || y+dy>=38 || !F.walkable(...world([x+dx+.5,y+dy+.5]))) return false;
    return true;
  };
  const queue = [start], steps = new Map([[start.join(),0]]);
  for (const [x,y] of queue) for (const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]) {
    const point = [x+dx,y+dy], k = point.join();
    if (steps.has(k) || !clear(...point)) continue;
    steps.set(k, steps.get([x,y].join())+1); queue.push(point);
  }
  return steps;
}
for (const [side, start] of Object.entries(fronts)) {
  const steps = distances(start,1);
  const lengths = [];
  for (const spot of [...GAME.townSpots(), {id:'spawn',x:DATA.FIELD1.spawn[0],y:DATA.FIELD1.spawn[1]}]) {
    const tile = [Math.floor(spot.x), Math.floor(spot.y)], at = tile.map(v=>v-origin).join();
    const path = F.findPath(...world(start.map(v=>v+.5)),spot.x,spot.y);
    check(steps.has(at) && path.at(-1)?.every((v,i)=>Math.floor(v)===tile[i]), side+'/'+spot.id+' 길찾기');
    const p = GAME.S.p;
    [p.x,p.y] = world(start.map(v=>v+.5));
    p.path = null; p.moveTo = spot;
    for (let i=0; i<800 && p.moveTo && Math.hypot(p.x-spot.x,p.y-spot.y)>.12; i++) GAME.update(.05);
    check(Math.hypot(p.x-spot.x,p.y-spot.y)<.13,side+'/'+spot.id+' 실제 보행');
    if (['depot','treasury','guild'].includes(spot.id)) lengths.push(spot.id+'='+steps.get(at));
  }
  print(side+' '+lengths.join(' '));
}
const wide = distances([18,18],2);
for (const {id,at} of T.spots) {
  const [x,y] = at.map(Math.floor);
  check([0,1].some(dx=>[0,1].some(dy=>wide.has([x-dx,y-dy].join()))), id+' 입구까지 2×2 보행');
}
for (const [x,y] of [[18,0],[36,18],[18,36],[0,18],[12,18],[24,18],[18,12],[18,24]])
  check(wide.has([x,y].join()), '큰길·분수 둘레 2칸');
for (let y=0;y<38;y++) for (let x=0;x<38;x++) {
  const blocked=Object.values(T.blocks).some(([u,v,w,h])=>x>=u&&x<u+w&&y>=v&&y<v+h);
  const tile=GAME.tiles[origin+y][origin+x];
  if (blocked) check(tile==='tbld','건물 충돌 '+[x,y]);
  else if ([18,19].includes(x)||[18,19].includes(y)) check(tile==='troad','십자 큰길');
  else if (x>12&&x<25&&y>12&&y<25) check(tile==='tsanctum','성역 광장');
}
check(T.spots.length===15 && DATA.WALL_POSTS.length===8 && F.PIXEL_WALL_ITEMS.filter(it=>it.kind==='wallPost').length===8 && GAME.defsOf().length===16,'시설·발판');
for (const [i,min] of [0,1,100,220,440,850].entries()) {
  check(GAME.vaultStep({gold:min})===i && (!i||GAME.vaultStep({gold:min-1})===i-1),'금고 '+min);
}
for (const [i,min] of [0,1,60,180,360,600,2000,6000,20000,60000].entries()) {
  const step=n=>GAME.depotStep({depot:{red:n,orange:0}});
  check(step(min)===i && (!i||step(min-1)===i-1),'물약 '+min);
}
for (const [red,orange,name] of [[100,50,'depot_3'],[50,50,'depot_2'],[0,90,'depot_orange_3']])
  check(GAME.depotSprite({depot:{red,orange}})===name,'병 수 '+name);
function member(id,cls='knight') {
  return {id,cls,kind:'adventurer',grade:'normal',traits:['steady'],name:'대원'+id,lv:1,xp:0,max:85,hp:85,respawn:0,respawnDelay:60,pots:{red:1,orange:1}};
}
{
  const p=fresh(), g=GAME.guildOf();
  p.lv=9; p.gold=1200; g.level=2;
  g.roster.push(member(101),member(102,'archer'),member(103));
  g.parties[0].ids=[101];
  check(GAME.trainingCap()===6 && GAME.trainingMembers().length===2,'길드 상한과 2석');
  check(F.trainingStations().every(s=>F.walkable(s.x,s.y)),'대원 발 위치');
  tick(12); GAME.saveGame();
  const save=GAME.readSave(); save.at-=3600000;
  localStorage.setItem(key,JSON.stringify(save)); GAME.loadGame();
  const roster=GAME.guildOf().roster;
  check(Math.abs(roster[0].trainingSecs-12)<1e-6 && roster[0].xp===0,'미완료 시간·오프라인');
  document.hidden=true; tick(1,600); document.hidden=false;
  GAME.S.townScreen=true; tick(1); GAME.S.townScreen=false;
  tick(17.95); check(roster.every(a=>a.xp===0),'30초 이전·숨김·정지·모집 시간');
  tick(.05); check(roster.map(a=>a.xp).join()==='10,10,0' && GAME.trainingMembers()[0].id===103,'30초 두 명 XP·교대');
  check(GAME.guildOrder(0,'gate','east') && !GAME.trainingMembers().includes(roster[0]),'수비 중 즉시 제외');
  GAME.guildRecall(0);
  check(GAME.guildOrder(0,'nest','cave') && !GAME.trainingMembers().includes(roster[0]),'파견 제외');
  GAME.saveGame(); GAME.loadGame();
  check(GAME.guildDispatchAt('cave') && !GAME.trainingMembers().some(a=>a.id===101),'재접속 임무');
  const a=GAME.guildOf().roster[1], b=GAME.guildOf().roster[2];
  b.respawn=4; b.hp=0;
  check(!GAME.trainingMembers().includes(b),'회복 중 제외');
  a.lv=5; a.xp=DATA.XP_NEXT[4]-1; a.trainingSecs=29.95;
  tick(.05); check(a.lv===6 && a.xp===0 && !GAME.trainingMembers().includes(a),'상한 초과 XP 폐기');
  for (const [lv,level,cap] of [[4,1,1],[18,1,5],[18,2,8],[18,3,11]]) {
    GAME.S.p.lv=lv; GAME.guildOf().level=level; check(GAME.trainingCap()===cap,'상한 '+cap);
  }
  b.respawn=0; b.hp=b.max;
  F.townStructure('guild').state.hp=0;
  tick(1); check(!GAME.trainingMembers().length && !b.xp,'길드 파괴 중단');
  F.townStructure('guild').state.hp=255;
  const pos=world([5.5,29.5]); [GAME.S.p.x,GAME.S.p.y]=pos;
  const hero=GAME.S.p;
  const rewards=()=>JSON.stringify([hero.gold,hero.xp,hero.kills,hero.potsUsed,GAME.S.hero.heat,GAME.drops.length,hero.inv]);
  const before=rewards(); GAME.attackNearest(); tick(1);
  check(GAME.S.dummyHits?.melee1>=0 && before===rewards(),'개인 타격 무보상');
  const sg=GAME.startSiege([['ogre',...world([14.5,15.5])]],{side:'west'});
  sg.mons[0].intruder=true;
  const secs=b.trainingSecs; tick(.05);
  check(!GAME.trainingMembers().length && secs===b.trainingSecs && !hero.moveTo?.practice,'침입 시 훈련·연습 중단');
}
{
  const p=fresh(); p.gold=312; p.wallDebt=17; p.depot={red:74,orange:21};
  GAME.defsOf()[7]={t:'herb',lv:2,on:true};
  Object.assign(F.townStructure('depot').state,{hp:0,repair:13});
  GAME.guildOf().roster.push(Object.assign(member(1),{x:86.5,y:90.5}),Object.assign(member(2),{hp:0,respawn:9}));
  GAME.guildOf().loot.gold=31;
  GAME.wallOf().wallBreach='west'; GAME.wallOf().hp=0;
  GAME.saveGame(); const old=GAME.readSave();
  old.v=9; old.townLayoutV=2; old.pos=[91.5,86.5]; old.drops=[{x:old.pos[0],y:old.pos[1],kind:'gold',n:7,t:1}];
  old.walls[1].chests=[{x:old.pos[0],y:old.pos[1],gold:91}];
  const gap=F.wallOpening('west');
  old.sieges=[{side:'west',invaded:true,townFocus:'depot',townHit:.7,mons:[
    {kind:'ogre',hp:51,x:83.4,y:gap.y-(DATA.FIELD1.center-96),intruder:true,withdrawIn:11},
    {kind:'goblin',hp:7,x:old.pos[0],y:old.pos[1],intruder:true,fleeLeft:2,siegePath:[old.pos]}]}];
  localStorage.setItem(key,JSON.stringify(old));
  let writes=0; const write=localStorage.setItem;
  localStorage.setItem=function(...args){writes++;write.apply(this,args);};
  check(GAME.loadGame() && writes===1,'v9 이행 최종 한 번 저장');

  const expected=GAME.readSave(), hero=GAME.S.p;
  check(expected.v===16 && expected.townLayoutV===5 && expected.mapV===3,'버전');
  check([hero.x,hero.y].join()===DATA.FIELD1.spawn.join() && F.walkable(hero.x,hero.y),'옛 분지 저장은 새 광장에서 시작');
  for (const obj of [...GAME.guildOf().roster,...GAME.drops,...GAME.S.sieges[0].mons])
    check(F.walkable(obj.x,obj.y),'대원·물건·열린 틈·철수 병력 보정');
  const m=GAME.S.sieges[0].mons[0]; check(m.x===origin+6.4 && m.y===gap.y && m.hp===51 && (m.sanctumIntruder ? m.withdrawAt===11 : m.outerLimitAt===11 && m.withdrawAt==null),'열린 틈 위치·시계');
  check(GAME.S.sieges[0].townFocus==='depot' && GAME.S.sieges[0].townHitAt===.7,'집중 공격 상태');
  check(GAME.loadGame() && GAME.S.p.gold===312 && GAME.S.p.wallDebt===17 && GAME.guildOf().loot.gold===31 &&
    GAME.depotOf().red===74 && GAME.depotOf().orange===21 && GAME.drops.length===1 && GAME.drops[0].n===7 &&
    GAME.defsOf()[7].lv===2 && F.townStructure('depot').state.repair===13 && !F.townStructure('depot').state.hp,'반복 이행 상태 보존');
  const chest=GAME.wallOf().chests[0];
  check(writes===1 && chest.gold===91 && F.walkable(chest.x,chest.y),'반복 로드 추가 기록 없음·수성 상자 보존');
  localStorage.setItem=write;
  const region2={...old,region:2,pos:'town',sieges:[],drops:[]};
  localStorage.setItem(key,JSON.stringify(region2));
  check(GAME.loadGame() && GAME.S.townScreen && GAME.readSave().pos==='town','지역 2 포탈 유지');
}
{
  const p=fresh(); p.lv=9; p.bossWin1=true; p.seen2=true;
  GAME.drops.push({x:86.5,y:90.5,kind:'gold',n:3,t:0});
  check(GAME.enterCave('cave'),'던전 입장');
  GAME.saveGame(); const old=GAME.readSave(); old.v=9; delete old.townLayoutV;
  localStorage.setItem(key,JSON.stringify(old));
  check(GAME.loadGame() && GAME.S.cave?.key==='cave' && GAME.readSave().activeDungeon==='cave','v9 던전 이행');
  GAME.exitCave(); check(GAME.drops.length===1 && F.walkable(GAME.drops[0].x,GAME.drops[0].y),'던전 밖 물건');
  const parked=GAME.readSave(); parked.region=2; parked.pos='town'; parked.v=9; delete parked.townLayoutV;
  parked.parkedSieges={1:[{side:'north',invaded:true,townFocus:'treasury',townHit:.9,
    mons:[{kind:'goblin',x:92.5,y:86.5,hp:7,intruder:true,withdrawIn:12,siegePath:[[92.5,86.5]]}]}]};
  localStorage.setItem(key,JSON.stringify(parked)); GAME.loadGame();
  check(GAME.travel(1,false),'보관 전선으로 지역 복귀');
  const front=GAME.S.sieges[0], m=front?.mons[0];
  check(m && F.walkable(m.x,m.y) && !m.siegePath.length && (m.sanctumIntruder ? m.withdrawAt===12 : m.outerLimitAt===12 && m.withdrawAt==null) && front.townHitAt===.9,'보관 전선 보정');
}
for (const side of Object.keys(fronts)) for (const target of ['depot','treasury','guild']) {
  const p=fresh(); p.lv=5; p.depot={red:80,orange:0};
  [p.x,p.y]=world([1.5,1.5]);
  for (const job of GAME.repairJobs()) if (['depot','treasury','guild','shop','smithy','bench','tower','regionalTower','stall'].includes(job.key) && job.key!==target) job.state.hp=0;
  const g=F.gate(side), {x,y}=g;
  GAME.wallOf().gates[side].hp=0;
  const sg=GAME.startSiege([['ogre',x+g.dx*.65,y+g.dy*.65]],{side});
  const m=sg.mons[0]; m.hp=m.max=7000;
  const b=F.townStructure(target);
  if(target==='depot') {GAME.wallOf().innerGates[side].hp=0; GAME.S.world.well.stunUntil=GAME.S.t+60;}
  else {m.roamer=true;m.kind='goblin';}

  for (let i=0; i<1600 && b.state.hp===b.max; i++) GAME.update(.05);
  check(target==='treasury' ? m.outerIntruder && b.state.hp===b.max : (target==='depot'?m.sanctumIntruder:m.outerIntruder) && b.state.hp<b.max, side+'/'+target+' 실제 침입·유효타 '+[m.x,m.y]);
  check(GAME.S.p.gold===30 && GAME.depotOf().red===(target==='depot'?78:80),'창고별 약탈');
}
for (const side of Object.keys(fronts)) for (const start of [F.wallOpening(side),F.gate(side)]) {
  const p=fresh(); [p.x,p.y]=world([1.5,1.5]);
  const w=GAME.wallOf();
  w.hp=0; w.wallBreach=side; w.innerGates[side].hp=0;
  const sg=GAME.startSiege([['ogre',start.x+start.dx*2,start.y+start.dy*2]],{side});
  const m=sg.mons[0]; m.hp=m.max=7000;
  let crossed=false;
  for (let i=0;i<1000&&!sg.townFocus;i++) {
    GAME.update(.05);
    const x=Math.floor(m.x), y=Math.floor(m.y), rect=DATA.FIELD1.town;
    if ((x===rect.x0 || x===rect.x1) && y>=rect.y0 && y<=rect.y1 ||
        (y===rect.y0 || y===rect.y1) && x>=rect.x0 && x<=rect.x1) {
      check(F.wallOpeningTiles(side,x,y),side+' 파손구 외 성벽·성문 통과 '+[x,y]); crossed=true;
    }
  }
  check(crossed && w.gates[side].hp>0,side+' 성문 보존 및 파손구 통과');
  check(m.intruder && sg.townFocus,side+' 옆 성벽 파손구 실제 진입');
}
{
  fresh();
  GAME.draw(); // 새 그림이 하나도 로드되지 않은 첫 프레임
  const files=['wall_ne','wall_nw','gate_east','gate_west','gate_north','gate_south','corner_turret','artillery_platform'];
  for (const [lv,folder] of ['lv1_stake','lv2_log','','lv4_fort','lv5_iron'].entries()) {
    for (const name of files) for (const suffix of /^(gate|wall)_/.test(name)?['','_damage1','_damage2','_damage3']:['']) {
      const base='castle/'+name+suffix, expected=folder?'castle/'+folder+'/'+name+suffix:base;
      check(PIXEL_ENV.castleKey(lv+1,name+suffix)===base,'기본 성벽 대체');
      if (folder) {
        const img=requests.get('art/px/'+expected+'.png'); check(img,'단계별 경로 '+expected);
        img.onload(); check(PIXEL_ENV.castleKey(lv+1,name+suffix)===expected,'요청한 재질 선택');
      }
    }
  }
  const items=F.buildTownMapItems(), p=GAME.S.p;
  let calls=[]; const prev=context.drawImage; context.drawImage=(...args)=>calls.push(args);
  function imageReady(name,w,h) {
    PIXEL_ENV.has('town/'+name); const img=requests.get('art/px/town/'+name+'.png');
    img.naturalWidth=w; img.naturalHeight=h; img.onload(); return img;
  }
  const depot=imageReady('depot_orange_3',384,320), vault=imageReady('vault_3',304,256), sparkle=imageReady('vault_sparkle',64,16);
  p.depot={red:0,orange:90}; p.gold=220;
  for (const kind of ['treasury','depot']) {
    const it=items.find(it=>it.kind===kind);
    F.center(it.x,it.y);
    const [x,y]=F.toScreen(it.x,it.y);
    F.drawStorehouse(it,.4,p,1);
    check(F.townSpotAtPointer(x,y-67)?.id===kind,kind+' 지붕 클릭');
  }
  check(calls.some(c=>c[0]===depot&&c[1]===-180&&c[2]===-236) &&
    calls.some(c=>c[0]===vault&&c[1]===-140&&c[2]===-184) &&
    calls.some(c=>c[0]===sparkle&&c[3]===16&&c[4]===16),'두 창고 기준점·반짝임 프레임');
  const guild=GAME.guildOf(); guild.roster.push(member(401,'knight'),member(402,'archer')); p.lv=8;
  for (const st of F.trainingStations()) {
    const target=F.townBlockCenter(st.key), dx=target.x-st.x, dy=target.y-st.y;
    const cls=st.a.cls, attack=requests.get('art/px/dir/'+cls+'_atkA.png');
    attack.naturalWidth=512; attack.naturalHeight=320;
    GAME.S.t=1.5-(st.a.id*.37)%1.5+.25;
    F.center(st.x,st.y); calls=[];
    F.drawTrainingItem({kind:'trainee',...st},1);
    check(calls.some(c=>c[0]===attack && c[1]===256) && Number.isInteger(DIR8.sector(2*(dx-dy),dx+dy)),'직업별 공격 프레임 '+cls);
  }
  const well=items.find(it=>it.kind==='well');
  check(well && items.filter(it=>it.kind==='pumper').length===1,'우물과 펌프꾼');
  F.center(well.x,well.y);
  const [wx,wy]=F.toScreen(well.x,well.y);
  check(F.townSpotAtPointer(wx,wy-30)?.opens==='depot','우물 클릭');
  const wellArt=imageReady('well_lv1',80,104);
  calls=[]; F.drawTownMapItem(well,.4,p,1);
  check(calls.some(c=>c[0]===wellArt),'우물 그림 교체');
  const depotItem=items.find(i=>i.kind==='depot');
  const low=imageReady('depot_5',384,320);
  p.depot={red:60000,orange:0};
  F.center(depotItem.x,depotItem.y); calls=[];
  F.drawStorehouse(depotItem,.4,p,1);
  check(calls.some(c=>c[0]===low),'최종 단계 그림 대기 중 5단계 대체');
  const clock=Date.now, failed=requests.get('art/px/town/depot_9.png');
  failed.onerror(); Date.now=()=>clock()+31000;
  F.drawStorehouse(depotItem,.4,p,1); Date.now=clock;
  const added=[...requests].find(([url])=>url.startsWith('art/px/town/depot_9.png?v='))?.[1];
  check(added,'나중에 추가된 창고 그림 재요청');
  added.naturalWidth=384; added.naturalHeight=320; added.onload(); calls=[];
  F.drawStorehouse(depotItem,.4,p,1); check(calls.some(c=>c[0]===added),'새 창고 그림 교체');
  F.center(depotItem.x,depotItem.y);
  for (const [hp,name] of [[100,'depot_damaged'],[0,'depot_ruined']]) {
    const img=imageReady(name,384,320); F.townStructure('depot').state.hp=hp; calls=[];
    F.drawTownMapItem(depotItem,.2,p,.45);
    check(calls.some(c=>c[0]===img && c[1]===-180 && c[2]===-236),name+' 교체·기준점');
  }
  context.drawImage=prev;
}
{
  const p=fresh(), spot=GAME.townSpots().find(s=>s.id==='treasury');
  p.x=spot.x; p.y=spot.y; p.gold=123; p.wallDebt=17; GAME.guildOf().loot.fang=3;
  loadOriginal(root+'/js/ui.js');
  document.getElementById('ledger-close').focus=noop;
  check(GAME.interact(), '돈창고 입구 E');
  const value=id=>document.getElementById(id).textContent;
  check(value('ledger-gold')==='123 G' && value('ledger-debt')==='17 G' && value('ledger-loot')==='송곳니 3' &&
    p.gold===123 && p.wallDebt===17 && GAME.guildOf().loot.fang===3,'읽기 전용 장부');
}
print('v0.57 마을·8석·외형·훈련·저장 이행·네 문과 파손구 침입 검증 통과');
