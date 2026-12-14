// game/ 안에서 jsc tools/v054-defense.js -- .
const root = arguments[0] || '.';
const loadFile = load;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return loadFile(path);
  const source = readFile(path), marker = '  window.GAME = {';
  if (!source.includes(marker)) throw Error('게임 진입점 없음');
  (0, eval)(source.replace(marker, `  window.defenseTest = {
    beginOutbreak, updateOutbreak, hurtMon, updateMon, updateSiege, breach, syncDefenseControls, gateButtons,
    camera(x, y, width = 2400) {
      [camX, camY] = toScreenRaw(x, y); VW = width; VH = width; lastDrawMs = 0;
    }
  };
` + marker));
};
load(root + '/tools/headless-engine.js');
const F = defenseTest, storageKey = 'red-potion-save-v1';
function check(ok, why) { if (!ok) throw Error(why); }
const close = (a, b) => Math.abs(a - b) < 1e-7;
function field() {
  Math.random = rng(54);
  GAME.newGame('knight');
  GAME.unlockStage(2, true);
  GAME.S.mons.length = 0;
  GAME.S.p.dungeons = { watch: { wins: 1 }, fort: { wins: 1 } };
  for (const key of Object.keys(DATA.NESTS)) GAME.nestSt(key).peace = 3600;
}
function start(key) {
  check(F.beginOutbreak(key), key + ' 경보');
  return GAME.S.sieges.find(sg => sg.outbreak?.key === key);
}
function advance(sg, seconds) {
  for (let i = 0; i < Math.round(seconds * 20); i++) F.updateOutbreak(sg, .05);
}
function reload() {
  GAME.saveGame();
  check(GAME.readSave().v === 16 && GAME.loadGame(), 'v16 저장 왕복');
  return GAME.S.sieges[0];
}
for (const [key, nest] of Object.entries(DATA.NESTS)) {
  field();
  const sg = start(key), wave = sg.outbreak, side = nest.side, ranks = DATA.FRONT.formation[side];
  const total = DATA.FRONT.floodSize[side], sizes = [];
  let signals = 0;
  const original = GAME.SFX.gateSignal;
  GAME.SFX.gateSignal = direction => { check(direction === side, '방위별 신호'); signals++; };
  for (let act = 0; act < 3; act++) {
    advance(sg, 13);
    const troops = sg.mons.filter(m => m.hordeId === act), part = wave.waves[act];
    const count = Math.floor(total * (act + 1) / 3) - Math.floor(total * act / 3);
    check(wave.act === act + 1 && part.count === count && troops.length === count, key + ' 막별 배정');
    sizes.push(troops.length);
    check(troops.filter(m => m.elite).length === Number(act === 2), key + ' 대장 수');
    if (act === 0) check(troops.filter(m => m.kind === ranks.scout).length > count / 2, key + ' 선발대');
    if (act === 1) check(troops.some(m => m.kind === ranks.special) &&
      troops.filter(m => m.kind === nest.main).length > troops.filter(m => m.floodRole !== 'subBoss' && m.kind !== DATA.FRONT.floodArchers[side]).length / 2, key + ' 본대');
    if (act === 2) check(troops.some(m => m.kind === ranks.guard && m.veteran) &&
      troops.some(m => m.kind === nest.captain && m.elite), key + ' 대장·근위대');
    for (const m of troops) m.hordeReady = true;
    F.updateOutbreak(sg, .05);
    check(signals === act + 1 && close(part.chargeDue - part.time, 3), key + ' 3초 전 신호');
    advance(sg, 2.95);
    check(!part.charged, '경보 도중 조기 돌격');
    F.updateOutbreak(sg, .05);
    check(part.charged && close(part.chargeAt, part.chargeDue), '돌격 시각');
    if (act < 2) {
      // 다음 막까지 기존 병력을 처치해 북문도 방위 상한 안에서 점검한다.
      for (const m of troops) F.hurtMon(m, m.hp, { facility: true });
      F.updateSiege(.05);
      advance(sg, 3.9);
    }
  }
  check(sizes.reduce((a, b) => a + b) === total && wave.sent === total, key + ' 출격 총수');
  GAME.SFX.gateSignal = original;
}
print('8개 둥지의 3막 편성·대장 수·돌격 3초 신호 통과');

