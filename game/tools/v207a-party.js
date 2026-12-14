// jsc tools/v207a-party.js -- .
// v2.07a 모험가 모집·편성과 들판 4인 파티 JSC 전수 검사
// 후보 4명 생성·새로고침·고용·해고·정원 상한, 주민+모험가 혼성 4슬롯, 성향·차림 색, 0명 난수 불변,
// 3직업×3무기 들판 실제 교전·처치 귀속·6초 재기·성안 즉시 회복, 저장/불러오기/RP1:/옛 저장 호환
const root = arguments[0] || '.';
load(root + '/tools/headless-engine.js');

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

// 0. 버전 문자열 · DATA.ADVENTURER 기본 표 검증 · #field-skills 불변 확인
{
  const indexHtml = readFile(root + '/index.html');
  check(indexHtml.includes('<title>붉은 물약 v2.16</title>') && indexHtml.includes('<h1>붉은 물약 v2.16</h1>'), 'index.html 버전 v2.07a');
  const fsBlock = /<div id="field-skills"[\s\S]*?<\/div>/.exec(indexHtml)?.[0] || '';
  check((fsBlock.match(/<button/g) || []).length === 5, '#field-skills 자식 단추 5개 불변');
  const A = D.ADVENTURER;
  check(!!A, 'DATA.ADVENTURER 존재');
  check(A.hireCost(1) === 150 && A.hireCost(5) === 270 && A.refreshCost === 50 && A.freeRefreshes === 1, '고용비·새로고침 비용 표');
  check(A.rosterCap === 8 && A.candidates === 4 && A.partyCap === 4, '정원 표(8/4/4)');
  check(A.slotColors.join(',') === '#7CC8FF,#72EFDD,#C77DFF,#FFE066' && A.restColor === '#6F8796', '슬롯 고리 4색 및 휴식 색');
  check(A.hp.knight === 1.25 && A.hp.crossbow === 0.95 && A.hp.wizard === 0.85 && A.dmg === 0.35 && A.restSec === 6, '체력·화력·재기 수치');
  check(A.natureOrder.join(',') === 'bold,focus,guard', '성향 3종 순서');
  for (const cls of ['knight', 'crossbow', 'wizard']) {
    check(Array.isArray(A.weapons[cls]) && A.weapons[cls].length === 3, cls + ' 무기 3종 정의');
  }
}

// 1. 동료 0명(및 모험가 고용 후 두고 가기)일 때 world.rng 추가 소비 0회 및 전투 결과 100% 불변
{
  function runZeroPartyDeterminism(hireThenDisable) {
    clearStore();
    localStorage.setItem('redpotion.fieldHorde', '1');
    localStorage.setItem('rp_guide_skip', '1');
    engineStart('knight', 'male', { seed: 2071, defaultField: true });
    send('firstField');
    send('fieldStageNext');
    const w = G.S.world, p = w.localActor;
    for (const k in D.NESTS) G.nestSt(k).peace = 3600;
    check(G.advCandidatesOf(p).length === 0 && G.adventurersOf(p).length === 0, '시작 시 후보·명단 자동 생성 없음(난수 0소비)');

    if (hireThenDisable) {
      // 별도 시드 소비 없이 devAdventurers(난수 0소비 프리셋)로 모험가 4명을 채운 뒤 두고 가기로 전환
      const door = G.wellDoor();
      const ox = p.x, oy = p.y;
      p.x = door.x; p.y = door.y;
      let preRng = 0;
      const baseRng = w.rng.bind(w);
      w.rng = () => { preRng++; return baseRng(); };
      check(send('fieldParty', { op: 'devAdventurers', actorId: p.id }), '모험가 4인 시험 편성');
      check(w.fieldHorde.party.length === 4 && preRng === 0, '모험가 4인 스폰 시 난수 0소비');
      check(send('fieldParty', { op: 'toggle', actorId: p.id }), '두고 가기 전환');
      check(p.fieldParty.enabled === false && w.fieldHorde.party.length === 0, '두고 가기 후 활성 동료 0명');
      w.rng = baseRng;
      p.x = ox; p.y = oy;
    }

    let rngCalls = 0;
    const origRng = w.rng.bind(w);
    w.rng = () => { rngCalls++; return origRng(); };
    send('fieldCamp');
    for (let i = 0; i < 400; i++) {   // v2.16 분지 512칸: 첫 전초 구성이 바뀌어 처치까지 20초
      if (i % 10 === 0) send('attack');
      if (p.hp < p.maxhp * 0.6 && p.inv.red > 0) G.drink('red');
      G.update(0.05);
    }
    check(G.advCandidatesOf(p).length === 0, '전투 중 후보 자동 생성 없음');
    const mobs = w.monsters.filter(m => !m.dead).slice(0, 20).map(m => [m.id, m.x.toFixed(4), m.y.toFixed(4), m.hp]);
    return {
      rngCalls,
      hero: [p.x.toFixed(4), p.y.toFixed(4), p.hp, p.xp, p.gold, p.kills],
      mobs,
    };
  }
  const baseRun = runZeroPartyDeterminism(false);
  const disabledRun = runZeroPartyDeterminism(true);
  check(baseRun.rngCalls > 0 && baseRun.rngCalls === disabledRun.rngCalls, '동료 0명 난수 호출 횟수 완전 일치 ' + [baseRun.rngCalls, disabledRun.rngCalls]);
  check(JSON.stringify(baseRun) === JSON.stringify(disabledRun), '동료 0명 전투 스냅샷 완전 일치');
}

