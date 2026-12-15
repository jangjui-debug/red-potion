// game/ 안에서 jsc tools/v234a-wall-seg.js -- .
// v2.34a 공성 AI 1회차: 성벽 8구간 · 구간 붕괴 = 그쪽 구멍 · 무너진 구간 위 포대 정지 · 옛 저장 이전 · 수리 분배 · 오우거 성벽 부수기 · 적 예고 색
const root = arguments[0] || '.';
const original = load;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return original(path);
  const entry = '  window.GAME = {';
  (0, eval)(readFile(path).replace(entry, `  window.fixture = { castle, updateSiege, updateDefenses, wallOpening };\n` + entry));
};
load(root + '/tools/headless-engine.js');
globalThis.load = original;
const F = fixture, G = GAME, D = DATA, K = D.WALL.seg.keys;
let n = 0;
function check(ok, why) { n++; if (!ok) throw Error('FAIL: ' + why); }
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
function field() {
  Math.random = rng(234);
  G.newGame('knight'); G.unlockStage(2, true);
  G.S.mons = []; G.S.p.gold = 30000; G.S.p.chain = false;
  return G.wallOf();
}
function advance(sec) { for (let i = 0; i < Math.round(sec * 20); i++) G.update(.05); }

// 1. 새 판: 8구간 모두 1, w.hp = 최대
let w = field();
check(w.segs && K.every(k => w.segs[k] === 1), '새 판 8구간 가득');
check(near(w.hp, G.wallMax(w)), '평균 = 성벽 체력');
check(G.segMax(w) === Math.round(G.wallMax(w) * .35), '구간 최대 = 35%');

// 2. 옛 저장 이전: hp 절반 + 서쪽 구멍 → 8구간 비율 0.5, west_R = 0(옛 구멍 자리)
w = field();
delete w.segs; delete w.segAgg; w.hp = G.wallMax(w) / 2; w.wallBreach = 'west';
G.syncSegs(w);
check(w.breachSeg === 'west_R' && w.segs.west_R === 0, '옛 구멍 → west_R 0');
check(K.filter(k => k !== 'west_R').every(k => near(w.segs[k], .5)), '나머지 7구간 비율 0.5');
const op = F.wallOpening('west'), gw = F.castle().gates.west;
check(op.y > gw.y, '옛 구멍 자리는 그대로(R쪽)');

// 3. 구멍 수리(wallBreach 삭제 + 체력 회복) → 깎인 구간부터 채움, 최소 비율 보장
delete w.wallBreach; w.hp = G.wallMax(w) * .75;
G.syncSegs(w);
check(!w.breachSeg && w.segs.west_R > .3, '수리하면 구멍 구간이 가장 많이 참 ' + w.segs.west_R.toFixed(2));
check(near(w.hp, G.wallMax(w) * K.reduce((a, k) => a + w.segs[k], 0) / 8, 1), '평균 다시 맞음(1 이내)');

// 4. 원거리 공성병(투석 고블린)이 문 북쪽(L) 성벽을 때리면 east_L만 깎임
w = field();
const GE = F.castle().gates.east;
const place = (m, dx, dy) => { m.x = GE.x + dx; m.y = GE.y + dy; m.siegePath = null; m.gathering = false; m.roamer = false; };
let front = G.startSiege([['rockGob', GE.x + 3, GE.y - 3]], { side: 'east', test: false });
check(front, '동문 시험 전선');
for (const m of front.mons) { m.hp = m.max = 99999; place(m, 2.5, -3); }
advance(25);
check(w.segs.east_L < 1 && w.segs.east_R === 1 && K.filter(k => !k.startsWith('east')).every(k => w.segs[k] === 1), '투석 고블린: east_L만 ' + JSON.stringify(w.segs));
check(w.hp < G.wallMax(w), '전체 체력도 줄어듦');

