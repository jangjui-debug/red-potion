// game/에서 jsc tools/v238m-boss-unique.js -- .
// 16부 작업 1: 대장 고유 공격 공통 틀 — 예고 뒤 타격, 뒤처리 중 더 아픔, 예고를 끊으면 2.2초 무방비, 끊은 다음 막대는 150.
const root = arguments[0] || '.';
let fails = 0;
function check(ok, label) { if (!ok) { fails++; print('FAIL ' + label); } }
globalThis.window = globalThis;
load(root + '/js/castle_layouts.js'); load(root + '/js/castle_lab.js');
const L = CASTLE_LAYOUTS.rect46x36;
const bossOnly = lv => Object.assign({}, L, { raids: Object.assign({}, L.raids, { [lv]: { reward: L.raids[lv].reward, waves: [{ dur: 10, groups: [{ gate: 'E', delay: 0, count: 20, mix: { swarm: 1 }, boss: lv >= 5 ? 'high' : 'mid' }] }] } }) }), LB = bossOnly(3);
const go = (sim, secs, until) => { for (let i = 0; i < secs * 30 && !sim.stats.result && !(until && until(sim)); i++) sim.step(1 / 30); return sim; };
const bossOf = s => s.mobs.find(m => m.boss && !m.dead);

// 1. 막는 이 없이: 대장이 문 앞에서 고유 공격을 쓴다
const a = go(CastleLab.createSim(LB, { raid: true, lv: 3, seed: 7, towers: false }), 600);
check(a.stats.boss && a.stats.boss.uniques >= 1, '3단계 대장이 고유 공격을 씀(' + (a.stats.boss && a.stats.boss.uniques) + '번)');
// 2. 끄면 예전 그대로
const off = go(CastleLab.createSim(LB, { raid: true, lv: 3, seed: 7, towers: false, unique: false }), 600);
check(off.stats.boss && off.stats.boss.uniques === 0 && off.stats.boss.slams >= 2, 'unique:false면 고유 공격 없이 강타만');
// 3. 상태 기계: 예고 → 뒤처리 → 평소
const s = go(CastleLab.createSim(LB, { raid: true, lv: 3, seed: 7, towers: false }), 600, x => { const b = bossOf(x); return b && b.uq.st === 'wind'; });
const b = bossOf(s);
check(!!b && b.uq.st === 'wind' && b.uq.bar === 100, '예고 시작 · 저지 막대 100');
if (b) {
  const U = s.UQ[b.side], hp0 = b.hp;
  // 예고 중 기사의 타격: 첫 타는 특수(65), 다음은 기본(20) 두 번 → 끊김
  const hero = { hero: true, kills: 0, hx: 0 }, hurtVia = s.hurt;
  check(typeof hurtVia === 'function', '시험용 hurt 노출');
  hurtVia(b, 1, hero); check(b.uq.bar === 35, '특수 1타 = 65점(남은 ' + b.uq.bar + ')');
  hurtVia(b, 1, hero); check(b.uq.bar === 15 && b.uq.st === 'wind', '기본 1타 = 20점');
  hurtVia(b, 1, hero); check(b.uq.st === 'stag' && b.bstat.breaks === 1 && b.bstat.uniques === 0, '막대를 다 깎으면 공격 취소 · 무방비');
  const h1 = b.hp; hurtVia(b, 10, hero); check(Math.abs(h1 - b.hp - 15) < 1e-6, '무방비 중 받는 피해 +50%');
  let t = 0; while (b.uq.st === 'stag' && t < 5) { s.step(1 / 30); t += 1 / 30; }
  check(Math.abs(t - 2.2) < .1, '무방비 2.2초(' + t.toFixed(2) + ')');
  check(b.uq.cd > U.cd - .2, '끊긴 뒤 쿨다운 다시 시작');
  const heal = x => { for (const st of x.G.structs) st.hp = st.max; };   // 두 번째 예고까지 문이 버티게
  go(s, 60, x => (heal(x), b.dead || b.uq.st === 'wind'));
  check(b.dead || b.uq.barMax === 150, '끊은 다음 한 번은 막대 150');
  if (!b.dead) { const n0 = b.bstat.uniques; go(s, 10, x => (heal(x), b.uq.st === 'rec')); check(b.uq.st === 'rec' && b.bstat.uniques === n0 + 1, '안 끊으면 예고 뒤 타격 → 뒤처리');
    const h2 = b.hp; hurtVia(b, 10, null); check(Math.abs(h2 - b.hp - 10 * (1 + U.vuln)) < 1e-6, '뒤처리 중 받는 피해 +' + U.vuln * 100 + '%'); }
}
// 3-2. 동문 화약통 세 개: 원 3개(2.5칸 간격), 성문 피해 상한, 쳐내면 대장이 맞는다
{ const e = go(CastleLab.createSim(LB, { raid: true, lv: 3, seed: 7, towers: false }), 600, x => { const b = bossOf(x); return b && b.uq.st === 'wind'; }), b = bossOf(e), U = e.UQ.east, D = e.L.enemyRoles.boss.slamDmg;
  check(b && b.uq.pts && b.uq.pts.length === 3 && Math.abs(Math.hypot(b.uq.pts[0].x - b.uq.pts[1].x, b.uq.pts[0].y - b.uq.pts[1].y) - 2.5) < 1e-6, '화약통 착탄 원 3개 · 간격 2.5칸');
  const gate = e.G.structs.find(s => s.type === 'gate' && s.gate === 'east'), g0 = gate.hp;
  go(e, 5, x => b.uq.st === 'rec');
  check(g0 - gate.hp <= D * U.gateCap + 1e-6, '성문이 받는 합은 상한(' + D * U.gateCap + ') 이하: ' + (g0 - gate.hp).toFixed(0));
  for (const st of e.G.structs) st.hp = st.max;
  go(e, 60, x => { for (const st of x.G.structs) st.hp = st.max; return b.dead || (b.uq.st === 'wind' && b.uq.t <= .4); });
  if (!b.dead) { b.uq.pts[1].back = true; const h0 = b.hp, g1 = gate.hp; go(e, 2, x => b.uq.st === 'rec');
    check(b.bstat.reflects === 1 && h0 - b.hp >= D * U.backBoss * (1 + U.vuln) - 1e-6, '쳐낸 통은 대장에게 돌아가 터짐(대장 -' + (h0 - b.hp).toFixed(0) + ')'); } }
