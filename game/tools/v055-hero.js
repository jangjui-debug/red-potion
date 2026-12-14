// game/ 안에서 jsc tools/v055-hero.js -- .
const root = arguments[0] || '.';
const originalLoad = load, keydown = [];

globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  globalThis.addEventListener = (type, listener) => { if (type === 'keydown') keydown.push(listener); };
  const entry = '  window.GAME = {';
  (0, eval)(readFile(path).replace(entry, `  window.heroTest = {
    spawnMon, hurtMon, hurtPlayer, updateMon, updateAlly, stepHeroPush, walkable, castleWallTile, pushFrom,
    updateHero, newSwing, fx, castle, currentPoise, drawHeroSteam, drawPlantedFlag,
    drawHeatGlass, drawParryImpact, drawParryWindow, get focus() { return freezeFocus; }
  };\n` + entry));
};
load(root + '/tools/headless-engine.js');
globalThis.load = originalLoad;
const H = heroTest, D = DATA;
function check(ok, message) { if (!ok) throw Error(message); }
function near(a, b) { return Math.abs(a - b) < 1e-7; }
function field(cls = 'knight') {
  Math.random = rng(55);
  GAME.newGame(cls);
  GAME.unlockStage(2, true);
  const { p } = GAME.S, g = H.castle().gates.east;
  Object.assign(p, { x: g.x + 2, y: g.y, chain: false, atkCd: 99 });
  p.inv.orange = 30;
  GAME.S.mons = [];
  return p;
}
function mob(kind, dx, dy = 0) {
  const p = GAME.S.p, m = H.spawnMon(kind, p.x + dx, p.y + dy);
  m.hp = m.max = 10000;
  return m;
}
function hit(m, basic = true, heavy = false) {
  const swing = H.newSwing(); swing.basic = basic;
  H.hurtMon(m, 1, { ref: GAME.S.p, swing, heavy, primary: true, noStun: true });
  return swing;
}
function step(seconds) {
  for (let i = 0; i < Math.round(seconds * 100); i++) GAME.update(.01);
}
function gulp(kind) {
  const p = GAME.S.p;
  // v1.14 다음 수동 입력 가능 시각으로 진행한다.
  GAME.S.t = Math.max(GAME.S.t,p.potCd,kind==='orange' ? p.orangeCd : 0);
  p.hp = p.maxhp - 2;
  check(GAME.drink(kind), '실제 회복병 소비');
}
function invade() {
  const p = GAME.S.p;
  return GAME.startSiege([['ramcrew', p.x + .4, p.y]], { side: 'east' }).mons[0];
}
{
  const p = field('dual'), h = GAME.S.hero;
  for (let i = 0; i < 5; i++) mob('wolf', .5, i * .2);
  mob('wolf', 3.001);
  mob('wolf', 1).dead = true;
  gulp('red'); check(!h.heat, '살아 있는 적 5명, 반경 밖과 시체 제외');
  mob('wolf', 3);
  p.hp = p.maxhp;
  GAME.S.t = p.potCd;
  const red = p.inv.red;
  check(GAME.drink('red') && p.inv.red === red - 1 && !h.heat, '만피 수동 복용 0점');
  gulp('red'); gulp('orange');
  check(h.heat === 3, '정확히 6명, 빨강 1점·주황 2점');
  GAME.S.t += 3; H.updateHero(3); check(h.heat === 3, '마지막 병 뒤 3초 유지');
  GAME.S.t += .25; H.updateHero(.5); check(near(h.heat, 2.5), '경계에 걸친 프레임의 냉각');
}
{
  const p = field('archer'), h = GAME.S.hero;
  const aim = mob('wolf', .8), armor = mob('orc', 2.59), outside = mob('wolf', 2.61);
  const boss = mob('ogre', 2), dungeon = mob('ogre', -2);
  boss.boss = true; dungeon.dungeonBoss = {};
  mob('wolf', 2.8); mob('wolf', -2.8);
  for (let i = 0; i < 7; i++) gulp('orange');
  check(h.heat === 14 && !h.bursts, '14점 준비');
  const failed = H.newSwing(); failed.basic = true;
  H.hurtMon(aim, 0, { ref: p, swing: failed, primary: true });
  hit(aim, false); check(h.heat === 14, '무효 명중과 스킬은 열기 보존');
  const ox = armor.x, hp = armor.hp;
  const swing = hit(aim);
  check(!h.heat && h.bursts === 1 && H.focus === aim && swing.stageStop > 0, '첫 기본 명중 · 멈춤 장부/감광 대상');
  check(armor.hp === hp - Math.round(D.dmg(p.atk, 1, 1, armor.d.def) * 1.6) &&
    armor.hitTier === 3 && H.currentPoise(armor) === 12 && outside.hp === outside.max, '반경·피해·강 반응·자세력');
  for (const m of [boss, dungeon]) check(m.hp < m.max && !m.heroPush && !m.hitT && !m.hitStunT &&
    m.poise === m.d.poiseMax, '보스는 피해만');
  H.updateMon(armor, .175); check(near(armor.x - ox, .3), '넉백 도중 실제 위치');
  H.updateMon(armor, .175); check(near(armor.x - ox, .6) && !armor.heroPush, '0.35초·0.6칸');
  hit(aim); check(h.bursts === 1, '폭발 중복 방지');
  for (let i = 0; i < 7; i++) gulp('orange');
  hit(aim); check(h.bursts === 2, '재충전 후 다시 폭발');
  const art = H.fx.find(e => e.type === 'heatGlass');
  check(near(art.life - D.BURST.flight, 2), '착지 후 2초 잔해');
  H.drawHeatGlass(art, true); H.drawHeatGlass({ ...art, t: .5 }, false); H.drawHeroSteam(p);
}
for (const cls of Object.keys(D.CLASSES)) {
  const p = field(cls), m = mob('orc', .75);
  GAME.S.hero.heat = D.BURST.need;
  GAME.S.hero.lastDrink = GAME.S.t;
  p.target = m; p.atkCd = 0;
  step(.55);
  check(GAME.S.hero.bursts === 1 && m.hp < m.max, cls + ' 실제 기본 공격 발동');
}
{
  field();
  const m = mob('wolf', 1);
  // From an adjacent walkable tile, push against a real wall and water tile.
  for (const type of ['twall', 'water']) {
    const map = GAME.tiles;
    let tested = false;
    for (let y = 1; y < map.length - 1 && !tested; y++) for (let x = 1; x < map[y].length - 1 && !tested; x++) {
      const matches = type === 'twall' ? H.castleWallTile(x, y) : map[y][x] === type;
      if (!matches || H.walkable(x + .1, y + .5) || !H.walkable(x - .1, y + .5)) continue;
      m.x = x - .1; m.y = y + .5;
      H.pushFrom(m, { x: x - 1, y: m.y }, .6, .35, 'burst');
      for (let i = 0; i < 7; i++) H.stepHeroPush(m, .05);
      tested = m.x < x && H.walkable(m.x, m.y);
    }
    check(tested, type + ' 충돌');
  }
}
{
  const p = field(), h = GAME.S.hero, m = mob('wolf', .5), g = H.castle().gates.east;
  hit(m); check(!h.stand, '침공 없는 성문');
  const siege = invade();
  p.x = g.x - .2; hit(m); check(!h.stand, '성문 안 준비 불가');
  p.x = g.x + 4.01; hit(m); check(!h.stand, '문턱 4칸 밖');
  const wrong = GAME.S.sieges[0]; wrong.side = 'west';
  p.x = g.x + 1; hit(m); check(!h.stand, '다른 방위');
  wrong.side = 'east';
  hit(m); GAME.S.t += 2; hit(m); check(h.stand.start === 2, '명중 끊기면 준비 초기화');
  p.x += 2; H.updateHero(0); check(!h.stand, '정확히 2칸 이동 초기화');
  hit(m);
  for (let i = 1; i <= 5; i++) { GAME.S.t++; hit(m); }
  check(!GAME.plantBanner(), '준비 5초');
  GAME.S.t++; hit(m); check(h.stand.ready, '준비 6초');
  p.hp -= 30; GAME.holdPotion('red');
  const red = p.inv.red, before = m.hp, ox = m.x;
  for (const send of keydown) send({ key: 'v', preventDefault() {} });
  check(h.banners === 1 && !GAME.plantBanner() && m.hp === before, 'V 입력 · 깃발 1회·무피해');
  GAME.draw();
  check(h.flag.x === p.x && near(GAME.playerRange(p), p.c.range * 1.5), '설치 좌표·근접 사거리');
  H.drawPlantedFlag(h.flag);
  H.updateMon(m, D.BANNER.pushTime); check(near(ox - m.x, .8), '깃발 즉시 파동 0.8칸');
  const ally = { hp: 10, x: h.flag.x, y: h.flag.y, cd: 2 };
  H.updateAlly(ally, [], {}, .5); check(near(ally.cd, 1.4), '근거리 아군 공속');
  ally.x += 3.01; H.updateAlly(ally, [], {}, .5); check(near(ally.cd, .9), '범위 밖 아군 원속도');
  const hp = p.hp;
  H.hurtPlayer(6, siege); check(p.hp < hp, '깃발 중 피격');
  step(.3); check(p.inv.red < red, '깃발 입력 중 누르던 물약 연타 유지');
  GAME.holdPotion(null);
  const placed = h.bannerAt - 45;
  GAME.S.t = placed + 8; H.updateHero(0);
  check(!h.flag && GAME.playerRange(p) === p.c.range, '8초 종료');
  GAME.S.t = placed + 44.99; hit(m); check(!h.stand, '45초 전 재사용 불가');
  GAME.S.t = placed + 45; hit(m); check(h.stand && !h.stand.ready, '45초 뒤 다시 준비');
  h.heat = 9; h.bannerAt = GAME.S.t + 30;
  GAME.saveGame();
  check(GAME.readSave().v === 16 && GAME.loadGame() && !GAME.S.hero.bannerAt && !GAME.S.hero.heat, 'v16 불러오기 초기화');
}
{
  const p = field('archer'), m = mob('wolf', 2), h = GAME.S.hero;
  h.flag = { x: p.x, y: p.y, until: 8, side: 'east', region: GAME.S.region };
  const swing = H.newSwing(); swing.basic = true;
  H.hurtMon(m, 20, { ref: p, swing, primary: true });
  check(m.max - m.hp === 25 && GAME.playerRange(p) === p.c.range, '원거리 평타 피해 1.25배');
  H.hurtMon(m, 20, { ref: p, swing: H.newSwing(), primary: true });
  check(m.max - m.hp === 45, '스킬은 원래 피해');
}
{
  const p = field(), ogre = mob('ogre', 1), front = mob('wolf', 2.9), back = mob('wolf', .8), far = mob('wolf', 3.21);
  function wind(left) { Object.assign(ogre, { state: 'windup', windT: left, target: p, counterUsed: false }); }
  wind(.221); hit(ogre, true, true); check(ogre.state === 'windup', '0.22초 밖 강타');
  wind(.22); hit(ogre); check(ogre.state === 'windup', '일반타는 창 안에서도 취소 불가');
  gulp('red'); hit(back); hit(ogre); check(!GAME.S.hero.parries, '물약 뒤 첫 타에만 연료');
  gulp('red'); wind(.08);
  const parryAt = GAME.S.t;
  const oldHP = p.hp, swing = hit(ogre);
  check(!swing.main.counter && ogre.state === 'chase' && GAME.S.hero.parries === 1, '연료 명중이 기존 카운터에 우선');
  check(front.hp === front.max && back.hp === back.max - 1 && far.hp === far.max,
    'v1.16 연료 평타는 공격을 끊고 한 적만 타격');
  GAME.S.t += .79; H.updateMon(ogre, .79);
  check(ogre.x === p.x + 1 && p.hp === oldHP && near(ogre.staggerUntil, parryAt+.8), '0.8초 동안 취소된 공격 없음');
  GAME.S.t = parryAt+.8; H.updateMon(ogre, .01);
  check(ogre.state === 'windup' && p.hp === oldHP, '휘청 뒤 새 예비 동작부터 재개');
  GAME.S.t = parryAt+5.99; wind(.22); hit(ogre, true, true); check(ogre.state === 'windup', '동일 몬스터 잠금');
  GAME.S.t = parryAt+6; wind(.22); hit(ogre, true, true); check(GAME.S.hero.parries === 2, '6초 뒤 강타');
  const mark = H.fx.find(e => e.type === 'parrySteel');
  check(mark.overlap, '카운터와 겹치는 주황 접점'); H.drawParryImpact(mark);
}
{
  const p = field(), ram = invade(), sg = ram.siege, other = mob('ogre', .4), gate = GAME.wallOf().gates.east;
  other.siege = sg; sg.mons.push(other);
  function fullSwing(m) {
    Object.assign(m, { state: 'swall', windT: .1, structureCd: .1, structure: 'gate', hitStunT: 0,
      x: H.castle().gates.east.x + .7, y: p.y });
  }
  const hp = gate.hp;
  fullSwing(ram); H.drawParryWindow(ram); hit(ram, true, true);
  check(ram.structureCd > .22 && !ram.structure && ram.staggerUntil > 0, '망치조 풀스윙 취소');
  GAME.S.t = .79; H.updateMon(ram, .2); check(hp === gate.hp, '취소한 공성 피해 없음');
  fullSwing(other); GAME.S.t = 2.99; hit(other, true, true); check(other.structure === 'gate', '다른 몬스터도 같은 문 3초 잠금');
  GAME.S.t = 3; hit(other, true, true); check(!other.structure, '3초 뒤 오우거 성문 풀스윙 취소');
  const captain = mob('wolf', .7);
  captain.siege = sg; captain.elite = true; captain.state = 'windup'; captain.windT = .22;
  GAME.S.t = 6; hit(captain, true, true); check(captain.staggerUntil > 6, '중형 대장의 평타 예고');
}
{
  const p = field(), h = GAME.S.hero, ram = invade();
  for (let i = 0; i < 6; i++) mob('wolf', 1, i * .1);
  for (const cfg of [D.BURST, D.BANNER, D.PARRY]) cfg.on = false;
  for (let i = 0; i < 8; i++) { gulp('orange'); hit(ram); GAME.S.t++; }
  Object.assign(ram, { state: 'windup', windT: .08, counterUsed: false });
  const swing = hit(ram, true, true);
  check(!h.heat && !h.bursts && !h.stand && !GAME.plantBanner() && !h.parries && swing.main.counter &&
    ram.state === 'windup' && GAME.playerRange(p) === p.c.range, '세 기능 끔 · 기존 카운터와 사거리');
  GAME.feelApply(null);
}
{
  // Two independent pointers on the real pad handlers, with only the DOM mocked.
  const controls = new Map(), timers = [];
  const makeControl = () => {
    const el = element(), events = new Map();
    el.addEventListener = (type, fn) => events.set(type, fn);
    el.press = (type, pointerId) => events.get(type)?.({ pointerId, preventDefault() {}, stopPropagation() {} });
    el.querySelector = key => {
      if (!controls.has(key)) controls.set(key, makeControl());
      return controls.get(key);
    };
    return el;
  };
  document.createElement = makeControl; document.head = element();
  globalThis.setInterval = fn => timers.push(fn);
  globalThis.getComputedStyle = () => ({ display: 'none' });
  const p = field(), m = invade(), h = GAME.S.hero;
  load(root + '/js/pad.js');
  const flag = controls.get('#v-banner'), red = controls.get('#v-red');
  check(flag.disabled, '패드 준비 전 비활성');
  for (let i = 0; i <= 6; i++) { GAME.S.t = i; hit(m); }
  timers[0](); check(!flag.disabled, '패드 버튼 준비');
  p.hp -= 30; red.press('pointerdown', 1);
  const remaining = p.inv.red;
  flag.press('pointerdown', 2); flag.press('pointerup', 2);
  step(.3);
  check(h.banners === 1 && p.inv.red === remaining - 1, '두 번째 손가락의 깃발 입력 뒤 첫 손가락 연속 복용');
  red.press('pointerup', 1);
  step(.3); check(p.inv.red === remaining - 1, '누른 손가락을 뗄 때만 연속 복용 종료');
}
{
  const writes = [], notes = [], noises = [];
  const node = () => ({ connect(to) { return to; } });
  const parameter = () => ({ setValueAtTime(v, t) { writes.push([v, t]); },
    linearRampToValueAtTime(v, t) { writes.push([v, t]); }, cancelScheduledValues() {}, exponentialRampToValueAtTime() {} });
  globalThis.AudioContext = class {
    constructor() { this.currentTime = 1; this.sampleRate = 8000; this.destination = node(); }
    createGain() { return { ...node(), gain: parameter() }; }
    createOscillator() { return { ...node(), frequency: parameter(), start(t) { notes.push(t); }, stop() {} }; }
    createBuffer(_, n) { return { getChannelData: () => new Float32Array(n) }; }
    createBufferSource() { return { ...node(), start(t) { noises.push(t); } }; }
    createBiquadFilter() { return { ...node(), frequency: {} }; }
  };
  GAME.SFX.parry();
  check(notes.length === 1 && writes.some(([v,t]) => v === 1 && near(t, 1.08)), '금속 한 음·80ms 뒤 음량 복귀');
  notes.length = 0; GAME.SFX.heatBurst();
  check(noises.length === 1 && notes.length === 2, '유리 파열음·저음 폭발 합성');
}
print('v0.55 열기·10직업 명중·보스·지형 충돌·깃발·아군·동시 복용·맞받아치기·v16 저장·끄기 검증 통과');
