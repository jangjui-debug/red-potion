// From the project root: jsc game/tools/siege-sim.js -- game [all|single|pilot|pilot-all|check|guild|dispatch]
// v1.14 빨강 홀드 0.26초, 수동 입력은 실제로 마실 수 있는 시각에 보낸다.
// Horde modes: horde [first seed] [side], stress, perf.
// Facility comparison: facilities [first seed] [all|side] [count] [json]. Paired north cauldron test: facilities-herb.
// Guild comparison: posts [first seed] [all|side] [ground|guards] [damage fraction] [json].
// Add a hero class after the side in outbreak-hero mode (default: knight).
// Individual fronts: outbreak|outbreak-hero|collapse|town-damage|outbreak-guild|pressure [seed] [side].
// The engine runs with a headless DOM. The default test opens eight nests together.
const root = typeof arguments !== 'undefined' && arguments[0] || '.';
const testingFort = ['fortify','stress','check'].includes(arguments[1]);
const guardCombatUntil = new WeakMap();
let reflection = 0, captainSpikeDeaths = 0;
if (testingFort) {
  const original = load;
  globalThis.load = path => {
    if (!path.endsWith('/game.js')) return original(path);
    const source = readFile(path)
      .replace("facilityHit(target,spec.damage,ally.kind==='mobileGuard');",
        "if (ally.kind==='mobileGuard') guardCombatUntil.set(target,S.t+spec.every); $&")
      .replace('  window.GAME = {', `
      const applySpikeHit = spikeHit;
      spikeHit = (m, damage) => {
        const before = m.hp;
        applySpikeHit(m, damage);
        reflection += before - Math.max(0, m.hp);
        if (m.floodRole === 'captain' && m.dead) captainSpikeDeaths++;
      };
      window.GAME = { walkable,`);
    (0,eval)(source);
  };
}
load(root + '/tools/headless-engine.js');
const sides = ['east', 'south', 'west', 'north'];
const dt = 1 / 60;
const assert = (condition, message) => { if (!condition) throw Error(message); };
const step = seconds => { for (let i = 0; i < Math.ceil(seconds / dt); i++) GAME.update(dt); };
const town = DATA.FIELD1.town;
const middle = (town.x0 + town.x1 + 1) / 2, edge = town.x1 + 1;
const gates = {
  east: [edge, middle, 1, 0, 5], south: [middle, edge, 0, 1, 7],
  west: [town.x0, middle, -1, 0, 9], north: [middle, town.y0, 0, -1, 11],
};

function cleanField(seed, cls = 'knight') {
  Math.random = rng(seed);
  GAME.newGame(cls,undefined,{seed});
  GAME.unlockStage(2, true);
  const { p } = GAME.S;
  p.gold = 1000;
  p.autoPot = p.chain = false;
  [p.x, p.y] = [middle, middle];
  GAME.S.mons.length = 0;
  return { p, w: GAME.wallOf() };
}

