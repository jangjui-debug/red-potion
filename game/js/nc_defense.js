// v2.40c 새 성 방어 구조물(17부 작업 3): 성문 4곳 체력 · 문 앞 목책 4곳 · 포대 8자리(문마다 2곳) · 길 막힘 검사.
// 설계: docs/design/설계_새성_17부_본편3걸음_침공_안티.md 10절 작업 3. 자리는 새로 정하지 않고 성 배치(castle_layouts.js)와 시험판 셈(CastleLab.createSim)이 가진 것을 쓴다.
// 체력은 세계(world.ncInvasion.gates) 한 벌에 저장된다. 포대의 쿨타임처럼 저장하지 않는 값은 자리 표(plan)에 둔다. 화면·그림은 여기 없다(셈만).
// 숫자는 처음 값이다 — 밸런스는 나중에 한꺼번에.
window.NCDefense = (() => {
  'use strict';
  const GATES = ['east', 'south', 'north', 'west'];
  const DIR = { east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] };
  const TURRET_SLOTS = { east: [9, 10], west: [13, 14], north: [19, 20], south: [23, 24] };   // 문 좌우 성벽 위 자리(주포대·치)
  const C = { boost: 2, palisadeHp: 660, reach: 2.5 };   // [포대] 단추: 그 문 포대 연사 2배(주인 결정 3) · 목책 체력(시험판 5단계 목책 한 칸)
  // 자리 표: 성 좌표(본체 왼쪽 위 0,0)를 세계 좌표로 옮긴다. sim = CastleLab.createSim(L, { lv:5, raid:false, count:0 })
  function plan(L, sim, BX, BY) {
    const P = { gates: {}, keep: null, BX, BY };
    const K = L.bounds.keep; P.keep = [BX + K.gate[0] + 1.5, BY + K.gate[1] + .5];   // 내성문 바로 밖
    for (const g of GATES) {
      const r = L.gates.find(q => q.id === g).rect, [dx, dy] = DIR[g], s = sim.G.structs.find(q => q.type === 'gate' && q.gate === g);
      const cx = (r[0] + r[2] + 1) / 2, cy = (r[1] + r[3] + 1) / 2;
      // 문 앞 목책: 평소에 열어 둔 길목 칸(ncGap). 본게임 NC가 표시해 두지 않았으면(검사) 같은 규칙으로 찾는다.
      const along = (x, y) => dx ? y >= r[1] && y <= r[3] && (dx > 0 ? x > r[2] : x < r[0]) : x >= r[0] && x <= r[2] && (dy > 0 ? y > r[3] : y < r[1]);
      const cells = []; for (const q of sim.G.structs) if (q.type === 'palisade' && q.cells.every(([x, y]) => along(x, y))) for (const c of q.cells) cells.push(c);
      const far = cells.reduce((m, [x, y]) => Math.max(m, Math.abs(dx ? x + .5 - cx : y + .5 - cy)), 4);
      P.gates[g] = {
        id: g, dir: [dx, dy], hpMax: Math.round(s ? s.hp : 1000), palMax: C.palisadeHp,
        x: BX + cx, y: BY + cy, cells: cellsOf(r).map(([x, y]) => [BX + x, BY + y]),
        palCells: cells.map(([x, y]) => [BX + x, BY + y]),
        pal: cells.length ? [BX + cells.reduce((s, c) => s + c[0] + .5, 0) / cells.length, BY + cells.reduce((s, c) => s + c[1] + .5, 0) / cells.length] : [BX + cx + dx * 4, BY + cy + dy * 4],   // 목책 한가운데
        out: [BX + cx + dx * (far + 3), BY + cy + dy * (far + 3)],   // 목책 너머 들판: 물결이 모여 들어오는 자리
        inside: [BX + cx - dx * (g === 'west' ? 2 : 3), BY + cy - dy * (g === 'west' ? 2 : 3)],   // 문 안쪽: 수비대가 서는 자리. v2.40m 서문은 3칸 안이 돌 격벽(baffle_w [4..5,15..20]) 속이라 2칸(안티 20부 5-3)
        turrets: sim.towers.filter(t => TURRET_SLOTS[g].includes(t.slot.id)).map(t => ({ slot: t.slot.id, gate: g, type: t.type, x: BX + t.x, y: BY + t.y, range: Math.max(t.range, Math.hypot(t.x - (cx + dx * 4), t.y - (cy + dy * 4)) + C.reach),   // 문 좌우 포대는 제 문 앞 길목을 반드시 덮는다(북·남문 치는 문에서 7칸 떨어져 있다)
           dmg: t.dmg, every: t.every, splash: t.splash || 0, pierce: t.pierce || 0, cd: 0, fired: 0 })),
      };
    }
    // v2.40p 19부 작업 1: 경비병 4명의 평시 보초 자리(문 옆, 통로는 비운다)와 병영 문 앞(쓰러진 뒤 돌아오는 자리)
    P.guardPosts = { east: [BX + 43.5, BY + 19.5], north: [BX + 24.5, BY + 2.5], south: [BX + 24.5, BY + 33.5], west: [BX + 2.5, BY + 19.5] };
    P.barracks = [BX + 42.5, BY + 26.5];
    return P;
  }
  const cellsOf = r => { const out = []; for (let y = r[1]; y <= r[3]; y++) for (let x = r[0]; x <= r[2]; x++) out.push([x, y]); return out; };
  // 저장 묶음(world.ncInvasion)의 gates 를 자리 표에 맞춰 채운다. 없던 문은 가득, 있던 값은 상한 안으로.
  function ensure(st, P) {
    st.gates ||= {};
    for (const g of GATES) {
      const d = P.gates[g], o = st.gates[g] && typeof st.gates[g] === 'object' ? st.gates[g] : {};
      const hp = Number.isFinite(o.hp) ? Math.max(0, Math.min(d.hpMax, o.hp)) : d.hpMax;
      const pal = o.pal && typeof o.pal === 'object' ? o.pal : {};
      st.gates[g] = { hp, broken: !!o.broken, pal: { up: !!pal.up && pal.hp > 0, hp: Number.isFinite(pal.hp) ? Math.max(0, Math.min(d.palMax, pal.hp)) : 0 } };
    }
    return st.gates;
  }
  function hitGate(st, P, g, dmg) { const o = ensure(st, P)[g]; o.hp = Math.max(0, o.hp - Math.max(0, dmg)); return o.hp; }
  function hitPalisade(st, P, g, dmg) { const o = ensure(st, P)[g].pal; if (!o.up) return 0; o.hp = Math.max(0, o.hp - Math.max(0, dmg)); if (o.hp <= 0) o.up = false; return o.hp; }
  function raisePalisade(st, P, g) { const o = ensure(st, P)[g].pal; if (o.up) return false; o.up = true; o.hp = P.gates[g].palMax; return true; }
  function dropPalisade(st, P, g) { const o = ensure(st, P)[g].pal; o.up = false; o.hp = 0; }
  function repair(st, P) { for (const g of GATES) { const o = ensure(st, P)[g]; o.hp = P.gates[g].hpMax; o.broken = false; } }
  // v2.40h 판이 끝났을 때: 안 뚫린 문은 그냥 고쳐지고, 뚫린 문은 임시 문짝(절반)으로 닫힌 채 수리를 기다린다. 돌려주는 값: 뚫린 문 목록
  function settle(st, P) { const out = []; for (const g of GATES) { const o = ensure(st, P)[g]; if (o.hp <= 0 || o.broken) { o.broken = true; o.hp = Math.max(o.hp, Math.round(P.gates[g].hpMax * W.tempDoor)); out.push(g); } else o.hp = P.gates[g].hpMax; } return out; }
  // v2.40r 정산 없이 끝난 판(저장을 읽을 때, 분지를 떠날 때)의 뒷정리: 체력 0인데 뚫림 표시가 없는 문만 임시 문짝으로. 다른 값은 건드리지 않는다.
  function mend(st, P) { for (const g of GATES) { const o = ensure(st, P)[g]; if (o.hp <= 0 && !o.broken) { o.broken = true; o.hp = Math.round(P.gates[g].hpMax * W.tempDoor); } o.pal.up = false; o.pal.hp = 0; } }
  const brokenGates = (st, P) => GATES.filter(g => ensure(st, P)[g].broken);
  // 지금 길을 막는 것: 세운 목책(체력이 남은 동안). 성문은 평소 열려 있고, 닫는 것(침공 중 문 닫기)은 closed 로 넘긴다.
  function barrierAt(st, P, x, y, closed) {
    const fx = Math.floor(x), fy = Math.floor(y), gates = ensure(st, P);
    for (const g of GATES) {
      const d = P.gates[g], o = gates[g];
      if (o.pal.up && o.pal.hp > 0 && d.palCells.some(c => c[0] === fx && c[1] === fy)) return { gate: g, kind: 'palisade' };
      if (closed && closed.includes(g) && o.hp > 0 && d.cells.some(c => c[0] === fx && c[1] === fy)) return { gate: g, kind: 'gate' };
    }
    return null;
  }
  // 포대: 늘 켜져 있고 사거리 안의 가장 가까운 적을 쏜다. env.targets = 쏠 수 있는 적 배열({x,y}), env.fire(포대, 적, 둘레 적들) = 피해·그림은 부르는 쪽이.
  function tick(st, P, dt, env) {
    if (!(dt > 0)) return 0;
    const targets = env.targets || []; let shots = 0;
    for (const g of GATES) for (const t of P.gates[g].turrets) {
      t.cd = Math.max(0, t.cd - dt * (st.boostGate === g || st.boostAll ? C.boost : 1));
      if (t.cd > 0 || !targets.length) continue;
      let best = null, bd = t.range;
      for (const m of targets) { const d = Math.hypot(m.x - t.x, m.y - t.y); if (d <= bd) { bd = d; best = m; } }
      if (!best) continue;
      t.cd = t.every; t.fired++; shots++;
      env.fire?.(t, best, t.splash ? targets.filter(m => m !== best && Math.hypot(m.x - best.x, m.y - best.y) <= t.splash) : []);
    }
    return shots;
  }
  // 길 막힘 검사: 각 성문 밖 자리에서 '그 문으로' 내성문 앞까지 걸어서 닿는가(다른 세 문으로 돌아 들어가는 길은 치지 않는다).
  // walk(x,y) = 그 칸을 걸을 수 있는가(목책·닫힌 문 포함한 지금 상태). 돌려주는 값: 막힌 문 이름들.
  function pathCheck(P, walk, pad = 14) {
    const xs = [], ys = []; for (const g of GATES) { xs.push(P.gates[g].out[0]); ys.push(P.gates[g].out[1]); }
    const x0 = Math.floor(Math.min(...xs)) - pad, y0 = Math.floor(Math.min(...ys)) - pad, w = Math.floor(Math.max(...xs)) + pad - x0 + 1, h = Math.floor(Math.max(...ys)) + pad - y0 + 1;
    const free = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) free[y * w + x] = walk(x + x0 + .5, y + y0 + .5) ? 1 : 0;
    const sx = Math.floor(P.keep[0]) - x0, sy = Math.floor(P.keep[1]) - y0;
    return GATES.filter(g => {
      const seen = new Uint8Array(w * h), q = [sx, sy], goal = (Math.floor(P.gates[g].out[1]) - y0) * w + Math.floor(P.gates[g].out[0]) - x0;
      for (const o of GATES) if (o !== g) for (const [cx, cy] of [...P.gates[o].cells, ...P.gates[o].palCells]) seen[(cy - y0) * w + cx - x0] = 1;   // 다른 문과 그 목책 길목은 닫힌 셈(성벽과 목책 사이 둔덕으로 돌아오는 길도 치지 않는다)
      if (!free[sy * w + sx]) return true;
      seen[sy * w + sx] = 1;
      for (let i = 0; i < q.length; i += 2) { const x = q[i], y = q[i + 1]; if (y * w + x === goal) return false; for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + ax, ny = y + ay, k = ny * w + nx; if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen[k] || !free[k]) continue; seen[k] = 1; q.push(nx, ny); } }
      return true;
    });
  }
  // ── 17부 작업 4: 침공 물결 ──────────────────────────────────────────────
  // 문마다 종족이 정해져 있다(동=고블린, 북=해골, 남=야수, 서=오크). mix = [종, 몫] — 단계가 오르면 뒤쪽(센 종) 몫이 는다.
  const W = {
    total: [36, 48, 60, 75, 90],       // 단일 문 한 판의 마릿수(1~5단계). 양문이면 문마다 60%(NCInvasion.C.dualShare)
    batches: 3, gap: 14, burst: .35,   // 세 무리로 나눠 14초 간격, 한 무리 안에서는 0.35초에 한 마리
    cap: 150,                          // 지도 전체 살아 있는 몹이 이 수를 넘으면 내보내기를 미룬다(폰 초당 30장 상한 170 미만)
    sleepBeyond: 35,
    activeCap: 150,                    // v2.48v 38부: 침공 중 들판 무리 + 침공군 동시 활성 상한(폰 150~170)                   // 침공 중 성 한가운데에서 이 칸 수보다 먼 들판 몹은 쉰다
    tempDoor: .5, repairGold: 120, loseTruce: 300,   // v2.40h 뚫린 문: 임시 문짝 체력 비율 · 한 곳 수리비 · 패배 뒤 휴전(초)
    reward: { tokens: 2, gold: 150, mat: [3, 2], scroll: .2, streak: .1 },   // 승리 보상: 단계×2 증표 · 단계×150골드 · 종족 재료 3+단계×2 · 주문서 20% · 연승당 +10%
    structDmg: .12, structEvery: 1.5,  // 구조물(목책·성문)을 칠 때: 공격력의 12%, 1.5초마다
    mix: {
      east: [['goblin', 6], ['rockGob', 2], ['bomber', 1], ['wolfrider', 1]],
      north: [['skelSoldier', 6], ['skelarcher', 2], ['ghoul', 2]],
      south: [['wolf', 5], ['wilddog', 3], ['boar', 2], ['bigbear', 1]],
      west: [['orc', 6], ['orcSpear', 2], ['orcShield', 1], ['ogre', 1]],
    },
  };
  // 한 문의 물결 표: [{ at:초, kind }] (시간순). 같은 seed 면 같은 표. 센 종의 몫은 단계마다 15%씩 는다.
  function waveFor(gate, stage, share = 1, rand = Math.random) {
    const n = Math.max(3, Math.round(W.total[Math.max(1, Math.min(5, stage)) - 1] * share)), mix = W.mix[gate];
    const weights = mix.map(([k, w], i) => i === 0 ? w : w * (1 + .15 * (stage - 1))), sum = weights.reduce((a, b) => a + b, 0), out = [];
    for (let i = 0; i < n; i++) {
      let r = rand() * sum, k = 0; while (k < mix.length - 1 && (r -= weights[k]) > 0) k++;
      const b = Math.min(W.batches - 1, Math.floor(i * W.batches / n)), first = Math.ceil(b * n / W.batches);
      out.push({ at: b * W.gap + (i - first) * W.burst, kind: mix[k][0] });
    }
    return out;
  }
  // 침공 한 판(저장하지 않는다: 도중에 끄면 NCInvasion.save 가 그 문을 95점으로 되돌린다)
  // weak: 이번 주 마왕성에서 정복한 날개 방면(v2.48a 36부 2-1). 평시 침공(보복이 아닌)이면 그 문 물량 × weakShare
  function startRaid(P, st, rand = Math.random, weak = null) {
    const stage = NCInvasion.stageOf(st.defenseScore), share = st.attack.length > 1 ? NCInvasion.C.dualShare : 1;
    const weakShare = !st.retaliation && weak ? (window.DATA?.DEMON_RETALIATION?.weakShare ?? .7) : 1;
    P.raid = { t: 0, stage, queue: [], spawned: 0, killed: 0, total: 0, result: null };
    const RT = st.retaliation && window.DATA?.DEMON_RETALIATION;
    if (RT) {   // v2.48b 36부 4-2: 문당 선봉 30(그 문 종족, 5단계 물결 표) + 마왕군 38, 3차 물결 맨 앞에 대장 1기씩
      P.raid.stage = 5; P.raid.retaliation = true;
      st.attack.forEach((g, gi) => {
        const lead = waveFor(g, 5, RT.vanguard / W.total[4], rand), demons = [];
        for (const [k, n] of RT.mix) for (let i = 0; i < n; i++) demons.push(k);
        for (let i = demons.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)) % (i + 1); [demons[i], demons[j]] = [demons[j], demons[i]]; }
        const n = lead.length + demons.length, kinds = lead.map(w => w.kind).concat(demons);
        for (let i = 0; i < n; i++) { const b = Math.min(W.batches - 1, Math.floor(i * W.batches / n)), first = Math.ceil(b * n / W.batches);
          P.raid.queue.push({ at: b * W.gap + (i - first) * W.burst, kind: kinds[i], gate: g }); }
        P.raid.queue.push({ at: (W.batches - 1) * W.gap - .01, kind: RT.captainKinds[gi % RT.captainKinds.length], gate: g, captain: true });
      });
      P.raid.queue.sort((a, b) => a.at - b.at); P.raid.total = P.raid.queue.length;
      return P.raid;
    }
    for (const g of st.attack) for (const w of waveFor(g, stage, share * (weak?.[g] ? weakShare : 1), rand)) P.raid.queue.push({ at: w.at, kind: w.kind, gate: g });
    P.raid.queue.sort((a, b) => a.at - b.at); P.raid.total = P.raid.queue.length;
    return P.raid;
  }
  // env: { alive:지도 전체 살아 있는 몹 수, raiders:살아 있는 침공군 수, spawn(kind, gate, [x,y]) }. 돌려주는 값: null(계속) | 'win'
  function raidTick(P, dt, env) {
    const R = P.raid; if (!R || R.result) return R ? R.result : null;
    R.t += dt; let alive = env.alive;
    while (R.queue.length && R.queue[0].at <= R.t && alive < W.cap) {
      const q = R.queue.shift(), d = P.gates[q.gate], k = R.spawned++, side = (k % 5 - 2) * .8, back = (k % 3) * .9;
      env.spawn(q.kind, q.gate, [d.out[0] + d.dir[0] * back - d.dir[1] * side, d.out[1] + d.dir[1] * back + d.dir[0] * side]); alive++;
    }
    if (!R.queue.length && env.raiders === 0 && R.spawned > 0) R.result = 'win';
    return R.result;
  }
  // 침공군 한 마리의 다음 할 일(게임이 이대로 걷게·치게 한다). leg: 0 모이는 자리 → 1 목책 → 2 성문 → 3 내성문.
  // 돌려주는 값: { go:[x,y] } 걷기 | { hit:'palisade'|'gate', at:[x,y] } 치기 | { path:[x,y] } 성 안 길찾기로 내성문까지 | { breach:true } 내성문 닿음
  // v2.40m 침공군 m 이 상대 t 를 쫓아가도 되는가: 아직 서 있는 목책·성문 너머의 상대는 못 쫓는다(안티 20부 버그 2: 어그로가 끌리면 목책을 그냥 걸어 통과하던 것)
  function canChase(st, P, m, t) {
    const d = P.gates[m.ncRaid], o = ensure(st, P)[m.ncRaid], leg = m.ncLeg | 0, al = p => (p.x - d.x) * d.dir[0] + (p.y - d.y) * d.dir[1];
    // v2.40v 안티 22부 4: 행군 단계(leg)가 아니라 실제로 장벽의 어느 쪽에 있는지로 판정한다(싸우는 중에 세운 목책, 장벽 안쪽에서 바깥을 쫓는 경우 포함)
    if (o.pal.up && o.pal.hp > 0) { const pa = (d.pal[0] - d.x) * d.dir[0] + (d.pal[1] - d.y) * d.dir[1]; if ((al(m) > pa) !== (al(t) > pa - (al(m) > pa ? -.4 : .4))) return false; }
    if (o.hp > 0 && (al(m) > 0) !== (al(t) > (al(m) > 0 ? .4 : -.4))) return false;
    return true;
  }
  // ---- v2.40p 19부 작업 1·2: 경비병 4명. 저장하지 않는다(P.guards). 평소엔 문 옆 보초, 침공 때 공격 문 안쪽에 선다. ----
  const GUARD = { hp: .90, atk: .35, every: .8, range: 1.5, respawn: 20, run: 4.5, walk: 2.4, block: 3, engage: 1.6 };
  const guardBase = lv => ({ hp: 122 + 15 * (Math.max(1, lv | 0) - 1), atk: 14 + 2 * (Math.max(1, lv | 0) - 1) });   // 기사 기본 능력치(data.js CLASSES.knight)
  function initGuards(P, lv, walk, mul = 1) {   // v2.48c mul: 기념비 사기(체력·공격 ×1.15)
    const b = guardBase(lv), max = Math.round(b.hp * GUARD.hp * mul), atk = Math.max(1, Math.round(b.atk * GUARD.atk * mul)), ok = p => !walk || walk(p[0], p[1]);
    P.guardSpots = {};
    for (const g of GATES) {   // 문 안쪽 통로 입구 2자리 + 그 뒤 2자리(막힌 칸이면 앞자리 옆으로)
      const d = P.gates[g], [dx, dy] = d.dir, px = -dy, py = dx, at = (back, side) => [d.inside[0] - dx * back + px * side, d.inside[1] - dy * back + py * side];
      const cand = [at(0, -.55), at(0, .55), at(1.2, -.55), at(1.2, .55), at(.6, -1.5), at(.6, 1.5), at(-.8, -.55), at(-.8, .55)].filter(ok);
      P.guardSpots[g] = [0, 1, 2, 3].map(i => cand[i] || cand[i % Math.max(1, cand.length)] || d.inside.slice());
    }
    // v2.40t 주인 결정(24부 ①): 성문이 살아 있는 동안은 성문 바로 밖 전열(1.4칸, 그 뒤 2.4칸), 뚫리면 내성문 앞 길목
    P.guardOut = {};
    for (const g of GATES) {
      const d = P.gates[g], [dx, dy] = d.dir, px = -dy, py = dx, at = (out, side) => [d.x + dx * out + px * side, d.y + dy * out + py * side];
      const cand = [at(1.9, -.55), at(1.9, .55), at(2.9, -.55), at(2.9, .55), at(1.9, 0), at(2.9, 0), at(3.6, -.55), at(3.6, .55)].filter(ok);
      P.guardOut[g] = [0, 1, 2, 3].map(i => cand[i] || cand[i % Math.max(1, cand.length)] || P.guardSpots[g][i]);
    }
    { const k = P.keep, cand = []; for (let r = 1; r <= 4 && cand.length < 8; r++) for (let a = 0; a < 8; a++) { const p = [k[0] + Math.cos(a * Math.PI / 4) * r * .8, k[1] + Math.sin(a * Math.PI / 4) * r * .8]; if (ok(p)) cand.push(p); } P.guardKeepBy = {}; for (const g of GATES) { const d = P.gates[g], vx = d.x - k[0], vy = d.y - k[1], n = Math.hypot(vx, vy) || 1, ux = vx / n, uy = vy / n, c2 = []; for (const out of [3.2, 2.6, 3.8, 2.2]) for (const s of [-.6, .6, -1.7, 1.7]) { const p = [k[0] + ux * out - uy * s, k[1] + uy * out + ux * s]; if (ok(p)) c2.push(p); } P.guardKeepBy[g] = c2.length >= 4 ? c2.slice(0, 4) : null; }   // v2.40v 뚫린 문 쪽으로 3칸 나가 막는다(내성문 판정 1.6칸 밖)
    P.guardKeep = [0, 1, 2, 3].map(i => cand[i] || cand[0] || k.slice()); }
    P.guards = GATES.map((g, i) => ({ i, post: g, x: P.guardPosts[g][0], y: P.guardPosts[g][1], hp: max, max, atk, cd: 0, dead: 0, fx: -P.gates[g].dir[0], fy: -P.gates[g].dir[1], moving: false, hitT: -9, eng: 0, out: false, path: null, key: '' }));
    return P.guards;
  }
  // 공격 문이 하나면 4명 다, 둘이면 2명씩. focus(부 공격 문 집중)이면 둘째 문에 4명.
  // v2.40r(안티 22부): 양문이면 제 보초 자리에서 가까운 문으로 2명씩(성을 가로지르지 않게). guardFocus 1 = 첫째 문에 4명, 2 = 둘째 문에 4명.
  function guardGate(st, P, g) {
    const atk = st.attack || []; if (!atk.length) return null;
    if (atk.length === 1) return [atk[0], g.i];
    const f = st.guardFocus | 0; if (f) return [atk[f === 2 ? 1 : 0], g.i];
    const dist = (q, gate) => Math.hypot(P.guardPosts[q.post][0] - P.gates[gate].x, P.guardPosts[q.post][1] - P.gates[gate].y);
    const order = (P.guards || [g]).slice().sort((a, b) => (dist(a, atk[0]) - dist(a, atk[1])) - (dist(b, atk[0]) - dist(b, atk[1])) || a.i - b.i), k = Math.max(0, order.indexOf(g));
    return k < 2 ? [atk[0], k] : [atk[1], k - 2];
  }
  function guardGoal(st, P, g) {
    const a = guardGate(st, P, g); if (!a) return P.guardPosts[g.post];
    const o = st.gates && st.gates[a[0]];
    return !o || o.hp > 0 ? (P.guardOut || P.guardSpots)[a[0]][a[1]] : ((P.guardKeepBy && P.guardKeepBy[a[0]]) || P.guardKeep || P.guardSpots[a[0]])[g.i];
  }
  // env: { fight, deploy, lv, raiders:[], path(x0,y0,x1,y1)→[[x,y]…], hit(m, dmg, g), t }
  function tickGuards(st, P, dt, env = {}) {
    if (!P.guards) return [];
    for (const g of P.guards) {
      g.eng = 0; g.out = !!env.deploy;
      if (g.dead > 0) {
        if (!env.fight) { g.dead = 0; g.hp = g.max; g.x = P.guardPosts[g.post][0]; g.y = P.guardPosts[g.post][1]; g.path = null; }
        else if ((g.dead -= dt) <= 0) { g.dead = 0; g.hp = g.max; g.x = P.barracks[0]; g.y = P.barracks[1]; g.path = null; g.key = ''; }
        continue;
      }
      if (!env.deploy) g.hp = g.max;
      const goal = env.deploy ? guardGoal(st, P, g) : P.guardPosts[g.post];
      g.cd = Math.max(0, g.cd - dt); g.moving = false;
      let foe = null, fd = GUARD.range;
      if (env.deploy) for (const m of env.raiders || []) { if (m.dead || !(m.hp > 0)) continue; const q = Math.hypot(m.x - g.x, m.y - g.y); if (q < fd) { fd = q; foe = m; } }
      if (foe) {
        const q = Math.hypot(foe.x - g.x, foe.y - g.y) || 1; g.fx = (foe.x - g.x) / q; g.fy = (foe.y - g.y) / q;
        if (g.cd <= 0) { g.cd = GUARD.every; g.hitT = env.t || 0; env.hit?.(foe, g.atk, g); }
        continue;
      }
      const gd = Math.hypot(goal[0] - g.x, goal[1] - g.y);
      if (gd < .12) { if (!env.deploy) { const d = P.gates[g.post].dir; g.fx = -d[0]; g.fy = -d[1]; } else { const d = P.gates[(guardGate(st, P, g) || [g.post])[0]].dir; g.fx = d[0]; g.fy = d[1]; } continue; }
      const key = goal[0].toFixed(1) + ',' + goal[1].toFixed(1);
      if (g.key !== key || !g.path) { g.key = key; g.path = (env.path && env.path(g.x, g.y, goal[0], goal[1])) || []; }
      while (g.path.length && Math.hypot(g.path[0][0] - g.x, g.path[0][1] - g.y) < .25) g.path.shift();
      const to = g.path.length ? g.path[0] : goal, dx = to[0] - g.x, dy = to[1] - g.y, dd = Math.hypot(dx, dy) || 1, s = Math.min(dd, (env.deploy ? GUARD.run : GUARD.walk) * dt);
      const nx = g.x + dx / dd * s, ny = g.y + dy / dd * s;
      if (env.walk && !env.walk(nx, ny)) { g.path = null; g.key = ''; continue; }   // 길찾기가 실패해도 벽을 뚫고 걷지 않는다(다음 틱에 길을 다시 찾는다)
      g.x = nx; g.y = ny; g.fx = dx / dd; g.fy = dy / dd; g.moving = true;
    }
    return P.guards;
  }
  // 침공군 m 이 붙잡힐 경비병: 나와 있는 살아 있는 경비병 가운데 가장 가까운 한 명. 한 명이 동시에 붙잡는 수는 block 마리까지.
  function guardFoe(P, m, reach, maxD = 9) {
    let best = null, bd = Math.min(reach, maxD);
    for (const g of P.guards || []) { if (g.dead > 0 || !g.out) continue; const q = Math.hypot(g.x - m.x, g.y - m.y); if (q < bd && g.eng < GUARD.block) { bd = q; best = g; } }   // v2.40r 이미 붙어 있던 놈도 상한을 넘기지 못한다
    if (best) { best.eng++; m.ncGuard = best.i; } else m.ncGuard = null;
    return best;
  }
  function hurtGuard(P, g, dmg) { if (g.dead > 0) return 0; g.hp = Math.max(0, g.hp - Math.max(0, dmg)); if (g.hp <= 0) { g.dead = GUARD.respawn; g.path = null; } return g.hp; }
  const guardsUp = P => (P.guards || []).filter(g => !(g.dead > 0)).length;
  function raiderGoal(st, P, m) {
    const g = m.ncRaid, d = P.gates[g], o = ensure(st, P)[g], near = (p, r) => Math.hypot(m.x - p[0], m.y - p[1]) <= r;
    m.ncLeg ||= 0;
    if (m.ncLeg === 0) { if (!near(d.out, 2.2)) return { go: d.out }; m.ncLeg = 1; }
    if (m.ncLeg === 1) {
      const stop = [d.pal[0] + d.dir[0] * 1.1, d.pal[1] + d.dir[1] * 1.1];
      if (o.pal.up && o.pal.hp > 0) return near(stop, 1.6) ? { hit: 'palisade', at: d.pal } : { go: stop };
      if (!near(d.pal, 1.2)) return { go: d.pal }; m.ncLeg = 2;
    }
    if (m.ncLeg === 2) {
      const front = [d.x + d.dir[0] * 1.6, d.y + d.dir[1] * 1.6];
      if (o.hp > 0) return near(front, 1.7) ? { hit: 'gate', at: [d.x, d.y] } : { go: front };
      // 뚫린 문: 문 축에서 벗어나 있으면(문 옆 벽 앞에 몰려 있으면) 먼저 옆으로 걸어 문 길에 선 다음 들어간다
      const along = (m.x - d.x) * d.dir[0] + (m.y - d.y) * d.dir[1], ax = [d.x + d.dir[0] * along, d.y + d.dir[1] * along];
      if (along > -.5 && !near(ax, .6)) return { go: ax };
      if (!near(d.inside, 1.2)) return { go: d.inside }; m.ncLeg = 3;
    }
    return near(P.keep, 1.6) ? { breach: true } : { path: P.keep };
  }
  return { W, waveFor, startRaid, raidTick, raiderGoal, C, GATES, TURRET_SLOTS, plan, ensure, hitGate, hitPalisade, raisePalisade, dropPalisade, repair, settle, mend, brokenGates, canChase, guardGate, GUARD, guardBase, initGuards, guardGoal, tickGuards, guardFoe, hurtGuard, guardsUp, barrierAt, tick, pathCheck };
})();
