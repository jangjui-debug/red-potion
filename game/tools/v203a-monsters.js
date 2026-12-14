// jsc tools/v203a-monsters.js -- .
const root=arguments[0]||'.',dt=.05;
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
const field=enter(2),h=field.fieldHorde,all=h.groups.flatMap(g=>g.members);
check(all.length>1560 && all.filter(m=>m.elite).length===32 && h.camps.length===24,'전체 병력');
const special=['quillboar','wraithCaster','gobDrummer','orcShield','graveGiant','soulJar','orcHorn','venomSlime','silverWolf','scrapGob','paleGhoul'];
for(const k of special)check(all.some(m=>m.kind===k),'배치 '+k);
for(const camp of h.camps){
  const i=D.FIELD1.rules.sites[Number(camp.id.slice(-1))-1].grade;
  const groups=h.groups.filter(g=>g.strongholdId===camp.id && g.type==='reserve');
  check(camp.groups.flatMap(g=>g.members).filter(m=>!m.elite).length===[42,42,60,64][i],'상시 '+camp.id);
  check(JSON.stringify(groups.map(g=>g.members.length))===['[]','[]','[18]','[25,25]'][i],'증원 '+camp.id);
}
const roads=h.groups.filter(g=>g.type==='roadAnimal');
check(roads.length===D.WORLD_REGIONS.basin.wideHorde.sectors.reduce((n,s)=>n+s.animals.length,0) && roads.every(g=>g.members.length===4) && h.patrols.length===12,'길가와 순찰');
for(const g of h.groups.filter(g=>g.id.startsWith('south-') && !g.id.includes('-wild-')))
  for(const m of g.members)check(!['goblin','rockGob'].includes(m.kind) && (m.role!=='shooter'||m.kind==='quillboar'),'남쪽 '+g.id);