function checkRules() {
  let { p, w } = cleanField(451);
  const east = GAME.startSiege([['goblin', edge + .65, middle]], { side: 'east', test: false });
  const south = GAME.startSiege([['goblin', middle, edge + .65]], { side: 'south', test: false });
  assert(!GAME.sideLocked('east'), '행진·공성 객체만으로 공사 잠금 금지');
  step(2);
  assert(GAME.sideLocked('east') && !GAME.defBuild(4, 'archer') && !GAME.gateRepair('east'), '피격 방위 공사 잠금');
  assert(GAME.defBuild(8, 'archer'), '다른 방위 건설');
  const move = { x: p.x + 1, y: p.y };
  p.moveTo = move;
  GAME.openGateCamera('west');
  assert(GAME.S.gateCamera === 'west' && p.moveTo === move, '시점과 이동 입력 분리');
  p.moveTo = null;
  p.gold = 1000;
  w.gates.east.hp = w.gates.south.hp = 1;
  step(2);
  assert(east.mons.length && south.mons.length && GAME.S.sieges.includes(east), '붕괴 후에도 공성 병력 유지');
  assert(w.gates.east.hp === 0 && w.gates.south.hp === 0 && w.gates.west.hp === 360 &&
    w.hp === 720 && p.gold === 1000, '붕괴한 문은 잔해 상태 유지');
  step(3);
  assert(east.mons.some(m => m.outerIntruder && !m.intruder) && south.mons.some(m => m.outerIntruder && !m.intruder), '붕괴 통로로 진입');
  step(11);
  assert(!GAME.sideLocked('east'), '최근 피격 이후 공사 잠금 해제');

  ({ p, w } = cleanField(451));
  GAME.defsOf()[4] = { t: 'archer', lv: 1 };
  GAME.defsOf()[5] = { t: 'catapult', lv: 1, hp: 6 };
  const ranged = GAME.startSiege([['rockGob', edge + .75, middle]], { side: 'east' });
  ranged.mons[0].hp = 9999;
  step(DATA.SIEGE_ROLE.rockGob.cooldown + .15);
  const archer = GAME.defsOf()[4], catapult = GAME.defsOf()[5];
  assert((archer.hp ?? 60) === 60 && catapult.hp === 0 && catapult.down > 24, '투석기 우선 표적 및 25초 정지');
  step(DATA.SIEGE_ROLE.rockGob.cooldown + .15);
  assert(archer.hp < 60, '고장 중 다음 시설 표적');
  GAME.endSiege('retreat', ranged);
  step(25);
  assert(catapult.hp === 30, '공성이 끝난 뒤에도 시설 50% 재가동');
  [p.x, p.y] = [edge + 1, middle + 3.5];
  assert(GAME.facilityRepair(5) && catapult.hp === 60, '현장 수리');
  GAME.startSiege([['goblin', edge + .75, middle]], { side: 'east', test: false }).mons[0].hp = 1;
  step(1.2);
  assert(p.kills === 0 && p.xp === 0 && !GAME.S.sieges.length, '시설 단독 무보상');

  cleanField(451);
  const legacy = GAME.readSave();
  legacy.walls = { 1: { lv: 2, hp: 0, broken: true, defs: [null, { t: 'catapult', lv: 2 }] } };
  legacy.wallDebt = 17;
  legacy.nests = { cave: { stock: 14 }, watch: { stock: 6 } };
  localStorage.setItem('red-potion-save-v1', JSON.stringify(legacy));
  assert(GAME.loadGame(), '기존 저장 로드');
  w = GAME.wallOf();
  assert(w.hp === 230 && !w.broken && GAME.S.p.wallDebt === 17 &&
    Object.values(w.gates).every(g => g.hp === 460) && w.defs[1].lv === 2, '기존 성문 호환');
  assert(GAME.nestSt('cave').pressure === 90 && GAME.nestSt('watch').pressure === 40, '재고 → 압력 이행');
  ({ p, w } = cleanField(451));
  p.lv = 5;
  const g = w.gates.east;
  const [gx, gy] = gates.east;
  [p.x, p.y] = [gx + 1, gy];
  const siege = GAME.startSiege([['boar', gx + 1.1, gy]], { side: 'east', test: false });
  siege.mons[0].hp = siege.mons[0].max = 9999;
  p.target = siege.mons[0];
  step(3);
  assert(siege.mons[0].structure === 'gate' && siege.mons[0].target?.isWall && p.hp === p.maxhp,
    '공성 멧돼지가 기사 공격을 받아도 성문에 집중');
  assert(g.allies.length === 2 && siege.mons[0].hp < 9999, '경비병 2명 배치와 저지');
  g.allies[0].hp = 0;
  g.allies[0].respawn = DATA.FRONT.guard.respawn;
  step(39);
  assert(g.allies[0].hp === 0, '경비병 40초 재등장 대기');
  step(1.1);
  assert(g.allies[0].hp === DATA.FRONT.guard.hp, '경비병 체력 복구');

  ({ p, w } = cleanField(451));
  p.lv = 5;
  const defender = GAME.startSiege([['ogre', gx + 1.2, gy]], { side: 'east', test: false });
  const gate = w.gates.east;
  gate.hp = 60;
  assert(GAME.enterCave('cave'), '공성 중 던전 입장');
  const pressure = GAME.nestSt('cave').pressure;
  // Stay in the locked room so this fixture measures the outside front only.
  [p.x, p.y] = GAME.S.cave.layout.stairs;
  step(10);
  assert(Math.abs(GAME.nestSt('cave').pressure - pressure - 1.05) < .02 && gate.hp === 54,
    '던전 밖 전선 35% 속도 및 성문 15% 결사선');
  assert(defender.mons.some(m => GAME.S.cave.saved.mons.includes(m)), '외부 전선이 던전과 분리됨');
  GAME.exitCave();
  assert(GAME.S.frontGrace === 25 && GAME.townReturn(), '복귀 유예 및 공성 중 귀환');
  step(2);
  assert(GAME.inTown(p.x, p.y) && gate.hp === 54, '귀환 및 복귀 유예 결사선 유지');

  ({ p, w } = cleanField(451));
  p.lv = 5;
  for (const key of Object.keys(DATA.NESTS)) GAME.nestSt(key).peace = 3600;
  assert(GAME.caveFlood('cave'), '압력 100 강제');
  step(.1);
  const flood = GAME.S.sieges[0];
  assert(flood.mons.length === 0 && flood.outbreak.elapsed < 0, '10초 경보');
  step(9.93);
  assert(flood.mons.length >= 1 && flood.mons.length <= 2 && flood.mons[0].floodRole === 'grunt', '첫 출격 선발대');
  const sentAtSave = flood.outbreak.sent;
  const firstPart = flood.outbreak.waves[0];
  const firstPath = JSON.stringify(firstPart.path);
  GAME.saveGame();
  assert(GAME.loadGame() && GAME.S.sieges[0].outbreak.sent === sentAtSave && GAME.S.sieges[0].mons[0].floodRole === 'grunt', '범람 도중 저장 복원');
  const firstSave = GAME.readSave();
  const restoredPart = GAME.S.sieges[0].outbreak.waves[0];
  assert(restoredPart.spawned === firstPart.spawned && restoredPart.count === 30 &&
    restoredPart.time === firstPart.time && JSON.stringify(restoredPart.path) === firstPath, '물결 예약·시간·공유 경로 복원');
  step(43);
  assert(GAME.S.sieges[0].outbreak.sent === 90 && GAME.S.sieges[0].outbreak.released, '세 물결 90마리 출격');
  assert(Math.abs(GAME.nestSt('cave').pressure - 20) < 1 && GAME.nestSt('cave').rebuild > 178, '압력 20 · 재범람 대기');
  GAME.saveGame();
  const oldFloodSave = firstSave;
  oldFloodSave.v = 6;
  const oldFront = oldFloodSave.sieges[0];
  oldFront.outbreak = { key: 'cave', elapsed: 1, total: 30, sent: 1, killed: 0, captain: false, rewarded: false };
  oldFront.mons = oldFront.mons.filter(m => m.floodIndex === 0).map(m => {
    const { hordeId, hordeStep, hordeReady, ...legacy } = m;
    delete legacy.floodRole;
    return { ...legacy, kind: 'gobChief', elite: true, gathering: false, siegePath: firstPart.path };
  });
  localStorage.setItem('red-potion-save-v1', JSON.stringify(oldFloodSave));
  assert(GAME.loadGame(), 'v6 범람 저장 읽기');
  const restoredLegacy = GAME.S.sieges[0];
  assert(restoredLegacy.mons[0].elite && restoredLegacy.mons[0].siegePath.length &&
    restoredLegacy.outbreak.legacySent === 1, 'v6 범람 병력과 경로 이행');
  step(44);
  assert(restoredLegacy.outbreak.sent === 30 && restoredLegacy.outbreak.released, 'v6 미출격 병력 보존');

  ({ p, w } = cleanField(451));
  p.lv = 5;
  p.dungeons = { watch: { wins: 1 }, fort: { wins: 1 } };
  for (const side of sides) {
    const [x, y, dx, dy] = gates[side];
    assert(GAME.startSiege([['goblin', x + dx * 2, y + dy * 2]], { side }), '네 방위 동시 등록');
  }
  GAME.nestSt('cave').next = 12;
  w.lootWait = 31;
  GAME.defsOf()[4] = { t: 'archer', lv: 1, hp: 0, down: 17 };
  GAME.saveGame();
  assert(GAME.loadGame() && GAME.S.sieges.length === 4 && GAME.S.sieges.every(sg => sg.mons.length === 1),
    '네 방위 병력 저장 복원 및 중복 생성 방지');
  assert(GAME.nestSt('cave').next === 12 && GAME.wallOf().lootWait === 31 &&
    GAME.defsOf()[4].hp === 0 && GAME.defsOf()[4].down === 17, '출격·약탈 제한·시설 고장 저장 복원');
  GAME.wallOf().gates.east.safe = 299.95;
  const renown = GAME.S.p.renown;
  step(.1);
  assert(GAME.S.p.renown === renown + 1, '전선 유지 5분 명성');

  ({ p, w } = cleanField(451));
  p.lv = 5;
  for (const key of Object.keys(DATA.NESTS)) GAME.nestSt(key).peace = 3600;
  GAME.caveFlood('cave');
  GAME.caveFlood('lookout');
  step(.1);
  const group = GAME.S.sieges[0];
  assert(group.outbreak && GAME.S.sieges.length === 1 && group.floods.length === 1, '같은 방위 연속 경보 방지');
  assert(GAME.startFieldEvent(), '들판 대량발생');
  assert(GAME.S.fieldEvent.total >= 30 && GAME.S.fieldEvent.total <= 45, '들판 무리 수');
  GAME.saveGame();
  assert(GAME.loadGame() && GAME.S.mons.filter(m => m.fieldPack).length === GAME.S.fieldEvent.total, '들판 무리 저장 복원');
  p = GAME.S.p;
  const packMob = GAME.S.mons.find(m => m.fieldPack);
  [p.x, p.y] = [packMob.x, packMob.y];
  packMob.hp = 1;
  packMob.d = { ...packMob.d, xp: 2, lootP: 1 };
  const packXp = p.xp, packLoot = p.inv[packMob.d.loot];
  p.target = packMob;
  step(1);
  assert(packMob.dead && p.xp === packXp + 4 && p.inv[packMob.d.loot] === packLoot + 2, '들판 무리 경험치·드랍 두 배');
  GAME.S.fieldEvent.time = .05;
  step(.1);
  assert(!GAME.S.fieldEvent && !GAME.S.mons.some(m => m.fieldPack), '들판 무리 시간 만료');

  ({ p, w } = cleanField(452));
  p.lv = 5;
  for (const key of Object.keys(DATA.NESTS)) GAME.nestSt(key).peace = 3600;
  Object.assign(GAME.depotOf(), { red: 200, orange: 10 });
  [p.x,p.y]=[town.x0+1.5,town.y0+1.5];
  w.gates.west.hp = w.innerGates.west.hp = 1;
  const westRaid = GAME.startSiege([['ogre', town.x0 - .65, middle], ['ogre', town.x0 - .65, middle + .3], ['ogre',town.x0-.8,middle-.3], ['ogre',town.x0-1,middle]], { side: 'west', test: false });
  for (const m of westRaid.mons) m.hp = m.max = 7000;
  for (let seconds=0;seconds<120 && w.town?.depot?.hp!==0;seconds++) {
    if(seconds===22) {
      const arrivals=GAME.startSiege([['ogre',edge+.65,middle],['ogre',edge+.8,middle+.3]],{side:'east',test:false});
      w.gates.east.hp=w.innerGates.east.hp=0;
      for(const m of arrivals.mons) m.hp=m.max=7000;
    }
    step(1);
  }
  assert(GAME.townUnderAttack() && GAME.depotOf().red < 200 && !w.town.depot.hp, '침입·창고 파괴·저장 물약 손실');
  assert(!GAME.depotTake('red', 1) && !GAME.facilityOpen('depot', false), '파괴된 시설 사용 불가');
  const intruder = GAME.S.sieges.flatMap(sg=>sg.mons).find(m=>m.intruder && !m.dead);
  [p.x, p.y] = [intruder.x - .5, intruder.y];
  p.target = intruder;
  const hp = intruder.hp;
  step(1);
  assert(intruder.hp < hp, '마을 안 주인공 공격');
  GAME.saveGame();
  assert(GAME.loadGame() && GAME.townUnderAttack() && !GAME.wallOf().town.depot.hp, '침입자·파괴 건물 저장 복원');
  ({ p, w } = { p: GAME.S.p, w: GAME.wallOf() });
  for(const front of [...GAME.S.sieges]) GAME.endSiege('win',front);
  step(.1);
  assert(GAME.S.log.some(row => row.msg.includes('마을 방어 성공')), '마을 방어 성공 알림');
  GAME.repairJobs().find(job => job.key === 'smithy').state.hp = 0;
  const guard = GAME.townSpots().find(spot => spot.id === 'guard');
  [p.x, p.y] = [guard.x, guard.y];
  const gold = p.gold;
  assert(GAME.orderTownRepair('depot') && GAME.orderTownRepair('west') && p.gold < gold, '대장간 파괴 시 경비대장 수리 접수');
  step(5);
  const remaining = w.town.depot.repair;
  GAME.saveGame();
  assert(GAME.loadGame() && GAME.wallOf().town.depot.repair === remaining && !GAME.wallOf().gates.west.hp, '수리 시간과 붕괴 저장 복원');
  step(50);
  assert(GAME.facilityOpen('depot', false) && GAME.wallOf().gates.west.hp === GAME.gateMax(GAME.wallOf()), '수리 완료·시설 재개');
  ({ p, w } = cleanField(454));
  p.lv = 5;
  for (const key of Object.keys(DATA.NESTS)) GAME.nestSt(key).peace = 3600;
  w.hp = 1;
  const wallRaid = GAME.startSiege([['rockGob', gx + 1, gy]], { side: 'east', test: false });
  wallRaid.mons[0].hp = 7000;
  step(9);
  assert(!w.hp && w.wallBreach === 'east' && w.gates.east.hp === GAME.gateMax(w) &&
    wallRaid.mons[0].outerIntruder && !wallRaid.mons[0].intruder, '성벽 조각 붕괴·독립 통로');
  GAME.saveGame();
  assert(GAME.loadGame() && GAME.wallOf().hp === 0 && GAME.wallOf().wallBreach === 'east', '붕괴 성벽 저장 유지');

  ({ p, w } = cleanField(453));
  p.lv = 5;
  for (const key of Object.keys(DATA.NESTS)) GAME.nestSt(key).peace = 3600;
  GAME.caveFlood('cave');
  step(50.3);
  const wave = GAME.S.sieges[0].outbreak;
  const captain = GAME.S.sieges[0].mons.find(m => m.elite);
  [captain.x, captain.y] = [gx + 1, gy];
  [p.x, p.y] = [gx + 1.4, gy];
  captain.hordeReady = true; captain.gathering = false;
  captain.hp = 1; p.target = captain;
  step(1.5);
  assert(wave.rewarded && w.chests.length === 1 && w.chests[0].scrolls >= 1 &&
    w.chests[0].scrolls <= 2, '대장 처치 시 보상 상자 한 개');
  const chest = w.chests[0], scrolls = p.mats.weapon + p.mats.armor;
  [p.x, p.y] = [chest.x, chest.y];
  step(.1);
  assert(!w.chests.length && p.mats.weapon + p.mats.armor === scrolls + chest.scrolls, '보상 지급과 중복 방지');
  assert(Object.values(DUNGEON.definitions).every(def =>
    DATA.MONSTERS[def.boss.kind] && [...def.mix, ...def.boss.adds.flat()].every(kind =>
      DATA.MONSTERS[DATA.DUNGEON_ADD_BASE[kind]?.kind || kind])), '던전 소환 몬스터 등록');
  assert(DATA.STR.hold.every === .26, '물약 연타 간격 유지');
  print('공성 회귀 검증 통과');
}

