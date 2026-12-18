// game/에서 /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc tools/v205d-skills.js -- .
// v2.05d: 스킬창(3직업×3무기 DATA.TWO_BUTTON 일치) + Lv.1 불변 + 1~5단계 SP 연마·실전 상승 + 교전/들판 거부 + 옛 저장 이행 + 성안 중간보스 수정 검사
const root = arguments[0] || '.';
globalThis.keepCritEnabled = false; // 결정적 피해 수치 비교를 위해 치명타 난수 배제

// 내부 fx 배열(eliteIntro 발생 여부) 확인용 훅
const baseLoad = load;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return baseLoad(path);
  const marker = '  window.GAME = {';
  const source = readFile(path);
  (0, eval)(source.replace(marker, '  window.v205dProbe = { fx: () => fx };\n' + marker));
};
load(root + '/tools/headless-engine.js');
DATA.TWO_BUTTON.combo.defaultOn=false; // v2.10i: 이 검사는 옛 두 단추(콤보 끔)를 기준으로 본다
globalThis.load = baseLoad;

const D = DATA, G = GAME, H = HordeTrial, T = D.TWO_BUTTON, M = D.SKILL_MASTERY;
let assertions = 0;
function check(ok, msg) {
  if (!ok) throw Error('FAIL: ' + msg);
  assertions++;
}
const near = (a, b, eps = 1e-5) => Math.abs(a - b) <= eps;

// 0. 버전 제목·기본 불변 조건 확인 (MAX_LV=30, 탭 간격 0.25초, 내구도·수리 없음)
const indexHtml = readFile(root + '/index.html');
check(indexHtml.includes('<title>붉은 물약 v2.16</title>') && indexHtml.includes('<h1>붉은 물약 v2.16</h1>'), 'index.html 제목 v2.07a');
check(indexHtml.includes('id="two-skill-pane"') && indexHtml.includes('id="classic-skill-pane"'), '두 단추 조감판 + 고전·동료 보조 보기 마크업');
check(D.MAX_LV === 65, '최대 레벨 30 유지 → 54(v2.35d 새 땅) → 60(v2.41m 마왕성 1단계) → 65(v2.47a 5단계)');
check(T.gap === 0.25, '두 단추 기본 탭 간격 0.25초 불변');

// UI 초기화 (JSC 헤드리스)
globalThis.Option = class {};
globalThis.WORLD_MAP = { prepare: () => Promise.resolve(), draw: noop };
globalThis.requestAnimationFrame = noop;
for (const group of ['potions', 'icons']) for (const c of Object.values(ART.SPRITES[group] || {})) c.toDataURL = () => '';
for (const group of ['buildings', 'buildings2']) for (const list of Object.values(ART.SPRITES[group] || {})) for (const frames of list) frames[0].toDataURL = () => '';
document.querySelectorAll = () => [];
const node = id => document.getElementById(id);
node('continue').remove = noop;
node('world-select').add = node('pick-title').focus = node('world-close').focus = node('world-open').focus = noop;
for (const id of ['pick-options', 'classes']) node(id).appendChild = child => node(id).children.push(child);
load(root + '/js/ui.js');
UI.init();

// 1. Lv.1 원본 객체·수치 100% 불변 및 레벨별 SP 지급 표(Lv1~30) 검증
const expectedSpByLv = [];
for (let lv = 1; lv <= 30; lv++) {
  const sp = G.totalSkillPtsForLv(lv);
  check(sp === Math.max(0, Math.floor((lv - 1) / 2)), `Lv${lv} 누적 SP 공식 일치 (${sp})`);
  expectedSpByLv.push([lv, sp]);
}
check(expectedSpByLv[0][1] === 0 && expectedSpByLv[2][1] === 1 && expectedSpByLv[14][1] === 7 && expectedSpByLv[29][1] === 14,
  'Lv1=0, Lv3=1, Lv15=7, Lv30=14 SP 확인');

