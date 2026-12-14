// game/에서 jsc tools/v116-commander1.js -- .
const root=arguments[0] || '.', originalLoad=load;
globalThis.load=path=>{
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  (0,eval)(readFile(path)
    .replace('const dungeon = curMapRegion', 'window.pathCalls++; const dungeon = curMapRegion')
    .replace('  window.GAME = {','  window.probe={updateCommander,commanderRoutes,castle,hurtAlly,guildAttack,updateDefenses,recordGateHit,guardTarget,walkable};\n  window.GAME = {'));
};
load(root+'/tools/headless-engine.js');
function check(ok,message) { if (!ok) throw Error(message); }
const state=()=>GAME.commanderState();
function fresh() {
  Math.random=rng(117); GAME.newGame('knight'); GAME.unlockStage(2,true);
  Object.assign(GAME.S.p,{lv:5,x:DATA.FIELD1.center,y:DATA.FIELD1.center});
  GAME.S.mons.length=0;
}
function tick(seconds) {
  for (let i=0;i<Math.round(seconds*20);i++) {
    GAME.S.t+=.05;
    probe.updateCommander(.05);
  }
}
function invade(side,kinds) {
  const g=probe.castle().gates[side];
  return GAME.startSiege(kinds.map(kind=>[kind,g.x+12*g.dx,g.y+12*g.dy]),{side});
}
window.pathCalls=0;
fresh();
const roads=probe.commanderRoutes();
check(window.pathCalls===4 && Object.values(roads).every(r=>r.length>5 && r.slice(1).every(([x,y])=>probe.walkable(x,y))), '네 문 미리 계산한 보행로');
for (let lv=1;lv<=5;lv++) {
  GAME.wallOf().lv=lv;
  tick(.05);
  const c=state();
  check(c.alive===[6,6,8,8,10][lv-1] && c.reserve===c.total,'성벽 단계별 정원');
  check(c.units.filter(u=>u.subkind==='guest').length===(lv<3 ? 2 : 3),'지원 모험가 수');
  check(c.units.every(u=>u.max===DATA.COMMANDER[u.subkind].hp[lv-1]),'단계별 최대 체력');
  check(Object.values(GAME.wallOf().gates).every(g=>g.allies.length===2),'문당 고정 파수병');
}
fresh();
const east=invade('east',['goblin','goblin','goblin']);
tick(6);
check(state().assigned.east===4 && state().reserve===2,'단독 침공');
const guard=state().units[0], gate=probe.castle().gates.east;
GAME.S.p.x=gate.x; GAME.S.p.y=gate.y+.6;
tick(1);
for (const u of state().units.filter(u=>u.orderSide)) {
  check(!u.moving && Math.hypot(u.x-gate.x,u.y-gate.y)<=2.40001 && Math.abs(u.y-GAME.S.p.y)>=.6999,'성문 한계와 주인공 정면 확보');
}
for (const role of ['subBoss','captain']) {
  const m=east.mons[0];
  Object.assign(m,{x:guard.x,y:guard.y,hp:4,floodRole:role});
  tick(2);
  check(m.hp===1 && !m.dead,'기동대 보스 체력 잠금 '+role);
}
Object.assign(east.mons[0],{floodRole:'grunt',hp:100,x:gate.x+12});
const south=invade('south',['goblin']);
tick(2.1);
check(state().assigned.east===4 && state().assigned.south===2,'두 문 3 대 1 비율 배분');
invade('west',['goblin','goblin']);
tick(2.1);
check(state().assigned.east===3 && state().assigned.west===2 && state().assigned.south===1,'세 문 3 대 2 대 1 배분');
for (const sg of [...GAME.S.sieges]) GAME.endSiege('retreat',sg,false);
tick(9);
check(state().reserve===6 && state().units.every(u=>!u.moving && Math.max(Math.abs(u.x-(DATA.FIELD1.center-2.5)),Math.abs(u.y-(DATA.FIELD1.center+3.5)))<=1.1 && probe.walkable(u.x,u.y)),'중간 재지시 및 전원 광장 복귀');
check(window.pathCalls===4,'전투 중 기동대 길찾기 호출 없음');

