// game/에서 jsc tools/v077-gfx.js -- .
const root = arguments[0] || '.';
const check = (ok, msg) => { if (!ok) throw Error(msg); };

load(root+'/tools/gfx-engine.js');
const without = offTrace(boot('absent'));
check(offTrace(boot('off')) === without, '끔과 gfx 미탑재의 전체 들판·광산 그리기 명령');
const switches = boot('high');
switches.eval("GAME.gfx.set({grade:false,lights:false,combat:false,shadows:false,occlusion:false,motes:false})");
check(offTrace(switches) === without, '여섯 스위치를 끈 전체 그리기 명령');

const e = boot('off');
function run(source) { return e.eval(source); }
run(`Math.random=rng(77); GAME.newGame('knight'); GAME.resize(); GAME.draw();`);
check(run('gfxCalls === 0 && gradients === 0'), '끔으로 시작한 첫 프레임');
run("GAME.gfx.set({quality:'high',shadows:false,occlusion:false,motes:false});");
const baked = run('gradients');
check(baked > 0, '빛 그림 굽기');
const places = run(`
  const seenPlaces = [];
  function capturePlace() { GAME.draw(); seenPlaces.push(GAME.gfx.stats().preset); }
  const town = DATA.FIELD1.town;
  Object.assign(GAME.S.p,{x:town.x0+3,y:town.y0+3}); capturePlace();
  Object.assign(GAME.S.p,{x:town.x1+2,y:town.y1+2}); capturePlace();
  GAME.unlockStage(2,true); GAME.S.p.x=2; capturePlace();
  for (const k of Object.keys(DUNGEON.definitions)) {
    startTrial(k,1,1,0,DUNGEON.version); fightTest.camera(); capturePlace();
  }
  startTrial('cave',DUNGEON.definitions.cave.floors,1,0,DUNGEON.version);
  fightTest.camera(); capturePlace();
  GAME.newGame('knight');
  for (const key of Object.keys(DATA.BUILDINGS)) GAME.S.p.bld[key]=DATA.BUILDINGS[key].cost.length;
  GAME.startTower(); capturePlace();
  GAME.newGame('knight'); GAME.S.p.bossWin1=true; GAME.enterPass(true); GAME.exitPass(2);
  Object.assign(GAME.S.p,{x:22,y:22}); capturePlace();
  seenPlaces.join(',')
`);
check(places === run("['town','field','wide',...Object.keys(DUNGEON.definitions),'boss','tower','highland'].join(',')"),'장소별 프리셋 '+places);

run(`
  var hero=startTrial('cave',1,1,0,DUNGEON.version);
  fightTest.camera();
  var mob=fightTest.dungeonSpawn('goblin',[hero.x+.5,hero.y+.5],{hp:1,atk:1},false,0);
  mob.state='mazeFuse'; mob.fuseLeft=.5; hero.target=mob; mob.raid=false;
  fightTest.hurtMon(mob,1,{ref:hero});
  record=true; events.length=0; GAME.draw(); record=false;
`);
const order = run("Array.from(new Set(events)).join(',')");
check(order.startsWith('dark,') && ['warning','damage','hp'].every(k=>order.includes(k)), '실제 그리기 순서 '+order);
run("GAME.gfx.set({grade:false,lights:false,combat:false,shadows:false,occlusion:false,motes:false}); gfxCalls=0; GAME.draw();");
check(run('gfxCalls===0'), '개별 스위치를 전부 끈 화면');

