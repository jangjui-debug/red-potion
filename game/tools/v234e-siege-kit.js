// game/ 안에서 jsc tools/v234e-siege-kit.js -- .
// v2.34e 공성 AI 3회차: 충차·방패깃발병 감쇄 · 사다리(걸기·등반·포대 타격·추락) · 땅굴(굴착→구간 35·안쪽 출현) · 야전 투석기(탄착 예고→포대 정지) · 독안개 · 양동 미끼 · 특수병 섞기
const root = arguments[0] || '.';
const original = load;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return original(path);
  (0, eval)(readFile(path).replace('  window.GAME = {', '  window.fixture = { castle, facilityHit, segPoint, segMax, chokeStep, chokeOn, startDecoy, decoyStep, mixSpecials, gateAllies, slotHurt };\n  window.GAME = {'));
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


const fresh = side => { const w = field(); G.S.p.x = 20; G.S.p.y = 20; return w; };
// 1 충차 -50% · 방패깃발병 반경 안 -45%
let w = fresh();
let f = front('east', ['orc', 'orc', 'orc'], 5);
const [a, b, c] = f.mons;
G.armSpecial(a, 'ram');
for (const m of [a, b, c]) m.hp = m.max = 5000;
F.facilityHit(a, 100); F.facilityHit(b, 100);
check(5000 - a.hp === 50 && 5000 - b.hp === 100, '충차 -50% ' + (5000 - a.hp) + ' / ' + (5000 - b.hp));
G.armSpecial(c, 'banner'); c.x = b.x; c.y = b.y + .5; b.hp = 5000;
F.facilityHit(b, 100);
check(5000 - b.hp === 55, '깃발병 옆 -45% ' + (5000 - b.hp));
// 2 사다리: 포대 많은 구간에 걸고 경보병이 올라 포대를 친다 · 부서지면 매달린 놈 추락
w = fresh();
G.defBuild(4, 'archer'); G.defBuild(6, 'archer');
const keyT = Object.entries({ 4: 1, 6: 1 }).length;
f = front('east', ['goblin', 'goblin', 'goblin', 'goblin', 'goblin', 'goblin', 'goblin'], 3);
G.armSpecial(f.mons[0], 'ladder');
let onWall = 0;
const defs = G.defsOf(), hp0 = [4, 5, 6, 7].map(i => defs[i] && (defs[i].hp ?? 1e9));
for (let k = 0; k < 18; k++) { advance(1); onWall = Math.max(onWall, f.mons.filter(m => !m.dead && m.climb && m.climb.phase === 'wall').length); }
const L = Object.values(w.ladders || {})[0];
check(L && L.key === 'east_L', '포대 있는 구간에 사다리 ' + JSON.stringify(Object.keys(w.ladders || {})));
check(onWall >= 1, '성벽 위 등반병 ' + onWall + ' 사다리 ' + L.hp.toFixed(0));
check(defs[4].hp === 0 && defs[4].down > 0, '등반병이 포대를 부숨');
check(f.mons.some(m => !m.dead && m.outerIntruder && !m.intruder), '포대가 다 멈추면 외성 마당으로 뛰어내림(v2.34h: 내성은 따로)');
const hanger = f.mons.find(m => !m.dead && !m.climb && !m.special) || f.mons.find(m => !m.dead);
hanger.intruder = false; hanger.outerIntruder = false; hanger.x = L.x; hanger.y = L.y; hanger.climb = { key: L.key, phase: 'up', t: G.S.t + 9 }; hanger.state = 'siegeClimb';
L.hp = 0; w.ladders = { [L.key]: L };
G.update(.05);
check(!hanger.climb && hanger.fallUntil > G.S.t, '사다리 부서지면 추락·기절');
// 3 땅굴: 4.5초 굴착 → 3초 뒤 구간 -35 · 안쪽 출현
w = fresh();
f = front('east', ['goblin', 'goblin'], 3);
const sap = G.armSpecial(f.mons[0], 'sapper');
advance(6);
check(sap.sapDig > 0, '굴착 시작');
const key = sap.tunnelSeg, before = G.syncSegs(w)[key];
advance(4.6 + 3.2);
const after = G.syncSegs(w)[key];
check(Math.abs((before - after) * F.segMax(w) - 35) < 1, '땅굴 구간 피해 35 ' + ((before - after) * F.segMax(w)).toFixed(1));
const pop = f.mons.filter(m => !m.dead && m.outerIntruder);
check(pop.length >= 3, '안쪽 마당 출현 ' + pop.length);
// 굴착 중 쓰러뜨리면 출현 없음
w = fresh();
f = front('east', ['goblin'], 3);
const sap2 = G.armSpecial(f.mons[0], 'sapper');
advance(6);
check(sap2.sapDig > 0, '둘째 굴착');
sap2.hp = 1; F.facilityHit(sap2, 5);
advance(6);
check(!(f.tunnels || []).length && !f.mons.some(m => !m.dead && (m.intruder || m.outerIntruder)), '굴착 중 처치 → 땅굴 없음');
// 4 야전 투석기: 성 밖 7.2칸 · 1.5초 예고 뒤 포대 정지
w = fresh();
G.defBuild(4, 'archer');
f = front('east', ['orc'], 9);
const cat = G.armSpecial(f.mons[0], 'catapult');
check(cat.max === D.SIEGE_UNITS.catapult.hp, '투석기 체력 260');
advance(25);
check(cat.catSet, '투석기 자리 잡음');
const s4 = F.castle().slots[4];
check(Math.abs(Math.hypot(cat.x - s4.x, cat.y - s4.y) - 7.2) < 1.2, '포대에서 7칸쯤 ' + Math.hypot(cat.x - s4.x, cat.y - s4.y).toFixed(2));
advance(8);
check(G.defsOf()[4].hp === 0 && G.defsOf()[4].down > 0, '탄착 → 포대 정지');
// 5 독안개: 1.3초 예고 뒤 문 앞 수비 깎임
w = fresh();
f = front('east', ['rockGob'], 6);
const q = { side: 'east' };
const allies = F.gateAllies('east', w.gates.east), ah = allies.map(x => x.hp);
F.chokeStep(q, f, w, 'east');
check(!F.chokeOn(f, 'east'), '예고 중엔 아직');
advance(2.5);
check(F.chokeOn(f, 'east'), '독안개 켜짐');
check(allies.some((x, i) => x.hp < ah[i]), '문 앞 문지기 체력 깎임');
// 6 양동 미끼: 빠르게 옆 문으로 · 닿으면 경보 한 번
w = fresh();
f = front('east', ['goblin', 'goblin', 'goblin', 'goblin'], 6);
F.startDecoy(f, f.mons.slice(0, 2), { rng: () => 0, fieldHorde: null, sieges: G.S.sieges });
check(f.decoy && ['north', 'south'].includes(f.decoy.side) && f.mons[0].decoy && f.mons[0].flankSide === f.decoy.side, '미끼가 옆 문으로');
const dg = F.castle().gates[f.decoy.side]; f.mons[0].x = dg.x + dg.dx * 2; f.mons[0].y = dg.y + dg.dy * 2;
F.decoyStep(f.mons[0], f, G.S.world);
check(f.decoy.said, '미끼 경보');
// 7 침공 첫 무리에 섞기
w = fresh();
f = front('east', Array.from({ length: 12 }, () => 'goblin'), 6);
F.mixSpecials(f, f.mons, 40, { rng: () => .99 });
const sp = f.mons.map(m => m.special).filter(Boolean).sort().join();
check(sp === 'banner,catapult,ladder,ram,sapper', '40기 → 특수병 5종 ' + sp);
// 8 색 규칙
const src = readFile('./js/game.js'), kit = src.slice(src.indexOf('v2.34e 공성 AI 3회차: 특수병'), src.indexOf('// ── v2.34b 분대 작전 AI'));
const dsrc = readFile('./js/data.js'), dkit = dsrc.slice(dsrc.indexOf('const SIEGE_UNITS'), dsrc.indexOf('const SIEGE_ROLE'));
check(!/#(f00|ff0000|e0[0-4]|ff3|d22|c00|ff4|ff5[0-9a-f]{3}|ff6[0-4]|ff8|e6[0-4])/i.test(kit + dkit), '빨강·주황 없음');
print('v234e-siege-kit 통과 · 단언 ' + n + '개');