// 3-3. 북문 소환·한기, 남문 돌진, 서문 균열
const only = (lv, gate) => Object.assign({}, L, { raids: Object.assign({}, L.raids, { [lv]: { reward: L.raids[lv].reward, waves: [{ dur: 10, groups: [{ gate, delay: 0, count: 20, mix: { swarm: 1 }, boss: 'mid' }] }] } }) });
const heal = x => { for (const st of x.G.structs) st.hp = st.max; };
{ const n = go(CastleLab.createSim(only(3, 'N'), { raid: true, lv: 3, seed: 7, towers: false }), 600, x => (heal(x), x.stats.boss && x.stats.boss.uniques >= 1)), b = bossOf(n);
  const mine = n.mobs.filter(o => !o.dead && o.summon === b), sp0 = n.stats.spawned;
  check(b && b.side === 'north' && mine.length === 4 && mine.filter(o => o.role === 'ranged').length === 2 && b.bstat.summoned === 4, '북문: 해골 병사 2 + 궁수 2 소환(' + mine.length + ')');
  check(n.stats.spawned <= 20, '소환한 졸개는 마릿수에 안 셈(' + n.stats.spawned + ')');
  go(n, 120, x => (heal(x), b.bstat.uniques >= 4)); check(n.mobs.filter(o => !o.dead && o.summon === b).length <= 8, '소환 해골은 8마리까지');
  const k0 = n.stats.killed; n.hurt(b, 1e9, null); check(b.dead && n.mobs.every(o => o.summon !== b || o.dead) && n.stats.killed === k0, '군주가 쓰러지면 소환 해골도 사라지고 처치 수에 안 셈'); }
{ const c = CastleLab.createSim(only(3, 'N'), { raid: true, lv: 3, seed: 7, allies: true }); go(c, 600, x => (heal(x), bossOf(x) && bossOf(x).uq.st === 'wind')); const b = bossOf(c), u = c.units.find(u => u.hero);
  if (b && u) { b.uq.bar = 1e9; go(c, 3, x => { u.x = b.x + .5; u.y = b.y; u.hp = u.max; u.dead = false; return b.uq.st === 'rec'; }); }
  check(!!b && !!u && u.chill > 0 && u.chillMove > 0 && u.chillAtk > 0, '한기 폭발: 맞은 기사가 느려짐(기절 아님)'); }
{ const s2 = go(CastleLab.createSim(only(3, 'S'), { raid: true, lv: 3, seed: 7, towers: false }), 600, x => (heal(x), bossOf(x) && bossOf(x).uq.st === 'act')), b = bossOf(s2);
  check(b && b.side === 'south' && b.uq.st === 'act', '남문: 예고 뒤 돌진 시작'); const x0 = b.x, y0 = b.y, U = s2.UQ.south;
  go(s2, 3, x => b.uq.st === 'rec'); const moved = Math.hypot(b.x - x0, b.y - y0);
  check(b.uq.st === 'rec' && moved <= U.len + .01 && (moved > .2 || b.bstat.crashes === 1), '돌진은 5.5칸 안에서 끝남(' + moved.toFixed(1) + '칸, 충돌 ' + b.bstat.crashes + ')');
  check(b.bstat.crashes ? b.uq.vuln === U.vulnHit : b.uq.vuln === U.vuln, '문·벽에 부딪히면 뒤처리가 길고 더 아픔');
  const j = s2.G.tile[(Math.floor(b.y) + CastleLab.OY) * CastleLab.GW + Math.floor(b.x) + CastleLab.OX]; check(!CastleLab.solid(j), '돌진 뒤 벽 안에 끼지 않음'); }
{ const w = go(CastleLab.createSim(only(3, 'W'), { raid: true, lv: 3, seed: 7, towers: false }), 600, x => (heal(x), x.stats.boss && x.stats.boss.uniques >= 1)), b = bossOf(w);
  check(b && b.side === 'west' && b.uq.st === 'rec', '서문: 띠 모양 강타 뒤 뒤처리'); }
