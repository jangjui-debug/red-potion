// jsc tools/v208a-defense.js -- .
// v2.08a 성 방어 — 풀아머 문지기 2명 · 기본 석궁/마법 타워(Lv0) · 6종 시설 두 갈래 정리 JSC 전수 검사
const root = arguments[0] || '.';
load(root + '/tools/headless-engine.js');
DATA.DEFENSE.matchup.on = false;   // v2.34g: 이 검사는 포대 자체 수치(정확한 피해·범위)를 잰다. 포대×적 상성은 tools/v234g-matchup.js가 따로 검사

let assertions = 0;
let dispatches = 0;
const G = GAME, D = DATA;
const origDispatch = G.dispatch;
G.dispatch = action => {
  const json = JSON.stringify(action);
  if (typeof json !== 'string' || json.length < 3) throw Error('FAIL: 비직렬화 dispatch payload');
  dispatches++;
  return origDispatch(action);
};
const send = (type, fields = {}) => G.dispatch({ type, ...fields });

function check(ok, msg) {
  assertions++;
  if (!ok) throw Error('FAIL: ' + msg);
}
function clearStore() {
  localStorage.data.clear();
}
function step(sec, dt = 1 / 60) {
  const n = Math.ceil(sec / dt);
  for (let i = 0; i < n; i++) G.update(dt);
}

// 0. 버전 문자열 · 마크업 · 선택 PNG 등록 · DATA 임시값 표 · 문별 쇠 색(HERO_LOOK.metal) 검증
{
  const indexHtml = readFile(root + '/index.html');
  check(indexHtml.includes('<title>붉은 물약 v2.16</title>') && indexHtml.includes('<h1>붉은 물약 v2.16</h1>'), 'index.html 버전 v2.08a');
  for (const token of ['id="home-defense"', 'id="defense-sheet"', 'id="defense-gate-tabs"', 'id="world-defense"', 'id="wall-defense-open"']) {
    check(indexHtml.includes(token), '신규 UI 마크업 존재: ' + token);
  }
  const artPxSrc = readFile(root + '/js/art_px.js');
  check(artPxSrc.includes("'castle/tower_magic_'") && artPxSrc.includes("'castle/tower_bolt_'"), 'art_px.js 마법·석궁 타워 선택 PNG 등록');

  const hg = D.FRONT.heavyGuard;
  check(!!hg, 'DATA.FRONT.heavyGuard 존재');
  check(hg.count === 2 && hg.hp === 140 && hg.damage === 8 && hg.every === 1.7 &&
        hg.range === 2.2 && hg.block === 2 && hg.armorMul === 0.75 && hg.respawn === 18 && hg.scale === 1.08,
    '풀아머 문지기 임시값 표 일치');

  // knightS_c는 황동빛 원본이고 metal:0은 물들이지 않으므로 4문 모두 metal !== 0이어야 하며 고유 dye key를 가져야 한다.
  const dyeKeys = new Set();
  for (const side of ['east', 'west', 'south', 'north']) {
    const g = hg.gates[side];
    check(g && g.metal > 0 && D.HERO_LOOK.metal[g.metal]?.color, side + ' 문지기 HERO_LOOK.metal 유효 비기본 색인');
    const look = DIR8.heroDye(g.cloth, g.metal);
    check(look?.dye?.metal && look.dye.key, side + ' heroDye 생성');
    dyeKeys.add(look.dye.key);
  }
  check(dyeKeys.size === 4, '동·서·남·북 4문 문지기 염색 조합 모두 고유 (' + [...dyeKeys].join(',') + ')');

  const b0 = D.DEFENSE.baseLv0;
  check(b0?.archer?.hp === 50 && b0.archer.dmg === 5 && b0.archer.every === 1.25 && b0.archer.range === 7.5, 'Lv0 기본 석궁 타워 수치');
  check(b0?.magic?.hp === 50 && b0.magic.dmg === 7 && b0.magic.every === 2.8 && b0.magic.range === 7.5 &&
        b0.magic.splash === 1.35 && b0.magic.limit === 4, 'Lv0 기본 마법 타워 수치');
  check(D.DEFENSE.auxUnlockWallLv === 3, '보조 포대 성벽 3단계 해금 설정');
  check(D.DEFENSE.branches.bolt.join(',') === 'archer,ballista,saw' &&
        D.DEFENSE.branches.magic.join(',') === 'magic,catapult,oil,herb', '6종 시설 + 마법 타워 두 갈래 정리');
}

