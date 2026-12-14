// jsc tools/v045-check.js -- .
// v1.14 빨강 홀드 0.26초, 수동 입력은 실제로 마실 수 있는 시각에 보낸다.
const root = arguments[0] || '.';
load(root + '/tools/headless-engine.js');
const dt = 1 / 60, D = DATA;
const classes = Object.keys(D.CLASSES);
const step = n => { for (let i = 0; i < n; i++) GAME.update(dt); };
const assert = (ok, test) => { if (!ok) throw Error(test); };
const town = D.FIELD1.town;
const mid = (town.x0 + town.x1 + 1) / 2;

function findWolf() {
  return GAME.S.mons.find(m => m.kind === 'wolf' && !GAME.inTown(m.homeX, m.homeY));
}

function combatRegression(cls) {
  Math.random = rng(45);
  GAME.newGame(cls);
  const { S } = GAME, { p } = S, m = findWolf();
  [p.x, p.y] = [m.x, m.y];
  p.chain = false;
  Object.assign(m, { d: { ...m.d, atk: 0, spd: 0, aggro: 0, aspd: .01 }, hp: 10000, max: 10000, atkCd: 999 });
  S.mons = [m];
  p.target = m;
  const arrows = p.arrows;
  step(36);
  assert(m.hp < m.max && (cls !== 'archer' || p.arrows < arrows), cls + ' 기본 공격');
  p.target = null;
  step(45);
  const before = m.hp;
  GAME.useSkill();
  if (cls==='peddler') {
    assert(p.tech.brew===20 && m.hp===before,'달이기 준비');
    p.hp--; GAME.drink('red');
    assert(p.tech.brew===19,'회복병에서 달이기 발동');
  }
  step(66);
  if (cls === 'berserker') assert(m.hp < before && p.skillCd>6 && p.skillCd<8 && p.tech.blood>=0, cls+' 내려찍기와 혈기');
  else if (cls === 'mage') assert(S.skels.length === 2 && p.skillCd > 0, cls + ' Q');
  else assert(m.hp < before && p.skillCd > 0, cls + ' Q');
  p.inv.red = 28;
  p.gold = 123;
  GAME.saveGame();
  assert(GAME.loadGame() && GAME.S.p.cls === cls && GAME.S.p.inv.red === 28 && GAME.S.p.gold === 123, cls + ' 저장');
}

for (const cls of classes) combatRegression(cls);
assert(D.STR.hold.every === .26, '물약 간격');
{
  const p = GAME.S.p, inv = p.inv, walls = GAME.wallOf();
  p.lv = 5;
  p.xp = 43;
  p.gold = 200;
  p.bld.shop = 1;
  assert(GAME.switchClass('lancer') && p.cls === 'lancer' && p.lv === 5 && p.xp === 43 && p.gold === 200 &&
    p.bld.shop === 1 && p.inv === inv && GAME.wallOf() === walls, '직업 변경 보존');
}
print('10직업 기본 공격·Q/패시브·저장 및 직업 변경 검증 통과');

// v0.45's five fuel classes share these three-gulp and legacy sheet rules.
for (const cls of ['dual','berserker','lancer','crossbow','thrower']) {
  GAME.newGame(cls);
  const { p } = GAME.S, m = findWolf();
  [p.x, p.y] = [m.x, m.y];
  GAME.S.mons = [m];
  Object.assign(m, { d: { ...m.d, atk: 0, spd: 0, aggro: 0 }, hp: 5000, max: 5000, atkCd: 999 });
  p.target = m;
  if (cls === 'crossbow') { p.tech.bolts = 0; p.tech.reload = p.atkCd = 1; }
  assert(GAME.drink('red'), cls + ' 전투 연료');
  const state = p.tech;
  if (cls === 'dual') assert(state.combo === 2 && state.reactionUntil === .7, '쌍검 물약');
  if (cls === 'berserker') assert(state.reactionUntil === 2.5, '광전사 물약');
  if (cls === 'lancer') assert(state.thrusts === 3 && GAME.playerRange(p) === 2.2, '창술 물약');
  if (cls === 'crossbow') assert(state.bolts === 6 && state.double && !state.reload, '석궁 물약');
  if (cls === 'thrower') assert(state.reactionUntil === 1.5, '도적 물약');
  GAME.S.t += D.POTIONS.red.minGap; GAME.drink('red');
  GAME.S.t += D.POTIONS.red.minGap;
  step(1);
  const attackTime = p.attackT;
  GAME.drink('red');
  assert(p.attackT === attackTime && state.fuel, cls + ' 공격 중 물약 3연타');
  const hp = m.hp;
  while (state.pending && GAME.S.t + dt < state.impactAt - 1e-9) step(1);
  assert(m.hp === hp, cls + ' 임팩트 전 피해 없음');
  const sheet = PIXEL_ENV.sheet, images = [];
  const attackSheet = { naturalWidth: 384, naturalHeight: 64 };
  PIXEL_ENV.sheet = key => key.startsWith('class/' + cls + '_atk') ? attackSheet : null;
  context.drawImage = (image, column) => { if (image === attackSheet) images.push(column / 64); };
  GAME.draw();
  assert(images.at(-1) < 3, cls + ' 임팩트 전 그림');
  step(2);
  assert(m.hp < hp && !state.fuel, cls + ' 임팩트 피해와 연료 소모');
  GAME.draw();
  assert(images.at(-1) === 3, cls + ' 네 번째 그림에서 타격');
  PIXEL_ENV.sheet = sheet;
  delete context.drawImage;
  GAME.draw(); // Exercise the fallback path with no sheet loaded in the headless engine.
}

