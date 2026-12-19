// v2.52b 40부 던전 에디터(개발용): 본부 시험 줄 '🛠 던전 에디터'.
// 방 조각(칸 그림)과 층 틀(5×5 뼈대)을 손가락으로 칠하고, 검사하고, 이 기기에 저장(rp_dungeon_edits)하거나 글자로 내보낸다.
// 내보낸 글자를 텔레그램으로 보내면 Claude가 js/dungeon_maps.js에 넣는다. '걸어 보기'는 던전 순회로 그 던전을 한 번 돈다.
window.DungeonEditor = (() => {
  'use strict';
  const PIECE_BRUSH = [['.', '바닥', '#c4aa78'], ['#', '벽', '#2a2630'], ['g', '무리', '#8c52ff'], ['$', '보물', '#ffd166'], ['n', '기물', '#48e5e0']];
  const PLAN_BRUSH = [['R', '방', '#c4aa78'], ['B', '큰 방', '#e0c890'], ['M', '중간보스', '#8c52ff'], ['S', '입구', '#ffffff'], ['E', '계단', '#d8dce8'], ['T', '보물', '#ffd166'], ['H', '숨은', '#c77dff'], ['N', '기물', '#48e5e0'], ['-', '길', '#8a7a5a'], ['.', '지우기', '#2a2630']];
  const KEY = 'rp_dungeon_edits';
  let st = null, box = null;
  const D = () => window.DUNGEON_MAPS;
  const edits = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (_) { return {}; } };
  function css() {
    if (document.getElementById('dge-css')) return;
    const s = document.createElement('style'); s.id = 'dge-css';
    s.textContent = '#dge [hidden]{display:none!important}#dge{position:fixed;inset:0;z-index:100000;background:#141218;color:#e8e2d0;display:flex;flex-direction:column;font:14px sans-serif;touch-action:none}' +
      '#dge .row{display:flex;flex-wrap:wrap;gap:6px;padding:6px 8px;align-items:center}#dge button,#dge select,#dge input{min-height:48px;min-width:48px;background:#26222c;color:#e8e2d0;border:2px solid #6b5a3a;border-radius:6px;padding:0 10px;font:inherit}' +
      '#dge button[aria-pressed=true]{border-color:#73edce;background:#1d3a38}#dge .sw{display:inline-block;width:14px;height:14px;border-radius:3px;margin-right:4px;vertical-align:-2px}' +
      '#dge .stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden}#dge canvas{image-rendering:pixelated;touch-action:none;background:#0d0c10}' +
      '#dge .msg{padding:4px 10px;min-height:22px;color:#73edce}#dge .msg.bad{color:#ffd166}#dge textarea{width:100%;height:120px;background:#0d0c10;color:#e8e2d0;font:12px monospace}';
    document.head.appendChild(s);
  }
  // 상태: mode piece|plan, theme, key, grid(2차원 글자), undo
  function load(mode, key) {
    const M = D(), th = st?.theme || 'pyramid';
    let rows;
    if (mode === 'piece') rows = (M.pieces[th]?.[key]?.rows) || Array.from({ length: 16 }, (_, y) => (y === 0 || y === 15) ? '#'.repeat(16) : '#' + '.'.repeat(14) + '#');
    else rows = (M.plans[key]?.rows) || ['R-R-R-R-E', '| . . . |', 'R . R . R', '| . | . |', 'R-R-B-R-R', '| . | . |', 'R . R . R', '| . . . |', 'R-R-S-R-R'];
    const w = Math.max(...rows.map(r => r.length));
    st = { ...(st || {}), mode, theme: th, key, grid: rows.map(r => [...r.padEnd(w, mode === 'piece' ? '#' : ' ')]), undo: [], brush: mode === 'piece' ? '.' : 'R', mirror: false, tags: M.pieces[th]?.[key]?.tags || ['room'], preview: null };
  }
  const rowsOf = () => st.grid.map(r => r.join('').replace(/ +$/, ''));
  function cellPx() { const c = box.querySelector('canvas'), stage = box.querySelector('.stage'); const W = st.grid[0].length, H = st.grid.length; return Math.max(8, Math.floor(Math.min((stage.clientWidth - 8) / W, (stage.clientHeight - 8) / H))); }
  function draw() {
    const cv = box.querySelector('canvas'), g = cv.getContext('2d');
    if (st.preview) {   // 조립 미리 보기
      const m = st.preview, S = Math.max(2, Math.floor(Math.min((box.querySelector('.stage').clientWidth - 8) / m.width, (box.querySelector('.stage').clientHeight - 8) / m.height)));
      cv.width = m.width * S; cv.height = m.height * S; g.fillStyle = '#141218'; g.fillRect(0, 0, cv.width, cv.height);
      g.fillStyle = '#c4aa78'; m.tiles.forEach((r, y) => r.forEach((t, x) => { if (t && t !== 'wall') g.fillRect(x * S, y * S, S, S); }));
      const dot = (p, c, r) => { const x = p.x ?? p[0], y = p.y ?? p[1]; g.fillStyle = c; g.beginPath(); g.arc(x * S, y * S, r, 0, 7); g.fill(); };
      m.wideGroups.forEach(p => dot(p, '#8c52ff', S * 1.2)); m.treasures.forEach(p => dot(p, '#ffd166', S * 1.6)); m.deviceSpots.forEach(p => dot(p, '#48e5e0', S * 1.4));
      dot(m.entry, '#ffffff', S * 2); dot(m.stairs, '#d8dce8', S * 2); return;
    }
    const P = cellPx(), W = st.grid[0].length, H = st.grid.length, pal = Object.fromEntries((st.mode === 'piece' ? PIECE_BRUSH : PLAN_BRUSH).map(b => [b[0], b[2]]));
    cv.width = W * P; cv.height = H * P;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ch = st.grid[y][x], node = st.mode === 'plan' && x % 2 === 0 && y % 2 === 0, link = st.mode === 'plan' && !node && (x % 2 === 0 || y % 2 === 0);
      if (st.mode === 'plan' && !node && !link) { g.fillStyle = '#0d0c10'; g.fillRect(x * P, y * P, P, P); continue; }
      g.fillStyle = st.mode === 'plan' ? (ch === '-' || ch === '|' ? '#8a7a5a' : pal[ch] || '#2a2630') : pal[ch] || '#2a2630';
      if (link && !(ch === '-' || ch === '|')) g.fillStyle = '#1c1a22';
      g.fillRect(x * P + 1, y * P + 1, P - 2, P - 2);
      if (st.mode === 'plan' && node && ch !== '.' && ch !== ' ') { g.fillStyle = '#141218'; g.font = 'bold ' + Math.floor(P * .5) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, x * P + P / 2, y * P + P / 2); }
    }
    if (st.mode === 'piece') { g.strokeStyle = 'rgba(115,237,206,.5)'; g.strokeRect(Math.floor(W / 2) * P, Math.floor(H / 2) * P, P, P); }
  }
  function paint(x, y) {
    const W = st.grid[0].length, H = st.grid.length; if (x < 0 || y < 0 || x >= W || y >= H) return;
    let ch = st.brush;
    if (st.mode === 'plan') {
      const node = x % 2 === 0 && y % 2 === 0, link = !node && (x % 2 === 0 || y % 2 === 0); if (!node && !link) return;
      if (node && ch === '-') return; if (link) ch = ch === '.' ? ' ' : (x % 2 ? '-' : '|');
      if (link && st.brush !== '-' && st.brush !== '.') return;
      if (node && ch === '.') ch = '.';
    }
    const set = (i, j) => { if (st.grid[j][i] !== ch) { st.grid[j][i] = ch; st.dirty = true; } };
    set(x, y); if (st.mirror && st.mode === 'piece') set(W - 1 - x, y);
  }
  function check() {
    const bad = [], rows = rowsOf();
    if (st.mode === 'piece') {
      const W = st.grid[0].length, H = st.grid.length, S = D().slot;
      if (W > S || H > S) bad.push('조각이 ' + S + '칸보다 큼');
      const floor = []; st.grid.forEach((r, y) => r.forEach((c, x) => { if (c !== '#') floor.push([x, y]); }));
      if (!floor.length) bad.push('바닥이 없음');
      else {
        const k = (x, y) => x + ',' + y, open = new Set(floor.map(([x, y]) => k(x, y))), seen = new Set([k(...floor[0])]), q = [floor[0]];
        while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = k(x + dx, y + dy); if (open.has(n) && !seen.has(n)) { seen.add(n); q.push([x + dx, y + dy]); } } }
        if (seen.size < open.size) bad.push('끊긴 바닥 ' + (open.size - seen.size) + '칸');
      }
      const cx = Math.floor(W / 2), cy = Math.floor(H / 2), mid = st.grid[cy][cx];
      if (mid === '#') bad.push('가운데 칸(길이 닿는 곳)이 벽');
      if (!rows.join('').includes('g') && !st.tags.includes('treasure')) bad.push('무리 자리(g)가 없음');
    } else {
      try {
        const P = window.DungeonBuild.parsePlan({ rows });
        const n = ch => P.cells.filter(c => c.kind === ch).length;
        if (n('S') !== 1) bad.push('입구(S)는 1개'); if (n('E') !== 1) bad.push('계단(E)은 1개');
        const adj = new Map(P.cells.map(c => [c, []])); for (const [a, b] of P.links) { adj.get(a).push(b); adj.get(b).push(a); }
        const s = P.cells.find(c => c.kind === 'S'); if (s) { const seen = new Set([s]), q = [s]; while (q.length) for (const nb of adj.get(q.pop())) if (!seen.has(nb)) { seen.add(nb); q.push(nb); } if (seen.size < P.cells.length) bad.push('길로 안 이어진 방 ' + (P.cells.length - seen.size)); }
        if (P.cells.length < 8) bad.push('방이 너무 적음(8개 이상)');
        if (n('M') > 1) bad.push('중간보스 방(M)은 1개까지');
      } catch (e) { bad.push(String(e.message || e)); }
    }
    return bad;
  }
  function say(t, bad) { const m = box.querySelector('.msg'); m.textContent = t; m.classList.toggle('bad', !!bad); }
  function save() {
    const bad = check(); if (bad.length) return say('저장 안 함: ' + bad.join(' · '), true);
    const e = edits(), name = (box.querySelector('[data-name]').value || st.key || 'my').trim().replace(/[^\w가-힣]/g, '_');
    if (st.mode === 'piece') {
      const p = { tags: st.tags.slice(), rows: rowsOf() }; ((e.pieces ||= {})[st.theme] ||= {})[name] = p; (D().pieces[st.theme] ||= {})[name] = p;
    } else {
      const p = { rows: rowsOf() }; (e.plans ||= {})[name] = p; D().plans[name] = p;
      const dg = D().dungeons[st.dungeon || 'desert_pyramid']; if (dg && !dg.plans.includes(name)) { dg.plans.push(name); ((e.dungeons ||= {})[st.dungeon || 'desert_pyramid'] = { theme: dg.theme, plans: dg.plans.slice() }); }
    }
    localStorage.setItem(KEY, JSON.stringify(e)); st.key = name; st.dirty = false; render(); say('저장했어요: ' + name + ' (이 기기 · 다음 입장부터 쓰임)');
  }
  function exportText() {
    const e = edits(), cur = st.mode === 'piece' ? { piece: { theme: st.theme, key: st.key, tags: st.tags, rows: rowsOf() } } : { plan: { key: st.key, rows: rowsOf() } };
    return JSON.stringify({ v: 1, current: cur, saved: e });
  }
  function preview() {
    const bad = check(); if (st.mode === 'plan' && bad.length) return say('미리 보기 못 함: ' + bad.join(' · '), true);
    const dg = D().dungeons[st.dungeon || 'desert_pyramid'], seed = (Math.random() * 1e9) >>> 0, c = { dungeon: st.dungeon || 'desert_pyramid', seed, floor: 1, depth: 1 };
    try {
      st.preview = window.DungeonBuild.layout(c, { built: 64 }, { d: dg, depth: 1, plan: st.mode === 'plan' ? { rows: rowsOf() } : undefined });
      let fl = 0; for (const r of st.preview.tiles) for (const t of r) if (t && t !== 'wall') fl++;
      say('미리 보기: ' + st.preview.width + '×' + st.preview.height + ' · 바닥 ' + fl + '칸 · 무리 ' + st.preview.wideGroups.length + ' (아무 칸이나 누르면 돌아감)');
    } catch (e) { say('미리 보기 오류: ' + e.message, true); st.preview = null; }
    draw();
  }
  function render() {
    const M = D(), list = st.mode === 'piece' ? Object.keys(M.pieces[st.theme] || {}) : Object.keys(M.plans), brushes = st.mode === 'piece' ? PIECE_BRUSH : PLAN_BRUSH;
    box.innerHTML = '<div class="row"><b>🛠 던전 에디터</b>' +
      '<button data-mode="piece" aria-pressed="' + (st.mode === 'piece') + '">방 조각</button><button data-mode="plan" aria-pressed="' + (st.mode === 'plan') + '">층 틀</button>' +
      '<select data-pick><option value="">+ 새로</option>' + list.map(k => '<option' + (k === st.key ? ' selected' : '') + '>' + k + '</option>').join('') + '</select>' +
      '<input data-name size="8" placeholder="이름" value="' + (st.key || '') + '">' +
      '<button data-x="close" style="margin-left:auto">닫기</button></div>' +
      '<div class="row">' + brushes.map(b => '<button data-brush="' + b[0] + '" aria-pressed="' + (st.brush === b[0]) + '"><span class="sw" style="background:' + b[2] + '"></span>' + b[1] + '</button>').join('') +
      (st.mode === 'piece' ? '<button data-x="mirror" aria-pressed="' + st.mirror + '">↔ 대칭</button><button data-x="w-">폭−</button><button data-x="w+">폭+</button><button data-x="h-">높이−</button><button data-x="h+">높이+</button>' +
        '<button data-x="tag" aria-pressed="' + st.tags.includes('big') + '">큰 방</button><button data-x="vault" aria-pressed="' + st.tags.includes('treasure') + '">보물방</button>' : '') + '</div>' +
      '<div class="stage"><canvas></canvas></div><div class="msg"></div>' +
      '<div class="row"><button data-x="undo">↶ 되돌리기</button><button data-x="check">검사</button><button data-x="preview">조립 미리 보기</button><button data-x="save">저장</button><button data-x="export">내보내기</button><button data-x="walk">걸어 보기</button><button data-x="reset">이 기기 저장 지우기</button></div>' +
      '<div class="row" data-out hidden><textarea readonly></textarea><button data-x="copy">복사</button></div>';
    requestAnimationFrame?.(draw); draw();
  }
  function resize(dw, dh) {
    st.undo.push(st.grid.map(r => r.slice()));
    let W = st.grid[0].length + dw, H = st.grid.length + dh; W = Math.max(6, Math.min(D().slot, W)); H = Math.max(6, Math.min(D().slot, H));
    const old = st.grid, oW = old[0].length, oH = old.length;
    // 안쪽은 옛 그림을 그대로, 새로 생긴 칸과 옛 테두리 자리는 바닥, 바깥 테두리는 벽
    st.grid = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (y === 0 || x === 0 || y === H - 1 || x === W - 1) ? '#' : (x < oW - 1 && y < oH - 1) ? old[y][x] : '.'));
    draw();
  }
  function onClick(e) {
    const b = e.target.closest('button,select'); if (!b) return;
    if (b.dataset.mode) { load(b.dataset.mode, b.dataset.mode === 'piece' ? Object.keys(D().pieces[st.theme] || {})[0] : Object.keys(D().plans)[0]); return render(); }
    if (b.dataset.brush) { st.brush = b.dataset.brush; box.querySelectorAll('[data-brush]').forEach(x => x.setAttribute('aria-pressed', x === b)); return; }
    const x = b.dataset.x; if (!x) return;
    if (x === 'close') return close();
    if (x === 'undo') { const g = st.undo.pop(); if (g) { st.grid = g; st.preview = null; draw(); } return; }
    if (x === 'mirror') { st.mirror = !st.mirror; b.setAttribute('aria-pressed', st.mirror); return; }
    if (x === 'w-') return resize(-1, 0); if (x === 'w+') return resize(1, 0); if (x === 'h-') return resize(0, -1); if (x === 'h+') return resize(0, 1);
    if (x === 'tag' || x === 'vault') { const t = x === 'tag' ? 'big' : 'treasure'; st.tags = st.tags.includes(t) ? st.tags.filter(k => k !== t) : [...st.tags, t]; if (t === 'treasure') st.tags = st.tags.includes('treasure') ? ['treasure'] : ['room']; if (!st.tags.includes('room') && !st.tags.includes('treasure')) st.tags.push('room'); return render(); }
    if (x === 'check') { const bad = check(); return say(bad.length ? '고칠 것: ' + bad.join(' · ') : '문제 없음 ✓', bad.length); }
    if (x === 'preview') return preview();
    if (x === 'save') return save();
    if (x === 'export') { const o = box.querySelector('[data-out]'); o.hidden = false; o.querySelector('textarea').value = exportText(); return say('글자를 복사해서 텔레그램으로 보내 주세요'); }
    if (x === 'copy') { const t = box.querySelector('textarea'); t.select(); try { navigator.clipboard?.writeText(t.value); } catch (_) { document.execCommand?.('copy'); } return say('복사했어요'); }
    if (x === 'reset') { if (!(b._arm > Date.now() - 4000)) { b._arm = Date.now(); b.textContent = '한 번 더 누르면 지움'; return; } localStorage.removeItem(KEY); return say('이 기기 저장을 지웠어요(새로 고치면 원래 데이터)'); }
    if (x === 'walk') {
      if (st.dirty) save();
      const list = window.MAP_TOUR?.dungeonList?.() || window.GAME?.qaDungeonList?.() || [], i = list.indexOf(st.dungeon || 'desert_pyramid') + 1;
      if (!i) return say('걸어 볼 던전을 못 찾았어요', true);
      const btn = document.querySelector('[data-hq-tour="dg:' + i + '-' + i + '"]');
      close();
      if (btn) { btn.click(); btn.click(); } else window.MAP_TOUR?.start?.({ dungeons: [i, i] });
    }
  }
  function onPick(e) {
    const s = e.target.closest('[data-pick]'); if (!s) return;
    if (!s.value) { load(st.mode, null); st.key = ''; } else load(st.mode, s.value);
    render();
  }
  function onPointer(e) {
    const cv = e.target.closest('canvas'); if (!cv) return;
    if (e.type === 'pointerdown') { if (st.preview) { st.preview = null; return draw(); } st.undo.push(st.grid.map(r => r.slice())); if (st.undo.length > 60) st.undo.shift(); st.down = true; cv.setPointerCapture?.(e.pointerId); }
    if (e.type === 'pointerup' || e.type === 'pointercancel') { st.down = false; return; }
    if (!st.down) return;
    const r = cv.getBoundingClientRect(), P = r.width / st.grid[0].length;
    paint(Math.floor((e.clientX - r.left) / P), Math.floor((e.clientY - r.top) / P)); draw(); e.preventDefault();
  }
  function open(opts = {}) {
    css(); if (!box) { box = document.createElement('div'); box.id = 'dge'; box.addEventListener('click', onClick); box.addEventListener('change', onPick); for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) box.addEventListener(t, onPointer); }
    document.body.appendChild(box); box.hidden = false;
    st = null; st = { theme: opts.theme || 'pyramid', dungeon: opts.dungeon || 'desert_pyramid' };
    const mode = opts.mode || 'piece', first = mode === 'piece' ? Object.keys(D().pieces[st.theme] || {})[0] : Object.keys(D().plans)[0];
    load(mode, opts.key || first); st.dungeon = opts.dungeon || 'desert_pyramid'; render();
    return true;
  }
  function close() { if (box) { box.hidden = true; box.remove(); } }
  document.addEventListener('click', e => { if (e.target?.closest?.('[data-dg-editor]')) open(); });
  return { open, close, check: () => check(), state: () => st, paint: (x, y, b) => { if (b) st.brush = b; paint(x, y); }, exportText, save, preview, rowsOf: () => rowsOf() };
})();