for (const cls of ['knight', 'crossbow', 'wizard']) {
  G.newGame(cls, 'male', { seed: 2054, modernBow: cls === 'crossbow', modernWizard: cls === 'wizard' });
  const p = G.S.p;
  check(p.skillPts === 0 && p.freeSkillReset === 1, `${cls} 초기 SP 0 · 무료 초기화 1회`);
  for (const color of ['red', 'blue']) {
    for (const tier of [1, 2, 3]) {
      const orig = T.skills[cls][color][tier - 1];
      const lv1 = H.twoSkill(p, color, tier);
      check(lv1 === orig, `${cls} ${color}${tier} Lv.1 원본 참조 100% 일치`);
      check(JSON.stringify(lv1) === JSON.stringify(orig), `${cls} ${color}${tier} Lv.1 수치 불변`);
    }
  }
}

// 2. 3직업 × 3무기 스킬창 표시값이 DATA.TWO_BUTTON 실제 값과 100% 일치하는지 전수 검증
let uiWeaponComboChecks = 0;
for (const cls of ['knight', 'crossbow', 'wizard']) {
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde', '1');
  G.newGame(cls, 'male', { twoPrologue: true, skipPrologue: true, seed: 2054, modernBow: cls === 'crossbow', modernWizard: cls === 'wizard' });
  const w = G.S.world, p = w.localActor;
  [p.x, p.y] = D.FIELD1.spawn;
  const kinds = KnightGear.weaponKinds(p);
  check(kinds.length === 3, `${cls} 무기 3종 확인`);

  for (const eqKind of kinds) {
    p.gear.weapon = KnightGear.item(p, eqKind);
    if (KnightGear.oneHand(eqKind)) p.gear.shield = KnightGear.item(p, 'shield');
    KnightGear.sync(p);
    UI.openHeroSheet('skill');
    check(node('hero-sheet').open && !node('skill-book').hidden && !node('two-skill-pane').hidden && node('classic-skill-pane').hidden,
      `${cls}/${eqKind} 두 단추 스킬 탭 기본 노출`);

    for (const pvKind of kinds) {
      // 무기 미리보기 단추 클릭 시뮬레이션
      node('two-skill-pane').onclick({ target: { closest: sel => sel === '[data-two-weapon]' ? { dataset: { twoWeapon: pvKind } } : null } });
      const html = node('two-skill-pane').innerHTML;
      for (const bad of ['내구도', '수리']) check(!html.includes(bad), `${cls}/${pvKind} 금지 문구 미노출: ${bad}`);

      // 조감판 10개 칸 전수 존재 확인
      for (const ck of ['tapRed', 'tapBlue', 'r1', 'b1', 'r2', 'b2', 'r3', 'b3', 'fever', 'race']) {
        check(html.includes(`data-two-cell="${ck}"`), `${cls}/${pvKind} 조감판 칸 존재: ${ck}`);
      }

      // DATA.TWO_BUTTON 실제 값과 표시 문자열 대조
      const bw = T.basic.weapons[pvKind], job = T.jobs[cls];
      const fmtP = v => String(+(v * 100).toFixed(2));
      const expRedDmg = cls === 'knight'
        ? fmtP(T.basic.damage.red) + '%'
        : cls === 'crossbow'
          ? fmtP(T.basic.damage.red * job.damage[pvKind]) + '%'
          : fmtP(T.basic.damage.red * job.damage[pvKind] * job.redHit) + '%';
      const expBlueDmg = cls === 'knight'
        ? fmtP(T.basic.damage.blue) + '%'
        : fmtP(T.basic.damage.blue * job.damage[pvKind]) + '%';
      const expBlueRadius = cls === 'knight'
        ? +(Math.max(bw.radius || 0, T.basic.knightRadius[0]) + (bw.extra || 0)).toFixed(2)
        : cls === 'wizard'
          ? T.basic.wizardRadius[0]
          : bw.radius;

      check(html.includes(expRedDmg), `${cls}/${pvKind} 빨강 탭 피해 배율(${expRedDmg}) 일치`);
      check(html.includes(expBlueDmg), `${cls}/${pvKind} 파랑 탭 피해 배율(${expBlueDmg}) 일치`);
      check(html.includes(`${bw.reach}`) && html.includes(`${bw.cap}마리`), `${cls}/${pvKind} 빨강 사거리(${bw.reach})·타격수(${bw.cap}) 일치`);
      check(html.includes(`${expBlueRadius}칸`) && html.includes(`${T.basic.blueCap}마리`), `${cls}/${pvKind} 파랑 반경(${expBlueRadius})·타격수(${T.basic.blueCap}) 일치`);
      if (cls === 'knight') check(html.includes(`마나 ${job.blueCost}`), `기사 파랑 마나 소모(${job.blueCost}) 일치`);
      if (cls === 'crossbow') check(html.includes(`화약 ${job.powderCost}`), `석궁 빨강 화약 소모(${job.powderCost}) 일치`);
      if (cls === 'wizard') check(html.includes(`마나 ${job.mana[pvKind]}`), `법사/${pvKind} 파랑 마나 소모(${job.mana[pvKind]}) 일치`);

      // 한손검 ↔ 양손검 비교 차이 명시 검증
      if (cls === 'knight' && eqKind === 'sword' && pvKind === 'greatsword') {
        check(html.includes('1.75→1.9칸') && html.includes('70°→80°') && html.includes('1.6→2칸') && html.includes('방패'),
          '기사 한손검 ▸ 양손검 탭 사거리·각도·반경·방패 차이 표시');
      }
      if (cls === 'knight' && eqKind === 'greatsword' && pvKind === 'sword') {
        check(html.includes('1.9→1.75칸') && html.includes('80°→70°') && html.includes('2→1.6칸') && html.includes('받는 피해 −20%'),
          '기사 양손검 ▸ 한손검 탭 사거리·각도·반경·방패 활성 차이 표시');
      }

      // 6개 바퀴 기술 이름·칸수·바퀴 색상·피버·종족기 표시 확인
      for (const [ti, colHex] of T.colors.entries()) {
        check(html.includes(colHex) && html.includes(`${(ti + 1) * T.perLevel}칸`), `${cls} ${ti + 1}바퀴 색상·칸수 일치`);
        for (const color of ['red', 'blue']) {
          const sk = T.skills[cls][color][ti];
          check(html.includes(sk.name), `${cls} ${sk.name} 이름 표시`);
        }
      }
      check(html.includes(`${T.feverTime}초 무소모`) && html.includes(`피해×${T.feverPower}`) && html.includes(`범위×${T.feverRange}`), '피버 실제 수치 표시');
      check(html.includes(D.RACES[p.race].skill.name), '종족기 이름 표시');
      uiWeaponComboChecks++;
    }
  }

  // 6개 종족 모두 종족기 표시 연동 확인 + [고전·동료 기술] 보조 보기 토글 확인
  for (const raceId of Object.keys(D.RACES)) {
    p.race = raceId;
    node('two-skill-pane').onclick({ target: { closest: sel => sel === '[data-two-cell]' ? { dataset: { twoCell: 'race' } } : null } });
    const html = node('two-skill-pane').innerHTML;
    check(html.includes(D.RACES[raceId].name) && html.includes(D.RACES[raceId].skill.name), `종족기 전환 표시: ${raceId}`);
  }
  node('two-skill-pane').onclick({ target: { closest: sel => sel === '[data-two-act]' ? { dataset: { twoAct: 'toggleClassic' } } : null } });
  check(!node('classic-skill-pane').hidden, `${cls} 고전·동료 기술 펼침`);
  check((node('skill-cells').innerHTML.match(/data-skill=/g) || []).length === 5, `${cls} 고전 Q/X 5칸 보존`);
  check(node('ally-skill-summary').innerHTML.includes(D.skills[cls].member.heroName) && node('ally-skill-summary').innerHTML.includes('화살비'),
    `${cls} 길드 동행 특기 및 들판 동료 기술 요약 표시`);
  UI.closeHeroSheet(true);
}
check(uiWeaponComboChecks === 27, '3직업 × 3착용무기 × 3미리보기 = 27조합 전수 일치');