// 2. 후보 4명 생성 · 새로고침(첫 1회 무료, 이후 50G) · 고용 · 즉시 보충 · 정원 8명 상한 · 해고 · 성 밖 차단
{
  clearStore();
  localStorage.setItem('redpotion.fieldHorde', '1');
  engineStart('knight', 'male', { race: 'human', selection: true, skipPrologue: true, seed: 2072 });
  const w = G.S.world, p = w.localActor;
  p.lv = 5; G.dev.refreshStats(p); p.hp = p.maxhp;
  p.gold = 3000;

  // 성 밖(들판)에서는 모든 파티 모집·편성 조작 거부
  p.x = D.FIELD1.town.x1 + 8; p.y = D.FIELD1.center + 0.5;
  check(!G.canManageFieldParty(p, w), '성 밖 파티 관리 불가');
  check(!send('partyRecruitRefresh', { init: true, actorId: p.id }), '성 밖 후보 열람 차단');
  check(!send('partyHire', { index: 0, actorId: p.id }), '성 밖 고용 차단');

  // 성안 이동 후 첫 후보 열람 (무료 새로고침 횟수 차감 없이 후보 4명 생성)
  { const d = G.wellDoor(); p.x = d.x; p.y = d.y; }
  check(G.canManageFieldParty(p, w), '성안 파티 관리 가능');
  const g0 = p.gold;
  check(send('partyRecruitRefresh', { init: true, actorId: p.id }), '첫 후보 4명 초기화');
  const cands0 = G.advCandidatesOf(p).map(c => c.id);
  check(cands0.length === 4 && p.gold === g0 && G.advRefreshCost(p) === 0, '초기 후보 4명 생성 + 무료 새로고침 보존');
  const clsSet0 = new Set(G.advCandidatesOf(p).map(c => c.cls));
  check(clsSet0.has('knight') && clsSet0.has('crossbow') && clsSet0.has('wizard'), '초기 후보 4명에 3직업 모두 포함');
  for (const c of G.advCandidatesOf(p)) {
    check(c.look.cloth >= 1 && c.look.cloth <= 6 && c.look.metal >= 0 && c.look.metal <= 4, '모험가 기본 옷 색 1~6, 쇠 색 0~4');
    check(c.helmVariant === 0, 'helmVariant 예약 칸 0');
  }
  // init 재호출 시 후보 유지 및 난수 추가 소비 0회
  let extraRng = 0;
  const origRng = w.rng.bind(w);
  w.rng = () => { extraRng++; return origRng(); };
  check(send('partyRecruitRefresh', { init: true, actorId: p.id }) && extraRng === 0, '이미 후보가 있으면 init 난수 소비 0회');
  w.rng = origRng;

  // 첫 수동 새로고침: 무료(0G)
  check(send('partyRecruitRefresh', { actorId: p.id }), '첫 수동 새로고침(무료)');
  const cands1 = G.advCandidatesOf(p).map(c => c.id);
  check(p.gold === g0 && cands1.length === 4 && cands1.every(id => !cands0.includes(id)), '첫 새로고침 0G 및 전원 교체');
  check(G.advRefreshCost(p) === 50, '두 번째 새로고침부터 50G');

  // 두 번째 수동 새로고침: 50G 차감
  check(send('partyRecruitRefresh', { actorId: p.id }), '두 번째 새로고침(50G)');
  check(p.gold === g0 - 50, '50G 정확히 차감');

  // 골드 부족 시 새로고침 차단
  const savedGold = p.gold;
  p.gold = 49;
  check(!send('partyRecruitRefresh', { actorId: p.id }) && p.gold === 49, '골드 49G 시 50G 새로고침 거부');
  p.gold = savedGold;

  // 고용: Lv5 기준 120 + 5*30 = 270G, 고용 즉시 빈 후보 자리 새 얼굴로 보충 + 파티 4자리까지 자동 편성
  check(G.advHireCost(p) === 270, 'Lv5 고용비 270G');
  for (let n = 1; n <= 8; n++) {
    const pick = G.advCandidatesOf(p)[0];
    const beforeGold = p.gold;
    check(send('partyHire', { actorId: p.id, candidateId: pick.id }), n + '번째 모험가 고용');
    check(p.gold === beforeGold - 270, n + '번째 고용비 270G 차감');
    check(G.adventurersOf(p).length === n && G.advCandidatesOf(p).length === 4, '보유 명단 증가 및 후보 4명 즉시 유지');
    check(!G.advCandidatesOf(p).some(c => c.id === pick.id), '고용된 후보 자리에 새 후보 보충');
    check(G.fieldPartyOf(p).slots.length === Math.min(4, n), '4자리까지 자동 파티 편성');
  }
  check(w.fieldHorde.party.length === 4, '들판 활성 파티 4명 스폰');

  // 정원 8명 가득 찼을 때 9번째 고용 거부
  const goldAtCap = p.gold;
  check(!send('partyHire', { actorId: p.id, candidateId: G.advCandidatesOf(p)[0].id }) && p.gold === goldAtCap, '정원 8명 상한 초과 고용 차단');

  // 파티에 편성된 1번 모험가 해고 → 명단 7명 & 파티 슬롯에서도 즉시 제거(3명)
  const firstAdv = G.adventurersOf(p)[0];
  check(G.fieldPartyOf(p).slots.some(s => s.id === firstAdv.id), '해고 대상이 현재 파티에 있음');
  check(send('partyDismiss', { actorId: p.id, advId: firstAdv.id }), '모험가 해고 성공');
  check(G.adventurersOf(p).length === 7 && !G.fieldPartyOf(p).slots.some(s => s.id === firstAdv.id), '명단 및 파티 슬롯에서 동시 제거');
  check(w.fieldHorde.party.length === 3, '들판 활성 파티도 3명으로 즉시 갱신');
}