for (const [quality,limit] of [['high',8],['low',4]]) {
  run(`
    GAME.gfx.set({quality:'${quality}',combat:true});
    mob.state='idle'; GAME.S.mons.length=0;
    for (let i=0;i<50;i++) RedPotionGfx.flash(GAME.tiles[0],hero.x+(i%8)-3,hero.y+Math.floor(i/8)-3,'hit');
    GAME.draw();
  `);
  check(run('GAME.gfx.stats().combatLights')===limit, quality+' 타격 50번 상한');
  run("clock+=125; GAME.draw();");
  check(run('GAME.gfx.stats().combatLights===0'), '타격 감쇠');
  run("for (let i=0;i<50;i++) RedPotionGfx.flash(GAME.tiles[0],hero.x+i*.001,hero.y,'heavy'); GAME.draw();");
  check(run('GAME.gfx.stats().combatLights===1'), '가까운 광원 병합');
  run("clock+=125; GAME.draw();");
}
check(run("JSON.parse(localStorage.getItem('rp_gfx1')).quality === 'low'"), '화면 설정 별도 저장');
run(`
  GAME.gfx.set({quality:'high',lights:true,combat:true});
  startTrial('cave',DUNGEON.definitions.cave.floors,1,0,DUNGEON.version);
  const fight=GAME.S.cave.fight;
  fight.action={type:'slam',remaining:.5,warn:1,circles:[{x:fight.m.x,y:fight.m.y,r:2}]};
  fightTest.camera(); events.length=0; record=true; GAME.draw(); record=false;
`);
check(run("events.indexOf('dark')>=0 && events.indexOf('boss')>events.indexOf('dark')"),'보스 예고 장판 순서');

run(`
  GAME.gfx.set({quality:'low',grade:false,lights:false,combat:true});
  var drinker=startTrial('cave',1,1,0,DUNGEON.version);
  fightTest.camera(); events.length=0; record=true;
  for (const kind of ['red','red','orange']) {
    // v1.14 수동 음용 간격을 지킨 세 번의 광원 갱신.
    GAME.S.t+=DATA.POTIONS.red.minGap; drinker.hp=1; drinker.inv[kind]=1; GAME.drink(kind); GAME.draw();
  }
  record=false;
`);
check(run("events.join(',')==='#ff3654,#ff3654,#ff9144' && GAME.gfx.stats().combatLights===1"),
  '물약 연타는 몸에 한 광원, 마지막 병 색으로 갱신');
check(run('gradients')===baked,'반복 프레임·품질 전환 때 그라디언트를 다시 만들지 않음');
check(boot(null,true).eval('GAME.gfx.stats().quality')==='low','터치 기본값');
check(boot(null).eval('GAME.gfx.stats().quality')==='high','PC 기본값');

const wizardOff = renderedWalk('off','wizard');
for (const quality of ['high','low','absent']) {
  check(renderedWalk(quality,'wizard') === wizardOff, '마법 화살·불덩이 그리기와 전투 결과 '+quality);
}
const off = renderedWalk('off');
check(renderedWalk('high')===off && renderedWalk('absent')===off, '같은 씨앗 걷기·전투 결과와 다음 난수');
print('v0.77 통과 · 끔 0회 · 프리셋 '+places+' · 광원 50개 → 높음 8 / 낮음 4 / 근접 1 · 그라디언트 재생성 0');
print('그리기 순서 '+order+' · 같은 씨앗 걷기 '+JSON.parse(off)[1]+'프레임 · 전투 결과와 다음 난수 일치');

// Optional CPU measurement with the recording canvas. It does not rasterize any pixels.
if (arguments[1] === 'bench') {
  for (const quality of ['low','high']) {
    const engine = boot(quality);
    print(engine.eval(`
      const hero=startTrial('mine',1,1,0,DUNGEON.version);
      fightTest.camera(); GAME.resize();
      for (let i=0;i<24;i++) GAME.drops.push({kind:'gold',t:1,x:hero.x+i%6-3,y:hero.y+Math.floor(i/6)-2});
      performance.now=()=>preciseTime()*1000;
      for (let frame=0;frame<180;frame++) {
        for (let i=0;i<8;i++) RedPotionGfx.flash(GAME.tiles[0],hero.x+i%4-2,hero.y+Math.floor(i/4)-1,'hit');
        GAME.draw();
      }
      JSON.stringify(GAME.gfx.stats())
    `));
  }
}