// 3. 연마(SP 차감, Lv.1→5 상승, 성안·고향 허용, 들판·교전 거부, 무료1회/골드 초기화) 및 18개 전 기술 실전 피해·효과 상승 검증
let combatSkillChecks = 0;
for (const cls of ['knight', 'crossbow', 'wizard']) {
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde', '1');
  G.newGame(cls, 'male', { twoPrologue: true, skipPrologue: true, seed: 2054, modernBow: cls === 'crossbow', modernWizard: cls === 'wizard' });
  const w = G.S.world, p = w.localActor;
  [p.x, p.y] = D.FIELD1.spawn;
  for (const k in D.NESTS) G.nestSt(k).peace = 3600;

  // Lv1 -> Lv29 레벨업 (SP 14점 획득)
  let totalXp = 0;
  for (let i = 0; i < 28; i++) totalXp += D.XP_NEXT[i];
  G.dev.gainXp(totalXp);
  check(p.lv === 29 && p.skillPts === 14 && G.hasUpgradeableSkill(p), `${cls} Lv29 SP 14점 지급`);

  // 성안에서 r1 Lv.1 -> Lv.5 (4 SP 소모), b1 Lv.1 -> Lv.3 (2 SP 소모)
  for (let step = 2; step <= 5; step++) {
    check(G.dispatch({ type: 'skillUp', actorId: p.id, key: 'r1' }), `${cls} 성안 r1 Lv.${step} 연마`);
    check(G.skillRankOf(p, 'r1') === step && p.skillPts === 14 - (step - 1), `${cls} r1 SP 차감 확인`);
  }
  check(!G.dispatch({ type: 'skillUp', actorId: p.id, key: 'r1' }), `${cls} Lv.5 초과 연마 거부`);
  check(G.dispatch({ type: 'skillUp', actorId: p.id, color: 'blue', tier: 1 }) && G.skillRankOf(p, 'b1') === 2, `${cls} color/tier 형식 skillUp 지원`);

  // 성밖 들판(비교전)으로 나가면 연마·초기화 모두 거부 ("성안·고향에서만 올리고 교전 중 거부")
  p.x = D.FIELD1.town.x1 + 12; p.y = D.FIELD1.center;
  check(!G.canEditSkills(p, w), `${cls} 성밖 들판에서 canEditSkills === false`);
  check(!G.dispatch({ type: 'skillUp', actorId: p.id, key: 'b1' }), `${cls} 성밖 들판 연마 거부`);
  check(!G.dispatch({ type: 'resetSkills', actorId: p.id }), `${cls} 성밖 들판 초기화 거부`);

  // 들판 교전 중 거부
  p.lastCombatAt = w.t; p.hitT = 0.2;
  check(G.isActorInCombat(p, w), `${cls} 교전 상태 진입`);
  check(!G.dispatch({ type: 'skillUp', actorId: p.id, key: 'b2' }), `${cls} 교전 중 연마 거부`);
  check(!G.dispatch({ type: 'resetSkills', actorId: p.id }), `${cls} 교전 중 초기화 거부`);
  p.hitT = 0; p.lastCombatAt = -999;

  // 고향(샘골 마을) 안전지대에서도 연마·초기화 정상 작동 확인
  [p.x, p.y] = D.FIELD1.spawn;
  check(G.takeCoachHomeland('spring_hollow') && G.mapRegion === 'home:spring_hollow', `${cls} 고향 샘골 마을 이동`);
  check(G.canEditSkills(p, w), `${cls} 고향 마을 안 canEditSkills === true`);
  check(G.dispatch({ type: 'skillUp', actorId: p.id, key: 'b2' }) && G.skillRankOf(p, 'b2') === 2, `${cls} 고향 마을 연마 성공`);

  // 초기화: 첫 1회는 무료(0G, freeSkillReset 1 -> 0), 두 번째는 레벨×10G(290G) 과금
  p.gold = 100; // 290G 미만이지만 무료 1회권이 있으므로 성공해야 함
  check(G.skillResetCost(p) === 0, `${cls} 첫 초기화 비용 0G(무료 1회)`);
  check(G.dispatch({ type: 'resetSkills', actorId: p.id }), `${cls} 무료 1회 초기화 성공`);
  check(p.gold === 100 && p.freeSkillReset === 0 && p.skillPts === 14, `${cls} 무료 초기화 후 SP 14점 전액 환급`);
  for (const k of M.keys) check(G.skillRankOf(p, k) === 1, `${cls} 무료 초기화 후 ${k} Lv.1 복귀`);
  check(!G.dispatch({ type: 'resetSkills', actorId: p.id }), `${cls} 투자 0점 상태 중복 초기화 거부`);

  check(G.dispatch({ type: 'skillUp', actorId: p.id, key: 'b3' }) && p.skillPts === 13, `${cls} 재연마 1점`);
  check(G.skillResetCost(p) === 290, `${cls} 두 번째 초기화 비용 290G`);
  check(!G.dispatch({ type: 'resetSkills', actorId: p.id }), `${cls} 골드 부족(100G < 290G) 시 초기화 거부`);
  p.gold = 350;
  check(G.dispatch({ type: 'resetSkills', actorId: p.id }) && p.gold === 60 && p.skillPts === 14, `${cls} 골드(290G) 차감 초기화 성공`);

  // 본성 복귀 후 굴 전투 시험장에서 6개 모든 바퀴 기술의 Lv.1 vs Lv.5 실전 효과·피해 상승 측정
  check(G.travel('basin'), `${cls} 본성 분지 복귀`);
  [p.x, p.y] = D.FIELD1.spawn;
  G.dispatch({ type: 'twoOption', key: 'enabled' });
  if (!H.twoEnabled(p)) G.dispatch({ type: 'twoOption', key: 'enabled' });
  G.dispatch({ type: 'caveEnter', dungeon: 'cave', shuffle: true, seed: 2054 });
  const h = w.horde;
  check(!G.canEditSkills(p, w) && !G.dispatch({ type: 'skillUp', actorId: p.id, key: 'b1' }), `${cls} 던전 안 연마 거부`);
  h.open = h.shotTile = () => true;
  const api = { range: () => 6, speed: () => 2, damage: (a, m, mult) => 1000 * mult, poise() {} };
  const press = (color, phase = 'tap') => H.twoPress(p, w, { color, phase }, api);
  const tick = dt => { G.S.t += dt; H.twoTick(p, w, api); };
  const fireWheel = (color, tier) => {
    delete p.twoFight;
    p.twoOptions.auto = false;
    p.x = p.y = 16;
    p.maxhp = 2000; p.hp = 1000;
    p.maxmp = 500; p.mp = 100;
    p.inv.red = p.inv.blue = 100; p.inv.orange = 0;
    p.gear.weapon = KnightGear.item(p, KnightGear.weaponKinds(p)[0]);
    h.grid.clear(); h.byId.clear(); w.monsters.length = 0; h.active = h.elites = 0;
    H.spawn(p, w, 4);
    for (const [i, m] of w.monsters.entries()) {
      Object.assign(m, { hp: 1e6, max: 1e6, x: p.x + 1.2 + i * 0.05, y: p.y, hordeOpen: h.open });
      H.index(h, m);
    }
    tick(0.01);
    const s = p.twoFight;
    s.powder = 0;
    s[color] = tier * T.perLevel;
    press(color, 'down');
    tick(T.hold + 0.002);
    press(color, 'held');
    press(color, 'up');
    return s;
  };

  // 파랑 1·2·3바퀴: Lv.1 vs Lv.3 vs Lv.5 실제 타격 피해 단조 증가 확인
  for (const tier of [1, 2, 3]) {
    const key = 'b' + tier;
    const losses = [];
    for (const rank of [1, 3, 5]) {
      p.skillRanks[key] = rank;
      const s = fireWheel('blue', tier);
      tick(6); // 지연 폭발·다단타·장판 모두 완료
      const dealt = 1e6 - w.monsters[0].hp;
      losses.push(dealt);
      check(!s.zones?.length, `${cls} ${key} Lv.${rank} 장판 정상 종료`);
    }
    check(losses[0] > 0 && losses[1] > losses[0] && losses[2] > losses[1] && near(losses[2] / losses[0], 1.20, 1e-4),
      `${cls} ${key} 실전 피해 Lv.1→3→5 정확히 +10%/+20% 상승 (${losses.join(' -> ')})`);
    p.skillRanks[key] = 1;
    combatSkillChecks++;
  }

  // 빨강 1·2·3바퀴: Lv.1 vs Lv.5 실전 회복·버프·반격·화력 상승 확인
  for (const tier of [1, 2, 3]) {
    const key = 'r' + tier;
    p.skillRanks[key] = 1;
    const s1 = fireWheel('red', tier);
    const heal1 = p.hp - 1000;
    const buff1 = H.buff(p, w);
    let metric1 = 0;
    if (cls === 'knight' && tier === 1) { press('red'); metric1 = 1 / (s1.next - w.t); }
    else if (cls === 'knight' && tier === 2) {
      const taken1 = H.shieldDamage(p, w, 1000);
      H.twoCounter(p, w, w.monsters[0], api);
      metric1 = (1000 - taken1) + (1e6 - w.monsters[0].hp);
    } else if (cls === 'knight' && tier === 3) {
      metric1 = buff1.power * 100 + buff1.leech;
    } else if (cls === 'crossbow' && tier === 1) {
      press('red'); metric1 = s1.powder + 100 / (s1.next - w.t);
    } else if (cls === 'crossbow' && tier === 2) {
      const res1 = s1.powder;
      press('red'); metric1 = res1 + (1e6 - w.monsters[1].hp);
    } else if (cls === 'crossbow' && tier === 3) {
      press('red'); metric1 = 1e6 - w.monsters[0].hp;
    } else if (cls === 'wizard' && tier === 1) {
      const mpGain1 = p.mp - 100;
      p.mp = 200; H.absorb(p, w, 100);
      metric1 = mpGain1 + p.mp;
    } else if (cls === 'wizard' && tier === 2) {
      const mpGain1 = p.mp - 100;
      H.twoCounter(p, w, w.monsters[0], api);
      metric1 = mpGain1 + (1e6 - w.monsters[0].hp);
    } else if (cls === 'wizard' && tier === 3) {
      metric1 = (s1.buffUntil - w.t) + buff1.reach * 10;
    }

    p.skillRanks[key] = 5;
    const s5 = fireWheel('red', tier);
    const heal5 = p.hp - 1000;
    const buff5 = H.buff(p, w);
    let metric5 = 0;
    if (cls === 'knight' && tier === 1) { press('red'); metric5 = 1 / (s5.next - w.t); }
    else if (cls === 'knight' && tier === 2) {
      const taken5 = H.shieldDamage(p, w, 1000);
      H.twoCounter(p, w, w.monsters[0], api);
      metric5 = (1000 - taken5) + (1e6 - w.monsters[0].hp);
    } else if (cls === 'knight' && tier === 3) {
      metric5 = buff5.power * 100 + buff5.leech;
    } else if (cls === 'crossbow' && tier === 1) {
      press('red'); metric5 = s5.powder + 100 / (s5.next - w.t);
    } else if (cls === 'crossbow' && tier === 2) {
      const res5 = s5.powder;
      press('red'); metric5 = res5 + (1e6 - w.monsters[1].hp);
    } else if (cls === 'crossbow' && tier === 3) {
      press('red'); metric5 = 1e6 - w.monsters[0].hp;
    } else if (cls === 'wizard' && tier === 1) {
      const mpGain5 = p.mp - 100;
      p.mp = 200; H.absorb(p, w, 100);
      metric5 = mpGain5 + p.mp;
    } else if (cls === 'wizard' && tier === 2) {
      const mpGain5 = p.mp - 100;
      H.twoCounter(p, w, w.monsters[0], api);
      metric5 = mpGain5 + (1e6 - w.monsters[0].hp);
    } else if (cls === 'wizard' && tier === 3) {
      metric5 = (s5.buffUntil - w.t) + buff5.reach * 10;
    }

    check(heal5 > heal1 && metric5 > metric1, `${cls} ${key} 실전 효과 Lv.1→5 상승 (회복 ${heal1}→${heal5}, 지표 ${metric1.toFixed(2)}→${metric5.toFixed(2)})`);
    p.skillRanks[key] = 1;
    combatSkillChecks++;
  }
}
check(combatSkillChecks === 18, '3직업 × 6기술 = 18개 전 기술 실전 상승 확인');

