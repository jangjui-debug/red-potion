// game/에서 jsc tools/v073-mobs.js -- .
const root = arguments[0] || '.';
load(root+'/tools/v202-monster-fixture.js');
load(root+'/tools/v062-engine.js');
const F = fightTest, G = GAME, DG = DUNGEON;
function check(value,label) { if (!value) throw Error(label); }
const near = (a,b) => Math.abs(a-b) < 1e-7;
function step(m,dt) { G.S.t += dt; F.updateMon(m,dt); }
function trial(key,gen=73) {
  const p = startTrial(key,1,1,0,gen), c = G.S.cave;
  const hall = c.layout.rooms.find(r=>r.waves);
  [p.x,p.y] = hall.center.map(v=>v+.5);
  G.S.mons = [];
  return {p,c,hall};
}
function enemy(kind,dx=1) {
  const {p,cave:c} = G.S;
  return F.mazeSlot(c,{id:c.layout.rooms[0].id,spawns:[{kind,at:[p.x+dx,p.y]}]},0);
}
function legacy(m) {
  return !m.mazeBear && !m.splitSlime && !m.smallSlime &&
    (!['wolfrider','orcrider'].includes(m.kind) || !m.d.charge);
}
check(DG.generate('cave',1,1).version===DG.version && DG.generate('cave',1,1,73).version===73,'새 회차와 명시한 세대 73');
function hash(value) {
  let h=2166136261;
  for (const ch of JSON.stringify(value)) h=Math.imul(h^ch.charCodeAt(0),16777619);
  return h>>>0;
}
// v0.72에서 기록한 종·좌표·최대 체력·개체 정의.
const actorHash = list => hash(list.map(m=>[m.kind,m.homeX,m.homeY,m.max,m.d]));
const bossHash = {cave:3079314143,watch:2070308457,fort:2067715952,crypt:1406029163,
  lookout:749982783,den:1883538404,mine:3611773081,spire:4206207456};
globalThis.WALK_CLS = 'lancer';
for (const [key,kind] of [['fort','orcrider'],['lookout','wolfrider']]) {
  const {p,c} = trial(key);
  const m = enemy(kind,-1.7);
  m.chargeCd = m.atkCd = 0;
  const x = m.x, hp = p.hp;
  step(m,.01);
  check(m.state==='chargeWind' && m.chargeDir.x>0 && m.chargeLength>1.7,key+' 돌격 예고선');
  step(m,m.d.charge.tell-.01);
  check(m.state==='chargeWind' && m.x===x && p.hp===hp,key+' 예고 중 이동·피해 없음');
  step(m,.02);
  check(m.charging,key+' 벽 여백 보정 제외');
  m.basicAtk = 100000;
  let hits = 0;
  while (m.charging) {
    const before = p.hp; step(m,.02); if (p.hp<before) hits++;
  }
  check(hits===1 && hp-p.hp===Math.floor(p.maxhp*.12) && m.x>p.x &&
    m.state==='chase' && m.chargeCd===m.d.charge.cd && m.atkCd>0,key+' 통과·단발 상한·평타 대체');
  step(m,.05);
  check(m.state==='chase' && hp-p.hp===Math.floor(p.maxhp*.12),key+' 연속 평타 없음');

  for (const phase of ['chargeWind','charging']) {
    m.x=p.x-1.7; m.hp=m.max=10000; m.state=phase; m.chargeCd=0;
    F.lanceImpact(p,m,false,F.newSwing());
    check(!m.charging && m.state==='chase' && m.chargeCd===m.d.charge.cd,key+' 창끝 저지 '+phase);
  }
  // 예고가 끝난 뒤 길목이 닫혀도 벽 뒤로 넘어가거나 때리지 않는다.
  m.x=x; m.hitStunT=0; m.state='charging'; m.chargeHit=false; m.chargeT=.5;
  c.doors.add(Math.floor(m.y)*c.layout.width+Math.floor(x)+1);
  const before=p.hp;
  step(m,.5);
  check(m.state==='chase' && Math.floor(m.x)===Math.floor(x) && p.hp===before,key+' 막힌 돌격');
}

{
  const p = startTrial('watch',5,1,0,73), boss = G.S.cave.fight.m;
  [p.x,p.y]=[boss.x-1.7,boss.y];
  for (let i=0;i<1000 && boss.state!=='chargeWind';i++) step(boss,.05);
  check(boss.state==='chargeWind','큰곰 왕 실제 돌진 예고');
  F.lanceImpact(p,boss,true,F.newSwing());
  check(boss.state==='chargeWind','던전 보스는 창을 맞아도 돌진 유지');
  const ally={cls:'lancer',grade:'hero',lv:8,x:boss.x+.2,y:boss.y,escortRed:5};
  F.guildAttack(ally,[boss],.01,false,false,null,1,boss);
  G.S.t+=.26;
  const before=boss.hp;
  F.guildAttack(ally,[boss],.01,false,false,null,1,boss);
  check(boss.hp<before && boss.state==='chargeWind','동행 창술사의 창도 보스 돌진 유지');
}

