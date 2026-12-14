// v1.16 단일 평타와 범위 상한을 적용한 검사.
// jsc tools/v052-feel.js -- .
// 검사 안에서만 실제 게임 클로저의 상태를 읽는다. 배포 게임에는 검사 API를 싣지 않는다.
const root = arguments[0] || '.';
const loadFile = load;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return loadFile(path);
  const source = readFile(path), marker = '  window.GAME = {';
  if (!source.includes(marker)) throw Error('게임 진입점을 찾지 못함');
  (0, eval)(source.replace(marker, `  window.feelCheck = {
    spawnMon, newSwing, knightImpact, hurtMon, endHitSwing, reactFreeze, takeFreezeFrame,
    clearHitDisplay, hitKnock, currentPoise, effAspd, fireArrow, contacts, fx, projs,
    FEEL_UI, feelSave, feelLoad, CONTACT_FRAMES, drawContactLayer, pruneContacts,
    get remaining() { return visFreezeT; }, get frozen() { return visFrozen; },
    get focus() { return freezeFocus; }, get owner() { return freezeOwner; },
    center() { [camX, camY] = toScreenRaw(S.p.x, S.p.y); }
  };\n` + marker));
};
load(root + '/tools/headless-engine.js');
globalThis.load = loadFile;
const F = feelCheck, D = DATA, R = D.FEEL.react;
function check(ok, msg) { if (!ok) throw Error(msg); }
function near(a, b) { return Math.abs(a - b) < 1e-8; }
function scene(cls = 'knight') {
  Math.random = rng(52);
  GAME.newGame(cls);
  const {p} = GAME.S, at = GAME.S.mons.find(m => m.kind === 'wolf');
  Object.assign(p, { x: at.x, y: at.y, atk: 14, autoPot: false, chain: false, atkCd: 99 });
  GAME.S.mons = []; F.center(); return p;
}
function mob(kind, dx = .5, dy = 0) {
  return F.spawnMon(kind, GAME.S.p.x + dx, GAME.S.p.y + dy);
}
function sword(m, heavy = false) {
  const swing = F.newSwing();
  F.knightImpact(m, heavy, heavy ? 'heavy' : 'over', swing);
  return swing;
}
for (const [kind, d] of Object.entries(D.MONSTERS)) {
  check(['flesh','armor','bone','slime'].includes(d.material) && ['s','m','l'].includes(d.bodySize), kind + ' 재질/몸집');
  for (const key of ['name','hp','atk','def','spd','aspd','range','wind','xp','gold','loot','lootP','aggro','sprite'])
    check(typeof d[key]===typeof D.MONSTERS.wolf[key], kind+' 필수 필드 '+key);
  // v2.03a의 방패·거구·뿔피리병은 각각 별도 자세력을 가진다.
  check(d.poiseMax === ({ orc: 24, skelSoldier: 24, ogre: 40, ramcrew: 40, orcShield: 32, graveGiant: 48, orcHorn: 24 }[kind] || 0), kind + ' 자세력');
}
{
  scene();
  const orc = mob('orc');
  for (let i = 1; i <= 4; i++) {
    const h = sword(orc).main;
    check(h.tier === 1 && orc.hp === 120 - i * 9 && orc.poise === 24 - i * 6, '오크 약타 ' + i);
    check(h.guard === (i < 4) && h.broken === (i === 4), '오크 버팀/붕괴 ' + i);
    check(near(F.remaining, i < 4 ? .017 : .083), '오크 멈춤 표');
    F.clearHitDisplay();
    if (i < 4) GAME.S.t += .8;
  }
  const until = orc.breakUntil;
  GAME.S.t += .1;
  check(!sword(orc).main.broken && near(orc.breakUntil, until), '붕괴 동안 중복 차감');
  GAME.S.t = until + .001;
  check(F.currentPoise(orc) === 24, '320ms 뒤 복귀');
  const wolf = mob('wolf');
  check(!sword(wolf).main.guard && wolf.poise === 0, '늑대는 자세력 0');
  F.spawnMon('orc', 0, 0, orc);
  check(orc.poise === 24 && !orc.counterUsed && !Number.isFinite(orc.breakUntil), '재생성 초기화');
}
{
  scene();
  const m = mob('wolf', .4, .4);
  Object.assign(m, { state: 'windup', windT: .081, target: GAME.S.p });
  check(!sword(m).main.counter, '창 밖');
  m.windT = .08;
  const s = sword(m);
  check(s.main.counter && m.counterUsed && near(m.windT, .08) && F.focus === m, '창 안/추가 지연 0');
  check(!sword(m).main.counter, '한 예고에 카운터 1회');
  m.hitT = .115;
  const [x, y] = F.hitKnock(m);
  check(near(x, 0) && near(y, 4), '투영된 세로 축 약타 정점 4px');
  Object.assign(m, { state: 'chargeWind', chargeT: .1, counterUsed: false });
  check(sword(m).main.counter, '중형 돌진 예고 100ms');
}
{
  scene();
  const m = mob('wolf');
  for (const [speed, ms] of [[1.25,33],[1.5,33],[1.8,28],[2.15,24],[3,20],[4,16],[5.77,8]]) {
    F.clearHitDisplay(); GAME.S.p.feelAspd = speed; m.hp = m.max;
    check(sword(m).main.tier === 1 && near(F.remaining, ms / 1000), '공속 ' + speed);
    F.clearHitDisplay(); m.hp = m.max = 999;
    check(sword(m).main.tier === 0 && F.remaining === 0, '스침 무정지');
    m.max = D.MONSTERS.wolf.hp; m.x = GAME.S.p.x + .5;
  }
}
for (const hz of [30, 60, 120]) for (const speed of [1.18, 3, 3.34, 5.77]) {
  const p = scene();
  if (speed === 5.77) {
    p.aspd = 2.30; p.stStage = 3; p.haste1T = p.haste2T = 300;
    check(Math.abs(F.effAspd(p) - speed) < .01, '실효 공속 5.77');
  } else p.feelAspd = speed;
  const cap = speed > 3 ? .15 : .18, dt = 1 / hz;
  const frames = [];
  let peak = 0, hits = 0;
  for (let i = 1; i <= 4 * hz; i++) {
    // 승급과 강타가 겹쳐 계속 예산을 소진하는 조건.
    if (i / hz >= hits / speed) {
      F.reactFreeze({ id: i, main: { m: p, tier: 3 } }); hits++;
    }
    F.reactFreeze(null, .09);
    if (F.takeFreezeFrame(i / hz, dt)) frames.push(i);
    while (frames.length && frames[0] <= i - hz) frames.shift();
    peak = Math.max(peak, frames.length * dt);
    check(frames.length * dt <= cap + 1e-9, hz + 'Hz 최근 1초 상한 ' + speed);
  }
  check(peak >= cap - dt - 1e-8, '잔여 예산에서 프레임 승인');
}
{
  const p = scene(), boss = mob('boar'), ward = mob('slime', 8);
  boss.boss = true; ward.minion = true; GAME.S.boss = { m: boss, split: 0, t: 0, B: D.BOSS1 };
  const sounds = [];
  for (const name of ['slash','stanceHit','materialHit','arrowHit','accent','classHit']) {
    const original = GAME.SFX[name]; GAME.SFX[name] = (...args) => { sounds.push(name); return original(...args); };
  }
  check(!F.hurtMon(ward, 0, { ref: p, swing: F.newSwing(), primary: true }), '피해 0 반환');
  const hp = boss.hp;
  sword(boss);
  check(boss.hp === hp && !boss.hitT && F.remaining === 0 && !F.contacts.length && !sounds.length, '무적 기사 본타');
  check(F.fx.every(e => e.type === 'text' && e.text === '무적!'), '무적 전용 표시만');
  const side = mob('goblin', .6); GAME.S.t += .01;
  sword(boss,true);
  check(side.hp < side.max && !boss.hitT && !F.remaining && !sounds.length, '무적 본타와 유효 주변타');
  p.cls = 'archer'; p.c = D.CLASSES.archer; p.arrows = 3;
  F.fireArrow(boss, 1, false);
  GAME.S.mons = [boss]; boss.hp = Math.ceil(boss.max * D.BOSS1.splits[0][0]);
  boss.state = 'chase'; boss.atkCd = 99; boss.bossId = 2; p.target = null;
  GAME.update(.05);
  check(!F.projs.length && !boss.hitT && F.remaining === 0 && !sounds.length, '무효 화살 착탄');
}
{
  scene();
  const main = mob('orc');
  for (let i = 1; i < 250; i++) mob('slime', .55 + (i % 12) * .007, i % 11 * .01);
  const hp = main.hp, swing = sword(main,true);
  check(main.hp === hp - 9 && GAME.S.mons.filter(m => m.hp < m.max).length===4, '250마리 중 4마리 피해');
  const costs = F.contacts.reduce((n, c) => n + c.pieces, 0);
  check(costs === 7 && costs <= R.sparkMax && F.contacts.some(c => c.m === main && c.kind === 'guard'), '불꽃 상한과 본타 슬롯');
  check(F.owner === swing && near(F.remaining, .017), '3마리 주변타의 전역 멈춤 중복');
  check(!F.fx.some(e => e.type === 'spark'), '구판 불꽃 중복 없음');
  R.sparkMax = 0; F.pruneContacts(); check(!F.contacts.length, '패널 상한 0'); R.sparkMax = 12;
}
// 각 원화 장에 실제로 찍힌 도트의 불투명도·좌표·레이어를 확인한다.
{
  const cases = [
    ['wolf', 'flesh', 4, 133], ['orcrider', 'armor', 4, 100], ['skelarcher', 'bone', 5, 166],
    ['slime', 'slime', 5, 176], ['orc', 'guard', 4, 108], ['orc', 'broken', 7, 233],
    ['wolf', 'counter', 5, 150],
  ];
  const ctx = document.getElementById('view').getContext('2d'), fill = ctx.fillRect;
  let pixels = 0, tracing = false;
  ctx.fillRect = (...coords) => {
    if (!tracing) return fill(...coords);
    check(ctx.globalAlpha === 1 && ctx.globalCompositeOperation === 'source-over', '접점 불투명 합성');
    check(coords.every(Number.isInteger), '접점 정수 픽셀'); pixels++;
  };
  for (const [kind, effect, count, life] of cases) {
    const p = scene(), m = mob(kind);
    if (effect === 'counter') Object.assign(m, { state: 'windup', windT: .05 });
    const n = effect === 'broken' ? 4 : 1;
    for (let i = 0; i < n; i++) {
      const swing = F.newSwing();
      F.hurtMon(m, Math.ceil(m.max * .09), { ref: p, primary: true, swing });
    }
    const c = F.contacts.find(c => c.kind === effect);
    const ends = F.CONTACT_FRAMES[effect];
    check(c && ends.length === count && ends[count-1] === life, effect + ' 장수·수명');
    for (let i = 0; i < count; i++) {
      GAME.S.t = c.born + ((ends[i-1] || 0) + 1) / 1000;
      const layer = effect === 'broken' && i >= 5 ? 4 : ['guard','broken','counter'].includes(effect) ? 6 : 5;
      for (const z of [4,5,6]) {
        pixels = 0; tracing = true; F.drawContactLayer(z); tracing = false;
        check((pixels > 0) === (z === layer), effect + ' 겹침 순서 ' + i);
      }
    }
  }
  ctx.fillRect = fill;
}
// 그리기 진입점으로 강조 장과 해제 장을 모두 지나간다.
{
  const p = scene(), orc = mob('orc'), spare = mob('slime', 4);
  p.target = orc;
  for (let i = 0; i < 4; i++) { GAME.S.t += .5; sword(orc); }
  check(F.focus === orc, '붕괴 앞그리기');
  let ms = 2000;
  performance.now = () => ms;
  GAME.draw();
  check(F.frozen && F.focus === orc && F.contacts.some(c => c.kind === 'broken' && c.seen), '붕괴 첫 장 표시');
  for (let i = 0; i < 7; i++) { ms += 1000 / 60; GAME.S.t += 1/60; GAME.draw(); }
  check(!F.frozen && !F.focus, '멈춤 해제 후 원래 겹침 순서');
  spare.hitPack = orc.hitPack = '검사용 무리';
  spare.dead = true; orc.hp = 1; orc.x = p.x + .5;
  sword(orc); check(F.focus === orc && orc.dead, '무리 마지막 처치');
  const pos = [orc.x, orc.y]; ms += 1000 / 60; GAME.draw();
  check(orc.x === pos[0] && orc.y === pos[1], '사체 그리기 뒤 실좌표 보존');
}
{
  const values = { guard: false, counter: false, poiseScale: 1.6, counterWindowScale: .7,
    recoil: .5, sparkMax: 7, dim: .35, fastCap: .10, fastAt: 4, breakDmg: 1.2, breakStun: .1, counterDelay: .05 };
  const saved = { react: values, sfx: { materialMix: .6 } };
  for (const [group, keys] of Object.entries(saved)) for (const key of Object.keys(keys))
    check(F.FEEL_UI.some(it => it[0] === group && it[1] === key), '패널 항목 ' + key);
  GAME.feelApply(saved); F.feelSave();
  const raw = localStorage.getItem('rp_feel2');
  GAME.feelApply(null); F.feelLoad();
  check(JSON.stringify(D.FEEL) === raw, 'rp_feel2 저장/로드 전체 일치');
  for (const [key, value] of Object.entries(values)) check(R[key] === value, '왕복 ' + key);
  check(D.FEEL.sfx.materialMix === .6, '재질음 왕복');
  localStorage.setItem('rp_feel2', JSON.stringify({ react: { cap: .22, vib: .5 } }));
  F.feelLoad(); check(R.cap === .18 && R.vib === .5 && R.fastCap === .15, 'v0.52a 저장 이행');
  GAME.feelApply(null);
}
// 스피커 없이 실제 Web Audio 스케줄을 기록해 재질 두 층과 덕킹 해제 시각을 검사한다.
{
  const writes = [], voices = [];
  const param = () => ({
    setValueAtTime(v, t) { writes.push([v, t]); }, linearRampToValueAtTime(v, t) { writes.push([v, t]); },
    cancelScheduledValues() {}, exponentialRampToValueAtTime() {},
  });
  const node = () => ({ connect(to) { return to; } });
  globalThis.AudioContext = class {
    constructor() { this.currentTime = 10; this.sampleRate = 8000; this.destination = node(); }
    createGain() { return { ...node(), gain: param() }; }
    createOscillator() { return { ...node(), frequency: param(), start(t) { voices.push(t); }, stop() {} }; }
    createBuffer(_, n) { return { getChannelData: () => new Float32Array(n) }; }
    createBufferSource() { return { ...node(), playbackRate: {}, start(t) { voices.push(t); } }; }
    createBiquadFilter() { return { ...node(), frequency: {} }; }
  };
  for (const [material, n] of [['flesh',1],['armor',1],['bone',2],['slime',1]]) {
    voices.length = 0; GAME.SFX.materialHit(material, 2);
    check(voices.length === n, '재질음 발음 ' + material);
  }
  voices.length = writes.length = 0; GAME.SFX.accent(false, true);
  check(voices.length === 1 && writes.some(([v,t]) => v === 1 && near(t, 10.080)), '카운터 한 음·80ms 복귀');
  const layers = [], original = GAME.SFX.materialHit;
  GAME.SFX.materialHit = (mat, tier, gain = 1) => layers.push([mat, gain]);
  scene(); const main = mob('orc'); mob('slime', .6); mob('skelarcher', .7);
  sword(main,true);
  check(layers.length === 2 && layers[0][0] === 'armor' && layers[0][1] === 1 &&
    layers[1][0] !== 'armor' && layers[1][1] < .5, '범위타 주·차순위 재질음');
  GAME.SFX.materialHit = original;
}
print('오크 4타 붕괴·늑대·카운터·투영축·공속 7구간·30/60/120Hz 상한·무효 명중·250마리 불꽃 예산·rp_feel2 왕복 통과');
