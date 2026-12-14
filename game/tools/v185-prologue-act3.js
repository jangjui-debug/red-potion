// jsc tools/v185-prologue-act3.js -- .
load((arguments[0]||'.')+'/tools/v182-prologue-act1.js');
let escorts=-1;
for(const scene of [5,6]) results.push(playScene(scene,(w,h)=>{
  if(scene===6 && h.elites) escorts=w.monsters.filter(m=>!m.dead && !m.elite && w.monsters.some(e=>e.elite && !e.dead && Math.hypot(m.x-e.x,m.y-e.y)<7)).length;
}));
check(escorts>0,'마지막 정예 주변 호위 '+escorts);
let roadTime=0;
// Walk the original cart road before joining the new gate encounters.
for(let i=0;i<8000 && !world().horde && world().localActor.prologue.act===3;i++) {
  const p=world().localActor,q=p.prologue,live=q.objects.filter(o=>!o.done);
  const target=live.find(o=>o.kind==='cart') || live.find(o=>o.kind==='enemy') || live.find(o=>o.kind==='exit' || o.kind==='well');
  send(target.max?'attack':'interact',{id:target.id});
  if(target.max) send('skill',{id:target.id});
  if(p.hp<p.maxhp*.65) send('drink',{kind:'red'});
  G.update(.05);roadTime+=.05;check(p.lockT<=.300001,'마차 길 입력 잠금');
}
check(world().horde.escape.scene===7,'마차와 마을 어귀 연결');


for(const scene of [7,8]) {
  const waves=[],h=world().horde,actor=world().localActor;
  let reserves=false,bottles=0;
  const originalKill=h.onKill;
  h.onKill=(source,n,m)=>{
    const before=actor.inv.red;
    originalKill(source,n,m);
    if(scene===7 && m.role==='shooter') {
      check(actor.inv.red===before+1,'사수당 정확히 한 병');bottles++;
    }
  };
  let lastKillTime;
  const recordKill=h.onKill;
  h.onKill=(source,n,m)=>{recordKill(source,n,m);if(!h.active) lastKillTime=world().t;};
  results.push(playScene(scene,(w,h,p)=>{
    check(p.lockT<=.30001,'입력 잠금 '+p.lockT);
    check(w.monsters.every(m=>m.role!=='shooter' || !(m.rangeMove<0)),'사수 후퇴 금지');
    if(h.waveIndex>waves.length) {
      if(scene===8 && waves.length) check(w.t-lastKillTime<=3,'물결 간격');
      const wave=w.monsters.filter(m=>m.escapeWave===h.waveIndex-1);
      waves.push([wave.filter(m=>m.role==='guard').length,wave.filter(m=>m.role==='shooter').length,wave.filter(m=>m.elite).length]);
    }
    if(h.reserves) reserves=true;
  }));
  const expected=scene===7?[[8,4,0],[8,4,0]]:[[16,0,0],[12,6,1],[14,4,1]];
  check(JSON.stringify(waves)===JSON.stringify(expected),'구성 '+JSON.stringify(waves));
  if(scene===7) check(bottles===8,'확정 보급 8병');
  if(scene===8) check(reserves && actor.gearBag.filter(i=>i.cracked).length===2 && actor.mats.weapon>=5 && actor.homeRuin.buildings.shop,'성문 보상');
}
const elapsed=roadTime+results.reduce((n,r)=>n+r.t,0);
print('바깥길 '+roadTime.toFixed(2)+'초 · 전체 '+elapsed.toFixed(2)+'초'+(elapsed<600 || elapsed>960?' · 경고 10~16분 밖':''));

