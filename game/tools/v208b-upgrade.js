// jsc tools/v208b-upgrade.js -- .
// v2.08b 성 방어 2단계 — 타워·문지기 강화(+1~+7) · 등급 · 실패 비파괴 · 3연패 확정 · 재료 연결 JSC 검사
const root = arguments[0] || '.';
const originalLoad = load;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  const entry = '  window.GAME = {';
  (0, eval)(readFile(path).replace(entry, `  window.fixture = { addSiegeChest, claimSiegeChests };\n` + entry));
};
load(root + '/tools/headless-engine.js');
DATA.DEFENSE.matchup.on = false;   // v2.34g: 이 검사는 포대 자체 수치(정확한 피해·범위)를 잰다. 포대×적 상성은 tools/v234g-matchup.js가 따로 검사
globalThis.load = originalLoad;

let assertions = 0;
let dispatches = 0;
const G = GAME, D = DATA, P = DATA.DEFENSE.plus;
const origDispatch = G.dispatch;
G.dispatch = action => {
  const json = JSON.stringify(action);
  if (typeof json !== 'string' || json.length < 3 || JSON.stringify(JSON.parse(json)) !== json) throw Error('FAIL: 비직렬화 dispatch payload');
  dispatches++;
  return origDispatch(action);
};
const send = (fields = {}) => G.dispatch({ type: 'castleDefense', ...fields });
function check(ok, msg) {
  assertions++;
  if (!ok) throw Error('FAIL: ' + msg);
}
function step(sec, dt = 1 / 60) {
  const n = Math.ceil(sec / dt);
  for (let i = 0; i < n; i++) G.update(dt);
}
function clearStore() { localStorage.data.clear(); }
function basinGame(seed) {
  clearStore();
  localStorage.setItem('redpotion.fieldHorde', '1');
  localStorage.setItem('rp_guide_skip', '1');
  engineStart('knight', 'male', { seed, defaultField: true });
  G.dispatch({ type: 'firstField' });
  G.dispatch({ type: 'fieldStageNext' });
  for (const k in D.NESTS) G.nestSt(k).peace = 3600;
  const world = G.S.world, p = world.localActor, w = G.wallOf(1, world);
  [p.x, p.y] = [96, 96];
  for (const s of ['east', 'south', 'west', 'north']) w.gates[s].buildLock = 0;
  return { world, p, w };
}
function stock(p, n = 999) {
  p.gold = 100000;
  p.inv.jelly = n;
  for (const s of ['east', 'south', 'west', 'north']) p.inv[s] = n;
  p.res ||= {};
  p.res.fortStone = n;
}
const town = D.FIELD1.town;
const GX = town.x1 + 1, GY = (town.x0 + town.x1 + 1) / 2;   // 동문

// 0. 버전 · 임시값 표(설계 5-1) · 새 재료 하나(수성 쐐기돌)
{
  const html = readFile(root + '/index.html');
  check(html.includes('<title>붉은 물약 v2.16</title>') && html.includes('<h1>붉은 물약 v2.16</h1>'), 'index.html 제목 v2.08b');
  check(P.max === 7 && P.pity === 3 && P.rate.join() === '1,0.85,0.7,0.55,0.45,0.35,0.25', '성공률 100/85/70/55/45/35/25 · 3연패 천장');
  check(P.archer.dmg.join() === '5,7,9,12,16,19,23,30' && P.archer.every.join() === '1.25,1.25,1.25,1.15,1.1,1.1,1.05,1', '석궁 타워 +0~+7 피해·연사');
  check(P.magic.dmg.join() === '7,9,12,15,21,25,30,38' && P.magic.splash[4] === 1.55 && P.magic.limit.join() === '4,4,4,4,5,5,5,6', '마법 타워 +0~+7 피해·반경·상한(최대 6기)');
  check(P.guard.hp.join() === '140,165,195,230,285,325,370,440' && P.guard.block[4] === 3 && P.guard.respawn[4] === 15 && P.guard.respawn[7] === 12, '문지기 +0~+7 체력·저지·복귀');
  check(P.cost.map(c => c.gold).join() === '60,110,170,280,380,500,700', '단계별 골드 비용');
  check(P.archer.dmg[0] === D.DEFENSE.baseLv0.archer.dmg && P.magic.dmg[0] === D.DEFENSE.baseLv0.magic.dmg && P.guard.hp[0] === D.FRONT.heavyGuard.hp, '+0 값이 v2.08a 기본값과 같다');
  check(P.fortStone.name === '수성 쐐기돌', '새 재료는 수성 쐐기돌 하나');
}