function fullEast() {
  field();
  const sg = start('cave');
  advance(sg, 53);
  check(sg.outbreak.released && sg.mons.length === 90, '동문 90기 준비');
  return sg;
}
for (const source of ['hero', 'facility', 'adventurer']) {
  let sg = fullEast(), wave = sg.outbreak;
  const other = start('watch');
  advance(other, 13);
  const g = GAME.wallOf().gates.east, p = GAME.S.p;
  const captain = sg.mons.find(m => m.elite);
  if (source === 'adventurer') {
    g.hp = 0;
    F.breach('east', GAME.wallOf(), false);
    captain.intruder = true; [captain.x, captain.y] = [p.x, p.y];
    g.hp = 180; // 반격 전 수리가 끝나도 돌파 기록이 남는다.
  }
  if(source==='hero') {p.x=captain.x;p.y=captain.y;}
  const ally = {x:captain.x,y:captain.y, lv: 1, xp: 0, loot: {}, traits: ['steady'], grade:'normal', cls:'knight' };
  const hit = source === 'hero' ? { ref: p } : source === 'facility' ? { facility: true } :
    { facility: true, adventurer: ally };
  F.hurtMon(captain, captain.hp, hit);
  const grunts = sg.mons.filter(m => m.floodRole === 'grunt');
  const guards = sg.mons.filter(m => m.floodRole === 'guard');
  check(wave.captain && grunts.length && grunts.every(m => m.fleeLeft === 4 && !m.target && !m.siegePath), source + ' 졸개 전원 도주');
  check(guards.length && guards.every(m => !m.dead && m.fleeLeft == null) &&
    other.mons.every(m => m.fleeLeft == null), '근위대·다른 방위 유지');
  F.updateSiege(.05);
  const expected = source === 'adventurer' ? 'torn' : 'whole';
  check(wave.rewarded && g.flags.join() === expected && GAME.wallOf().chests.length === 1, '상자와 전리 깃발');

  const runner = grunts[0], x = runner.x, y = runner.y;
  F.camera(x, y);
  F.updateMon(runner, .5);
  check(close(runner.x - x, runner.d.spd * 1.8 * .5) && runner.y === y && runner.fleeLeft === 3.5, '도주 속력과 방향');
  sg = reload(); wave = sg.outbreak;
  const r = sg.mons.find(m => m.fleeLeft === 3.5), hero = GAME.S.p;
  check(r && close(r.x, runner.x) && r.y === runner.y && wave.act === 3 &&
    GAME.wallOf().gates.east.flags.join() === expected, '막·도주 좌표·남은 시간·깃발 복원');
  F.camera(r.x, r.y); hero.x=r.x;hero.y=r.y;
  const kills = hero.kills, xp = hero.xp, killed = wave.killed;
  const dropsBefore = GAME.drops.length;
  F.hurtMon(r, 1, { facility: true });
  check(!r.dead && r.hp === r.max, '시설은 도주병 추격 보상 없음');
  Math.random = () => r.d.lootP * .75; // 일반 드랍 구간이지만 절반 확률 밖
  F.hurtMon(r, 1, { ref: hero });
  const drops = GAME.drops.slice(dropsBefore);
  check(r.dead && hero.kills === kills + 1 && hero.xp - xp === Math.floor(r.d.xp / 2) &&
    drops.filter(d => d.kind === 'gold').reduce((n, d) => n + d.n, 0) === Math.floor(r.d.gold / 2) &&
    !drops.some(d => d.kind === r.d.loot), '추격 1타와 절반 보상');
  const rest = sg.mons.filter(m => m.fleeLeft != null && !m.dead);
  const offscreen = rest.pop(); offscreen.x += 100;
  F.updateMon(offscreen, .05);
  check(offscreen.dead, '화면 이탈 제거');
  for (const m of rest) {
    F.updateMon(m, 3.95);
    check(!m.dead, '화면 안에서는 4초 보장');
    F.updateMon(m, .05);
  }
  F.updateSiege(.05);
  check(!sg.mons.some(m => !m.dead && m.floodRole === 'grunt') &&
    sg.mons.filter(m => m.floodRole === 'guard').length === guards.length, '도주 완료·근위 잔류');
  check(wave.killed === killed + 1 && hero.kills === kills + 1 && GAME.drops.length === dropsBefore + drops.length &&
    GAME.wallOf().chests.length === 1 && GAME.wallOf().gates.east.flags.length === 1, '자연 소멸 무보상·중복 보상 방지');
}
print('세 처치 주체·돌파 후 반격·도주 수명과 속도·보상·저장 왕복 통과');