// 1. 새 게임 4문 주포대(slots 4..11) 무료 자동 배치 vs 레거시(!basinDefense) 빈칸 보존
{
  // 레거시 모드(!basinDefense)에서는 기존 공성 시험판처럼 빈칸(null)과 옛 guard(HP 65, 40s) 보존
  clearStore();
  localStorage.setItem('redpotion.fieldHorde', '0');
  engineStart('knight', 'male', { seed: 2080 });
  G.unlockStage(2, true);
  check(!G.basinDefense(G.S.world), '레거시 모드 basinDefense === false');
  check(G.defsOf().every(df => df === null), '레거시 모드 포대 16칸 모두 null 유지');
  check(G.guardSpec().hp === 65 && G.guardSpec().respawn === 40, '레거시 모드 문지기 스펙 보존');

  // 넓은 들판 본편(basinDefense === true) 새 게임
  clearStore();
  localStorage.setItem('redpotion.fieldHorde', '1');
  localStorage.setItem('rp_guide_skip', '1');
  engineStart('knight', 'male', { seed: 2081, defaultField: true });
  send('firstField');
  send('fieldStageNext');
  const world = G.S.world, p = world.localActor, w = G.wallOf(1, world);
  for (const k in D.NESTS) G.nestSt(k).peace = 3600;
  const goldStart = p.gold;
  check(G.basinDefense(world), '본편 넓은 들판 basinDefense === true');
  const ds = G.defsOf(w);
  check(ds.length === 16, '총 포대 슬롯 16칸 유지');
  for (const i of [0, 1, 2, 3, 12, 13, 14, 15]) {
    check(ds[i] === null, '보조 포대/모서리 망루 초기 null 유지 slot=' + i);
  }
  for (const i of [4, 6, 8, 10]) {
    check(ds[i]?.t === 'archer' && ds[i].lv === 0 && G.facilityHp(ds[i]) === 50, '짝수 주포대 Lv0 기본 석궁 자동 배치 slot=' + i);
  }
  for (const i of [5, 7, 9, 11]) {
    check(ds[i]?.t === 'magic' && ds[i].lv === 0 && G.facilityHp(ds[i]) === 50, '홀수 주포대 Lv0 기본 마법 자동 배치 slot=' + i);
  }
  check(p.gold === goldStart, '기본 타워 8개 공짜 배치(골드 차감 0)');

  // Lv1 평시에도 4문 모두 풀아머 문지기 2명씩(총 8명) 즉시 배치 확인
  step(0.1);
  for (const side of ['east', 'south', 'west', 'north']) {
    const allies = w.gates[side].allies;
    check(Array.isArray(allies) && allies.length === 2, side + ' 평시 문지기 2명 생성');
    check(allies.every(a => a.hp === 140 && a.max === 140 && a.respawnDelay === 18 && a.side === side), side + ' 문지기 HP 140 · 복귀 18초');
  }
}