// 3-4. 포대는 예고 중인 대장을 먼저 쏘고, 평소의 대장은 맨 나중에 쏜다
{ const t = CastleLab.createSim(LB, { raid: true, lv: 3, seed: 7 }); go(t, 600, x => (heal(x), bossOf(x) && bossOf(x).uq.st === 'wind')); const b = bossOf(t);
  if (b) { b.uq.bar = 1e9; const bar0 = 1e9; t.step(1 / 30); const inRange = t.towers.filter(w => Math.hypot(w.x - b.x, w.y - b.y) <= w.range).length;
    for (let i = 0; i < 40 && b.uq.st === 'wind'; i++) { heal(t); t.step(1 / 30); }
    check(inRange === 0 || b.uq.bar < bar0, '예고 중인 대장을 사거리 안 포대가 쏨(포대 ' + inRange + '기, 막대 -' + (bar0 - b.uq.bar) + ')'); } else check(false, '포대 검사용 대장'); }
// 4. 수비대가 있어도 끝까지 돈다(다섯 단계)
for (const lv of [3, 4, 5]) { const d = go(CastleLab.createSim(L, { raid: true, lv, seed: 11, allies: true }), 900); check(!!d.stats.result && d.stats.bosses.length >= 1, lv + '단계 방어전이 끝까지 돎'); }
print(fails ? 'v238m 실패 ' + fails : 'v238m-boss-unique 통과 · 고유 공격 ' + a.stats.boss.uniques + '번');
if (fails) quit(1);
