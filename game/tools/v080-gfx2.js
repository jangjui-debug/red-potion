// game/에서 jsc tools/v080-gfx2.js -- .
const root=arguments[0] || '.';
load(root+'/tools/gfx-engine.js');
function check(ok,msg) { if (!ok) throw Error(msg); }
const cold=boot('off'), absent=boot('absent');
check(offTrace(cold)===offTrace(absent) && cold.eval('gfxCalls===0'),'끔에서 마을·들판·광산 전체 명령과 추가 호출 0');
const engine=boot('high'), run=src=>engine.eval(src);
run(`
  recordDetails=true;
  var p=startTrial('mine',1,1,0,DUNGEON.version), c=GAME.S.cave;
  // Place the existing load test in an open hall so both indoor quality budgets are exercised.
  [p.x,p.y]=c.layout.rooms.find(r=>r.type==='hall').center.map(n=>n+.5);
  GAME.resize(); fightTest.camera(); c.seen.fill(63);
  GAME.S.mons.length=0;
  for (let i=0;i<36;i++) {
    const m=fightTest.dungeonSpawn(i<10?'ogre':'goblin',[p.x+(i%6-3)*.4,p.y+(Math.floor(i/6)-3)*.4],{hp:1,atk:1},false,0);
    m.state='chase'; m.target=p;
  }
  const target=GAME.S.mons[12]; target.state='mazeFuse'; target.fuseLeft=.5; p.target=target;
  fightTest.hurtMon(target,1,{ref:p});
  var flags=['grade','lights','combat','shadows','occlusion','motes'];
  function sample(opts={}) {
    GAME.gfx.set(opts);
    RedPotionGfx.flash(GAME.tiles[0],p.x,p.y,'heavy');
    events.length=0; record=true; GAME.draw(); record=false;
    return GAME.gfx.stats();
  }
`);
const on=run('sample()');
check(on.castMonsters===16 && on.castActors===1 && on.contacts===37,'높음 몬스터 16 / 모든 발밑 '+JSON.stringify(on));
check(on.moteCount>24 && on.moteCount<=80,'높음 입자');
check(run("['ao','cast','feet','mote'].every(k=>events.indexOf(k)>=0 && ['warning','hp','damage'].every(top=>events.lastIndexOf(k)<events.indexOf(top)))"),'자폭 예고·체력·피해 숫자 아래 실제 그리기');
const low=run("sample({quality:'low'})");
check(low.castMonsters===6 && low.castActors===1 && low.castProps===0 && low.moteCount>0 && low.moteCount<=24,'낮음 대상과 입자 상한');
run("sample({quality:'high'})");
const effects={grade:'grade',lights:'dark',combat:'flash',shadows:'cast',occlusion:'ao',motes:'mote'};
for (const [flag,id] of Object.entries(effects)) {
  run("sample({...Object.fromEntries(flags.map(f=>[f,true])),"+flag+":false})");
  for (const [other,event] of Object.entries(effects)) {
    const present=run('events.includes('+JSON.stringify(event)+')');
    check(present===(flag!==other),flag+' 끈 프레임 '+other);
  }
}
run("sample(Object.fromEntries(flags.map(f=>[f,true])))");
const baked=run('GAME.gfx.stats()');
run('GAME.draw(); GAME.draw(); fightTest.refreshDungeonDoors(c,fightTest.dungeonFloorState()); GAME.draw()');
check(run('GAME.gfx.stats().silhouetteBakes')===baked.silhouetteBakes,'같은 장 실루엣 재사용');
check(run('GAME.gfx.stats().floorBakes')===baked.floorBakes && run('GAME.gfx.stats().occlusionUpdates')===baked.occlusionUpdates,'정지·문 상태 불변 때 다시 굽지 않음');
run(`
  const cell=c.layout.rooms[0].center, mark=cell[1]*c.layout.width+cell[0];
  c.bars.set('gfxTest',new Set([mark])); fightTest.refreshDungeonDoors(c,fightTest.dungeonFloorState());
  GAME.draw(); c.bars.delete('gfxTest'); fightTest.refreshDungeonDoors(c,fightTest.dungeonFloorState()); GAME.draw();
`);
check(run('GAME.gfx.stats().updatedCells')===baked.updatedCells+10 && run('GAME.gfx.stats().occlusionUpdates')===baked.occlusionUpdates+2 &&
  run('GAME.gfx.stats().floorBakes')===baked.floorBakes,'창살 열고 닫기 각각 5칸');
