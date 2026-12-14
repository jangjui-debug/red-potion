// jsc tools/v067-boss.js -- .
const root = arguments[0] || '.';
load(root + '/tools/v062-engine.js');
const dt = .05;
function check(ok, label) { if (!ok) throw Error(label); }
function close(a, b) { return Math.abs(a - b) < 1e-7; }

// Drive the production scheduler one frame at a time. Only the world (walls, HP,
// monster spawning and audiovisual output) is substituted for these part tests.
function arena(phases) {
  const p = { x: 24, y: 24, hp: 200, maxhp: 200, def: 10 };
  const m = { x: 24, y: 24, hp: 1000, max: 1000, homeX: 24, homeY: 24,
    dungeonBoss: { phases, first: 0, interval: 4, basicScale: 1, atk: 20, adds: [['guard']] } };
  const f = { m, phase: 0, age: 0, next: 0, recovery: 0, basic: 100, queue: [], addAt: 0, pools: [] };
  BOSS_PARTS.init(f);
  const hits = [], spawns = [], roars = [], impacts = [];
  const api = { walk: () => true, face() {}, chase() {}, staggered: () => false,
    impact: (shapes, beat) => impacts.push({ shapes, beat, age: f.age }),
    hurt: (amount, from, periodic) => hits.push({ amount, periodic, age: f.age }),
    spawn(kind) { const add = { kind }; spawns.push(add); return add; },
    roar: (_, phase) => roars.push(phase) };
  function step(frames = 1) { for (let i = 0; i < frames; i++) BOSS_PARTS.update(f, p, dt, api); }
  return { f, m, p, api, hits, spawns, roars, impacts, step };
}
function script(...parts) { return { id: parts[0].type, rest: 1, parts }; }
function single(part) { return arena([{ patterns: [script(part)] }]); }
function runUntil(a, done) {
  for (let i = 0; i < 500 && !done(); i++) a.step();
  check(done(), '동작 대기 시간 초과');
}