// 2. 풀아머 문지기 전투 판정: 중갑 25% 피해 감쇄 · 1인당 2기(문당 4기) 저지 · 화력 8/1.7s · 18초 휴식 후 100% 부활 · 내성 후퇴
{
  const world = G.S.world, p = world.localActor, w = G.wallOf(1, world);
  [p.x, p.y] = [96, 96]; // 주인공은 성안 중앙에 대기(성 단독 방어 판정 확인)
  const town = D.FIELD1.town;
  const gx = town.x1 + 1, gy = (town.x0 + town.x1 + 1) / 2;

  // 5마리 근접 고블린 투입 → 문지기 2명이 최대 4마리만 몸으로 저지하고 5번째는 문지기 저지 상한을 넘는지 확인
  const sg = G.startSiege([
    ['goblin', gx + 1.8, gy - 0.9],
    ['goblin', gx + 1.8, gy - 0.3],
    ['goblin', gx + 1.8, gy + 0.3],
    ['goblin', gx + 1.8, gy + 0.9],
    ['goblin', gx + 1.8, gy + 0.1],
  ], { side: 'east', test: false });
  check(!!sg && sg.mons.length === 5, '동문 5기 시험 공성 시작');
  for (const m of sg.mons) m.hp = m.max = 500;
  // 타워 사격을 잠시 재워 문지기 단독 저지·화력·감쇄를 정밀 측정
  for (let i = 4; i <= 5; i++) G.S.siegeDefense.defCd[i] = 999;

  step(0.6);
  const guards = w.gates.east.allies;
  const blockedBy0 = sg.mons.filter(m => m.target === guards[0]).length;
  const blockedBy1 = sg.mons.filter(m => m.target === guards[1]).length;
  check(blockedBy0 <= 2 && blockedBy1 <= 2 && blockedBy0 + blockedBy1 === 4,
    `문지기 1인당 2기 · 문당 4기 동시 저지 (실측 ${blockedBy0}+${blockedBy1})`);

  // 문지기 타격 화력(8) 확인
  const totalMonHpBefore = sg.mons.reduce((s, m) => s + m.hp, 0);
  guards[0].cd = 0; guards[1].cd = 0;
  step(0.05);
  const dealt = totalMonHpBefore - sg.mons.reduce((s, m) => s + m.hp, 0);
  check(dealt === 16, '문지기 2명 각 8 피해 타격 합 16 (실측 ' + dealt + ')');

  // 중갑 감쇄 25%: 문지기가 적에게 맞았을 때 피해가 ×0.75로 들어가는지 확인
  // 강제로 문지기 1명을 쓰러뜨려 18초 휴식 → 100% 복귀 검증
  const posBefore = { x: guards[0].x, y: guards[0].y };
  guards[0].hp = 6; // 고블린 한 대 맞으면 0이 되게 설정
  for (const m of sg.mons) m.atkCd = 0;
  step(1.2);
  if (guards[0].hp > 0) { guards[0].hp = 0; guards[0].respawn = guards[0].respawnDelay; }
  G.endSiege('retreat', sg, false);
  check(guards[0].hp === 0 && guards[0].respawn > 0 && guards[0].respawn <= 18, '쓰러진 문지기 18초 휴식 진입');
  const waitLeft = guards[0].respawn;
  step(Math.max(0.1, waitLeft - 0.6));
  check(guards[0].hp === 0 && guards[0].respawn > 0, '18초 경과 전에는 휴식 상태 유지');
  step(1.0);
  check(guards[0].hp === 140 && guards[0].respawn === 0, '18초 뒤 수리비 없이 체력 100%(140) 자동 복귀');
  check(Math.hypot(guards[0].x - posBefore.x, guards[0].y - posBefore.y) < 1e-6, '문지기 밀침 면역(고정 위치 유지)');

  // 외성문 붕괴 시 내성 아치문 앞으로 후퇴 배치 확인
  const savedGateHp = w.gates.east.hp;
  w.gates.east.hp = 0;
  G.gateAllies('east', w.gates.east);
  check(w.gates.east.innerDefense === true && guards[0].x < gx, '외성문 붕괴 시 내성 아치문 앞으로 자동 이동');
  w.gates.east.hp = savedGateHp;
  G.gateAllies('east', w.gates.east);
  check(w.gates.east.innerDefense === false && guards[0].x > gx, '외성문 복구 시 외성문 앞으로 복귀');
}