{
  const {p}=trial('watch'), m=enemy('bigbear',.8), speed=m.d.aspd;
  F.hurtMon(m,1,{ref:p});
  check(m.poise===32 && !m.hitT && !m.hitStunT && !m.heroPush,'큰곰 잔타 버팀');
  m.hp=m.max/2; m.atkCd=0; step(m,.01);
  check(m.state==='windup','정확히 절반이면 평타');
  const before=p.hp;
  m.hp--; step(m,.05);
  check(m.state==='mazeRoar' && !m.enraged,'포효로 준비 중 평타 중단');
  step(m,.54);
  check(m.state==='mazeRoar' && p.hp===before && m.d.aspd===speed,'0.6초 예고');
  step(m,.01);
  check(m.enraged && m.d.bodyFilter && near(1/m.d.aspd,.8/speed),'광폭화 발동');
  step(m,.05); check(m.state==='windup','포효 뒤 새 평타 예고');
  m.basicAtk=100000; step(m,m.d.wind+.01);
  check(before-p.hp===Math.floor(p.maxhp*.12) && near(m.atkCd,.8/speed),'광폭화 단발 상한과 실제 간격');
  step(m,.05); check(near(m.d.aspd,speed/.8),'광폭화 한 번');
}

const reward = () => JSON.stringify([G.S.p.xp,G.S.p.gold,G.S.p.kills,G.S.p.inv,G.S.p.mats,G.drops.length]);
const young = () => G.S.mons.filter(m=>m.smallSlime && !m.dead);
function splitHall() {
  const {p,c} = trial('cave'), state=F.dungeonFloorState();
  const hall=c.layout.rooms.find(r=>r.waves && r.spawns.some(s=>s.kind==='slime'));
  const index=hall.spawns.findIndex(s=>s.kind==='slime'), slot=hall.id+':'+index;
  state.key=true;
  for (const d of c.layout.devices) state.devices[d.id]=true;
  for (const id of c.layout.required) if (id!==hall.id) state.rooms[id]=true;
  hall.spawns.forEach((s,i)=>{if (i!==index) state.paid[hall.id+':'+i]=true;});
  state.waves[hall.id]=hall.waves.length;
  function visit() {
    const current=G.S.cave;
    [G.S.p.x,G.S.p.y]=hall.center.map(v=>v+.5);
    F.updateEncounters(current,F.dungeonFloorState(),.01);
    check(current.bars.has(hall.id),'홀 봉인');
  }
  visit();
  const m=G.S.mons.find(m=>m.encounter===hall.id && m.dungeonSlot===index);
  const gold=p.gold;
  check(!F.showsSlimeSplit(m),'체력이 충분할 때 분열 예고 없음');
  m.hp=m.max/2;
  check(F.showsSlimeSplit(m),'절반 체력부터 두 방울로 분열 예고');
  F.killMon(m); F.killMon(m);
  check(young().length===2 && p.gold===gold+m.d.gold && !state.paid[slot] && !state.cleared,'분열 두 마리·어미 보상 한 번');
  for (const n of [2,1]) {
    G.saveGame();
    check(G.readSave().v===16 && G.loadGame(),'분열 도중 v16 저장 복원');
    visit();
    const state=F.dungeonFloorState(), list=young();
    check(list.length===n && !state.paid[slot] && !state.rooms[hall.id] && !DG.stairsReady(G.S.cave.layout,state),'남은 새끼와 닫힌 계단 '+n);
    const child=list[0], before=reward();
    check(child.max<m.max && child.basicAtk<m.basicAtk && !child.splitSlime && !F.showsSlimeSplit(child) && child.noReward,'작은 새끼');
    F.killMon(child); F.killMon(child);
    check(reward()===before && young().length===n-1,'새끼 재분열·보상 중복 없음');
  }
  const after=F.dungeonFloorState();
  check(after.paid[slot] && after.rooms[hall.id] && after.cleared && !G.S.cave.bars.has(hall.id),'마지막 새끼 뒤 슬롯·창살·계단 완료');
}
splitHall();

