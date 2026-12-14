// jsc tools/v179-squads.js -- .
const root=arguments[0]||'.';
load(root+'/tools/party-engine.js');
const dt=.05;
load(root+'/tools/basin-fixture.js');
const equal=(actual,expected,msg)=>check(JSON.stringify(actual)===JSON.stringify(expected),msg+' '+JSON.stringify(actual));
const members=h=>h.groups.flatMap(g=>g.members);
const wide=()=>enter(2);
const w=wide(),h=w.fieldHorde,p=w.localActor;
if(h.layoutVersion===200){
  const formations=new Set(),ids=new Set();
  for(const c of h.camps){
    const groups=c.groups,guards=groups.flatMap(g=>g.members).filter(m=>m.elite);
    check(groups.length===(c.tier==='outpost'?3:4) && guards.length===1,'거점 분대와 정예 '+c.name);
    for(const g of groups){
      check(g.strongholdId===c.id,'소속 ID');formations.add(g.formation);
      for(const m of g.members){check(!ids.has(m.id),'중복 소속');ids.add(m.id);}
    }
  }
  check(formations.size===10,'분대 틀');
  const c=h.camps[0];
  Object.assign(p,{x:c.x,y:c.y,fieldAutoSkills:false});h.refreshGroups(true);
  const times=new Map(),api={safe:()=>false,escorts:()=>[],outside:h.outside};
  HordeTrial.strongholdAlarm(w,c);
  for(let i=0;i<100;i++){
    G.S.t+=dt;HordeTrial.fieldTick(w,h,dt,api);
    for(const g of c.groups)if(g.state==='chase' && !times.has(g.id))times.set(g.id,w.t);
  }
  const joined=[...times.values()];check(joined.length===3 && joined.slice(1).every((t,i)=>close(t-joined[i],1.5)),'1.5초 합류');
  roster(w);print('PASS v179 분대 회귀 · v2.00 배치');quit();
}
const specs=[
  ['east','goblin','rockGob',[[143,146,2],[160,149,3],[175,143,3],[177,124,3]],[[128,91,0],[151,106,1],[160,130,2,'bomber'],[179,97,3],[125,105,{slime:7,wilddog:2}]], [156,97,{wolfrider:4,wolf:2}]],
  ['west','orc','orcSpear',[[65,79,0],[49,79,1],[34,78,2],[22,78,3,'ogre']],[[70,99,0],[58,91,0],[32,101,2,'ramcrew'],[24,109,2]], [39,94,{orcrider:4,orc:2}]],
  ['north','skelSoldier','skelarcher',[[80,67,0],[82,51,1],[82,35,2],[83,20,3]],[[91,71,0],[100,59,0],[102,36,2],[109,27,2]], [91,49,{ghoul:4,skelSoldier:2}]],
  ['south','goblin','rockGob',[[114,135,0],[124,146,1],[128,163,2],[132,178,3,'bigbear']],[[90,124,{wolf:7,wilddog:2}],[102,147,1],[107,166,{wolf:8,wilddog:4}],[113,178,{slime:10,wolf:4}]], [107,169,{wilddog:4,wolf:2}]]
];
const gates=[[77,96],[115,96],[96,77],[96,115],D.BOSS1.arena,D.BOSS1.enter,D.FIELD1.link.gate,
  ...D.FIELD1.entrances.map(e=>e.at),...D.WORLD_REGIONS.basin.links.map(l=>l.at),
  ...Object.values(D.HOMELANDS).flatMap(k=>[k.parentRegion==='basin' && k.parentLink?.parentAt,k.parentLink?.basinAt])].filter(Boolean);
