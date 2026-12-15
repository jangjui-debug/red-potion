// game/ 안에서 jsc tools/v234g-matchup.js -- .
// v2.34g 디펜스 D-2: 포대 × 적 병과 상성 · 충차 감쇄 중복 없음 · 불붙은 기름 → 방패 감쇄 해제 · 모서리 망루 사거리 +1.5 · 지휘소 구멍 판독
const root = arguments[0] || '.';
const original = load;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return original(path);
  (0, eval)(readFile(path).replace('  window.GAME = {', '  window.fixture = { castle, facilityHit, areaFacilityHit, towerStats, updateSiege };\n  window.GAME = {'));
};
load(root + '/tools/headless-engine.js');
globalThis.load = original;
const F = fixture, G = GAME, D = DATA, M = D.DEFENSE.matchup;
let n = 0;
function check(ok, why) { n++; if (!ok) throw Error('FAIL: ' + why); }
function field() {
  Math.random = rng(2347);
  G.newGame('knight'); G.unlockStage(2, true);
  G.S.mons = []; G.S.p.gold = 30000; G.S.p.chain = false; G.S.p.x = 20; G.S.p.y = 20;
  return G.wallOf();
}
const GA = side => F.castle().gates[side];
function front(side, list) {
  const g = GA(side);
  const f = G.startSiege(list.map(k => [k, g.x + g.dx * 6, g.y + g.dy * 6]), { side, test: false });
  check(f, side + ' 전선');
  f.mons.forEach((m, i) => { m.hp = m.max = 5000; m.x = g.x + g.dx * 6 + i * 3 * (g.dy ? 1 : 0); m.y = g.y + g.dy * 6 + i * 3 * (g.dx ? 1 : 0); });
  return f;
}
const lost = (m, f) => { m.hp = 5000; f(); return 5000 - m.hp; };

// 1 상성표 완전성·범위 · 병과마다 카운터(≥1.3)와 불리(≤0.85)가 있다
const rows = ['bow', 'magic', 'stone', 'blade', 'oil'], cols = ['shield', 'banner', 'archer', 'rush', 'breaker', 'ram', 'ladder', 'tunnel', 'catapult'];
check(rows.every(r => cols.every(c => M[r][c] >= .2 && M[r][c] <= 2)), '배율 0.2~2.0');
check(cols.every(c => rows.some(r => M[r][c] >= 1.3) && rows.some(r => M[r][c] <= .85)), '병과마다 카운터·불리 포대');
check(Object.values(M.rows).every(r => rows.includes(r)), '포대 → 줄 매핑');

// 2 실제 피해: 궁수 vs 방패병(오크) -35% · 마법 vs 오크 +45% · 톱날 vs 늑대 +40%
field();
let f = front('east', ['orc', 'wolf', 'skelarcher']);
const [orc, wolf, sk] = f.mons;
check(lost(orc, () => F.facilityHit(orc, 100, false, 'archer')) === 65, '궁수→오크 65');
check(lost(orc, () => F.areaFacilityHit(orc, 100, {}, 'magic')) === 145, '마법→오크 145');
check(lost(wolf, () => F.areaFacilityHit(wolf, 100, {}, 'saw')) === 140, '톱날→늑대 140');
check(lost(sk, () => F.facilityHit(sk, 100, false, 'tower')) === 135, '성탑→해골궁수 135');
check(lost(orc, () => F.facilityHit(orc, 100)) === 100, '출처 없는 피해(화상 등)는 배율 없음');

// 3 충차: 상성표 0.5 한 번만(옛 -50%와 겹쳐 0.25가 되지 않음) · 기름은 1.75
G.armSpecial(orc, 'ram');
check(G.foeClass(orc) === 'ram', '충차 칸');
check(lost(orc, () => F.facilityHit(orc, 100, false, 'archer')) === 50, '궁수→충차 50(중복 감산 없음)');
check(lost(orc, () => F.areaFacilityHit(orc, 100, {}, 'oil')) === 175, '기름→충차 175');
check(lost(orc, () => F.facilityHit(orc, 100)) === 50, '출처 없으면 옛 충차 -50% 유지');

// 4 불붙은 기름: 방패 감쇄(방패 칸·깃발병 보호막) 5초 해제
field();
f = front('south', ['orc', 'orc']);
const [o1, o2] = f.mons;
G.armSpecial(o2, 'banner'); o2.x = o1.x + .5; o2.y = o1.y;
check(lost(o1, () => F.facilityHit(o1, 100, false, 'archer')) === Math.round(100 * .55 * .65), '깃발 옆 오크 궁수 피해 ' + lost(o1, () => F.facilityHit(o1, 100, false, 'archer')));
G.S.siegeDefense.oil = { south: { x: o1.x, y: o1.y, damage: 1, left: 5, tick: 0, fire: true } };
F.updateSiege(.01);
check(o1.oilStripUntil > G.S.t, '불붙은 기름 → 해제 표시');
check(lost(o1, () => F.facilityHit(o1, 100, false, 'archer')) === 100, '해제 중엔 방패 감쇄 없음(최소 1배)');
G.S.t += M.oilStrip + .1;
check(lost(o1, () => F.facilityHit(o1, 100, false, 'archer')) === Math.round(100 * .55 * .65), '5초 뒤 다시 감쇄');

// 5 모서리 망루 사거리 +1.5 (top 80 자리) · 문 옆 자리는 그대로
let w = field();
const slots = F.castle().slots, corner = slots.findIndex(s => s.tower), side = slots.findIndex(s => !s.tower);
G.defBuild(corner, 'archer'); G.defBuild(side, 'archer');
const rc = F.towerStats(G.defsOf ? G.defsOf()[corner] : w.defs[corner], corner).range, rs = F.towerStats((G.defsOf ? G.defsOf() : w.defs)[side], side).range;
check(Math.abs(rc - rs - M.cornerRange) < 1e-9, '모서리 +1.5 ' + rc + ' vs ' + rs);
M.on = false;
check(F.towerStats((G.defsOf ? G.defsOf() : w.defs)[corner], corner).range === rs, '상성 끄면 옛 사거리');
M.on = true;

// 6 구멍 판독: 동쪽(고블린=돌격)에 톱날 없으면 구멍 → 추천은 돌격에 가장 강한 포대
w = field();
const eastSlots = slots.map((s, i) => s.side === 'east' ? i : -1).filter(i => i >= 0);
G.defBuild(eastSlots[0], 'archer');
let gap = G.gapRead('east', 'goblin', 10);
check(gap.hole === null || gap.hole === 'rush' ? true : false, '궁수(1.25)만 → 돌격 판독 ' + gap.text);
check(gap.hole === 'rush' && /예상 구멍: 돌격병/.test(gap.text) && gap.pick === 'saw' && gap.text.includes(D.DEFENSE.saw.short), '구멍 1줄 + 추천 톱날 ' + gap.text);
G.defBuild(eastSlots[1], 'saw');
gap = G.gapRead('east', 'goblin', 10);
check(!gap.hole && /상성 충분/.test(gap.text), '톱날 세우면 충분 ' + gap.text);
gap = G.gapRead('east', 'goblin', 45);
check(gap.hole && gap.hole !== 'rush', '대군이면 특수병까지 판독 ' + gap.text);

// 7 상성 끄면 옛 피해 그대로(검사 해시 비교용)
field();
f = front('east', ['orc']);
M.on = false;
check(lost(f.mons[0], () => F.facilityHit(f.mons[0], 100, false, 'archer')) === 100, '상성 끄면 100');
M.on = true;
print('v234g-matchup 통과 · 단언 ' + n + '개');
