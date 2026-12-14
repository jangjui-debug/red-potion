// game/에서 jsc tools/v156-double-siege.js -- .
const root=arguments[0] || '.', original=load;
globalThis.load=path=>{
  if (!path.endsWith('/js/game.js')) return original(path);
  (0,eval)(readFile(path).replace('  window.GAME = {',
    '  window.probe={stepToward,sightBetween,walkable,invadeTown,resolveThreat,innerArch,cityRaider,gateAllies,commanderFormation,updateGuildDefender,postMembers,updateTownRepairs,castle,townStructure}; window.GAME = {'));
};
load(root+'/tools/headless-engine.js');
function check(value,msg){ if (!value) throw Error(msg); }
GAME.newGame('knight'); GAME.unlockStage(2,true);
const world=GAME.S.world;
function walk(actor,x,y) {
  for(let i=0;i<200;i++){GAME.S.t+=.05;probe.stepToward(actor,x,y,4,.05,world);}
  check(Math.hypot(actor.x-x,actor.y-y)<.2,'아치 통과 '+[actor.x,actor.y,x,y]);
}
walk({x:(DATA.FIELD1.center+5.9),y:(DATA.FIELD1.center-1.1)},(DATA.FIELD1.center+8.5),(DATA.FIELD1.center-4.5));
const sides=['east','south','west','north'],wall=GAME.wallOf(),hero=world.localActor;
const transform=(side,x,y)=>{
  // Rotate a test position about the centre of the four open archways.
  for(let i=0;i<sides.indexOf(side);i++) [x,y]=[2*DATA.FIELD1.center-y,x];
  return [x,y];
};
for (const side of sides) {
  const arch=probe.innerArch(side), gate=probe.castle().gates[side];
  const start=transform(side,(DATA.FIELD1.center+5.9),(DATA.FIELD1.center-1.1)),goal=transform(side,(DATA.FIELD1.center+8.5),(DATA.FIELD1.center-4.5));
  const band=GAME.startSiege([['goblin',gate.x-gate.dx*2,gate.y-gate.dy*2]],{side});
  for (const siege of [false,true]) {
    const m=band.mons[0];m.dead=!siege;
    const actors=[hero,{kind:'adventurer',escortRed:5},{kind:'skeleton'},{kind:'guard'},{id:'guest'}];
    for (const a of actors) {
      [a.x,a.y]=start;a.path=null;
      walk(a,...goal);
    }
  }
  const mob=band.mons[0];mob.dead=false;
  wall.gates[side].hp=0;
  probe.invadeTown(mob,.05,gate,world);
  check(mob.outerIntruder && !mob.intruder && mob.outerLimitAt===world.t+60 && mob.withdrawAt==null,'외성 타이머 '+side);
  for(let i=0;i<140;i++){GAME.S.t+=.05;probe.invadeTown(mob,.05,gate,world);}
  check(!mob.sanctumIntruder && wall.innerGates[side].hp<180 && !mob.withdrawAt,'적 결계 저지·타격 '+side);
  wall.innerGates[side].hp=0;
  for(let i=0;i<100 && !mob.sanctumIntruder;i++){GAME.S.t+=.05;probe.invadeTown(mob,.05,gate,world);}
  check(mob.intruder && mob.sanctumIntruder && mob.withdrawAt===world.t+40,'내성 진입 타이머 '+side);
  const allies=probe.gateAllies(side,wall.gates[side]);
  check(allies.every(a=>Math.hypot(a.x-arch.x,a.y-arch.y)<3),'성문 수비대 2차 진지');
  const unit={orderSide:side},[x,y]=probe.commanderFormation(unit,0,world);
  check(Math.hypot(arch.x-x,arch.y-y)<3 && probe.walkable(x,y),'기동대 2차 진지');
  const knight={traits:['steady'],grade:'normal',lv:5,cls:'knight',hp:30,max:30,x:gate.x,y:gate.y,cd:9,pots:{}};
  for(let i=0;i<120;i++) {GAME.S.t+=.05;probe.updateGuildDefender(knight,side,0,1,wall.gates[side],[],.05);}
  check(Math.hypot(arch.x-knight.x,arch.y-knight.y)<3,'길드 지상조 2차 진지');
  GAME.endSiege('retreat',band);
  wall.gates[side].hp=360;wall.innerGates[side].hp=180;
}
const a={x:(DATA.FIELD1.center+5.5),y:(DATA.FIELD1.center-1.5)},b={x:(DATA.FIELD1.center+7.5),y:(DATA.FIELD1.center-1.5)};
check(!probe.walkable((DATA.FIELD1.center+6.5),(DATA.FIELD1.center-1.5)) && probe.sightBetween(a,b) && probe.sightBetween(b,a),'낮은 담장 양방향 사격');
check(!probe.sightBetween({x:(DATA.FIELD1.center-5.5),y:(DATA.FIELD1.center-15.5)},{x:(DATA.FIELD1.center-5.5),y:(DATA.FIELD1.center-19.5)}),'외성벽 사선 차단');
check(!probe.sightBetween({x:(DATA.FIELD1.center-6.5),y:(DATA.FIELD1.center-4.5)},{x:(DATA.FIELD1.center-1.5),y:(DATA.FIELD1.center-4.5)}),'창고 사선 차단');
Object.assign(hero,{x:DATA.FIELD1.center,y:DATA.FIELD1.center});
GAME.dispatch({type:'move',x:(DATA.FIELD1.center-5.5),y:(DATA.FIELD1.center-5.5)});
check(hero.moveTo.x>=(DATA.FIELD1.center-6) && hero.moveTo.y>=(DATA.FIELD1.center-6) && probe.walkable(hero.moveTo.x,hero.moveTo.y),'창고 뒤 클릭 보정');
const troops=Array.from({length:30},(_,floodIndex)=>({kind:'goblin',floodIndex}));
check(troops.filter(probe.cityRaider).length===10 && ['captain','subBoss'].every(floodRole=>
  !probe.cityRaider({kind:'goblin',floodRole,floodIndex:2})),'본대·분견대 비율과 지휘관');