const roads=[];
G.tiles.forEach((row,y)=>row.forEach((t,x)=>{if(['approach','dirt','dirt2'].includes(t)) roads.push([x+.5,y+.5]);}));
for(const [id,front,shooter,camps,squads,patrol] of specs) {
  function verify(row,i,type) {
    const [x,y,grade,special]=row,key=id+'-'+type+'-'+(i+1);
    const groups=h.groups.filter(g=>g.id.startsWith(key+'/')),isCamp=type==='camp';
    check(groups.length===(isCamp?(grade<2?3:4):1),'분대 수 '+key);
    const at=isCamp?groups[0].camp:groups[0];equal([at.x,at.y],[x+.5,y+.5],key);
    const elite=groups.flatMap(g=>g.members.filter(m=>m.elite));
    equal(elite.map(m=>[m.kind,m.homeX,m.homeY]),isCamp?[[special||front,x+.5,y+.5]]:[],key+' 정예');
    for(const g of groups) {
      const counts={};
      for(const m of g.members) {
        check(F.walkable(m.homeX,m.homeY) && gates.every(([gx,gy])=>Math.hypot(gx-m.homeX,gy-m.homeY)>4),m.id);
        if(isCamp) check(roads.every(([rx,ry])=>Math.hypot(Math.max(0,Math.abs(rx-m.homeX)-.5),Math.max(0,Math.abs(ry-m.homeY)-.5))>=6),'길 여백');
        if(m.elite) continue;
        check(m.role===(m.kind===shooter?'shooter':'front'),m.id+' 역할');
        counts[m.kind]=(counts[m.kind]||0)+1;
      }
      let expected=grade;
      if(typeof grade==='number') {
        expected={[front]:[8,9,9,10][grade],[shooter]:grade+1};
        if(special && !isCamp) {expected[front]--;expected[special]=1;}
      }
      equal(Object.entries(counts).sort(),Object.entries(expected).sort(),g.id);
    }
  }
  camps.forEach((r,i)=>verify(r,i,'camp'));squads.forEach((r,i)=>verify(r,i,'squad'));verify(patrol,0,'patrol');
}
check(h.camps.length===16 && members(h).length===933 && new Set(members(h).map(m=>m.id)).size===933,'배치 합계');
const visited=new Set();
for(let i=0;i<16;i++) {
  check(G.dispatch({type:'fieldCamp'}),'군락 단추');visited.add(h.visitName);
  const c=h.camps.find(c=>c.name===h.visitName);
  check(close(Math.hypot(c.x-p.x,c.y-p.y),8),'군락 앞 8칸 '+c.name);
}
check(visited.size===16 && G.dispatch({type:'fieldCamp'}) && h.visitName==='동1','16군락 순환');
const c=h.camps[0],first=c.groups[2];
Object.assign(p,{x:first.x,y:first.y,chain:false});h.refreshGroups(true);
const api={safe:()=>false,escorts:()=>[],outside:()=>true};
function fieldStep() {G.S.t+=dt;HordeTrial.fieldTick(w,h,dt,api);}
const joined=[];
for(let n=0;n<93;n++) {
  fieldStep();roster(w);
  if(n===0) check(c.groups[0].state==='idle' && c.groups[0].members.at(-1).state==='chase','대기 분대 소속 정예 즉시 합류');
  for(const g of c.groups) if(g.state==='chase' && !joined.some(j=>j.g===g)) joined.push({g,n});
  check(h.camps.every(k=>k===c || k.groups.every(g=>g.state!=='chase')),'다른 군락으로 전파');
}
equal(joined.map(j=>j.n),[0,30,60,90],'순차 합류');
check(joined[0].g===first && joined.every((j,i)=>!i || Math.hypot(j.g.x-p.x,j.g.y-p.y)>=Math.hypot(joined[i-1].g.x-p.x,joined[i-1].g.y-p.y)),'가까운 분대 먼저');
check(c.groups[0].members.at(-1).state==='chase','정예 합류');
p.x+=14;fieldStep();check(c.groups.every(g=>g.state==='return'),'8칸 복귀');
[p.x,p.y]=D.FIELD1.spawn;h.refreshGroups(true);check(c.groups.every(g=>g.asleep && g.members.every(m=>m.asleep)),'분대 수면');

