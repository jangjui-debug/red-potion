// game/ 안에서 jsc tools/v234h-kit-fixes.js -- .
// v2.34h 코덱스(v2.34e~g) 수정: 원본 체력 오염 · 구멍 정식 수리 완전 복구 · 우회 적 수비 · 땅굴/사다리 = 외성 침입 · 사다리 철거·시각 · 땅굴 이동 중 승리 금지 · 공성 효과 저장 · 미끼 행군 · 판독 추천
const root = arguments[0] || '.';
const original = load;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return original(path);
  (0, eval)(readFile(path).replace('  window.GAME = {', '  window.fixture = { castle, segMax, sideFoes, frontSide, saveSiege, restoreSieges, endSiege };\n  window.GAME = {'));
};
load(root + '/tools/headless-engine.js');
globalThis.load = original;
const F = fixture, G = GAME, D = DATA;
let n = 0;
function check(ok, why) { n++; if (!ok) throw Error('FAIL: ' + why); }
function field() {
  Math.random = rng(2348);
  G.newGame('knight'); G.unlockStage(2, true);
  G.S.mons = []; G.S.p.gold = 30000; G.S.p.chain = false; G.S.p.x = 20; G.S.p.y = 20;
  return G.wallOf();
}
const advance = sec => { for (let i = 0; i < Math.round(sec * 20); i++) { const p = G.S.p; p.dead = false; p.hp = p.maxhp; G.update(.05); } };
const GA = side => F.castle().gates[side];
function front(side, list, dx = 4) {
  const g = GA(side);
  const f = G.startSiege(list.map(k => [k, g.x + g.dx * dx, g.y + g.dy * dx]), { side, test: false });
  check(f, side + ' 전선');
  f.mons.forEach((m, i) => { m.siegePath = null; m.gathering = false; m.roamer = false; const lane = (i - (f.mons.length - 1) / 2) * .6;
    m.x = g.x + g.dx * dx + (g.dy ? lane : 0); m.y = g.y + g.dy * dx + (g.dx ? lane : 0); });
  return f;
}

// 1 충차·깃발병이 몬스터 원본(D.MONSTERS)을 바꾸지 않는다
let w = field();
const hp0 = D.MONSTERS.orc.hp;
let f = front('west', ['orc', 'orc', 'orc']);
G.armSpecial(f.mons[0], 'ram'); G.armSpecial(f.mons[1], 'banner');
check(D.MONSTERS.orc.hp === hp0, '원본 오크 체력 그대로 ' + D.MONSTERS.orc.hp);
const ramMax = f.mons[0].max;
check(ramMax === Math.round(hp0 * D.SIEGE_UNITS.ram.hp) || ramMax > hp0, '충차 체력 배율 ' + ramMax);
G.saveGame(); G.loadGame();
const f1 = G.S.sieges.find(s => s.side === 'west');
check(D.MONSTERS.orc.hp === hp0, '저장·불러오기 뒤에도 원본 그대로');
const ram2 = f1.mons.find(m => m.special === 'ram');
check(ram2 && ram2.max === ramMax, '불러온 충차 체력 한 번만 배율 ' + (ram2 && ram2.max) + ' / ' + ramMax);

// 4 구멍 + 체력 가득(옛 저장)인 성벽을 정식 수리하면 완전 복구
w = field();
const K = D.WALL.seg.keys;
G.syncSegs(w); for (const k of K) w.segs[k] = 1; w.segs.east_L = 0; w.breachSeg = 'east_L'; w.wallBreach = 'east'; w.hp = G.wallMax(w); w.segAgg = w.hp;
G.S.p.gold = 99999; { const t = D.FIELD1.town; G.S.p.x = (t.x0 + t.x1) / 2; G.S.p.y = (t.y0 + t.y1) / 2; }
check(G.repairAll() === true && G.repairJobs().find(j => j.key === 'wall').state.repair > 0, '구멍 수리 맡김');
for (let i = 0; i < 200 && G.repairJobs().find(j => j.key === 'wall').state.repair; i++) advance(1);
const sg4 = G.syncSegs(w);
check(!w.wallBreach && K.every(k => sg4[k] === 1) && Math.abs(w.hp - G.wallMax(w)) < 1e-6, '정식 수리 → 전 구간 1, 체력 최대 ' + w.hp.toFixed(1));

