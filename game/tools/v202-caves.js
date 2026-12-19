globalThis.RP_OLD_DUNGEONS=true;   // v2.53a 40부 전 작은 판(3층·옛 모양)을 그대로 검사한다 — 새 판은 v252a~v253a
// jsc tools/v202-caves.js -- .
const root=arguments[0]||'.',dt=.05;
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
(function(){
let w=enter(2),p=w.localActor;
function inside(key,forceShape){
  check(G.dispatch({type:'caveEnter',dungeon:key,forceShape,shuffle:true,seed:202}),'입장 '+key);
  return w.horde.cave;
}
function reachable(m,goal,size=1,open=(x,y)=>m.tiles[y]?.[x]==='tfloor'){
  const walk=(x,y)=>{for(let j=0;j<size;j++)for(let i=0;i<size;i++)if(!open(x+i,y+j))return false;return true;};
  const [x,y]=m.entry.map(Math.floor),q=[[x,y]],seen=new Set();
  while(q.length){
    const [a,b]=q.pop(),k=b*m.width+a;
    if(seen.has(k) || !walk(a,b))continue;
    seen.add(k);if(Math.floor(goal[0])===a && Math.floor(goal[1])===b)return true;
    q.push([a+1,b],[a-1,b],[a,b-1],[a,b+1]);
  }
  return false;
}
const shapes={cave:['maze','strip','maze'],mine:['strip','plaza','plaza'],crypt:['maze','plaza','maze'],den:['nest','nest','plaza']};
for(const [key,expected] of Object.entries(shapes)){
  const c=inside(key);
  for(let floor=1;floor<=3;floor++){
    HordeCave.resetFloor(w,floor);
    const m=c.map;
    check(m.shape===expected[floor-1] && m.width+m.height<=96,'층 틀 '+key+floor);
    check(reachable(m,m.stairs,m.freeRoam?2:1),'보행 '+key+floor);
    if(m.freeRoam && floor===3)check(!reachable(m,m.stairs,1,(x,y)=>CaveRooms.open(c,x+.5,y+.5)),'보스문 봉인 '+key);
  }
}
for(const shape of ['maze','plaza','nest','strip']){
  const c=inside('den',shape);
  for(let floor=1;floor<=3;floor++){
    HordeCave.resetFloor(w,floor);check(c.map.shape===shape && reachable(c.map,c.map.stairs),'강제 '+shape+floor);
  }
}
for(const floor of [1,2,3]){
  for(let seed=0;seed<36;seed++){
    const m=CaveGround.layout({dungeon:'crypt',floor,seed},'maze');
    check(reachable(m,m.stairs,2) && m.requiredHalls.length===2 && m.treasure,'미로 두 칸 폭 '+floor+'/'+seed);
  }
}
const api={refill:()=>true};
function tick(seconds=.05){G.S.t+=seconds;HordeCave.tick(w,p,seconds,api);check(w.horde.active<=w.horde.cave.map.cap,'활성 상한');}
function to(at){Object.assign(p,{x:at.x,y:at.y});}
function kill(m){HordeTrial.hit(p,w,m,m.max*10,false,{},null,true);}
function clear(){for(const m of w.monsters.slice())if(!m.dead)kill(m);}
let c=inside('cave');
const floorPop=w.cavePops.cave.pop,hq=w.strongholds['east-camp-4'],pop=hq.pop;
to(c.map.trigger);tick();check(c.warnings.length===2,'벽감 예고');tick(.56);
check(w.monsters.filter(m=>!m.groupTag).length===16,'양쪽 매복');
kill(w.monsters[0]);check(close(w.cavePops.cave.pop,floorPop-.6) && close(hq.pop,pop-.4),'굴과 본거지 처치');
clear();const chest=c.objects.find(o=>o.kind==='mazeChest'),red=p.inv.red;
to(chest);CaveRooms.strike(w,p);CaveRooms.strike(w,p);tick();check(!chest.hp && p.inv.red===red+12 && w.monsters.some(m=>m.groupTag==='guard'),'보물과 호위');
for(const hall of c.map.requiredHalls){to(hall);for(let i=0;i<6;i++){clear();tick();}}
check(c.phase==='clear' && !c.lockedTiles.size,'홀 두 곳 완료');
c=inside('mine');HordeCave.resetFloor(w,2);to(c.map.center);tick();
check(w.horde.active===36,'광장 선발');
for(const at of c.map.pillars)for(let j=0;j<2;j++)for(let i=0;i<2;i++)check(!w.horde.shotTile(Math.floor(at.x)+i,Math.floor(at.y)+j),'기둥 엄폐');
for(let i=0;i<20 && c.phase!=='clear';i++){clear();tick(2);tick(.61);}
check(c.kills===126 && c.phase==='clear','광장 충원 총수');
c=inside('den');tick();const nests=c.objects.filter(o=>o.kind==='broodNest');check(nests.length===3 && w.horde.active===50,'세 둥지');
to(nests[0]);clear();for(let i=0;i<3;i++){tick(4.5);if(i<2)clear();}
const endless=w.monsters.filter(m=>!m.dead && m.endlessSpawn),purse=JSON.stringify(c.shares),before=c.kills;
const brew=JSON.stringify(p.cauldron),personal=p.kills,xp=p.xp;
check(endless.length>=4,'3회째 사출');for(const m of endless)kill(m);
check(c.kills===before && p.kills===personal && p.xp===xp && JSON.stringify(p.cauldron)===brew && JSON.stringify(c.shares)===purse,'무보상');
for(const n of nests){to(n);while(n.hp)CaveRooms.strike(w,p);}
clear();tick();check(c.phase==='clear','둥지 파괴와 잔당');to(c.map.exit);tick();
check(c.phase==='rest' && G.dispatch({type:'caveNext'}) && c.objects.length===4,'쉼터와 네 둥지');
HordeCave.resetFloor(w,3);to(c.map.center);tick();
for(let i=0;i<20 && c.phase!=='clear';i++){clear();tick(2);tick(.61);}
to(c.map.exit);tick();const boss=w.horde.byId.get(c.bossId);
check(boss.dungeonBoss.name==='굶주린 늑대 어미' && w.monsters.every(m=>['boar','bigbear','wolf','wilddog','slime','quillboar','silverWolf','venomSlime'].includes(m.kind)),'늑대 보스');
const southHQ=w.strongholds['south-camp-4'],southBefore=southHQ.pop;
kill(boss);check(close(southHQ.pop,southBefore/2) && w.cavePops.den.pop===0 && w.cavePops.den.peaceUntil===w.t+600,'보스 평화');
w=enter(2);p=w.localActor;
for(const k in D.NESTS)G.nestSt(k).peace=3600;
const north=w.cavePops.crypt,northHQ=w.strongholds['north-camp-4'];
north.pop=80;const oldHQ=northHQ.pop;G.update(dt);
check(close(northHQ.pop-oldHQ,D.STRONGHOLD_FRONT.tiers.hq.regenPerSec*dt*1.35),'본거지 35% 가속');
north.pop=30;
const row=w.cavePops.mine,initial=row.pop;G.update(dt);check(close(row.pop-initial,.18*dt),'자연 증가');
inside('mine');const outdoor=row.pop;G.update(dt);check(close(row.pop-outdoor,.18*.25*dt),'굴 감속');
row.pop=100;G.update(dt);check(row.queued,'복귀 대기');
G.dispatch({type:'caveShape',shape:'plaza'});G.dispatch({type:'caveComplete'});to(w.horde.cave.map.exit);tick();G.dispatch({type:'caveReturn'});
G.update(dt);check(!row.queued && row.retryAt>=w.t+14.99,'복귀 15초');
for(let i=0;i<301;i++)G.update(dt);
check(w.strongholds['west-camp-4'].queuedInvasion?.kind==='cave','경보 시작');
for(let i=0;i<241;i++)G.update(dt);
const sg=w.sieges.find(s=>s.invasion?.caveKey==='mine');
check(sg && sg.mons.length===56 && w.sieges.filter(s=>s.side==='west').length===1,'광산 분출');
check(sg.invasion.path[0].join()===D.FIELD1.entrances.find(e=>e.key==='mine').at.join(),'입구 좌표');
check(w.fieldHorde.active+w.fieldHorde.siegeCount<=180 && row.pop===30 && row.cooldownUntil>w.t,'예산과 유예');
check(G.saveGame() && G.loadGame(),'저장 복원');w=G.S.world;
check(w.cavePops.mine.pop===30 && w.cavePops.mine.cooldownUntil>w.t+179,'인구 복원');
p=w.localActor;
const march=w.sieges.find(s=>s.invasion?.caveKey==='mine'),gate=G.wallOf().gates.west,arrivals=gate.arrivals||0;
F.guildStrike({id:'probe',x:march.mons[0].x,y:march.mons[0].y,traits:['bold','steady']},march.mons[0],1e6,false);G.update(dt);check(march.invasion.cut===1,'분출 요격');
Object.assign(w.cavePops.mine,{pop:100,cooldownUntil:0});G.update(dt);
check(w.cavePops.mine.retryAt>=w.t+29.99 && !w.strongholds['west-camp-4'].queuedInvasion,'같은 문 30초 대기');
for(let i=0;i<Math.ceil(D.FIELD1.size*2/(march.invasion.speed*dt)) && march.mons.some(m=>!m.dead && !m.arrived);i++){p.hp=p.maxhp;G.update(dt);}
check(gate.arrivals-arrivals===55,'광산에서 서문까지 생존 55기 '+(gate.arrivals-arrivals));
G.dispatch({type:'stronghold',op:'clear',id:'west-camp-4'});
for(const key of ['cave','den','crypt']){
  const entry=D.FIELD1.entrances.find(e=>e.key===key);
  [p.x,p.y]=entry.approach;
  check(G.dispatch({type:'caveOverflow'}),'분출 시험 단추 '+key);
  const sg=w.sieges.find(s=>s.invasion?.caveKey===key);
  check(sg?.mons.length===D.CAVE_POP.overflow.sendCount[key] && sg.mons.every(m=>m.x===entry.at[0] && m.y===entry.at[1]),'문 앞 출발 '+key);
  const side=D.NESTS[key].side,gate=G.wallOf().gates[side],previous=gate.arrivals||0;
  [p.x,p.y]=D.FIELD1.spawn;
  const odd=sg.mons.filter(m=>m.special==='sapper' || m.special==='catapult' || m.decoy).length;   // v2.34e 땅굴꾼·투석기·미끼는 문 앞에 서지 않는다
  for(let i=0;i<4000 && sg.mons.some(m=>!m.dead && !m.arrived && !m.special && !m.decoy && !m.climb);i++){p.hp=p.maxhp;G.update(dt);}
  check(gate.arrivals-previous>=D.CAVE_POP.overflow.sendCount[key]-odd,'성문 도착 '+key+' '+(gate.arrivals-previous)+' (예외 '+odd+')');
  G.dispatch({type:'stronghold',op:'clear',id:D.CAVE_POP.linkedStronghold[key]});
}
const ground=readFile(root+'/js/horde_cave.js').split('window.CaveGround=')[1];
const engine=readFile(root+'/js/game.js'),population=engine.slice(engine.indexOf('  function caveRelief('),engine.indexOf('  function invasionState('));
check(!/\bS\.p\b|(?:Date|performance)\.now|Math\.random|#(?:ff0000|d83338)/i.test(ground+population),'새 판정 코드');
print('PASS v2.02 · 12층과 강제 틀 · 전투·보상·계단·보스 · 인구·경보·행군·저장');
})();
