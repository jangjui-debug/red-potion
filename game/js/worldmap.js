// 세계지도 초안의 고정 씨앗과 1600×1000 좌표계를 사용한다.
window.WORLD_MAP = (() => {
  'use strict';
  const W = 1600, H = 1000, scale = 5, width = W / scale, height = H / scale;
  const REGIONS = Object.values(DATA.WORLD_REGIONS);
  // 땅 덩어리: [cx, cy, rx, ry]
  const BLOBS = [
    [800, 480, 330, 225], [760, 250, 300, 150], [1080, 430, 230, 175], [520, 500, 225, 180],
    [800, 655, 250, 100], [420, 300, 175, 115], [1010, 640, 150, 95], [760, 95, 420, 60],
    [1010, 905, 285, 72], [1430, 520, 46, 38], [1475, 610, 40, 34], [1400, 668, 34, 28], [1505, 450, 28, 24],
    [175, 560, 92, 70], [140, 425, 36, 30], [330, 770, 100, 50],
    [1255, 695, 135, 85],   // v2.35d 백염 소금벌
    [565, 845, 135, 70],   // v2.35f 별빛 거석원
    [1240, 245, 145, 95],   // v2.35g 구름마루 바람단구
    [190, 165, 125, 105], [325, 250, 75, 55], [385, 115, 95, 42], [160, 380, 44, 34],   // v2.41a 심연 반도 본토 · 철벽령 지협 · 해골 해협 유빙 · 검은 파도 암초
  ];
  // --- 씨앗 고정 잡음 ---
  function hash(x, y) { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
  function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi; const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  function fbm(x, y, o = 5) { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); a *= .5; f *= 2; } return s; }
  function landAt(x, y) { let m = -9; for (const [cx, cy, rx, ry] of BLOBS) { const dx = (x - cx) / rx, dy = (y - cy) / ry; m = Math.max(m, 1 - Math.sqrt(dx * dx + dy * dy)); }
    return m + (fbm(x / 95 + 7, y / 95 + 3) - .5) * .75; }
  const seeds = REGIONS.map(r => [r.at, ...(r.more || [])]);
  function regionAt(x, y) { const wx = x + (fbm(x / 70 + 40, y / 70) - .5) * 110, wy = y + (fbm(x / 70, y / 70 + 90) - .5) * 110; let b = 0, bd = 1e9;
    for (let i = 0; i < REGIONS.length; i++) for (const p of seeds[i]) { const d = (wx - p[0]) ** 2 + (wy - p[1]) ** 2; if (d < bd) bd = d, b = i; } return b; }

  const reg = new Int8Array(width * height).fill(-1), landv = new Float32Array(reg.length);
  const colors = new Uint8ClampedArray(reg.length * 3);
  const indexAt = (x, y) => Math.floor(y / scale) * width + Math.floor(x / scale);
  let row = 0;
  function prepareRow(y) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x, wx = (x + .5) * scale, wy = (y + .5) * scale;
      const land = landv[i] = landAt(wx, wy);
      if (land > 0) {
        const r = reg[i] = regionAt(wx, wy);
        const shade = .84 + fbm(wx / 26 + 100, wy / 26 + 50, 4) * .34;
        for (let k = 0; k < 3; k++) {
          const v = REGIONS[r].col[k] * shade;
          colors[i*3+k] = land < .035 ? (v + [238,224,180][k]) / 2 : v;
        }
      } else {
        const d = Math.min(1, -land / .45), n = fbm(wx / 60, wy / 60, 3) * 14;
        colors.set([70 - d*42+n, 142 - d*62+n, 176 - d*58+n], i*3);
      }
    }
  }
  // 첫 화면에서도 긴 프레임이 생기지 않게 잡음 계산을 짧은 작업으로 나눈다.
  let work;
  function prepare() {
    if (!work) work = new Promise(resolve => {
      function slice() {
        const start = Date.now();
        while (row < height && Date.now() - start < 4) prepareRow(row++);
        if (row === height) resolve();
        else setTimeout(slice, 0);
      }
      setTimeout(slice, 0);
    });
    return work;
  }

  const terrain = document.createElement('canvas');
  terrain.width = width; terrain.height = height;
  function paintTerrain(open) {
    const g = terrain.getContext('2d'), img = g.createImageData(width, height);
    const active = REGIONS.map(r => open[r.id]), paper = [216,204,174];
    for (let i = 0; i < reg.length; i++) {
      const r = reg[i], x = i % width, y = Math.floor(i / width);
      const neighbors = r >= 0 && x && x < width-1 && y && y < height-1
        ? [reg[i-1], reg[i+1], reg[i-width], reg[i+width]] : [];
      const coast = neighbors.includes(-1), border = neighbors.some(n => n !== r);
      const gold = border && (active[r] || neighbors.some(n => active[n]));
      const alpha = r < 0 || active[r] ? 1 : REGIONS[r].siege || REGIONS[r].id === 'demon_castle' || REGIONS[r].id === 'siege_camp' ? .86 : .42;   // v2.41a 마왕의 땅은 잠겨 있어도 어둡게 보인다
      for (let k = 0; k < 3; k++) {
        let v = colors[i*3+k] * alpha + paper[k] * (1-alpha);
        if (coast) v *= .44;
        else if (gold) v = [246,208,92][k];
        else if (border && (x+y)%4 < 2) v *= .68;
        img.data[i*4+k] = v;
      }
      img.data[i*4+3] = 255;
    }
    g.putImageData(img, 0, 0);
  }
  function paintDetails(g, open, storm = { state: 0 }) {
    // 위도·경도 선
    g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1;
    for (let x = 100; x < W; x += 200) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 100; y < H; y += 200) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }

    // --- 지형 그림 ---
    let seed = 11; const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0, seed / 4294967296);
    const G = {
    // v2.41a 마왕성 첨탑(다른 아이콘의 두 배, 칠흑 + 청록 테두리)과 공성 야영지 천막. 빨강 없음.
    spire(x, y) { g.fillStyle = '#12111c'; g.strokeStyle = '#48e5e0'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - 15, y + 8); g.lineTo(x - 15, y - 4); g.lineTo(x - 10, y - 14); g.lineTo(x - 5, y - 4); g.lineTo(x, y - 24); g.lineTo(x + 5, y - 4); g.lineTo(x + 10, y - 14); g.lineTo(x + 15, y - 4); g.lineTo(x + 15, y + 8); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#8c52ff'; g.fillRect(x - 1, y - 8, 2, 5); },
    tent(x, y) { g.fillStyle = '#d9d2c0'; g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + 7, y + 4); g.lineTo(x - 7, y + 4); g.fill(); g.fillStyle = '#3a4660'; g.fillRect(x - 1, y - 1, 2, 5); },
      pine(x, y) { g.fillStyle = '#2f5a44'; g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 5, y + 3); g.lineTo(x - 5, y + 3); g.fill(); g.fillStyle = '#4a3a2a'; g.fillRect(x - 1, y + 3, 2, 3); },
      palm(x, y) { g.fillStyle = '#1f7a45'; g.beginPath(); g.arc(x, y - 3, 5, 0, 7); g.arc(x + 5, y, 4, 0, 7); g.arc(x - 5, y, 4, 0, 7); g.fill(); },
      grass(x, y) { g.strokeStyle = '#7d8a3c'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x - 2, y - 5); g.moveTo(x, y); g.lineTo(x, y - 6); g.moveTo(x + 4, y); g.lineTo(x + 2, y - 5); g.stroke(); },
      dune(x, y) { g.strokeStyle = '#b98f4a'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y + 6, 10, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); },
      mesa(x, y) { g.fillStyle = '#6f5d4d'; g.beginPath(); g.moveTo(x - 9, y + 4); g.lineTo(x - 6, y - 5); g.lineTo(x + 6, y - 5); g.lineTo(x + 9, y + 4); g.fill(); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x - 6, y - 5, 12, 2); },
      rock(x, y) { g.fillStyle = '#5d4d3f'; g.beginPath(); g.moveTo(x - 6, y + 3); g.lineTo(x - 2, y - 5); g.lineTo(x + 3, y - 2); g.lineTo(x + 6, y + 3); g.fill(); },
      reed(x, y) { g.fillStyle = 'rgba(60,110,130,.75)'; g.beginPath(); g.ellipse(x, y, 8, 3, 0, 0, 7); g.fill(); g.strokeStyle = '#3d5f45'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x - 3, y - 6); g.moveTo(x + 2, y); g.lineTo(x + 2, y - 7); g.stroke(); },
      ice(x, y) { g.fillStyle = '#b9d3e6'; g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x + 6, y + 3); g.lineTo(x - 6, y + 3); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x + 2.5, y - 3); g.lineTo(x - 2.5, y - 3); g.fill(); },
      volcano(x, y) { g.fillStyle = '#3d2c2c'; g.beginPath(); g.moveTo(x - 10, y + 4); g.lineTo(x - 3, y - 7); g.lineTo(x + 3, y - 7); g.lineTo(x + 10, y + 4); g.fill(); g.fillStyle = '#c09aff'; g.fillRect(x - 3, y - 8, 6, 3); },
      mount(x, y, s = 1) { g.fillStyle = '#6b6258'; g.beginPath(); g.moveTo(x, y - 13 * s); g.lineTo(x + 11 * s, y + 5 * s); g.lineTo(x - 11 * s, y + 5 * s); g.fill();
        g.fillStyle = '#f4f4f0'; g.beginPath(); g.moveTo(x, y - 13 * s); g.lineTo(x + 4 * s, y - 6 * s); g.lineTo(x, y - 4 * s); g.lineTo(x - 4 * s, y - 6 * s); g.fill();
        g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.moveTo(x, y - 13 * s); g.lineTo(x + 11 * s, y + 5 * s); g.lineTo(x + 2 * s, y + 5 * s); g.fill(); },
    };
    const at = (x, y) => reg[indexAt(x, y)];
    // 지역별 무늬
    for (let n = 0; n < 5200; n++) {
      const x = rnd() * W, y = rnd() * H, ri = at(x, y); if (ri < 0) continue;
      const r = REGIONS[ri]; if (r.glyph === 'none' || landv[indexAt(x, y)] < .06) continue;
      if (hash(Math.floor(x / 26), Math.floor(y / 22)) > .55) continue;
      if (Math.hypot(x - r.at[0], y - r.at[1] - 4) < 70 && Math.abs(y - r.at[1] - 4) < 30) continue; // 이름 자리 비우기
      g.globalAlpha = open[r.id] ? 1 : .5; G[r.glyph](x, y);
    }
    // 산맥: [x1,y1,x2,y2,개수]
    const RANGES = [[610, 372, 950, 380, 17, '서리송곳 산맥'], [930, 392, 985, 560, 9, ''], [640, 560, 900, 590, 11, '바람 고개'], [600, 380, 640, 560, 8, ''], [880, 200, 1150, 215, 11, '']];
    for (const [x1, y1, x2, y2, n] of RANGES) for (let k = 0; k < n; k++) {
      const t = k / (n - 1), x = x1 + (x2 - x1) * t + (rnd() - .5) * 14, y = y1 + (y2 - y1) * t + (rnd() - .5) * 14; const ri = at(x, y); if (ri < 0) continue;
      g.globalAlpha = (open[REGIONS[ri].id] || Math.hypot(x - 800, y - 480) < 215) ? .95 : .5; G.mount(x, y, .9 + rnd() * .5);
    }
    g.globalAlpha = 1;
    // 강
    function river(pts, w) { g.strokeStyle = 'rgba(64,132,170,.85)'; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(...pts[0]);
      for (let i = 1; i < pts.length; i++) g.lineTo(...pts[i]); g.stroke(); }
    river([[790, 392], [800, 430], [822, 470], [850, 510], [905, 545], [960, 590], [1010, 640], [1060, 690], [1100, 730]], 3);
    g.globalAlpha = .55; river([[1060, 330], [1100, 400], [1160, 470], [1230, 520], [1300, 530]], 2.5); river([[470, 330], [500, 400], [470, 470], [420, 540], [330, 560]], 2.5); g.globalAlpha = 1;

    // v2.41n 마왕성 1단계 작업 2: 북서 땅을 덮는 먹구름(26부 3번). state 0 = 폭풍 장막(전부 덮음), 1 = 진격로 개방(열린 곳은 걷히고 잠긴 곳만 옅은 안개), 2 = 완전 개방(구름 없음)
    const NW = ['demon_castle', 'siege_camp', 'iron_ridge', 'skull_strait', 'black_tide'];
    const hidden = id => storm.state === 0 && id !== 'demon_castle' && NW.includes(id) && !open[id];   // 장막 밑 이름표는 생략(글자 뭉침 방지)
    if (storm.state < 2) {
      let cs = 41; const crnd = () => (cs = (Math.imul(cs, 1103515245) + 12345) >>> 0, cs / 4294967296);   // 고정 씨앗: 열 때마다 같은 모양
      for (const id of NW) {
        const r = DATA.WORLD_REGIONS[id]; if (!r) continue;
        const big = id === 'demon_castle', n = big ? 7 : 4, spread = big ? 95 : 55;
        const puffs = []; for (let k = 0; k < n; k++) puffs.push([r.at[0] + (crnd() - .5) * spread * 2, r.at[1] + (crnd() - .5) * spread * 1.3, (big ? 60 : 42) + crnd() * 30, (big ? 30 : 22) + crnd() * 14]);
        if (open[id] && !big) continue;   // 열린 전초·야영지 위는 걷힌다
        const thin = storm.state === 1;
        for (const [layer, col] of thin ? [[1, 'rgba(42,34,68,.44)']] : [[1.15, 'rgba(24,20,42,.78)'], [.8, 'rgba(53,42,79,.65)']]) {
          g.fillStyle = col;
          for (const [x, y, rx, ry] of puffs) { g.beginPath(); g.ellipse(x, y, rx * layer, ry * layer, 0, 0, 7); g.fill(); }
        }
      }
    }

    // --- 글자 ---
    g.textAlign = 'center'; g.textBaseline = 'middle';
    function label(t, x, y, size, col, bold = true, stroke = 'rgba(20,16,10,.85)') { g.font = ART.canvasFont(size, 1, bold); g.lineWidth = Math.max(3, size / 5); g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); }
    for (const r of REGIONS) {
      const [x, y] = r.at;
      if (r.id === 'basin' || hidden(r.id)) continue;
      g.globalAlpha = open[r.id] ? 1 : .76;
      label(open[r.id] ? r.name : '🔒 ' + (r.hiddenName || r.name), x, y - 4, 22, '#fff7df');
    }
    g.globalAlpha = 1;
    // v2.41a 마왕성 첨탑(이름 위에 크게 한 번)과 공성 야영지 천막
    { const dc = DATA.WORLD_REGIONS.demon_castle, sc = DATA.WORLD_REGIONS.siege_camp; if (dc) { g.save(); g.translate(dc.at[0], dc.at[1] - 34); g.scale(1.7, 1.7); G.spire(0, 0); g.restore();
        if (storm.state < 2) { const tx = dc.at[0], ty = dc.at[1] - 34 - 24 * 1.7; g.strokeStyle = '#48e5e0'; g.lineWidth = 1.6; g.lineJoin = 'miter';   // v2.41n 구름 위 첨탑 끝에서 좌우로 꺾여 뻗는 청록 번개 두 갈래
          for (const s of [-1, 1]) { g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + s * 9, ty + 6); g.lineTo(tx + s * 5, ty + 11); g.lineTo(tx + s * 17, ty + 19); g.lineTo(tx + s * 13, ty + 24); g.stroke(); } }
        // v2.44e 31부 8-1 ⑤: 첨탑 둘레 네 날개 불꽃(보라·청록). 그 회차에 깬 날개는 꺼져 회색 연기
        if (storm.wings) for (const [k, dx, dy] of [['north', -40, -72], ['east', 40, -72], ['south', 40, -26], ['west', -40, -26]]) { const x = dc.at[0] + dx, y = dc.at[1] + dy, lit = !storm.wings[k];
          g.fillStyle = '#1c1a26'; g.fillRect(x - 5, y, 10, 3); g.fillStyle = '#4a4458'; g.fillRect(x - 4, y, 8, 1);   // 화로 받침
          if (lit) { g.fillStyle = '#5b2fc0'; g.fillRect(x - 4, y - 7, 8, 7); g.fillStyle = '#8c52ff'; g.fillRect(x - 3, y - 11, 6, 9); g.fillRect(x - 1, y - 14, 2, 3); g.fillStyle = '#48e5e0'; g.fillRect(x - 1, y - 7, 2, 5); } else { g.fillStyle = 'rgba(150,150,160,.8)'; g.fillRect(x - 2, y - 5, 3, 3); g.fillRect(x, y - 10, 3, 3); g.fillRect(x - 1, y - 15, 2, 2); } }
        // v2.46c 33부 1-3 ②: 외성이 뚫린 주에 내성을 아직 안 깼으면 중앙 성채에 청록 봉인륜 고리(깨면 꺼짐)
        if (storm.inner === 1) { const x = dc.at[0], y = dc.at[1] - 40; g.strokeStyle = '#48e5e0'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 13, 6, 0, 0, Math.PI * 2); g.stroke(); g.strokeStyle = '#8c52ff'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y, 8, 3.5, 0, 0, Math.PI * 2); g.stroke(); }
        if (storm.retal) { const hb = DATA.WORLD_REGIONS.basin?.at || [800, 480]; g.save(); g.translate(hb[0] - 800, hb[1] - 480); g.lineWidth = 3; g.strokeStyle = '#8c52ff'; g.beginPath(); g.ellipse(800, 480, 64, 30, 0, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1.5; g.strokeStyle = '#48e5e0'; g.beginPath(); g.ellipse(800, 480, 72, 35, 0, 0, Math.PI * 2); g.stroke(); g.restore(); }   // v2.48f 36부 2-3
        if (storm.fallen) { const x = dc.at[0] + 30, y = dc.at[1] - 36; g.fillStyle = '#1c1a26'; g.fillRect(x - 8, y + 2, 17, 3); g.fillStyle = '#d8b54a'; g.fillRect(x - 7, y - 2, 6, 4); g.fillRect(x + 1, y - 1, 7, 3); g.fillRect(x - 7, y - 5, 2, 3); g.fillRect(x - 3, y - 6, 2, 4); g.fillRect(x + 4, y - 4, 2, 3); g.fillStyle = '#f4e2a0'; g.fillRect(x - 6, y - 2, 2, 1); } } if (sc) G.tent(sc.at[0], sc.at[1] - 22); }
    // 지금 만든 곳
    { const [x, y] = REGIONS[0].at;
      g.fillStyle = '#7a5a48'; g.fillRect(x - 13, y - 9, 26, 18); g.fillStyle = '#c9b9a0'; g.fillRect(x - 10, y - 6, 20, 12);
      g.fillStyle = '#39b7ac'; g.fillRect(x - 15, y - 14, 7, 8); g.fillRect(x + 8, y - 14, 7, 8); g.fillRect(x - 3, y - 17, 6, 9);
      label(REGIONS[0].name, x, y - 80, 22, '#fff3c4'); label('Lv 1~12', x, y - 57, 11, '#ffe08a', true);
      label('표석 '+Object.keys(DATA.FIELD1.stones).length+' · 거점 '+DATA.WORLD_REGIONS.basin.wideHorde.sectors.reduce((n,s)=>n+s.strongholds.length,0),x,y+36,10,'#c7eee1');
      label('붉은샘 성', x, y + 20, 11, '#fff', true);
      label('동 · 고블린 구릉', x + 82, y - 6, 11, '#ffe9b8', true); label('서 · 오크 변경', x - 86, y - 6, 11, '#ffe9b8', true);
      label('북 · 잿빛 묘지', x, y - 30, 11, '#ffe9b8', true); label('남 · 늑대 숲과 들짐승 벌판', x, y + 58, 11, '#ffe9b8', true); }
    label('서리송곳 산맥', 700, 352, 11, '#e8e2d6', false); label('바람 고개', 770, 610, 11, '#e8e2d6', false); label('큰강', 985, 598, 11, '#cfe6f2', false);
    const sea = (t, x, y, s = 18) => { g.font = ART.canvasFont(s, 1, false); g.fillStyle = 'rgba(214,236,246,.55)'; g.fillText(t, x, y); };
    sea('북 쪽  얼 음 바 다', 1250, 70); sea('동 쪽  큰 바 다', 1380, 320); sea('서 쪽  노 을 바 다', 82, 492, 15); sea('안 쪽  바 다', 760, 815, 18); sea('남 쪽  더 운 바 다', 600, 960); sea('해 적  물 길', 1300, 760, 11);

    { const x = 1500, y = 880; g.strokeStyle = '#e8d9b0'; g.fillStyle = '#e8d9b0'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 38, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(x, y - 50); g.lineTo(x + 8, y); g.lineTo(x, y + 50); g.lineTo(x - 8, y); g.fill(); g.beginPath(); g.moveTo(x - 50, y); g.lineTo(x, y - 8); g.lineTo(x + 50, y); g.lineTo(x, y + 8); g.fill();
      g.fillStyle = '#39b7ac'; g.beginPath(); g.moveTo(x, y - 50); g.lineTo(x + 8, y); g.lineTo(x - 8, y); g.fill(); label('북', x, y - 64, 11, '#fff'); }
  }

  let lastCanvas, lastSignature;
  // 먼저 그린 예비 글씨는 다음 지도 갱신 때 갈무리로 다시 그린다.
  document.fonts?.addEventListener('loadingdone', () => { lastSignature = null; });
  function draw(canvas, progress) {
    // 동기 호출도 지원한다. 게임 화면은 prepare()가 끝난 뒤 호출한다.
    while (row < height) prepareRow(row++);
    const open = Object.fromEntries(REGIONS.map(r => [r.id, !!progress[r.id]?.open]));
    // v2.41n 먹구름 상태: 폭풍군주(구름마루 보스) 첫 처치나 공성로 개방으로 걷힌다
    const routes = ['iron_ridge', 'skull_strait', 'black_tide'].filter(id => open[id]).length, wind = !!progress.skyridge?.bossFirst;
    const ds = window.GAME?.S?.p?.demonSiege, wings = (ds?.outer?.gateBroken || ds?.outer?.firstEver) && ds.wings ? { ...ds.wings } : null;   // v2.44e 외성을 한 번이라도 깼으면 네 날개 불꽃
    const inner = ds?.outer?.gateBroken ? (ds.inner?.cleared ? 2 : 1) : 0;   // v2.46c 내성 봉인륜 불빛
    const fallen = !!ds?.throne?.firstEver;   // v2.47d 35부 결정 ③: 마왕 첫 토벌 → 첨탑 불이 꺼지고 부러진 왕관
    const storm = { state: routes >= 3 || progress.demon_castle?.bossFirst || fallen ? 2 : wind || routes ? 1 : 0, wings: fallen ? null : wings, inner: fallen ? 0 : inner, fallen, retal: !!ds?.retaliation?.armed };   // v2.48f 보복 대기면 본성 둘레 보라 경보 고리
    const signature = REGIONS.map(r => Number(open[r.id])).join('') + ':' + storm.state + ':' + (wings ? ['north', 'east', 'south', 'west'].map(k => Number(!!wings[k])).join('') : '-') + ':' + inner + ':' + Number(fallen) + ':' + Number(storm.retal);
    if (lastCanvas === canvas && lastSignature === signature) return false;
    paintTerrain(open);
    const g = canvas.getContext('2d');
    g.save();
    g.scale(canvas.width / W, canvas.height / H);
    g.drawImage(terrain, 0, 0, W, H);
    paintDetails(g, open, storm);
    g.restore();
    lastCanvas = canvas; lastSignature = signature;
    return true;
  }
  function pick(x, y) {
    if (x < 0 || x >= W || y < 0 || y >= H || row !== height) return null;
    // 섬의 이름은 바다 위에 걸쳐 있을 수 있다.
    const label = REGIONS.find(r => Math.abs(x-r.at[0]) < 65 && Math.abs(y-r.at[1]+4) < 15);
    return label?.id || REGIONS[reg[indexAt(x,y)]]?.id || null;
  }
  return { prepare, draw, pick, stormState: p => { const o = id => !!p?.[id]?.open, n = ['iron_ridge', 'skull_strait', 'black_tide'].filter(o).length; return n >= 3 || p?.demon_castle?.bossFirst ? 2 : p?.skyridge?.bossFirst || n ? 1 : 0; } };
})();