run('fightTest.openDungeonFloor(2); GAME.draw(); GAME.draw()');
check(run('GAME.gfx.stats().floorBakes')===baked.floorBakes+1,'다음 층에서 한 번 굽기');
// Exercise sheet coordinates as well as the generated fallback sprites used by the walking bot.
const sheets=boot('high',false,true);
sheets.eval(`
  globalThis.WALK_CLS='lancer'; startTrial('cave',1,80,0,DUNGEON.version); GAME.resize(); fightTest.camera();GAME.S.cave.seen.fill(63);
  GAME.S.mons.length=0;
  const p=GAME.S.p;
  var bear=fightTest.dungeonSpawn('bigbear',[p.x+.6,p.y+.4],{hp:1,atk:1},false,0);
  function cropFrame(t) {
    GAME.S.t=t; frameCrops.length=usedCrops.length=0;record=true;GAME.draw();record=false;
    return frameCrops.length===2 && frameCrops.every(c=>usedCrops.includes(c));
  }
`);
check(sheets.eval('cropFrame(1)'), '실제 몸과 그림자의 시트·행·장 번호 일치');
const nc=sheets.eval('GAME.gfx.stats().silhouetteBakes');
check(sheets.eval('cropFrame(1.16) && cropFrame(1.16)') && sheets.eval('GAME.gfx.stats().silhouetteBakes')>nc,'동작 다음 장 굽기');
const changed=sheets.eval('GAME.gfx.stats().silhouetteBakes');
check(sheets.eval('cropFrame(1)') && sheets.eval('GAME.gfx.stats().silhouetteBakes')===changed,'지난 장으로 돌아가도 재사용');
// The optional legacy video goblin chooses some attacks randomly in the original renderer.
function legacyAttacks(quality,gameRoot=root) {
  const e=boot(quality,false,false,gameRoot);
  return e.eval(`
    const p=startTrial('cave',1,1,0,DUNGEON.version); fightTest.camera();GAME.S.cave.seen.fill(63);
    DATA.FEEL.anim.hdBeast=false; DATA.FEEL.anim.dir8=false; HDANIM.ready=true;
    for (const [key,frames] of Object.entries(HDANIM.frames)) {
      for (const f of frames) f.naturalWidth=HDANIM.meta[key].w;
    }
    GAME.S.mons.length=0;
    for (let i=0;i<20;i++) {
      const m=fightTest.dungeonSpawn('goblin',[p.x+i%5*.3,p.y+Math.floor(i/5)*.3],{hp:1,atk:1},false,0);
      m.state='windup';m.windT=.2;m.target=p;
    }
    let calls=0;const stream=rng(80);Math.random=()=>{calls++;return stream();};
    GAME.draw();
    JSON.stringify([GAME.S.mons.map(m=>m._hdAtk.key),calls,Math.random()])
  `);
}
const legacy=legacyAttacks('off');
check(legacy===legacyAttacks('high') && JSON.parse(legacy)[0].includes('gSteal'),'옛 고블린 공격 장과 난수 순서');
// Test the particle pass directly. Old shake and hit effects legitimately consume random numbers.
run(`
  const view={w:640,h:400,screen:()=>[320,200],toWorld:()=>({x:1,y:1}),walkable:()=>true,scene:{},fx:[],drops:[],lamps:[],shakeX:0,shakeY:0};
  const scene={p:{x:1,y:1},mons:[],t:2,tower:{},region:1};view.towerTorches=[];
  GAME.gfx.set({grade:false,lights:false,shadows:false,occlusion:false,motes:true,combat:true,quality:'high'});
  const saved=Math.random; Math.random=()=>{throw Error('입자 그리기가 게임 난수를 사용함');};
  try {
    const g=document.getElementById('view').getContext('2d');
    record=true;moteAlphas.length=0;RedPotionGfx.draw(g,scene,view);
    var bright=Math.max(...moteAlphas);
    RedPotionGfx.flash(view.scene,1,1,'heavy');moteAlphas.length=0;RedPotionGfx.draw(g,scene,view);
    var dim=Math.max(...moteAlphas);
  } finally {Math.random=saved;record=false;}
`);
check(run('dim>0 && dim<bright'),'전투 광원이 켜지면 입자 감쇠');
const tower=boot('high');
check(tower.eval(`
  Math.random=rng(80); GAME.newGame('knight');
  for (const key of Object.keys(DATA.BUILDINGS)) GAME.S.p.bld[key]=DATA.BUILDINGS[key].cost.length;
  GAME.startTower(); GAME.S.p.x=26.5;GAME.S.p.y=23.5; fightTest.camera();
  GAME.draw(); GAME.draw();
  const stats=GAME.gfx.stats();
  stats.preset==='tower' && stats.floorBakes===1 && stats.occlusionChunks>0 && stats.castProps>0
`),'탑 벽·기둥과 층 캐시');
const preview=boot('high');
preview.eval(`recordDetails=true;window.gfxPreview=true; Math.random=rng(80); localStorage.setItem('red-potion-save-v1','original');
  PIXEL_ENV.whenReady=()=>Promise.resolve();`);
