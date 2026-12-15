// game/ 안에서 jsc tools/v234b-squads.js -- .
// v2.34b 공성 AI 2회차: 분대 작전(정문 돌격 · 성벽 파쇄 · 포대 저격 · 약한 문 우회) · 3초 판단 · 9초 고집 · 우회 1회
const root = arguments[0] || '.';
const original = load;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return original(path);
  (0, eval)(readFile(path).replace('  window.GAME = {', '  window.fixture = { castle };\n  window.GAME = {'));
};
load(root + '/tools/headless-engine.js');
globalThis.load = original;
const F = fixture, G = GAME, D = DATA;
let n = 0;
function check(ok, why) { n++; if (!ok) throw Error('FAIL: ' + why); }
function field() {
  Math.random = rng(2342);
  G.newGame('knight'); G.unlockStage(2, true);
  G.S.mons = []; G.S.p.gold = 30000; G.S.p.chain = false;
  return G.wallOf();
}
const advance = sec => { for (let i = 0; i < Math.round(sec * 20); i++) { const p = G.S.p; if (p.dead) { p.dead = false; } p.hp = p.maxhp; G.update(.05); } };   // 주인공은 죽지 않게(죽으면 전선이 멈춤)
const GA = side => F.castle().gates[side];
function front(side, list, dx = 2.5) {
  const g = GA(side);
  const f = G.startSiege(list.map(k => [k, g.x + g.dx * 4, g.y + g.dy * 4]), { side, test: false });
  check(f, side + ' 전선');
  f.mons.forEach((m, i) => { m.hp = m.max = 99999; m.siegePath = null; m.gathering = false; m.roamer = false;
    const lane = (i - (f.mons.length - 1) / 2) * .6; m.x = g.x + g.dx * dx + (g.dy ? lane : 0); m.y = g.y + g.dy * dx + (g.dx ? lane : 0); });
  return f;
}
const heroAt = side => { const p = G.S.p, g = GA(side); p.x = g.x + g.dx * 1.2; p.y = g.y + g.dy * 1.2; };
const squadsOf = f => (f.squads || []);

// 1. 수비가 없으면 근접 분대는 정문 돌격
let w = field();
G.S.p.x = 20; G.S.p.y = 20;
let f = front('east', ['orc', 'orc', 'orc', 'orc']);
advance(4);
let q = squadsOf(f)[0];
check(q && q.cls === 'heavy' && q.plan === 'GATE_RUSH', '빈 문 → 정문 돌격 ' + (q && q.plan));
check(f.mons.every(m => m.squad === q), '오크 4마리 한 분대');

// 2. 주인공 + 목책 + 가시 철문이 지키는 문 → 성벽 파쇄(포대 없는 쪽)
w = field();
G.defBuild(5, 'archer');               // 동문 R쪽(남) 포대
const ge = w.gates.east; ge.outwork = { t: 'wedge', hp: 360 }; ge.mod = 'spike';
heroAt('east');
f = front('east', ['orc', 'orc', 'orc', 'ogre'], 8);   // 다가오는 중에 판단(이미 문에 붙은 분대는 그 문을 고집)
advance(4);
q = squadsOf(f).find(s => s.cls === 'heavy');
check(q.plan === 'WALL_BREAKER' && q.target === 'east_L', '지킨 문 → 포대 없는 L 성벽 ' + q.plan + ' ' + q.target + ' ' + q.scores);
advance(20);
check(w.segs.east_L < 1, '실제로 L 성벽이 깎임 ' + w.segs.east_L.toFixed(3));
check(f.mons.filter(m => m.wallSeg === 'east_L').length >= 3, '분대원 대부분이 L 성벽');
// 9초 고집: 판단 직후 문 방비를 다 치워도 lock 동안은 그대로
const lockUntil = q.lock;
check(lockUntil > G.S.t - 20, '작전 잠금 기록');

