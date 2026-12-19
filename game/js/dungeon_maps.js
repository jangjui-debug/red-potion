// v2.52a 40부 던전 새로 만들기: 손으로 그린 '방 조각'과 '층 틀'을 들어갈 때마다 조립한다(데드 셀식 층 그래프 + 디아블로식 고정 방).
// 설계: docs/design/설계_40부_던전_새로.md · 데이터는 던전 에디터(v2.52b)로 그려 여기에 넣는다.
//   방 조각 rows: '#' 벽 · '.' 바닥 · 'g' 몹 무리 자리 · '$' 보물 · 'n' 기물(장치) 자리. 조각은 칸(slot) 가운데에 놓이고, 뒤집기·돌리기로 모양이 바뀐다.
//   층 틀 rows: 짝수 칸 = 방 자리(S 입구 · E 계단 · R 방 · B 큰 방 · M 중간보스 방 · T 보물 · H 숨은 방 · N 기물 방 · '.' 없음), 홀수 칸 = 길('-' 가로 · '|' 세로).
window.DUNGEON_MAPS = {
  slot: 24,
  pieces: {
    pyramid: {
      pillar_hall: { tags: ['big','room'], rows: [
        '####################',
        '#..................#',
        '#..................#',
        '#..##....##....##..#',
        '#..##....##....##..#',
        '#..................#',
        '#........g.........#',
        '#..................#',
        '#..##....##....##..#',
        '#..##....##....##..#',
        '#..................#',
        '#..................#',
        '#..##....##....##..#',
        '#..##....##....##..#',
        '#..................#',
        '#........g.........#',
        '#..................#',
        '#..................#',
        '#..................#',
        '####################'
      ] },
      cross_hall: { tags: ['room'], rows: [
        '######......######',
        '######......######',
        '######......######',
        '######......######',
        '######......######',
        '######......######',
        '..................',
        '..................',
        '........g.........',
        '..................',
        '..................',
        '..................',
        '######......######',
        '######......######',
        '######......######',
        '######......######',
        '######......######',
        '######......######'
      ] },
      sarcophagi: { tags: ['room'], rows: [
        '################',
        '#..............#',
        '#.##.##.##.##..#',
        '#.##.##.##.##..#',
        '#..............#',
        '#..............#',
        '#.##.##.##.##..#',
        '#.##.##.##.##..#',
        '#......g.......#',
        '#.##.##.##.##..#',
        '#.##.##.##.##..#',
        '#..............#',
        '#..............#',
        '#.##.##.##.##..#',
        '#.##.##.##.##..#',
        '################'
      ] },
      ring_room: { tags: ['big','room'], rows: [
        '####################',
        '#..................#',
        '#..................#',
        '#..##############..#',
        '#..#............#..#',
        '#..#............#..#',
        '#..#..########..#..#',
        '#..#..#......#..#..#',
        '#..#..#..g...#..#..#',
        '#.....#......#.....#',
        '#.....#......#.....#',
        '#..#..#......#..#..#',
        '#..#..###..###..#..#',
        '#..#............#..#',
        '#..#............#..#',
        '#..######..######..#',
        '#..................#',
        '#........g.........#',
        '#..................#',
        '####################'
      ] },
      shrine: { tags: ['room'], rows: [
        '############',
        '#..........#',
        '#..........#',
        '#...####...#',
        '#...#..#...#',
        '#....g.....#',
        '#..........#',
        '#...#..#...#',
        '#...####...#',
        '#..........#',
        '#..........#',
        '############'
      ] },
      zigzag: { tags: ['room'], rows: [
        '####################',
        '#.......#..........#',
        '#.......#..........#',
        '#..###..#..######..#',
        '#..#....#.......#..#',
        '#..#....#.......#..#',
        '#..#..######....#..#',
        '#..#.......#....#..#',
        '#..#...g...#....#..#',
        '#..#####...#..###..#',
        '#......#...#.......#',
        '#......#...#.......#',
        '#..#...#...#####...#',
        '#..#...........#...#',
        '#..#.....g.....#...#',
        '#..#######.....#...#',
        '#..................#',
        '#..................#',
        '#..................#',
        '####################'
      ] },
      diamond: { tags: ['room'], rows: [
        '########..########',
        '#######....#######',
        '######......######',
        '#####........#####',
        '####..........####',
        '###............###',
        '##..............##',
        '#................#',
        '........g.........',
        '..................',
        '#................#',
        '##..............##',
        '###............###',
        '####..........####',
        '#####........#####',
        '######......######',
        '#######....#######',
        '########..########'
      ] },
      twin_rooms: { tags: ['room'], rows: [
        '####################',
        '#........##........#',
        '#........##........#',
        '#...g....##....g...#',
        '#........##........#',
        '#..................#',
        '#..................#',
        '#........##........#',
        '#........##........#',
        '#........##........#',
        '#........##........#',
        '#..................#',
        '#..................#',
        '####################'
      ] },
      collapsed: { tags: ['room'], rows: [
        '##################',
        '###.....####....##',
        '##.......##......#',
        '#........##.......',
        '#....g............',
        '#......###........',
        '##....#####.......',
        '###...#####....###',
        '##.....###.....###',
        '#...............##',
        '#..........g.....#',
        '#...##............',
        '#..####...........',
        '#..###.......##...',
        '##...........###..',
        '###......##.......',
        '####....####.....#',
        '##################'
      ] },
      vault: { tags: ['treasure'], rows: [
        '############',
        '#..........#',
        '#.$......$.#',
        '#..........#',
        '#....##....#',
        '#..........#',
        '#..........#',
        '#....##....#',
        '#..........#',
        '#.$......$.#',
        '#..........#',
        '############'
      ] },
      court: { tags: ['big','room'], rows: [
        '######################',
        '#....................#',
        '#....................#',
        '#..####........####..#',
        '#..#..............#..#',
        '#..#..............#..#',
        '#.......######.......#',
        '#.......#....#.......#',
        '#.......#.n..#.......#',
        '#..............g.....#',
        '#....................#',
        '#....................#',
        '#.....g..............#',
        '#.......#....#.......#',
        '#.......######.......#',
        '#..#..............#..#',
        '#..#..............#..#',
        '#..####........####..#',
        '#....................#',
        '#....................#',
        '#....................#',
        '######################'
      ] },
      traps: { tags: ['room'], rows: [
        '##################',
        '#................#',
        '#.##.##.##.##.##.#',
        '#................#',
        '#................#',
        '#.##.##.##.##.##.#',
        '#.......n........#',
        '#................#',
        '#.##.##.##.##.##.#',
        '#................#',
        '#.......g........#',
        '#.##.##.##.##.##.#',
        '#................#',
        '#................#',
        '#.##.##.##.##.##.#',
        '#................#',
        '#................#',
        '##################'
      ] }
    }
  },
  plans: {
    pyrA: { rows: [
      'T-R-R-R-E',
      '| . | . |',
      'R-B-R . R',
      '| | | . |',
      'R-R-N-R-R',
      '. | . | |',
      'H-R-R-B-R',
      '. . | . |',
      'R-R-S-R-T'
    ] },
    pyrB: { rows: [
      'E-R-R . T',
      '. . | . |',
      'R-B-R-R-R',
      '| . . . |',
      'R . N-R-R',
      '| . | . .',
      'R-R-R-B-H',
      '| . | . |',
      'T . S-R-R'
    ] },
    pyrC: { rows: [
      'R-R-E . H',
      '| . | . |',
      'R . R-B-R',
      '| . | . .',
      'B-N-R-R-T',
      '| . . . |',
      'R-R-R . R',
      '. . | . |',
      'T-R-S-R-R'
    ] }
  },
  dungeons: {
    // mid: 2층(틀 2번)마다 중간보스 방 — 이름 · 체력 배수 · 같이 나오는 졸개 수
    desert_pyramid: { theme: 'pyramid', plans: ['pyrA', 'pyrB', 'pyrC'], mid: { name: '왕묘 수호 미라', hp: 10, adds: 8 },
      trueBoss: { name: '태양신의 화신 파라오', hp: 3, power: 1.3, shadowHp: .6, gold: 600, material: 8, chests: 2 } }   // v2.52d 하루 1번(오전 9시) 찐 보스   // 시범: 보스 층 빼고 전부
  }
};