// Exercise the real tick, hit and spatial index with an isolated group.
const api={safe:()=>false,escorts:()=>[],outside:()=>true,kill(){},poise(){}};
function arena(kinds,formation){
  const p={...field.localActor,id:'tester',x:31,y:30,hp:10000,maxhp:10000,fieldAutoSkills:false,twoOptions:{enabled:false}};
  const h=HordeTrial.create(),w={players:[p],localActor:p,fieldHorde:h,t:1,monsters:[],rng:GameRandom.seeded(203)};
  const g={id:'test',x:30,y:30,state:'chase',members:[],formation};
  Object.assign(h,{groups:[g],members:[],open:()=>true,bite:10,hurt:(actor,w,m,n)=>{actor.hp-=n;}});
  for(const [i,kind] of kinds.entries()){
    const d=HordeTrial.grade(kind==='bomber'?D.HORDE_BOMBER:D.MONSTERS[kind],5,false,0);
    const m={kind,id:'m'+i,serial:i+1,x:30,y:30+i*.25,homeX:30,homeY:30+i*.25,packId:0,hp:100,max:100,
      d,ready:Infinity,face:1,hitT:0,staggerUntil:0,breakUntil:0,baseSpeed:d.hordeSpd||1,roomSpeed:d.hordeSpd||1,hordeOpen:h.open};
    g.members.push(m);h.members.push(m);w.monsters.push(m);h.byId.set(m.id,m);HordeTrial.index(h,m);h.active++;h.serial++;
  }
  const step=n=>{for(let i=0;i<n;i++){w.t+=dt;HordeTrial.fieldTick(w,h,dt,api);}};
  const hit=(m,amount=999,skill=true)=>HordeTrial.hit(p,w,m,amount,false,api,null,skill);
  return {p,h,w,g,step,hit,units:g.members};
}
{
  const {p,h,hit,units:[m]}=arena(['quillboar']);hit(m);
  check(h.quills.length===3 && h.quills.every(q=>close(Math.hypot(q.tx-q.x,q.ty-q.y),3.8)),'가시 세 발');
  const angles=h.quills.map(q=>Math.atan2(q.ty-q.y,q.tx-q.x));
  check(close(angles[2]-angles[0],Math.PI/3) && p.hp===10000,'60도 예고');
}
for(const kind of ['wraithCaster','gobDrummer','silverWolf']){
  const {w,h,step,hit,units:[m,o]}=arena([kind,'skeleton']);
  step(94);check(o.chantUntil>w.t && o.chantBoost===.2 && o.hp===100,'고무 '+kind);
  hit(m);check(close(o.stunUntil-w.t,1.5) && close(o.vulnUntil-w.t,3) && o.vuln===.35,'사기 붕괴 '+kind);
}
for(const [kind,loss] of [['orcShield',7],['scrapGob',7.5]]){
  const {w,hit,units:[m]}=arena([kind]);check(close(hit(m,10,false),loss),'방패 감쇄 '+kind);
  const x=m.x;hit(m,1);
  check(m.shieldBroken && close(x-m.x,1) && close(m.vulnUntil-w.t,2) && m.specialAct==='hitH','방패 파쇄 '+kind);
}
{
  const {w,h,p,step,hit,units:[m]}=arena(['graveGiant']);p.x=30.1;
  step(112);check(m.specialAct==='atkB' && m.castEnds>w.t,'거구 예고');
  step(18);check(p.hp===9982,'거구 충격파');hit(m);
  check(h.active===3 && w.monsters.filter(o=>o.revived && o.kind==='skeleton').length===3,'해골 분열');
  const full=arena(['graveGiant']);full.h.siegeCount=178;full.hit(full.units[0]);
  check(full.h.active===0,'분열 상한');
}
for(const kind of ['soulJar','venomSlime','bomber']){
  const {w,h,p,step,hit,units:[m,o,target]}=arena([kind,'soulJar','goblin']);
  target.hp=target.max=500;hit(m);step(4);check(!o.dead && target.hp===500,'유폭 지연');
  step(2);check(o.dead && target.hp===140 && p.hp===10000,'적 전용 연쇄 유폭 '+kind);
}
{
  const {w,h,step,units:[a,b]}=arena(['orcHorn','orcHorn']);step(80);
  check(w.monsters.filter(m=>m.revived && m.kind==='orc').length===4 && w.monsters.filter(m=>m.revived && m.kind==='orcrider').length===2,'분대당 첫 나팔');
  const interrupted=arena(['orcHorn']);interrupted.step(63);interrupted.units[0].stunUntil=interrupted.w.t+1;
  interrupted.step(18);check(interrupted.h.active===1 && !interrupted.units[0].castEnds,'나팔 차단');
}
{
  const a=arena(['wolf'],'ambush_ring');a.g.engageRadius=4.8;a.g.state='idle';a.p.x=34.9;
  a.step(1);check(a.g.state==='idle','매복 거리 밖');a.p.x=34.7;a.step(1);
  check(a.g.state==='chase' && close(a.units[0].ambushBoostUntil-a.w.t,1.5),'양쪽 급습');
  for(const early of [false,true]){
    const a=arena(['wolf','wolf','boar'],'wave_pack');
    a.units.forEach((m,i)=>m.wavePart=i<2?1:2);a.p.x=34;
    const back=a.units[2];a.step(20);check(back.x===30 && !a.g.released,'2파 대기');
    if(early)a.hit(a.units[0]);a.step(early?1:23);
    check(a.g.released && back.x>30 && a.g.rushUntil>a.w.t,'2파 출발');
  }
}
// Verify radius-based support and damage when marching units have no field pack.
{
  const a=arena(['orcHorn','skeleton']);
  a.units.forEach(m=>{delete m.packId;});
  const [horn,guard]=a.units;a.h.groups=[];
  a.step(80);check(guard.chantUntil>a.w.t && a.h.active===8,'분대 없는 첫 나팔');
  a.hit(horn);check(guard.stunUntil>a.w.t,'분대 없는 사기 붕괴');
}
{
  const a=arena(['orcHorn','orc']);
  a.step(65);check(a.units[0].castEnds>a.w.t,'첫 나팔 예고');a.hit(a.units[0]);a.step(40);
  check(!a.g.hornUsed && a.h.active===1,'첫 나팔 처치 차단');
}
{
  const a=arena(['orcShield']);a.p.x=30.3;
  const peer={...a.p,id:'peer',y:30.2};
  a.w.players.push(peer);a.step(112);
  check(a.p.x>30.3 && peer.y>30.2,'방패 밀치기와 다중 생존자');
}
{
  const a=arena(['wolf'],'ambush_ring'),b=arena(['wolf'],'standard');
  a.p.x=b.p.x=34;a.step(1);b.step(1);
  check(close((a.units[0].x-30)/(b.units[0].x-30),1.4),'급습 속도');
}
{
  const a=arena(['soulJar']);a.step(22);
  check(a.units[0].dead && a.p.hp===9978 && !a.h.backfires?.length,'정상 점화 자폭');
}
{
  const a=arena(['quillboar']);a.w.players=[];a.hit(a.units[0]);
  check(!a.h.quills?.length,'생존자 없는 유언');
}
const code=readFile(root+'/js/horde.js'),section=code.slice(code.indexOf('  function specialRing'),code.indexOf('  function hit(p,'));
check(!/\bS\.p\b|Date\.now|performance\.now|Math\.random|#(?:ff0000|dc143c|d83338)/i.test(section),'월드 규칙');
print('PASS v2.03a · '+all.length+'마리 · 특별 동작 · 대형 · 상한');