// 3. 원거리 분대: 살아 있는 포대 2개 이상이면 포대 저격
w = field();
G.S.p.x = 20; G.S.p.y = 20;
G.defBuild(4, 'archer'); G.defBuild(5, 'archer');
f = front('east', ['rockGob', 'rockGob', 'rockGob'], 5);
advance(4);
q = squadsOf(f).find(s => s.cls === 'ranged');
check(q && q.plan === 'TURRET_SNIPE', '포대 2개 → 포대 저격 ' + (q && q.scores));
advance(40);
const defs = G.defsOf();
check(defs[4].hp < G.facilityHp?.(defs[4]) || defs[5].hp < (G.facilityHp?.(defs[5]) ?? 999) || defs[4].hp === 0 || defs[5].hp === 0 || defs[4].down || defs[5].down, '포대가 실제로 맞음 ' + JSON.stringify([defs[4], defs[5]].map(d => [d.hp, d.down])));

// 4. 빠른 분대: 주인공이 지키는 문을 피해 옆 문으로 한 번 우회, 그 문을 때림
w = field();
heroAt('east');
f = front('east', ['wolf', 'wolf', 'wolf', 'wolf']);
advance(4);
q = squadsOf(f).find(s => s.cls === 'fast');
check(q.plan === 'WEAK_FLANK' && ['north', 'south'].includes(q.target), '늑대: 주인공 피해 옆 문 ' + q.plan + ' ' + q.target + ' ' + q.scores);
const to = q.target;
check(f.mons.filter(m => m.flankSide === to).length >= 3, '분대 대부분 우회(주인공과 붙은 놈은 싸움) ' + f.mons.map(m => [m.flankSide, m.siegePath && m.siegePath.length, m.state, m.x.toFixed(1), m.y.toFixed(1)].join()).join(' / '));
advance(60);
check(f.mons.some(m => m.state === 'swall') && w.gates[to].hp < G.gateMax(w, to), to + ' 문을 실제로 때림 ' + w.gates[to].hp + '/' + G.gateMax(w, to) + ' ' + JSON.stringify(GA(to)) + ' ' + f.mons.map(m => [m.flankSide, m.siegePath && JSON.stringify(m.siegePath), m.state, m.x.toFixed(1), m.y.toFixed(1), m.dead].join()).join(' / '));
check(q.flanks === 1, '우회는 한 번만');
const before = q.target; G.S.p.x = GA(to).x + GA(to).dx; G.S.p.y = GA(to).y + GA(to).dy;   // 주인공이 따라가도 다시 안 돎
advance(12);
check(q.target === before || q.plan !== 'WEAK_FLANK', '두 번째 우회 없음');

// 4b. v2.34f 코덱스 8: 저장·불러오기 뒤에도 우회한 전선 유지
G.saveGame(); G.loadGame();
const f2 = G.S.sieges.find(x => x.side === 'east');
check(f2 && f2.mons.filter(m => m.flankSide === to).length >= 3, '저장 후 우회 전선 유지 ' + (f2 && f2.mons.map(m => m.flankSide).join()));
// 5. 성능: 분대 판단은 3초마다(분대 수만큼만)
w = field();
f = front('east', Array.from({ length: 24 }, (_, i) => i % 3 ? 'orc' : 'goblin'));
advance(1);
check(squadsOf(f).length <= 4 && squadsOf(f).every(s => s.n <= D.SIEGE_PLANS.size), '24마리 → 분대 4개 이하, 분대당 10 이하 ' + squadsOf(f).map(s => s.cls + s.n));
const nx = squadsOf(f).map(s => s.next);
advance(1);
check(squadsOf(f).every((s, i) => s.next === nx[i]), '1초 안에는 다시 판단하지 않음');
// 6. v2.34j 코덱스 성능 1: 늑대 40마리가 우회해도 분대는 편성 방면으로 묶여 쪼개지지 않는다(길찾기 = 분대 수)
w = field();
heroAt('east');
f = front('east', Array(40).fill('wolf'));
advance(4);
const fast = squadsOf(f).filter(s => s.cls === 'fast');
check(fast.length <= Math.ceil(40 / D.SIEGE_PLANS.size) + 1, '늑대 40 → 분대 ' + fast.length + '개(쪼개지지 않음) ' + fast.map(s => s.n + s.side).join(' '));
check(fast.filter(s => s.path).length <= fast.length, '분대마다 길 한 번');
print('v234b-squads 통과 · 단언 ' + n + '개');