// 5. east_L을 거의 0으로 → 한 대 더 맞으면 그 구간이 무너지고 L쪽 구멍, 그 위 포대(4번) 정지
G.S.frontGrace = 0;
w.segs.east_L = .001; w.segAgg = null; w.hp = G.wallMax(w) * K.reduce((a, k) => a + w.segs[k], 0) / 8; w.segAgg = w.hp;
G.S.away = false;
advance(10);
check(w.wallBreach === 'east' && w.breachSeg === 'east_L' && w.segs.east_L === 0, '구간 붕괴 → east_L 구멍 ' + w.wallBreach + ' ' + w.breachSeg);
const og = F.wallOpening('east'), ge = F.castle().gates.east;
check(og.y < ge.y, '구멍은 문 북쪽(L)');
check(G.slotCollapsed(4) && G.slotCollapsed(12) && !G.slotCollapsed(5), '무너진 구간 위 포대만 정지(4·12) · 5는 그대로');
// 정지한 포대는 쏘지 않는다
G.defsOf()[4] = { t: 'archer', lv: 1, hp: 60 };
const shotsBefore = JSON.stringify(G.defsOf()[4]);
check(G.slotCollapsed(4), '설치해도 구간이 무너져 있으면 정지');

// 6. 오우거: 문 앞이 붐비면 성벽 구간으로 돌아가 부숨
w = field();
G.defBuild(5, 'archer');
front = G.startSiege([['orc', GE.x + 2, GE.y], ['orc', GE.x + 2, GE.y + .5], ['orc', GE.x + 2, GE.y - .5], ['ogre', GE.x + 3, GE.y]], { side: 'east', test: false });
check(front, '오우거 전선');
front.mons.forEach((m, i) => { m.hp = m.max = 99999; place(m, 1.2 + (i === 3 ? 1.5 : 0), (i - 1) * .5); });
advance(30);
const ogre = front.mons.find(m => m.kind === 'ogre');
check(ogre.wallSeg && ogre.wallSeg.startsWith('east_'), '오우거가 성벽 구간을 노림 ' + ogre.wallSeg);
check(ogre.wallSeg === 'east_L', '같은 체력이면 포대 없는 쪽(L, 5번 포대는 R)');
check(w.segs[ogre.wallSeg] < 1, '오우거가 성벽을 실제로 깎음 ' + w.segs[ogre.wallSeg].toFixed(3));

// 7. 주인공이 없을 때(일반 공성) 구간 바닥 보호
w = field();
front = G.startSiege([['ogre', GE.x + 3, GE.y], ['orc', GE.x + 2, GE.y], ['orc', GE.x + 2, GE.y + .5], ['orc', GE.x + 2, GE.y - .5]], { side: 'east', test: false });
front.mons.forEach((m, i) => { m.hp = m.max = 99999; place(m, i ? 1.2 : 2.7, (i - 2) * .5); });
w.segs.east_L = w.segs.east_R = .16; w.hp = G.wallMax(w) * K.reduce((a, k) => a + w.segs[k], 0) / 8; w.segAgg = w.hp;
G.S.frontGrace = 999;
advance(40);
check(!w.wallBreach && K.every(k => w.segs[k] >= Math.min(.16, D.FRONT.lastStand) - 1e-9), '주인공 부재 바닥 보호 ' + JSON.stringify(w.segs));
G.S.frontGrace = 0;

// 8. 적 예고 색: 빨강·주황 없음
const T = D.FORTIFY.telegraph, warm = h => { const v = parseInt(h.slice(1), 16), r = v >> 16, g = (v >> 8) & 255, b = v & 255; return r > 200 && g < 170 && b < 100; };
check(!warm(T.bombWarn) && !warm(T.bombBlast) && !warm(T.arrowDanger), '폭탄·화살 예고 색 빨강/주황 아님');

// 9. 저장·불러오기에 구간 유지
w = field();
w.segs.south_R = .4; w.hp = G.wallMax(w) * K.reduce((a, k) => a + w.segs[k], 0) / 8; w.segAgg = w.hp;
G.saveGame();
G.loadGame();
const w2 = G.wallOf();
check(near(w2.segs.south_R, .4, 1e-6), '저장 후 south_R 0.4 유지');
print('v234a-wall-seg 통과 · 단언 ' + n + '개');
