// v2.40p 새 성 경비병(19부 작업 1·2의 뼈대) 검사: 보초 4곳·문 안쪽 자리 16곳이 열린 칸 · 체력 · 공격 · 20초 복귀 · 동시 3마리 · 두 문 2+2.
// 사용: game/에서 jsc tools/v240p-nc-garrison.js -- .
const root = arguments[0] || '.', originalLoad = load;
globalThis.withNewCastle = true;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  (0, eval)(readFile(path).replace('  window.GAME = {', '  window.T = { findPath, walkable, NC };window.GAME = {'));
};
load(root + '/tools/headless-engine.js');
let fails = 0; const check = (ok, msg, extra) => { if (!ok) { fails++; print('FAIL ' + msg + (extra !== undefined ? ' → ' + JSON.stringify(extra) : '')); } };
GAME.newGame('knight', 'male'); GAME.unlockStage(2, true);
const D = NCDefense, P = T.NC.def, st = NCInvasion.state(GAME.S.world);
const gs = D.initGuards(P, 5, T.walkable);
check(gs.length === 4, '경비병 4명');
check(D.GATES.every(g => T.walkable(P.guardPosts[g][0], P.guardPosts[g][1])), '보초 4곳이 열린 칸', P.guardPosts);
check(T.walkable(P.barracks[0], P.barracks[1]), '병영 문 앞이 열린 칸');
check(D.GATES.every(g => P.guardSpots[g].length === 4 && P.guardSpots[g].every(p => T.walkable(p[0], p[1]))), '문 안쪽 방어 자리 16곳이 열린 칸');
check(D.GATES.every(g => P.guardOut[g].length === 4 && P.guardOut[g].every(p => T.walkable(p[0], p[1]))), '문 밖 전열 자리 16곳이 열린 칸');
check(P.guardKeep.length === 4 && P.guardKeep.every(p => T.walkable(p[0], p[1])), '내성문 앞 자리 4곳이 열린 칸');
check(D.GATES.every(g => P.guardOut[g].every(p => { const d = P.gates[g], al = (p[0] - d.x) * d.dir[0] + (p[1] - d.y) * d.dir[1], pa = (d.pal[0] - d.x) * d.dir[0] + (d.pal[1] - d.y) * d.dir[1]; return al > 1 && al < pa - .3; })), '전열은 성문 밖, 목책 안쪽');
D.ensure(st, P);
check(gs[0].max === 164 && gs[0].atk === 8, '5레벨 기준 체력 164·공격 8', [gs[0].max, gs[0].atk]);
// 평시: 제 보초 자리, 안 움직인다
D.tickGuards(st, P, .1, {}); check(gs.every(g => !g.moving && Math.hypot(g.x - P.guardPosts[g.post][0], g.y - P.guardPosts[g.post][1]) < .01), '평시엔 보초 자리에 선다');
// 한 문 침공: 4명이 그 문 안쪽으로 간다(길찾기로)
st.phase = 'fight'; st.attack = ['east'];
const env = { fight: true, deploy: true, walk: T.walkable, raiders: [], path: (a, b, c, d) => T.findPath(a, b, c, d, true), hit(m, dmg) { m.hp -= dmg; hits++; } }; let hits = 0, off = 0;
for (let i = 0; i < 400; i++) { D.tickGuards(st, P, .05, env); for (const g of gs) if (!T.walkable(g.x, g.y)) off++; }
check(gs.every(g => Math.hypot(g.x - P.guardOut.east[g.i][0], g.y - P.guardOut.east[g.i][1]) < .2), '20초 안에 4명이 동문 밖 전열에 선다', gs.map(g => [+g.x.toFixed(1), +g.y.toFixed(1)]));
check(off === 0, '가는 동안 막힌 칸을 밟지 않는다', off);
// 공격: 사거리 안 적을 0.8초마다 친다
const foe = { x: gs[0].x + .8, y: gs[0].y, hp: 100 }; env.raiders = [foe];
for (let i = 0; i < 40; i++) D.tickGuards(st, P, .05, env);
check(hits >= 2 && foe.hp < 100, '사거리 안 침공군을 친다', hits);
// 붙잡는 수: 1명에게 6마리가 와도 3마리만
D.tickGuards(st, P, .01, env); const ms = [0, 1, 2, 3, 4, 5].map(() => ({ x: gs[1].x + .3, y: gs[1].y + .3 }));
const held = ms.filter(m => { const g = D.guardFoe({ guards: [gs[1]] }, m, 1.6); return !!g; }).length;
check(held === 3, '경비병 1명이 붙잡는 수는 3마리', held);
// 쓰러짐과 복귀
D.hurtGuard(P, gs[2], 9999); check(gs[2].dead > 0 && D.guardsUp(P) === 3, '쓰러지면 수비 3/4');
env.raiders = [];
for (let i = 0; i < 195; i++) D.tickGuards(st, P, .1, env); check(gs[2].dead > 0, '19.5초에는 아직 안 돌아온다');
for (let i = 0; i < 7; i++) D.tickGuards(st, P, .1, env); check(!(gs[2].dead > 0) && gs[2].hp === gs[2].max, '20.2초에는 체력 가득으로 돌아온다');
// 두 문: 2명씩, 집중이면 둘째 문에 4명
st.attack = ['east', 'west']; const near = (g, gate) => P.guardOut[gate].some(p => p === D.guardGoal(st, P, g));
{ st.attack = ['east']; const h0 = st.gates.east.hp; st.gates.east.hp = 0; check(gs.every(g => { const q = D.guardGoal(st, P, g), dk = Math.hypot(q[0] - P.keep[0], q[1] - P.keep[1]); return T.walkable(q[0], q[1]) && dk < 4.6 && (P.guardKeep.includes(q) || dk > 1.7); }), '문이 뚫리면 내성문 앞(판정 1.6칸 밖, 4.6칸 안)으로 물러난다');
  check(D.GATES.every(g => P.guardKeepBy[g]), '네 문 모두 내성 앞 저지 자리 4곳이 있다'); st.gates.east.hp = h0; st.attack = ['east', 'west']; }