fresh();
const sg=invade('east',['goblin','rockGob']);
sg.outbreak={reinforced:true,waves:[]};
const slot=probe.castle().slots[4], [melee,ranged]=sg.mons;
for (const [i,m] of sg.mons.entries()) Object.assign(m,{x:slot.x+2+i,y:slot.y,hp:500,max:500,floodRole:'grunt'});
const post={x:slot.x,y:slot.y,cls:'archer',grade:'normal',lv:5,hp:100,cd:0};
probe.guildAttack(post,sg.mons,.05,true,false,gate,0,null);
check(ranged.hp<500 && melee.hp===500,'성벽 사수 원거리병 우선');
GAME.defsOf()[4]={t:'archer',lv:1,hp:60};
const before=ranged.hp;
probe.updateDefenses(.05,GAME.S.siegeDefense,sg.mons);
check(ranged.hp<before && melee.hp===500,'궁수탑 원거리병 우선');
probe.recordGateHit(GAME.wallOf().gates.east,30);
tick(.05);
check(state().weights.east===2.35 && state().danger.east===9.5,'원거리병 무게·포대 유무·최근 피해');
tick(4.2);
check(state().danger.east===1.5,'3초 피해 만료');
const u=state().units[0], inventory=JSON.stringify(GAME.S.p.inv);
probe.hurtAlly(u,1e4);
tick(1);
GAME.saveGame();
const save=GAME.readSave(), packed=save.walls[1].commander.units;
check(save.v===16 && packed[0].hp===0 && packed[0].respawn===44 && packed[1].side==='east','기동대 저장');
check(GAME.loadGame() && state().units[0].respawn===44 && state().units[1].orderSide==='east','재개 시 배정·부활 시간');
tick(43.9);
check(state().units[0].hp===0,'부활 대기');
tick(.15);
check(state().units[0].hp===state().units[0].max && Math.max(Math.abs(state().units[0].x-(DATA.FIELD1.center-2.5)),Math.abs(state().units[0].y-(DATA.FIELD1.center+3.5)))<=1.1 &&
  JSON.stringify(GAME.S.p.inv)===inventory,'광장 부활·물약 보존');
delete save.walls[1].commander;
localStorage.setItem('red-potion-save-v1',JSON.stringify(save));
check(GAME.loadGame() && state().alive===6 && state().reserve===6,'기존 v15 기본 생성');
fresh();
const alarm=invade('north',['goblin']);
alarm.outbreak={reinforced:true,waves:[]};
alarm.mons.length=0;
tick(.05);
check(state().weights.north===12 && state().assigned.north===4,'출현 전 경보에 선발 배정');
const force=invade('east',['goblin','rockGob','goblin','goblin','goblin','goblin','goblin']);
force.outbreak={reinforced:true,waves:[]};
for (const m of force.mons) Object.assign(m,{floodRole:'grunt',x:gate.x+5,y:gate.y,hp:500});
force.mons[2].veteran=true;
force.mons[3].floodRole='subBoss';
force.mons[4].elite=true;
force.mons[5].dead=true;
force.mons[6].fleeLeft=1;
tick(2.1);
check(Math.abs(state().weights.east-17.35)<1e-8 && state().danger.east===27.5,'가중치와 무방비 원거리·보스 압박');
const firstDefenders=state().units.filter(u=>u.orderSide==='east');
GAME.wallOf().gates.east.hp=0;
Object.assign(force.mons[0],{outerIntruder:true,x:(DATA.FIELD1.center+8.4),y:(DATA.FIELD1.center-0.5)});
tick(6);
check(firstDefenders.length>0 && firstDefenders.every(u=>!u.moving && Math.abs(u.x-(DATA.FIELD1.center+8.4))<.2) &&
  force.mons[0].hp<500 && force.mons[1].hp===500,'돌파 후 안쪽에서 침입자 요격');
tick(4);
check(state().units.filter(u=>u.orderSide==='east').every(u=>!u.moving && Math.abs(u.x-(DATA.FIELD1.center+8.4))<.2),'후속 증원도 돌파된 문 안쪽에 도착');
print('기동대 정원·배분·경로·전투·위험도·표적·저장·부활 통과');