// 1. 새 판: 예약 칸 · 강화 0 = v2.08a와 같은 전투 수치
let ctx = basinGame(2082);
{
  const { world, p, w } = ctx;
  check(G.basinDefense(world), '넓은 들판 본편');
  check(G.slotPlusOf(w).every(v => v === 0) && Object.values(G.guardPlusOf(w)).every(v => v === 0), '처음엔 자리·문지기 모두 +0');
  const f = G.plusFailOf(w);
  check(f.slots.length === 16 && f.slots.every(v => v === 0) && Object.values(f.gates).every(v => v === 0), '연속 실패 칸 0');
  const aw = G.awakenOf(w);
  check(aw.slots.length === 16 && aw.slots.every(v => v === null) && Object.values(aw.gates).every(v => v === null), '각성 자리 예약(비어 있음)');
  check(w.plusVer === 1, '옛 저장 환산 표시 plusVer');
  const a = G.towerStats(G.defsOf(w)[4], 4), m = G.towerStats(G.defsOf(w)[5], 5);
  check(a.dmg === 5 && a.every === 1.25 && a.range === 7.5 && !a.fire, '+0 석궁 = v2.08a (5 · 1.25s · 7.5)');
  check(m.dmg === 7 && m.every === 2.8 && m.splash === 1.35 && m.limit === 4, '+0 마법 = v2.08a (7 · 2.8s · 1.35 · 4기)');
  check(G.guardSpec(world, 'east') === D.FRONT.heavyGuard && G.facilityHp(G.defsOf(w)[4]) === 50, '+0 문지기·내구 = v2.08a');
}

// 2. 재료 부족 거절 · 잘못된 dispatch 거절
{
  const { world, p, w } = ctx;
  p.gold = 0; p.inv.jelly = 0;
  const before = JSON.stringify([G.slotPlusOf(w), G.guardPlusOf(w), G.plusFailOf(w)]);
  check(!send({ actorId: p.id, op: 'enhanceGate', side: 'east' }), '골드·점액 0이면 일괄 강화 거절');
  p.gold = 5000;
  check(!send({ actorId: p.id, op: 'enhance', target: 'slot', slot: 4 }), '점액 없으면 한 자리 강화 거절');
  p.gold = 50; p.inv.jelly = 99;
  check(!send({ actorId: p.id, op: 'enhance', target: 'guard', side: 'east' }), '골드 부족(60G 필요) 거절');
  check(JSON.stringify([G.slotPlusOf(w), G.guardPlusOf(w), G.plusFailOf(w)]) === before && p.gold === 50 && p.inv.jelly === 99, '거절 시 단계·실패 수·재료 그대로');
  stock(p);
  const bad = [
    { op: 'enhance', target: 'slot', slot: '4' },
    { op: 'enhance', target: 'slot', slot: 4.5 },
    { op: 'enhance', target: 'slot', slot: 99 },
    { op: 'enhance', target: 'slot' },
    { op: 'enhance', target: 'slot', slot: 0 },       // 성벽 1단: 보조 포대 잠김 + 빈칸
    { op: 'enhance', target: 'guard', side: 'up' },
    { op: 'enhance', target: 'guard' },
    { op: 'enhance', target: 'tower', side: 'east' },
    { op: 'enhance' },
    { op: 'enhanceGate' },
    { op: 'enhanceGate', side: 'middle' },
    { op: 'enhanceGate', side: ['east'] },
  ];
  for (const b of bad) check(!send({ actorId: p.id, ...b }), '잘못된 dispatch 거절 ' + JSON.stringify(b));
  w.gates.east.buildLock = 5;
  check(!send({ actorId: p.id, op: 'enhanceGate', side: 'east' }), '최근 공격받은 문(10초 잠금)은 거절');
  w.gates.east.buildLock = 0;
  check(JSON.stringify([G.slotPlusOf(w), G.guardPlusOf(w), G.plusFailOf(w)]) === before && p.gold === 100000, '잘못된 요청은 아무것도 바꾸지 않음');
}