{
  const {p,c}=trial('den'), state=F.dungeonFloorState();
  const room=c.layout.rooms.find(r=>r.type==='small' && r.spawns.some(s=>s.kind==='slime'));
  const index=room.spawns.findIndex(s=>s.kind==='slime');
  for (let i=0;i<room.spawns.length;i++) if (i!==index) state.paid[room.id+':'+i]=true;
  [p.x,p.y]=room.center.map(v=>v+.5);
  F.updateEncounters(c,state,.01);
  const parent=G.S.mons.find(m=>m.encounter===room.id && m.dungeonSlot===index);
  F.killMon(parent);
  const [child,sibling]=young();
  check(child.max===Math.round(parent.max*.25) && child.basicAtk===Math.round(parent.basicAtk*.70),'미로 새끼 수치');
  child.x=p.x+.5; child.y=p.y;
  const hp=p.hp;
  step(child,.05);
  check(child.state==='chase' && p.hp===hp,'분열 직후 타격 없음');
  child.atkCd=0; step(child,.01);
  check(child.state==='windup' && p.hp===hp,'작은 슬라임 평타 예고');
  child.basicAtk=100000; step(child,child.d.wind+.01);
  check(hp-p.hp===Math.floor(p.maxhp*.12),'작은 슬라임 단발 상한');
  F.killMon(child);
  check(!state.rooms[room.id],'작은 방도 마지막 새끼를 기다림');
  F.killMon(sibling);
  check(state.rooms[room.id],'작은 방 완료');
}

for (const key of ['den','cave']) {
  let oldElites=0;
  for (const run of ['fixed',...Array.from({length:48},(_,i)=>i+1)]) {
    const floor=2;
    const make = gen => run==='fixed' ? DG.fixed(key,floor,gen) : DG.generate(key,run,floor,gen);
    const elite = L => L.rooms.flatMap(r=>r.spawns).filter(s=>s.elite);
    oldElites += elite(make(72)).filter(s=>s.kind==='slime').length;
    check(elite(make(73)).every(s=>s.kind!=='slime'),key+' 정예 제외');
  }
  check(oldElites>0,key+' 이전 슬라임 정예 표본');
}
for (const gen of [60,61,62,63,70,71,72]) {
  startTrial('den',1,3,0,gen);
  const layout=JSON.stringify(G.S.cave.layout);
  G.saveGame(); check(G.loadGame(),'옛 저장 열기');
  check(G.S.cave.progress.generation===gen && JSON.stringify(G.S.cave.layout)===layout,'배치 복원 '+gen);
  if (G.S.cave.layout.maze) for (const kind of ['bigbear','slime','orcrider','wolfrider','ramcrew']) {
    const m=enemy(kind);
    check(legacy(m) && m.d.poiseMax===DATA.MONSTERS[kind].poiseMax,'옛 행동과 자세력 '+gen+kind);
  }
}

Math.random=rng(17); G.newGame('knight');
check(G.S.mons.every(legacy) && hash(fieldActorRows(G.S.mons))===709673471,'성 앞 첫 들판');
G.unlockStage(2,true);
const swamp=DATA.FIELD1.wide.nests[0];
const parents=G.S.mons.filter(m=>m.splitSlime);
check(parents.length===swamp.slime && parents.every(m=>m.kind==='slime' && m.hitPack===swamp),'넓은 들판 큰 슬라임 늪만 분열');
F.killMon(parents[0]);
check(young().length===2 && young().every(m=>m.max===Math.round(parents[0].max*.35) &&
  m.d.atk===Math.round(parents[0].d.atk*.50)),'늪 분열과 새끼 수치');
const before = JSON.stringify([G.S.p.inv,G.S.p.mats,G.drops]);
for (const m of young()) {
  const {p}=G.S, old=[p.xp,p.gold,p.kills];
  F.killMon(m); F.killMon(m);
  check(p.xp===old[0]+m.d.xp && p.gold===old[1]+m.d.gold && p.kills===old[2]+1,'늪 새끼 보상 한 번');
}
check(JSON.stringify([G.S.p.inv,G.S.p.mats,G.drops])===before && !young().length,'늪 새끼는 전리품 없이 한 번만 처치');
const {town}=DATA.FIELD1, sg=G.startSiege(['bigbear','wolfrider','orcrider','ramcrew','slime'].map(kind=>[kind,town.x1+1.6,town.y1-2]),{side:'east',test:false});
check(sg.mons.length===5 && sg.mons.every(legacy) && hash(fieldActorRows(sg.mons))===112150829,'침공 개체 제외');
for (const key of Object.keys(DG.definitions)) {
  startTrial(key,DG.definitions[key].floors,1,0,73);
  const boss=G.S.cave.fight.m;
  const actors=[boss];
  check(legacy(boss),'보스 '+key);
  for (const kind of ['bigbear','wolfrider','orcrider','slime','ramcrew']) {
    const m=F.dungeonSpawn(kind,[boss.x,boss.y],{hp:1,atk:1,reward:1},false,0,true);
    check(legacy(m),'보스 호위·충원 '+key+kind); actors.push(m);
  }
  check(actorHash(actors)===bossHash[key],key+' v0.72 보스층 개체 수치');
}
check(hash(originalMonsterDefinitions(DATA.MONSTERS))===3540689066,'종 정의 불변');
print('v0.73 기병·큰곰·분열·장부·구세대·제외 대상 통과');
