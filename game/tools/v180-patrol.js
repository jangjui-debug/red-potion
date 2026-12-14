// jsc tools/v180-patrol.js -- . [original v1.79 game folder]
const root=arguments[0]||'.', original=arguments[1];
load(root+'/tools/party-engine.js');
const dt=.05;
load(root+'/tools/basin-fixture.js');
const api={safe:()=>false,escorts:()=>[],outside:()=>true};
function step(w,n=1) {
  for(let i=0;i<n;i++) {G.S.t+=dt;HordeTrial.fieldTick(w,w.fieldHorde,dt,api);}
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const {town,center}=D.FIELD1;
const gates=[[town.x0,center],[town.x1+1,center],[center,town.y0],[center,town.y1+1],D.BOSS1.arena,D.BOSS1.enter,D.FIELD1.link.gate,
  ...D.FIELD1.entrances.map(e=>e.at),...D.WORLD_REGIONS.basin.links.map(l=>l.at),
  ...Object.values(D.HOMELANDS).flatMap(k=>[k.parentRegion==='basin' && k.parentLink?.parentAt,k.parentLink?.basinAt])].filter(Boolean);
const safe=(x,y)=>F.walkable(x,y) && gates.every(([gx,gy])=>Math.hypot(x-gx,y-gy)>4);
if(D.WORLD_REGIONS.basin.wideHorde.version===200){
  const w=enter(2),h=w.fieldHorde;
  for(const [i,g] of h.patrols.entries()){
    check(g.strongholdId ? g.members.length===(i%2?11:8) && w.strongholds[g.strongholdId] : g.members.length===15,'순찰 편성');
    for(let n=0;n<=200;n++){
      HordeTrial.placePatrol(h,g,w.t+g.route.period*n/200,true);
      check(g.members.every(m=>safe(m.x,m.y) && close(m.x,m.homeX) && close(m.y,m.homeY)),'왕복 두 열 '+g.id);
    }
  }
  G.S.t+=7;h.refreshGroups(true);const phase=HordeTrial.patrolPhase(h.patrols[0],w.t);
  G.saveGame();check(G.loadGame() && close(HordeTrial.patrolPhase(G.S.world.fieldHorde.patrols[0],G.S.world.t),phase),'저장 위상');
  print('PASS v180 순찰 회귀 · 12개 경로');quit();
}
const paths=[[[156,97],[166,100],[177,99]],[[39,94],[48,98],[58,96]],[[91,49],[95,56],[92,65]],[[107,169],[112,172],[119,174]]];
for(const [i,points] of paths.entries()) {
  const w=enter(2),p=w.localActor,h=w.fieldHorde,g=h.patrols[i];
  // Keep the observer in the active ring but clear of combat over the entire circuit.
  const [mx,my]=points[1];p.x=mx+[0,0,14,-13][i];p.y=my+[-12,13,0,0][i];h.refreshGroups(true);
  const visits=[];
  for(let n=0;n<Math.ceil(g.route.period/dt)+4;n++) {
    step(w);
    check(!g.asleep && g.state==='idle' && safe(g.x,g.y),'순찰 중심 '+g.id);
    for(const m of g.members) check(safe(m.x,m.y) && dist(m,g)<.65 && close(m.x,m.homeX) && close(m.y,m.homeY),'두 열 '+m.id);
    check(new Set(g.members.map(m=>m.x)).size===2 && new Set(g.members.map(m=>m.y)).size===3,'대형');
    const at=points.findIndex(([x,y])=>close(g.x,x+.5) && close(g.y,y+.5));
    if(at!==-1 && visits.at(-1)?.at!==at) visits.push({at,ticks:1});
    else if(at!==-1) visits.at(-1).ticks++;
    check(h.active<=200,'활성 상한');
  }
  check(visits.map(v=>v.at).join()==='1,2,1,0' && visits.slice(0,3).every(v=>v.ticks>=29 && v.ticks<=31),'왕복·정지 '+JSON.stringify(visits));
}
{
  const w=enter(2),h=w.fieldHorde,g=h.patrols[0],p=w.localActor;
  G.S.t+=4;h.refreshGroups(true);
  const f=5/Math.hypot(10,3);
  check(g.asleep && close(g.x,156.5+10*f) && close(g.y,97.5+3*f),'수면 중 4초 경과');
  for(const group of h.patrols) {
    check(G.dispatch({type:'fieldPatrol'}) && close(dist(p,group),6) && h.visitName===group.name,'순찰조로 '+group.name);
  }
  Object.assign(p,{x:g.x+4,y:g.y});h.refreshGroups(true);step(w,20);
  check(g.state==='chase','교전');
  const cx=g.members.reduce((v,m)=>v+m.x,0)/6,cy=g.members.reduce((v,m)=>v+m.y,0)/6;
  const projection=((cx-156.5)*10+(cy-97.5)*3)/109;
  p.y-=14;step(w);
  check(g.state==='return' && close(g.x,156.5+10*projection) && close(g.y,97.5+3*projection),'최근접 선분 복귀');
  step(w,100);check(g.state==='idle' && g.x>156.5+10*projection+1,'대형 복구 후 진행');roster(w);
  Object.assign(p,{x:g.x+4,y:g.y});step(w,15);
  const encounterX=g.x;
  [p.x,p.y]=D.FIELD1.spawn;h.refreshGroups(true);
  check(g.asleep && g.state==='idle' && g.x>encounterX,'교전 중 먼 곳으로 이동해도 최근접 경로에서 수면');
}
{
  const w=enter(2),h=w.fieldHorde,g=h.patrols[2],p=w.localActor;
  Object.assign(p,{x:92.5,y:95.5});h.refreshGroups(true);check(g.asleep,'경계 밖 수면');
  step(w,320);check(!g.asleep,'정지 관찰자 경계 진입');roster(w);
}
for(const mode of ['signal','dead','stun','empty']) {
  const w=enter(2),h=w.fieldHorde,c=h.camps[4],p=w.localActor;
  const guard=c.groups.flatMap(g=>g.members).find(m=>m.id===c.guardId);
  if(mode==='empty') {guard.x-=c.fy*.8;guard.y+=c.fx*.8;}
  const nearest=c.groups.slice().sort((a,b)=>dist(a,guard)-dist(b,guard));
  Object.assign(p,{x:guard.x+7*c.fx,y:guard.y+7*c.fy});h.refreshGroups(true);
  if(mode==='empty') for(const m of nearest[0].members) strike(m);
  if(mode==='signal') {
    const tile=h.shotTile;h.shotTile=()=>false;step(w);
    check(!guard.warnUntil,'막힌 시야');h.shotTile=tile;
  }
  step(w);check(close(guard.warnUntil-w.t,1.2),'7칸 경고 '+mode+' '+guard.dead+' '+guard.asleep);
  step(w,22);
  if(mode==='dead') strike(guard);
  if(mode==='stun') guard.stunUntil=w.t+.15;
  step(w);check(c.groups.every(g=>g.state!=='chase'),'1.15초 전 합류');
  step(w);
  const expected=mode==='empty'?nearest[1]:nearest[0],signal=['signal','empty'].includes(mode);
  check(!guard.warnUntil && c.groups.every(g=>(g.state==='chase')===(signal && g===expected)),'1.20초 '+mode);
  step(w,15);check(c.groups.filter(g=>g.state==='chase').length===Number(signal),'알림 지속·취소 '+mode);
  if(mode==='empty') check(nearest[0].members.every(m=>m.dead),'전멸 분대');
  check(h.camps.every(o=>o===c || o.groups.every(g=>g.state!=='chase')),'타 군락');
}
{
  const w=enter(2),h=w.fieldHorde,all=h.groups.flatMap(g=>g.members);
  for(const c of h.camps) {
    const m=all.find(m=>m.id===c.guardId),it=c.marker;
    check(m.role==='front' && dist(m,c)>=3.5 && dist(m,c)<=4.5,'보초 전진 '+c.name);
    check(['ragBanner','pixelProp'].includes(it.kind) && dist(it,c)<=7 && safe(it.x,it.y) && h.shotTile(Math.floor(it.x),Math.floor(it.y)),'통행·사선·문 '+c.name);
    if(it.campOnly) check(all.every(m=>Math.hypot(it.x-m.homeX,it.y-m.homeY)>.55),'출현점 '+c.name);
    print(c.name,it.asset || it.kind,it.campOnly?'추가':'기존',it.x.toFixed(2),it.y.toFixed(2));
  }
  check(h.camps.length===16,'16군락');
}
function loadSave(data) {
  localStorage.setItem('red-potion-save-v1',JSON.stringify(data));check(G.loadGame(),'불러오기');return G.S.world.fieldHorde;
}
function population(h) {
  const ids=h.groups.flatMap(g=>g.members.map(m=>m.id));
  check(ids.length===933 && new Set(ids).size===933,'중복 없는 배치');
}
{
  const w=enter(2),h=w.fieldHorde,g=h.patrols[0];G.S.t+=7;h.refreshGroups(true);
  G.dispatch({type:'fieldPatrol'});strike(g.members[2]);G.saveGame();
  const data=G.readSave(),id=g.members[2].id;
  let fresh=loadSave(data);population(fresh);
  check(close(fresh.patrols[0].x,g.x) && fresh.patrols[0].members.find(m=>m.id===id).dead,'순찰 위치·처치');
  data.fieldLayout=179;
  for(const row of data.fieldPacks.filter(Boolean)) delete row.phase;
  const row=data.fieldPacks.find(r=>r?.id===g.id);
  for(const [i,m] of row.members.entries()) {m[1]=156.5+(i%2?.4:-.4);m[2]=97+.5*Math.floor(i/2);}
  fresh=loadSave(data);population(fresh);
  check(close(fresh.patrols[0].x,156.5) && fresh.patrols[0].members[2].dead,'대기조 이행');
  delete data.fieldLayout;data.fieldPacks=[{members:[[0,156.5,97.5]]}];
  fresh=loadSave(data);population(fresh);check(fresh.groups.every(g=>g.members.every(m=>!m.dead)),'순번 저장');
  G.saveGame();population(loadSave(G.readSave()));
  localStorage.setItem('redpotion.fieldHorde','0');check(!loadSave(data),'끄고 복원');
  check(G.dispatch({type:'fieldHordeToggle'}),'다시 켜기');population(G.S.world.fieldHorde);
}
checkBasinRecordings();
// A supplied original runs in a separate JSC realm. Without it replay the old layout
// on this machine with the same seed, slots and combat settings, disabling route/sentry data.
const basin=D.WORLD_REGIONS.basin,current=basin.wideHorde;
const control={...current,version:179,sectors:current.sectors.map(s=>({...s,route:null,markers:null}))};
const old=original && runString('const root='+JSON.stringify(original)+'; load(root+"/tools/party-engine.js"); const dt=.05;load(root+"/tools/basin-fixture.js");globalThis.oldHunt=()=>hunt(true,2);globalThis.sample=()=>bench(2,true);');
const normal=hunt(false,2);
basin.wideHorde=control;const prior=old?old.oldHunt():hunt(true,2);
basin.wideHorde=current;const result=hunt(true,2);
for(const [name,r] of [['일반',normal],['v1.79',prior],['v1.80',result]]) print(name,'분당 처치·경험치·골드·전리품·물약·사망',Object.values(r).map(n=>(n/3).toFixed(2)).join(' / '));
for(const k of ['xp','gold','loot']) check(Math.abs(result[k]/normal[k]-1)<=.15,k);
const times=[[],[]];
for(let i=0;i<7;i++) for(const k of [i%2,1-i%2]) {
  basin.wideHorde=k?current:control;
  times[k].push(!k && old?old.sample():bench(2,true));
}
basin.wideHorde=current;
const med=times.map(rows=>[0,1].map(k=>rows.map(row=>row[k]).sort((a,b)=>a-b)[3]));
print('200마리 400틱 · 평균/최대 ms · 7회 중앙값',old?'원본':'배치 대조군',JSON.stringify(med));
check(med[1].every((v,i)=>v<=med[0][i]*1.2),'1.2배 성능');
print('v180-patrol 통과');