// 3. 문 일괄 강화(+1은 100%): 문지기·석궁·마법 3요소가 함께 오르고 3배 비용
{
  const { world, p, w } = ctx;
  const g0 = p.gold, j0 = p.inv.jelly;
  check(send({ actorId: p.id, op: 'enhanceGate', side: 'east' }), '동문 일괄 강화');
  check(G.guardPlusOf(w).east === 1 && G.slotPlusOf(w)[4] === 1 && G.slotPlusOf(w)[5] === 1, '문지기·석궁·마법 모두 +1');
  check(p.gold === g0 - 180 && p.inv.jelly === j0 - 12, '+1 비용 60G·점액 4 × 3곳');
  const le = p.lastDefEnhance;
  check(le?.batch && le.results.length === 3 && le.okN === 3 && le.tier === 'ok', '결과 기록(3곳 성공)');
  check(G.guardPlusOf(w).south === 0 && G.slotPlusOf(w)[6] === 0, '다른 문은 그대로');
  // 가장 낮은 단계부터: 문지기만 +2로 올린 뒤 일괄 → 두 타워만 시도
  world.rng = () => 0;
  check(send({ actorId: p.id, op: 'enhance', target: 'guard', side: 'east' }) && G.guardPlusOf(w).east === 2, '문지기 한 자리 +2');
  const plan = G.plusPlan(p, world, { side: 'east', pick: 'gate' });
  check(plan.rows.length === 2 && plan.rows.every(r => r.kind === 'slot'), '일괄은 가장 낮은 단계(+1) 타워 2곳만');
  check(send({ actorId: p.id, op: 'enhanceGate', side: 'east' }) && G.slotPlusOf(w)[4] === 2 && G.slotPlusOf(w)[5] === 2 && G.guardPlusOf(w).east === 2, '일괄 뒤 3요소 +2로 나란히');
  const e0 = p.inv.east;
  check(send({ actorId: p.id, op: 'enhanceGate', side: 'east' }) && p.inv.east === e0 - 18, '+3 비용: 동문 종족 재료(누더기 깃 조각) 6 × 3곳');
  // 골드가 2곳 몫(130G)뿐이면 가능한 2곳만, 나머지는 그대로
  const gHold = p.gold;
  p.gold = 130;
  check(send({ actorId: p.id, op: 'enhanceGate', side: 'south' }), '남문 일괄(골드 2곳 몫)');
  const southLv = [G.guardPlusOf(w).south, G.slotPlusOf(w)[6], G.slotPlusOf(w)[7]];
  check(southLv.join() === '1,1,0' && p.gold === 10 && p.lastDefEnhance.skipped === 1, '가능한 2곳만 강화 · 1곳 건너뜀 (' + southLv.join() + ')');
  p.gold = gHold;
}