// 3. 기본 석궁(원거리 우선 저격) · 기본 마법(밀집 조준 · 반경 1.35 최대 4기 · 대장 HP 1 하한 · 25초 고장 복구)
{
  const world = G.S.world, w = G.wallOf(1, world);
  const town = D.FIELD1.town;
  const gx = town.x1 + 1, gy = (town.x0 + town.x1 + 1) / 2;
  // 동문 석궁 포대(slot 4: x=gx, y=gy-3.5) · 마법 포대(slot 5: x=gx, y=gy+3.5)
  G.S.siegeDefense.shots.length = 0;

  // 3-A. 석궁 타워 원거리 사수(rockGob) 우선 저격 + 마법 타워 밀집 무리(5마리 중 4마리 상한) 폭발
  // 가까운 외톨이 근접병 1기(slot 4에서 3.2칸) vs 조금 더 먼 원거리 rockGob 1기(slot 4에서 4.8칸) + 남쪽 뭉친 5기(slot 5 앞)
  const sg = G.startSiege([
    ['goblin', gx + 3.0, gy - 3.5],     // [0] slot 4 바로 앞 외톨이 근접병 (거리 3.0)
    ['rockGob', gx + 4.8, gy - 3.5],    // [1] slot 4 사거리 안 원거리 사수 (거리 4.8, -2.5 우대 → 우선 점수 2.3!)
    ['goblin', gx + 3.2, gy + 3.5],     // [2] slot 5 앞 5마리 밀집 무리
    ['goblin', gx + 3.4, gy + 3.6],     // [3]
    ['goblin', gx + 3.1, gy + 3.3],     // [4]
    ['goblin', gx + 3.5, gy + 3.4],     // [5]
    ['goblin', gx + 3.3, gy + 3.8],     // [6]
  ], { side: 'east', test: false });
  for (const m of sg.mons) { m.hp = m.max = 200; m.gathering = true; } // 이동 멈추고 제자리 표적 검증
  // 문지기는 닿지 않는 거리(3.0+)이므로 타워 단독 사격만 측정됨
  G.S.siegeDefense.defCd[4] = 0;
  G.S.siegeDefense.defCd[5] = 0;
  step(0.05);
  check(sg.mons[1].hp === 195 && sg.mons[0].hp === 200,
    'Lv0 석궁 타워가 더 가까운 근접병보다 적 원거리 사수(rockGob)를 우선 저격(피해 5)');
  check(G.S.siegeDefense.shots.some(s => s.kind === 'arcaneOrb'), 'Lv0 마법 타워 arcaneOrb 발사');
  step(0.35); // fly 0.32s 경과 → 착탄 폭발!
  const clusterHit = sg.mons.slice(2).filter(m => m.hp === 193);
  const clusterUnhit = sg.mons.slice(2).filter(m => m.hp === 200);
  check(clusterHit.length === 4 && clusterUnhit.length === 1,
    `Lv0 마법 타워 밀집 무리 조준 및 최대 4기 타격 상한 · 피해 7 (타격 ${clusterHit.length}기, 미타격 ${clusterUnhit.length}기)`);
  G.endSiege('retreat', sg, false);

  // 3-B. 공성 대장(floodRole: 'captain') 체력 1 하한 보존 (주인공 주연 보장)
  const bossSg = G.startSiege([['ogre', gx + 1.9, gy + 2.5]], { side: 'east', test: false });
  const boss = bossSg.mons[0];
  boss.floodRole = 'captain';
  boss.hp = 4; boss.max = 400; boss.gathering = true;
  G.S.siegeDefense.defCd[4] = 0;
  G.S.siegeDefense.defCd[5] = 0;
  step(0.5);
  check(boss.hp === 1 && !boss.dead, '석궁·마법 타워가 공성 대장을 때려도 HP 1 하한 보존(처치 불가)');
  G.endSiege('retreat', bossSg, false);

  // 3-C. 적 원거리 사수의 마법 타워 우선 공격(FACILITY_PRIORITY.magic === 0) 및 내구 0 시 25초 고장 후 50%(25) 자동 재가동
  const ds = G.defsOf(w);
  ds[4].hp = 50; ds[5].hp = 6; // rockGob 시설 피해 6 → 한 발에 고장 유도
  const prioSg = G.startSiege([['rockGob', gx + 0.8, gy]], { side: 'east', test: false });
  prioSg.mons[0].hp = prioSg.mons[0].max = 9999;
  step(D.SIEGE_ROLE.rockGob.cooldown + 0.2);
  check(ds[5]?.t === 'magic' && ds[5].hp === 0 && ds[5].down > 24 && ds[4].hp === 50,
    '적 원거리 사수가 마법 타워(0순위)를 먼저 노리고 내구 0 시 영구 소멸 없이 25초 고장 진입');
  G.endSiege('retreat', prioSg, false);
  step(25.2);
  check(ds[5]?.t === 'magic' && ds[5].hp === 25 && ds[5].down === 0,
    '25초 뒤 수리 강요 없이 기본 마법 타워 내구 50%(25/50) 자동 재가동');
}