const LEGACY_LV = { east: 5, south: 6, west: 9, north: 11 };
const HERO_LV = { east: 5, south: 8, west: 11, north: 14 };
const holdMode = arguments[5] === 'hold';
function run(seed, heroSide, onlySide, timeStep = dt, adventurers = 0) {
  const { p, w } = cleanField(seed);
  const heroLevels = holdMode ? HERO_LV : LEGACY_LV;
  p.lv = adventurers ? Math.min(LEGACY_LV[onlySide], DATA.MAX_LV) : heroLevels[heroSide] || 5;
  GAME.holdPotion(null);
  for (const stat of ['atk', 'def', 'hp', 'mp']) p[stat] = p.c.base[stat] + (p.lv - 1) * p.c.grow[stat];
  p.atk += GAME.gearAtk(); p.def += GAME.gearDef();
  p.maxhp = p.hp; p.maxmp = p.mp;
  p.aspd = GAME.speedTier(p.cls, p.lv).aspd;
  p.inv.red = 120; p.inv.orange = 30;
  if (holdMode && heroSide) {
    const w = GAME.carrySlow() - 1;
    p.inv.red = Math.floor(w * .72 / DATA.POTIONS.red.w);
    p.inv.orange = Math.floor(w * .28 / DATA.POTIONS.orange.w);
  }
  let held = null;
  p.dungeons = { watch: { wins: 1 }, fort: { wins: 1 } };
  if (!adventurers) {
    for (const side of sides) GAME.defsOf()[gates[side][4]] = { t: 'archer', lv: 1 };
  }
  if (onlySide) {
    for (const key of Object.keys(DATA.NESTS)) {
      if (DATA.NESTS[key].side !== onlySide) GAME.nestSt(key).peace = 3600;
    }
  }
  if (adventurers) outfitParty(p, adventurers, p.lv, 'gate', onlySide);
  const stats = Object.fromEntries(sides.map(side => [side, { first: null, hp5: null }]));
  const home = heroSide && gates[heroSide];
  if (home) [p.x, p.y] = [home[0] + home[2] * 1.12, home[1] + home[3] * 1.12];
  let death = null;
  for (let frame = 0; frame < Math.ceil(900 / timeStep); frame++) {
    if (home && death == null) {
      const [x, y, dx, dy] = home;
      [p.x, p.y] = [x + dx * 1.12, y + dy * 1.12];
      p.target = null;
      let reach = p.c.range;
      for (const m of GAME.S.sieges.find(sg => sg.side === heroSide)?.mons || []) {
        const d = Math.hypot(p.x - m.x, p.y - m.y);
        if (!m.dead && d <= reach) { p.target = m; reach = d; }
      }
      if (holdMode) {
        const next = potionResponse(p, held);
        if (held !== next) { held = next; GAME.holdPotion(held); }
      } else if (p.hp < p.maxhp - GAME.potHeal('orange') - 1 && p.inv.orange > 0) GAME.drink('orange');
      else if (p.hp < p.maxhp - GAME.potHeal('red') - 1 && p.inv.red > 0) GAME.drink('red');
      // 성장과 드랍은 실제 엔진을 거치되 실험의 기사 사양은 고정한다.
      p.xp = 0;
    }
    GAME.update(timeStep);
    if (p.dead && death == null) {
      death = GAME.S.t;
      GAME.holdPotion(null);
      GAME.respawn();
    }
    for (const side of sides) {
      const gate = w.gates[side], row = stats[side];
      const contact = gate.firstContact;
      if (gate.breaks && row.first == null) {
        row.first = GAME.S.t - (contact ?? GAME.S.t);
        row.breachKind = gate.lastBreach;
      }
      if (contact != null && row.hp5 == null && GAME.S.t - contact >= 300) row.hp5 = gate.hp;
    }
    let total = 0;
    for (const sg of GAME.S.sieges) {
      total += sg.mons.length;
      let gate = 0, outer = 0;
      for (const m of sg.mons) {
        if (m.dead) continue;
        if (m.structure === 'gate') gate++;
        if (m.structure === 'outer') outer++;
      }
      assert(gate <= 4 && outer <= 2, '구조물 타격 슬롯');
      assert(sg.mons.length <= DATA.FRONT.sideCap, '방위 상한');
    }
    assert(total <= DATA.FRONT.globalCap, '전체 상한');
  }
  for (const side of sides) {
    const gate = w.gates[side], n = stats[side];
    n.arrivals = (gate.arrivals || 0) / 15;
    n.kills = (gate.kills || 0) / 15;
    n.contact = gate.firstContact;
    n.pots = side === heroSide ? p.potsUsed : 0;
    n.death = side === heroSide ? death : null;
  }
  GAME.holdPotion(null);
  return stats;
}

function quantile(values, q) {
  const sorted = [...values].sort((a, b) => a - b);
  const value = sorted[Math.max(0, Math.ceil(sorted.length * q) - 1)];
  return Number.isFinite(value) ? +value.toFixed(2) : null;
}
function report(side, hero, rows) {
  const median = key => quantile(rows.map(r => r[key] ?? Infinity), .5);
  return {
    side, hero, seeds: rows.length, contact: median('contact'),
    breach: [.1, .5, .9].map(q => quantile(rows.map(r => r.first ?? Infinity), q)),
    breach5: rows.filter(r => r.first != null && r.first <= 300).length,
    hp5: median('hp5'), arrivals: median('arrivals'), kills: median('kills'),
    pots: median('pots'), deaths: rows.filter(r => r.death != null).length,
    deaths5: rows.filter(r => r.death != null && r.death <= r.contact + 300).length,
    wallFirst: rows.filter(r => r.breachKind === 'wall').length,
  };
}

function outfitParty(p, count, lv, type, target) {
  const guild = GAME.guildOf();
  p.depot = { red: count * 20, orange: count * (type==='gate' ? DATA.GUILD.escort.orange : 4) };
  for (const cls of ['knight', 'archer', 'berserker', 'mage'].slice(0, count)) {
    const id = guild.nextId++;
    guild.recruits.push({ id, cls, lv, name: '시험 모험가', grade:'normal', traits:['steady'], wait: 600 });
    assert(GAME.guildHire(id) && GAME.guildAssign(0, id), '모험가 고용 및 편성');
  }
  assert(GAME.guildOrder(0, type, target), '모험가 출전');
  assert(!p.depot.red && !p.depot.orange, '출전 물약 창고 차감');
  return guild;
}

function checkGuild() {
  let { p } = cleanField(51);
  GAME.update(0, 0);
  const firstRecruit = GAME.guildOf().recruits[0];
  assert(firstRecruit && GAME.guildOf().recruitIn === 180, '첫 모집');
  GAME.update(0, 180);
  assert(GAME.guildOf().recruits.length === 2, '3분 모집 주기');
  GAME.update(0, 420);
  assert(GAME.guildOf().recruits.length === 3 && !GAME.guildOf().recruits.includes(firstRecruit), '대기 10분 만료');

  ({ p } = cleanField(51));
  p.lv = 5;
  const guild = outfitParty(p, 2, 5, 'gate', 'east');
  assert(!GAME.guildOrder(1, 'gate', 'east') && !GAME.guildAssign(1, guild.roster[0].id), '출전 중복 제한');
  step(2);
  const ally = GAME.guildGateMembers('east')[0];
  ally.hp = 0;
  ally.respawn = 60;
  assert(ally.pots.red === 20 && ally.pots.orange === 2, '보급품 소지');
  GAME.saveGame();
  assert(GAME.loadGame(), '길드 저장 로드');
  const restored = GAME.guildGateMembers('east')[0];
  assert(restored.respawn === 60 && restored.pots.red === 20 && GAME.depotOf().red === 0, '수비·부상·보급 저장 복원');
  step(59);
  assert(!restored.hp, '회복 시간');
  step(1.1);
  const stock = GAME.depotOf().red, pockets = GAME.guildGateMembers('east').reduce((sum,a)=>sum+a.pots.red,0);
  assert(restored.hp > 0 && GAME.guildRecall(0) && GAME.depotOf().red === stock+pockets, '복귀 및 남은 물약 반납');

  ({ p } = cleanField(51));
  p.lv = 5;
  const expedition = outfitParty(p, 4, 5, 'nest', 'cave');
  GAME.nestSt('cave').pressure = 70;
  step(20);
  assert(GAME.nestSt('cave').pressure < 70 && GAME.guildDispatchAt('cave'), '파견 중 압력 감소');
  GAME.saveGame();
  assert(GAME.loadGame() && GAME.guildDispatchAt('cave').mission.elapsed >= 19.9, '파견 진행 저장 복원');
  assert(GAME.guildOf().loot.gold === expedition.loot.gold, '전리품 저장 복원');
  GAME.guildOf().loot.weapon = 2;
  GAME.guildClaim();
  assert(GAME.S.p.mats.weapon === 2 && GAME.guildOf().loot.weapon === 0, '주문서 수령');
  print('모험가 길드 회귀 검증 통과');
}