// 4. 저장 왕복·RP1 백업 코드·옛 저장(v2.05c 이전) 자동 이행 검증
for (const [cls, lv, expSp] of [['knight', 1, 0], ['knight', 12, 5], ['crossbow', 15, 7], ['wizard', 30, 14]]) {
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde', '1');
  G.newGame(cls, 'female', { seed: 2054, modernBow: cls === 'crossbow', modernWizard: cls === 'wizard' });
  let p = G.S.p;
  [p.x, p.y] = D.FIELD1.spawn;
  if (lv > 1) {
    let xp = 0;
    for (let i = 0; i < lv - 1; i++) xp += D.XP_NEXT[i];
    G.dev.gainXp(xp);
  }
  G.saveGame();
  // 저장 JSON에서 v2.05d 스킬 필드를 완전히 지워 옛 저장(v2.05c 이하) 재현
  const raw = JSON.parse(localStorage.getItem('red-potion-save-v1'));
  delete raw.skillSchema;
  delete raw.skillRanks;
  delete raw.skillPts;
  delete raw.freeSkillReset;
  localStorage.setItem('red-potion-save-v1', JSON.stringify(raw));

  check(G.loadGame(), `${cls} Lv${lv} 옛 저장 로드`);
  p = G.S.p;
  check(p.lv === lv && p.skillSchema === M.schema && p.skillPts === expSp && p.freeSkillReset === 1,
    `${cls} Lv${lv} 옛 저장 SP ${expSp}점 + 무료 초기화 1회 지급`);
  for (const k of M.keys) check(p.skillRanks[k] === 1, `${cls} Lv${lv} 옛 저장 ${k} Lv.1 초기화`);

  if (expSp >= 3) {
    check(G.dispatch({ type: 'skillUp', actorId: p.id, key: 'b1' }), '이행 후 연마 1');
    check(G.dispatch({ type: 'skillUp', actorId: p.id, key: 'b1' }), '이행 후 연마 2');
    check(G.dispatch({ type: 'resetSkills', actorId: p.id }), '이행 후 무료 1회 사용');
    check(G.dispatch({ type: 'skillUp', actorId: p.id, key: 'r2' }), '이행 후 재연마');
    const code = G.exportBackup().code;
    check(code.startsWith('RP1:'), 'RP1 백업 코드 내보내기');
    G.newGame('knight', 'male', { seed: 1 });
    G.replaceBackup(code);
    p = G.S.p;
    check(p.cls === cls && p.lv === lv && p.skillRanks.r2 === 2 && p.skillPts === expSp - 1 && p.freeSkillReset === 0,
      `${cls} Lv${lv} RP1 백업 코드 왕복 후 연마 단계·남은 SP·무료권 소진 보존`);
  }
}

