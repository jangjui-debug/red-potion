// 붉은 물약 — 본부 모험가 칸의 작은 실시간 화면(v2.22, 형 요청). 쿼터뷰 땅이 옆으로 흐르고, 모험가(파티면 파티원까지 줄지어)가
//   걸어가다 몹을 만나면 싸운다. 몹은 그 모험가 엔진(보는 화면 또는 백그라운드)이 알려 주는 실제 처치 수가 오를 때 쓰러진다.
//   귀환·채비 중이면 마을, 쓰러지면 쓰러진 모습. 스팀용 '작은 줄 보기'도 이 그림을 그대로 쓴다.
(() => {
  'use strict';
  if (window.gfxPreview || window.SIM_WORKER) return;
  const W = 320, H = 84, GROUND = 70, HERO_X = 150, FPS = 12;
  // 실제 게임 그림: 바닥은 PIXEL_ENV 들판 타일(땅마다 그 땅에서 쓰는 바닥), 뒤 소품은 그 땅 맵 끝 꾸밈 표(FIELD_RIMS), 몹은 그 땅 몹 표.
  const FLOOR = { basin: ['grass', 'clover', 'grass', 'flowers'], steppe: ['short_grass', 'grass', 'meadow_detail', 'grass'], 2: ['ash', 'ash_stubble', 'gravel_grass'],
    plateau: ['gravel_grass', 'ash_stubble', 'scree'], waste: ['orcland', 'trampled', 'orc_detail'], taiga: ['snow:sand', 'snow:wet_sand', 'snow:short_grass'],
    ice: ['snow:sand', 'snow:dirt', 'snow:wet_sand'], swamp: ['wet_mud', 'reed_mud', 'moss_grass', 'puddle_detail'], canyon: ['orcland', 'scree', 'dry_mud'],
    volcano: ['ash', 'ash_cracks', 'red_cracks', 'scorched'], jungle: ['moss_grass', 'leaf_litter', 'grass', 'clover'], desert: ['sand', 'wet_sand', 'sand'], saltflat: ['sand', 'wet_sand', 'sand', 'wet_sand'], monolith: ['grass_dark', 'mist_moss', 'moss_flags', 'moss_grass'], skyridge: ['short_grass', 'gravel_grass', 'snow:short_grass'], siege_camp: ['ash', 'ash_cracks', 'scorched'], iron_ridge: ['ash', 'ash_cracks', 'scorched', 'ash'], skull_strait: ['snow:sand', 'snow:dirt', 'snow:wet_sand'], black_tide: ['wet_mud', 'reed_mud', 'puddle_detail'] };
  const PATH = { basin: 'road', steppe: 'wheel_ruts', taiga: 'ice:wheel_ruts', ice: 'ice:road', canyon: 'trail:gravel_road', desert: 'dry_mud', swamp: 'stepping', volcano: 'gravel_road', jungle: 'dry_mud', saltflat: 'wet_sand', monolith: 'moss_flags', skyridge: 'ice:gravel_road', iron_ridge: 'ice:gravel_road', siege_camp: 'gravel_road', skull_strait: 'ice:road', black_tide: 'stepping', waste: 'trampled', plateau: 'gravel_road' };
  const BASIN_FLORA = ['props/broadleaf', 'props/bush_0', 'props/broadleaf_v1', 'props/rock_1', 'props/bush_1', 'props/birch'];
  const MON_TABLE = { basin: 'MONSTERS', steppe: 'STEPPE_MONSTERS', plateau: 'ASH_MONSTERS', 2: 'ASH_MONSTERS', swamp: 'SWAMP_MONSTERS', taiga: 'TAIGA_MONSTERS', waste: 'WASTE_MONSTERS',
    desert: 'DESERT_MONSTERS', canyon: 'CANYON_MONSTERS', volcano: 'VOLCANO_MONSTERS', ice: 'ICE_MONSTERS', jungle: 'JUNGLE_MONSTERS', saltflat: 'SALT_MONSTERS', monolith: 'MONOLITH_MONSTERS', skyridge: 'SKYRIDGE_MONSTERS', iron_ridge: 'IRON_RIDGE_MONSTERS', siege_camp: 'IRON_RIDGE_MONSTERS', skull_strait: 'SKULL_STRAIT_MONSTERS', black_tide: 'BLACK_TIDE_MONSTERS' };
  const FOE_ANY = ['goblin', 'rockGob', 'wolf', 'boar', 'slime'];
  const foeCache = {};
  function foesOf(land) {   // 그 땅 몹 표에서 그림이 있는 보통 몹만
    if (foeCache[land]) return foeCache[land];
    const table = window.DATA?.[MON_TABLE[land] || 'MONSTERS'] || {}, D8 = window.DIR8, out = [];
    for (const [k, d] of Object.entries(table)) {
      if (!d || d.boss || d.dungeonBoss || d.bossProp || d.supplyCart || /king|chief|boss|giant|colossus/i.test(k)) continue;
      const unit = D8?.UNITS?.[k] ? k : d.sprite;
      if (unit && D8?.UNITS?.[unit] && !out.includes(unit)) out.push(unit);
    }
    return foeCache[land] = out.length ? out.slice(0, 8) : FOE_ANY;
  }
  const hash = n => { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const scenes = new Map();
  let rnd = 1;
  const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;

  function unitFor(a, act) {
    const D8 = window.DIR8; if (!D8) return null;
    const cls = a.cls === 'archer' ? 'archer' : a.cls, g = a.gender === 'female' ? 'female' : 'male', ls = a.look?.shape | 0;
    try {
      const sfx = { 1: 'B', 2: 'C' }[ls];
      const shapeCls = ls > 0 && sfx && !D8.UNITS[cls + sfx] && D8.UNITS[cls + 'S' + sfx] ? cls + 'S' : cls;
      return D8.shapeUnit(D8.genderUnit(D8.heroUnit(shapeCls, g, act), g, act), ls, act);
    } catch { return cls; }
  }
  function frames(kind, act) { return window.DIR8?.unitActs(kind)?.[act]?.n || 1; }
  function drawUnit(ctx, kind, act, sec, t, x, y, look, once) {
    const D8 = window.DIR8; if (!D8 || !kind) return;
    const n = frames(kind, act), f = once ? Math.min(n - 1, Math.floor(t * FPS)) : Math.floor(t * FPS) % n;
    const a2 = D8.has(kind, act) ? act : 'idle', dye = look ? D8.heroDye(look.cloth | 0, look.metal | 0) : null;
    // v2.39h 새 화풍 그림은 옛 그림보다 2배쯤 커서 작은 현황판 칸에서 머리가 잘렸다 → 절반으로 줄여 그린다
    if (D8.frameInfo(kind, a2, sec, f)?.astra) { ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(.5, .5); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; D8.draw(ctx, kind, a2, sec, f, 0, 0, 0, dye); ctx.restore(); return; }
    D8.draw(ctx, kind, a2, sec, f, Math.round(x), Math.round(y), 0, dye);
  }

  function scene(id) {
    let s = scenes.get(id);
    if (!s) {
      const cv = document.createElement('canvas');
      cv.width = W; cv.height = H; cv.className = 'hq-live-cv';
      s = { id, cv, ctx: cv.getContext('2d'), t: 0, scroll: 0, foes: [], kills: null, fightT: 0, spawnIn: 0, floats: [] };
      scenes.set(id, s);
    }
    return s;
  }
  function mount(root) {   // 본부 화면을 새로 그릴 때마다 자리표시에 같은 캔버스를 다시 꽂는다
    for (const el of root.querySelectorAll('[data-live]')) el.appendChild(scene(el.dataset.live).cv);
  }

  // v2.33a 최적화: 바닥·소품은 땅마다 한 번만 긴 띠(PERIOD 폭)로 구워 두고, 매 프레임은 띠를 밀어 두 번 찍기만 한다.
  const PERIOD = 1024, groundCache = new Map();
  function ground(ctx, land, scroll, town, cave) {
    const key = land + '|' + (town ? 1 : 0) + (cave ? 1 : 0);
    let g = groundCache.get(key);
    if (!g) {
      const c = document.createElement('canvas'); c.width = PERIOD + W; c.height = H;
      const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
      const ok = paintGround(x, land, town, cave, PERIOD + W);
      g = { c, ok, again: performance.now() + 2500 }; if (ok) { groundCache.set(key, g); if (groundCache.size > 16) groundCache.delete(groundCache.keys().next().value); }
    } else if (g.again && performance.now() > g.again) { g.again = 0; const x = g.c.getContext('2d'); x.clearRect(0, 0, g.c.width, H); paintGround(x, land, town, cave, PERIOD + W); }   // 소품 그림이 늦게 오면 한 번 더 굽기
    const off = ((scroll % PERIOD) + PERIOD) % PERIOD;
    ctx.drawImage(g.c, off, 0, W, H, 0, 0, W, H);
  }
  function paintGround(ctx, land, town, cave, WIDTH) {   // 주기 PERIOD로 되풀이되는 바닥(열 번호를 PERIOD/64로 감아서)
    const scroll = 0, W = WIDTH, COLS = PERIOD / 64;
    const PX = window.PIXEL_ENV, kinds = cave ? ['scree', 'gravel_road', 'dry_mud'] : town ? ['cobble', 'plaza', 'cobble'] : (FLOOR[land] || FLOOR.basin), path = cave ? 'gravel_road' : town ? 'plaza' : (PATH[land] || 'dirt');
    ctx.fillStyle = '#1a1f24'; ctx.fillRect(0, 0, W, H);
    // 쿼터뷰 마름모 타일 64×32(게임과 같은 크기), 옆으로 흐름. 가운데 줄은 길.
    const tw = 64, th = 32, off = ((scroll % tw) + tw) % tw, base = Math.floor(scroll / tw);
    let drew = false;
    for (let row = 0; row < 6; row++) {
      const y = 6 + row * th / 2;
      for (let i = -1; i < W / tw + 2; i++) {
        const x = i * tw - off + (row % 2 ? tw / 2 : 0), col = (((i + base) % COLS) + COLS) % COLS, r = hash(col * 31 + row * 977 + 7);
        const kind = row === 4 || row === 3 && r < .4 ? path : kinds[Math.floor(r * kinds.length)];
        if (PX?.fieldTile(ctx, kind, Math.floor(hash(col * 7 + row) * 8), x, y)) drew = true;
      }
    }
    if (!drew) { ctx.fillStyle = '#4c7a3a'; ctx.fillRect(0, 20, W, H - 20); }
    if (cave) { ctx.fillStyle = 'rgba(8,6,12,.5)'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#0d0b10'; ctx.fillRect(0, 0, W, 14); }   // 던전: 어둡게, 위는 바위 천장
    if (!town && !cave && PX) {   // 뒤쪽 소품(나무·바위·풀) — 그 땅 맵 끝 꾸밈 표
      const flora = window.LAND_THEMES?.FIELD_RIMS?.[land]?.flora || BASIN_FLORA;
      const step = 64, NF = PERIOD / step;
      for (let i = -1; i < W / step + 2; i++) {
        const k = ((i % NF) + NF) % NF, r = hash(k * 131 + 3);
        if (r < .45) PX.draw(ctx, flora[Math.floor(hash(k * 17) * flora.length)], i * step + r * 20, 40 + r * 6);
      }
    }
    if (town) {   // 마을: 집 몇 채(띠 주기마다 되풀이)
      for (let rep = 0; rep * PERIOD < W; rep++) for (const [x0, w, h, col] of [[18, 40, 26, '#8a5a3c'], [250, 46, 30, '#6a4a3a'], [200, 30, 20, '#7a5a44'], [610, 40, 24, '#7a5a44'], [820, 44, 28, '#8a5a3c']]) { const x = x0 + rep * PERIOD;
        ctx.fillStyle = col; ctx.fillRect(x, 26 - h + 14, w, h);
        ctx.fillStyle = '#4a2e24'; ctx.beginPath(); ctx.moveTo(x - 4, 26 - h + 14); ctx.lineTo(x + w / 2, 26 - h); ctx.lineTo(x + w + 4, 26 - h + 14); ctx.fill();
      }
    }
    return drew;
  }

  // info: {cls,gender,look, land, mode, live:{act,foes:[[kind,sprite]],n,cave,town}, kills, hp, maxhp, party, label}
  //   live.act(엔진이 1초마다 알려 줌): fight·walk·town·townWalk·recall·boss·idle·dead → 그대로 그린다.
  const ACT_LABEL = { fight: '싸우는 중', walk: '이동 중', town: '마을', townWalk: '마을', recall: '귀환 주문', boss: '보스전!', idle: '', dead: '쓰러짐' };
  function unitOf(pair, land) {
    const U = window.DIR8?.UNITS || {};
    if (pair && U[pair[0]]) return pair[0];
    if (pair && U[pair[1]]) return pair[1];
    const k = foesOf(land); return k[0];
  }
  function step(s, info, dt) {
    s.t += dt;
    const ctx = s.ctx, L = info.live;
    let act = info.mode === 'dead' ? 'dead' : info.mode === 'rest' ? 'idle' : L ? L.act : info.mode === 'hunt' ? 'fight' : info.mode === 'town' ? 'town' : 'idle';
    // 1초 알림 사이 깜빡임 막기: 싸움은 최소 0.8초 이어 보인다
    if (act === 'fight' || act === 'boss') s.fightUntil = s.t + .8; else if (s.fightUntil > s.t && act !== 'dead' && act !== 'town') act = s.lastAct === 'boss' ? 'boss' : 'fight';
    s.lastAct = act;
    const fightLike = act === 'fight' || act === 'boss', town = act === 'town' || act === 'townWalk' || act === 'recall' && L?.town, cave = !!L?.cave;
    const speed = act === 'walk' ? 40 : act === 'townWalk' ? 16 : 0;
    if (s.kills == null) s.kills = info.kills || 0;
    let newKills = Math.max(0, (info.kills || 0) - s.kills); s.kills = info.kills || 0;
    // 몹: 싸울 때만, 실제 붙은 수(최대 4)와 종류로
    const want = fightLike ? (act === 'boss' ? 1 : Math.max(1, Math.min(4, L ? L.n : 2))) : 0;
    const kinds = L?.foes?.length ? L.foes.map(f => unitOf(f, info.land)) : foesOf(info.land);
    let alive = s.foes.filter(f => !f.dieT && !f.leave);
    if (alive.length < want) {
      s.spawnIn = (s.spawnIn || 0) - dt;
      if (s.spawnIn <= 0) {
        const i = alive.length;
        s.foes.push({ x: W + 10, y: GROUND - 3 + (i % 2 ? 7 : 0) + rand() * 3, kind: kinds[i % kinds.length], t: rand(), slot: i, big: act === 'boss' });
        s.spawnIn = .25;
      }
    }
    if (!fightLike) for (const f of alive) f.leave = true;   // 싸움이 끝났는데 남은 몹은 화면 밖으로
    alive = s.foes.filter(f => !f.dieT && !f.leave);
    if (s.scroll == null) s.scroll = 0;
    s.scroll += speed * dt;
    for (const f of s.foes) {
      if (f.dieT) { f.x -= speed * dt; continue; }
      if (f.leave) { f.x += 60 * dt; continue; }
      const stand = HERO_X + 30 + (f.slot || 0) * 15 + (f.big ? 12 : 0);
      if (f.x > stand) f.x = Math.max(stand, f.x - 90 * dt);
    }
    while (newKills-- > 0) {
      const f = s.foes.filter(f => !f.dieT && !f.leave).sort((a, b) => a.x - b.x)[0];
      if (!f) break;
      f.dieT = s.t; s.floats.push({ x: f.x, y: f.y - 40, t: s.t, text: '+1' });
    }
    if (s.dropSeq == null) s.dropSeq = info.dropSeq || 0;
    if ((info.dropSeq || 0) > s.dropSeq) {   // 좋은 드랍: 막 쓰러진 몹 자리(없으면 앞쪽)에 빛기둥 3초
      s.dropSeq = info.dropSeq;
      const f = s.foes.filter(f => f.dieT).sort((a, b) => b.dieT - a.dieT)[0];
      s.beams = [...(s.beams || []), { x: f ? f.x : HERO_X + 30, y: f ? f.y : GROUND, t: s.t, c: info.dropGrade === 'radiant' ? '#C77DFF' : '#50FA7B' }];
    }
    // v2.33a 현장감: 대원마다 실제 체력이 줄면 번쩍, 물약을 마시면 붉은 방울, 레벨이 오르면 금빛 고리, 좋은 장비면 그 대원 앞 빛기둥
    const team0 = [info, ...(info.party || [])];
    s.mem ||= [];
    team0.forEach((m, i) => {
      const o = s.mem[i] ||= {}, hp = m.hp, red = m.red, lv = m.lv, ds = m.dropSeq || 0, x = HERO_X - i * 30;
      if (o.hp != null && hp != null && hp < o.hp - 1 && !m.dead) o.hitT = s.t;
      if (o.red != null && red != null && red < o.red) { o.potT = s.t; s.floats.push({ x, y: GROUND - 34, t: s.t, text: '+', c: '#ff6b6b' }); }
      if (o.lv != null && lv > o.lv) { o.lvT = s.t; s.floats.push({ x, y: GROUND - 44, t: s.t, text: 'LV ' + lv, c: '#ffd98c', life: 1.6 }); }
      if (i && o.ds != null && ds > o.ds) s.beams = [...(s.beams || []), { x: x + 34, y: GROUND, t: s.t, c: m.dropGrade === 'radiant' ? '#C77DFF' : '#50FA7B' }];
      o.hp = hp; o.red = red; o.lv = lv; o.ds = ds;
    });
    for (const b of s.beams || []) b.x -= speed * dt;
    s.beams = (s.beams || []).filter(b => s.t - b.t < 3);
    s.foes = s.foes.filter(f => (!f.dieT || s.t - f.dieT < 1.2) && f.x < W + 40);
    s.floats = s.floats.filter(o => s.t - o.t < (o.life || .9));

    // 그리기
    ground(ctx, info.land, s.scroll, town, cave);
    const list = [];
    for (const f of s.foes) list.push({ y: f.y, draw: () => {
      const a = f.dieT ? 'die' : f.leave ? 'walk' : Math.abs(f.x - (HERO_X + 30 + (f.slot || 0) * 15 + (f.big ? 12 : 0))) < 2 ? 'atkA' : 'walk';
      if (f.big) { ctx.save(); ctx.translate(f.x, f.y); ctx.scale(1.45, 1.45); ctx.translate(-f.x, -f.y); }
      drawUnit(ctx, f.kind, a, 4, f.dieT ? s.t - f.dieT : s.t + f.t, f.x, f.y, null, !!f.dieT);
      if (f.big) ctx.restore();
    } });
    const team = team0;
    team.forEach((m, i) => {
      const x = HERO_X - i * 30, y = GROUND + [0, -7, 5, -3][i % 4], o = s.mem[i] || {};
      const down = act === 'dead' || i && m.dead;
      const a = down ? 'die' : fightLike ? (i === 0 || m.cls !== 'knight' ? 'atkA' : 'idle') : speed ? 'walk' : 'idle';
      list.push({ y, draw: () => {
        drawUnit(ctx, unitFor(m, a), a, 0, down ? 9 : s.t + i * .37, x, y, m.look, a === 'die');
        const hitA = o.hitT != null ? 1 - (s.t - o.hitT) / .25 : 0, potA = o.potT != null ? 1 - (s.t - o.potT) / .6 : 0, lvA = o.lvT != null ? 1 - (s.t - o.lvT) / 1.2 : 0;
        if (hitA > 0 || potA > 0 || lvA > 0) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          if (hitA > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (.45 * hitA) + ')'; ctx.beginPath(); ctx.ellipse(x, y - 14, 9, 14, 0, 0, 7); ctx.fill(); }
          if (potA > 0) { ctx.fillStyle = 'rgba(255,70,70,' + (.5 * potA) + ')'; for (let k = 0; k < 4; k++) ctx.fillRect(Math.round(x - 6 + k * 4), Math.round(y - 10 - (1 - potA) * 22 - k * 3), 2, 2); }
          if (lvA > 0) { ctx.strokeStyle = 'rgba(255,217,140,' + lvA + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y + 1, 10 + (1 - lvA) * 10, 4 + (1 - lvA) * 3, 0, 0, 7); ctx.stroke(); }
          ctx.restore();
        }
      } });
    });
    (L?.pets || []).slice(0, 2).forEach((u, k) => {   // v2.43b 소환 법사: 내 소환수가 주인 앞에서 함께 싸운다
      const x = HERO_X + 14 + k * 8, y = GROUND + (k ? -7 : 7), a = fightLike ? 'atkA' : speed ? 'walk' : 'idle';
      list.push({ y, draw: () => drawUnit(ctx, u, a, 0, s.t + .2 + k * .5, x, y, null, false) });
    });
    list.sort((a, b) => a.y - b.y).forEach(o => o.draw());
    if (act === 'recall') {   // 귀환 주문: 발밑 파란 고리
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(120,180,255,' + (.5 + .3 * Math.sin(s.t * 8)) + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(HERO_X, GROUND + 2, 14, 5, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    for (const b of s.beams) {   // 디아블로식 빛기둥
      const rgb = [1, 3, 5].map(i => parseInt(b.c.slice(i, i + 2), 16)).join(','), a = Math.min(1, (3 - (s.t - b.t)) / .5) * (.7 + .3 * Math.sin(s.t * 6));
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, 0, 0, b.y);
      g.addColorStop(0, 'rgba(' + rgb + ',0)'); g.addColorStop(1, 'rgba(' + rgb + ',' + (.8 * a) + ')');
      ctx.fillStyle = g; ctx.fillRect(Math.round(b.x - 4), 0, 8, b.y);
      ctx.fillStyle = 'rgba(255,255,255,' + (.6 * a) + ')'; ctx.fillRect(Math.round(b.x - 1), 10, 2, b.y - 10);
      ctx.restore();
    }
    ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
    for (const o of s.floats) { ctx.globalAlpha = Math.max(0, 1 - (s.t - o.t) / (o.life || .9)); ctx.fillStyle = o.c || '#ffe9a8'; ctx.fillText(o.text, o.x, o.y - (s.t - o.t) * 18); }
    ctx.globalAlpha = 1;
    // 위: 체력 띠 + 처치 수 + 지금 모습
    if (info.maxhp) {
      const r = Math.max(0, Math.min(1, info.hp / info.maxhp));
      ctx.fillStyle = '#000a'; ctx.fillRect(6, 5, 62, 6);
      ctx.fillStyle = r > .5 ? '#5fd36a' : r > .25 ? '#e8c94a' : '#e86a8a'; ctx.fillRect(7, 6, 60 * r, 4);
    }
    ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.fillText('처치 ' + (info.kills || 0), W - 6, 12);
    const label = (L ? (cave ? '던전 · ' : '') + (ACT_LABEL[act] ?? '') + (act === 'fight' && L.n > 4 ? ' ' + L.n + '마리' : '') : '') || info.label || '';
    if (label) { ctx.textAlign = 'left'; ctx.fillStyle = act === 'boss' ? '#ffd27a' : '#d8e6ff'; ctx.fillText(label, 74, 12); }
    if (act === 'boss' && L?.boss) {   // v2.33a 보스 체력(작업자가 1초마다 알려 줌), 격노면 깜빡
      const r = Math.max(0, Math.min(1, L.boss.r)), x0 = 180, w0 = W - 186;
      ctx.fillStyle = '#000b'; ctx.fillRect(x0, 17, w0, 6);
      ctx.fillStyle = L.boss.enrage && Math.sin(s.t * 10) > 0 ? '#e0bf7a' : '#9c7ad6'; ctx.fillRect(x0 + 1, 18, (w0 - 2) * r, 4);
      ctx.textAlign = 'right'; ctx.fillStyle = '#e5d6ff'; ctx.fillText(Math.round(r * 100) + '%', W - 6, 31);
    }
  }

  let last = performance.now();
  let skip = 0;
  function tick(getInfo) {
    const now = performance.now(), dt = Math.min(.2, (now - last) / 1000);
    if (document.hidden) { last = now; return; }   // v2.33a 앱이 뒤로 가면 그리지 않음
    const vh = innerHeight || 9999, vis = [];
    for (const [id, s] of scenes) {
      if (!s.cv.isConnected) continue;
      const r = s.cv.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh || !r.width) { s.t += dt; continue; }   // 화면 밖 칸은 그리지 않음(처치 수는 다음에 보일 때 한꺼번에)
      vis.push([id, s]);
    }
    if (vis.length > 4 && (skip = (skip + 1) % 2)) return;   // v2.33a 한 화면에 칸이 많으면 반 프레임(15→7.5fps)
    last = now;
    for (const [id, s] of vis) { const info = getInfo(id); if (info) step(s, info, dt); }
  }
  window.HQLive = { mount, tick, scenes };
})();