GAME.applyCastleBench('east','best');
const shooters=probe.postMembers('east');check(shooters.length>0,'사수 배치');
wall.gates.east.hp=0;
for(const shooter of shooters){
  probe.updateGuildDefender(shooter,'east',0,1,wall.gates.east,[],.05,true);
  check(Math.hypot(shooter.x-(DATA.FIELD1.center+5.5),shooter.y-(DATA.FIELD1.center-6.5))<=1 && probe.walkable(shooter.x,shooter.y),'사수 화로 발판');
}
const guard=GAME.townSpots().find(s=>s.id==='guard');
Object.assign(hero,{x:guard.x,y:guard.y,gold:9999});
wall.innerGates.east.hp=0;
const before=hero.gold,job=GAME.repairJobs().find(j=>j.key==='east');
check(GAME.dispatch({type:'orderTownRepair',key:'east'}) && before-hero.gold===job.cost,'일괄 수리 결제');
check(wall.gates.east.repair===48 && wall.innerGates.east.repair===48,'공사 시간 공유');
GAME.saveGame();check(GAME.loadGame(),'수리 저장 복원');
probe.updateTownRepairs(48);
const restored=GAME.wallOf();
check(restored.innerGates.east.hp===DATA.WALL.innerGateHp[restored.lv-1] && restored.gates.east.hp===GAME.gateMax(restored,'east'),'일괄 수리 완료');
restored.innerWallHp=0;restored.innerBreach='west';restored.innerGates.north.hp=17;
const backup=GAME.exportBackup();
check(backup.code.startsWith('RP1:'),'백업 접두어');
GAME.replaceBackup(backup.code);
const copy=GAME.wallOf();
check(copy.innerWallHp===0 && copy.innerBreach==='west' && copy.innerGates.north.hp===17,'내성 파손 위치·잔량 백업 왕복');
for(let lv=1;lv<=5;lv++){
  const old=GAME.readSave();old.walls[1].lv=lv;
  delete old.walls[1].innerGates;delete old.walls[1].innerWallHp;delete old.walls[1].innerBreach;
  localStorage.setItem('red-potion-save-v1',JSON.stringify(old));check(GAME.loadGame(),'옛 내성 데이터 읽기');
  const migrated=GAME.wallOf();
  check(migrated.innerWallHp===DATA.WALL.innerWallHp[lv-1] &&
    sides.every(s=>migrated.innerGates[s].hp===DATA.WALL.innerGateHp[lv-1]),'구버전 단계별 내구도 '+lv);
}
function trial(mode) {
  const env=createGlobalObject();let answer;
  env.arguments=[root,mode,'45','east'];
  env.print=row=>{if(typeof row==='string' && row.startsWith('{')) answer=JSON.parse(row);};
  // Isolate the scenario dispatcher so its quit ends this trial only.
  env.quit=()=>{throw Error('trial-done');};
  try {env.load(root+'/tools/siege-sim.js');} catch(error){if(!String(error).includes('trial-done')) throw error;}
  return answer;
}
const stand=trial('inner-stand');
check(stand.breach && stand.innerBreach==null && stand.captainAt && stand.result==='hold' &&
  stand.start===stand.end && !stand.depotLost,'내성 사수 역전승');
const city=trial('town-damage');
check(city.outerBuildings.length && city.vaultIntact,'시가지 피해·금고 면역');
print('v1.56 네 아치 통행·사선·타이머·후퇴·수리·역전승 통과');