// Isolate real field shooters from hero auto-attacks. Drive the production field tick and a damage recorder.
function rangeScene(n=1,targetCount=1) {
  const targets=Array.from({length:targetCount},(_,i)=>({id:'target'+i,x:140+i*12,y:146,hp:100,maxhp:100}));
  const arena=HordeTrial.create(),world={t:0,players:targets,fieldHorde:arena},hits=[];
  Object.assign(arena,{groups:[],members:[],bite:10,shotTile:()=>true,shots:Array.from({length:6},()=>({phase:null,last:-Infinity})),
    hurt:(p,w,m,amount)=>hits.push([p.id,w.t,amount])});
  for(let i=0;i<n;i++) {
    const a=targets[i%targets.length],m={...members(h).find(m=>m.role==='shooter'),id:'s'+i,x:a.x+3,y:a.y,dead:false,hitT:0,packId:i,
      asleep:false,ready:0,shotReady:0,rangeMove:0,stunUntil:0,staggerUntil:0,breakUntil:0,tauntUntil:0,flee:0,hordeOpen:()=>true};
    arena.groups.push({id:'squad'+i,x:m.x,y:m.y,state:'chase',members:[m]});
    arena.members.push(m);arena.byId.set(m.id,m);HordeTrial.index(arena,m);
  }
  const step=(count=1)=>{for(let i=0;i<count;i++) {world.t+=dt;HordeTrial.fieldTick(world,arena,dt,api);}};
  return {targets,arena,world,hits,step,m:arena.members[0],p:targets[0]};
}
for(const mode of ['hit','miss','stun','taunt','dead','return','wall','budget']) {
  const {m,p,arena,world,step,hits}=rangeScene(),x=m.x;
  step();const s=arena.shots.find(s=>s.phase==='aim');check(s && m.x===x,'4칸 정지·예고');
  step(6);check(s.phase==='aim' && !hits.length,'0.30초 예고');
  if(mode==='stun') m.stunUntil=10;
  if(mode==='taunt') {m.tauntUntil=10;m.tauntBy=p.id;}
  if(mode==='dead') m.dead=true;
  if(mode==='return') p.x-=10;
  if(mode==='wall') arena.shotTile=(tx,ty)=>tx!==142;
  step();
  if(['stun','taunt','dead','return','wall'].includes(mode)) {
    check(!s.phase,'발사 취소 '+mode);
    if(mode==='taunt') check(m.x<x,'도발 접근');continue;
  }
  check(s.phase==='flight' && close(s.last,.4),'0.35초 뒤 발사');
  if(mode==='miss') p.y+=.61;
  if(mode==='budget') p.hordeBites=Array(16).fill(world.t);
  step(5);check(!hits.length,'비행 시간');step();
  check(hits.length===(mode==='hit'?1:0) && (!hits.length || hits[0][2]===5),'착탄 '+mode);
  if(mode==='hit') equal(p.hordeBites,[world.t],'명중 한 번만 물기 예산 차감');
  if(mode==='miss') check(!p.hordeBites?.length,'빗나감은 물기 예산 미차감');
  check(close(m.shotReady,s.last+1.6),'개별 재사용');
}
{
  const {m,p,step,arena}=rangeScene();p.x=m.x-1.5;const x=m.x;step();check(m.x===x && !arena.shots.some(s=>s.phase),'2칸 안에서는 도망가지 않고 선다');
}
{
  const {targets,world,arena,step}=rangeScene(20,4),log=[];targets[3].escortRed=1;
  for(let i=0;i<120;i++) {
    step();
    for(const s of arena.shots) if(s.phase==='flight' && s.last===world.t) log.push([s.target,world.t]);
    const recent=log.filter(e=>world.t-e[1]<.8-1e-8);
    check(recent.length<=6 && targets.every(p=>recent.filter(e=>e[0]===p.id).length<=(p.escortRed?1:2)),'최근 0.8초 발사 예산');
  }
  check(log.length>=18 && log.some(e=>e[0]===targets[3].id),'반복 발사·호위 대상');
}

