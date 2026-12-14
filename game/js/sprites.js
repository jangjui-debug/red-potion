// 도트 스프라이트 v0.5 — 고퀄 48×64+ 캐릭터 전면 리뉴얼 + 큼지막한 양손 내려치기
window.ART = (() => {
  'use strict';
  const P = {
    ink:     '#1a1423',
    inkWarm: '#2c1d1c',
    shadow:  'rgba(18, 16, 28, 0.38)',

    skinHi:    '#ffe8d0',
    skin:      '#f0be96',
    skinSh:    '#c88a66',
    skinDk:    '#8f5843',
    skinBlush: '#e69784',

    steelHi: '#f4f9ff',
    steelLt: '#c5d6e8',
    steel:   '#8b9eb5',
    steelSh: '#576882',
    steelDk: '#313b50',

    redHi:   '#ff9ea2',
    redLt:   '#ee4b55',
    red:     '#bd2436',
    redSh:   '#821629',
    redDk:   '#4a0c1b',

    goldHi:  '#fff5b5',
    goldLt:  '#f4c74e',
    gold:    '#c98d28',
    goldSh:  '#87561c',
    goldDk:  '#543210',

    woodHi:  '#e4ae74',
    woodLt:  '#c68c56',
    wood:    '#a66b3c',
    woodSh:  '#704224',
    woodDk:  '#442618',

    leafHi:  '#c6f582',
    leafLt:  '#7ec956',
    leaf:    '#4a9444',
    leafSh:  '#2c6638',
    leafDk:  '#1b3d2a',

    hairHi:  '#fffce3',
    hair:    '#edd99e',
    hairSh:  '#bda268',
    hairDk:  '#7e6642',
    hairDeep:'#52402b',

    boneHi:  '#fcf9f0',
    bone:    '#e2d8c0',
    boneSh:  '#afa28a',
    boneDk:  '#746a5c',
    boneDeep:'#47403a',

    mageHi:  '#d4b6ff',
    mageLt:  '#946ede',
    mage:    '#5c429c',
    mageSh:  '#3a2870',
    mageDk:  '#231848',
    mageDeep:'#160e30',

    soulHi:  '#ecffff',
    soulLt:  '#7ef0f8',
    soul:    '#38abd9',
    soulSh:  '#21699e',
    soulDk:  '#143a66',

    stoneHi: '#c8d0d8',
    stone:   '#8d96a1',
    stoneSh: '#5e6673',
    stoneDk: '#3b414d',

    slimeSpec:'#f4ffd2',
    slimeHi: '#dcff9e',
    slimeLt: '#88e862',
    slime:   '#46b84c',
    slimeSh: '#267a42',
    slimeDk: '#164d2e',

    gobHi:   '#bad66d',
    gob:     '#7d9e46',
    gobSh:   '#4f6b32',
    gobDk:   '#324722',

    furCream:'#edd6b2',
    furHi:   '#d4b48c',
    fur:     '#9c7856',
    furSh:   '#6b4e3a',
    furDk:   '#402e25',
    furBlk:  '#261b18',

    sfurHi:  '#d4e5fa',
    sfur:    '#8ba8d4',
    sfurSh:  '#556b9c',
    sfurDk:  '#333f6b',

    oraHi:   '#ffde8a',
    oraLt:   '#ff9e36',
    ora:     '#e06b1b',
    oraSh:   '#9e3d14',

    bluHi:   '#a8dcff',
    bluLt:   '#4ea8f5',
    blu:     '#2668cc',
    bluSh:   '#183d8a',

    grassA:  '#669c49',
    grassB:  '#588c42',
    grassC:  '#4b7a3b',
    grassHi: '#7cb557',
    grassDk: '#3b6332',
    // v0.12 2단계 넓은 들판(고원/야생 초원) 전용 팔레트
    wGrassA:  '#4f7d40',
    wGrassB:  '#446f38',
    wGrassC:  '#395e31',
    wGrassHi: '#6b9446',
    wGrassAu: '#9cb052',
    wGrassDk: '#294726',
    wDirtHi:  '#a88662',
    wDirt:    '#8a6b4d',
    wDirtSh:  '#6a503a',
    wDirtDk:  '#493528',
    // v0.12 2단계 변종 몬스터: 자수정 큰 슬라임 & 회색 늑대
    slime2Spec:'#fff0ff',
    slime2Hi: '#e6b8ff',
    slime2Lt: '#b86ef5',
    slime2:   '#843ac9',
    slime2Sh: '#56208f',
    slime2Dk: '#301059',
    gfurCream:'#e2eaf2',
    gfurHi:   '#b6c4d4',
    gfur:     '#788699',
    gfurSh:   '#4d5769',
    gfurDk:   '#2c3342',
    gfurBlk:  '#181c26',
    dirtHi:  '#c79a65',
    dirt:    '#ab7d4c',
    dirtSh:  '#875e38',
    dirtDk:  '#634229',
    waterHi: '#8edbf0',
    water:   '#4b9ec4',
    waterSh: '#33759e',
    waterDk: '#245278',
    // v0.15 보스 '늪의 왕 슬라임' & 늪 분열체 전용 팔레트
    swampSpec: '#dcfef2',
    swampHi:   '#68d8ad',
    swampLt:   '#389e7d',
    swamp:     '#1e6b58',
    swampSh:   '#12453e',
    swampDk:   '#0a2726',
    venomHi:   '#fff9b8',
    venomYel:  '#e8e048',
    venomSh:   '#9ea826',
    ragePurpHi:'#e8b0ff',
    ragePurp:  '#b44ef5',
    ragePurpDk:'#5e1c96',
    rustGoldHi:'#f5cf64',
    rustGold:  '#bc8127',
    rustGoldSh:'#7a4b1b',
    rustPatina:'#4b8a6b',
    // v0.16 지역 2 '잿빛 고원' 바닥·판석·멧돼지 전용 팔레트
    ashHi:     '#84828b',
    ashA:      '#686770',
    ashB:      '#595862',
    ashC:      '#4a4954',
    ashDk:     '#35343f',
    ashCrack:  '#221f2a',
    dryHi:     '#b5a37b',
    dryMid:    '#8c7c5c',
    drySh:     '#615542',
    emberHi:   '#e87248',
    emberGlow: '#b84632',
    emberDim:  '#692b26',
    ashDirtHi: '#8f8075',
    ashDirt:   '#72655d',
    ashDirtSh: '#564b47',
    ashDirtDk: '#3b3333',
    ashWaterHi:'#8298a1',
    ashWater:  '#4e646e',
    ashWaterSh:'#354650',
    ashWaterDk:'#222f38',
    slateHi:   '#a0a6b0',
    slate:     '#767c87',
    slateSh:   '#535863',
    slateDk:   '#363a45',
    boarHi:    '#a6a2ae',
    boar:      '#726e7a',
    boarSh:    '#4b4754',
    boarDk:    '#2e2b36',
    boarBlk:   '#1a1722',
    snoutLt:   '#b58f92',
    snout:     '#8c656b',
    snoutDk:   '#5c3e45',
    // v0.17 보스 2 '잿빛 엄니왕' 은회색 엄니 · 바위 껍질 · 재 갈기 전용 팔레트
    tuskSpec:  '#f6fbff',
    tuskHi:    '#d8e0eb',
    tuskMid:   '#a2aebc',
    tuskSh:    '#677385',
    tuskDk:    '#3a4252',
    rockHi:    '#8e8c9c',
    rockMid:   '#5e5c6b',
    rockSh:    '#3d3b49',
    rockDk:    '#24222d',
    ashDust:   '#d4d0dc',
    ashDustSh: '#9b97a8',
    // v0.18 지역 탑 2곳(늪 정수의 탑 · 잿빛 광석의 탑) 전용 팔레트
    t1Hi:      '#4f6b70',
    t1Md:      '#354b52',
    t1Sh:      '#23353c',
    t1Dk:      '#142128',
    essSpec:   '#f2ffff',
    essHi:     '#8efce2',
    essLt:     '#38d9b4',
    ess:       '#199c82',
    essSh:     '#106157',
    essDk:     '#093836',
    t2Hi:      '#646373',
    t2Md:      '#454452',
    t2Sh:      '#2e2d39',
    t2Dk:      '#1b1a24',
    oreSpec:   '#ffffff',
    oreHi:     '#dce9f7',
    oreLt:     '#a9bdd6',
    ore:       '#788aa6',
    oreSh:     '#4c5973',
    oreDk:     '#2c3447',
    // v0.19 사이 필드 '바람 고개' 전용 팔레트 (들판↔고원 중간 띠 · 바람 하늘민트 · 억새)
    windSpec:  '#f2ffff',
    windHi:    '#b6f4ff',
    windLt:    '#6ed4e8',
    wind:      '#389eb8',
    windSh:    '#22647a',
    midGrassA: '#64764c',
    midGrassB: '#566745',
    midGrassC: '#48563c',
    midGrassHi:'#849158',
    midGrassDk:'#333e2e',
    midDirtHi: '#ab926e',
    midDirt:   '#8e785a',
    midDirtSh: '#6c5a46',
    midDirtDk: '#4a3d33',
    reedHi:    '#dfd098',
    reedMid:   '#b6a26c',
    reedSh:    '#7d6c48',
    // v0.21a 마을 맵 전용 팔레트 (따뜻한 베이지 판석 · 광장 석판 · 성벽 석재 · NPC 복장)
    paveHi:    '#dfd4bc',
    pave:      '#c4b59a',
    paveSh:    '#9c8d74',
    paveDk:    '#6b5e4c',
    plazaHi:   '#e6decb',
    plaza:     '#cfc4ae',
    plazaSh:   '#a89c86',
    plazaDk:   '#786e5c',
    twallHi:   '#d4cbb8',
    twall:     '#a89f8e',
    twallSh:   '#7a7266',
    twallDk:   '#4d4742',
    twall2Hi:  '#8e929e',
    twall2:    '#646875',
    twall2Sh:  '#464954',
    twall2Dk:  '#2b2d36',
    white:   '#ffffff',
  };

  // =========================================================================
  // 2. PIXEL BUFFER ENGINE (1px Grid + Stamp + Poly + Capsule + Auto-Outline)
  // =========================================================================
  class Pix {
    constructor(w, h) {
      this.w = w;
      this.h = h;
      this.c = document.createElement('canvas');
      this.c.width = w;
      this.c.height = h;
      this.ctx = this.c.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;
      this.grid = new Array(w * h).fill(null);
    }
    px(x, y, col) {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || y < 0 || x >= this.w || y >= this.h || !col) return;
      this.grid[y * this.w + x] = col;
      this.ctx.fillStyle = col;
      this.ctx.fillRect(x, y, 1, 1);
    }
    get(x, y) {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
      return this.grid[y * this.w + x];
    }
    rect(x, y, w, h, col) {
      x = Math.round(x); y = Math.round(y);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, col);
    }
    hline(x, y, len, col) {
      x = Math.round(x); y = Math.round(y);
      for (let i = 0; i < len; i++) this.px(x + i, y, col);
    }
    vline(x, y, len, col) {
      x = Math.round(x); y = Math.round(y);
      for (let j = 0; j < len; j++) this.px(x, y + j, col);
    }
    line(x0, y0, x1, y1, col) {
      x0 = Math.round(x0); y0 = Math.round(y0);
      x1 = Math.round(x1); y1 = Math.round(y1);
      let dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
      let dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      while (true) {
        this.px(x0, y0, col);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    }
    thickLine(x0, y0, x1, y1, r, col) {
      const dx = x1 - x0, dy = y1 - y0;
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 2));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const cx = x0 + dx * t, cy = y0 + dy * t;
        if (r <= 0.6) this.px(cx, cy, col);
        else this.ellipse(cx, cy, r, r, col);
      }
    }
    ellipse(cx, cy, rx, ry, col) {
      const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
      const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const nx = (x - cx) / rx, ny = (y - cy) / ry;
          if (nx * nx + ny * ny <= 1.0) this.px(x, y, col);
        }
      }
    }
    // Scanline-filled 1px polygon for dynamic cloaks, folds, smears
    poly(pts, col) {
      if (!pts || pts.length < 3) return;
      let minY = Infinity, maxY = -Infinity;
      for (const [, py] of pts) {
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
      const y0 = Math.max(0, Math.floor(minY));
      const y1 = Math.min(this.h - 1, Math.ceil(maxY));
      const n = pts.length;
      for (let y = y0; y <= y1; y++) {
        const sy = y + 0.5;
        const xs = [];
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const [xi, yi] = pts[i], [xj, yj] = pts[j];
          if ((yi > sy) !== (yj > sy)) {
            xs.push(xi + ((sy - yi) * (xj - xi)) / (yj - yi));
          }
        }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          const xStart = Math.max(0, Math.round(xs[k]));
          const xEnd = Math.min(this.w - 1, Math.round(xs[k + 1]));
          for (let x = xStart; x <= xEnd; x++) this.px(x, y, col);
        }
      }
    }
    // Directional top-left lit capsule (for limbs, greaves, arms, staffs)
    shadedCapsule(x0, y0, x1, y1, r, cHi, cMid, cSh, cDk) {
      const dx = x1 - x0, dy = y1 - y0;
      const L = Math.hypot(dx, dy) || 1;
      const minX = Math.floor(Math.min(x0, x1) - r - 1);
      const maxX = Math.ceil(Math.max(x0, x1) + r + 1);
      const minY = Math.floor(Math.min(y0, y1) - r - 1);
      const maxY = Math.ceil(Math.max(y0, y1) + r + 1);
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          let t = ((x - x0) * dx + (y - y0) * dy) / (L * L);
          t = Math.max(0, Math.min(1, t));
          const px = x0 + dx * t, py = y0 + dy * t;
          const vx = x - px, vy = y - py;
          const d = Math.hypot(vx, vy);
          if (d <= r) {
            // Light from top-left (-0.7, -0.7)
            const dot = (vx * -0.72 + vy * -0.72) / (r || 1);
            let col = cMid;
            if (dot > 0.32) col = cHi;
            else if (dot < -0.45 && cDk) col = cDk;
            else if (dot < -0.1) col = cSh;
            this.px(x, y, col);
          }
        }
      }
    }
    stamp(rows, map, ox = 0, oy = 0) {
      ox = Math.round(ox); oy = Math.round(oy);
      for (let y = 0; y < rows.length; y++) {
        const row = rows[y];
        for (let x = 0; x < row.length; x++) {
          const ch = row[x];
          if (ch === '.' || ch === ' ') continue;
          const col = map[ch];
          if (col) this.px(ox + x, oy + y, col);
        }
      }
    }
    outline(col = P.ink) {
      const toOutline = [];
      for (let y = 0; y < this.h; y++) {
        for (let x = 0; x < this.w; x++) {
          if (this.get(x, y)) continue;
          if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) {
            toOutline.push([x, y]);
          }
        }
      }
      for (const [x, y] of toOutline) this.px(x, y, col);
    }
    addGroundShadow(cx, cy, rx, ry) {
      const out = document.createElement('canvas');
      out.width = this.w; out.height = this.h;
      const octx = out.getContext('2d');
      octx.imageSmoothingEnabled = false;
      octx.fillStyle = P.shadow;
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          const nx = (x - cx) / rx, ny = (y - cy) / ry;
          if (nx * nx + ny * ny <= 1.0) octx.fillRect(x, y, 1, 1);
        }
      }
      octx.drawImage(this.c, 0, 0);
      this.ctx.clearRect(0, 0, this.w, this.h);
      this.ctx.drawImage(out, 0, 0);
    }
  }

  function makeSprite(w, h, drawBody, drawFx, shadowSpec) {
    const body = new Pix(w, h);
    drawBody(body);
    body.outline(P.ink);
    if (shadowSpec) body.addGroundShadow(...shadowSpec);
    if (drawFx) {
      const fx = new Pix(w, h);
      drawFx(fx);
      body.ctx.drawImage(fx.c, 0, 0);
    }
    return body.c;
  }

  // =========================================================================
  // 2.5 KINEMATIC 2-BONE SOLVER (자연스러운 팔꿈치·무릎 꺾임, 절대 역관절 방지)
  // =========================================================================
  function solve2Bone(x0, y0, x1, y1, L1, L2, bendSign = 1) {
    const dx = x1 - x0, dy = y1 - y0;
    const rawD = Math.hypot(dx, dy) || 0.001;
    const minD = Math.abs(L1 - L2) + 0.4;
    const maxD = L1 + L2 - 0.15;
    const d = Math.max(minD, Math.min(maxD, rawD));
    const ux = dx / rawD, uy = dy / rawD;
    const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const mx = x0 + ux * a, my = y0 + uy * a;
    // 수직 벡터 (-uy, ux) 방향으로 관절 굽힘
    return [mx - uy * h * bendSign, my + ux * h * bendSign];
  }

  // =========================================================================
  // 3. CLASS 1: KNIGHT (기사 — 56×72 base, 128×128 6프레임 양손 대검 내려치기 + 3타 대원 도약)
  // =========================================================================

  // 거대 양손 대검 칼날 (모든 각도·폭 대응 + 5단계 강철 명암 + 풀러 홈 + 날 광택)
  function drawGreatBlade(p, ax, ay, bx, by, width = 7.4, gleaming = false) {
    const dx = bx - ax, dy = by - ay;
    const L = Math.hypot(dx, dy) || 1;
    const ux = dx / L, uy = dy / L;
    let nx = -uy, ny = ux;
    if (ny > 0.35) { nx = -nx; ny = -ny; }
    const half = width / 2;
    const steps = Math.ceil(L * 2.4);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const taper = t > 0.74 ? Math.max(0.08, 1 - (t - 0.74) / 0.26) : (t < 0.08 ? 0.92 + t : 1);
      const hw = half * taper;
      const wSteps = Math.max(1, Math.ceil(hw * 2.5));
      for (let j = -wSteps; j <= wSteps; j++) {
        const s = (j / wSteps) * hw;
        const frac = (j / wSteps + 1) * 0.5;
        let col;
        if (frac < 0.19) col = gleaming ? P.white : P.steelHi;
        else if (frac < 0.42) col = gleaming ? P.steelHi : P.steelLt;
        else if (frac < 0.68) col = P.steel;
        else if (frac < 0.88) col = P.steelSh;
        else col = P.steelDk;
        if (t > 0.10 && t < 0.68 && Math.abs(frac - 0.50) < 0.11) {
          col = frac < 0.50 ? P.steelSh : P.steelDk;
        }
        if (t >= 0.68 && t < 0.92 && Math.abs(frac - 0.46) < 0.09) {
          col = gleaming ? P.goldHi : P.steelHi;
        }
        p.px(ax + ux * L * t + nx * s, ay + uy * L * t + ny * s, col);
      }
    }
    p.px(bx, by, P.white);
    p.px(ax + ux * L * 0.28 - nx * (half * 0.72), ay + uy * L * 0.28 - ny * (half * 0.72), P.white);
    p.px(ax + ux * L * 0.55 - nx * (half * 0.72), ay + uy * L * 0.55 - ny * (half * 0.72), gleaming ? P.goldHi : P.white);
    if (gleaming) {
      p.px(ax + ux * L * 0.78 - nx * (half * 0.45), ay + uy * L * 0.78 - ny * (half * 0.45), P.white);
    }
  }

  // 고속 휘두르기 스미어(잔상) 초승달 리본 (fx 레이어에 외곽선 없이 매끈하게 그림 — 부채꼴 뭉개짐 0!)
  function drawSmearArc(fx, pivX, pivY, rOuter, maxBand, aTrail, aLead, isHeavy) {
    const aSpan = aLead - aTrail;
    const stepsA = Math.max(28, Math.ceil(Math.abs(aSpan) * 48));
    for (let i = 0; i <= stepsA; i++) {
      const u = i / stepsA; // 0=꼬리 끝(가늘게), 1=선두 칼날 바로 뒤(두껍게)
      const a = aTrail + aSpan * u;
      const ca = Math.cos(a), sa = Math.sin(a);
      // 선두는 넓고 꼬리로 갈수록 날렵하게 좁아지는 초승달 프로파일!
      const band = Math.max(1.5, maxBand * Math.pow(u, 0.82) * Math.sin(Math.min(1, u * 1.06) * Math.PI * 0.62 + 0.12));
      const rOut = rOuter * (0.90 + 0.10 * u);
      const rIn = rOut - band;
      for (let r = rIn; r <= rOut; r += 0.85) {
        const x = Math.round(pivX + ca * r);
        const y = Math.round(pivY + sa * r);
        const radFrac = (r - rIn) / Math.max(1, band); // 0=안쪽, 1=바깥 날끝
        // 꼬리 & 안쪽 경계는 도트 디더링으로 부드럽게 녹아듦
        if ((u < 0.34 || radFrac < 0.20) && (((x + y) & 1) === 1)) continue;
        if (u < 0.14 && ((x & 1) === 1)) continue;
        let col;
        if (radFrac > 0.78 && u > 0.38) col = P.white;
        else if (radFrac > 0.50 && u > 0.28) col = isHeavy ? P.goldHi : P.steelHi;
        else if (radFrac > 0.25) col = isHeavy ? P.oraLt : P.steelLt;
        else col = isHeavy ? P.redLt : P.steel;
        fx.px(x, y, col);
      }
    }
    // 바깥쪽 날끝 고속 바람줄 2가닥 (속도감 강조)
    for (let s = 0; s < 2; s++) {
      const rStr = rOuter + 2 + s * 3;
      const u0 = s === 0 ? 0.30 : 0.52;
      for (let u = u0; u <= 0.98; u += 0.025) {
        const a = aTrail + aSpan * u;
        const x = Math.round(pivX + Math.cos(a) * rStr);
        const y = Math.round(pivY + Math.sin(a) * rStr);
        fx.px(x, y, s === 0 ? P.white : (isHeavy ? P.goldHi : P.steelHi));
      }
    }
  }

  // v0.13 사선 베기(기울어진 타원 호) · 횡베기(납작한 수평 반원 호) 전용 고속 스미어 리본
  function drawEllipSmear(fx, pivX, pivY, rx, ry, rotRad, maxBand, aTrail, aLead, mode = 'diag') {
    const cr = Math.cos(rotRad), sr = Math.sin(rotRad);
    const aSpan = aLead - aTrail;
    const stepsA = Math.max(36, Math.ceil(Math.abs(aSpan) * 54));
    const isHoriz = mode === 'horiz';
    for (let i = 0; i <= stepsA; i++) {
      const u = i / stepsA;
      const a = aTrail + aSpan * u;
      const ca = Math.cos(a), sa = Math.sin(a);
      const band = Math.max(1.6, maxBand * Math.pow(u, 0.78) * Math.sin(Math.min(1, u * 1.06) * Math.PI * 0.64 + 0.14));
      const scaleOut = 0.88 + 0.12 * u;
      const rSteps = Math.max(3, Math.ceil(band * 1.5));
      for (let k = 0; k <= rSteps; k++) {
        const radFrac = k / rSteps; // 0=안쪽, 1=바깥 날끝
        const inset = (1 - radFrac) * band;
        const lx = ca * Math.max(4, rx * scaleOut - inset);
        const ly = sa * Math.max(3, ry * scaleOut - inset * (ry / rx));
        const x = Math.round(pivX + lx * cr - ly * sr);
        const y = Math.round(pivY + lx * sr + ly * cr);
        if ((u < 0.30 || radFrac < 0.22) && (((x + y) & 1) === 1)) continue;
        if (u < 0.14 && ((x & 1) === 1)) continue;
        let col;
        if (radFrac > 0.78 && u > 0.34) col = P.white;
        else if (radFrac > 0.50 && u > 0.24) col = isHoriz ? P.soulHi : P.steelHi;
        else if (radFrac > 0.26) col = isHoriz ? P.steelHi : P.steelLt;
        else col = isHoriz ? P.steelLt : P.steel;
        fx.px(x, y, col);
      }
    }
    // 바깥 고속 바람줄 2가닥
    for (let s = 0; s < 2; s++) {
      const padX = 2.5 + s * 3.2;
      const padY = padX * (ry / rx);
      const u0 = s === 0 ? 0.25 : 0.48;
      for (let u = u0; u <= 0.99; u += 0.022) {
        const a = aTrail + aSpan * u;
        const lx = Math.cos(a) * (rx + padX);
        const ly = Math.sin(a) * (ry + padY);
        const x = Math.round(pivX + lx * cr - ly * sr);
        const y = Math.round(pivY + lx * sr + ly * cr);
        fx.px(x, y, s === 0 ? P.white : (isHoriz ? P.soulHi : P.steelHi));
      }
    }
  }

  // 양손 대검 손잡이 + 화려한 황금 십자 가드 + 루비 보석 + 폼멜 (항상 칼날과 일직선!)
  function drawGreatHilt(p, gx, gy, px0, py0, guardHalf = 8.5) {
    const dx = px0 - gx, dy = py0 - gy;
    const L = Math.hypot(dx, dy) || 1;
    const ux = dx / L, uy = dy / L;
    const nx = -uy, ny = ux;
    const steps = Math.ceil(L * 2);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const hx = gx + ux * L * t, hy = gy + uy * L * t;
      const wrap = (Math.floor(i / 3) % 2 === 0);
      p.px(hx - nx, hy - ny, wrap ? P.woodHi : P.wood);
      p.px(hx, hy, wrap ? P.wood : P.woodSh);
      p.px(hx + nx, hy + ny, P.woodDk);
    }
    // 폼멜
    p.ellipse(px0, py0, 2.3, 2.3, P.gold);
    p.px(px0 - 1, py0 - 1, P.goldHi);
    p.px(px0 + 1, py0 + 1, P.goldDk);
    p.px(px0, py0, P.goldLt);

    // 황금 십자 가드
    for (let s = -guardHalf; s <= guardHalf; s += 0.5) {
      const q = Math.abs(s) / guardHalf;
      const curve = q * q * 1.5;
      const cx = gx + nx * s - ux * curve;
      const cy = gy + ny * s - uy * curve;
      p.px(cx - ux, cy - uy, q > 0.78 ? P.goldHi : P.goldLt);
      p.px(cx, cy, P.gold);
      p.px(cx + ux, cy + uy, P.goldSh);
    }
    p.px(gx + nx * guardHalf, gy + ny * guardHalf, P.goldHi);
    p.px(gx - nx * guardHalf, gy - ny * guardHalf, P.goldHi);
    p.ellipse(gx, gy, 1.5, 1.5, P.red);
    p.px(gx - 0.5, gy - 0.5, P.redHi);
  }

  // 기사 공격·대기 자세 파라미터 테이블 (A-2·A-3 동작 원리: 예비→정점→스미어→임팩트→반동→복귀 연속 루프)
  // bladeDeg: 0=우측, -90=위, +90=아래, -145=등뒤위, +48=앞쪽땅
  // hiltX/hiltY: (cx, y) 기준 가드와 폼멜 사이 손잡이 중심점! 두 손은 항상 손잡이 위 일정 간격(t=0.24, t=0.78) 고정!
  const KNIGHT_POSES = {
    // 1·2타 일반 6프레임 내려치기 (대각선 영웅 실루엣 + attack6 → ready/attack1 매끄러운 루프!)
    attack1: { lean: -3, bob:  2, turn: -1.0, bFoot: [-10, -1], fFoot: [ 8,  0], hilt: [-5, 20], deg: -150, bLen: 39, behind: true,  cape: 'wind',  jaw: false },
    attack2: { lean: -1, bob: -1, turn: -0.3, bFoot: [-10, -1], fFoot: [10,  0], hilt: [ 1, 12], deg: -116, bLen: 39, behind: true,  cape: 'wind',  jaw: false },
    attack3: { lean:  4, bob:  1, turn:  0.8, bFoot: [-11, -1], fFoot: [14,  0], hilt: [12, 23], deg:   16, bLen: 40, behind: false, cape: 'swing', jaw: true,  smear: [-1.88, 0.28] },
    attack4: { lean:  6, bob:  4, turn:  1.0, bFoot: [-12, -1], fFoot: [16,  0], hilt: [14, 31], deg:   49, bLen: 39, behind: false, cape: 'slam',  jaw: true  },
    attack5: { lean:  3, bob:  2, turn:  0.4, bFoot: [-11, -1], fFoot: [13,  0], hilt: [10, 29], deg:    8, bLen: 39, behind: false, cape: 'recov', jaw: false },
    attack6: { lean:  0, bob:  1, turn: -0.3, bFoot: [ -9, -1], fFoot: [ 9,  0], hilt: [-1, 24], deg: -124, bLen: 38, behind: true,  cape: 'recov', jaw: false },
    // 3타 대참 6프레임: 깊은 저공 웅크림 → 도약 머리 위 대원 → 날렵한 초대형 황금 스미어 → 대지 파쇄 강타!
    heavy1:  { lean: -5, bob:  5, turn: -1.2, bFoot: [-11, -1], fFoot: [ 7,  0], hilt: [-4, 31], deg:  158, bLen: 42, behind: true,  cape: 'wind',  jaw: false, heavy: true },
    heavy2:  { lean: -1, bob: -9, turn: -0.4, bFoot: [-10, -6], fFoot: [ 8, -5], hilt: [ 1,  9], deg: -122, bLen: 42, behind: true,  cape: 'leap',  jaw: true,  heavy: true },
    heavy3:  { lean:  5, bob: -2, turn:  0.9, bFoot: [-11, -2], fFoot: [15, -1], hilt: [14, 21], deg:   22, bLen: 43, behind: false, cape: 'swing', jaw: true,  heavy: true, smear: [-2.18, 0.38] },
    heavy4:  { lean:  8, bob:  6, turn:  1.2, bFoot: [-13, -1], fFoot: [18,  0], hilt: [15, 32], deg:   45, bLen: 42, behind: false, cape: 'slam',  jaw: true,  heavy: true },
    heavy5:  { lean:  4, bob:  3, turn:  0.5, bFoot: [-11, -1], fFoot: [14,  0], hilt: [11, 29], deg:    6, bLen: 41, behind: false, cape: 'recov', jaw: false, heavy: true },
    heavy6:  { lean:  0, bob:  1, turn: -0.3, bFoot: [ -9, -1], fFoot: [ 9,  0], hilt: [-1, 23], deg: -126, bLen: 39, behind: true,  cape: 'recov', jaw: false, heavy: true },
    // v0.13 사선 베기 6프레임: 한쪽 어깨 위 대각 겨눔 → 몸통 비틀며 사선 관통 스미어 → 반대쪽 허리 아래 피니시!
    // over6(-124°) → diag1(-136°) 자연 연결, diag6(-140°) → attack1(-150°)/ready(-132°) 자연 연결
    diag1:   { lean: -3, bob:  1, turn: -1.3, bFoot: [-10, -2], fFoot: [ 9,  1], hilt: [-5, 18], deg: -136, bLen: 38, behind: true,  cape: 'wind',  jaw: false, kind: 'diag' },
    diag2:   { lean: -2, bob: -1, turn: -1.8, bFoot: [-11, -2], fFoot: [11,  2], hilt: [-4, 15], deg:  -66, bLen: 39, behind: true,  cape: 'wind',  jaw: true,  kind: 'diag', lBend: -1, rBend: 1 },
    diag3:   { lean:  5, bob:  2, turn:  1.2, bFoot: [-11, -2], fFoot: [16,  2], hilt: [12, 26], deg:   28, bLen: 41, behind: false, cape: 'diag',  jaw: true,  kind: 'diag', diagSmear: true },
    diag4:   { lean:  6, bob:  4, turn:  1.8, bFoot: [-12, -2], fFoot: [17,  2], hilt: [ 0, 35], deg:  148, bLen: 36, behind: false, cape: 'diag',  jaw: true,  kind: 'diag', lBend: 1, rBend: -1 },
    diag5:   { lean:  3, bob:  2, turn:  0.6, bFoot: [-11, -1], fFoot: [13,  1], hilt: [-4, 30], deg:  168, bLen: 37, behind: true,  cape: 'recov', jaw: false, kind: 'diag', lBend: 1, rBend: 1 },
    diag6:   { lean:  0, bob:  1, turn: -0.4, bFoot: [ -9, -1], fFoot: [ 9,  0], hilt: [-3, 23], deg: -140, bLen: 38, behind: true,  cape: 'recov', jaw: false, kind: 'diag' },
    // v0.13 횡베기 6프레임: 옆뒤 수평 크게 끌어당김 → 몸통 180° 회전 수평 반원 쓸기 → 수평 팔로우스루 → 자연 복귀!
    // heavy6(-126°) → horiz1(-164°) 자연 연결, horiz6(-140°) → attack1(-150°)/ready(-132°) 자연 연결
    horiz1:  { lean: -3, bob:  2, turn: -1.6, bFoot: [-11, -1], fFoot: [ 9,  0], hilt: [-4, 29], deg: -164, bLen: 36, behind: true,  cape: 'wind',  jaw: false, kind: 'horiz', lBend: 1, rBend: 1 },
    horiz2:  { lean: -4, bob:  3, turn: -2.0, bFoot: [-12, -1], fFoot: [10,  1], hilt: [-3, 30], deg:  174, bLen: 36, behind: true,  cape: 'wind',  jaw: true,  kind: 'horiz', lBend: 1, rBend: 1 },
    horiz3:  { lean:  5, bob:  1, turn:  1.5, bFoot: [-12, -1], fFoot: [16,  0], hilt: [13, 29], deg:    3, bLen: 42, behind: false, cape: 'spin',  jaw: true,  kind: 'horiz', horizSmear: true },
    horiz4:  { lean:  6, bob:  2, turn:  2.0, bFoot: [-11, -1], fFoot: [17,  0], hilt: [ 1, 28], deg: -170, bLen: 38, behind: false, cape: 'spin',  jaw: true,  kind: 'horiz', lBend: 1, rBend: -1 },
    horiz5:  { lean:  3, bob:  1, turn:  0.8, bFoot: [-10, -1], fFoot: [13,  0], hilt: [ 0, 26], deg: -156, bLen: 38, behind: true,  cape: 'recov', jaw: false, kind: 'horiz' },
    horiz6:  { lean:  0, bob:  1, turn: -0.3, bFoot: [ -9, -1], fFoot: [ 9,  0], hilt: [-2, 23], deg: -138, bLen: 38, behind: true,  cape: 'recov', jaw: false, kind: 'horiz' },
  };

  function drawKnightBody(p, pose, ox = 0, oy = 0) {
    const kPose = pose === 'attack' ? KNIGHT_POSES.attack4 : KNIGHT_POSES[pose];
    const isHeavy = !!(kPose && kPose.heavy);
    const isReady = pose === 'ready';

    const bob = kPose ? kPose.bob
      : pose === 'idle2' ? -1
      : pose === 'walk1' ? -1
      : pose === 'walk2' ? -2
      : pose === 'walk3' ? -1
      : isReady ? 1 : 0;

    const lean = kPose ? kPose.lean : (isReady ? -1 : 0);
    const turn = kPose ? kPose.turn : (isReady ? -0.3 : 0);

    const bx = ox + 28;        // 발 접지 중심 X
    const cx = bx + lean;      // 상체 중심 X
    const y  = oy + bob;       // 상체 기준 Y
    const gnd = oy + 64;       // 발 접지선 Y

    // 칼 기하 계산 (두 손이 항상 손잡이에 일정 간격으로 붙도록 단일 원천에서 산출!)
    const HILT_LEN = 13.0;
    function computeSwordGeom(hcx, hcy, deg, bLen) {
      const rad = deg * Math.PI / 180;
      const ux = Math.cos(rad), uy = Math.sin(rad); // 칼날 방향(가드→칼끝)
      const gx = hcx + ux * (HILT_LEN * 0.5);
      const gy = hcy + uy * (HILT_LEN * 0.5);
      const px0 = hcx - ux * (HILT_LEN * 0.5);
      const py0 = hcy - uy * (HILT_LEN * 0.5);
      const tx = gx + ux * bLen;
      const ty = gy + uy * bLen;
      // 앞손(가드 가까운 오른손) = 0.24, 뒷손(폼멜 가까운 왼손) = 0.78 (항상 일정 간격 ~7px!)
      const frontHand = [gx + (px0 - gx) * 0.24, gy + (py0 - gy) * 0.24];
      const backHand  = [gx + (px0 - gx) * 0.78, gy + (py0 - gy) * 0.78];
      return { gx, gy, px0, py0, tx, ty, frontHand, backHand, rad };
    }

    let sword = null;
    if (kPose) {
      sword = computeSwordGeom(cx + kPose.hilt[0], y + kPose.hilt[1], kPose.deg, kPose.bLen);
    } else if (pose !== 'drink') {
      const swY = (pose === 'walk1' || pose === 'walk3') ? -1 : (pose === 'walk2' ? -2 : 0);
      const deg = isReady ? -132 : -126;
      const hx0 = isReady ? cx - 2 : cx - 1;
      const hy0 = (isReady ? y + 32 : y + 35) + swY;
      sword = computeSwordGeom(hx0, hy0, deg, 34);
    }

    // 1) 뒤쪽 진홍색 망토 (동작·무게 이동에 따라 자연스럽게 휘날림)
    const capeMode = kPose ? kPose.cape : 'idle';
    if (capeMode === 'slam') {
      const flare = isHeavy ? 6 : 3;
      p.poly([
        [cx - 6, y + 25], [cx - 17, y + 20 - (isHeavy ? 2 : 0)], [cx - 29 - flare, y + 17 - (isHeavy ? 3 : 0)],
        [cx - 34 - flare, y + 23], [cx - 26 - flare, y + 29], [cx - 31 - flare, y + 36],
        [cx - 20 - flare, y + 39], [cx - 10, y + 36],
      ], P.red);
      p.poly([
        [cx - 6, y + 25], [cx - 17, y + 20 - (isHeavy ? 2 : 0)], [cx - 28 - flare, y + 18 - (isHeavy ? 2 : 0)],
        [cx - 32 - flare, y + 23], [cx - 18, y + 27],
      ], P.redLt);
      p.poly([
        [cx - 26 - flare, y + 29], [cx - 31 - flare, y + 36], [cx - 20 - flare, y + 39], [cx - 10, y + 36], [cx - 16, y + 31],
      ], P.redSh);
      p.line(cx - 24 - flare, y + 22, cx - 12, y + 28, P.redDk);
      p.line(cx - 29 - flare, y + 35, cx - 19 - flare, y + 38, P.gold);
    } else if (capeMode === 'spin') {
      // 횡베기 몸통 회전: 망토가 수평으로 길고 넓게 휘날림!
      p.poly([
        [cx - 5, y + 25], [cx - 19, y + 23], [cx - 35, y + 25], [cx - 38, y + 32],
        [cx - 28, y + 36], [cx - 33, y + 42], [cx - 19, y + 43], [cx - 8, y + 38],
      ], P.red);
      p.poly([
        [cx - 5, y + 25], [cx - 19, y + 23], [cx - 34, y + 25], [cx - 34, y + 31], [cx - 16, y + 32],
      ], P.redLt);
      p.poly([
        [cx - 28, y + 36], [cx - 33, y + 42], [cx - 19, y + 43], [cx - 8, y + 38], [cx - 16, y + 35],
      ], P.redSh);
      p.line(cx - 31, y + 41, cx - 19, y + 42, P.gold);
    } else if (capeMode === 'diag') {
      // 사선 베기 비틀림: 대각 상단으로 날카롭게 뻗어 오르는 망토
      p.poly([
        [cx - 5, y + 25], [cx - 17, y + 20], [cx - 31, y + 19], [cx - 34, y + 27],
        [cx - 25, y + 32], [cx - 29, y + 40], [cx - 17, y + 42], [cx - 8, y + 37],
      ], P.red);
      p.poly([
        [cx - 5, y + 25], [cx - 17, y + 20], [cx - 30, y + 20], [cx - 31, y + 26], [cx - 15, y + 29],
      ], P.redLt);
      p.poly([
        [cx - 25, y + 32], [cx - 29, y + 40], [cx - 17, y + 42], [cx - 8, y + 37], [cx - 16, y + 34],
      ], P.redSh);
      p.line(cx - 27, y + 39, cx - 17, y + 41, P.gold);
    } else if (capeMode === 'swing') {
      const flare = isHeavy ? 4 : 0;
      p.poly([
        [cx - 5, y + 25], [cx - 18, y + 24], [cx - 29 - flare, y + 27], [cx - 33 - flare, y + 35],
        [cx - 24 - flare, y + 39], [cx - 28 - flare, y + 46], [cx - 16, y + 47], [cx - 8, y + 40],
      ], P.red);
      p.poly([
        [cx - 5, y + 25], [cx - 18, y + 24], [cx - 28 - flare, y + 27], [cx - 29 - flare, y + 34], [cx - 14, y + 33],
      ], P.redLt);
      p.poly([
        [cx - 24 - flare, y + 39], [cx - 28 - flare, y + 46], [cx - 16, y + 47], [cx - 8, y + 40], [cx - 15, y + 37],
      ], P.redSh);
      p.line(cx - 26 - flare, y + 45, cx - 16, y + 46, P.gold);
    } else if (capeMode === 'leap') {
      // 도약 시 아래-뒤로 길게 뻗어 내리는 망토!
      p.poly([
        [cx - 6, y + 25], [cx - 16, y + 32], [cx - 22, y + 54], [cx - 14, y + 61], [cx - 6, y + 57], [cx - 1, y + 45],
      ], P.red);
      p.poly([[cx - 7, y + 26], [cx - 15, y + 33], [cx - 19, y + 50], [cx - 11, y + 47]], P.redLt);
      p.poly([[cx - 22, y + 54], [cx - 14, y + 61], [cx - 6, y + 57], [cx - 4, y + 49], [cx - 13, y + 51]], P.redSh);
      p.line(cx - 21, y + 54, cx - 10, y + 59, P.gold);
    } else if (capeMode === 'wind') {
      p.poly([
        [cx - 5, y + 26], [cx - 15, y + 31], [cx - 21, y + 50], [cx - 14, y + 55], [cx - 7, y + 54], [cx - 2, y + 45],
      ], P.red);
      p.poly([[cx - 6, y + 27], [cx - 14, y + 32], [cx - 18, y + 46], [cx - 11, y + 44]], P.redLt);
      p.poly([[cx - 21, y + 50], [cx - 14, y + 55], [cx - 7, y + 54], [cx - 4, y + 47], [cx - 13, y + 48]], P.redSh);
      p.line(cx - 13, y + 36, cx - 15, y + 52, P.redDk);
    } else {
      const sway = pose === 'walk1' ? -3 : pose === 'walk2' ? -1 : pose === 'walk3' ? 2 : pose === 'idle2' ? -1 : capeMode === 'recov' ? -5 : isReady ? -2 : 0;
      p.poly([
        [cx - 7, y + 25], [cx - 16 + sway, y + 33], [cx - 20 + sway, y + 54],
        [cx - 13 + sway, y + 58], [cx - 6 + sway, y + 56], [cx + 1, y + 46],
      ], P.red);
      p.poly([[cx - 8, y + 26], [cx - 15 + sway, y + 34], [cx - 18 + sway, y + 49], [cx - 11 + sway, y + 47]], P.redLt);
      p.poly([[cx - 20 + sway, y + 54], [cx - 13 + sway, y + 58], [cx - 6 + sway, y + 56], [cx - 2 + sway, y + 49], [cx - 12 + sway, y + 50]], P.redSh);
      p.line(cx - 12 + sway, y + 34, cx - 15 + sway, y + 54, P.redDk);
      p.line(cx - 19 + sway, y + 54, cx - 8 + sway, y + 57, P.gold);
    }

    // 2) 몸 뒤에 그려지는 대검 (서기·걷기·준비·예비동작·어깨 회수)
    if (sword && (!kPose || kPose.behind)) {
      drawGreatBlade(p, sword.gx, sword.gy, sword.tx, sword.ty, isHeavy ? 8.4 : 7.4, isHeavy);
    }

    // 3) 2-Bone IK 강철 갑주 다리 (서 있을 땐 꼿꼿하고, 런지/웅크림에선 무릎이 자연스럽게 앞쪽(+X)으로 꺾임!)
    const drawArmoredLeg = (hipX, hipY, footX, footY, isBack) => {
      const [kneeX, kneeY] = solve2Bone(hipX, hipY, footX, footY - 4, 8.9, 8.9, -1);
      const cHi = isBack ? P.steelLt : P.steelHi;
      const cMd = isBack ? P.steel : P.steelLt;
      const cSh = isBack ? P.steelSh : P.steel;
      const cDk = P.steelDk;
      p.shadedCapsule(hipX, hipY, kneeX, kneeY, 3.4, cHi, cMd, cSh, cDk);
      p.shadedCapsule(kneeX, kneeY, footX, footY - 4, 3.1, cHi, cMd, cSh, cDk);
      // 무릎갑
      p.ellipse(kneeX, kneeY, 3.5, 2.9, cMd);
      p.px(kneeX - 1, kneeY - 1, P.steelHi);
      p.px(kneeX, kneeY, P.goldLt);
      p.hline(kneeX - 2, kneeY + 2, 5, cDk);
      // 중갑 사바톤
      p.rect(footX - 3, footY - 5, 9, 5, cSh);
      p.hline(footX - 2, footY - 5, 7, cHi);
      p.hline(footX - 2, footY - 4, 8, cMd);
      p.rect(footX + 3, footY - 3, 4, 3, cSh);
      p.px(footX + 5, footY - 3, cHi);
      p.hline(footX - 3, footY, 10, P.woodDk);
    };

    const hipShift = Math.round(turn * 1.5);
    if (kPose) {
      drawArmoredLeg(cx - 5 + hipShift, y + 43, bx + kPose.bFoot[0], gnd + kPose.bFoot[1], true);
      drawArmoredLeg(cx + 4 + hipShift, y + 43, bx + kPose.fFoot[0], gnd + kPose.fFoot[1], false);
    } else if (isReady) {
      drawArmoredLeg(cx - 5, y + 43, bx - 8, gnd - 1, true);
      drawArmoredLeg(cx + 5, y + 43, bx + 8, gnd, false);
    } else if (pose === 'idle' || pose === 'idle2' || pose === 'drink') {
      drawArmoredLeg(cx - 5, y + 43, bx - 6, gnd - 1, true);
      drawArmoredLeg(cx + 5, y + 43, bx + 6, gnd, false);
    } else if (pose === 'walk1') {
      drawArmoredLeg(cx - 4, y + 43, bx - 10, gnd - 2, true);
      drawArmoredLeg(cx + 5, y + 43, bx + 10, gnd, false);
    } else if (pose === 'walk2') {
      drawArmoredLeg(cx - 4, y + 43, bx - 2, gnd - 1, true);
      drawArmoredLeg(cx + 4, y + 43, bx + 3, gnd - 3, false);
    } else if (pose === 'walk3') {
      drawArmoredLeg(cx - 5, y + 43, bx + 8, gnd, true);
      drawArmoredLeg(cx + 4, y + 43, bx - 9, gnd - 2, false);
    } else {
      drawArmoredLeg(cx - 4, y + 43, bx - 5, gnd - 1, true);
      drawArmoredLeg(cx + 4, y + 43, bx + 4, gnd, false);
    }

    // 4) 상체 흉갑 + 허리 회전(turn에 따른 타바드·중심선 이동)
    const tOff = Math.max(-3, Math.min(3, Math.round(turn * 1.8)));
    p.stamp([
      '.....kkSSSSkk.....',
      '....kHLLSSSSDk....',
      '...HHLLLSSSSDDk...',
      '..HHLLLGSSSSSDDk..',
      '..HLLLGGSSSSSDDk..',
      '..HLLGGSSSSSSSDD..',
      '..HLLGSSSSSSSSDD..',
      '...LLSSSSSSSSSD...',
      '...LLSSSSSSSSSD...',
      '...kLLSSSSSSSDk...',
      '...gGGgGGGGgGGg...',
      '...ggGgGGGGgGgg...',
      '..SSkRRRRRRRRkSS..',
      '..SSkRLLRRRRrkSS..',
      '..SSkRLLRRRRrkSS..',
      '...SkRLLRRRRrkS...',
      '...DkRLRRRRrrkD...',
      '....kRLRRRRrrk....',
      '....kRRRRRrrrk....',
      '.....kRRRRrrk.....',
      '......kk..kk......',
    ], {
      H: P.steelHi, L: P.steelLt, S: P.steel, D: P.steelSh, k: P.steelDk,
      G: P.goldLt, g: P.goldSh, R: P.red, L2: P.redLt, r: P.redSh
    }, cx - 9, y + 25);
    p.vline(cx - 2 + tOff, y + 38, 6, P.redLt);
    p.vline(cx + tOff, y + 39, 5, P.goldLt);
    p.hline(cx - 1 + tOff, y + 40, 3, P.goldHi);
    p.rect(cx - 1 + tOff, y + 35, 3, 2, P.goldHi);
    p.px(cx + tOff, y + 35, P.white);
    p.vline(cx - 5 + Math.min(0, tOff), y + 27, 4, P.white);

    // 5) 이중 강철 견갑 (어깨 회전 반영)
    const pUp = (kPose && kPose.hilt[1] < 16) ? -2 : (capeMode === 'slam' ? 1 : 0);
    const lShX = cx - 10 + Math.round(turn * 1.5), lShY = y + 28 + pUp;
    const rShX = cx + 9 - Math.round(Math.max(0, -turn) * 1.5), rShY = y + 28 + pUp;
    p.stamp([
      '..HHLL..', '.HHLLSD.', 'HHLLSSDD', 'GGSSSDDk', '.kSSDDk.', '..kkkk..',
    ], { H: P.steelHi, L: P.steelLt, S: P.steel, D: P.steelSh, k: P.steelDk, G: P.goldLt }, lShX - 4, lShY - 4);
    p.px(lShX - 2, lShY - 2, P.white);
    p.stamp([
      '..HHLL..', '.HHLLSD.', 'HLLSSDDG', 'kLSSDDGG', '.kSDDDk.', '..kkkk..',
    ], { H: P.steelHi, L: P.steelLt, S: P.steel, D: P.steelSh, k: P.steelDk, G: P.goldLt }, rShX - 3, rShY - 4);
    p.px(rShX - 1, rShY - 2, P.white);

    // 6) 투구 & 얼굴
    const ht = pose === 'drink' ? -1 : (capeMode === 'slam' ? 2 : capeMode === 'swing' || capeMode === 'diag' ? 1 : capeMode === 'leap' ? -1 : 0);
    const hx = cx - 7 + Math.max(-2, Math.min(2, Math.round(turn * 1.2))), hy = y + 8 + ht;
    p.stamp([
      '....rLLRRr....',
      '..rrHLLRRRr...',
      '.rLLRRRRRRr...',
      'rLRRrrrRRr....',
    ], { H: P.redHi, L: P.redLt, R: P.red, r: P.redSh }, hx - 2, hy - 1);
    p.stamp([
      '....HHLLSS....',
      '..HHHLLSSSD...',
      '.HHHLLSSSSDD..',
      '.HHLLGGGGSSDD.',
      '.HLLkwwwwkSDD.',
      '.HLkwsssswkSD.',
      '.HLksssssskSD.',
      '.HSksssssskSD.',
      '..SkksssskkD..',
      '...DksssskD...',
      '....kDDDDk....',
    ], {
      H: P.steelHi, L: P.steelLt, S: P.steel, D: P.steelSh, k: P.steelDk,
      G: P.goldLt, w: P.woodDk, s: P.skin
    }, hx, hy + 3);
    p.px(hx + 4, hy + 4, P.white); p.px(hx + 5, hy + 4, P.white);
    p.px(hx + 6, hy + 6, P.goldHi); p.px(hx + 7, hy + 6, P.goldHi);
    p.hline(hx + 4, hy + 8, 2, P.woodDk);
    p.hline(hx + 8, hy + 8, 2, P.woodDk);
    p.px(hx + 5, hy + 9, P.ink); p.px(hx + 9, hy + 9, P.ink);
    p.px(hx + 4, hy + 9, P.white); p.px(hx + 8, hy + 9, P.white);
    p.px(hx + 7, hy + 10, P.skinHi);
    p.px(hx + 5, hy + 11, P.skinSh); p.px(hx + 9, hy + 11, P.skinSh);
    p.hline(hx + 6, hy + 12, 3, P.skinSh);
    if (kPose && kPose.jaw) p.hline(hx + 6, hy + 11, 3, P.redDk);

    // 7) 2-Bone 관절 팔 + 두 손이 항상 손잡이에 고정된 양손 대검 파지!
    const drawGauntlet = (gx0, gy0) => {
      p.rect(gx0 - 2, gy0 - 2, 5, 4, P.steel);
      p.hline(gx0 - 2, gy0 - 2, 5, P.steelHi);
      p.hline(gx0 - 2, gy0 + 1, 5, P.steelDk);
      p.px(gx0, gy0 - 1, P.goldLt);
    };
    const drawArticulatedArm = (sx, sy, tx, ty, bendSign, isBack) => {
      const [ex, ey] = solve2Bone(sx, sy, tx, ty, 9.5, 9.5, bendSign);
      const cHi = isBack ? P.steelLt : P.steelHi;
      const cMd = isBack ? P.steel : P.steelLt;
      const cSh = isBack ? P.steelSh : P.steel;
      p.shadedCapsule(sx, sy, ex, ey, 2.3, cHi, cMd, cSh, P.steelDk);
      p.shadedCapsule(ex, ey, tx, ty, 2.2, cHi, cMd, cSh, P.steelDk);
      p.ellipse(ex, ey, 2.3, 2.3, cMd); // 팔꿈치 관절갑
      p.px(ex - 1, ey - 1, cHi);
    };

    if (pose === 'drink') {
      drawArticulatedArm(lShX, lShY, cx - 4, y + 36, 1, true);
      drawArticulatedArm(rShX, rShY, cx + 6, y + 23, 1, false);
      drawGauntlet(cx + 5, y + 22);
      p.stamp([
        '..ww..', '.wRRw.', 'wRHRRw', 'wRRRRw', '.rrrr.',
      ], { w: P.boneHi, R: P.redLt, H: P.white, r: P.red }, cx + 4, y + 17);
    } else if (sword) {
      // 서기·걷기·준비(어깨 거치)에서는 왼손이 위(가드 측), 오른손이 아래(폼멜 측)를 잡아 팔이 꼬이지 않고 자연스럽게 파지!
      const swapShoulder = !kPose;
      const [lHandX, lHandY] = swapShoulder ? sword.frontHand : sword.backHand;
      const [rHandX, rHandY] = swapShoulder ? sword.backHand : sword.frontHand;
      // 왼팔 먼저 그림
      const lBend = (kPose && kPose.lBend != null) ? kPose.lBend : (swapShoulder ? 1 : ((lHandY < lShY - 4) ? -1 : 1));
      drawArticulatedArm(lShX, lShY, lHandX, lHandY, lBend, true);

      // 몸 앞쪽 대검 칼날 (내려침 스미어 선두 칼날 / 임팩트 / 끌어올림)
      if (kPose && !kPose.behind) {
        drawGreatBlade(p, sword.gx, sword.gy, sword.tx, sword.ty, isHeavy ? 8.8 : 8.0, isHeavy || !!kPose.smear || !!kPose.diagSmear || !!kPose.horizSmear);
      }

      // 손잡이 + 십자 가드
      drawGreatHilt(p, sword.gx, sword.gy, sword.px0, sword.py0, isHeavy ? 9.5 : 8.5);
      // 왼손 건틀릿 (손잡이 위 고정!)
      drawGauntlet(lHandX, lHandY);

      // 오른팔 + 오른손 건틀릿 (손잡이 위 고정!)
      const rBend = (kPose && kPose.rBend != null) ? kPose.rBend : ((rHandX < rShX - 1 && rHandY >= rShY - 2) ? -1 : 1);
      drawArticulatedArm(rShX, rShY, rHandX, rHandY, rBend, false);
      drawGauntlet(rHandX, rHandY);
    }
  }

  function makeKnight(pose) {
    const isAtk = pose === 'attack' || pose.startsWith('attack') || pose.startsWith('heavy') || pose.startsWith('diag') || pose.startsWith('horiz');
    const w = isAtk ? 128 : 56;
    const h = isAtk ? 128 : 72;
    const ox = isAtk ? 28 : 0;
    const oy = isAtk ? 48 : 0;
    const shadow = isAtk
      ? (pose === 'heavy2' ? [56, 112, 11.5, 3.6] : (pose === 'heavy3' ? [58, 112, 14.0, 4.4] : (pose.startsWith('horiz') ? [58, 112, 17.5, 5.4] : [58, 112, 16.5, 5.2])))
      : [28, 64, 13.5, 4.6];

    return makeSprite(
      w, h,
      (p) => drawKnightBody(p, pose, ox, oy),
      (fx) => {
        if (pose === 'attack2') {
          // 머리 위 대각 거상 은빛 반짝!
          const cx0 = 36, cy0 = 18;
          fx.hline(cx0 - 4, cy0, 9, P.steelHi);
          fx.vline(cx0, cy0 - 4, 9, P.steelHi);
          fx.px(cx0, cy0, P.white);
        }
        if (pose === 'diag2') {
          // 사선 베기 정점: 높은 어깨 위 사선 칼끝 별빛 + 대각 기류선
          const cx0 = 69, cy0 = 23;
          fx.hline(cx0 - 5, cy0, 11, P.steelHi);
          fx.vline(cx0, cy0 - 5, 11, P.steelHi);
          fx.line(cx0 - 3, cy0 - 3, cx0 + 3, cy0 + 3, P.white);
          fx.px(cx0, cy0, P.white);
          fx.line(54, 46, 62, 32, P.steelLt);
        }
        if (pose === 'diag3') {
          // 사선 베기 고속 스미어: 어깨 상단에서 전방 하단 칼끝까지 32° 기울어져 감싸는 날렵한 사선 타원 호!
          drawEllipSmear(fx, 64, 76, 51, 22, 0.52, 16, -2.25, 0.08, 'diag');
          fx.line(50, 44, 110, 99, P.white);
          fx.line(55, 43, 112, 95, P.steelHi);
        }
        if (pose === 'diag4') {
          // 사선 베기 반대쪽 허리 아래 피니시: 적 방향 대각 참격 잔광 호 + 비스듬한 충격 섬광!
          drawEllipSmear(fx, 68, 76, 46, 18, 0.54, 10, -1.65, 0.32, 'diag');
          fx.line(54, 48, 109, 98, P.steelHi);
          fx.line(58, 49, 111, 97, P.white);
          // 우하단 사선 충격 십자 섬광
          const ix = 104, iy = 94;
          fx.hline(ix - 7, iy, 15, P.steelHi);
          fx.vline(ix, iy - 7, 15, P.steelHi);
          fx.line(ix - 5, iy - 5, ix + 5, iy + 5, P.white);
          fx.hline(ix - 4, iy, 9, P.white);
          fx.vline(ix, iy - 4, 9, P.white);
          for (const [dx, dy] of [[-12,-14],[-6,-10],[6,-4],[10,4],[-8,6],[4,-12]]) {
            fx.px(ix + dx, iy + dy, (dx + dy) % 2 ? P.white : P.steelHi);
          }
        }
        if (pose === 'diag5') {
          fx.line(28, 92, 22, 82, P.steelHi);
          fx.line(32, 96, 25, 86, P.white);
        }
        if (pose === 'horiz2') {
          // 횡베기 수평 코일 정점: 등 뒤로 끌어당긴 칼끝 반짝 + 수평 감기 기류선
          const cx0 = 13, cy0 = 84;
          fx.hline(cx0 - 5, cy0, 11, P.soulHi);
          fx.vline(cx0, cy0 - 4, 9, P.steelHi);
          fx.px(cx0, cy0, P.white);
          fx.hline(16, 78, 18, P.steelHi);
          fx.hline(19, 89, 15, P.steelLt);
        }
        if (pose === 'horiz3') {
          // 횡베기 고속 스미어: 기사 허리 높이로 넓고 납작하게 쓸어내는 수평 반원 리본!
          drawEllipSmear(fx, 66, 80, 56, 18, 0.03, 17, -2.72, 0.08, 'horiz');
          fx.hline(94, 73, 24, P.white);
          fx.hline(98, 86, 22, P.soulHi);
        }
        if (pose === 'horiz4') {
          // 횡베기 회전 팔로우스루: 앞쪽 반원을 넓게 훑고 지나간 수평 충격 호 + 외곽 밀림 바람선!
          drawEllipSmear(fx, 64, 79, 55, 17, 0.02, 13, -0.82, 2.38, 'horiz');
          fx.hline(86, 70, 26, P.white);
          fx.hline(90, 77, 28, P.soulHi);
          fx.hline(84, 85, 22, P.steelHi);
          fx.px(116, 77, P.white);
          fx.px(112, 70, P.white);
        }
        if (pose === 'horiz5') {
          fx.hline(24, 68, 14, P.steelHi);
          fx.hline(20, 73, 12, P.white);
        }
        if (pose === 'heavy2') {
          // 3타 대참 도약 정점: 대형 황금-백금 십자 별빛 + 상승 기류!
          const cx0 = 31, cy0 = 10;
          fx.hline(cx0 - 7, cy0, 15, P.goldHi);
          fx.vline(cx0, cy0 - 5, 11, P.goldHi);
          fx.hline(cx0 - 4, cy0, 9, P.white);
          fx.vline(cx0, cy0 - 3, 7, P.white);
          fx.rect(cx0 - 1, cy0 - 1, 3, 3, P.white);
          fx.vline(cx0 + 22, cy0 + 14, 7, P.goldHi);
          fx.vline(cx0 - 6, cy0 + 18, 6, P.white);
        }
        if (pose === 'attack3' || pose === 'heavy3') {
          // 고속 스미어 초승달 리본 (fx 레이어에 외곽선 없이 날렵하고 선명하게!)
          const isH = pose === 'heavy3';
          const kp = KNIGHT_POSES[pose];
          const pivX = (ox + 28 + kp.lean) + kp.hilt[0] - 2;
          const pivY = (oy + kp.bob) + kp.hilt[1];
          drawSmearArc(fx, pivX, pivY, kp.bLen + (isH ? 9 : 6), isH ? 18 : 12, kp.smear[0], kp.smear[1], isH);
        }
        if (pose === 'attack4' || pose === 'heavy4' || pose === 'attack') {
          // 임팩트 지면 접촉 흙 파편 + 충격 섬광!
          const isH = pose === 'heavy4';
          const ix = isH ? 111 : 103, iy = 112;
          const bits = isH
            ? [[-10,-5],[-6,-11],[-2,-14],[4,-12],[8,-7],[-13,-2],[10,-3],[-4,-7],[6,-15]]
            : [[-7,-4],[-4,-8],[2,-9],[6,-5],[-9,-2],[7,-2]];
          for (let i = 0; i < bits.length; i++) {
            const [dx, dy] = bits[i];
            fx.rect(ix + dx, iy + dy, isH && i < 3 ? 2 : 1, isH && i < 3 ? 2 : 1, i % 3 === 0 ? P.white : (i % 2 ? P.dirtHi : P.goldHi));
          }
          fx.hline(ix - (isH ? 11 : 6), iy, isH ? 23 : 13, isH ? P.goldHi : P.steelHi);
          fx.hline(ix - (isH ? 7 : 4), iy - 1, isH ? 15 : 9, P.white);
          if (isH) {
            fx.hline(ix - 13, iy + 2, 27, P.oraLt);
            fx.vline(ix, iy - 13, 14, P.white);
          }
        }
        if (pose === 'attack5' || pose === 'heavy5') {
          // 반동 끌어올림 미세 상승 바람선
          fx.line(106, 90, 102, 78, P.steelHi);
          fx.line(110, 86, 107, 76, P.white);
        }
        if (pose === 'drink') {
          const plus = (cx0, cy0, c1, c2) => {
            fx.px(cx0, cy0, c1);
            fx.px(cx0 - 1, cy0, c2); fx.px(cx0 + 1, cy0, c2);
            fx.px(cx0, cy0 - 1, c2); fx.px(cx0, cy0 + 1, c2);
          };
          plus(12, 24, P.white, P.redHi);
          plus(44, 22, P.white, P.redLt);
          plus(42, 38, P.redHi, P.redLt);
          plus(10, 44, P.redHi, P.red);
        }
      },
      shadow
    );
  }

  // =========================================================================
  // 4. CLASS 2: ELF ARCHER (요정 궁수 — 56×72 base, 84×72 일반/손바꿔/속사 4프레임 + 준비, 120×72 3연발)
  // =========================================================================
  function drawArcherBody(p, pose, ox = 0) {
    const isSwitch = pose.startsWith('switch');
    const isQuick  = pose.startsWith('quick');
    const swStep   = isSwitch ? Number(pose.slice(6)) : 0; // 1=바꿔쥐기, 2=반대몸풀드로우, 3=스냅, 4=복귀
    const qkStep   = isQuick  ? Number(pose.slice(5)) : 0; // 1=낮은당김, 2=짧은풀드로우, 3=속사스냅, 4=복귀

    const isHalf   = pose === 'attack1';
    const isFull   = pose === 'attack' || pose === 'attack2' || pose === 'triple';
    const isSnap   = pose === 'attack3';
    const isRecov  = pose === 'attack4';
    const isReady  = pose === 'ready';
    const isShoot  = isHalf || isFull || isSnap || isRecov || isReady || isSwitch || isQuick;

    const bob =
      pose === 'idle2'  ? -1 :
      pose === 'walk1'  ? -1 :
      pose === 'walk2'  ? -2 :
      pose === 'walk3'  ? -1 :
      isFull            ?  1 :
      isSnap            ? -1 :
      swStep === 1      ? -1 :
      swStep === 2      ?  1 :
      swStep === 3      ? -1 :
      qkStep === 1      ?  5 :
      qkStep === 2      ?  6 :
      qkStep === 3      ?  5 :
      qkStep === 4      ?  2 : 0;

    const lean =
      isFull            ? -2 :
      isHalf            ? -1 :
      isRecov           ? -1 :
      isReady           ? -1 :
      swStep === 1      ?  1 :
      swStep === 2      ? -3 :
      swStep === 3      ?  1 :
      swStep === 4      ? -1 :
      qkStep === 1      ?  3 :
      qkStep === 2      ?  4 :
      qkStep === 3      ?  5 :
      qkStep === 4      ?  1 : 0;

    const cx = ox + 28 + lean;
    const y  = bob;
    const gnd = 64;
    const isBackTurn = swStep === 2 || swStep === 3; // 손 바꿔 쏘기 핵심: 몸을 반대로 틀어 등/어깨 너머로 사격!

    // 1) 등 뒤 가죽 화살통 + 붉은 깃 화살 4발 (몸을 반대로 틀면 반대쪽 어깨/허리 옆으로 이동!)
    if (!isBackTurn) {
      p.stamp([
        'w.w.w.w', '.r.r.r.', '..dWWd.', '...dWWd', '....dWW', '.....dW', '......d',
      ], { w: P.boneHi, r: P.redLt, W: P.wood, d: P.woodDk }, cx - 14, y + 18);
    }

    // 2) 백금발 포니테일 (손 바꿔 쏘기엔 반대편/위로 멋지게 휘날림, 속사엔 뒤로 낮게 뻗음)
    const tShift = pose === 'walk1' ? -3 : pose === 'walk3' ? 1 : pose === 'idle2' ? -1
      : isSnap ? -4 : isFull ? -2 : isRecov ? -1
      : swStep === 1 ? 3 : swStep === 2 ? -5 : swStep === 3 ? -7
      : qkStep >= 1 && qkStep <= 3 ? -5 : 0;
    if (swStep === 1) {
      // 회전하며 휘날리는 포니테일
      p.poly([
        [cx - 3, y + 16], [cx - 11, y + 14], [cx - 17, y + 22],
        [cx - 13, y + 26], [cx - 6, y + 21],
      ], P.hair);
      p.poly([[cx - 4, y + 16], [cx - 10, y + 15], [cx - 14, y + 20], [cx - 9, y + 20]], P.hairHi);
    } else if (isBackTurn) {
      // 몸을 반대로 틀어 뒤어깨에서 우아하게 흩날리는 포니테일
      p.poly([
        [cx - 5, y + 16], [cx - 13 + tShift * 0.4, y + 17], [cx - 21 + tShift * 0.5, y + 25],
        [cx - 16 + tShift * 0.4, y + 30], [cx - 9, y + 24], [cx - 3, y + 21],
      ], P.hair);
      p.poly([[cx - 6, y + 16], [cx - 13 + tShift * 0.4, y + 17], [cx - 18 + tShift * 0.4, y + 23], [cx - 11, y + 23]], P.hairHi);
      p.line(cx - 11, y + 21, cx - 18, y + 28, P.hairSh);
    } else {
      p.poly([
        [cx - 4, y + 17], [cx - 12 + tShift, y + 20], [cx - 18 + tShift, y + 32 - (qkStep >= 1 && qkStep <= 3 ? 5 : 0)],
        [cx - 13 + tShift, y + 35 - (qkStep >= 1 && qkStep <= 3 ? 5 : 0)], [cx - 8 + tShift, y + 27], [cx - 3, y + 23],
      ], P.hair);
      p.poly([
        [cx - 5, y + 17], [cx - 11 + tShift, y + 20], [cx - 15 + tShift, y + 28 - (qkStep >= 1 && qkStep <= 3 ? 3 : 0)], [cx - 11 + tShift, y + 27],
      ], P.hairHi);
      p.line(cx - 10 + tShift, y + 23, cx - 15 + tShift, y + 33 - (qkStep >= 1 && qkStep <= 3 ? 4 : 0), P.hairSh);
      p.line(cx - 8 + tShift, y + 25, cx - 12 + tShift, y + 34 - (qkStep >= 1 && qkStep <= 3 ? 4 : 0), P.hairDk);
    }

    // 3) 숲빛 비대칭 케이플릿 망토 (등 돌린 자세에서는 튜닉 위로 걸치므로 뒤 레이어 생략)
    const cShift = pose === 'walk1' ? -2 : pose === 'walk3' ? 1 : isSnap ? -3 : isFull ? -1 : qkStep >= 1 && qkStep <= 3 ? -5 : swStep === 1 ? -4 : 0;
    if (!isBackTurn) {
      p.poly([
        [cx - 5, y + 26], [cx - 15 + cShift, y + 30], [cx - 17 + cShift, y + 43 - (qkStep >= 1 && qkStep <= 3 ? 4 : 0)],
        [cx - 8 + cShift, y + 45 - (qkStep >= 1 && qkStep <= 3 ? 4 : 0)], [cx - 2, y + 36],
      ], P.leaf);
      p.poly([
        [cx - 6, y + 27], [cx - 14 + cShift, y + 31], [cx - 15 + cShift, y + 38 - (qkStep >= 1 && qkStep <= 3 ? 2 : 0)], [cx - 9 + cShift, y + 36],
      ], P.leafLt);
      p.line(cx - 16 + cShift, y + 42 - (qkStep >= 1 && qkStep <= 3 ? 4 : 0), cx - 8 + cShift, y + 44 - (qkStep >= 1 && qkStep <= 3 ? 4 : 0), P.goldLt);
    }

    // 4) 2-Bone 자연 관절 레인저 다리 + 황금 커프 가죽 장화 (키에 맞는 6.8+6.8 비율로 곧고 날렵하게!)
    const drawElfLeg = (hipX, hipY, footX, footY, isBack) => {
      const [kneeX, kneeY] = solve2Bone(hipX, hipY, footX, footY - 8, 6.8, 6.8, -1);
      p.shadedCapsule(hipX, hipY, kneeX, kneeY, 2.4, P.leaf, P.leafSh, P.leafDk, P.leafDk);
      p.shadedCapsule(kneeX, kneeY, footX, footY - 8, 2.1, P.leaf, P.leafSh, P.leafDk, P.leafDk);
      p.shadedCapsule(footX, footY - 9, footX, footY - 2, 2.5, isBack ? P.wood : P.woodHi, P.wood, P.woodSh, P.woodDk);
      p.hline(footX - 2, footY - 9, 5, P.goldLt);
      p.px(footX - 1, footY - 9, P.goldHi);
      p.rect(footX - 2, footY - 3, 6, 3, isBack ? P.woodSh : P.wood);
      p.hline(footX - 2, footY - 3, 5, isBack ? P.wood : P.woodHi);
      p.hline(footX - 2, footY, 7, P.woodDk);
    };

    const bx = ox + 28;
    if (pose === 'idle' || pose === 'idle2') {
      drawElfLeg(cx - 4, y + 43, bx - 5, gnd - 1, true);
      drawElfLeg(cx + 4, y + 43, bx + 5, gnd, false);
    } else if (pose === 'walk1') {
      drawElfLeg(cx - 3, y + 43, bx - 10, gnd - 2, true);
      drawElfLeg(cx + 4, y + 43, bx + 10, gnd, false);
    } else if (pose === 'walk2') {
      drawElfLeg(cx - 3, y + 43, bx - 2, gnd - 1, true);
      drawElfLeg(cx + 3, y + 43, bx + 3, gnd - 3, false);
    } else if (pose === 'walk3') {
      drawElfLeg(cx - 4, y + 43, bx + 8, gnd, true);
      drawElfLeg(cx + 3, y + 43, bx - 9, gnd - 2, false);
    } else if (pose === 'walk4') {
      drawElfLeg(cx - 3, y + 43, bx - 4, gnd - 1, true);
      drawElfLeg(cx + 3, y + 43, bx + 4, gnd, false);
    } else if (isQuick) {
      // 속사 자세: 낮게 웅크린 넓은 사냥꾼 스탠스!
      const sp = qkStep === 4 ? 10 : (qkStep === 2 || qkStep === 3 ? 14 : 13);
      drawElfLeg(cx - 4, y + 43, bx - sp, gnd - 1, true);
      drawElfLeg(cx + 4, y + 43, bx + sp, gnd, false);
    } else if (isSwitch) {
      // 손 바꿔 쏘기: 멋 부리는 엇갈림 피벗 스탠스!
      if (swStep === 1) {
        drawElfLeg(cx - 2, y + 43, bx - 5, gnd - 2, true);
        drawElfLeg(cx + 3, y + 43, bx + 6, gnd, false);
      } else if (isBackTurn) {
        drawElfLeg(cx + 3, y + 43, bx + 11, gnd - 1, true);
        drawElfLeg(cx - 4, y + 43, bx - 10, gnd, false);
      } else {
        drawElfLeg(cx - 4, y + 43, bx - 8, gnd - 1, true);
        drawElfLeg(cx + 4, y + 43, bx + 8, gnd, false);
      }
    } else {
      // 사격·준비: 안정적인 레인저 스탠스 (연사 중 발이 흔들리지 않음!)
      const spread = isFull || isSnap ? 10 : 8;
      drawElfLeg(cx - 4, y + 43, bx - spread, gnd - 1, true);
      drawElfLeg(cx + 4, y + 43, bx + spread, gnd, false);
    }

    // 5) 상체: 숲빛 레인저 튜닉 + 대각 가죽 흉대 + 황금 버클 (반대 몸틀기 시 등판/어깨 케이플릿 표현!)
    if (isBackTurn) {
      // 반대편으로 몸을 틀어 등판과 비대칭 숲빛 케이플릿이 앞쪽으로 드러남!
      p.stamp([
        '....gLLLLg....',
        '...LLGGGGgg...',
        '..LLGGGGGggg..',
        '..LGGGGGGggg..',
        '..LGGGGGGggg..',
        '...GGGGGGgg...',
        '...GGGGGGgg...',
        '...wwWGGWww...',
        '..LLGGGGGGgg..',
        '..LLGGGGGGgg..',
        '.LLLGGGGGGGgg.',
        '.LLGGg..gGGgg.',
        '.LGgg....ggg..',
        '.ggg......gg..',
      ], {
        L: P.leafLt, G: P.leaf, g: P.leafSh, w: P.wood, W: P.woodHi
      }, cx - 7, y + 27);
      // 등판을 사선으로 가로지르는 숲빛 케이플릿 + 황금 깃 + 등 뒤 화살통!
      p.poly([
        [cx - 6, y + 27], [cx + 5, y + 27], [cx + 3, y + 38],
        [cx - 9, y + 42], [cx - 14 - (swStep === 3 ? 3 : 0), y + 36],
      ], P.leaf);
      p.poly([[cx - 5, y + 27], [cx + 3, y + 28], [cx - 3, y + 36], [cx - 10, y + 35]], P.leafLt);
      p.line(cx - 13 - (swStep === 3 ? 3 : 0), y + 36, cx - 8, y + 41, P.goldLt);
      // 등 위 화살통 (반대 몸틀기라 선명하게 보임!)
      p.stamp([
        'w.w.w', '.r.r.', '.dWWd', '..dWW', '...dW',
      ], { w: P.boneHi, r: P.redLt, W: P.wood, d: P.woodDk }, cx - 8, y + 22);
    } else {
      p.stamp([
        '....gLLLLg....',
        '...LLGGGGgg...',
        '..LLGGwGGGgg..',
        '..LGGGwGGGGg..',
        '..LGGGGwGGGg..',
        '...GGGGwGGg...',
        '...wGGGGwgg...',
        '...wwWGGWww...',
        '..LLGGGGGGgg..',
        '..LLGGGGGGgg..',
        '.LLLGGLLGGGgg.',
        '.LLGGg..gGGgg.',
        '.LGgg....ggg..',
        '.ggg......gg..',
      ], {
        L: P.leafLt, G: P.leaf, g: P.leafSh, w: P.wood, W: P.woodHi
      }, cx - 7, y + 27);
      p.rect(cx - 1, y + 34, 3, 2, P.goldLt);
      p.px(cx, y + 34, P.goldHi);
      p.px(cx - 2, y + 29, P.goldHi);
      p.line(cx - 6, y + 39, cx - 3, y + 39, P.goldLt);
      p.line(cx + 3, y + 39, cx + 5, y + 39, P.gold);
    }

    // 6) 얼굴: 뾰족 귀 + 백금발 + 서클릿 + 눈매 (반대 몸틀기엔 어깨 너머로 곁눈질하는 쿨한 시선!)
    const hx = cx - 7, hy = y + 12 + (qkStep >= 1 && qkStep <= 3 ? 1 : 0);
    p.stamp([
      '.....HHHHhh.....',
      '...HHHhhhhhh....',
      '..HHhhhsssshh...',
      '..HHhsssssssh...',
      '..Hhsssssssshh..',
      '...hsssssssssh..',
      '...ssssssssss...',
      '....ssssssss....',
      '.....ssssss.....',
      '......ssss......',
    ], { H: P.hairHi, h: P.hair, s: P.skin }, hx, hy);
    p.stamp(['PPPs.', '.Ppp.'], { P: P.skinHi, p: P.skinSh, s: P.skin }, hx - 2, hy + 4);
    p.stamp(['.sPPP', '.ppP.'], { P: P.skinHi, p: P.skinSh, s: P.skin }, hx + 11, hy + 4);
    p.hline(hx + 3, hy + 3, 10, P.leaf);
    p.hline(hx + 4, hy + 3, 4, P.leafLt);
    p.px(hx + 8, hy + 3, P.goldHi); p.px(hx + 8, hy + 2, P.white);
    p.px(hx + 3, hy + 4, P.hairSh); p.px(hx + 11, hy + 4, P.hairSh);
    if (isBackTurn) {
      // 등 돌린 채 오른쪽 적을 향해 멋지게 곁눈질 + 흩날리는 옆머리
      p.vline(hx + 3, hy + 4, 5, P.hair);
      p.vline(hx + 4, hy + 5, 4, P.hairHi);
      p.hline(hx + 7, hy + 5, 2, P.hairDk); p.hline(hx + 10, hy + 5, 2, P.hairDk);
      p.rect(hx + 8, hy + 6, 2, 2, P.ink); p.rect(hx + 11, hy + 6, 2, 2, P.ink);
      p.px(hx + 9, hy + 6, P.goldHi); p.px(hx + 12, hy + 6, P.leafHi);
      p.px(hx + 10, hy + 8, P.skinBlush);
    } else {
      p.hline(hx + 5, hy + 5, 2, P.hairDk); p.hline(hx + 9, hy + 5, 2, P.hairDk);
      p.rect(hx + 6, hy + 6, 2, 2, P.ink); p.rect(hx + 10, hy + 6, 2, 2, P.ink);
      p.px(hx + 6, hy + 6, P.leafHi); p.px(hx + 10, hy + 6, P.leafHi);
      p.px(hx + 5, hy + 8, P.skinBlush); p.px(hx + 11, hy + 8, P.skinBlush);
      p.px(hx + 8, hy + 9, P.skinSh);
    }

    // 7) 리커브 장궁 & 2-Bone 자연 팔동작 (숲빛 소매 + 가죽 팔보호대 대비로 머리카락과 뚜렷하게 분리!)
    const drawRecurveBow = (bx0, by0, flex = 0, tiltY = 0, cantX = 0) => {
      const topX = bx0 - 4 - flex + cantX, topY = by0 - 18 + Math.round(flex * 0.55) + tiltY;
      const botX = bx0 - 4 - flex - cantX, botY = by0 + 18 - Math.round(flex * 0.55) + tiltY;
      const ctrlX = bx0 + 8, ctrlY = by0 + tiltY;
      for (let i = 0; i <= 40; i++) {
        const t = i / 40, mt = 1 - t;
        const x = mt * mt * topX + 2 * mt * t * ctrlX + t * t * botX;
        const y0 = mt * mt * topY + 2 * mt * t * ctrlY + t * t * botY;
        p.ellipse(x, y0, 1.15, 1.15, t > 0.65 ? P.woodSh : P.wood);
        p.px(x - 1, y0, P.woodHi);
      }
      p.rect(topX - 2, topY - 1, 3, 2, P.goldHi);
      p.rect(botX - 2, botY, 3, 2, P.goldLt);
      p.rect(bx0 + 2, by0 - 2 + tiltY, 3, 5, P.gold);
      p.vline(bx0 + 2, by0 - 2 + tiltY, 4, P.goldHi);
      return { topX: topX - 1, topY, botX: botX - 1, botY };
    };

    const drawElfArm = (sx, sy, tx, ty, bendSign, bracer = true) => {
      const [ex, ey] = solve2Bone(sx, sy, tx, ty, 8.5, 8.5, bendSign);
      p.shadedCapsule(sx, sy, ex, ey, 1.9, P.leafLt, P.leaf, P.leafSh, P.leafDk);
      p.shadedCapsule(ex, ey, tx, ty, 1.8, bracer ? P.woodHi : P.boneHi, bracer ? P.wood : P.bone, P.woodSh, P.woodDk);
      p.ellipse(tx, ty, 1.9, 1.9, P.skin);
    };

    if (isSwitch) {
      // B-1. 손 바꿔 쏘기 (switch1~4): 반대 손으로 활을 옮겨 쥐고 몸을 반대로 틀어 멋지게 사격! (100% 자연 팔길이 유지!)
      if (swStep === 1) {
        // 1. 활 바꿔 쥐기(플립): 몸을 틀면서 활을 머리·가슴 앞에서 반대 손으로 넘겨 잡음!
        const bowX = cx + 11, bowY = y + 24;
        drawElfArm(cx - 5, y + 29, bowX - 1, bowY + 3, 1, true);
        const { topX, topY, botX, botY } = drawRecurveBow(bowX, bowY, 0.5, -2, -5);
        p.line(topX, topY + 1, botX, botY - 1, P.goldHi);
        drawElfArm(cx + 5, y + 28, bowX + 2, bowY - 1, -1, true);
      } else if (swStep === 2) {
        // 2. 반대 손 풀드로우: 등을 돌린 채 반대쪽(오른편) 팔로 활을 역경사(-5px)로 멋지게 잡고, 반대 팔로 시위 당김!
        const bowX = cx + 20, bowY = y + 26;
        const pullX = cx - 4, pullY = y + 26;
        // 뒤쪽(시위 당기는) 팔 + 황금-비취 빛 활시위
        drawElfArm(cx - 5, y + 28, pullX, pullY, -1, true);
        const { topX, topY, botX, botY } = drawRecurveBow(bowX, bowY, 4.3, -1, -5);
        p.line(topX, topY + 1, pullX, pullY, P.goldHi);
        p.line(botX, botY - 1, pullX, pullY, P.goldHi);
        // 메긴 화살 (황금-비취 빛 강조)
        const tipX = bowX + 13;
        p.hline(pullX, pullY, tipX - pullX, P.boneHi);
        p.hline(pullX, pullY + 1, 5, P.goldLt);
        p.hline(pullX, pullY - 1, 5, P.redLt);
        p.px(tipX, pullY, P.white);
        p.px(tipX - 1, pullY - 1, P.goldHi);
        p.px(tipX - 1, pullY + 1, P.goldHi);
        p.px(tipX + 1, pullY, P.leafHi);
        // 등 돌린 쪽 앞어깨(cx+5)에서 뻗는 반대 손이 활대를 전경에서 파지 (거리 17px — 팔 비율 완벽!)
        drawElfArm(cx + 5, y + 28, bowX + 2, bowY - 1, 1, true);
      } else if (swStep === 3) {
        // 3. 반대 손 발사 스냅: 활을 멋지게 역경사로 젖히며 화려하게 릴리즈!
        const bowX = cx + 21, bowY = y + 25;
        drawElfArm(cx - 5, y + 28, cx - 12, y + 25, -1, true);
        const { topX, topY, botX, botY } = drawRecurveBow(bowX, bowY, 0, -2, -7);
        p.line(topX, topY + 1, topX + 3, bowY - 1, P.white);
        p.line(botX, botY - 1, topX + 3, bowY - 1, P.white);
        p.line(topX, topY + 1, topX - 1, bowY - 1, P.goldHi);
        p.line(botX, botY - 1, topX - 1, bowY - 1, P.goldHi);
        drawElfArm(cx + 5, y + 28, bowX + 2, bowY - 2, 1, true);
      } else {
        // 4. 활 되돌려 잡기 복귀: 정면 스탠스로 자연 복귀 (attack1/ready 연결)
        const bowX = cx + 18, bowY = y + 29;
        drawElfArm(cx + 5, y + 29, bowX + 2, bowY, 1, true);
        const { topX, topY, botX, botY } = drawRecurveBow(bowX, bowY, 0, 0, -1);
        p.line(topX, topY + 1, botX, botY - 1, P.bone);
        drawElfArm(cx - 5, y + 29, cx + 4, y + 30, 1, true);
      }
    } else if (isQuick) {
      // B-2. 속사 자세 (quick1~4): 몸을 깊게 낮추고 짧고 빠르게 당겨 쏘는 헌터 속사!
      const bowX = qkStep === 3 ? cx + 21 : qkStep === 2 ? cx + 19 : qkStep === 1 ? cx + 18 : cx + 19;
      const bowY = qkStep === 4 ? y + 29 : y + 31;
      const flex = qkStep === 2 ? 3.2 : qkStep === 1 ? 1.8 : 0;
      const cant = qkStep === 4 ? 0 : 4; // 속사 시 활을 살짝 앞으로 기울여 빠른 조준!
      drawElfArm(cx + 5, y + 29, bowX + 2, bowY, 1, true);
      const { topX, topY, botX, botY } = drawRecurveBow(bowX, bowY, flex, 0, cant);
      if (qkStep === 1 || qkStep === 2) {
        // 짧고 콤팩트한 당김 (일반 풀드로우 cx-3보다 훨씬 앞쪽인 cx+4~+7!)
        const pullX = qkStep === 2 ? cx + 4 : cx + 7;
        const pullY = y + 31;
        p.line(topX, topY + 1, pullX, pullY, P.boneHi);
        p.line(botX, botY - 1, pullX, pullY, P.boneHi);
        drawElfArm(cx - 4, y + 29, pullX, pullY, -1, true);
        const tipX = bowX + (qkStep === 2 ? 12 : 9);
        p.hline(pullX, pullY, tipX - pullX, P.boneHi);
        p.hline(pullX, pullY + 1, 4, P.redLt);
        p.hline(pullX, pullY - 1, 4, P.redLt);
        p.px(tipX, pullY, P.white);
        p.px(tipX - 1, pullY - 1, P.soulHi);
        p.px(tipX - 1, pullY + 1, P.soulHi);
        p.px(tipX + 1, pullY, P.leafHi);
      } else if (qkStep === 3) {
        // 속사 발사 스냅: 반동을 최소화하고 곧바로 다음 화살을 뽑을 듯한 짧은 릴리즈!
        p.line(topX, topY + 1, topX + 3, bowY, P.white);
        p.line(botX, botY - 1, topX + 3, bowY, P.white);
        drawElfArm(cx - 4, y + 29, cx - 3, y + 30, -1, true);
      } else {
        p.line(topX, topY + 1, botX, botY - 1, P.bone);
        drawElfArm(cx - 5, y + 29, cx + 2, y + 30, 1, true);
      }
    } else if (isShoot) {
      const bowX = isSnap ? cx + 23 : isFull ? cx + 22 : isHalf ? cx + 20 : isRecov ? cx + 19 : cx + 17;
      const bowY = isSnap ? y + 26 : isFull ? y + 28 : isHalf ? y + 28 : isRecov ? y + 29 : y + 30;
      const flex = pose === 'triple' ? 5 : isFull ? 4.2 : isHalf ? 2.0 : 0;
      const tiltY = isSnap ? -1 : 0;

      // 앞팔(활 쥔 팔)
      drawElfArm(cx + 5, y + 29, bowX + 2, bowY, 1, true);
      const { topX, topY, botX, botY } = drawRecurveBow(bowX, bowY, flex, tiltY);

      if (isHalf || isFull) {
        const pullX = isFull ? cx - 3 : cx + 4;
        const pullY = isFull ? y + 27 : y + 28;
        p.line(topX, topY + 1, pullX, pullY, P.boneHi);
        p.line(botX, botY - 1, pullX, pullY, P.boneHi);
        // 뒷팔: 팔꿈치가 자연스럽게 뒤-위로 꺾여 뺨 옆으로 시위를 당김
        drawElfArm(cx - 5, y + 28, pullX, pullY, -1, true);
        // 메긴 화살
        const tipX = bowX + (isFull ? 12 : 9);
        p.hline(pullX, pullY, tipX - pullX, P.boneHi);
        p.hline(pullX, pullY + 1, 5, P.redLt);
        p.hline(pullX, pullY - 1, 5, P.redLt);
        p.px(tipX, pullY, P.white);
        p.px(tipX - 1, pullY - 1, P.leafHi);
        p.px(tipX - 1, pullY + 1, P.leafHi);
        p.px(tipX + 1, pullY, P.leafHi);
      } else if (isSnap) {
        // 발사 스냅: 진동하는 활시위 잔상 + 자연스럽게 뒤로 풀린 팔꿈치!
        p.line(topX, topY + 1, topX + 3, bowY, P.white);
        p.line(botX, botY - 1, topX + 3, bowY, P.white);
        p.line(topX, topY + 1, topX - 1, bowY, P.bone);
        p.line(botX, botY - 1, topX - 1, bowY, P.bone);
        drawElfArm(cx - 5, y + 28, cx - 10, y + 26, -1, true);
      } else {
        // 복귀(attack4) / 전투 준비(ready): 활시위 안정 + 뒷손이 시위/화살로 자연스레 이동
        p.line(topX, topY + 1, botX, botY - 1, P.bone);
        const rhX = isReady ? cx + 6 : cx + 1;
        const rhY = isReady ? y + 31 : y + 30;
        drawElfArm(cx - 5, y + 29, rhX, rhY, 1, true);
      }
    } else {
      const bShift = (pose === 'walk1' || pose === 'walk3') ? 1 : (pose === 'walk2' ? -1 : 0);
      drawElfArm(cx - 6, y + 29, cx - 9, y + 39 - bShift, 1, false);
      drawElfArm(cx + 6, y + 29, cx + 13, y + 36 + bShift, 1, true);
      const bowX = cx + 12, bowY = y + 35 + bShift;
      const { topX, topY, botX, botY } = drawRecurveBow(bowX, bowY, 0, 0);
      p.line(topX, topY + 1, botX, botY - 1, P.bone);
    }
  }

  function makeArcher(pose) {
    const isTriple = pose === 'triple';
    const isShoot  = pose === 'attack' || pose.startsWith('attack') || pose.startsWith('switch') || pose.startsWith('quick') || pose === 'ready';
    const w = isTriple ? 120 : (isShoot ? 84 : 56);
    const h = 72;
    const shadow = pose.startsWith('quick') && pose !== 'quick4' ? [29, 64, 13.6, 4.4] : [28, 64, 11.8, 4.2];

    return makeSprite(
      w, h,
      (p) => drawArcherBody(p, pose, 0),
      (fx) => {
        if (pose === 'attack1') {
          fx.px(56, 28, P.leafHi);
          fx.px(57, 28, P.white);
        }
        if (pose === 'attack' || pose === 'attack2') {
          // 풀드로우 화살촉 바람 기운 반짝!
          fx.hline(58, 27, 7, P.leafHi);
          fx.vline(61, 24, 7, P.leafHi);
          fx.px(61, 27, P.white);
          fx.px(56, 25, P.soulLt);
          fx.px(56, 29, P.soulLt);
        }
        if (pose === 'attack3') {
          // 발사 스냅: 바람 충격 고리 + 활시위 섬광!
          fx.line(54, 17, 58, 22, P.leafHi);
          fx.vline(58, 22, 9, P.white);
          fx.line(58, 30, 54, 35, P.leafHi);
          fx.hline(60, 26, 14, P.white);
          fx.hline(58, 24, 10, P.leafHi);
          fx.hline(58, 28, 10, P.soulLt);
        }
        // v0.13 손 바꿔 쏘기 FX (플립 회전 반짝 → 황금-비취 조준 별빛 → 화려한 트윈 스냅!)
        if (pose === 'switch1') {
          fx.line(36, 15, 45, 19, P.goldHi);
          fx.line(44, 36, 36, 40, P.leafHi);
          fx.px(45, 19, P.white); fx.px(36, 40, P.white);
        }
        if (pose === 'switch2') {
          const sx = 60, sy = 27;
          fx.hline(sx - 5, sy, 11, P.goldHi);
          fx.vline(sx, sy - 5, 11, P.goldHi);
          fx.line(sx - 3, sy - 3, sx + 3, sy + 3, P.leafHi);
          fx.line(sx - 3, sy + 3, sx + 3, sy - 3, P.leafHi);
          fx.px(sx, sy, P.white);
        }
        if (pose === 'switch3') {
          fx.line(54, 14, 60, 20, P.goldHi);
          fx.vline(60, 20, 10, P.white);
          fx.line(60, 29, 54, 35, P.goldHi);
          fx.hline(61, 24, 17, P.white);
          fx.hline(59, 22, 13, P.goldHi);
          fx.hline(59, 26, 13, P.leafHi);
          fx.px(74, 21, P.white); fx.px(72, 28, P.goldHi);
        }
        if (pose === 'switch4') {
          fx.px(50, 28, P.goldHi); fx.px(51, 28, P.white);
        }
        // v0.13 속사 자세 FX (낮은 고속 기류선 + 날카로운 속사 스냅!)
        if (pose === 'quick1') {
          fx.hline(10, 32, 8, P.soulLt);
          fx.hline(12, 40, 7, P.leafHi);
        }
        if (pose === 'quick2') {
          const sx = 64, sy = 37;
          fx.hline(sx - 4, sy, 9, P.soulHi);
          fx.vline(sx, sy - 3, 7, P.leafHi);
          fx.px(sx, sy, P.white);
          fx.hline(10, 34, 10, P.leafHi);
        }
        if (pose === 'quick3') {
          fx.hline(61, 35, 19, P.white);
          fx.hline(58, 33, 15, P.soulHi);
          fx.hline(58, 37, 15, P.leafHi);
          fx.line(56, 27, 60, 32, P.soulHi);
          fx.line(60, 38, 56, 43, P.leafHi);
          fx.hline(8, 36, 11, P.white);
        }
        if (pose === 'triple') {
          fx.line(55, 13, 60, 19, P.leafHi);
          fx.vline(60, 19, 16, P.white);
          fx.line(60, 35, 55, 41, P.leafHi);
          fx.line(57, 16, 61, 21, P.soulLt);
          fx.line(61, 33, 57, 38, P.soulLt);

          const drawWindArrow = (x0, y0, x1, y1) => {
            fx.line(x0 - 16, y0 + Math.sign(y0 - y1) * 2, x0 + 2, y0, P.leaf);
            fx.line(x0 - 10, y0, x1 - 4, y1, P.leafLt);
            fx.line(x0 - 4, y0, x1 - 1, y1, P.boneHi);
            fx.px(x1 - 2, y1 - 1, P.leafHi); fx.px(x1 - 2, y1 + 1, P.leafHi);
            fx.px(x1 - 1, y1 - 1, P.white);  fx.px(x1 - 1, y1 + 1, P.white);
            fx.px(x1, y1, P.white);          fx.px(x1 + 1, y1, P.soulHi);
          };

          drawWindArrow(74, 21, 108, 12);
          drawWindArrow(80, 27, 116, 27);
          drawWindArrow(74, 33, 108, 42);

          fx.hline(62, 22, 8, P.soulLt); fx.hline(64, 32, 8, P.leafHi);
          fx.px(92, 13, P.white); fx.px(98, 41, P.leafHi);
          fx.px(110, 23, P.white); fx.px(108, 31, P.soulHi);
        }
      },
      shadow
    );
  }

  // =========================================================================
  // 5. CLASS 3: SUMMONER MAGE (소환 법사 — 56×72 base, 80×76 4프레임 기본 시전, 100×92 소환)
  // =========================================================================
  function drawMageBody(p, pose, ox = 0, oy = 0) {
    const isSummon = pose === 'summon' || pose === 'summon2';
    const isCast1  = pose === 'attack1';
    const isCast2  = pose === 'attack' || pose === 'attack2';
    const isCast3  = pose === 'attack3';
    const isCast4  = pose === 'attack4';
    const isReady  = pose === 'ready';
    const isAtk    = isCast1 || isCast2 || isCast3 || isCast4;

    const bob =
      pose === 'idle2'  ? -1 :
      pose === 'walk1'  ? -1 :
      pose === 'walk2'  ? -2 :
      pose === 'walk3'  ? -1 :
      pose === 'summon2'? -1 :
      isCast1           ?  1 :
      isCast3           ? -1 : 0;

    const lean = isCast1 ? -2 : isCast2 ? 3 : isCast3 ? 2 : isReady ? 1 : 0;
    const cx = ox + 28 + lean;
    const y  = oy + bob;
    const gnd = oy + 64;

    // 1) 마법 구두
    const bx = ox + 28;
    const drawShoe = (sx, sy) => {
      p.rect(sx - 2, sy - 3, 6, 3, P.woodDk);
      p.hline(sx - 1, sy - 3, 4, P.wood);
      p.px(sx + 3, sy - 1, P.goldLt);
    };
    if (pose === 'walk1') {
      drawShoe(bx - 7, gnd - 1); drawShoe(bx + 7, gnd);
    } else if (pose === 'walk3') {
      drawShoe(bx + 5, gnd); drawShoe(bx - 6, gnd - 2);
    } else if (isSummon || isAtk || isReady) {
      drawShoe(bx - 6, gnd - 1); drawShoe(bx + 7, gnd);
    } else {
      drawShoe(bx - 5, gnd - 1); drawShoe(bx + 5, gnd);
    }

    // 2) 미드나잇 인디고 롱 로브 + 중앙 황금 스톨
    const hemSway = pose === 'walk1' ? -2 : pose === 'walk3' ? 2 : pose === 'idle2' ? -1 : isCast1 ? -2 : isCast2 || isCast3 ? 2 : 0;
    const flare = isSummon ? 4 : (isAtk ? 2 : 0);
    p.poly([
      [cx - 8, y + 36], [cx + 8, y + 36],
      [cx + 12 + flare + hemSway, y + 61], [cx - 12 - flare + hemSway, y + 61],
    ], P.mage);
    p.poly([
      [cx - 8, y + 36], [cx - 3, y + 36],
      [cx - 5 - flare + hemSway, y + 60], [cx - 12 - flare + hemSway, y + 60],
    ], P.mageLt);
    p.poly([
      [cx + 4, y + 36], [cx + 8, y + 36],
      [cx + 12 + flare + hemSway, y + 60], [cx + 6 + flare + hemSway, y + 60],
    ], P.mageSh);
    p.line(cx - 5, y + 40, cx - 7 - flare + hemSway, y + 59, P.mageDk);
    p.line(cx + 5, y + 40, cx + 8 + flare + hemSway, y + 59, P.mageDk);
    p.hline(cx - 12 - flare + hemSway, y + 59, 25 + flare * 2, P.goldLt);
    p.hline(cx - 12 - flare + hemSway, y + 60, 25 + flare * 2, P.goldSh);
    p.hline(cx - 11 - flare + hemSway, y + 61, 23 + flare * 2, P.mageDk);

    p.rect(cx - 2, y + 36, 5, 23, P.mageDk);
    p.vline(cx - 2, y + 36, 23, P.goldLt);
    p.vline(cx + 2, y + 36, 23, P.gold);
    p.vline(cx, y + 38, 19, P.goldHi);
    p.px(cx, y + 42, P.soulHi); p.px(cx, y + 48, P.soulLt); p.px(cx, y + 54, P.soulHi);

    // 3) 상체 맨틀 + 마도서
    p.stamp([
      '....GGGGGGGGGG....',
      '...GLLMMMMMMDDG...',
      '..GGLLMMMMMMDDGG..',
      '.GGLLMMGGGGMMDDGG.',
      '.GLLMMGssssGMMDDR.',
      '..LLMMMGGGGMMMD...',
      '...LMMMMGGMMMMD...',
      '...GGGGGGGGGGGG...',
      '...gGGgssssgGGg...',
    ], {
      L: P.mageLt, M: P.mage, D: P.mageSh, R: P.mageDk,
      G: P.goldLt, g: P.goldSh, s: P.soulLt
    }, cx - 9, y + 26);
    p.rect(cx - 9, y + 35, 5, 7, P.woodSh);
    p.rect(cx - 8, y + 35, 4, 6, P.wood);
    p.hline(cx - 8, y + 35, 4, P.goldLt);
    p.px(cx - 7, y + 38, P.soulHi);

    // 4) 반-후드 + 얼굴
    const hx = cx - 8, hy = y + 10;
    p.stamp([
      '.....LLLLMM.....',
      '...LLLMMMMMMD...',
      '..LLMMMMMMMMDD..',
      '.LLMMhhhhhhMMDD.',
      '.LMMhhsssshhMDD.',
      '.LMhhsssssshhMD.',
      '.MMhsssssssssDM.',
      '.MMGssssssssGDM.',
      '..MMGssssssGDD..',
      '...MGGssssGGD...',
      '....GGGGGGGG....',
    ], {
      L: P.mageLt, M: P.mage, D: P.mageSh, h: P.mageHi, s: P.skin, G: P.goldLt
    }, hx, hy + 4);
    p.stamp(['..LLMM..', '.LLMMMD.', 'LLMMMMD.'], { L: P.mageLt, M: P.mage, D: P.mageSh }, hx + 4, hy + 1);
    p.px(hx + 7, hy + 5, P.goldHi);
    p.hline(hx + 5, hy + 10, 2, P.mageDk); p.hline(hx + 10, hy + 10, 2, P.mageDk);
    p.px(hx + 6, hy + 11, P.soulHi); p.px(hx + 7, hy + 11, P.white);
    p.px(hx + 10, hy + 11, P.soulHi); p.px(hx + 11, hy + 11, P.white);
    p.px(hx + 5, hy + 12, P.skinSh); p.px(hx + 8, hy + 13, P.skinSh);

    // 5) 넓은 소매 + 초승달 영혼구 지팡이
    const drawCrescentStaff = (bx0, by0, tx0, ty0, orbGlow = false) => {
      p.thickLine(bx0, by0, tx0, ty0, 1.3, P.wood);
      p.line(bx0 - 1, by0, tx0 - 1, ty0, P.woodHi);
      p.line(bx0 + 1, by0, tx0 + 1, ty0, P.woodDk);
      const ox0 = Math.round(tx0), oy0 = Math.round(ty0 - 3);
      p.stamp([
        'H.....H', 'G.....G', 'G..O..G', '.G.O.G.', '..GGG..', '...g...',
      ], { H: P.goldHi, G: P.goldLt, g: P.goldSh, O: orbGlow ? P.white : P.soulHi }, ox0 - 3, oy0 - 3);
      p.ellipse(ox0, oy0 - 1, orbGlow ? 2.6 : 2.0, orbGlow ? 2.6 : 2.0, P.soulLt);
      p.px(ox0, oy0 - 1, P.white);
      p.px(ox0 - 1, oy0 - 2, P.soulHi);
    };

    if (isSummon) {
      p.poly([[cx - 8, y + 29], [cx - 16, y + 21], [cx - 19, y + 26], [cx - 11, y + 36]], P.mageLt);
      p.line(cx - 16, y + 21, cx - 19, y + 26, P.goldLt);
      p.ellipse(cx - 17, y + 19, 2.0, 2.0, P.skin);
      p.poly([[cx + 8, y + 28], [cx + 15, y + 14], [cx + 19, y + 19], [cx + 12, y + 34]], P.mage);
      p.line(cx + 15, y + 14, cx + 19, y + 19, P.goldLt);
      p.ellipse(cx + 14, y + 13, 2.1, 2.1, P.skin);
      const stLift = pose === 'summon2' ? -2 : 0;
      drawCrescentStaff(cx + 13, y + 38 + stLift, cx + 15, y - 3 + stLift, true);
    } else if (isCast1) {
      // 1. 마력 모으기: 지팡이를 몸 쪽으로 당기고 왼손으로 마력을 모음
      p.poly([[cx - 8, y + 29], [cx - 14, y + 32], [cx - 12, y + 37], [cx - 6, y + 34]], P.mageLt);
      p.ellipse(cx - 14, y + 33, 1.9, 1.9, P.skin);
      p.poly([[cx + 8, y + 29], [cx + 13, y + 26], [cx + 13, y + 34], [cx + 7, y + 34]], P.mage);
      p.line(cx + 13, y + 26, cx + 13, y + 34, P.goldLt);
      p.ellipse(cx + 14, y + 28, 2.0, 2.0, P.skin);
      drawCrescentStaff(cx + 15, y + 54, cx + 12, y + 14, true);
    } else if (isCast2) {
      // 2. 시전 내밀기 (스미어): 지팡이를 앞으로 힘차게 내질러 발사!
      p.poly([[cx - 8, y + 29], [cx - 15, y + 34], [cx - 11, y + 39], [cx - 6, y + 34]], P.mageLt);
      p.ellipse(cx - 14, y + 36, 1.9, 1.9, P.skin);
      p.poly([[cx + 8, y + 28], [cx + 19, y + 26], [cx + 18, y + 34], [cx + 8, y + 34]], P.mage);
      p.line(cx + 19, y + 26, cx + 18, y + 34, P.goldLt);
      p.ellipse(cx + 20, y + 28, 2.0, 2.0, P.skin);
      drawCrescentStaff(cx + 5, y + 52, cx + 29, y + 17, true);
    } else if (isCast3) {
      // 3. 발사 잔광 (후속 동작): 끝까지 뻗은 지팡이 + 왼손 펼쳐 마력 방출
      p.poly([[cx - 8, y + 29], [cx - 16, y + 29], [cx - 14, y + 35], [cx - 6, y + 34]], P.mageLt);
      p.ellipse(cx - 16, y + 31, 1.9, 1.9, P.skin);
      p.poly([[cx + 8, y + 28], [cx + 20, y + 28], [cx + 19, y + 35], [cx + 8, y + 34]], P.mage);
      p.line(cx + 20, y + 28, cx + 19, y + 35, P.goldLt);
      p.ellipse(cx + 21, y + 30, 2.0, 2.0, P.skin);
      drawCrescentStaff(cx + 6, y + 53, cx + 31, y + 20, true);
    } else if (isCast4 || isReady) {
      // 4. 거두기 / 시전 준비: 지팡이를 부드럽게 세워 다음 시전과 연결!
      p.poly([[cx - 8, y + 30], [cx - 13, y + 36], [cx - 9, y + 39], [cx - 5, y + 33]], P.mageLt);
      p.ellipse(cx - 12, y + 37, 1.8, 1.8, P.skin);
      p.poly([[cx + 8, y + 29], [cx + 16, y + 31], [cx + 14, y + 38], [cx + 7, y + 35]], P.mage);
      p.line(cx + 16, y + 31, cx + 14, y + 38, P.goldLt);
      p.ellipse(cx + 17, y + 33, 2.0, 2.0, P.skin);
      drawCrescentStaff(cx + 11, y + 56, cx + 21, y + 17, isCast4);
    } else {
      const stY = (pose === 'walk1' || pose === 'walk3') ? -1 : (pose === 'walk2' ? -2 : 0);
      p.poly([[cx - 8, y + 30], [cx - 12, y + 40], [cx - 7, y + 41], [cx - 5, y + 32]], P.mageLt);
      p.ellipse(cx - 10, y + 41, 1.8, 1.8, P.skin);
      p.poly([[cx + 8, y + 30 + stY], [cx + 14, y + 36 + stY], [cx + 12, y + 42 + stY], [cx + 7, y + 36 + stY]], P.mage);
      p.ellipse(cx + 14, y + 36 + stY, 2.0, 2.0, P.skin);
      drawCrescentStaff(cx + 15, gnd - 1, cx + 15, y + 18 + stY, pose === 'idle2');
    }
  }

  function makeMage(pose) {
    const isSummon = pose === 'summon' || pose === 'summon2';
    const isAtk    = pose === 'attack' || pose === 'attack1' || pose === 'attack2' || pose === 'attack3' || pose === 'attack4';
    const w = isSummon ? 100 : (isAtk ? 80 : 56);
    const h = isSummon ? 92 : (isAtk ? 76 : 72);
    const ox = isSummon ? 8 : 0;
    const oy = isSummon ? 18 : (isAtk ? 4 : 0);
    const shadow = isSummon ? [36, 82, 13.5, 4.6] : (isAtk ? [28, 68, 12.5, 4.3] : [28, 64, 12.2, 4.3]);

    return makeSprite(
      w, h,
      (p) => drawMageBody(p, pose, ox, oy),
      (fx) => {
        if (pose === 'idle' || pose === 'idle2' || pose.startsWith('walk') || pose === 'ready') {
          const sx0 = pose === 'ready' ? 49 : 43;
          fx.px(sx0, pose === 'idle2' ? 10 : 12, P.soulHi);
          fx.px(sx0 - 4, 13, P.mageHi);
          if (pose === 'idle2' || pose === 'ready') {
            fx.px(sx0 + 4, 13, P.soulLt);
            fx.px(sx0, 14, P.white);
          }
        }
        if (pose === 'attack1') {
          // 마력 응집: 지팡이 끝으로 모이는 영혼 불꽃
          const sx = 38, sy = 15;
          fx.ellipse(sx, sy, 3.0, 3.0, P.soulLt);
          fx.px(sx, sy, P.white);
          fx.px(sx - 6, sy - 3, P.mageHi); fx.px(sx + 6, sy - 4, P.soulHi);
          fx.px(sx - 5, sy + 5, P.soulLt); fx.px(12, 37, P.soulHi);
        }
        if (pose === 'attack' || pose === 'attack2') {
          // 시전 내밀기 스미어 + 지팡이 궤적 호!
          const sx = 60, sy = 18;
          // 지팡이 휘두름 마력 잔상 호
          fx.line(42, 14, 52, 15, P.mageHi);
          fx.line(45, 16, 56, 17, P.soulLt);
          fx.ellipse(sx, sy, 4.5, 4.5, P.mageHi);
          fx.ellipse(sx, sy, 2.6, 2.6, P.soulHi);
          fx.px(sx, sy, P.white);
          fx.hline(sx - 7, sy, 15, P.soulLt); fx.vline(sx, sy - 7, 15, P.soulLt);
          fx.hline(sx - 4, sy, 9, P.white);   fx.vline(sx, sy - 4, 9, P.white);
        }
        if (pose === 'attack3') {
          // 발사 잔광: 퍼지는 작은 마력 고리 + 불티
          const sx = 61, sy = 20;
          fx.hline(sx - 5, sy - 5, 11, P.soulLt);
          fx.hline(sx - 5, sy + 5, 11, P.soulLt);
          fx.vline(sx - 5, sy - 4, 9, P.mageHi);
          fx.vline(sx + 5, sy - 4, 9, P.mageHi);
          fx.ellipse(sx, sy, 2.2, 2.2, P.white);
          fx.px(sx + 9, sy - 3, P.soulHi);
          fx.px(sx + 10, sy + 2, P.mageHi);
          fx.px(sx + 7, sy + 6, P.goldHi);
        }
        if (pose === 'attack4') {
          const sx = 49, sy = 17;
          fx.px(sx, sy, P.white);
          fx.hline(sx - 2, sy, 5, P.soulHi);
          fx.vline(sx, sy - 2, 5, P.soulLt);
        }
        if (isSummon) {
          const phase = pose === 'summon2' ? 1 : 0;
          const sx = 51, sy = 11 - phase * 2;
          fx.ellipse(sx, sy, 5.5 + phase, 5.5 + phase, P.mageHi);
          fx.ellipse(sx, sy, 3.2, 3.2, P.soulHi);
          fx.hline(sx - 9 - phase * 2, sy, 19 + phase * 4, P.soulLt);
          fx.vline(sx, sy - 8 - phase * 2, 17 + phase * 4, P.soulLt);
          fx.hline(sx - 5, sy, 11, P.white); fx.vline(sx, sy - 5, 11, P.white);
          fx.rect(sx - 1, sy - 1, 3, 3, P.white);
          fx.ellipse(19, 35, 2.5, 2.5, P.soulLt); fx.px(19, 35, P.white);
          fx.px(16, 31 - phase * 2, P.mageHi); fx.px(22, 30, P.soulHi);

          const cx0 = 72, cy0 = 74;
          const drawRing = (rx, ry, col) => {
            for (let a = 0; a < 360; a += 3) {
              const rad = a * Math.PI / 180;
              fx.px(Math.round(cx0 + Math.cos(rad) * rx), Math.round(cy0 + Math.sin(rad) * ry), col);
            }
          };
          drawRing(22, 11, P.mageLt);
          drawRing(20, 10, P.soul);
          drawRing(13, 6.5, P.soulHi);
          fx.line(cx0 - 15, cy0, cx0 + 15, cy0, P.mageHi);
          fx.line(cx0, cy0 - 7, cx0, cy0 + 7, P.mageHi);
          fx.px(cx0, cy0, P.white);
          for (let i = 0; i < 8; i++) {
            const rad = (i * 45 + phase * 22) * Math.PI / 180;
            fx.px(Math.round(cx0 + Math.cos(rad) * 18), Math.round(cy0 + Math.sin(rad) * 9), P.goldHi);
          }

          const spiral = (xOff, topY, col1, col2) => {
            for (let py = cy0 - 2; py >= topY; py--) {
              const t = (cy0 - py) / (cy0 - topY);
              const wave = Math.round(Math.sin(t * Math.PI * 2.4 + phase * 1.4) * 3);
              fx.px(cx0 + xOff + wave, py, col1);
              if (t < 0.78) fx.px(cx0 + xOff + wave + 1, py, col2);
            }
          };
          spiral(-8, 34, P.mageLt, P.soulLt);
          spiral(0,  22, P.soulLt, P.white);
          spiral(8,  32, P.mageHi, P.soul);

          fx.stamp([
            '..HHHH..', '.HwwwwH.', 'HwsswwsH', '.HwwwwH.', '..H.H.H.',
          ], { H: P.soulHi, w: P.white, s: P.mage }, cx0 - 4, 24 - phase * 2);
          fx.px(cx0 - 14, 46, P.goldHi);
          fx.px(cx0 + 15, 42, P.white);
        }
      },
      shadow
    );
  }

  // =========================================================================
  // 6. SUMMONS (해골 병사 48×60 + 동작 프레임, 소환 늑대 58×48, 돌 골렘 68×74)
  // =========================================================================
  function makeSkeleton(pose = 'idle') {
    const isAtk = pose === 'attack';
    const w = isAtk ? 56 : 48;
    const h = 60;
    const cx = 24;
    const bob = pose === 'walk1' ? -1 : pose === 'walk2' ? 0 : isAtk ? 1 : 0;
    const y = bob;
    const gnd = 54;

    return makeSprite(w, h, (p) => {
      // 1) 관절이 선명한 해골 다리 (허벅지 뼈 + 슬개골 + 정강이 뼈 + 녹슨 정강이 보호대 + 발뼈)
      const drawBoneLeg = (hx, hy, fx0, fy0) => {
        const mx = Math.round((hx + fx0) / 2), my = Math.round((hy + fy0) / 2);
        p.line(hx, hy, mx, my, P.boneHi);
        p.line(hx + 1, hy, mx + 1, my, P.boneSh);
        p.rect(mx - 1, my - 1, 3, 2, P.bone);
        p.line(mx, my, fx0, fy0 - 1, P.boneHi);
        p.line(mx + 1, my, fx0 + 1, fy0 - 1, P.boneSh);
        // 낡은 철제 발목 밴드
        p.hline(fx0 - 1, fy0 - 4, 4, P.steelSh);
        p.hline(fx0 - 1, fy0 - 1, 5, P.bone);
        p.hline(fx0, fy0, 4, P.boneDk);
      };
      if (pose === 'walk1') {
        drawBoneLeg(cx - 4, y + 36, cx - 8, gnd - 1);
        drawBoneLeg(cx + 4, y + 36, cx + 8, gnd);
      } else if (pose === 'walk2') {
        drawBoneLeg(cx - 3, y + 36, cx + 3, gnd);
        drawBoneLeg(cx + 3, y + 36, cx - 4, gnd - 2);
      } else if (isAtk) {
        drawBoneLeg(cx - 5, y + 36, cx - 9, gnd - 1);
        drawBoneLeg(cx + 5, y + 36, cx + 10, gnd);
      } else {
        drawBoneLeg(cx - 4, y + 36, cx - 5, gnd - 1);
        drawBoneLeg(cx + 4, y + 36, cx + 5, gnd);
      }

      // 2) 척추 + 입체 갈비뼈 흉곽 + 골반 (y=21..38)
      p.stamp([
        '....HBBs....',
        '..HHBBBBss..',
        '.HB..BB..Bs.',
        '.HHBBBBBBss.',
        '..B..BB..s..',
        '.HHBBBBBBss.',
        '..B..BB..s..',
        '...HBBBBs...',
        '....HBBs....',
        '....HBBs....',
        '..ssHBBHss..',
        '.sBBBBBBBBs.',
        '..sBB..BBs..',
      ], { H: P.boneHi, B: P.bone, s: P.boneSh }, cx - 6, y + 22);

      // 3) 아군 소환수 표시: 너덜너덜한 보라-인디고 어깨 망토 + 허리 천
      p.stamp([
        '.LMmm.',
        'LMMmm.',
        'MMmm..',
        'Mm.m..',
        '.m....',
      ], { L: P.mageLt, M: P.mage, m: P.mageSh }, cx - 10, y + 23);
      p.rect(cx - 3, y + 34, 6, 4, P.mageSh);
      p.vline(cx - 2, y + 34, 3, P.mageLt);

      // 4) 두개골 + 깨진 강철 투구 조각 + 강렬한 영혼 안광 (y=10..22)
      p.stamp([
        '...LLSSSS...',
        '..HLLSSSDD..',
        '.HHBBBBBBss.',
        '.HBBBBBBBBs.',
        '.HBkkBBkkBs.',
        '.HBkkBBkkBs.',
        '.HBBBkkBBBs.',
        '..HBBBBBBs..',
        '...B.B.B.s..',
        '...sBBBBs...',
      ], {
        L: P.steelLt, S: P.steel, D: P.steelDk,
        H: P.boneHi, B: P.bone, s: P.boneSh, k: P.ink
      }, cx - 6, y + 11);

      // 5) 오른팔 뼈 + 이빨 빠진 단검 / 왼팔 뼈 + 금간 원형 방패
      if (isAtk) {
        // 전방 베기!
        p.line(cx + 5, y + 25, cx + 14, y + 23, P.boneHi);
        p.line(cx + 5, y + 26, cx + 14, y + 24, P.boneSh);
        // 길게 휘두르는 칼날
        p.thickLine(cx + 15, y + 22, cx + 27, y + 30, 1.3, P.steelLt);
        p.line(cx + 15, y + 21, cx + 27, y + 29, P.steelHi);
        p.line(cx + 15, y + 23, cx + 26, y + 31, P.steelSh);
        p.line(cx + 13, y + 25, cx + 17, y + 19, P.gold);
        // 왼팔 방패 뒤로
        p.line(cx - 6, y + 25, cx - 11, y + 29, P.bone);
        p.stamp([
          '.SWWWS.',
          'WWHWWWS',
          'WWSSSWW',
          'WWSLSWW',
          'WWSSSWW',
          '.SWWWS.',
        ], { W: P.wood, H: P.woodHi, S: P.steelSh, L: P.steelLt }, cx - 16, y + 25);
      } else {
        // 왼팔(화면 좌측): 칼 들고 경계
        p.line(cx - 6, y + 25, cx - 11, y + 27, P.boneHi);
        p.line(cx - 11, y + 27, cx - 11, y + 33, P.bone);
        p.thickLine(cx - 12, y + 31, cx - 16, y + 17, 1.2, P.steelLt);
        p.line(cx - 13, y + 31, cx - 17, y + 17, P.steelHi);
        p.px(cx - 15, y + 23, P.steelDk); // 칼날 이빨 빠진 흔적
        p.hline(cx - 15, y + 31, 7, P.gold);
        p.vline(cx - 12, y + 32, 3, P.woodSh);

        // 오른팔(화면 우측): 금간 원형 방패
        p.line(cx + 5, y + 25, cx + 9, y + 28, P.bone);
        p.stamp([
          '..SSWWSS..',
          '.SWWHWWWS.',
          'SWWHSSSWWS',
          'SWWSSLSWWS',
          'SWWSSSWWDS',
          '.SWWWWWD..',
          '..SSDDSS..',
        ], { W: P.wood, H: P.woodHi, D: P.woodDk, S: P.steelSh, L: P.steelHi }, cx + 7, y + 25);
      }
    }, (fx) => {
      // 타오르는 영혼 청록 안광!
      fx.px(cx - 2, y + 15, P.soulHi);
      fx.px(cx - 3, y + 15, P.soulLt);
      fx.px(cx + 2, y + 15, P.soulHi);
      fx.px(cx + 3, y + 15, P.soulLt);
      fx.px(cx - 2, y + 16, P.white);
      fx.px(cx + 2, y + 16, P.white);
      if (isAtk) {
        fx.line(cx + 18, y + 15, cx + 29, y + 27, P.soulHi);
        fx.line(cx + 20, y + 18, cx + 28, y + 29, P.white);
      }
    }, [cx, gnd, 10.5, 3.8]);
  }

  function makeSummonedWolf() {
    return makeSprite(58, 48, (p) => {
      drawWolfBody(p, true, false);
    }, (fx) => {
      fx.px(42, 18, P.soulHi);
      fx.px(43, 18, P.white);
      fx.px(7, 17, P.soulHi);
      fx.px(29, 18, P.mageHi);
    }, [29, 42, 16, 4.8]);
  }

  function makeStoneGolem() {
    return makeSprite(68, 74, (p) => {
      // 육중한 돌 기둥 다리
      p.rect(19, 44, 10, 22, P.stone);
      p.vline(19, 44, 22, P.stoneHi); p.vline(20, 45, 20, P.stoneHi);
      p.vline(28, 44, 22, P.stoneDk);
      p.rect(38, 44, 10, 23, P.stone);
      p.vline(38, 44, 23, P.stoneHi); p.vline(39, 45, 21, P.stoneHi);
      p.vline(47, 44, 23, P.stoneDk);
      p.rect(17, 63, 12, 3, P.stoneSh);
      p.rect(37, 64, 12, 3, P.stoneSh);

      // 거대 바위 상체
      p.ellipse(34, 34, 16, 14, P.stone);
      p.ellipse(30, 30, 11, 9, P.stoneHi);
      p.ellipse(38, 38, 12, 9, P.stoneSh);
      p.line(23, 27, 28, 33, P.stoneDk);
      p.line(42, 29, 45, 36, P.stoneDk);

      // 거대 양팔
      p.shadedCapsule(17, 28, 12, 50, 6.5, P.stoneHi, P.stone, P.stoneSh, P.stoneDk);
      p.shadedCapsule(51, 28, 56, 51, 6.5, P.stoneHi, P.stone, P.stoneSh, P.stoneDk);

      // 각진 돌 머리 + 어깨 이끼
      p.rect(26, 15, 16, 11, P.stone);
      p.hline(26, 15, 14, P.stoneHi);
      p.vline(26, 15, 11, P.stoneHi);
      p.vline(41, 15, 11, P.stoneDk);
      p.ellipse(16, 22, 5, 2.5, P.leafLt);
      p.ellipse(51, 22, 5, 2.5, P.leaf);
      p.hline(29, 15, 7, P.leafLt);
    }, (fx) => {
      fx.ellipse(34, 32, 4, 4, P.soul);
      fx.ellipse(34, 32, 2.5, 2.5, P.soulLt);
      fx.px(34, 32, P.white);
      fx.hline(30, 19, 3, P.soulHi);
      fx.hline(36, 19, 3, P.soulHi);
    }, [34, 66, 20, 6.0]);
  }

  // =========================================================================
  // 7. MONSTERS (슬라임 48×42, 야생 늑대 58×48 + 돌진 폼, 고블린 48×54)
  // =========================================================================
  function makeSlime() {
    return makeSprite(48, 42, (p) => {
      // 1) 탱글탱글한 에메랄드 반투명 젤리 돔 (34×24px, 6단계 입체 명암!)
      p.stamp([
        '............LLLLLLLLLL............',
        '.........LLLHHHHHHHHHHLLL.........',
        '.......LLHHHHHLLLLLLLLLLLLG.......',
        '.....LLHHHLLLLLLLLLLLLLLLLGG......',
        '....LHHLLLLLLLLLLLLLLLLLLLLGG.....',
        '...LHHLLLLLLLLLLLLLLLLLLLLLLGG....',
        '..LHLLLLLLLLLLLLLLLLLLLLLLLLGGG...',
        '..HLLLLLLLLLLLLLLLLLLLLLLLLLGGG...',
        '.HLLLLLLLLLLLLLLLLLLLLLLLLLLGGGG..',
        '.LLLLLLLLLLLLLLLLLLLLLLLLLLLGGGG..',
        '.LLLLLLLLLLLLLLLLGGGGGGGGGGGGGGG..',
        'LLLLLLLLGGGGGGGGGGGGGGGGGGGGGGGGG.',
        'LLLLGGGGGGGGGGGGGGGGGGGGGGGGGGGSS.',
        'LLGGGGGGGGGGGGGGGGGGGGGGGGGGGGGSS.',
        'LGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGSSS',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGSSS',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGSSSS',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGSSSS',
        'GGGGGSSSSSSSSSSSSSSSSSSSSSSSSSSSDD',
        '.GGGSSSSSSSSSSSSSSSSSSSSSSSSSSSDD.',
        '..GSSSSSSLLLLLSSSSSSSSSSSSSSSSSD..',
        '...SSSSSSLLLLLLLSSSSSSSSSSSSSSD...',
        '.....DDDDDDDDDDDDDDDDDDDDDDDD.....',
      ], {
        H: P.slimeHi, L: P.slimeLt, G: P.slime, S: P.slimeSh, D: P.slimeDk
      }, 7, 13);

      // 2) 내부 반투명 코어 & 떠오르는 기포 (고퀄 젤리 질감!)
      p.ellipse(23, 27, 5, 3.2, P.slimeLt);
      p.ellipse(22, 26, 2.8, 1.8, P.slimeHi);
      // 기포 3개
      p.rect(14, 24, 2, 2, P.slimeHi); p.px(14, 24, P.white);
      p.rect(31, 22, 2, 2, P.slimeHi); p.px(31, 22, P.slimeSpec);
      p.px(17, 30, P.slimeHi);
      p.px(33, 28, P.slimeLt);

      // 3) 윗면 매끈한 젤리 곡면 하이라이트
      p.stamp([
        '..SSWW.',
        '.SWWW..',
        'SWW....',
        'SW.....',
      ], { W: P.white, S: P.slimeSpec }, 13, 15);
      p.px(22, 15, P.slimeSpec); p.px(23, 15, P.white);

      // 4) 초롱초롱한 큰 눈 + 하이라이트 + 귀여운 입
      // 왼눈
      p.rect(20, 23, 3, 4, P.ink);
      p.px(20, 23, P.white); p.px(21, 23, P.white);
      p.px(22, 26, P.slimeHi);
      // 오른눈
      p.rect(28, 23, 3, 4, P.ink);
      p.px(28, 23, P.white); p.px(29, 23, P.white);
      p.px(30, 26, P.slimeHi);
      // 볼 윤기 + 입
      p.hline(17, 27, 2, P.slimeHi);
      p.hline(32, 27, 2, P.slimeHi);
      p.px(24, 28, P.slimeDk); p.px(25, 29, P.ink); p.px(26, 29, P.ink); p.px(27, 28, P.slimeDk);

      // 5) 바닥 옆 작은 젤리 물방울 (생동감!)
      p.rect(5, 34, 2, 2, P.slimeLt); p.px(5, 34, P.slimeHi);
      p.rect(41, 33, 2, 2, P.slime); p.px(41, 33, P.slimeLt);
    }, null, [24, 36, 15.5, 5.0]);
  }

  // 야생 늑대 & 소환 늑대 공용 고퀄 사족보행 빌더 (58×48, anchor [29, 42])
  function drawWolfBody(p, isSpirit = false, isCharge = false) {
    const C = isSpirit
      ? { cr: P.soulHi, hi: P.sfurHi, md: P.sfur, sh: P.sfurSh, dk: P.sfurDk, bk: P.mageDk }
      : { cr: P.furCream, hi: P.furHi, md: P.fur, sh: P.furSh, dk: P.furDk, bk: P.furBlk };

    const cy = isCharge ? 3 : 0; // 돌진 시 몸을 낮춤!

    // 1) 뒷다리 (먼 쪽 2개: 짙은 음영)
    if (isCharge) {
      p.shadedCapsule(17, 27 + cy, 9, 37, 2.3, C.md, C.sh, C.dk, C.bk);
      p.shadedCapsule(37, 27 + cy, 46, 36, 2.3, C.md, C.sh, C.dk, C.bk);
    } else {
      p.shadedCapsule(18, 28, 14, 41, 2.2, C.md, C.sh, C.dk, C.bk);
      p.rect(13, 39, 4, 3, C.dk);
      p.shadedCapsule(35, 28, 34, 41, 2.2, C.md, C.sh, C.dk, C.bk);
      p.rect(33, 39, 4, 3, C.dk);
    }

    // 2) 풍성하고 날카로운 늑대 꼬리 (등 뒤로 힘차게 치켜듦)
    p.poly([
      [14, 24 + cy],
      [7, 18 + cy],
      [4, 15 + cy],
      [8, 24 + cy],
      [15, 28 + cy],
    ], C.md);
    p.poly([
      [13, 24 + cy],
      [7, 18 + cy],
      [5, 16 + cy],
      [9, 21 + cy],
    ], C.hi);
    p.line(7, 23 + cy, 14, 27 + cy, C.dk);
    p.px(4, 15 + cy, isSpirit ? P.soulHi : C.cr);
    p.px(5, 16 + cy, isSpirit ? P.soulLt : C.cr);

    // 3) 근육질 몸통 + 복부 크림 털 + 어두운 등줄기 갈기!
    p.ellipse(27, 26 + cy, 14.5, 6.8, C.md);
    p.ellipse(34, 24 + cy, 9.5, 7.2, C.md); // 굵은 앞가슴·어깨
    // 어두운 등줄기 (야생 늑대 특징 — 자연스러운 털결 톱니!)
    p.poly([
      [14, 21 + cy],
      [25, 19 + cy],
      [35, 18 + cy],
      [33, 22 + cy],
      [23, 23 + cy],
      [15, 24 + cy],
    ], C.dk);
    p.line(18, 20 + cy, 32, 19 + cy, C.bk);
    // 털결 자연스러운 들쭉날쭉 전환
    for (const [fx, fy] of [[17,24],[21,23],[25,24],[29,23],[32,22]]) {
      p.px(fx, fy + cy, C.sh);
      p.px(fx + 1, fy + 1 + cy, C.hi);
    }
    // 윗등 하이라이트 털결
    p.line(17, 23 + cy, 30, 22 + cy, C.hi);
    p.line(19, 24 + cy, 28, 23 + cy, C.hi);
    // 크림색 배·앞가슴 털
    p.ellipse(27, 30 + cy, 10, 2.8, C.cr);
    p.ellipse(36, 28 + cy, 5.5, 3.6, C.cr);
    p.line(21, 31 + cy, 34, 31 + cy, C.sh);

    // 4) 앞다리 (가까운 쪽 2개: 선명한 명암 + 발톱!)
    if (isCharge) {
      // 도약하며 뻗은 앞·뒷다리
      p.shadedCapsule(16, 27 + cy, 7, 39, 2.5, C.hi, C.md, C.sh, C.dk);
      p.rect(5, 38, 5, 3, C.sh); p.px(5, 40, P.boneHi);
      p.shadedCapsule(38, 26 + cy, 48, 38, 2.5, C.hi, C.md, C.sh, C.dk);
      p.rect(47, 37, 5, 3, C.md); p.px(51, 39, P.boneHi);
    } else {
      // 뒷허벅지 + 정강이 + 앞발
      p.shadedCapsule(17, 27, 21, 34, 3.0, C.hi, C.md, C.sh, C.dk);
      p.shadedCapsule(21, 34, 20, 41, 2.2, C.hi, C.md, C.sh, C.dk);
      p.rect(19, 39, 5, 3, C.sh); p.hline(19, 39, 4, C.hi); p.px(23, 41, P.bone);

      p.shadedCapsule(38, 26, 40, 41, 2.5, C.hi, C.md, C.sh, C.dk);
      p.rect(39, 39, 5, 3, C.md); p.hline(39, 39, 4, C.hi); p.px(43, 41, P.boneHi);
    }

    // 5) 풍성한 목 갈기 (러프)
    p.poly([
      [32, 18 + cy],
      [41, 17 + cy],
      [43, 26 + cy],
      [36, 29 + cy],
      [31, 25 + cy],
    ], C.hi);
    p.line(34, 20 + cy, 37, 26 + cy, C.md);
    p.line(37, 21 + cy, 40, 26 + cy, C.cr);
    p.line(33, 24 + cy, 38, 28 + cy, C.sh);

    // 6) 사납고 입체적인 늑대 머리 + 뾰족 귀 + 주둥이 + 송곳니!
    const hx = isCharge ? 41 : 38, hy = (isCharge ? 14 : 11) + cy;
    // 두 뾰족 귀 (돌진 시 뒤로 젖힘!)
    if (isCharge) {
      p.poly([[hx, hy + 2], [hx - 6, hy], [hx - 1, hy + 5]], C.dk);
      p.poly([[hx + 3, hy + 2], [hx - 3, hy - 1], [hx + 2, hy + 5]], C.md);
    } else {
      p.poly([[hx + 1, hy + 4], [hx, hy - 1], [hx + 4, hy + 3]], C.dk);
      p.px(hx + 1, hy + 1, C.hi);
      p.poly([[hx + 5, hy + 4], [hx + 5, hy - 2], [hx + 8, hy + 4]], C.md);
      p.px(hx + 6, hy + 1, C.cr);
    }
    // 두개골 + 주둥이
    p.ellipse(hx + 4, hy + 7, 5.5, 4.5, C.md);
    p.ellipse(hx + 3, hy + 5, 3.8, 2.5, C.hi);
    p.rect(hx + 7, hy + 6, 7, 4, C.md);
    p.hline(hx + 7, hy + 6, 6, C.hi);
    p.hline(hx + 7, hy + 9, 6, C.cr);
    // 검은 코 + 사납게 벌린 입·하얀 송곳니!
    p.rect(hx + 13, hy + 6, 2, 2, P.ink);
    p.hline(hx + 8, hy + 10, 5, isCharge ? P.redDk : C.bk);
    p.px(hx + 10, hy + 10, P.white); // 송곳니 1
    p.px(hx + 12, hy + 10, P.white); // 송곳니 2
    if (isCharge) {
      p.hline(hx + 8, hy + 11, 5, C.cr);
      p.px(hx + 11, hy + 11, P.white);
    }
    // 날카로운 눈썹 & 빛나는 호박색 눈!
    p.hline(hx + 5, hy + 5, 4, C.bk);
    p.px(hx + 6, hy + 6, isCharge ? P.redLt : (isSpirit ? P.soulHi : P.goldHi));
    p.px(hx + 7, hy + 6, isCharge ? P.white : (isSpirit ? P.white : P.oraLt));
  }

  function makeWildWolf(isCharge = false) {
    return makeSprite(58, 48, (p) => {
      drawWolfBody(p, false, isCharge);
    }, isCharge ? (fx) => {
      fx.px(47, 23, P.white);
      fx.hline(42, 23, 4, P.redLt);
      fx.hline(4, 34, 6, P.dirtHi);
      fx.hline(2, 39, 5, P.dirtHi);
    } : null, [29, 42, 16.5, 4.8]);
  }

  // v0.12 2단계 넓은 들판 변종 1: 자수정 큰 슬라임 (56×48, Anchor [28, 42])
  function makeSlime2() {
    return makeSprite(56, 48, (p) => {
      // 더 크고 단단한 자수정-보라 젤리 돔 (42×29px) + 정수리 수정 가시!
      p.ellipse(28, 29, 20.5, 13.5, P.slime2);
      p.ellipse(26, 25, 16.5, 9.5, P.slime2Lt);
      p.ellipse(24, 21, 11.0, 5.5, P.slime2Hi);
      // 하단 깊은 음영 + 반사광
      p.ellipse(29, 36, 18.5, 5.2, P.slime2Sh);
      p.ellipse(28, 39, 15.5, 3.2, P.slime2Dk);
      p.hline(17, 38, 12, P.slime2Lt);
      // 정수리 자수정 결정 뿔 3개 (변종 개체 식별 실루엣!)
      p.poly([[24, 15], [27, 8], [31, 15]], P.slime2Hi);
      p.line(27, 8, 27, 15, P.white);
      p.poly([[18, 17], [19, 11], [23, 16]], P.slime2Lt);
      p.px(19, 12, P.slime2Spec);
      p.poly([[32, 16], [36, 11], [37, 17]], P.slime2Lt);
      p.px(35, 12, P.slime2Hi);
      // 내부 빛나는 마력 핵 + 기포
      p.ellipse(28, 29, 5.5, 3.6, P.slime2Hi);
      p.ellipse(28, 29, 3.0, 2.0, P.goldHi);
      p.px(27, 28, P.white);
      p.rect(14, 27, 2, 2, P.slime2Hi); p.px(14, 27, P.white);
      p.rect(39, 25, 2, 2, P.slime2Hi); p.px(39, 25, P.slime2Spec);
      // 윗면 곡면 광택
      p.stamp(['..SSWW.', '.SWWW..', 'SWW....'], { W: P.white, S: P.slime2Spec }, 14, 19);
      // 사나운 황금빛 눈매 (1단계 초록 슬라임과 확실히 다른 강자 표정!)
      p.line(21, 25, 25, 27, P.ink);
      p.line(35, 25, 31, 27, P.ink);
      p.rect(22, 27, 4, 4, P.ink);
      p.rect(23, 28, 2, 2, P.goldHi); p.px(23, 28, P.white);
      p.rect(31, 27, 4, 4, P.ink);
      p.rect(32, 28, 2, 2, P.goldHi); p.px(32, 28, P.white);
      // 톱니 입
      p.hline(25, 33, 7, P.ink);
      p.px(26, 33, P.white); p.px(30, 33, P.white);
      // 바닥 보라 물방울
      p.rect(5, 39, 3, 2, P.slime2Lt); p.px(5, 39, P.slime2Hi);
      p.rect(48, 38, 3, 2, P.slime2); p.px(48, 38, P.slime2Lt);
    }, (fx) => {
      fx.px(27, 7, P.white);
      fx.px(23, 28, P.goldHi); fx.px(32, 28, P.goldHi);
    }, [28, 42, 19.5, 6.0]);
  }

  // v0.12 2단계 넓은 들판 변종 2: 회색 알파 늑대 (64×52, Anchor [32, 46])
  function makeGreyWolf(isCharge = false) {
    return makeSprite(64, 52, (p) => {
      const C = { cr: P.gfurCream, hi: P.gfurHi, md: P.gfur, sh: P.gfurSh, dk: P.gfurDk, bk: P.gfurBlk };
      const ox = 3, oy = 3;
      const cy = (isCharge ? 3 : 0) + oy;
      // 먼 쪽 다리
      if (isCharge) {
        p.shadedCapsule(ox + 17, 27 + cy, ox + 8, 41, 2.6, C.md, C.sh, C.dk, C.bk);
        p.shadedCapsule(ox + 38, 27 + cy, ox + 49, 40, 2.6, C.md, C.sh, C.dk, C.bk);
      } else {
        p.shadedCapsule(ox + 18, 29 + oy, ox + 13, 45, 2.5, C.md, C.sh, C.dk, C.bk);
        p.rect(ox + 12, 43, 5, 3, C.dk);
        p.shadedCapsule(ox + 36, 29 + oy, ox + 35, 45, 2.5, C.md, C.sh, C.dk, C.bk);
        p.rect(ox + 34, 43, 5, 3, C.dk);
      }
      // 굵고 뾰족한 은회색 꼬리
      p.poly([[ox + 14, 24 + cy], [ox + 5, 16 + cy], [ox + 1, 13 + cy], [ox + 7, 24 + cy], [ox + 15, 29 + cy]], C.md);
      p.poly([[ox + 13, 24 + cy], [ox + 5, 16 + cy], [ox + 2, 14 + cy], [ox + 8, 21 + cy]], C.hi);
      p.px(ox + 1, 13 + cy, P.white); p.px(ox + 2, 14 + cy, C.cr);
      // 더 육중한 몸통 + 철회색 가시 등줄기 갈기!
      p.ellipse(ox + 27, 26 + cy, 16.0, 7.6, C.md);
      p.ellipse(ox + 35, 24 + cy, 10.8, 8.2, C.md);
      p.poly([
        [ox + 13, 21 + cy], [ox + 20, 16 + cy], [ox + 26, 18 + cy], [ox + 32, 14 + cy],
        [ox + 38, 17 + cy], [ox + 35, 22 + cy], [ox + 23, 23 + cy], [ox + 15, 24 + cy],
      ], C.dk);
      p.line(ox + 17, 19 + cy, ox + 34, 16 + cy, C.bk);
      p.line(ox + 17, 23 + cy, ox + 31, 22 + cy, C.hi);
      p.ellipse(ox + 27, 31 + cy, 11.0, 3.0, C.cr);
      p.ellipse(ox + 37, 29 + cy, 6.0, 4.0, C.cr);
      // 가까운 쪽 다리
      if (isCharge) {
        p.shadedCapsule(ox + 16, 27 + cy, ox + 6, 43, 2.8, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 4, 42, 6, 3, C.sh); p.px(ox + 4, 44, P.white);
        p.shadedCapsule(ox + 39, 26 + cy, ox + 51, 42, 2.8, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 49, 41, 6, 3, C.md); p.px(ox + 54, 43, P.white);
      } else {
        p.shadedCapsule(ox + 17, 28 + oy, ox + 21, 36 + oy, 3.2, C.hi, C.md, C.sh, C.dk);
        p.shadedCapsule(ox + 21, 36 + oy, ox + 20, 45, 2.5, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 19, 43, 5, 3, C.sh); p.hline(ox + 19, 43, 4, C.hi); p.px(ox + 23, 45, P.white);
        p.shadedCapsule(ox + 39, 27 + oy, ox + 41, 45, 2.8, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 40, 43, 5, 3, C.md); p.hline(ox + 40, 43, 4, C.hi); p.px(ox + 44, 45, P.white);
      }
      // 풍성한 은백색 알파 목 갈기!
      p.poly([
        [ox + 31, 17 + cy], [ox + 42, 15 + cy], [ox + 46, 25 + cy], [ox + 37, 30 + cy], [ox + 30, 25 + cy],
      ], C.cr);
      p.line(ox + 33, 19 + cy, ox + 38, 27 + cy, C.hi);
      p.line(ox + 37, 19 + cy, ox + 42, 26 + cy, P.white);
      p.line(ox + 33, 24 + cy, ox + 39, 28 + cy, C.sh);
      // 사나운 늑대 머리 + 긴 송곳니 + 붉은-황금 안광
      const hx = ox + (isCharge ? 42 : 39), hy = (isCharge ? 13 : 10) + cy;
      if (isCharge) {
        p.poly([[hx, hy + 2], [hx - 7, hy - 1], [hx - 1, hy + 5]], C.dk);
        p.poly([[hx + 3, hy + 2], [hx - 3, hy - 2], [hx + 2, hy + 5]], C.md);
      } else {
        p.poly([[hx + 1, hy + 4], [hx, hy - 2], [hx + 4, hy + 3]], C.dk);
        p.px(hx + 1, hy, C.hi);
        p.poly([[hx + 5, hy + 4], [hx + 5, hy - 3], [hx + 9, hy + 4]], C.md);
        p.px(hx + 6, hy, C.cr);
      }
      p.ellipse(hx + 4, hy + 7, 6.0, 4.8, C.md);
      p.ellipse(hx + 3, hy + 5, 4.0, 2.6, C.hi);
      p.rect(hx + 7, hy + 6, 8, 4, C.md);
      p.hline(hx + 7, hy + 6, 7, C.hi);
      p.hline(hx + 7, hy + 9, 7, C.cr);
      p.rect(hx + 14, hy + 6, 2, 2, P.ink);
      p.hline(hx + 8, hy + 10, 6, isCharge ? P.redDk : C.bk);
      p.px(hx + 10, hy + 10, P.white); p.px(hx + 12, hy + 10, P.white); p.px(hx + 13, hy + 11, P.white);
      p.hline(hx + 5, hy + 5, 4, C.bk);
      p.px(hx + 6, hy + 6, P.redLt);
      p.px(hx + 7, hy + 6, P.goldHi);
    }, (fx) => {
      const fxEyeX = isCharge ? 51 : 48, fxEyeY = isCharge ? 22 : 19;
      fx.px(fxEyeX, fxEyeY, P.redLt);
      fx.px(fxEyeX + 1, fxEyeY, P.white);
      if (isCharge) {
        fx.hline(fxEyeX - 5, fxEyeY, 5, P.redLt);
        fx.hline(4, 38, 7, P.gfurHi);
        fx.hline(2, 43, 6, P.dirtHi);
      }
    }, [32, 46, 18.5, 5.4]);
  }

  // v0.14 중간 보스: 우두머리 늑대 (64×52, Anchor [32, 46] — game.js에서 1.5배 확대 + 붉은 오라)
  function makeEliteWolf(isCharge = false) {
    return makeSprite(64, 52, (p) => {
      const C = { cr: P.gfurCream, hi: P.gfurHi, md: P.gfurSh, sh: P.gfurDk, dk: P.gfurBlk, bk: P.ink };
      const ox = 3, oy = 3;
      const cy = (isCharge ? 3 : 0) + oy;
      // 먼 쪽 다리
      if (isCharge) {
        p.shadedCapsule(ox + 17, 27 + cy, ox + 8, 41, 2.7, C.md, C.sh, C.dk, C.bk);
        p.shadedCapsule(ox + 38, 27 + cy, ox + 49, 40, 2.7, C.md, C.sh, C.dk, C.bk);
      } else {
        p.shadedCapsule(ox + 18, 29 + oy, ox + 13, 45, 2.6, C.md, C.sh, C.dk, C.bk);
        p.rect(ox + 12, 43, 5, 3, C.dk);
        p.shadedCapsule(ox + 36, 29 + oy, ox + 35, 45, 2.6, C.md, C.sh, C.dk, C.bk);
        p.rect(ox + 34, 43, 5, 3, C.dk);
      }
      // 붉은 끝털 꼬리
      p.poly([[ox + 14, 24 + cy], [ox + 4, 15 + cy], [ox + 0, 12 + cy], [ox + 7, 24 + cy], [ox + 15, 29 + cy]], C.md);
      p.poly([[ox + 12, 23 + cy], [ox + 4, 15 + cy], [ox + 1, 13 + cy], [ox + 7, 20 + cy]], P.redLt);
      p.px(ox + 0, 12 + cy, P.goldHi); p.px(ox + 1, 13 + cy, P.redHi);
      // 더 육중한 흑철 몸통 + 붉게 물든 가시 갈기
      p.ellipse(ox + 27, 26 + cy, 16.5, 8.0, C.md);
      p.ellipse(ox + 35, 24 + cy, 11.2, 8.6, C.md);
      p.poly([
        [ox + 12, 21 + cy], [ox + 19, 14 + cy], [ox + 25, 17 + cy], [ox + 31, 12 + cy],
        [ox + 38, 15 + cy], [ox + 36, 22 + cy], [ox + 23, 23 + cy], [ox + 15, 24 + cy],
      ], C.dk);
      // 등줄기 붉은 패왕 갈기 하이라이트
      p.line(ox + 19, 15 + cy, ox + 25, 18 + cy, P.red);
      p.line(ox + 31, 13 + cy, ox + 37, 16 + cy, P.redLt);
      p.px(ox + 19, 14 + cy, P.redHi); p.px(ox + 31, 12 + cy, P.redHi);
      p.line(ox + 17, 23 + cy, ox + 31, 22 + cy, C.hi);
      // 옆구리 전사의 흉터 (붉은 베인 자국)
      p.line(ox + 23, 25 + cy, ox + 26, 29 + cy, P.redLt);
      p.line(ox + 26, 25 + cy, ox + 29, 29 + cy, P.red);
      p.ellipse(ox + 27, 31 + cy, 11.0, 3.0, C.cr);
      p.ellipse(ox + 37, 29 + cy, 6.2, 4.0, C.cr);
      // 가까운 쪽 다리 + 붉은 발톱
      if (isCharge) {
        p.shadedCapsule(ox + 16, 27 + cy, ox + 6, 43, 2.9, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 4, 42, 6, 3, C.sh); p.px(ox + 4, 44, P.redHi);
        p.shadedCapsule(ox + 39, 26 + cy, ox + 51, 42, 2.9, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 49, 41, 6, 3, C.md); p.px(ox + 54, 43, P.redHi);
      } else {
        p.shadedCapsule(ox + 17, 28 + oy, ox + 21, 36 + oy, 3.3, C.hi, C.md, C.sh, C.dk);
        p.shadedCapsule(ox + 21, 36 + oy, ox + 20, 45, 2.6, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 19, 43, 5, 3, C.sh); p.hline(ox + 19, 43, 4, C.hi); p.px(ox + 23, 45, P.redHi);
        p.shadedCapsule(ox + 39, 27 + oy, ox + 41, 45, 2.9, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 40, 43, 5, 3, C.md); p.hline(ox + 40, 43, 4, C.hi); p.px(ox + 44, 45, P.redHi);
      }
      // 풍성한 은백+진홍 우두머리 목 갈기
      p.poly([
        [ox + 30, 16 + cy], [ox + 43, 14 + cy], [ox + 47, 25 + cy], [ox + 37, 30 + cy], [ox + 29, 25 + cy],
      ], C.cr);
      p.line(ox + 32, 18 + cy, ox + 37, 27 + cy, P.redLt);
      p.line(ox + 36, 17 + cy, ox + 42, 26 + cy, P.white);
      p.line(ox + 33, 24 + cy, ox + 39, 28 + cy, C.sh);
      // 우두머리 머리 + 긴 귀 + 흉터 + 불타는 진홍 안광 + 긴 송곳니
      const hx = ox + (isCharge ? 42 : 39), hy = (isCharge ? 13 : 10) + cy;
      if (isCharge) {
        p.poly([[hx, hy + 2], [hx - 8, hy - 2], [hx - 1, hy + 5]], C.dk);
        p.poly([[hx + 3, hy + 2], [hx - 4, hy - 3], [hx + 2, hy + 5]], P.redSh);
      } else {
        p.poly([[hx + 1, hy + 4], [hx - 1, hy - 3], [hx + 4, hy + 3]], C.dk);
        p.px(hx, hy - 1, P.redLt);
        p.poly([[hx + 5, hy + 4], [hx + 5, hy - 4], [hx + 9, hy + 4]], C.md);
        p.px(hx + 6, hy - 1, P.redHi);
      }
      p.ellipse(hx + 4, hy + 7, 6.2, 5.0, C.md);
      p.ellipse(hx + 3, hy + 5, 4.2, 2.6, C.hi);
      p.rect(hx + 7, hy + 6, 8, 4, C.md);
      p.hline(hx + 7, hy + 6, 7, C.hi);
      p.hline(hx + 7, hy + 9, 7, C.cr);
      p.rect(hx + 14, hy + 6, 2, 2, P.ink);
      p.hline(hx + 8, hy + 10, 6, P.redDk);
      p.px(hx + 10, hy + 10, P.white); p.px(hx + 12, hy + 10, P.white); p.px(hx + 13, hy + 11, P.white);
      p.hline(hx + 5, hy + 5, 4, P.ink);
      p.px(hx + 6, hy + 6, P.redLt);
      p.px(hx + 7, hy + 6, P.goldHi);
    }, (fx) => {
      const fxEyeX = isCharge ? 51 : 48, fxEyeY = isCharge ? 22 : 19;
      fx.hline(fxEyeX - 3, fxEyeY, 3, P.redLt);
      fx.px(fxEyeX, fxEyeY, P.goldHi);
      fx.px(fxEyeX + 1, fxEyeY, P.white);
      if (isCharge) {
        fx.hline(fxEyeX - 7, fxEyeY, 7, P.redLt);
        fx.hline(3, 38, 8, P.redLt);
        fx.hline(2, 43, 7, P.oraHi);
      }
    }, [32, 46, 20.5, 5.8]);
  }

  // v0.16 지역 2 새 몬스터: 잿빛 멧돼지(일반·돌진) & 잿빛 우두머리 멧돼지(일반·돌진)
  // 늑대와 완전히 다른 육중한 통몸·등갈기·짧은 발굽 다리·커다란 상아 엄니 실루엣!
  function makeBoar(isCharge = false, isElite = false) {
    const W = (isCharge ? 68 : 66) + (isElite ? 2 : 0);
    const H = isElite ? 56 : 54;
    const ax = Math.floor(W / 2), ay = H - 7;
    return makeSprite(W, H, (p) => {
      const C = isElite
        ? { hi: P.slate, md: P.boarSh, sh: P.boarDk, dk: P.boarBlk, bk: P.ink }
        : { hi: P.boarHi, md: P.boar, sh: P.boarSh, dk: P.boarDk, bk: P.boarBlk };
      const ox = isElite ? 2 : 1;
      const oy = isElite ? 3 : 2;
      const drop = isCharge ? 3 : 0;

      // 1) 먼 쪽 다리 + 갈라진 검은 발굽
      if (isCharge) {
        // 돌진: 뒷다리 강하게 박차고 앞다리 힘차게 뻗음
        p.shadedCapsule(ox + 18, 30 + oy + drop, ox + 9, 44 + oy, 3.0, C.md, C.sh, C.dk, C.bk);
        p.rect(ox + 6, 42 + oy, 5, 3, C.bk);
        p.shadedCapsule(ox + 38, 31 + oy + drop, ox + 49, 43 + oy, 3.0, C.md, C.sh, C.dk, C.bk);
        p.rect(ox + 48, 42 + oy, 5, 3, C.bk);
      } else {
        p.shadedCapsule(ox + 19, 32 + oy, ox + 15, 45 + oy, 2.9, C.md, C.sh, C.dk, C.bk);
        p.rect(ox + 13, 44 + oy, 5, 3, C.bk);
        p.shadedCapsule(ox + 37, 32 + oy, ox + 36, 45 + oy, 2.9, C.md, C.sh, C.dk, C.bk);
        p.rect(ox + 34, 44 + oy, 5, 3, C.bk);
      }

      // 2) 짧게 말린 털꼬리 (돌진 시 바짝 치켜세움)
      const tailY = (isCharge ? 21 : 24) + oy + drop;
      p.line(ox + 13, tailY + 3, ox + 7, tailY, C.dk);
      p.line(ox + 7, tailY, ox + 5, tailY - 3, C.sh);
      p.rect(ox + 3, tailY - 4, 3, 3, isElite ? P.redLt : C.dk);
      p.px(ox + 3, tailY - 4, isElite ? P.goldHi : C.hi);

      // 3) 묵직한 통몸 & 앞어깨 근육 혹 (전차 같은 덩치!)
      p.ellipse(ox + 26, 28 + oy + drop, 16.5, 10.2, C.md);
      p.ellipse(ox + 36, 25 + oy + drop, 13.5, 11.2, C.md);
      // 배 아래 어두운 음영
      p.ellipse(ox + 28, 35 + oy + drop, 15.0, 4.5, C.sh);
      p.ellipse(ox + 30, 37 + oy + drop, 12.0, 2.6, C.dk);
      // 잿빛 고원 바위·재 묻은 어깨 갑피 하이라이트
      p.ellipse(ox + 33, 21 + oy + drop, 9.5, 5.2, C.hi);
      p.ellipse(ox + 21, 24 + oy + drop, 7.2, 4.2, C.hi);
      p.line(ox + 24, 24 + oy + drop, ox + 29, 28 + oy + drop, C.sh);
      p.line(ox + 31, 23 + oy + drop, ox + 35, 29 + oy + drop, C.sh);
      if (isElite) {
        // 우두머리 옆구리 전사의 붉은 흉터 3줄 + 화산재 껍질
        p.line(ox + 23, 24 + oy + drop, ox + 27, 30 + oy + drop, P.redLt);
        p.line(ox + 26, 23 + oy + drop, ox + 30, 29 + oy + drop, P.red);
        p.line(ox + 29, 25 + oy + drop, ox + 32, 30 + oy + drop, P.redSh);
      }

      // 4) 삐죽삐죽 솟은 등줄기 갈기 (우두머리는 타오르는 진홍-주황 갈기!)
      const manePts = [
        [ox + 13, 20 + oy + drop], [ox + 18, 13 + oy + drop], [ox + 22, 16 + oy + drop],
        [ox + 27, 10 + oy + drop], [ox + 31, 14 + oy + drop], [ox + 37, 9 + oy + drop],
        [ox + 42, 13 + oy + drop], [ox + 45, 18 + oy + drop], [ox + 35, 19 + oy + drop],
        [ox + 20, 21 + oy + drop],
      ];
      p.poly(manePts, C.dk);
      if (isElite) {
        p.line(ox + 18, 13 + oy + drop, ox + 22, 16 + oy + drop, P.redLt);
        p.line(ox + 27, 10 + oy + drop, ox + 31, 14 + oy + drop, P.redLt);
        p.line(ox + 37, 9 + oy + drop, ox + 42, 13 + oy + drop, P.oraLt);
        p.px(ox + 18, 13 + oy + drop, P.oraHi);
        p.px(ox + 27, 10 + oy + drop, P.goldHi);
        p.px(ox + 37, 9 + oy + drop, P.goldHi);
      } else {
        p.px(ox + 18, 14 + oy + drop, C.hi);
        p.px(ox + 27, 11 + oy + drop, C.hi);
        p.px(ox + 37, 10 + oy + drop, C.hi);
      }

      // 5) 가까운 쪽 굵은 다리 + 발굽
      if (isCharge) {
        p.shadedCapsule(ox + 19, 30 + oy + drop, ox + 6, 45 + oy, 3.3, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 3, 44 + oy, 6, 3, C.bk); p.px(ox + 4, 44 + oy, C.hi);
        p.shadedCapsule(ox + 39, 30 + oy + drop, ox + 52, 44 + oy, 3.3, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 51, 43 + oy, 6, 3, C.bk); p.px(ox + 55, 44 + oy, isElite ? P.redHi : C.hi);
      } else {
        p.shadedCapsule(ox + 20, 30 + oy, ox + 22, 45 + oy, 3.4, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 20, 44 + oy, 5, 3, C.bk); p.hline(ox + 20, 44 + oy, 3, C.sh);
        p.shadedCapsule(ox + 40, 29 + oy, ox + 42, 45 + oy, 3.5, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 40, 44 + oy, 5, 3, C.bk); p.hline(ox + 40, 44 + oy, 3, C.sh);
      }

      // 6) 낮게 깔린 거대한 멧돼지 머리 + 넓은 코주둥이 + 뾰족한 귀
      const hx = ox + (isCharge ? 44 : 41);
      const hy = (isCharge ? 21 : 17) + oy + drop;
      // 뒤쪽·앞쪽 멧돼지 귀 (돌진 시 뒤로 젖힘)
      if (isCharge) {
        p.poly([[hx + 1, hy + 1], [hx - 6, hy - 3], [hx - 1, hy + 4]], C.dk);
        p.poly([[hx + 4, hy + 1], [hx - 2, hy - 4], [hx + 3, hy + 4]], C.md);
      } else {
        p.poly([[hx, hy + 2], [hx - 1, hy - 5], [hx + 4, hy + 1]], C.dk);
        p.poly([[hx + 4, hy + 2], [hx + 5, hy - 5], [hx + 8, hy + 2]], C.md);
        p.px(hx + 5, hy - 3, isElite ? P.redLt : C.hi);
      }
      // 굵은 두개골 + 턱
      p.ellipse(hx + 5, hy + 8, 9.2, 8.2, C.md);
      p.ellipse(hx + 4, hy + 5, 6.2, 4.2, C.hi);
      p.ellipse(hx + 5, hy + 13, 6.5, 3.5, C.sh);
      // 앞으로 튀어나온 넓은 주둥이 + 콧구멍
      p.poly([
        [hx + 10, hy + 5], [hx + 19, hy + 7], [hx + 20, hy + 12],
        [hx + 18, hy + 14], [hx + 9, hy + 14],
      ], C.sh);
      p.hline(hx + 10, hy + 6, 8, C.md);
      // 코 끝 원반
      p.rect(hx + 18, hy + 7, 3, 6, P.snout);
      p.vline(hx + 19, hy + 7, 4, P.snoutLt);
      p.px(hx + 19, hy + 9, P.ink);
      p.px(hx + 19, hy + 11, P.ink);

      // 7) 크고 휘어진 상아 엄니 (우두머리는 거대한 이중 황금상아 엄니!)
      if (isElite) {
        // 뒤쪽 보조 엄니
        p.poly([[hx + 12, hy + 12], [hx + 18, hy + 9], [hx + 19, hy + 3], [hx + 15, hy + 7], [hx + 10, hy + 10]], P.goldLt);
        // 앞쪽 대형 상아 엄니
        p.poly([[hx + 11, hy + 14], [hx + 19, hy + 13], [hx + 23, hy + 6], [hx + 21, hy + 1], [hx + 18, hy + 7], [hx + 13, hy + 11]], P.bone);
        p.line(hx + 13, hy + 12, hx + 21, hy + 3, P.boneHi);
        p.px(hx + 21, hy + 1, P.white); p.px(hx + 21, hy + 2, P.white);
        p.line(hx + 12, hy + 14, hx + 20, hy + 12, P.boneSh);
        // 엄니 뿌리 철 밴드
        p.vline(hx + 12, hy + 11, 4, P.red);
      } else {
        // 뒤쪽 작은 엄니
        p.poly([[hx + 13, hy + 12], [hx + 17, hy + 9], [hx + 17, hy + 5], [hx + 14, hy + 9]], P.boneSh);
        // 앞쪽 굵고 휘어진 흰 엄니
        p.poly([[hx + 11, hy + 14], [hx + 18, hy + 13], [hx + 21, hy + 7], [hx + 19, hy + 3], [hx + 17, hy + 8], [hx + 13, hy + 11]], P.bone);
        p.line(hx + 13, hy + 12, hx + 19, hy + 5, P.boneHi);
        p.px(hx + 19, hy + 3, P.white); p.px(hx + 19, hy + 4, P.boneHi);
        p.line(hx + 12, hy + 14, hx + 18, hy + 12, P.boneSh);
      }

      // 8) 사나운 눈썹 + 붉은-호박빛 안광
      p.line(hx + 5, hy + 4, hx + 11, hy + 6, P.ink);
      p.rect(hx + 7, hy + 6, 3, 2, P.ink);
      p.px(hx + 8, hy + 6, isElite ? P.redLt : P.oraLt);
      p.px(hx + 9, hy + 6, P.goldHi);
    }, (fx) => {
      const ox = isElite ? 2 : 1;
      const oy = isElite ? 3 : 2;
      const drop = isCharge ? 3 : 0;
      const hx = ox + (isCharge ? 44 : 41);
      const hy = (isCharge ? 21 : 17) + oy + drop;
      // 빛나는 눈 안광 + 돌진 시 붉은 잔광 & 콧김 스팀 & 발굽 잿먼지!
      fx.px(hx + 8, hy + 6, P.redLt);
      fx.px(hx + 9, hy + 6, isElite ? P.white : P.goldHi);
      if (isElite) fx.hline(hx + 5, hy + 6, 3, P.redLt);
      if (isCharge) {
        fx.hline(hx + 2, hy + 6, 6, P.redLt);
        if (isElite) fx.hline(hx - 1, hy + 6, 3, P.oraHi);
        // 코에서 뿜어져 나오는 하얀-주황 콧김!
        fx.ellipse(hx + 21, hy + 14, 2.2, 1.5, P.white);
        fx.px(hx + 22, hy + 12, isElite ? P.oraHi : P.ashHi);
        // 돌진 속도선 + 발굽 잿먼지
        fx.hline(2, 26 + oy, 8, isElite ? P.redLt : P.ashHi);
        fx.hline(3, 39 + oy, 7, isElite ? P.oraHi : P.ashDirtHi);
        fx.px(ox + 2, 44 + oy, P.ashHi);
      }
    }, [ax, ay, isElite ? 22.5 : 20.5, isElite ? 6.6 : 6.0]);
  }

  // =========================================================================
  // v0.17 지역 2 보스 '잿빛 엄니왕' (164×132, Anchor [78, 114] — 멧돼지 약 3배!)
  // 거대한 은회색 엄니 · 등에 바위 껍질 · 재가 내려앉은 갈기 · 붉은 눈
  // opts: { rage: bool, pose: 'idle'|'idle2'|'wind'|'charge'|'stun'|'quake' }
  // =========================================================================
  function makeBossBoar(opts = {}) {
    const rage = !!opts.rage;
    const pose = opts.pose || 'idle';
    const f2 = pose === 'idle2';
    const isWind = pose === 'wind';
    const isCharge = pose === 'charge';
    const isStun = pose === 'stun';
    const isQuake = pose === 'quake';

    return makeSprite(164, 132, (p) => {
      const C = rage
        ? { hi: '#8d8798', md: '#575263', sh: '#393444', dk: '#221e2b', bk: P.ink }
        : { hi: P.boarHi, md: P.boar, sh: P.boarSh, dk: P.boarDk, bk: P.boarBlk };
      const R = { hi: P.rockHi, md: P.rockMid, sh: P.rockSh, dk: P.rockDk };
      const T = rage
        ? { spec: P.goldHi, hi: P.oraLt, md: P.redLt, sh: P.red, dk: P.redDk }
        : { spec: P.tuskSpec, hi: P.tuskHi, md: P.tuskMid, sh: P.tuskSh, dk: P.tuskDk };

      const ox = isCharge ? 8 : (isStun ? -2 : 0);
      const oy = (f2 ? 2 : 0) + (isWind ? 3 : 0) + (isCharge ? 6 : 0) + (isStun ? 8 : 0) + (isQuake ? -10 : 0);
      const rearLift = isQuake ? -12 : 0; // 진동: 앞몸을 높이 치켜듦

      // 1) 먼 쪽 뒷다리 & 앞다리 + 거대한 갈라진 흑요석 발굽
      if (isCharge) {
        p.shadedCapsule(ox + 38, 76 + oy, ox + 16, 108, 7.5, C.md, C.sh, C.dk, C.bk);
        p.rect(ox + 10, 105, 13, 7, C.bk); p.hline(ox + 11, 105, 8, P.slate);
        p.shadedCapsule(ox + 92, 74 + oy, ox + 118, 106, 7.5, C.md, C.sh, C.dk, C.bk);
        p.rect(ox + 114, 103, 14, 7, C.bk); p.hline(ox + 116, 103, 9, P.slate);
      } else if (isQuake) {
        // 뒷다리 단단히 버팀 + 먼 앞다리 높이 쳐듦!
        p.shadedCapsule(ox + 38, 82 + oy * 0.3, ox + 30, 111, 8.0, C.md, C.sh, C.dk, C.bk);
        p.rect(ox + 24, 107, 14, 7, C.bk);
        p.shadedCapsule(ox + 92, 62 + rearLift, ox + 114, 76 + rearLift, 7.5, C.md, C.sh, C.dk, C.bk);
        p.rect(ox + 110, 72 + rearLift, 13, 8, C.bk); p.hline(ox + 111, 72 + rearLift, 9, P.slateHi);
      } else {
        p.shadedCapsule(ox + 42, 78 + oy, ox + 34, 111, 7.6, C.md, C.sh, C.dk, C.bk);
        p.rect(ox + 28, 107, 13, 7, C.bk);
        p.shadedCapsule(ox + 88, 76 + oy, ox + 86, 110, 7.8, C.md, C.sh, C.dk, C.bk);
        p.rect(ox + 81, 106, 14, 7, C.bk);
      }

      // 2) 짧고 굵은 꼬리 + 잿빛-붉은 꼬리털
      const tY = (isCharge ? 54 : isQuake ? 68 : 62) + oy * 0.6;
      p.thickLine(ox + 27, tY + 6, ox + 14, tY, 2.2, C.dk);
      p.thickLine(ox + 14, tY, ox + 10, tY - 8, 1.8, C.sh);
      p.ellipse(ox + 9, tY - 10, 4.5, 4.0, rage ? P.redLt : P.ashDustSh);
      p.px(ox + 8, tY - 11, rage ? P.goldHi : P.ashDust);

      // 3) 산더미 같은 육중한 통몸 & 거대 어깨 근육 (전차급 실루엣!)
      const bY = 66 + oy;
      p.ellipse(ox + 56, bY + 2, 36, 25, C.md);
      p.ellipse(ox + 84, bY - 4 + rearLift * 0.45, 31, 27, C.md);
      // 배 아래 깊은 음영
      p.ellipse(ox + 60, bY + 20, 34, 10, C.sh);
      p.ellipse(ox + 64, bY + 24, 28, 5.5, C.dk);
      // 근육 질감 & 흉터
      p.ellipse(ox + 78, bY - 10 + rearLift * 0.4, 21, 13, C.hi);
      p.ellipse(ox + 46, bY - 4, 17, 10, C.hi);
      p.line(ox + 54, bY - 2, ox + 66, bY + 12, C.sh);
      p.line(ox + 68, bY - 5, ox + 78, bY + 11, C.sh);
      // 옆구리 오랜 전투 흉터 3줄 (분노 시 붉게 열기)
      const scarCol = rage ? P.redLt : P.snoutDk;
      p.thickLine(ox + 52, bY + 1, ox + 63, bY + 14, 1.1, scarCol);
      p.thickLine(ox + 60, bY - 2, ox + 70, bY + 11, 1.0, rage ? P.oraLt : P.snout);
      p.thickLine(ox + 67, bY + 2, ox + 75, bY + 13, 0.9, scarCol);

      // 4) ★ 등에 덮인 거친 바위 껍질 (현무암 판갑 4겹 + 균열!)
      const rY = bY - 18 + rearLift * 0.5;
      // 뒤쪽 바위 갑판
      p.poly([
        [ox + 26, rY + 14], [ox + 34, rY + 2], [ox + 52, rY - 4],
        [ox + 58, rY + 10], [ox + 42, rY + 18],
      ], R.sh);
      p.poly([[ox + 34, rY + 2], [ox + 50, rY - 3], [ox + 52, rY + 4], [ox + 37, rY + 8]], R.md);
      p.line(ox + 35, rY + 2, ox + 49, rY - 2, R.hi);
      // 중앙 거대 현무암 등판
      p.poly([
        [ox + 46, rY + 12], [ox + 54, rY - 9], [ox + 76, rY - 13],
        [ox + 84, rY + 4], [ox + 66, rY + 16],
      ], R.md);
      p.poly([[ox + 55, rY - 8], [ox + 74, rY - 12], [ox + 78, rY - 3], [ox + 58, rY + 2]], R.hi);
      p.poly([[ox + 48, rY + 10], [ox + 66, rY + 15], [ox + 82, rY + 4], [ox + 64, rY + 8]], R.dk);
      // 앞어깨 솟은 바위 뿔 갑피
      p.poly([
        [ox + 72, rY + 8], [ox + 82, rY - 14], [ox + 101, rY - 10],
        [ox + 106, rY + 8], [ox + 86, rY + 15],
      ], R.md);
      p.poly([[ox + 83, rY - 12], [ox + 98, rY - 9], [ox + 97, rY], [ox + 82, rY - 2]], R.hi);
      p.poly([[ox + 74, rY + 7], [ox + 86, rY + 14], [ox + 104, rY + 7], [ox + 88, rY + 7]], R.dk);
      // 바위 껍질 균열 (평시 어두운 틈, 분노 시 시뻘건 용암 틈!)
      const crackCol = rage ? P.oraLt : P.ink;
      p.line(ox + 62, rY - 8, ox + 66, rY + 4, crackCol);
      p.line(ox + 66, rY + 4, ox + 73, rY + 9, crackCol);
      p.line(ox + 88, rY - 9, ox + 92, rY + 3, crackCol);
      p.line(ox + 41, rY + 4, ox + 47, rY + 12, crackCol);
      if (rage) {
        p.px(ox + 65, rY + 2, P.goldHi);
        p.px(ox + 90, rY - 2, P.goldHi);
        p.px(ox + 44, rY + 8, P.redLt);
      }

      // 5) ★ 재가 내려앉은 거친 등 갈기 (어두운 뿌리 + 하얀 잿가루 얹힌 뾰족 갈기!)
      const mY = rY - 6;
      const maneSpikes = [
        [ox + 28, mY + 14, ox + 35, mY - 1, ox + 43, mY + 7],
        [ox + 41, mY + 7,  ox + 51, mY - 12, ox + 60, mY - 1],
        [ox + 56, mY - 1,  ox + 68, mY - 18, ox + 78, mY - 5],
        [ox + 73, mY - 5,  ox + 87, mY - 20, ox + 97, mY - 5],
        [ox + 91, mY - 4,  ox + 103, mY - 15, ox + 109, mY + 4],
      ];
      for (const [x0, y0, tx, ty, x1, y1] of maneSpikes) {
        p.poly([[x0, y0], [tx, ty], [x1, y1], [Math.round((x0 + x1) / 2), Math.max(y0, y1) + 5]], C.dk);
        // 갈기 끝 재가 내려앉은 밝은 잿빛 하이라이트 (분노 시 끝자락이 붉게 달아오름!)
        p.poly([[tx - 3, ty + 5], [tx, ty], [tx + 3, ty + 6], [tx, ty + 9]], rage ? P.redLt : P.ashDustSh);
        p.line(tx - 2, ty + 3, tx, ty, rage ? P.oraHi : P.ashDust);
        p.px(tx, ty, rage ? P.goldHi : P.white);
      }
      // 등 바위 위에 흩뿌려진 잿가루 점
      for (const [ax2, ay2] of [[58, -5], [64, -8], [72, -6], [86, -8], [94, -4], [46, 2]]) {
        p.rect(ox + ax2, rY + ay2, 2, 1, P.ashDust);
      }

      // 6) 가까운 쪽 굵은 기둥 다리 & 발굽 (상태별 확연히 다른 동작!)
      if (isCharge) {
        // 전속력 질주: 뒷다리 힘차게 뒤로 차고 앞다리 정면으로 뻗음
        p.shadedCapsule(ox + 42, 76 + oy, ox + 12, 111, 8.6, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 5, 108, 15, 7, C.bk); p.hline(ox + 6, 108, 10, P.slateHi);
        p.shadedCapsule(ox + 95, 73 + oy, ox + 126, 108, 8.6, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 122, 105, 15, 7, C.bk); p.hline(ox + 124, 105, 10, rage ? P.oraLt : P.slateHi);
      } else if (isWind) {
        // 돌진 예고: 앞발을 들어 올려 땅을 긁는 동작!
        p.shadedCapsule(ox + 46, 78 + oy, ox + 40, 112, 8.4, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 34, 108, 15, 7, C.bk); p.hline(ox + 35, 108, 9, P.slate);
        // 들어 올려 땅을 긁는 앞다리 (무릎 굽혀 앞발굽 살짝 띄움)
        p.shadedCapsule(ox + 94, 74 + oy, ox + 104, 93 + oy, 8.2, C.hi, C.md, C.sh, C.dk);
        p.shadedCapsule(ox + 104, 93 + oy, ox + 96, 104 + oy, 7.2, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 89, 101 + oy, 14, 7, C.bk); p.hline(ox + 90, 101 + oy, 9, P.ashDust);
      } else if (isQuake) {
        // 잿빛 진동: 앞발로 땅을 내리찍기 위해 거대한 앞다리를 높이 쳐듦!
        p.shadedCapsule(ox + 48, 80 + oy * 0.3, ox + 46, 113, 8.8, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 40, 109, 15, 7, C.bk); p.hline(ox + 41, 109, 10, P.slate);
        p.shadedCapsule(ox + 94, 62 + rearLift, ox + 114, 82 + rearLift, 8.8, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 108, 79 + rearLift, 16, 8, C.bk); p.hline(ox + 109, 79 + rearLift, 11, rage ? P.oraHi : P.slateHi);
      } else if (isStun) {
        // 기절: 앞무릎이 살짝 꺾여 비틀거림
        p.shadedCapsule(ox + 46, 82 + oy, ox + 42, 112, 8.2, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 36, 108, 14, 7, C.bk);
        p.shadedCapsule(ox + 92, 82 + oy, ox + 102, 101 + oy, 8.0, C.hi, C.md, C.sh, C.dk);
        p.shadedCapsule(ox + 102, 101 + oy, ox + 96, 112, 7.6, C.md, C.sh, C.dk, C.bk);
        p.rect(ox + 90, 108, 14, 7, C.bk);
      } else {
        // 대기/이동: 묵직한 네 기둥 다리
        p.shadedCapsule(ox + 48, 78 + oy, ox + 46, 112, 8.6, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 40, 108, 15, 7, C.bk); p.hline(ox + 41, 108, 9, P.slate);
        p.shadedCapsule(ox + 95, 76 + oy, ox + 97, 112, 8.8, C.hi, C.md, C.sh, C.dk);
        p.rect(ox + 91, 108, 15, 7, C.bk); p.hline(ox + 92, 108, 9, P.slate);
      }

      // 7) 거대한 잿빛 엄니왕 머리 + 바위 이마갑피 + 넓은 코주둥이 + 뾰족한 귀
      const hx = ox + (isCharge ? 104 : isWind ? 100 : isStun ? 96 : isQuake ? 94 : 96);
      const hy = (isCharge ? 55 : isWind ? 52 : isStun ? 58 : isQuake ? 34 : 44) + oy * 0.7;

      // 뒤/앞 귀 (돌진·예고 시 뒤로 바짝 젖힘, 기절 시 축 처짐)
      if (isCharge || isWind) {
        p.poly([[hx + 2, hy + 4], [hx - 15, hy - 5], [hx - 4, hy + 11]], C.dk);
        p.poly([[hx + 9, hy + 3], [hx - 6, hy - 8], [hx + 5, hy + 10]], C.md);
        p.line(hx + 7, hy + 2, hx - 4, hy - 6, P.ashDustSh);
      } else if (isStun) {
        p.poly([[hx + 2, hy + 6], [hx - 10, hy + 14], [hx + 4, hy + 14]], C.dk);
        p.poly([[hx + 10, hy + 5], [hx - 1, hy + 15], [hx + 12, hy + 14]], C.md);
      } else {
        p.poly([[hx, hy + 5], [hx - 4, hy - 12], [hx + 10, hy + 2]], C.dk);
        p.poly([[hx + 9, hy + 5], [hx + 12, hy - 13], [hx + 19, hy + 5]], C.md);
        p.line(hx + 11, hy - 9, hx + 14, hy + 1, rage ? P.redLt : P.ashDust);
      }

      // 두개골 & 이마 바위 갑피
      p.ellipse(hx + 12, hy + 18, 22, 19, C.md);
      p.ellipse(hx + 10, hy + 11, 16, 9.5, C.hi);
      p.ellipse(hx + 12, hy + 29, 17, 8.5, C.sh);
      // 이마에 얹힌 왕관 같은 톱니 현무암 갑피
      p.poly([
        [hx - 2, hy + 10], [hx + 5, hy - 1], [hx + 15, hy + 3],
        [hx + 24, hy + 1], [hx + 29, hy + 12], [hx + 12, hy + 14],
      ], R.sh);
      p.poly([[hx + 5, hy], [hx + 15, hy + 4], [hx + 23, hy + 2], [hx + 24, hy + 9], [hx + 4, hy + 9]], R.hi);
      if (rage) p.line(hx + 9, hy + 3, hx + 18, hy + 10, P.oraHi);

      // 앞으로 돌출된 굵은 주둥이 & 코 원반
      p.poly([
        [hx + 23, hy + 10], [hx + 42, hy + 14], [hx + 44, hy + 26],
        [hx + 38, hy + 32], [hx + 20, hy + 32],
      ], C.sh);
      p.poly([[hx + 23, hy + 11], [hx + 40, hy + 14], [hx + 39, hy + 20], [hx + 22, hy + 19]], C.md);
      // 넓은 코 끝 원반 + 큰 콧구멍 2개
      p.rect(hx + 40, hy + 14, 6, 13, P.snout);
      p.vline(hx + 42, hy + 14, 10, P.snoutLt);
      p.vline(hx + 45, hy + 15, 11, P.snoutDk);
      p.rect(hx + 42, hy + 17, 2, 3, P.ink);
      p.rect(hx + 42, hy + 22, 2, 3, P.ink);

      // 기절 시 벌려 헐떡이는 입
      if (isStun) {
        p.ellipse(hx + 27, hy + 31, 9, 4.5, P.ink);
        p.ellipse(hx + 28, hy + 33, 5.5, 2.5, P.redLt);
      }

      // 8) ★ 거대한 은회색 엄니 (일반: 은회색 광택 + 쇠띠 / 분노: 시뻘겋게 달아오름!)
      // 뒤쪽 보조 엄니 (안쪽에서 솟음)
      p.poly([
        [hx + 27, hy + 26], [hx + 41, hy + 22], [hx + 47, hy + 7],
        [hx + 43, hy + 2], [hx + 38, hy + 13], [hx + 25, hy + 21],
      ], T.sh);
      p.line(hx + 29, hy + 23, hx + 43, hy + 4, T.md);

      // 앞쪽 초대형 주 엄니 (크고 웅장하게 휘어져 전방 상단으로 치솟음!)
      const tuskTilt = isStun ? 6 : (isCharge ? -2 : 0);
      p.poly([
        [hx + 20, hy + 30], [hx + 37, hy + 31 + tuskTilt * 0.4], [hx + 52, hy + 21 + tuskTilt * 0.7],
        [hx + 57, hy + 4 + tuskTilt], [hx + 51, hy - 5 + tuskTilt], [hx + 45, hy + 11 + tuskTilt * 0.6],
        [hx + 34, hy + 22 + tuskTilt * 0.3], [hx + 21, hy + 23],
      ], T.md);
      // 엄니 윗면 은빛 / 달아오른 백열 하이라이트
      p.poly([
        [hx + 23, hy + 25], [hx + 36, hy + 23 + tuskTilt * 0.3], [hx + 48, hy + 12 + tuskTilt * 0.6],
        [hx + 52, hy - 3 + tuskTilt], [hx + 54, hy + 4 + tuskTilt], [hx + 45, hy + 18 + tuskTilt * 0.6],
        [hx + 32, hy + 27 + tuskTilt * 0.3],
      ], T.hi);
      // 엄니 끝 백색 반짝 + 날카로운 엣지
      p.line(hx + 36, hy + 23 + tuskTilt * 0.3, hx + 52, hy - 3 + tuskTilt, T.spec);
      p.rect(hx + 50, hy - 5 + tuskTilt, 3, 4, P.white);
      // 엄니 아랫면 깊은 음영 + 전투 이빨 자국(notch)
      p.line(hx + 21, hy + 30, hx + 47, hy + 24 + tuskTilt * 0.6, T.dk);
      p.line(hx + 47, hy + 24 + tuskTilt * 0.6, hx + 56, hy + 6 + tuskTilt, T.sh);
      p.px(hx + 44, hy + 17 + tuskTilt * 0.5, P.ink); // 전투 흠집
      // 엄니 뿌리를 감싼 검은 쇠 반지(왕의 징표)
      p.thickLine(hx + 22, hy + 23, hx + 25, hy + 31, 2.2, P.steelDk);
      p.line(hx + 23, hy + 23, hx + 26, hy + 30, rage ? P.goldLt : P.steelHi);

      // 9) ★ 사나운 붉은 눈 (기절 시 핑글 X 눈!)
      const ex = hx + 18, ey = hy + 13;
      if (isStun) {
        p.rect(ex - 2, ey - 1, 9, 7, P.ink);
        p.line(ex - 1, ey, ex + 5, ey + 5, P.goldHi);
        p.line(ex + 5, ey, ex - 1, ey + 5, P.goldHi);
        p.px(ex + 2, ey + 2, P.white);
      } else {
        // 굵은 V자 분노 눈썹
        p.poly([[ex - 6, ey - 5], [ex + 10, ey - 1], [ex + 10, ey + 2], [ex - 6, ey - 2]], P.ink);
        p.rect(ex - 2, ey + 1, 9, 5, P.ink);
        p.rect(ex - 1, ey + 2, 7, 3, P.red);
        p.rect(ex + 1, ey + 2, 4, 3, P.redLt);
        p.rect(ex + 2, ey + 2, 2, 2, rage ? P.white : P.goldHi);
      }
    }, (fx) => {
      const ox = isCharge ? 8 : (isStun ? -2 : 0);
      const oy = (f2 ? 2 : 0) + (isWind ? 3 : 0) + (isCharge ? 6 : 0) + (isStun ? 8 : 0) + (isQuake ? -10 : 0);
      const hx = ox + (isCharge ? 104 : isWind ? 100 : isStun ? 96 : isQuake ? 94 : 96);
      const hy = (isCharge ? 55 : isWind ? 52 : isStun ? 58 : isQuake ? 34 : 44) + oy * 0.7;
      const ex = hx + 18, ey = hy + 13;

      if (!isStun) {
        // 붉은 눈 안광 잔광!
        fx.hline(ex - 7, ey + 3, 9, P.redLt);
        fx.px(ex + 2, ey + 3, P.white);
        if (rage || isCharge) {
          fx.hline(ex - 14, ey + 2, 9, P.red);
          fx.hline(ex - 11, ey + 3, 8, P.oraHi);
        }
      }
      if (rage) {
        // 분노 시 붉게 달아오른 엄니 열기 불꽃 & 끝자락 스파크!
        fx.px(hx + 52, hy - 7, P.white);
        fx.hline(hx + 49, hy - 5, 7, P.goldHi);
        fx.px(hx + 56, hy + 1, P.oraHi);
        fx.px(hx + 45, hy + 4, P.redLt);
        fx.px(hx + 38, hy + 14, P.oraLt);
      }
      if (isWind) {
        // 돌진 예고: 콧구멍에서 뿜어지는 뜨거운 콧김 + 땅 긁는 앞발 잿먼지!
        fx.ellipse(hx + 48, hy + 26, 4.2, 2.8, P.white);
        fx.ellipse(hx + 52, hy + 22, 3.0, 2.0, rage ? P.oraHi : P.ashDust);
        fx.rect(ox + 84, 108, 5, 3, P.ashHi);
        fx.rect(ox + 78, 105, 4, 2, P.ashDust);
      } else if (isCharge) {
        // 돌진 중: 거친 스미어 속도선 + 먼지 꼬리!
        fx.hline(4, 48, 22, rage ? P.redLt : P.ashDust);
        fx.hline(2, 64, 28, rage ? P.oraHi : P.white);
        fx.hline(8, 82, 24, P.ashHi);
        fx.hline(12, 98, 18, P.ashDirtHi);
        fx.ellipse(16, 106, 8, 4.5, P.ashHi);
        fx.ellipse(26, 109, 6, 3.5, P.ashDust);
      }
    }, null);
  }

  // v0.17 '잿빛 새끼 멧돼지' (44×36, Anchor [22, 31] — 작고 야무진 엄니가 돋은 미니 멧돼지!)
  function makeMinionBoar() {
    return makeSprite(44, 36, (p) => {
      const C = { hi: P.boarHi, md: P.boar, sh: P.boarSh, dk: P.boarDk, bk: P.boarBlk };
      // 짧은 다리 4개 + 작은 발굽
      p.rect(12, 24, 3, 7, C.dk); p.rect(11, 29, 4, 2, C.bk);
      p.rect(25, 24, 3, 7, C.dk); p.rect(25, 29, 4, 2, C.bk);
      p.rect(15, 24, 4, 7, C.sh); p.rect(14, 29, 4, 2, C.bk);
      p.rect(28, 24, 4, 7, C.sh); p.rect(28, 29, 4, 2, C.bk);
      // 말린 작은 꼬리
      p.line(10, 18, 6, 15, C.dk); p.px(5, 14, P.ashDust);
      // 통통한 아기 멧돼지 몸통
      p.ellipse(19, 19, 10.5, 6.8, C.md);
      p.ellipse(25, 18, 7.8, 6.8, C.md);
      p.ellipse(20, 23, 9.5, 2.8, C.sh);
      p.ellipse(21, 15, 6.5, 3.0, C.hi);
      // 새끼 등줄기 작은 잿빛 갈기 털
      p.poly([[12, 13], [16, 9], [20, 12], [24, 8], [28, 12], [18, 14]], C.dk);
      p.px(16, 10, P.ashDust); p.px(24, 9, P.ashDust);
      // 머리와 코주둥이
      p.poly([[27, 13], [28, 8], [31, 12]], C.md);
      p.ellipse(30, 18, 6.0, 5.2, C.md);
      p.ellipse(29, 15, 4.0, 2.5, C.hi);
      p.rect(35, 17, 4, 4, P.snout);
      p.px(37, 18, P.ink); p.px(37, 20, P.ink);
      // 작은 상아 엄니 (어미보다 훨씬 작게 삐죽!)
      p.poly([[32, 21], [36, 20], [37, 16], [34, 19]], P.tuskHi);
      p.px(37, 16, P.white);
      // 사나운 작은 붉은 눈
      p.rect(31, 16, 3, 2, P.ink);
      p.px(32, 16, P.redLt); p.px(33, 16, P.goldHi);
    }, (fx) => {
      fx.px(32, 16, P.redLt);
      fx.px(33, 16, P.goldHi);
    }, [22, 31, 13.5, 4.2]);
  }

  // v0.17 처치 연출용 부러진 은회색 엄니 스프라이트 (대형 · 소형)
  function makeBrokenTusk(large = true) {
    if (large) {
      return makeSprite(48, 34, (p) => {
        // 부러진 단면(톱니 파절면) + 휘어진 거대 은회색 엄니
        p.poly([[6, 26], [19, 25], [35, 17], [43, 6], [38, 3], [30, 12], [16, 18], [5, 17], [8, 22]], P.tuskMid);
        p.poly([[8, 20], [19, 19], [32, 12], [39, 4], [41, 7], [32, 16], [17, 23]], P.tuskHi);
        p.line(18, 19, 39, 4, P.tuskSpec);
        p.rect(38, 3, 3, 3, P.white);
        p.line(7, 26, 34, 18, P.tuskDk);
        // 부러진 뿌리 톱니 뼈 단면 + 어두운 금
        p.poly([[5, 17], [9, 19], [7, 22], [10, 24], [6, 26], [4, 22]], P.boneSh);
        p.px(6, 20, P.boneHi); p.px(8, 23, P.tuskDk);
        p.line(23, 17, 26, 22, P.ink); // 균열
      }, (fx) => {
        fx.px(39, 4, P.white);
      }, null);
    }
    return makeSprite(32, 24, (p) => {
      p.poly([[5, 18], [15, 17], [25, 10], [28, 4], [24, 3], [19, 9], [11, 13], [4, 13]], P.tuskMid);
      p.line(9, 14, 25, 4, P.tuskHi);
      p.px(26, 4, P.white);
      p.line(5, 18, 23, 12, P.tuskDk);
      p.rect(4, 13, 3, 5, P.boneSh);
    }, null, null);
  }

  // v0.17 울타리 밖 동북쪽 아직 닫힌 지역 탑 터 (다음 업데이트 예고 장식!)
  function makeTowerRuins(isRegion2 = false) {
    return makeSprite(76, 64, (p) => {
      const sHi = isRegion2 ? P.slateHi : P.stoneHi;
      const sMd = isRegion2 ? P.slate : P.stone;
      const sSh = isRegion2 ? P.slateSh : P.stoneSh;
      const sDk = isRegion2 ? P.slateDk : P.stoneDk;
      const rune = isRegion2 ? P.emberHi : P.swampHi;
      const runeDk = isRegion2 ? P.emberDim : P.swampSh;

      // 1) 원형 고대 석조 기단(탑 터 바닥)
      p.ellipse(38, 48, 32, 13, sDk);
      p.ellipse(38, 46, 30, 11.5, sSh);
      p.ellipse(38, 45, 25, 9, sMd);
      // 중앙 봉인 룬 원
      p.ellipse(38, 45, 15, 5.5, runeDk);
      p.ellipse(38, 45, 12, 4.2, sSh);
      p.hline(32, 45, 13, rune);
      p.vline(38, 42, 7, rune);

      // 2) 부서진 고대 탑 기둥 2개 + 중앙 봉인된 석문 아치
      // 좌측 부서진 기둥
      p.rect(14, 22, 9, 22, sSh);
      p.rect(15, 22, 5, 20, sMd);
      p.hline(14, 22, 8, sHi);
      p.poly([[14, 22], [18, 16], [23, 22]], sHi);
      // 우측 부서진 기둥
      p.rect(53, 25, 9, 19, sSh);
      p.rect(54, 25, 5, 17, sMd);
      p.hline(53, 25, 8, sHi);
      p.poly([[53, 25], [58, 19], [62, 25]], sMd);
      // 중앙 봉인된 탑 입구 아치
      p.rect(25, 16, 26, 26, sSh);
      p.rect(26, 16, 24, 4, sHi);
      p.rect(27, 20, 22, 22, sDk);
      // 닫힌 석조 문 + X자 쇠사슬 봉인!
      p.rect(30, 23, 16, 19, P.ink);
      p.rect(31, 24, 14, 17, sDk);
      p.line(30, 24, 46, 40, P.steel);
      p.line(46, 24, 30, 40, P.steel);
      p.line(30, 25, 45, 40, P.steelHi);
      // 중앙 봉인 자물쇠 보석
      p.rect(36, 30, 5, 5, P.steelDk);
      p.rect(37, 31, 3, 3, rune);
      p.px(37, 31, P.white);
      // 이끼(지역1) / 잿더미(지역2) 장식
      if (!isRegion2) {
        p.rect(15, 38, 5, 3, P.leaf); p.px(16, 37, P.leafLt);
        p.rect(54, 39, 5, 3, P.leaf); p.rect(26, 17, 6, 2, P.leafLt);
      } else {
        p.rect(15, 39, 5, 3, P.ashDustSh); p.px(16, 38, P.ashDust);
        p.rect(53, 40, 6, 2, P.emberGlow); p.rect(28, 17, 6, 2, P.ashDust);
      }
    }, null, [38, 52, 31, 11]);
  }

  // =========================================================================
  // v0.18 마을 동북쪽 울타리 바깥 지역 탑 입구 (88×104, Anchor [44, 86])
  // closed: 닫힌 터 / 공사 중 (나무·철 비계, 쇠사슬 닫힌 아치, 꺼진 화로)
  // open:   완성 후 문이 열리고 빛나는 석탑 (들판=청록 정수 빛 석탑, 고원=은회색 광석 박힌 석탑)
  // =========================================================================
  function makeTowerEntrance(isRegion2 = false, isOpen = false) {
    return makeSprite(88, 104, (p) => {
      const sHi = isRegion2 ? P.slateHi : P.stoneHi;
      const sMd = isRegion2 ? P.slate : P.stone;
      const sSh = isRegion2 ? P.slateSh : P.stoneSh;
      const sDk = isRegion2 ? P.slateDk : P.stoneDk;
      const aSpec = isRegion2 ? P.oreSpec : P.essSpec;
      const aHi = isRegion2 ? P.oreHi : P.essHi;
      const aLt = isRegion2 ? P.oreLt : P.essLt;
      const aMd = isRegion2 ? P.ore : P.ess;
      const aSh = isRegion2 ? P.oreSh : P.essSh;
      const aDk = isRegion2 ? P.oreDk : P.essDk;

      // 1) 넓은 석조 기단 + 계단 (마을 쪽으로 열린 입구 계단)
      p.ellipse(44, 86, 36, 13, sDk);
      p.ellipse(44, 84, 34, 11.5, sSh);
      p.ellipse(44, 82, 29, 9.2, sMd);
      p.ellipse(44, 81, 24, 7.2, isOpen ? aDk : sSh);
      // 앞쪽 2단 석조 계단
      p.rect(31, 84, 26, 4, sMd); p.hline(31, 84, 26, sHi); p.hline(31, 87, 26, sDk);
      p.rect(28, 88, 32, 4, sSh); p.hline(28, 88, 32, sMd); p.hline(28, 91, 32, P.ink);

      if (!isOpen) {
        // --- 닫힌 터 / 공사 중 상태 ---
        // 반쯤 쌓아 올린 하단 탑 벽체 (들쭉날쭉 미완성 석재)
        p.rect(20, 48, 48, 34, sSh);
        p.rect(22, 50, 44, 30, sMd);
        p.vline(20, 48, 34, sHi); p.vline(67, 48, 34, sDk);
        for (let y = 54; y <= 78; y += 6) p.hline(21, y, 46, sSh);
        // 들쭉날쭉 미완성 상단 돌덩이
        p.rect(20, 42, 14, 7, sMd); p.hline(20, 42, 14, sHi);
        p.rect(54, 44, 14, 5, sSh); p.hline(54, 44, 13, sMd);
        p.rect(34, 45, 19, 4, sSh);
        // 닫힌 아치 석문 + X자 쇠사슬 & 자물쇠 봉인
        p.rect(32, 56, 24, 26, sDk);
        p.ellipse(44, 58, 12, 8, sDk);
        p.rect(34, 58, 20, 24, P.ink);
        p.rect(35, 59, 18, 22, sDk);
        p.line(35, 60, 52, 79, P.steel); p.line(52, 60, 35, 79, P.steel);
        p.line(35, 61, 51, 79, P.steelHi);
        p.rect(41, 66, 6, 7, P.steelDk); p.rect(42, 67, 4, 5, aSh); p.px(43, 68, aLt);
        // 공사 중 나무/철제 비계 & 밧줄
        const scf = isRegion2 ? P.steelSh : P.wood;
        const scfHi = isRegion2 ? P.steelLt : P.woodHi;
        const scfDk = isRegion2 ? P.steelDk : P.woodDk;
        p.rect(14, 34, 3, 48, scf); p.vline(14, 34, 48, scfHi); p.vline(16, 34, 48, scfDk);
        p.rect(71, 37, 3, 45, scf); p.vline(71, 37, 45, scfHi); p.vline(73, 37, 45, scfDk);
        p.rect(12, 42, 64, 3, scf); p.hline(12, 42, 64, scfHi);
        p.line(16, 44, 29, 57, scfDk); p.line(71, 44, 59, 57, scfDk);
        // 바닥에 쌓아둔 돌덩이·재료
        p.rect(11, 78, 9, 6, sMd); p.hline(11, 78, 9, sHi);
        p.rect(15, 74, 7, 5, sSh); p.hline(15, 74, 7, sMd);
        p.rect(68, 79, 9, 5, sSh); p.hline(68, 79, 9, sHi);
        if (!isRegion2) {
          p.rect(22, 73, 6, 4, P.leaf); p.px(23, 72, P.leafLt);
          p.rect(58, 75, 5, 3, P.leaf); p.rect(37, 46, 8, 2, P.leafLt);
        } else {
          // 잠든 은회색 광석 바위 조각
          p.poly([[67, 79], [71, 73], [75, 79]], P.oreSh); p.px(71, 75, P.oreLt);
          p.rect(22, 76, 6, 3, P.ashDustSh);
        }
        return;
      }

      // --- 완성 후: 활짝 열려 빛나는 2단 지역 석탑! ---
      // 1) 상단 2층 탑신 + 뾰족 석조 지붕/첨탑
      p.rect(26, 24, 36, 26, sSh);
      p.rect(28, 24, 32, 26, sMd);
      p.vline(26, 24, 26, sHi); p.vline(61, 24, 26, sDk);
      for (let y = 30; y <= 46; y += 6) p.hline(27, y, 34, sSh);
      // 2층 창문(은은한 빛샘)
      p.rect(40, 31, 8, 12, P.ink);
      p.ellipse(44, 33, 4, 3, P.ink);
      p.rect(41, 33, 6, 9, aMd);
      p.rect(42, 34, 4, 7, aHi);
      p.vline(43, 34, 6, aSpec);

      // 지붕 처마 + 뾰족 지붕
      p.rect(22, 22, 44, 4, sHi); p.hline(22, 25, 44, sDk);
      p.poly([[23, 22], [44, 6], [65, 22]], sSh);
      p.poly([[26, 22], [44, 8], [56, 22]], sMd);
      p.line(25, 21, 44, 7, sHi);
      // 꼭대기 거대 결정 첨탑 (들판=청록 정수 결정 / 고원=은회색 광석 결정)
      p.poly([[44, 1], [49, 8], [47, 14], [41, 14], [39, 8]], aMd);
      p.poly([[44, 2], [47, 8], [44, 13], [41, 8]], aHi);
      p.vline(43, 3, 7, aSpec);
      if (isRegion2) {
        // 고원 탑: 옆에 삐죽 솟은 보조 은회색 광석 결정들 + 붉은 깃발 띠
        p.poly([[36, 13], [39, 8], [41, 14]], P.oreLt); p.px(39, 9, P.oreSpec);
        p.poly([[47, 14], [50, 9], [52, 14]], P.ore); p.px(50, 10, P.oreHi);
      }

      // 2) 하단 1층 탑 본체 (좌우 묵직한 석주 + 장식)
      p.rect(19, 47, 50, 35, sSh);
      p.rect(21, 48, 46, 33, sMd);
      p.rect(17, 46, 54, 4, sHi); p.hline(17, 49, 54, sDk);
      p.vline(19, 49, 33, sHi); p.vline(68, 49, 33, sDk);
      for (let y = 55; y <= 77; y += 6) p.hline(20, y, 48, sSh);

      // 지역별 탑 외벽 장식 (들판=이끼 덩굴 + 청록 룬 / 고원=박힌 은회색 광석 덩어리 + 붉은 천)
      if (!isRegion2) {
        p.rect(21, 51, 5, 10, P.leaf); p.rect(22, 50, 3, 7, P.leafLt); p.px(23, 52, P.leafHi);
        p.rect(62, 53, 5, 12, P.leafSh); p.rect(62, 53, 3, 8, P.leaf);
        p.rect(28, 25, 5, 5, P.leaf); p.px(29, 25, P.leafLt);
        p.rect(55, 47, 6, 3, P.leafLt);
        // 기둥 청록 정수 룬 각인
        p.vline(25, 62, 10, P.essLt); p.px(25, 64, P.essSpec);
        p.vline(62, 62, 10, P.essLt); p.px(62, 64, P.essSpec);
      } else {
        // 벽면에 굵직하게 박힌 은회색 광석 결정 덩어리 4곳!
        p.poly([[20, 62], [25, 55], [29, 60], [26, 67], [20, 66]], P.ore);
        p.poly([[22, 61], [25, 56], [27, 60], [24, 64]], P.oreHi); p.px(25, 57, P.oreSpec);
        p.poly([[59, 60], [64, 54], [68, 60], [66, 66], [60, 65]], P.ore);
        p.poly([[61, 60], [64, 55], [66, 60]], P.oreHi); p.px(64, 56, P.oreSpec);
        p.poly([[29, 37], [33, 32], [36, 38], [31, 41]], P.oreLt); p.px(33, 33, P.oreSpec);
        p.poly([[53, 39], [57, 34], [60, 40], [55, 42]], P.oreLt); p.px(57, 35, P.oreHi);
        // 입구 양옆 붉은 고원 천 띠
        p.rect(28, 52, 3, 12, P.red); p.vline(28, 52, 10, P.redLt);
        p.rect(57, 52, 3, 12, P.red); p.vline(57, 52, 10, P.redLt);
      }

      // 3) 활짝 열린 아치형 입구 + 안쪽 나선 계단 + 영롱한 빛샘!
      p.rect(31, 55, 26, 27, sDk);
      p.ellipse(44, 57, 13, 8, sDk);
      // 아치 테두리 밝은 석재
      p.ellipse(44, 57, 12, 7.2, sHi);
      p.rect(32, 57, 24, 25, sHi);
      // 내부 어둠 + 영롱한 포탈 빛
      p.ellipse(44, 58, 10, 6.2, P.ink);
      p.rect(34, 58, 20, 24, P.ink);
      p.ellipse(44, 65, 8.5, 11, aDk);
      p.ellipse(44, 66, 6.5, 9, aSh);
      p.ellipse(44, 68, 4.5, 6.5, aMd);
      p.ellipse(44, 70, 2.8, 4.2, aHi);
      // 안쪽 희미한 석조 나선 계단 디딤돌 3단
      p.hline(36, 78, 16, sSh); p.hline(38, 74, 12, aLt); p.hline(40, 70, 8, aHi);
      // 활짝 열린 양문짝 석문(안쪽 양옆)
      p.rect(31, 59, 3, 22, sSh); p.vline(33, 60, 20, aLt);
      p.rect(54, 59, 3, 22, sSh); p.vline(54, 60, 20, aLt);

      // 4) 입구 양옆 석조 화로 2개 (불꽃은 draw에서 라이브 흔들림 + 여기 기본 불꽃!)
      for (const bx of [15, 69]) {
        p.rect(bx, 72, 6, 12, sDk); p.vline(bx, 72, 12, sMd);
        p.rect(bx - 1, 70, 8, 3, sHi);
        p.ellipse(bx + 3, 68, 3.2, 3.5, isRegion2 ? P.oraLt : P.essLt);
        p.ellipse(bx + 3, 67, 2.0, 2.4, isRegion2 ? P.goldHi : P.essHi);
        p.px(bx + 3, 66, P.white);
      }
    }, (fx) => {
      if (isOpen) {
        fx.px(44, 3, P.white);
        fx.px(44, 69, P.white);
        if (isRegion2) { fx.px(25, 57, P.white); fx.px(64, 56, P.white); }
      }
    }, [44, 86, 35, 12]);
  }

  // v0.18 처치 연출용 청록 정수 왕관 (정수 왕관 슬라임 격파 시 데구르르!)
  function makeEssenceCrown() {
    return makeSprite(36, 28, (p) => {
      p.rect(7, 17, 22, 5, P.essSh);
      p.hline(8, 17, 20, P.essHi);
      p.poly([[7, 17], [5, 8], [12, 13], [18, 3], [24, 13], [31, 8], [29, 17]], P.essLt);
      p.poly([[18, 4], [21, 13], [18, 17], [15, 13]], P.essHi);
      p.vline(17, 5, 9, P.essSpec);
      p.px(6, 9, P.essSpec); p.px(30, 9, P.essSpec);
      p.rect(16, 14, 4, 4, P.essSpec); p.px(17, 15, P.white);
    }, (fx) => {
      fx.px(18, 3, P.white); fx.px(17, 15, P.white);
    }, null);
  }

  // =========================================================================
  // v0.18 탑 5층 미니 보스 ①: 정수 왕관 슬라임 (96×88, Anchor [48, 76])
  // 늪의 왕 축소판(~75%) + 머리에 찬란한 청록 정수 결정 왕관(1포인트 장식!)
  // =========================================================================
  function makeTowerSlime(opts = {}) {
    const rage = !!opts.rage;
    const pose = opts.pose || 'idle';
    const f2 = pose === 'idle2';
    const isWind = pose === 'wind';
    const isTired = pose === 'tired';

    return makeSprite(96, 88, (p) => {
      const cx = 48, baseY = 76;
      const topShift = isTired ? 5 : (isWind ? -3 : (f2 ? 2 : 0));
      const cHi  = rage ? '#62dfb8' : P.swampHi;
      const cLt  = rage ? '#2c8f78' : P.swampLt;
      const cMid = rage ? '#1a5a52' : P.swamp;
      const cSh  = rage ? '#10363c' : P.swampSh;
      const cDk  = rage ? '#0a1f28' : P.swampDk;

      // 1) 바닥 점액 밑단 + 축소된 늪의 왕 돔 몸체
      p.ellipse(cx, baseY - 8, 37, 11, cDk);
      p.ellipse(cx - 20, baseY - 4, 14, 5.5, cSh);
      p.ellipse(cx + 21, baseY - 4, 14, 5.2, cSh);
      p.ellipse(cx, baseY - 23 + topShift * 0.4, 35, 25 - topShift * 0.3, cMid);
      p.ellipse(cx, baseY - 31 + topShift * 0.6, 29, 19 - topShift * 0.2, cMid);
      p.ellipse(cx - 4, baseY - 35 + topShift * 0.7, 23, 14, cLt);
      p.ellipse(cx - 7, baseY - 41 + topShift * 0.8, 16, 8, cHi);
      p.ellipse(cx + 3, baseY - 10, 32, 9, cSh);
      p.ellipse(cx + 1, baseY - 6, 28, 5, cDk);
      // 몸통 속 빛나는 청록 정수 코어 & 정수 방울 3개!
      p.ellipse(cx, baseY - 22 + topShift * 0.4, 16, 10, rage ? '#2b3e5c' : P.essDk);
      p.ellipse(cx, baseY - 22 + topShift * 0.4, 10, 6, rage ? P.ess : P.essSh);
      p.ellipse(cx - 17, baseY - 24 + (f2 ? -1 : 1), 4.5, 4.5, P.essLt); p.px(cx - 18, baseY - 25, P.essSpec);
      p.ellipse(cx + 18, baseY - 21 + (f2 ? 1 : -1), 4.0, 4.0, P.essLt); p.px(cx + 17, baseY - 22, P.essSpec);
      p.ellipse(cx + 11, baseY - 34, 3.0, 3.0, P.essHi); p.px(cx + 10, baseY - 35, P.white);
      // 젤리 광택
      p.ellipse(cx - 17, baseY - 36 + topShift * 0.5, 6, 3.5, P.swampSpec);
      p.px(cx - 19, baseY - 37 + topShift * 0.5, P.white);

      // 2) 사나운 눈썹 + 청록-황금 빛 눈 + 입
      const eyeY = baseY - 27 + topShift * 0.5;
      if (isTired) {
        p.line(cx - 16, eyeY - 2, cx - 9, eyeY + 2, P.ink);
        p.line(cx - 9, eyeY - 2, cx - 16, eyeY + 2, P.ink);
        p.line(cx + 9, eyeY - 2, cx + 16, eyeY + 2, P.ink);
        p.line(cx + 16, eyeY - 2, cx + 9, eyeY + 2, P.ink);
        p.ellipse(cx, eyeY + 11, 7, 4.2, P.ink);
        p.ellipse(cx, eyeY + 12, 4.5, 2.5, P.essSh);
      } else {
        const eCol = rage ? P.redLt : P.essHi;
        const eCore = rage ? P.goldHi : P.white;
        p.rect(cx - 17, eyeY - 2, 9, 6, P.ink); p.rect(cx - 16, eyeY - 1, 7, 4, eCol); p.rect(cx - 14, eyeY, 3, 2, eCore);
        p.rect(cx + 8, eyeY - 2, 9, 6, P.ink);  p.rect(cx + 9, eyeY - 1, 7, 4, eCol);  p.rect(cx + 11, eyeY, 3, 2, eCore);
        // 굵은 V자 눈썹
        p.thickLine(cx - 19, eyeY - 6, cx - 7, eyeY - 2, 1.5, P.ink);
        p.thickLine(cx + 19, eyeY - 6, cx + 7, eyeY - 2, 1.5, P.ink);
        // 입
        p.poly([[cx - 11, eyeY + 9], [cx - 4, eyeY + 12], [cx + 4, eyeY + 12], [cx + 11, eyeY + 9], [cx + 8, eyeY + 15], [cx - 8, eyeY + 15]], P.ink);
        p.hline(cx - 7, eyeY + 10, 3, P.white); p.hline(cx + 4, eyeY + 10, 3, P.white);
      }

      // 3) ★ 1포인트 장식: 머리에 얹힌 찬란한 청록 정수 결정 왕관!
      const cwX = cx + 2, cwY = baseY - 50 + topShift;
      const crSpec = rage ? P.white : P.essSpec;
      const crHi   = rage ? P.oraHi : P.essHi;
      const crLt   = rage ? P.essHi : P.essLt;
      const crMd   = rage ? P.essLt : P.ess;
      const crSh   = rage ? P.ess : P.essSh;
      // 왕관 기단 띠
      p.poly([[cwX - 15, cwY + 4], [cwX + 15, cwY + 3], [cwX + 14, cwY + 8], [cwX - 14, cwY + 9]], crSh);
      p.hline(cwX - 14, cwY + 4, 28, crHi);
      // 5개의 뾰족한 청록 정수 결정 뿔 (중앙 결정이 가장 크고 영롱!)
      p.poly([[cwX - 15, cwY + 4], [cwX - 18, cwY - 7], [cwX - 10, cwY + 1]], crMd);
      p.line(cwX - 17, cwY - 6, cwX - 13, cwY + 3, crHi);
      p.poly([[cwX - 11, cwY + 4], [cwX - 8, cwY - 12], [cwX - 3, cwY + 2]], crLt);
      p.line(cwX - 8, cwY - 11, cwX - 7, cwY + 3, crSpec);
      p.poly([[cwX - 5, cwY + 4], [cwX, cwY - 17], [cwX + 5, cwY + 4]], crLt);
      p.poly([[cwX - 3, cwY + 3], [cwX, cwY - 15], [cwX + 2, cwY + 3]], crHi);
      p.vline(cwX, cwY - 15, 14, crSpec);
      p.poly([[cwX + 3, cwY + 3], [cwX + 8, cwY - 12], [cwX + 11, cwY + 3]], crLt);
      p.line(cwX + 8, cwY - 11, cwX + 7, cwY + 2, crHi);
      p.poly([[cwX + 10, cwY + 3], [cwX + 17, cwY - 7], [cwX + 15, cwY + 4]], crMd);
      // 중앙 보석 (밝게 빛나는 정수 물방울 보석)
      p.rect(cwX - 2, cwY, 5, 5, P.ink);
      p.rect(cwX - 1, cwY + 1, 3, 3, rage ? P.oraHi : P.essSpec);
      p.px(cwX - 1, cwY + 1, P.white);
    }, (fx) => {
      // 왕관 첨탑 반짝임
      fx.px(50, 9 + (isTired ? 5 : (isWind ? -3 : (f2 ? 2 : 0))), P.white);
      fx.px(42, 14 + (isTired ? 5 : (isWind ? -3 : (f2 ? 2 : 0))), P.essSpec);
      fx.px(58, 14 + (isTired ? 5 : (isWind ? -3 : (f2 ? 2 : 0))), P.essSpec);
    }, [48, 76, 36, 12]);
  }

  // =========================================================================
  // v0.18 탑 5층 미니 보스 ②: 광석 엄니 멧돼지 (124×100, Anchor [58, 86])
  // 엄니왕 축소판(~75%) + 등갑에 박힌 은빛 광석 결 + 거대한 각진 은빛 광석 엄니(1포인트 장식!)
  // =========================================================================
  function makeTowerBoar(opts = {}) {
    const rage = !!opts.rage;
    const pose = opts.pose || 'idle';
    const f2 = pose === 'idle2';
    const isWind = pose === 'wind';
    const isCharge = pose === 'charge';
    const isStun = pose === 'stun';

    return makeSprite(124, 100, (p) => {
      const C = rage
        ? { hi: '#8d8798', md: '#575263', sh: '#393444', dk: '#221e2b', bk: P.ink }
        : { hi: P.boarHi, md: P.boar, sh: P.boarSh, dk: P.boarDk, bk: P.boarBlk };
      const R = { hi: P.rockHi, md: P.rockMid, sh: P.rockSh, dk: P.rockDk };
      // ★ 은빛 광석 엄니 팔레트 (분노 시에도 은청-백금 광채 + 붉은 열기 심지!)
      const O = rage
        ? { spec: P.white, hi: P.oreHi, md: P.oraLt, sh: P.redLt, dk: P.redSh }
        : { spec: P.oreSpec, hi: P.oreHi, md: P.oreLt, sh: P.ore, dk: P.oreSh };

      const ox = isCharge ? 6 : (isStun ? -2 : 0);
      const oy = (f2 ? 2 : 0) + (isWind ? 2 : 0) + (isCharge ? 4 : 0) + (isStun ? 6 : 0);

      // 1) 뒷다리·앞다리 (먼 쪽)
      if (isCharge) {
        p.shadedCapsule(ox + 28, 57 + oy, ox + 12, 82, 5.5, C.md, C.sh, C.dk, C.bk);
        p.rect(ox + 8, 80, 10, 5, C.bk);
        p.shadedCapsule(ox + 70, 56 + oy, ox + 90, 80, 5.5, C.md, C.sh, C.dk, C.bk);
        p.rect(ox + 86, 78, 10, 5, C.bk);
      } else {
        p.shadedCapsule(ox + 32, 58 + oy, ox + 26, 84, 5.8, C.md, C.sh, C.dk, C.bk);
        p.rect(ox + 21, 81, 10, 5, C.bk);
        p.shadedCapsule(ox + 66, 57 + oy, ox + 65, 83, 5.8, C.md, C.sh, C.dk, C.bk);
        p.rect(ox + 60, 80, 10, 5, C.bk);
      }

      // 2) 꼬리
      const tY = (isCharge ? 42 : 48) + oy * 0.6;
      p.thickLine(ox + 20, tY + 4, ox + 11, tY, 1.6, C.dk);
      p.ellipse(ox + 9, tY - 4, 3.2, 3.0, rage ? P.redLt : P.oreLt);

      // 3) 묵직한 축소 엄니왕 통몸 & 어깨
      const bY = 50 + oy;
      p.ellipse(ox + 42, bY + 1, 27, 19, C.md);
      p.ellipse(ox + 63, bY - 3, 23, 20, C.md);
      p.ellipse(ox + 45, bY + 15, 25, 7.5, C.sh);
      p.ellipse(ox + 48, bY + 18, 21, 4.2, C.dk);
      p.ellipse(ox + 58, bY - 8, 15, 9, C.hi);

      // 4) 등갑 현무암 판 + ★ 박혀 빛나는 은빛 광석 결정 조각들!
      p.poly([[ox + 20, bY - 6], [ox + 38, bY - 21], [ox + 62, bY - 23], [ox + 76, bY - 12], [ox + 68, bY - 3], [ox + 32, bY - 2]], R.sh);
      p.poly([[ox + 24, bY - 8], [ox + 40, bY - 19], [ox + 60, bY - 21], [ox + 72, bY - 12], [ox + 62, bY - 6], [ox + 34, bY - 5]], R.md);
      p.line(ox + 28, bY - 13, ox + 66, bY - 17, R.hi);
      // 등 위에 솟은 각진 은빛 광석 결정 3개!
      p.poly([[ox + 33, bY - 14], [ox + 37, bY - 26], [ox + 43, bY - 15]], P.ore);
      p.poly([[ox + 35, bY - 15], [37 + ox, bY - 25], [ox + 39, bY - 15]], P.oreHi);
      p.px(ox + 37, bY - 24, P.oreSpec);
      p.poly([[ox + 47, bY - 17], [ox + 52, bY - 30], [ox + 58, bY - 18]], P.ore);
      p.poly([[ox + 49, bY - 18], [ox + 52, bY - 29], [ox + 54, bY - 18]], P.oreHi);
      p.vline(ox + 52, bY - 28, 7, P.oreSpec);
      p.poly([[ox + 61, bY - 15], [ox + 66, bY - 24], [ox + 70, bY - 13]], P.oreLt);
      p.px(ox + 66, bY - 23, P.oreSpec);

      // 5) 가까운 쪽 뒷다리·앞다리 (돌진 예고 시 앞발 들기)
      if (isCharge) {
        p.shadedCapsule(ox + 38, 60 + oy, ox + 22, 85, 6.0, C.hi, C.md, C.sh, C.bk);
        p.rect(ox + 17, 82, 11, 5, C.bk);
        p.shadedCapsule(ox + 64, 58 + oy, ox + 82, 84, 6.0, C.hi, C.md, C.sh, C.bk);
        p.rect(ox + 78, 81, 11, 5, C.bk);
      } else if (isWind) {
        p.shadedCapsule(ox + 36, 60 + oy, ox + 32, 85, 6.0, C.hi, C.md, C.sh, C.bk);
        p.rect(ox + 27, 82, 11, 5, C.bk);
        p.shadedCapsule(ox + 65, 58 + oy, ox + 76, 74 + oy, 6.0, C.hi, C.md, C.sh, C.bk);
        p.rect(ox + 73, 72 + oy, 10, 5, C.bk);
      } else {
        p.shadedCapsule(ox + 36, 60 + oy, ox + 33, 85, 6.0, C.hi, C.md, C.sh, C.bk);
        p.rect(ox + 28, 82, 11, 5, C.bk);
        p.shadedCapsule(ox + 64, 58 + oy, ox + 66, 85, 6.0, C.hi, C.md, C.sh, C.bk);
        p.rect(ox + 61, 82, 11, 5, C.bk);
      }

      // 6) 머리 · 코 · 붉은 눈
      const hx = ox + (isCharge ? 82 : 76);
      const hy = (isCharge ? 54 : (isWind ? 55 : 50)) + oy;
      p.ellipse(hx, hy, 18, 15, C.md);
      p.ellipse(hx - 2, hy - 5, 13, 8, C.hi);
      p.ellipse(hx + 2, hy + 8, 14, 6, C.sh);
      // 귀
      p.poly([[hx - 10, hy - 10], [hx - 14, hy - 20], [hx - 4, hy - 14]], C.sh);
      p.poly([[hx - 11, hy - 12], [hx - 13, hy - 18], [hx - 6, hy - 14]], C.hi);
      // 콧등
      p.ellipse(hx + 16, hy + 4, 7, 6, P.snout);
      p.ellipse(hx + 17, hy + 3, 5, 4, P.snoutLt);
      p.rect(hx + 16, hy + 2, 2, 3, P.snoutDk); p.rect(hx + 20, hy + 2, 2, 3, P.snoutDk);
      // 눈
      if (isStun) {
        p.line(hx + 4, hy - 5, hx + 10, hy + 1, P.goldHi);
        p.line(hx + 10, hy - 5, hx + 4, hy + 1, P.goldHi);
      } else {
        p.rect(hx + 3, hy - 5, 8, 5, P.ink);
        p.rect(hx + 4, hy - 4, 6, 3, P.redLt);
        p.rect(hx + 6, hy - 4, 2, 2, P.goldHi);
        p.thickLine(hx + 1, hy - 8, hx + 12, hy - 5, 1.4, P.ink);
      }

      // 7) ★ 1포인트 장식: 거대하고 각진 은빛 광석 엄니 (결정 면 분할 + 백은 하이라이트!)
      // 뒤쪽 보조 광석 엄니
      p.poly([[hx + 16, hy + 8], [hx + 27, hy + 2], [hx + 34, hy - 10], [hx + 25, hy - 2], [hx + 14, hy + 4]], O.sh);
      p.line(hx + 17, hy + 6, hx + 33, hy - 9, O.hi);
      // 앞쪽 거대 주 은빛 광석 엄니 (각진 크리스탈 엣지!)
      p.poly([
        [hx + 8, hy + 12], [hx + 20, hy + 11], [hx + 33, hy + 1],
        [hx + 40, hy - 16], [hx + 34, hy - 10], [hx + 24, hy + 2], [hx + 10, hy + 5]
      ], O.md);
      p.poly([
        [hx + 12, hy + 9], [hx + 24, hy + 5], [hx + 37, hy - 13],
        [hx + 31, hy - 5], [hx + 20, hy + 4]
      ], O.hi);
      // 날카로운 결정 능선 하이라이트
      p.line(hx + 15, hy + 7, hx + 38, hy - 14, O.spec);
      p.px(hx + 39, hy - 15, P.white);
      // 엄니 뿌리 광석 덩어리 덮개
      p.poly([[hx + 6, hy + 6], [hx + 13, hy + 4], [hx + 15, hy + 12], [hx + 8, hy + 13]], P.oreSh);
      p.px(hx + 10, hy + 7, P.oreHi);
    }, (fx) => {
      // 은빛 광석 엄니 & 등갑 광석 반짝임
      const ox = isCharge ? 6 : (isStun ? -2 : 0);
      const oy = (f2 ? 2 : 0) + (isWind ? 2 : 0) + (isCharge ? 4 : 0) + (isStun ? 6 : 0);
      const hx = ox + (isCharge ? 82 : 76);
      const hy = (isCharge ? 54 : (isWind ? 55 : 50)) + oy;
      fx.px(hx + 39, hy - 15, P.white);
      fx.px(ox + 52, 22 + oy, P.white);
    }, [58, 86, 48, 16]);
  }

  // =========================================================================
  // v0.15 보스 '늪의 왕 슬라임' (128×116, Anchor [64, 102] — 일반 슬라임 약 3배!)
  // 어두운 늪 청록 반투명 젤리 + 비뚤어진 녹슨 황금 왕관 + 몸속 나뭇가지·낡은 검·거품 + 굵은 눈썹·황금 눈·사나운 입
  // opts: { rage: bool, pose: 'idle'|'idle2'|'wind'|'tired' }
  // =========================================================================
  function drawRustyCrown(p, cx, cy, tiltDeg, rage) {
    const rad = (tiltDeg * Math.PI) / 180;
    const cs = Math.cos(rad), sn = Math.sin(rad);
    const rot = (dx, dy) => [cx + dx * cs - dy * sn, cy + dx * sn + dy * cs];
    const rPoly = (pts, col) => p.poly(pts.map(([dx, dy]) => rot(dx, dy)), col);
    const rDot = (dx, dy, col) => { const [x, y] = rot(dx, dy); p.px(x, y, col); };
    const rRect = (dx, dy, w, h, col) => {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) rDot(dx + i, dy + j, col);
    };

    const cHi  = rage ? '#fff0a4' : P.rustGoldHi;
    const cMid = rage ? '#ff7c34' : P.rustGold;
    const cSh  = rage ? '#b82428' : P.rustGoldSh;
    const cDk  = rage ? '#5e0e18' : P.goldDk;
    const cPat = rage ? '#ff3a2e' : P.rustPatina;

    // 1) 왕관 본체 실루엣 (5개의 뾰족한 뿔, 하나는 이 빠진 고대 왕관)
    rPoly([
      [-18, 6], [-21, -9], [-12, -2], [-9, -15], [-3, -4],
      [0, -18], [4, -5], [10, -14], [12, -3], [19, -10], [18, 6],
    ], cMid);
    // 2) 하단 띠 음영 & 상단 금속 광택
    rPoly([[-18, 1], [18, 1], [17, 6], [-17, 6]], cSh);
    rPoly([[-17, 4], [17, 4], [17, 6], [-17, 6]], cDk);
    // 왼쪽 뿔 밝은 면
    rPoly([[-19, -8], [-15, -4], [-16, 1], [-18, 1]], cHi);
    rPoly([[-9, -14], [-7, -14], [-6, -2], [-10, -2]], cHi);
    rPoly([[-1, -17], [1, -17], [1, -3], [-2, -3]], cHi);
    rPoly([[9, -13], [11, -13], [10, -2], [8, -2]], cHi);
    // 오른쪽 어두운 면
    rPoly([[13, -3], [19, -9], [18, 2], [13, 2]], cSh);
    // 왕관 뿔 끝 구슬
    rRect(-21, -10, 2, 2, cHi);
    rRect(-10, -16, 2, 2, rage ? P.white : cHi);
    rRect(-1, -19, 3, 2, P.white);
    rRect(9, -15, 2, 2, cHi);
    rRect(18, -11, 2, 2, cMid);
    // 3) 녹슨 청록 녹(patina) 또는 분노 용암 균열
    rRect(-14, 1, 3, 2, cPat);
    rRect(5, -4, 3, 2, cPat);
    rRect(11, 2, 3, 2, cPat);
    rDot(-5, 2, cPat);
    // 4) 중앙 보석 (평시 붉은 루비, 분노 시 백열 불꽃 보석)
    rRect(-3, -2, 6, 6, P.ink);
    rRect(-2, -1, 4, 4, rage ? P.oraHi : P.red);
    rRect(-2, -1, 2, 2, rage ? P.white : P.redHi);
    rDot(1, 2, rage ? P.redLt : P.redDk);
    // 좌우 작은 보조 보석
    rRect(-12, 1, 3, 3, rage ? P.oraLt : P.swampHi);
    rRect(9, 1, 3, 3, rage ? P.oraLt : P.swampHi);
    // 5) 왕관 테두리 이 빠진 노치 & 상단 빛 반사
    rDot(-12, -2, cDk);
    rDot(12, -3, cDk);
  }

  function makeBossCrown() {
    return makeSprite(44, 34, (p) => {
      drawRustyCrown(p, 22, 21, 8, false);
    }, (fx) => {
      fx.px(21, 3, P.white);
      fx.px(19, 18, P.redHi);
    }, null);
  }

  function makeBossSlime(opts = {}) {
    const rage = !!opts.rage;
    const pose = opts.pose || 'idle';
    const f2 = pose === 'idle2';
    const isWind = pose === 'wind';
    const isTired = pose === 'tired';

    return makeSprite(128, 116, (p) => {
      const cx = 64;
      const baseY = 102;
      const topShift = isTired ? 6 : (isWind ? -4 : (f2 ? 2 : 0));

      // 1) 거대한 반투명 늪 청록 젤리 몸통 (유기적인 파도 밑단 + 묵직한 돔 형태)
      const cSpec = P.swampSpec;
      const cHi   = rage ? '#5ecfa8' : P.swampHi;
      const cLt   = rage ? '#2c8a72' : P.swampLt;
      const cMid  = rage ? '#1a544a' : P.swamp;
      const cSh   = rage ? '#123338' : P.swampSh;
      const cDk   = rage ? '#0c1c26' : P.swampDk;

      // 바닥 넓게 퍼진 진득한 젤리 밑단 덩어리
      p.ellipse(cx, baseY - 12, 50, 15, cDk);
      p.ellipse(cx - 28, baseY - 6, 20, 7.5, cSh);
      p.ellipse(cx + 29, baseY - 5, 19, 7.0, cSh);
      p.ellipse(cx - 6, baseY - 4, 24, 6.5, cSh);
      // 본체 거대 돔 (일반 슬라임 약 3배 폭 ~98px, 높이 ~70px)
      p.ellipse(cx, baseY - 32 + topShift * 0.4, 47, 34 - topShift * 0.35, cMid);
      p.ellipse(cx, baseY - 43 + topShift * 0.6, 39, 26 - topShift * 0.25, cMid);
      p.ellipse(cx - 5, baseY - 48 + topShift * 0.7, 31, 19, cLt);
      p.ellipse(cx - 9, baseY - 56 + topShift * 0.8, 22, 11, cHi);
      // 하단 깊은 음영 & 늪 점액 반사광
      p.ellipse(cx + 4, baseY - 14, 44, 12, cSh);
      p.ellipse(cx + 2, baseY - 8, 39, 6.5, cDk);
      // 분노 시 젤리 내부에 퍼지는 어두운 보라·주황 열기 코어
      if (rage) {
        p.ellipse(cx, baseY - 30 + topShift * 0.4, 30, 18, '#361a4a');
        p.ellipse(cx, baseY - 26 + topShift * 0.4, 20, 11, '#581f5a');
      } else {
        // 반투명 내부 코어 깊이감
        p.ellipse(cx, baseY - 31 + topShift * 0.4, 26, 15, '#195c50');
      }
      // 젤리 아랫부분 투과 반사광 (젤리 특유의 바닥 빛샘)
      p.ellipse(cx - 10, baseY - 9, 14, 2.8, cLt);
      p.ellipse(cx + 15, baseY - 10, 9, 2.2, cLt);
      // 몸통 옆구리 울퉁불퉁 흘러내리는 점액 혹
      p.ellipse(cx - 44, baseY - 17, 7, 10, cMid);
      p.ellipse(cx - 46, baseY - 11, 5, 5, cSh);
      p.ellipse(cx + 44, baseY - 19, 7, 9, cSh);
      p.ellipse(cx + 46, baseY - 12, 5, 5, cDk);

      // 2) 반투명 몸속 비치는 소품 ①: 삼킨 나뭇가지 (왼쪽 내부, 젤리 색감으로 은은히 투과)
      const brY = baseY - 34 + (f2 ? -2 : 0) + topShift * 0.3;
      p.thickLine(cx - 35, brY + 11, cx - 17, brY - 5, 1.8, '#3d3c28');
      p.thickLine(cx - 34, brY + 10, cx - 18, brY - 5, 0.9, '#666a3c');
      // 나뭇가지 갈라진 잔가지 2개
      p.line(cx - 28, brY + 5, cx - 33, brY - 3, '#4c4d30');
      p.line(cx - 27, brY + 4, cx - 32, brY - 4, '#737944');
      p.line(cx - 22, brY, cx - 15, brY + 3, '#4c4d30');
      p.px(cx - 33, brY - 4, P.leaf);
      p.px(cx - 17, brY - 6, P.leafLt);

      // 3) 반투명 몸속 비치는 소품 ②: 삼킨 낡은 검 (오른쪽 내부, 비스듬히 박힌 녹슨 검)
      const swY = baseY - 32 + (f2 ? 2 : 0) + topShift * 0.3;
      // 검신 (젤리 속에 비쳐 청록-강철 빛)
      p.poly([
        [cx + 16, swY + 12], [cx + 30, swY - 6], [cx + 33, swY - 5], [cx + 20, swY + 14],
      ], '#557d7c');
      p.line(cx + 17, swY + 12, cx + 31, swY - 6, '#90bfba');
      p.px(cx + 24, swY + 3, '#3b585c'); // 이 빠진 칼날 흔적
      // 녹슨 청동 코등이 + 손잡이
      p.thickLine(cx + 27, swY - 9, cx + 35, swY - 2, 1.3, '#6e522d');
      p.line(cx + 28, swY - 9, cx + 34, swY - 3, '#9a783c');
      p.thickLine(cx + 32, swY - 7, cx + 37, swY - 12, 1.2, '#4a3522');
      p.ellipse(cx + 38, swY - 13, 1.8, 1.8, '#8c6a34');

      // 4) 반투명 몸속 거품 (평시: 노란 독거품 / 분노 50% 이하: 보라·주황 격렬한 거품!)
      const bShift = f2 ? -3 : (isWind ? -5 : 0);
      const bubbles = [
        { x: cx - 28, y: baseY - 20 + bShift, r: 3.4, alt: 0 },
        { x: cx - 18, y: baseY - 46 - bShift * 0.5, r: 2.6, alt: 1 },
        { x: cx + 25, y: baseY - 17 + bShift * 0.7, r: 3.8, alt: 1 },
        { x: cx + 19, y: baseY - 44 + bShift, r: 2.8, alt: 0 },
        { x: cx - 34, y: baseY - 38 - bShift * 0.6, r: 2.2, alt: 1 },
        { x: cx + 35, y: baseY - 33 + bShift * 0.5, r: 2.4, alt: 0 },
        { x: cx - 4,  y: baseY - 16 - bShift * 0.5, r: 3.0, alt: 0 },
        { x: cx + 9,  y: baseY - 21 + bShift * 0.8, r: 2.1, alt: 1 },
      ];
      for (const b of bubbles) {
        const cOut = rage ? (b.alt ? P.ora : P.ragePurpDk) : P.venomSh;
        const cIn  = rage ? (b.alt ? P.oraLt : P.ragePurp) : P.venomYel;
        const cTop = rage ? (b.alt ? P.oraHi : P.ragePurpHi) : P.venomHi;
        p.ellipse(b.x, b.y, b.r, b.r, cOut);
        p.ellipse(b.x, b.y, Math.max(1.2, b.r - 0.9), Math.max(1.2, b.r - 0.9), cIn);
        p.px(b.x - Math.floor(b.r * 0.45), b.y - Math.floor(b.r * 0.45), cTop);
      }

      // 5) 윗면 매끈한 젤리 곡면 반사광 (반투명 질감 강조)
      p.poly([
        [cx - 32, baseY - 50 + topShift], [cx - 24, baseY - 59 + topShift],
        [cx - 12, baseY - 62 + topShift], [cx - 15, baseY - 56 + topShift],
        [cx - 25, baseY - 52 + topShift], [cx - 30, baseY - 46 + topShift],
      ], cSpec);
      p.poly([
        [cx - 29, baseY - 51 + topShift], [cx - 22, baseY - 57 + topShift],
        [cx - 15, baseY - 59 + topShift], [cx - 18, baseY - 56 + topShift],
        [cx - 25, baseY - 52 + topShift],
      ], P.white);
      p.rect(cx - 36, baseY - 41 + topShift, 3, 5, cSpec);
      p.px(cx - 35, baseY - 40 + topShift, P.white);
      p.hline(cx + 18, baseY - 53 + topShift, 6, cHi);

      // 6) 왕의 얼굴: 굵은 눈썹 + 번뜩이는 황금 눈 + 사납게 벌어진 입!
      const fy = baseY - 38 + topShift;
      const eyeLx = cx - 15, eyeRx = cx + 15;
      const eyeY = fy;

      if (isTired) {
        // 헐떡임 표정: 처진 눈썹 + 찡그린 눈 + 땀방울 + 크게 벌려 헐떡이는 입
        p.poly([[eyeLx - 9, eyeY - 3], [eyeLx + 4, eyeY - 7], [eyeLx + 5, eyeY - 4], [eyeLx - 8, eyeY]], P.ink);
        p.poly([[eyeRx + 9, eyeY - 3], [eyeRx - 4, eyeY - 7], [eyeRx - 5, eyeY - 4], [eyeRx + 8, eyeY]], P.ink);
        // 찡그린 반눈
        p.rect(eyeLx - 6, eyeY, 11, 5, P.ink);
        p.rect(eyeLx - 5, eyeY + 1, 9, 3, rage ? P.oraLt : P.goldLt);
        p.rect(eyeLx - 2, eyeY + 2, 3, 2, P.ink);
        p.rect(eyeRx - 5, eyeY, 11, 5, P.ink);
        p.rect(eyeRx - 4, eyeY + 1, 9, 3, rage ? P.oraLt : P.goldLt);
        p.rect(eyeRx - 1, eyeY + 2, 3, 2, P.ink);
        // 땀방울 (관자놀이)
        p.poly([[cx + 28, eyeY - 6], [cx + 31, eyeY], [cx + 28, eyeY + 2], [cx + 25, eyeY]], P.soulLt);
        p.px(cx + 28, eyeY - 2, P.white);
        // 헐떡이는 입
        p.ellipse(cx, fy + 16, 14, 7.5, P.ink);
        p.ellipse(cx, fy + 17, 11, 5.5, '#3b1024');
        p.ellipse(cx, fy + 20, 7, 3, '#c8425e'); // 헐떡이는 혀
        p.rect(cx - 9, fy + 11, 3, 3, P.swampSpec);
        p.rect(cx + 6, fy + 11, 3, 3, P.swampSpec);
      } else {
        // 왼눈 & 오른눈 (강렬한 황금빛 눈, 분노 시 붉은 테두리 + 불타는 안광)
        const eyeH = isWind ? 9 : 8;
        const irisCol = rage ? '#ff5c28' : P.gold;
        const coreCol = rage ? '#fff496' : P.goldHi;
        for (const [ex, dir] of [[eyeLx, -1], [eyeRx, 1]]) {
          p.ellipse(ex, eyeY + 2, 8.2, eyeH * 0.62, P.ink);
          p.ellipse(ex, eyeY + 2, 6.6, eyeH * 0.48, irisCol);
          p.ellipse(ex, eyeY + 1.5, 4.8, eyeH * 0.34, coreCol);
          // 세로 사나운 동공
          p.rect(ex - 1, eyeY - 1, 2, 6, P.ink);
          // 눈빛 하이라이트
          p.rect(ex - 3, eyeY - 1, 2, 2, P.white);
          p.px(ex + 2, eyeY + 3, P.white);
          // 굵은 사나운 V자 눈썹
          p.poly([
            [ex + dir * 10, eyeY - 8 - (isWind ? 2 : 0)],
            [ex - dir * 8, eyeY - 1],
            [ex - dir * 7, eyeY + 2],
            [ex + dir * 10, eyeY - 4 - (isWind ? 2 : 0)],
          ], P.ink);
          p.line(ex + dir * 9, eyeY - 7 - (isWind ? 2 : 0), ex - dir * 7, eyeY - 1, rage ? P.redLt : cDk);
        }

        // 사납게 벌어진 입 + 들쭉날쭉 송곳니 + 점액 침 가닥
        const mH = isWind ? 11.5 : 8.5;
        const mW = isWind ? 21 : 18;
        const my = fy + 16;
        p.poly([
          [cx - mW, my - 2], [cx - mW * 0.65, my - 5], [cx, my - 3],
          [cx + mW * 0.65, my - 5], [cx + mW, my - 2],
          [cx + mW * 0.8, my + mH], [cx, my + mH + 2], [cx - mW * 0.8, my + mH],
        ], P.ink);
        p.poly([
          [cx - mW + 3, my - 1], [cx, my - 1], [cx + mW - 3, my - 1],
          [cx + mW * 0.65, my + mH - 2], [cx, my + mH], [cx - mW * 0.65, my + mH - 2],
        ], rage ? '#4a0c1e' : '#260e1c');
        // 들쭉날쭉 이빨 (윗니 4 + 아랫니 3)
        p.poly([[cx - 13, my - 2], [cx - 10, my + 4], [cx - 7, my - 2]], P.boneHi);
        p.poly([[cx - 5, my - 2], [cx - 3, my + 3], [cx - 1, my - 2]], P.bone);
        p.poly([[cx + 1, my - 2], [cx + 3, my + 3], [cx + 5, my - 2]], P.bone);
        p.poly([[cx + 7, my - 2], [cx + 10, my + 4], [cx + 13, my - 2]], P.boneHi);
        p.poly([[cx - 10, my + mH - 1], [cx - 8, my + mH - 5], [cx - 6, my + mH - 1]], P.bone);
        p.poly([[cx - 2, my + mH], [cx, my + mH - 5], [cx + 2, my + mH]], P.boneHi);
        p.poly([[cx + 6, my + mH - 1], [cx + 8, my + mH - 5], [cx + 10, my + mH - 1]], P.bone);
        // 점액 침 가닥
        p.vline(cx - 6, my + 1, Math.round(mH - 2), cHi);
        p.vline(cx + 8, my + 1, Math.round(mH - 3), rage ? P.oraHi : cLt);
      }

      // 7) 비뚤게 얹힌 녹슨 황금 왕관 (머리 위에 살짝 파묻히게!)
      const crownTilt = isTired ? 18 : (isWind ? 7 : 12);
      const crownY = baseY - 73 + topShift + (f2 ? 1 : 0);
      drawRustyCrown(p, cx + 4, crownY, crownTilt, rage);
      // 왕관 밑단에 살짝 감겨 올라온 반투명 젤리 테두리 (왕관이 슬라임에 얹힌 입체감!)
      p.hline(cx - 11, crownY + 5, 24, cLt);
      p.hline(cx - 8, crownY + 6, 18, cHi);

      // 8) 주변 바닥에 튄 작은 늪 점액 방울들
      p.ellipse(10, baseY - 3, 4, 2.2, cLt); p.px(9, baseY - 4, cHi);
      p.ellipse(117, baseY - 4, 4.5, 2.4, cMid); p.px(116, baseY - 5, cLt);
      p.rect(18, baseY + 1, 3, 2, cSh);
      p.rect(105, baseY + 2, 3, 2, cSh);
    }, (fx) => {
      // 발광 안광 & 분노 왕관 열기 스파크 (외곽선 밖 오버레이)
      const topShift = isTired ? 6 : (isWind ? -4 : (f2 ? 2 : 0));
      if (!isTired) {
        const ey = 64 + topShift;
        if (rage) {
          fx.hline(44, ey, 4, P.redLt); fx.hline(80, ey, 4, P.redLt);
          fx.px(47, ey, P.goldHi); fx.px(79, ey, P.goldHi);
        } else if (isWind) {
          fx.px(48, ey, P.white); fx.px(79, ey, P.white);
          fx.hline(47, ey - 1, 3, P.goldHi); fx.hline(78, ey - 1, 3, P.goldHi);
        }
      }
      if (rage) {
        const cy = 26 + topShift;
        fx.px(56, cy - 11, P.oraHi); fx.px(67, cy - 15, P.white); fx.px(78, cy - 10, P.redHi);
        fx.px(63, cy - 17, P.goldHi); fx.px(72, cy - 13, P.oraLt);
      }
    }, null);
  }

  // v0.15 '늪 분열체' (38×34, Anchor [19, 29] — 작은 왕관 없는 진초록 늪 슬라임!)
  function makeMinionSlime() {
    return makeSprite(38, 34, (p) => {
      p.ellipse(19, 21, 13.5, 9.0, P.swamp);
      p.ellipse(18, 18, 10.5, 6.2, P.swampLt);
      p.ellipse(16, 15, 6.2, 3.2, P.swampHi);
      p.ellipse(20, 26, 12.0, 3.6, P.swampSh);
      p.ellipse(19, 28, 9.8, 2.2, P.swampDk);
      // 윗면 들쭉날쭉 작은 점액 뿔 (왕관 없음!)
      p.poly([[14, 13], [17, 9], [20, 13]], P.swampLt);
      p.px(17, 10, P.swampHi);
      p.poly([[21, 14], [24, 10], [26, 15]], P.swamp);
      // 몸속 노란 독거품 2개
      p.rect(10, 21, 2, 2, P.venomYel); p.px(10, 21, P.venomHi);
      p.rect(25, 20, 2, 2, P.venomYel); p.px(25, 20, P.venomHi);
      // 반사광
      p.hline(12, 14, 3, P.swampSpec); p.px(13, 14, P.white);
      // 사나운 작은 황금 눈 + 찌푸린 눈썹 + 작은 입
      p.rect(13, 19, 4, 3, P.ink); p.rect(14, 20, 2, 2, P.goldHi);
      p.rect(21, 19, 4, 3, P.ink); p.rect(22, 20, 2, 2, P.goldHi);
      p.line(12, 18, 16, 19, P.ink);
      p.line(25, 18, 21, 19, P.ink);
      p.hline(17, 24, 4, P.ink);
      p.px(18, 23, P.swampSpec);
      // 바닥 방울
      p.rect(4, 28, 2, 2, P.swampLt);
      p.rect(32, 27, 2, 2, P.swamp);
    }, null, [19, 29, 12.0, 3.8]);
  }

  function makeGoblin() {
    return makeSprite(48, 54, (p) => {
      p.shadedCapsule(19, 36, 17, 48, 2.5, P.gobHi, P.gob, P.gobSh, P.gobDk);
      p.shadedCapsule(28, 36, 30, 49, 2.5, P.gobHi, P.gob, P.gobSh, P.gobDk);
      p.rect(14, 46, 6, 3, P.gobSh);
      p.rect(28, 47, 6, 3, P.gob);
      // 낡은 가죽 조끼
      p.rect(17, 27, 13, 12, P.wood);
      p.vline(17, 27, 12, P.woodHi);
      p.vline(29, 27, 12, P.woodDk);
      p.hline(17, 35, 13, P.woodDk);
      // 큰 고블린 머리 + 거대 뾰족 귀
      p.ellipse(24, 21, 7, 6, P.gob);
      p.ellipse(22, 19, 4, 3, P.gobHi);
      p.poly([[17, 20], [8, 17], [15, 24]], P.gob);
      p.line(16, 20, 9, 17, P.gobHi);
      p.poly([[31, 20], [40, 17], [33, 24]], P.gob);
      p.line(32, 20, 39, 17, P.gobHi);
      p.rect(20, 21, 2, 2, P.goldHi); p.px(21, 21, P.ink);
      p.rect(26, 21, 2, 2, P.goldHi); p.px(27, 21, P.ink);
      p.px(21, 24, P.white); p.px(25, 24, P.white);
      // 팔 + 톱니 단검
      p.shadedCapsule(16, 29, 13, 35, 2.0, P.gobHi, P.gob, P.gobSh, P.gobDk);
      p.shadedCapsule(31, 29, 35, 34, 2.0, P.gobHi, P.gob, P.gobSh, P.gobDk);
      p.thickLine(36, 33, 44, 26, 1.2, P.steelLt);
      p.line(36, 32, 44, 25, P.steelHi);
    }, null, [24, 49, 11, 3.8]);
  }

  // =========================================================================
  // 8. POTION ICONS (물약 5종 + 농도 단계별 진화 0~3단계 — 24×24px)
  // =========================================================================
  function makePotion(type, lv = 0) {
    const p = new Pix(24, 24);
    if (type === 'red') {
      const colMap = lv === 0 ? {
        c: P.woodDk, C: P.wood, W: P.woodHi,
        g: P.ink, G: P.steelLt, w: P.white,
        h: P.redHi, H: P.white, L: P.redLt, R: P.red, s: P.redSh
      } : lv === 1 ? {
        c: P.woodDk, C: P.wood, W: P.woodHi,
        g: P.ink, G: P.steelHi, w: P.white,
        h: '#ffb8bc', H: P.white, L: '#ff525e', R: P.redLt, s: P.red
      } : lv === 2 ? {
        c: P.woodDk, C: P.gold, W: P.goldHi,
        g: P.ink, G: P.goldLt, w: P.white,
        h: '#ffd0d4', H: P.white, L: '#ff5c68', R: '#e32b3e', s: P.red
      } : {
        c: P.goldSh, C: P.goldLt, W: P.goldHi,
        g: P.ink, G: P.goldHi, w: P.white,
        h: '#ffe8ec', H: P.white, L: '#ff6e78', R: '#f02e42', s: '#a6142a'
      };
      p.stamp([
        '.........cccc...........',
        '........cCCCCc..........',
        '........cWCCWc..........',
        '.......gGGGGGGg.........',
        '........gGwwGg..........',
        '........gG..Gg..........',
        '.......gG....Gg.........',
        '.....ggG......Ggg.......',
        '....gG..hhhhhh..Gg......',
        '...gG.hhHHHHHHhh.Gg.....',
        '..gG.hHHLLRRRRRRh.Gg....',
        '..gG.hHLLRRRRRRRR.Gg....',
        '..gG.hLLRRRRRRRRs.Gg....',
        '..gG.hLRRRRRRRRss.Gg....',
        '..gG..RRRRRRRRsss.Gg....',
        '..gG..RRRRRRRssss.Gg....',
        '...gG..RRRRsssss.Gg.....',
        '....gG..RRsssss.Gg......',
        '.....ggG..ssss.Ggg......',
        '.......gggGGGGgg........',
      ], colMap, 0, 2);
      p.vline(5, 11, 4, P.white);
      p.px(6, 10, P.redHi);
      if (lv >= 1) {
        // 1단계+: 목 부분 은빛/금빛 칼라 + 내부 기포 + 외곽 반짝임
        p.hline(8, 7, 6, lv >= 2 ? P.goldLt : P.steelHi);
        p.px(10, 7, P.white);
        p.px(13, 14, P.redHi); p.px(12, 16, P.white);
        p.px(19, 8, P.white); p.px(19, 7, P.redHi); p.px(19, 9, P.redHi);
      }
      if (lv >= 2) {
        // 2단계+: 황금 어깨 띠 + 바닥 금테 + 십자 광채
        p.hline(6, 9, 10, P.gold);
        p.hline(7, 9, 4, P.goldHi);
        p.hline(7, 21, 8, P.goldLt);
        p.px(11, 13, P.white); p.px(14, 15, P.redHi);
        p.hline(18, 8, 3, P.goldHi); p.vline(19, 7, 3, P.goldHi); p.px(19, 8, P.white);
        p.px(3, 14, P.goldHi); p.px(3, 13, P.redHi); p.px(3, 15, P.redHi);
      }
      if (lv >= 3) {
        // 3단계(MAX 영약): 황금 왕관 마개 + 루비 보석 + 쌍별 광채!
        p.hline(8, 1, 6, P.goldHi);
        p.px(8, 0, P.goldHi); p.px(11, 0, P.white); p.px(13, 0, P.goldHi);
        p.px(11, 5, P.redLt); p.px(10, 5, P.goldHi); p.px(12, 5, P.goldHi);
        p.ellipse(10, 15, 2.2, 1.8, '#ff9aa2');
        p.px(10, 14, P.white);
        p.hline(17, 7, 5, P.goldHi); p.vline(19, 5, 5, P.goldHi); p.px(19, 7, P.white);
        p.hline(1, 13, 5, P.redHi); p.vline(3, 11, 5, P.redHi); p.px(3, 13, P.white);
        p.px(19, 17, P.goldHi); p.px(4, 7, P.white);
      }
    } else if (type === 'orange') {
      const colMap = lv === 0 ? {
        c: P.woodDk, C: P.wood, W: P.woodHi,
        y: P.goldSh, Y: P.goldLt,
        g: P.ink, G: P.steelLt, w: P.white,
        h: P.oraHi, H: P.white, L: P.oraLt, O: P.ora, s: P.oraSh
      } : lv === 1 ? {
        c: P.woodDk, C: P.wood, W: P.woodHi,
        y: P.gold, Y: P.goldHi,
        g: P.ink, G: P.steelHi, w: P.white,
        h: '#fff0b0', H: P.white, L: '#ffb040', O: P.oraLt, s: P.ora
      } : lv === 2 ? {
        c: P.goldSh, C: P.gold, W: P.goldHi,
        y: P.gold, Y: P.goldHi,
        g: P.ink, G: P.goldLt, w: P.white,
        h: '#fff6c4', H: P.white, L: '#ffbe48', O: '#f07c1c', s: P.ora
      } : {
        c: P.goldSh, C: P.goldLt, W: P.white,
        y: P.goldLt, Y: P.goldHi,
        g: P.ink, G: P.goldHi, w: P.white,
        h: '#ffffda', H: P.white, L: '#ffd052', O: '#ff8a20', s: '#b84812'
      };
      p.stamp([
        '.........cccc...........',
        '........cWWWWc..........',
        '........cCCCCc..........',
        '.......yYYYYYYy.........',
        '........gGwwGg..........',
        '......ggG....Ggg........',
        '.....gG.hhhhhh.Gg.......',
        '.....gG.hHLLLL.Gg.......',
        '......gG.OOOO.Gg........',
        '.....gGyyYYYYyyGg.......',
        '...ggG.hHLLLLOO..Ggg....',
        '..gG..hHLLOOOOOO..Gg....',
        '..gG..hLLOOOOOOOs.Gg....',
        '..gG..hLOOOOOOOss.Gg....',
        '..gG...OOOOOOOsss.Gg....',
        '..gG...OOOOOOssss.Gg....',
        '...gG...OOOOssss.Gg.....',
        '....gG...OOssss.Gg......',
        '.....ggG......Ggg.......',
        '.......gggggggg.........',
      ], colMap, 0, 2);
      p.vline(5, 13, 3, P.white);
      p.px(11, 11, P.goldHi); p.px(12, 11, P.goldHi);
      if (lv >= 1) {
        p.px(13, 15, P.goldHi); p.px(11, 17, P.white);
        p.px(19, 8, P.white); p.px(19, 7, P.goldHi); p.px(19, 9, P.goldHi);
      }
      if (lv >= 2) {
        p.hline(7, 21, 8, P.goldLt);
        p.hline(18, 8, 3, P.goldHi); p.vline(19, 7, 3, P.goldHi); p.px(19, 8, P.white);
        p.px(3, 14, P.goldHi); p.px(3, 13, P.oraHi); p.px(3, 15, P.oraHi);
      }
      if (lv >= 3) {
        p.hline(8, 1, 6, P.goldHi);
        p.px(8, 0, P.goldHi); p.px(11, 0, P.white); p.px(13, 0, P.goldHi);
        p.px(11, 11, P.redLt); p.px(12, 11, P.white);
        p.ellipse(10, 16, 2.2, 1.6, P.goldHi);
        p.px(10, 15, P.white);
        p.hline(17, 7, 5, P.goldHi); p.vline(19, 5, 5, P.goldHi); p.px(19, 7, P.white);
        p.hline(1, 13, 5, P.oraHi); p.vline(3, 11, 5, P.oraHi); p.px(3, 13, P.white);
      }
    } else if (type === 'clear') {
      p.stamp([
        '..........ww............',
        '.........sSSs...........',
        '........sSSSSs..........',
        '.......gGGGGGGg.........',
        '........gGwwGg..........',
        '.......gG....Gg.........',
        '......gG..ww..Gg........',
        '.....gG..wHHw..Gg.......',
        '....gG..wHHHHw..Gg......',
        '...gG..wHHLLHHw..Gg.....',
        '..gG..wHHLLLLHHw..Gg....',
        '..gG..wHLLLLLLLw..Gg....',
        '..gG..wLLLLLLBBw..Gg....',
        '...gG..LLLLLBBw..Gg.....',
        '....gG..LLLBBw..Gg......',
        '.....gG..LBBw..Gg.......',
        '......gG..Bw..Gg........',
        '.......gG....Gg.........',
        '........gGGGGg..........',
        '.........gggg...........',
      ], {
        w: P.white, s: P.steelSh, S: P.steelHi,
        g: P.ink, G: P.steelLt,
        H: P.soulHi, L: P.soulLt, B: P.soul
      }, 0, 2);
      p.line(11, 9, 11, 18, P.white);
      p.px(4, 6, P.white); p.px(3, 6, P.soulLt); p.px(5, 6, P.soulLt); p.px(4, 5, P.soulLt); p.px(4, 7, P.soulLt);
      p.px(19, 16, P.white); p.px(18, 16, P.soulHi); p.px(20, 16, P.soulHi); p.px(19, 15, P.soulHi); p.px(19, 17, P.soulHi);
    } else if (type === 'blue') {
      p.stamp([
        '.........cccc...........',
        '........cCCCCc..........',
        '........cWCCWc..........',
        '.......gGGGGGGg.........',
        '........gGwwGg..........',
        '........gG..Gg..........',
        '.......gG....Gg.........',
        '.......gG.hh.Gg.........',
        '......gG.hHHh.Gg........',
        '......gG.hLLh.Gg........',
        '.....gG.hLLBBh.Gg.......',
        '.....gG.hLBBBB.Gg.......',
        '....gG.hLBBBBBs.Gg......',
        '....gG.hBBBBBBs.Gg......',
        '...gG..hBBBBBBss.Gg.....',
        '...gG..BBBBBBBss.Gg.....',
        '...gG..BBBBBBsss.Gg.....',
        '....gG..BBBBsss.Gg......',
        '.....ggG..ssssGgg.......',
        '.......gggggggg.........',
      ], {
        c: P.woodDk, C: P.wood, W: P.woodHi,
        g: P.ink, G: P.steelLt, w: P.white,
        h: P.bluHi, H: P.white, L: P.bluLt, B: P.blu, s: P.bluSh
      }, 0, 2);
      p.line(8, 12, 6, 17, P.white);
    } else if (type === 'green') {
      p.stamp([
        '.........cccc...........',
        '........cWWWWc..........',
        '.......gGGGGGGg.........',
        '........gGwwGg..........',
        '......ggG....Ggg........',
        '....ggG..hhhh..Ggg......',
        '...gG..hhHHHHhh..Gg.....',
        '...gG.hHLLGGGGG..Gg.....',
        '...gG.hLLGGGGGGs.Gg.....',
        '...gG.hLGGhGGGGs.Gg.....',
        '...gG.hLGGGGGGss.Gg.....',
        '...gG.hGGGGGwGss.Gg.....',
        '...gG..GGGGGGGss.Gg.....',
        '...gG..GGhGGGGss.Gg.....',
        '...gG..GGGGGGsss.Gg.....',
        '....gG..GGGGsss.Gg......',
        '.....gG..GGsss.Gg.......',
        '......ggG.sssGgg........',
        '........gGGGGg..........',
        '.........gggg...........',
      ], {
        c: P.woodDk, W: P.woodHi,
        g: P.ink, G: P.leaf, w: P.white,
        h: P.leafHi, H: P.white, L: P.leafLt, s: P.leafSh
      }, 0, 2);
      p.vline(5, 9, 5, P.white);
      p.px(11, 10, P.white); p.px(14, 13, P.leafHi); p.px(9, 15, P.leafHi);
    }
    return p.c;
  }

  // =========================================================================
  // 9. ISOMETRIC FIELD GROUND TILES (들판 바닥 타일 6종 — 64×32px, 2:1)
  // =========================================================================
  function inIsoDiamond(x, y) {
    const nx = Math.abs(x - 31.5) / 32;
    const ny = Math.abs(y - 15.5) / 16;
    return (nx + ny) <= 1.0;
  }
  function hash2(x, y, seed = 0) {
    let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) / 4294967295;
  }

  function makeTile(kind, seed = 1) {
    const p = new Pix(64, 32);

    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 64; x++) {
        if (!inIsoDiamond(x, y)) continue;
        const r = hash2(x, y, seed);
        const r2 = hash2(x >> 1, y >> 1, seed + 7);

        if (kind === 'grass' || kind === 'flowers' || kind === 'tallgrass') {
          let col = P.grassA;
          if (r2 < 0.35) col = P.grassB;
          else if (r2 > 0.78) col = P.grassHi;
          if (kind === 'tallgrass') {
            col = r2 < 0.45 ? P.grassC : (r2 < 0.8 ? P.grassB : P.grassA);
          }
          if (r < 0.14) col = P.grassB;
          if (r > 0.90) col = P.grassHi;
          p.px(x, y, col);
        } else if (kind === 'grass2' || kind === 'flowers2' || kind === 'tallgrass2' || kind === 'rocky2') {
          // v0.12 2단계 넓은 들판: 짙고 웅장한 고원·야생 초원 색조!
          let col = P.wGrassA;
          if (r2 < 0.36) col = P.wGrassB;
          else if (r2 > 0.78) col = P.wGrassHi;
          if (kind === 'tallgrass2') col = r2 < 0.45 ? P.wGrassC : (r2 < 0.78 ? P.wGrassB : P.wGrassA);
          if (r < 0.14) col = P.wGrassC;
          if (r > 0.89) col = P.wGrassAu;
          p.px(x, y, col);
        } else if (kind === 'dirt' || kind === 'dirt2') {
          const is2 = kind === 'dirt2';
          const d = Math.abs(x - 31.5) / 32 + Math.abs(y - 15.5) / 16;
          if (d > 0.82 && r2 > 0.35) {
            p.px(x, y, r > 0.5 ? (is2 ? P.wGrassB : P.grassB) : (is2 ? P.wGrassA : P.grassA));
          } else {
            let col = is2 ? P.wDirt : P.dirt;
            if (r2 < 0.32) col = is2 ? P.wDirtSh : P.dirtSh;
            else if (r2 > 0.75) col = is2 ? P.wDirtHi : P.dirtHi;
            if (r < 0.12) col = is2 ? P.wDirtDk : P.dirtDk;
            p.px(x, y, col);
          }
        } else if (kind === 'cobble') {
          p.px(x, y, r > 0.5 ? P.grassC : P.dirtSh);
        } else if (kind === 'water') {
          const d = Math.abs(x - 31.5) / 32 + Math.abs(y - 15.5) / 16;
          if (d > 0.84) {
            p.px(x, y, r > 0.5 ? P.dirt : P.grassB);
          } else {
            let col = P.water;
            if (d < 0.42) col = P.waterSh;
            if (r2 > 0.75 && d > 0.45) col = P.waterHi;
            p.px(x, y, col);
          }
        } else if (kind === 'ashGrass' || kind === 'ashDry' || kind === 'ashRock' || kind === 'ashCrack') {
          // v0.16 지역 2 '잿빛 고원': 차분한 재·회색 암반·마른 풀·갈라진 흙 바닥
          let col = P.ashA;
          if (r2 < 0.36) col = P.ashB;
          else if (r2 > 0.79) col = P.ashHi;
          if (kind === 'ashDry') col = r2 < 0.44 ? P.ashC : (r2 < 0.78 ? P.ashB : P.ashA);
          else if (kind === 'ashCrack') col = r2 < 0.40 ? P.ashB : (r2 < 0.78 ? P.ashC : P.ashA);
          if (r < 0.13) col = P.ashC;
          if (r > 0.91) col = P.ashHi;
          p.px(x, y, col);
        } else if (kind === 'ashDirt') {
          const d = Math.abs(x - 31.5) / 32 + Math.abs(y - 15.5) / 16;
          if (d > 0.82 && r2 > 0.35) {
            p.px(x, y, r > 0.5 ? P.ashB : P.ashA);
          } else {
            let col = P.ashDirt;
            if (r2 < 0.34) col = P.ashDirtSh;
            else if (r2 > 0.76) col = P.ashDirtHi;
            if (r < 0.12) col = P.ashDirtDk;
            p.px(x, y, col);
          }
        } else if (kind === 'passMidA' || kind === 'passMidB') {
          // v0.19 바람 고개 들판↔고원 중간 띠 (올리브 초원·억새빛 황토가 부드럽게 섞임)
          let col = kind === 'passMidB' ? P.midGrassB : P.midGrassA;
          if (r2 < 0.34) col = P.midGrassC;
          else if (r2 > 0.78) col = P.midGrassHi;
          if (r < 0.14) col = P.midGrassC;
          if (r > 0.90) col = kind === 'passMidB' ? P.reedMid : P.midGrassHi;
          p.px(x, y, col);
        } else if (kind === 'passDirtMid') {
          // v0.19 바람 고개 중앙 흙·돌길 (들판 흙길과 고원 잿빛 길의 중간 톤)
          const d = Math.abs(x - 31.5) / 32 + Math.abs(y - 15.5) / 16;
          if (d > 0.82 && r2 > 0.35) {
            p.px(x, y, r > 0.5 ? P.midGrassB : P.midGrassA);
          } else {
            let col = P.midDirt;
            if (r2 < 0.34) col = P.midDirtSh;
            else if (r2 > 0.76) col = P.midDirtHi;
            if (r < 0.12) col = P.midDirtDk;
            p.px(x, y, col);
          }
        } else if (kind === 'ashCobble') {
          p.px(x, y, r > 0.5 ? P.ashDk : P.ashDirtDk);
        } else if (kind === 'ashWater') {
          // 매끄럽게 이어지는 어두운 화산재·광천 연못 (타일 경계 끊김 최소화)
          const d = Math.abs(x - 31.5) / 32 + Math.abs(y - 15.5) / 16;
          let col = P.ashWater;
          if (d < 0.48) col = P.ashWaterSh;
          if (r2 > 0.78 && d > 0.40) col = P.ashWaterHi;
          else if (r < 0.14) col = P.ashWaterSh;
          p.px(x, y, col);
        } else if (kind === 'tfloor' || kind === 'tfloorB') {
          // v0.18 들판 탑 내부 바닥: 차분한 청록 이끼 석판 (전투 장판·물약 시인성 최우선)
          let col = P.t1Md;
          if (r2 < 0.34) col = P.t1Sh;
          else if (r2 > 0.80) col = P.t1Hi;
          if (r < 0.12) col = P.t1Dk;
          p.px(x, y, col);
        } else if (kind === 'tfloor2' || kind === 'tfloor2B') {
          // v0.18 고원 탑 내부 바닥: 차분한 회색 광석 현무암 석판
          let col = P.t2Md;
          if (r2 < 0.34) col = P.t2Sh;
          else if (r2 > 0.80) col = P.t2Hi;
          if (r < 0.12) col = P.t2Dk;
          p.px(x, y, col);
        } else if (kind === 'townRoad' || kind === 'townRoad2') {
          // v0.21a 마을 큰길: 따뜻한 베이지 판석 (고원은 현무암 판석)
          const r2t = kind === 'townRoad2';
          let col = r2t ? P.slate : P.pave;
          if (r2 < 0.28) col = r2t ? P.slateSh : P.paveSh;
          else if (r2 > 0.76) col = r2t ? P.slateHi : P.paveHi;
          if (r < 0.08) col = r2t ? P.slateDk : P.paveDk;
          p.px(x, y, col);
        } else if (kind === 'townPlaza' || kind === 'townPlaza2') {
          // v0.21a 중앙 광장: 정사각 석판 + 은은한 밝은 석재
          const r2t = kind === 'townPlaza2';
          let col = r2t ? P.ashHi : P.plaza;
          if (r2 < 0.30) col = r2t ? P.slate : P.plazaSh;
          else if (r2 > 0.74) col = r2t ? P.slateHi : P.plazaHi;
          if (r < 0.07) col = r2t ? P.slateSh : P.plazaDk;
          p.px(x, y, col);
        } else if (kind === 'townAlley' || kind === 'townAlley2') {
          // v0.21a 골목: 잔자갈 흙길 (고원은 화산재 자갈길)
          const r2t = kind === 'townAlley2';
          const d = Math.abs(x - 31.5) / 32 + Math.abs(y - 15.5) / 16;
          if (d > 0.86 && r2 > 0.42) {
            p.px(x, y, r2t ? P.ashB : P.grassB);
          } else {
            let col = r2t ? P.ashDirt : P.dirt;
            if (r2 < 0.30) col = r2t ? P.ashDirtSh : P.dirtSh;
            else if (r2 > 0.76) col = r2t ? P.ashDirtHi : P.dirtHi;
            if (r < 0.11) col = r2t ? P.ashDirtDk : P.dirtDk;
            p.px(x, y, col);
          }
        } else if (kind === 'townYard' || kind === 'townYardFlower' || kind === 'townYard2' || kind === 'townYardRock2') {
          // v0.21a 마을 마당: 정돈된 초록 잔디 + 꽃 (고원은 잿빛 마당 + 바위/마른 풀)
          const r2t = kind === 'townYard2' || kind === 'townYardRock2';
          let col = r2t ? P.ashA : P.grassA;
          if (r2 < 0.34) col = r2t ? P.ashB : P.grassB;
          else if (r2 > 0.78) col = r2t ? P.ashHi : P.grassHi;
          if (r < 0.11) col = r2t ? P.ashC : P.grassC;
          if (r > 0.90) col = r2t ? P.dryMid : P.grassHi;
          p.px(x, y, col);
        } else if (kind === 'townPad' || kind === 'townPad2') {
          // v0.21a 건물·분수·노점·수레 발밑 석조 기단 바닥
          const r2t = kind === 'townPad2';
          let col = r2t ? P.slateSh : P.paveSh;
          if (r2 > 0.70) col = r2t ? P.slate : P.pave;
          if (r < 0.14) col = r2t ? P.slateDk : P.paveDk;
          p.px(x, y, col);
        } else if (kind === 'townGateFloor' || kind === 'townGateFloor2') {
          // v0.21a 남쪽 성문 바닥: 묵직한 문턱 석판
          const r2t = kind === 'townGateFloor2';
          let col = r2t ? P.slate : P.pave;
          if (r2 > 0.66) col = r2t ? P.slateHi : P.plazaHi;
          else if (r2 < 0.25) col = r2t ? P.slateSh : P.paveSh;
          p.px(x, y, col);
        }
      }
    }

    if (kind === 'grass' || kind === 'flowers' || kind === 'tallgrass') {
      const tufts = kind === 'tallgrass'
        ? [[22,12],[34,10],[42,15],[28,18],[18,17],[38,20],[31,14],[46,16],[25,22],[33,24]]
        : [[24,12],[38,14],[29,20],[42,18],[19,16],[34,9]];
      for (const [tx, ty] of tufts) {
        if (!inIsoDiamond(tx, ty)) continue;
        p.px(tx, ty, P.grassDk);
        p.px(tx + 1, ty, P.grassDk);
        p.px(tx - 1, ty - 1, P.grassHi);
        p.px(tx, ty - 1, P.grassC);
        p.px(tx + 1, ty - 2, P.grassHi);
        if (kind === 'tallgrass') {
          p.px(tx + 2, ty - 1, P.leafLt);
          p.px(tx, ty - 2, P.leaf);
        }
      }
    }

    if (kind === 'flowers') {
      const fl = [
        [24, 13, P.goldHi, P.gold],
        [37, 11, P.white, P.goldLt],
        [43, 17, P.goldHi, P.oraLt],
        [29, 21, P.white, P.goldLt],
        [20, 17, P.mageHi, P.white],
        [35, 19, P.goldHi, P.gold],
      ];
      for (const [fx, fy, c1, c2] of fl) {
        p.px(fx, fy + 1, P.grassDk);
        p.px(fx, fy, c2);
        p.px(fx - 1, fy, c1);
        p.px(fx + 1, fy, c1);
        p.px(fx, fy - 1, c1);
      }
    }

    if (kind === 'grass2' || kind === 'flowers2' || kind === 'tallgrass2' || kind === 'rocky2') {
      // 2단계 고원 야생 풀 포기 (황금빛-짙은 녹색 갈대 느낌)
      const tufts = kind === 'tallgrass2'
        ? [[20,13],[32,10],[43,15],[27,19],[17,17],[39,20],[30,14],[47,16],[24,23],[35,24]]
        : [[22,12],[39,14],[28,20],[43,18],[19,17],[35,10]];
      for (const [tx, ty] of tufts) {
        if (!inIsoDiamond(tx, ty)) continue;
        p.px(tx, ty, P.wGrassDk); p.px(tx + 1, ty, P.wGrassDk);
        p.px(tx - 1, ty - 1, P.wGrassAu); p.px(tx, ty - 1, P.wGrassC);
        p.px(tx + 1, ty - 2, P.wGrassAu);
        if (kind === 'tallgrass2') {
          p.px(tx + 2, ty - 2, P.gold);
          p.px(tx, ty - 3, P.wGrassHi);
        }
      }
    }

    if (kind === 'flowers2') {
      // 2단계 야생 들꽃 (붉은 노을빛·자수정빛 고원 꽃)
      const fl2 = [
        [24, 13, P.redHi, P.redLt],
        [37, 11, P.slime2Hi, P.slime2Lt],
        [42, 17, P.oraHi, P.ora],
        [29, 21, P.goldHi, P.redLt],
        [20, 17, P.slime2Hi, P.mageLt],
        [35, 19, P.oraHi, P.oraLt],
      ];
      for (const [fx, fy, c1, c2] of fl2) {
        p.px(fx, fy + 1, P.wGrassDk);
        p.px(fx, fy, c2);
        p.px(fx - 1, fy, c1); p.px(fx + 1, fy, c1); p.px(fx, fy - 1, c1);
      }
    }

    if (kind === 'rocky2') {
      // 2단계 이끼 낀 고원 바위 무더기 (타일 위 낮은 장식 바위 — 시야·이동 방해 없이 지역감 강조!)
      const rocks = [[25, 14, 7, 4], [34, 16, 9, 5], [22, 19, 5, 3]];
      for (const [rx, ry, rw, rh] of rocks) {
        p.ellipse(rx, ry + 1, rw * 0.55, rh * 0.55, P.wGrassDk);
        p.ellipse(rx, ry, rw * 0.52, rh * 0.5, P.stoneSh);
        p.ellipse(rx - 1, ry - 1, rw * 0.36, rh * 0.35, P.stone);
        p.px(rx - 2, ry - 1, P.stoneHi); p.px(rx - 1, ry - 2, P.stoneHi);
        p.px(rx + 1, ry - 1, P.wGrassHi); // 바위 위 이끼
      }
    }

    if (kind === 'dirt' || kind === 'dirt2') {
      const is2 = kind === 'dirt2';
      for (const [px, py] of [[24,14],[36,12],[40,18],[28,21],[33,16]]) {
        p.px(px, py, is2 ? P.stone : P.stoneHi);
        p.px(px + 1, py, is2 ? P.stoneSh : P.stone);
        p.px(px, py + 1, is2 ? P.wDirtDk : P.dirtDk);
      }
    }

    if (kind === 'cobble') {
      const stones = [
        [24, 7, 10, 4], [35, 9, 10, 4], [16, 12, 11, 5],
        [28, 12, 12, 5], [41, 14, 10, 4], [21, 18, 11, 5],
        [33, 18, 11, 5], [27, 24, 10, 4]
      ];
      for (const [sx, sy, sw, sh] of stones) {
        for (let dy = 0; dy < sh; dy++) {
          for (let dx = 0; dx < sw; dx++) {
            const x = sx + dx, y = sy + dy;
            if (!inIsoDiamond(x, y)) continue;
            if ((dx === 0 || dx === sw - 1) && (dy === 0 || dy === sh - 1)) continue;
            let col = P.stone;
            if (dy === 0 || dx === 0) col = P.stoneHi;
            else if (dy === sh - 1 || dx === sw - 1) col = P.stoneSh;
            p.px(x, y, col);
          }
        }
      }
      for (const [mx, my] of [[27,11],[39,13],[32,17],[26,23]]) {
        p.px(mx, my, P.leafLt); p.px(mx + 1, my, P.leaf);
      }
    }

    if (kind === 'water') {
      p.hline(24, 11, 7, P.waterHi);
      p.hline(34, 15, 9, P.waterHi);
      p.hline(20, 17, 6, P.soulHi);
      p.hline(29, 21, 8, P.waterHi);
      p.hline(27, 14, 5, P.waterDk);
      p.hline(36, 19, 6, P.waterDk);
      p.px(26, 11, P.white);
      p.px(38, 15, P.white);
    }

    // v0.16 지역 2 '잿빛 고원' 타일 디테일 (재 얼룩 · 마른 풀 · 회색 바위 · 갈라진 흙 · 거친 판석 · 잿빛 연못)
    if (kind === 'ashGrass' || kind === 'ashDry') {
      const tufts = kind === 'ashDry'
        ? [[20,13],[31,10],[43,15],[27,19],[17,17],[39,20],[32,14],[46,16],[24,23],[35,24]]
        : [[24,13],[39,15],[29,21],[43,18]];
      for (const [tx, ty] of tufts) {
        if (!inIsoDiamond(tx, ty)) continue;
        p.px(tx, ty, P.ashDk); p.px(tx + 1, ty, P.ashDk);
        p.px(tx - 1, ty - 1, P.dryMid); p.px(tx, ty - 1, P.drySh);
        p.px(tx + 1, ty - 2, P.dryHi);
        if (kind === 'ashDry') {
          p.px(tx + 2, ty - 2, P.dryMid);
          p.px(tx, ty - 3, P.dryHi);
          p.px(tx - 1, ty - 2, P.drySh);
        }
      }
      // 미세한 화산재 자갈 점
      for (const [ax, ay] of [[21,15],[36,11],[41,19],[26,22]]) {
        p.px(ax, ay, P.ashHi); p.px(ax + 1, ay + 1, P.ashDk);
      }
    }

    if (kind === 'ashRock') {
      // 각진 회색 현무암 바위 무더기 + 마른 잡초
      const rocks = [[25, 14, 8, 4], [35, 16, 10, 5], [22, 19, 6, 3], [41, 13, 5, 3]];
      for (const [rx, ry, rw, rh] of rocks) {
        p.ellipse(rx, ry + 1, rw * 0.56, rh * 0.55, P.ashCrack);
        p.ellipse(rx, ry, rw * 0.52, rh * 0.50, P.slateSh);
        p.ellipse(rx - 1, ry - 1, rw * 0.36, rh * 0.34, P.slate);
        p.px(rx - 2, ry - 1, P.slateHi); p.px(rx - 1, ry - 2, P.slateHi);
      }
      // 바위 틈 마른 고원 풀
      p.px(30, 18, P.dryMid); p.px(31, 17, P.dryHi);
      p.px(20, 15, P.drySh); p.px(21, 14, P.dryMid);
    }

    if (kind === 'ashCrack') {
      // 건조하게 갈라진 대지 균열 (어두운 틈 + 틈새 가장자리 밝은 재 + 은은한 적갈색 흙기운)
      p.line(21, 14, 29, 16, P.ashCrack);
      p.line(29, 16, 36, 12, P.ashCrack);
      p.line(29, 16, 34, 22, P.ashCrack);
      p.line(34, 22, 41, 20, P.ashCrack);
      p.line(22, 13, 29, 15, P.ashHi);
      p.line(30, 15, 36, 11, P.ashHi);
      p.px(29, 16, P.emberDim); p.px(30, 16, P.emberDim); p.px(34, 21, P.emberDim);
      // 균열 옆 자갈
      p.px(25, 19, P.slate); p.px(26, 19, P.ashDk);
      p.px(39, 15, P.slateHi); p.px(40, 15, P.slateSh);
    }

    if (kind === 'ashDirt') {
      for (const [px, py] of [[23,14],[35,12],[40,18],[28,21],[33,16],[20,17]]) {
        p.px(px, py, P.slate);
        p.px(px + 1, py, P.slateSh);
        p.px(px, py + 1, P.ashDirtDk);
      }
      p.line(26, 15, 31, 17, P.ashDirtDk);
    }

    if (kind === 'ashCobble') {
      // 지역 2 마을 거친 판석 (풀 낀 둥근 돌 대신 각지고 투박한 회색 판석 + 깨진 금 + 붉은 흙먼지)
      const slabs = [
        [22, 6, 13, 5], [36, 8, 12, 5],
        [14, 12, 14, 6], [29, 12, 15, 6], [45, 14, 10, 5],
        [20, 19, 14, 6], [35, 19, 13, 5], [27, 25, 12, 4],
      ];
      for (const [sx, sy, sw, sh] of slabs) {
        for (let dy = 0; dy < sh; dy++) {
          for (let dx = 0; dx < sw; dx++) {
            const x = sx + dx, y = sy + dy;
            if (!inIsoDiamond(x, y)) continue;
            let col = P.slate;
            if (dy === 0) col = P.slateHi;
            else if (dx === 0 && dy < sh - 1) col = P.ashHi;
            else if (dy === sh - 1 || dx === sw - 1) col = P.slateSh;
            p.px(x, y, col);
          }
        }
      }
      // 판석 금 & 틈새 붉은 흙/재 포인트
      p.line(26, 14, 29, 16, P.slateDk);
      p.line(38, 20, 41, 22, P.slateDk);
      for (const [ax, ay] of [[28, 11], [34, 18], [21, 18]]) {
        p.px(ax, ay, P.ashDirtSh); p.px(ax + 1, ay, P.emberDim);
      }
    }

    if (kind === 'ashWater') {
      // 어두운 화산재 연못: 은은한 은회색 물결 (바둑판 느낌 없이 자연스럽게)
      p.hline(23, 12, 6, P.ashWaterHi);
      p.hline(35, 16, 7, P.ashWaterHi);
      p.hline(26, 20, 5, P.ashWaterDk);
      p.px(25, 12, P.slateHi);
      p.px(38, 16, P.slateHi);
    }

    // v0.18 지역 탑 내부 석판 디테일 (들판=청록 이끼 석판 / 고원=회색 광석 석판)
    if (kind === 'tfloor' || kind === 'tfloorB') {
      // 정갈한 아이소메트릭 석판 이음새
      p.line(16, 8, 48, 24, P.t1Dk);
      p.line(16, 24, 48, 8, P.t1Dk);
      p.line(17, 7, 48, 23, P.t1Hi);
      p.line(17, 23, 47, 8, P.t1Hi);
      // 이끼·물얼룩 포인트
      for (const [mx, my] of [[24, 13], [38, 18], [30, 21]]) {
        p.px(mx, my, P.swampSh); p.px(mx + 1, my, P.swamp);
      }
      if (kind === 'tfloorB') {
        p.px(28, 14, P.ess); p.px(29, 14, P.essLt);
        p.line(34, 15, 39, 17, P.t1Dk);
      }
    }
    if (kind === 'tfloor2' || kind === 'tfloor2B') {
      p.line(16, 8, 48, 24, P.t2Dk);
      p.line(16, 24, 48, 8, P.t2Dk);
      p.line(17, 7, 48, 23, P.t2Hi);
      p.line(17, 23, 47, 8, P.t2Hi);
      // 미세한 은빛 광석 점 & 현무암 결
      for (const [ox, oy] of [[25, 14], [39, 17]]) {
        p.px(ox, oy, P.oreSh); p.px(ox + 1, oy, P.ore);
      }
      if (kind === 'tfloor2B') {
        p.line(23, 16, 28, 19, P.t2Dk);
        p.px(35, 13, P.oreLt); p.px(36, 13, P.oreHi);
      }
    }
    if (kind === 'passMidA' || kind === 'passMidB') {
      // 바람 고개 중간 띠 작은 조약돌 & 바람에 기울어진 마른 억새
      for (const [bx, by] of [[20, 14], [36, 17], [43, 13]]) {
        p.px(bx, by, P.reedSh); p.px(bx + 1, by - 1, P.reedMid);
        if (kind === 'passMidB') p.px(bx + 2, by - 2, P.reedHi);
      }
      if (kind === 'passMidA') {
        p.rect(28, 18, 3, 2, P.stoneSh); p.px(28, 18, P.stoneHi);
      }
    }
    if (kind === 'passDirtMid') {
      p.rect(25, 14, 3, 2, P.stoneSh); p.px(25, 14, P.stoneHi);
      p.rect(37, 18, 2, 1, P.midDirtHi);
    }

    // v0.21a 마을 맵 바닥 4종 + 성문·기단 디테일
    if (kind === 'townRoad' || kind === 'townRoad2') {
      const r2t = kind === 'townRoad2';
      const jDk = r2t ? P.slateDk : P.paveDk;
      const jHi = r2t ? P.oreHi : P.plazaHi;
      // 큼직한 아이소메트릭 밝은 판석 이음새 (3줄 격자 + 엇갈림)
      p.line(16, 8, 48, 24, jDk);
      p.line(16, 24, 48, 8, jDk);
      p.line(17, 7, 47, 22, jHi);
      p.line(17, 23, 47, 8, jHi);
      p.line(24, 12, 32, 16, jDk);
      p.line(32, 16, 40, 12, jDk);
      p.px(26, 13, jHi); p.px(38, 17, jHi);
      if (r2t) { p.px(30, 19, P.emberDim); p.px(34, 11, P.ashDirtSh); }
    }
    if (kind === 'townPlaza' || kind === 'townPlaza2') {
      const r2t = kind === 'townPlaza2';
      const jDk = r2t ? P.slateDk : P.plazaDk;
      const jHi = r2t ? P.oreHi : P.white;
      const midC = r2t ? P.slateSh : P.paveSh;
      // 정사각 대칭 석판 이음새 + 중앙 작은 다이아 장식
      p.line(16, 8, 48, 24, jDk);
      p.line(16, 24, 48, 8, jDk);
      p.line(8, 12, 24, 20, jDk);
      p.line(40, 12, 56, 20, jDk);
      p.line(17, 7, 47, 22, jHi);
      p.line(17, 23, 47, 8, jHi);
      p.ellipse(32, 16, 4, 2, midC);
      p.px(31, 15, jHi);
    }
    if (kind === 'townAlley' || kind === 'townAlley2') {
      const r2t = kind === 'townAlley2';
      const pebbles = [[22, 14], [35, 11], [41, 18], [27, 21], [31, 15], [19, 17], [45, 15], [33, 24]];
      for (const [qx, qy] of pebbles) {
        if (!inIsoDiamond(qx, qy)) continue;
        p.px(qx, qy, r2t ? P.slateHi : P.paveHi);
        p.px(qx + 1, qy, r2t ? P.slateSh : P.paveSh);
        p.px(qx, qy + 1, r2t ? P.ashDirtDk : P.dirtDk);
      }
    }
    if (kind === 'townYard' || kind === 'townYardFlower') {
      const tufts = [[23, 12], [38, 13], [28, 20], [42, 18], [19, 16], [35, 22]];
      for (const [tx, ty] of tufts) {
        if (!inIsoDiamond(tx, ty)) continue;
        p.px(tx, ty, P.grassDk); p.px(tx + 1, ty, P.grassDk);
        p.px(tx - 1, ty - 1, P.grassHi); p.px(tx, ty - 1, P.grassC);
        p.px(tx + 1, ty - 2, P.leafLt);
      }
      if (kind === 'townYardFlower') {
        const fl = [[25, 13, P.redHi, P.redLt], [37, 12, P.goldHi, P.gold], [41, 18, P.white, P.goldLt], [29, 21, P.redHi, P.oraLt]];
        for (const [fx, fy, c1, c2] of fl) {
          p.px(fx, fy + 1, P.grassDk);
          p.px(fx, fy, c2); p.px(fx - 1, fy, c1); p.px(fx + 1, fy, c1); p.px(fx, fy - 1, c1);
        }
      }
    }
    if (kind === 'townYard2' || kind === 'townYardRock2') {
      const tufts = [[24, 13], [38, 14], [29, 20], [42, 17], [20, 16]];
      for (const [tx, ty] of tufts) {
        if (!inIsoDiamond(tx, ty)) continue;
        p.px(tx, ty, P.ashDk); p.px(tx, ty - 1, P.dryMid); p.px(tx + 1, ty - 2, P.dryHi);
      }
      if (kind === 'townYardRock2') {
        p.rect(25, 14, 5, 3, P.slateSh); p.hline(25, 14, 4, P.slateHi);
        p.rect(36, 18, 4, 2, P.slateDk); p.px(36, 18, P.slate);
        p.px(31, 16, P.emberDim);
      }
    }
    if (kind === 'townPad' || kind === 'townPad2') {
      const r2t = kind === 'townPad2';
      p.line(16, 8, 48, 24, r2t ? P.slateDk : P.paveDk);
      p.line(16, 24, 48, 8, r2t ? P.slateDk : P.paveDk);
      p.line(17, 7, 47, 22, r2t ? P.slate : P.paveHi);
    }
    if (kind === 'townGateFloor' || kind === 'townGateFloor2') {
      const r2t = kind === 'townGateFloor2';
      const jDk = r2t ? P.ink : P.paveDk;
      const jHi = r2t ? P.oreHi : P.goldHi;
      p.line(14, 9, 46, 25, jDk);
      p.line(18, 7, 50, 23, jDk);
      p.line(16, 24, 48, 8, jDk);
      p.line(17, 23, 47, 8, jHi);
      p.ellipse(32, 16, 6, 3, r2t ? P.emberDim : P.paveSh);
      p.hline(29, 15, 6, jHi);
    }

    for (let x = 0; x < 64; x++) {
      for (let y = 16; y < 32; y++) {
        if (inIsoDiamond(x, y) && !inIsoDiamond(x, y + 1)) {
          const edgeCol = kind === 'water' ? P.waterDk
            : kind === 'ashWater' ? P.ashWaterSh
            : kind === 'tfloor' || kind === 'tfloorB' ? P.t1Dk
            : kind === 'tfloor2' || kind === 'tfloor2B' ? P.t2Dk
            : kind === 'townRoad' || kind === 'townGateFloor' ? P.paveDk
            : kind === 'townPlaza' ? P.plazaDk
            : kind === 'townPad' ? P.paveDk
            : kind === 'townRoad2' || kind === 'townPlaza2' || kind === 'townPad2' || kind === 'townGateFloor2' ? P.slateDk
            : kind === 'townAlley' ? P.dirtDk
            : kind === 'townAlley2' ? P.ashDirtDk
            : kind === 'townYard' || kind === 'townYardFlower' ? P.grassDk
            : kind === 'townYard2' || kind === 'townYardRock2' ? P.ashDk
            : kind === 'passMidA' || kind === 'passMidB' ? P.midGrassDk
            : kind === 'passDirtMid' ? P.midDirtDk
            : kind === 'ashDirt' ? P.ashDirtDk
            : kind === 'ashCobble' ? P.slateDk
            : kind.startsWith('ash') ? P.ashDk
            : kind === 'dirt' ? P.dirtDk
            : kind === 'dirt2' ? P.wDirtDk
            : kind.endsWith('2') ? P.wGrassDk : P.grassDk;
          p.px(x, y, edgeCol);
        }
      }
    }

    return p.c;
  }

  // v0.19 바람 고개 바위 비탈 · 절벽 타일 (서쪽 들판 이끼 바위 · 중간 억새 황토 바위 · 동쪽 잿빛 현무암 절벽)
  function makePassCliff(zone = 'west', variant = 'cliff') {
    const isCurb = variant === 'curb';
    const wallH = isCurb ? 9 : 26;
    const h = 32 + wallH;
    const p = new Pix(64, h);
    const seed = zone === 'west' ? 101 : zone === 'mid' ? 109 : 113;

    // 상단 덮개 색(풀/억새/잿빛 암반) & 절벽 바위 면 색
    const topA  = zone === 'west' ? P.grassA : zone === 'mid' ? P.midGrassA : P.slateSh;
    const topB  = zone === 'west' ? P.grassB : zone === 'mid' ? P.midGrassB : P.ashB;
    const topHi = zone === 'west' ? P.grassHi : zone === 'mid' ? P.reedMid : P.slateHi;
    const topDk = zone === 'west' ? P.grassDk : zone === 'mid' ? P.midGrassDk : P.slateDk;

    const rHi = zone === 'west' ? P.stoneHi : zone === 'mid' ? P.midDirtHi : P.slateHi;
    const rMd = zone === 'west' ? P.stone   : zone === 'mid' ? P.stoneSh   : P.slate;
    const rSh = zone === 'west' ? P.stoneSh : zone === 'mid' ? P.midDirtSh : P.slateSh;
    const rDk = zone === 'west' ? P.stoneDk : zone === 'mid' ? P.midDirtDk : P.slateDk;

    // 1) 상단 다이아몬드 언덕 덮개 (y = 0..31)
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 64; x++) {
        if (!inIsoDiamond(x, y)) continue;
        const r = hash2(x, y, seed);
        const r2 = hash2(x >> 1, y >> 1, seed + 5);
        let col = r2 < 0.36 ? topB : (r2 > 0.76 ? topHi : topA);
        if (Math.abs(x - 31.5) / 32 + Math.abs(y - 15.5) / 16 > 0.85) col = r > 0.45 ? rHi : topDk;
        if (r < 0.12) col = topDk;
        p.px(x, y, col);
      }
    }
    // 상단 작은 바위 돌출 & 억새/풀 덤불
    if (!isCurb) {
      p.ellipse(26, 13, 8, 3.6, rSh); p.ellipse(25, 12, 6, 2.5, rMd); p.hline(22, 11, 5, rHi);
      p.ellipse(41, 16, 6, 2.8, rDk); p.ellipse(40, 15, 4.5, 2, rSh); p.hline(38, 14, 3, rMd);
      if (zone !== 'east') {
        const gc = zone === 'west' ? P.leafHi : P.reedHi;
        const gs = zone === 'west' ? P.leaf : P.reedMid;
        for (const [gx, gy] of [[18, 16], [33, 19], [46, 14]]) {
          p.px(gx, gy, gs); p.px(gx + 1, gy - 1, gc); p.px(gx + 2, gy - 1, gc);
        }
      }
    }

    // 2) 왼쪽 바위 절벽면 (x = 0..31) — 자연스러운 층리·균열·돌출
    for (let x = 0; x < 32; x++) {
      const yTop = 16 + Math.floor((x + 1) / 2);
      for (let dy = 0; dy < wallH; dy++) {
        const y = yTop + dy;
        const rr = hash2(x >> 1, (dy >> 1) + Math.floor(x / 6), seed + 19);
        const strata = (dy + Math.floor(Math.sin(x * 0.25) * 1.5)) % 7 === 0;
        let col = dy < 3 ? (zone === 'east' ? rHi : topDk)
          : strata ? rDk
          : rr > 0.72 ? rHi
          : rr < 0.28 ? rSh : rMd;
        if (dy === wallH - 1) col = P.ink;
        p.px(x, y, col);
      }
    }
    // 3) 오른쪽 음영 바위 절벽면 (x = 32..63)
    for (let x = 32; x < 64; x++) {
      const yTop = 16 + Math.floor((63 - x) / 2);
      for (let dy = 0; dy < wallH; dy++) {
        const y = yTop + dy;
        const rr = hash2(x >> 1, (dy >> 1) + Math.floor(x / 6), seed + 29);
        const strata = (dy + Math.floor(Math.cos(x * 0.24) * 1.5)) % 7 === 0;
        let col = dy < 3 ? (zone === 'east' ? rMd : topDk)
          : strata ? P.ink
          : rr > 0.74 ? rMd
          : rr < 0.30 ? rDk : rSh;
        if (dy === wallH - 1) col = P.ink;
        p.px(x, y, col);
      }
    }
    // 바위 모서리 자연스러운 들쭉날쭉 음영 능선 & 이끼/균열 포인트
    for (let dy = 0; dy < wallH; dy++) {
      const jag = (hash2(dy, 3, seed) < 0.5) ? 0 : 1;
      p.px(31 + jag, 31 + dy, dy < 3 ? topDk : rSh);
      if (dy % 4 === 0) p.px(30, 31 + dy, rDk);
    }
    if (!isCurb && zone === 'west') {
      // 서쪽 절벽 이끼 늘어짐
      p.rect(12, 24, 5, 4, P.leaf); p.hline(12, 24, 5, P.leafLt);
      p.rect(42, 27, 4, 3, P.leafSh);
    } else if (!isCurb && zone === 'east') {
      // 동쪽 절벽 은은한 현무암 균열
      p.line(15, 29, 19, 36, P.ashCrack);
      p.line(44, 28, 41, 35, P.ashCrack);
    }
    return p.c;
  }

  // v0.18 탑 방 둘레 아이소메트릭 석조 벽돌 벽 / 기둥 / 낮은 남쪽 턱
  // floor diamond sits at y = [h - 32 .. h]
  function makeTowerWall(isRegion2 = false, variant = 'wall') {
    const isPillar = variant === 'pillar';
    const isCurb = variant === 'curb';
    const wallH = isPillar ? 34 : (isCurb ? 7 : 24);
    const h = 32 + wallH;
    const p = new Pix(64, h);
    const sHi = isRegion2 ? P.t2Hi : P.t1Hi;
    const sMd = isRegion2 ? P.t2Md : P.t1Md;
    const sSh = isRegion2 ? P.t2Sh : P.t1Sh;
    const sDk = isRegion2 ? P.t2Dk : P.t1Dk;
    const aLt = isRegion2 ? P.oreLt : P.essLt;
    const aHi = isRegion2 ? P.oreHi : P.essHi;

    // 1) 상단 다이아몬드 면 (y = 0..31)
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 64; x++) {
        if (!inIsoDiamond(x, y)) continue;
        const r = hash2(x, y, isRegion2 ? 83 : 79);
        let col = isPillar ? sHi : sMd;
        if (y < 14 && r > 0.65) col = sHi;
        else if (r < 0.25) col = sSh;
        if (Math.abs(x - 31.5) / 32 + Math.abs(y - 15.5) / 16 > 0.88) col = sHi;
        p.px(x, y, col);
      }
    }
    // 2) 왼쪽 정면 벽면 (x = 0..31, 아래로 wallH만큼 돌출)
    for (let x = 0; x < 32; x++) {
      const yTop = 16 + Math.floor((x + 1) / 2);
      for (let dy = 0; dy < wallH; dy++) {
        const y = yTop + dy;
        const brickRow = Math.floor(dy / 6);
        const mortarH = dy % 6 === 0;
        const mortarV = ((x + (brickRow % 2) * 6) % 12) === 0;
        let col = (mortarH || mortarV) ? sDk : (dy < 3 ? sMd : sSh);
        if (dy === wallH - 1) col = P.ink;
        p.px(x, y, col);
      }
    }
    // 3) 오른쪽 정면 벽면 (x = 32..63, 좀 더 어두운 음영으로 3D 입체감!)
    for (let x = 32; x < 64; x++) {
      const yTop = 16 + Math.floor((63 - x) / 2);
      for (let dy = 0; dy < wallH; dy++) {
        const y = yTop + dy;
        const brickRow = Math.floor(dy / 6);
        const mortarH = dy % 6 === 0;
        const mortarV = ((x + (brickRow % 2) * 6) % 12) === 0;
        let col = (mortarH || mortarV) ? P.ink : (dy < 3 ? sSh : sDk);
        if (dy === wallH - 1) col = P.ink;
        p.px(x, y, col);
      }
    }
    // 중앙 모서리 수직선
    p.vline(31, 31, wallH, sHi);
    p.vline(32, 31, wallH, P.ink);

    // 4) 기둥(pillar) 장식: 상단 받침 + 벽면 청록 정수 룬 / 은회색 광석 결정 박힘!
    if (isPillar) {
      p.ellipse(32, 14, 14, 7, sSh);
      p.ellipse(32, 13, 11, 5, sHi);
      p.ellipse(32, 12, 6, 3, aLt);
      p.px(31, 11, aHi);
      // 좌측 면 장식
      if (!isRegion2) {
        p.rect(14, 30, 5, 11, P.essDk);
        p.vline(16, 31, 9, P.essLt); p.px(16, 33, P.essSpec);
        p.rect(42, 30, 5, 11, P.essDk);
        p.vline(44, 31, 9, P.ess);
      } else {
        p.poly([[13, 39], [16, 32], [20, 38], [16, 42]], P.ore);
        p.px(16, 34, P.oreSpec);
        p.poly([[42, 39], [46, 33], [49, 39], [45, 42]], P.oreSh);
        p.px(46, 35, P.oreHi);
      }
    } else if (!isCurb) {
      // 일반 벽: 들판=이끼 줄기 / 고원=은회색 광맥 점
      if (!isRegion2) {
        p.rect(12, 26, 4, 5, P.swampSh); p.px(13, 26, P.swamp);
        p.rect(46, 25, 3, 4, P.swampDk);
      } else {
        p.line(13, 30, 18, 33, P.oreSh); p.px(15, 31, P.oreLt);
        p.px(45, 29, P.oreSh); p.px(46, 30, P.ore);
      }
    }
    return p.c;
  }

  // v0.21a 마을 맵 둘레 석조 성벽 (뒤쪽 낮은 성벽 / 코너·간격 석조 기둥 / 앞쪽 시야 비가림 낮은 턱)
  function makeTownWall(isRegion2 = false, variant = 'back') {
    const isPillar = variant === 'pillar';
    const isFront = variant === 'front';
    const wallH = isPillar ? 28 : (isFront ? 9 : 20);
    const h = 32 + wallH;
    const p = new Pix(64, h);
    const sHi = isRegion2 ? P.twall2Hi : P.twallHi;
    const sMd = isRegion2 ? P.twall2 : P.twall;
    const sSh = isRegion2 ? P.twall2Sh : P.twallSh;
    const sDk = isRegion2 ? P.twall2Dk : P.twallDk;

    // 1) 상단 다이아몬드 면 (y = 0..31)
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 64; x++) {
        if (!inIsoDiamond(x, y)) continue;
        const r = hash2(x, y, isRegion2 ? 127 : 121);
        let col = isPillar ? sHi : sMd;
        if (y < 14 && r > 0.58) col = sHi;
        else if (r < 0.24) col = sSh;
        if (Math.abs(x - 31.5) / 32 + Math.abs(y - 15.5) / 16 > 0.87) col = sHi;
        p.px(x, y, col);
      }
    }
    // 2) 왼쪽 벽면
    for (let x = 0; x < 32; x++) {
      const yTop = 16 + Math.floor((x + 1) / 2);
      for (let dy = 0; dy < wallH; dy++) {
        const y = yTop + dy;
        const row = Math.floor(dy / 5);
        const mH = dy % 5 === 0;
        const mV = ((x + (row % 2) * 5) % 10) === 0;
        let col = (mH || mV) ? sDk : (dy < 3 ? sHi : sMd);
        if (dy === wallH - 1) col = P.ink;
        p.px(x, y, col);
      }
    }
    // 3) 오른쪽 음영 벽면
    for (let x = 32; x < 64; x++) {
      const yTop = 16 + Math.floor((63 - x) / 2);
      for (let dy = 0; dy < wallH; dy++) {
        const y = yTop + dy;
        const row = Math.floor(dy / 5);
        const mH = dy % 5 === 0;
        const mV = ((x + (row % 2) * 5) % 10) === 0;
        let col = (mH || mV) ? P.ink : (dy < 3 ? sMd : sSh);
        if (dy === wallH - 1) col = P.ink;
        p.px(x, y, col);
      }
    }
    p.vline(31, 31, wallH, sHi);
    p.vline(32, 31, wallH, P.ink);

    if (isPillar) {
      // 성벽 기둥 상단 흉벽 캡 + 작은 붉은 문장 장식
      p.ellipse(32, 13, 14, 7, sSh);
      p.ellipse(32, 11, 11, 5, sHi);
      p.rect(27, 6, 10, 6, sMd); p.hline(27, 6, 10, sHi); p.hline(27, 11, 10, sDk);
      p.rect(14, 29, 5, 8, isRegion2 ? P.redSh : P.red);
      p.hline(14, 29, 5, P.goldHi);
      p.rect(45, 29, 5, 8, P.redSh);
      p.hline(45, 29, 5, P.gold);
    } else if (!isFront) {
      // 일반 뒤쪽 성벽: 들판=초록 이끼 살짝 / 고원=철제 띠와 리벳
      if (!isRegion2) {
        p.rect(11, 24, 5, 4, P.leaf); p.hline(11, 24, 4, P.leafLt);
        p.rect(44, 23, 4, 3, P.leafSh);
      } else {
        p.hline(10, 26, 14, P.steelDk); p.px(12, 26, P.steelHi); p.px(20, 26, P.steelHi);
        p.hline(40, 26, 14, P.steelDk); p.px(44, 26, P.steel);
      }
    }
    return p.c;
  }

  // =========================================================================
  // 10. HIT-FLASH (순백 + 윤곽선 유지 50% 밝기), DRAINING POTIONS, UI ICONS, CAULDRON, PIXEL FONT
  // =========================================================================
  function makeWhiteSilhouette(src) {
    const c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0);
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] >= 200) {
        d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; d[i + 3] = 255;
      } else {
        d[i + 3] = 0;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  // v0.9 떼 전투 가독성용: 검은 윤곽선과 그림자는 그대로 두고 내부만 50% 밝게!
  function makeHitBright(src, amount = 0.50) {
    const c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0);
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3];
      if (a < 200) continue; // 투명·바닥 그림자 보존
      const r = d[i], g = d[i + 1], b = d[i + 2];
      // 외곽선(P.ink #1a1423 등 매우 어두운 윤곽) 보존
      if (r <= 44 && g <= 36 && b <= 54) continue;
      d[i]     = Math.min(255, Math.round(r + (255 - r) * amount));
      d[i + 1] = Math.min(255, Math.round(g + (255 - g) * amount));
      d[i + 2] = Math.min(255, Math.round(b + (255 - b) * amount));
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  // v0.9 재료·연금술 작업대 UI 도트 아이콘 (16×16 / 20×20)
  function makeUiIcon(kind) {
    if (kind === 'gold') {
      const p = new Pix(16, 16);
      // 반짝이는 황금 동전 무더기
      p.ellipse(8, 10, 5.2, 3.6, P.goldSh);
      p.ellipse(8, 9, 5.0, 3.4, P.gold);
      p.ellipse(8, 7, 4.6, 3.2, P.goldLt);
      p.ellipse(7, 6, 3.0, 2.0, P.goldHi);
      p.px(6, 5, P.white); p.px(7, 5, P.white);
      p.vline(8, 6, 3, P.goldSh);
      p.outline(P.ink);
      return p.c;
    }
    if (kind === 'jelly') {
      const p = new Pix(16, 16);
      // 탱글한 슬라임 점액 방울
      p.ellipse(8, 10, 5.0, 3.6, P.slime);
      p.ellipse(8, 8, 4.0, 3.2, P.slimeLt);
      p.ellipse(8, 6, 2.2, 2.2, P.slimeLt);
      p.px(8, 4, P.slimeHi);
      p.rect(5, 7, 2, 2, P.slimeHi);
      p.px(5, 7, P.white);
      p.hline(5, 12, 6, P.slimeSh);
      p.outline(P.ink);
      return p.c;
    }
    if (kind === 'fang') {
      const p = new Pix(16, 16);
      // 날카롭게 휘어진 늑대 송곳니
      p.poly([[5, 3], [11, 4], [11, 8], [9, 12], [6, 14], [5, 11], [6, 7]], P.bone);
      p.line(6, 4, 6, 12, P.boneHi);
      p.px(7, 4, P.white); p.px(6, 5, P.white);
      p.line(10, 5, 8, 12, P.boneSh);
      p.hline(5, 3, 6, P.wood); // 뿌리
      p.outline(P.ink);
      return p.c;
    }
    if (kind === 'conc') {
      const p = new Pix(20, 20);
      // 진한 루비 농축 플라스크 + 별빛
      p.rect(8, 2, 4, 3, P.wood);
      p.hline(8, 2, 4, P.woodHi);
      p.hline(7, 5, 6, P.goldLt);
      p.rect(8, 6, 4, 3, P.steelLt);
      p.ellipse(10, 13, 6.2, 5.2, P.red);
      p.ellipse(9, 12, 4.2, 3.2, P.redLt);
      p.rect(6, 10, 2, 3, P.white);
      p.hline(6, 16, 8, P.redSh);
      p.outline(P.ink);
      p.hline(15, 5, 3, P.goldHi); p.vline(16, 4, 3, P.goldHi); p.px(16, 5, P.white);
      return p.c;
    }
    if (kind === 'combo') {
      const p = new Pix(20, 20);
      // 연타 콤보: 붉은 불꽃 링 + 3연 물방울!
      p.ellipse(10, 11, 6.5, 6.5, P.red);
      p.ellipse(10, 10, 5.0, 5.0, P.oraLt);
      p.ellipse(10, 11, 3.2, 3.6, P.goldHi);
      p.poly([[10, 2], [13, 7], [10, 10], [7, 7]], P.redLt);
      p.poly([[10, 4], [12, 8], [10, 10], [8, 8]], P.goldHi);
      p.px(10, 7, P.white);
      p.rect(4, 14, 2, 2, P.redHi);
      p.rect(14, 14, 2, 2, P.redHi);
      p.outline(P.ink);
      p.px(4, 5, P.goldHi); p.px(16, 6, P.white);
      return p.c;
    }
    if (kind === 'bag') {
      const p = new Pix(20, 20);
      // 모험가 가죽 물약 가방 (옆에 빨간 물약 꽂힘!)
      p.rect(4, 7, 11, 10, P.wood);
      p.hline(4, 7, 11, P.woodHi);
      p.rect(4, 7, 11, 4, P.woodLt);
      p.hline(4, 11, 11, P.woodDk);
      p.vline(14, 8, 9, P.woodSh);
      p.hline(5, 16, 9, P.woodDk);
      // 황금 버클
      p.rect(8, 10, 3, 3, P.goldLt);
      p.px(9, 10, P.goldHi);
      // 윗끈
      p.hline(7, 5, 5, P.woodSh);
      p.px(7, 6, P.woodSh); p.px(11, 6, P.woodSh);
      // 옆 주머니에 꽂힌 미니 빨간 물약
      p.rect(14, 6, 3, 2, P.woodHi);
      p.rect(13, 8, 5, 5, P.redLt);
      p.px(14, 9, P.white);
      p.hline(13, 12, 5, P.redSh);
      p.outline(P.ink);
      return p.c;
    }
    if (kind === 'token') {
      const p = new Pix(16, 16);
      // v0.14 들판 증표: 황금 테두리 에메랄드 들판 메달 + 중앙 루비 별
      p.ellipse(8, 8, 6.2, 6.2, P.goldSh);
      p.ellipse(8, 8, 5.6, 5.6, P.goldLt);
      p.ellipse(8, 8, 4.2, 4.2, P.leaf);
      p.ellipse(7, 7, 3.0, 3.0, P.leafLt);
      p.px(5, 5, P.goldHi); p.px(6, 4, P.white);
      // 중앙 붉은 루비 다이아 문양
      p.rect(7, 7, 3, 3, P.redLt);
      p.px(8, 6, P.redHi); p.px(8, 10, P.redSh);
      p.px(6, 8, P.redHi); p.px(10, 8, P.redSh);
      p.px(7, 7, P.white);
      p.outline(P.ink);
      return p.c;
    }
    if (kind === 'crown') {
      const p = new Pix(16, 16);
      // 보스 왕관 도트 아이콘
      p.rect(3, 10, 10, 3, P.gold);
      p.hline(3, 12, 10, P.goldSh);
      p.poly([[3, 10], [2, 5], [5, 8], [8, 3], [11, 8], [14, 5], [13, 10]], P.goldLt);
      p.px(2, 5, P.goldHi); p.px(8, 3, P.white); p.px(14, 5, P.goldHi);
      p.px(8, 9, P.redLt); p.px(8, 8, P.redHi);
      p.px(5, 10, P.bluLt); p.px(11, 10, P.bluLt);
      p.outline(P.ink);
      return p.c;
    }
    if (kind === 'tuskCrown') {
      const p = new Pix(16, 16);
      // v0.17 지역 2 보스 '잿빛 엄니왕' 전용 쌍엄니·적안 문장 아이콘!
      p.ellipse(8, 9, 4.2, 4.0, P.rockSh);
      p.ellipse(8, 8, 3.2, 2.8, P.rockMid);
      // 좌·우 휘어 솟은 은회색 엄니
      p.poly([[5, 12], [2, 9], [2, 4], [4, 7], [6, 10]], P.tuskMid);
      p.line(3, 5, 5, 10, P.tuskSpec); p.px(2, 4, P.white);
      p.poly([[11, 12], [14, 9], [14, 4], [12, 7], [10, 10]], P.tuskMid);
      p.line(13, 5, 11, 10, P.tuskSpec); p.px(14, 4, P.white);
      // 중앙 이마 붉은 불꽃 보석 & 붉은 안광
      p.poly([[8, 4], [10, 7], [8, 10], [6, 7]], P.redLt);
      p.px(8, 6, P.goldHi); p.px(7, 6, P.white);
      p.outline(P.ink);
      return p.c;
    }
    if (kind === 'trophyFlag1' || kind === 'trophyFlag2') {
      const p = new Pix(16, 16);
      const isR2 = kind === 'trophyFlag2';
      // v0.20 어려움 보스 첫 승 기념 깃발 미니 아이콘 (붉은 테두리 + 늪 왕관 / 잿빛 엄니)
      // 깃대 & 창촉 보석
      p.rect(2, 3, 2, 11, P.steelSh);
      p.vline(2, 3, 10, P.steelLt);
      p.rect(2, 2, 2, 2, P.goldLt);
      p.px(2, 2, P.goldHi);
      p.hline(1, 14, 4, P.stoneSh);
      // 붉은 테두리 깃발 천 (살짝 펄럭이는 형태)
      p.poly([[4, 3], [14, 4], [13, 7], [14, 11], [4, 10]], P.red);
      p.hline(4, 3, 10, P.redLt);
      p.hline(4, 10, 9, P.redSh);
      // 안쪽 천 바탕
      if (!isR2) {
        // 험지의 늪 깃발: 진초록·늪빛 천 + 슬라임 왕관 문양
        p.rect(5, 4, 8, 6, P.swamp);
        p.rect(5, 4, 7, 2, P.swampLt);
        p.hline(5, 9, 7, P.swampDk);
        // 미니 슬라임 몸통 + 금빛 왕관
        p.hline(7, 8, 4, P.slimeLt);
        p.hline(8, 7, 2, P.slimeHi);
        p.hline(7, 6, 4, P.goldLt);
        p.px(7, 5, P.goldHi); p.px(9, 5, P.white); p.px(10, 5, P.goldHi);
      } else {
        // 험지의 잿빛 깃발: 잿빛·주황 천 + 쌍엄니 문양
        p.rect(5, 4, 8, 3, P.ashA);
        p.rect(5, 7, 8, 3, P.ora);
        p.hline(5, 7, 7, P.oraLt);
        p.hline(5, 9, 7, P.emberDim);
        // 미니 쌍엄니 + 붉은 중심
        p.vline(6, 5, 3, P.tuskSpec); p.px(7, 8, P.tuskHi);
        p.vline(11, 5, 3, P.tuskSpec); p.px(10, 8, P.tuskHi);
        p.px(6, 5, P.white); p.px(11, 5, P.white);
        p.rect(8, 6, 2, 2, P.redLt); p.px(8, 6, P.goldHi);
      }
      p.outline(P.ink);
      return p.c;
    }
    if (kind === 'lock') {
      const p = new Pix(16, 16);
      // 잠긴 스테이지 자물쇠 도트 아이콘
      p.hline(6, 3, 4, P.steelHi);
      p.vline(5, 4, 4, P.steelLt);
      p.vline(10, 4, 4, P.steel);
      p.rect(3, 7, 10, 7, P.steel);
      p.hline(3, 7, 10, P.steelHi);
      p.hline(3, 13, 10, P.steelDk);
      p.vline(12, 7, 7, P.steelSh);
      p.rect(7, 9, 2, 2, P.ink);
      p.px(7, 11, P.ink); p.px(8, 11, P.ink);
      p.outline(P.ink);
      return p.c;
    }
    if (kind === 'walkPath') {
      const p = new Pix(16, 16);
      // v0.22 잿빛 고원 첫 방문(걸어서) 발자국·오솔길 도트 아이콘
      // 은은한 굽이 길 선
      p.line(2, 13, 6, 10, P.midDirtHi);
      p.line(6, 10, 10, 7, P.reedHi);
      p.line(10, 7, 13, 3, P.windHi);
      // 왼쪽 아래 발자국 (뒤꿈치 + 발바닥)
      p.rect(3, 9, 3, 3, P.goldLt); p.hline(3, 9, 3, P.goldHi);
      p.rect(4, 12, 2, 2, P.gold);
      // 오른쪽 위 발자국
      p.rect(9, 4, 3, 3, P.goldHi); p.px(10, 4, P.white);
      p.rect(9, 7, 2, 2, P.goldLt);
      // 길 끝 작은 반짝임
      p.px(13, 2, P.windSpec);
      p.outline(P.ink);
      return p.c;
    }
    if (kind === 'star') {
      const p = new Pix(16, 16);
      // 클리어 황금 별
      p.poly([[8, 2], [10, 6], [14, 6], [11, 9], [12, 13], [8, 11], [4, 13], [5, 9], [2, 6], [6, 6]], P.goldLt);
      p.poly([[8, 3], [9, 6], [12, 6], [9, 8], [7, 8], [4, 6], [7, 6]], P.goldHi);
      p.px(8, 4, P.white); p.px(7, 6, P.white);
      p.outline(P.ink);
      return p.c;
    }
    if (kind === 'essence') {
      // v0.18 늪 정수: 맑은 청록-에메랄드 물방울 결정 (기존 증표·골드·점액과 색+모양 이중 구분!)
      const p = new Pix(16, 16);
      p.poly([[8, 2], [11, 6], [13, 10], [11, 13], [8, 14], [5, 13], [3, 10], [5, 6]], P.ess);
      p.poly([[8, 3], [10, 7], [11, 10], [8, 13], [5, 10], [6, 7]], P.essLt);
      p.poly([[8, 4], [9, 8], [7, 11], [5, 9]], P.essHi);
      p.px(7, 5, P.essSpec); p.px(6, 7, P.white); p.px(6, 8, P.essSpec);
      p.hline(6, 13, 4, P.essSh);
      p.px(10, 10, P.essSh); p.px(11, 11, P.essDk);
      p.outline(P.ink);
      return p.c;
    }
    if (kind === 'ore') {
      // v0.18 잿빛 광석: 각진 은회색 원석 결정 덩어리 + 은백 광채 + 미세한 호박빛 광맥
      const p = new Pix(16, 16);
      p.poly([[3, 11], [4, 6], [8, 3], [12, 5], [13, 10], [10, 13], [5, 13]], P.oreSh);
      p.poly([[5, 11], [5, 7], [8, 4], [11, 6], [11, 10], [8, 12]], P.ore);
      p.poly([[5, 7], [8, 4], [9, 8], [6, 9]], P.oreLt);
      p.poly([[6, 6], [8, 4], [8, 7]], P.oreHi);
      p.px(7, 5, P.white); p.px(8, 5, P.oreSpec);
      p.line(9, 9, 11, 8, P.oreHi); p.px(10, 8, P.white);
      p.px(8, 10, P.oraLt); p.px(9, 11, P.emberHi); // 미세한 광맥 결
      p.outline(P.ink);
      return p.c;
    }
    if (kind === 'essenceCrown') {
      // v0.18 늪 정수의 탑 미니 보스 '정수 왕관 슬라임' 전용 청록 정수 왕관 아이콘!
      const p = new Pix(16, 16);
      p.rect(3, 10, 10, 3, P.essSh);
      p.hline(3, 12, 10, P.essDk);
      p.poly([[3, 10], [2, 5], [5, 8], [8, 2], [11, 8], [14, 5], [13, 10]], P.essLt);
      p.poly([[6, 10], [8, 3], [10, 10]], P.essHi);
      p.px(8, 3, P.white); p.px(2, 5, P.essSpec); p.px(14, 5, P.essSpec);
      p.rect(7, 9, 2, 2, P.white);
      p.outline(P.ink);
      return p.c;
    }
    if (kind === 'oreTusk') {
      // v0.18 잿빛 광석의 탑 미니 보스 '광석 엄니 멧돼지' 전용 은빛 광석 엄니 아이콘!
      const p = new Pix(16, 16);
      p.ellipse(8, 10, 3.8, 3.4, P.rockSh);
      p.poly([[5, 12], [2, 8], [2, 3], [5, 6], [6, 10]], P.ore);
      p.line(3, 4, 5, 10, P.oreSpec); p.px(2, 3, P.white);
      p.poly([[11, 12], [14, 8], [14, 3], [11, 6], [10, 10]], P.ore);
      p.line(13, 4, 11, 10, P.oreSpec); p.px(14, 3, P.white);
      p.poly([[8, 5], [10, 8], [8, 11], [6, 8]], P.oreHi);
      p.px(8, 7, P.white);
      p.outline(P.ink);
      return p.c;
    }
    if (kind === 'token2') {
      const p = new Pix(16, 16);
      // v0.16 고원 증표: 은회색-강철 테두리 잿빛 고원 문장 + 중앙 진홍 불꽃 보석
      p.ellipse(8, 8, 6.2, 6.2, P.slateDk);
      p.ellipse(8, 8, 5.6, 5.6, P.slateHi);
      p.ellipse(8, 8, 4.2, 4.2, P.ashC);
      p.ellipse(7, 7, 3.0, 3.0, P.ashHi);
      p.px(5, 5, P.white); p.px(6, 4, P.slateHi);
      p.poly([[8, 5], [10, 8], [8, 11], [6, 8]], P.redLt);
      p.px(8, 7, P.goldHi); p.px(7, 7, P.white);
      p.outline(P.ink);
      return p.c;
    }
    if (kind === 'reg1' || kind === 'reg1h' || kind === 'reg2' || kind === 'regPass') {
      // v0.16/v0.19 스테이지 창 지역 이동 카드용 44×28 도트 풍경 미니어처!
      const p = new Pix(44, 28);
      if (kind === 'regPass') {
        // v0.19 바람 고개: 왼쪽 들판 초록 하늘·언덕 ↔ 가운데 바람 깃발·황토 길·바람선 ↔ 오른쪽 잿빛 고원 암봉!
        for (let x = 0; x < 44; x++) {
          const skyTop = x < 16 ? '#5da6d4' : x < 28 ? '#6e98a8' : '#4a4c5a';
          const skyMid = x < 16 ? '#8fc8e4' : x < 28 ? '#8eb2be' : '#636474';
          p.vline(x, 0, 8, skyTop);
          p.vline(x, 8, 6, skyMid);
        }
        // 왼쪽 초록 언덕 & 오른쪽 뾰족한 고원 암봉
        p.ellipse(8, 16, 13, 6, P.grassB);
        p.poly([[26, 15], [33, 6], [40, 12], [44, 7], [44, 16], [26, 16]], P.slateDk);
        p.poly([[33, 6], [35, 10], [31, 12]], P.slateSh);
        // 왼쪽 초록 → 가운데 억새 황토 → 오른쪽 잿빛 대지
        p.rect(0, 14, 16, 14, P.grassA);
        p.rect(0, 21, 16, 7, P.grassB);
        p.rect(16, 14, 12, 14, P.midGrassA);
        p.rect(16, 21, 12, 7, P.midGrassB);
        p.rect(28, 14, 16, 14, P.ashB);
        p.rect(28, 21, 16, 7, P.ashC);
        // 좌우를 잇는 고개 흙길
        p.poly([[0, 20], [16, 18], [28, 19], [44, 21], [44, 24], [28, 22], [16, 21], [0, 23]], P.midDirt);
        p.hline(2, 20, 13, P.dirtHi); p.hline(29, 21, 13, P.ashDirtHi);
        // 서쪽 나무 아치 & 동쪽 석조 아치 실루엣
        p.rect(4, 13, 2, 9, P.woodSh); p.rect(9, 13, 2, 9, P.woodDk); p.hline(3, 12, 9, P.woodHi);
        p.rect(34, 13, 2, 9, P.slateSh); p.rect(39, 13, 2, 9, P.slateDk); p.hline(33, 12, 9, P.slateHi);
        // 가운데 펄럭이는 바람 깃발 이정표!
        p.vline(21, 9, 10, P.woodDk); p.px(21, 8, P.goldHi);
        p.rect(22, 9, 5, 3, P.windLt); p.hline(22, 9, 4, P.windHi); p.px(26, 10, P.windSpec);
        // 대각선 흰 바람결 3줄 + 초록 잎·잿가루 점
        p.line(5, 6, 17, 4, P.windSpec);
        p.line(14, 11, 29, 8, P.windHi);
        p.line(25, 16, 39, 13, P.windSpec);
        p.px(12, 16, P.leafHi); p.px(19, 15, P.reedHi); p.px(31, 17, P.ashHi);
        return p.c;
      }
      if (kind === 'reg1') {
        // 밝은 낮 초원 하늘 + 뭉게구름 + 완만한 초록 언덕 + 푸른 연못 + 작은 마을 지붕
        p.rect(0, 0, 44, 12, '#62a8d8');
        p.rect(0, 8, 44, 5, '#8ec8eb');
        p.rect(5, 3, 7, 2, P.white); p.rect(7, 2, 4, 1, P.white);
        p.rect(28, 4, 8, 2, P.white); p.rect(30, 3, 4, 1, P.white);
        // 먼 언덕 & 들판
        p.ellipse(12, 16, 16, 6, P.grassB);
        p.ellipse(34, 15, 16, 6, P.grassC);
        p.rect(0, 14, 44, 14, P.grassA);
        p.rect(0, 21, 44, 7, P.grassB);
        // 작은 마을 집 & 빨간 지붕
        p.rect(7, 13, 8, 5, P.bone); p.rect(10, 15, 2, 3, P.woodSh);
        p.poly([[6, 13], [11, 9], [16, 13]], P.red);
        p.line(7, 12, 11, 9, P.redLt);
        // 흙길 & 푸른 연못
        p.poly([[11, 18], [16, 28], [21, 28], [14, 18]], P.dirt);
        p.ellipse(33, 22, 7, 3.2, P.water);
        p.hline(30, 21, 5, P.waterHi);
        // 들꽃 점
        p.px(4, 23, P.goldHi); p.px(23, 19, P.white); p.px(25, 25, P.goldHi);
      } else if (kind === 'reg1h') {
        // 붉은 노을빛 어려움 들판 + 검붉은 하늘 + 타오르는 붉은 안광 실루엣!
        p.rect(0, 0, 44, 7, '#3a1424');
        p.rect(0, 7, 44, 5, '#7a202c');
        p.rect(0, 11, 44, 3, '#c44234');
        // 붉은 보름달/노을 태양
        p.ellipse(32, 7, 4.5, 4.5, P.redLt);
        p.ellipse(32, 7, 2.8, 2.8, P.oraHi);
        // 어두운 검붉은 언덕
        p.ellipse(12, 16, 16, 6, '#364428');
        p.ellipse(34, 15, 16, 6, '#2b3322');
        p.rect(0, 14, 44, 14, '#474c2c');
        p.rect(0, 20, 44, 8, '#383224');
        // 붉게 물든 길 & 연못
        p.poly([[10, 18], [15, 28], [20, 28], [13, 18]], '#6e4532');
        p.ellipse(33, 22, 6.5, 3, '#612a36');
        p.hline(30, 21, 5, P.redLt);
        // 전장의 불티 + 사나운 붉은 눈빛 2쌍!
        p.px(8, 20, P.redLt); p.px(10, 20, P.redLt);
        p.px(23, 18, P.oraHi); p.px(25, 18, P.oraHi);
        p.px(6, 10, P.oraLt); p.px(19, 8, P.goldHi); p.px(39, 13, P.redHi);
      } else {
        // 지역 2 '잿빛 고원': 연무 낀 회색 하늘 + 뾰족한 암봉 + 잿빛 대지 + 마른 갈대 + 멧돼지 실루엣!
        p.rect(0, 0, 44, 8, '#3d3e4a');
        p.rect(0, 8, 44, 6, '#585866');
        // 뾰족한 고원 바위 능선
        p.poly([[0, 15], [8, 6], [16, 13], [25, 4], [33, 12], [40, 7], [44, 14], [44, 16], [0, 16]], P.slateDk);
        p.poly([[25, 4], [27, 8], [22, 11]], P.slateSh);
        p.poly([[8, 6], [10, 10], [6, 12]], P.slateSh);
        // 잿빛 고원 땅 & 균열
        p.rect(0, 14, 44, 14, P.ashB);
        p.rect(0, 21, 44, 7, P.ashC);
        p.line(5, 22, 12, 24, P.ashCrack); p.line(12, 24, 16, 21, P.ashCrack);
        p.px(12, 24, P.emberGlow);
        // 어두운 화산재 웅덩이
        p.ellipse(9, 18, 5, 2, P.ashWaterSh); p.hline(7, 18, 4, P.ashWaterHi);
        // 마른 갈대
        p.vline(38, 17, 5, P.dryMid); p.vline(40, 18, 4, P.dryHi);
        // 멧돼지 실루엣 + 하얀 엄니 + 붉은 눈!
        p.ellipse(27, 21, 5.5, 3.8, P.boarDk);
        p.ellipse(31, 20, 3.2, 2.8, P.boarSh);
        p.px(33, 21, P.white); p.px(34, 20, P.boneHi); // 엄니
        p.px(31, 19, P.redLt); // 눈
      }
      return p.c;
    }
    // cauldron mini icon (20×20)
    const p = new Pix(20, 20);
    p.ellipse(10, 13, 6.2, 4.6, P.steelDk);
    p.ellipse(9, 12, 4.5, 3.0, P.steelSh);
    p.hline(5, 8, 10, P.steel);
    p.hline(6, 7, 8, P.redLt);
    p.hline(7, 7, 4, P.redHi);
    p.px(8, 5, P.redHi); p.px(11, 4, P.white);
    p.hline(6, 17, 8, P.oraLt);
    p.hline(8, 17, 4, P.goldHi);
    p.outline(P.ink);
    return p.c;
  }

  // v0.9 마을 장식 오브젝트: 보글보글 끓는 붉은 연금술 가마솥 + 소형 작업대 (56×52, anchor [28, 44])
  function makeCauldron(frame = 0) {
    return makeSprite(56, 52, (p) => {
      // 1) 뒤쪽 나무 연금술 작업 선반 (우측, 플라스크·점액 병 배치)
      p.rect(32, 23, 18, 4, P.woodLt);
      p.hline(32, 23, 18, P.woodHi);
      p.hline(32, 26, 18, P.woodDk);
      p.rect(34, 27, 3, 15, P.woodSh); p.vline(34, 27, 15, P.wood);
      p.rect(45, 27, 3, 15, P.woodDk); p.vline(45, 27, 15, P.woodSh);
      p.rect(35, 34, 11, 2, P.wood);   // 하단 받침대
      // 선반 위 미니 빨간 플라스크
      p.rect(36, 15, 2, 2, P.woodHi);
      p.rect(35, 17, 4, 6, P.red);
      p.vline(36, 18, 4, P.redLt);
      p.px(36, 18, P.white);
      // 선반 위 미니 주황 병
      p.rect(41, 17, 4, 6, P.ora);
      p.vline(42, 18, 3, P.oraHi);
      p.px(42, 18, P.white);
      // 선반 위 작은 초록 점액 병
      p.rect(46, 19, 3, 4, P.slimeLt);
      p.px(46, 19, P.slimeHi);

      // 2) 돌 화덕 테두리 + 장작 + 이글거리는 불꽃
      p.ellipse(21, 41, 14, 5.5, P.stoneSh);
      p.ellipse(21, 40, 12, 4.2, P.stoneDk);
      // 화덕 돌덩이 링
      for (const [sx, sy] of [[9,40],[14,43],[21,44],[28,43],[32,40],[11,37],[30,37]]) {
        p.rect(sx - 2, sy - 1, 5, 3, P.stone);
        p.hline(sx - 1, sy - 1, 3, P.stoneHi);
      }
      // 장작 + 불꽃 (프레임별 일렁임)
      p.line(14, 41, 28, 39, P.woodDk);
      p.line(15, 39, 27, 42, P.woodSh);
      p.ellipse(21, 40, 7, 2.5, P.red);
      p.ellipse(21 + (frame ? 1 : -1), 39, 5, 2.0, P.oraLt);
      p.hline(18, 39, 6, P.goldHi);
      p.px(16, 37 - frame, P.oraLt);
      p.px(25, 38 - (1 - frame), P.goldHi);

      // 3) 묵직한 무쇠 가마솥 본체 + 다리 2개 + 양옆 고리 손잡이
      p.rect(13, 35, 3, 5, P.steelDk);
      p.rect(26, 35, 3, 5, P.steelDk);
      p.ellipse(21, 29, 12.5, 9.2, P.steelDk);
      p.ellipse(19, 27, 9.2, 6.8, P.steelSh);
      p.ellipse(16, 25, 5.0, 3.6, P.steel);
      p.vline(13, 24, 5, P.steelLt); // 금속 곡면 광택
      // 가마솥 리벳 띠
      for (let x = 11; x <= 31; x += 4) p.px(x, 29, P.steelLt);
      // 좌우 쇠 손잡이 고리
      p.rect(7, 24, 3, 5, P.steelSh); p.px(8, 25, P.steelHi);
      p.rect(32, 24, 3, 5, P.steelDk); p.px(33, 25, P.steel);

      // 4) 가마솥 입구 테두리 + 보글보글 붉은 물약!
      p.ellipse(21, 20, 12.2, 4.6, P.steel);
      p.ellipse(21, 19, 11.8, 4.0, P.steelLt);
      p.ellipse(21, 20, 9.8, 3.2, P.red);
      p.ellipse(20, 20, 7.6, 2.4, P.redLt);
      p.ellipse(19, 19.5, 4.2, 1.3, P.redHi);
      // 끓어오르는 거품 (프레임 교차!)
      if (frame === 0) {
        p.ellipse(17, 19, 2.0, 1.5, P.redHi); p.px(16, 18, P.white);
        p.ellipse(24, 20, 1.5, 1.2, P.redHi); p.px(24, 19, P.white);
        p.px(21, 21, P.white);
      } else {
        p.ellipse(22, 19, 2.2, 1.6, P.redHi); p.px(21, 18, P.white);
        p.ellipse(15, 20, 1.5, 1.2, P.redHi); p.px(15, 19, P.white);
        p.px(26, 20, P.white);
      }
      // 붉은 국자 손잡이 (솥 안에 걸쳐짐)
      p.line(25, 19, 31, 11, P.wood);
      p.line(24, 19, 30, 11, P.woodHi);
    }, (fx) => {
      // 떠오르는 붉은 증기·거품 방울 (프레임 애니메이션)
      const dy = frame ? -2 : 0;
      fx.ellipse(18, 12 + dy, 1.6, 1.6, P.redHi); fx.px(17, 11 + dy, P.white);
      fx.rect(24, 9 - dy, 2, 2, P.redLt); fx.px(24, 9 - dy, P.redHi);
      fx.px(20, 6 + dy, P.goldHi);
      fx.px(15, 14 - dy, P.redHi);
      // 화덕 불티
      fx.px(14, 38 - frame, P.goldHi);
      fx.px(28, 37 + frame, P.oraHi);
    }, [26, 44, 22, 6.8]);
  }

  // v0.16 마을 '이동 표지판' 도트 오브젝트 (44×52, anchor [22, 46] — 지역 1 나무 / 지역 2 석조·철제)
  function makeSignpost(isRegion2 = false) {
    return makeSprite(44, 52, (p) => {
      if (isRegion2) {
        // 지역 2: 거친 회색 판석 받침 + 철제 띠 두른 어두운 목재 기둥 + 쌍방향 석판/철판 팻말 + 붉은 천 매듭
        p.ellipse(22, 46, 12, 4.2, P.slateDk);
        p.rect(14, 41, 16, 5, P.slateSh);
        p.hline(15, 41, 14, P.slateHi);
        p.rect(19, 13, 6, 30, P.ashDirtDk);
        p.vline(20, 14, 28, P.ashDirtSh);
        p.vline(21, 14, 28, P.slate);
        // 철제 꼭대기 캡 & 링
        p.rect(18, 10, 8, 4, P.steelSh);
        p.hline(19, 10, 6, P.steelHi);
        p.hline(19, 32, 6, P.steelDk);
        // 위쪽 화살표 팻말 (오른쪽: 고원 들판 방향)
        p.poly([[16, 15], [34, 15], [39, 19], [34, 23], [16, 23]], P.slateSh);
        p.hline(17, 16, 17, P.slateHi);
        p.hline(17, 22, 17, P.slateDk);
        p.hline(20, 19, 12, P.ashHi);
        p.px(34, 19, P.goldHi);
        // 아래쪽 화살표 팻말 (왼쪽: 마을 들판 귀환 방향)
        p.poly([[28, 25], [10, 25], [5, 29], [10, 33], [28, 33]], P.ashDirtSh);
        p.hline(10, 26, 17, P.ashDirtHi);
        p.hline(10, 32, 17, P.ashDirtDk);
        p.hline(12, 29, 12, P.bone);
        // 기둥에 묶인 붉은 고원 천 띠
        p.rect(18, 23, 8, 2, P.red);
        p.line(25, 24, 29, 29, P.redLt);
        p.line(24, 25, 27, 30, P.redSh);
      } else {
        // 지역 1: 돌 받침 + 따뜻한 나무 기둥 + 쌍방향 화살표 나무 팻말 + 작은 걸이 등불 + 풀잎
        p.ellipse(22, 46, 11, 4.0, P.stoneSh);
        p.rect(15, 42, 14, 4, P.stone);
        p.hline(16, 42, 12, P.stoneHi);
        p.px(13, 45, P.leaf); p.px(14, 44, P.leafLt);
        p.px(30, 45, P.leaf); p.px(29, 44, P.leafHi);
        // 나무 기둥
        p.rect(19, 13, 6, 30, P.woodSh);
        p.vline(20, 14, 28, P.wood);
        p.vline(21, 14, 28, P.woodHi);
        p.rect(18, 11, 8, 3, P.woodDk);
        p.hline(19, 11, 6, P.woodHi);
        // 위쪽 화살표 팻말 (오른쪽: 잿빛 고원 방향!)
        p.poly([[16, 15], [34, 15], [39, 19], [34, 23], [16, 23]], P.woodLt);
        p.hline(17, 16, 17, P.woodHi);
        p.hline(17, 22, 17, P.woodSh);
        p.hline(20, 18, 11, P.woodDk);
        p.hline(21, 20, 8, P.woodDk);
        // 아래쪽 화살표 팻말 (왼쪽: 마을 들판)
        p.poly([[28, 25], [10, 25], [5, 29], [10, 33], [28, 33]], P.wood);
        p.hline(10, 26, 17, P.woodHi);
        p.hline(10, 32, 17, P.woodDk);
        p.hline(12, 28, 11, P.woodDk);
        p.hline(14, 30, 8, P.woodDk);
        // 철제 등불 걸이 & 미니 황금 랜턴
        p.hline(25, 13, 7, P.steelDk);
        p.vline(31, 13, 4, P.steel);
        p.rect(29, 17, 5, 6, P.gold);
        p.rect(30, 18, 3, 4, P.goldHi);
        p.px(31, 19, P.white);
      }
    }, (fx) => {
      if (!isRegion2) {
        fx.px(31, 19, P.white);
        fx.px(30, 20, P.oraHi);
      } else {
        fx.px(34, 19, P.goldHi);
      }
    }, [22, 46, 12.5, 4.4]);
  }

  // v0.19 바람 고개 양 끝 관문 아치 (84×92, anchor [42, 76] — 서쪽: 들판 나무·돌 아치 / 동쪽: 고원 현무암·철제 아치)
  function makePassGate(isEast = false) {
    return makeSprite(84, 92, (p) => {
      if (!isEast) {
        // 서쪽 관문 (← 마을 들판): 따뜻한 돌 기단 + 참나무 아치 기둥 + 덩굴 잎 + 황금 등불 + 연초록 깃발
        p.ellipse(42, 77, 32, 9.5, P.stoneSh);
        p.ellipse(42, 76, 28, 7.5, P.dirt);
        // 좌우 돌 기단 & 나무 기둥
        for (const gx of [15, 57]) {
          p.rect(gx - 2, 66, 16, 11, P.stoneSh); p.hline(gx - 1, 66, 14, P.stoneHi);
          p.rect(gx + 1, 24, 10, 44, P.woodSh);
          p.vline(gx + 2, 24, 43, P.wood); p.vline(gx + 3, 24, 43, P.woodHi);
          p.vline(gx + 9, 25, 42, P.woodDk);
          p.rect(gx, 42, 12, 3, P.steelSh); p.hline(gx + 1, 42, 10, P.steelLt);
        }
        // 상단 나무 아치 들보 & 박공 지붕
        p.rect(12, 20, 60, 8, P.wood);
        p.hline(12, 20, 60, P.woodHi); p.hline(12, 27, 60, P.woodDk);
        p.poly([[8, 22], [42, 8], [76, 22], [71, 24], [13, 24]], P.leafSh);
        p.poly([[11, 21], [42, 10], [73, 21], [67, 21], [42, 13], [17, 21]], P.leaf);
        p.line(10, 21, 42, 9, P.woodHi); p.line(74, 21, 42, 9, P.wood);
        // 중앙 둥근 바람·나뭇잎 문장
        p.ellipse(42, 23, 7, 5.5, P.woodDk);
        p.ellipse(42, 23, 5, 4, P.leafLt);
        p.px(41, 22, P.windHi); p.px(43, 23, P.white);
        // 덩굴 잎 & 매달린 황금 등불 2개
        for (const [lx, ly] of [[19, 31], [21, 36], [18, 48], [62, 32], [65, 38], [63, 50]]) {
          p.rect(lx, ly, 4, 3, P.leaf); p.px(lx + 1, ly, P.leafHi);
        }
        for (const lx of [28, 56]) {
          p.vline(lx, 28, 6, P.steelDk);
          p.rect(lx - 2, 34, 5, 6, P.gold);
          p.rect(lx - 1, 35, 3, 4, P.goldHi);
          p.px(lx, 36, P.white);
        }
        // 꼭대기 연초록-하늘빛 바람 깃발
        p.vline(42, 2, 8, P.woodHi);
        p.poly([[43, 3], [56, 5], [53, 8], [43, 8]], P.leafLt);
        p.hline(43, 4, 9, P.leafHi);
      } else {
        // 동쪽 관문 (잿빛 고원 →): 각진 현무암 석조 아치 + 철제 리벳 + 붉은 고원 천 띠 + 양옆 석조 화로
        p.ellipse(42, 77, 32, 9.5, P.ashCrack);
        p.ellipse(42, 76, 28, 7.5, P.ashDirtSh);
        // 좌우 각진 현무암 기둥
        for (const gx of [15, 57]) {
          p.rect(gx - 2, 65, 16, 12, P.slateDk); p.hline(gx - 1, 65, 14, P.slateHi);
          p.rect(gx, 22, 12, 45, P.slateSh);
          p.vline(gx + 1, 22, 44, P.slate); p.vline(gx + 2, 22, 44, P.slateHi);
          p.vline(gx + 10, 23, 43, P.slateDk);
          for (let y = 30; y <= 58; y += 9) p.hline(gx + 1, y, 10, P.ashCrack);
          // 철제 띠 & 붉은 천 매듭
          p.rect(gx - 1, 38, 14, 3, P.steelDk); p.hline(gx, 38, 12, P.steelLt);
          p.rect(gx, 41, 12, 3, P.red); p.hline(gx + 1, 41, 9, P.redLt);
        }
        // 각진 석조 상인방 & 뾰족한 고원 성가퀴
        p.rect(11, 17, 62, 10, P.slate);
        p.hline(11, 17, 62, P.slateHi); p.hline(11, 26, 62, P.slateDk);
        for (const mx of [13, 25, 37, 49, 61]) {
          p.rect(mx, 11, 9, 7, P.slateSh); p.hline(mx, 11, 9, P.slateHi);
        }
        // 중앙 은빛 광석·바람 문장
        p.poly([[42, 14], [49, 21], [42, 28], [35, 21]], P.steelDk);
        p.poly([[42, 16], [47, 21], [42, 26], [37, 21]], P.oreLt);
        p.px(42, 19, P.white);
        // 양옆 석조 화로 (주황 불꽃)
        for (const bx of [12, 72]) {
          p.rect(bx - 3, 62, 7, 14, P.slateSh); p.hline(bx - 4, 60, 9, P.slateHi);
          p.rect(bx - 2, 56, 5, 4, P.redLt); p.rect(bx - 1, 54, 3, 4, P.oraHi); p.px(bx, 55, P.white);
        }
      }
    }, (fx) => {
      if (!isEast) {
        fx.px(28, 36, P.white); fx.px(56, 36, P.white);
        fx.px(42, 22, P.windSpec);
      } else {
        fx.px(12, 55, P.goldHi); fx.px(72, 55, P.goldHi);
        fx.px(42, 19, P.oreSpec);
      }
    }, [42, 77, 32, 9.5]);
  }

  // v0.19 두 마을 안 '바람 고개 관문 아치' 장식 도트 (72×76, anchor [36, 62])
  function makeTownPassGate(isRegion2 = false, isOpen = false) {
    return makeSprite(72, 76, (p) => {
      const sHi = isRegion2 ? P.slateHi : P.stoneHi;
      const sMd = isRegion2 ? P.slate : P.wood;
      const sSh = isRegion2 ? P.slateSh : P.woodSh;
      const sDk = isRegion2 ? P.slateDk : P.woodDk;

      // 바닥 석재 받침
      p.ellipse(36, 62, 25, 7.8, isRegion2 ? P.ashCrack : P.stoneSh);
      p.ellipse(36, 61, 21, 6.2, isOpen ? (isRegion2 ? P.t2Md : P.stone) : (isRegion2 ? P.slateDk : P.stoneSh));

      // 아치 안쪽 공간 (열림=바람빛 하늘민트 소용돌이 / 닫힘=어두운 봉인 + X자 빗장)
      p.ellipse(36, 39, 13, 18, isOpen ? P.windSh : P.ink);
      p.rect(23, 39, 26, 22, isOpen ? P.windSh : P.ink);
      if (isOpen) {
        p.ellipse(36, 40, 10, 14, P.wind);
        p.rect(26, 40, 20, 20, P.wind);
        p.ellipse(36, 42, 7, 10, P.windLt);
        // 소용돌이 바람결
        p.line(29, 36, 41, 33, P.windHi);
        p.line(28, 44, 43, 40, P.windSpec);
        p.line(30, 52, 42, 48, P.windHi);
      } else {
        // 닫힌 문: 나무/철제 X자 봉인 빗장
        p.line(24, 34, 48, 56, isRegion2 ? P.steelSh : P.wood);
        p.line(24, 35, 48, 57, isRegion2 ? P.steelDk : P.woodDk);
        p.line(48, 34, 24, 56, isRegion2 ? P.steelSh : P.wood);
        p.line(48, 35, 24, 57, isRegion2 ? P.steelDk : P.woodDk);
        p.rect(33, 42, 6, 7, P.steelSh); p.hline(34, 43, 4, P.steelHi); // 자물쇠
      }

      // 좌우 기둥
      for (const gx of [15, 49]) {
        p.rect(gx - 1, 54, 10, 8, isRegion2 ? P.slateDk : P.stoneSh);
        p.hline(gx, 54, 8, sHi);
        p.rect(gx, 24, 8, 31, sSh);
        p.vline(gx + 1, 24, 30, sMd);
        p.vline(gx + 2, 24, 30, isRegion2 ? P.slateHi : P.woodHi);
        p.vline(gx + 7, 25, 29, sDk);
      }
      // 아치 상단 들보 & 지붕
      p.rect(12, 19, 48, 7, sMd);
      p.hline(12, 19, 48, isRegion2 ? P.slateHi : P.woodHi);
      p.hline(12, 25, 48, sDk);
      if (isRegion2) {
        p.poly([[10, 20], [36, 10], [62, 20], [58, 22], [14, 22]], P.slateDk);
        p.poly([[14, 19], [36, 12], [58, 19]], P.slateSh);
      } else {
        p.poly([[10, 20], [36, 9], [62, 20], [58, 22], [14, 22]], P.woodSh);
        p.poly([[14, 19], [36, 11], [58, 19]], P.leaf);
        p.line(12, 19, 36, 10, P.woodHi); p.line(60, 19, 36, 10, P.wood);
      }
      // 상단 바람 문장 & 깃발 (열림 시 선명하게 빛남!)
      p.ellipse(36, 22, 5.5, 4.5, P.ink);
      p.ellipse(36, 22, 4, 3, isOpen ? P.windLt : P.stoneSh);
      if (isOpen) {
        p.px(36, 21, P.windSpec);
        p.vline(36, 3, 8, P.goldHi);
        p.poly([[37, 4], [48, 6], [46, 9], [37, 9]], P.windLt);
        p.hline(37, 5, 8, P.windHi);
      }
    }, (fx) => {
      if (isOpen) {
        fx.px(36, 21, P.windSpec);
        fx.px(31, 42, P.windSpec);
        fx.px(41, 46, P.windHi);
      }
    }, [36, 62, 25, 7.8]);
  }

  // v0.19 바람 고개 중앙 바람 깃발 이정표 (44×68, anchor [22, 58])
  function makePassBanner() {
    return makeSprite(44, 68, (p) => {
      p.ellipse(22, 58, 11, 3.8, P.stoneSh);
      p.rect(16, 53, 12, 5, P.stone); p.hline(17, 53, 10, P.stoneHi);
      // 깃대
      p.rect(19, 10, 4, 45, P.woodSh); p.vline(20, 10, 44, P.woodHi);
      p.rect(18, 7, 6, 4, P.goldLt); p.hline(19, 7, 4, P.goldHi);
      // 양방향 미니 표지판 (서=초록 / 동=회색)
      p.poly([[19, 28], [8, 28], [5, 31], [8, 34], [19, 34]], P.woodLt);
      p.hline(8, 29, 10, P.leafHi);
      p.poly([[23, 35], [34, 35], [37, 38], [34, 41], [23, 41]], P.slateSh);
      p.hline(24, 36, 10, P.slateHi);
      // 바람에 길게 나부끼는 하늘민트-황금 바람 깃발!
      p.poly([[23, 11], [39, 13], [36, 17], [40, 21], [23, 22]], P.wind);
      p.poly([[23, 12], [37, 14], [34, 17], [23, 18]], P.windLt);
      p.hline(24, 13, 11, P.windHi);
      p.hline(24, 19, 12, P.goldHi);
    }, (fx) => {
      fx.px(20, 8, P.white);
      fx.px(28, 13, P.windSpec);
    }, [22, 58, 11, 3.8]);
  }

  // v0.19 공터 입구 붉은 천 말뚝 (30×52, anchor [15, 44])
  function makePassStake() {
    return makeSprite(30, 52, (p) => {
      p.ellipse(15, 44, 8, 3.2, P.midDirtDk);
      p.rect(12, 13, 6, 31, P.woodSh);
      p.vline(13, 13, 30, P.wood); p.vline(14, 13, 30, P.woodHi);
      p.poly([[12, 13], [15, 8], [18, 13]], P.woodLt);
      p.rect(11, 18, 8, 3, P.steelSh);
      // 바람에 펄럭이는 붉은 전투 천 띠
      p.poly([[17, 17], [27, 19], [25, 24], [28, 28], [17, 26]], P.red);
      p.hline(18, 18, 7, P.redLt);
      p.hline(18, 22, 6, P.goldHi);
      // 바닥 작은 돌 2개
      p.rect(9, 42, 4, 3, P.stone); p.px(10, 42, P.stoneHi);
      p.rect(17, 43, 4, 2, P.stoneSh);
    }, (fx) => {
      fx.px(21, 19, P.redHi);
    }, [15, 44, 8.5, 3.4]);
  }

  // v0.19 공터 'R: 전투' 교차 검 안내 팻말 (40×48, anchor [20, 42])
  function makePassBattleSign() {
    return makeSprite(40, 48, (p) => {
      p.ellipse(20, 42, 11, 3.6, P.midDirtDk);
      p.rect(18, 24, 4, 18, P.woodSh); p.vline(19, 24, 17, P.woodHi);
      // 나무 팻말 판
      p.rect(7, 10, 26, 17, P.woodDk);
      p.rect(8, 11, 24, 15, P.wood);
      p.hline(8, 11, 24, P.woodHi); p.hline(8, 25, 24, P.woodSh);
      // 테두리 리벳
      for (const [rx, ry] of [[9, 12], [30, 12], [9, 24], [30, 24]]) p.px(rx, ry, P.goldHi);
      // 팻말 위 교차 검 문양 (X자 은검!)
      p.line(13, 14, 27, 23, P.steelHi); p.line(13, 15, 26, 23, P.steelSh);
      p.line(27, 14, 13, 23, P.steelHi); p.line(26, 15, 13, 23, P.steelSh);
      p.px(20, 18, P.white);
      p.px(14, 22, P.goldLt); p.px(26, 22, P.goldLt);
    }, (fx) => {
      fx.px(20, 18, P.white);
      fx.px(15, 15, P.goldHi);
    }, [20, 42, 11, 3.6]);
  }

  // v0.20 어려움 보스 첫 승 기념 깃발 (44×64, anchor [16, 56], 4프레임 바람 펄럭임)
  // regionId 1: 험지의 늪 깃발 (진초록·늪빛 천 + 슬라임 왕관 + 붉은 테두리)
  // regionId 2: 험지의 잿빛 깃발 (잿빛·주황 천 + 쌍엄니 문양 + 붉은 테두리)
  function makeHardTrophyFlag(regionId = 1, frame = 0) {
    const isR2 = regionId === 2;
    const f = frame % 4;
    return makeSprite(44, 64, (p) => {
      // 1) 팔각 석조 기념 기단 + 붉은 어려움 띠 + 황금 리벳
      const stDk = isR2 ? P.slateDk : P.stoneDk;
      const stSh = isR2 ? P.slateSh : P.stoneSh;
      const stMd = isR2 ? P.slate : P.stone;
      const stHi = isR2 ? P.slateHi : P.stoneHi;
      p.ellipse(16, 56, 11.2, 3.8, stDk);
      p.rect(7, 51, 18, 5, stSh);
      p.rect(8, 49, 16, 4, stMd);
      p.hline(9, 49, 14, stHi);
      p.rect(10, 47, 12, 3, stSh);
      p.hline(11, 47, 10, stHi);
      // 기단 전면 붉은 휘장 장식 + 황금 리벳
      p.hline(9, 52, 14, P.redSh);
      p.hline(10, 51, 12, P.redLt);
      p.px(10, 51, P.goldHi); p.px(21, 51, P.goldHi);
      p.rect(15, 51, 2, 3, P.goldLt); p.px(15, 51, P.goldHi);

      // 2) 철제 의장 깃대 + 황금 가락지 + 붉은 루비 창촉
      p.rect(14, 10, 4, 38, P.steelDk);
      p.vline(15, 10, 38, P.steel);
      p.vline(16, 10, 38, P.steelHi);
      // 황금 띠 3곳
      for (const ry of [13, 33, 45]) {
        p.rect(13, ry, 6, 2, P.gold);
        p.hline(14, ry, 4, P.goldHi);
      }
      // 상단 가로장 + 바람에 흔들리는 작은 붉은 술
      p.rect(14, 11, 11, 2, P.gold);
      p.hline(15, 11, 9, P.goldHi);
      const tSw = f === 1 ? -1 : f === 3 ? 1 : 0;
      p.rect(12 + tSw, 13, 2, 5, P.red);
      p.px(12 + tSw, 13, P.redLt);
      p.px(12 + tSw, 18, P.goldHi);
      // 창촉(스피어헤드) + 붉은 보석
      p.poly([[16, 3], [19, 8], [16, 11], [13, 8]], P.goldLt);
      p.vline(16, 4, 6, P.goldHi);
      p.rect(15, 7, 2, 2, P.redLt);

      // 3) 바람에 천천히 펄럭이는 기념 깃발 천 (x = 18..40, 높이 19px, 제비꼬리 끝)
      const clothW = 22 + (f === 1 ? 1 : f === 3 ? -1 : 0);
      const clothH = 19;
      const baseTop = 13;
      const wyOf = (dx) => {
        const u = dx / clothW;
        return Math.round(Math.sin(u * Math.PI * 1.45 - f * Math.PI * 0.5) * (0.45 + u * 1.65));
      };
      const foldOf = (dx) => Math.sin((dx / clothW) * Math.PI * 2.1 - f * Math.PI * 0.5);

      for (let dx = 0; dx <= clothW; dx++) {
        const x = 18 + dx;
        const wy = wyOf(dx);
        const fold = foldOf(dx);
        // 끝자락 제비꼬리(swallowtail) 파임
        const notchDepth = dx >= clothW - 3 ? (dx - (clothW - 3)) * 1.5 : 0;
        const midY = (clothH - 1) / 2;
        for (let dy = 0; dy < clothH; dy++) {
          if (notchDepth > 0 && Math.abs(dy - midY) < notchDepth) continue;
          const y = baseTop + dy + wy;
          const isTopBot = dy <= 1 || dy >= clothH - 2;
          const isLeft = dx === 0;
          const isTrail = dx >= clothW - 1 || (notchDepth > 0 && Math.abs(dy - midY) < notchDepth + 1.6);
          const isBorder = isTopBot || isLeft || isTrail;
          let col;
          if (isBorder) {
            // 어려움 붉은 테두리 (명암 + 골드 코너 리벳)
            if (dy === 0 || (isTrail && fold > 0.25)) col = fold > 0.15 ? P.redHi : P.redLt;
            else if (dy === clothH - 1) col = P.redDk;
            else col = fold < -0.25 ? P.redSh : P.red;
          } else if (!isR2) {
            // 험지의 늪 깃발: 진초록·늪빛 천
            const band = dy / clothH;
            if (fold > 0.35) col = band < 0.35 ? P.swampHi : P.swampLt;
            else if (fold < -0.35) col = band > 0.65 ? P.swampDk : P.swampSh;
            else col = band < 0.4 ? P.swampLt : band > 0.72 ? P.swampSh : P.swamp;
          } else {
            // 험지의 잿빛 깃발: 잿빛(상단) + 불꽃 주황(하단/대각) 천
            const flameSplit = 0.52 - (dx / clothW) * 0.12 + fold * 0.06;
            const band = dy / clothH;
            if (band < flameSplit) {
              col = fold > 0.3 ? P.ashHi : fold < -0.3 ? P.rockDk : (band < 0.32 ? P.ashA : P.rockMid);
            } else if (band < flameSplit + 0.12) {
              col = fold > 0.2 ? P.oraHi : P.oraLt;
            } else {
              col = fold > 0.3 ? P.oraLt : fold < -0.3 ? P.emberDim : (band > 0.78 ? P.oraSh : P.ora);
            }
          }
          p.px(x, y, col);
        }
      }

      // 황금 테두리 코너 장식
      const wy0 = wyOf(1), wyE = wyOf(clothW - 2);
      p.px(19, baseTop + 1 + wy0, P.goldHi);
      p.px(19, baseTop + clothH - 2 + wy0, P.goldHi);
      p.px(18 + clothW - 2, baseTop + 1 + wyE, P.goldLt);
      p.px(18 + clothW - 2, baseTop + clothH - 2 + wyE, P.goldLt);

      // 4) 중앙 문양 (깃발 파동 wyOf(dx)에 맞춰 자연스럽게 일렁임!)
      const emPx = (dx, dy, col) => p.px(18 + dx, baseTop + dy + wyOf(dx), col);
      if (!isR2) {
        // 슬라임 왕관 문양: 아래 탱글한 슬라임 실루엣 + 위 3봉 황금 왕관!
        // 슬라임 실루엣 (dx: 5..14, dy: 9..14)
        for (let dx = 6; dx <= 13; dx++) emPx(dx, 14, P.swampDk);
        for (let dx = 5; dx <= 14; dx++) emPx(dx, 13, P.slimeSh);
        for (let dx = 5; dx <= 14; dx++) emPx(dx, 12, P.slime);
        for (let dx = 6; dx <= 13; dx++) emPx(dx, 11, P.slimeLt);
        for (let dx = 7; dx <= 12; dx++) emPx(dx, 10, P.slimeHi);
        emPx(7, 11, P.slimeSpec); emPx(8, 10, P.slimeSpec);
        // 슬라임 눈
        emPx(8, 12, P.ink); emPx(11, 12, P.ink);
        // 황금 3봉 왕관 (dx: 6..13, dy: 4..9)
        for (let dx = 6; dx <= 13; dx++) emPx(dx, 9, P.goldSh);
        for (let dx = 6; dx <= 13; dx++) emPx(dx, 8, P.gold);
        for (let dx = 6; dx <= 13; dx++) emPx(dx, 7, P.goldLt);
        // 3개의 뾰족한 왕관 봉우리
        emPx(6, 6, P.goldLt); emPx(6, 5, P.goldHi);
        emPx(9, 6, P.goldLt); emPx(10, 6, P.goldLt);
        emPx(9, 5, P.goldHi); emPx(10, 5, P.goldHi);
        emPx(9, 4, P.white);
        emPx(13, 6, P.goldLt); emPx(13, 5, P.goldHi);
        // 왕관 중앙 루비 보석
        emPx(9, 8, P.redLt); emPx(10, 8, P.redHi);
      } else {
        // 쌍엄니 문양: 좌·우로 힘차게 휘어 솟은 은회색 쌍엄니 + 중앙 붉은 불꽃 보석!
        // 좌측 엄니 (dx: 4..8, dy: 4..14)
        const leftTusk = [
          [4, 5, P.white], [4, 6, P.tuskSpec], [5, 6, P.tuskHi],
          [4, 7, P.tuskSpec], [5, 7, P.tuskHi], [5, 8, P.tuskSpec], [6, 8, P.tuskMid],
          [5, 9, P.tuskHi], [6, 9, P.tuskHi], [6, 10, P.tuskHi], [7, 10, P.tuskMid],
          [6, 11, P.tuskMid], [7, 11, P.tuskHi], [8, 11, P.tuskSh],
          [7, 12, P.tuskMid], [8, 12, P.tuskHi], [8, 13, P.tuskSh],
        ];
        // 우측 엄니 (dx: 11..15, dy: 4..14)
        const rightTusk = [
          [15, 5, P.white], [15, 6, P.tuskSpec], [14, 6, P.tuskHi],
          [15, 7, P.tuskSpec], [14, 7, P.tuskHi], [14, 8, P.tuskSpec], [13, 8, P.tuskMid],
          [14, 9, P.tuskHi], [13, 9, P.tuskHi], [13, 10, P.tuskHi], [12, 10, P.tuskMid],
          [13, 11, P.tuskMid], [12, 11, P.tuskHi], [11, 11, P.tuskSh],
          [12, 12, P.tuskMid], [11, 12, P.tuskHi], [11, 13, P.tuskSh],
        ];
        for (const [dx, dy, c] of leftTusk) emPx(dx, dy, c);
        for (const [dx, dy, c] of rightTusk) emPx(dx, dy, c);
        // 중앙 붉은 적안·불꽃 마름모 문장 (dx: 8..11, dy: 6..11)
        emPx(9, 6, P.goldHi); emPx(10, 6, P.goldHi);
        emPx(8, 7, P.redLt); emPx(9, 7, P.oraHi); emPx(10, 7, P.goldHi); emPx(11, 7, P.redLt);
        emPx(8, 8, P.red);   emPx(9, 8, P.redLt); emPx(10, 8, P.oraHi);  emPx(11, 8, P.red);
        emPx(9, 9, P.redSh); emPx(10, 9, P.redLt);
        emPx(9, 7, P.white);
      }
    }, (fx) => {
      // 창촉 반짝임 & 붉은 보석 광채
      fx.px(16, 4, P.white);
      fx.px(15, 7, P.redHi);
      fx.px(16, 7, P.white);
    }, [16, 56, 11.5, 4.0]);
  }

  // =========================================================================
  // 10.5 v0.14 마을 건물 4채 × 0·1·2단계 도트 스프라이트 (초기화 1회 캐시)
  // =========================================================================
  function drawStonePad(p, cx, cy, rx, ry, rich = false) {
    p.ellipse(cx, cy + 1, rx + 2, ry + 1.5, P.stoneDk);
    p.ellipse(cx, cy, rx, ry, rich ? P.stone : P.stoneSh);
    p.ellipse(cx - 1, cy - 1, rx - 3, ry - 1.5, rich ? P.stoneHi : P.stone);
    for (let i = -2; i <= 2; i++) {
      p.hline(cx + i * 7 - 2, cy + (i % 2 ? 2 : -1), 5, rich ? P.stoneSh : P.stoneDk);
    }
  }

  // ① 연금술 작업대 (bench) — 72×72, anchor [36, 58]
  // 0: 나무 탁자 / 1: 끓는 가마솥 / 2: 증류관·선반 + 붉은 거품
  function makeBench(lv, frame = 0) {
    return makeSprite(72, 72, (p) => {
      if (lv === 0) {
        // 0단계(빈 터): 소박한 나무 탁자 + 막자사발 + 빈 병 + 낡은 의자
        p.ellipse(36, 56, 22, 7, P.dirtSh);
        p.ellipse(35, 55, 18, 5, P.dirt);
        // 작은 나무 의자
        p.rect(17, 50, 9, 3, P.woodLt); p.hline(17, 50, 9, P.woodHi);
        p.rect(18, 53, 2, 5, P.woodSh); p.rect(23, 53, 2, 5, P.woodDk);
        // 소박한 나무 작업 탁자
        p.rect(26, 39, 28, 6, P.woodLt);
        p.hline(26, 39, 28, P.woodHi);
        p.hline(26, 44, 28, P.woodDk);
        p.rect(28, 45, 3, 13, P.wood); p.vline(30, 45, 13, P.woodDk);
        p.rect(49, 45, 3, 13, P.woodSh); p.vline(51, 45, 13, P.woodDk);
        p.rect(31, 51, 18, 2, P.woodSh);
        // 탁자 위: 돌 막자사발 + 빈 유리병 + 양피지
        p.ellipse(33, 38, 4, 2.2, P.stone); p.hline(30, 36, 6, P.stoneHi);
        p.line(33, 36, 36, 32, P.woodHi);
        p.rect(40, 34, 4, 5, P.steelLt); p.px(41, 35, P.white); p.rect(41, 32, 2, 2, P.wood);
        p.rect(46, 37, 6, 3, P.boneHi); p.hline(47, 38, 4, P.woodSh);
        return;
      }

      if (lv === 1) {
        // 1단계(소박): 돌 화덕 + 끓는 붉은 가마솥 + 우측 물약 선반 (v0.21a 둥근 받침 제거 → 마을 바닥에 자연 착지)
        // 우측 나무 작업 선반
        p.rect(42, 35, 20, 4, P.woodLt); p.hline(42, 35, 20, P.woodHi); p.hline(42, 38, 20, P.woodDk);
        p.rect(44, 39, 3, 17, P.wood); p.rect(57, 39, 3, 17, P.woodDk);
        p.rect(46, 47, 12, 2, P.woodSh);
        // 선반 위 물약 3병
        p.rect(45, 28, 4, 7, P.red); p.vline(46, 29, 4, P.redLt); p.px(46, 29, P.white); p.rect(46, 26, 2, 2, P.woodHi);
        p.rect(51, 29, 4, 6, P.ora); p.vline(52, 30, 3, P.oraHi); p.px(52, 30, P.white); p.rect(52, 27, 2, 2, P.woodHi);
        p.rect(56, 31, 3, 4, P.slimeLt); p.px(56, 31, P.slimeHi);
        // 돌 화덕 + 장작불
        p.ellipse(26, 54, 15, 6, P.stoneSh); p.ellipse(26, 53, 12, 4.5, P.stoneDk);
        for (const [sx, sy] of [[13,53],[19,56],[26,57],[33,56],[38,53]]) {
          p.rect(sx - 2, sy - 1, 5, 3, P.stone); p.hline(sx - 1, sy - 1, 3, P.stoneHi);
        }
        p.ellipse(26, 53, 7, 2.5, P.red);
        p.ellipse(26 + (frame ? 1 : -1), 52, 5, 2, P.oraLt);
        p.hline(23, 52, 6, P.goldHi);
        // 무쇠 가마솥
        p.rect(18, 48, 3, 5, P.steelDk); p.rect(31, 48, 3, 5, P.steelDk);
        p.ellipse(26, 42, 13, 9.5, P.steelDk);
        p.ellipse(24, 40, 9.5, 7, P.steelSh);
        p.ellipse(21, 38, 5, 3.6, P.steel);
        p.vline(18, 37, 5, P.steelLt);
        p.rect(12, 37, 3, 5, P.steelSh); p.rect(37, 37, 3, 5, P.steelDk);
        // 끓는 붉은 물약
        p.ellipse(26, 33, 12.6, 4.6, P.steel);
        p.ellipse(26, 32, 12.0, 4.0, P.steelLt);
        p.ellipse(26, 33, 10.0, 3.2, P.red);
        p.ellipse(25, 33, 7.6, 2.3, P.redLt);
        if (frame === 0) {
          p.ellipse(22, 32, 2.2, 1.5, P.redHi); p.px(21, 31, P.white);
          p.ellipse(29, 33, 1.6, 1.2, P.redHi); p.px(29, 32, P.white);
        } else {
          p.ellipse(27, 32, 2.3, 1.6, P.redHi); p.px(26, 31, P.white);
          p.ellipse(20, 33, 1.6, 1.2, P.redHi); p.px(20, 32, P.white);
        }
        p.line(30, 32, 36, 24, P.wood); p.line(29, 32, 35, 24, P.woodHi);
        return;
      }

      // 2단계(번듯): 황금 테두리 대형 가마솥 + 유리 증류관 코일 + 2단 물약 선반! (v0.21a 둥근 받침 제거)
      // 좌측 유리 증류관(알렘빅) 스탠드 + 붉은 액체가 흐르는 유리 코일!
      p.rect(7, 25, 3, 30, P.woodSh); p.vline(7, 25, 30, P.woodLt);
      p.rect(10, 26, 10, 2, P.gold); p.hline(10, 26, 10, P.goldHi);
      p.rect(6, 52, 12, 4, P.stone); p.hline(6, 52, 12, P.stoneHi);
      // 증류 플라스크 (아래쪽) + 상단 유리 돔 + 구불구불 유리관
      p.ellipse(13, 46, 5, 5, P.red); p.ellipse(12, 45, 3.5, 3.5, P.redLt); p.vline(10, 44, 3, P.white);
      p.rect(11, 38, 4, 4, P.steelLt); p.px(12, 39, P.white);
      p.ellipse(15, 32, 4.5, 4.2, P.steelLt); p.ellipse(14, 31, 2.6, 2.4, P.soulHi); p.px(13, 30, P.white);
      // 가마솥으로 이어지는 유리 증류관 아치
      p.line(18, 30, 23, 25, P.steelHi); p.line(23, 25, 29, 27, P.steelHi);
      p.line(18, 31, 23, 26, P.redHi); p.line(23, 26, 29, 28, P.redLt);
      p.px(23, 25 + frame, P.white);

      // 우측 2단 대형 물약 선반 (빨강·주황·파랑 물약 가득 진열!)
      p.rect(47, 17, 20, 39, P.woodDk);
      p.rect(48, 18, 18, 37, P.woodSh);
      p.rect(46, 15, 22, 4, P.woodLt); p.hline(46, 15, 22, P.woodHi); // 지붕 상판
      p.rect(48, 29, 18, 3, P.woodLt); p.hline(48, 29, 18, P.woodHi); // 1단 선반
      p.rect(48, 42, 18, 3, P.woodLt); p.hline(48, 42, 18, P.woodHi); // 2단 선반
      // 상단 진열 병 3개
      p.rect(50, 22, 4, 7, P.redLt); p.px(51, 23, P.white); p.rect(51, 20, 2, 2, P.goldHi);
      p.rect(55, 23, 4, 6, P.oraLt); p.px(56, 24, P.white); p.rect(56, 21, 2, 2, P.goldLt);
      p.rect(60, 22, 4, 7, P.bluLt); p.px(61, 23, P.white); p.rect(61, 20, 2, 2, P.goldHi);
      // 하단 진열 병 3개 + 마법서
      p.rect(50, 35, 4, 7, P.red); p.px(51, 36, P.redHi); p.rect(51, 33, 2, 2, P.woodHi);
      p.rect(55, 36, 4, 6, P.slimeLt); p.px(56, 37, P.white);
      p.rect(60, 35, 4, 7, P.mageLt); p.px(61, 36, P.mageHi);

      // 중앙 대형 석조 화덕 + 황금 테두리 대가마솥!
      p.ellipse(33, 55, 16, 6, P.stoneSh); p.ellipse(33, 54, 13, 4.5, P.stoneDk);
      for (const [sx, sy] of [[19,54],[25,57],[33,58],[41,57],[46,54]]) {
        p.rect(sx - 2, sy - 1, 5, 3, P.stone); p.hline(sx - 1, sy - 1, 3, P.stoneHi);
      }
      p.ellipse(33, 54, 9, 3, P.red);
      p.ellipse(33 + (frame ? 1 : -1), 53, 7, 2.4, P.oraLt);
      p.hline(29, 53, 8, P.goldHi);
      // 대형 가마솥 본체 + 황금 리벳 띠
      p.ellipse(33, 43, 14.5, 10.5, P.steelDk);
      p.ellipse(31, 41, 10.5, 7.6, P.steelSh);
      p.ellipse(28, 39, 5.5, 4.0, P.steel);
      p.vline(24, 38, 6, P.steelLt);
      p.hline(20, 42, 26, P.goldSh);
      for (let x = 21; x <= 44; x += 4) p.px(x, 42, P.goldHi);
      // 황금 테두리 입구 + 넘실대는 진홍 영약!
      p.ellipse(33, 33, 14.2, 5.0, P.gold);
      p.ellipse(33, 32, 13.6, 4.3, P.goldHi);
      p.ellipse(33, 33, 11.4, 3.5, P.red);
      p.ellipse(32, 33, 8.8, 2.5, P.redLt);
      p.ellipse(31, 32.5, 5.0, 1.5, P.redHi);
      if (frame === 0) {
        p.ellipse(28, 32, 2.5, 1.8, P.redHi); p.px(27, 31, P.white);
        p.ellipse(37, 33, 2.0, 1.4, P.redHi); p.px(37, 32, P.white);
      } else {
        p.ellipse(35, 32, 2.6, 1.9, P.redHi); p.px(34, 31, P.white);
        p.ellipse(26, 33, 2.0, 1.4, P.redHi); p.px(26, 32, P.white);
      }
    }, (fx) => {
      if (lv === 1) {
        const dy = frame ? -2 : 0;
        fx.ellipse(23, 25 + dy, 1.7, 1.7, P.redHi); fx.px(22, 24 + dy, P.white);
        fx.rect(29, 22 - dy, 2, 2, P.redLt); fx.px(25, 19 + dy, P.goldHi);
      } else if (lv === 2) {
        const dy = frame ? -3 : 0;
        fx.ellipse(29, 24 + dy, 2.2, 2.2, P.redHi); fx.px(28, 23 + dy, P.white);
        fx.ellipse(37, 20 - dy, 1.8, 1.8, P.redLt); fx.px(36, 19 - dy, P.white);
        fx.ellipse(33, 14 + dy, 1.5, 1.5, P.redHi); fx.px(33, 13 + dy, P.goldHi);
        fx.px(24, 17 - dy, P.goldHi); fx.px(40, 15 + dy, P.white);
        // 선반 물약 반짝임
        fx.px(51, 22, frame ? P.white : P.goldHi);
        fx.px(61, 22, frame ? P.goldHi : P.white);
      }
    }, [36, 58, lv === 0 ? 22 : lv === 1 ? 26 : 31, lv === 2 ? 9.5 : 7.5]);
  }

  // ② 물약 상점 (shop) — 76×72, anchor [38, 58]
  // 0: 말뚝 / 1: 줄무늬 노점 / 2: 지붕 가게 + 물약 간판·진열
  function makeShop(lv, frame = 0) {
    return makeSprite(76, 72, (p) => {
      if (lv === 0) {
        // 0단계(빈 터): 말뚝 4개 + 밧줄 + 말아둔 천막·나무 상자
        p.ellipse(38, 56, 24, 7.5, P.dirtSh);
        p.ellipse(37, 55, 20, 5.5, P.dirt);
        // 말뚝 4개
        const posts = [[19, 44], [53, 44], [24, 51], [48, 51]];
        for (const [px, py] of posts) {
          p.rect(px, py, 3, 11, P.wood); p.vline(px, py, 11, P.woodHi); p.vline(px + 2, py, 11, P.woodDk);
          p.hline(px, py, 3, P.woodHi);
        }
        // 말뚝 사이 밧줄
        p.line(21, 47, 53, 47, P.boneSh);
        p.line(21, 48, 25, 54, P.boneSh);
        p.line(54, 48, 49, 54, P.boneSh);
        // 말아둔 빨간 천막 + 상자
        p.rect(28, 46, 11, 8, P.woodLt); p.hline(28, 46, 11, P.woodHi); p.hline(28, 50, 11, P.woodDk);
        p.line(29, 47, 38, 53, P.woodSh);
        p.ellipse(44, 52, 6, 2.8, P.red); p.hline(39, 51, 10, P.redLt);
        p.vline(42, 50, 4, P.boneHi); p.vline(46, 50, 4, P.boneHi);
        return;
      }

      if (lv === 1) {
        // 1단계(소박): 빨간·크림 줄무늬 노점 + 물약 진열 카운터 (v0.21a 둥근 받침 제거)
        // 뒷기둥 & 앞기둥 4개
        p.rect(17, 25, 3, 31, P.woodSh); p.vline(17, 25, 31, P.wood);
        p.rect(56, 25, 3, 31, P.woodDk); p.vline(56, 25, 31, P.woodSh);
        // 판매대 본체 (나무 카운터)
        p.rect(18, 42, 40, 15, P.wood);
        p.rect(17, 39, 42, 4, P.woodLt); p.hline(17, 39, 42, P.woodHi); p.hline(17, 42, 42, P.woodDk);
        for (let x = 24; x <= 52; x += 7) p.vline(x, 43, 14, P.woodSh);
        p.hline(18, 55, 40, P.woodDk);
        // 카운터 위 진열 물약 (빨강×2, 주황, 파랑) + 동전 주머니
        p.rect(22, 32, 4, 7, P.redLt); p.px(23, 33, P.white); p.rect(23, 30, 2, 2, P.woodHi);
        p.rect(28, 32, 4, 7, P.red); p.px(29, 33, P.redHi); p.rect(29, 30, 2, 2, P.woodHi);
        p.rect(35, 33, 4, 6, P.oraLt); p.px(36, 34, P.white); p.rect(36, 31, 2, 2, P.woodHi);
        p.rect(41, 33, 4, 6, P.bluLt); p.px(42, 34, P.white); p.rect(42, 31, 2, 2, P.woodHi);
        p.ellipse(50, 37, 3.5, 2.5, P.gold); p.px(49, 36, P.goldHi);
        // 빨간·크림 줄무늬 노점 천막 (빗면 지붕 + 물결 앞자락)
        for (let i = 0; i < 6; i++) {
          const sx = 14 + i * 8;
          const isRed = i % 2 === 0;
          p.rect(sx, 18, 8, 9, isRed ? P.red : P.bone);
          p.hline(sx, 18, 8, isRed ? P.redLt : P.boneHi);
          p.rect(sx, 27, 8, 4, isRed ? P.redSh : P.boneSh);
          // 물결 끝자락
          p.rect(sx + 1, 31, 6, 2, isRed ? P.red : P.bone);
        }
        p.hline(14, 17, 48, P.woodHi); // 지붕 들보
        // 옆 나무 상자
        p.rect(58, 48, 8, 8, P.woodLt); p.hline(58, 48, 8, P.woodHi); p.hline(58, 52, 8, P.woodDk);
        return;
      }

      // 2단계(번듯): 지붕 가게 + 따뜻한 창문 + 물약 모양 매달린 간판 + 풍성한 진열대! (v0.21a 둥근 받침 제거)
      // 1) 석조 하단벽 + 크림 회반죽 상단벽 + 목조 기둥
      p.rect(14, 29, 44, 28, P.bone);
      p.rect(14, 46, 44, 11, P.stone);
      for (let x = 16; x <= 52; x += 8) { p.rect(x, 47, 7, 4, P.stoneHi); p.rect(x + 2, 52, 6, 4, P.stoneSh); }
      // 목조 골조 기둥
      p.rect(13, 28, 4, 29, P.woodSh); p.vline(13, 28, 29, P.woodLt);
      p.rect(55, 28, 4, 29, P.woodDk); p.vline(55, 28, 29, P.wood);
      p.rect(34, 28, 3, 29, P.woodSh);
      // 2) 따뜻한 빛이 새어 나오는 왼쪽 창문 + 오른쪽 아치 진열창
      p.rect(19, 34, 11, 10, P.woodDk);
      p.rect(20, 35, 9, 8, frame ? P.goldHi : P.oraHi);
      p.rect(20, 35, 4, 3, P.white);
      p.vline(24, 35, 8, P.woodDk); p.hline(20, 39, 9, P.woodDk);
      // 3) 전면 줄무늬 차양 + 반짝이는 물약 진열대!
      for (let i = 0; i < 4; i++) {
        const ax = 36 + i * 5;
        p.rect(ax, 34, 5, 5, i % 2 === 0 ? P.redLt : P.boneHi);
        p.rect(ax, 39, 5, 2, i % 2 === 0 ? P.redSh : P.boneSh);
      }
      // 진열 선반 + 다채로운 물약 병 5개
      p.rect(35, 47, 22, 3, P.woodLt); p.hline(35, 47, 22, P.woodHi);
      p.rect(36, 41, 3, 6, P.redLt); p.px(37, 42, P.white);
      p.rect(40, 41, 3, 6, P.red);   p.px(41, 42, P.redHi);
      p.rect(44, 42, 3, 5, P.oraLt); p.px(45, 43, P.white);
      p.rect(48, 42, 3, 5, P.bluLt); p.px(49, 43, P.white);
      p.rect(52, 41, 3, 6, P.redLt); p.px(53, 42, P.goldHi);
      // 왼쪽 앞 진열 통 (빨간 물약 묶음)
      p.rect(18, 48, 12, 9, P.wood); p.hline(18, 48, 12, P.woodHi);
      p.rect(20, 44, 3, 4, P.redLt); p.rect(24, 44, 3, 4, P.oraLt);

      // 4) 웅장한 박공 기와 지붕 (진홍·갈색 포인트)
      p.poly([[9, 31], [36, 10], [63, 31], [59, 32], [13, 32]], P.redSh);
      p.poly([[11, 30], [36, 11], [61, 30], [57, 30], [36, 15], [15, 30]], P.red);
      for (let row = 0; row < 4; row++) {
        const ry = 17 + row * 3;
        const hw = 7 + row * 6;
        p.hline(36 - hw, ry, hw * 2, row % 2 ? P.redLt : P.redSh);
      }
      // 지붕 박공 테두리 + 황금 꼭대기 장식
      p.line(10, 30, 36, 10, P.woodHi); p.line(11, 31, 36, 11, P.wood);
      p.line(62, 30, 36, 10, P.wood);   p.line(61, 31, 36, 11, P.woodDk);
      p.rect(34, 7, 4, 5, P.goldLt); p.px(35, 7, P.goldHi);

      // 5) 우측 철제 브래킷에 매달린 "빨간 물약 모양 간판"!
      p.hline(58, 29, 11, P.steelDk); p.hline(58, 28, 10, P.steel);
      p.px(64, 30, P.steelLt);
      const sw = frame ? 1 : 0;
      p.rect(60 + sw, 31, 9, 11, P.woodLt);
      p.hline(60 + sw, 31, 9, P.goldHi); p.hline(60 + sw, 41, 9, P.woodDk);
      // 간판 안 미니 빨간 물약 도트!
      p.rect(64 + sw, 32, 2, 2, P.woodDk);
      p.rect(62 + sw, 34, 5, 5, P.redLt);
      p.px(63 + sw, 35, P.white);
      p.hline(62 + sw, 38, 5, P.redSh);
    }, (fx) => {
      if (lv === 1) {
        fx.px(23, 31, frame ? P.white : P.goldHi);
        fx.px(36, 32, frame ? P.goldHi : P.white);
      } else if (lv === 2) {
        // 진열대·간판 반짝임 + 따뜻한 창문 광채
        fx.px(63 + (frame ? 1 : 0), 34, P.white);
        fx.px(37, 40, frame ? P.white : P.goldHi);
        fx.px(49, 41, frame ? P.goldHi : P.white);
        fx.px(24, 37, P.white);
      }
    }, [38, 58, lv === 0 ? 24 : lv === 1 ? 28 : 33, lv === 2 ? 9.5 : 7.5]);
  }

  // ③ 대장간 (smithy) — 76×72, anchor [38, 58]
  // 0: 모루 터 / 1: 화덕+모루 / 2: 굴뚝 연기·불티·대검 거치대
  function makeSmithy(lv, frame = 0) {
    return makeSprite(76, 72, (p) => {
      if (lv === 0) {
        // 0단계(빈 터): 숯 자국 + 통나무 모루 터 + 작은 모루 + 망치·철괴
        p.ellipse(38, 56, 23, 7.5, P.dirtSh);
        p.ellipse(30, 55, 10, 3.8, P.stoneDk); // 숯 자국
        p.px(27, 54, P.ink); p.px(32, 55, P.ink);
        // 나무 밑동 + 작은 무쇠 모루
        p.rect(35, 45, 11, 10, P.wood); p.vline(35, 45, 10, P.woodHi); p.vline(45, 45, 10, P.woodDk);
        p.hline(35, 45, 11, P.woodLt);
        p.rect(35, 41, 11, 4, P.steelSh); p.hline(34, 41, 13, P.steelLt);
        p.rect(46, 41, 3, 2, P.steel); // 모루 뿔
        // 바닥에 놓인 망치 & 철괴
        p.line(22, 53, 29, 49, P.wood); p.rect(28, 47, 4, 3, P.steel); p.px(28, 47, P.steelHi);
        p.rect(49, 51, 6, 3, P.steelLt); p.hline(49, 53, 6, P.steelSh);
        return;
      }

      if (lv === 1) {
        // 1단계(소박): 돌 화덕(불타는 숯) + 풀무 + 큰 모루 + 담금질 물통 (v0.21a 둥근 받침 제거)
        // 좌측 돌 화덕
        p.rect(14, 35, 22, 20, P.stone);
        p.hline(14, 35, 22, P.stoneHi); p.vline(14, 35, 20, P.stoneHi); p.vline(35, 35, 20, P.stoneDk);
        for (let y = 39; y <= 51; y += 4) p.hline(15, y, 20, P.stoneSh);
        // 화덕 위 이글거리는 숯불!
        p.ellipse(25, 34, 9, 3.5, P.ink);
        p.ellipse(25, 34, 7, 2.5, P.red);
        p.ellipse(25 + (frame ? 1 : -1), 33, 5, 2.0, P.oraLt);
        p.hline(22, 33, 6, P.goldHi);
        // 중앙 묵직한 모루 + 쇠테 두른 참나무 밑동
        p.rect(40, 44, 12, 12, P.wood); p.hline(40, 48, 12, P.steelDk); p.hline(40, 52, 12, P.steelDk);
        p.rect(39, 39, 14, 5, P.steelSh); p.hline(38, 39, 16, P.steelHi);
        p.poly([[52, 39], [57, 40], [52, 43]], P.steelLt); // 모루 뿔
        p.rect(42, 43, 8, 2, P.steelDk);
        // 우측 물 담금질 통
        p.rect(56, 44, 9, 11, P.woodSh); p.vline(56, 44, 11, P.woodLt);
        p.hline(56, 47, 9, P.steel); p.hline(56, 52, 9, P.steel);
        p.ellipse(60, 44, 4, 1.8, P.water); p.hline(58, 44, 4, P.waterHi);
        return;
      }

      // 2단계(번듯): 지붕 공방 + 높은 돌 굴뚝 + 활활 화덕 + 달궈진 모루 + 대검 거치대! (v0.21a 둥근 받침 제거)
      // 1) 높은 돌 굴뚝 (좌측 뒤에서 우뚝 솟음!)
      p.rect(12, 8, 13, 47, P.stone);
      p.vline(12, 8, 47, P.stoneHi); p.vline(24, 8, 47, P.stoneDk);
      for (let y = 12; y <= 50; y += 5) p.hline(13, y, 11, P.stoneSh);
      p.rect(10, 6, 17, 4, P.stoneHi); p.hline(10, 9, 17, P.stoneDk); // 굴뚝 갓
      // 2) 화덕 아치(타오르는 용광로!)
      p.rect(13, 38, 16, 17, P.stoneSh);
      p.ellipse(21, 47, 6, 6, P.redDk);
      p.ellipse(21, 48, 5, 4.5, P.redLt);
      p.ellipse(21 + (frame ? 1 : -1), 48, 3.5, 3, P.oraLt);
      p.rect(19, 47, 4, 3, P.goldHi);
      // 3) 목조 지붕 공방 프레임 & 기와 지붕
      p.rect(28, 26, 3, 29, P.woodSh);
      p.rect(56, 26, 3, 29, P.woodDk);
      p.poly([[21, 28], [43, 15], [65, 28], [62, 30], [24, 30]], P.steelDk);
      p.poly([[23, 27], [43, 16], [63, 27], [59, 27], [43, 19], [27, 27]], P.steelSh);
      for (let r = 0; r < 3; r++) p.hline(31 - r * 4, 21 + r * 2, 24 + r * 8, r % 2 ? P.steel : P.steelDk);
      p.line(22, 28, 43, 15, P.woodHi); p.line(64, 28, 43, 15, P.wood);
      // 4) 중앙 모루 + 달궈진 붉은-황금 대검 날!
      p.rect(32, 46, 11, 10, P.wood); p.hline(32, 50, 11, P.steelDk);
      p.rect(31, 41, 13, 5, P.steelSh); p.hline(30, 41, 15, P.steelHi);
      p.poly([[44, 41], [48, 42], [44, 44]], P.steelLt);
      // 모루 위 달궈진 검날
      p.hline(32, 40, 11, frame ? P.goldHi : P.oraLt);
      p.hline(34, 40, 5, P.white);
      // 5) 우측 대검 거치대 (빛나는 양손 대검 2자루 + 붉은-황금 방패!)
      p.rect(50, 35, 16, 21, P.woodDk);
      p.rect(51, 36, 14, 19, P.woodSh);
      p.hline(50, 35, 16, P.woodHi); p.hline(50, 45, 16, P.woodLt);
      // 대검 1 (세워진 거대 강철 대검)
      p.rect(53, 24, 3, 22, P.steelLt); p.vline(53, 24, 21, P.white); p.vline(55, 24, 22, P.steelSh);
      p.hline(51, 46, 7, P.goldHi); p.vline(54, 47, 4, P.wood); p.px(54, 51, P.goldLt);
      // 대검 2 (약간 붉은 빛 감도는 강화 대검)
      p.rect(59, 26, 3, 20, P.steelHi); p.vline(59, 26, 19, P.white); p.vline(61, 26, 20, P.steel);
      p.hline(57, 46, 7, P.goldHi); p.vline(60, 47, 4, P.red); p.px(60, 51, P.goldHi);
      // 거치대 옆 방패
      p.ellipse(65, 48, 4.5, 5.5, P.red); p.ellipse(65, 48, 3, 4, P.redLt);
      p.px(65, 48, P.goldHi); p.hline(64, 48, 3, P.goldLt);
    }, (fx) => {
      if (lv === 1) {
        fx.px(23, 30 - frame, P.goldHi); fx.px(28, 29 + frame, P.oraLt);
      } else if (lv === 2) {
        // 굴뚝 연기 + 모루 불티 + 대검 반짝임
        const dy = frame ? -2 : 0;
        fx.ellipse(18, 4 + dy, 3.2, 2.0, P.stoneHi);
        fx.ellipse(22, 2 - dy, 2.2, 1.5, P.stone);
        fx.px(35, 37 - frame, P.goldHi); fx.px(40, 36 + frame, P.oraHi);
        fx.px(38, 39, P.white);
        fx.px(54, 28, frame ? P.white : P.goldHi);
        fx.px(60, 30, frame ? P.goldHi : P.white);
      }
    }, [38, 58, lv === 0 ? 23 : lv === 1 ? 28 : 33, lv === 2 ? 9.5 : 7.5]);
  }

  // ④ 망루 (tower) — 72×88, anchor [36, 74]
  // 0: 말뚝 / 1: 나무 망루 / 2: 횃불 초소 (습격 때 봉화!)
  function makeTower(lv, frame = 0) {
    return makeSprite(72, 88, (p) => {
      if (lv === 0) {
        // 0단계(빈 터): 기초 통나무 말뚝 4개 + 쌓아둔 통나무·표지 말뚝
        p.ellipse(36, 72, 22, 7, P.dirtSh);
        p.ellipse(36, 71, 18, 5, P.dirt);
        for (const [px, py] of [[21, 56], [48, 56], [26, 63], [43, 63]]) {
          p.rect(px, py, 4, 14, P.wood); p.vline(px, py, 14, P.woodHi); p.vline(px + 3, py, 14, P.woodDk);
        }
        // 옆에 쌓인 통나무 3개
        p.rect(29, 66, 14, 4, P.woodLt); p.hline(29, 66, 14, P.woodHi);
        p.rect(31, 63, 12, 3, P.wood); p.hline(31, 63, 12, P.woodHi);
        return;
      }

      if (lv === 1) {
        // 1단계(소박): 사다리 + X 버팀목 나무 망루 + 펄럭이는 작은 붉은 깃발 (v0.21a 둥근 받침 제거)
        // 4개 통나무 기둥 + X 버팀목
        p.rect(22, 36, 4, 37, P.wood); p.vline(22, 36, 37, P.woodHi); p.vline(25, 36, 37, P.woodDk);
        p.rect(46, 36, 4, 37, P.woodSh); p.vline(49, 36, 37, P.woodDk);
        p.line(25, 42, 46, 65, P.woodSh); p.line(25, 43, 46, 66, P.woodDk);
        p.line(46, 42, 25, 65, P.wood);   p.line(46, 43, 25, 66, P.woodDk);
        // 사다리 (정면 중앙)
        p.vline(32, 39, 34, P.woodLt); p.vline(39, 39, 34, P.woodSh);
        for (let y = 42; y <= 70; y += 5) p.hline(32, y, 8, P.woodHi);
        // 상단 전망대 바닥 + 난간
        p.rect(17, 34, 38, 5, P.woodLt); p.hline(17, 34, 38, P.woodHi); p.hline(17, 38, 38, P.woodDk);
        p.rect(18, 25, 36, 9, P.wood);
        for (let x = 22; x <= 50; x += 6) p.vline(x, 25, 9, P.woodDk);
        p.hline(17, 24, 38, P.woodHi); p.hline(17, 25, 38, P.woodLt);
        // 걸린 작은 방패
        p.ellipse(36, 30, 4, 4.5, P.steel); p.px(35, 29, P.steelHi); p.px(36, 30, P.redLt);
        // 깃대 + 펄럭이는 붉은 삼각 깃발
        p.vline(49, 10, 15, P.woodHi); p.vline(50, 10, 15, P.woodDk);
        const fShift = frame ? 1 : 0;
        p.poly([[50, 11], [63, 13 + fShift], [50, 18]], P.red);
        p.line(51, 12, 60, 13 + fShift, P.redLt);
        return;
      }

      // 2단계(번듯): 석조 기단 + 횃불 초소 + 망루 지붕 + 쌍횃불 + 상단 봉화대 + 붉은 깃발! (v0.21a 둥근 받침 제거)
      // 1) 석조 하단 요새 기단 + 아치 입구
      p.rect(20, 50, 32, 23, P.stone);
      p.vline(20, 50, 23, P.stoneHi); p.vline(51, 50, 23, P.stoneDk);
      for (let y = 54; y <= 69; y += 5) p.hline(21, y, 30, P.stoneSh);
      p.rect(31, 59, 10, 14, P.woodDk); p.hline(32, 59, 8, P.stoneDk);
      p.vline(35, 60, 13, P.woodSh); p.px(38, 66, P.goldLt); // 문고리
      // 2) 중층 목조 지지대 + 석조 코너 기둥
      p.rect(21, 35, 5, 16, P.wood); p.vline(21, 35, 16, P.woodHi);
      p.rect(46, 35, 5, 16, P.woodSh); p.vline(50, 35, 16, P.woodDk);
      p.rect(26, 36, 20, 14, P.stoneSh);
      p.rect(34, 40, 4, 7, P.ink); // 화살 구멍(총안)
      // 3) 넓은 전망 발코니 + 붉은-황금 문장 방패
      p.rect(14, 32, 44, 5, P.woodLt); p.hline(14, 32, 44, P.woodHi); p.hline(14, 36, 44, P.woodDk);
      p.rect(16, 23, 40, 9, P.wood);
      for (let x = 20; x <= 52; x += 6) p.vline(x, 23, 9, P.woodDk);
      p.hline(15, 22, 42, P.goldLt);
      // 중앙 황금 테두리 붉은 방패
      p.rect(32, 24, 8, 9, P.red); p.hline(32, 24, 8, P.goldHi); p.hline(32, 32, 8, P.gold);
      p.px(36, 28, P.goldHi);
      // 4) 좌우 쌍횃불(초소의 핵심 포인트!)
      for (const tx of [14, 56]) {
        p.rect(tx, 19, 2, 10, P.steelDk); p.hline(tx - 1, 18, 4, P.steel);
        p.ellipse(tx + 1, 16, 2.5, 3, P.redLt);
        p.ellipse(tx + 1 + (frame ? 1 : -1), 15, 1.8, 2.2, P.oraLt);
        p.px(tx + 1, 14 - frame, P.goldHi);
      }
      // 5) 망루 뾰족 지붕 + 꼭대기 철제 봉화대(Brazier)!
      p.poly([[16, 22], [36, 9], [56, 22], [53, 23], [19, 23]], P.redSh);
      p.poly([[18, 21], [36, 10], [54, 21], [50, 21], [36, 13], [22, 21]], P.red);
      p.line(17, 22, 36, 9, P.woodHi); p.line(55, 22, 36, 9, P.wood);
      // 꼭대기 철제 봉화대 그릇
      p.rect(31, 6, 10, 4, P.steelDk); p.hline(30, 6, 12, P.steelHi);
      p.ellipse(36, 5, 4, 2, P.oraLt); p.hline(34, 4, 4, P.goldHi);
      // 우측 펄럭이는 붉은-황금 군기
      p.vline(53, 7, 15, P.woodHi);
      const fl = frame ? 1 : 0;
      p.poly([[54, 8], [67, 10 + fl], [65, 14 + fl], [54, 15]], P.redLt);
      p.hline(55, 11 + fl, 8, P.goldHi);
    }, (fx) => {
      if (lv === 2) {
        // 쌍횃불 + 봉화 불티
        fx.px(15, 12 - frame, P.goldHi);
        fx.px(57, 12 + frame, P.goldHi);
        fx.px(36, 2 - frame, P.oraHi);
      }
    }, [36, 74, lv === 0 ? 22 : lv === 1 ? 24 : 28, lv === 2 ? 9 : 7.5]);
  }

  // =========================================================================
  // 10.6 v0.21a 마을 맵 전용 오브젝트 · 성문 · NPC 5명 · 아이콘 · 고원 테마 치환
  // =========================================================================
  // 지역 2(잿빛 고원) 건물 색감 치환(크림 벽→회석, 붉은 기와→슬레이트·진홍, 밝은 목재→어두운 고원목)
  function remapBuildingForR2(src) {
    const c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0);
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 200) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      // 먹선(#1a1423)·순백·황금·물약/불꽃 빨강·주황은 보존, 벽·나무·초록·밝은 베이지만 고원 석조풍으로 차분하게 치환
      if (r < 42 && g < 38 && b < 50) continue;
      if (r > 240 && g > 235 && b > 220) continue;
      // 따뜻한 크림 벽(bone) → 차분한 회색 석재
      if (r > 190 && g > 175 && b > 145 && Math.abs(r - g) < 35) {
        d[i] = Math.round(r * 0.66); d[i + 1] = Math.round(g * 0.68); d[i + 2] = Math.round(b * 0.78);
      } else if (r > 130 && g > 80 && b < 115 && (r - b) > 40 && (r - g) < 70) {
        // 밝은 갈색 나무/흙 → 어두운 회갈색 고원목
        d[i] = Math.round(r * 0.72); d[i + 1] = Math.round(g * 0.70); d[i + 2] = Math.round(Math.min(255, b * 0.88 + 14));
      } else if (g > r + 15 && g > b + 10) {
        // 초록 이끼/잎 → 마른 고원 올리브-재
        d[i] = Math.round(g * 0.74); d[i + 1] = Math.round(g * 0.70); d[i + 2] = Math.round(g * 0.64);
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  // ① 중앙 붉은 약수 분수대 (84×84, anchor [42, 66]) — 마을 발전도 0/1/2 연동 + 2프레임 물줄기!
  function makeTownFountain(lv = 1, frame = 0, isR2 = false) {
    return makeSprite(84, 84, (p) => {
      const sHi = isR2 ? P.slateHi : P.plazaHi;
      const sMd = isR2 ? P.slate : P.stone;
      const sSh = isR2 ? P.slateSh : P.stoneSh;
      const sDk = isR2 ? P.slateDk : P.stoneDk;
      const wHi = isR2 ? P.oraHi : P.soulHi;
      const wLt = isR2 ? P.redLt : P.waterHi;
      const wMd = isR2 ? P.emberGlow : P.water;
      const wSh = isR2 ? P.redSh : P.waterSh;

      if (lv === 0) {
        // 0단계(초반): 소박한 돌우물 약수터
        p.ellipse(42, 62, 24, 10, sDk);
        p.ellipse(42, 59, 22, 9, sSh);
        p.ellipse(42, 55, 20, 8, sMd);
        p.ellipse(42, 54, 18, 6.8, sHi);
        p.ellipse(42, 55, 14, 5.2, wSh);
        p.ellipse(41, 55, 11, 3.8, wMd);
        p.hline(36 + frame, 54, 7, wLt);
        // 작은 나무 우물 기둥 + 가로대 + 물통
        p.rect(25, 36, 4, 21, isR2 ? P.slateSh : P.wood); p.vline(25, 36, 21, isR2 ? P.slateHi : P.woodHi);
        p.rect(55, 36, 4, 21, isR2 ? P.slateDk : P.woodSh);
        p.rect(22, 34, 40, 4, isR2 ? P.slate : P.woodLt); p.hline(22, 34, 40, isR2 ? P.slateHi : P.woodHi);
        p.vline(42, 38, 12, P.boneSh);
        p.rect(39, 48, 6, 5, P.woodSh); p.hline(39, 48, 6, P.steelLt);
        return;
      }

      // 1·2단계: 2단 팔각 석조 분수대 + 꼭대기 '붉은 물약 병' 조각상!
      // 하단 큰 수조
      p.ellipse(42, 64, 34, 13, sDk);
      p.ellipse(42, 61, 33, 12, sSh);
      p.ellipse(42, 56, 32, 11.5, sMd);
      p.ellipse(42, 54, 31, 10.5, sHi);
      if (lv === 2) {
        // 완성형 황금 테두리
        p.ellipse(42, 54, 30, 9.8, P.gold);
        p.ellipse(42, 54, 28.5, 9.0, P.goldHi);
      }
      // 수조 안 약수 물결
      p.ellipse(42, 55, 26, 8.2, wSh);
      p.ellipse(42, 55, 22, 6.8, wMd);
      p.ellipse(40, 54, 15, 4.4, wLt);
      // 수조 벽 석재 이음선
      for (const bx of [18, 28, 42, 56, 66]) p.vline(bx, 60, 6, sDk);

      // 중앙 석조 기둥 + 2단 작은 수조
      p.rect(36, 36, 12, 19, sSh);
      p.rect(37, 36, 8, 19, sMd);
      p.vline(37, 36, 19, sHi);
      p.ellipse(42, 37, 17, 6.4, sDk);
      p.ellipse(42, 35, 16, 5.8, sMd);
      p.ellipse(42, 34, 15, 5.0, lv === 2 ? P.goldLt : sHi);
      p.ellipse(42, 34, 12, 3.8, wMd);
      p.hline(36 + frame, 34, 8, wHi);

      // 꼭대기 시그니처 '붉은 물약 병' 조각상!
      p.rect(38, 25, 8, 9, sMd); p.vline(38, 25, 9, sHi); // 받침대
      p.ellipse(42, 20, 7.5, 7.5, P.redSh);
      p.ellipse(41, 19, 6.2, 6.2, P.red);
      p.ellipse(40, 18, 4.2, 4.2, P.redLt);
      p.ellipse(39, 17, 2.0, 2.0, P.redHi);
      p.px(38, 16, P.white);
      // 물약 병 목 & 황금 마개
      p.rect(39, 10, 6, 4, lv === 2 ? P.goldLt : sHi);
      p.hline(38, 10, 8, lv === 2 ? P.goldHi : P.white);
      p.rect(40, 7, 4, 3, lv === 2 ? P.goldHi : P.woodLt);
      if (lv === 2) {
        // 완성형 황금 띠 장식
        p.hline(36, 20, 12, P.gold); p.hline(37, 19, 10, P.goldHi);
      }

      // 2프레임 솟아올라 떨어지는 약수 물줄기 (좌우 4가닥)
      const sh = frame ? 1 : 0;
      p.line(36, 24, 30, 32 + sh, wLt); p.line(48, 24, 54, 32 + sh, wLt);
      p.line(31, 36, 24, 53 - sh, wLt); p.line(53, 36, 60, 53 - sh, wLt);
      p.line(37, 37, 34, 55 + sh, wHi); p.line(47, 37, 50, 55 + sh, wHi);
      // 물보라 파문 링
      p.hline(21 - sh, 54, 6 + sh * 2, wHi);
      p.hline(57 - sh, 54, 6 + sh * 2, wHi);
      p.hline(32, 56 + sh, 5, P.white);
      p.hline(47, 56 + sh, 5, P.white);
    }, (fx) => {
      if (lv >= 1) {
        const dy = frame ? -2 : 0;
        fx.px(42, 5 + dy, P.white);
        fx.px(34, 28 - dy, isR2 ? P.oraHi : P.soulHi);
        fx.px(50, 29 + dy, isR2 ? P.redHi : P.white);
        if (lv === 2) {
          fx.px(24, 52 + dy, P.redHi);
          fx.px(60, 52 - dy, P.goldHi);
        }
      }
    }, [42, 66, lv === 0 ? 25 : 35, lv === 0 ? 10 : 13.5]);
  }

  // ② 의뢰 게시판 (48×58, anchor [24, 52]) — 나무 지붕 + 펄럭이는 의뢰서 3장!
  function makeQuestBoard(frame = 0, isR2 = false) {
    return makeSprite(48, 58, (p) => {
      const wHi = isR2 ? P.slateHi : P.woodHi;
      const wLt = isR2 ? P.slate : P.woodLt;
      const wMd = isR2 ? P.slateSh : P.wood;
      const wSh = isR2 ? P.slateDk : P.woodSh;
      const wDk = isR2 ? P.ink : P.woodDk;
      // 좌우 지지 기둥
      p.rect(10, 22, 4, 30, wMd); p.vline(10, 22, 30, wHi); p.vline(13, 22, 30, wDk);
      p.rect(34, 22, 4, 30, wSh); p.vline(34, 22, 30, wMd); p.vline(37, 22, 30, wDk);
      p.rect(9, 48, 6, 4, isR2 ? P.slate : P.stone); p.rect(33, 48, 6, 4, isR2 ? P.slateSh : P.stoneSh);
      // 게시판 뒷판 (따뜻한 짙은 나무판)
      p.rect(11, 20, 26, 20, wSh);
      p.rect(13, 22, 22, 16, P.woodDk);
      p.hline(11, 20, 26, wLt); p.hline(11, 39, 26, wDk);
      // 의뢰서 종이 3장 (하단 끝자락 2프레임 펄럭임!)
      const fl = frame ? 1 : 0;
      p.rect(14, 24, 6, 8, P.boneHi); p.hline(15, 26, 4, P.woodSh); p.hline(15, 28, 3, P.woodSh);
      p.px(17, 24, P.redLt); p.px(19 + fl, 31, P.bone);
      p.rect(21, 23, 7, 10, P.paper || P.boneHi); p.hline(22, 25, 5, P.ink); p.hline(22, 27, 4, P.woodSh); p.hline(22, 29, 5, P.red);
      p.px(24, 23, P.redLt); p.px(26, 32 + fl, P.boneSh);
      p.rect(29, 25, 5, 7, P.bone); p.hline(30, 27, 3, P.woodSh); p.px(31, 25, P.goldLt); p.px(33 - fl, 31, P.boneHi);
      // 작은 뾰족 기와 지붕
      p.poly([[6, 21], [24, 11], [42, 21], [39, 23], [9, 23]], isR2 ? P.slateDk : P.redSh);
      p.poly([[8, 20], [24, 12], [40, 20], [36, 20], [24, 14], [12, 20]], isR2 ? P.slateSh : P.red);
      p.line(7, 21, 24, 11, wHi); p.line(41, 21, 24, 11, wMd);
      p.rect(22, 9, 4, 3, P.goldLt); p.px(23, 9, P.goldHi);
    }, null, [24, 52, 16, 5.5]);
  }

  // ③ 성문 안 물약 노점 (84×74, anchor [42, 60]) — 3초 보급 존의 얼굴!
  function makePotionStall(frame = 0, isR2 = false) {
    return makeSprite(84, 74, (p) => {
      const wHi = isR2 ? P.slateHi : P.woodHi;
      const wLt = isR2 ? P.slate : P.woodLt;
      const wMd = isR2 ? P.slateSh : P.wood;
      const wSh = isR2 ? P.slateDk : P.woodSh;
      // 4개 나무 기둥
      p.rect(14, 24, 4, 35, wMd); p.vline(14, 24, 35, wHi);
      p.rect(64, 24, 4, 35, wSh); p.vline(67, 24, 35, P.woodDk);
      // 판매대 카운터
      p.rect(15, 42, 52, 17, wMd);
      p.rect(13, 39, 56, 4, wLt); p.hline(13, 39, 56, wHi); p.hline(13, 42, 56, P.woodDk);
      for (let x = 21; x <= 61; x += 8) p.vline(x, 43, 16, wSh);
      p.hline(15, 57, 52, P.woodDk);
      // 전면 천 장식 (붉은 물약 상징 띠)
      p.rect(26, 45, 30, 8, P.redSh);
      p.rect(28, 46, 26, 6, P.red);
      p.ellipse(41, 49, 3, 2.5, P.redHi); p.px(40, 48, P.white);
      // 카운터 위 물약 병 줄줄이 진열 (빨강×3, 주황×2, 파랑×2!)
      const bottles = [
        [18, 32, P.redLt, P.white], [24, 32, P.red, P.redHi], [30, 32, P.redLt, P.white],
        [37, 33, P.oraLt, P.white], [43, 33, P.ora, P.oraHi],
        [50, 33, P.bluLt, P.white], [56, 33, P.blu, P.bluHi],
      ];
      for (const [bx, by, c1, c2] of bottles) {
        p.rect(bx, by, 4, 7, c1); p.px(bx + 1, by + 1, c2); p.rect(bx + 1, by - 2, 2, 2, P.woodHi);
      }
      // 옆쪽 보급 나무 상자 & 물약 바구니
      p.rect(68, 48, 10, 10, wLt); p.hline(68, 48, 10, wHi); p.line(69, 49, 77, 57, wSh);
      p.rect(70, 44, 3, 4, P.redLt); p.rect(74, 44, 3, 4, P.oraLt);
      // 빨간·크림 줄무늬 노점 천막 지붕 (경사 + 물결 앞자락)
      for (let i = 0; i < 8; i++) {
        const sx = 10 + i * 8;
        const red = i % 2 === 0;
        const cTop = red ? P.redLt : (isR2 ? P.slateHi : P.boneHi);
        const cMid = red ? P.red : (isR2 ? P.slate : P.bone);
        const cBot = red ? P.redSh : (isR2 ? P.slateSh : P.boneSh);
        p.rect(sx, 16, 8, 9, cMid);
        p.hline(sx, 16, 8, cTop);
        p.rect(sx, 25, 8, 4, cBot);
        p.rect(sx + 1, 29, 6, 2, cMid);
      }
      p.hline(10, 15, 64, wHi);
      // 매달린 미니 물약 등불 (2프레임 살짝 흔들림)
      const sw = frame ? 1 : 0;
      p.vline(19 + sw, 29, 4, P.steel);
      p.rect(17 + sw, 33, 5, 5, P.goldLt); p.rect(18 + sw, 34, 3, 3, P.goldHi); p.px(19 + sw, 35, P.white);
    }, (fx) => {
      fx.px(19, 31, frame ? P.white : P.goldHi);
      fx.px(38, 32, frame ? P.goldHi : P.white);
      fx.px(51, 32, P.white);
    }, [42, 60, 34, 10]);
  }

  // ④ 마부 짐수레 (84×74, anchor [42, 60]) — 천막 마차 + 바퀴 + 짐보따리 + 등불!
  function makeCoachCart(frame = 0, isR2 = false) {
    return makeSprite(84, 74, (p) => {
      const wHi = isR2 ? P.slateHi : P.woodHi;
      const wLt = isR2 ? P.slate : P.woodLt;
      const wMd = isR2 ? P.slateSh : P.wood;
      const wSh = isR2 ? P.slateDk : P.woodSh;
      const cvHi = isR2 ? P.slateHi : P.boneHi;
      const cvMd = isR2 ? P.slate : P.bone;
      const cvSh = isR2 ? P.slateSh : P.boneSh;
      // 둥근 천막 덮개
      p.ellipse(40, 30, 22, 15, cvSh);
      p.ellipse(39, 28, 20, 13, cvMd);
      p.ellipse(37, 25, 15, 8, cvHi);
      // 천막 뼈대 호
      for (const rx of [25, 39, 53]) p.line(rx, 17, rx + 2, 41, cvSh);
      // 천막 앞 어두운 입구 + 실린 상자·보따리
      p.ellipse(54, 35, 8, 9, P.woodDk);
      p.rect(49, 34, 8, 8, wLt); p.hline(49, 34, 8, wHi);
      p.ellipse(54, 31, 4, 3, P.red); p.px(53, 30, P.redLt);
      // 수레 차체 (나무 판자)
      p.rect(16, 40, 48, 13, wMd);
      p.hline(16, 40, 48, wHi); p.hline(16, 46, 48, wSh); p.hline(16, 52, 48, P.woodDk);
      for (let x = 22; x <= 58; x += 9) p.vline(x, 40, 13, wSh);
      // 앞쪽 끌채 막대 2개
      p.line(63, 47, 76, 54, wMd); p.line(63, 46, 76, 53, wHi);
      p.line(62, 51, 73, 58, wSh);
      // 큰 바퀴 2개 (앞·뒤 튼튼한 살대 바퀴)
      for (const [wx, wy] of [[26, 54], [52, 55]]) {
        p.ellipse(wx, wy, 9, 9, P.steelDk);
        p.ellipse(wx, wy, 7.5, 7.5, wSh);
        p.ellipse(wx, wy, 5.5, 5.5, P.woodDk);
        p.hline(wx - 6, wy, 13, wLt); p.vline(wx, wy - 6, 13, wLt);
        p.line(wx - 4, wy - 4, wx + 4, wy + 4, wMd);
        p.line(wx - 4, wy + 4, wx + 4, wy - 4, wMd);
        p.ellipse(wx, wy, 2.2, 2.2, P.steelHi);
      }
      // 뒤쪽 나무 통 + 매달린 여행 등불
      p.rect(8, 46, 9, 11, wMd); p.hline(8, 49, 9, P.steel); p.hline(8, 54, 9, P.steel);
      p.ellipse(12, 46, 4, 1.5, wHi);
      const sw = frame ? 1 : 0;
      p.line(60, 32, 66, 30, P.steel);
      p.rect(64 + sw, 31, 5, 6, P.gold); p.rect(65 + sw, 32, 3, 4, P.goldHi); p.px(66 + sw, 33, P.white);
    }, (fx) => {
      const sw = frame ? 1 : 0;
      fx.px(66 + sw, 33, P.white);
      fx.px(66 + sw, 30, P.goldHi);
    }, [42, 60, 35, 10]);
  }

  // ⑤ 마을 맵 남쪽 성문 아치 (156×106, anchor [78, 88]) — 아래 꼭짓점 출구!
  function makeTownSouthGate(isR2 = false) {
    return makeSprite(156, 106, (p) => {
      const sHi = isR2 ? P.twall2Hi : P.twallHi;
      const sMd = isR2 ? P.twall2 : P.twall;
      const sSh = isR2 ? P.twall2Sh : P.twallSh;
      const sDk = isR2 ? P.twall2Dk : P.twallDk;
      const wMd = isR2 ? P.steelSh : P.wood;
      const wDk = isR2 ? P.steelDk : P.woodDk;
      // 좌·우 성문 망루 기둥 (가운데 통로 x = 50..106 비움!)
      for (const [tx, isR] of [[18, false], [108, true]]) {
        p.rect(tx, 24, 30, 66, isR ? sSh : sMd);
        p.vline(tx, 24, 66, sHi); p.vline(tx + 29, 24, 66, sDk);
        for (let y = 30; y <= 84; y += 7) p.hline(tx + 1, y, 28, sDk);
        // 상단 흉벽 (성가퀴)
        p.rect(tx - 2, 16, 34, 9, sMd); p.hline(tx - 2, 16, 34, sHi);
        for (let bx = tx - 2; bx <= tx + 26; bx += 9) {
          p.rect(bx, 10, 6, 7, sHi); p.vline(bx + 5, 10, 7, sDk);
        }
        // 작은 붉은 군기
        const fx = tx + (isR ? 18 : 8);
        p.rect(fx, 44, 7, 16, P.redSh); p.rect(fx + 1, 44, 5, 14, P.red);
        p.hline(fx, 44, 7, P.goldHi); p.ellipse(fx + 3, 50, 2, 2, P.goldHi);
        // 활짝 열려 뒤로 젖혀진 성문 나무 문짝
        const dx = isR ? tx - 7 : tx + 29;
        p.rect(dx, 52, 8, 36, wMd); p.hline(dx, 58, 8, P.steelDk); p.hline(dx, 78, 8, P.steelDk);
        p.vline(dx + (isR ? 0 : 7), 52, 36, wDk);
      }
      // 상단 연결 아치 석조 다리 (x = 46..110, y = 22..44 — 아래쪽 44..90은 활짝 뚫림!)
      p.rect(46, 22, 64, 18, sMd);
      p.hline(46, 22, 64, sHi); p.hline(46, 29, 64, sSh);
      // 아치 곡선 하단 코너 보강
      p.poly([[48, 39], [60, 39], [48, 52]], sSh);
      p.poly([[108, 39], [96, 39], [108, 52]], sDk);
      p.hline(58, 39, 40, sDk);
      // 상단 흉벽
      for (let bx = 50; bx <= 100; bx += 11) {
        p.rect(bx, 16, 7, 6, sHi); p.vline(bx + 6, 16, 6, sDk);
      }
      // 아치 중앙 붉은 물약 문장 키스톤!
      p.rect(71, 24, 14, 15, sHi); p.rect(72, 25, 12, 13, P.redSh);
      p.ellipse(78, 32, 4, 4, P.redLt); p.px(77, 31, P.white);
      p.rect(77, 26, 2, 2, P.goldHi);
    }, null, null);
  }

  // ⑥ 필드 전초기지 북쪽 성문 아치 + 성벽 일부 (136×98, anchor [68, 80])
  function makeFieldOutpostGate(isR2 = false) {
    return makeSprite(136, 98, (p) => {
      const sHi = isR2 ? P.twall2Hi : P.twallHi;
      const sMd = isR2 ? P.twall2 : P.twall;
      const sSh = isR2 ? P.twall2Sh : P.twallSh;
      const sDk = isR2 ? P.twall2Dk : P.twallDk;
      // 양옆 짧은 성벽 날개 (진짜 성벽 안으로 들어가는 느낌!)
      p.poly([[4, 62], [30, 48], [30, 76], [4, 86]], sMd);
      p.line(4, 62, 30, 48, sHi);
      p.poly([[132, 62], [106, 48], [106, 76], [132, 86]], sSh);
      p.line(132, 62, 106, 48, sMd);
      for (let i = 0; i < 3; i++) {
        p.rect(8 + i * 7, 54 - i * 3, 5, 5, sHi);
        p.rect(123 - i * 7, 54 - i * 3, 5, 5, sMd);
      }
      // 중앙 성문 성루 본체
      p.rect(28, 22, 80, 62, sMd);
      p.vline(28, 22, 62, sHi); p.vline(107, 22, 62, sDk);
      for (let y = 28; y <= 78; y += 7) p.hline(29, y, 78, sSh);
      // 좌우 탑머리 흉벽
      p.rect(25, 15, 24, 10, sHi); p.rect(87, 15, 24, 10, sMd);
      for (const bx of [26, 35, 44, 88, 97, 106]) p.rect(bx, 10, 5, 6, sHi);
      p.rect(49, 18, 38, 6, sHi);
      // 중앙 개방 아치 통로 (따뜻한 마을 불빛이 새어 나오는 환영하는 아치!)
      p.ellipse(68, 52, 18, 16, sDk);
      p.rect(50, 52, 36, 32, sDk);
      p.ellipse(68, 53, 15, 14, P.woodDk);
      p.rect(53, 53, 30, 31, P.woodDk);
      p.ellipse(68, 57, 12, 11, isR2 ? P.emberDim : P.goldSh);
      p.rect(56, 57, 24, 27, isR2 ? P.emberDim : P.goldSh);
      p.ellipse(68, 64, 9, 8, isR2 ? P.ora : P.oraLt);
      p.rect(59, 64, 18, 20, isR2 ? P.ora : P.goldLt);
      p.rect(62, 69, 12, 15, P.goldHi);
      // 아치 안쪽 돌길 문턱 (각진 석조 계단으로 바닥에 자연 착지)
      p.rect(50, 81, 36, 4, sMd); p.hline(50, 81, 36, sHi); p.hline(50, 84, 36, sDk);
      p.rect(54, 78, 28, 3, isR2 ? P.slateHi : P.paveHi);
      // 아치 위 붉은 물약 문장 현수막
      p.rect(60, 22, 16, 16, P.redSh); p.rect(61, 22, 14, 14, P.red);
      p.hline(60, 22, 16, P.goldHi); p.hline(60, 37, 16, P.gold);
      p.ellipse(68, 30, 4, 4, P.redHi); p.px(67, 29, P.white);
      p.rect(67, 24, 2, 2, P.goldHi);
      // 좌우 작은 붉은 깃발 2개
      for (const fx of [36, 98]) {
        p.vline(fx, 2, 10, P.woodHi);
        p.poly([[fx + 1, 3], [fx + 10, 5], [fx + 1, 8]], P.redLt);
      }
    }, null, [68, 82, 46, 13]);
  }

  // ⑦ 필드 전초기지 작은 보급 수레 (64×52, anchor [32, 44]) — B키 빠른 상점!
  function makeSupplyCart(isR2 = false) {
    return makeSprite(64, 52, (p) => {
      const wHi = isR2 ? P.slateHi : P.woodHi;
      const wLt = isR2 ? P.slate : P.woodLt;
      const wMd = isR2 ? P.slateSh : P.wood;
      const wSh = isR2 ? P.slateDk : P.woodSh;
      // 미니 줄무늬 차양 지붕
      p.rect(14, 18, 3, 20, wSh); p.rect(45, 18, 3, 20, wSh);
      for (let i = 0; i < 6; i++) {
        const sx = 12 + i * 6;
        const red = i % 2 === 0;
        p.rect(sx, 11, 6, 7, red ? P.red : (isR2 ? P.slate : P.bone));
        p.hline(sx, 11, 6, red ? P.redLt : P.white);
        p.rect(sx + 1, 18, 4, 2, red ? P.redSh : P.boneSh);
      }
      // 물약 적재함 + 빨강·주황·파랑 물약 병
      p.rect(14, 29, 34, 12, wMd); p.hline(14, 29, 34, wHi); p.hline(14, 35, 34, wSh);
      p.rect(17, 23, 4, 6, P.redLt); p.px(18, 24, P.white);
      p.rect(22, 23, 4, 6, P.red); p.px(23, 24, P.redHi);
      p.rect(28, 24, 4, 5, P.oraLt); p.px(29, 25, P.white);
      p.rect(34, 24, 4, 5, P.bluLt); p.px(35, 25, P.white);
      p.rect(40, 23, 5, 6, wLt); p.hline(40, 23, 5, wHi);
      // 손잡이 & 바퀴
      p.line(48, 34, 56, 32, wLt); p.line(48, 37, 56, 36, wSh);
      p.ellipse(25, 42, 6, 6, P.steelDk); p.ellipse(25, 42, 4, 4, wMd); p.px(25, 42, P.steelHi);
      p.ellipse(41, 42, 6, 6, P.steelDk); p.ellipse(41, 42, 4, 4, wMd); p.px(41, 42, P.steelHi);
    }, null, [32, 44, 24, 7]);
  }

  // ⑧ 성벽 안쪽·마당 가장자리(막힘 칸 전용!) 장식 소품: 나무 / 가로등 / 화분
  function makeTownDeco(kind, isR2 = false) {
    if (kind === 'tree') {
      return makeSprite(44, 60, (p) => {
        // 튼튼한 줄기
        p.rect(19, 36, 6, 18, isR2 ? P.ashDirtSh : P.wood);
        p.vline(19, 36, 18, isR2 ? P.ashDirtHi : P.woodHi);
        p.vline(24, 36, 18, isR2 ? P.ashCrack : P.woodDk);
        p.rect(17, 51, 10, 3, isR2 ? P.ashDirtDk : P.woodSh);
        if (!isR2) {
          // 풍성한 3단 초록 잎관
          p.ellipse(22, 26, 15, 12, P.leafSh);
          p.ellipse(15, 29, 9, 8, P.leaf);
          p.ellipse(29, 29, 9, 8, P.leafSh);
          p.ellipse(22, 22, 13, 10, P.leaf);
          p.ellipse(19, 18, 9, 7, P.leafLt);
          p.ellipse(26, 20, 7, 5, P.leafLt);
          p.ellipse(18, 15, 5, 3, P.leafHi);
          p.px(28, 25, P.redHi); p.px(14, 24, P.goldHi);
        } else {
          // 고원 고목: 구부러진 가지 + 마른 호박/붉은 잎 무리
          p.line(21, 36, 12, 24, P.ashDirtSh); p.line(23, 36, 33, 25, P.ashDirtDk);
          p.ellipse(13, 22, 8, 6, P.drySh); p.ellipse(12, 20, 5, 4, P.dryMid); p.px(11, 18, P.dryHi);
          p.ellipse(31, 23, 8, 6, P.emberDim); p.ellipse(30, 21, 5, 4, P.emberGlow); p.px(29, 19, P.oraHi);
          p.ellipse(22, 17, 9, 7, P.drySh); p.ellipse(21, 15, 6, 4, P.dryHi);
        }
      }, null, [22, 54, 13, 5]);
    }
    if (kind === 'lamp') {
      return makeSprite(24, 46, (p) => {
        p.rect(9, 38, 6, 4, isR2 ? P.slateSh : P.stone);
        p.rect(11, 14, 2, 25, P.steelDk); p.vline(11, 14, 25, P.steel);
        p.hline(9, 13, 8, P.steel); p.vline(16, 13, 4, P.steelDk);
        // 등불 유리갓
        p.rect(13, 17, 6, 7, isR2 ? P.emberGlow : P.gold);
        p.rect(14, 18, 4, 5, isR2 ? P.oraLt : P.goldHi);
        p.px(15, 19, P.white);
        p.hline(12, 16, 8, P.steelDk); p.hline(13, 24, 6, P.steelDk);
      }, null, [12, 42, 7, 3]);
    }
    // planter (화분)
    return makeSprite(30, 26, (p) => {
      p.rect(6, 13, 18, 9, isR2 ? P.slateSh : P.wood);
      p.hline(5, 12, 20, isR2 ? P.slateHi : P.woodHi);
      p.hline(6, 17, 18, isR2 ? P.slateDk : P.woodDk);
      if (!isR2) {
        p.ellipse(15, 11, 9, 4, P.leaf);
        p.ellipse(12, 10, 5, 3, P.leafLt);
        p.px(10, 9, P.redLt); p.px(11, 8, P.redHi);
        p.px(16, 8, P.goldLt); p.px(17, 8, P.goldHi);
        p.px(20, 10, P.white);
      } else {
        p.ellipse(15, 11, 8, 3.5, P.drySh);
        p.px(11, 9, P.dryHi); p.px(15, 8, P.emberHi); p.px(19, 9, P.dryMid);
      }
    }, null, [15, 22, 11, 4]);
  }

  // ⑨ 마을 기능 NPC 5명 (38×52, anchor [19, 48], 2프레임 대기/작업)
  // 플레이어(48×64, 고채도)보다 한 뼘 작고 차분한 톤 + 직업 상징 소품 1개만 강조색!
  function makeTownNpc(kind, frame = 0, isR2 = false) {
    return makeSprite(38, 52, (p) => {
      const bob = frame ? 1 : 0;
      const headY = 17 + bob;
      // 1) 하체/부츠 (공통 컴팩트 비율)
      p.rect(14, 39, 4, 8, isR2 ? P.slateDk : P.woodDk);
      p.rect(20, 39, 4, 8, isR2 ? P.slateDk : P.woodDk);
      p.hline(14, 45, 5, P.ink); p.hline(20, 45, 5, P.ink);

      if (kind === 'potion') {
        // 물약 상인: 등에 물약 바구니 + 붉은 줄무늬 앞치마 + 둥근 모자 + 손에 빨간 물약!
        // 등 뒤 바구니
        p.rect(8, 22 + bob, 7, 12, P.wood); p.hline(8, 25 + bob, 7, P.woodSh); p.hline(8, 29 + bob, 7, P.woodSh);
        p.rect(9, 19 + bob, 3, 4, P.redLt); p.rect(12, 20 + bob, 2, 3, P.oraLt);
        // 몸통 (차분한 크림 셔츠 + 붉은 줄무늬 앞치마)
        p.rect(13, 24 + bob, 12, 16, P.bone);
        p.rect(14, 27 + bob, 10, 13, P.red);
        p.vline(16, 27 + bob, 13, P.boneHi); p.vline(20, 27 + bob, 13, P.boneHi);
        p.hline(14, 27 + bob, 10, P.redHi);
        // 머리 + 둥근 상인 모자
        p.ellipse(19, headY, 5.5, 5.5, P.skin); p.ellipse(18, headY - 1, 3.5, 3, P.skinHi);
        p.px(21, headY, P.ink); p.px(23, headY, P.ink); p.px(22, headY + 2, P.skinBlush);
        p.ellipse(19, headY - 4, 7, 3, P.woodSh); p.ellipse(19, headY - 6, 5.5, 3, P.woodLt);
        p.hline(14, headY - 4, 10, P.redLt);
        // 오른팔: 빨간 물약 병 들어 올려 손짓!
        const armY = frame ? 23 : 26;
        p.rect(24, armY + 2, 5, 4, P.bone); p.rect(28, armY + 1, 3, 3, P.skin);
        p.rect(28, armY - 4, 4, 6, P.redLt); p.px(29, armY - 3, P.white); p.rect(29, armY - 6, 2, 2, P.woodHi);
      } else if (kind === 'alch') {
        // 연금술사: 진보라-적갈색 앞트임 로브 + 황동 고글 + 나무 국자 휘젓기!
        p.poly([[12, 41], [14, 24 + bob], [24, 24 + bob], [26, 41]], isR2 ? P.mageDk : P.mageSh);
        p.rect(16, 25 + bob, 6, 16, P.woodSh); // 앞트임 안쪽
        p.hline(13, 31 + bob, 12, P.woodDk); p.rect(17, 31 + bob, 4, 2, P.goldLt); // 허리띠 버클
        p.rect(14, 33 + bob, 2, 3, P.redLt); // 허리 미니 플라스크
        // 머리 + 황동 고글
        p.ellipse(19, headY, 5.5, 5.5, P.skin); p.ellipse(18, headY - 1, 3, 3, P.skinHi);
        p.rect(13, headY - 5, 12, 4, P.hairDk);
        p.rect(14, headY - 3, 11, 3, P.gold); p.rect(15, headY - 2, 3, 2, P.soulLt); p.rect(20, headY - 2, 3, 2, P.soulLt);
        p.px(16, headY - 2, P.white); p.px(21, headY - 2, P.white);
        p.px(20, headY + 1, P.ink); p.px(23, headY + 1, P.ink);
        // 팔 + 나무 국자 휘젓기
        const stir = frame ? 2 : 0;
        p.rect(24, 27 + bob, 5, 4, P.mage); p.rect(28, 27 + bob, 3, 3, P.skin);
        p.line(29, 28 + bob, 33 - stir, 37, P.woodHi); p.ellipse(33 - stir, 38, 2.2, 1.5, P.wood);
      } else if (kind === 'smith') {
        // 대장장이: 탄 가죽 앞치마 + 굵은 팔뚝 + 집게·망치 두드리기!
        p.rect(12, 24 + bob, 14, 16, P.stoneSh); // 짙은 셔츠
        p.rect(13, 26 + bob, 12, 15, P.woodDk); // 탄 가죽 앞치마
        p.rect(15, 27 + bob, 8, 12, P.woodSh); p.hline(14, 26 + bob, 10, P.wood);
        // 굵은 팔뚝 + 왼손 집게
        p.rect(9, 26 + bob, 4, 8, P.skin); p.vline(9, 26 + bob, 8, P.skinHi);
        p.line(9, 34 + bob, 6, 37 + bob, P.steel);
        // 머리 + 머리띠 + 턱수염
        p.ellipse(19, headY, 5.8, 5.5, P.skin); p.ellipse(18, headY - 1, 3.5, 3, P.skinHi);
        p.rect(13, headY - 5, 12, 3, P.inkWarm);
        p.hline(13, headY - 3, 12, P.redSh); // 붉은 머리띠
        p.rect(15, headY + 3, 8, 3, P.woodDk); // 수염
        p.px(20, headY, P.ink); p.px(23, headY, P.ink);
        // 오른팔 + 대형 망치 (2프레임 올리기↔내려치기)
        const hY = frame ? 22 : 28;
        p.rect(25, 26 + bob, 5, 6, P.skin); p.vline(25, 26 + bob, 5, P.skinHi);
        p.line(28, 29 + bob, 32, hY, P.woodLt);
        p.rect(29, hY - 3, 7, 4, P.steelSh); p.hline(29, hY - 3, 7, P.steelHi);
      } else if (kind === 'guard') {
        // 경비대장: 강철 반투구 + 짙은 붉은 어깨망토 + 짧은 창!
        // 뒤쪽 짙은 붉은 어깨망토
        p.poly([[11, 25 + bob], [14, 24 + bob], [14, 39], [9, 38]], P.redSh);
        p.vline(11, 25 + bob, 12, P.red);
        // 강철 갑옷 몸통
        p.rect(13, 24 + bob, 12, 15, P.steelSh);
        p.rect(15, 25 + bob, 8, 12, P.steel);
        p.hline(14, 25 + bob, 10, P.steelHi);
        p.hline(13, 33 + bob, 12, P.woodDk); p.px(19, 33 + bob, P.goldHi);
        // 머리 + 강철 반투구
        p.ellipse(19, headY, 5.5, 5.2, P.skin);
        p.ellipse(19, headY - 3, 6.5, 4, P.steel); p.ellipse(18, headY - 4, 4, 2.2, P.steelHi);
        p.hline(13, headY - 1, 12, P.steelDk);
        p.px(frame ? 18 : 20, headY + 1, P.ink); p.px(frame ? 21 : 23, headY + 1, P.ink); // 좌우 살피기
        // 오른손 수직 창!
        p.rect(25, 28 + bob, 4, 4, P.steel);
        p.vline(29, 10, 36, P.wood); p.vline(28, 10, 36, P.woodHi);
        p.poly([[29, 4], [26, 11], [32, 11]], P.steelLt); p.vline(29, 5, 6, P.white);
        p.hline(27, 12, 5, P.redLt); // 창 술
      } else {
        // 마부 (coach): 먼지 묻은 갈색 여행 망토 + 등불 지팡이!
        p.poly([[11, 41], [13, 24 + bob], [25, 24 + bob], [27, 41]], isR2 ? P.ashDirtSh : P.furSh);
        p.rect(15, 25 + bob, 8, 15, isR2 ? P.ashDirt : P.fur);
        p.line(14, 25 + bob, 23, 36 + bob, P.woodDk); // 크로스 가죽 끈
        // 머리 + 후드/챙모자
        p.ellipse(19, headY, 5.3, 5.3, P.skin); p.ellipse(18, headY - 1, 3, 2.5, P.skinHi);
        p.ellipse(19, headY - 4, 7.5, 2.8, isR2 ? P.ashDirtDk : P.furDk);
        p.ellipse(19, headY - 6, 5, 2.8, isR2 ? P.ashDirt : P.fur);
        p.px(20, headY, P.ink); p.px(23, headY, P.ink);
        // 등불 지팡이 (2프레임 살랑 흔들기)
        const sw = frame ? 1 : 0;
        p.rect(25, 28 + bob, 4, 4, P.fur);
        p.vline(29, 14, 33, P.woodSh); p.vline(28, 14, 33, P.woodLt);
        p.hline(29, 14, 5, P.woodHi);
        p.rect(31 + sw, 16, 5, 6, P.gold); p.rect(32 + sw, 17, 3, 4, P.goldHi); p.px(33 + sw, 18, P.white);
      }
    }, (fx) => {
      if (kind === 'alch' && frame) { fx.px(31, 22, P.redHi); fx.px(33, 19, P.white); }
      else if (kind === 'smith' && !frame) { fx.px(33, 25, P.goldHi); fx.px(35, 27, P.oraLt); }
      else if (kind === 'coach') { fx.px(33 + (frame ? 1 : 0), 18, P.white); }
    }, [19, 48, 11, 4.2]);
  }

  // ⑩ NPC·지점 머리 위 작은 아이콘 말풍선용 14×14 도트 아이콘
  function makeNpcIcon(kind) {
    const p = new Pix(14, 14);
    if (kind === 'shop') {
      // 빨간 물약 병
      p.rect(5, 2, 4, 2, P.woodHi); p.rect(6, 4, 2, 2, P.steelLt);
      p.ellipse(7, 9, 4, 3.8, P.red); p.ellipse(6, 8, 2.5, 2.2, P.redLt); p.px(5, 7, P.white);
    } else if (kind === 'alchemy') {
      // 끓는 플라스크
      p.rect(5, 3, 4, 2, P.goldLt); p.rect(6, 5, 2, 2, P.soulHi);
      p.poly([[3, 12], [6, 7], [8, 7], [11, 12]], P.mageLt);
      p.hline(4, 11, 6, P.redLt); p.px(6, 1, P.redHi); p.px(8, 2, P.goldHi);
    } else if (kind === 'build') {
      // 대장장이 망치
      p.line(3, 11, 9, 5, P.woodHi); p.line(4, 11, 10, 5, P.wood);
      p.rect(6, 2, 6, 4, P.steelLt); p.hline(6, 2, 6, P.white); p.hline(6, 5, 6, P.steelSh);
    } else if (kind === 'guard') {
      // 경비대장 방패
      p.poly([[3, 3], [11, 3], [11, 8], [7, 12], [3, 8]], P.steelLt);
      p.poly([[4, 4], [10, 4], [10, 8], [7, 11], [4, 8]], P.red);
      p.vline(7, 4, 7, P.goldHi); p.hline(4, 7, 6, P.goldHi);
    } else if (kind === 'travel') {
      // 마부 나침반·이정표
      p.ellipse(7, 7, 5, 5, P.gold); p.ellipse(7, 7, 3.8, 3.8, P.boneHi);
      p.line(7, 4, 7, 10, P.redLt); p.line(4, 7, 10, 7, P.steelSh); p.px(7, 7, P.goldHi);
    } else if (kind === 'stages') {
      // 의뢰 게시판 두루마리
      p.rect(3, 2, 8, 10, P.boneHi); p.hline(3, 2, 8, P.woodLt); p.hline(3, 11, 8, P.wood);
      p.hline(5, 5, 4, P.ink); p.hline(5, 7, 4, P.woodSh); p.rect(8, 8, 2, 2, P.redLt);
    } else if (kind === 'tower') {
      // 지역 탑 결정
      p.poly([[7, 1], [11, 7], [7, 13], [3, 7]], P.essLt);
      p.poly([[7, 3], [9, 7], [7, 10], [5, 7]], P.essHi); p.px(6, 5, P.white);
    } else {
      // 바람 고개 바람결
      p.line(2, 5, 10, 4, P.windHi); p.line(3, 8, 12, 7, P.windSpec); p.line(2, 11, 9, 10, P.windLt);
    }
    p.outline(P.ink);
    return p.c;
  }

  // =========================================================================
  // v0.22 바람 고개 길목 전용: 낮은 바위 턱/비탈 타일 + 관문 아치 + 랜드마크 5종 + 가장자리 바위/나무
  // =========================================================================
  // 낮은 바위 턱(curb, height 42px) & 비탈 둑(slope, height 46px) — CH_TOP=48 안에 안전하게 들어감!
  function makeLinkLedge(zone = 'west', variant = 'curb') {
    const isSlope = variant === 'slope';
    const wallH = isSlope ? 14 : 10;
    const h = 32 + wallH;
    const p = new Pix(64, h);
    const seed = (zone === 'west' ? 211 : 227) + (isSlope ? 31 : 0);

    // 들판 2단계(wGrass) → 고개 중간 띠(midGrass/reed) 자연 연결 색감
    const topA  = zone === 'west' ? P.wGrassA : P.midGrassA;
    const topB  = zone === 'west' ? P.wGrassB : P.midGrassB;
    const topHi = zone === 'west' ? P.wGrassHi : P.reedMid;
    const topDk = zone === 'west' ? P.wGrassDk : P.midGrassDk;

    const rHi = zone === 'west' ? P.stoneHi : P.midDirtHi;
    const rMd = zone === 'west' ? P.stone   : P.stoneSh;
    const rSh = zone === 'west' ? P.stoneSh : P.midDirtSh;
    const rDk = zone === 'west' ? P.stoneDk : P.midDirtDk;

    // 1) 상단 등각 잔디·억새 덮개 (y = 0..31)
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 64; x++) {
        if (!inIsoDiamond(x, y)) continue;
        const r = hash2(x, y, seed);
        const r2 = hash2(x >> 1, y >> 1, seed + 7);
        const edgeDist = Math.abs(x - 31.5) / 32 + Math.abs(y - 15.5) / 16;
        let col = isSlope
          ? (r2 < 0.45 ? topDk : (r2 > 0.78 ? topB : topA))
          : (r2 < 0.36 ? topB : (r2 > 0.78 ? topHi : topA));
        if (edgeDist > 0.86) col = r > 0.68 ? rSh : topDk;
        if (r < 0.11) col = topDk;
        p.px(x, y, col);
      }
    }
    // 상단 낮은 돌부리 & 억새/풀 힌트 (납작하게)
    p.ellipse(24, 14, 6, 2.6, rSh); p.ellipse(23, 13, 4.5, 1.8, rMd); p.hline(21, 12, 4, rHi);
    if (isSlope) {
      p.ellipse(42, 17, 7, 3.0, rDk); p.ellipse(41, 16, 5, 2.0, rSh); p.hline(39, 15, 4, rMd);
    } else {
      const gc = zone === 'west' ? P.wGrassAu : P.reedHi;
      const gs = zone === 'west' ? P.wGrassDk : P.reedSh;
      for (const [gx, gy] of [[18, 17], [37, 15], [44, 18]]) {
        p.px(gx, gy, gs); p.px(gx + 1, gy - 1, gc); p.px(gx + 2, gy - 1, gc);
      }
    }

    // 2) 왼쪽 낮은 바위 턱/비탈 면 (x = 0..31)
    for (let x = 0; x < 32; x++) {
      const yTop = 16 + Math.floor((x + 1) / 2);
      for (let dy = 0; dy < wallH; dy++) {
        const y = yTop + dy;
        const rr = hash2(x >> 1, (dy >> 1) + Math.floor(x / 5), seed + 17);
        let col = dy < 2 ? topDk : rr > 0.70 ? rHi : rr < 0.30 ? rSh : rMd;
        if (dy === wallH - 1) col = P.ink;
        p.px(x, y, col);
      }
    }
    // 3) 오른쪽 음영 바위 턱/비탈 면 (x = 32..63)
    for (let x = 32; x < 64; x++) {
      const yTop = 16 + Math.floor((63 - x) / 2);
      for (let dy = 0; dy < wallH; dy++) {
        const y = yTop + dy;
        const rr = hash2(x >> 1, (dy >> 1) + Math.floor(x / 5), seed + 29);
        let col = dy < 2 ? topDk : rr > 0.72 ? rMd : rr < 0.32 ? rDk : rSh;
        if (dy === wallH - 1) col = P.ink;
        p.px(x, y, col);
      }
    }
    return p.c;
  }

  // v0.22 길목 끝 '바람 고개 관문' 석조/목조 아치 (92×98, anchor [46, 82]) — 닫힘(빗장·사슬) / 열림(바람빛·깃발)
  function makeLinkGate(isOpen = false) {
    return makeSprite(92, 98, (p) => {
      // 바닥 석조 문턱 디딤판
      p.ellipse(46, 82, 36, 10.5, P.stoneDk);
      p.ellipse(46, 81, 32, 8.8, P.stoneSh);
      p.ellipse(46, 80, 26, 6.8, isOpen ? P.midDirtHi : P.stone);

      // 아치 안쪽 공간 (열림=청량한 바람빛 길 / 닫힘=어두운 봉인 + X자 나무 빗장 + 쇠사슬 + 자물쇠)
      p.ellipse(46, 48, 17, 22, isOpen ? P.windSh : P.ink);
      p.rect(29, 48, 34, 31, isOpen ? P.windSh : P.ink);
      if (isOpen) {
        p.ellipse(46, 50, 14, 18, P.wind);
        p.rect(32, 50, 28, 28, P.wind);
        p.ellipse(46, 53, 10, 14, P.windLt);
        // 아치 안 바람결 문양
        p.line(34, 44, 54, 39, P.windHi);
        p.line(33, 55, 57, 49, P.windSpec);
        p.line(36, 66, 55, 61, P.windHi);
        // 열린 길 디딤돌
        p.ellipse(46, 75, 11, 3.6, P.midDirtHi);
        p.hline(40, 74, 12, P.reedHi);
      } else {
        // 닫힌 관문: 두꺼운 X자 참나무 빗장 + 쇠사슬 링크 + 묵직한 철 자물쇠
        for (let t = -2; t <= 2; t++) {
          p.line(29, 42 + t, 63, 72 + t, Math.abs(t) === 2 ? P.woodDk : (t < 0 ? P.woodHi : P.wood));
          p.line(63, 42 + t, 29, 72 + t, Math.abs(t) === 2 ? P.woodDk : (t < 0 ? P.woodHi : P.wood));
        }
        // 가로 쇠사슬 2줄 (링크 도트)
        for (let cx0 = 28; cx0 <= 62; cx0 += 4) {
          const sag = Math.round(Math.sin(((cx0 - 28) / 34) * Math.PI) * 4);
          p.rect(cx0, 50 + sag, 3, 2, P.steelSh); p.px(cx0, 50 + sag, P.steelLt);
          p.rect(cx0, 62 + sag, 3, 2, P.steelDk); p.px(cx0 + 1, 62 + sag, P.steel);
        }
        // 중앙 묵직한 봉인 자물쇠
        p.hline(43, 52, 6, P.steelHi); p.vline(42, 53, 4, P.steelLt); p.vline(49, 53, 4, P.steelSh);
        p.rect(41, 56, 10, 9, P.steelSh); p.hline(41, 56, 10, P.steelHi); p.hline(41, 64, 10, P.steelDk);
        p.rect(45, 59, 2, 4, P.ink);
      }

      // 좌우 석조 기단 & 참나무 아치 기둥 (passGateWest와 통일된 석조+목조 아치)
      for (const gx of [15, 65]) {
        // 튼튼한 돌 기단
        p.rect(gx - 2, 69, 16, 13, P.stoneSh);
        p.rect(gx - 1, 69, 13, 11, P.stone);
        p.hline(gx - 2, 69, 16, P.stoneHi);
        p.hline(gx - 1, 75, 14, P.stoneDk);
        // 참나무 기둥 + 철제 보강 띠
        p.rect(gx, 26, 12, 44, P.woodSh);
        p.vline(gx + 1, 26, 43, P.wood);
        p.vline(gx + 2, 26, 43, P.woodLt);
        p.vline(gx + 3, 26, 43, P.woodHi);
        p.vline(gx + 10, 27, 42, P.woodDk);
        p.rect(gx - 1, 43, 14, 3, P.steelSh); p.hline(gx, 43, 12, P.steelLt);
        p.rect(gx - 1, 60, 14, 3, P.steelDk); p.hline(gx, 60, 12, P.steel);
      }

      // 상단 석조·목조 아치 들보 & 박공 지붕
      p.rect(12, 22, 68, 9, P.wood);
      p.hline(12, 22, 68, P.woodHi); p.hline(12, 30, 68, P.woodDk);
      p.poly([[7, 24], [46, 10], [85, 24], [79, 27], [13, 27]], P.stoneSh);
      p.poly([[11, 23], [46, 12], [81, 23], [74, 23], [46, 15], [18, 23]], isOpen ? P.leaf : P.wGrassC);
      p.line(9, 23, 46, 11, P.woodHi); p.line(83, 23, 46, 11, P.woodLt);

      // 중앙 바람 문장 키스톤
      p.ellipse(46, 25, 7.5, 6, P.stoneDk);
      p.ellipse(46, 25, 5.5, 4.5, isOpen ? P.windLt : P.stoneSh);
      if (isOpen) { p.px(45, 24, P.windSpec); p.px(47, 25, P.white); }
      else { p.px(46, 25, P.stoneHi); }

      // 이끼·덩굴 잎 장식
      for (const [lx, ly] of [[18, 33], [21, 38], [17, 51], [68, 34], [71, 40], [69, 53]]) {
        p.rect(lx, ly, 4, 3, P.leafSh); p.px(lx + 1, ly, isOpen ? P.leafHi : P.wGrassAu);
      }

      // 매달린 쌍등불 (열림=따뜻한 황금불빛 / 닫힘=꺼진 회색)
      for (const lx of [30, 62]) {
        p.vline(lx, 31, 6, P.steelDk);
        p.rect(lx - 2, 37, 5, 6, isOpen ? P.gold : P.stoneSh);
        p.rect(lx - 1, 38, 3, 4, isOpen ? P.goldHi : P.stoneDk);
        if (isOpen) p.px(lx, 39, P.white);
      }

      // 꼭대기 바람 깃발 (열림=하늘민트·황금 펄럭임 / 닫힘=접혀 늘어진 깃발)
      p.vline(46, 2, 10, P.woodHi);
      p.px(46, 1, P.goldHi);
      if (isOpen) {
        p.poly([[47, 3], [63, 5], [59, 8], [62, 11], [47, 10]], P.wind);
        p.poly([[47, 4], [60, 6], [57, 8], [47, 8]], P.windLt);
        p.hline(47, 4, 11, P.windHi);
        p.hline(47, 9, 10, P.goldHi);
      } else {
        p.poly([[47, 3], [52, 7], [51, 13], [47, 11]], P.stoneSh);
        p.vline(48, 4, 7, P.stone);
      }
    }, (fx) => {
      if (isOpen) {
        fx.px(30, 39, P.white); fx.px(62, 39, P.white);
        fx.px(46, 24, P.windSpec);
        fx.px(52, 5, P.windSpec);
      }
    }, [46, 82, 36, 10.5]);
  }

  // 랜드마크 ① 길목 초입 이정표 (← 마을 / 바람 고개 →) (46×62, anchor [23, 52])
  function makeLinkSign() {
    return makeSprite(46, 62, (p) => {
      // 이끼 낀 잔디·돌 받침 흙더미 (북쪽 경계 밖에서도 자연스럽게 착지!)
      p.ellipse(23, 52, 15, 5.5, P.wGrassDk);
      p.ellipse(23, 51, 12, 4.2, P.wGrassB);
      p.rect(14, 48, 6, 4, P.stoneSh); p.hline(15, 48, 4, P.stoneHi);
      p.rect(26, 49, 5, 3, P.stone); p.px(27, 49, P.stoneHi);
      // 굵은 참나무 기둥
      p.rect(21, 14, 5, 38, P.woodSh);
      p.vline(22, 14, 37, P.wood); p.vline(23, 14, 37, P.woodHi);
      p.rect(20, 12, 7, 3, P.woodLt); p.hline(21, 12, 5, P.woodHi);
      // 왼쪽 화살표 팻말 (← 들판 마을 · 초록 띠)
      p.poly([[21, 19], [7, 19], [3, 23], [7, 27], [21, 27]], P.wood);
      p.hline(7, 20, 14, P.woodHi); p.hline(7, 26, 14, P.woodDk);
      p.hline(8, 22, 10, P.leafHi); p.hline(10, 24, 7, P.boneHi);
      // 오른쪽 화살표 팻말 (바람 고개 → · 바람 하늘민트 띠)
      p.poly([[26, 26], [39, 26], [43, 30], [39, 34], [26, 34]], P.woodLt);
      p.hline(26, 27, 13, P.woodHi); p.hline(26, 33, 13, P.woodDk);
      p.hline(28, 29, 10, P.windHi); p.hline(28, 31, 8, P.boneHi);
      // 작은 매달린 길 안내 등불
      p.hline(15, 16, 6, P.steelSh); p.vline(15, 16, 3, P.steelDk);
      p.rect(13, 19, 4, 5, P.gold); p.rect(14, 20, 2, 3, P.goldHi); p.px(14, 20, P.white);
      // 풀 포기
      p.px(11, 50, P.wGrassAu); p.px(12, 49, P.leafHi); p.px(33, 50, P.reedHi);
    }, (fx) => {
      fx.px(14, 20, P.white);
      fx.px(37, 29, P.windSpec);
    }, [23, 52, 15, 5.5]);
  }

  // 랜드마크 ② 쓰러진 보급 수레 (74×54, anchor [37, 44])
  function makeLinkWagon() {
    return makeSprite(74, 54, (p) => {
      // 풀·자갈 바닥 흙더미
      p.ellipse(37, 44, 28, 8.2, P.wGrassDk);
      p.ellipse(37, 43, 24, 6.5, P.wDirtSh);
      // 뒤집히고 기울어진 수레 몸통
      p.poly([[14, 34], [52, 22], [58, 34], [20, 44]], P.woodSh);
      p.poly([[16, 34], [50, 23], [54, 30], [20, 40]], P.wood);
      p.line(16, 34, 50, 23, P.woodHi);
      p.line(22, 39, 53, 29, P.woodDk);
      // 찢어진 베이지-황토 천막 천
      p.poly([[22, 28], [46, 14], [56, 20], [52, 28], [26, 34]], P.boneSh);
      p.poly([[25, 26], [45, 16], [53, 21], [48, 26], [28, 31]], P.bone);
      p.line(28, 24, 45, 16, P.boneHi);
      p.poly([[37, 22], [41, 20], [40, 25]], P.woodDk); // 천막 찢어진 구멍
      // 부러진 나무 끌채
      p.line(54, 31, 68, 36, P.woodDk); p.line(54, 30, 67, 35, P.woodLt);
      // 수레에 달린 기울어진 바퀴
      p.ellipse(27, 40, 8, 8, P.woodDk);
      p.ellipse(27, 40, 6, 6, P.wood);
      p.ellipse(27, 40, 4, 4, P.wDirtSh);
      p.line(21, 40, 33, 40, P.woodHi); p.line(27, 34, 27, 46, P.woodHi);
      p.px(27, 40, P.steelLt);
      // 땅에 굴러떨어진 깨진 바퀴 (앞쪽 오른쪽)
      p.ellipse(54, 42, 8, 4, P.woodDk);
      p.ellipse(54, 41, 6, 3, P.woodLt);
      p.ellipse(54, 41, 3, 1.5, P.wDirtSh);
      // 쏟아진 보급 상자 & 깨진 붉은 물약 병 2개
      p.rect(8, 37, 9, 7, P.wood); p.hline(8, 37, 9, P.woodHi); p.hline(8, 40, 9, P.woodDk);
      p.rect(18, 41, 3, 4, P.redLt); p.px(19, 41, P.redHi); p.px(19, 40, P.boneHi);
      p.rect(41, 41, 4, 3, P.red); p.px(42, 41, P.redHi);
      // 수레 둘레 풀·억새
      p.px(12, 44, P.wGrassAu); p.px(39, 45, P.reedHi); p.px(63, 40, P.reedMid);
    }, (fx) => {
      fx.px(19, 41, P.white);
    }, [37, 44, 28, 8.2]);
  }

  // 랜드마크 ③ 연못가 큰 나무 (68×84, anchor [34, 72])
  function makeLinkBigTree() {
    return makeSprite(68, 84, (p) => {
      // 물가 이끼 바위 & 뻗은 굵은 뿌리
      p.ellipse(34, 72, 21, 6.8, P.wGrassDk);
      p.ellipse(23, 71, 7, 3.2, P.stoneSh); p.hline(20, 69, 5, P.stoneHi);
      p.ellipse(45, 72, 6, 2.8, P.stone); p.hline(43, 70, 4, P.stoneHi);
      // 굵고 구불구불한 고목 기둥
      p.poly([[27, 71], [29, 44], [39, 44], [42, 71]], P.woodDk);
      p.poly([[29, 70], [30, 44], [37, 44], [39, 70]], P.woodSh);
      p.poly([[30, 68], [31, 44], [35, 44], [35, 68]], P.wood);
      p.vline(31, 45, 22, P.woodLt);
      // 뻗은 굵은 가지 2개
      p.line(31, 48, 18, 38, P.woodSh); p.line(37, 47, 50, 39, P.woodDk);
      // 풍성한 다층 초록·황금 잎관 (들판 버드나무/고목 실루엣)
      p.ellipse(34, 34, 26, 16, P.leafDk);
      p.ellipse(20, 38, 14, 11, P.leafSh);
      p.ellipse(48, 38, 14, 11, P.leafSh);
      p.ellipse(34, 28, 23, 14, P.leaf);
      p.ellipse(22, 32, 12, 9, P.leaf);
      p.ellipse(46, 32, 11, 8, P.leafSh);
      p.ellipse(28, 22, 16, 10, P.leafLt);
      p.ellipse(42, 25, 11, 7, P.leafLt);
      p.ellipse(25, 18, 9, 5, P.leafHi);
      p.ellipse(39, 20, 6, 3.5, P.wGrassAu);
      // 연못 쪽으로 드리워진 버들가지 잎줄기
      for (const [vx, vh] of [[13, 11], [18, 13], [49, 12], [54, 10], [27, 9]]) {
        p.vline(vx, 43, vh, P.leaf);
        p.vline(vx + 1, 44, vh - 2, P.leafLt);
        p.px(vx, 43 + vh, P.leafHi);
      }
      // 잎 사이 작은 빛 점
      p.px(22, 19, P.goldHi); p.px(33, 21, P.leafHi); p.px(44, 26, P.wGrassAu);
    }, null, [34, 72, 22, 7]);
  }

  // 랜드마크 ④ 오래된 돌 이정석 (40×62, anchor [20, 52])
  function makeLinkMilestone() {
    return makeSprite(40, 62, (p) => {
      // 이끼 잔디·돌 받침
      p.ellipse(20, 52, 14, 5.2, P.wGrassDk);
      p.ellipse(20, 51, 11, 4.0, P.midGrassB);
      p.rect(12, 47, 16, 5, P.stoneDk); p.hline(13, 47, 14, P.stone);
      // 풍화된 선돌(비석) 본체
      p.poly([[14, 48], [13, 18], [19, 11], [26, 15], [27, 48]], P.stoneSh);
      p.poly([[15, 47], [15, 18], [19, 13], [24, 16], [24, 47]], P.stone);
      p.vline(15, 18, 28, P.stoneHi); p.hline(16, 14, 5, P.stoneHi);
      p.vline(25, 16, 30, P.stoneDk);
      // 돌 균열 & 이끼 패치
      p.line(16, 31, 22, 34, P.stoneDk);
      p.rect(14, 20, 4, 3, P.wGrassA); p.px(15, 20, P.wGrassAu);
      p.rect(22, 40, 4, 4, P.wGrassB);
      // 새겨진 붉은 약수 길 문양 & 바람 소용돌이
      p.ellipse(20, 26, 3.2, 3.2, P.stoneDk);
      p.rect(19, 24, 2, 4, P.redLt); p.px(19, 24, P.redHi);
      p.line(17, 36, 23, 35, P.windHi); p.line(17, 39, 22, 38, P.windLt);
      // 돌 허리에 묶인 바람 천 띠
      p.hline(13, 29, 14, P.wind); p.hline(13, 28, 13, P.windHi);
      p.poly([[27, 29], [34, 31], [32, 35], [27, 32]], P.windLt);
      p.hline(27, 30, 5, P.windHi);
    }, (fx) => {
      fx.px(19, 24, P.white);
      fx.px(30, 30, P.windSpec);
    }, [20, 52, 14, 5.2]);
  }

  // 랜드마크 ⑤ 고개 앞 돌탑 (44×60, anchor [22, 50])
  function makeLinkCairn() {
    return makeSprite(44, 60, (p) => {
      // 억새·자갈 바닥
      p.ellipse(22, 50, 15, 5.2, P.midGrassDk);
      p.ellipse(22, 49, 12, 4.0, P.midDirtSh);
      // 5단 균형 돌탑 (아래 넓고 위로 좁아짐)
      const stones = [
        [22, 46, 12, 4.5],
        [21, 39, 9.5, 4.0],
        [23, 32, 7.8, 3.5],
        [21, 26, 6.0, 3.0],
        [22, 20, 4.2, 2.8],
      ];
      for (const [cx0, cy0, rx, ry] of stones) {
        p.ellipse(cx0, cy0, rx, ry, P.stoneDk);
        p.ellipse(cx0, cy0 - 0.5, rx - 1, ry - 0.8, P.stoneSh);
        p.ellipse(cx0 - 1, cy0 - 1, rx - 2.5, Math.max(1.2, ry - 1.5), P.stone);
        p.hline(Math.round(cx0 - rx * 0.5), Math.round(cy0 - ry + 1), Math.max(3, Math.round(rx * 0.9)), P.stoneHi);
      }
      // 꼭대기 꽂힌 작은 나무 막대와 바람 깃발 천 2가닥
      p.vline(22, 11, 8, P.woodHi);
      p.poly([[23, 12], [35, 14], [32, 17], [23, 17]], P.windLt);
      p.hline(23, 13, 9, P.windHi);
      p.poly([[23, 17], [32, 19], [30, 22], [23, 21]], P.goldLt);
      p.hline(23, 18, 7, P.goldHi);
      // 바닥 억새 포기
      p.px(10, 49, P.reedSh); p.px(11, 48, P.reedHi); p.px(33, 49, P.reedMid); p.px(34, 48, P.reedHi);
    }, (fx) => {
      fx.px(29, 13, P.windSpec);
      fx.px(27, 18, P.white);
    }, [22, 50, 15, 5.2]);
  }

  // 가장자리 큰 바위 (들판 이끼 바위 / 고개 황토·암반 바위) (50×44, anchor [25, 36])
  function makeLinkBoulder(isMid = false) {
    return makeSprite(50, 44, (p) => {
      const rHi = isMid ? P.midDirtHi : P.stoneHi;
      const rMd = isMid ? P.stone     : P.stone;
      const rSh = isMid ? P.midDirtSh : P.stoneSh;
      const rDk = isMid ? P.midDirtDk : P.stoneDk;
      p.ellipse(25, 36, 19, 6.2, isMid ? P.midGrassDk : P.wGrassDk);
      // 뒤 큰 바위
      p.poly([[10, 35], [14, 16], [26, 11], [37, 17], [40, 35]], rDk);
      p.poly([[12, 34], [15, 18], [26, 13], [35, 19], [36, 34]], rSh);
      p.poly([[13, 31], [16, 18], [25, 14], [30, 18], [29, 30]], rMd);
      p.line(16, 18, 25, 14, rHi); p.hline(20, 15, 6, rHi);
      // 앞 작은 바위
      p.ellipse(34, 34, 8, 5, rDk); p.ellipse(33, 33, 6.5, 4, rSh); p.hline(30, 30, 5, rHi);
      // 이끼 / 억새 포인트
      if (!isMid) {
        p.ellipse(21, 17, 5, 2.2, P.wGrassA); p.hline(19, 16, 4, P.wGrassHi);
        p.px(11, 35, P.leaf); p.px(12, 34, P.leafHi);
      } else {
        p.px(12, 34, P.reedSh); p.px(13, 32, P.reedMid); p.px(14, 31, P.reedHi);
        p.px(39, 34, P.reedMid); p.px(40, 32, P.reedHi);
      }
    }, null, [25, 36, 19, 6.2]);
  }

  // 가장자리 나무 (들판 야생 침엽·참나무 / 고개 바람에 기운 나무) (50×68, anchor [25, 58])
  function makeLinkTree(isMid = false) {
    return makeSprite(50, 68, (p) => {
      p.ellipse(25, 58, 15, 5.2, isMid ? P.midGrassDk : P.wGrassDk);
      if (!isMid) {
        // 들판 2단계 야생 나무
        p.rect(22, 38, 6, 20, P.woodSh); p.vline(23, 38, 19, P.wood); p.vline(24, 38, 19, P.woodLt);
        p.rect(20, 55, 10, 3, P.woodDk);
        p.ellipse(25, 31, 17, 12, P.wGrassDk);
        p.ellipse(17, 34, 10, 8, P.leafSh);
        p.ellipse(33, 34, 10, 8, P.leafSh);
        p.ellipse(25, 25, 15, 10, P.wGrassA);
        p.ellipse(21, 20, 10, 7, P.leaf);
        p.ellipse(29, 22, 8, 5, P.leafLt);
        p.ellipse(20, 16, 6, 3.5, P.wGrassAu);
      } else {
        // 바람 고개 쪽: 동쪽으로 살짝 기운 바람 나무 + 이끼 바위 뿌리
        p.ellipse(21, 57, 6, 2.8, P.stoneSh); p.hline(19, 55, 4, P.stoneHi);
        p.poly([[22, 57], [26, 37], [31, 37], [28, 57]], P.woodDk);
        p.line(24, 56, 28, 38, P.wood); p.line(25, 55, 29, 38, P.woodLt);
        // 동쪽(오른쪽)으로 쓸린 잎관
        p.ellipse(30, 31, 16, 10, P.midGrassDk);
        p.ellipse(22, 33, 10, 7, P.midGrassC);
        p.ellipse(35, 30, 12, 8, P.midGrassB);
        p.ellipse(29, 24, 14, 8, P.midGrassA);
        p.ellipse(34, 21, 10, 5.5, P.midGrassHi);
        p.ellipse(28, 19, 7, 4, P.reedMid);
        p.hline(31, 18, 6, P.reedHi);
      }
    }, null, [25, 58, 15, 5.2]);
  }

  function makeDrainedPotion(src, emptyRatio) {
    const c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0);
    if (emptyRatio <= 0) return c;
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    const cutY = Math.round(9 + emptyRatio * 10);
    for (let y = 8; y <= cutY; y++) {
      for (let x = 3; x < 21; x++) {
        const idx = (y * c.width + x) * 4;
        const r = d[idx], g = d[idx + 1], b = d[idx + 2], a = d[idx + 3];
        if (a < 200) continue;
        const maxC = Math.max(r, g, b), minC = Math.min(r, g, b);
        if (maxC - minC > 38) {
          d[idx] = 52; d[idx + 1] = 48; d[idx + 2] = 66; d[idx + 3] = 175;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  // 크기는 글꼴의 원래 격자에 맞춘다. 화면 거리와 전투 연출 배율은 따로 적용한다.
  function canvasFont(size, scale = 1, bold = true) {
    const small = size === 9 || size === 18;
    const family = small ? 'Galmuri9' : 'Galmuri11';
    const weight = bold && !small ? 700 : 400;
    return `${weight} ${size * scale}px "${family}","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif`;
  }

  function isPixelText(str) {
    return !!str?.length && !/[^0-9+!×.-]/.test(str);
  }

  function drawPixelText(ctx, text, cx, cy, colTop, colBot, scale = 1, outline = P.ink) {
    const x = Math.round(cx), y = Math.round(cy);
    ctx.save();
    ctx.font = canvasFont(9, scale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2 * scale;
    ctx.lineJoin = 'round';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = colTop;
    if (colBot && colBot !== colTop) {
      const ink = ctx.createLinearGradient(0, y - scale, 0, y);
      ink.addColorStop(0, colTop);
      ink.addColorStop(1, colBot);
      ctx.fillStyle = ink;
    }
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  // =========================================================================
  // 11. PRE-RENDER ALL SPRITES (모바일 부드러운 60fps용 초기화 1회 캐시)
  // =========================================================================
  const knightSlam = makeKnight('attack4');
  const archerDraw = makeArcher('attack2');
  const mageCast = makeMage('attack2');
  const monSlime = makeSlime();
  const monSlime2 = makeSlime2();
  const monWolf = makeWildWolf(false);
  const monWolfCharge = makeWildWolf(true);
  const monWolf2 = makeGreyWolf(false);
  const monWolf2Charge = makeGreyWolf(true);
  const monWolfElite = makeEliteWolf(false);
  const monWolfEliteCharge = makeEliteWolf(true);
  const monBoar = makeBoar(false, false);
  const monBoarCharge = makeBoar(true, false);
  const monBoarElite = makeBoar(false, true);
  const monBoarEliteCharge = makeBoar(true, true);
  const monBossSlime = makeBossSlime({ rage: false, pose: 'idle' });
  const monBossSlime2 = makeBossSlime({ rage: false, pose: 'idle2' });
  const monBossSlimeWind = makeBossSlime({ rage: false, pose: 'wind' });
  const monBossSlimeTired = makeBossSlime({ rage: false, pose: 'tired' });
  const monBossSlimeRage = makeBossSlime({ rage: true, pose: 'idle' });
  const monBossSlimeRage2 = makeBossSlime({ rage: true, pose: 'idle2' });
  const monBossSlimeRageWind = makeBossSlime({ rage: true, pose: 'wind' });
  const monBossSlimeRageTired = makeBossSlime({ rage: true, pose: 'tired' });
  const monSlimeMinion = makeMinionSlime();
  const monBossBoar = makeBossBoar({ rage: false, pose: 'idle' });
  const monBossBoar2 = makeBossBoar({ rage: false, pose: 'idle2' });
  const monBossBoarWind = makeBossBoar({ rage: false, pose: 'wind' });
  const monBossBoarCharge = makeBossBoar({ rage: false, pose: 'charge' });
  const monBossBoarStun = makeBossBoar({ rage: false, pose: 'stun' });
  const monBossBoarQuake = makeBossBoar({ rage: false, pose: 'quake' });
  const monBossBoarRage = makeBossBoar({ rage: true, pose: 'idle' });
  const monBossBoarRage2 = makeBossBoar({ rage: true, pose: 'idle2' });
  const monBossBoarRageWind = makeBossBoar({ rage: true, pose: 'wind' });
  const monBossBoarRageCharge = makeBossBoar({ rage: true, pose: 'charge' });
  const monBossBoarRageStun = makeBossBoar({ rage: true, pose: 'stun' });
  const monBossBoarRageQuake = makeBossBoar({ rage: true, pose: 'quake' });
  const monBoarMinion = makeMinionBoar();
  const monTowerSlime = makeTowerSlime({ rage: false, pose: 'idle' });
  const monTowerSlime2 = makeTowerSlime({ rage: false, pose: 'idle2' });
  const monTowerSlimeWind = makeTowerSlime({ rage: false, pose: 'wind' });
  const monTowerSlimeTired = makeTowerSlime({ rage: false, pose: 'tired' });
  const monTowerSlimeRage = makeTowerSlime({ rage: true, pose: 'idle' });
  const monTowerSlimeRage2 = makeTowerSlime({ rage: true, pose: 'idle2' });
  const monTowerSlimeRageWind = makeTowerSlime({ rage: true, pose: 'wind' });
  const monTowerSlimeRageTired = makeTowerSlime({ rage: true, pose: 'tired' });
  const monTowerBoar = makeTowerBoar({ rage: false, pose: 'idle' });
  const monTowerBoar2 = makeTowerBoar({ rage: false, pose: 'idle2' });
  const monTowerBoarWind = makeTowerBoar({ rage: false, pose: 'wind' });
  const monTowerBoarCharge = makeTowerBoar({ rage: false, pose: 'charge' });
  const monTowerBoarStun = makeTowerBoar({ rage: false, pose: 'stun' });
  const monTowerBoarRage = makeTowerBoar({ rage: true, pose: 'idle' });
  const monTowerBoarRage2 = makeTowerBoar({ rage: true, pose: 'idle2' });
  const monTowerBoarRageWind = makeTowerBoar({ rage: true, pose: 'wind' });
  const monTowerBoarRageCharge = makeTowerBoar({ rage: true, pose: 'charge' });
  const monTowerBoarRageStun = makeTowerBoar({ rage: true, pose: 'stun' });
  const monGoblin = makeGoblin();
  const sumSkel = makeSkeleton('idle');
  const sumSkelW1 = makeSkeleton('walk1');
  const sumSkelW2 = makeSkeleton('walk2');
  const sumSkelAtk = makeSkeleton('attack');
  const potRed = makePotion('red', 0);
  const potRed1 = makePotion('red', 1);
  const potRed2 = makePotion('red', 2);
  const potRed3 = makePotion('red', 3);
  const potOrange = makePotion('orange', 0);
  const potOrange1 = makePotion('orange', 1);
  const potOrange2 = makePotion('orange', 2);
  const potOrange3 = makePotion('orange', 3);
  const potBlue = makePotion('blue', 0);

  const SPRITES = {
    knight: {
      idle:    makeKnight('idle'),
      idle2:   makeKnight('idle2'),
      ready:   makeKnight('ready'),
      walk1:   makeKnight('walk1'),
      walk2:   makeKnight('walk2'),
      walk3:   makeKnight('walk3'),
      walk4:   makeKnight('walk4'),
      attack:  knightSlam,
      attack1: makeKnight('attack1'),
      attack2: makeKnight('attack2'),
      attack3: makeKnight('attack3'),
      attack4: knightSlam,
      attack5: makeKnight('attack5'),
      attack6: makeKnight('attack6'),
      heavy1:  makeKnight('heavy1'),
      heavy2:  makeKnight('heavy2'),
      heavy3:  makeKnight('heavy3'),
      heavy4:  makeKnight('heavy4'),
      heavy5:  makeKnight('heavy5'),
      heavy6:  makeKnight('heavy6'),
      diag1:   makeKnight('diag1'),
      diag2:   makeKnight('diag2'),
      diag3:   makeKnight('diag3'),
      diag4:   makeKnight('diag4'),
      diag5:   makeKnight('diag5'),
      diag6:   makeKnight('diag6'),
      horiz1:  makeKnight('horiz1'),
      horiz2:  makeKnight('horiz2'),
      horiz3:  makeKnight('horiz3'),
      horiz4:  makeKnight('horiz4'),
      horiz5:  makeKnight('horiz5'),
      horiz6:  makeKnight('horiz6'),
      drink:   makeKnight('drink'),
    },
    archer: {
      idle:    makeArcher('idle'),
      idle2:   makeArcher('idle2'),
      ready:   makeArcher('ready'),
      walk1:   makeArcher('walk1'),
      walk2:   makeArcher('walk2'),
      walk3:   makeArcher('walk3'),
      walk4:   makeArcher('walk4'),
      attack:  archerDraw,
      attack1: makeArcher('attack1'),
      attack2: archerDraw,
      attack3: makeArcher('attack3'),
      attack4: makeArcher('attack4'),
      switch1: makeArcher('switch1'),
      switch2: makeArcher('switch2'),
      switch3: makeArcher('switch3'),
      switch4: makeArcher('switch4'),
      quick1:  makeArcher('quick1'),
      quick2:  makeArcher('quick2'),
      quick3:  makeArcher('quick3'),
      quick4:  makeArcher('quick4'),
      triple:  makeArcher('triple'),
    },
    mage: {
      idle:    makeMage('idle'),
      idle2:   makeMage('idle2'),
      ready:   makeMage('ready'),
      walk1:   makeMage('walk1'),
      walk2:   makeMage('walk2'),
      walk3:   makeMage('walk3'),
      walk4:   makeMage('walk4'),
      attack:  mageCast,
      attack1: makeMage('attack1'),
      attack2: mageCast,
      attack3: makeMage('attack3'),
      attack4: makeMage('attack4'),
      summon:  makeMage('summon'),
      summon2: makeMage('summon2'),
    },
    summons: {
      skeleton:       sumSkel,
      skeletonWalk1:  sumSkelW1,
      skeletonWalk2:  sumSkelW2,
      skeletonAttack: sumSkelAtk,
      wolf:           makeSummonedWolf(),
      golem:          makeStoneGolem(),
    },
    monsters: {
      slime:           monSlime,
      slime2:          monSlime2,
      wolf:            monWolf,
      wolfCharge:      monWolfCharge,
      wolf2:           monWolf2,
      wolf2Charge:     monWolf2Charge,
      wolfElite:       monWolfElite,
      wolfEliteCharge: monWolfEliteCharge,
      boar:            monBoar,
      boarCharge:      monBoarCharge,
      boarElite:       monBoarElite,
      boarEliteCharge: monBoarEliteCharge,
      bossSlime:       monBossSlime,
      bossSlime2:      monBossSlime2,
      bossSlimeWind:   monBossSlimeWind,
      bossSlimeTired:  monBossSlimeTired,
      bossSlimeRage:   monBossSlimeRage,
      bossSlimeRage2:  monBossSlimeRage2,
      bossSlimeRageWind: monBossSlimeRageWind,
      bossSlimeRageTired: monBossSlimeRageTired,
      slimeMinion:     monSlimeMinion,
      bossBoar:        monBossBoar,
      bossBoar2:       monBossBoar2,
      bossBoarWind:    monBossBoarWind,
      bossBoarCharge:  monBossBoarCharge,
      bossBoarStun:    monBossBoarStun,
      bossBoarQuake:   monBossBoarQuake,
      bossBoarRage:    monBossBoarRage,
      bossBoarRage2:   monBossBoarRage2,
      bossBoarRageWind: monBossBoarRageWind,
      bossBoarRageCharge: monBossBoarRageCharge,
      bossBoarRageStun: monBossBoarRageStun,
      bossBoarRageQuake: monBossBoarRageQuake,
      boarMinion:      monBoarMinion,
      towerSlime:      monTowerSlime,
      towerSlime2:     monTowerSlime2,
      towerSlimeWind:  monTowerSlimeWind,
      towerSlimeTired: monTowerSlimeTired,
      towerSlimeRage:  monTowerSlimeRage,
      towerSlimeRage2: monTowerSlimeRage2,
      towerSlimeRageWind: monTowerSlimeRageWind,
      towerSlimeRageTired: monTowerSlimeRageTired,
      towerBoar:       monTowerBoar,
      towerBoar2:      monTowerBoar2,
      towerBoarWind:   monTowerBoarWind,
      towerBoarCharge: monTowerBoarCharge,
      towerBoarStun:   monTowerBoarStun,
      towerBoarRage:   monTowerBoarRage,
      towerBoarRage2:  monTowerBoarRage2,
      towerBoarRageWind: monTowerBoarRageWind,
      towerBoarRageCharge: monTowerBoarRageCharge,
      towerBoarRageStun: monTowerBoarRageStun,
      goblin:          monGoblin,
    },
    white: {
      slime:           makeWhiteSilhouette(monSlime),
      slime2:          makeWhiteSilhouette(monSlime2),
      wolf:            makeWhiteSilhouette(monWolf),
      wolfCharge:      makeWhiteSilhouette(monWolfCharge),
      wolf2:           makeWhiteSilhouette(monWolf2),
      wolf2Charge:     makeWhiteSilhouette(monWolf2Charge),
      wolfElite:       makeWhiteSilhouette(monWolfElite),
      wolfEliteCharge: makeWhiteSilhouette(monWolfEliteCharge),
      boar:            makeWhiteSilhouette(monBoar),
      boarCharge:      makeWhiteSilhouette(monBoarCharge),
      boarElite:       makeWhiteSilhouette(monBoarElite),
      boarEliteCharge: makeWhiteSilhouette(monBoarEliteCharge),
      bossSlime:       makeWhiteSilhouette(monBossSlime),
      bossSlime2:      makeWhiteSilhouette(monBossSlime2),
      bossSlimeWind:   makeWhiteSilhouette(monBossSlimeWind),
      bossSlimeTired:  makeWhiteSilhouette(monBossSlimeTired),
      bossSlimeRage:   makeWhiteSilhouette(monBossSlimeRage),
      bossSlimeRage2:  makeWhiteSilhouette(monBossSlimeRage2),
      bossSlimeRageWind: makeWhiteSilhouette(monBossSlimeRageWind),
      bossSlimeRageTired: makeWhiteSilhouette(monBossSlimeRageTired),
      slimeMinion:     makeWhiteSilhouette(monSlimeMinion),
      bossBoar:        makeWhiteSilhouette(monBossBoar),
      bossBoar2:       makeWhiteSilhouette(monBossBoar2),
      bossBoarWind:    makeWhiteSilhouette(monBossBoarWind),
      bossBoarCharge:  makeWhiteSilhouette(monBossBoarCharge),
      bossBoarStun:    makeWhiteSilhouette(monBossBoarStun),
      bossBoarQuake:   makeWhiteSilhouette(monBossBoarQuake),
      bossBoarRage:    makeWhiteSilhouette(monBossBoarRage),
      bossBoarRage2:   makeWhiteSilhouette(monBossBoarRage2),
      bossBoarRageWind: makeWhiteSilhouette(monBossBoarRageWind),
      bossBoarRageCharge: makeWhiteSilhouette(monBossBoarRageCharge),
      bossBoarRageStun: makeWhiteSilhouette(monBossBoarRageStun),
      bossBoarRageQuake: makeWhiteSilhouette(monBossBoarRageQuake),
      boarMinion:      makeWhiteSilhouette(monBoarMinion),
      towerSlime:      makeWhiteSilhouette(monTowerSlime),
      towerSlime2:     makeWhiteSilhouette(monTowerSlime2),
      towerSlimeWind:  makeWhiteSilhouette(monTowerSlimeWind),
      towerSlimeTired: makeWhiteSilhouette(monTowerSlimeTired),
      towerSlimeRage:  makeWhiteSilhouette(monTowerSlimeRage),
      towerSlimeRage2: makeWhiteSilhouette(monTowerSlimeRage2),
      towerSlimeRageWind: makeWhiteSilhouette(monTowerSlimeRageWind),
      towerSlimeRageTired: makeWhiteSilhouette(monTowerSlimeRageTired),
      towerBoar:       makeWhiteSilhouette(monTowerBoar),
      towerBoar2:      makeWhiteSilhouette(monTowerBoar2),
      towerBoarWind:   makeWhiteSilhouette(monTowerBoarWind),
      towerBoarCharge: makeWhiteSilhouette(monTowerBoarCharge),
      towerBoarStun:   makeWhiteSilhouette(monTowerBoarStun),
      towerBoarRage:   makeWhiteSilhouette(monTowerBoarRage),
      towerBoarRage2:  makeWhiteSilhouette(monTowerBoarRage2),
      towerBoarRageWind: makeWhiteSilhouette(monTowerBoarRageWind),
      towerBoarRageCharge: makeWhiteSilhouette(monTowerBoarRageCharge),
      towerBoarRageStun: makeWhiteSilhouette(monTowerBoarRageStun),
      goblin:          makeWhiteSilhouette(monGoblin),
      skeleton:        makeWhiteSilhouette(sumSkel),
      skeletonWalk1:   makeWhiteSilhouette(sumSkelW1),
      skeletonWalk2:   makeWhiteSilhouette(sumSkelW2),
      skeletonAttack:  makeWhiteSilhouette(sumSkelAtk),
    },
    hitBright: {
      slime:           makeHitBright(monSlime, 0.50),
      slime2:          makeHitBright(monSlime2, 0.50),
      wolf:            makeHitBright(monWolf, 0.50),
      wolfCharge:      makeHitBright(monWolfCharge, 0.50),
      wolf2:           makeHitBright(monWolf2, 0.50),
      wolf2Charge:     makeHitBright(monWolf2Charge, 0.50),
      wolfElite:       makeHitBright(monWolfElite, 0.50),
      wolfEliteCharge: makeHitBright(monWolfEliteCharge, 0.50),
      boar:            makeHitBright(monBoar, 0.50),
      boarCharge:      makeHitBright(monBoarCharge, 0.50),
      boarElite:       makeHitBright(monBoarElite, 0.50),
      boarEliteCharge: makeHitBright(monBoarEliteCharge, 0.50),
      bossSlime:       makeHitBright(monBossSlime, 0.45),
      bossSlime2:      makeHitBright(monBossSlime2, 0.45),
      bossSlimeWind:   makeHitBright(monBossSlimeWind, 0.45),
      bossSlimeTired:  makeHitBright(monBossSlimeTired, 0.45),
      bossSlimeRage:   makeHitBright(monBossSlimeRage, 0.45),
      bossSlimeRage2:  makeHitBright(monBossSlimeRage2, 0.45),
      bossSlimeRageWind: makeHitBright(monBossSlimeRageWind, 0.45),
      bossSlimeRageTired: makeHitBright(monBossSlimeRageTired, 0.45),
      slimeMinion:     makeHitBright(monSlimeMinion, 0.50),
      bossBoar:        makeHitBright(monBossBoar, 0.45),
      bossBoar2:       makeHitBright(monBossBoar2, 0.45),
      bossBoarWind:    makeHitBright(monBossBoarWind, 0.45),
      bossBoarCharge:  makeHitBright(monBossBoarCharge, 0.45),
      bossBoarStun:    makeHitBright(monBossBoarStun, 0.45),
      bossBoarQuake:   makeHitBright(monBossBoarQuake, 0.45),
      bossBoarRage:    makeHitBright(monBossBoarRage, 0.45),
      bossBoarRage2:   makeHitBright(monBossBoarRage2, 0.45),
      bossBoarRageWind: makeHitBright(monBossBoarRageWind, 0.45),
      bossBoarRageCharge: makeHitBright(monBossBoarRageCharge, 0.45),
      bossBoarRageStun: makeHitBright(monBossBoarRageStun, 0.45),
      bossBoarRageQuake: makeHitBright(monBossBoarRageQuake, 0.45),
      boarMinion:      makeHitBright(monBoarMinion, 0.50),
      towerSlime:      makeHitBright(monTowerSlime, 0.45),
      towerSlime2:     makeHitBright(monTowerSlime2, 0.45),
      towerSlimeWind:  makeHitBright(monTowerSlimeWind, 0.45),
      towerSlimeTired: makeHitBright(monTowerSlimeTired, 0.45),
      towerSlimeRage:  makeHitBright(monTowerSlimeRage, 0.45),
      towerSlimeRage2: makeHitBright(monTowerSlimeRage2, 0.45),
      towerSlimeRageWind: makeHitBright(monTowerSlimeRageWind, 0.45),
      towerSlimeRageTired: makeHitBright(monTowerSlimeRageTired, 0.45),
      towerBoar:       makeHitBright(monTowerBoar, 0.45),
      towerBoar2:      makeHitBright(monTowerBoar2, 0.45),
      towerBoarWind:   makeHitBright(monTowerBoarWind, 0.45),
      towerBoarCharge: makeHitBright(monTowerBoarCharge, 0.45),
      towerBoarStun:   makeHitBright(monTowerBoarStun, 0.45),
      towerBoarRage:   makeHitBright(monTowerBoarRage, 0.45),
      towerBoarRage2:  makeHitBright(monTowerBoarRage2, 0.45),
      towerBoarRageWind: makeHitBright(monTowerBoarRageWind, 0.45),
      towerBoarRageCharge: makeHitBright(monTowerBoarRageCharge, 0.45),
      towerBoarRageStun: makeHitBright(monTowerBoarRageStun, 0.45),
      goblin:          makeHitBright(monGoblin, 0.50),
      skeleton:        makeHitBright(sumSkel, 0.50),
      skeletonWalk1:   makeHitBright(sumSkelW1, 0.50),
      skeletonWalk2:   makeHitBright(sumSkelW2, 0.50),
      skeletonAttack:  makeHitBright(sumSkelAtk, 0.50),
    },
    potions: {
      red:     potRed,
      red0:    potRed,
      red1:    potRed1,
      red2:    potRed2,
      red3:    potRed3,
      orange:  potOrange,
      orange0: potOrange,
      orange1: potOrange1,
      orange2: potOrange2,
      orange3: potOrange3,
      clear:   makePotion('clear'),
      blue:    potBlue,
      green:   makePotion('green'),
    },
    potionDrain: {
      red:     [potRed, makeDrainedPotion(potRed, 0.45), makeDrainedPotion(potRed, 0.85)],
      red0:    [potRed, makeDrainedPotion(potRed, 0.45), makeDrainedPotion(potRed, 0.85)],
      red1:    [potRed1, makeDrainedPotion(potRed1, 0.45), makeDrainedPotion(potRed1, 0.85)],
      red2:    [potRed2, makeDrainedPotion(potRed2, 0.45), makeDrainedPotion(potRed2, 0.85)],
      red3:    [potRed3, makeDrainedPotion(potRed3, 0.45), makeDrainedPotion(potRed3, 0.85)],
      orange:  [potOrange, makeDrainedPotion(potOrange, 0.45), makeDrainedPotion(potOrange, 0.85)],
      orange0: [potOrange, makeDrainedPotion(potOrange, 0.45), makeDrainedPotion(potOrange, 0.85)],
      orange1: [potOrange1, makeDrainedPotion(potOrange1, 0.45), makeDrainedPotion(potOrange1, 0.85)],
      orange2: [potOrange2, makeDrainedPotion(potOrange2, 0.45), makeDrainedPotion(potOrange2, 0.85)],
      orange3: [potOrange3, makeDrainedPotion(potOrange3, 0.45), makeDrainedPotion(potOrange3, 0.85)],
      blue:    [potBlue, makeDrainedPotion(potBlue, 0.45), makeDrainedPotion(potBlue, 0.85)],
    },
    icons: {
      gold:     makeUiIcon('gold'),
      jelly:    makeUiIcon('jelly'),
      fang:     makeUiIcon('fang'),
      conc:     makeUiIcon('conc'),
      combo:    makeUiIcon('combo'),
      bag:      makeUiIcon('bag'),
      cauldron: makeUiIcon('cauldron'),
      token:    makeUiIcon('token'),
      token2:   makeUiIcon('token2'),
      crown:    makeUiIcon('crown'),
      tuskCrown: makeUiIcon('tuskCrown'),
      essence:  makeUiIcon('essence'),
      ore:      makeUiIcon('ore'),
      essenceCrown: makeUiIcon('essenceCrown'),
      oreTusk:  makeUiIcon('oreTusk'),
      lock:     makeUiIcon('lock'),
      star:     makeUiIcon('star'),
      reg1:     makeUiIcon('reg1'),
      reg1h:    makeUiIcon('reg1h'),
      reg2:     makeUiIcon('reg2'),
      regPass:  makeUiIcon('regPass'),
      walkPath: makeUiIcon('walkPath'),
      trophyFlag1: makeUiIcon('trophyFlag1'),
      trophyFlag2: makeUiIcon('trophyFlag2'),
    },
    buildings: {
      bench:  [[makeBench(0, 0)],  [makeBench(1, 0), makeBench(1, 1)],   [makeBench(2, 0), makeBench(2, 1)]],
      shop:   [[makeShop(0, 0)],   [makeShop(1, 0), makeShop(1, 1)],     [makeShop(2, 0), makeShop(2, 1)]],
      smithy: [[makeSmithy(0, 0)], [makeSmithy(1, 0), makeSmithy(1, 1)], [makeSmithy(2, 0), makeSmithy(2, 1)]],
      tower:  [[makeTower(0, 0)],  [makeTower(1, 0), makeTower(1, 1)],   [makeTower(2, 0), makeTower(2, 1)]],
    },
    buildings2: {
      bench:  [[remapBuildingForR2(makeBench(0, 0))],  [remapBuildingForR2(makeBench(1, 0)), remapBuildingForR2(makeBench(1, 1))],   [remapBuildingForR2(makeBench(2, 0)), remapBuildingForR2(makeBench(2, 1))]],
      shop:   [[remapBuildingForR2(makeShop(0, 0))],   [remapBuildingForR2(makeShop(1, 0)), remapBuildingForR2(makeShop(1, 1))],     [remapBuildingForR2(makeShop(2, 0)), remapBuildingForR2(makeShop(2, 1))]],
      smithy: [[remapBuildingForR2(makeSmithy(0, 0))], [remapBuildingForR2(makeSmithy(1, 0)), remapBuildingForR2(makeSmithy(1, 1))], [remapBuildingForR2(makeSmithy(2, 0)), remapBuildingForR2(makeSmithy(2, 1))]],
      tower:  [[remapBuildingForR2(makeTower(0, 0))],  [remapBuildingForR2(makeTower(1, 0)), remapBuildingForR2(makeTower(1, 1))],   [remapBuildingForR2(makeTower(2, 0)), remapBuildingForR2(makeTower(2, 1))]],
    },
    npcs: {
      potion: [makeTownNpc('potion', 0, false), makeTownNpc('potion', 1, false)],
      alch:   [makeTownNpc('alch', 0, false),   makeTownNpc('alch', 1, false)],
      smith:  [makeTownNpc('smith', 0, false),  makeTownNpc('smith', 1, false)],
      guard:  [makeTownNpc('guard', 0, false),  makeTownNpc('guard', 1, false)],
      coach:  [makeTownNpc('coach', 0, false),  makeTownNpc('coach', 1, false)],
    },
    npcs2: {
      potion: [makeTownNpc('potion', 0, true), makeTownNpc('potion', 1, true)],
      alch:   [makeTownNpc('alch', 0, true),   makeTownNpc('alch', 1, true)],
      smith:  [makeTownNpc('smith', 0, true),  makeTownNpc('smith', 1, true)],
      guard:  [makeTownNpc('guard', 0, true),  makeTownNpc('guard', 1, true)],
      coach:  [makeTownNpc('coach', 0, true),  makeTownNpc('coach', 1, true)],
    },
    npcIcons: {
      shop:    makeNpcIcon('shop'),
      alchemy: makeNpcIcon('alchemy'),
      build:   makeNpcIcon('build'),
      guard:   makeNpcIcon('guard'),
      travel:  makeNpcIcon('travel'),
      stages:  makeNpcIcon('stages'),
      tower:   makeNpcIcon('tower'),
      pass:    makeNpcIcon('pass'),
    },
    props: {
      cauldron1: makeCauldron(0),
      cauldron2: makeCauldron(1),
      bossCrown: makeBossCrown(),
      essenceCrown: makeEssenceCrown(),
      bossBrokenTusk: makeBrokenTusk(true),
      bossBrokenTusk2: makeBrokenTusk(false),
      towerRuins: makeTowerRuins(false),
      towerRuins2: makeTowerRuins(true),
      towerClosed1: makeTowerEntrance(false, false),
      towerOpen1: makeTowerEntrance(false, true),
      towerClosed2: makeTowerEntrance(true, false),
      towerOpen2: makeTowerEntrance(true, true),
      signpost:  makeSignpost(false),
      signpost2: makeSignpost(true),
      passGateWest: makePassGate(false),
      passGateEast: makePassGate(true),
      townPassClosed1: makeTownPassGate(false, false),
      townPassOpen1: makeTownPassGate(false, true),
      townPassClosed2: makeTownPassGate(true, false),
      townPassOpen2: makeTownPassGate(true, true),
      passBanner: makePassBanner(),
      passStake: makePassStake(),
      passSign: makePassBattleSign(),
      hardFlag1: [0, 1, 2, 3].map((f) => makeHardTrophyFlag(1, f)),
      hardFlag2: [0, 1, 2, 3].map((f) => makeHardTrophyFlag(2, f)),
      // v0.21a 마을 맵 · 필드 전초기지 신규 소품
      fountain1: [
        [makeTownFountain(0, 0, false), makeTownFountain(0, 1, false)],
        [makeTownFountain(1, 0, false), makeTownFountain(1, 1, false)],
        [makeTownFountain(2, 0, false), makeTownFountain(2, 1, false)],
      ],
      fountain2: [
        [makeTownFountain(0, 0, true), makeTownFountain(0, 1, true)],
        [makeTownFountain(1, 0, true), makeTownFountain(1, 1, true)],
        [makeTownFountain(2, 0, true), makeTownFountain(2, 1, true)],
      ],
      questBoard1:    [makeQuestBoard(0, false), makeQuestBoard(1, false)],
      questBoard2:    [makeQuestBoard(0, true),  makeQuestBoard(1, true)],
      potionStall1:   [makePotionStall(0, false), makePotionStall(1, false)],
      potionStall2:   [makePotionStall(0, true),  makePotionStall(1, true)],
      coachCart1:     [makeCoachCart(0, false), makeCoachCart(1, false)],
      coachCart2:     [makeCoachCart(0, true),  makeCoachCart(1, true)],
      townSouthGate1: makeTownSouthGate(false),
      townSouthGate2: makeTownSouthGate(true),
      fieldGate1:     makeFieldOutpostGate(false),
      fieldGate2:     makeFieldOutpostGate(true),
      supplyCart1:    makeSupplyCart(false),
      supplyCart2:    makeSupplyCart(true),
      townTree1:      makeTownDeco('tree', false),
      townTree2:      makeTownDeco('tree', true),
      townLamp1:      makeTownDeco('lamp', false),
      townLamp2:      makeTownDeco('lamp', true),
      townPlanter1:   makeTownDeco('planter', false),
      townPlanter2:   makeTownDeco('planter', true),
      // v0.22 바람 고개 길목 관문 · 랜드마크 · 가장자리 바위/나무
      linkGateClosed: makeLinkGate(false),
      linkGateOpen:   makeLinkGate(true),
      linkSign:       makeLinkSign(),
      linkWagon:      makeLinkWagon(),
      linkBigTree:    makeLinkBigTree(),
      linkMilestone:  makeLinkMilestone(),
      linkCairn:      makeLinkCairn(),
      linkBoulder1:   makeLinkBoulder(false),
      linkBoulder2:   makeLinkBoulder(true),
      linkTree1:      makeLinkTree(false),
      linkTree2:      makeLinkTree(true),
    },
    tiles: {
      grass:      makeTile('grass', 1),
      flowers:    makeTile('flowers', 2),
      dirt:       makeTile('dirt', 3),
      cobble:     makeTile('cobble', 4),
      tallgrass:  makeTile('tallgrass', 5),
      water:      makeTile('water', 6),
      grass2:     makeTile('grass2', 11),
      flowers2:   makeTile('flowers2', 12),
      dirt2:      makeTile('dirt2', 13),
      tallgrass2: makeTile('tallgrass2', 15),
      rocky2:     makeTile('rocky2', 17),
      ashGrass:   makeTile('ashGrass', 21),
      ashDry:     makeTile('ashDry', 22),
      ashRock:    makeTile('ashRock', 23),
      ashCrack:   makeTile('ashCrack', 24),
      ashDirt:    makeTile('ashDirt', 25),
      ashCobble:  makeTile('ashCobble', 26),
      ashWater:   makeTile('ashWater', 27),
      passMidA:   makeTile('passMidA', 41),
      passMidB:   makeTile('passMidB', 42),
      passDirtMid:makeTile('passDirtMid', 43),
      tfloor:     makeTile('tfloor', 31),
      tfloorB:    makeTile('tfloorB', 32),
      tfloor2:    makeTile('tfloor2', 33),
      tfloor2B:   makeTile('tfloor2B', 34),
      townRoad:        makeTile('townRoad', 51),
      townRoad2:       makeTile('townRoad2', 52),
      townPlaza:       makeTile('townPlaza', 53),
      townPlaza2:      makeTile('townPlaza2', 54),
      townAlley:       makeTile('townAlley', 55),
      townAlley2:      makeTile('townAlley2', 56),
      townYard:        makeTile('townYard', 57),
      townYardFlower:  makeTile('townYardFlower', 58),
      townYard2:       makeTile('townYard2', 59),
      townYardRock2:   makeTile('townYardRock2', 60),
      townPad:         makeTile('townPad', 61),
      townPad2:        makeTile('townPad2', 62),
      townGateFloor:   makeTile('townGateFloor', 63),
      townGateFloor2:  makeTile('townGateFloor2', 64),
      townWallBack1:   makeTownWall(false, 'back'),
      townWallBack2:   makeTownWall(true, 'back'),
      townWallPillar1: makeTownWall(false, 'pillar'),
      townWallPillar2: makeTownWall(true, 'pillar'),
      townWallFront1:  makeTownWall(false, 'front'),
      townWallFront2:  makeTownWall(true, 'front'),
      wall:       makeTowerWall(false, 'wall'),
      wall2:      makeTowerWall(true, 'wall'),
      wallPillar: makeTowerWall(false, 'pillar'),
      wallPillar2: makeTowerWall(true, 'pillar'),
      wallCurb:   makeTowerWall(false, 'curb'),
      wallCurb2:  makeTowerWall(true, 'curb'),
      cliffWest:      makePassCliff('west', 'cliff'),
      cliffMid:       makePassCliff('mid', 'cliff'),
      cliffEast:      makePassCliff('east', 'cliff'),
      cliffCurbWest:  makePassCliff('west', 'curb'),
      cliffCurbMid:   makePassCliff('mid', 'curb'),
      cliffCurbEast:  makePassCliff('east', 'curb'),
      // v0.22 바람 고개 길목 전용 낮은 바위 턱·비탈 타일 (CH_TOP=48 안전)
      linkCurbWest:   makeLinkLedge('west', 'curb'),
      linkCurbMid:    makeLinkLedge('mid', 'curb'),
      linkSlopeWest:  makeLinkLedge('west', 'slope'),
      linkSlopeMid:   makeLinkLedge('mid', 'slope'),
    },
  };
  return { P, SPRITES, Pix, hash2, canvasFont, isPixelText, drawPixelText };
})();
