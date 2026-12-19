// v2.41b 전 맵 순회 시험 · v2.41d 순간이동 대신 구석구석 걸어서(만렙)(주인 텔레그램 5556·5557, 2026-12-17): 모험가 한 명이 갈 수 있는 땅을 모두 돌며
// 땅마다 구석구석(4x4 지점) 순간이동 → 자동 사냥으로 싸우기 → 다음 지점 쪽으로 걸어 보기를 하면서 오류·벽 위 걷기·멈춤·느림을 적는다.
// 시작 전에 저장(localStorage)을 통째로 sessionStorage 에 떠 두고, 끝나면(또는 도중에 꺼져도 다음에 켤 때) 원래대로 되돌린다.
// 이 파일은 game.js 보다 먼저 읽혀야 한다(되돌리기가 저장을 읽기 전에 끝나야 하므로).
window.MAP_TOUR = (() => {
  'use strict';
  const VER = 'v2.54c';   // 보고서·진행 줄에 찍어 폰이 옛 파일을 쓰는지 알아보기
  const RBOX = 'rp_tour_box';   // v2.48m 꺼지기 직전 기록(5초마다)
  const BK = 'rp_tour_backup', RF = 'rp_tour_restore', RP = 'rp_tour_report', RPART = 'rp_tour_partial', RST = 'rp_tour_state', RNEXT = 'rp_tour_next';
  let resumeState = null, resumeCrashed = false;   // v2.41i 땅마다 페이지를 새로 열어 메모리를 비우고 이어 돈다(폰이 첫 땅 끝에서 꺼짐, 주인 2026-12-17)
  const ss = window.sessionStorage, ls = window.localStorage;
  const G = () => window.GAME, S = () => G()?.S;
  // ---- 1) 되돌리기: 이 파일이 읽히자마자(게임이 저장을 읽기 전) ----
  (function restoreAtBoot() {
    let b = null; try { b = ss && JSON.parse(ss.getItem(BK) || 'null'); } catch (_) {}
    if (!b || !b.data) return;
    try {   // 이어 돌기: 순회가 일부러 새로 열었거나(RNEXT) 도중에 꺼졌으면(상태만 있음) 저장을 되돌리지 않고 다음 땅부터 이어 간다
      const stTxt = ss.getItem(RST);
      if (stTxt && !ss.getItem(RF)) {
        const st = JSON.parse(stTxt); resumeCrashed = !ss.getItem(RNEXT); ss.removeItem(RNEXT);
        if (resumeCrashed) { st.crashes = (st.crashes || 0) + 1;
          if (st.reg && st.reg.id === st.list[st.idx] && !st.reg.crashed) st.reg.crashed = true;   // 같은 땅에서 처음 꺼졌으면 그 자리부터 한 번 더
          else { st.skipped = st.reg ? st.reg.id : st.list[st.idx]; st.idx++; st.reg = null; } }
        if (st.crashes <= 6 && st.idx < st.list.length) { resumeState = st; return; }
      }
    } catch (e) { console.warn('순회 이어 돌기 읽기 실패', e); }
    try {
      ls.clear();
      for (const k of Object.keys(b.data)) ls.setItem(k, b.data[k]);
      const part = ss.getItem(RPART);
      if (part && !ss.getItem(RF)) ss.setItem(RP, '⚠ 순회 도중에 페이지가 꺼졌다가 다시 켜졌어요(폰이 메모리 부족으로 닫았을 수 있음). 꺼지기 직전까지 적힌 내용:\n\n' + part);
      ss.removeItem(BK); ss.removeItem(RF); ss.removeItem(RPART); ss.removeItem(RST); ss.removeItem(RNEXT);
    } catch (e) { console.warn('순회 저장 되돌리기 실패', e); }
  })();
  function backup() {
    const o = {};
    for (let i = 0; i < ls.length; i++) { const k = ls.key(i); o[k] = ls.getItem(k); }
    ss.setItem(BK, JSON.stringify({ at: Date.now(), data: o }));   // 용량이 모자라면 여기서 던진다 → 시작하지 않는다
  }
  // ---- 2) 순회 ----
  const CFG = { spacing: 18, touch: 4, engage: 4, fightMax: 6, stuck: 6, legMax: 90, regionMax: 10800, hpFloor: .35, slowMs: 60, manyMobs: 170, budgetMs: 24, maxSub: 8, reloadEvery: 60 };   // v2.41k 폰이 120걸음 안에도 꺼져서 60으로   // v2.41j 한 땅 안에서도 120번 걸을 때마다 페이지를 새로 열어 메모리를 비운다
  let run = null;
  const landCount = () => regionsToVisit().filter(id => id !== '@demon').length;
  const regionsToVisit = () => { const W = G().D.WORLD_REGIONS, legacy = ['basin', 'steppe', 'plateau', 'waste', 'taiga', 'swamp'];
    if (CFG.only) return CFG.only.filter(id => W[id] || id === '@demon');   // 시험용
    return Object.values(W).filter(r => legacy.includes(r.id) || r.meadow).map(r => r.id).concat(G().qaDemonJump ? ['@demon'] : []); };   // v2.48i 주인: 마왕성까지 다 돌게
  const frame = () => new Promise(r => { let done = false; const f = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 60); });   // 화면이 안 그려질 때(가려진 창)도 멈추지 않게
  async function frames(n) { for (let i = 0; i < n; i++) await frame(); }
  function note(kind, text, extra) {
    if (!run) return;
    const key = run.region + '|' + kind + '|' + (extra ?? text);
    const hit = run.seen.get(key); if (hit) { hit.n++; return; }
    const it = { region: run.regionName, kind, text, n: 1 }; run.seen.set(key, it); run.issues.push(it);
    if (run.issues.length > 400) run.issues.length = 400;
  }
  function hookErrors() {
    const onErr = e => note('오류', String(e.message || e.reason || e).slice(0, 160) + (e.filename ? ' @' + e.filename.split('/').pop() + ':' + e.lineno : ''));
    const onRej = e => note('오류', 'promise: ' + String(e.reason?.message || e.reason).slice(0, 160));
    const ce = console.error; console.error = (...a) => { note('console.error', a.map(String).join(' ').slice(0, 160)); return ce.apply(console, a); };
    addEventListener('error', onErr); addEventListener('unhandledrejection', onRej);
    return () => { removeEventListener('error', onErr); removeEventListener('unhandledrejection', onRej); console.error = ce; };
  }
  function nearestWalk(x, y, r = 10) {
    const g = G(); if (g.dev.walkable(x, y)) return [x, y];
    for (let d = 1; d <= r; d++) for (let a = 0; a < 16; a++) { const px = x + Math.cos(a * Math.PI / 8) * d, py = y + Math.sin(a * Math.PI / 8) * d; if (g.dev.walkable(px, py)) return [Math.floor(px) + .5, Math.floor(py) + .5]; }
    return null;
  }
  function escapeFrom(px, py) {   // v2.41i 문·입구에서 떨어진 자리(몇 걸음 전 자리가 너무 가까우면 6~14칸 둘레에서 걸을 수 있는 칸)
    for (const t of (run.trail || [])) if (Math.hypot(t[0] - px, t[1] - py) >= 5) return t;
    const g = G();
    for (let d = 6; d <= 14; d += 2) for (let a = 0; a < 16; a++) { const x = px + Math.cos(a * Math.PI / 8) * d, y = py + Math.sin(a * Math.PI / 8) * d; if (g.dev.walkable(x, y)) return [Math.floor(x) + .5, Math.floor(y) + .5]; }
    return [px, py];
  }
  function keepAlive(p) {
    if (p.dead) { note('쓰러짐', '순회 중 쓰러짐(체력 바닥 유지가 못 막음)'); p.dead = false; }
    if (p.hp < p.maxhp * CFG.hpFloor) { p.hp = Math.ceil(p.maxhp * CFG.hpFloor); run.saves++; }
    if (p.inv && (p.inv.red | 0) < 60) p.inv.red = 99;
  }
  // 한 시뮬 걸음 + 검사
  function step(p, dt) {
    const g = G(), s = S(), t0 = performance.now();
    const pv = s.world.localActor, px = pv.x, py = pv.y;
    g.update(dt);
    const ms = performance.now() - t0;
    run.simT += dt;
    if (ms > run.worstMs) run.worstMs = ms;
    if (ms > CFG.slowMs) note('느림', '한 걸음 계산 ' + Math.round(ms) + 'ms 넘음', 'slow');
    const q = s.world.localActor || p;
    if (!Number.isFinite(q.x) || !Number.isFinite(q.y)) { note('위치 오류', '좌표가 숫자가 아님'); return q; }
    // v2.41d 걷다가 보스 문을 밟으면 보스전이 열린다 → 적고 닫은 뒤 원래 자리로, 그 둘레는 건너뜀
    // v2.41e 땅 출구·성 안(마을 화면)·건물 안으로 들어가 다른 맵이 되면 → 적고 이 땅으로 되돌아와 몇 걸음 전 자리로, 그 둘레는 건너뜀
    const bigJump = !run.tp && Math.hypot(q.x - px, q.y - py) > 30;   // 같은 배열을 다시 채워 쓰는 맵도 있어 크기·큰 튐으로도 본다
    if (run.mapRef && !s.world.horde && (g.tiles.length !== run.mapRef || s.region !== run.regionKey || s.townScreen || q.interior || bigJump)) {
      const back = escapeFrom(px, py);
      const what = (s.pass ? '바람 고개 · ' : s.cave ? '동굴 · ' : s.tower ? '탑 · ' : '') + (s.townScreen ? '성/마을 화면으로 들어감' : q.interior ? '건물 안으로 들어감' : s.region !== run.regionKey ? '다른 땅(' + (g.D.WORLD_REGIONS[s.region]?.name || s.region) + ')으로 넘어감' : '다른 맵(' + g.tiles.length + '칸, (' + Math.floor(q.x) + ',' + Math.floor(q.y) + '))으로 넘어감');
      note('맵 바뀜', '(' + Math.floor(px) + ',' + Math.floor(py) + ') 근처에서 ' + what + '(출구·문이면 정상, 되돌아와 건너뜀)', 'map' + Math.floor(px / 8) + ',' + Math.floor(py / 8));
      const mode = s.pass ? '바람 고개' : s.cave ? '동굴' : s.tower ? '탑' : s.raid ? '레이드' : s.boss ? '보스' : '';
      try { if (s.townScreen) g.exitTown(true); if (q.interior) q.interior = null; if (s.pass) g.dev.exitPass(1); if (s.cave && g.exitCave) g.exitCave(false); if (s.tower) g.dev.endTower(false); } catch (e) { note('되돌아오기 오류', mode + ' 나오기: ' + String(e.message || e).slice(0, 120)); }
      if (g.tiles.length !== run.mapRef || S().region !== run.regionKey || bigJump) { try { window.DEV_PANEL.goRegion(run.region); if (g.tiles.length !== run.mapRef) { window.DEV_PANEL.goRegion(run.region === 'steppe' ? 'waste' : 'steppe'); window.DEV_PANEL.goRegion(run.region); } } catch (e) { note('되돌아오기 오류', String(e.message || e).slice(0, 120)); }   // 고향(하위 맵)에선 같은 땅으로 가기가 안 먹어 다른 땅을 한 번 거친다
        if (g.tiles.length !== run.mapRef) note('되돌아오기 오류', '되돌아온 맵 크기가 다름 ' + g.tiles.length, 'backsize'); run.regionKey = S().region; }
      const a = S().world.localActor; a.x = back[0]; a.y = back[1]; a.target = a.moveTo = a.path = null; (run.avoid ||= []).push([px, py]); run.bossHit = true; run.tp = true; return a; }
    if (s.world.horde) {   // 동굴 입구를 밟으면 동굴로 들어간다 → 적고 나와서 몇 걸음 전 자리로, 그 둘레는 건너뜀
      const back = escapeFrom(px, py);
      note('동굴 입구', '(' + Math.floor(px) + ',' + Math.floor(py) + ') 근처 동굴 입구로 들어감(정상 동작, 나와서 건너뜀)', 'cave' + Math.floor(px / 8) + ',' + Math.floor(py / 8));
      try { g.dev.leaveHordeCave(q, s.world, false); } catch (e) { note('동굴 나오기 오류', String(e.message || e).slice(0, 120)); }
      const a = s.world.localActor; a.x = back[0]; a.y = back[1]; a.target = a.moveTo = a.path = null; (run.avoid ||= []).push([px, py]); run.bossHit = true; run.tp = true; return a; }
    if (!(run.n = (run.n || 0) + 1) || run.n % 15 === 0) { (run.trail ||= []).push([q.x, q.y]); if (run.trail.length > 6) run.trail.shift(); }
    if (s.steppeFight) { note('보스 문', '(' + Math.floor(px) + ',' + Math.floor(py) + ') 근처를 밟아 보스전이 열림(정상 동작, 닫고 건너뜀)', 'boss' + Math.floor(px / 8) + ',' + Math.floor(py / 8));
      try { g.dev.endSteppeChief(false); } catch (e) { note('보스 닫기 오류', String(e.message || e).slice(0, 120)); }
      const bk = escapeFrom(px, py); q.x = bk[0]; q.y = bk[1]; q.target = q.moveTo = q.path = null; (run.avoid ||= []).push([px, py]); run.bossHit = true; run.tp = true; return q; }
    if (!run.tp && Math.hypot(q.x - px, q.y - py) > 6) note('튐', '한 걸음에 ' + Math.round(Math.hypot(q.x - px, q.y - py)) + '칸 이동: (' + Math.floor(px) + ',' + Math.floor(py) + ') → (' + Math.floor(q.x) + ',' + Math.floor(q.y) + ')', 'jump' + Math.floor(px / 8) + ',' + Math.floor(py / 8));
    run.tp = false;
    if (!s.townScreen && !q.interior && !s.cave && !g.dev.walkable(q.x, q.y)) note('벽 위', '못 가는 칸 위에 서 있음 (' + Math.floor(q.x) + ',' + Math.floor(q.y) + ')', Math.floor(q.x / 4) + ',' + Math.floor(q.y / 4));
    const mobs = (s.mons || []).filter(m => !m.dead).length; if (mobs > run.maxMobs) run.maxMobs = mobs;
    if (mobs > CFG.manyMobs) note('몹 많음', '살아 있는 몹 ' + mobs + '마리(상한 ' + CFG.manyMobs + ')', 'many');
    keepAlive(q);
    return q;
  }
  // 프레임마다 시간 예산 안에서 여러 걸음 돌린다(게임 자체 프레임과 별도로)
  async function simFor(sec, each) {
    let left = sec;
    while (left > 0 && run && !run.stop) {
      await frame();
      const t0 = performance.now(); let n = 0;
      while (left > 0 && n < CFG.maxSub && performance.now() - t0 < CFG.budgetMs) {
        const p = step(S().world.localActor, 1 / 30); left -= 1 / 30; n++;
        if (each && each(p) === false) return;
      }
      panel();
    }
  }
  // v2.41d 주인(텔레그램): 순간이동 말고, 오래 걸려도 땅 하나하나를 구석구석 실제로 걸어서 돌아보기. 만렙 모험가로.
  // 땅마다: 도착 칸에서 걸을 수 있는 칸을 넘쳐 채우기(BFS)로 '닿는 칸'을 구하고, SP칸 바둑판마다 닿는 칸 하나를 들를 곳으로 삼는다.
  // 가장 가까운 안 들른 곳으로 게임 길찾기(moveTo)로 걸어가며, 몹이 가까이 오면 붙잡아 싸운다(자동 전투).
  async function visitRegion(id) {
    const g = G(), W = g.D.WORLD_REGIONS;
    run.region = id; run.regionName = W[id].name; run.point = 0; run.points = 0; run.pct = 0; panel(true);
    const rr = run.resumeReg && run.resumeReg.id === id ? run.resumeReg : null; run.resumeReg = null;
    run.reg = { id, keys: rr ? rr.keys.slice() : [], crashed: rr ? !!rr.crashed : false, kills: rr ? rr.kills : 0, fights: rr ? rr.fights : 0, sim: rr ? rr.sim : 0, saves: rr ? rr.saves : 0, mobs: rr ? rr.mobs : 0, ms: rr ? rr.ms : 0, x: rr ? rr.x : null, y: rr ? rr.y : null };
    try { saveState(run.idx, run.reg); } catch (_) {}   // 이 땅에서 꺼지면 다음에 켤 때 이 자리부터 한 번(두 번째면 다음 땅)
    let msg = '';
    try { msg = window.DEV_PANEL.goRegion(id); } catch (e) { note('이동 오류', String(e.message || e).slice(0, 160)); return; }
    if (/불가|사용/.test(msg || '')) { note('이동 실패', msg); return; }
    await frames(20);
    run.mapRef = g.tiles.length; run.regionKey = S().region; run.trail = []; run.avoid = [];
    let p = S().world.localActor; const kills0 = p.kills || 0, saves0 = run.saves, sim0 = run.simT;
    // (run.reg 는 아래에서 만든 뒤 앞서 쌓인 값을 *0acc 로 둔다)
    const N = g.tiles.length || 64, wk = (x, y) => g.dev.walkable(x + .5, y + .5);
    // 1) 닿는 칸 넘쳐 채우기
    const reach = new Uint8Array(N * N), q = new Int32Array(N * N); let qh = 0, qt = 0, total = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (wk(x, y)) total++;
    const sx = Math.floor(p.x), sy = Math.floor(p.y);
    if (!wk(sx, sy)) note('벽 위', '도착 칸이 못 가는 칸 (' + sx + ',' + sy + ')', 'arrive');
    const seed = wk(sx, sy) ? [sx, sy] : (nearestWalk(p.x, p.y) || []).map(Math.floor);
    if (seed.length) { reach[seed[1] * N + seed[0]] = 1; q[qt++] = seed[1] * N + seed[0]; }
    while (qh < qt) { const c = q[qh++], x = c % N, y = (c / N) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue; const k = ny * N + nx; if (!reach[k] && wk(nx, ny)) { reach[k] = 1; q[qt++] = k; } } }
    const nReach = qt;
    if (total - nReach > Math.max(30, total * .03)) {   // 따로 떨어진 섬(못 닿는 걸을 칸) 몇 군데 적기
      const seen = new Uint8Array(N * N); let islands = 0;
      for (let y = 0; y < N && islands < 6; y += 2) for (let x = 0; x < N && islands < 6; x += 2) { const k = y * N + x; if (reach[k] || seen[k] || !wk(x, y)) continue;
        let h = 0, t = 0; q[t++] = k; seen[k] = 1; while (h < t) { const c = q[h++], cx = c % N, cy = (c / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue; const kk = ny * N + nx; if (!seen[kk] && !reach[kk] && wk(nx, ny)) { seen[kk] = 1; q[t++] = kk; } } }
        if (t >= 20) { islands++; note('못 닿는 구역', '걸을 수 있는데 도착 칸에서 못 가는 덩어리 ' + t + '칸 (' + x + ',' + y + ' 근처)', 'isl' + x + ',' + y); } }
    }
    // 2) 들를 곳: SP칸 바둑판마다 닿는 칸 하나(가운데에 가장 가까운 것)
    const SP = CFG.spacing, B = Math.ceil(N / SP), wp = [];
    for (let by = 0; by < B; by++) for (let bx = 0; bx < B; bx++) { const cx = bx * SP + SP / 2, cy = by * SP + SP / 2; let best = null, bd = 1e9;
      for (let y = by * SP; y < Math.min(N, by * SP + SP); y++) for (let x = bx * SP; x < Math.min(N, bx * SP + SP); x++) if (reach[y * N + x]) { const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; best = [x + .5, y + .5]; } }
      if (best) wp.push({ x: best[0], y: best[1], done: false }); }
    run.points = wp.length; run.reg.kills0acc = run.reg.kills; run.reg.sim0acc = run.reg.sim; run.reg.saves0acc = run.reg.saves;
    const markNear = (x, y) => { for (const w of wp) if (!w.done && Math.abs(w.x - x) < CFG.touch && Math.abs(w.y - y) < CFG.touch) { w.done = true; run.point++; } };
    const wkey = w => Math.floor(w.x) + ',' + Math.floor(w.y);
    if (run.reg.keys.length) { const ks = new Set(run.reg.keys); for (const w of wp) if (ks.has(wkey(w))) { w.done = true; run.point++; }
      if (run.reg.x != null) { const nw = nearestWalk(run.reg.x, run.reg.y); if (nw) { run.tp = true; p.x = nw[0]; p.y = nw[1]; p.path = p.moveTo = p.target = null; } }
      run.maxMobs = Math.max(run.maxMobs, run.reg.mobs); run.worstMs = Math.max(run.worstMs, run.reg.ms); }
    markNear(p.x, p.y);
    let fails = 0, kills = 0, fights = run.reg.fights, legsHere = 0;   Object.assign((p.regions ||= {})[id] ||= {}, { open: true, arrived: true, campFound: true }); const limit = run.simT + CFG.regionMax - run.reg.sim;
    while (!run.stop && run.simT < limit) {
      p = S().world.localActor;
      const regNow = () => Object.assign(run.reg, { keys: wp.filter(w => w.done).map(wkey), kills: run.reg.kills0acc + (p.kills || 0) - kills0, fights, sim: run.reg.sim0acc + run.simT - sim0, saves: run.reg.saves0acc + run.saves - saves0, mobs: run.maxMobs, ms: Math.round(run.worstMs), x: p.x, y: p.y });
      if (++legsHere >= CFG.reloadEvery && wp.some(w => !w.done)) { try { regNow(); ss.setItem(RPART, reportText(true)); saveState(run.idx, run.reg); ss.setItem(RNEXT, '1'); run.reloadNow = true; return; } catch (_) {} }
      if (++run.legs % 10 === 0) { try { regNow(); ss.setItem(RPART, reportText(true)); saveState(run.idx, run.reg); } catch (_) {} const dr = g.drops; if (dr && dr.length > 150) { run.dropsCleared += dr.length; dr.length = 0; } }
      let goal = null, gd = 1e9; for (const w of wp) if (!w.done) { const d = (w.x - p.x) ** 2 + (w.y - p.y) ** 2; if (d < gd) { gd = d; goal = w; } }
      if (!goal) break;
      run.pct = Math.round(100 * run.point / Math.max(1, wp.length));
      const fp0 = g.dev.findPath ? g.dev.findPath(p.x, p.y, goal.x, goal.y, 2) : null; if (fp0 && !fp0.length && Math.hypot(goal.x - p.x, goal.y - p.y) > 3) note('길찾기 실패', '이어진 칸인데 길찾기가 못 찾음: (' + Math.floor(p.x) + ',' + Math.floor(p.y) + ') → (' + Math.floor(goal.x) + ',' + Math.floor(goal.y) + ')', 'pf' + Math.floor(goal.x / 16) + ',' + Math.floor(goal.y / 16));
      p.target = null; p.moveTo = { x: goal.x, y: goal.y };
      let lastP = null, best = Math.hypot(goal.x - p.x, goal.y - p.y), since = 0, fightT = 0, cool = 0, arrived = false;
      const ignore = run.ignore || (run.ignore = new WeakSet());
      await simFor(CFG.legMax, c => {
        markNear(c.x, c.y);
        if (run.bossHit) { run.bossHit = false; for (const w of wp) if (!w.done && run.avoid.some(([ax, ay]) => Math.hypot(w.x - ax, w.y - ay) < 6)) { w.done = true; run.point++; } arrived = true; return false; }
        if (goal.done) { arrived = true; return false; }
        // 자동 전투: 몹이 가까이 오면 그 자리에서 자동 사냥을 켜 싸우고, 다 잡거나 CFG.fightMax초가 지나면 끄고 다시 걷는다
        if (fightT > 0) {
          fightT += 1 / 30;
          const near = (S().mons || []).some(m => !m.dead && m.hp > 0 && (m.x - c.x) ** 2 + (m.y - c.y) ** 2 < CFG.engage ** 2);
          if (!near || fightT > CFG.fightMax) { try { window.AutoHunt.stop(c, S().world, g.huntApi()); } catch (_) {} fightT = 0; cool = 3; c.target = null; c.moveTo = { x: goal.x, y: goal.y }; }
          since = 0; return;
        }
        if (cool > 0) cool -= 1 / 30;
        else if ((S().mons || []).some(m => !m.dead && m.hp > 0 && (m.x - c.x) ** 2 + (m.y - c.y) ** 2 < CFG.engage ** 2)) {
          let ok = false, why = ''; try { why = window.AutoHunt.canStart(c, g.huntApi()) || ''; ok = window.AutoHunt.start(c, S().world, g.huntApi(), 'here'); } catch (e) { note('자동 사냥 오류', String(e.message || e).slice(0, 160)); }
          if (ok) { fightT = 1 / 30; fights++; since = 0; return; }
          note('자동 사냥', '자동 사냥을 못 켬' + (why ? ': ' + why : ''), 'ahoff'); cool = 20;
        }
        const d = Math.hypot(goal.x - c.x, goal.y - c.y);
        // v2.41j 긴 절벽을 돌아가면 한동안 목표에서 멀어진다 → 가까워지지 않아도 실제로 움직이고 있으면 막힘 아님
        if (d < best - .3) { best = d; since = 0; } else if (!lastP || Math.hypot(c.x - lastP[0], c.y - lastP[1]) > .6) { lastP = [c.x, c.y]; since = 0; } else since += 1 / 30;
        if (!c.moveTo && !c.path && d > 1) c.moveTo = { x: goal.x, y: goal.y };
        if (since > CFG.stuck) return false;
      });
      try { window.AutoHunt.stop(S().world.localActor, S().world, g.huntApi()); } catch (_) {}
      if (run.stop) break;
      p = S().world.localActor;
      if (!arrived && !goal.done) {
        goal.done = true; run.point++; fails++;
        note('막힘', '(' + Math.floor(p.x) + ',' + Math.floor(p.y) + ')에서 (' + Math.floor(goal.x) + ',' + Math.floor(goal.y) + ')로 ' + CFG.stuck + '초 넘게 못 다가감', Math.floor(goal.x / 12) + ',' + Math.floor(goal.y / 12));
        if (fails >= 3) {   // 세 번 내리 막히면 다음 곳 근처로 옮겨 놓고 계속
          let nx = null, nd = 1e9; for (const w of wp) if (!w.done) { const d = (w.x - p.x) ** 2 + (w.y - p.y) ** 2; if (d < nd) { nd = d; nx = w; } }
          if (nx) { run.tp = true; p.x = nx.x; p.y = nx.y; p.path = p.moveTo = p.target = null; note('옮겨 놓음', '세 번 내리 막혀 (' + Math.floor(nx.x) + ',' + Math.floor(nx.y) + ')로 옮겨 계속', 'tp' + Math.floor(nx.x / 24) + ',' + Math.floor(nx.y / 24)); }
          fails = 0;
        }
      } else fails = 0;
    }
    if (run.simT >= limit) note('시간 다 됨', '한 땅 ' + Math.round(CFG.regionMax / 60) + '분(게임 시간)을 넘겨 ' + run.point + '/' + wp.length + '곳에서 멈춤');
    const p1 = S().world.localActor;
    run.done.push({ name: run.regionName, pts: run.point + '/' + wp.length, reach: nReach + '/' + total, kills: run.reg.kills0acc + (p1.kills || 0) - kills0, fights, saves: run.reg.saves0acc + run.saves - saves0, mins: ((run.reg.sim0acc + run.simT - sim0) / 60).toFixed(1), mobs: run.maxMobs, ms: Math.round(run.worstMs) });
    run.maxMobs = 0; run.worstMs = 0; run.mapRef = null;
  }
  // v2.48i 마왕성 한 바퀴: '마왕성까지 바로(외성)'로 야영지에 선 뒤 자동 사냥을 켜 두면 외성 → 네 날개 → 내성 → 왕좌까지 스스로 돌고,
  // 새 성이면 마왕 토벌 뒤 보복 역침공을 막으러 본성에 다녀온다. 위 step()은 던전에 들어가면 바로 빼내므로 여기선 g.update 만 돌리며 오류·느림·쓰러짐을 적는다.
  async function visitDemon() {
    const g = G(), id = '@demon', T0 = run.simT, LIMIT = 100 * 60;   // 시험 장비로 외성~왕좌 약 47분(게임 시간) + 보복
    run.region = id; run.regionName = '마왕성(외성·날개·내성·왕좌·보복)'; run.point = 0; run.points = 5; run.pct = 0; panel(true);
    run.reg = { id, keys: [], crashed: !!(run.resumeReg && run.resumeReg.id === id && run.resumeReg.crashed) }; run.resumeReg = null;
    try { saveState(run.idx, run.reg); } catch (_) {}
    let ok = false; try { ok = g.qaDemonJump('outer'); } catch (e) { note('마왕성', '시작 오류: ' + String(e.message || e).slice(0, 160)); }
    if (!ok) { note('마왕성', '야영지로 못 감'); return; }
    await frames(20);
    let p = S().world.localActor;
    try { g.dispatch({ type: 'autoHunt', actorId: p.id, op: 'start', route: 'sweep', homeRed: 5 }); } catch (e) { note('마왕성', '자동 사냥 오류: ' + String(e.message || e).slice(0, 160)); }
    if (!p.autoHunt?.on) { note('마왕성', '야영지에서 자동 사냥을 못 켬' + (p.autoHunt?.why ? ': ' + p.autoHunt.why : '')); return; }
    const ds = () => g.siegeState(p), r0 = { ...ds().retaliation }, nc = !!g.retalStatus?.().newCastle;
    const marks = [['외성', () => ds().outer.cleared], ['네 날개', () => ['north', 'west', 'east', 'south'].every(k => ds().wings[k])], ['내성', () => ds().inner.cleared], ['왕좌', () => ds().throne.cleared],
      ['보복', () => !nc || (ds().retaliation.wins + ds().retaliation.losses) > (r0.wins + r0.losses)]];
    if (!nc) note('마왕성', '새 성이 꺼져 있어 보복 역침공은 건너뜀(본부 시험 줄의 새 성을 켜면 같이 돎)', 'nonc');
    const seen = new Set(), times = []; let lastProg = run.simT, done = 0, deaths = 0, maxAct = 0;
    while (!run.stop && run.simT - T0 < LIMIT) {
      await frame();
      const t0 = performance.now(); let n = 0;
      while (n < CFG.maxSub && performance.now() - t0 < CFG.budgetMs) {
        const s0 = performance.now(); g.update(1 / 30); const ms = performance.now() - s0; run.simT += 1 / 30; n++;
        if (ms > run.worstMs) run.worstMs = ms; if (ms > CFG.slowMs) note('느림', '한 걸음 계산 ' + Math.round(ms) + 'ms 넘음', 'slowD');
        p = S().world.localActor; const c = S().world.horde?.cave;
        const where = c?.dungeon || S().region; if (where !== run.demonAt) { run.demonAt = where; lastProg = run.simT; }   // 던전을 옮겨 다니면 진전으로 본다(날개 4곳은 한꺼번에 표시돼서)
        if (c?.dungeon) seen.add(c.dungeon); maxAct = Math.max(maxAct, S().world.horde?.active || 0);
        if (p.dead) deaths++;
        keepAlive(p);
      }
      const now = marks.filter(([, f]) => { try { return f(); } catch (_) { return false; } }).length;
      if (now > done) { for (let i = done; i < now; i++) times.push(marks[i][0] + ' ' + Math.round((run.simT - T0) / 60) + '분'); done = now; lastProg = run.simT; }
      run.point = done; run.pct = Math.round(100 * done / marks.length); panel();
      if (done >= marks.length) break;
      if (!p.autoHunt?.on) { note('마왕성', marks[done][0] + ' 차례에 자동 사냥이 꺼짐' + (p.autoHunt?.why ? ': ' + p.autoHunt.why : ''), 'off' + done); break; }
      if (run.simT - lastProg > 15 * 60) { note('막힘', '마왕성 ' + marks[done][0] + ' 차례에서 15분(게임 시간) 넘게 진전 없음 · 지금 ' + (S().world.horde?.cave?.dungeon || S().region), 'dstuck' + done); break; }
    }
    if (run.simT - T0 >= LIMIT) note('시간 다 됨', '마왕성 100분(게임 시간)을 넘겨 ' + done + '/' + marks.length + '에서 멈춤');
    if (deaths) note('쓰러짐', '마왕성에서 ' + deaths + '번 쓰러질 뻔(체력 받쳐줌)', 'ddead');
    try { window.AutoHunt.stop(S().world.localActor, S().world, g.huntApi()); } catch (_) {}
    run.done.push({ name: run.regionName, pts: done + '/' + marks.length + (times.length ? ' (' + times.join(', ') + ')' : ''), reach: '던전 ' + [...seen].length + '곳', kills: '-', fights: '-', saves: run.saves, mins: ((run.simT - T0) / 60).toFixed(1), mobs: maxAct, ms: Math.round(run.worstMs) });
    run.maxMobs = 0; run.worstMs = 0;
  }
  // v2.51h 던전 순회(주인 텔레그램 5780·5782): 던전마다 바로 들어가 자동 사냥으로 빠르게 끝까지 훑으며 층마다 맵을 검사한다
  //   층마다: 바닥 칸이 들어온 자리에서 다 이어지는지(섬)·계단 칸에 닿는지 · 걷는 중: 벽 위·막힘·느림·쓰러짐·오류
  const dungeonList = () => { try { return G().qaDungeonList?.() || []; } catch (_) { return []; } };
  const dungeonName = key => { const c = window.CaveRooms?.config?.[key]; return c?.name || ({ cave: '분지 고블린 굴', den: '분지 늑대 굴', mine: '분지 폐광', crypt: '분지 지하 묘지' })[key] || key; };
  function floorCheck(c, p, key) {
    const T = c.map.tiles, W = c.map.width, H = c.map.height, fl = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !!T[y]?.[x] && T[y][x] !== 'wall';
    let total = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (fl(x, y)) total++;
    const sx = Math.floor(p.x), sy = Math.floor(p.y), tag = '층 ' + c.depth;
    if (!fl(sx, sy)) note('벽 위', tag + ' 들어온 자리가 바닥이 아님 (' + sx + ',' + sy + ')', key + 'in' + c.depth);
    const seen = new Uint8Array(W * H), q = []; let n = 0;
    const st = fl(sx, sy) ? [sx, sy] : (() => { for (let d = 1; d < 6; d++) for (let a = 0; a < 8; a++) { const x = Math.floor(p.x + Math.cos(a * Math.PI / 4) * d), y = Math.floor(p.y + Math.sin(a * Math.PI / 4) * d); if (fl(x, y)) return [x, y]; } return null; })();
    if (st) { seen[st[1] * W + st[0]] = 1; q.push(st[1] * W + st[0]); }
    while (n < q.length) { const k = q[n++], x = k % W, y = (k / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, kk = ny * W + nx; if (fl(nx, ny) && !seen[kk]) { seen[kk] = 1; q.push(kk); } } }
    if (total - q.length > Math.max(12, total * .02)) note('섬', tag + ' 바닥 ' + total + '칸 중 ' + (total - q.length) + '칸이 들어온 자리에서 못 닿음(' + W + '×' + H + ')', key + 'isl' + c.depth);
    const sr = c.map.stairs; if (sr && !(fl(Math.floor(sr[0]), Math.floor(sr[1])) && seen[Math.floor(sr[1]) * W + Math.floor(sr[0])])) note('계단', tag + ' 계단 칸(' + sr.map(v => Math.floor(v)).join(',') + ')에 못 닿음', key + 'st' + c.depth);
    return total;
  }
  async function visitDungeon(key) {
    const g = G(), T0 = run.simT, LIMIT = CFG.dungeonMax || (window.DUNGEON_MAPS?.dungeons?.[key] ? ((CaveRooms.config[key]?.maxDepth || 4) >= 9 ? 60 : 40) : 12) * 60, name = dungeonName(key);   // v2.53g 9~10층 심층은 60분(천문 회랑이 40분에 10층 보스 앞에서 멈춤) · v2.54c 설명 글이 name을 가려 순회 파일이 안 읽히던 것 고침
    run.region = '@dg:' + key; run.regionName = '던전 ' + name; run.point = 0; run.points = window.CaveRooms?.config?.[key]?.maxDepth || 3; run.pct = 0; panel(true);
    run.reg = { id: run.region, keys: [], crashed: !!(run.resumeReg && run.resumeReg.id === run.region && run.resumeReg.crashed) }; run.resumeReg = null;
    try { saveState(run.idx, run.reg); } catch (_) {}
    let ok = false; try { ok = g.qaEnterDungeon(key); } catch (e) { note('던전', '입장 오류: ' + String(e.message || e).slice(0, 160)); }
    await frames(10);
    let p = S().world.localActor, c = S().world.horde?.cave;
    if (!ok || c?.dungeon !== key) { note('던전', '바로 들어가지 못함'); run.done.push({ name: run.regionName, pts: '입장 실패', reach: '-', kills: '-', fights: '-', saves: '-', mins: '-', mobs: '-', ms: '-' }); return; }
    try { g.dispatch({ type: 'autoHunt', actorId: p.id, op: 'start', route: 'cave3', homeRed: 0 }); } catch (e) { note('던전', '자동 사냥 오류: ' + String(e.message || e).slice(0, 160)); }
    if (!p.autoHunt?.on) note('던전', '자동 사냥을 못 켬' + (p.autoHunt?.why ? ': ' + p.autoHunt.why : ''));
    const depthMax = c.depthMax || run.points, checked = new Set(); let kills = 0, lastK = 0, deepest = 0, cells = 0, wallT = 0, lastMove = run.simT, lx = p.x, ly = p.y, maxAct = 0, cleared = false, left = false, saves0 = run.saves, hpAt = 0, mobHp = Infinity;
    while (!run.stop && run.simT - T0 < LIMIT) {
      await frame();
      const t0 = performance.now(); let n = 0;
      while (n < CFG.maxSub && performance.now() - t0 < CFG.budgetMs) {
        const s0 = performance.now(); g.update(1 / 30); const ms = performance.now() - s0; run.simT += 1 / 30; n++;
        if (ms > run.worstMs) run.worstMs = ms; if (ms > CFG.slowMs) note('느림', '한 걸음 계산 ' + Math.round(ms) + 'ms 넘음', 'slowDg' + key);
        p = S().world.localActor; c = S().world.horde?.cave;
        keepAlive(p);
        if (!c || c.dungeon !== key) { left = true; break; }
        maxAct = Math.max(maxAct, S().world.horde?.active || 0);
        const mk = c.depth + ':' + c.seed + ':' + c.map.width + 'x' + c.map.height;
        if (!checked.has(mk) && c.phase !== 'loading') { checked.add(mk); try { cells += floorCheck(c, p, key); } catch (e) { note('던전', '맵 검사 오류: ' + String(e.message || e).slice(0, 120)); } }
        if ((c.depth | 0) > deepest) { deepest = c.depth | 0; lastMove = run.simT; }
        if ((c.kills | 0) !== lastK) { if ((c.kills | 0) > lastK) kills += (c.kills | 0) - lastK; lastK = c.kills | 0; lastMove = run.simT; }
        if (Math.hypot(p.x - lx, p.y - ly) > 1.5) { lx = p.x; ly = p.y; lastMove = run.simT; }
        if (run.simT - hpAt > 1) { hpAt = run.simT; let hp = 0; for (const m of S().world.monsters) if (!m.dead) hp += m.hp || 0; if (hp < mobHp - 1) lastMove = run.simT; mobHp = hp; }   // 보스전처럼 서서 때리는 동안도 진전(몹 체력 합이 줄면)
        if (!c.map.tiles[Math.floor(p.y)]?.[Math.floor(p.x)] || c.map.tiles[Math.floor(p.y)][Math.floor(p.x)] === 'wall') { wallT += 1 / 30; if (wallT > 2) { note('벽 위', '층 ' + c.depth + ' 바닥이 아닌 칸에 2초 넘게 서 있음 (' + Math.floor(p.x) + ',' + Math.floor(p.y) + ')', key + 'wall' + c.depth); wallT = -999; } } else if (wallT > 0) wallT = 0;
      }
      run.point = deepest; run.pct = Math.round(100 * deepest / depthMax); panel();
      if (left) { cleared = deepest >= depthMax; break; }
      if (!p.autoHunt?.on) { note('던전', '층 ' + deepest + '에서 자동 사냥이 꺼짐' + (p.autoHunt?.why ? ': ' + p.autoHunt.why : ''), key + 'off'); break; }
      if (run.simT - lastMove > 90) { note('막힘', '층 ' + deepest + '에서 90초(게임 시간) 넘게 잡지도 움직이지도 못함 (' + Math.floor(p.x) + ',' + Math.floor(p.y) + ')', key + 'stuck'); break; }
    }
    if (!left && run.simT - T0 >= LIMIT) note('시간 다 됨', name + ' ' + Math.round(LIMIT / 60) + '분(게임 시간) 안에 ' + deepest + '/' + depthMax + '층까지', key + 'time');
    try { window.AutoHunt.stop(S().world.localActor, S().world, g.huntApi()); } catch (_) {}
    try { if (S().world.horde?.cave) g.dev.leaveHordeCave(S().world.localActor, S().world); } catch (_) {}
    await frames(5);
    run.done.push({ name: run.regionName, pts: deepest + '/' + depthMax + '층' + (cleared ? ' 끝까지' : ''), reach: '바닥 ' + cells + '칸', kills, fights: '-', saves: run.saves - saves0, mins: ((run.simT - T0) / 60).toFixed(1), mobs: maxAct, ms: Math.round(run.worstMs) });
    run.maxMobs = 0; run.worstMs = 0;
  }
  // v2.48m 블랙박스: 순회 중 5초마다 캔버스·그림 메모리를 세어 sessionStorage에 남긴다. 폰이 페이지를 죽이면 다시 열린 뒤 이 값을 보고서에 싣는다.
  function hookMem() {
    const cvs = [], ims = []; let peakCv = 0, peakIm = 0;
    const ce = document.createElement, I0 = window.Image;
    document.createElement = function (t, ...a) { const e = ce.call(this, t, ...a); if (String(t).toLowerCase() === 'canvas') { try { e.__st = ((new Error().stack || '').split('\n')[1] || '').replace(/^.*\//, '').replace(/^.*@/, '').slice(0, 40) + '<' + ((new Error().stack || '').split('\n')[1] || '').split('@')[0].slice(0, 20); } catch (_) {} cvs.push(new WeakRef(e)); } return e; };   // v2.48p 누가 만들었는지도
    const I1 = function (...a) { const i = new I0(...a); ims.push(new WeakRef(i)); return i; }; I1.prototype = I0.prototype; window.Image = I1;
    let tops = '';
    const sum = (list, w, h) => { let b = 0, n = 0; const by = {}; for (let i = list.length - 1; i >= 0; i--) { const o = list[i].deref(); if (!o) { list.splice(i, 1); continue; } const px = (o[w] | 0) * (o[h] | 0); if (px) { b += px * 4; n++; if (o.__st) { const s = by[o.__st] ||= [0, 0]; s[0] += px * 4; s[1]++; } } } if (w === 'width') tops = Object.entries(by).sort((a, c) => c[1][0] - a[1][0]).slice(0, 4).map(([k, v]) => k + ' ' + Math.round(v[0] / 1048576) + 'MB×' + v[1]).join(' / '); return [Math.round(b / 1048576), n]; };
    const snap = () => { try {
      const [cm, cn] = sum(cvs, 'width', 'height'), [im, inn] = sum(ims, 'naturalWidth', 'naturalHeight'); peakCv = Math.max(peakCv, cm); peakIm = Math.max(peakIm, im);
      const sl = window.DIR8?.astraSlices || {};
      ss.setItem(RBOX, JSON.stringify({ t: Date.now(), reg: run?.regionName || '', pt: run?.point | 0, pts: run?.points | 0, cm, cn, im, inn, peakCv, peakIm, sheets: sl.sheets ?? '?', slMb: sl.mb ?? '?', mons: (S()?.mons || []).length, drops: (G()?.drops || []).length, tops, heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null }));
    } catch (_) {} };
    let k = 0, id = 0; const tick = () => { snap(); k++; id = setTimeout(tick, k < 30 ? 1000 : 5000); }; tick();   // v2.48s 처음 30초는 1초마다(들어가자마자 꺼질 때 마지막 기록이 비어 있었다)
    return () => { clearTimeout(id); document.createElement = ce; window.Image = I0; };
  }
  function boxLine(b) {
    if (!b) return '';
    return '꺼지기 ' + Math.max(0, Math.round((Date.now() - b.t) / 1000)) + '초 전 기록(' + b.reg + ' ' + b.pt + '/' + b.pts + '곳): 캔버스 ' + b.cm + 'MB(' + b.cn + '개, 최고 ' + b.peakCv + ') · 새로 만든 그림 ' + b.im + 'MB(' + b.inn + '장, 최고 ' + b.peakIm + ') · 큰 장 ' + b.sheets + ' · 잘라 둔 칸 ' + b.slMb + 'MB · 몹 ' + b.mons + ' · 바닥 ' + b.drops + (b.tops ? ' · 캔버스 많은 곳: ' + b.tops : '') + (b.heap != null ? ' · JS ' + b.heap + 'MB' : '') + ' (이번 페이지에서 만든 것만 셈)';
  }
  function saveState(nextIdx, reg) {
    const r = run;
    ss.setItem(RST, JSON.stringify({ heroId: r.heroId, list: r.list, idx: nextIdx, issues: r.issues, seen: [...r.seen].map(([k, it]) => [k, r.issues.indexOf(it)]).filter(x => x[1] >= 0),
      cfg: { ...CFG }, done: r.done, simT: r.simT, saves: r.saves, legs: r.legs, dropsCleared: r.dropsCleared, t0: r.t0, crashes: r.crashes || 0, reloads: r.reloads || 0,
      cur: { region: r.region, regionName: r.regionName, point: r.point, points: r.points }, reg: reg || null }));
  }
  async function start(opts = {}) {
    if (run) return '이미 도는 중';
    if (!G()?.S?.world?.localActor) return '게임이 아직 준비되지 않았어요';
    if (!window.DEV_PANEL?.goRegion || !window.AutoHunt) return '순회에 필요한 기능이 없어요';
    if (!opts.backedUp) { try { backup(); } catch (e) { return '저장을 떠 둘 자리가 모자라서 시작하지 않았어요'; } }
    try { const mx = G().D.MAX_LV; const p = S().world.localActor; if (p.lv < mx) window.DEV_PANEL.setLevel(mx, p); } catch (e) { console.warn('만렙 실패', e); }   // 시험용 만렙(끝나면 저장은 되돌림)
    let list = regionsToVisit();
    if (opts.dungeons) { const [a, b] = opts.dungeons; list = dungeonList().slice(a - 1, b).map(k => '@dg:' + k); if (!list.length) return '그 번호의 던전이 없어요'; }   // v2.51h 던전 순회 4개씩
    else if (opts.range) { const [a, b] = opts.range; list = opts.range[0] === 'demon' ? list.filter(id => id === '@demon') : list.filter(id => id !== '@demon').slice(a - 1, b); if (!list.length) return '그 번호의 땅이 없어요'; }   // v2.48n 주인: 4개씩 나눠 돌기
    run = { t0: Date.now(), legs: 0, dropsCleared: 0, list, idx: 0, issues: [], seen: new Map(), done: [], simT: 0, saves: 0, maxMobs: 0, worstMs: 0, stop: false, heroId: opts.heroId || null, crashes: 0, reloads: 0 };
    const rs = opts.resume;
    if (rs) {
      Object.assign(run, { t0: rs.t0, legs: rs.legs, dropsCleared: rs.dropsCleared, list: rs.list, issues: rs.issues, done: rs.done, simT: rs.simT, saves: rs.saves, heroId: rs.heroId, crashes: rs.crashes || 0, reloads: (rs.reloads || 0) + 1 });
      if (rs.cfg) Object.assign(CFG, rs.cfg);
      run.seen = new Map(rs.seen.map(([k, i]) => [k, run.issues[i]]).filter(x => x[1]));
      if (opts.crashed && rs.cur && !rs.reg) run.done.push({ name: rs.cur.regionName, pts: rs.cur.point + '/' + rs.cur.points + '(꺼져서 건너뜀)', reach: '-', kills: '-', fights: '-', saves: '-', mins: '-', mobs: '-', ms: '-' });
      if (opts.crashed && rs.cur) { run.region = rs.cur.region; run.regionName = rs.cur.regionName;
        note('페이지 꺼짐', (rs.cur.points ? rs.cur.point + '/' + rs.cur.points + '곳쯤에서' : '들어가자마자') + ' 페이지가 꺼짐(폰 메모리 부족일 수 있음) → ' + (rs.reg ? '그 자리부터 한 번 더 이어 돔' : '이 땅 나머지는 건너뛰고 다음 땅부터'), 'crash' + rs.cur.region + (rs.reg ? 'a' : 'b'));
        let bx = null; try { bx = JSON.parse(ss.getItem(RBOX) || 'null'); } catch (_) {}
        if (bx) note('꺼지기 직전', boxLine(bx), 'box' + run.issues.length); }
      run.resumeReg = rs.reg || null;
    }
    const unhookE = hookErrors(), unhookM = hookMem(), unhook = () => { unhookE(); unhookM(); };
    panel(true);
    let reloading = false;
    try {
      for (run.idx = rs ? rs.idx : 0; run.idx < run.list.length && !run.stop; run.idx++) {
        if (run.list[run.idx] === '@demon') await visitDemon(); else if (String(run.list[run.idx]).startsWith('@dg:')) await visitDungeon(run.list[run.idx].slice(4)); else await visitRegion(run.list[run.idx]);
        if (run.reloadNow && !run.stop) { reloading = true; break; }
        if (!run.stop && run.idx + 1 < run.list.length) {   // 땅 하나 끝 → 상태를 적고 페이지를 새로 열어 메모리를 비운 뒤 다음 땅부터
          try { ss.setItem(RPART, reportText(true)); saveState(run.idx + 1); ss.setItem(RNEXT, '1'); reloading = true; } catch (_) {}
          if (reloading) break;
        }
      }
    } catch (e) { note('순회 오류', String(e.stack || e).slice(0, 300)); }
    if (reloading) { unhook(); location.reload(); return true; }
    unhook();
    finish();
    return true;
  }
  backup.safe = () => { try { backup(); return true; } catch (_) { return false; } };
  function reportText(partial) {
    const r = run, mins = ((Date.now() - r.t0) / 60000).toFixed(1);
    const by = {}; for (const it of r.issues) (by[it.kind] ||= []).push(it);
    const dgOnly = r.list.every(id => String(id).startsWith('@dg:'));   // v2.51h 던전 순회 보고
    const lines = ['붉은 물약 ' + (dgOnly ? '던전' : '전 맵') + ' 순회 보고 ' + VER + ' · ' + new Date().toLocaleString('ko-KR') + ' · ' + (document.title || ''),
      (dgOnly ? '던전 ' : '땅 ') + r.done.length + '/' + r.list.length + ' · 실제 ' + mins + '분 · 게임 시간 ' + Math.round(r.simT) + '초 · 새로 연 횟수 ' + (r.reloads || 0) + (r.crashes ? ' · 꺼짐 ' + r.crashes : '') + (r.stop ? ' · 도중에 멈춤' : ''),
      '문제 ' + r.issues.length + '가지(같은 곳 반복은 묶음)', ''];
    for (const k of Object.keys(by)) { lines.push('■ ' + k + ' ' + by[k].length); for (const it of by[k].slice(0, 25)) lines.push('  [' + it.region + '] ' + it.text + (it.n > 1 ? ' ×' + it.n : '')); if (by[k].length > 25) lines.push('  … ' + (by[k].length - 25) + '개 더'); }
    if (partial) lines.push('', '다시 연 뒤 지금(꺼진 페이지 값 아님 — 위 "꺼지기 직전" 참고): ' + (r.regionName || '') + ' ' + r.point + '/' + r.points + '곳 · 메모리 ' + (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + 'MB' : '모름') + ' · 바닥 아이템 ' + ((G()?.drops || []).length) + '개 · 몹 ' + ((S()?.mons || []).length) + '마리 · 새 그림 큰 장 ' + (window.DIR8?.astraSlices?.sheets ?? '?') + '장(한 장 풀면 약 55MB) · 잘라 둔 칸 ' + (window.DIR8?.astraSlices?.mb ?? '?') + 'MB');
    if (r.dropsCleared) lines.push('바닥 아이템을 ' + r.dropsCleared + '개 치웠어요(쌓이면 무거워져서)');
    lines.push('', '땅별: 들른 곳 · 닿는 칸/걸을 칸 · 처치(싸움) · 체력 받쳐줌 · 걸린 게임 시간(분) · 최다 몹 · 가장 느린 걸음(ms)');
    for (const d of r.done) lines.push('  ' + d.name + ': ' + d.pts + ' · ' + d.reach + ' · ' + d.kills + '(' + d.fights + ') · ' + d.saves + ' · ' + d.mins + ' · ' + d.mobs + ' · ' + d.ms);
    return lines.join('\n');
  }
  function finish() {
    const text = reportText();
    try { ss.setItem(RP, text); ss.setItem(RF, '1'); ss.removeItem(RPART); ss.removeItem(RST); ss.removeItem(RNEXT); } catch (_) {}
    run = null;
    location.reload();   // 다시 켜질 때 restoreAtBoot 가 저장을 되돌리고 보고서를 띄운다
  }
  function stop() { if (run) run.stop = true; }
  // ---- 3) 화면 ----
  let box = null;
  function panel(force) {
    if (!run) return;
    const now = performance.now(); if (!force && now - (panel.at || 0) < 250) return; panel.at = now;
    if (!box) { box = document.createElement('div'); box.id = 'map-tour';
      box.style.cssText = 'position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:99999;background:rgba(12,14,20,.88);color:#f2ead8;font:12px/1.35 sans-serif;padding:6px 10px;border-radius:8px;border:1px solid #6b7a99;max-width:92vw;text-align:center';
      box.addEventListener('click', e => { if (e.target.closest('[data-tour-stop]')) { stop(); e.target.textContent = '끝내는 중…'; } });
      document.body.appendChild(box); }
    const nIss = run.issues.length;
    box.innerHTML = '🧭 순회 ' + VER + ' · ' + (run.idx + 1) + '/' + run.list.length + ' · <b>' + (run.regionName || '') + '</b> · 지점 ' + run.point + '/' + run.points +
      ' · 문제 <b style="color:' + (nIss ? '#ffd166' : '#9be37a') + '">' + nIss + '</b> <button data-tour-stop style="margin-left:6px;font-size:11px">그만</button>';
  }
  function showReport() {
    let text = null; try { text = ss.getItem(RP); } catch (_) {}
    if (!text) return;
    const go = () => {
      const d = document.createElement('div');
      d.style.cssText = 'position:fixed;inset:4vh 4vw;z-index:99999;background:#10131a;color:#eee;border:1px solid #6b7a99;border-radius:10px;display:flex;flex-direction:column;font:12px/1.4 monospace';
      d.innerHTML = '<div style="padding:8px 10px;font:bold 14px sans-serif">🧭 전 맵 순회 보고서 <small style="font-weight:normal;opacity:.7">저장은 순회 전으로 되돌렸어요</small></div>' +
        '<textarea readonly style="flex:1;margin:0 8px;background:#0a0c10;color:#e8e2d0;border:1px solid #333;font:11px/1.4 monospace;white-space:pre"></textarea>' +
        '<div style="padding:8px;display:flex;gap:8px;justify-content:flex-end"><button data-c>복사</button><button data-x>닫기</button></div>';
      d.querySelector('textarea').value = text;
      d.querySelector('[data-c]').onclick = async e => { try { await navigator.clipboard.writeText(text); e.target.textContent = '복사됨'; } catch (_) { const t = d.querySelector('textarea'); t.select(); document.execCommand('copy'); e.target.textContent = '복사됨'; } };
      d.querySelector('[data-x]').onclick = () => { d.remove(); try { ss.removeItem(RP); } catch (_) {} };
      document.body.appendChild(d);
    };
    if (document.body) setTimeout(go, 1500); else addEventListener('DOMContentLoaded', () => setTimeout(go, 1500));
  }
  showReport();
  if (resumeState) {   // 새로 열린 뒤: 게임과 본부가 준비되면 같은 모험가로 이어 돈다
    const rs = resumeState, crashed = resumeCrashed;
    const giveUp = why => { try { ss.setItem(RP, '⚠ 순회를 이어 가지 못했어요(' + why + '). 거기까지 적힌 내용:\n\n' + (ss.getItem(RPART) || '')); ss.setItem(RF, '1'); } catch (_) {} location.reload(); };
    const t0 = Date.now();
    const tryGo = async () => {
      if (!G()?.S?.world?.localActor) { const c = document.getElementById('continue'); if (c && !c.hidden && (tryGo.clicks || 0) < 3 && Date.now() - (tryGo.at || 0) > 4000) { tryGo.clicks = (tryGo.clicks || 0) + 1; tryGo.at = Date.now(); c.click(); } }   // 저장이 있으면 시작 화면의 [이어하기]를 눌러 준다
      if (!(G()?.S?.world?.localActor && window.HQ_TOUR_PREP && window.DEV_PANEL?.goRegion && window.AutoHunt)) { if (Date.now() - t0 > 90000) return giveUp('게임이 90초 안에 준비되지 않음: ' + ['actor:' + !!G()?.S?.world?.localActor, 'hq:' + !!window.HQ_TOUR_PREP, 'dev:' + !!window.DEV_PANEL?.goRegion, 'auto:' + !!window.AutoHunt].join(' ')); return setTimeout(tryGo, 500); }
      await new Promise(r => setTimeout(r, 1500));
      let ok = false; try { ok = await window.HQ_TOUR_PREP(rs.heroId); } catch (e) { console.warn(e); }
      if (!ok) return giveUp('모험가를 다시 불러오지 못함');
      const r = await start({ backedUp: true, resume: rs, crashed, heroId: rs.heroId });
      if (r !== true) giveUp(String(r));
    };
    const kick = () => setTimeout(tryGo, 800);
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', kick); else kick();
  }
  return { start, stop, backup: backup.safe, get running() { return !!run; }, CFG, landCount, dungeonCount: () => dungeonList().length };
})();