// 3. 주민 + 모험가 혼성 4슬롯 편성 · 슬롯 교체/비우기 · 성향 순환 · 무료 차림 색 변경 · 레벨 동기화 · 0.55칸 간격
{
  clearStore();
  localStorage.setItem('redpotion.fieldHorde', '1');
  engineStart('crossbow', 'female', { race: 'human', selection: true, skipPrologue: true, seed: 2073 });
  const w = G.S.world, p = w.localActor, h = w.fieldHorde;
  for (const k in D.NESTS) G.nestSt(k).peace = 3600;
  { const d = G.wellDoor(); p.x = d.x; p.y = d.y; }
  p.gold = 2000;

  // 모험가 2명 고용 -> 슬롯 [adv1, adv2]
  send('partyRecruitRefresh', { init: true, actorId: p.id });
  const c0 = G.advCandidatesOf(p)[0].id;
  check(send('partyHire', { actorId: p.id, candidateId: c0 }), '모험가 A 고용');
  const c1 = G.advCandidatesOf(p)[1].id;
  check(send('partyHire', { actorId: p.id, candidateId: c1 }), '모험가 B 고용');
  const [advA, advB] = G.adventurersOf(p);

  // 무료 기본 주민(0=약장수, 3=경비대장)을 3·4번 슬롯에 함께 넣어 [모험가2 + 주민2] 혼성 4인 파티 구성!
  check(send('partySlotSet', { actorId: p.id, kind: 'resident', id: 0 }), '약장수(주민 0) 혼성 편성');
  check(send('partySlotSet', { actorId: p.id, kind: 'resident', id: 3 }), '경비대장(주민 3) 혼성 편성');
  const fp = G.fieldPartyOf(p);
  check(fp.slots.length === 4, '혼성 4슬롯 완성');
  check(fp.members.join(',') === '0,3', 'fp.members에 주민 동료 [0,3] 하위호환 동기화');
  check(h.party.length === 4, '들판 혼성 4유닛 스폰');
  check(h.party[0].advId === advA.id && h.party[1].advId === advB.id && h.party[2].resident === 0 && h.party[3].resident === 3, '슬롯 순서와 스폰 유닛 일치');
  check(h.party.map(u => u.slotColor).join(',') === D.ADVENTURER.slotColors.join(','), '1~4번 슬롯 고유 고리 색 부여');

  // 슬롯 위치 맞바꾸기 (0번 advA ↔ 2번 주민0) 및 슬롯 비우기
  check(send('partySlotSet', { actorId: p.id, kind: 'resident', id: 0, slot: 0 }), '주민0을 0번 자리로 스왑');
  check(fp.slots[0].kind === 'resident' && fp.slots[0].id === 0 && fp.slots[2].kind === 'adventurer' && fp.slots[2].id === advA.id, '슬롯 스왑 반영');
  check(send('partySlotClear', { actorId: p.id, slot: 0 }) && fp.slots.length === 3, '0번 슬롯 비우기');
  check(send('partySlotSet', { actorId: p.id, kind: 'resident', id: 0 }), '주민0 다시 빈 슬롯 투입');
  check(fp.slots.length === 4, '다시 4슬롯');

  // 성향 순환 (bold -> focus -> guard -> bold) 및 무료 차림 색 변경(0G)
  check(send('partyNatureCycle', { actorId: p.id, advId: advA.id, nature: 'bold' }), '성향 bold 지정');
  check(advA.nature === 'bold' && h.party.find(u => u.advId === advA.id).nature === 'bold', '라이브 유닛 bold 반영');
  check(send('partyNatureCycle', { actorId: p.id, advId: advA.id }) && advA.nature === 'focus', '순환 bold->focus');
  check(send('partyNatureCycle', { actorId: p.id, advId: advA.id }) && advA.nature === 'guard', '순환 focus->guard');
  check(send('partyNatureCycle', { actorId: p.id, advId: advA.id }) && advA.nature === 'bold', '순환 guard->bold');

  const goldBeforeLook = p.gold;
  check(!send('partyLookSet', { actorId: p.id, advId: advA.id, cloth: 0, metal: 2 }), '주인공 전용 기본 옷 색(0번) 설정 차단');
  check(send('partyLookSet', { actorId: p.id, advId: advA.id, cloth: 4, metal: 2 }), '차림 색 보라(4)/황금(2) 변경');
  check(p.gold === goldBeforeLook && advA.look.cloth === 4 && advA.look.metal === 2, '차림 색 무료(0G) 즉시 반영');
  check(h.party.find(u => u.advId === advA.id).look.cloth === 4, '라이브 유닛 look 동기화');
  // v2.08a: 모양 바꾸기
  const shape0 = advA.look.shape | 0, shape1 = (shape0 + 1) % 3;
  check(send('partyLookSet', { actorId: p.id, advId: advA.id, shape: shape1 }) && advA.look.shape === shape1 && advA.look.cloth === 4 && advA.look.metal === 2, '모양 변경·색 유지');
  check(h.party.find(u => u.advId === advA.id).look.shape === shape1, '라이브 유닛 모양 동기화');
  check(!send('partyLookSet', { actorId: p.id, advId: advA.id, shape: 3 }) && !send('partyLookSet', { actorId: p.id, advId: advA.id, shape: 1.5 }) && advA.look.shape === shape1, '없는 모양 차단');

  // 주인공 레벨 상승 시 동행 모험가 레벨·최대 체력 자동 추종 확인
  const hpLv1 = h.party.find(u => u.advId === advA.id).maxhp;
  p.lv = 9; G.dev.refreshStats(p); p.hp = p.maxhp;
  G.update(0.05);
  const unitA = h.party.find(u => u.advId === advA.id);
  check(advA.lv === 9 && unitA.lv === 9 && unitA.maxhp > hpLv1 && unitA.maxhp === Math.round(p.maxhp * D.ADVENTURER.hp[advA.cls]),
    '주인공 레벨 상승 시 모험가 레벨·체력 자동 동기화');

  // 들판 평지에서 4명이 한 점에 포개졌을 때 0.55칸 어깨 비켜 서기 작동 확인
  p.x = D.FIELD1.town.x1 + 10; p.y = D.FIELD1.center + 0.5;
  for (const u of h.party) { u.x = p.x - 1.0; u.y = p.y; }
  for (let i = 0; i < 35; i++) G.update(0.05);
  let minPairDist = Infinity;
  for (let i = 0; i < h.party.length; i++) {
    for (let j = i + 1; j < h.party.length; j++) {
      minPairDist = Math.min(minPairDist, Math.hypot(h.party[i].x - h.party[j].x, h.party[i].y - h.party[j].y));
    }
  }
  check(minPairDist >= 0.48, '동료 간 최소 간격(0.55칸 소프트 분리) 유지 min=' + minPairDist.toFixed(3));
}