function reloadLesson(step) {
  G.saveGame();check(G.loadGame() && world().localActor.prologue.townLesson===step,'마을 저장 '+step);
}
reloadLesson(1);
send('tidy');reloadLesson(2);
let townActor=world().localActor;
for(const slot of ['armor','belt']) if(!townActor.gear[slot]) {
  const item=townActor.gearBag.find(i=>i.kind===slot);
  check(send('knightGear',{op:'equip',id:item.id})==='ok','장착 '+slot);
}
reloadLesson(3);
townActor=world().localActor;
const lot=PROLOGUE.lotAt(townActor,PROLOGUE.lots[1]);
for(let i=0;i<160 && !townActor.homeRuin.buildings.forge;i++) {
  walk(townActor,{x:lot[0],y:lot[1]});send('interact');G.update(.05);
}
check(townActor.homeRuin.buildings.forge,'대장간 개방');
walk(townActor,townActor);
const enhanceItem=id=>send('knightGear',{op:'enhance',slot:'weapon',id});
check(enhanceItem(townActor.gear.weapon.id).includes('잠금'),'주력 무기 잠금');
const snapshot=townActor.gear.weapon.id;
for(const seed of [1,1800,1800]) {
  world().seed=seed;
  const id=townActor.gearBag.find(i=>i.cracked).id;
  const result=enhanceItem(id);check(result===(seed===1?'ok':'boom'),'가방 강화 '+seed+' '+result);
}
check(townActor.gear.weapon.id===snapshot && townActor.prologue.townLesson===4,'주력 보존·제작 열림');
send('knightGear',{op:'viewCraft'});reloadLesson(5);

// Revisit the fork at the forge. Leaving by coach is always available.
function devTown() {
  start();
  for(let i=0;i<8;i++) check(send('escapeDev'),'개발 순환 '+i);
  check(world().localActor.prologue.townLesson===1,'개발 마을');
}
devTown();send('tidy');
let actor=world().localActor;
for(const item of [...actor.gearBag]) if(['armor','belt'].includes(item.kind)) send('knightGear',{op:'equip',id:item.id});
check(actor.prologue.townLesson===3 && G.takeCoach('basin') && !actor.prologue.townLesson,'마을 유도 중 출발');
check(!G.enhance('weapon').includes('잠금'),'출발 후 주력 무기 잠금 해제');

start();world().localActor.prologue.escape.edition=184;G.saveGame();
check(G.loadGame(),'v184 저장');
for(let i=0;i<6;i++) send('escapeDev');
check(!world().horde && !world().localActor.prologue.roadEscape && world().localActor.prologue.act===3,'v184 바깥길 유지');
start();
for(let i=1;i<7;i++) send('escapeDev');
function enterFight() {
  const w=world(),h=w.horde,p=w.localActor;
  while(!h.active) {walk(p,G.escapeTarget(p,w));G.update(.05);}
  walk(p,p);
}
for(const scene of [7,8]) {
  enterFight();
  const previous=world(),inv=previous.localActor.inv.red;
  previous.monsters[0].hp-=4;
  const snapshot=previous.monsters.filter(m=>!m.dead).map(m=>[m.id,m.hp,m.x,m.y]).join();
  const position=[previous.localActor.x,previous.localActor.y].join();

  G.saveGame();check(G.loadGame(),'장면 중간 불러오기 '+scene);
  const w=world(),h=w.horde,p=w.localActor;
  check(snapshot===w.monsters.map(m=>[m.id,m.hp,m.x,m.y]).join() && position===[p.x,p.y].join(),'교전 좌표·체력·ID 복구');
  G.update(.05);
  check(h.escape.scene===scene && h.party.length===4 && h.active && p.inv.red===inv,'진행·주민·물약 복구');
  if(scene===7) send('escapeDev');
}
enterFight();
{
  const w=world(),h=w.horde,p=w.localActor;
  // Isolated peak-load measurement. Advance waves by killing their actual occupants.
  for(let i=0;i<2;i++) {
    for(const m of w.monsters) if(!m.dead) HordeTrial.hit(p,w,m,m.hp,false,{},null,true);
    G.update(.05);
  }
  const boss=h.byId.get(h.bossId);
  check(boss && !h.reserves && h.active===19,'우두머리 호위');
  boss.hp=boss.max*.51;G.update(.05);check(!h.reserves,'절반 이전');
  boss.hp=boss.max*.5;G.update(.05);check(h.reserves && h.active===25,'절반 증원 6');
  const samples=[];
  for(let i=0;i<400;i++) {
    const before=preciseTime();G.update(.002);samples.push((preciseTime()-before)*1000);
    check(h.active===25,'25마리 유지');
  }
  print('성문 25마리 + 주민 4명 · 400틱 평균 '+(samples.reduce((a,b)=>a+b)/400).toFixed(3)+'ms · 최대 '+Math.max(...samples).toFixed(3)+'ms');
  HordeTrial.hit(p,w,boss,boss.hp,false,{},null,true);G.update(.05);
  check(h.active===0 && w.monsters.every(m=>m.dead) && G.escapeObject(h).label==='건물 세우기','잔병 일괄 정리');
  const rewards=[p.gold,p.mats.weapon,p.gearBag.length,p.inv.red].join();
  G.saveGame();G.loadGame();const loaded=world().localActor;
  check(world().horde.escape.victory && [loaded.gold,loaded.mats.weapon,loaded.gearBag.length,loaded.inv.red].join()===rewards,'보상 한 번');
}