// 5. 프롤로그 건너뛰기 직후 성안·시작 지점 "중간 보스 · 고블린 대장 등장" 오작동 수정 검증
{
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde', '1');
  localStorage.setItem('rp_guide_skip', '1');
  G.newGame('knight', 'male', { twoPrologue: true, skipPrologue: true, seed: 2054 });
  const w = G.S.world, p = w.localActor;
  for (let i = 0; i < 10; i++) G.update(0.05);
  G.draw();
  check(G.activeMiniBoss(p) === null, '프롤로그 건너뛰기 시작 지점(먼 거리)에서 상단 중간보스 막대 안 뜸');
  check(!v205dProbe.fx().some(e => e.type === 'eliteIntro'), '프롤로그 건너뛰기 직후 중간보스 등장 배너 안 뜸');

  // 성안 한복판 진입 시에도 안 떠야 함
  [p.x, p.y] = D.FIELD1.spawn;
  for (let i = 0; i < 10; i++) G.update(0.05);
  G.draw();
  check(G.activeMiniBoss(p) === null && !v205dProbe.fx().some(e => e.type === 'eliteIntro'), '성안에서 중간보스 배너·막대 안 뜸');

  // 실제로 성밖 들판 정예(고블린 대장 등) 코앞(3칸 이내)까지 다가갔을 때만 정상 발동
  const campWithElite = w.fieldHorde.groups.find(g => g.members.some(m => m.elite && !m.dead));
  const eliteMob = campWithElite.members.find(m => m.elite);
  p.x = eliteMob.homeX - 2.5;
  p.y = eliteMob.homeY;
  w.fieldHorde.refreshGroups(true);
  G.update(0.05);
  G.draw();
  check(G.activeMiniBoss(p) === eliteMob && v205dProbe.fx().some(e => e.type === 'eliteIntro'), '들판 정예 근접 시 중간보스 등장 배너·체력 막대 정상 표시');

  // 다시 성안으로 귀환하면 상단 보스 체력 막대 즉시 숨김
  [p.x, p.y] = D.FIELD1.spawn;
  G.update(0.05);
  G.draw();
  check(G.activeMiniBoss(p) === null, '성안 복귀 시 중간보스 체력 막대 즉시 해제');
}

print(`PASS v2.05d 스킬창·무기비교·1~5단계연마·옛저장이행·중간보스수정 JSC 검사 통과 (${assertions} assertions)`);