// Use the touch commands against a real shooter. Give it enough HP to observe status and displacement.
for(const [weapon,slot,range] of [[2,1,3],[2,0,1],[1,2,2],[0,1,2],[1,1,1]]) {
  const w=wide(),h=w.fieldHorde,p=w.localActor,g=h.groups.find(g=>g.id==='east-squad-1/1');
  Object.assign(p,{x:g.x,y:g.y,aimX:1,aimY:0,chain:false});h.refreshGroups(true);
  const m=g.members.find(m=>m.role==='shooter');Object.assign(m,{x:p.x+range,y:p.y,hp:10000,max:10000});
  HordeTrial.index(h,m);const x=m.x,y=m.y;
  for(const kind of ['spear','sword','shield']) p.gearBag.push(KnightGear.item(p,kind));
  for(let i=0;i<weapon;i++) check(G.dispatch({type:'fieldSkill',key:'weapon'}),'무기');
  check(G.dispatch({type:'fieldSkill',slot}),'기사 기술 입력');
  if(weapon===2 && slot===1) check(m.tauntBy===p.id && m.tauntUntil>w.t,'도발의 함성');
  if(weapon===2 && slot===0) check(m.stunUntil>w.t && m.x>x,'방패 밀치기');
  if(weapon===1 && slot===2) {
    m.stunUntil=w.t+1;G.update(dt);check(m.x<x,'창 꽂기 끌기');
  }
  if(weapon===0) check(p.x>x && m.y!==y && m.hp<10000,'돌진 베기');
  if(weapon===1 && slot===1) check(m.slowUntil>w.t && m.slowMul<1 && m.stunUntil>w.t,'사수 둔화');
}
// A real dungeon plinth stops a shot. Water permits it and the adjoining threshold stays open.
{
  const field=wide().fieldHorde,[ex,ey]=D.FIELD1.entrances[0].at.map(Math.floor);
  check(!field.shotTile(ex-1,ey-1) && field.shotTile(ex,ey),'입구 기단·문턱');
  const wy=G.tiles.findIndex(row=>row.includes('water')),wx=G.tiles[wy].indexOf('water');
  check(field.shotTile(wx,wy),'물 위 사선');
}
{
  const {p,step,arena,hits}=rangeScene();
  step();const slot=arena.shots.find(s=>s.phase);
  p.y+=.7;step(7);check(slot.phase==='flight' && slot.ty===p.y,'발사 순간 위치로 잠금');
  step(6);check(hits.length===1,'예고 중 움직여도 발사 위치에 머물면 명중');
}
const saveKey='red-potion-save-v1';
function restore(data) {
  localStorage.setItem(saveKey,JSON.stringify(data));check(G.loadGame(),'불러오기');return G.S.world.fieldHorde;
}
{
  const w=wide(),h=w.fieldHorde,p=w.localActor,g=h.groups.at(-1);
  p.x=g.x;p.y=g.y;h.refreshGroups(true);
  const wounded=h.groups.find(group=>!group.asleep && group!==g && group.members.length>5);
  const hurt=wounded.members[1];hurt.hp=3;hurt.x+=.125;HordeTrial.index(h,hurt);
  for(const m of g.members) strike(m);
  tick(1);G.saveGame();const saved=G.readSave();
  check(saved.fieldLayout===180 && saved.fieldPacks.find(row=>row?.id===g.id)?.wait>44,'저장 버전·재생 대기');
  saved.fieldPacks.reverse();
  for(const row of saved.fieldPacks) row?.members.reverse();
  const fresh=restore(saved),rest=fresh.groups.find(row=>row.id===g.id);
  check(rest.members.every(m=>m.dead) && new Set(members(fresh).map(m=>m.id)).size===933,'순서 독립 복원');
  const match=members(fresh).find(m=>m.id===hurt.id);
  check(match.hp===hurt.hp && match.x===hurt.x && match.kind===hurt.kind,'개체 ID로 부상·위치 복원');
  tick(905);check(rest.members.every(m=>m.dead),'보이는 동안 재생 보류');
  [G.S.p.x,G.S.p.y]=D.FIELD1.spawn;tick(5);
  check(rest.asleep && rest.members.every(m=>!m.dead && m.hp===m.max),'화면 밖 재생');
  delete saved.fieldLayout;
  saved.fieldPacks=Array.from({length:28},()=>({wait:18,state:'return',members:Array(33).fill([0,155,132])}));
  const reset=restore(saved);check(members(reset).every(m=>!m.dead && m.hp===m.max && m.homeX===m.x && m.homeY===m.y),'구판 행 폐기');
  G.saveGame();check(G.readSave().fieldLayout===180 && G.loadGame() && members(G.S.world.fieldHorde).length===933,'이행 후 재접속');
  delete saved.fieldPacks;check(members(restore(saved)).length===933,'기록 없음');
  localStorage.setItem('redpotion.fieldHorde','0');
  check(!restore(saved) && !G.S.mons.some(m=>m.packId!=null),'물량 끔 복원');
  check(G.dispatch({type:'fieldHordeToggle'}) && members(G.S.world.fieldHorde).length===933,'다시 켬');
  const village=enter(1),m=village.fieldHorde.members[0];strike(m);G.saveGame();
  const old=restore(G.readSave());check(old.groups.length===6 && old.byId.get(m.id).dead,'1단계 복원');
}