for (const [name,preset] of [['torchRoom','mine'],['bossTell','boss'],['town','town'],['fieldFight','field']]) {
  preview.eval("globalThis.ready=false;globalThis.problem=null; GAME.gfx.demo('"+name+"').then(()=>ready=true,e=>problem=String(e)+' '+e.stack)");
  drainMicrotasks();
  check(preview.eval('ready'),name+' 데모 완료 '+preview.eval('problem'));
  const s=preview.eval("GAME.gfx.stats()");
  check(s.preset===preset,name+' 장소 '+s.preset);
  if (name==='torchRoom') check(s.castProps>=2 && s.castMonsters>=3,'횃불·기둥과 교전 무리');
  if (name==='bossTell') {
    preview.eval("events.length=0;record=true; GAME.draw();record=false");
    check(preview.eval("['ao','cast'].every(k=>events.includes(k) && events.lastIndexOf(k)<events.indexOf('boss'))"),'보스 장판 순서');
  }
  if (name==='town') check(s.lampPools>0,'마을 등불 웅덩이');
  if (name==='fieldFight') {
    check(s.combatLights>0,'정지 타격 섬광');
    preview.eval("var before=GAME.S.t; clock+=5000; globalThis.requestAnimationFrame=()=>{}; GAME.frameOnce(clock); GAME.gfx.set({motes:false})");
    check(preview.eval('GAME.S.t===before && GAME.gfx.stats().combatLights>0'),'설정 전환과 대기 뒤에도 같은 타격 장면');
  }
  preview.eval('GAME.saveGame()');
  check(preview.eval("localStorage.getItem('red-potion-save-v1')")==='original','데모 저장 차단');
}
const walk=renderedWalk('off');
check(renderedWalk('high')===walk && renderedWalk('low')===walk,'켜고 끈 걷기 전투 출력·다음 난수');
print('v0.80 통과 · 끔 추가 호출 0 · 여섯 스위치 · 드리운 몬스터 16 / 6 · 입자 '+on.moteCount+' / '+low.moteCount);
print('같은 장 재사용 · 층당 1회 · 창살 변경당 5칸 · 예고/체력/피해 순서 · 데모 4곳 · 같은 씨앗 '+JSON.parse(walk)[1]+'프레임');
