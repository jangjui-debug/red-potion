// v2.40a 새 성 침공(17부 작업 1·2): 성문 4곳 위협도 · 단계 · 양문 판정 · 휴전 · 저장.
// 설계: docs/design/설계_새성_17부_본편3걸음_침공_안티.md (주인 결정 12-17: 세 질문 모두 추천 답)
// 상태는 세계(world.ncInvasion) 한 벌이라 여러 명이 같은 채널에 있어도 한 번만 돈다. 화면·그림은 여기 없다(셈만).
// 숫자는 처음 값이다 — 밸런스는 나중에 한꺼번에(설계/밸런스_나중_목록.md).
window.NCInvasion = (() => {
  'use strict';
  const GATES = ['east', 'south', 'north', 'west'];   // 동점일 때 고르는 순서(동 → 남 → 북 → 서)
  const C = {
    focusRate: .10, otherRate: .04,           // 초당 자연 증가: 주력 표적 문 / 나머지
    kill: .05, elite: .40, group: 3.0, mixed: .03,   // 그 방면 종족 처치 · 정예 · 무리 하나 정리 · 방면이 모호한 몹(주력 문에)
    awayRate: .5, awayCap: 99,                // 던전·탑 안: 자연 증가 절반, 99점에서 멈춤(주인 결정 1)
    start: { east: 45, south: 15, north: 15, west: 15 },
    warn: 30, truce: 180, maxFight: 150,      // 예고 · 침공 뒤 휴전 · 한 판 상한(초)
    dualStage: 3, dualAt: 85, dualShare: .6,  // 양문: 3단계부터, 다른 문이 85점 이상, 문마다 물결 60%
    restore: 95,                              // 예고·전투 도중 끄면 그 문을 95점으로 되돌려 불러온다
    stageAt: [0, 2, 5, 9, 14],                // 방어 점수 → 1~5단계
    streakMax: 5,
  };
  // 종족 ↔ 문: 동=고블린, 북=해골, 남=야수, 서=오크. 늑대 기수(wolfrider)는 고블린이라 동쪽을 먼저 본다.
  const RACE = [
    ['east', /^(goblin|gob[A-Z]|rockGob|scrapGob|bomber|slinger|wolfrider)/],
    ['north', /^(skel|ghoul|wraith|graveGiant|soulJar)/],
    ['south', /^(wolf|silverWolf|boar|quillboar|bear|bigbear|wilddog)/],
    ['west', /^(orc|ogre|ramcrew)/],
  ];
  const gateOfKind = kind => { for (const [g, re] of RACE) if (re.test(kind || '')) return g; return null; };
  const fresh = () => ({ v: 1, threat: { ...C.start }, focusGate: 'east', defenseScore: 0, winStreak: 0, bossCounter: 0, truceRemainSec: 0,
    phase: 'idle', phaseT: 0, attack: [], retaliation: false, gates: {}, scorchedBuildingIds: [], groundRewardBoxes: [], log: { warns: 0, fights: 0 } });
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  function stageOf(score) { let s = 1; for (let i = 0; i < C.stageAt.length; i++) if (score >= C.stageAt[i]) s = i + 1; return s; }
  function state(world) { return world.ncInvasion || (world.ncInvasion = fresh()); }
  const top = (st, pool) => pool.reduce((best, g) => best == null || st.threat[g] > st.threat[best] ? g : best, null);   // 같은 점수면 GATES 순서에서 앞선 문

  // live=false 이면 위협도만 차고 100점에서 기다린다(물결을 내보내는 작업 4가 붙기 전까지 본게임은 이 상태).
  // env: { away:던전·탑 안인가, paused:시간이 멈춘 화면인가, live:침공을 실제로 여는가, onWarn(st), onFight(st), onEnd(st,result) }
  function tick(world, dt, env = {}) {
    const st = state(world);
    if (!(dt > 0) || env.paused) return st;
    if (env.away && st.phase !== 'idle') return st;   // v2.40n 던전·탑 안에 있는 동안에는 예고·전투 시계도 멈춘다(안티 20부 고칠 것 4)
    if (st.phase === 'idle') {
      if (st.truceRemainSec > 0) st.truceRemainSec = Math.max(0, st.truceRemainSec - dt);
      const k = env.away ? C.awayRate : 1, cap = env.away ? C.awayCap : 100;
      for (const g of GATES) if (st.threat[g] < cap) st.threat[g] = Math.min(cap, st.threat[g] + (g === st.focusGate ? C.focusRate : C.otherRate) * k * dt);
      if (!env.away && env.live && st.truceRemainSec <= 0) {
        const lead = top(st, GATES);
        if (st.threat[lead] >= 100) beginWarn(st, lead, env);
      }
    } else if (st.phase === 'warn') {
      st.phaseT += dt;
      if (st.phaseT >= C.warn) { st.phase = 'fight'; st.phaseT = 0; st.log.fights++; env.onFight?.(st); }
    } else if (st.phase === 'fight') {
      st.phaseT += dt;
      if (st.phaseT >= C.maxFight) finish(world, 'timeout', env);   // 끝없이 버티는 판은 남은 침공군이 물러난다
    }
    return st;
  }
  function beginWarn(st, lead, env) {
    st.attack = [lead];
    if (stageOf(st.defenseScore) >= C.dualStage) {
      const second = top(st, GATES.filter(g => g !== lead && st.threat[g] >= C.dualAt));
      if (second) { st.threat[second] = 100; st.attack.push(second); }
    }
    st.threat[lead] = 100; st.phase = 'warn'; st.phaseT = 0; st.log.warns++;
    env.onWarn?.(st);
  }
  // result: 'win' 막음 · 'bossWin' 대장이 나온 판을 막음 · 'lose' 내성까지 밀림 · 'timeout' 시간 초과(점수 그대로) · 'cancel' 새 성을 끔
  function finish(world, result, env = {}) {
    const st = state(world);
    if (st.phase === 'idle') return st;
    if (result === 'win' || result === 'bossWin') { st.defenseScore += result === 'bossWin' ? 2 : 1; st.winStreak = Math.min(C.streakMax, st.winStreak + 1); }
    else if (result === 'lose') { st.defenseScore = Math.max(0, st.defenseScore - 1); st.winStreak = 0; }
    if (st.retaliation) { const ended = st.attack; st.focusGate = st.focusGate || 'east'; st.truceRemainSec = result === 'cancel' ? 0 : C.truce; st.phase = 'idle'; st.phaseT = 0; st.attack = []; env.onEnd?.(st, result, ended); st.retaliation = false; return st; }   // v2.48b 보복 침공은 문 위협도를 건드리지 않는다
    for (const g of st.attack) st.threat[g] = 0;
    const rest = GATES.filter(g => !st.attack.includes(g));
    st.focusGate = top(st, rest.length ? rest : GATES);
    st.truceRemainSec = result === 'cancel' ? 0 : C.truce;
    st.phase = 'idle'; st.phaseT = 0;
    const ended = st.attack; st.attack = [];
    env.onEnd?.(st, result, ended);
    return st;
  }
  // v2.40r 싸우던 판을 접어 둔다(분지를 떠날 때): 저장 복원과 같은 규칙 — 공격 문 95점, 휴전 0초. 점수·연승은 그대로.
  function shelve(world) {
    const st = state(world); if (st.phase === 'idle') return st;
    if (st.retaliation) { st.retaliation = false; st.phase = 'idle'; st.phaseT = 0; st.attack = []; return st; }   // v2.48b 접힌 보복 침공은 p.demonSiege.retaliation.armed 가 남아 다음에 다시 열린다
    for (const g of st.attack) st.threat[g] = C.restore;
    st.phase = 'idle'; st.phaseT = 0; st.attack = []; st.truceRemainSec = 0;
    return st;
  }
  function add(world, gate, points) {
    const st = state(world);
    if (st.phase !== 'idle' || !(points > 0)) return;
    const g = gate || st.focusGate;
    st.threat[g] = Math.min(100, st.threat[g] + points);
  }
  const onKill = (world, mob) => { const g = gateOfKind(mob && mob.kind); add(world, g, g ? (mob.elite || (mob.tier && mob.tier !== 'minion') ? C.elite : C.kill) : C.mixed); };
  const onGroupCleared = (world, kind) => add(world, gateOfKind(kind), C.group);

  function save(world) {
    const st = world.ncInvasion; if (!st) return undefined;
    const out = JSON.parse(JSON.stringify(st));
    if (out.phase !== 'idle') {   // 예고·전투 도중에 끈 저장: 싸우던 몹은 버리고 공격 문을 95점, 휴전 0초로
      if (!out.retaliation) for (const g of out.attack) out.threat[g] = C.restore;
      out.phase = 'idle'; out.phaseT = 0; out.attack = []; out.truceRemainSec = 0;
    }
    out.retaliation = false;
    return out;
  }
  function load(world, data) {
    const st = fresh();
    if (data && data.v === 1 && data.threat) {
      for (const g of GATES) st.threat[g] = clamp(+data.threat[g] || 0, 0, 100);
      if (GATES.includes(data.focusGate)) st.focusGate = data.focusGate;
      st.defenseScore = Math.max(0, data.defenseScore | 0); st.winStreak = clamp(data.winStreak | 0, 0, C.streakMax);
      st.bossCounter = data.bossCounter ? 1 : 0; st.truceRemainSec = clamp(+data.truceRemainSec || 0, 0, 300);
      if (data.gates && typeof data.gates === 'object') st.gates = data.gates;
      if (Array.isArray(data.scorchedBuildingIds)) st.scorchedBuildingIds = data.scorchedBuildingIds;
      if (Array.isArray(data.groundRewardBoxes)) st.groundRewardBoxes = data.groundRewardBoxes;
      if (data.log) st.log = { warns: data.log.warns | 0, fights: data.log.fights | 0 };
    }
    return world.ncInvasion = st;
  }
  // v2.48b 36부 3-1·3-2: 마왕군 보복 역침공. 휴전을 무시하고 두 문을 동시에, 예고는 12초(warn초만 남기고 시작). 판이 돌고 있으면 열지 않는다.
  function beginRetaliation(world, gates, env = {}, warn = 12) {
    const st = state(world); if (st.phase !== 'idle' || !Array.isArray(gates) || gates.length < 1) return false;
    st.attack = gates.filter(g => GATES.includes(g)).slice(0, 2); st.retaliation = true;
    st.phase = 'warn'; st.phaseT = Math.max(0, C.warn - warn); st.log.warns++;
    env.onWarn?.(st); return true;
  }
  // 예고 중 [즉시 개전]
  function startNow(world) { const st = state(world); if (st.phase === 'warn') st.phaseT = C.warn; return st.phase === 'warn'; }
  return { beginRetaliation, startNow, C, GATES, gateOfKind, stageOf, state, tick, finish, shelve, add, onKill, onGroupCleared, save, load, fresh };
})();
