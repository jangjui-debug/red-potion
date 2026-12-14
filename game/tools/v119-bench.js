// game/에서 jsc tools/v119-bench.js -- .
const root = arguments[0] || '.', baseLoad = load;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return baseLoad(path);
  (0,eval)(readFile(path).replace('  window.GAME = {',
    '  window.probe119 = {hurtPlayer, spawnMon, basicAttack, castle};\n  window.GAME = {'));
};
load(root+'/tools/headless-engine.js');
globalThis.load = baseLoad;
function check(ok, message) { if (!ok) throw Error(message); }
function fresh(cls = 'knight') {
  Math.random = rng(119);
  GAME.newGame(cls);
  return GAME.S.p;
}
{
  const p = fresh(), before = JSON.stringify(p);
  GAME.applyGearBench(); GAME.applyCastleBench('west');
  GAME.applyGearBench('none'); GAME.applyCastleBench('east','none');
  check(JSON.stringify(p) === before, '무세팅 상태 보존');
  for (const [lv, tiers] of Object.entries(DATA.GEAR_BENCH)) {
    p.lv = Number(lv);
    for (const [tier,cfg] of Object.entries(tiers)) {
      GAME.applyGearBench(tier);
      check(p.gear.weapon.lv === cfg.w && p.gear.armor.lv === cfg.a, '장비 '+lv+tier);
      check(GAME.potHeal('red') === [6,7,8,10,11,12][cfg.conc]+cfg.mastery && p.up.combo === cfg.combo, '연금 '+lv+tier);
      check(p.atk === 14+2*(lv-1)+cfg.smithy+DATA.GEAR.weaponBonus(cfg.w) &&
        p.def === 5+(lv-1)+DATA.GEAR.armorBonus(cfg.a), '기사 능력치 '+lv+tier);
    }
  }
  p.lv = 9; GAME.applyGearBench('normal');
  check(p.gear.weapon.lv === 2 && !p.cross.conc5 && !p.up.redMastery, '중간 레벨·하향 교체');
  p.lv = 8; GAME.applyGearBench('best');
  check(p.aspd === 2.30 && p.speedTier === 5, '대장간 조기 공속');
}
for (const cls of ['mage','wizard']) {
  const p = fresh(cls);
  p.lv = 15;
  Object.assign(p.regions.steppe,{open:true,arrived:true,campFound:true});
  check(cls === 'mage' ? GAME.takeCoach('steppe') : GAME.travel(2,false,true), '지역 이동');
  p.inv.blue = 0; GAME.applyGearBench('normal');
  check(p.inv.blue === 15 && p.bld.smithy === 2 && p.cross.smithy3r1 && p.cross.smithy3r2 &&
    p.atk === p.c.base.atk+14*p.c.grow.atk+3+GAME.gearAtk() && GAME.potHeal('red') === 11, '이동 뒤 교차 강화·파랑');
}
for (const [side,bench] of Object.entries(DATA.CASTLE_BENCH)) {
  const p = fresh();
  GAME.unlockStage(2,true); p.lv = bench.lv;
  for (const tier of ['best','poor','normal']) {
    const cfg = bench[tier];
    GAME.applyCastleBench(side,tier);
    const w = GAME.wallOf(), g = GAME.guildOf();
    check(w.lv === cfg.wallLv && w.gates[side].hp === GAME.gateMax(w,side), '성벽 '+side+tier);
    const slots = {east:[4,5,0], south:[6,7,2], west:[8,9,1], north:[10,11,3]}[side];
    const defs = slots.map(i=>GAME.defsOf()[i]).filter(Boolean).map(d=>[d.t,d.lv]);
    const grades = g.posts.filter(Boolean).map(id=>g.roster.find(a=>a.id===id).grade);
    check(JSON.stringify(defs) === JSON.stringify(cfg.defs) && JSON.stringify(grades) === JSON.stringify(cfg.shooters) &&
      g.roster.length === grades.length, '포대·사수 교체 '+side+tier);
  }
}
for (const kind of ['ordinary','intruder','flood']) {
  const p = fresh(), gate = probe119.castle().gates.east;
  Object.assign(p,{x:gate.x+4,y:gate.y,lv:5,maxhp:182,hp:182});
  const m = probe119.spawnMon('goblin',p.x+.8,p.y);
  Object.assign(m,{siege:{side:'east'}, intruder:kind==='intruder', flood:kind==='flood'});
  probe119.hurtPlayer(20,m);
  check(!p.reboundUntil,'상한 바로 아래');
  probe119.hurtPlayer(999,m);
  check(p.hp === 141,'단발 상한 '+kind);
  GAME.S.t += .5;
  p.inv.orange = 1;
  check(GAME.drink('orange') && p.reboundStep === .35,'0.5초 주황 '+kind);
  const before = p.stk || 0;
  probe119.basicAttack(m);
  check(!p.reboundStep && p.stk === before+2,'받아넘기기 말뚝 '+kind);
}
{
  const p = fresh(), gate = probe119.castle().gates.east;
  Object.assign(p,{x:gate.x+4,y:gate.y,maxhp:182,hp:182});
  const arrow = {siege:{side:'east'}, d:{range:4}, x:p.x+4, y:p.y};
  for (let i=0;i<3;i++) probe119.hurtPlayer(999,arrow);
  check(p.hp === 182-32,'원거리 같은 시각 18%');
  GAME.S.t += .05; probe119.hurtPlayer(999,arrow);
  check(p.hp === 129,'다음 시각 단발 12%');
  probe119.hurtPlayer(40,arrow,true);
  check(p.hp === 89,'주기 피해 독립');
}
print('v1.19 표준 장비·성·지역 이동·공성 단발 및 동시 상한·주황 받아넘기기 통과');