// Four defended slices lose exactly one defence value, capped independently.
for (const [power, amounts] of [[61,[12,13,13,13]], [220,[24,24,24,24]]]) {
  const a = single({ type: 'flurry', warn: .3, radius: 2, power, beats: [0,.25,.5,.75] });
  a.step(); runUntil(a, () => !a.f.action);
  check(JSON.stringify(a.hits.map(h => h.amount)) === JSON.stringify(amounts), '묶음 방어·한 타 12%');
  check(close(a.hits[3].age - a.hits[0].age,.75), '난타 박자');
  a.f.basic = 0; a.step(19);
  check(!a.f.action && a.hits.length === 4, '마지막 앞발 뒤 확정 빈틈');
}
{
  const a = single({ type: 'flurry', warn: .2, radius: 2, power: 11, beats: [0,.2,.4,.6] });
  a.step(); runUntil(a, () => !a.f.action);
  check(a.impacts.length === 4 && a.hits.reduce((sum,h) => sum+h.amount,0) === 1, '높은 방어에서도 묶음 총 피해 보존');
}
for (const type of ['slam','sweep','marks']) {
  const a = single({ type, warn: .3, radius: 2.5, power: 300 });
  a.step(); a.step(5);
  check(!a.hits.length && a.f.action.circles.length === (type === 'marks' ? 3 : 1), type + ' 예고');
  a.step();
  check(a.hits.length === 1 && a.hits[0].amount === 56, type + ' 단발 28%');
}
for (const [wall, target, expected] of [[32,30.4,2],[27,26.3,2],[27,28,0],[24,24,0]]) {
  const a = single({ type: 'return', warn: .2, length: 7.5, width: .8, power: 30 });
  a.p.x = target; a.api.walk = (x, y) => x <= wall && y <= wall;
  a.step(); const length = a.f.action.lane.length;
  check(length <= wall-24+1e-9 && length > Math.min(7.5,wall-24)-.11, '돌진 벽 길이');
  runUntil(a, () => !a.f.action);
  check(close(a.m.x,24) && close(a.m.y,24) && a.hits.length === expected, '왕복 원점·구간당 한 타');
}
{
  const a = single({ type: 'impact', warn: .4, radius: 1.2, count: 3, linger: 5, tickPower: 3, power: 44 });
  a.step(); a.p.x += 6; a.step(8);
  check(!a.hits.length && a.f.pools.length === 3 && a.f.pools.every(s => s.life === 5), '자루 좌표 고정·잔류 5초');
  a.p.x = 24.9; a.p.y = 24.35; a.step(20);
  check(a.hits.length === 1 && a.hits[0].periodic && a.hits[0].amount === 3, '겹친 두 자루에서 틱 한 번');
}
{
  const a = arena(DUNGEON.definitions.lookout.boss.phases);
  a.m.hp = 650; a.f.next = 0; a.step(14);
  runUntil(a, () => a.f.action?.type === 'impact');
  const first = a.f.action;
  check(Math.hypot(first.circles[0].x-24,first.circles[0].y-24)-first.circles[0].r >= 2.5, '포격 근거리 안전');
  a.p.x = 29; runUntil(a, () => a.f.action !== first);
  const second = a.f.action;
  check(second.circles[0].x === 29 && !a.f.pools.length, '두 번째 포탄의 새 예고');
  a.p.x = 30.5; runUntil(a, () => a.f.action !== second);
  check(!a.hits.length && !a.f.pools.length && a.f.action.circles[0].x === 30.5, '포탄 세 개가 각각 위치 고정');
  runUntil(a, () => !a.f.pattern);
  check(a.hits.length === 1 && a.f.pools.length === 3 && a.f.recovery > .5, '일제 착화 뒤 장전');
}
{
  const a = arena(DUNGEON.definitions.cave.boss.phases);
  a.m.hp = 650; a.step();
  runUntil(a, () => a.f.pattern?.id === 'sacks');
  check(!a.spawns.length && a.f.action.circles.length === 3, '2페이즈 호위는 폭발을 기다림');
  runUntil(a, () => a.spawns.length > 0);
  check(a.f.pools.length === 3, '화약 자루 뒤 호위 도착');
}
{
  const a = arena(DUNGEON.definitions.watch.boss.phases);
  a.m.hp = 300; a.step();
  const phase = a.m.dungeonBoss.phases[2];
  check(a.f.phase === 2 && close(a.f.roar,.6), '두 체력선을 건너 3페이즈');
  a.step(12);
  check(!a.f.action && a.roars.join() === '2', '0.6초 포효 한 번');
  a.f.last = 'head'; runUntil(a, () => a.f.action?.type === 'flurry');
  const action = a.f.action; runUntil(a, () => action.index === 3);
  check(a.impacts.every(i => i.beat > 0), '처음 세 앞발에 낙석 없음');
  runUntil(a, () => !a.f.action);
  check(a.impacts.length === 5 && a.impacts[4].beat === 0 && close(a.impacts[3].age,a.impacts[4].age), '네 번째 앞발에만 낙석');
  check(close(a.f.next-a.f.age,3) && a.f.recovery === phase.patterns[1].rest, '3페이즈 간격 25% 단축·빈틈');
  runUntil(a, () => !!a.f.pattern);
  check(a.f.pattern.id === 'head' && a.roars.length === 1, '패턴 반복 방지');
}
{
  const a = arena(DUNGEON.definitions.den.boss.phases);
  a.m.hp = 300; a.step(); a.f.next = 0;
  runUntil(a, () => a.f.action?.type === 'return');
  check(a.f.pattern.parts[1].beats.length === 4, '늑대 3페이즈 왕복 후 네 번 물기');
  const guard = a.api.spawn('guard');  // A wave summon does not consume a refill slot.
  for (let i = 0; i < 650; i++) a.step();
  check(a.f.reinforcements.length === 4 && a.spawns.length === 5 && !guard.dead, '늑대 충원 동시 네 마리');
  a.f.reinforcements[0].dead = a.f.reinforcements[1].dead = true;
  a.f.refillAt = a.f.age - 100; a.step(2);
  check(a.spawns.length === 6 && a.f.reinforcements.length === 3 && !a.f.queue.length, '밀린 회차를 버리고 한 마리 충원');
}