// 4. 실패: 부서지지 않음 · 단계 유지 · 재료만 소모 · 3번 연속 실패 뒤 4번째 확정 · 자리마다 따로
{
  const { world, p, w } = ctx;
  const ds = G.defsOf(w);
  world.rng = () => 0.999;   // 확률 강화는 모두 실패
  const lv0 = G.slotPlusOf(w)[4], g0 = p.gold, fs0 = p.res.fortStone;
  check(lv0 === 3, '석궁 자리 +3에서 시작');
  for (let n = 1; n <= 3; n++) {
    check(send({ actorId: p.id, op: 'enhance', target: 'slot', slot: 4 }), '실패도 시도는 받아들임 ' + n);
    check(G.slotPlusOf(w)[4] === 3 && ds[4]?.t === 'archer' && G.plusFailOf(w).slots[4] === n, `실패 ${n}번: +3 유지 · 타워 그대로 · 연속 실패 ${n}`);
    check(p.lastDefEnhance.results[0].ok === false && p.lastDefEnhance.tier === 'fail', '실패 결과 기록');
  }
  check(p.gold === g0 - 280 * 3 && p.res.fortStone === fs0 - 6, '실패에도 280G·쐐기돌 2씩 소모');
  check(G.plusFailOf(w).slots[5] === 0 && G.plusFailOf(w).gates.east === 0, '다른 자리·문지기 연속 실패는 따로 센다');
  const plan = G.plusPlan(p, world, { side: 'east', pick: 'bolt' });
  check(plan.rows[0].guaranteed && plan.rows[0].rate === 1, '4번째는 확정(화면도 100%)');
  check(send({ actorId: p.id, op: 'enhance', target: 'slot', slot: 4 }) && G.slotPlusOf(w)[4] === 4 && G.plusFailOf(w).slots[4] === 0, '3연패 뒤 4번째 확정 성공(난수 0.999에도) · 연속 실패 0으로');
  check(p.lastDefEnhance.results[0].guaranteed && p.lastDefEnhance.tier === 'manifest', '+4 돌 등급 결과(🌟)');
  check(G.plusGrade(4).name === '돌' && G.plusGrade(3).name === '나무' && G.plusGrade(7).name === '강철', '등급 마디 +4 돌 · +7 강철');
  // 문지기도 따로 3연패 → 확정
  const gl = G.guardPlusOf(w).east;
  for (let n = 1; n <= 3; n++) send({ actorId: p.id, op: 'enhance', target: 'guard', side: 'east' });
  check(G.guardPlusOf(w).east === gl && G.plusFailOf(w).gates.east === 3 && G.plusFailOf(w).slots[4] === 0, `문지기 3연패: +${gl} 유지 · 석궁 자리와 별개`);
  check(send({ actorId: p.id, op: 'enhance', target: 'guard', side: 'east' }) && G.guardPlusOf(w).east === gl + 1 && G.plusFailOf(w).gates.east === 0, '문지기 4번째 확정');
  // 실제 난수 통계: +1 → +2(85%)를 600번
  world.rng = (() => { let s = 99; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  let ok = 0, accepted = 0;
  const sp = G.slotPlusOf(w), fails = G.plusFailOf(w);
  for (let n = 0; n < 600; n++) {
    sp[11] = 1; fails.slots[11] = 0; p.inv.north = 999; p.gold = 100000;
    if (send({ actorId: p.id, op: 'enhance', target: 'slot', slot: 11 })) accepted++;
    if (sp[11] === 2) ok++;
  }
  check(accepted === 600, '통계 600회 모두 시도 받아들임');
  check(ok / 600 > 0.80 && ok / 600 < 0.90, '+2 성공률 85% 근처 (실측 ' + (ok / 6).toFixed(1) + '%)');
  sp[11] = 0; fails.slots[11] = 0;
}

// 5. 타워 종류를 바꿔도 강화 단계는 자리에 남는다 + 특화 형태에도 강화가 실린다
{
  const { world, p, w } = ctx;
  world.rng = () => 0;
  const sp = G.slotPlusOf(w);
  check(sp[4] === 4, '석궁 자리 +4');
  check(send({ actorId: p.id, op: 'build', slot: 4, kind: 'ballista' }) && G.defsOf(w)[4].t === 'ballista' && sp[4] === 4, '쇠뇌로 바꿔도 +4');
  const b = G.towerStats(G.defsOf(w)[4], 4);
  check(b.dmg === Math.round(14 * P.formMul[4]) && b.limit === 4, '쇠뇌 +4: 피해 14×1.8=25 · 관통 4기');
  check(send({ actorId: p.id, op: 'enhance', target: 'slot', slot: 4 }) && sp[4] === 5 && G.defsOf(w)[4].t === 'ballista', '쇠뇌 상태로도 강화');
  check(send({ actorId: p.id, op: 'build', slot: 4, kind: 'saw' }) && sp[4] === 5, '톱날로 바꿔도 +5');
  check(send({ actorId: p.id, op: 'resetBase', slot: 4 }) && G.defsOf(w)[4].t === 'archer' && G.defsOf(w)[4].lv === 0 && sp[4] === 5, '기본 석궁 복귀 뒤에도 +5');
  check(send({ actorId: p.id, op: 'build', slot: 5, kind: 'herb' }) && G.towerStats(G.defsOf(w)[5], 5).bonus === P.herb.bonus[3], '약초 솥 +3: 회복 증폭 16%');
  check(send({ actorId: p.id, op: 'resetBase', slot: 5 }) && sp[5] === 3, '마법 복귀 +3 유지');
}

// 6. 강화가 실제 전투 수치에 반영(타워 피해·사거리·연사 · 마법 반경·상한 · 문지기 체력·공격·저지·복귀)
{
  const { world, p, w } = ctx;
  world.rng = () => 0;
  const sp = G.slotPlusOf(w), gp = G.guardPlusOf(w);
  sp[4] = 4; sp[5] = 4;
  // 석궁 +4: 피해 16 · 1.10s · 사거리 8 · 점화 화살
  const a = G.towerStats(G.defsOf(w)[4], 4);
  check(a.dmg === 16 && a.every === 1.1 && a.range === 8 && a.fire, '석궁 +4 수치 16 · 1.1s · 8칸 · 점화');
  G.S.siegeDefense.shots.length = 0;
  const sg = G.startSiege([
    ['rockGob', GX + 4.8, GY - 3.5],
    ['goblin', GX + 3.2, GY + 3.5], ['goblin', GX + 3.4, GY + 3.6], ['goblin', GX + 3.1, GY + 3.3],
    ['goblin', GX + 3.5, GY + 3.4], ['goblin', GX + 3.3, GY + 3.8], ['goblin', GX + 3.25, GY + 3.55],
  ], { side: 'east', test: false });
  for (const m of sg.mons) { m.hp = m.max = 300; m.gathering = true; }
  G.S.siegeDefense.defCd[4] = 0; G.S.siegeDefense.defCd[5] = 0;
  step(0.05);
  check(sg.mons[0].hp === 300 - 16, '실전: 석궁 +4가 원거리 사수에게 16 피해 (실측 ' + (300 - sg.mons[0].hp) + ')');
  check(G.S.siegeDefense.defCd[4] > 1.0 && G.S.siegeDefense.defCd[4] <= 1.1 + 1e-6, '실전: 석궁 +4 연사 1.1초');
  const orb = G.S.siegeDefense.shots.find(s => s.kind === 'arcaneOrb');
  check(orb && orb.dmg === 21 && orb.splash === 1.55 && orb.limit === 5, '실전: 마법 +4 마법탄 21 · 반경 1.55 · 5기');
  step(0.35);
  const hit = sg.mons.slice(1).filter(m => m.hp === 300 - 21).length;
  check(hit === 5, '실전: 마법 +4 폭발이 6기 중 5기 타격 (실측 ' + hit + ')');
  G.endSiege('retreat', sg, false);

  // 문지기 +4: 체력 285 · 공격 13 · 1인당 3기 저지 · 15초 복귀
  gp.east = 3;
  const allies = G.gateAllies('east', w.gates.east);
  allies.forEach(x => { x.hp = x.max; });
  const hp0 = allies[0].hp;
  check(hp0 === 230, '문지기 +3 체력 230');
  check(send({ actorId: p.id, op: 'enhance', target: 'guard', side: 'east' }) && gp.east === 4, '문지기 +4 강화');
  check(allies.every(x => x.max === 285 && x.hp === 285 && x.respawnDelay === 15 && x.blockCap === 3), '문지기 +4: 체력 285(바로 차오름) · 복귀 15초 · 저지 3');
  const sg2 = G.startSiege(Array.from({ length: 7 }, (_, k) => ['goblin', GX + 1.8, GY - 0.9 + k * 0.3]), { side: 'east', test: false });
  for (const m of sg2.mons) m.hp = m.max = 500;
  for (let i = 4; i <= 5; i++) G.S.siegeDefense.defCd[i] = 999;
  step(0.6);
  const b0 = sg2.mons.filter(m => m.target === allies[0]).length, b1 = sg2.mons.filter(m => m.target === allies[1]).length;
  check(b0 <= 3 && b1 <= 3 && b0 + b1 === 6, `실전: 문지기 +4 문당 6기 저지 (실측 ${b0}+${b1})`);
  const before = sg2.mons.reduce((s, m) => s + m.hp, 0);
  allies[0].cd = 0; allies[1].cd = 0;
  step(0.05);
  const dealt = before - sg2.mons.reduce((s, m) => s + m.hp, 0);
  check(dealt === 26, '실전: 문지기 +4 공격 13 × 2명 = 26 (실측 ' + dealt + ')');
  allies[0].hp = 1;
  for (const m of sg2.mons) m.atkCd = 0;
  step(1.2);
  if (allies[0].hp > 0) { allies[0].hp = 0; allies[0].respawn = allies[0].respawnDelay; }
  check(allies[0].respawn > 0 && allies[0].respawn <= 15, '쓰러진 +4 문지기는 15초 안에 복귀');
  G.endSiege('retreat', sg2, false);
  step(16);
  check(allies[0].hp === 285, '수리비 없이 체력 285로 복귀');
}

// 7. 주인공 주연 안전장치: +7이어도 대장 마무리 불가 · 마법 폭발 최대 6기
{
  const { world, p, w } = ctx;
  const sp = G.slotPlusOf(w);
  sp[4] = 7; sp[5] = 7;
  const m7 = G.towerStats(G.defsOf(w)[5], 5);
  check(m7.dmg === 38 && m7.limit === 6 && m7.splash === 1.7, '마법 +7: 38 · 1.70 · 6기');
  const boss = G.startSiege([['ogre', GX + 1.9, GY + 2.5]], { side: 'east', test: false });
  Object.assign(boss.mons[0], { floodRole: 'captain', hp: 40, max: 400, gathering: true });
  G.S.siegeDefense.defCd[4] = 0; G.S.siegeDefense.defCd[5] = 0;
  step(1.5);
  check(boss.mons[0].hp === 1 && !boss.mons[0].dead, '+7 타워도 공성 대장은 체력 1에서 멈춤');
  G.endSiege('retreat', boss, false);
  const sg = G.startSiege(Array.from({ length: 9 }, (_, k) => ['goblin', GX + 3.3 + (k % 3) * 0.12, GY + 3.4 + Math.floor(k / 3) * 0.12]), { side: 'east', test: false });
  for (const m of sg.mons) { m.hp = m.max = 300; m.gathering = true; }
  G.S.siegeDefense.shots.length = 0;
  G.S.siegeDefense.defCd[4] = 999; G.S.siegeDefense.defCd[5] = 0;
  step(0.05); step(0.35);
  const hit = sg.mons.filter(m => m.hp === 300 - 38).length;
  check(hit === 6, '+7 마법 폭발도 9기 밀집 중 6기만 (실측 ' + hit + ')');
  G.endSiege('retreat', sg, false);
  // +7이면 더 강화할 수 없음 + 각성 자리는 예약만
  G.guardPlusOf(w).north = 7;
  check(!send({ actorId: p.id, op: 'enhance', target: 'guard', side: 'north' }) && G.guardPlusOf(w).north === 7, '+7 다음 강화 거절');
  check(G.awakenOf(w).gates.north === null, '각성 특전은 아직 비어 있음(v2.08c)');
  G.guardPlusOf(w).north = 0;
  // 대규모 침공(연합·70기 이상)에서 주인공이 문 12칸 밖이면 +4까지만 · 달려오면 +7
  G.guardPlusOf(w).east = 7;
  const big = G.startSiege([['goblin', GX + 6, GY]], { side: 'east', test: false });
  big.invasion = { kind: 'coalition', id: 9001, remaining: 0, count: 60, cut: 0, path: [], speed: D.CAVE.march };
  [p.x, p.y] = [96, 96];
  G.update(1 / 60);
  check(G.plusCombatCap('east') === 4 && G.effSlotPlus(5) === 4 && G.rawSlotPlus(5) === 7, '연합 침공 + 주인공 부재: 전투는 +4까지 (실제 단계 +7 유지)');
  const capped = G.guardSpec(world, 'east');
  check(capped.hp === 440 && capped.damage === P.guard.damage[4] && capped.block === 3, '문지기: 체력은 +7 그대로, 공격·저지는 +4');
  check(G.towerStats(G.defsOf(w)[5], 5).dmg === 21 && G.facilityHp(G.defsOf(w)[5], 5) === P.hp[7], '마법: 피해 +4(21) · 내구는 +7 그대로');
  [p.x, p.y] = [GX - 2, GY];
  G.update(1 / 60);
  check(G.plusCombatCap('east') === 7 && G.effSlotPlus(5) === 7 && G.guardSpec(world, 'east').damage === P.guard.damage[7], '주인공이 문 근처에 오면 +7의 힘');
  big.invasion.kind = 'overflow'; big.invasion.count = 48;
  [p.x, p.y] = [96, 96];
  G.update(1 / 60);
  check(G.plusCombatCap('east') === 7, '중간 넘침(48기)은 주인공 없이도 +7');
  G.endSiege('retreat', big, false);
  G.guardPlusOf(w).east = 4;
  sp[4] = 4; sp[5] = 3;
}

// 8. 쐐기돌 획득처: 성문 방어 승리 상자 · 들판 거점 함락
{
  const { world, p, w } = ctx;
  const f0 = p.res.fortStone;
  w.chests = [];
  fixture.addSiegeChest(p.x, p.y, true, 1, 'east', () => 0.5);
  check(w.chests[0]?.fortStone === 2, '방어 승리 상자(위협 1) 쐐기돌 2');
  fixture.claimSiegeChests(p);
  check(p.res.fortStone === f0 + 2 && !w.chests.length, '상자 열면 쐐기돌 +2');
  fixture.addSiegeChest(p.x, p.y, false, 3, 'east', () => 0.5);
  check(!w.chests[0].fortStone, '작은 상자에는 없음');
  w.chests = [];
  const camps = world.fieldHorde.camps;
  for (const tier of ['outpost', 'village', 'hq']) {
    const c = camps.find(x => x.tier === tier && x.fallUntil == null);
    check(!!c, tier + ' 거점 존재');
    c.contributors = [p.id];
    const before = p.res.fortStone;
    HordeTrial.fallStronghold(world, c, true);
    check(p.res.fortStone === before + P.fortStone.camp[tier], tier + ' 함락 쐐기돌 +' + P.fortStone.camp[tier]);
  }
}

// 9. 옛 저장(v2.08a 이하) 불러오기: 깨지지 않음 · 옛 1/2/3단 → 자리 +1/+2/+4 · 손해 없음 · RP1 왕복
{
  check(G.saveGame(), '기준 저장');
  const old = G.readSave();
  const wall = old.walls[1];
  delete wall.plusFail; delete wall.awaken; delete wall.plusVer;
  wall.slotPlus = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  wall.guardPlus = { east: 0, south: 2, west: 0, north: 0 };   // v2.08a 예약 칸에 이미 들어 있던 값
  wall.defs = [null, { t: 'catapult', lv: 2 }, null, null,
    { t: 'archer', lv: 3 }, { t: 'magic', lv: 1 }, { t: 'herb', lv: 1, on: true, fuelTime: 1 }, null,
    null, null, { t: 'ballista', lv: 2 }, null, null, null, null, null];
  localStorage.setItem('red-potion-save-v1', JSON.stringify(old));
  check(G.loadGame(), 'v2.08a 저장 불러오기');
  const w = G.wallOf(1, G.S.world), ds = G.defsOf(w), sp = G.slotPlusOf(w);
  check(ds[4].t === 'archer' && ds[4].lv === 3 && ds[6].on === true && ds[10].lv === 2, '옛 시설 종류·단계·스위치 그대로');
  check(sp[1] === 2 && sp[4] === 4 && sp[5] === 1 && sp[6] === 1 && sp[10] === 2 && sp[0] === 0, '옛 1/2/3단 → 자리 +1/+2/+4 환산');
  check(G.guardPlusOf(w).south === 2 && G.plusFailOf(w).slots.length === 16 && G.awakenOf(w).slots.length === 16, '예약 칸 값 유지 · 새 칸 채움');
  check(ds[7]?.t === 'magic' && ds[8]?.t === 'archer', '빈 주포대 기본 타워 보충');
  const st = G.towerStats(ds[4], 4);
  check(st.dmg === 18 && st.every === 1.1 && st.fire, '옛 3단 불화살 궁수탑(+4 환산)은 v2.08a 수치(18·1.1s·불화살) 이상 유지');
  check(G.towerStats(ds[10], 10).dmg === 22, '옛 2단 쇠뇌(+2 환산) 피해 22 유지');
  // 환산은 한 번만: 다시 저장·불러와도 더 오르지 않는다
  G.saveGame(); G.loadGame();
  check(G.slotPlusOf(G.wallOf(1, G.S.world))[4] === 4, '환산은 1회만');
  // v2.07 이하(slotPlus·guardPlus 자체가 없는 저장)
  const older = G.readSave();
  delete older.walls[1].slotPlus; delete older.walls[1].guardPlus; delete older.walls[1].plusFail; delete older.walls[1].awaken; delete older.walls[1].plusVer;
  localStorage.setItem('red-potion-save-v1', JSON.stringify(older));
  check(G.loadGame(), 'v2.07 저장 불러오기');
  const w2 = G.wallOf(1, G.S.world);
  check(G.slotPlusOf(w2)[4] === 4 && G.guardPlusOf(w2).south === 0 && G.plusFailOf(w2).gates.east === 0, 'v2.07 저장도 환산·예약 칸 생성');
  step(0.2);
  check(w2.gates.east.allies.every(a => a.max === 140), '옛 저장 문지기 +0 체력 140');
  // RP1 왕복: 강화 단계·연속 실패 수 보존
  G.slotPlusOf(w2)[9] = 6; G.guardPlusOf(w2).west = 5; G.plusFailOf(w2).slots[9] = 2;
  G.saveGame();
  const backup = G.exportBackup();
  check(backup?.code?.startsWith('RP1:'), 'RP1 백업');
  G.slotPlusOf(w2)[9] = 0; G.guardPlusOf(w2).west = 0; G.plusFailOf(w2).slots[9] = 0; G.saveGame();
  G.replaceBackup(backup.code);
  check(G.loadGame(), 'RP1 복원');
  const w3 = G.wallOf(1, G.S.world);
  check(G.slotPlusOf(w3)[9] === 6 && G.guardPlusOf(w3).west === 5 && G.plusFailOf(w3).slots[9] === 2, 'RP1 복원 후 +6 · 문지기 +5 · 연속 실패 2 보존');
}

// 10. 옛 공성 시험판(!basinDefense)은 강화가 끼어들지 않는다
{
  clearStore();
  localStorage.setItem('redpotion.fieldHorde', '0');
  engineStart('knight', 'male', { seed: 2083 });
  G.unlockStage(2, true);
  const world = G.S.world, p = world.localActor, w = G.wallOf(1, world);
  check(!G.basinDefense(world), '레거시 모드');
  stock(p);
  G.slotPlusOf(w)[4] = 7; G.guardPlusOf(w).east = 7;
  check(G.guardSpec(world, 'east') === D.FRONT.guard && G.effSlotPlus(4, world) === 0, '레거시: 강화 값이 있어도 전투에 영향 없음');
  check(!send({ actorId: p.id, op: 'enhanceGate', side: 'east' }) && !send({ actorId: p.id, op: 'enhance', target: 'guard', side: 'east' }), '레거시: 강화 dispatch 거절');
  G.slotPlusOf(w)[4] = 0; G.guardPlusOf(w).east = 0;
}

print(`v2.08b 성 방어 강화 JSC 검사 전원 통과 · 단언 ${assertions}개 · GAME.dispatch ${dispatches}회`);