function runDispatch(side, lv, seed) {
  const { p } = cleanField(seed);
  p.lv = Math.max(5, lv);
  p.dungeons = { watch: { wins: 1 }, fort: { wins: 1 } };
  const key = Object.keys(DATA.NESTS).find(k => DATA.NESTS[k].side === side);
  GAME.nestSt(key).pressure = 70;
  const guild = outfitParty(p, 4, lv, 'nest', key);
  const samples = [70];
  let finished = null, pressureAtReturn = null, peaceAtReturn = null;
  for (let frame = 1; frame <= 18000; frame++) {
    GAME.update(.05);
    if (finished == null && !GAME.guildDispatchAt(key)) {
      finished = frame / 20;
      pressureAtReturn = +GAME.nestSt(key).pressure.toFixed(2);
      peaceAtReturn = GAME.nestSt(key).peace;
    }
    if (frame % 1200 === 0) samples.push(+GAME.nestSt(key).pressure.toFixed(2));
  }
  return { side, key, lv, finished, result: guild.parties[0].result, pressureAtReturn, peaceAtReturn, samples };
}

// Entries follow the two gate platforms, then the corner tower assigned to this side.
const facilityPlans = {
  quarry: [['catapult', 2], ['archer', 2]],
  bowmen: [['archer', 3], ['archer', 1], ['archer', 1]],
  furnace: [['archer', 3], ['oil', 1]],
  grinder: [['archer', 1], ['herb', 1], ['saw', 2]],
  battery: [['oil', 2], ['ballista', 1], ['catapult', 1]],
  infirmary: [['oil', 1], ['catapult', 2], ['herb', 1]],
  screen: [['oil', 2], ['archer', 2], ['archer', 1]],
};
// Keep oil on a gate platform in every plan.
function installPlan(side, name, herbsOn) {
  const slots = { east: [4,5,0], south: [6,7,2], west: [8,9,1], north: [10,11,3] }[side];
  const p = GAME.S.p, before = p.gold;
  facilityPlans[name].forEach(([type, level], n) => {
    for (let lv = 0; lv < level; lv++) assert(GAME.defBuild(slots[n], type), '시설 예산 또는 자리 오류');
    if (type === 'herb' && herbsOn) GAME.defToggle(slots[n]);
  });
  assert(before - p.gold === 650, name + ' 비교 예산 불일치');
  GAME.depotOf().red = 150;
}
function inspectFortFrame(audit, w) {
  const S = GAME.S;
  const actors = [S.p, ...S.mons, ...Object.values(w.gates).flatMap(g => g.allies || []),
    ...(S.p.guild?.roster || []).filter(a => Number.isFinite(a.x))];
  for (const a of actors) if (!a.dead && a.hp > 0 && !GAME.walkable(a.x,a.y)) audit.buried++;
  for (const sg of S.sieges) for (const m of sg.mons) {
    if (!m.dead && !m.intruder && !m.enteringTown && w.gates[sg.side].hp && w.wallBreach !== sg.side && GAME.inTown(m.x,m.y)) audit.crossed++;
    if (S.p.dead || guardCombatUntil.get(m) >= S.t || m.dead || m.gathering || m.fleeLeft != null || m.state !== 'siegeGo' || m.target ||
        m.hitStunT > 0 || m.staggerUntil > S.t) { audit.windows.delete(m); continue; }
    const pos = audit.windows.get(m);
    if (!pos || S.t-pos.t >= 2) {
      if (pos && Math.hypot(m.x-pos.x,m.y-pos.y)<.15) audit.stuck++;
      audit.windows.set(m,{x:m.x,y:m.y,t:S.t});
    }
  }
}
const newAudit = () => ({windows:new WeakMap(),stuck:0,buried:0,crossed:0});
function runOutbreak(side, mode, seed = 45, plan, atHerb = null, shooters = null, ground = false, fort = null, gearTier = null, threat = null) {
  const { p, w } = cleanField(seed, mode === 'outbreak-hero' || gearTier ? outbreakHeroClass : 'knight');
  const fixed = !!(plan || gearTier);
  p.lv = gearTier ? DATA.CASTLE_BENCH[side].lv : LEGACY_LV[side];
  for (const stat of ['atk', 'def', 'hp', 'mp']) p[stat] = p.c.base[stat] + (p.lv - 1) * p.c.grow[stat];
  p.atk += GAME.gearAtk(); p.def += GAME.gearDef();
  p.maxhp = p.hp; p.maxmp = p.mp;
  p.aspd = GAME.speedTier(p.cls, p.lv).aspd;
  p.dungeons = { watch: { wins: 1 }, fort: { wins: 1 } };
  const key = { east: 'cave', south: 'watch', west: 'mine', north: 'spire' }[side];
  for (const k of Object.keys(DATA.NESTS)) GAME.nestSt(k).peace = 3600;
  const [x, y, dx, dy] = gates[side];
  const innerStand=mode==='inner-stand';
  const useHero = mode === 'outbreak-hero' || innerStand;
  const hero = useHero || mode === 'outbreak';
  p.inv.red = Math.floor((GAME.carrySlow() - 1) * .8 / DATA.POTIONS.red.w);
  p.inv.orange = Math.floor((GAME.carrySlow() - 1) * .2 / DATA.POTIONS.orange.w);
  if (gearTier) {
    GAME.applyGearBench(gearTier);
    GAME.applyCastleBench(side, gearTier);
  } else p.up.conc = { east: 1, south: 2, west: 2, north: 2 }[side];
  if (threat != null) {
    p.regions.waste.bossFirst=true;
    w.gates[side].threat=threat;
  }
  const initialPots = p.inv.red + p.inv.orange;
  const heroOffset = side === 'east' ? 2.8 : 2;
  const anchor = { x: x + dx * heroOffset, y: y + dy * heroOffset };
  if (innerStand) {
    w.gates[side].hp=1;
    anchor.x=dx ? (dx>0 ? (DATA.FIELD1.center+8.4) : (DATA.FIELD1.center-8.4)) : (DATA.FIELD1.center-0.5);
    anchor.y=dy ? (dy>0 ? (DATA.FIELD1.center+8.4) : (DATA.FIELD1.center-8.4)) : (DATA.FIELD1.center-0.5);
  }
  if (atHerb !== null) {
    anchor.x += Math.abs(dy)*1.5; anchor.y += Math.abs(dx)*1.5;
  }
  if (hero) [p.x, p.y] = [anchor.x, anchor.y];
  else [p.x, p.y] = [town.x0 + 1.5, town.y0 + 1.5];
  if (plan) installPlan(side, plan, atHerb !== false);
  let frontPeak = 0;
  const audit = fort && newAudit();
  if (fort) {
    reflection = 0; captainSpikeDeaths = 0;
    for (const key of fort.split('+').filter(k => k !== 'none')) {
      const sel = key === 'wedge' ? {outworkSide:side} : {gateModSide:side};
      assert(GAME.fortifyAction(sel,key),'무장 설치 '+key);
    }
  }
  if (mode === 'outbreak-guild') outfitParty(p, 3, p.lv, 'gate', side);
  if (shooters !== null) {
    // Same facilities, permanent guards, roster and personal supplies in all six trials.
    p.gold = 1000;
    const guild = ground ? outfitParty(p,1,p.lv,'gate',side) : GAME.guildOf();
    for (const [i,cls] of ['archer','crossbow'].entries()) {
      const id = guild.nextId++, grade = i === 0 && shooters === 'hero' ? 'hero' : 'normal';
      guild.recruits.push({id,cls,grade,traits:grade === 'hero' ? ['bold','steady'] : ['steady'],lv:p.lv,name:cls,wait:600});
      assert(GAME.guildHire(id),'비교 사수 고용');
      GAME.depotOf().red += 20; GAME.depotOf().orange += 4;
      const slot = DATA.WALL_POSTS.findIndex(post => post.side === side && post.index === i);
      if (shooters !== 'none') assert(GAME.guildPost(slot,id),'비교 사수 배치');
    }
    Math.random = rng(seed);
  }
  const privateGold=p.gold;
  if (mode==='town-damage') Object.assign(GAME.depotOf(), {red:200,orange:30});
  GAME.caveFlood(key);
  let band;
  const spent = { red: 0, orange: 0 };
  let held = null, breach = null, first = null, peakPressure = 0, peakCount = 0, peakNear = 0, incoming = 0;
  let innerBreach=null;
  // Observe actual incoming HP loss, including several hits in the same engine step.
  if (fixed && hero) {
    let hp = p.hp;
    Object.defineProperty(p, 'hp', { configurable: true, enumerable: true, get: () => hp, set(value) {
      if (gearTier && value < hp) assert(hp-value <= Math.floor(p.maxhp*.12), '단발 12% 상한');
      if (value < hp) incoming += (hp - value) / (GAME.potHeal('red') * (1 + GAME.herbBonus()));
      hp = value;
    } });
  }
  const pressureSamples = [];
  let event = null, captainAt = null, clearedAt = null, drift = 0;
  const tick = .05;
  for (let i = 1; i <= 300 / tick; i++) {
    const front = GAME.S.sieges.find(sg => sg.side === side);
    const wave = front?.outbreak;
    if (threat != null) {
      const counts = GAME.S.sieges.map(sg => sg.mons.filter(m => !m.dead).length);
      assert(counts.every(n => n<=DATA.FRONT.sideCap) &&
        counts.reduce((a,b)=>a+b,0)<=DATA.FRONT.globalCap, '동시 출현 상한');
    }
    if (fixed && hero) drift = Math.max(drift, Math.hypot(p.x-anchor.x, p.y-anchor.y));
    event ??= wave;
    band ??= front;
    const at = (fixed ? i - 1 : i) * tick;
    if (event?.captain && captainAt == null) captainAt = at;
    if (event?.released && !wave && clearedAt == null) clearedAt = at;
    if (wave?.released || !front && i > 20) GAME.nestSt(key).next = 3600;
    const live = (front?.mons || []).filter(m => m.flood && !m.dead);
    if (fort) frontPeak = Math.max(frontPeak, live.filter(m => !m.intruder && m.x >= x && m.x-x <= 3.8 && Math.abs(m.y-y)<=1.35).length);
    peakCount = Math.max(peakCount, live.length);
    if (hero && wave?.waves.some(part => part.charged && part.time - part.chargeAt <= 9))
      peakNear = Math.max(peakNear, live.filter(m => !m.gathering && Math.hypot(p.x - m.x, p.y - m.y) <= 9).length);
    if (hero && !p.dead) {
      // Hold the gate, then close on ranged stragglers after the pack thins.
      const charge = live.filter(m => !m.gathering && Math.hypot(m.x - (innerStand ? anchor.x : x), m.y - (innerStand ? anchor.y : y)) <= 7);
      const reach = charge.filter(m => m.kind !== 'skelarcher' && m.kind !== 'rockGob').length > 6 ? 2.4 : 5.5;
      const flag = GAME.S.hero.flag;
      const fixedReach = flag && flag.until <= GAME.S.t + tick ? p.c.range : GAME.playerRange(p);
      const reachable = charge.filter(m => {
        const distance = Math.hypot(p.x - m.x, p.y - m.y);
        return fixed ? distance <= fixedReach : distance < reach;
      });
      const threat = m => m.target === p && (m.elite || m.veteran) ? 2 : m.structure === 'gate' ? 1 : 0;
      reachable.sort((a, b) => threat(b) - threat(a) ||
        Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(p.x - b.x, p.y - b.y));
      const counter = useHero && reachable.find(m => GAME.parryTime(m) > 0 && Math.hypot(m.x - p.x, m.y - p.y) <= GAME.playerRange(p));
      p.target = counter || reachable[0] || null;
      if (useHero && GAME.S.hero.stand?.ready) {
        const close = charge.filter(m => Math.hypot(m.x - p.x, m.y - p.y) <= DATA.BANNER.radius);
        // Use the wave when surrounded or when it can push a battering captain away from the gate.
        const captain = close.some(m => m.elite && m.structure === 'gate' && (m.x - p.x) * dx + (m.y - p.y) * dy >= 0);
        if (close.length >= DATA.BURST.minFoes || captain) GAME.plantBanner();
      }
      if (counter && GAME.S.hero.fuelUntil < GAME.S.t && p.hp < p.maxhp && p.inv.red) GAME.drink('red');
      const remaining = charge.filter(m => m.fleeLeft == null && !m.roamer);
      const cleanup = gearTier && !p.target && remaining.every(m =>
        m.floodRole !== 'grunt' || m.kind === DATA.FRONT.floodArchers[side]);
      if (cleanup) p.target = remaining.find(m => Math.hypot(m.x-x,m.y-y) <= 6 &&
        (captainAt != null || ['guard','subBoss','captain'].includes(m.floodRole))) || null;
      p.moveTo = (gearTier || !fixed) && !p.target && Math.hypot(p.x-anchor.x,p.y-anchor.y) >= (fixed ? .35 : .7) ? anchor : null;
      if (p.mp > 0 && reachable.length >= 2 && !p.skillCd) GAME.useSkill();
      const next = potionResponse(p, held);
      if (next !== held) { GAME.holdPotion(next); held = next; }
    }
    const before = { red: p.inv.red, orange: p.inv.orange, hp: p.hp };
    GAME.update(tick);
    if (fort) {
      inspectFortFrame(audit,w);
      if (hero && !p.dead && GAME.inTown(p.x,p.y)) audit.retreat = true;
    }
    spent.red += Math.max(0, before.red - p.inv.red);
    spent.orange += Math.max(0, before.orange - p.inv.orange);
    const recovered = (before.red - p.inv.red) * GAME.potHeal('red') + (before.orange - p.inv.orange) * GAME.potHeal('orange');
    if (!fixed) incoming += Math.max(0, Math.min(p.maxhp, before.hp + recovered) - p.hp);
    if (!(gearTier && hero) && i % 20 === 0) {
      pressureSamples.push(incoming);
      if (pressureSamples.length > 10) pressureSamples.shift();
      if (pressureSamples.length === 10) peakPressure = Math.max(peakPressure,
        (incoming - pressureSamples[0]) * DATA.STR.hold.every / (9 * (fixed ? 1 : GAME.potHeal('red'))));
    }
    if (!w.innerGates[side].hp) innerBreach ??= +(i*tick).toFixed(2);
    if (!w.gates[side].hp) breach ??= +(i * tick).toFixed(2);
    if (Object.values(w.town || {}).some(b => !b.hp)) first ??= +(i * tick).toFixed(2);
    if (fixed && clearedAt != null && (!gearTier || !hero || p.dead || breach != null || Math.hypot(p.x-anchor.x,p.y-anchor.y) < .35)) break;
  }
  GAME.holdPotion(null);
  if (gearTier && hero) peakPressure = event?.peakPressure || 0;
  return { side, seed, mode, ...(gearTier && threat != null ? { start:threat, end:w.gates[side].threat, result:event?.threatResult || 'pending',
    threatPeak:+((event?.peakPressure || 0)*100).toFixed(2) } : {}), ...(fort ? {frontPeak, reflection, captainSpikeDeaths, audit} : {}), depotRed: GAME.depotOf().red, gate: w.gates[side].hp, percent: Math.round(100 * w.gates[side].hp / GAME.gateMax(w,side)),
    breach, innerBreach, first, depotLost:band?.depotLootedPts || 0,
    outerBuildings:GAME.repairJobs().filter(j=>['shop','smithy','stall','bench','guild','tower','regionalTower'].includes(j.key) && j.state.hp<j.max).map(j=>j.key),
    vaultIntact:GAME.repairJobs().some(j=>j.key==='treasury' && j.max===j.state.hp) && (mode!=='town-damage' || p.gold===privateGold), ...(mode === 'town-damage' ? {
      disabled: GAME.repairJobs().filter(job => !job.state.hp).map(job => ({ name: job.name, cost: job.cost })),
    } : {}), buildings: Object.entries(w.town || {}).filter(([, b]) => !b.hp).map(([k]) => k),
    captainAt, clearedAt, afterCaptain: captainAt != null && clearedAt != null ? +(clearedAt - captainAt).toFixed(2) : null,
    peakCount, peakNear, sent: event?.sent || 0, remainingAssault: GAME.S.sieges.flatMap(sg => sg.mons)
      .filter(m => !m.dead && m.flood && !m.roamer).length, red: spent.red, orange: spent.orange, initialPots,
    bursts: GAME.S.hero.bursts, banners: GAME.S.hero.banners, parries: GAME.S.hero.parries,
    drift, pressure: fixed ? +(peakPressure * 100).toFixed(2) : Math.round(peakPressure * 100), dead: !!p.dead, kills: p.kills };
}