check(gs.filter(g => near(g, 'east')).length === 2 && gs.filter(g => near(g, 'west')).length === 2, '양문이면 2명씩');
check(near(gs.find(g => g.post === 'east'), 'east') && near(gs.find(g => g.post === 'west'), 'west'), '양문이면 제 보초 자리에서 가까운 문으로 간다');
st.guardFocus = 1; check(gs.every(g => near(g, 'east')), '집중 1이면 첫째 문에 4명');
st.guardFocus = 2; check(gs.every(g => near(g, 'west')), '집중 2이면 둘째 문에 4명'); st.guardFocus = 0;
// 3마리 상한은 붙어 있던 놈이 다시 물어도 넘지 않는다
{ D.tickGuards(st, P, .01, env); const ms2 = [0, 1, 2, 3, 4].map(i => ({ x: gs[1].x + .2, y: gs[1].y + .2, ncGuard: gs[1].i })); const h2 = ms2.filter(m => D.guardFoe({ guards: [gs[1]] }, m, 1.6)).length; check(h2 === 3, '붙어 있던 5마리가 다시 물어도 3마리', h2); }
// 길이 없으면 벽을 뚫고 걷지 않는다
{ const g = gs[3], x0 = g.x, y0 = g.y; g.path = null; g.key = ''; st.attack = ['east']; let bad = 0; for (let i = 0; i < 100; i++) { D.tickGuards(st, P, .05, { ...env, path: () => null }); if (!T.walkable(g.x, g.y)) bad++; } check(bad === 0, '길찾기가 실패해도 막힌 칸에 들어가지 않는다', bad); st.attack = ['east', 'west']; }
// 끝나면 전원 복구
D.hurtGuard(P, gs[0], 9999); st.phase = 'idle'; st.attack = []; D.tickGuards(st, P, .1, { fight: false, deploy: false });
check(D.guardsUp(P) === 4 && gs.every(g => g.hp === g.max), '침공이 끝나면 4명 전원 체력 가득');
print(fails ? 'FAIL ' + fails + '건' : 'v240p-nc-garrison 통과 · 경비병 4 · 보초 4곳 · 방어 자리 16곳');