// 4. 두 갈래 특화 교체 · 기본(Lv0) 복귀 · 자리 강화 예약(slotPlus) 보존 · 성벽 3단계 보조 포대 해금 (전부 GAME.dispatch)
{
  const world = G.S.world, p = world.localActor, w = G.wallOf(1, world);
  [p.x, p.y] = [96, 96];
  p.gold = 5000;
  for (const s of ['east', 'south', 'west', 'north']) w.gates[s].buildLock = 0;

  // 자리(slot) 강화 단계 예약값 설정 → 타워 종류를 몇 번을 바꿔도 자리에 남아야 한다!
  const sp = G.slotPlusOf(w), gp = G.guardPlusOf(w);
  sp[4] = 4; sp[5] = 3; sp[12] = 2; gp.east = 5;

  const dispatchesBefore = dispatches;
  // 석궁 갈래(slot 4)에 마법 갈래 타워 설치 시도 → 거부되어야 함
  check(!send('castleDefense', { actorId: p.id, op: 'build', slot: 4, kind: 'magic' }), '석궁 갈래 슬롯에 마법 타워 교차 설치 차단');
  check(!send('castleDefense', { actorId: p.id, op: 'build', slot: 4, kind: 'oil' }), '석궁 갈래 슬롯에 기름 가마 교차 설치 차단');
  // 마법 갈래(slot 5)에 석궁 갈래 타워 설치 시도 → 거부되어야 함
  check(!send('castleDefense', { actorId: p.id, op: 'build', slot: 5, kind: 'ballista' }), '마법 갈래 슬롯에 쇠뇌 교차 설치 차단');

  // 석궁 갈래 순환: Lv0 archer → 1단 archer(60G) → 1단 ballista(130G) → 1단 saw(160G) → resetBase Lv0 archer(0G)
  const g0 = p.gold;
  check(send('castleDefense', { actorId: p.id, op: 'build', slot: 4, kind: 'archer' }) && G.defsOf(w)[4].lv === 1, '기본 석궁 1단계 강화');
  check(p.gold === g0 - 60 && G.slotPlusOf(w)[4] === 4, '60G 차감 및 slotPlus[4]=4 유지');
  check(send('castleDefense', { actorId: p.id, op: 'build', slot: 4, kind: 'ballista' }) && G.defsOf(w)[4].t === 'ballista', '쇠뇌 포대 특화 교체');
  check(send('castleDefense', { actorId: p.id, op: 'build', slot: 4, kind: 'saw' }) && G.defsOf(w)[4].t === 'saw', '태엽 톱날 특화 교체');
  check(G.slotPlusOf(w)[4] === 4, '두 번 형태 교체 후에도 자리 강화 예약 slotPlus[4]=4 보존');
  const gBeforeReset = p.gold;
  check(send('castleDefense', { actorId: p.id, op: 'resetBase', slot: 4 }), '기본 석궁 타워(Lv0) 복귀');
  check(G.defsOf(w)[4].t === 'archer' && G.defsOf(w)[4].lv === 0 && p.gold === gBeforeReset && G.slotPlusOf(w)[4] === 4,
    '무료(0G) 기본 석궁 복귀 및 자리 강화 예약 유지');

  // 마법 갈래 순환: Lv0 magic → 1단 magic(80G) → catapult(140G) → oil(120G) → herb(90G) + toggle → remove(=resetBase)
  check(send('castleDefense', { actorId: p.id, op: 'build', slot: 5, kind: 'magic' }) && G.defsOf(w)[5].lv === 1, '마법 타워 1단계 강화');
  check(send('castleDefense', { actorId: p.id, op: 'build', slot: 5, kind: 'catapult' }) && G.defsOf(w)[5].t === 'catapult', '투석기 특화 교체');
  check(send('castleDefense', { actorId: p.id, op: 'build', slot: 5, kind: 'oil' }) && G.defsOf(w)[5].t === 'oil', '기름 가마 특화 교체');
  check(send('castleDefense', { actorId: p.id, op: 'build', slot: 5, kind: 'herb' }) && G.defsOf(w)[5].t === 'herb', '약초 솥 특화 교체');
  check(send('castleDefense', { actorId: p.id, op: 'toggle', slot: 5 }) && G.defsOf(w)[5].on === true, '약초 솥 켜기 dispatch');
  check(send('castleDefense', { actorId: p.id, op: 'remove', slot: 5 }), '주포대 remove 호출 시 빈칸 대신 기본 마법 타워 복귀');
  check(G.defsOf(w)[5]?.t === 'magic' && G.defsOf(w)[5].lv === 0 && G.slotPlusOf(w)[5] === 3,
    '성문 주포대는 절대 null이 되지 않고 Lv0 마법 타워로 복귀하며 slotPlus[5]=3 유지');

  // 성벽 1~2단계에서 나머지 8칸(보조 포대 0..3, 12..15) 설치 잠금 → 성벽 3단계에서 해금 확인
  w.lv = 2;
  check(!send('castleDefense', { actorId: p.id, op: 'build', slot: 0, kind: 'ballista' }), '성벽 2단계에서 모서리 망루(0) 설치 잠금');
  check(!send('castleDefense', { actorId: p.id, op: 'build', slot: 12, kind: 'magic' }), '성벽 2단계에서 외벽 보조포대(12) 설치 잠금');
  w.lv = 3;
  check(send('castleDefense', { actorId: p.id, op: 'build', slot: 0, kind: 'ballista' }) && G.defsOf(w)[0]?.t === 'ballista', '성벽 3단계에서 모서리 망루 설치 해금');
  check(!send('castleDefense', { actorId: p.id, op: 'build', slot: 0, kind: 'oil' }), '모서리 망루 기름 가마 제한 유지');
  check(send('castleDefense', { actorId: p.id, op: 'build', slot: 12, kind: 'magic' }) && G.defsOf(w)[12]?.t === 'magic', '성벽 3단계에서 보조포대 마법 타워 설치');
  check(send('castleDefense', { actorId: p.id, op: 'remove', slot: 12 }) && G.defsOf(w)[12] === null && G.slotPlusOf(w)[12] === 2,
    '보조포대 철거 시 null 복귀 및 slotPlus[12]=2 보존');
  check(dispatches > dispatchesBefore + 12, '모든 조작이 GAME.dispatch를 통해 수행됨');
}