function naturalPressure(side, dispatched, seed) {
  const { p } = cleanField(seed);
  p.lv = LEGACY_LV[side];
  p.dungeons = { watch: { wins: 1 }, fort: { wins: 1 } };
  const key = Object.keys(DATA.NESTS).find(k => DATA.NESTS[k].side === side);
  for (const k of Object.keys(DATA.NESTS)) if (k !== key) GAME.nestSt(k).peace = 3600;
  if (dispatched) outfitParty(p, 4, p.lv, 'nest', key);
  let first = null, maxPressure = 0, active = 0;
  for (let i = 1; i <= 6000; i++) {
    GAME.update(.05);
    if (GAME.guildDispatchAt(key)) active += .05;
    const pressure = GAME.nestSt(key).pressure;
    maxPressure = Math.max(maxPressure, pressure);
    if (GAME.S.sieges.some(sg => sg.outbreak?.key === key)) first ??= i / 20;
  }
  return { side, dispatched, seed, first, maxPressure: +maxPressure.toFixed(2), active: +active.toFixed(2) };
}

function stressOutbreaks(seed = 46) {
  const { p } = cleanField(seed);
  p.lv = 11; p.dungeons = { watch: { wins: 1 }, fort: { wins: 1 } };
  [p.x, p.y] = [145, 62];
  const keys = ['cave', 'watch', 'mine', 'spire'];
  for (const k of Object.keys(DATA.NESTS)) GAME.nestSt(k).peace = 3600;
  const audit = newAudit();
  if (testingFort) {
    assert(GAME.fortifyAction({outworkSide:'east'},'wedge') && GAME.fortifyAction({gateModSide:'east'},'bar'),'동시 범람 무장');
  }
  for (const key of keys) assert(GAME.caveFlood(key), '네 방위 경보');
  GAME.update(.05);

  const outbreaks = GAME.S.sieges.map(sg => sg.outbreak);
  let peak = 0, finished = null, fullSave = null;
  for (let i = 1; i <= 9600; i++) {
    GAME.update(.05);
    if (testingFort) {
      if (i===1200) GAME.wallOf().gates.east.outwork.hp=0;
      inspectFortFrame(audit,GAME.wallOf());
    }
    let count = 0;
    for (const sg of GAME.S.sieges) {
      const living = sg.mons.filter(m => !m.dead).length;
      assert(living <= DATA.FRONT.sideCap, '방위 상한');
      count += living;
    }
    assert(count <= DATA.FRONT.globalCap, '범람 전체 상한');
    if (count > peak) {
      peak = count;
      GAME.saveGame();
      fullSave = GAME.readSave();
    }
    if (outbreaks.every(wave => wave.released)) { finished = i / 20; break; }
  }
  const sent = Object.fromEntries(outbreaks.map(wave => [DATA.NESTS[wave.key].side, wave.sent]));
  assert(finished != null && outbreaks.every(wave => wave.sent === wave.total), `대기 물결 출격: ${JSON.stringify(sent)}`);
  if (testingFort) {
    print(JSON.stringify({stress:true,stuck:audit.stuck,buried:audit.buried,crossed:audit.crossed}));
    assert(!audit.stuck && !audit.buried && !audit.crossed, JSON.stringify(audit));
  }
  return { peak, sent, finished, fullSave };
}