// 5 우회한 적은 도착한 문의 적 목록에 들어간다
w = field();
f = front('east', ['wolf', 'wolf', 'orc']);
f.mons[0].flankSide = 'north';
const north = F.sideFoes('north'), east = F.sideFoes('east');
check(north.includes(f.mons[0]) && !east.includes(f.mons[0]) && east.includes(f.mons[2]), '우회 늑대 = 북문 수비 대상');
check(F.frontSide(f.mons[0]) === 'north', '실제 전선 북');

// 6·9·10 땅굴: 이동 중이면 승리 아님 · 저장 유지 · 출현은 외성 침입
w = field();
f = front('east', ['goblin'], 3);
const sap = G.armSpecial(f.mons[0], 'sapper');
for (let i = 0; i < 400 && !(f.tunnels || []).length; i++) advance(.05);
check((f.tunnels || []).length === 1 && sap.dead, '땅굴 이동 중(땅굴꾼은 지하)');
advance(.2);
check(G.S.sieges.includes(f), '땅굴 이동 중엔 승리 처리 안 함');
G.saveGame(); G.loadGame();
const f6 = G.S.sieges.find(s => s.side === 'east');
check(f6 && (f6.tunnels || []).length === 1 && f6.tunnels[0].popAt > G.S.t, '저장 뒤 땅굴 유지(남은 시간) ' + JSON.stringify(f6 && f6.tunnels));
advance(4);
const popped = f6.mons.filter(m => !m.dead);
check(popped.length >= 3 && popped.every(m => m.outerIntruder && !m.intruder), '땅굴 출현 = 외성 침입 ' + popped.map(m => [m.outerIntruder, m.intruder]).join('|'));

// 10 독안개·탄착 예고·기름 해제 저장
w = field();
f = front('east', ['orc', 'orc']);
f.chokes = [{ side: 'east', x: 1, y: 1, r: 2, on: G.S.t + 1, until: G.S.t + 8 }];
f.rocks = [{ x: 1, y: 1, slot: -1, key: 'east_L', at: G.S.t + 1.2, from: { x: 0, y: 0 } }];
f.mons[0].oilStripUntil = G.S.t + 4;
G.saveGame(); G.loadGame();
const f10 = G.S.sieges.find(s => s.side === 'east');
check(f10.chokes?.length === 1 && Math.abs(f10.chokes[0].until - f10.chokes[0].on - 7) < 1e-6 && f10.chokes[0].on > G.S.t, '독안개 유지');
check(f10.rocks?.length === 1 && f10.rocks[0].at > G.S.t, '탄착 예고 유지');
check(f10.mons.some(m => m.oilStripUntil > G.S.t + 3), '기름 방패 해제 유지');

// 7·8 사다리: 공성 끝나면 철거 · 불러온 뒤 옛 절대 시각은 바로 오를 수 있게
w = field();
f = front('east', ['goblin', 'goblin']);
w.ladders = { east_L: { key: 'east_L', side: 'east', x: 1, y: 1, hp: 140, max: 140, nextClimb: G.S.t + 999 } };
advance(.05);
check(w.ladders.east_L.nextClimb <= G.S.t, '먼 미래 등반 시각 → 바로');
F.endSiege('win', f);
check(!w.ladders || !w.ladders.east_L, '공성 끝 → 사다리 철거');

// 11 미끼는 행군도 빠르다
w = field();
f = front('east', ['goblin', 'goblin'], 12);
f.invasion = f.invasion || { speed: 1 };
const [d1, d2] = f.mons; d1.decoy = true;
d1.siegePath = [[d1.x + 9 * (GA('east').dy ? 1 : 0), d1.y + 9 * (GA('east').dx ? 1 : 0)]];
d2.siegePath = [[d2.x + 9 * (GA('east').dy ? 1 : 0), d2.y + 9 * (GA('east').dx ? 1 : 0)]];
const p0 = [d1.x, d1.y, d2.x, d2.y];
const src = readFile(root + '/js/game.js');
check(/\(m\.decoy \? SU\(\)\.decoy\.speed : 1\)/.test(src), '행군 속도에 미끼 배율');

// 12 깃발병 구멍 → 마법 추천
w = field();
const eastSlots = F.castle().slots.map((s, i) => s.side === 'east' ? i : -1).filter(i => i >= 0);
G.defBuild(eastSlots[0], 'saw'); G.defBuild(eastSlots[1], 'oil');
const gap = G.gapRead('east', 'goblin', 40);   // v2.34m 판독이 편성표를 따름: 동 ★1(24기)엔 깃발병 없음, ★2(40기)부터
check(gap.hole === 'banner' && gap.pick === 'magic', '깃발병 구멍 → 마법 추천 ' + gap.text);
print('v234h-kit-fixes 통과 · 단언 ' + n + '개');
