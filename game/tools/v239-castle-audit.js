// game/에서 jsc tools/v239-castle-audit.js -- .   (점검용: 통과/실패가 아니라 목록을 찍는다)
// 새 성(시험, rp_new_castle): 본편 지도에 새 성이 놓였을 때 걷는 길·막힌 칸·건물 앞 자리·옛 습격 쉬기를 검사한다.
const root = arguments[0] || '.', originalLoad = load;
globalThis.withNewCastle = true;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  (0, eval)(readFile(path).replace('  window.GAME = {', '  window.T = { findPath, walkable, NC, migrateTownPosition, inTown, tickInvasions };window.GAME = {'));
};
load(root + '/tools/headless-engine.js');
let fails = 0;
function check(ok, msg) { if (!ok) { fails++; print('FAIL ' + msg); } }
Math.random = rng(239);
GAME.newGame('knight', 'male');
GAME.unlockStage(2, true);
const p = GAME.S.p, F = DATA.FIELD1, NC = T.NC, L = NC.L, B = L.bounds, at = (x, y) => [NC.BX + x + .5, NC.BY + y + .5];

const C = window.CastleLab, G = NC.G, GW = C.GW, GH = C.GH, OX = C.OX, OY = C.OY, S = GAME.S;
const X0 = NC.GX0 - 4, Y0 = NC.GY0 - 4, W = GW + 8, H = GH + 8;
const wk = (i, j) => T.walkable(X0 + i + .5, Y0 + j + .5);
const cc = (i, j) => (X0 + i - NC.BX) + ',' + (Y0 + j - NC.BY);   // 성 좌표
// A. 시작 자리에서 닿는 칸
const seen = new Int32Array(W * H).fill(0);
function flood(si, sj, id) { const q = [[si, sj]]; seen[sj * W + si] = id; let n = 0; const cells = []; while (q.length) { const [i, j] = q.pop(); n++; cells.push([i, j]); for (const [di, dj] of [[1,0],[-1,0],[0,1],[0,-1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= W || b >= H || seen[b * W + a] || !wk(a, b)) continue; seen[b * W + a] = id; q.push([a, b]); } } return cells; }
const si = Math.floor(F.spawn[0]) - X0, sj = Math.floor(F.spawn[1]) - Y0;
const main = flood(si, sj, 1);
let id = 1; const pockets = [];
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (!seen[j * W + i] && wk(i, j)) { const cells = flood(i, j, ++id); pockets.push(cells); }
print('A 닿는 칸 ' + main.length + ' · 갇힌 구역 ' + pockets.length + '곳');
for (const p of pockets) print('  갇힌 구역 ' + p.length + '칸: ' + p.slice(0, 8).map(([i, j]) => cc(i, j)).join(' ') + ' 바닥=' + [...new Set(p.map(([i, j]) => { const gx = X0 + i - NC.GX0, gy = Y0 + j - NC.GY0; return gx >= 0 && gy >= 0 && gx < GW && gy < GH ? G.tile[gy * GW + gx] : 'out'; }))].join('/'));
// B. 자리·사람
const spots = GAME.townSpots(), npcs = NC.npcItems();
const cellOf = o => Math.floor(o.x) + ',' + Math.floor(o.y);
const byCell = {};
for (const s of spots) (byCell[cellOf(s)] ||= []).push('자리:' + s.id);
for (const n of npcs) (byCell[cellOf(n)] ||= []).push('사람:' + n.spot.id);
for (const [c, v] of Object.entries(byCell)) if (v.length > 1 && !(v.length === 2 && v[0].slice(3) === v[1].slice(3))) print('B 같은 칸에 겹침 ' + c + ': ' + v.join(' '));
for (const n of npcs) { const ok = T.walkable(n.x, n.y), r = seen[(Math.floor(n.y) - Y0) * W + Math.floor(n.x) - X0]; if (!ok || r !== 1) print('B 사람 ' + n.spot.id + ' 자리 문제 걷기=' + ok + ' 구역=' + r); }
for (const s of spots) { const r = seen[(Math.floor(s.y) - Y0) * W + Math.floor(s.x) - X0]; if (r !== 1) print('B 자리 ' + s.id + ' 닿지 않음'); }
print('B 자리 ' + spots.map(s => s.id + '@' + (s.x - NC.BX).toFixed(0) + ',' + (s.y - NC.BY).toFixed(0)).join(' '));
print('B 사람 ' + npcs.map(n => n.spot.id + '@' + (n.x - NC.BX).toFixed(0) + ',' + (n.y - NC.BY).toFixed(0)).join(' '));
// D. 건물 그림 칸과 막힘
for (const b of L.buildings) {
  const out = [b.id + '(' + (b.name || '') + ')'];
  for (const key of ['rect', 'artRect']) { const r = b[key]; if (!r) continue; let open = 0, tot = 0; const ex = []; for (let y = r[1]; y <= r[3]; y++) for (let x = r[0]; x <= r[2]; x++) { tot++; if (T.walkable(NC.BX + x + .5, NC.BY + y + .5)) { open++; if (ex.length < 5) ex.push(x + ',' + y); } } out.push(key + ' ' + r.join(',') + ' 걷는 칸 ' + open + '/' + tot + (open ? ' [' + ex.join(' ') + ']' : '')); }
  if (b.door) { const [x, y] = b.door; const w = T.walkable(NC.BX + x + .5, NC.BY + y + .5); let nb = 0; for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) if (T.walkable(NC.BX + x + dx + .5, NC.BY + y + dy + .5)) nb++; out.push('문 ' + x + ',' + y + ' 걷기=' + w + ' 이웃=' + nb); }
  print('D ' + out.join(' · '));
}
// E. 폭 1칸 통로(성 본체 안)
const narrow = [];
for (let y = 0; y < B.h; y++) for (let x = 0; x < B.w; x++) { const w = (a, b) => T.walkable(NC.BX + a + .5, NC.BY + b + .5); if (!w(x, y)) continue; const h1 = !w(x - 1, y) && !w(x + 1, y) && (w(x, y - 1) || w(x, y + 1)), v1 = !w(x, y - 1) && !w(x, y + 1) && (w(x - 1, y) || w(x + 1, y)); if (h1 || v1) narrow.push(x + ',' + y); }
print('E 폭 1칸 통로 칸 ' + narrow.length + ': ' + narrow.join(' '));
// F. 성문 사이 길
const out4 = { east: [B.w + OX + 2, 17], west: [-OX - 3, 17], north: [22, -OY - 3], south: [22, B.h + OY + 2] };
for (const [a, pa] of Object.entries(out4)) for (const [b, pb] of Object.entries(out4)) if (a < b) { const st = T.findPath(...at(...pa), ...at(...pb)); const end = st && st[st.length - 1]; print('F ' + a + '→' + b + ' 걸음 ' + (st ? st.length : 'null') + ' 도착=' + !!(end && Math.hypot(end[0] - at(...pb)[0], end[1] - at(...pb)[1]) < 1.5)); }
// G. 밀어내기
let badPush = 0; for (let k = 0; k < 400; k++) { const x = NC.GX0 + Math.random() * GW, y = NC.GY0 + Math.random() * GH; const [px, py] = NC.pushOut(x, y); if (!T.walkable(px, py) || NC.inGrid(px, py)) badPush++; }
print('G 밀어낸 자리가 못 걷는 곳 ' + badPush + '/400');
// J. 성 외곽 안에 묻힌 것들
function scan(obj, name, depth) {
  if (!obj || depth > 3) return;
  for (const [k, v] of Object.entries(obj)) {
    if (Array.isArray(v) && v.length && typeof v[0] === 'object' && v[0] && 'x' in v[0] && 'y' in v[0]) { const ins = v.filter(o => o && typeof o.x === 'number' && NC.inGrid(o.x, o.y) && !o.dead); if (ins.length) print('J ' + name + '.' + k + ' 성 외곽 안 ' + ins.length + '/' + v.length + ': ' + ins.slice(0, 6).map(o => (o.kind || o.type || o.id || o.name || '?') + '@' + (o.x - NC.BX).toFixed(0) + ',' + (o.y - NC.BY).toFixed(0)).join(' ')); }
    else if (v && typeof v === 'object' && !Array.isArray(v) && depth < 2 && !(v instanceof Map) && k !== 'p' && k !== 'world') scan(v, name + '.' + k, depth + 1);
  }
}
scan(S, 'S', 0); scan(S.world, 'S.world', 0);
function scanData(obj, name, depth) {
  if (!obj || depth > 4 || typeof obj !== 'object') return;
  if (Array.isArray(obj) && obj.length === 2 && typeof obj[0] === 'number' && typeof obj[1] === 'number') { if (obj[0] > 100 && NC.inGrid(obj[0], obj[1]) && !(obj[0] >= NC.BX && obj[0] < NC.BX + B.w && obj[1] >= NC.BY && obj[1] < NC.BY + B.h && T.walkable(obj[0], obj[1]))) print('J 자료 ' + name + ' = ' + obj.map(v => +v.toFixed(1)).join(',') + ' (성 ' + (obj[0] - NC.BX).toFixed(0) + ',' + (obj[1] - NC.BY).toFixed(0) + ') 걷기=' + T.walkable(obj[0], obj[1])); return; }
  for (const [k, v] of Object.entries(obj)) scanData(v, name + '.' + k, depth + 1);
}
for (const k of ['FIELD1', 'FIELD', 'FIELDLINK', 'FIELD_RAID', 'FORTIFY', 'TOWNMAP', 'HOMELANDS', 'NEWLANDS']) if (DATA[k]) scanData(DATA[k], k, 0);

// 긴 길(longRoute)로 다시: 성문 맞은편끼리
for (const [a, b] of [['east', 'west'], ['north', 'south']]) { const st = T.findPath(...at(...out4[a]), ...at(...out4[b]), true); const end = st && st[st.length - 1]; print('F2 ' + a + '→' + b + ' 긴 길 걸음 ' + (st ? st.length : 'null') + ' 도착=' + !!(end && Math.hypot(end[0] - at(...out4[b])[0], end[1] - at(...out4[b])[1]) < 1.5)); }
if (globalThis.arguments && arguments[1] === 'mask') { print('MASK ' + X0 + ' ' + Y0 + ' ' + W + ' ' + H + ' ' + NC.BX + ' ' + NC.BY); for (let j = 0; j < H; j++) { let s = ''; for (let i = 0; i < W; i++) s += wk(i, j) ? '1' : '0'; print('M' + s); } }
