// jsc tools/v200-strongholds.js -- .
const root=arguments[0]||'.',dt=.05;
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
let w=enter(2),h=w.fieldHorde,p=w.localActor;
check(Object.keys(w.strongholds).length===24,'24거점');
check(h.patrols.length===12,'순찰 12개조');
const all=h.groups.flatMap(g=>g.members);
check(all.filter(m=>m.elite).length===32,'거점과 사이 땅·순찰 정예 32');
const road=h.groups.filter(g=>g.type==='roadAnimal');
check(road.length===D.WORLD_REGIONS.basin.wideHorde.sectors.reduce((n,s)=>n+s.animals.length,0) && road.every(g=>g.members.length===4),'길 동물');
for(const g of h.groups)for(const m of g.members){
  check(F.walkable(m.homeX,m.homeY),'보행 '+m.id);
  if(g.type==='camp' || g.wave)check(h.roadDistance(m.homeX,m.homeY)>=6,'거점 도로 '+m.id);
  if(g.type==='roadAnimal')check(h.roadDistance(m.homeX,m.homeY)<=2.8 && !m.elite,'길가 '+m.id);
  if(g.id.startsWith('south') && !g.id.includes('-wild-'))check(!['goblin','rockGob'].includes(m.kind),'남쪽 종족');
}
print('배치 확인 '+all.length);
const api={safe:()=>false,escorts:()=>[],outside:(x,y,w)=>w.players.every(a=>a.dead||Math.hypot(a.x-x,a.y-y)>16)};
function step(n){for(let i=0;i<n;i++){G.S.t+=dt;HordeTrial.fieldTick(w,h,dt,api);}}
function visit(id){check(G.dispatch({type:'stronghold',op:'visit',id}),'거점 이동');}
const id='east-camp-3';visit(id);
let c=w.strongholds[id];
let guard=h.byId.get(c.sentryId);
Object.assign(p,{x:guard.x+c.fx*5,y:guard.y+c.fy*5,autoSwing:false,fieldAutoSkills:false});
step(1);check(guard.warnUntil>w.t,'나팔 예고');
guard.stunUntil=w.t+.1;step(1);check(!c.alarmed && !guard.warnUntil,'기절 취소');
step(28);check(c.alarmed && c.deployed===1,'나팔 발동과 예비대 '+h.active);
Object.assign(p,{x:c.x,y:c.y});step(95);check(c.groups.every(g=>g.state==='chase'),'상시 분대 합류');
for(const key of ['lookout','cave'])G.nestSt(key).pressure=80;
const leader=c.groups.flatMap(g=>g.members).find(m=>m.elite);
strike(leader);check(c.groups.some(g=>g.members.some(m=>m.frenzy)),'광란');
for(const g of c.groups)for(const m of g.members)if(!m.dead)strike(m);
check(c.chest && close(c.fallUntil-w.t,600) && G.nestSt('lookout').pressure===45,'실제 함락과 보상');
step(2);
G.S.t+=50;const remain=c.fallUntil-w.t;
const patrol=h.patrols[1],phase=HordeTrial.patrolPhase(patrol,w.t);
check(G.saveGame() && G.loadGame(),'저장 불러오기');
w=G.S.world;h=w.fieldHorde;p=w.localActor;c=w.strongholds[id];
check(close(c.fallUntil-w.t,remain) && close(HordeTrial.patrolPhase(h.patrols[1],w.t),phase),'남은 시간·순찰 위상');
G.S.t+=remain+1;Object.assign(p,{x:c.x,y:c.y});step(1);
check(c.fallUntil!=null && c.groups.every(g=>g.members.every(m=>m.dead)),'기한 뒤 화면 안 대기');
const peer={...p,id:'observer',dead:false};G.S.players.set(peer.id,peer);
Object.assign(p,{x:D.FIELD1.spawn[0],y:D.FIELD1.spawn[1]});step(1);check(c.fallUntil!=null,'두 번째 생존자의 화면');
peer.dead=true;step(2);G.S.players.delete(peer.id);
check(c.fallUntil==null && c.groups.every(g=>g.members.every(m=>!m.dead)),'화면 밖 재건');
// v2.16 분지 512칸: 혼잡 여부가 장소마다 달라져, 예비대가 나갈 때마다 그 순간의 활동 수가 규칙(160 미만·180 이하)을 지켰는지 본다.
visit('east-camp-4');
{
  const c4=w.strongholds['east-camp-4'],seen=[],refresh=h.refreshGroups;let last=c4.deployed;
  h.refreshGroups=force=>{if(c4.deployed>last){seen.push(h.active+(h.siegeCount||0));last=c4.deployed;}return refresh(force);};
  G.dispatch({type:'stronghold',op:'alarm',id:'east-camp-4'});step(90);h.refreshGroups=refresh;
  check(c4.deployed>=1 && seen.slice(1).every(a=>a<160),'혼잡 중 보류 규칙 '+c4.deployed+' '+seen);
}
for(const m of h.members.filter(m=>m.strongholdId==='east-camp-4' && !m.elite && !m.dead).slice(0,Math.max(16,h.active+h.siegeCount+25-180)))strike(m);
step(2);
check(w.strongholds['east-camp-4'].deployed===2 && h.active<=180,'본거지 2물결 '+h.active+'/'+w.strongholds['east-camp-4'].deployed);
for(const c of h.camps){
  const at=D.WORLD_REGIONS.basin.wideHorde.sectors.find(s=>s.id===c.sector).strongholds[Number(c.id.slice(-1))-1];
  check(close(c.x,at[0]+.5) && close(c.y,at[1]+.5),'거점 좌표 '+c.id);
  const sizes=c.groups.map(g=>g.members.filter(m=>!m.elite).length),n=sizes.reduce((a,b)=>a+b,0);
  check(c.tier==='hq'?n>=64 && n<=68:c.tier==='village'?n>=58 && n<=60:n>=38 && n<=46,'단계별 상시 병력');
  check(c.props.every(it=>F.walkable(it.x,it.y) && h.roadDistance(it.x,it.y)>0 && D.FIELD1.entrances.every(e=>Math.hypot(it.x-e.at[0],it.y-e.at[1])>6)),'소품 보호 구역');
}
for(const g of h.patrols)for(const leg of g.route.legs){
  for(let i=0;i<=Math.ceil(leg.walk*4);i++){
    const f=i/Math.ceil(leg.walk*4);
    for(const l of [-.4,.4])for(const dy of [-.8,0,.8])
      check(F.walkable(leg.x+leg.dx*f+l,leg.y+leg.dy*f+dy),'순찰 도중 보행');
  }
}
for(const type of ['roadAnimal','filler']){
  const g=h.groups.find(g=>g.type===type);Object.assign(p,{x:g.x,y:g.y});h.refreshGroups(true);
  const m=g.members[0];g.members.forEach(o=>o.dead=true);
  const before=[p.gold,p.inv.red,p.inv.east];HordeTrial.huntKill(p,w,m);
  check(JSON.stringify(before)===JSON.stringify([p.gold,p.inv.red,p.inv.east]),'정리 보너스 없음 '+type);
  g.members.forEach(o=>o.dead=false);
}
const sg=G.startSiege(Array.from({length:40},()=>['goblin',p.x,p.y]),{side:'east'});
h.refreshGroups(true);check(!h.paused && h.siegeCount>=1 && h.siegeCount+h.active<=180,'실제 공성 통합 상한');
G.endSiege('guide',sg,false);
for(const sector of D.WORLD_REGIONS.basin.wideHorde.sectors)for(const [i,at] of sector.animals.entries()){
  const g=h.groups.find(g=>g.id===sector.id+'-roadAnimal-'+i);
  if(!close(g.x,at[0]+.5) || !close(g.y,at[1]+.5))print('길가 보정 '+at+' → '+[g.x-.5,g.y-.5]);
}
const awayId='west-camp-3';
check(G.dispatch({type:'stronghold',op:'fall',id:awayId}),'개발 함락');
check(G.dispatch({type:'firstField'}),'첫 들판 왕복');
G.saveGame();check(G.loadGame(),'첫 들판에서 저장 복원');
check(G.dispatch({type:'fieldStageNext'}) && G.S.world.strongholds[awayId].fallUntil>G.S.world.t,'넓은 들판 복귀 후 평화');
G.saveGame();
const old=G.readSave();delete old.holds;old.fieldLayout=180;
localStorage.setItem('red-potion-save-v1',JSON.stringify(old));
check(G.loadGame() && Object.values(G.S.world.strongholds).every(c=>c.fallUntil==null),'옛 저장 이행');
const sources=[HordeTrial.fallStronghold,HordeTrial.rebuildStronghold,HordeTrial.strongholdAlarm,
  h.refreshGroups,HordeTrial.fieldTick,HordeTrial.huntKill].map(String);
const game=readFile(root+'/js/game.js');
sources.push(game.slice(game.indexOf('  function fieldRecord('),game.indexOf('  function installFieldHorde(')));
for(const source of sources)check(!/\bS\.p\b|Date\.now|performance\.now|Math\.random|#(?:ff0000|d83338)\b/i.test(source),'새 거점 코드 검사');
print('PASS v2.00 거점·나팔·함락·저장·재건');