function benchHorde(withParty = false) {
  const { peak, sent, finished, fullSave } = stressOutbreaks();
  const record = fullSave.sieges.find(sg => sg.mons.length && sg.mons.length + DATA.FRONT.globalCap - peak <= DATA.FRONT.sideCap);
  const model = record.mons.find(m => m.flood && !m.elite && !m.intruder && m.kind !== 'bomber');
  // Pad the busiest real snapshot to exactly the cap. This fixture has no pending spawns.
  for (let i = peak; i < DATA.FRONT.globalCap; i++) record.mons.push({ ...model });
  for (const front of fullSave.sieges) {
    if (!front.outbreak) continue;
    front.outbreak.sent = front.outbreak.total;
    front.outbreak.released = true;
    for (const wave of front.outbreak.waves) wave.count = wave.spawned;
  }
  if (withParty) return benchGuildHorde(fullSave);
  const frames = 240, times = [];
  for (let run = 0; run < 25; run++) {
    localStorage.setItem('red-potion-save-v1', JSON.stringify(fullSave));
    assert(GAME.loadGame(), '성능 측정 저장 복원');
    for (const key of Object.keys(DATA.NESTS)) GAME.nestSt(key).peace = 3600;
    const live = GAME.S.sieges.flatMap(sg => sg.mons);
    assert(live.length === DATA.FRONT.globalCap, `250마리 부하 장면: ${live.length}`);
    // Keep the workload constant while the normal movement and combat update runs.
    for (const m of live) {
      m.hp = 1e6;
      m.withdrawAt = undefined;
      if (m.kind === 'bomber') m.structureCd = 1e6;
    }
    const before = Date.now();
    for (let i = 0; i < frames; i++) GAME.update(dt);
    times.push((Date.now() - before) / frames);
    assert(live.every(m => !m.dead), '측정 구간 내내 250마리 유지');
  }
  return { peak, sent, finished, frames: frames * times.length, live: DATA.FRONT.globalCap,
    msPerUpdate: +(times.reduce((sum, n) => sum + n, 0) / times.length).toFixed(3),
    slowestRunMeanMs: +Math.max(...times).toFixed(3) };
}

// Synthetic over-cap roster for the requested worst case. Both runs share all 250 enemies,
// eight posts, four ground defenders, the player's target and an identical saved scene.
function benchGuildHorde(snapshot) {
  localStorage.setItem('red-potion-save-v1',JSON.stringify(snapshot));
  GAME.loadGame();
  const p=GAME.S.p, g=GAME.guildOf();
  p.gold=10000; p.lv=11;
  while (g.level<3) GAME.guildUpgrade();
  [p.x,p.y]=DATA.FIELD1.spawn;
  function member(cls) {
    const id=g.nextId++, max=Math.round((55+DATA.GUILD.classes[cls].hp*11)*1.15);
    g.roster.push({id,cls,lv:11,grade:'hero',traits:['bold','steady'],name:cls,hp:max,max,
      kind:'adventurer',ally:true,xp:0,respawn:0,respawnDelay:60,pots:{red:0,orange:0}});
    return id;
  }
  for (let i=0;i<8;i++) assert(GAME.guildPost(i,member(['archer','thrower','mage','crossbow'][i%4])),'부하 사수');
  for (const cls of ['knight','dual','lancer','berserker']) GAME.guildAssign(0,member(cls));
  assert(GAME.guildOrder(0,'gate','east'),'부하 수비');
  for (const cls of ['archer','berserker','thrower']) GAME.guildAssign(1,member(cls));
  assert(GAME.guildOrder(1,'escort'),'부하 동행');
  GAME.saveGame();
  const saved=GAME.readSave();
  saved.pos=[edge+1.12,middle];
  const samples=[[],[]];
  for(let run=0;run<12;run++) for(const active of (run%2?[1,0]:[0,1])) {
    Math.random=rng(5900);
    localStorage.setItem('red-potion-save-v1',JSON.stringify(saved));
    GAME.loadGame();
    const hero=GAME.S.p, party=GAME.escortParty();
    const all=GAME.S.sieges.flatMap(sg=>sg.mons);
    assert(all.length===250&&GAME.guildOf().posts.filter(Boolean).length===8,'부하 복원');
    for(const a of GAME.guildMembers(party)){a.x=hero.x; a.y=hero.y;}
    if(!active) party.mission=null;
    // Keep all fifteen actors alive for the complete sample, including the front row.
    for(const a of GAME.guildOf().roster) a.hp=a.max=1e6;
    for(const m of all){
      m.hp=m.max=1e6; m.withdrawAt=undefined;
      if(m.kind==='bomber') m.structureCd=1e6;
    }
    for (const key in DATA.NESTS) GAME.nestSt(key).peace=3600;
    for(let i=0;i<240;i++){
      hero.hp=hero.maxhp;
      if(i%20===0) GAME.attackNearest();
      const before=preciseTime();
      GAME.update(dt);
      if(run>1) samples[active].push((preciseTime()-before)*1000);
    }
    assert(all.every(m=>!m.dead)&&GAME.guildOf().roster.every(a=>a.hp>0)&&!hero.dead,
      '250마리·8사수·4수비·동행 생존 유지');
  }
  const p95=samples.map(list=>list.sort((a,b)=>a-b)[Math.ceil(list.length*.95)-1]);
  return {live:250,posts:8,ground:4,framesPerGroup:samples[0].length,
    p95ms:p95,overheadPercent:(p95[1]/p95[0]-1)*100};
}

function hordeResults(side, firstSeed = 45) {
  const runTrials = (mode, count) => Array.from({ length: count }, (_, i) => runOutbreak(side, mode, firstSeed + i));
  // The v0.54 assertions below continue to exercise the original rules and bot.
  const features = [DATA.BURST, DATA.BANNER, DATA.PARRY], enabled = features.map(cfg => cfg.on);
  features.forEach(cfg => { cfg.on = false; });
  const human=DATA.RACES.human, skill=human.skill.bonus, weight=human.strength.weight;
  human.skill.bonus=0; human.strength.weight=0;
  const legacy = runTrials('outbreak', 10);
  human.skill.bonus=skill; human.strength.weight=weight;
  features.forEach((cfg, i) => { cfg.on = enabled[i]; });
  const solo = runTrials('outbreak', 10);
  const active = runTrials('outbreak-hero', 10);
  const guild = runTrials('outbreak-guild', 12);
  const idle = runTrials('collapse', 10);
  const range = (rows, key) => {
    const values = rows.map(r => r[key]).filter(n => n != null).sort((a, b) => a - b);
    const median = (values[Math.floor((values.length - 1) / 2)] + values[Math.floor(values.length / 2)]) / 2;
    return [values[0], +median.toFixed(2), values.at(-1)];
  };
  const held = rows => rows.filter(r => r.sent === DATA.FRONT.floodSize[side] && !r.breach && !r.dead && !r.remainingAssault).length;
  const stats = rows => ({
    hp: range(rows, 'gate'), gate: range(rows, 'percent'), pressure: range(rows, 'pressure'),
    afterCaptain: range(rows, 'afterCaptain'), completedAfterCaptain: rows.filter(r => r.afterCaptain != null).length,
    near: range(rows, 'peakNear'), red: range(rows, 'red'), orange: range(rows, 'orange'),
    deaths: rows.filter(r => r.dead).length, held: held(rows), below50: rows.filter(r => r.pressure < 50).map(r => r.seed),
    uses: Object.fromEntries(['bursts', 'banners', 'parries'].map(key => [key, rows.reduce((sum, r) => sum + r[key], 0)])),
  });
  return { side, level: LEGACY_LV[side], seed: firstSeed, off: stats(legacy), solo: stats(solo), active: stats(active),
    guild: { gate: range(guild, 'percent'), held: held(guild) },
    idle: { breach: range(idle, 'breach'), ruinedBySeed: idle.map(row => row.buildings.length), collapsed: idle.filter(r => r.breach != null).length } };
}