// Real dungeon entry, damage, drops and exit. Keep the old fight reference so
// discarding the scene alone cannot make the cleanup assertion pass.
for (const reason of ['victory','death','exit']) {
  const p = startTrial('cave',5,67,0,63), f = GAME.S.cave.fight, m = f.m;
  fightTest.hurtMon(m,m.max*.71);
  fightTest.updateMon(m,dt);
  const hp = m.hp; fightTest.hurtMon(m,1);
  check(f.phase === 2 && m.hp === hp-1 && f.roar > 0, '실전 포효 중에도 피격');
  f.roar = 0; f.refillAt = 0; fightTest.updateMon(m,dt);
  const add = f.reinforcements[0];
  check(GAME.S.mons.includes(add) && add.dungeonAdd, '실전 충원 생성');
  const before = JSON.stringify([p.gold,p.xp,p.kills,p.mats,p.inv]);
  fightTest.killMon(add);
  check(JSON.stringify([p.gold,p.xp,p.kills,p.mats,p.inv]) === before, '충원 격파 보상 없음');
  f.refillAt = 0; fightTest.updateMon(m,dt);
  const live = f.reinforcements[0];
  f.pools.push({ x:p.x,y:p.y,r:2,life:4,power:3 }); f.poolTick = 0;
  if (reason === 'victory') fightTest.hurtMon(m,m.hp);
  if (reason === 'exit') GAME.exitCave();
  if (reason === 'death') { p.hp = 1; fightTest.updateMon(m,dt); check(p.dead,'실전 장판 사망'); }
  check(live.dead && !GAME.S.mons.includes(live) && !f.reinforcements.length && !f.pools.length && !f.action && !f.queue.length, reason + ' 전투 잔류물 정리');
}
{
  globalThis.WALK_CLS = 'berserker';
  const p = startTrial('cave',5,67,1,63), f = GAME.S.cave.fight, m = f.m;
  const ally = GAME.guildMembers(GAME.escortParty())[0];
  p.x = ally.x = m.x; p.y = ally.y = m.y;
  const skeleton = { x:p.x, y:p.y, hp:30 };
  GAME.S.skels.push(skeleton);
  const hp = p.hp, allyHp = ally.hp, oldSound = GAME.SFX.hurt;
  let sounds = 0; GAME.SFX.hurt = () => sounds++;
  f.pools.push({x:p.x,y:p.y,r:1,power:3,life:2}); f.poolTick = 0;
  fightTest.updateMon(m,dt);
  check(p.hp === hp-3 && !p.hitT && !p.tech.blood && !sounds && ally.hp === allyHp && skeleton.hp === 30,
    '잔류 틱은 주인공 체력만 감소');
  check(f.action.type === 'basic', '실전 평타 시작');
  f.action.remaining = .1;
  check(GAME.parryTime(m) > 0, '평타 맞받아치기 창');
  f.action = null; f.next = 0; fightTest.updateMon(m,dt);
  f.action.remaining = .1;
  check(GAME.parryTime(m) === 0, '특수기 맞받아치기 창 닫힘');
  GAME.SFX.hurt = oldSound;
  delete globalThis.WALK_CLS;
}
{
  const p = startTrial('watch',5,67,0,63), f = GAME.S.cave.fight;
  f.next = 0; fightTest.updateMon(f.m,dt);
  const labels = [], original = context.fillText;
  context.fillText = txt => labels.push(txt);
  GAME.draw();
  context.fillText = original;
  check([f.m.d.name, '70%', '35%'].every(t => labels.includes(t)), '캔버스 보스 이름·체력 눈금');
}
{
  const p = startTrial('lookout',5,67,0,63), c = GAME.S.cave, m = c.fight.m;
  let strayHit = false;
  fightTest.classShot('crossbolt',m,() => { strayHit = true; },p);
  fightTest.classShot('crossbolt',m,() => fightTest.hurtMon(m,m.hp),m);
  GAME.update(dt);
  check(c.victory && !strayHit, '앞선 화살이 처치하면 비행 중인 다른 투사체도 정리');
}
for (const [key, first, second] of [
  ['fort','sweep','ring'], ['crypt','marks','soul'], ['mine','sweep','lines'], ['spire','sweep','lines']
]) {
  const p = startTrial(key,7,67,0,63), f = GAME.S.cave.fight, b = f.m.dungeonBoss;
  p.x = f.m.x; p.y = f.m.y; f.next = 0;
  fightTest.updateMon(f.m,dt);
  const a = f.action, hp = p.hp;
  check(b.phases.length === 3 && a.type === first && a.remaining === a.part.warn, key + ' 첫 페이즈 예고');
  while (f.action === a) fightTest.updateMon(f.m,dt);
  check(hp-p.hp === Math.min(a.part.power-p.def,Math.floor(p.maxhp*(a.part.cap ?? .28))) && f.recovery > 0, key + ' 첫 타격과 빈틈');
  f.next = f.recovery = 0; fightTest.updateMon(f.m,dt);
  check(f.action.type === second, key + ' 두 번째 패턴');
  f.m.hp = f.m.max*.69;
  for (let i=0; i<500 && !f.roar; i++) fightTest.updateMon(f.m,dt);
  check(f.phase === 1 && close(f.roar,.6) && (key === 'crypt' ? f.opening?.id === 'shield' :
    f.queue.join() === b.adds[0].join()), key + ' 예고 완료 뒤 포효·페이즈 전환');
}
print('v0.67 부품 판정·전환·충원·정리 및 서·북 보스 4종 새 경로 통과');