{
  const sg = fullEast(), wave = sg.outbreak, g = GAME.wallOf().gates.east;
  g.flags = ['torn','whole','torn','whole','torn'];
  for (const m of sg.mons.filter(m => !m.elite).slice(0, 72)) F.hurtMon(m, m.hp, { facility: true });
  F.updateSiege(.05);
  check(!wave.captain && wave.killed === 72 && !wave.rewarded && g.flags.join() === 'torn,whole,torn,whole,torn', '대장 생존 중 기존 깃발 다섯 장 유지');
  const captain = sg.mons.find(m => m.elite);
  F.hurtMon(captain, captain.hp, { facility: true }); F.updateSiege(.05);
  check(GAME.wallOf().chests.length === 1 && g.flags.join()==='whole,torn,whole,torn,whole', '80% 후 대장 처치 중복 금지');
}
{
  field(); const sg = start('cave');
  advance(sg, 13); GAME.saveGame();
  const old = GAME.readSave();
  old.v = 7;
  for(const unit of old.sieges[0].mons){
    unit.x-=DATA.FIELD1.center-96;unit.y-=DATA.FIELD1.center-96;
  }
  const record = old.sieges[0], event = record.outbreak;
  delete event.act; delete event.breached;
  for (const gate of Object.values(old.walls[1].gates)) delete gate.flags;
  // v0.48 첫 물결 맨 앞 대장, 7·11번째 주기로 특수와 정예가 섞인다.
  for (const m of record.mons) {
    const i = m.floodIndex;
    m.elite = i === 0;
    m.kind = !i ? 'gobChief' : i % 7 === 1 ? 'wolfrider' : i % 7 === 2 ? 'bomber' : 'goblin';
    delete m.floodRole; delete m.fleeLeft;
  }
  localStorage.setItem(storageKey, JSON.stringify(old));
  check(GAME.loadGame(), 'v7 불러오기');
  let front = GAME.S.sieges[0];
  check(GAME.wallOf().gates.east.flags.length === 0 && front.outbreak.act == null &&
    front.mons[0].elite && front.mons[11].veteran, 'v7 기본값과 기존 대장·정예');
  F.hurtMon(front.mons[0], 1e6, { facility: true });
  F.updateSiege(.05); front = reload(); advance(front, 41);
  check(front.outbreak.sent === 90 && front.outbreak.captain && front.outbreak.rewarded &&
    !front.mons.some(m => m.fleeLeft != null || m.elite || m.floodRole) &&
    GAME.wallOf().gates.east.flags.length === 0, 'v7 대장 사망 후 기존 방식으로 3차까지 출격');
  for (const m of front.mons) F.hurtMon(m, m.hp, { facility: true });
  F.updateSiege(.05);
  check(!GAME.S.sieges.includes(front), 'v7 범람 정상 종료');
  GAME.nestSt('cave').rebuild = 0;
  check(start('cave').outbreak.act === 0, '다음 범람은 v8');
}
print('80% 조건·깃발 5장·v7 범람 종료와 다음 범람 이행 통과');