const mode = arguments[1];
const outbreakHeroClass = (mode === 'bench' ? arguments[5] : mode === 'outbreak-hero' && arguments[4]) || 'knight';
assert(Object.hasOwn(DATA.CLASSES, outbreakHeroClass), '주인공 직업');
// threat [seed=45] [all|side] [count=4]. Each fresh best-kit trial inherits the earned level.
if (mode === 'threat') {
  const seed = Number(arguments[2] ?? 45), count = Number(arguments[4] ?? 4);
  const dirs = !arguments[3] || arguments[3] === 'all' ? sides : [arguments[3]];
  assert(Number.isInteger(seed) && Number.isInteger(count) && count > 0 &&
    dirs.every(s => sides.includes(s)) && dirs.length*(count+1)<=120, 'threat 인자·120판 한도');

  const failures = [];
  function trial(side, i, start, scenario) {
    const absent = scenario === 'collapse';
    const r = runOutbreak(side, absent ? 'collapse' : 'outbreak-hero', seed+i, null, null, null, false, null, 'best', start);
    print(JSON.stringify({side,seed:seed+i,scenario,start,end:r.end,result:r.result,pressure:r.threatPeak,
      gate:r.percent,dead:r.dead,breach:r.breach}));
    assert(r.peakCount<=DATA.FRONT.sideCap, '방위 상한');
    if (r.dead || r.innerBreach!=null || r.result==='failure') assert(r.end===Math.max(0,start-1), '강등 누락');
    if (!absent && (r.dead || r.breach != null || !['hold','promotion'].includes(r.result))) failures.push(side+' best 방어 실패');
    if (absent && (r.breach==null || r.end!==start-1)) failures.push(side+' 부재 함락·강등');
    if (!absent && start>=2 && (r.threatPeak<45 || r.threatPeak>78)) failures.push(side+' 압박 목표 밖');
    return r.end;
  }
  for (const side of dirs) {
    let level = 0, testedTwo = false;
    for (let i=0; i<count; i++) {
      testedTwo ||= level===2;
      level=trial(side,i,level,'progression');
    }
    if (!testedTwo) {
      failures.push(side+' 자연 승급 후 2단 수비 표본 없음');
    }
    trial(side,count+1,Math.max(1,level),'collapse');
  }
  assert(!failures.length, failures.join(', '));
  quit();
}
if (mode === 'bench') {
  const seed = Number(arguments[2] || 45), count = Number(arguments[4] || 6);
  const dirs = !arguments[3] || arguments[3] === 'all' ? sides : [arguments[3]];
  assert(Number.isInteger(seed) && Number.isInteger(count) && count > 0 && dirs.every(s => sides.includes(s)), 'bench 인자');
  runBench(seed,count,dirs);
  quit();
}
function runBench(seed,count,dirs) {
  const results = [];
  const median = values => {
    values.sort((a,b) => a-b);
    const n = values.length;
    return n ? +((values[(n-1)>>1] + values[n>>1]) / 2).toFixed(2) : null;
  };
  for (const side of dirs) for (const setting of ['poor','normal','best','absent']) {
    const hero = setting !== 'absent', tier = hero ? setting : 'normal';
    const rows = Array.from({length:count}, (_,i) => runOutbreak(side, hero ? 'outbreak-hero' : 'collapse',
      seed+i, null, null, null, false, null, tier));
    const kills = rows.filter(r => r.captainAt != null);
    const result = {side, lv:DATA.CASTLE_BENCH[side].lv, cls:outbreakHeroClass, tier, hero, count,
      pressure:hero ? median(rows.map(r=>r.pressure)) : null, gate:median(rows.map(r=>r.gate)), percent:median(rows.map(r=>r.percent)),
      min:Math.min(...rows.map(r=>r.pressure)), breaches:rows.map(r=>r.breach), innerBreaches:rows.map(r=>r.innerBreach),
      deaths:rows.filter(r=>r.dead).length, captainKills:kills.length, captainSeconds:median(kills.map(r=>r.captainAt)),
      held:rows.filter(r=>!r.breach && !r.dead && r.sent === DATA.FRONT.floodSize[side] && r.clearedAt != null).length};
    print(JSON.stringify(result));
    results.push(result);
  }
  return results;
}
// facilities [first seed] [all|east|south|west|north] [count] [json]
// The table uses medians. A captain that withdrew has no kill time.
if (mode === 'fortify') {
  const rules = createGlobalObject();
  rules.arguments = [root];
  rules.load(root+'/tools/v112-fortify.js');
  const start = Number(arguments[2] || 45), count = Number(arguments[3] || 20);
  const rows = [], failed = [];
  for (const fort of ['none','wedge','spike','bar','wedge+spike','wedge+bar']) {
    const trials = hero => Array.from({length:count},(_,i) =>
      runOutbreak('east',hero ? 'outbreak-hero' : 'collapse',start+i,null,null,null,false,fort,'normal'));
    const hero = trials(true), idle = trials(false), all = [...hero,...idle];
    const med = (arr,k) => {
      const v = arr.map(r=>r[k]).filter(Number.isFinite).sort((a,b)=>a-b);
      return v.length ? (v[(v.length-1)>>1]+v[v.length>>1])/2 : null;
    };
    const held = r => !r.dead && r.breach == null && r.clearedAt != null && r.sent === DATA.FRONT.floodSize.east;
    const row = {fort, held:hero.filter(held).length, idleHeld:idle.filter(held).length,
      deaths:hero.filter(r=>r.dead).length, drift:Math.max(...hero.map(r=>r.drift)),
      captainSpikeDeaths:all.reduce((n,r)=>n+r.captainSpikeDeaths,0),
      pressure:med(hero,'pressure'), min:Math.min(...hero.map(r=>r.pressure)), hp:med(hero,'gate'),
      peak:med(hero,'frontPeak'), bursts:hero.reduce((a,r)=>a+r.bursts,0), clear:med(hero,'clearedAt'),
      reflect:med(hero,'reflection'), breach:med(idle,'breach'), collapsed:idle.filter(r=>r.breach!=null).length,
      stuck:0, buried:0, crossed:0};
    for (const k of ['stuck','buried','crossed']) row[k]=all.reduce((n,r)=>n+r.audit[k],0);
    if (row.held!==count) failed.push(fort+' 방어 성공 '+row.held+'/'+count);
    if (row.deaths || hero.some(r=>r.audit.retreat)) failed.push(fort+' 영웅');
    if (row.idleHeld || row.collapsed < count || row.captainSpikeDeaths) failed.push(fort+' 부재');
    if (row.stuck || row.buried || row.crossed) failed.push(fort+' 이동');
    rows.push(row); print(JSON.stringify(row));
  }
  const [base,wedge,spike,bar]=rows;
  if ((wedge.peak<base.peak*1.15 && wedge.peak<base.peak+1.5) || wedge.hp<base.hp+25 || !(wedge.bursts>base.bursts || wedge.clear<=base.clear-1)) failed.push('목책 몰이');
  if (spike.reflect<120 || spike.min<50) failed.push('가시 반격·압박');
  if (bar.hp-base.hp<130 || bar.breach==null || base.breach==null || bar.breach-base.breach<15) failed.push('빗장 지연');
  assert(!failed.length,failed.join(', ')); quit();
}
if (mode === 'posts') {
  if (arguments[5] != null) {
    const fraction = Number(arguments[5]);
    assert(fraction > 0 && fraction <= 1,'사수 피해 비교 배율');
    DATA.GUILD.postDamage = fraction;
  }
  const start = Number(arguments[2] || 45);
  const dirs = arguments[3] && arguments[3] !== 'all' ? [arguments[3]] : sides;
  const median = ns => {
    const sorted = ns.filter(n => n != null).sort((a,b) => a-b), n = sorted.length;
    return n ? +((sorted[(n-1)>>1]+sorted[n>>1])/2).toFixed(2) : null;
  };
  assert(Number.isInteger(start) && dirs.every(side=>sides.includes(side)),'비교 시드와 방위');
  const json = arguments[6] === 'json';
  const directions = {east:'동문',south:'남문',west:'서문',north:'북문'};
  const teams = {none:'0명',normal:'일반 2',hero:'영웅 1 + 일반 1'};
  if (!json) {
    print(`시드 ${start}~${start+9} · 시설 650G · 사수 피해 ${Math.round(100*DATA.GUILD.postDamage)}% · 중앙값`);
    print('| 방위 | 사수 | 주인공 | 성문 HP | 물약 압박 % | 대장 처치 초 | 처치 횟수 | 방어 성공 |');
    print('|---|---|---|---:|---:|---:|---:|---:|');
  }
  let balanced = true;
  for (const side of dirs) for (const shooters of ['none','normal','hero']) for (const hero of [true,false]) {
    const rows = Array.from({length:10},(_,i) => runOutbreak(side,hero ? 'outbreak-hero' : 'collapse',start+i,'quarry',null,shooters,arguments[4] !== 'guards'));
    const held = rows.filter(r => !r.breach && !r.dead && r.sent === DATA.FRONT.floodSize[side] && r.clearedAt != null).length;
    const pressure = hero ? median(rows.map(r => r.pressure)) : null;
    const result={side,shooters,hero,gate:median(rows.map(r=>r.gate)),pressure,
      captain:median(rows.map(r=>r.captainAt)),kills:rows.filter(r=>r.captainAt != null).length,held};
    if (json) print(JSON.stringify(result));
    else print(`| ${directions[side]} | ${teams[shooters]} | ${hero?'고정':'부재'} | ${result.gate} | ${pressure??'—'} | ${result.captain??'—'} | ${result.kills}/10 | ${held}/10 |`);
    assert(rows.every(r=>r.drift < 1e-7),'고정 수비 위치');
    if (!(hero ? pressure >= 50 && held === 10 : held === 0)) balanced = false;
  }
  assert(balanced, '고정 수비 10회·압박 50% 이상·부재 방어 0회');
  quit();
}
if (mode === 'facilities-herb') {
  // The right platform is 2.83 tiles from this fixed point on the north approach.
  for (const on of [false,true]) for (let seed=45; seed<55; seed++) {
    const r = runOutbreak('north','outbreak-hero',seed,'grinder',on);
    assert(r.drift < 1e-7 && r.pressure >= 50 && !r.dead && !r.breach && r.captainAt != null,
      '북문 약초 솥 비교 수비·압박 기준 ' + seed);
    assert(on ? r.depotRed >= DATA.DEFENSE.herb.reserve && r.depotRed < 150 : r.depotRed === 150,
      '약초 솥 스위치에 따른 창고 소비 ' + seed);
    print(JSON.stringify({ on, seed, gate:r.gate, pressure:r.pressure, captain:r.captainAt,
      cleared:r.clearedAt, depot:r.depotRed, dead:r.dead, breach:r.breach, drift:r.drift }));
  }
  quit();
}
if (mode === 'facilities') {
  const start = Number(arguments[2] || 45), count = Number(arguments[4] || 10);
  const directions = !arguments[3] || arguments[3] === 'all' ? sides : [arguments[3]];
  const json = arguments[5] === 'json';
  assert(Number.isInteger(start) && Number.isInteger(count) && count > 0 && directions.every(s=>sides.includes(s)), '시드·방위·횟수 확인');
  const names = { quarry:'궁수·투석', bowmen:'궁수 집중', furnace:'불화살·가마', grinder:'톱날·약초',
    battery:'가마·쇠뇌', infirmary:'문턱 포격', screen:'가마·궁수' };
  const median = values => {
    const a = values.filter(n => n != null).sort((a,b) => a-b);
    return a.length ? +((a[(a.length-1)>>1] + a[a.length>>1]) / 2).toFixed(2) : null;
  };
  const winners = [], results = [];
  if (!json) {
    print(`650골드 · 시드 ${start}~${start+count-1} · 시각은 경보부터 초`);
    print('| 방위 | 조합 | 수비 | 성문 HP | 압박 중앙/최저 % | 대장 처치 초 (횟수) | 돌파 초 | 방어 성공 |');
    print('|---|---|---|---:|---:|---:|---:|---:|');
  }
  for (const side of directions) {
    const atGate = [];
    for (const plan of Object.keys(facilityPlans)) {
      for (const hero of [true, false]) {
        const rows = Array.from({ length: count }, (_, i) => runOutbreak(side, hero ? 'outbreak-hero' : 'collapse', start+i, plan));
        const rec = { side, plan, hero, start, count, budget: 650, drift: Math.max(...rows.map(r=>r.drift)),
          gate: median(rows.map(r => r.gate)), pressure: hero ? median(rows.map(r => r.pressure)) : null,
          minPressure: hero ? Math.min(...rows.map(r => r.pressure)) : null, captain: median(rows.map(r => r.captainAt)),
          cleared: median(rows.map(r => r.clearedAt)), defeated: rows.filter(r => r.captainAt != null).length,
          held: rows.filter(r => !r.breach && !r.dead && r.sent===DATA.FRONT.floodSize[side] && r.clearedAt != null).length,
          breach: median(rows.map(r => r.breach)), below50: rows.filter(r => hero && r.pressure < 50).map(r => r.seed) };
        if (json) print(JSON.stringify(rec));
        else print(`| ${side} | ${names[plan]} | ${hero ? '고정' : '부재'} | ${rec.gate} | ${hero ? rec.pressure+' / '+rec.minPressure : '—'} | ${rec.captain ?? '—'} (${rec.defeated}) | ${rec.breach ?? '—'} | ${rec.held}/${count} |`);
        if (hero) atGate.push(rec);
        results.push(rec);
      }
    }
    atGate.sort((a,b) => b.held-a.held || b.gate-a.gate || (a.captain ?? Infinity)-(b.captain ?? Infinity));
    winners.push(atGate[0].plan);
  }
  if (!json) print('\n' + directions.map((side,i)=>side+' 1위 · '+names[winners[i]]).join(' / '));
  if (!json) print(`고정 수비 최저 압박 ${Math.min(...results.filter(r=>r.hero).map(r=>r.minPressure))}% · 영웅 부재 방어 성공 ${results.filter(r=>!r.hero).reduce((n,r)=>n+r.held,0)}회 · 1위 조합 ${new Set(winners).size}종`);
  assert(results.every(r=>r.drift<1e-7), '고정 수비 기사가 자리를 이탈함');
  if (start === 45 && count === 10) {
    assert(new Set(winners).size === directions.length, '방위별 최우수 조합 중복');
    assert(results.every(r=>r.hero ? r.minPressure>=50 : !r.held), '고정 수비 최저 압박 / 부재 시 범람 기준');
  }
  quit();
}
if (mode === 'stress') {
  const { peak, sent, finished } = stressOutbreaks();
  print(JSON.stringify({ peak, sent, finished })); quit();
}
if (mode === 'party-perf') { print(JSON.stringify(benchHorde(true))); quit(); }
if (mode === 'perf') { print(JSON.stringify(benchHorde())); quit(); }
if (mode === 'horde') {
  for (const side of (arguments[3] ? [arguments[3]] : sides))
    print(JSON.stringify(hordeResults(side, Number(arguments[2] || 45))));
  quit();
}
if (mode === 'pressure') {
  for (const side of (arguments[3] ? [arguments[3]] : sides))
    for (const dispatched of [false, true])
      print(JSON.stringify(naturalPressure(side, dispatched, Number(arguments[2] || 45))));
  quit();
}
if (mode==='inner-stand') {print(JSON.stringify(runOutbreak(arguments[3] || 'east',mode,Number(arguments[2] || 45),null,null,null,false,null,'normal',1)));quit();}
if (['outbreak', 'outbreak-hero', 'collapse', 'town-damage', 'outbreak-guild'].includes(mode)) {
  for (const side of (arguments[3] ? [arguments[3]] : sides))
    for (const seed of (arguments[2] ? [Number(arguments[2])] : [45, 46, 47]))
      print(JSON.stringify(runOutbreak(side, mode, seed)));
  quit();
}