// v2.52b 던전 에디터에서 저장한 것(이 기기 안)을 덮어 쓴다. 작업자(본부 시뮬)에는 localStorage가 없어 그냥 넘어간다.
(() => {
  try {
    const e = JSON.parse(localStorage.getItem('rp_dungeon_edits') || 'null'); if (!e) return;
    const D = window.DUNGEON_MAPS;
    for (const [th, ps] of Object.entries(e.pieces || {})) Object.assign(D.pieces[th] ||= {}, ps);
    Object.assign(D.plans, e.plans || {});
    for (const [k, d] of Object.entries(e.dungeons || {})) D.dungeons[k] = { ...(D.dungeons[k] || {}), ...d };
  } catch (_) {}
})();

window.DungeonBuild = (() => {
  'use strict';
  const M = () => window.DUNGEON_MAPS;
  const point = (x, y) => ({ x: x + .5, y: y + .5 });
  // 이 판을 새 조립기로 열지: 데이터가 있는 던전, 보스 층(3)은 아직 옛 판
  function planFor(c) {
    const d = M()?.dungeons?.[c.dungeon]; if (!d || c.floor === 3 || c.forceShape) return null;
    return d;
  }
  function shape(piece, rand) {   // 뒤집기·돌리기
    let g = piece.rows.map(r => [...r]);
    if (rand() < .5) g = g.map(r => r.reverse());
    if (rand() < .5) g.reverse();
    if (rand() < .5) g = g[0].map((_, x) => g.map(r => r[x]));
    return g;
  }
  function parsePlan(plan) {
    const rows = plan.rows, H = (rows.length + 1) >> 1, W = (Math.max(...rows.map(r => r.length)) + 1) >> 1, cells = [], links = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const ch = rows[y * 2]?.[x * 2] || '.'; if (ch !== '.' && ch !== ' ') cells.push({ x, y, kind: ch }); }
    const at = (x, y) => cells.find(c => c.x === x && c.y === y);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (rows[y * 2]?.[x * 2 + 1] === '-' && at(x, y) && at(x + 1, y)) links.push([at(x, y), at(x + 1, y)]);
      if (rows[y * 2 + 1]?.[x * 2] === '|' && at(x, y) && at(x, y + 1)) links.push([at(x, y), at(x, y + 1)]);
    }
    return { W, H, cells, links };
  }
  // opts.plan: 이 층 틀로(에디터 미리 보기) · opts.d: 던전 데이터 직접
  function layout(c, caps, opts = {}) {
    const d = opts.d || planFor(c), D = M(), S = D.slot, rand = GameRandom.randomFor('built:' + c.dungeon + ':' + c.seed + ':' + (opts.depth || HordeCave.depthOf(c)));
    const planKey = d.plans[Math.floor(rand() * d.plans.length)], plan = parsePlan(opts.plan ? (D.plans[opts.plan] || opts.plan) : D.plans[planKey]);
    const flip = rand() < .5, mir = rand() < .5;   // 층 틀도 좌우·위아래 뒤집기
    for (const cl of plan.cells) { if (flip) cl.x = plan.W - 1 - cl.x; if (mir) cl.y = plan.H - 1 - cl.y; }
    if (!plan.cells.some(c => c.kind === 'S') || !plan.cells.some(c => c.kind === 'E')) throw Error('층 틀에 입구(S)·계단(E)이 없음');
    const width = plan.W * S + 4, height = plan.H * S + 4;
    const m = { width, height, shape: 'built', cap: caps.built, freeRoam: true, maze: true, bossGate: null, tiles: Array.from({ length: height }, () => Array(width).fill('wall')) };
    const set = (x, y, t) => { if (x > 0 && y > 0 && x < width - 1 && y < height - 1) m.tiles[y][x] = t; };
    const centerOf = cl => ({ x: 2 + cl.x * S + (S >> 1), y: 2 + cl.y * S + (S >> 1) });
    const pool = Object.values(D.pieces[d.theme]), rooms = pool.filter(p => p.tags.includes('room')), bigs = pool.filter(p => p.tags.includes('big')), vaults = pool.filter(p => p.tags.includes('treasure'));
    const pick = a => a.length ? a[Math.floor(rand() * a.length)] : pool[Math.floor(rand() * pool.length)];
    const groups = [], treasures = [], devices = [];
    for (const cl of plan.cells) {
      const p = cl.kind === 'B' || cl.kind === 'M' ? pick(bigs) : cl.kind === 'T' || cl.kind === 'H' ? pick(vaults) : pick(rooms);
      const g = shape(p, rand), ph = g.length, pw = g[0].length, o = centerOf(cl), x0 = o.x - (pw >> 1), y0 = o.y - (ph >> 1);
      cl.marks = { g: [], $: [], n: [] };
      g.forEach((row, j) => row.forEach((ch, i) => { if (ch === '#') return; set(x0 + i, y0 + j, 'tfloor'); if (cl.marks[ch]) cl.marks[ch].push(point(x0 + i, y0 + j)); }));
      set(o.x, o.y, 'tfloor');
    }
    for (const [a, b] of plan.links) {   // 두 칸 가운데를 폭 3 길로 잇는다
      const A = centerOf(a), B = centerOf(b);
      for (let x = Math.min(A.x, B.x); x <= Math.max(A.x, B.x); x++) for (let k = -1; k <= 1; k++) set(x, A.y + k, 'tfloor');
      for (let y = Math.min(A.y, B.y); y <= Math.max(A.y, B.y); y++) for (let k = -1; k <= 1; k++) set(A.x + k, y, 'tfloor');
    }
    // v2.52c 중간보스 방: 틀의 M, 없으면 입구→계단 지름길 위의 큰 방(B), 없으면 지름길 가운데 방
    let mid = null;
    if (d.mid && (opts.mid ?? c.floor === 2)) {
      const adj = new Map(plan.cells.map(x => [x, []])); for (const [a, b] of plan.links) { adj.get(a).push(b); adj.get(b).push(a); }
      const s0 = plan.cells.find(x => x.kind === 'S'), e0 = plan.cells.find(x => x.kind === 'E'), prev = new Map([[s0, null]]), q = [s0];
      while (q.length) { const a = q.shift(); for (const b of adj.get(a)) if (!prev.has(b)) { prev.set(b, a); q.push(b); } }
      const path = []; for (let x = e0; x; x = prev.get(x)) path.unshift(x);
      mid = plan.cells.find(x => x.kind === 'M') || path.find(x => x.kind === 'B') || path.filter(x => x.kind === 'R')[Math.floor(path.length / 2) - 1] || path.find(x => x.kind === 'R');
      if (mid) {
        const o = centerOf(mid), x0 = 2 + mid.x * S, y0 = 2 + mid.y * S, doors = [], doorAt = [];
        for (const [a, b] of plan.links) {
          if (a !== mid && b !== mid) continue;
          const other = a === mid ? b : a, dx = Math.sign(other.x - mid.x), dy = Math.sign(other.y - mid.y);
          const bx = dx > 0 ? x0 + S - 1 : dx < 0 ? x0 : o.x, by = dy > 0 ? y0 + S - 1 : dy < 0 ? y0 : o.y;
          for (let k = -1; k <= 1; k++) { const tx = dx ? bx : bx + k, ty = dy ? by + k : by; if (m.tiles[ty]?.[tx] === 'tfloor') doors.push(ty * width + tx); }
          doorAt.push(point(bx, by));
        }
        m.midBoss = { ...point(o.x, o.y), box: [x0, y0, x0 + S, y0 + S], doors, doorAt, name: d.mid.name };
      }
    }
    for (const cl of plan.cells) {
      const o = centerOf(cl), c0 = point(o.x, o.y);
      if (cl === mid) continue;
      if (cl.kind === 'S') m.entry = c0;
      else if (cl.kind === 'E') m.exit = c0;
      else if (cl.kind === 'T' || cl.kind === 'H') treasures.push(cl.marks.$[0] || c0);
      else if (cl.kind === 'N') devices.push(cl.marks.n[0] || c0);
      if (cl.kind === 'R' || cl.kind === 'B' || cl.kind === 'N') { groups.push({ ...c0, big: cl.kind === 'B' }); for (const g of cl.marks.g.slice(0, 1)) if (Math.hypot(g.x - c0.x, g.y - c0.y) > 5) groups.push(g); }
      for (const n of cl.marks.n) if (!devices.includes(n) && cl.kind !== 'N' && devices.length < 6) devices.push(n);
    }
    m.center = groups.find(g => g.big) || groups[0];
    m.treasures = treasures.slice(0, 4); m.deviceSpots = devices.slice(0, 6);
    m.wideGroups = groups.slice(0, 22);
    m.plan = plan;
    m.sections = [{ kind: 'pack', room: 0, top: 0, bottom: height, center: m.entry.x }];
    m.stairs = [m.exit.x, m.exit.y]; m.entry = [m.entry.x, m.entry.y];
    return m;
  }
  return { planFor, layout, parsePlan };
})();