// 4. 3직업 × 3무기(총 9종) 들판 실제 교전 · 고유 효과 · 처치 귀속 · 방패 피해 감쇄 · 6초 재기 · 성안 즉시 회복
{
  for (const cls of ['knight', 'crossbow', 'wizard']) {
    for (const fw of [0, 1, 2]) {
      clearStore();
      localStorage.setItem('redpotion.fieldHorde', '1');
      engineStart('knight', 'male', { race: 'human', selection: true, skipPrologue: true, seed: 2100 + fw + cls.length * 10 });
      const w = G.S.world, p = w.localActor, h = w.fieldHorde;
      for (const k in D.NESTS) G.nestSt(k).peace = 3600;
      p.lv = 8; G.dev.refreshStats(p); p.hp = p.maxhp;
      // 주인공은 공격하지 않게 고정해 모험가 단독 교전·처치 귀속 검증
      p.twoOptions.enabled = false; p.chain = false;

      const wSpec = D.ADVENTURER.weapons[cls][fw];
      p.adventurers = [{
        id: 'adv:local:1', ownerId: p.id, name: '시험', cls, fieldWeapon: fw, weaponKind: wSpec.kind,
        gender: fw % 2 === 0 ? 'female' : 'male', look: { cloth: (fw + 2), metal: fw }, helmVariant: 0,
        lv: p.lv, gearTier: 0, nature: ['bold', 'focus', 'guard'][fw],
      }];
      p.advSeq = 1;
      p.fieldParty = { enabled: true, order: 'follow', slots: [{ kind: 'adventurer', id: 'adv:local:1' }], members: [] };
      HordeTrial.party(p, w, 0, { allyOpen: () => true, safe: () => false, inTown: () => false });
      const ally = h.party[0];
      check(!!ally && ally.cls === cls && ally.fieldWeapon === fw && ally.weaponKind === wSpec.kind, `${cls}/${fw} 모험가 스폰`);

      // 거점 적 무리(성 밖 village 거점) 소환 후 일렬/밀집 배치해 9종 무기 모두 다중 타격·처치 귀속 검증
      const camp = h.camps.find(c => c.tier === 'village' && c.fallUntil == null) || h.camps[h.camps.length - 1];
      send('stronghold', { op: 'visit', id: camp.id, actorId: p.id });
      if (G.inTown(p.x, p.y)) { p.x = D.FIELD1.town.x1 + 14; p.y = D.FIELD1.center + 0.5; }
      p.aimX = 1; p.aimY = 0; p.target = null;
      h.refreshGroups(true);
      const foes = camp.groups.flatMap(g => { g.state = 'chase'; return g.members; }).filter(m => !m.dead).slice(0, 5);
      check(foes.length >= 3 && !G.inTown(p.x, p.y), `${cls}/${fw} 성 밖 시험 적 3마리 이상 존재`);
      ally.x = p.x + 0.35; ally.y = p.y; ally.atkCd = 0;
      foes.forEach((m, idx) => {
        m.x = p.x + 0.75 + idx * 0.22;
        m.y = p.y + (idx % 2 ? 0.12 : -0.12);
        m.hp = 9; m.max = 9; m.stunUntil = 9999;
        HordeTrial.index(h, m);
      });
      if (ally.nature === 'focus') p.target = foes[0];

      const kills0 = p.kills, xp0 = p.xp;
      let damagedCount = 0;
      for (let step = 0; step < 120; step++) {
        p.atkCd = 99; p.target = ally.nature === 'focus' ? foes.find(m => !m.dead) || null : null; p.hp = p.maxhp;
        G.update(0.05);
        damagedCount = Math.max(damagedCount, foes.filter(m => m.dead || m.hp < 9).length);
        if (foes.some(m => m.dead) && damagedCount >= 2) break;
      }
      check(foes.some(m => m.dead) && p.kills > kills0 && p.xp > xp0, `${cls}/${wSpec.kind} 모험가 적 처치 및 주인공 경험치·처치수 귀속`);
      check(damagedCount >= 2, `${cls}/${wSpec.kind} 다중 타격/연사/연쇄 작동 확인 damaged=${damagedCount}`);
      check(camp.contributors.includes(p.id), `${cls}/${wSpec.kind} 거점 기여도 주인공 귀속`);
      check(!!ally.advFx, `${cls}/${wSpec.kind} 축소 전투 이펙트 기록`);
    }
  }

  // 방패 착용 무기(기사 검·방패 -25%, 석궁 손석궁 -15%, 법사 벼락봉 -15%) 피해 감쇄 + 6초 재기 + 성안 즉시 회복 검증
  clearStore();
  localStorage.setItem('redpotion.fieldHorde', '1');
  engineStart('knight', 'male', { race: 'human', selection: true, skipPrologue: true, seed: 2077 });
  const w = G.S.world, p = w.localActor, h = w.fieldHorde;
  for (const k in D.NESTS) G.nestSt(k).peace = 3600;
  p.adventurers = [
    { id: 'adv:local:1', ownerId: p.id, name: '양손', cls: 'knight', fieldWeapon: 0, weaponKind: 'greatsword', gender: 'male', look: { cloth: 1, metal: 0 }, helmVariant: 0, lv: 5, gearTier: 0, nature: 'bold' },
    { id: 'adv:local:2', ownerId: p.id, name: '검방', cls: 'knight', fieldWeapon: 2, weaponKind: 'sword', gender: 'female', look: { cloth: 3, metal: 2 }, helmVariant: 0, lv: 5, gearTier: 0, nature: 'guard' },
  ];
  p.advSeq = 2;
  p.fieldParty = { enabled: true, order: 'follow', slots: [{ kind: 'adventurer', id: 'adv:local:1' }, { kind: 'adventurer', id: 'adv:local:2' }], members: [] };
  p.x = D.FIELD1.town.x1 + 9; p.y = D.FIELD1.center + 0.5;
  HordeTrial.party(p, w, 0, { allyOpen: () => true, safe: () => false, inTown: () => false });
  const [uGreat, uSword] = h.party;
  check(uGreat.takenMul === 1 && uSword.takenMul === 0.75, '양손검(1.0) vs 한손검·방패(0.75) 피해 배율');
  w.fieldHorde.hurt(uGreat, w, null, 40);
  w.fieldHorde.hurt(uSword, w, null, 40);
  check(Math.abs((uGreat.maxhp - uGreat.hp) - 40) < 1e-4 && Math.abs((uSword.maxhp - uSword.hp) - 30) < 1e-4, '검·방패 받는 피해 -25% 정확 반영');

  // 치명상 시 사라지지 않고 6초(restSec=6) 휴식 후 100% 부활
  w.fieldHorde.hurt(uGreat, w, null, 9999);
  const restLeft = uGreat.restUntil - w.t;
  check(uGreat.hp === 1 && restLeft > 5.8 && restLeft <= 6.05, '모험가 쓰러짐 시 6초 재기 대기 설정 left=' + restLeft.toFixed(2));
  p.twoOptions.enabled = false; p.chain = false;
  for (let i = 0; i < 130 && uGreat.restUntil > 0; i++) { p.atkCd = 99; G.update(0.05); }
  check(uGreat.restUntil === 0 && uGreat.hp === uGreat.maxhp, '6초 경과 후 만피(100%)로 자연 재기');

  // 다시 쓰러뜨린 뒤 성안 진입 시 즉시 전원 회복
  w.fieldHorde.hurt(uSword, w, null, 9999);
  uGreat.hp = 5;
  check(uSword.restUntil > w.t && uGreat.hp === 5, '성안 복귀 전 부상·휴식 상태');
  const gate = D.FIELD1.town;
  p.twoOptions.enabled = true;
  p.x = gate.x1 + 2.2; p.y = D.FIELD1.center + 0.5;
  for (const u of h.party) { u.x = p.x + 0.6; u.y = p.y; }
  send('twoPoint', { x: gate.x1 - 3.5, y: D.FIELD1.center + 0.5 });
  for (let i = 0; i < 95; i++) G.update(0.05);
  check(G.inTown(p.x, p.y) && h.party.every(u => G.inTown(u.x, u.y) && u.hp === u.maxhp && !u.restUntil), '성안 진입 시 모험가 동반 진입 및 즉시 전원 회복');
}