checkBasinRecordings();
// v1.78 wide-field table, solely for replaying the original reward and density controls.
const previous={level:D.STAGES[1].unlockLv,wakeRadius:34,xp:2.4,gold:2,loot:.085,groups:[
      [127.5,93,'goblin',36],[124,71,'wolf',30],[123,124,'slime',34],
      [72,74,'rockGob',30],[91,124,'wolf',32],[70,101,'goblin',32],
      [140,99,'wolf',32],[158,105,'rockGob',32],[155,133,'goblin',32],
      [104,147,'slime',32],[126,151,'wolf',32],[93,176,'goblin',32],
      [62,96,'orcrider',32],[55,86,'orcSpear',32],[58,106,'orc',32],
      [44,96,'ramcrew',32],[32,84,'orc',32],[34,108,'ogre',32],
      [96,62,'ghoul',32],[84,56,'skelarcher',32],[108,58,'skelSoldier',32],
      [96,44,'skelSoldier',32],[82,32,'ghoul',32],[110,34,'skelSoldier',32],
      [175,104,'wolfrider',32],[175,128,'bomber',32],[109,175,'wilddog',32],[125,180,'bigbear',32]
    ]};
const basin=D.WORLD_REGIONS.basin,current=basin.wideHorde;
const runs=[hunt(false,2)];
basin.wideHorde=previous;runs.push(hunt(true,2));
basin.wideHorde=current;runs.push(hunt(true,2));
for(const [i,r] of runs.entries()) print(['일반','v1.78','현재'][i]+' 분당 처치·경험치·골드·전리품·물약·사망',Object.values(r).map(n=>(n/3).toFixed(2)).join(' / '));
for(const k of ['xp','gold','loot']) check(Math.abs(runs[2][k]/runs[0][k]-1)<=.15,'보상 '+k);
const timings=[[],[]];
for(let i=0;i<5;i++) for(const k of [i%2,1-i%2]) {
  basin.wideHorde=k?current:previous;timings[k].push(bench(2,true));
}
basin.wideHorde=current;
const med=timings.map(rows=>[0,1].map(k=>rows.map(r=>r[k]).sort((a,b)=>a-b)[2]));
print('200마리 400틱 평균·최대 ms (5회 중앙값)',JSON.stringify(med),'분산 평균',bench(2,false)[0]);
check(med[1].every((ms,k)=>ms<=1.3*med[0][k]),'v1.78 대비 1.3배');
print('v179-squads 통과');