checkRules();
if (arguments[1] === 'check') {
  checkGuild();
  const count = Number(arguments[2] || 3);
  assert(Number.isInteger(count) && count > 0,'check 시드 수');
  const results = runBench(45,count,sides), failures = [];
  for (const r of results) {
    const within = (v,lo,hi) => v >= lo && v <= hi;
    if (!r.hero) {
      if (r.held || r.captainKills || r.breaches.some(t => t == null)) failures.push(r.side+' 부재 함락');
      const [lo,hi] = r.side==='east' ? [75,115] : [110,190];
      if (!r.breaches.every(t=>within(t,lo,hi))) failures.push(r.side+' 함락 시각');
      if (!r.innerBreaches.every((t,i)=>t!=null && r.breaches[i]!=null && within(t-r.breaches[i],18,45))) failures.push(r.side+' 내성 지연');
      continue;
    }
    const [lo,hi] = {poor:[80,95],normal:[60,75],best:[30,48]}[r.tier];
    if (r.deaths) failures.push(r.side+' '+r.tier+' 사망');
    if (!within(r.pressure,lo,hi) || r.tier==='best' && r.min<25 ||
        r.tier==='normal' && !within(r.percent,30,58) || r.tier==='best' && r.percent<65 || r.tier!=='poor' && r.held!==count)
      failures.push(r.side+' '+r.tier);
  }
  for (const side of ['east','north']) {
    const row = runOutbreak(side,'outbreak-guild',45,null,null,null,false,null,'normal');
    const base = results.find(r=>r.side===side && !r.hero).breaches[0];
    if (row.breach==null || row.captainAt!=null) failures.push(side+' 지상조 함락');
    const delay = row.breach==null || base==null ? null : +(row.breach-base).toFixed(2);
    print(JSON.stringify({side,ground:3,breach:row.breach,base,delay}));
    if (delay==null || delay<45) failures.push(side+' 지상조 지연');
  }
  const stand=runOutbreak('east','inner-stand',45,null,null,null,false,null,'normal',1);
  const city=runOutbreak('east','town-damage',45,null,null,null,false,null,'normal');
  print(JSON.stringify({stand,city}));
  if (!stand.breach || stand.innerBreach!=null || stand.captainAt==null || stand.result!=='hold' || stand.depotLost) failures.push('내성 결전');
  if (!city.outerBuildings.length || !city.vaultIntact) failures.push('시가지 피해·창고 보호');
  const unattended = naturalPressure('north', false, 45), dispatched = naturalPressure('north', true, 45);
  assert(unattended.first && !dispatched.first && dispatched.maxPressure < 40, '방치 범람 및 파견 감압');
  try { stressOutbreaks(); } catch (error) { failures.push('동시 범람 '+error.message); }
  assert(!failures.length,failures.join(', '));
  print('범람 수치·동시 상한 검증 통과');
  quit();
}
if (arguments[1] === 'guild') {
  if (arguments[2]) DATA.FEEL.front.strength = Number(arguments[2]);
  for (const side of (arguments[3] ? [arguments[3]] : sides)) {
    for (const count of [2, 3]) {
      const rows = [1, 2, 3, 4, 5].map(seed => run(seed, null, side, dt, count)[side]);
      if (DATA.FEEL.front.strength === 1 && ['east', 'south'].includes(side)) {
        assert(rows.every(row => row.first == null || row.first >= (count === 2 ? 480 : 600)), '동·남문 목표 수비 시간');
      }
      print(JSON.stringify({ ...report(side, false, rows), adventurers: count, lv: Math.min(LEGACY_LV[side], DATA.MAX_LV),
        firstBySeed: rows.map(row => row.first === null ? null : +row.first.toFixed(2)) }));
    }
  }
  quit();
}
if (arguments[1] === 'dispatch') {
  for (const side of sides) print(JSON.stringify(runDispatch(side, Math.min(LEGACY_LV[side], DATA.MAX_LV), 51)));
  for (const side of ['east', 'north']) print(JSON.stringify(runDispatch(side, 4, 51)));
  quit();
}
const pilot = arguments[1]?.startsWith('pilot');
const all = !arguments[1] || arguments[1].endsWith('all');
const seeds = Array.from({ length: pilot ? 3 : 30 }, (_, i) => i + (pilot ? 1 : 101));
if (arguments[2]) DATA.FEEL.front.strength = Number(arguments[2]);
const clock = pilot ? 1 / 20 : dt;
const conditions = arguments[4] === 'hero' ? [true] : arguments[4] === 'facilities' ? [false] : [false, true];
const shared = all && conditions.includes(false) ? seeds.map(seed => run(seed, null, null, clock)) : null;
const selected = arguments[3] ? [arguments[3]] : sides;
for (const side of selected) {
  for (const hero of conditions) {
    const rows = !hero && shared ? shared.map(r => r[side]) :
      seeds.map(seed => run(seed, hero ? side : null, all ? null : side, clock)[side]);
    print(JSON.stringify(report(side, hero, rows)));
  }
}