function gateImpact(kind) {
  GAME.newGame('knight');
  const { S } = GAME, { p } = S;
  GAME.unlockStage(2, true);
  S.mons.length = 0;
  const gateX = town.x1 + 1;
  [p.x, p.y] = [kind === 'bomber' ? gateX + 1.1 : mid, mid];
  const gate = GAME.wallOf().gates.east, hp = GAME.gateMax(GAME.wallOf()), heroHp = p.hp;
  const front = GAME.startSiege([[kind, gateX + .65, mid]], { side: 'east', test: false });
  step(59);
  if (kind === 'bomber') assert(gate.hp === hp && !front.mons[0].dead, '폭탄 고블린 예고');
  step(33);
  if (kind === 'bomber') assert(gate.hp === hp - 18 && p.hp < heroHp && !front.mons.length, '폭탄 고블린 자폭');
  return hp - gate.hp;
}
gateImpact('bomber');
assert(gateImpact('ramcrew') === 2 * gateImpact('orc'), '공성 망치조 성문 피해');
print('전투 연료·임팩트 프레임·폭탄과 공성 망치 검증 통과');

function hunt(cls, seed) {
  Math.random = rng(seed);
  GAME.newGame(cls);
  const { S } = GAME, { p } = S;
  p.lv = 5;
  const c = p.c, growth = p.lv - 1;
  p.hp = p.maxhp = c.base.hp + c.grow.hp * growth;
  p.atk = c.base.atk + c.grow.atk * growth + GAME.gearAtk();
  p.def = c.base.def + c.grow.def * growth + GAME.gearDef();
  const speed = GAME.speedTier(cls, p.lv);
  p.aspd = speed.aspd; p.speedTier = speed.tier; p.chain = false;
  const [x, y] = D.FIELD1.field.nests[1].at;
  S.mons = S.mons.filter(m => m.kind === 'wolf' && Math.hypot(m.x - x, m.y - y) < 8);
  [p.x, p.y] = [S.mons[0].homeX, S.mons[0].homeY];
  let held = null, deaths = 0;
  const use = { red: 0, orange: 0 };
  for (let i = 0; i < 180 / dt; i++) {
    if (!p.target || p.target.dead) {
      const drop = GAME.drops.find(d => d.t >= .35 && Math.hypot(d.x - p.x, d.y - p.y) <= 4);
      const targets = S.mons.filter(m => !m.dead && Math.hypot(m.x - p.x, m.y - p.y) <= 14)
        .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
      p.target = targets.find(m => m.target === p) || (!drop && targets[0]) || null;
      p.moveTo = p.target ? null : drop || { x: x + 1.5, y: y + 1 };
    }
    const next = potionResponse(p, held);
    if (held !== next) { held = next; GAME.holdPotion(next); }
    if (p.target && p.skillCd === 0 && !c.skill.passive &&
        Math.hypot(p.target.x - p.x, p.target.y - p.y) <= GAME.playerRange(p)) GAME.useSkill();
    p.xp = 0;
    step(1);
    for (const k of ['red', 'orange']) { use[k] += c.kit[k] - p.inv[k]; p.inv[k] = c.kit[k]; }
    if (p.dead) {
      deaths++;
      GAME.holdPotion(null); held = null;
      GAME.respawn();
    }
  }
  GAME.holdPotion(null);
  return { kills: p.kills, red: use.red, orange: use.orange, deaths };
}

for (const cls of classes.filter(cls => D.CLASSES[cls].pixel)) {
  const results = [45, 46, 47].map(seed => hunt(cls, seed));
  const sum = key => results.reduce((n, r) => n + r[key], 0);
  print(JSON.stringify({ cls, killsPerMin: +(sum('kills') / 9).toFixed(2),
    potionsPerMin: +((sum('red') + sum('orange')) / 9).toFixed(2),
    red: sum('red'), orange: sum('orange'), deaths: sum('deaths'), runs: results }));
}

Math.random = rng(46);   // v0.48: 시드 45는 서쪽 첫 300초에 오크 기병이 우연히 0 (46~48은 7~8마리)
GAME.newGame('knight');
const { S } = GAME;
S.p.lv = 5;
S.p.dungeons = { watch: { wins: 1 }, fort: { wins: 1 } };
GAME.unlockStage(2, true);
for (const kinds of Object.values(D.FRONT.specials)) {
  for (const kind of kinds) {
    const m = S.mons.find(m => m.kind === kind);
    assert(m, kind + ' 들판 배치');
    [S.p.x, S.p.y] = [m.x, m.y];
    GAME.draw();
  }
}
S.mons.length = 0;
[S.p.x, S.p.y] = [mid, mid];
const seen = new Set(), counts = {};
for (let i = 0; i < 300 / dt; i++) {
  step(1);
  for (const front of S.sieges) for (const m of front.mons) {
    if (seen.has(m)) continue;
    seen.add(m);
    const row = counts[front.side] ||= {};
    row[m.kind] = (row[m.kind] || 0) + 1;
  }
}
print(JSON.stringify(counts));
for (const [side, specials] of Object.entries(D.FRONT.specials))
  for (const kind of specials) assert(counts[side]?.[kind] > 0, side + ' ' + kind + ' 출격');