// Isolate the first occurrence of each field event on the production field.
localStorage.setItem('redpotion.fieldHorde','1');
G.newGame('knight','male',{seed:131,defaultField:true});
send('firstField');send('fieldStageNext');
{
  const w=world(),h=w.fieldHorde,p=w.localActor,c=h.camps[4],patrol=h.patrols[0];
  const observe=(x,y)=>{p.x=x;p.y=y;h.refreshGroups(true);G.update(.05);};
  p.inv.red=0;p.inv.fang=5000;
  observe(patrol.x+3,patrol.y);
  check(p.fieldLessons.patrol && p.fieldLessons.weight && p.fieldLessons.low,'순찰·무게·보급');
  const guard=c.groups.flatMap(g=>g.members).find(m=>m.id===c.guardId);
  observe(guard.x+7*c.fx,guard.y+7*c.fy);
  check(p.fieldLessons.sentry && guard.warnUntil>w.t,'첫 보초 예고');
  p.inv.fang=0;p.inv.red=30;
  // Set up wounded guards, then finish them through normal attacks.
  observe(c.x,c.y);
  for(const m of c.groups.flatMap(g=>g.members)) m.hp=1;
  for(let i=0;i<3000 && !p.fieldLessons.camp;i++) {
    const m=c.groups.flatMap(g=>g.members).find(m=>!m.dead);
    if(m) send('attack',{mobId:m.id});
    for(let slot=0;slot<3;slot++) send('fieldSkill',{slot});
    if(p.hp<p.maxhp*.7) send('drink',{kind:'red'});
    G.update(.05);
  }
  check(p.fieldLessons.group && p.fieldLessons.camp,'무리와 군락 전멸');
  G.update(.05);check(p.fieldLessons.bringing,'재료 소지 귀환 전');
  observe(...DATA.FIELD1.spawn);
  check(p.fieldLessons.material && p.fieldLessons.craftPending,'첫 재료 귀환');
  send('knightGear',{op:'viewCraft'});G.update(.05);check(!p.fieldLessons.craftPending,'제작 재강조 방지');
  const keys=['group','camp','sentry','patrol','weight','low'];
  const before=JSON.stringify(p.lessonQueue);
  for(const key of keys) HordeTrial.fieldLesson(p,w,key);
  check(JSON.stringify(p.lessonQueue)===before,'중복 안내 없음');
  G.saveGame();G.loadGame();
  check(keys.concat('material').every(k=>world().localActor.fieldLessons[k]),'들판 안내 7종 저장');
}