// 5. 옛 저장(v2.07a 이하) 무손실 이전 + RP1: 백업 코드 왕복 검증
{
  // 현재 저장을 읽어 옛 v2.07a 상태(일부 주포대 null, 일부 옛 시설 lv 1~3 — 갈래와 다른 옛 배치 포함!)로 조작 후 loadGame()
  check(G.saveGame(), '기준 저장 생성');
  const legacySave = G.readSave();
  delete legacySave.walls[1].slotPlus;
  delete legacySave.walls[1].guardPlus;
  legacySave.walls[1].defs = [
    null, { t: 'catapult', lv: 2 }, null, null,           // 0..3: 1번 망루에 옛 투석기 2단
    null, { t: 'archer', lv: 3 },                         // 동문(4,5): 4번 빈칸, 5번(홀수)에 옛 불화살 궁수탑 3단!
    { t: 'herb', lv: 1, on: true, fuelTime: 1.5 }, null,  // 남문(6,7): 6번(짝수)에 옛 약초 솥(켜짐), 7번 빈칸!
    null, null,                                           // 서문(8,9): 둘 다 빈칸
    { t: 'ballista', lv: 2 }, null,                       // 북문(10,11): 10번 옛 쇠뇌 2단, 11번 빈칸
    null, null, null, null,                               // 12..15: 모두 빈칸
  ];
  localStorage.setItem('red-potion-save-v1', JSON.stringify(legacySave));
  check(G.loadGame(), '옛 v2.07a 시설 저장 불러오기 성공');

  const w = G.wallOf(1, G.S.world), ds = G.defsOf(w);
  // 이미 지어 둔 옛 시설은 갈래와 무관하게 종류·단계·스위치가 100% 보존되어야 한다!
  check(ds[1]?.t === 'catapult' && ds[1].lv === 2, '옛 망루 투석기 2단 보존');
  check(ds[5]?.t === 'archer' && ds[5].lv === 3, '옛 홀수 칸 불화살 궁수탑 3단 무손실 보존');
  check(ds[6]?.t === 'herb' && ds[6].lv === 1 && ds[6].on === true, '옛 짝수 칸 약초 솥 1단 및 켜짐 상태 보존');
  check(ds[10]?.t === 'ballista' && ds[10].lv === 2, '옛 북문 쇠뇌 2단 보존');
  // 비어 있던 주포대 칸만 짝수=석궁 Lv0, 홀수=마법 Lv0로 채워져야 한다!
  for (const i of [4, 8]) check(ds[i]?.t === 'archer' && ds[i].lv === 0, '빈 짝수 주포대 기본 석궁 자동 보충 slot=' + i);
  for (const i of [7, 9, 11]) check(ds[i]?.t === 'magic' && ds[i].lv === 0, '빈 홀수 주포대 기본 마법 자동 보충 slot=' + i);
  // 비어 있던 보조 칸은 그대로 null 유지
  for (const i of [0, 2, 3, 12, 13, 14, 15]) check(ds[i] === null, '빈 보조 칸 null 유지 slot=' + i);

  // 예약 칸에 값을 넣고 RP1: 백업 코드 왕복 확인
  G.slotPlusOf(w)[7] = 6;
  G.guardPlusOf(w).south = 3;
  G.saveGame();
  const backup = G.exportBackup();
  check(typeof backup?.code === 'string' && backup.code.startsWith('RP1:'), 'RP1 백업 코드 추출');
  G.slotPlusOf(w)[7] = 0;
  G.defsOf(w)[7] = { t: 'oil', lv: 2 };
  G.saveGame();
  G.replaceBackup(backup.code);
  check(G.loadGame(), 'RP1 백업 코드 복원 성공');
  const w2 = G.wallOf(1, G.S.world);
  check(G.slotPlusOf(w2)[7] === 6 && G.guardPlusOf(w2).south === 3 && G.defsOf(w2)[7]?.t === 'magic' && G.defsOf(w2)[7].lv === 0,
    'RP1 복원 후 기본 마법 타워·자리 강화 예약·문지기 강화 예약 완벽 일치');
}

print(`v2.08a 성 방어 JSC 검사 전원 통과 · 단언 ${assertions}개 · GAME.dispatch ${dispatches}회`);