{
  const stub = UI;
  loadFile(root + '/js/ui.js');
  const { placeGateBadges, gateBadge } = UI;
  globalThis.UI = stub;
  Object.assign(UI, { placeGateBadges, gateBadge });
  const buttons = F.gateButtons;
  for (const side of ['east','south','west','north','']) {
    const el = element(), children = { span: element(), u: element() }, classes = new Set();
    el.dataset.side = side;
    el.querySelector = key => children[key];
    el.classList.toggle = (key, on) => on ? classes.add(key) : classes.delete(key);
    el.classList.contains = key => classes.has(key);
    buttons.push(el);
  }
  GAME.newGame('knight');
  F.syncDefenseControls();
  const nav = document.getElementById('gate-nav');
  check(nav.hidden, '1단계 뱃지 숨김');
  GAME.unlockStage(2, true);
  const sg = start('cave'), east = buttons[0];
  F.syncDefenseControls();
  check(!nav.hidden && !east.hidden && east.classList.contains('warning'), '2단계 경보 맥동');
  advance(sg, 13);
  for (const m of sg.mons) m.hordeReady = true;
  F.updateOutbreak(sg, .05);
  GAME.wallOf().gates.east.hp = 180;
  F.syncDefenseControls();
  check(east.classList.contains('urgent') && east.querySelector('span').textContent === '30명\n원9 보1' &&
    east.querySelector('u').style.width === '50%', '병력 수·내구도·임박 표시');
  reload();
  let signals = 0;
  const sound = GAME.SFX.gateSignal; GAME.SFX.gateSignal = () => { signals++; };
  advance(GAME.S.sieges[0], 3);
  F.syncDefenseControls();
  check(!east.classList.contains('urgent') && !signals, '경보 중 저장 후 중복음 없이 돌격');
  GAME.SFX.gateSignal = sound;
  DATA.FRONT.gateBadges = false; F.syncDefenseControls();
  check(nav.hidden, '뱃지 끄기');
  DATA.FRONT.gateBadges = true;
  const css = readFile(root + '/css/style.css');
  check(css.includes('width: 54px; height: 44px;'), '터치 영역 CSS');
  for (const [width, height] of [[320,568],[360,740],[390,844],[568,320],[667,375],[844,390]]) {
    const bar = height - 84, pad = bar - 182;
    UI.placeGateBadges(buttons, { width, height, top: 0 }, bar, pad);
    const rects = buttons.slice(0, 4).map(b => [parseInt(b.style.left), parseInt(b.style.top), 54, 44]);
    const obstacles = [[0,bar,width,84],[18,pad,168,168],[width-208,pad-2,190,170]];
    const overlaps = ([x,y,w,h], [a,b,c,d]) => x < a+c && a < x+w && y < b+d && b < y+h;
    rects.forEach((r,i) => {
      check(r[0] >= 0 && r[1] >= 0 && r[0]+r[2] <= width && r[1]+r[3] <= height &&
        ![...obstacles,...rects.slice(i+1)].some(o => overlaps(r,o)), width+'×'+height+' 뱃지 위치');
    });
  }
}
print('방위 뱃지 수치·경보 복원·표시 스위치와 휴대폰 6개 크기 배치 통과');

{
  field();
  const p = GAME.S.p, town = DATA.FIELD1.town;
  p.x = town.x1 + 4; p.y = (town.y0 + town.y1 + 1) / 2;
  const sg = GAME.startSiege(Array.from({ length: 16 }, () => ['goblin',p.x + .6,p.y]), { side: 'east' });
  for (const m of sg.mons) { m.rusher = false; F.updateMon(m, .05); }
  check(sg.mons.every(m => m.target === p), '16명 동시 포위');
}
{
  field(); const sg = start('cave');
  advance(sg, 50.1);
  const captain = sg.mons.find(m => m.elite);
  check(captain && sg.outbreak.sent < 90, '3막 출격 중 대장');
  F.hurtMon(captain, captain.hp, { facility: true });
  advance(sg, 3);
  check(sg.outbreak.sent === 90 && sg.mons.filter(m => m.floodRole === 'grunt').every(m => m.fleeLeft === 4) &&
    sg.mons.filter(m => m.floodRole === 'guard').every(m => m.fleeLeft == null), '출격 중 막타 이후 후속 병력 처리');
}
print('16명 동시 포위 및 대장 조기 처치 때 미출격 병력 보존 통과');
