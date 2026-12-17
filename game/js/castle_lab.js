// 새 성 외곽 시험판(2026-12-16, 설계_새성_1부_외곽 1걸음): 색 도형으로 그린 46×36 성에 몹 무리를 보내
// 다리·옹성으로 몰리는지, 포대 30자리가 어떻게 겹치는지 폰에서 먼저 본다. 게임 규칙·저장과는 따로 돈다.
// 수치(몹 체력·문 부수는 속도 등)는 시험용 첫 값이다. 밸런스는 나중.
(() => {
  'use strict';
  const OX = 10, OY = 10, GW = 68, GH = 56;                    // 로컬 칸 -10..57 × -10..45 를 격자 0..67 × 0..55 로
  const T = { GRASS: 0, STAKE: 1, MOAT: 2, BRIDGE: 3, FLOOR: 4, YARD: 5, KEEP: 6, WALL: 7, ROAD: 8, BLOCK: 9, STONE: 10, PALLET: 11, COURT: 12 };   // BLOCK = 건물 블록(가건물), STONE = 성 안 돌 받침·격벽
  const solid = t => t === T.WALL || t === T.BLOCK || t === T.STONE || t === T.PALLET || t === T.COURT;   // PALLET = 야적장 받침대(쌓인 양과 상관없이 늘 못 지나감)
  // 무기 적재함: 가진 장비를 등급 점수(강화 ×10 + 특별 5) 순으로 거치대에 놓고, 위 몇 개에 빛기둥을 세운다
  function rackLayout(W, gear) {
    const cells = W.rackRows.flatMap(r => r.cols.map(x => [x, r.y]));
    const sorted = (gear || []).slice(0, W.storageCap).map((g, k) => Object.assign({ k }, g)).sort((a, b) => (b.enh * 10 + (b.special ? 5 : 0)) - (a.enh * 10 + (a.special ? 5 : 0)) || a.k - b.k);
    const racks = cells.map(([x, y], k) => ({ x, y, item: sorted[k] || null, beam: -1 })), A = W.garrisonArmBonus; let bonus = 0;
    racks.forEach((r, k) => { if (!r.item) return;
      if (k < W.maxBeams) { bonus += (r.item.special ? A.specialBase : A.normalBase) + r.item.enh * A.perEnh; r.beam = W.beamSpecs.reduce((s, b, j) => r.item.enh >= b.minEnh ? j : s, -1); } });
    return { racks, bonus: Math.min(A.maxTotal, bonus), beams: racks.filter(r => r.beam >= 0).length };
  }
  // 적재량(병) → 받침대 칸별 단수. 줄 r, 높이 h 의 차례 = r + h - 1 (낮은 것부터, 같은 차례면 동쪽 칸부터)
  function depotTiers(dep, bottles) {
    const B = Math.max(0, Math.min(bottles, dep.visualCap)), rows = dep.rowOrder.length, cols = dep.colOrder.length, total = dep.rowTierCaps.reduce((a, b) => a + b, 0) * cols;
    const U = B === 0 ? 0 : Math.max(1, Math.min(total, Math.ceil(total * B / dep.visualCap))), list = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) for (let h = 1; h <= dep.rowTierCaps[r]; h++) list.push([r + h - 1, c, r]);
    list.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    const tiers = dep.rowOrder.map(() => dep.colOrder.map(() => 0));
    for (let k = 0; k < U; k++) tiers[list[k][2]][list[k][1]]++;
    return { U, total, tiers, stage: dep.stageAt.reduce((s, at, k) => bottles >= at ? k : s, 0) };
  }
  const kindOf = (L, s) => L.slotKinds[s.kind] || L.innerKinds[s.kind];
  const allSlots = L => L.defenseSlots.concat(L.innerSlots || []);
  const slotById = (L, id) => allSlots(L).find(s => s.id === id);
  const TOWERS = {   // 지금 게임 포대 1단계 값(data.js DEFENSE)에서 가져온 것
    archer:   { name: '석궁', dmg: 8, every: 1.1, range: 7.5, color: '#8fd3ff' },
    magic:    { name: '마법', dmg: 12, every: 2.5, range: 7.5, splash: 1.45, color: '#b89cff' },
    catapult: { name: '투석', dmg: 20, every: 3.2, range: 9.5, splash: 1.4, fly: .5, color: '#d8c8a0' },
    ballista: { name: '쇠뇌', dmg: 14, every: 3, range: 8, pierce: 3, width: .8, big: 1.5, color: '#9fe0c0' },
    oil:      { name: '기름', dmg: 5, every: 14, range: 1.6, duration: 3, tick: 1, color: '#ffd36a' },
  };
  const DEFAULT_TOWER = { tower: 'catapult', munru: 'oil', wall_heavy: 'ballista', wall_chi: 'archer', outer_ground: 'magic', plaza_plinth: 'ballista', roof_perch: 'archer', keep_wall: 'archer', choke: 'none', alley_trap: 'none' };
  const MOB = { hp: 40, speed: 3.5, bigHp: 400, bigSpeed: 2.2, bigShare: .08, hit: 3, hitEvery: 2, perTile: 5, wade: 4 };   // wade: 다리가 막혔을 때 도랑으로 뛰어들기까지 참는 시간(초)

  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const idx = (gx, gy) => gy * GW + gx;
  const inGrid = (gx, gy) => gx >= 0 && gy >= 0 && gx < GW && gy < GH;
  const inRect = (r, x, y) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
  const distRect = (r, x, y) => Math.max(r[0] - x, x - r[2], r[1] - y, y - r[3], 0);   // 체비쇼프 거리(칸)

  // 배치표 → 격자(바닥 종류, 높이, 부술 수 있는 구조물)
  function buildGrid(L, lv, opts) {
    const B = L.bounds, K = B.keep, core = [0, 0, B.w - 1, B.h - 1];
    const tile = new Uint8Array(GW * GH), height = new Float32Array(GW * GH), struct = new Int16Array(GW * GH).fill(-1), structs = [];
    const layer = type => { const o = L.outerLayers.find(x => x.type === type); return o && lv >= o.unlockLv ? o : null; };
    const stakes = layer('stakes'), moat = layer('moat'), pal = layer('palisade');
    const eastGate = L.gates.find(g => g.id === 'east'), barb = eastGate.barbican && lv >= eastGate.barbican.unlockLv ? eastGate.barbican : null;
    const outDist = (x, y) => Math.min(distRect(core, x, y), distRect(L.bulge, x, y));
    const sideOf = (x, y) => x > B.w - 1 ? (y < 0 ? (x - (B.w - 1) > -y ? 'east' : 'north') : y > B.h - 1 ? (x - (B.w - 1) > y - (B.h - 1) ? 'east' : 'south') : 'east')
      : x < 0 ? (y < 0 ? (-x > -y ? 'west' : 'north') : y > B.h - 1 ? (-x > y - (B.h - 1) ? 'west' : 'south') : 'west') : y < 0 ? 'north' : 'south';
    const along = (side, x, y) => side === 'east' || side === 'west' ? y : x;
    const within = (range, v) => range && v >= range[0] && v <= range[1];
    const addStruct = (s, cells) => { s.id = structs.length; s.max = s.hp; s.cells = cells; structs.push(s); for (const [x, y] of cells) struct[idx(x + OX, y + OY)] = s.id; return s; };
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      const x = gx - OX, y = gy - OY, i = idx(gx, gy);
      if (inRect(core, x, y)) {
        const edge = x < B.wallThick || y < B.wallThick || x > B.w - 1 - B.wallThick || y > B.h - 1 - B.wallThick;
        if (edge) { tile[i] = T.WALL; height[i] = (x <= 1 || y <= 1) && !(x >= B.w - 2 || y >= B.h - 2) ? 3 : (x >= B.w - 2 || y >= B.h - 2) && !(x <= 1 || y <= 1) ? 1 : 2; }
        else if (inRect([K.x, K.y, K.x + K.w - 1, K.y + K.h - 1], x, y)) {
          const kEdge = x === K.x || y === K.y || x === K.x + K.w - 1 || y === K.y + K.h - 1;
          tile[i] = kEdge ? T.WALL : T.KEEP; if (kEdge) height[i] = x === K.x + K.w - 1 || y === K.y + K.h - 1 ? 1 : 2;
        } else tile[i] = (y >= 16 && y <= 19 && x > K.x + K.w - 1) || (x >= 21 && x <= 24) ? T.ROAD : T.FLOOR;
        continue;
      }
      const d = outDist(x, y), side = sideOf(x, y), a = along(side, x, y);
      tile[i] = T.GRASS;
      if (moat && d >= moat.dist[0] && d <= moat.dist[1]) tile[i] = within(moat.bridge[side], a) ? T.BRIDGE : T.MOAT;
      else if (stakes && d >= stakes.dist[0] && d <= stakes.dist[1]) tile[i] = within(stakes.gap[side], a) ? T.GRASS : T.STAKE;
      else if (d < (moat ? moat.dist[0] : 4) && within(moat?.bridge[side] || null, a)) tile[i] = T.ROAD;
    }
    // 바깥으로 튀어나온 탑·치
    for (const b of L.bastions) for (let y = b.rect[1]; y <= b.rect[3]; y++) for (let x = b.rect[0]; x <= b.rect[2]; x++) {
      const i = idx(x + OX, y + OY); tile[i] = T.WALL;
      const front = x >= B.w - 2 || y >= B.h - 2;
      height[i] = b.type === 'corner' ? (front ? 2.4 : 4) : (front ? 1.5 : 3.4);
    }
    // 옹성(덧벽 ㄷ자, 입구 2칸)
    if (barb) for (let y = barb.rect[1]; y <= barb.rect[3]; y++) for (let x = barb.rect[0]; x <= barb.rect[2]; x++) {
      const i = idx(x + OX, y + OY);
      if (inRect(barb.yard, x, y) || inRect(barb.mouth, x, y)) tile[i] = T.YARD;
      else { tile[i] = T.WALL; height[i] = 1.2; }
    }
    // 문(부술 수 있음)
    for (const g of L.gates) {
      const cells = []; for (let y = g.rect[1]; y <= g.rect[3]; y++) for (let x = g.rect[0]; x <= g.rect[2]; x++) cells.push([x, y]);
      const hp = Math.round(L.wall.gateHp[lv - 1] * g.hpMul);
      addStruct({ type: 'gate', gate: g.id, name: g.name, hp, reduce: g.id === 'east' && barb ? barb.dmgReduce : 0, shield: 0 }, cells);
      for (const [x, y] of cells) { tile[idx(x + OX, y + OY)] = T.ROAD; height[idx(x + OX, y + OY)] = 0; }
    }
    { const g = K.gate, cells = []; for (let y = g[1]; y <= g[3]; y++) for (let x = g[0]; x <= g[2]; x++) cells.push([x, y]);
      addStruct({ type: 'keepGate', name: '내성문', hp: L.wall.keepGateHp[lv - 1], reduce: 0, shield: 0 }, cells);
      for (const [x, y] of cells) { tile[idx(x + OX, y + OY)] = T.ROAD; height[idx(x + OX, y + OY)] = 0; } }
    // 성 안(2부): 건물 블록과 돌 받침. 대로·사잇길은 블록 사이에 남는 칸이다.
    const inner = opts && opts.inner === false ? [] : L.innerBlocks || [];
    for (const b of inner) for (let y = b.rect[1]; y <= b.rect[3]; y++) for (let x = b.rect[0]; x <= b.rect[2]; x++) {
      if (b.cut && b.cut.some(c => inRect(c, x, y))) continue;
      const i = idx(x + OX, y + OY); tile[i] = b.type === 'block' ? T.BLOCK : T.STONE; height[i] = b.type === 'block' ? 1.1 : .8;
    }
    if ((opts || {}).inner !== false) for (const d of L.potionDepots || []) for (let y = d.palletRect[1]; y <= d.palletRect[3]; y++) for (let x = d.palletRect[0]; x <= d.palletRect[2]; x++) { const i = idx(x + OX, y + OY); tile[i] = T.PALLET; height[i] = .12; }
    const bld = new Int8Array(GW * GH).fill(-1);   // 건물 본채가 선 칸 → buildings 번호(안 세운 터·부속 마당은 -1, 낮은 돌담)
    if ((opts || {}).inner !== false && L.buildings) {
      for (let i = 0; i < tile.length; i++) if (tile[i] === T.BLOCK) height[i] = L.yardH;
      L.buildings.forEach((b, k) => { if (b.yard || lv < b.unlockLv) return; for (let y = b.rect[1]; y <= b.rect[3]; y++) for (let x = b.rect[0]; x <= b.rect[2]; x++) { const i = idx(x + OX, y + OY); if (tile[i] === T.BLOCK) { height[i] = b.h; bld[i] = k; } } });
    }
    if ((opts || {}).inner !== false && L.weaponDepot) { const c = L.weaponDepot.court;   // 무기고 마당: 안쪽은 낮은 바닥(적은 못 들어옴), 동·서 가장자리는 낮은 돌담
      for (let y = c[1]; y <= c[3]; y++) for (let x = c[0]; x <= c[2]; x++) { const i = idx(x + OX, y + OY); if (x === c[0] || x === c[2]) height[i] = .5; else { tile[i] = T.COURT; height[i] = .05; } } }
    // 목책(칸마다 따로 부서짐)
    if (pal) for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      const x = gx - OX, y = gy - OY;
      if (inRect(core, x, y) || tile[idx(gx, gy)] === T.WALL) continue;
      if (outDist(x, y) === pal.dist[0]) addStruct({ type: 'palisade', name: '목책', hp: L.wall.palisadeHp[lv - 1], reduce: 0, shield: 0 }, [[x, y]]);
    }
    return { bld, tile, height, struct, structs, addStruct, layers: { stakes, moat, pal, barb } };
  }

  // 내성 한가운데에서 거꾸로 퍼지는 길 값(작을수록 목표에 가까움). 살아 있는 구조물은 '부수는 데 드는 시간'만큼 비싸다.
  const ROLE_COL = { breacher: '#ffd23f', ranged: '#6fd3ff', raider: '#c58bff', boss: '#B040FF' };
  const ROLE_UNIT = { breacher: 'bomber', ranged: 'slinger', brute: 'ogre', raider: 'wolfrider' };   // 역할 → 새 화풍 유닛 이름(tools/astra_knight_build.py 의 UNITS). 그림이 생기는 대로 켜진다
  const SIDE_UNIT = { east: { boss: 'gobboss' }, north: { swarm: 'skeleton', ranged: 'skelarcher', raider: 'wraith', boss: 'skelboss' }, south: { swarm: 'wolf', breacher: 'boar', brute: 'bear', boss: 'bearboss' }, west: { swarm: 'orc', ranged: 'orcjav', boss: 'ogreboss' } };   // 문 방향 = 종족(주인 12-16): 그 문으로 온 역할의 그림. 없는 역할은 ROLE_UNIT(고블린 종족)으로   // 역할 표식(머리 위 마름모). 빨강은 안 쓴다
  function flow(G, L, trapMap, P) {   // P = 가중치 묶음(없으면 기본). 파쇄병은 저지물 값을 낮춘 둘째 흐름장을 쓴다
    const { tile, struct, structs } = G, dist = new Float64Array(GW * GH).fill(1e9), K = L.bounds.keep;   // 64비트: 32비트로 두면 반올림 때문에 일부 칸이 펼쳐지지 않는다
    const moat = G.layers.moat, stakes = G.layers.stakes;
    const cost = i => { let c = tile[i] === T.MOAT ? moat.cost : tile[i] === T.STAKE ? 1 / (1 - stakes.slow) : 1;
      const s = struct[i] >= 0 ? structs[struct[i]] : null; if (s && s.hp > 0 && !s.open) c += P ? (s.device === 'barricade' ? P.barricade : s.device === 'chain' ? P.chainLocked : (s.type === 'gate' ? 14 : s.type === 'keepGate' ? 9 : 5) * P.gateMul) : s.flowCost || (s.type === 'gate' ? 14 : s.type === 'keepGate' ? 9 : 5);
      if (trapMap && trapMap[i]) c *= P ? P.trap : 1.8; return c; };
    const heap = []; const push = (d, i) => { heap.push([d, i]); let k = heap.length - 1; while (k > 0) { const p = k - 1 >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let m = k; const l = 2 * k + 1, r = l + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    const cx = K.x + (K.w >> 1), cy = K.y + (K.h >> 1);
    for (const [x, y] of [[cx - 1, cy - 1], [cx, cy - 1], [cx - 1, cy], [cx, cy]]) { const i = idx(x + OX, y + OY); dist[i] = 0; push(0, i); }
    while (heap.length) {
      const [d, i] = pop(); if (d > dist[i]) continue;
      const gx = i % GW, gy = (i / GW) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = gx + dx, ny = gy + dy; if (!inGrid(nx, ny)) continue;
        const n = idx(nx, ny); if (solid(tile[n])) continue;
        if (dx && dy && (solid(tile[idx(gx + dx, gy)]) || solid(tile[idx(gx, gy + dy)]))) continue;   // 모서리 끼어들기 금지
        const nd = d + cost(i) * (dx && dy ? 1.414 : 1);
        if (nd < dist[n]) { dist[n] = nd; push(nd, n); }
      }
    }
    return dist;
  }

  function bellField(G, rect, limit) {
    const d = new Float32Array(GW * GH).fill(1e9), q = [];
    for (let y = rect[1]; y <= rect[3]; y++) for (let x = rect[0]; x <= rect[2]; x++) { const i = idx(x + OX, y + OY); d[i] = 0; q.push(i); }
    for (let k = 0; k < q.length; k++) { const i = q[k], gx = i % GW, gy = (i / GW) | 0; if (d[i] >= limit) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = gx + dx, ny = gy + dy; if (!inGrid(nx, ny)) continue; const n = idx(nx, ny); if (solid(G.tile[n]) || d[n] <= d[i] + 1) continue; d[n] = d[i] + 1; q.push(n); } }
    return d;
  }
  function createSim(L, opts = {}) {
    const lv = Math.max(1, Math.min(5, opts.lv || 1)), rand = rng(opts.seed || 1), count = opts.count || 300;
    const sides = opts.sides || ['east'], withTowers = opts.towers !== false, spawnOver = opts.spawnOver ?? 18, wade = opts.wade ?? MOB.wade;
    const G = buildGrid(L, lv, opts), trapMap = new Uint8Array(GW * GH); let dist = flow(G, L, trapMap);
    const occ = new Uint16Array(GW * GH), mobs = [], shots = [], pools = [];
    const pick = opts.pick || {};   // 자리 번호 → 포대 종류('none' = 비움). 없으면 자리 종류의 기본 포대
    function makeTower(s, type) {
      const base = TOWERS[type], cx = (s.rect[0] + s.rect[2] + 1) / 2, cy = (s.rect[1] + s.rect[3] + 1) / 2;
      const t = { slot: s, type, x: cx, y: cy, cool: rand() * base.every, fired: 0, active: false, range: base.range, dmg: base.dmg, every: base.every, splash: base.splash || 0, pierce: base.pierce || 0, shotsFired: 0, kills: 0 };
      if (s.kind === 'tower') t.range *= 1 + L.wall.towerRange[lv - 1];
      if (s.kind === 'munru') { t.dmg *= 1.25; if (type === 'oil') t.range += .6; }
      if (s.kind === 'wall_chi' && t.pierce) t.pierce += 3;
      if (s.kind === 'outer_ground') t.every /= 1.2;
      return t;
    }
    const typeFor = s => pick[s.id] || opts.fill?.[s.kind] || DEFAULT_TOWER[s.kind];
    let dirty = false;
    const slots = opts.inner === false ? L.defenseSlots : allSlots(L), devices = L.innerDevices || {};
    const towers = withTowers ? slots.filter(s => lv >= s.unlockLv && TOWERS[typeFor(s)]).map(s => makeTower(s, typeFor(s))) : [];
    // 길목 장치(바리케이드·사슬문): 부술 수 있는 구조물로 놓고 길찾기 값을 다시 편다
    const chokes = new Map(), traps = new Map(), bells = new Map(); let chainCool = 0;
    function setFloor(s, type) {   // 골목 바닥: 덫판·미끼 종(부서지지 않는다)
      traps.delete(s.id); bells.delete(s.id);
      if (type === 'trap') traps.set(s.id, { slot: s.id, rect: s.rect, hits: 0 });
      if (type === 'bell') bells.set(s.id, { slot: s.id, rect: s.rect, x: (s.rect[0] + s.rect[2] + 1) / 2, y: (s.rect[1] + s.rect[3] + 1) / 2, field: bellField(G, s.rect, 14), ring: 0, cool: 0, rings: 0, caught: 0 });
      trapMap.fill(0); for (const t of traps.values()) for (let y = t.rect[1]; y <= t.rect[3]; y++) for (let x = t.rect[0]; x <= t.rect[2]; x++) trapMap[idx(x + OX, y + OY)] = 1;
      dirty = true; return true;
    }
    function toggleChains(id) {   // 사슬문 여닫기: id 없으면 전부(하나라도 잠겨 있으면 다 열고, 아니면 다 잠금)
      const list = [...chokes.values()].filter(d => d.device === 'chain' && d.hp > 0 && (id == null || d.slot === id)); if (!list.length || chainCool > 0) return false;
      const open = list.some(d => !d.open); for (const d of list) d.open = open;
      chainCool = devices.chain.toggleCool[lv - 1]; dirty = true; return true;
    }
    function setDevice(s, type) {
      const old = chokes.get(s.id); if (old) { old.hp = 0; for (const [x, y] of old.cells) G.struct[idx(x + OX, y + OY)] = -1; chokes.delete(s.id); }
      const d = devices[type];
      if (d) { const cells = []; for (let y = s.rect[1]; y <= s.rect[3]; y++) for (let x = s.rect[0]; x <= s.rect[2]; x++) cells.push([x, y]);
        chokes.set(s.id, G.addStruct({ type: 'device', device: type, name: d.name, slot: s.id, hp: d.hp[lv - 1], flowCost: d.flowCost, reflect: d.reflect, reduce: 0, shield: 0 }, cells)); }
      dirty = true; return true;
    }
    for (const s of slots) if (devices[typeFor(s)] && lv >= s.unlockLv && lv >= devices[typeFor(s)].unlockLv) (s.kind === 'alley_trap' ? setFloor : setDevice)(s, typeFor(s));
    dist = flow(G, L, trapMap);
    function setTower(id, type) {   // 굴리는 도중에 한 자리의 포대·장치를 바꾸거나 비운다
      const s = slots.find(x => x.id === id); if (!s || lv < s.unlockLv) return false;
      if (type !== 'none' && !kindOf(L, s).allow.includes(type)) return false;
      if (s.kind === 'choke' || s.kind === 'alley_trap') { if (type !== 'none' && lv < devices[type].unlockLv) return false; return (s.kind === 'choke' ? setDevice : setFloor)(s, type); }
      if (type !== 'none' && !TOWERS[type]) return false;
      const k = towers.findIndex(t => t.slot.id === id); if (k >= 0) towers.splice(k, 1);
      if (type !== 'none') towers.push(makeTower(s, type));
      return true;
    }
    const stats = { time: 0, spawned: 0, killed: 0, leaked: 0, viaBridge: 0, viaMoat: 0, peakZone: L.killZones.map(() => 0), peakActive: 0, gateDown: {}, result: null, structHits: 0, lastStand: null, potions: 0, potionsFree: 0, guardsLost: 0, heroDown: null, scorched: [], boss: null, bosses: [], suicides: 0, rallies: 0, roles: {}, rangedShots: 0, raided: 0, breachHits: 0 };
    const portcullis = L.gates.filter(g => g.portcullis && lv >= 3).map(g => ({ gate: g.id, cool: 0, every: lv >= 5 ? 30 : 45, drops: 0 }));
    const SPAWN = { east: () => [56 + rand() * 1.5, 4 + rand() * 28], west: () => [-9.5 + rand() * 1.5, 4 + rand() * 28], north: () => [8 + rand() * 30, -9.5 + rand() * 1.5], south: () => [8 + rand() * 30, 43.5 + rand() * 1.5] };
    let toSpawn = count, spawnAcc = 0;
    function spawn() {
      const side = sides[stats.spawned % sides.length], [x, y] = SPAWN[side](), big = rand() < MOB.bigShare;
      mobs.push({ x, y, hp: big ? MOB.bigHp : MOB.hp, max: big ? MOB.bigHp : MOB.hp, big, speed: (big ? MOB.bigSpeed : MOB.speed) * (.9 + rand() * .2), stun: 0, hitCool: rand() * MOB.hitEvery, crossed: false, attacking: false, wait: 0, moving: false, fx: -1, fy: 0, ox: rand() - .5, oy: rand() - .5, dead: false, moved: 0 });
      stats.spawned++; toSpawn--;
    }
    // 침공 물결(4부 1걸음): 물결마다 문 방향이 다르고, 앞 물결이 다 죽기를 기다리지 않고 겹쳐 온다
    const RD = opts.raid && L.raids ? L.raids[lv] : null, RT = L.raids ? L.raids.timing : null;
    const raid = RD ? { wave: -1, waves: RD.waves.length, groups: [], spawning: false, waveTotal: 0, lastSpawnAt: 0, countdown: null, lead: 3, total: RD.waves.reduce((n, w) => n + w.groups.reduce((a, g) => a + g.count, 0), 0), calls: 0, bonus: 0, side1: rand() < .5 ? 'north' : 'south', peak: 0 } : null;
    const gateSide = g => g === 'SIDE1' ? raid.side1 : g === 'SIDE2' ? (raid.side1 === 'north' ? 'south' : 'north') : ({ E: 'east', N: 'north', S: 'south', W: 'west' })[g];
    const forecast = k => raid && RD.waves[k] ? RD.waves[k].groups.map(g => ({ side: gateSide(g.gate), count: g.count, boss: !!g.boss, delay: g.delay || 0 })) : null;
    const ROLES = L.enemyRoles || {}, useRoles = opts.roles !== false, hasBreach = !!RD && useRoles && RD.waves.some(w => w.groups.some(g => g.mix.breacher));
    let distB = null;   // 파쇄병 전용 흐름장(바리케이드·사슬문·성문 값을 낮춤 → 돌아가지 않고 곧장 부수러 간다)
    const pickRole = mix => { let r = rand(); for (const k of useRoles ? ['brute', 'breacher', 'ranged', 'raider'] : ['brute']) { r -= mix[k] || 0; if (r < 0) return k; } return 'swarm'; };
    function spawnAt(side, role, tier, at) {   // at: 대장이 불러낸 졸개의 자리(마릿수·처치 수에 안 센다)
      const [x, y] = at || SPAWN[side](), brute = role === 'brute', boss = role === 'boss', R0 = ROLES[role] || { hpMul: 1, spdMul: 1 }, hp = brute ? MOB.bigHp : MOB.hp * (tier === 'high' ? R0.hpMul5 : R0.hpMul);
      const m = { x, y, role, side, hp, max: hp, big: brute || boss, boss, tier, speed: (brute ? MOB.bigSpeed : MOB.speed * R0.spdMul) * (boss ? 1 : .9 + rand() * .2), stun: 0, hitCool: rand() * MOB.hitEvery, crossed: false, attacking: false, wait: 0, moving: false, fx: -1, fy: 0, ox: rand() - .5, oy: rand() - .5, dead: false, moved: 0, look: rand() * .25, tgt: null, charge: 0, chargeOn: null, taunt: 0, slowT: 0, aura: false };
      mobs.push(m);
      if (boss) { bosses.push(m); m.bstat = stats.boss = { tier, hp, side, slams: 0, heroSlams: 0, downAt: null, shocked: 0, uniques: 0, breaks: 0, reflects: 0, chain: 0, summoned: 0, crashes: 0 }; stats.bosses.push(m.bstat); if (uqOn && UQ[side]) m.uq = { cd: UQ[side].first, st: null, t: 0 }; }   // 대장은 마릿수에 안 센다. 5단계는 중간 물결에도 1기(주인 12-16)
      else if (at) return m;
      else stats.spawned++;
      stats.roles[role] = (stats.roles[role] || 0) + 1;
    }
    const bosses = [], pops = [], SUICIDE = new Set(useRoles && L.raids ? L.raids.suicideSides || [] : []); let auraT = 0, shock = null;
    // 16부 작업 1: 대장 고유 공격 공통 틀(예고 → 타격 → 뒤처리, 예고를 끊으면 2.2초 무방비). 피해는 성문 강타 1회(slamDmg)에 대한 비율.
    // 문마다 다른 모양(화약통 3개·소환·돌진·균열)은 작업 3~5에서 fire를 갈아 끼운다 — 지금은 겨눈 자리 둘레 r칸을 한 번 때리는 공통 타격.
    const UQ = { east: { first: 4, cd: 10, range: 5.5, wind: 1.5, rec: .75, vuln: .25, r: 1.1, gate: .45, gateCap: 1.1, struct: .9, hero: .24, guard: .36, barrels: true, gap: 2.5, fly: .35, backWin: .45, backR: 2.2, backBoss: .8, backMob: 1.2 },
      north: { first: 5, cd: 13, range: 5, wind: 1.8, rec: 1, vuln: .3, r: 3.5, gate: .35, struct: .35, hero: .21, guard: .25, chill: { hero: [2.5, .3, .2], guard: [3, .35, .35], tower: [3, .26] }, summon: { r: 2.8, cap: 8, heal: .5 } },
      south: { first: 3.5, cd: 9.5, range: 6, wind: 1.4, rec: .8, vuln: .25, recHit: 1.3, vulnHit: .4, w: 2.2, len: 5.5, dash: .45, gate: .85, struct: 1.1, hero: .27, guard: .45, heroPush: 1.2, guardPush: 1 },
      west: { first: 4.5, cd: 11.5, range: 6.5, wind: 1.6, rec: 1.25, vuln: .35, w: 2, len: 6.5, line: true, gate: 1.35, struct: 1.6, hero: .36, guard: .55, heroPush: .6 } };
    const UQ_GUARD_BRACE = .75;   // 예고 안의 수비대는 버티는 자세라 고유 공격을 25% 덜 받는다(16부 7절)
    const UQ_STAG = 2.2, UQ_STAG_DMG = .5, UQ_PTS = { hit: 20, special: 65, tower: 5, specialEvery: 3.5 }, uqOn = opts.unique !== false;
    function uqTry(m, tx, ty) {   // 쿨다운이 끝났고 겨눌 곳이 사거리 안이면 예고를 시작한다(성문 강타·기사 반격보다 먼저)
      const q = m.uq, U = q && UQ[m.side]; if (!U || q.st || q.cd > 0 || Math.hypot(tx - m.x, ty - m.y) > U.range) return false;
      q.st = 'wind'; q.t = U.wind; q.need = U.wind; q.ax = tx; q.ay = ty; q.barMax = q.nextMax || 100; q.bar = q.barMax; q.nextMax = 0; m.charge = 0; m.chargeOn = null; m.fx = tx - m.x || m.fx; m.fy = ty - m.y || m.fy; q.pts = null; q.vuln = U.vuln;
      { const d = Math.hypot(tx - m.x, ty - m.y) || 1; q.ux = (tx - m.x) / d; q.uy = (ty - m.y) / d; q.x0 = m.x; q.y0 = m.y; if (U.chill) { q.ax = m.x; q.ay = m.y; } }   // 방향은 예고를 시작할 때 잠긴다. 한기 폭발은 대장 발밑이 중심
      if (U.barrels) {   // 동문 화약 두목: 겨눈 쪽 3.5칸 앞(가까우면 겨눈 자리)에 좌·중·우 2.5칸 간격으로 화약통 세 개
        const d = Math.hypot(tx - m.x, ty - m.y) || 1, ux = (tx - m.x) / d, uy = (ty - m.y) / d, cd0 = Math.min(d, 3.5), cx0 = m.x + ux * cd0, cy0 = m.y + uy * cd0;
        q.pts = [-1, 0, 1].map(k => ({ x: cx0 - uy * k * U.gap, y: cy0 + ux * k * U.gap, back: false })); q.ax = cx0; q.ay = cy0;
      }
      return true;
    }
    function uqFire(m) {
      const U = UQ[m.side], q = m.uq, D = m.tier === 'high' ? ROLES.boss.slamDmg5 : ROLES.boss.slamDmg; m.bstat.uniques++;
      if (q.pts) {   // 화약통 세 개가 한꺼번에 터진다. 성문은 여러 개를 맞아도 합이 gateCap까지. 기사가 쳐낸 통은 대장 쪽으로 돌아가 터진다
        const got = new Map(); let back = 0;
        for (const p of q.pts) { if (p.back) { back++; continue; } pops.push({ x: p.x, y: p.y, t: .35 });
          const hitS = new Set();
          for (let y = Math.floor(p.y - U.r); y <= p.y + U.r; y++) for (let x = Math.floor(p.x - U.r); x <= p.x + U.r; x++) { const j = tileAt(x + .5, y + .5), sid = j >= 0 ? G.struct[j] : -1; if (sid < 0 || hitS.has(sid) || Math.hypot(x + .5 - p.x, y + .5 - p.y) > U.r + .5) continue; hitS.add(sid); const s = G.structs[sid]; if (s.hp <= 0 || s.open) continue;
            const isGate = s.type === 'gate' || s.type === 'keepGate', want = D * (isGate ? U.gate : U.struct), room = isGate ? Math.max(0, D * U.gateCap - (got.get(sid) || 0)) : want, d1 = Math.min(want, room); if (d1 > 0) { got.set(sid, (got.get(sid) || 0) + d1); hitStruct(s, d1); } }
          for (const u of units) { const du = Math.hypot(u.x - p.x, u.y - p.y); if (u.dead || du > U.r) continue; hitUnit(u, D * (u.hero ? U.hero : U.guard * UQ_GUARD_BRACE));
            if (u.hero && !u.dead) { const k = .8 / (du || 1), nx = u.x + (u.x - p.x) * k, ny = u.y + (u.y - p.y) * k, j = tileAt(nx, ny); if (j >= 0 && !solid(G.tile[j])) { u.x = nx; u.y = ny; } } } }
        q.st = 'rec'; q.t = U.rec; q.cd = U.cd;   // 되돌아온 통의 피해는 뒤처리(받는 피해 +25%) 상태에서 들어간다
        if (back) { m.bstat.reflects += back; pops.push({ x: m.x, y: m.y, t: .45 }); const hero = units.find(u => u.hero) || null, B = ROLES.breacher;
          for (const o of mobs.slice()) { if (o.dead || o === m || Math.hypot(o.x - m.x, o.y - m.y) > U.backR) continue;
            if (o.role === 'breacher' && SUICIDE.has(o.side)) { o.dead = true; stats.killed++; m.bstat.chain++; pops.push({ x: o.x, y: o.y, t: .35 }); for (const o2 of mobs) if (!o2.dead && !o2.boss && Math.hypot(o2.x - o.x, o2.y - o.y) <= 1.8) hurt(o2, B.suicideDmg, hero); }   // 주인 12-16: 쳐낸 통만 적 자폭병을 연쇄로 터뜨린다
            else hurt(o, D * U.backMob * back, hero); }
          hurt(m, D * U.backBoss * back, null); }
        return;
      }
      if (U.dash) { q.st = 'act'; q.t = U.dash; q.left = U.len; q.hitU = new Set(); q.hitS = new Set(); q.cd = U.cd; return; }   // 남문 곰: 잠긴 방향으로 5.5칸을 0.45초에 달린다(uqStep이 굴린다)
      if (U.line) {   // 서문 오우거 군주: 잠긴 방향으로 폭 2 × 길이 6.5칸 띠를 한 번에 내려친다
        const inLine = (x, y) => { const a = (x - m.x) * q.ux + (y - m.y) * q.uy, p = Math.abs(-(x - m.x) * q.uy + (y - m.y) * q.ux); return a >= -.3 && a <= U.len && p <= U.w / 2 + .3; }, seenL = new Set();
        for (let k = 0; k <= U.len * 2; k++) for (const o of [-.7, 0, .7]) { const x = m.x + q.ux * k / 2 - q.uy * o, y = m.y + q.uy * k / 2 + q.ux * o, j = tileAt(x, y), sid = j >= 0 ? G.struct[j] : -1; if (sid < 0 || seenL.has(sid)) continue; seenL.add(sid); const s = G.structs[sid]; if (s.hp > 0 && !s.open) hitStruct(s, D * (s.type === 'gate' || s.type === 'keepGate' ? U.gate : U.struct)); }
        for (const u of units) if (!u.dead && inLine(u.x, u.y)) { hitUnit(u, D * (u.hero ? U.hero : U.guard * UQ_GUARD_BRACE)); if (u.hero && !u.dead) uqPush(u, -q.uy, q.ux, U.heroPush, m); }
        pops.push({ x: m.x + q.ux * U.len / 2, y: m.y + q.uy * U.len / 2, t: .45 }); q.st = 'rec'; q.t = U.rec; q.cd = U.cd; return;
      }
      if (U.chill) {   // 북문 해골 군주: 발밑 3.5칸 한기 폭발(기절 없이 느려지기만) + 해골 병사 2·궁수 2 소환
        for (const u of units) if (!u.dead && Math.hypot(u.x - m.x, u.y - m.y) <= U.r) { const c = u.hero ? U.chill.hero : U.chill.guard; u.chill = c[0]; u.chillMove = c[1]; u.chillAtk = c[2]; }
        for (const t of towers) if (t.x != null && Math.hypot(t.x - m.x, t.y - m.y) <= U.r) t.chill = U.chill.tower[0];
        const mine = mobs.filter(o => !o.dead && o.summon === m);
        if (mine.length + 4 > U.summon.cap) for (const o of mine) o.hp = Math.min(o.max, o.hp + o.max * U.summon.heal);   // 상한(8)을 넘으면 새로 부르지 않고 있는 해골을 고친다
        else { const spots = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => { for (const k of [U.summon.r, U.summon.r - 1, 0]) { const x = m.x + dx * k, y = m.y + dy * k, j = tileAt(x, y); if (j >= 0 && !solid(G.tile[j]) && !(G.struct[j] >= 0 && G.structs[G.struct[j]].hp > 0 && !G.structs[G.struct[j]].open)) return [x, y]; } return [m.x, m.y]; });
          const fwd = p => (p[0] - m.x) * q.ux + (p[1] - m.y) * q.uy; spots.sort((a, c) => fwd(c) - fwd(a));   // 문 쪽 두 자리는 병사, 뒤쪽 두 자리는 궁수
          spots.forEach((p, k) => { spawnAt(m.side, k < 2 ? 'swarm' : 'ranged', null, p).summon = m; pops.push({ x: p[0], y: p[1], t: .35 }); }); m.bstat.summoned += 4; }
      }
      pops.push({ x: q.ax, y: q.ay, t: .35 });
      const seen = new Set();
      for (let y = Math.floor(q.ay - U.r); y <= q.ay + U.r; y++) for (let x = Math.floor(q.ax - U.r); x <= q.ax + U.r; x++) { const j = tileAt(x + .5, y + .5), sid = j >= 0 ? G.struct[j] : -1; if (sid < 0 || seen.has(sid) || Math.hypot(x + .5 - q.ax, y + .5 - q.ay) > U.r) continue; seen.add(sid); const s = G.structs[sid]; if (s.hp > 0 && !s.open) hitStruct(s, D * (s.type === 'gate' || s.type === 'keepGate' ? U.gate : U.struct)); }
      for (const u of units) if (!u.dead && Math.hypot(u.x - q.ax, u.y - q.ay) <= U.r) hitUnit(u, D * (u.hero ? U.hero : U.guard * UQ_GUARD_BRACE));
      q.st = 'rec'; q.t = U.rec; q.cd = U.cd;
    }
    function uqPush(u, px, py, d, m) {   // 옆으로 밀어낸다(대장을 기준으로 더 먼 쪽). 벽 안으로는 안 밀린다. 기절은 없다
      const sgn = (u.x - m.x) * px + (u.y - m.y) * py >= 0 ? 1 : -1, nx = u.x + px * sgn * d, ny = u.y + py * sgn * d, j = tileAt(nx, ny); if (j >= 0 && !solid(G.tile[j])) { u.x = nx; u.y = ny; }
    }
    function uqDash(m, dt) {   // 곰 돌진: 사람·목책은 뚫고 지나가고(목책이 버티면 거기서 멈춤), 성문·성벽에 닿으면 멈춰 머리가 울린다(뒤처리 1.3초, 받는 피해 +40%)
      const U = UQ[m.side], q = m.uq, D = m.tier === 'high' ? ROLES.boss.slamDmg5 : ROLES.boss.slamDmg; let go = Math.min(q.left, U.len / U.dash * dt), crash = false;
      while (go > 1e-6 && !crash) { const st = Math.min(.25, go), nx = m.x + q.ux * st, ny = m.y + q.uy * st, j = tileAt(nx, ny), sid = j >= 0 ? G.struct[j] : -1, s = sid >= 0 ? G.structs[sid] : null;
        if (s && s.hp > 0 && !s.open) { const isGate = s.type === 'gate' || s.type === 'keepGate'; if (!q.hitS.has(sid)) { q.hitS.add(sid); hitStruct(s, D * (isGate ? U.gate : U.struct)); pops.push({ x: nx, y: ny, t: .25 }); } if (isGate || s.hp > 0) { crash = true; q.crash = isGate; break; } }
        else if (j < 0 || solid(G.tile[j])) { crash = true; q.crash = true; break; }
        m.x = nx; m.y = ny; go -= st; q.left -= st;
        for (const u of units) if (!u.dead && !q.hitU.has(u) && Math.hypot(u.x - m.x, u.y - m.y) <= U.w / 2) { q.hitU.add(u); hitUnit(u, D * (u.hero ? U.hero : U.guard * UQ_GUARD_BRACE)); if (!u.dead) uqPush(u, -q.uy, q.ux, u.hero ? U.heroPush : U.guardPush, m); } }
      if (crash || q.left <= 1e-6 || q.t <= 0) { const hit = crash && q.crash; q.st = 'rec'; q.t = hit ? U.recHit : U.rec; q.vuln = hit ? U.vulnHit : U.vuln; if (hit) m.bstat.crashes++; }
    }
    function uqStep(m, dt) {   // true면 대장은 이 틱에 다른 일을 하지 않는다
      const q = m.uq; if (!q) return false;
      if (!q.st) { q.cd -= dt; return false; }
      m.attacking = false; m.moving = false; q.t -= dt;
      if (q.st === 'act') { m.moving = true; uqDash(m, dt); return true; }
      if (q.st === 'wind') { if (q.t <= 0) uqFire(m); }
      else if (q.t <= 0) q.st = null;
      return true;
    }
    function uqReflect(u) {   // 기사가 착탄 원 안에서 마지막 0.45초에 휘두르면 그 통(넓게 베는 무기는 두 개)을 되돌려 보낸다
      for (const b of bosses) { const q = b.uq; if (b.dead || !q || q.st !== 'wind' || !q.pts || q.t > UQ[b.side].backWin) continue; let n = u.cleave >= 3 ? 2 : 1;
        for (const p of q.pts.slice().sort((a, c) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(c.x - u.x, c.y - u.y))) { if (n <= 0 || p.back) continue; if (Math.hypot(p.x - u.x, p.y - u.y) <= UQ[b.side].r + (u.cleave >= 3 ? .5 : 0)) { p.back = true; n--; } } }
    }
    function uqHurt(m, dmg, by) {   // 예고 중에 맞으면 저지 막대가 깎이고, 다 깎이면 공격이 취소되고 2.2초 무방비. 뒤처리·무방비 중에는 더 아프다
      const q = m.uq, U = UQ[m.side];
      if (q.st === 'stag') return dmg * (1 + UQ_STAG_DMG);
      if (q.st === 'rec') return dmg * (1 + q.vuln);
      if (q.st === 'wind' && by) {
        let pts = 0; if (by.hero) { if (!(by.spAt > stats.time)) { by.spAt = stats.time + UQ_PTS.specialEvery; pts = UQ_PTS.special; } else pts = UQ_PTS.hit; } else if (by.hx === undefined) pts = UQ_PTS.tower;
        if ((q.bar -= pts) <= 0) { q.st = 'stag'; q.t = UQ_STAG; q.cd = U.cd; q.nextMax = q.barMax === 100 ? 150 : 0; m.bstat.breaks++; }   // 끊은 다음 한 번은 막대가 150
      }
      return dmg;
    }
    function bossDown(m) {   // 대장이 쓰러지면 8칸 안의 적이 피해를 입고 3초간 휘청인다(달아나지는 않는다)
      const B = ROLES.boss; m.bstat.downAt = stats.time; shock = { x: m.x, y: m.y, t: .7 };
      for (const o of mobs) { o.aura = false; if (o.dead || o.boss || Math.hypot(o.x - m.x, o.y - m.y) > B.shockR) continue; o.slowT = 3; m.bstat.shocked++; hurt(o, B.shockDmg); }
      for (const o of mobs) if (!o.dead && o.summon === m) o.dead = true;   // 불러낸 해골은 군주와 함께 부서진다
    }
    // [집결 호각]: 살아 있는 수비대 절반(기사와 가까운 순)을 기사 곁으로 부른다
    let rallyCool = 0;
    function rally() {
      const h = units.find(u => u.hero && !u.dead); if (!h || rallyCool > 0 || stats.result) return 0;
      const gs = units.filter(u => !u.hero && !u.dead).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y)), n = Math.ceil(gs.length / 2); if (!n) return 0;
      const tx = Math.floor(h.x), ty = Math.floor(h.y), field = bellField(G, [tx, ty, tx, ty], 90);
      for (let k = 0; k < n; k++) gs[k].rally = field;
      rallyCool = 8; stats.rallies++; return n;
    }
    // 사선: 막힌 칸이나 닫힌 문·장치가 사이에 있으면 못 쏜다(끝에서 skip 칸은 안 본다 — 지붕 위 포대용)
    function sight(x0, y0, x1, y1, skip) {
      const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil((d - (skip || 0)) / .5);
      for (let k = 1; k < n; k++) { const i = tileAt(x0 + (x1 - x0) * k * .5 / d, y0 + (y1 - y0) * k * .5 / d); if (i < 0 || solid(G.tile[i])) return false; const s = G.struct[i] >= 0 ? G.structs[G.struct[i]] : null; if (s && s.hp > 0 && !s.open) return false; }
      return true;
    }
    function rangedTarget(m) {   // 가까운 아군, 없으면 지붕 사수대
      const R2 = ROLES.ranged.range; let best = null, bd = R2;
      for (const u of units) { if (u.dead) continue; const d = Math.hypot(u.x - m.x, u.y - m.y); if (d < bd && sight(m.x, m.y, u.x, u.y)) { bd = d; best = u; } }
      if (best) return best;
      for (const t of towers) { if (t.slot.kind !== 'roof_perch') continue; const d = Math.hypot(t.x - m.x, t.y - m.y); if (d < bd && sight(m.x, m.y, t.x, t.y, 1.6)) { bd = d; best = t; } }
      return best;
    }
    function scorchHit(k, amount) {   // 건물 블록 방호를 깎는다. 0이 되면 그 판 동안 그을림
      const b = blocks[k]; if (!b || b.scorched) return; b.hp -= amount; if (b.hp > 0) return;
      b.hp = 0; b.scorched = true; stats.scorched.push(b.id);
      if (b.id === 'B' && armory.lit) { armory.lit = false; for (const u of units) if (!u.hero) u.dmg /= 1 + arm0; }
      for (const t of towers) if (t.slot.kind === 'roof_perch' && inRect(b.rect, t.slot.rect[0], t.slot.rect[1])) { t.every /= 1 - L.scorch.roofSlow; t.smoke = true; }
    }
    function startWave() {
      raid.wave++; const w = RD.waves[raid.wave];
      raid.groups = w.groups.map(g => ({ side: gateSide(g.gate), total: g.count, out: 0, delay: g.delay || 0, t: 0, dur: w.dur, mix: g.mix, boss: useRoles && ROLES.boss ? g.boss : null }));
      raid.waveTotal = raid.groups.reduce((n, g) => n + g.total, 0); raid.countdown = null; raid.spawning = true;
    }
    function callNow() {   // [바로 부르기]: 남은 대기를 건너뛰고, 앞당긴 1초마다 골드 +1%(물결당 최대 +10%)
      if (!raid || stats.result || raid.spawning || raid.wave >= raid.waves - 1) return false;
      const saved = raid.wave < 0 ? raid.lead : raid.countdown != null ? raid.countdown : Math.max(0, RT.overlapSec - (stats.time - raid.lastSpawnAt)) + RT.clearRestSec;
      if (raid.wave >= 0) { raid.bonus += Math.min(10, Math.round(saved)); raid.calls++; }
      startWave(); return true;
    }
    function raidStep(dt) {
      let aliveN = 0; for (const m of mobs) if (!m.dead) aliveN++;
      if (aliveN > raid.peak) raid.peak = aliveN;
      if (raid.wave < 0) { raid.lead -= dt; if (raid.lead <= 0) startWave(); return; }
      if (raid.spawning) {
        for (const g of raid.groups) { if (g.out >= g.total) continue; g.t += dt; const t = g.t - g.delay; if (t < 0) continue;
          const frac = t < RT.burstSec ? RT.burstRatio * t / RT.burstSec : RT.burstRatio + (1 - RT.burstRatio) * Math.min(1, (t - RT.burstSec) / Math.max(.1, g.dur - RT.burstSec));
          const want = Math.min(g.total, Math.ceil(frac * g.total));
          while (g.out < want && aliveN < RT.maxActiveEnemies) { spawnAt(g.side, pickRole(g.mix)); g.out++; aliveN++; }
          if (g.boss && g.out >= Math.min(g.total, 10)) { spawnAt(g.side, 'boss', g.boss); g.boss = null; } }   // 대장은 선두 10마리 뒤에 걸어 들어온다
        if (raid.groups.every(g => g.out >= g.total)) { raid.spawning = false; raid.lastSpawnAt = stats.time; }
      } else if (raid.wave < raid.waves - 1) {
        if (raid.countdown == null && (stats.time - raid.lastSpawnAt >= RT.overlapSec || aliveN <= raid.waveTotal * RT.overlapAliveRatio)) raid.countdown = RT.clearRestSec;
        if (raid.countdown != null) { raid.countdown -= dt; if (raid.countdown <= 0) startWave(); }
      }
    }
    // 침공 결산(4부 6장): 막으면 보상(바로 부르기 가산, 그을린 블록마다 골드 -15%, 내성문이 멀쩡하면 주문서), 뚫리면 야적장 물약 20% 약탈(단계별 상한)
    function settle() {
      const rw = RD.reward, kg = G.structs.find(s => s.type === 'keepGate');
      if (stats.result.type === 'held') { const sc = stats.scorched.length;
        stats.outcome = { type: 'held', tokens: rw.tokens, gold: Math.round(rw.gold * (1 + raid.bonus / 100) * Math.max(0, 1 - .15 * sc)), raceMat: rw.raceMat, scroll: kg && kg.hp >= kg.max ? rw.scroll : 0, scorched: sc, bonus: raid.bonus };
      } else { const total = stock(); let want = Math.min(rw.lootCap, Math.round(total * .2)); if (lv === 1) want = Math.min(total, Math.max(30, want));
        let took = 0; for (const d of depots) { if (!d.bottles) continue; const t = Math.min(d.bottles, Math.round(want * d.bottles / total)); setPotions(d.id, d.bottles - t); took += t; }
        stats.outcome = { type: 'breach', looted: took, left: stock(), cap: rw.lootCap }; }
    }
    const pending = () => raid ? raid.wave < raid.waves - 1 || raid.spawning : toSpawn > 0;
    const raidInfo = () => raid ? { wave: raid.wave + 1, waves: raid.waves, spawning: raid.spawning, countdown: raid.wave < 0 ? raid.lead : raid.countdown, now: forecast(raid.wave), next: forecast(raid.wave + 1), total: raid.total, calls: raid.calls, bonus: raid.bonus, side1: raid.side1, peak: raid.peak, reward: RD.reward } : null;
    const tileAt = (x, y) => { const gx = Math.floor(x) + OX, gy = Math.floor(y) + OY; return inGrid(gx, gy) ? idx(gx, gy) : -1; };
    // 무기 적재함: 위 6개 장비 등급만큼 수비대 무장이 좋아진다(블록 B가 그을리면 그 판 동안 꺼짐)
    const armory = { racks: [], bonus: 0, beams: 0, lit: true };
    function setGear(list) { if (opts.inner === false || !L.weaponDepot) return false; Object.assign(armory, rackLayout(L.weaponDepot, list)); return true; }
    setGear(opts.gear || []);
    const arm0 = armory.bonus;
    // 아군(수비대·기사)과 건물 블록 방호
    const AL = opts.allies && opts.inner !== false ? L.allies : null, LS = L.lastStand, units = [];
    if (AL) {
      const n = AL.guards[lv - 1], half = Math.ceil(n / 2);
      for (let k = 0; k < n; k++) {   // 내성문 앞 반달 두 줄
        const a = (-72 + 144 * ((k >> 1) + .5) / half) * Math.PI / 180, r = k % 2 ? 2.4 : 3.5, x = 20.6 + r * Math.cos(a), y = 18 + r * Math.sin(a) * 1.1, i = tileAt(x, y);
        if (i < 0 || solid(G.tile[i])) continue;
        units.push({ x, y, hx: x, hy: y, hp: AL.guardHp * (1 + arm0), max: AL.guardHp * (1 + arm0), dmg: AL.guardDmg * (1 + arm0), every: AL.guardEvery, cool: rand() * AL.guardEvery, engage: AL.guardEngage, reach: 1.5, cleave: 1, hero: false, foes: 0, dead: false, kills: 0, swing: 0, fx: 1, fy: 0 });
      }
      const h = AL.hero;
      units.push({ x: h.home[0], y: h.home[1], hx: h.home[0], hy: h.home[1], hp: h.hp, max: h.hp, dmg: h.dmg, every: h.every, cool: 0, engage: h.engage, reach: h.reach, cleave: h.cleave, hero: true, foes: 0, dead: false, kills: 0, swing: 0, fx: 1, fy: 0, potions: h.potions, sipAcc: 0, sips: 0 });
    }
    const blockOf = new Int8Array(GW * GH).fill(-1), blocks = [];
    if (opts.inner !== false && L.scorch) for (const b of L.innerBlocks || []) { if (b.type !== 'block') continue;
      const k = blocks.length; blocks.push({ id: b.id, rect: b.rect, hp: L.scorch.hp[lv - 1], max: L.scorch.hp[lv - 1], scorched: false });
      for (let y = b.rect[1]; y <= b.rect[3]; y++) for (let x = b.rect[0]; x <= b.rect[2]; x++) { const i = idx(x + OX, y + OY); if (G.tile[i] === T.BLOCK) blockOf[i] = k; } }
    // 물약 야적장: 병 수에 따라 칸별 단수를 다시 센다(받침대 칸 자체는 늘 막힌 칸이라 길찾기는 그대로)
    const tierMap = new Int8Array(GW * GH), depots = (opts.inner !== false ? L.potionDepots || [] : []).map(d => ({ def: d, id: d.id, bottles: 0, U: 0, stage: 0, open: lv >= d.unlockLv }));
    function setPotions(id, n) {
      const d = depots.find(x => x.id === id); if (!d) return false;
      d.bottles = d.open ? Math.max(0, Math.min(d.def.hardCap, Math.round(n))) : 0;
      const t = depotTiers(d.def, d.bottles); d.U = t.U; d.stage = t.stage;
      d.def.rowOrder.forEach((y, r) => d.def.colOrder.forEach((x, c) => { tierMap[idx(x + OX, y + OY)] = t.tiers[r][c]; }));
      return true;
    }
    { const p = opts.potions || {}; setPotions('priv', p.priv ?? 2000); setPotions('pub', p.pub ?? 1000); }
    const stock = () => depots.reduce((n, d) => n + d.bottles, 0);
    function hitUnit(u, dmg) {
      if (stats.lastStand != null) dmg *= 1 - LS.dmgReduce;
      u.hp -= dmg; if (u.hp <= 0) { u.hp = 0; u.dead = true; if (u.hero) stats.heroDown = stats.time; else stats.guardsLost++; }
    }
    function hurt(m, dmg, by) {
      if (m.dead) return;
      const i = tileAt(m.x, m.y);
      if (i >= 0 && G.tile[i] === T.MOAT) dmg *= 1 + G.layers.moat.vuln;
      if (m.boss && by && by.hero) m.taunt = 3;   // 기사가 치면 대장은 문 대신 기사를 노린다
      if (m.uq) dmg = uqHurt(m, dmg, by);
      m.hp -= dmg; if (m.hp <= 0) { m.dead = true; if (m.boss) bossDown(m); else if (!m.summon) stats.killed++; if (by && !m.summon) by.kills++; }
    }
    function hitStruct(s, dmg) {
      dmg *= 1 - s.reduce; stats.structHits++;
      if (s.shield > 0) { const a = Math.min(s.shield, dmg); s.shield -= a; dmg -= a; }
      s.hp -= dmg;
      if (s.hp <= 0) { s.hp = 0; dirty = true; if (s.type === 'gate') { stats.gateDown[s.gate] = stats.time; if (stats.firstBreach == null) stats.firstBreach = stats.time; } if (s.type === 'keepGate' && !stats.result) stats.result = { type: 'breach', time: stats.time }; }
    }
    function dropPortcullis(p) {
      const s = G.structs.find(x => x.type === 'gate' && x.gate === p.gate); if (!s || s.hp <= 0 || p.cool > 0) return false;
      const g = L.gates.find(x => x.id === p.gate), r = [g.rect[0] - 2, g.rect[1] - 2, g.rect[2] + 2, g.rect[3] + 2];
      for (const m of mobs) if (!m.dead && inRect(r, Math.floor(m.x), Math.floor(m.y))) { hurt(m, m.max * (m.big ? .08 : .20)); m.stun = 1.5; }
      s.shield = Math.round(s.max * .5); p.cool = p.every; p.drops++; p.flash = .6; return true;
    }
    function step(dt) {
      if (stats.result) return;
      stats.time += dt;
      // 등장: spawnOver 초에 걸쳐 흘러 들어온다
      if (raid) raidStep(dt);
      else if (toSpawn > 0) { spawnAcc += dt * count / Math.max(.1, spawnOver); while (spawnAcc >= 1 && toSpawn > 0) { spawn(); spawnAcc--; } }
      if (dirty) { dist = flow(G, L, trapMap); distB = null; dirty = false; }
      if (hasBreach && !distB) distB = flow(G, L, trapMap, L.flowProfiles.breach);
      occ.fill(0);
      let inside = 0;
      for (const m of mobs) if (!m.dead) { const i = tileAt(m.x, m.y); if (i >= 0) occ[i]++; if (m.x <= LS.line && m.x >= 2 && m.y >= 2 && m.y < 34) inside++; }
      if (AL && stats.lastStand == null && (inside >= LS.need || Object.keys(stats.gateDown).length >= LS.gatesDown)) stats.lastStand = stats.time;
      for (const u of units) u.foes = 0;
      chainCool = Math.max(0, chainCool - dt);
      const ringing = [], bellR = devices.bell ? devices.bell.radius : 0;
      for (const b of bells.values()) {   // 미끼 종: 가까이 몇 마리 오면 울리고, 다 울리면 충격파
        const B = devices.bell;
        if (b.ring > 0) { b.ring -= dt; if (b.ring <= 0) { b.cool = B.cool; b.blast = .5; for (const m of mobs) if (!m.dead && Math.hypot(m.x - b.x, m.y - b.y) <= B.blast) { hurt(m, B.blastDmg); if (!m.boss) m.stun = B.stun; b.caught++; } } else ringing.push(b); continue; }
        if (b.blast) b.blast = Math.max(0, b.blast - dt);
        if ((b.cool = Math.max(0, b.cool - dt)) > 0) continue;
        let n = 0; for (const m of mobs) if (!m.dead && b.field[tileAt(m.x, m.y)] < 12 && Math.hypot(m.x - b.x, m.y - b.y) <= B.radius) n++;
        if (n >= B.need) { b.ring = B.ring; b.rings++; ringing.push(b); }
      }
      rallyCool = Math.max(0, rallyCool - dt); if (shock && (shock.t -= dt) <= 0) shock = null;
      for (let k = pops.length - 1; k >= 0; k--) if ((pops[k].t -= dt) <= 0) pops.splice(k, 1);
      if (bosses.length && (auraT -= dt) <= 0) { auraT = .5; const R5 = ROLES.boss.auraR, live = bosses.filter(b => !b.dead); for (const m of mobs) m.aura = !m.dead && !m.boss && live.some(b => Math.abs(m.x - b.x) + Math.abs(m.y - b.y) <= R5); }   // 독전: 0.5초마다 한 번만 살핀다
      for (const m of mobs) {
        if (m.dead) continue;
        if (m.stun > 0) { m.stun -= dt; continue; }
        if (m.slowT > 0) m.slowT -= dt;
        const gx = Math.floor(m.x) + OX, gy = Math.floor(m.y) + OY, i = idx(gx, gy);
        let D = m.role === 'breacher' && distB ? distB : dist;
        if (m.role !== 'breacher') { const pull = bellR * (m.role === 'raider' ? ROLES.raider.bellPullMul : 1); for (const b of ringing) if (b.field[i] < 12 && Math.hypot(m.x - b.x, m.y - b.y) <= pull) { D = b.field; break; } }   // 울리는 종에 홀림(약탈병은 더 멀리서도)
        const here = D[i];
        const t = G.tile[i];
        if (!m.crossed && (t === T.MOAT || t === T.BRIDGE)) { m.crossed = true; t === T.BRIDGE ? stats.viaBridge++ : stats.viaMoat++; }
        if (t === T.STAKE) hurt(m, m.max * G.layers.stakes.dotPct * dt);
        if (m.dead) continue;
        if (trapMap[i]) hurt(m, (devices.trap.dps + (m.big ? m.max * devices.trap.bigPct : 0)) * dt);
        if (m.dead) continue;
        if (blocks.length) {   // 건물 블록 옆을 지나며 약탈(그을림)
          const k = Math.max(blockOf[i + 1], blockOf[i - 1], blockOf[i + GW] ?? -1, blockOf[i - GW] ?? -1), b = k >= 0 ? blocks[k] : null;
          if (b && !b.scorched) scorchHit(k, L.scorch.perMob * dt);
          if (m.role === 'raider') {   // 약탈병: 2칸 안의 안 그을린 건물에 붙어 초당 25씩 깎는다. 다 그을리면 다시 길을 따라간다
            let near = -1, far = -1, via = -1;
            for (const o of [1, -1, GW, -GW]) { const a = blockOf[i + o] ?? -1; if (a >= 0 && !blocks[a].scorched) { near = a; break; } const c = blockOf[i + 2 * o] ?? -1; if (far < 0 && c >= 0 && !blocks[c].scorched && !solid(G.tile[i + o])) { far = c; via = i + o; } }
            if (near >= 0) { scorchHit(near, ROLES.raider.bldgDps * dt); stats.raided += ROLES.raider.bldgDps * dt; m.attacking = true; m.moving = false; continue; }
            if (far >= 0 && occ[via] < MOB.perTile) { const tx = via % GW - OX + .5, ty = ((via / GW) | 0) - OY + .5, vx = tx - m.x, vy = ty - m.y, len = Math.hypot(vx, vy) || 1, mv = Math.min(len, m.speed * dt);
              m.x += vx / len * mv; m.y += vy / len * mv; m.moving = true; m.attacking = false; m.fx = vx; m.fy = vy; const j = tileAt(m.x, m.y); if (j !== i && j >= 0) { occ[i]--; occ[j]++; } continue; }
          }
        }
        if (m.role === 'ranged') {   // 원거리: 0.25초마다 한 번만 사선을 살피고, 트이면 멈춰서 쏜다
          m.look -= dt; if (m.look <= 0) { m.look = ROLES.ranged.checkTick / 60; m.tgt = rangedTarget(m); }
          if (m.tgt && m.tgt.dead) m.tgt = null;
          if (m.tgt) { const u = m.tgt; m.attacking = true; m.moving = false; m.fx = u.x - m.x; m.fy = u.y - m.y; m.hitCool -= dt;
            if (m.hitCool <= 0) { m.hitCool += ROLES.ranged.fireInterval; stats.rangedShots++; shots.push({ x0: m.x, y0: m.y, x1: u.x, y1: u.y, life: .18, splash: 0, color: '#e8dcb8', kind: 'outer_ground' }); if (u.slot) u.suppress = 2; else hitUnit(u, MOB.hit); }
            continue; }
        }
        if (m.boss) {   // 대장: 기사에게 맞으면 3초간 기사 쪽으로 예고 고리를 돌린다
          if (m.taunt > 0) m.taunt -= dt;
          if (uqStep(m, dt)) continue;
          const h = m.taunt > 0 ? units.find(u => u.hero && !u.dead) : null;
          if (h && uqTry(m, h.x, h.y)) continue;
          if (h && Math.hypot(h.x - m.x, h.y - m.y) <= 3) { m.attacking = true; m.moving = false; m.fx = h.x - m.x; m.fy = h.y - m.y; if (m.chargeOn !== 'hero') { m.chargeOn = 'hero'; m.charge = 0; } m.charge += dt;
            if (m.charge >= 1.5) { m.charge = 0; m.bstat.heroSlams++; if (Math.hypot(h.x - m.x, h.y - m.y) <= ROLES.boss.slamR + .5) hitUnit(h, (m.tier === 'high' ? ROLES.boss.slamDmg5 : ROLES.boss.slamDmg) * .3); }
            continue; }
          if (m.chargeOn === 'hero') { m.chargeOn = null; m.charge = 0; }
        }
        if (units.length && !m.boss) {   // 가까운 아군과 붙어 싸운다(아군 하나에 붙는 수는 정해져 있고, 나머지는 지나간다. 대장은 수비대를 무시하고 문으로 간다)
          let u = null, ud = 1.25; for (const a of units) { if (a.dead || a.foes >= a.engage) continue; const d = Math.hypot(a.x - m.x, a.y - m.y); if (d < ud) { ud = d; u = a; } }
          if (u) { u.foes++; m.attacking = true; m.moving = false; m.fx = u.x - m.x; m.fy = u.y - m.y; m.hitCool -= dt;
            if (m.hitCool <= 0) { m.hitCool += MOB.hitEvery; hitUnit(u, MOB.hit * (m.big ? 4 : 1)); } continue; }
        }
        if ((D === dist || D === distB) && here < .5) { m.dead = true; stats.leaked++; continue; }   // 내성 한가운데 도착(내성문이 뚫린 뒤)
        // 다음 칸: 목표에 더 가까운 이웃 가운데 자리가 남은 가장 좋은 칸
        let best = -1, bestD = here, alt = -1, altD = here;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = gx + dx, ny = gy + dy; if (!inGrid(nx, ny)) continue;
          const n = idx(nx, ny); if (solid(G.tile[n])) continue;
          if (dx && dy && (solid(G.tile[idx(gx + dx, gy)]) || solid(G.tile[idx(gx, gy + dy)]))) continue;
          const d = D[n]; if (d >= here) continue;
          if (d < bestD) { bestD = d; best = n; }
          // 옆으로 비켜 가기: 도랑으로는 한참 기다린 뒤에만 뛰어든다(그래야 다리 앞에 뭉친다)
          if (occ[n] < MOB.perTile && d < altD && (G.tile[n] !== T.MOAT || t === T.MOAT || m.wait > wade)) { altD = d; alt = n; }
        }
        if (best < 0) { m.moving = false; continue; }
        const sid = G.struct[best], s = sid >= 0 ? G.structs[sid] : null;
        if (s && s.hp > 0 && !s.open) {   // 앞이 막혀 있으면 부순다
          m.attacking = true; m.moving = false; m.hitCool -= dt; m.fx = best % GW - OX + .5 - m.x; m.fy = ((best / GW) | 0) - OY + .5 - m.y;
          if (m.boss) { if (uqTry(m, m.x + m.fx, m.y + m.fy)) continue; m.chargeOn = 'gate'; m.charge += dt; if (m.charge >= ROLES.boss.chargeSec) { m.charge = 0; m.bstat.slams++; hitStruct(s, m.tier === 'high' ? ROLES.boss.slamDmg5 : ROLES.boss.slamDmg); } continue; }   // 1.8초 예고 뒤 내려찍기
          if (m.role === 'breacher' && SUICIDE.has(m.side)) {   // 폭탄병: 구조물에 닿는 순간 터진다(구조물 180, 곁의 아군은 그 1/4). 닿기 전에 잡으면 아무 일도 없다
            const B = ROLES.breacher; hitStruct(s, B.suicideDmg); stats.breachHits++; stats.suicides++; pops.push({ x: m.x, y: m.y, t: .35 });
            for (const u of units) if (!u.dead && Math.hypot(u.x - m.x, u.y - m.y) <= 1.8) hitUnit(u, B.suicideDmg * (L.raids.suicideSplash != null ? L.raids.suicideSplash : .25));
            m.dead = true; stats.killed++; continue; }
          if (m.hitCool <= 0) { m.hitCool += MOB.hitEvery; hitStruct(s, MOB.hit * (m.big ? 4 : 1) * (m.role === 'breacher' ? ROLES.breacher.structMul : 1)); if (m.role === 'breacher') stats.breachHits++; if (s.reflect) hurt(m, s.reflect); }
          continue;
        }
        m.attacking = false; if (m.boss) { m.charge = 0; m.chargeOn = null; }
        const next = occ[best] < MOB.perTile ? best : alt;
        if (next < 0) { m.wait += dt; m.moving = false; continue; }               // 앞이 꽉 찼다 — 기다린다(뒤에 쌓인다)
        m.wait = 0;
        const nx = next % GW - OX + .5 + m.ox * .7, ny = ((next / GW) | 0) - OY + .5 + m.oy * .7;
        let sp = m.speed; if (trapMap[i]) sp *= 1 - devices.trap.slow;
        if (m.slowT > 0) sp *= .6; else if (m.aura) sp *= 1 + ROLES.boss.auraSpd;
        if (m.boss && uqOn) { let n = 0; for (const u of units) if (!u.dead && !u.hero && Math.hypot(u.x - m.x, u.y - m.y) <= 1.2 && ++n >= 3) break; sp *= 1 - .12 * n; m.bstat.held = Math.max(m.bstat.held | 0, n); }   // 16부 7절: 붙어 싸우는 수비대 한 명당 대장이 12% 느려진다(셋까지)
        if (t === T.MOAT) sp *= 1 - G.layers.moat.slow; else if (t === T.STAKE) sp *= 1 - G.layers.stakes.slow;
        const vx = nx - m.x, vy = ny - m.y, len = Math.hypot(vx, vy) || 1, mv = Math.min(len, sp * dt);
        m.x += vx / len * mv; m.y += vy / len * mv; m.moved += mv; m.moving = true; if (len > .05) { m.fx = vx; m.fy = vy; }
        const j = tileAt(m.x, m.y); if (j !== i && j >= 0) { occ[i]--; occ[j]++; }
      }
      // 아군: 닿는 적을 친다. 기사는 가까운 무리로 나가 싸우고 물약을 연타로 마신다(배급통 옆이면 3병에 1병은 공짜)
      for (const u of units) {
        if (u.dead) continue;
        const chilled = u.chill > 0; if (chilled) u.chill -= dt;
        u.cool -= dt * (stats.lastStand != null ? 1 + LS.atkSpeed : 1) * (chilled ? 1 - u.chillAtk : 1); if (u.swing > 0) u.swing -= dt;
        const near = []; let seek = null, sd = 1e9;
        for (const m of mobs) { if (m.dead) continue; const d = Math.hypot(m.x - u.x, m.y - u.y); if (d <= u.reach) near.push([d, m]); else if (u.hero && d < sd && Math.hypot(m.x - u.hx, m.y - u.hy) <= AL.hero.leash) { sd = d; seek = m; } }
        if (near.length) { near.sort((a, b) => a[0] - b[0]); u.fx = near[0][1].x - u.x; u.fy = near[0][1].y - u.y;
          if (u.cool <= 0) { u.cool = u.every; u.swing = .15; if (u.hero && uqOn) uqReflect(u); for (let k = 0; k < Math.min(u.cleave, near.length); k++) hurt(near[k][1], u.dmg, u); } }
        else if (u.rally) {   // 호각에 불려 가는 수비대: 기사 자리까지 길을 따라 뛰고, 닿으면 거기가 새 자리
          const i = tileAt(u.x, u.y), f = u.rally;
          if (i < 0 || f[i] <= 1.5) { u.rally = null; u.hx = u.x; u.hy = u.y; }
          else { let bn = -1, bd = f[i]; for (const o of [1, -1, GW, -GW]) { const n = i + o; if (n >= 0 && n < f.length && !solid(G.tile[n]) && f[n] < bd) { bd = f[n]; bn = n; } }
            if (bn < 0) u.rally = null; else { const tx = bn % GW - OX + .5, ty = ((bn / GW) | 0) - OY + .5, vx = tx - u.x, vy = ty - u.y, len = Math.hypot(vx, vy) || 1, mv = Math.min(len, 4.8 * (chilled ? 1 - u.chillMove : 1) * dt); u.x += vx / len * mv; u.y += vy / len * mv; u.fx = vx; u.fy = vy; } }
        }
        else if (u.hero) {
          const tx = seek ? seek.x : u.hx, ty = seek ? seek.y : u.hy, vx = tx - u.x, vy = ty - u.y, len = Math.hypot(vx, vy);
          if (len > .3) { const mv = Math.min(len, AL.hero.speed * (chilled ? 1 - u.chillMove : 1) * dt), nx = u.x + vx / len * mv, ny = u.y + vy / len * mv, j = tileAt(nx, ny); if (j >= 0 && !solid(G.tile[j])) { u.x = nx; u.y = ny; u.fx = vx; u.fy = vy; } }
        }
        if (u.hero) { const h = AL.hero, B = LS.barrel; u.sipAcc = Math.min(2, u.sipAcc + h.sip * dt);
          while (u.sipAcc >= 1 && u.hp <= u.max - h.heal && u.potions > 0) { u.sipAcc--; u.hp += h.heal; u.sips++; stats.potions++;
            if (Math.hypot(u.x - B.at[0], u.y - B.at[1]) <= B.radius && u.sips % (stock() >= (L.rationLink || 0) ? B.freeEvery : B.freeEvery * 2) === 0) stats.potionsFree++; else u.potions--; } }
      }
      // 내리닫이: 문 앞 2칸에 15마리 이상이면 떨어진다
      for (const p of portcullis) {
        p.cool = Math.max(0, p.cool - dt); if (p.flash) p.flash = Math.max(0, p.flash - dt);
        if (p.cool > 0) continue;
        const g = L.gates.find(x => x.id === p.gate), r = [g.rect[0] - 2, g.rect[1] - 2, g.rect[2] + 2, g.rect[3] + 2];
        let n = 0; for (const m of mobs) if (!m.dead && inRect(r, Math.floor(m.x), Math.floor(m.y))) n++;
        if (n >= 15) dropPortcullis(p);
      }
      // 포대: 사거리 안에 적이 있는 포대 가운데 '목표에 가장 가까운 적'을 노리는 순서로 최대 14개만 쏜다
      const ready = [], FIRST = useRoles && L.raids ? L.raids.towerFirst : null;
      for (const t of towers) {
        t.cool -= dt * (t.suppress > 0 ? .85 : 1) * (t.chill > 0 ? (t.chill -= dt, 1 - UQ.north.chill.tower[1]) : 1); if (t.suppress > 0) t.suppress -= dt; t.active = false; if (t.fired > 0) t.fired -= dt;   // 원거리병에게 맞은 지붕 사수대는 2초간 15% 느리게 쏜다
        let target = null, td = 1e9; const r2 = t.range * t.range;
        for (const m of mobs) { if (m.dead) continue; const dx = m.x - t.x, dy = m.y - t.y; if (dx * dx + dy * dy > r2) continue; const i = tileAt(m.x, m.y), uqs = m.uq && m.uq.st, d = (i >= 0 ? dist[i] : 1e9) - (uqs === 'wind' || uqs === 'stag' ? 2e6 : FIRST && m.role === FIRST ? 1e6 : 0) + (m.boss && !(uqs === 'wind' || uqs === 'stag') && uqOn ? 1e5 : 0); if (d < td) { td = d; target = m; } }   // 16부 7절: 예고·무방비인 대장 먼저 → 자폭병 → 졸개 → 평소의 대장은 맨 나중   // FIRST: 그 역할을 사거리 안에서 먼저 쏜다(10부: 폭탄병 먼저)
        if (target) ready.push([td, t, target]);
      }
      ready.sort((a, b) => a[0] - b[0]);
      const act = ready.slice(0, L.maxActiveTowers); stats.peakActive = Math.max(stats.peakActive, act.length);
      for (const [, t, target] of act) {
        t.active = true; if (t.cool > 0) continue;
        t.cool = t.every; t.fired = .18; t.shotsFired++;
        const base = TOWERS[t.type];
        if (t.type === 'oil') { pools.push({ x: target.x, y: target.y, r: t.range, left: base.duration, tick: 0, dmg: t.dmg, every: base.tick, by: t }); continue; }
        shots.push({ x0: t.x, y0: t.y, x1: target.x, y1: target.y, life: .22, splash: t.splash, color: base.color, kind: t.slot.kind });
        if (t.splash) { for (const m of mobs) if (!m.dead && Math.hypot(m.x - target.x, m.y - target.y) <= t.splash) hurt(m, t.dmg, t); }
        else if (t.pierce) {
          const dx = target.x - t.x, dy = target.y - t.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len; let left = t.pierce;
          const line = mobs.filter(m => !m.dead).map(m => { const px = m.x - t.x, py = m.y - t.y, along = px * ux + py * uy; return [along, Math.abs(px * uy - py * ux), m]; }).filter(a => a[0] > 0 && a[0] <= t.range && a[1] <= base.width).sort((a, b) => a[0] - b[0]);
          for (const [, , m] of line) { if (left-- <= 0) break; hurt(m, t.dmg * (m.big ? base.big : 1), t); }
        } else hurt(target, t.dmg, t);
      }
      for (const p of pools) { p.left -= dt; p.tick -= dt; if (p.tick <= 0) { p.tick += p.every; for (const m of mobs) if (!m.dead && Math.hypot(m.x - p.x, m.y - p.y) <= p.r) hurt(m, p.dmg, p.by); } }
      for (let k = pools.length - 1; k >= 0; k--) if (pools[k].left <= 0) pools.splice(k, 1);
      for (const s of shots) s.life -= dt;
      for (let k = shots.length - 1; k >= 0; k--) if (shots[k].life <= 0) shots.splice(k, 1);
      // 살상 구역에 몇 마리가 뭉쳤나
      L.killZones.forEach((z, k) => { let n = 0; for (const m of mobs) if (!m.dead && inRect(z.rect, Math.floor(m.x), Math.floor(m.y))) n++; if (n > stats.peakZone[k]) stats.peakZone[k] = n; });
      if (!stats.result && !pending() && mobs.every(m => m.dead)) stats.result = { type: stats.leaked ? 'breach' : 'held', time: stats.time };
      if (stats.result && raid && !stats.outcome) settle();
    }
    return { UQ, hurt, L, lv, G, mobs, towers, shots, pools, stats, portcullis, raidInfo, callNow, rally, get rallyCool() { return rallyCool; }, get shock() { return shock; }, pops, step, dropPortcullis, setTower, slots, chokes, traps, bells, units, blocks, blockOf, depots, setPotions, tierMap, armory, setGear, toggleChains, get chainCool() { return chainCool; }, get dist() { return dist; }, alive: () => mobs.reduce((n, m) => n + !m.dead, 0), left: () => toSpawn };
  }

  // ───────── 화면(쿼터뷰, 색 도형) ─────────
  let ui = null;
  const COLORS = { [T.GRASS]: '#52683f', [T.STAKE]: '#8a6f3f', [T.MOAT]: '#4a3a29', [T.BRIDGE]: '#b09a6a', [T.FLOOR]: '#77705f', [T.YARD]: '#8c8470', [T.KEEP]: '#6a5f7a', [T.ROAD]: '#a39672', [T.WALL]: '#3c4250', [T.BLOCK]: '#5b5247', [T.STONE]: '#77705f', [T.PALLET]: '#6a5f7a', [T.COURT]: '#857b69' };
  const VIEWS = { all: { name: '전체', at: [22.5, 17.5], span: 78 }, east: { name: '문 앞', span: 30 }, close: { name: '가까이', span: 16 } };
  const gearSet = enh => ['greatsword', 'sword', 'shield', 'spear', 'armor', 'belt', 'sword', 'spear', 'shield', 'armor'].map((type, k) => ({ type, enh: Math.max(0, enh[k] ?? 0), special: k === 1 || k === 4 }));
  const GEAR_SETS = [['빔', []], ['+4', gearSet([4, 5, 4, 3, 2, 0, 1, 0])], ['+7', gearSet([7, 8, 6, 5, 4, 4, 3, 2, 1, 0])], ['+10', gearSet([10, 9, 8, 7, 7, 5, 4, 4, 2, 1])], ['부서짐', gearSet([10, 9, 8, 7, 7, 5, 4, 4, 2, 1]).slice(1)]];   // 시험판 무기 적재함 차림('부서짐' = +10 하나가 깨진 뒤)
  const POTION_SETS = [['0', 0], ['500', 500], ['2천', 2000], ['4천', 4000], ['9.6천', 9600], ['과적', 12000]];   // 시험판 야적장 적재량(개인 기준, 공용은 절반)
  function open() {
    if (ui) return;
    const L = window.CASTLE_LAYOUTS.rect46x36;
    const root = document.createElement('div');
    root.id = 'castle-lab';
    root.style.cssText = 'position:fixed;inset:0;z-index:99990;background:#161a15;color:#f0e6d0;font:14px/1.3 Galmuri11,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none';
    const bar = (pos) => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:0;right:0;' + pos + ';display:flex;flex-wrap:wrap;gap:4px;padding:6px;background:rgba(18,16,14,.86);z-index:2'; return d; };
    const canvas = document.createElement('canvas'); canvas.id = 'castle-lab-view'; canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    const top = bar('top:0'), bottom = bar('bottom:0'), info = document.createElement('div');
    info.style.cssText = 'flex:1 1 100%;font-size:13px;white-space:pre-wrap';
    root.append(canvas, top, bottom); document.body.appendChild(root);
    const state = { lv: 1, count: 300, sides: ['east'], view: 'east', speed: 1, sim: null, cam: null, drag: null, last: 0, fps: 60, raf: 0, pick: {}, sel: 0, allies: true, potions: 2, gear: 1, raid: true };
    const btn = (parent, label, fn, group) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.dataset.group = group || '';
      b.style.cssText = 'min-width:44px;min-height:40px;padding:0 9px;border:1px solid #73624b;border-radius:4px;background:#2c241b;color:#f0e6d0;font:inherit'; b.onclick = () => { fn(b); mark(); }; parent.appendChild(b); return b; };
    const marks = [];
    const radio = (parent, group, items, get, set) => items.forEach(([label, value]) => { const b = btn(parent, label, () => set(value), group); marks.push(() => { const on = JSON.stringify(get()) === JSON.stringify(value); b.style.borderColor = on ? '#e2b96d' : '#73624b'; b.style.background = on ? '#584430' : '#2c241b'; }); });
    function mark() { for (const m of marks) m(); }
    btn(top, '✕ 닫기', close);
    btn(top, '▶ 다시', restart);
    loadArt();
    { const b = btn(top, '사슬문', () => { state.sim.toggleChains(); }); state.chainBtn = b; }
    { const b = btn(top, '', () => { state.potions = (state.potions + 1) % POTION_SETS.length; const n = POTION_SETS[state.potions][1]; state.sim.setPotions('priv', n); state.sim.setPotions('pub', n / 2); }); marks.push(() => { b.textContent = '야적장 ' + POTION_SETS[state.potions][0]; }); }
    { const b = btn(top, '', () => { state.gear = (state.gear + 1) % GEAR_SETS.length; state.sim.setGear(GEAR_SETS[state.gear][1]); }); marks.push(() => { b.textContent = '무기고 ' + GEAR_SETS[state.gear][0]; }); }
    { const b = btn(top, '', () => { state.raid = !state.raid; restart(); }); marks.push(() => { b.textContent = state.raid ? '침공: 물결' : '침공: 한 번에'; }); }
    { const b = btn(top, '다음 물결 ⏩', () => { state.sim.callNow(); }); state.callBtn = b; }
    { const b = btn(top, '집결 호각', () => { state.sim.rally(); }); state.hornBtn = b; }
    { const b = btn(top, '아군', () => { state.allies = !state.allies; restart(); }); marks.push(() => { b.textContent = state.allies ? '아군 켬' : '아군 끔'; }); }
    { const b = btn(top, '그림', () => { ART.on = !ART.on; }); marks.push(() => { b.textContent = ART.on ? '그림 켬' : '그림 끔'; }); }
    radio(top, 'lv', [1, 2, 3, 4, 5].map(n => ['성벽 ' + n, n]), () => state.lv, v => { state.lv = v; restart(); });
    radio(bottom, 'side', [['동', ['east']], ['북', ['north']], ['남', ['south']], ['서', ['west']], ['사방', ['east', 'north', 'south', 'west']]], () => state.sides, v => { state.sides = v; restart(); });
    radio(bottom, 'count', [['100', 100], ['300', 300], ['600', 600]], () => state.count, v => { state.count = v; restart(); });
    radio(bottom, 'view', Object.entries(VIEWS).map(([k, v]) => [v.name, k]), () => state.view, v => { state.view = v; state.cam = null; });
    radio(bottom, 'speed', [['×1', 1], ['×3', 3]], () => state.speed, v => { state.speed = v; });
    // 길목 묶음: 없음 → 직통 막기(32) → 미로(31·32·34·35·36·37). 사슬문은 3단계부터라 그 전에는 바리케이드.
    { const SETS = [['길목 비움', []], ['직통 막기', [32]], ['미로', [31, 32, 34, 35, 36, 37]]];
      const b = btn(bottom, '', () => { state.choke = ((state.choke || 0) + 1) % SETS.length; for (const s of L.innerSlots) if (s.kind === 'choke') state.pick[s.id] = SETS[state.choke][1].includes(s.id) ? (state.lv >= 3 ? 'chain' : 'barricade') : 'none'; restart(); });
      marks.push(() => { b.textContent = SETS[state.choke || 0][0]; b.style.borderColor = state.choke ? '#e2b96d' : '#73624b'; }); }
    const picker = document.createElement('div');
    picker.style.cssText = 'flex:1 1 100%;display:none;flex-wrap:wrap;gap:4px;align-items:center;padding:4px 0;border-top:1px solid #4a3f30';
    bottom.append(picker, info);
    // 자리 누르기: 그 자리에 놓을 수 있는 포대만 나온다(설계서 3-1 표)
    function select(id) {
      state.sel = id; picker.textContent = '';
      if (!id) { picker.style.display = 'none'; return; }
      const s = slotById(L, id), kind = kindOf(L, s), open = state.lv >= s.unlockLv, cur = state.sim.towers.find(t => t.slot.id === id), dev = state.sim.chokes.get(id) || (state.sim.traps.has(id) ? { device: 'trap' } : state.sim.bells.has(id) ? { device: 'bell' } : null), devs = L.innerDevices;
      const label = document.createElement('span'); label.style.cssText = 'flex:1 1 100%;font-size:13px';
      label.textContent = id + '번 ' + s.name + ' · ' + kind.name + ' (' + kind.note + ')' + (open ? '' : ' — 성벽 ' + s.unlockLv + '단계에 열림');
      picker.appendChild(label); picker.style.display = 'flex';
      if (!open) return;
      if (!kind.allow.length) return;
      for (const type of [...kind.allow.filter(a => TOWERS[a] || (devs[a] && state.lv >= devs[a].unlockLv)), 'none']) {
        const on = dev ? dev.device === type : cur ? cur.type === type : type === 'none';
        const b = btn(picker, type === 'none' ? '비움' : (TOWERS[type] || devs[type]).name, () => { state.pick[id] = type; state.sim.setTower(id, type); select(id); });
        if (on) { b.style.borderColor = '#e2b96d'; b.style.background = '#584430'; }
      }
      if (dev && dev.device === 'chain' && dev.hp > 0) btn(picker, dev.open ? '이 사슬문 잠그기' : '이 사슬문 열기', () => { state.sim.toggleChains(id); select(id); });
    }
    function slotAt(clientX, clientY) {
      const r = canvas.width / root.clientWidth, c = camera(), px = clientX * r, py = clientY * r; let best = 0, bd = Math.max(26 * r, c.tw * .5);
      for (const s of allSlots(L)) { const [sx, sy] = slotPos(state.sim.G, s, c), d = Math.hypot(sx - px, sy - py); if (d < bd) { bd = d; best = s.id; } }
      return best;
    }
    function restart() { state.sim = createSim(L, { raid: state.raid, lv: state.lv, count: state.count, sides: state.sides, seed: 7, pick: state.pick, allies: state.allies, potions: { priv: POTION_SETS[state.potions][1], pub: POTION_SETS[state.potions][1] / 2 }, gear: GEAR_SETS[state.gear][1] }); state.cam = null; if (state.sel) select(state.sel); }
    function resize() { const r = Math.min(2, window.devicePixelRatio || 1); canvas.width = Math.round(root.clientWidth * r); canvas.height = Math.round(root.clientHeight * r); state.cam = null; }
    function camera() {
      if (state.cam) return state.cam;
      const v = VIEWS[state.view], side = state.sides.length === 1 ? state.sides[0] : 'east', out = state.view === 'close' ? 3 : 1;
      const focus = state.view === 'all' ? v.at : ({ east: [45 + out, 17.5], north: [22.5, -out], south: [22.5, 35 + out], west: [-out, 17.5] })[side];
      const tw = Math.max(6, Math.min(canvas.width, canvas.height * 1.6) / v.span * 2), th = tw / 2;
      const cx = canvas.width / 2 - (focus[0] - focus[1]) * tw / 2, cy = canvas.height / 2 - (focus[0] + focus[1]) * th / 2;
      return state.cam = { tw, th, cx, cy };
    }
    canvas.onpointerdown = e => { state.drag = [e.clientX, e.clientY]; state.down = [e.clientX, e.clientY]; canvas.setPointerCapture?.(e.pointerId); };
    canvas.onpointermove = e => { if (!state.drag) return; const r = canvas.width / root.clientWidth, c = camera(); c.cx += (e.clientX - state.drag[0]) * r; c.cy += (e.clientY - state.drag[1]) * r; state.drag = [e.clientX, e.clientY]; };
    canvas.onpointercancel = () => { state.drag = null; };
    canvas.onpointerup = e => { const d = state.down; state.drag = null; if (d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) < 8) select(slotAt(e.clientX, e.clientY)); };
    function paint() {
    draw(canvas, state.sim, camera(), state.sel);
    { const ch = [...state.sim.chokes.values()].filter(d => d.device === 'chain' && d.hp > 0), cd = state.sim.chainCool, b = state.chainBtn;
      b.style.display = ch.length ? '' : 'none'; b.textContent = cd > 0 ? '사슬문 ' + Math.ceil(cd) + '초' : ch.some(d => !d.open) ? '사슬문 열기' : '사슬문 잠그기'; b.style.opacity = cd > 0 ? .5 : 1; }
    const ri = state.sim.raidInfo(), SIDE_KO = { east: '동', north: '북', south: '남', west: '서' }, arrows = n => n >= 80 ? '▶▶▶' : n >= 50 ? '▶▶' : '▶';
    { const b = state.hornBtn, cd = state.sim.rallyCool; b.style.display = state.sim.units.length ? '' : 'none'; b.textContent = cd > 0 ? '호각 ' + Math.ceil(cd) + '초' : '집결 호각'; b.style.opacity = cd > 0 ? .5 : 1; }
    { const b = state.callBtn, can = ri && !state.sim.stats.result && !ri.spawning && ri.wave < ri.waves; b.style.display = ri ? '' : 'none'; b.style.opacity = can ? 1 : .4; }
    const oc = state.sim.stats.outcome, ocLine = !oc ? '' : oc.type === 'held' ? '🛡 방어 성공 | 증표 +' + oc.tokens + ' | 골드 +' + oc.gold.toLocaleString() + (oc.bonus ? '(바로 부르기 +' + oc.bonus + '%)' : '') + (oc.scorched ? '(그을림 ' + oc.scorched + '블록 -' + oc.scorched * 15 + '%)' : '') + ' | 재료 +' + oc.raceMat + (oc.scroll ? ' | 주문서 +' + oc.scroll : '') + '\n' : '💥 방어 실패 | 야적장 물약 ' + oc.looted.toLocaleString() + '병 약탈(상한 ' + oc.cap + ') | 남은 물약 ' + oc.left.toLocaleString() + '병\n';
    const waveLine = !ri ? '' : ocLine + '물결 ' + Math.min(ri.wave, ri.waves) + '/' + ri.waves + (ri.next ? ' · 다음 ' + ri.next.map(g => SIDE_KO[g.side] + ' ' + arrows(g.count) + ' ' + g.count + (g.boss ? '+대장' : '')).join(' / ') + (ri.countdown != null ? ' · ' + Math.ceil(ri.countdown) + '초 뒤' : ri.spawning ? ' · 앞 물결 들어오는 중' : ' · 대기') : ' · 마지막 물결') + (ri.calls ? ' · 바로 부르기 ' + ri.calls + '번(골드 +' + ri.bonus + '%)' : '') + (bs => bs ? '\n대장(' + (bs.tier === 'high' ? '대형' : '중형') + ') ' + (bs.downAt != null ? '쓰러뜨림 ' + bs.downAt.toFixed(0) + '초 · 휘청인 적 ' + bs.shocked : '문 강타 ' + bs.slams + '번') : '')(state.sim.stats.boss) + (r => r.breacher || r.ranged || r.raider ? '\n◆ 파쇄 ' + (r.breacher || 0) + ' · 원거리 ' + (r.ranged || 0) + ' · 약탈 ' + (r.raider || 0) + ' (나온 수)' : '')(state.sim.stats.roles) + '\n';
    const s = state.sim.stats, total = s.viaBridge + s.viaMoat, gate = state.sim.G.structs.filter(x => x.type === 'gate' && (ri || state.sides.includes(x.gate))).map(x => x.name + ' ' + Math.round(x.hp / x.max * 100) + '%').join(' · ');
    info.textContent = waveLine + (s.result ? (s.result.type === 'held' ? '🛡 막아냄 ' : '💥 내성 돌파 ') + s.result.time.toFixed(0) + '초   ' : '') + '시간 ' + s.time.toFixed(0) + '초 · 살아 있음 ' + state.sim.alive() + ' · 처치 ' + s.killed + '/' + (ri ? ri.total : state.count)
      + (s.firstBreach != null ? ' · 문 뚫린 뒤 +' + ((s.result ? s.result.time : s.time) - s.firstBreach).toFixed(0) + '초' : '')
      + (s.lastStand != null ? ' · ⚔ 최후 결전' : '')
      + (state.sim.units.length ? '\n수비대 ' + state.sim.units.filter(u => !u.hero && !u.dead).length + '/' + state.sim.units.filter(u => !u.hero).length + ' · 기사 ' + (hero => hero.dead ? '쓰러짐' : Math.round(hero.hp / hero.max * 100) + '%')(state.sim.units.find(u => u.hero)) + ' · 물약 ' + s.potions + '병(공짜 ' + s.potionsFree + ')' : '')
      + (s.scorched.length ? ' · 그을림 ' + s.scorched.join('·') : '')
      + (state.sim.armory.racks.length ? '\n무기 적재함 ' + state.sim.armory.racks.filter(r => r.item).length + '/18 · 빛기둥 ' + (state.sim.armory.lit ? state.sim.armory.beams : 0) + ' · 수비대 무장 +' + Math.round((state.sim.armory.lit ? state.sim.armory.bonus : 0) * 100) + '%' : '')
      + (state.sim.depots.length ? '\n' + state.sim.depots.map(d => (d.id === 'priv' ? '개인 ' : '공용 ') + (d.open ? d.bottles.toLocaleString() + '병 · ' + L.depotStages[d.stage] + ' (' + d.U + '/96단)' : '3단계부터')).join(' | ') : '')
    + '\n' + gate + ' · 다리로 ' + (total ? Math.round(s.viaBridge / total * 100) : 0) + '% · 쏘는 포대 ' + state.sim.towers.filter(t => t.active).length + '/' + state.sim.towers.length + ' · ' + Math.round(state.fps) + 'fps';
    }
    function frame(now) {
      if (!ui) return;
      const dt = Math.min(.05, (now - (state.last || now)) / 1000); state.last = now;
      if (dt > 0) state.fps += (1 / dt - state.fps) * .05;
      for (let k = 0; k < state.speed; k++) state.sim.step(dt);
      paint();
      state.raf = requestAnimationFrame(frame);
    }
    ui = { root, canvas, state, resize, paint, restart, select, slotAt };
    window.addEventListener('resize', resize);
    resize(); restart(); mark(); state.raf = requestAnimationFrame(frame);
  }
  function close() { if (!ui) return; cancelAnimationFrame(ui.state.raf); window.removeEventListener('resize', ui.resize); ui.root.remove(); ui = null; }

  // ───────── 그림 조각(3걸음): 코덱스 성벽 그림을 격자에 맞춰 놓는다 ─────────
  // 조각 그림은 아래 가운데가 '차지하는 칸들의 앞 모서리'에 오게 그린다. 반대 방향 벽은 좌우 반전.
  const ART = { img: null, ready: false, on: true, forG: null, pieces: null, ground: null, files: {}, units: {} };
  // partsOnly: 본편의 새 성은 성 부품 그림만 쓴다. 몹·대장 그림(파일 6개, 펼치면 250MB쯤)은 시험판을 열 때만 읽는다(v2.39c, 폰 메모리).
  function loadArt(partsOnly) {
    const meta = window.CASTLE_PARTS; if (!meta || typeof Image === 'undefined') return;
    if (!ART.img) { ART.img = new Image(); ART.img.onload = () => { ART.ready = true; }; ART.img.src = meta.file; }
    if (partsOnly || ART.mobsAsked) return; ART.mobsAsked = true;
    const gm = window.DIR_ASTRA_META && window.DIR_ASTRA_META.goblin;   // 몹은 새 화풍 고블린 그림(v2.35t)을 빌려 쓴다
    if (gm) { ART.gobMeta = gm; ART.gob = new Image(); ART.gob.onload = () => { ART.gobReady = true; }; ART.gob.src = 'art/px/dir_astra/' + (gm.file || 'goblin_all.png'); }
    // 역할별 제 그림(6부 주문서): 있으면 그 역할은 색 마름모 없이 제 그림으로. 없으면 고블린 + 마름모. 같은 묶음 파일은 그림 하나만 읽는다(펼친 메모리가 크다)
    for (const unit of new Set([...Object.values(ROLE_UNIT), ...Object.values(SIDE_UNIT).flatMap(o => Object.values(o))])) { const um = window.DIR_ASTRA_META && window.DIR_ASTRA_META[unit]; if (!um) continue; const src = 'art/px/dir_astra/' + (um.file || unit + '_all.png'); let f = ART.files[src]; if (!f) { f = ART.files[src] = { img: new Image(), ready: false }; f.img.onload = () => { f.ready = true; }; f.img.src = src; } ART.units[unit] = { meta: um, f }; }
  }
  function artPieces(L, G) {
    const B = L.bounds, K = B.keep, out = [];
    const add = (name, rect, flip, extra) => out.push(Object.assign({ name, rect, flip: !!flip, key: (rect[0] + rect[2] + 1) / 2 + (rect[1] + rect[3] + 1) / 2 }, extra));
    // a..b 칸을 2칸짜리 조각으로 채운다(skip 구간은 건너뜀, 홀수로 남으면 마지막 조각을 한 칸 겹침)
    const fill = (a, b, skip, fn) => { for (const [p, q] of skip ? [[a, skip[0] - 1], [skip[1] + 1, b]] : [[a, b]]) { let c = p; for (; c + 1 <= q; c += 2) fn(c); if (c === q) fn(Math.max(p, q - 1)); } };
    const gate = id => L.gates.find(g => g.id === id).rect, T2 = B.wallThick - 1;
    // 뒷면 벽은 민 돌벽을 기본으로, 이끼·버팀기둥·무쇠 고리 판을 가끔 섞는다(자리마다 늘 같은 그림)
    const backWall = (x, y) => { const h = ((x * 73 + y * 151 + 7) * 2654435761 >>> 0) % 20; return h < 11 ? 'wall_back_plain' : h < 14 ? 'wall_back_moss' : h < 17 ? 'wall_back_post' : 'wall_back'; };
    fill(2, B.w - 3, [gate('north')[0], gate('north')[2]], x => add(backWall(x, 0), [x, 0, x + 1, T2]));                  // 북벽(뒤, 높음 — 성 안쪽 면이 보이는 뒷면 판)
    fill(2, B.h - 3, [gate('west')[1], gate('west')[3]], y => add(backWall(0, y), [0, y, T2, y + 1], true));              // 서벽(뒤, 높음)
    fill(2, B.w - 3, [gate('south')[0], gate('south')[2]], x => add('mid', [x, B.h - 2, x + 1, B.h - 1]));             // 남벽(앞, 중간 높이)
    fill(2, B.h - 3, [gate('east')[1], gate('east')[3]], y => add('mid', [B.w - 2, y, B.w - 1, y + 1], true));         // 동벽(앞, 중간 높이)
    for (const b of L.bastions) add(b.type === 'corner' ? 'tower' : 'chi', b.rect, false);
    for (const s of G.structs) if (s.type === 'gate') add(s.gate === 'east' ? 'gate_big' : s.gate === 'south' ? 'gate_small' : 'gate_small_back', gate(s.gate), s.gate === 'east' || s.gate === 'west', { struct: s });
    // 내성(1칸 두께): 낮은 덧벽 조각으로 두른다
    const kx1 = K.x + K.w - 1, ky1 = K.y + K.h - 1;
    fill(K.x, kx1, null, x => { add('barb', [x, K.y, x + 1, K.y], false, { lift: .3 }); add('barb', [x, ky1, x + 1, ky1], false, { lift: .3 }); });
    fill(K.y + 1, ky1 - 1, null, y => add('barb', [K.x, y, K.x, y + 1], true, { lift: .3 }));
    fill(K.y + 1, ky1 - 1, [K.gate[1], K.gate[3]], y => add('barb', [kx1, y, kx1, y + 1], true, { lift: .3 }));
    for (const b of L.innerBlocks || []) if (b.type === 'stone' && solid(G.tile[idx(b.rect[0] + OX, b.rect[1] + OY)])) for (let y = b.rect[1]; y + 1 <= b.rect[3]; y += 2) for (let x = b.rect[0]; x + 1 <= b.rect[2]; x += 2) add('low', [x, y, x + 1, y + 1], false);   // 성 안 돌 받침·격벽
    const barb = G.layers.barb;
    if (barb) {   // 옹성: 양 날개는 낮은 벽 덩어리, 앞벽은 덧벽
      const r = barb.rect, m = barb.mouth;
      for (const y of [r[1], r[3] - 1]) for (let x = r[0]; x + 1 <= r[2]; x += 2) add('low', [x, y, x + 1, y + 1], false);
      fill(r[1] + 2, r[3] - 2, [m[1], m[3]], y => add('barb', [r[2], y, r[2], y + 1], true, { lift: .3 }));
    }
    // 목책: 2칸씩 묶어 한 조각(둘 중 하나가 부서지면 부서진 그림, 둘 다면 사라짐)
    const pal = new Map(); for (const s of G.structs) if (s.type === 'palisade') pal.set(s.cells[0][0] + ',' + s.cells[0][1], s);
    const at = (x, y) => pal.get(x + ',' + y);
    for (const s of pal.values()) {
      const [x, y] = s.cells[0], alongY = at(x, y - 1) || at(x, y + 1), alongX = at(x - 1, y) || at(x + 1, y), odd = v => ((v % 2) + 2) % 2;
      if (alongY) { if (!odd(y) && at(x, y + 1)) add('pal', [x, y, x, y + 1], false, { lift: .3, group: [s, at(x, y + 1)] }); else if (!(odd(y) && at(x, y - 1))) add('pal', [x, y, x, y], false, { lift: .15, group: [s] }); }
      else if (alongX) { if (!odd(x) && at(x + 1, y)) add('pal', [x, y, x + 1, y], true, { lift: .3, group: [s, at(x + 1, y)] }); else if (!(odd(x) && at(x - 1, y))) add('pal', [x, y, x, y], true, { lift: .15, group: [s] }); }
      else add('pal', [x, y, x, y], false, { lift: .15, group: [s] });
    }
    // 건물 그림: 정면(남)·옆면(동)의 칸마다 세로 띠로 잘라 깊이 순서에 끼운다(통째로 그리면 건물 앞에 선 몹의 머리를 덮는다)
    const parts = (window.CASTLE_PARTS || {}).parts || {}, hasInner = G.bld.some(v => v >= 0);
    (L.buildings || []).forEach((b, k) => { const m = parts[b.art]; if (!m || (G.bld[idx(b.artRect[0] + OX, b.artRect[1] + OY)] !== k && !(b.block === 'keep' && hasInner))) return;   // 우물은 블록이 아니라 내성 마당에 선다(성 안을 안 세운 1부 조건에는 없음)
      const strips = (name, r) => { const m = parts[name], nx = r[2] - r[0] + 1, ny = r[3] - r[1] + 1, f = m[5];
        for (let i = 0; i < nx; i++) add(name, r, false, { slice: [i * f / nx, (i + 1) * f / nx], key: r[0] + i + r[3] + 1.02, bld: k });
        for (let j = 0; j < ny; j++) add(name, r, false, { slice: [f + j * (1 - f) / ny, f + (j + 1) * (1 - f) / ny], key: r[2] + r[3] - j + 1.02, bld: k }); };
      for (const w of b.walls || []) fill(w[1], w[3], null, y => add('barb', [w[0], y, w[0], y + 1], true, { lift: .3 }));
      strips(b.art, b.artRect);
      for (const e of b.extras || []) if (parts[e.art]) strips(e.art, e.rect); });
    return out;
  }
  function drawPart(g, img, meta, cam, name, rect, flip, lift, slice) {
    const m = meta.parts[name], w = m[4] * cam.tw, h = w * m[3] / m[2];
    const lx = (rect[0] - rect[3] - 1) * cam.tw / 2 + cam.cx, rx = (rect[2] + 1 - rect[1]) * cam.tw / 2 + cam.cx, by = (rect[2] + rect[3] + 2) * cam.th / 2 + cam.cy - (lift || 0) * cam.th;
    let cx = (lx + rx) / 2;
    if (m[5] != null) cx = (rect[2] - rect[3]) * cam.tw / 2 + cam.cx + ((flip ? m[5] : 1 - m[5]) - .5) * w;   // 덩어리 조각: 그림의 앞 모서리를 칸의 앞 모서리에 맞춘다
    if (cx + w < 0 || cx - w > g.canvas.width || by < 0 || by - h > g.canvas.height) return;
    if (slice) { const a = Math.floor(cx - w / 2 + slice[0] * w), b = Math.ceil(cx - w / 2 + slice[1] * w); g.drawImage(img, m[0] + slice[0] * m[2], m[1], (slice[1] - slice[0]) * m[2], m[3], a, by - h, b - a, h); return; }
    if (flip) { g.save(); g.translate(cx, 0); g.scale(-1, 1); g.drawImage(img, m[0], m[1], m[2], m[3], -w / 2, by - h, w, h); g.restore(); }
    else g.drawImage(img, m[0], m[1], m[2], m[3], cx - w / 2, by - h, w, h);
  }
  const BEAMS = {};
  function beamStamp(col) {
    if (BEAMS[col]) return BEAMS[col];
    const c = document.createElement('canvas'); c.width = 32; c.height = 128; const x = c.getContext('2d');
    const v = x.createLinearGradient(0, 128, 0, 0); v.addColorStop(0, col); v.addColorStop(.75, col); v.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = v; x.globalAlpha = .45; x.fillRect(4, 0, 24, 128); x.globalAlpha = .9; x.fillRect(12, 8, 8, 120);
    const m = x.createLinearGradient(0, 0, 0, 128); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(.35, 'rgba(0,0,0,0)');
    x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 1; x.fillStyle = m; x.fillRect(0, 0, 32, 128);
    return (BEAMS[col] = c);
  }
  function drawBeams(g, sim, P, tw, th) {
    const W = sim.L.weaponDepot, A = sim.armory; if (!W || !A.racks.length) return;
    g.save();
    for (const [k, r] of A.racks.entries()) { if (!r.item) continue; const [px, py] = P(r.x + .5, r.y + .5);
      if (r.item.special) { g.fillStyle = W.specialGlow; g.globalAlpha = .45; g.beginPath(); g.ellipse(px, py, tw * .34, th * .34, 0, 0, 7); g.fill(); }
      else if (r.item.enh >= W.beamSpecs[0].minEnh) { g.fillStyle = W.beamSpecs[0].col; g.globalAlpha = .3; g.beginPath(); g.ellipse(px, py, tw * .3, th * .3, 0, 0, 7); g.fill(); }
      if (r.beam < 0 || !A.lit) continue;
      const b = W.beamSpecs[r.beam], w = tw * b.w * 2, h = tw * b.h;
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = .78 + .14 * Math.sin(sim.stats.time * 2.2 + k);
      g.drawImage(beamStamp(b.col), px - w / 2, py - h - tw * .3, w, h + tw * .3); g.globalCompositeOperation = 'source-over'; }
    g.restore();
  }
  // 바닥은 한 번만 그려 두고 통째로 붙인다(칸 3,800개를 매 프레임 그리지 않게)
  const GTW = 48;
  const BOSS_K = { gobboss: .78, skelboss: .67, bearboss: .76, ogreboss: .92 };   // 대장 표시 배율(그림마다 구운 키가 달라서 따로): 화약 두목 기사의 1.5배, 해골 군주 1.5배, 곰 대장 어깨 1.3배
  const MOB_ROWS = [[2, true], [1, true], [0, false], [1, false], [2, false], [3, false], [4, false], [3, true]];   // 화면 기준 동·남동·남·남서·서·북서·북·북동 → [줄, 반전] (art_dir.js 와 같음)
  function ownArt(m) { const u = ART.units[(SIDE_UNIT[m.side] || {})[m.role] || ROLE_UNIT[m.role]]; return u && u.f.ready ? u : null; }   // 그 문 종족의 그림 → 없으면 고블린 종족 그림 → 없으면 null(고블린 + 마름모)
  function drawMob(g, m, px, py, tw, time) {
    const own = ownArt(m), meta = own ? own.meta : ART.gobMeta, sheet = own ? own.f.img : ART.gob, uq = m.uq && m.uq.st, casting = (uq === 'wind' || uq === 'act' || uq === 'rec') && meta.acts.spec, prep = m.boss && m.charge > 0 && !casting, want = casting ? 'spec' : m.stun > 0 || uq === 'stag' ? 'hitM' : m.attacking ? 'atkA' : m.moving ? 'walk' : 'idle', act = meta.acts[want] || meta.acts.walk, still = !meta.acts[want] || casting || prep;   // 대장이 기를 모으는 동안은 고유 동작 첫 장(예고 자세)   // 묶음에는 서 있기가 없다 → 걷기 첫 칸
    const sx = m.fx - m.fy, sy = (m.fx + m.fy) / 2, sec = ((Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) % 8) + 8) % 8, [row, flip] = MOB_ROWS[sec];
    const frame = casting ? (uq !== 'wind' || (m.uq.pts && m.uq.t <= .35) ? 1 : 0) : prep && meta.acts.atkA ? 2 : still ? 0 : Math.floor((time * 1000 + (m.ox + .5) * 900) / act.ms) % act.n, c = meta.cell, k = (m.boss ? (own ? (BOSS_K[(SIDE_UNIT[m.side] || {}).boss] || .78) * (m.tier === 'high' ? 1.2 : 1) : m.tier === 'high' ? 1.75 : 1.45) : m.big && !own ? .95 : .6) * tw / 76;   // 제 그림이 있으면 그림 크기 그대로(오우거는 시트가 이미 큼)
    const sx0 = meta.ox || 0, nr = meta.rows ? 3 : 5, rr = meta.rows ? meta.rows[row] : row, sy0 = (meta.oy || 0) + (act.at * nr + rr) * c;   // rows: 3줄만 실린 묶음(정면·옆·뒤)
    const hf = window.ASTRA_HALF ? .5 : 1;   // v2.41l 웹판 절반 그림
    if (flip) { g.save(); g.translate(px, 0); g.scale(-1, 1); g.drawImage(sheet, (sx0 + frame * c) * hf, sy0 * hf, c * hf, c * hf, -meta.ax * k, py - meta.ay * k, c * k, c * k); g.restore(); }
    else g.drawImage(sheet, (sx0 + frame * c) * hf, sy0 * hf, c * hf, c * hf, px - meta.ax * k, py - meta.ay * k, c * k, c * k);
  }
  const ART_H = { tower: 6.3, munru: 4.6, wall_heavy: 4.4, wall_chi: 4.4, outer_ground: .6, choke: .9, alley_trap: .2, plaza_plinth: 1.5, roof_perch: 1.4, keep_wall: 1.6 };   // 그림 조각 꼭대기 높이(칸 높이 th 배수) — 포대 표시가 올라갈 곳
  function groundLayer(L, G) {
    const meta = window.CASTLE_PARTS, c = document.createElement('canvas'), tw = GTW, th = GTW / 2;
    c.width = (GW + GH) * tw / 2 + tw; c.height = (GW + GH) * th / 2 + th * 3;
    const g = c.getContext('2d'), cam = { tw, th, cx: (GH + OX - OY) * tw / 2 + tw / 2, cy: th * 2 + (OX + OY) * th / 2 }, moat = G.layers.moat;
    const TILE = { [T.MOAT]: 'g_moat', [T.BRIDGE]: 'g_bridge', [T.STAKE]: 'g_stake', [T.FLOOR]: 'g_floor', [T.YARD]: 'g_road', [T.ROAD]: 'g_road', [T.KEEP]: 'g_floor', [T.WALL]: 'g_floor', [T.STONE]: 'g_floor' };
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      const t = G.tile[idx(gx, gy)], x = gx - OX, y = gy - OY, sx = (x - y) * tw / 2 + cam.cx, sy = (x + y) * th / 2 + cam.cy;
      const shade = ((gx * 7 + gy * 13) % 5) - 2;
      g.fillStyle = t === T.GRASS ? 'rgb(' + (70 + shade * 2) + ',' + (94 + shade * 3) + ',' + (52 + shade * 2) + ')' : COLORS[t];
      g.beginPath(); g.moveTo(sx, sy - .5); g.lineTo(sx + tw / 2 + .5, sy + th / 2); g.lineTo(sx, sy + th + .5); g.lineTo(sx - tw / 2 - .5, sy + th / 2); g.closePath(); g.fill();
      const name = TILE[t]; if (!name) continue;
      const m = meta.parts[name], w = tw * 1.04, h = w * m[3] / m[2];
      g.drawImage(ART.img, m[0], m[1], m[2], m[3], sx - w / 2, sy + th / 2 - h / 2, w, h);
      if (t === T.KEEP) { g.fillStyle = 'rgba(90,70,130,.28)'; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + tw / 2, sy + th / 2); g.lineTo(sx, sy + th); g.lineTo(sx - tw / 2, sy + th / 2); g.closePath(); g.fill(); }
    }
    // 말뚝은 바닥에 같이 그려 둔다(성 쪽이 아니라 바깥을 향하게: 동·북쪽 띠는 반전)
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) if (G.tile[idx(gx, gy)] === T.STAKE && (gx + gy) % 2 === 0) {
      const x = gx - OX, y = gy - OY; drawPart(g, ART.img, meta, cam, 'stake', [x, y, x, y], x > L.bounds.w || y < 0, .1);
    }
    return { canvas: c, cam };
  }

  // 자리 표시가 놓이는 화면 좌표(벽 위면 벽 높이만큼 올라간다)
  function slotPos(G, s, cam) {
    const x = (s.rect[0] + s.rect[2] + 1) / 2, y = (s.rect[1] + s.rect[3] + 1) / 2, r = Math.max(4, cam.tw * .32);
    const h = (ART.ready && ART.on ? ART_H[s.kind] : G.height[idx(Math.floor(x - .01) + OX, Math.floor(y - .01) + OY)] || .2) * cam.th;
    return [(x - y) * cam.tw / 2 + cam.cx, (x + y) * cam.th / 2 + cam.cy - h - r * .5, r];
  }
  function draw(canvas, sim, cam, sel) {
    const g = canvas.getContext('2d'), { tw, th, cx, cy } = cam, G = sim.G, L = sim.L;
    const art = ART.ready && ART.on ? ART : null, meta = window.CASTLE_PARTS;
    if (art && art.forG !== G) { art.forG = G; art.pieces = artPieces(L, G); art.ground = groundLayer(L, G); }
    const P = (x, y) => [(x - y) * tw / 2 + cx, (x + y) * th / 2 + cy];
    g.fillStyle = '#161a15'; g.fillRect(0, 0, canvas.width, canvas.height);
    const diamond = (x, y, lift) => { const [ax, ay] = P(x, y), [bx, by] = P(x + 1, y), [c1, c2] = P(x + 1, y + 1), [dx, dy] = P(x, y + 1); g.beginPath(); g.moveTo(ax, ay - lift); g.lineTo(bx, by - lift); g.lineTo(c1, c2 - lift); g.lineTo(dx, dy - lift); g.closePath(); };
    // 바닥
    if (art) { const k = tw / GTW, gc = art.ground; g.imageSmoothingEnabled = true; g.drawImage(gc.canvas, cx - gc.cam.cx * k, cy - gc.cam.cy * k, gc.canvas.width * k, gc.canvas.height * k); }
    else for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      const i = idx(gx, gy), t = G.tile[i]; if (t === T.WALL) continue;
      const x = gx - OX, y = gy - OY, [sx, sy] = P(x + .5, y + .5);
      if (sx < -tw || sy < -th || sx > canvas.width + tw || sy > canvas.height + th) continue;
      g.fillStyle = COLORS[t]; diamond(x, y, 0); g.fill();
      if (t === T.STAKE && tw >= 14) { g.strokeStyle = '#3a2c18'; g.lineWidth = Math.max(1, tw / 24); g.beginPath(); for (const [ox, oy] of [[.3, .3], [.7, .5], [.4, .75]]) { const [px, py] = P(x + ox, y + oy); g.moveTo(px, py); g.lineTo(px, py - th * .45); } g.stroke(); }
    }
    for (const z of L.killZones) { g.fillStyle = 'rgba(255,235,60,.16)'; g.strokeStyle = 'rgba(255,240,90,.6)'; g.lineWidth = 1.5; const [ax, ay] = P(z.rect[0], z.rect[1]), [bx, by] = P(z.rect[2] + 1, z.rect[1]), [c1, c2] = P(z.rect[2] + 1, z.rect[3] + 1), [dx, dy] = P(z.rect[0], z.rect[3] + 1); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(c1, c2); g.lineTo(dx, dy); g.closePath(); g.fill(); g.stroke(); }
    for (const t of sim.traps.values()) for (let y = t.rect[1]; y <= t.rect[3]; y++) for (let x = t.rect[0]; x <= t.rect[2]; x++) {   // 덫판: 검푸른 바닥 + 송곳
      g.fillStyle = 'rgba(18,24,34,.72)'; diamond(x, y, 0); g.fill();
      if (tw >= 14) { g.strokeStyle = '#9fb2c8'; g.lineWidth = Math.max(1, tw / 30); g.beginPath(); for (const [ox, oy] of [[.3, .3], [.7, .35], [.5, .65]]) { const [px, py] = P(x + ox, y + oy); g.moveTo(px, py); g.lineTo(px, py - th * .3); } g.stroke(); }
    }
    for (const b of sim.bells.values()) {   // 미끼 종: 울리는 동안 끌어들이는 범위, 끝나면 충격파
      const [px, py] = P(b.x, b.y), R = (b.ring > 0 ? sim.L.innerDevices.bell.radius : b.blast ? sim.L.innerDevices.bell.blast : 0);
      if (R) { g.strokeStyle = b.ring > 0 ? 'rgba(240,200,90,' + (.35 + .3 * Math.sin(sim.stats.time * 10)) + ')' : 'rgba(255,255,255,.9)'; g.lineWidth = b.ring > 0 ? 2 : 4; g.beginPath(); g.ellipse(px, py, R * tw / 2 * 1.414, R * th / 2 * 1.414, 0, 0, 7); g.stroke(); }
      g.fillStyle = b.ring > 0 ? '#ffd76a' : b.cool > 0 ? '#7d6a3a' : '#c9a24a'; g.strokeStyle = '#2a2010'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(px, py - th * .5, tw * .22, tw * .26, 0, 0, 7); g.fill(); g.stroke();
    }
    if (sim.units.length) {   // 비상 물약 배급통과 공짜 범위
      const B = sim.L.lastStand.barrel, [px, py] = P(B.at[0], B.at[1]);
      if (sim.stats.lastStand != null) { g.strokeStyle = 'rgba(224,72,60,.45)'; g.lineWidth = 2; g.setLineDash([6, 6]); g.beginPath(); g.ellipse(px, py, B.radius * tw / 2 * 1.414, B.radius * th / 2 * 1.414, 0, 0, 7); g.stroke(); g.setLineDash([]); }
      g.fillStyle = '#6b4a2a'; g.strokeStyle = '#20160c'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(px, py - th * .45, tw * .3, th * .75, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#d43a30'; g.beginPath(); g.ellipse(px, py - th * 1.05, tw * .24, th * .22, 0, 0, 7); g.fill();
    }
    for (const p of sim.pools) { const [px, py] = P(p.x, p.y); g.fillStyle = 'rgba(255,211,106,.35)'; g.beginPath(); g.ellipse(px, py, p.r * tw / 2 * 1.41, p.r * th / 2 * 1.41, 0, 0, 7); g.fill(); }
    // 세울 것들을 깊이 순서로: 벽·구조물·몹·포대
    const items = [];
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      const i = idx(gx, gy), x = gx - OX, y = gy - OY, sid = G.struct[i], s = sid >= 0 ? G.structs[sid] : null;
      if (G.tile[i] === T.PALLET) { items.push([x + y + 1, 6, x, y, sim.tierMap[i]]); continue; }
      if (G.tile[i] === T.COURT) continue;
      if (art && (G.tile[i] === T.WALL || G.tile[i] === T.STONE || (s && (s.type === 'gate' || s.type === 'palisade')))) continue;   // 그림 조각이 대신 그린다
      const bd = G.bld[i] >= 0 ? sim.L.buildings[G.bld[i]] : null, hasArt = art && bd && bd.art && meta.parts[bd.art];
      if (hasArt && x >= bd.artRect[0] && x <= bd.artRect[2] && y >= bd.artRect[1] && y <= bd.artRect[3]) continue;   // 건물 그림이 대신 그린다
      if (hasArt && ((bd.walls || []).some(w => x >= w[0] && x <= w[2] && y >= w[1] && y <= w[3]) || (bd.extras || []).some(e => meta.parts[e.art] && x >= e.rect[0] && x <= e.rect[2] && y >= e.rect[1] && y <= e.rect[3]))) continue;   // 돌담·노대·덧채 조각이 대신 그린다
      if (G.tile[i] === T.BLOCK) { const bk = sim.blocks[sim.blockOf[i]]; items.push(bk && bk.scorched ? [x + y + 1, 0, x, y, G.height[i], '#4b453d', '#39342d', '#2b2722'] : G.bld[i] >= 0 ? [x + y + 1, 0, x, y, G.height[i], hasArt ? '#8f8d88' : bd.roof, '#7b766c', '#5f5a52'] : [x + y + 1, 0, x, y, G.height[i], '#8c8470', '#716a5a', '#585245']); }   // 가건물(3부에서 실제 건물로)
      else if (solid(G.tile[i])) items.push([x + y + 1, 0, x, y, G.height[i], '#596273', '#444c5b', '#333a47']);
      else if (s && s.hp > 0) items.push(s.type === 'device' ? [x + y + 1, 0, x, y, s.device === 'chain' ? (s.open ? .12 : .9) : .6, s.device === 'chain' ? '#3d4654' : '#6a5a40', s.device === 'chain' ? '#2c333f' : '#4f432f', s.device === 'chain' ? '#20262f' : '#3a3122', s]
        : [x + y + 1, 0, x, y, s.type === 'palisade' ? .7 : s.type === 'keepGate' ? 1 : .9, s.type === 'palisade' ? '#7a5a34' : '#c9a85a', s.type === 'palisade' ? '#5c4226' : '#a0803c', s.type === 'palisade' ? '#463219' : '#7c6230', s]);
    }
    if (art) for (const p of art.pieces) items.push([p.key, 4, p]);
    if (art && meta && meta.parts.dock_desk) for (const d of sim.depots) {   // 야적장 하역장 꾸밈: 적재 단계가 오를수록 손수레 → 기중기 → 차양 → 만재 깃대가 더해진다
      if (!d.open) continue; const r = d.def.dockRect, st = d.stage, put = (name, rect) => items.push([(rect[0] + rect[2] + 1) / 2 + (rect[1] + rect[3] + 1) / 2, 4, { name, rect }]);
      put('dock_desk', [r[0], r[3], r[0], r[3]]);
      if (st >= 2) put('dock_crane', [r[0], r[1], r[2], r[1]]);
      if (st >= 3) put('dock_awning', [r[0], r[1] + 1, r[2], r[1] + 2]);
      if (st >= 4) { put('dock_flag', [r[2], r[3], r[2], r[3]]); put('dock_cart', [r[0], r[1] + 1, r[0], r[1] + 1]); }
      else if (st >= 1) put('dock_cart', [r[2], r[3], r[2], r[3]]); }
    for (const m of sim.mobs) if (!m.dead) items.push([m.x + m.y, 1, m]);
    for (const u of sim.units) if (!u.dead) items.push([u.x + u.y, 5, u]);
    for (const r of sim.armory.racks) items.push([r.x + r.y + 1, 7, r]);
    for (const t of sim.towers) items.push([t.x + t.y + .6, 2, t]);
    const used = new Set(sim.towers.map(t => t.slot.id)); for (const d of sim.chokes.values()) if (d.hp > 0) used.add(d.slot); for (const id of sim.traps.keys()) used.add(id); for (const id of sim.bells.keys()) used.add(id);
    for (const s of sim.slots) if (!used.has(s.id)) items.push([(s.rect[0] + s.rect[2] + 1) / 2 + (s.rect[1] + s.rect[3] + 1) / 2 + .6, 3, s]);
    items.sort((a, b) => a[0] - b[0]);
    for (const it of items) {
      if (it[1] === 0) {
        const [, , x, y, h, top, left, right, s] = it, lift = h * th, [ax, ay] = P(x, y + 1), [bx, by] = P(x + 1, y + 1), [c1, c2] = P(x + 1, y);
        if (bx < -tw * 2 || by - lift > canvas.height + th * 2 || ax > canvas.width + tw * 2 || by < -th * 6) continue;
        g.fillStyle = left; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(bx, by - lift); g.lineTo(ax, ay - lift); g.closePath(); g.fill();
        g.fillStyle = right; g.beginPath(); g.moveTo(bx, by); g.lineTo(c1, c2); g.lineTo(c1, c2 - lift); g.lineTo(bx, by - lift); g.closePath(); g.fill();
        g.fillStyle = top; diamond(x, y, lift); g.fill();
        if (s && s.hp < s.max && (s.type !== 'palisade' ? (s.cells[s.cells.length >> 1][0] === x && s.cells[s.cells.length >> 1][1] === y) : tw >= 14)) { const [px, py] = P(x + .5, y + .5), w = tw * (s.type === 'palisade' ? .8 : 1.8); g.fillStyle = '#1a1410'; g.fillRect(px - w / 2, py - lift - th * .9, w, 3); g.fillStyle = s.shield > 0 ? '#8fd3ff' : '#e9c46a'; g.fillRect(px - w / 2, py - lift - th * .9, w * s.hp / s.max, 3); }
      } else if (it[1] === 1) {
        const m = it[2], [px, py] = P(m.x, m.y), r = (m.boss ? .8 : m.big ? .46 : .27) * tw / 2;
        if (px < -tw || py < -tw || px > canvas.width + tw || py > canvas.height + tw) continue;
        if (m.uq && m.uq.st) { const q = m.uq, [ax, ay] = P(q.ax, q.ay), U = sim.UQ[m.side], R7 = U.r * 1.41;
          if (q.st === 'wind') { const k = 1 - Math.max(0, q.t) / q.need, fl = U.fly ? 1 - Math.min(1, Math.max(0, q.t) / U.fly) : 0;
            if (U.len) { const hw = U.w / 2, c = [[q.x0 - q.uy * hw, q.y0 + q.ux * hw], [q.x0 + q.uy * hw, q.y0 - q.ux * hw], [q.x0 + q.ux * U.len + q.uy * hw, q.y0 + q.uy * U.len - q.ux * hw], [q.x0 + q.ux * U.len - q.uy * hw, q.y0 + q.uy * U.len + q.ux * hw]].map(p => P(p[0], p[1]));
              g.beginPath(); c.forEach((p, n) => n ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = U.line ? '#FFD166' : '#FFF3B0'; g.globalAlpha = .12 + .2 * k; g.fill(); g.globalAlpha = 1; g.strokeStyle = '#FFAE03'; g.lineWidth = Math.max(2, tw * .07); g.stroke();
              for (let n = 1; n <= 3; n++) { const a = U.len * n / 4, tip = P(q.x0 + q.ux * (a + .5), q.y0 + q.uy * (a + .5)), l1 = P(q.x0 + q.ux * a - q.uy * hw * .6, q.y0 + q.uy * a + q.ux * hw * .6), r1 = P(q.x0 + q.ux * a + q.uy * hw * .6, q.y0 + q.uy * a - q.ux * hw * .6); g.strokeStyle = '#FFF3B0'; g.beginPath(); g.moveTo(l1[0], l1[1]); g.lineTo(tip[0], tip[1]); g.lineTo(r1[0], r1[1]); g.stroke(); } }
            else for (const p of q.pts || [{ x: q.ax, y: q.ay }]) { const [cx1, cy1] = P(p.x, p.y); g.setLineDash([tw * .18, tw * .12]); g.strokeStyle = p.back ? '#8D99AE' : U.chill ? '#2EC4B6' : '#FF9F1C'; g.lineWidth = Math.max(2, tw * .07); g.beginPath(); g.ellipse(cx1, cy1, R7 * tw / 2, R7 * th / 2, 0, 0, 7); g.stroke(); g.setLineDash([]);
              if (!p.back) { g.fillStyle = '#FFF3B0'; g.globalAlpha = .3; g.beginPath(); g.ellipse(cx1, cy1, R7 * tw / 2 * k, R7 * th / 2 * k, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
              if (q.pts && fl > 0) { const bx = px + (cx1 - px) * fl, by = py - tw * .9 * (1 - fl) + (cy1 - py) * fl - 4 * 2.4 * th * fl * (1 - fl), rb = Math.max(3, tw * .12); g.fillStyle = '#5a4630'; g.strokeStyle = '#1a1410'; g.lineWidth = 1; g.fillRect(bx - rb, by - rb, rb * 2, rb * 2); g.strokeRect(bx - rb, by - rb, rb * 2, rb * 2); g.fillStyle = '#FF9F1C'; g.fillRect(bx - 1, by - rb - 3, 3, 3); } }
            const w = tw * 1.6, top = py - tw * 1.75 - 9; g.fillStyle = '#1a1410'; g.fillRect(px - w / 2 - 1, top - 1, w + 2, 7); g.fillStyle = '#FFE9A8'; g.fillRect(px - w / 2, top, w * Math.max(0, q.bar) / q.barMax, 5); }
          else if (q.st === 'stag') { g.strokeStyle = '#FFFDF0'; g.globalAlpha = .5 + .4 * Math.sin(sim.stats.time * 18); g.lineWidth = Math.max(2, tw * .08); g.beginPath(); g.ellipse(px, py, tw * .7, th * .7, 0, 0, 7); g.stroke(); g.globalAlpha = 1; } }
        if (m.boss) { const R9 = sim.L.enemyRoles.boss.slamR * 1.41, need = m.chargeOn === 'hero' ? 1.5 : sim.L.enemyRoles.boss.chargeSec;
          if (m.charge > 0) { g.strokeStyle = m.chargeOn === 'hero' ? '#B040FF' : '#FFA000'; g.globalAlpha = .35; g.lineWidth = Math.max(2, tw * .08); g.beginPath(); g.ellipse(px, py, R9 * tw / 2, R9 * th / 2, 0, 0, 7); g.stroke();
            g.globalAlpha = .95; g.lineWidth = Math.max(3, tw * .16); g.beginPath(); g.ellipse(px, py, R9 * tw / 2, R9 * th / 2, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, m.charge / need)); g.stroke(); g.globalAlpha = 1; }
          const w = tw * 1.6, top = py - tw * 1.75; g.fillStyle = '#1a1410'; g.fillRect(px - w / 2 - 1, top - 1, w + 2, 7); g.fillStyle = '#B040FF'; g.fillRect(px - w / 2, top, w * Math.max(0, m.hp) / m.max, 5); }
        if (art && ART.gobReady && tw >= 12) { drawMob(g, m, px, py, tw, sim.stats.time);
          if (ROLE_COL[m.role] && !ownArt(m)) { const q = Math.max(2, tw * .09), yy = py - tw * .66; g.fillStyle = ROLE_COL[m.role]; g.strokeStyle = '#1a1410'; g.lineWidth = 1; g.beginPath(); g.moveTo(px, yy - q); g.lineTo(px + q, yy); g.lineTo(px, yy + q); g.lineTo(px - q, yy); g.closePath(); g.fill(); g.stroke(); }
          continue; }
        g.fillStyle = m.stun > 0 ? '#9fc4d8' : ROLE_COL[m.role] || (m.big ? '#b8742a' : m.attacking ? '#c9a020' : '#e3c23a');
        g.beginPath(); g.ellipse(px, py - r * .9, r, r * 1.25, 0, 0, 7); g.fill();
        if (tw >= 20) { g.strokeStyle = '#3a2c10'; g.lineWidth = 1; g.stroke(); }
      } else if (it[1] === 7) {   // 무기 거치대 한 칸: 나무 받침 + 장비 모양(그림이 나오기 전의 도형)
        { const r0 = it[2], t0 = r0.item && r0.item.type, nm = 'rack_' + (!t0 ? 'empty' : ['greatsword', 'sword', 'spear', 'shield', 'armor'].includes(t0) ? t0 : 'belt');
          if (art && meta && meta.parts[nm]) { drawPart(g, art.img, meta, cam, nm, [r0.x, r0.y, r0.x, r0.y]); continue; } }   // 그림이 있으면 그림으로(코덱스 거치대)
        const r = it[2], [px, py] = P(r.x + .5, r.y + .5), u = tw / 48;
        if (px < -tw || px > canvas.width + tw || py < -tw || py > canvas.height + tw * 3) continue;
        g.fillStyle = '#4a3b2a'; g.beginPath(); g.ellipse(px, py, tw * .3, th * .3, 0, 0, 7); g.fill();
        g.strokeStyle = '#2a2016'; g.lineWidth = Math.max(1, 2 * u); g.beginPath(); g.moveTo(px - 7 * u, py); g.lineTo(px - 7 * u, py - 14 * u); g.moveTo(px + 7 * u, py); g.lineTo(px + 7 * u, py - 14 * u); g.moveTo(px - 7 * u, py - 12 * u); g.lineTo(px + 7 * u, py - 12 * u); g.stroke();
        const t = r.item && r.item.type; if (!t) continue;
        g.strokeStyle = '#d6dde6'; g.fillStyle = '#d6dde6'; g.lineWidth = Math.max(1.5, 3 * u);
        if (t === 'greatsword') { g.beginPath(); g.moveTo(px, py - 2 * u); g.lineTo(px, py - 30 * u); g.stroke(); g.fillStyle = '#8a6a3a'; g.fillRect(px - 5 * u, py - 26 * u, 10 * u, 2.5 * u); }
        else if (t === 'sword') { g.lineWidth = Math.max(1, 2 * u); g.beginPath(); g.moveTo(px - 8 * u, py - 14 * u); g.lineTo(px + 9 * u, py - 20 * u); g.stroke(); }
        else if (t === 'spear') { g.strokeStyle = '#8a6a3a'; g.lineWidth = Math.max(1, 2 * u); g.beginPath(); g.moveTo(px, py - 2 * u); g.lineTo(px, py - 32 * u); g.stroke(); g.beginPath(); g.moveTo(px - 3 * u, py - 32 * u); g.lineTo(px, py - 40 * u); g.lineTo(px + 3 * u, py - 32 * u); g.closePath(); g.fill(); }
        else if (t === 'shield') { g.fillStyle = '#34507f'; g.strokeStyle = '#d6dde6'; g.lineWidth = Math.max(1, 1.5 * u); g.beginPath(); g.ellipse(px, py - 15 * u, 8 * u, 10 * u, 0, 0, 7); g.fill(); g.stroke(); }
        else if (t === 'armor') { g.fillRect(px - 7 * u, py - 26 * u, 14 * u, 14 * u); g.fillStyle = '#9aa6b4'; g.fillRect(px - 10 * u, py - 27 * u, 20 * u, 4 * u); }
        else { g.fillStyle = '#5a4630'; g.fillRect(px - 8 * u, py - 16 * u, 16 * u, 4 * u); g.fillStyle = '#d9b655'; g.fillRect(px - 2 * u, py - 17 * u, 4 * u, 6 * u); }
      } else if (it[1] === 6) {   // 야적장 받침대 한 칸: 나무 받침 위에 상자 0~4단(4단은 남색 방수포), 빨강은 윗면 병 마개에만
        if (art && meta && meta.parts['yard' + it[4]]) { drawPart(g, art.img, meta, cam, 'yard' + it[4], [it[2], it[3], it[2], it[3]]); continue; }   // 그림이 있으면 그림으로(코덱스 받침대 5종)
        const [, , x, y, tier] = it, h = .12 + tier * .3, lift = h * th * 2, [ax, ay] = P(x, y + 1), [bx, by] = P(x + 1, y + 1), [c1, c2] = P(x + 1, y);
        if (bx < -tw * 2 || by - lift > canvas.height + th * 2 || ax > canvas.width + tw * 2 || by < -th * 8) continue;
        const tarp = tier >= 4, top = tier ? (tarp ? '#2c3f66' : '#a98658') : '#6b5a44', left = tier ? (tarp ? '#22314f' : '#8a6a42') : '#54463a', right = tier ? (tarp ? '#192540' : '#6d5334') : '#40362c';
        g.fillStyle = left; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(bx, by - lift); g.lineTo(ax, ay - lift); g.closePath(); g.fill();
        g.fillStyle = right; g.beginPath(); g.moveTo(bx, by); g.lineTo(c1, c2); g.lineTo(c1, c2 - lift); g.lineTo(bx, by - lift); g.closePath(); g.fill();
        g.fillStyle = top; diamond(x, y, lift); g.fill();
        if (tier && tw >= 10) { g.strokeStyle = 'rgba(30,20,10,.45)'; g.lineWidth = 1; for (let k = 1; k < tier; k++) { const o = k * .3 * th * 2 + .12 * th * 2; g.beginPath(); g.moveTo(ax, ay - o); g.lineTo(bx, by - o); g.lineTo(c1, c2 - o); g.stroke(); }
          g.fillStyle = '#d43a30'; const pts = tarp ? [[.5, .5]] : [[.3, .35], [.65, .3], [.35, .7], [.7, .65]]; for (const [ox, oy] of pts) { const [px, py] = P(x + ox, y + oy); g.beginPath(); g.arc(px, py - lift, Math.max(1.5, tw * (tarp ? .09 : .06)), 0, 7); g.fill(); } }
      } else if (it[1] === 5) {   // 아군: 수비대는 남색, 기사는 은색 갑옷에 빨간 망토(빨강은 주인공 전용)
        const u = it[2], [px, py] = P(u.x, u.y), r = (u.hero ? .42 : .3) * tw / 2, h = r * 2.6;
        if (u.hero) { g.fillStyle = '#c8322b'; g.beginPath(); g.ellipse(px - r * .25, py - h * .42, r * 1.05, h * .44, 0, 0, 7); g.fill(); }
        g.fillStyle = u.hero ? '#cfd6de' : '#2f4a7a'; g.strokeStyle = '#141a24'; g.lineWidth = Math.max(1, tw / 40);
        g.beginPath(); g.ellipse(px, py - h * .45, r * .8, h * .45, 0, 0, 7); g.fill(); g.stroke();
        g.fillStyle = u.hero ? '#eef2f6' : '#9fb2c8'; g.beginPath(); g.arc(px, py - h * .95, r * .55, 0, 7); g.fill(); g.stroke();
        if (u.swing > 0) { g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(2, tw / 16); g.beginPath(); g.arc(px, py - h * .5, r * (u.hero ? 2.6 : 1.8), -1, 1); g.stroke(); }
        if (u.hp < u.max) { const w = tw * (u.hero ? .9 : .6); g.fillStyle = '#1a1410'; g.fillRect(px - w / 2, py - h * 1.35, w, 3); g.fillStyle = u.hero ? '#e0483c' : '#7fd08a'; g.fillRect(px - w / 2, py - h * 1.35, w * u.hp / u.max, 3); }
      } else if (it[1] === 4) {   // 그림 조각(문·목책은 상태에 따라 다른 그림)
        const p = it[2]; let name = p.name;
        if (p.struct && p.struct.hp <= 0) name += '_broken';
        if (p.group) { const alive = p.group.reduce((n, s) => n + (s.hp > 0), 0); if (!alive) continue; if (alive < p.group.length || p.group.some(s => s.hp < s.max * .5)) name = 'pal_broken'; }
        if (p.bld != null) { const bk = sim.blocks[sim.blockOf[idx(p.rect[0] + OX, p.rect[1] + OY)]]; if (bk && bk.scorched) g.filter = 'brightness(.42) saturate(.5)'; const see = sim.L.buildings[p.bld] && sim.L.buildings[p.bld].seeThrough; if (see) g.globalAlpha = see; /* 앞을 가리는 건물은 비쳐 보이게(병영 뒤의 무기 적재함) */ drawPart(g, art.img, meta, cam, name, p.rect, false, 0, p.slice); g.globalAlpha = 1; g.filter = 'none'; continue; }
        drawPart(g, art.img, meta, cam, name, p.rect, p.flip, p.lift);
        const s = p.struct; if (s && s.hp > 0 && s.hp < s.max) { const [px, py] = P((p.rect[0] + p.rect[2] + 1) / 2, (p.rect[1] + p.rect[3] + 1) / 2), w = tw * 1.8, top = py - th * 5; g.fillStyle = '#1a1410'; g.fillRect(px - w / 2, top, w, 4); g.fillStyle = s.shield > 0 ? '#8fd3ff' : '#e9c46a'; g.fillRect(px - w / 2, top, w * s.hp / s.max, 4); }
      } else if (it[1] === 3) {   // 빈 자리: 잠긴 자리는 회색, 비워 둔 자리는 금색 테
        const s = it[2], [sx, sy, r] = slotPos(G, s, cam), locked = sim.lv < s.unlockLv;
        g.strokeStyle = locked ? 'rgba(150,150,150,.55)' : 'rgba(226,185,109,.9)'; g.lineWidth = 1.5; g.setLineDash([3, 3]);
        g.beginPath(); g.ellipse(sx, sy, r, r * .62, 0, 0, 7); g.stroke(); g.setLineDash([]);
        if (tw >= 18) { g.fillStyle = locked ? 'rgba(170,170,170,.7)' : '#e2b96d'; g.font = Math.round(r * .8) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(s.id), sx, sy); }
      } else {
        const t = it[2], i = idx(Math.floor(t.x - .01) + OX, Math.floor(t.y - .01) + OY), h = (art ? ART_H[t.slot.kind] : G.height[i] || .2) * th, [px, py] = P(t.x, t.y), r = Math.max(4, tw * .32);
        g.globalAlpha = t.active ? 1 : .55; g.fillStyle = TOWERS[t.type].color; g.strokeStyle = t.fired > 0 ? '#ffffff' : '#11141a'; g.lineWidth = t.fired > 0 ? 3 : 1.5;
        g.beginPath(); g.ellipse(px, py - h - r * .5, r, r * .62, 0, 0, 7); g.fill(); g.stroke(); g.globalAlpha = 1;
        if (tw >= 18) { g.fillStyle = '#11141a'; g.font = 'bold ' + Math.round(r * .9) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(t.slot.id), px, py - h - r * .5); }
      }
    }
    drawBeams(g, sim, P, tw, th);
    for (const p of sim.pops) { const k = 1 - p.t / .35, [sx, sy] = P(p.x, p.y), R1 = 1.8 * 1.41 * (.35 + .65 * k); g.strokeStyle = '#FFD23F'; g.fillStyle = 'rgba(255,224,130,' + (.45 * (1 - k)).toFixed(2) + ')'; g.lineWidth = Math.max(2, tw * .1); g.beginPath(); g.ellipse(sx, sy, R1 * tw / 2, R1 * th / 2, 0, 0, 7); g.fill(); g.globalAlpha = 1 - k; g.stroke(); g.globalAlpha = 1; }
    if (sim.shock) { const k = 1 - sim.shock.t / .7, [sx, sy] = P(sim.shock.x, sim.shock.y), R8 = sim.L.enemyRoles.boss.shockR * 1.41 * k; g.strokeStyle = '#B040FF'; g.globalAlpha = 1 - k; g.lineWidth = Math.max(3, tw * .2); g.beginPath(); g.ellipse(sx, sy, R8 * tw / 2, R8 * th / 2, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
    { const ri = sim.raidInfo && sim.raidInfo(), list = ri && !sim.stats.result && !ri.spawning ? ri.next : null;   // 들어오는 중에는 안 그린다(무리를 가림)
      if (list) { const B = sim.L.bounds, OUT = { east: [B.w + 9, B.h / 2, -1, 0], west: [-9, B.h / 2, 1, 0], north: [B.w / 2, -9, 0, 1], south: [B.w / 2, B.h + 9, 0, -1] }, beat = .5 + .4 * Math.abs(Math.sin(sim.stats.time * 4));
        for (const f of list) { const o = OUT[f.side], n = f.count >= 80 ? 3 : f.count >= 50 ? 2 : 1; g.globalAlpha = beat; g.fillStyle = f.boss ? '#B040FF' : '#FFA000'; g.strokeStyle = '#1a1410'; g.lineWidth = Math.max(1, tw * .06);
          for (let k = 0; k < n; k++) { const bx = o[0] + o[2] * k * 1.6, by = o[1] + o[3] * k * 1.6, [ax, ay] = P(bx + o[2] * 1.4, by + o[3] * 1.4), [l1, l2] = P(bx - o[3] * 1.3, by - o[2] * 1.3), [r1, r2] = P(bx + o[3] * 1.3, by + o[2] * 1.3);
            g.beginPath(); g.moveTo(ax, ay); g.lineTo(l1, l2); g.lineTo(r1, r2); g.closePath(); g.fill(); g.stroke(); }
          g.globalAlpha = 1; } } }
    if (sim.depots.length && tw >= 11) {   // 건물 이름표(시험판용): 세운 건물은 이름, 아직 터인 곳은 흐리게
      g.font = 'bold ' + Math.max(10, Math.round(tw * .42)) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const b of sim.L.buildings) { if (b.id === 'well' && tw < 20) continue; if (art && b.art && meta.parts[b.art] && sim.lv >= b.unlockLv) continue; const built = sim.lv >= b.unlockLv, [px, py] = P((b.rect[0] + b.rect[2] + 1) / 2, (b.rect[1] + b.rect[3] + 1) / 2), y = py - (b.yard || !built ? sim.L.yardH : b.h) * th * 2 - (b.yard ? tw * .9 : 0);
        const text = built ? b.name : (b.lot || b.name) + ' (' + b.unlockLv + '단계)', w = g.measureText(text).width + 10, hh = Math.max(14, tw * .6);
        g.fillStyle = built ? 'rgba(18,16,14,.72)' : 'rgba(18,16,14,.4)'; g.fillRect(px - w / 2, y - hh / 2, w, hh); g.fillStyle = built ? '#f0e6d0' : '#b5ab98'; g.fillText(text, px, y); }
    }
    for (const s of sim.shots) {
      const i = idx(Math.floor(s.x0 - .01) + OX, Math.floor(s.y0 - .01) + OY), h = (art ? ART_H[s.kind] : G.height[i] || .2) * th, [ax, ay] = P(s.x0, s.y0), [bx, by] = P(s.x1, s.y1);
      g.globalAlpha = Math.max(0, s.life / .22); g.strokeStyle = s.color; g.lineWidth = Math.max(1.5, tw / 14); g.beginPath(); g.moveTo(ax, ay - h); g.lineTo(bx, by - th * .3); g.stroke();
      if (s.splash) { g.fillStyle = s.color; g.beginPath(); g.ellipse(bx, by, s.splash * tw / 2 * 1.41, s.splash * th / 2 * 1.41, 0, 0, 7); g.globalAlpha *= .35; g.fill(); }
      g.globalAlpha = 1;
    }
    if (sel) {   // 고른 자리: 사거리 원 + 흰 테
      const s = slotById(L, sel), t = sim.towers.find(x => x.slot.id === sel), [sx, sy, r] = slotPos(G, s, cam);
      if (t) { const [px, py] = P(t.x, t.y); g.strokeStyle = 'rgba(255,255,255,.85)'; g.fillStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 2; g.beginPath(); g.ellipse(px, py, t.range * tw / 2 * 1.414, t.range * th / 2 * 1.414, 0, 0, 7); g.fill(); g.stroke(); }
      g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.ellipse(sx, sy, r * 1.35, r * .62 * 1.35, 0, 0, 7); g.stroke();
    }
    for (const p of sim.portcullis) if (p.flash > 0) { const gt = L.gates.find(x => x.id === p.gate), [px, py] = P((gt.rect[0] + gt.rect[2] + 1) / 2, (gt.rect[1] + gt.rect[3] + 1) / 2); g.fillStyle = 'rgba(160,220,255,' + (p.flash / .6 * .7) + ')'; g.beginPath(); g.ellipse(px, py, tw * 2.2, th * 2.2, 0, 0, 7); g.fill(); }
  }

  window.CastleLab = { loadArt, solid, open, close, covering: () => !!ui, createSim, buildGrid, allSlots, T, OX, OY, GW, GH, TOWERS, MOB, draw, slotPos, ART, artPieces, depotTiers, rackLayout, GEAR_SETS, flow, get ui() { return ui; } };
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', e => { if (e.target?.closest?.('[data-castle-lab]')) open(); });
})();