// 5. 저장 · 불러오기 · RP1: 백업 코드 · v2.04a~v2.06b 옛 저장(slots 없는 members 배열) 100% 호환
{
  clearStore();
  localStorage.setItem('redpotion.fieldHorde', '1');
  engineStart('wizard', 'female', { race: 'human', selection: true, skipPrologue: true, seed: 2078 });
  let w = G.S.world, p = w.localActor;
  { const d = G.wellDoor(); p.x = d.x; p.y = d.y; }
  p.gold = 2500;
  send('partyRecruitRefresh', { init: true, actorId: p.id });
  send('partyRecruitRefresh', { actorId: p.id }); // 무료 1회 사용(advRefreshCount=1)
  send('partyHire', { actorId: p.id, index: 0 });
  send('partyHire', { actorId: p.id, index: 1 });
  const [a0, a1] = G.adventurersOf(p);
  send('partyNatureCycle', { actorId: p.id, advId: a0.id, nature: 'guard' });
  send('partyLookSet', { actorId: p.id, advId: a0.id, cloth: 6, metal: 4 });
  send('partySlotSet', { actorId: p.id, kind: 'resident', id: 3 });

  // 성 밖으로 나가 1명은 부상, 1명은 쓰러진(남은 4.2초) 상태에서 저장 → 불러오기 → RP1 백업 복원
  p.x = D.FIELD1.town.x1 + 9; p.y = D.FIELD1.center + 0.5;
  G.update(0.05);
  const u0 = w.fieldHorde.party.find(u => u.advId === a0.id);
  const u1 = w.fieldHorde.party.find(u => u.advId === a1.id);
  u0.hp = 17;
  u1.hp = 1; u1.restUntil = w.t + 4.2;

  const snapCands = G.advCandidatesOf(p).map(c => c.id).join(',');
  check(G.saveGame(), 'v2.07a 저장 성공');
  const backup = G.exportBackup();
  check(typeof backup.code === 'string' && backup.code.startsWith('RP1:'), 'RP1 백업 코드 생성');

  // 일반 불러오기
  check(G.loadGame(), 'v2.07a 불러오기 성공');
  w = G.S.world; p = w.localActor;
  check(G.adventurersOf(p).length === 2 && G.advCandidatesOf(p).map(c => c.id).join(',') === snapCands, '명단 및 대기 후보 4명 무손실 복원');
  check(G.advRefreshCost(p) === 50, '무료 새로고침 사용 이력 복원');
  check(G.fieldPartyOf(p).slots.length === 3 && G.fieldPartyOf(p).members.join(',') === '3', '혼성 슬롯 및 주민 members 복원');
  const lu0 = w.fieldHorde.party.find(u => u.advId === a0.id);
  const lu1 = w.fieldHorde.party.find(u => u.advId === a1.id);
  check(lu0.hp === 17 && lu0.look.cloth === 6 && lu0.look.metal === 4 && lu0.nature === 'guard', '모험가 체력·차림·성향 복원');
  check(lu1.hp === 1 && lu1.restUntil - w.t > 3.8 && lu1.restUntil - w.t <= 4.3, '모험가 남은 재기 대기 시간 복원');

  // 다른 데이터로 덮어쓴 뒤 RP1: 백업 코드로 복원
  p.adventurers = []; p.fieldParty = { enabled: false, slots: [], members: [] };
  G.saveGame();
  G.replaceBackup(backup.code);
  check(G.loadGame(), 'RP1 백업 코드 덮어쓰기 및 복원');
  w = G.S.world; p = w.localActor;
  check(G.adventurersOf(p).length === 2 && G.fieldPartyOf(p).slots.length === 3 && w.fieldHorde.party.length === 3, 'RP1 백업에서 파티 완전 복원');

  // 옛 v2.04a~v2.06b 저장(slots·adventurers 필드 없음, members:[0,3]만 존재) 호환 검증
  const saveKey = [...localStorage.data.keys()].find(k => (localStorage.getItem(k) || '').includes('"fieldParty"'));
  check(!!saveKey, '저장 키 확인');
  const rawLegacy = G.readSave();
  delete rawLegacy.adventurers;
  delete rawLegacy.advCandidates;
  delete rawLegacy.advSeq;
  delete rawLegacy.advRefreshCount;
  rawLegacy.fieldParty = {
    enabled: true,
    members: [0, 3],
    units: [{ resident: 0, x: p.x - 0.5, y: p.y, hp: 25, restLeft: 0, atkCd: 0.2, healCd: 1.5, rainLeft: 4, iceLeft: 5, meteorLeft: 6 }],
  };
  localStorage.setItem(saveKey, JSON.stringify(rawLegacy));
  check(G.loadGame(), 'v2.04a~v2.06b 옛 저장 불러오기 성공');
  w = G.S.world; p = w.localActor;
  const lfp = G.fieldPartyOf(p);
  check(lfp.slots.length === 2 && lfp.slots[0].kind === 'resident' && lfp.slots[0].id === 0 && lfp.slots[1].id === 3, '옛 members:[0,3] -> slots 자동 변환');
  check(lfp.members.join(',') === '0,3' && w.fieldHorde.party.length === 2 && w.fieldHorde.party[0].hp === 25, '옛 주민 동료 체력·유닛 완벽 호환');
}

print(`v2.07a 모험가 파티 JSC 검사 전원 통과 · 단언 ${assertions}개 · GAME.dispatch ${dispatches}회`);
