// v2.41b 전 맵 순회 시험(주인 텔레그램 5556·5557, 2026-12-17): 모험가 한 명이 갈 수 있는 땅을 모두 돌며
// 땅마다 구석구석(4x4 지점) 순간이동 → 자동 사냥으로 싸우기 → 다음 지점 쪽으로 걸어 보기를 하면서 오류·벽 위 걷기·멈춤·느림을 적는다.
// 시작 전에 저장(localStorage)을 통째로 sessionStorage 에 떠 두고, 끝나면(또는 도중에 꺼져도 다음에 켤 때) 원래대로 되돌린다.
// 이 파일은 game.js 보다 먼저 읽혀야 한다(되돌리기가 저장을 읽기 전에 끝나야 하므로).
window.MAP_TOUR = (() => {
  'use strict';
  const BK = 'rp_tour_backup', RF = 'rp_tour_restore', RP = 'rp_tour_report';
  const ss = window.sessionStorage, ls = window.localStorage;
  const G = () => window.GAME, S = () => G()?.S;
  // ---- 1) 되돌리기: 이 파일이 읽히자마자(게임이 저장을 읽기 전) ----
  (function restoreAtBoot() {
    let b = null; try { b = ss && JSON.parse(ss.getItem(BK) || 'null'); } catch (_) {}
    if (!b || !b.data) return;
    try {
      ls.clear();
      for (const k of Object.keys(b.data)) ls.setItem(k, b.data[k]);
      ss.removeItem(BK); ss.removeItem(RF);
    } catch (e) { console.warn('순회 저장 되돌리기 실패', e); }
  })();
  function backup() {
    const o = {};
    for (let i = 0; i < ls.length; i++) { const k = ls.key(i); o[k] = ls.getItem(k); }
    ss.setItem(BK, JSON.stringify({ at: Date.now(), data: o }));   // 용량이 모자라면 여기서 던진다 → 시작하지 않는다
  }
  // ---- 2) 순회 ----
  const CFG = { grid: 4, fight: 10, walk: 6, settle: 1, stuck: 4, hpFloor: .35, slowMs: 60, manyMobs: 170, budgetMs: 22, maxSub: 6 };
  let run = null;
  const regionsToVisit = () => { const W = G().D.WORLD_REGIONS, legacy = ['basin', 'steppe', 'plateau', 'waste', 'taiga', 'swamp'];
    if (CFG.only) return CFG.only.filter(id => W[id]);   // 시험용
    return Object.values(W).filter(r => legacy.includes(r.id) || r.meadow).map(r => r.id); };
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
  function keepAlive(p) {
    if (p.dead) { note('쓰러짐', '순회 중 쓰러짐(체력 바닥 유지가 못 막음)'); p.dead = false; }
    if (p.hp < p.maxhp * CFG.hpFloor) { p.hp = Math.ceil(p.maxhp * CFG.hpFloor); run.saves++; }
    if (p.inv && (p.inv.red | 0) < 60) p.inv.red = 99;
  }
  // 한 시뮬 걸음 + 검사
  function step(p, dt) {
    const g = G(), s = S(), t0 = performance.now();
    g.update(dt);
    const ms = performance.now() - t0;
    run.simT += dt;
    if (ms > run.worstMs) run.worstMs = ms;
    if (ms > CFG.slowMs) note('느림', '한 걸음 계산 ' + Math.round(ms) + 'ms 넘음', 'slow');
    const q = s.world.localActor || p;
    if (!Number.isFinite(q.x) || !Number.isFinite(q.y)) { note('위치 오류', '좌표가 숫자가 아님'); return q; }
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
  async function visitRegion(id) {
    const g = G(), W = g.D.WORLD_REGIONS, before = S().region;
    run.region = id; run.regionName = W[id].name; run.point = 0; run.points = 0; panel(true);
    let msg = '';
    try { msg = window.DEV_PANEL.goRegion(id); } catch (e) { note('이동 오류', String(e.message || e).slice(0, 160)); return; }
    if (/불가|사용/.test(msg || '')) { note('이동 실패', msg); return; }
    await frames(20);
    const p0 = S().world.localActor, kills0 = p0.kills || 0, saves0 = run.saves;
    const N = g.tiles.length || 64, fr = CFG.grid === 1 ? [.5] : Array.from({ length: CFG.grid }, (_, i) => .06 + .88 * i / (CFG.grid - 1));
    // 실제로 걸을 수 있는 칸의 테두리 상자(울타리 안 들판처럼 지도 일부만 열린 땅도 구석까지)
    let x0 = N, y0 = N, x1 = 0, y1 = 0; const sc = Math.max(2, Math.floor(N / 128));
    for (let y = 0; y < N; y += sc) for (let x = 0; x < N; x += sc) if (g.dev.walkable(x + .5, y + .5)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 <= x0 || y1 <= y0) { note('땅 비어 있음', '걸을 수 있는 칸을 못 찾음'); return; }
    const pts = [];
    fr.forEach((fy, r) => { const row = fr.map(fx => [x0 + fx * (x1 - x0), y0 + fy * (y1 - y0)]); (r % 2 ? row.reverse() : row).forEach(q => pts.push(q)); });
    const snapped = pts.map(([x, y]) => nearestWalk(x, y)).filter(Boolean);
    run.points = snapped.length;
    const start = [p0.x, p0.y];
    for (let i = 0; i < snapped.length && !run.stop; i++) {
      run.point = i + 1;
      const [x, y] = snapped[i];
      const route = g.dev.findPath ? g.dev.findPath(start[0], start[1], x, y, true) : [];
      if (route === null) note('길 없음', '도착 지점에서 (' + Math.floor(x) + ',' + Math.floor(y) + ')까지 길찾기 실패', Math.floor(x / 16) + ',' + Math.floor(y / 16));
      let p = S().world.localActor;
      p.x = x; p.y = y; p.path = p.moveTo = p.target = null;
      await simFor(CFG.settle);
      // 자동 사냥으로 싸우기
      p = S().world.localActor;
      Object.assign((p.regions ||= {})[id] ||= {}, { open: true, arrived: true, campFound: true });   // 순회는 야영지를 찾은 셈 친다(저장은 끝나면 되돌림)
      let ok = false, why = ''; try { why = window.AutoHunt.canStart(p, g.huntApi()) || ''; ok = window.AutoHunt.start(p, S().world, g.huntApi(), 'here'); } catch (e) { note('자동 사냥 오류', String(e.message || e).slice(0, 160)); }
      if (!ok) note('자동 사냥', '자동 사냥을 못 켬' + (why ? ': ' + why : ''), 'ahoff');
      let last = [p.x, p.y], still = 0;
      await simFor(CFG.fight, q => { const d = Math.hypot(q.x - last[0], q.y - last[1]); still = d < .05 ? still + 1 / 30 : 0; last = [q.x, q.y];
        if (still > 8 && !(q.target && !q.target.dead)) { note('제자리', '자동 사냥 중 8초 넘게 안 움직이고 상대도 없음 (' + Math.floor(q.x) + ',' + Math.floor(q.y) + ')', Math.floor(q.x / 8) + ',' + Math.floor(q.y / 8)); still = -99; } });
      try { window.AutoHunt.stop(S().world.localActor, S().world, g.huntApi()); } catch (_) {}
      // 다음 지점 쪽으로 걸어 보기
      const nx = snapped[i + 1] || snapped[0]; p = S().world.localActor;
      const dx = nx[0] - p.x, dy = nx[1] - p.y, dl = Math.hypot(dx, dy) || 1, k = Math.min(1, 14 / dl);
      const goal = nearestWalk(p.x + dx * k, p.y + dy * k, 4);
      if (goal) {
        p.target = null; p.moveTo = { x: goal[0], y: goal[1] };
        let best = Math.hypot(goal[0] - p.x, goal[1] - p.y), since = 0;
        await simFor(CFG.walk, q => { if (q.target && !q.target.dead) { since = 0; return; } const d = Math.hypot(goal[0] - q.x, goal[1] - q.y);
          if (d < 1.2) return false;
          if (d < best - .3) { best = d; since = 0; } else since += 1 / 30;
          if (!q.moveTo && !q.path && d > 1.5) q.moveTo = { x: goal[0], y: goal[1] };
          if (since > CFG.stuck) { note('막힘', (Math.floor(q.x)) + ',' + Math.floor(q.y) + ' → ' + Math.floor(goal[0]) + ',' + Math.floor(goal[1]) + ' 4초 넘게 못 다가감', Math.floor(q.x / 6) + ',' + Math.floor(q.y / 6)); return false; } });
      }
    }
    const p1 = S().world.localActor;
    run.done.push({ name: run.regionName, pts: run.points, kills: (p1.kills || 0) - kills0, saves: run.saves - saves0, mobs: run.maxMobs, ms: Math.round(run.worstMs) });
    run.maxMobs = 0; run.worstMs = 0;
  }
  async function start(opts = {}) {
    if (run) return '이미 도는 중';
    if (!G()?.S?.world?.localActor) return '게임이 아직 준비되지 않았어요';
    if (!window.DEV_PANEL?.goRegion || !window.AutoHunt) return '순회에 필요한 기능이 없어요';
    if (!opts.backedUp) { try { backup(); } catch (e) { return '저장을 떠 둘 자리가 모자라서 시작하지 않았어요'; } }
    const list = regionsToVisit();
    run = { t0: Date.now(), list, idx: 0, issues: [], seen: new Map(), done: [], simT: 0, saves: 0, maxMobs: 0, worstMs: 0, stop: false };
    const unhook = hookErrors();
    panel(true);
    try {
      for (run.idx = 0; run.idx < list.length && !run.stop; run.idx++) await visitRegion(list[run.idx]);
    } catch (e) { note('순회 오류', String(e.stack || e).slice(0, 300)); }
    unhook();
    finish();
    return true;
  }
  backup.safe = () => { try { backup(); return true; } catch (_) { return false; } };
  function reportText() {
    const r = run, mins = ((Date.now() - r.t0) / 60000).toFixed(1);
    const by = {}; for (const it of r.issues) (by[it.kind] ||= []).push(it);
    const lines = ['붉은 물약 전 맵 순회 보고 · ' + new Date().toLocaleString('ko-KR') + ' · ' + (document.title || ''),
      '땅 ' + r.done.length + '/' + r.list.length + ' · 실제 ' + mins + '분 · 게임 시간 ' + Math.round(r.simT) + '초' + (r.stop ? ' · 도중에 멈춤' : ''),
      '문제 ' + r.issues.length + '가지(같은 곳 반복은 묶음)', ''];
    for (const k of Object.keys(by)) { lines.push('■ ' + k + ' ' + by[k].length); for (const it of by[k].slice(0, 25)) lines.push('  [' + it.region + '] ' + it.text + (it.n > 1 ? ' ×' + it.n : '')); if (by[k].length > 25) lines.push('  … ' + (by[k].length - 25) + '개 더'); }
    lines.push('', '땅별: 지점 · 처치 · 체력 받쳐줌 · 최다 몹 · 가장 느린 걸음(ms)');
    for (const d of r.done) lines.push('  ' + d.name + ': ' + d.pts + ' · ' + d.kills + ' · ' + d.saves + ' · ' + d.mobs + ' · ' + d.ms);
    return lines.join('\n');
  }
  function finish() {
    const text = reportText();
    try { ss.setItem(RP, text); ss.setItem(RF, '1'); } catch (_) {}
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
    box.innerHTML = '🧭 전 맵 순회 ' + (run.idx + 1) + '/' + run.list.length + ' · <b>' + (run.regionName || '') + '</b> · 지점 ' + run.point + '/' + run.points +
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
  return { start, stop, backup: backup.safe, get running() { return !!run; }, CFG };
})();
