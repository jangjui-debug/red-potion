// 붉은 물약 — 길드 본부(갓 모드, v2.22). 켜면 캐릭 고르기 대신 본부: 모험가를 고용하고, 땅·동선을 정해 자동 사냥을 보내고,
//   한 명을 골라 그 시점으로 보고(원하면 직접 조작). 보는 모험가는 화면 엔진에서, 안 보는 모험가는 각자 백그라운드 엔진
//   (js/sim_worker.js, 웹 워커)에서 진짜로 돈다. 모험가마다 저장(한 사람분 저장 글자)을 따로 들고 있다가 시점을 바꿀 때 넘겨준다.
(() => {
  'use strict';
  if (window.gfxPreview || window.SIM_WORKER) return;
  const KEY = 'rp_hq_v1', SAVE_KEY = 'red-potion-save-v1';
  const phone = !/[?&]desk=1/.test(location.search) && (window.matchMedia?.('(pointer: coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent));
  const FIELD_CH_MAX = 6, WORKER_ADV_MAX = 24, MAX_REAL_WORKERS = phone ? 3 : 4;
  // v2.48c 36부 6-2: 기념비가 서면 작업자 선택지 +1(폰 [2,3,4,5]·기본 3 유지, 데스크톱 기본 5)
  const monumentOn = () => { try { return !!(window.GAME?.S?.p?.demonSiege?.trophies?.monument || st?.trophies?.monument); } catch (_) { return false; } };
  const WORKER_STEPS_BASE = phone ? [2, 3, 4] : [2, 3, 4, 6];
  const workerSteps = () => monumentOn() ? (phone ? [2, 3, 4, 5] : [2, 3, 4, 5, 6]) : WORKER_STEPS_BASE;
  const defaultWorkers = () => MAX_REAL_WORKERS + (monumentOn() && !phone ? 1 : 0);
  const maxWorkers = () => workerSteps().includes(st?.workerLimit) ? st.workerLimit : defaultWorkers();
  const realWorkers = () => new Set(workers.values());
  const dungeonTask = task => !!D().AUTO_HUNT.aims[task?.aim]?.cave;
  const CLASSES = ['knight', 'archer', 'crossbow', 'wizard', 'mage', 'peddler'];   // v2.35a 소환 법사 · v2.45a 행상
  const NAMES = ['아론', '벨라', '카이', '다나', '에린', '핀', '가람', '하나', '이안', '주노', '키라', '루크', '미르', '노아', '오린', '피아', '레아', '사샤', '타오', '유나', '바론', '세라', '도윤', '리안'];
  // 백그라운드 엔진은 화면이 없어 큰 그림 묶음(art_hd 1.7MB·art_anim)은 안 불러온다(sim_worker가 빈 자리만 채움).
  // v2.38 새 성(시험): 켠 기기에서는 백그라운드 엔진도 성 배치 파일을 game.js 앞에 읽고 같은 깃발을 받는다.
  const newCastleInit = () => { let on = false; try { on = localStorage.getItem('rp_new_castle') === '1'; } catch (_) {} const at = SCRIPTS.indexOf('game.js'); return on ? { newCastle: true, scripts: [...SCRIPTS.slice(0, at), 'castle_layouts.js', 'castle_lab.js', ...SCRIPTS.slice(at)] } : { scripts: SCRIPTS }; };
  const SCRIPTS = ['sprites', 'art_tile', 'art_px', 'art_dir', 'data', 'maze_paint', 'maze_devices', 'rng', 'dungeon', 'boss_parts', 'prologue', 'horde', 'dungeon_maps', 'horde_cave', 'auto_hunt', 'land_art', 'land_themes', 'game'].map(s => s + '.js');
  // 마을 시설(금고 돈으로, 모든 모험가에게): 지금 게임에 있는 단계(연금술 농도·가방·성벽)를 그 단계 이상으로 올려 주고, 물약 샘은 마을 들를 때마다 공짜 빨간 물약.
  const FAC = {
    lab:    { name: '물약 공방', icon: '🧪', desc: '빨간 물약 한 병 회복량 ↑', from: 0, cost: [800, 2000, 4000] },
    spring: { name: '물약 샘', icon: '⛲', desc: lv => '마을 들를 때마다 빨간 물약 ' + lv * 15 + '병 공짜', from: 0, cost: [700, 1500, 3000, 5000, 8000] },
    bag:    { name: '짐 창고', icon: '🎒', desc: '더 많이 들고 물약 더 싸게', from: 0, cost: [600, 1500, 3000] },
    hall:   { name: '길드 숙소', icon: '🛏', desc: lv => '모험가 정원 ' + hallCap(lv) + '명' + (FAC.hall.cost[lv] == null ? '' : ' → ' + hallCap(lv + 1) + '명'), from: 0, cost: [1000, 2500, 5000, 9000, 15000, 24000, 36000] },   // v2.35e 코덱스 검토 12: 6·7단계(정원 16·18) — 보기 1명 남기고도 16인 필드 레이드
    store:  { name: '길드 창고', icon: '📦', desc: lv => '공용 창고 ' + storeSlots(lv) + '칸 → ' + storeSlots(lv + 1) + '칸', from: 0, cost: [1500, 4000, 8000] },
    ops:    { name: '작전실', icon: '🗺', desc: lv => { const A = D().AUTO_HUNT.aims, nx = Object.values(A).filter(v => (v.ops | 0) === lv + 1).map(v => v.name); return nx.length ? '다음 단계에 ' + nx.join('·') + ' 목적 열림' : '모든 목적 열림'; }, from: 0, cost: [1200, 3000, 6000] },
    wall:   { name: '방벽·망루', icon: '🏯', desc: '마을 성벽 단계(4단계부터 망루가 쏨)', from: 1, cost: [1000, 2500, 5000, 9000] },
  };
  const $ = id => document.getElementById(id);
  const G = () => window.GAME, D = () => window.DATA;
  let st = null, workers = new Map(), workerBroken = false, ready = false;

  // ---- 상태 ----
  const rnd = () => Math.random();
  const pick = a => a[Math.floor(rnd() * a.length)];
  function freshName() { const used = new Set([...st.advs.map(a => a.name), ...(st.board || []).map(r => r?.name)]); const free = NAMES.filter(n => !used.has(n)); return free.length ? pick(free) : pick(NAMES) + st.nextId; }
  function recruit() { const cls = pick(CLASSES); return { cls, gender: rnd() < .5 ? 'male' : 'female', name: freshName(), look: { cloth: Math.floor(rnd() * 6), shape: Math.floor(rnd() * 3) } }; }
  function hireCost() { return 500 + 250 * Math.max(0, st.advs.length - 3); }
  // 본부 키 하나가 확정본이다. 전경 직렬화가 막히면 다른 저장도 그 단계를 건너뛰지 않는다.
  let storage, lastRaw = null, failed = false, needsSnapshot = false, batching = false, deferred = false;
  const warning = document.createElement('div');
  warning.style.cssText = 'position:fixed;top:env(safe-area-inset-top,0);left:0;right:0;z-index:99999;background:#212737;color:#fff2b6;padding:10px;text-align:center';
  const failureText = '저장 실패 · 거래 보류 중';
  function fail(text = failureText) {
    failed = true; warning.textContent = text; warning.hidden = false;
    return false;
  }
  function load() {
    storage = localStorage;
    lastRaw = storage.getItem(KEY) ?? null;
    if (lastRaw == null) return null;
    const data = JSON.parse(lastRaw);
    if (!Array.isArray(data?.advs) || !data.advs.length || data.advs.some(a => !a?.id)) throw Error('본부 명단 손상');
    return data;
  }
  function save() {
    if (!st) return false;
    if (batching) { deferred = true; return true; }
    if (needsSnapshot) return syncViewed();
    try {
      storage ||= localStorage;
      const current = storage.getItem(KEY) ?? null;
      if (current !== lastRaw && (current == null || lastRaw == null || JSON.parse(current).revision !== st.revision))
        return fail('다른 창에서 저장했어요 · 다시 열어 주세요');
      const revision = (st.revision || 0) + 1;
      st.lastSeen = Date.now();
      const raw = JSON.stringify({ ...st, revision });
      storage.setItem(KEY, raw);
      st.revision = revision;
      lastRaw = raw; failed = false; warning.hidden = true;
      return true;
    } catch { return fail(); }
  }
  const blocked = () => failed || viewBusy;
  function commitEconomy() {
    const head = G().S.players.get('local');
    return G().withActor(head.id, () => syncViewed());
  }
  function newAdv(r) { return { id: 'a' + (st.nextId++), name: r.name, cls: r.cls, gender: r.gender, look: r.look, blob: null, task: null, sum: { lv: 1 } }; }
  function create() {
    st = { v: 1, gold: 1000, nextId: 1, viewing: null, advs: [], board: [], fac: {} };
    const old = localStorage.getItem(SAVE_KEY);
    if (old) {   // 예전 1인 저장이 있으면 첫 모험가로 데려온다
      let d = null; try { d = JSON.parse(old); } catch {}
      const a = newAdv({ name: '옛 모험가', cls: d?.cls || 'knight', gender: d?.gender || 'male', look: d?.look || null });
      a.blob = old; a.sum = { lv: d?.lv || 1 }; st.advs.push(a);
    }
    for (const cls of (old ? ['archer', 'wizard'] : ['knight', 'archer', 'wizard'])) st.advs.push(newAdv({ ...recruit(), cls }));
    st.board = []; for (let i = 0; i < 3; i++) st.board.push(recruit());
    save();
  }
  const adv = id => st.advs.find(a => a.id === id);
  const DUNGEON_NAMES = { cave: '고블린 굴', den: '늑대 굴', mine: '오크 광산', crypt: '지하 묘지' };   // v2.26e 본부 던전 고르기
  // v2.29a D3a: 목적마다 갈 수 있는 땅. 광역=광역 던전 땅, 심층=분지+심층 던전 땅, 던전(돈·희귀·주문서)=분지+돌파 던전 땅, 분지 전용 목적=분지
  function aimLand(A, l) {
    if (A.raid) return Object.values(window.CaveRooms?.config || {}).some(c => c.kind === 'raid' && c.land === l);   // v2.30a 레이드는 레이드 던전 땅만
    if (D().WORLD_REGIONS[l]?.raidOnly) return false;
    if (A.wide) return !!D().WIDE_DUNGEON_BY_LAND?.[l];
    if (A.deep) return l === 'basin' || !!D().DEEP_DUNGEON_BY_LAND?.[l];
    if (A.cave) return l === 'basin' || !!D().DELVE_DUNGEON_BY_LAND?.[l];
    if (A.basin) return l === 'basin';
    return true;
  }
  const pinLand = (A, l) => aimLand(A, l) ? l : 'basin';
  const taskDungeon = (A, l, picked) => A.cave && !A.deep && !A.wide ? (l === 'basin' ? (BASIN_KEYS.includes(picked) ? picked : null) : D().DELVE_DUNGEON_BY_LAND?.[l] || null) : null;   // v2.29f 안티 검토 2: 분지엔 분지 던전만
  const BASIN_KEYS = ['cave', 'den', 'mine', 'crypt'];
  function aimOpen(k) { return (guild().ops | 0) >= (D().AUTO_HUNT.aims[k]?.ops | 0); }
  // ---- v2.29e D3c-1(안티 지시서): 던전 요약 · 레벨 맞춤 던전 고르기 · 작업자 수 안으로 땅 묶기 ----
  const BASIN_LV = { cave: 5, den: 7, mine: 9, crypt: 11 };   // 분지 던전 권장 레벨(처음 값, 설정표에 없어서)
  const KIND_NAME = { delve: '돌파', wide: '광역', deep: '심층' };
  function dungeonMeta(k, deepAim) {
    const c = D().DUNGEON_CONFIG_TABLE?.[k] || {};
    if (BASIN_LV[k]) return { key: k, name: DUNGEON_NAMES[k], kind: deepAim && k === 'crypt' ? 'deep' : 'delve', level: BASIN_LV[k], tier: 1, floors: deepAim && k === 'crypt' ? (D().DEEP_CAVE?.floors || 10) : 3, land: 'basin', mat: null };
    return { key: k, name: c.name || D().HORDE_DUNGEONS?.[k]?.name || k, kind: c.kind || 'delve', level: c.level || 1, tier: c.tier || 1, floors: c.maxDepth || 3, land: c.land, mat: c.material };
  }
  // 목적 A로 땅 l에서 갈 수 있는 던전 키들(분지 돌파는 네 곳)
  function landDungeons(A, l) {
    if (!aimLand(A, l)) return [];
    if (A.wide) return [D().WIDE_DUNGEON_BY_LAND?.[l]].filter(Boolean);
    if (A.deep) return [l === 'basin' ? 'crypt' : D().DEEP_DUNGEON_BY_LAND?.[l]].filter(Boolean);
    if (A.cave) return l === 'basin' ? Object.keys(BASIN_LV) : [D().DELVE_DUNGEON_BY_LAND?.[l]].filter(Boolean);
    return [];
  }
  function taskDungeonKey(t) {   // 맡긴 일의 실제 던전 키(상태 줄용)
    const A = D().AUTO_HUNT.aims?.[t?.aim]; if (!A?.cave) return null;
    if (t.dungeon) return t.dungeon;
    return A.wide ? D().WIDE_DUNGEON_BY_LAND?.[t.land] : A.deep ? (t.land === 'basin' ? 'crypt' : D().DEEP_DUNGEON_BY_LAND?.[t.land]) : null;
  }
  function partyLv(a) {   // 파티 평균 + 인원 보정(최대 +3), 가장 낮은 대원
    const party = [a, ...membersOf(a.id)], lvs = party.map(m => m.sum?.lv || 1);
    return { eff: Math.round(lvs.reduce((x, y) => x + y, 0) / lvs.length) + Math.min(3, party.length - 1), min: Math.min(...lvs), n: party.length };
  }
  const UPGRADE = { gold: ['gold', 'wide', 'deep'], rare: ['rare', 'deep', 'wide'], scroll: ['scroll', 'wide', 'deep'] };
  const AIM_BONUS = { gold: { wide: 3, deep: 2 }, rare: { deep: 3, wide: 2 }, scroll: { delve: 12, wide: 6 } };
  // 레벨에 맞는 가장 높은 티어 던전. 분지 1티어만 맞으면 예전 그대로(분지·던전 자동)
  function bestDungeonFor(a, want, o = {}) {
    const AIMS = D().AUTO_HUNT.aims, { eff, min } = partyLv(a), R = D().WORLD_REGIONS;
    const lands = [...new Set(['basin', ...(a.sum?.lands || [])])].filter(l => R[l] && !R[l].locked && (!o.allowed || o.allowed.includes(l)));
    const aims = (o.upgrade && UPGRADE[want] || [want]).filter(k => k === want || aimOpen(k));
    let best = null;
    for (const k of aims) for (const l of lands) for (const d of landDungeons(AIMS[k] || {}, l)) {
      const m = dungeonMeta(d, AIMS[k].deep);
      if (m.level > eff || m.level - min > 6) continue;
      const score = m.tier * 1000 + (AIM_BONUS[want]?.[m.kind] || 0) * 50 + m.level;
      if (!best || score > best.score) best = { score, aim: k, land: l, dungeon: d, meta: m };
    }
    if (!best) return null;
    // 분지는 예전처럼 던전 '자동'(심층은 묘지), 바깥 돌파 땅만 던전 키를 박는다
    return { aim: best.aim, land: best.land, dungeon: best.land === 'basin' || best.meta.kind !== 'delve' ? null : best.dungeon, meta: best.meta };
  }
  function hallCap(lv) { return 4 + 2 * lv + (monumentOn() ? 4 : 0); }   // v2.48c 기념비 +4   // v2.22i 길드 숙소: 모험가 정원
  function storeSlots(lv) { return 72 + 24 * lv; }   // 길드 창고 칸
  function guild() { const f = st.fac ||= {}, o = {}; for (const k in FAC) o[k] = f[k] ?? FAC[k].from; o.vaultSlots = storeSlots(o.store); o.lifts = { ...(st.lifts || {}) }; return o; }
  function facUp(k) {
    if (failed || st.viewing && viewBusy) return toast(failureText);
    if (st.viewing) vaultSync();
    const F = FAC[k], lv = guild()[k], cost = F.cost[lv - F.from];
    if (cost == null) return toast(F.name + ' 최고 단계');
    if (st.gold < cost) return toast('금고가 모자라다 (' + cost + '골드)');
    st.gold -= cost; st.fac[k] = lv + 1;
    if (st.overflow?.length) drainOverflow();
    if (st.viewing) vaultPush();
    if (!save()) return;
    pushGuild();
    toast(F.icon + ' ' + F.name + ' ' + (lv + 1 - F.from) + '단계!'); render();
  }
  // 파티: 파티원은 a.partyOf=파티장 id. 파티원은 자기 엔진을 안 돌리고 파티장 세상에서 동료로 같이 싸운다.
  const membersOf = id => st.advs.filter(a => a.partyOf === id);
  // v2.22m 본부 목록: 파티가 클수록 위로(4명→3명→2명→혼자), 파티원은 파티장 바로 밑에
  function ordered() { const out = []; for (const l of st.advs.filter(a => !a.partyOf || !adv(a.partyOf)).sort((x, y) => membersOf(y.id).length - membersOf(x.id).length)) { out.push(l); out.push(...membersOf(l.id)); } return out; }
  // v2.22m 진짜 파티: 파티장과 같은 채널(한 세계)에 직접 들어가 도는 파티원은 그림 동료 목록에서 뺀다
  // blob은 실행 중에는 복구용 체크포인트다. 장비·자재는 반드시 현재 주인에게서 읽고 쓴다.
  const guests = new Map(), reserved = new Set();
  const liveWith = (m, id) => st.viewing === id && guests.has(m.id) || workers.has(m.id) && workers.get(m.id) === workers.get(id);
  const partyList = id => membersOf(id).filter(m => !liveWith(m, id)).map(m => ({ id: m.id, name: m.name, cls: m.cls, gender: m.gender, look: m.look, lv: m.sum?.lv || 1 }));
  // 파티원 경험치: 파티장 엔진이 보낸 몫을 쌓아 두고(엔진이 안 도니) 레벨은 본부가 바로 계산, 다음에 그 모험가 엔진이 켜질 때 넘겨준다.
  function partyXp(map) {
    const changed = new Set();
    for (const [id, x] of Object.entries(map || {})) {
      const a = adv(id); if (!a || !(x > 0)) continue;
      const s = a.sum ||= { lv: 1 }, need = D().XP_NEXT, max = D().MAX_LV;
      const live = st.viewing && foreground(id);
      if (live) {
        s.lv = live.lv; s.xp = live.xp + (a.pendingXp || 0);
      } else if (a.blob) {
        try {
          const d = JSON.parse(a.blob);
          s.lv = d.lv || 1; s.xp = (d.xp || 0) + (a.pendingXp || 0) + (a.workerXp || 0);
        } catch { /* 읽지 못한 경우에도 채권은 남긴다 */ }
      }
      if (s.lv >= max) { s.xp = 0; continue; }
      s.lv ||= 1;
      a.pendingXp = (a.pendingXp || 0) + x;
      s.xp = (s.xp || 0) + x;
      while (s.lv < max && s.xp >= need[s.lv - 1]) { s.xp -= need[s.lv - 1]; s.lv++; changed.add(a.partyOf); toast('⬆ ' + a.name + ' Lv' + s.lv); }
      if (s.lv >= max) { a.pendingXp = Math.max(0, a.pendingXp - s.xp); s.xp = 0; }   // 만렙 초과분만 빼고 실제 저장에 넘길 몫은 남긴다.
    }
    for (const l of changed) pushParty(l);
  }
  // 0.1을 열 번 더한 값처럼 정수 바로 아래의 부동소수 오차만 보정한다.
  const wholeXp = x => Math.floor((x || 0) + Number.EPSILON);
  function takeXp(a) {
    const n = wholeXp(a.pendingXp);
    a.pendingXp = Math.max(0, (a.pendingXp || 0) - n);
    return n;
  }
  // 작업자가 지급받은 경험치는 첫 저장본까지 복구용으로 따로 둔다.
  // 같은 채널에 재가입할 수도 있으므로 채널 객체와 가입 번호를 함께 대조한다.
  let nextSession = 0;
  function workerStart(a, rec) {
    const session = ++nextSession;
    rec.sessions.set(a.id, session);
    a.workerXp = takeXp(a);
    return { session, grantXp: a.workerXp };
  }
  function rollbackGrant(a, recovering = false) {
    if (a.workerXp) a.pendingXp = (a.pendingXp || 0) + a.workerXp;
    delete a.workerXp;
    if (!a.blob || !recovering && a.sum?.lv !== D().MAX_LV && !a.pendingXp) return;
    // 복구 시 마지막 상태 알림(특히 만렙)보다 저장된 누적 경험치가 우선한다.
    try {
      const d = JSON.parse(a.blob);
      if (!d.lv || !Number.isFinite(d.xp)) return;
      let lv = d.lv, xp = d.xp + (a.pendingXp || 0);
      while (lv < D().MAX_LV && xp >= D().XP_NEXT[lv - 1]) { xp -= D().XP_NEXT[lv - 1]; lv++; }
      Object.assign(a.sum, { lv, xp: lv >= D().MAX_LV ? 0 : xp });
    } catch { /* 원본은 그대로 둔다 */ }
  }
  function pushParty(leaderId) {
    if (!leaderId) return;
    if (st.viewing === leaderId) { try { G().setGuildParty?.([]); } catch (e) { console.warn(e); } }
    workers.get(leaderId)?.w.postMessage({ type: 'party', id: leaderId, party: partyList(leaderId) });
  }
  // 보기·이적·재파견이 서로의 작업자 종료를 기다리는 동안 다른 이동이 끼어들지 않는다.
  let transfer;
  function enqueue(fn) {
    const run = transfer ? transfer.then(fn) : fn();
    const tail = transfer = run.catch(e => console.warn(e)).finally(() => { if (transfer === tail) transfer = null; });
    return run;
  }
  function joinParty(id, leaderId) { return enqueue(() => joinNow(id, leaderId)); }
  async function joinNow(id, leaderId) {
    const a = adv(id), old = a.partyOf;
    if (old === leaderId || inRaid(a) || leaderId && (!adv(leaderId) || inRaid(adv(leaderId)))) return;
    if (leaderId && (leaderId === id || adv(leaderId)?.partyOf || membersOf(id).length)) return toast('파티장은 다른 파티에 못 들어가요');
    if (leaderId && membersOf(leaderId).length >= 3) return toast('파티는 4명까지');
    if (leaderId) {
      if (st.viewing === id) return toast('보고 있는 모험가는 먼저 다른 모험가를 보기로 바꿔 주세요');
      const L = adv(leaderId), rec = workers.get(id);
      const target = workers.get(leaderId);
      if (target && target !== rec && (target.members.size >= WORKER_ADV_MAX ||
          !dungeonTask(L?.task) && target.fieldMembers.size >= FIELD_CH_MAX + 2))
        return toast('파티장 작업자에 빈자리가 생기면 합류할 수 있어요');
      if (rec && rec === target && L?.task) {   // v2.22x 이미 같은 세계에 있으면 빼고 다시 넣지 않고(세계를 통째로 다시 읽어 채널이 몇 초씩 멈췄다) 할 일만 '파티장 따라가기'로
        if (!dungeonTask(L.task) && !rec.fieldMembers.has(id) && rec.fieldMembers.size >= FIELD_CH_MAX + 2)
          return toast('들판 파티 자리가 가득 찼어요');
        if (dungeonTask(L.task)) rec.fieldMembers.delete(id); else rec.fieldMembers.add(id);
        a.task = null; a.partyOf = leaderId; save();
        rec.w.postMessage({ type: 'task', id, task: { ...L.task, aim: 'xp', follow: L.id } });
        pushParty(old); pushParty(leaderId); fillWaiting();
        toast(a.name + ' → ' + L.name + ' 파티');
        partyPick = null; return render();
      }
      if (workers.has(id) && !await stopWorker(id, true)) return;
      a.task = null;
    }
    if (!leaderId && workers.has(id) && !await stopWorker(id, true)) return;
    if (guests.has(id) && (!syncViewed() || !releaseGuest(id))) return toast('저장 실패 · 파티를 유지해요');
    a.partyOf = leaderId || null; save();
    if (leaderId && leaderId === st.viewing) { attachParty(adv(leaderId)); syncViewed(); }
    else if (leaderId) startWorker(a);
    fillWaiting();
    pushParty(old); pushParty(leaderId);
    toast(leaderId ? a.name + ' → ' + adv(leaderId).name + ' 파티' : a.name + ' 파티에서 나옴');
    partyPick = null; render();
  }
  // 장비대: 본부 공용 장비. 모험가 엔진이 꺼내 가거나(took) 걸어 두면(back) 알려 오고, 본부가 목록을 고쳐 모두에게 다시 보낸다.
  const slotName = { weapon: '무기', armor: '갑옷' };
  const rackClaims = new Map();
  const availableRack = () => (st.rack || []).filter(e => !rackClaims.has(e.id));
  function releaseClaims(id) {
    for (const [key, owner] of rackClaims) if (id === owner) { rackClaims.delete(key); pushRack(); }
  }
  function rackEvents(evs) {
    if (!evs?.length) return;
    st.rack ||= [];
    for (const e of evs) {
      if (e.took && (rackClaims.has(e.took) || !st.rack.some(x => x.id === e.took))) continue;
      if (e.took) st.rack = st.rack.filter(r => r.id !== e.took);
      if (e.back) st.rack.push({ ...e.back, id: 'r' + (st.nextRack = (st.nextRack || 0) + 1), by: e.by });
      if (e.took) toast('🗡 ' + e.by + ' 장비대에서 장비를 꺼내 씀');
    }
    pushRack(); render();
  }
  function pushRack() {
    try { if (st.viewing) G().setRack?.(availableRack()); } catch (e) { console.warn(e); }
    for (const rec of new Set(workers.values())) rec.w.postMessage({ type: 'rack', rack: availableRack() });
  }
  function pushGuild() {   // 보는 모험가 화면 엔진 + 백그라운드 엔진 모두에
    try { if (st.viewing) { G().applyGuild?.(guild()); for (const id of guests.keys()) G().withActor(id, () => G().applyGuild(guild())); } } catch (e) { console.warn(e); }
    for (const rec of new Set(workers.values())) rec.w.postMessage({ type: 'guild', guild: guild() });
  }
  const landName = id => D().WORLD_REGIONS[id]?.name || id;
  function routesFor(land) {
    const R = D().WORLD_REGIONS[land], AH = D().AUTO_HUNT.routes, ids = ['here'];
    if (R?.wide?.holds?.length) ids.push('outpost', 'village', 'hq');
    ids.push('sweep');
    return ids.map(id => ({ id, ...AH[id] }));
  }

  // ---- 백그라운드 엔진 ----
  const stopping = new Map(), redirecting = new Set();
  function firstSave(a) {
    if (!a.blob) setTimeout(() => { if (workers.has(a.id) && !a.blob) ask(a.id, { type: 'save' }); }, 15000);   // v2.22o 새 모험가는 15초 뒤 첫 저장(사고 나도 처음부터 다시 안 하게)
  }
  let holdSecond = false;
  function fillWaiting() {   // v2.29g 먼저 땅마다 작업자 하나씩, 남은 자리로 같은 땅 두 번째 채널
    holdSecond = true;
    try { for (const a of st.advs) if ((a.task || a.partyOf) && !workers.has(a.id)) startWorker(a); } finally { holdSecond = false; }
    for (const a of st.advs) if ((a.task || a.partyOf) && !workers.has(a.id)) startWorker(a);
  }
  function startWorker(a) {
    if (reserved.has(a.id) || guests.has(a.id) || workerBroken || workers.has(a.id) || stopping.has(a.id) || stopping.has(a.partyOf) || st.viewing === a.id || a.engineHalt > Date.now()) return;
    if (a.partyOf) {   // v2.22m 파티원: 파티장이 채널에서 돌고 있고 저장본이 있으면 그 세계에 직접 들어가 따라다닌다
      const L = adv(a.partyOf), lrec = workers.get(a.partyOf);
      if (!L?.task || !lrec) return;
      if (lrec.members.size >= WORKER_ADV_MAX || !dungeonTask(L.task) && lrec.fieldMembers.size >= FIELD_CH_MAX + 2) {
        a.sum.note = '대기(파티장 작업자 정원)'; return;
      }
      if (!dungeonTask(L.task)) lrec.fieldMembers.add(a.id);
      firstSave(a);
      lrec.members.add(a.id); workers.set(a.id, lrec);
      lrec.w.postMessage({ type: 'join', id: a.id, blob: a.blob, cls: a.cls, gender: a.gender, look: a.look, task: { ...L.task, aim: 'xp', follow: L.id }, guild: guild(), party: [], ...workerStart(a, lrec) });
      pushParty(L.id);
      return;
    }
    if (!a.task) return;
    const A = D().AUTO_HUNT.aims[a.task.aim] || {};
    const land = pinLand(A, a.task.land);
    const size = 1 + membersOf(a.id).length;
    const all = realWorkers();
    // v2.35b 레이드 파티는 한 작업자에 모여야 한다(같은 땅 작업자가 여럿이면 갈라져 입구에서 못 모였다):
    //   대장은 레이드 인원이 다 들어갈 작업자로, 나머지 파티장은 이미 레이드 동료가 있는 작업자로.
    const R = a.task.raid, mates = R && [...all].find(r => r.land === land && [...r.members].some(m => m !== a.id && !adv(m)?.partyOf && adv(m)?.task?.raid?.id === R.id));
    const raidIn = r => [...r.members].filter(m => m !== a.id && adv(m)?.task?.raid?.id === R.id).length;   // v2.35e 코덱스 검토 6: 이미 들어 있는 레이드 동료는 R.size에 들어 있다
    for (const rec of mates ? [mates] : R ? [...all].filter(r => r.members.size - raidIn(r) + (R.size || size) <= WORKER_ADV_MAX) : all) {
      if (rec.land !== land || rec.members.size + size > WORKER_ADV_MAX) continue;
      // 파티장 자리는 여섯 명까지, 함께 오는 대원 자리는 여덟 명까지 본다.
      if (!A.cave && (rec.fieldMembers.size >= FIELD_CH_MAX || rec.fieldMembers.size + size > FIELD_CH_MAX + 2)) continue;
      if (!A.cave) rec.fieldMembers.add(a.id);
      firstSave(a);
      rec.members.add(a.id); workers.set(a.id, rec);
      rec.w.postMessage({ type: 'join', id: a.id, blob: a.blob, cls: a.cls, gender: a.gender, look: a.look, task: a.task, guild: guild(), party: partyList(a.id), ...workerStart(a, rec) });
      for (const m of membersOf(a.id)) startWorker(m);
      return;
    }
    // v2.29g 같은 땅 작업자가 꽉 차면: 작업자 자리가 남으면 그 땅 두 번째 채널을 연다(아래로 내려감).
    // 자리도 없으면 들판 파티는 그 땅의 레벨 맞는 던전으로 돌린다(던전은 들판 정원을 안 먹음 · D3c 정원 초과 가드).
    const here = [...all].some(rec => rec.land === land);
    if (here && holdSecond) { a.sum.note = '대기(' + landName(land) + ' 들판 정원)'; return; }
    if (all.size >= maxWorkers()) {
      // v2.30a 코덱스 1-4/1-5/1-7: 들판 정원 때문일 때만(작업자 전체 정원이면 안 돌림) · 열린 목적만 · 합류 실패면 원래 임무로 · 돌린 이유는 따로 남김
      const fieldFull = [...all].some(rec => rec.land === land && rec.members.size + size <= WORKER_ADV_MAX);
      if (here && fieldFull && !A.cave && !redirecting.has(a.id) && aimOpen('gold')) {
        const b = bestDungeonFor(a, 'gold', { upgrade: true, allowed: [land] });
        if (b && b.land === land && aimOpen(b.aim)) {
          const from = A.name || '들판', old = a.task;
          a.task = { ...a.task, aim: b.aim, land: b.land, dungeon: b.dungeon };
          redirecting.add(a.id);
          try { startWorker(a); } finally { redirecting.delete(a.id); }
          if (workers.has(a.id)) { a.sum.redirect = landName(land) + ' 들판이 꽉 차서 ' + (D().AUTO_HUNT.aims[b.aim]?.name || '던전') + '(으)로 돌림(원래 ' + from + ')'; a.sum.note = a.sum.redirect; save(); return; }
          a.task = old;
        }
      }
      a.sum.note = here ? '대기(' + landName(land) + ' 들판 꽉 참 · 작업자 ' + maxWorkers() + '개 모두 사용 중 — 다른 땅이나 던전으로 보내 주세요)' : '대기(작업자 ' + maxWorkers() + '개 사용 중)'; return;
    }
    let w;
    try { w = new Worker('js/sim_worker.js'); } catch (e) { workerBroken = true; a.sum.note = '백그라운드 엔진을 못 띄움'; return; }
    const rec = { w, waits: [], sessions: new Map(), members: new Set([a.id]), land, fieldMembers: new Set(A.cave ? [] : [a.id]), ready: false };
    firstSave(a);
    workers.set(a.id, rec);
    rec.born = Date.now(); rec.lastMsg = 0;
    w.onmessage = e => { rec.ready = true; rec.lastMsg = Date.now(); onWorker(e.data.id || a.id, e.data, rec); };
    w.onerror = e => { for (const id of rec.members) { const b = adv(id); if (b) b.sum.err = '엔진 오류: ' + (e.message || ''); } recover(rec); };
    w.postMessage({ type: 'init', id: a.id, blob: a.blob, cls: a.cls, gender: a.gender, look: a.look, task: a.task, guild: guild(), party: partyList(a.id), rack: availableRack(), ...workerStart(a, rec), ...newCastleInit(), base: new URL('js/', document.baseURI).href });
    for (const m of membersOf(a.id)) startWorker(m);
  }
  // ---- v2.22g 결과판: 자동 사냥 누계를 모험가별·목적별로 쌓는다(엔진이 새로 시작하면 처음부터 다시 센다) ----
  const LOGK = ['min', 'kills', 'gold', 'scrolls', 'bossMats', 'good', 'deaths'];
  // ---- v2.22r 꺼 둔 동안 진행: 돌 때 사냥 속도(분당 경험치·처치·골드)를 5분 평균으로 재 두고, 다시 켜면 비운 시간만큼 정산 ----
  const totXp = s => { const need = D().XP_NEXT; let t = s.xp || 0; for (let i = 0; i < (s.lv || 1) - 1; i++) t += need[i] || 0; return t; };
  function trackRate(a, s) {
    const now = Date.now(), r = a.rate ||= { xpm: 0, km: 0, gm: 0 }, x = totXp(s), k = s.kills || 0, g = s.ah?.gold || 0;
    const on = !s.dead && s.phase && s.phase !== 'off' && !s.err;
    if (on && r.t && now - r.t < 30000 && now > r.t) {
      const dt = (now - r.t) / 60000, al = 1 - Math.exp(-dt / D().AUTO_HUNT.offline.tau);
      const dx = x - r.x, dk = k - r.k, dg = g - r.g;
      if (dx >= 0) r.xpm += al * (dx / dt - r.xpm);
      if (dk >= 0) r.km += al * (dk / dt - r.km);
      if (dg >= 0) r.gm += al * (dg / dt - r.gm);
    }
    if (on) { r.t = now; r.x = x; r.k = k; r.g = g; } else r.t = 0;
    // 사냥으로 실제 받은 재료·주문서·장비를 사냥 시간에 따라 감쇠한다.
    const T = D().AUTO_HUNT.offline.itemTau, q = r.dep ||= { M: 0, N: {}, G: 0 };
    if (on && q.t && now > q.t && now - q.t < 30000) {
      const dt = (now - q.t) / 60000, f = Math.exp(-dt / T);
      q.M = q.M * f + dt; q.G *= f; for (const id in q.N) { q.N[id] *= f; if (q.N[id] < 1e-3) delete q.N[id]; }
    }
    q.t = on ? now : 0;
  }
  function noteEarned(a, list) {
    const q = ((a.rate ||= { xpm: 0, km: 0, gm: 0 }).dep ||= { M: 0, N: {}, G: 0 }), pool = a.gearPool ||= [];
    for (const e of list || []) {
      if (e.k === 'item') q.N[e.id] = (q.N[e.id] || 0) + e.n;
      else if (e.k === 'gear') { q.G++; const c = JSON.parse(JSON.stringify(e)); delete c.uid; pool.push(c); if (pool.length > 6) pool.shift(); }
    }
  }
  const ITEM_NAME = { matWeapon: '무기 주문서', matArmor: '방어구 주문서', ore: '광석', essence: '정수', arrows: '화살', blackIron: '그을린 흑철', frostResin: '서리 송진 결정', mireAmber: '연꽃 호박' };
  const itemName = id => D().LAND_MATS?.[id]?.name || ITEM_NAME[id] || D().POTIONS?.[id]?.name || D().LOOT?.[id]?.name || id;
  function settleAway() {
    const O = D().AUTO_HUNT.offline, now = Date.now(), min = st.lastSeen ? (now - st.lastSeen) / 60000 : 0;
    for (const a of st.advs) if (a.rate) a.rate.t = 0;
    if (min < O.minMin) return;
    const m = Math.min(O.capH * 60, min), rows = [], xpMap = {}, items = {}, gearIn = [];
    let gold = 0, gearLost = 0;
    st.stash ||= [];
    let free = guild().vaultSlots - st.stash.length;
    const has = id => st.stash.some(e => e.k === 'item' && e.id === id) || items[id];
    for (const a of st.advs) {
      const r = a.rate; if (!r || !(a.task || a.partyOf)) continue;
      const xp = Math.round(r.xpm * m * O.rate), k = Math.round(r.km * m * O.rate), g = Math.round(r.gm * m * O.rate);
      const q = r.dep, its = {}; let gearN = 0;
      if (q && q.M >= O.itemMinM) {   // 창고에 넣는 걸 몇 분은 봐야 속도를 믿는다
        for (const id in q.N) { const n = Math.floor(q.N[id] / q.M * m * O.rate); if (n > 0) its[id] = n; }
        gearN = Math.floor(q.G / q.M * m * O.rate);
      }
      if (!(xp > 0 || k > 0 || g > 0 || gearN > 0 || Object.keys(its).length)) continue;
      const lv0 = a.sum?.lv || 1; xpMap[a.id] = xp; gold += g;
      for (const id in its) { if (!has(id)) { if (free <= 0) continue; free--; } items[id] = (items[id] || 0) + its[id]; }
      const pool = a.gearPool || []; let got = 0;
      for (let i = 0; i < gearN; i++) {
        if (free <= 0 || !pool.length) { gearLost++; continue; }
        const copy = JSON.parse(JSON.stringify(pool[i % pool.length]));
        if (copy.item) copy.item.id = 'away-' + (st.awaySerial = (st.awaySerial || 0) + 1);
        gearIn.push(copy); free--; got++;
      }
      const sc = (its.matWeapon || 0) + (its.matArmor || 0);
      rows.push({ id: a.id, name: a.name, cls: a.cls, xp, kills: k, gold: g, lv0, scrolls: sc, gear: got });
    }
    if (!rows.length) return;
    partyXp(xpMap);
    for (const row of rows) row.lv1 = adv(row.id)?.sum?.lv || row.lv0;
    st.gold += gold;
    stashAdd(Object.entries(items).map(([id, n]) => ({ k: 'item', id, n })).concat(gearIn));
    const itemList = Object.entries(items).sort((x, y) => y[1] - x[1]).map(([id, n]) => ({ name: itemName(id), n }));
    st.away = { min: Math.round(min), used: Math.round(m), gold, rows, items: itemList, gear: gearIn.length, gearLost };
    save();
  }
  function awayHtml() {
    const A = st.away; if (!A) return '';
    const hm = n => (n >= 60 ? Math.floor(n / 60) + '시간 ' : '') + (n % 60) + '분', O = D().AUTO_HUNT.offline;
    return '<div class="hq-away"><b>🌙 자리 비운 ' + hm(A.min) + ' 동안</b>' + (A.min > A.used ? '<small>(최대 ' + O.capH + '시간까지만)</small>' : '') +
      '<ul>' + A.rows.map(r => '<li>' + r.name + ' · 처치 ' + r.kills + ' · 경험치 +' + r.xp + (r.lv1 > r.lv0 ? ' · <em>Lv' + r.lv0 + '→' + r.lv1 + '</em>' : '') + (r.scrolls ? ' · 주문서 ' + r.scrolls : '') + (r.gear ? ' · 장비 ' + r.gear : '') + '</li>').join('') + '</ul>' +
      (A.items?.length || A.gear ? '<p>📦 창고 +' + (A.items || []).map(x => x.name + ' ' + x.n).join(', ') + (A.gear ? (A.items?.length ? ', ' : '') + '장비 ' + A.gear + '개' : '') + '</p>' : '') +
      (A.gearLost ? '<p><small>창고가 차서 장비 ' + A.gearLost + '개는 못 받음</small></p>' : '') +
      '<p>길드 금고 +' + A.gold + '골드 <small>(사냥 속도의 ' + Math.round(O.rate * 100) + '%로 계산)</small></p><button type="button" data-act="awayOk">확인</button></div>';
  }
  function tally(a, snap) {
    if (!a || !snap) return;
    const last = a.ahLast, aim = snap.aim || 'xp', fresh = !last || snap.min + 1e-6 < last.min || last.aim !== aim;
    const logs = [a.log ||= {}, (st.aimLog ||= {})[aim] ||= {}];
    for (const k of LOGK) { const d = Math.max(0, (snap[k] || 0) - (fresh ? 0 : last[k] || 0)); for (const o of logs) o[k] = (o[k] || 0) + d; }
    a.ahLast = snap;
    const A = D().AUTO_HUNT.aims[aim] || {};
    if (a.task && snap.land && !A.cave && !A.basin && (snap.land !== a.task.land || snap.route !== a.task.route)) { a.task.land = snap.land; a.task.route = snap.route; }   // 안전 장치로 내려간 땅·동선을 기억
  }
  const num = n => n >= 10000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1) + 'k' : String(Math.round(n));
  const hm = m => m >= 60 ? Math.floor(m / 60) + '시간 ' + Math.round(m % 60) + '분' : Math.round(m) + '분';
  function logLine(o) {
    if (!o?.min) return '';
    return '📊 ' + hm(o.min) + ' · 골드 +' + num(o.gold || 0) + (o.scrolls ? ' · 주문서 ' + o.scrolls : '') + (o.bossMats ? ' · 보스 재료 ' + o.bossMats : '') + (o.good ? ' · 좋은 장비 ' + o.good : '') + ' · 처치 ' + num(o.kills || 0) + (o.deaths ? ' · 쓰러짐 ' + o.deaths : '');
  }
  function renderBoard() {
    const rows = Object.entries(st.aimLog || {}).filter(([, o]) => o.min >= 1);
    if (!rows.length) return '';
    const per = (o, k) => { const v = (o[k] || 0) * 60 / o.min; return !v ? '-' : v >= 100 ? num(v) : v.toFixed(v >= 10 ? 0 : 1); };
    return '<h3>📊 목적별 결과 <small>시간당 · 모든 모험가 합 · 던전 골드·주문서는 나올 때 들어옴</small></h3><table class="hq-board"><tr><th>목적</th><th>골드</th><th>주문서</th><th>보스 재료</th><th>좋은 장비</th><th>처치</th><th>쓰러짐</th><th>돌린 시간</th></tr>' +
      rows.map(([k, o]) => '<tr><td>' + (D().AUTO_HUNT.aims[k]?.name || k) + '</td><td>' + per(o, 'gold') + '</td><td>' + per(o, 'scrolls') + '</td><td>' + per(o, 'bossMats') + '</td><td>' + per(o, 'good') + '</td><td>' + per(o, 'kills') + '</td><td>' + per(o, 'deaths') + '</td><td>' + hm(o.min) + '</td></tr>').join('') +
      '</table><div class="hq-pick"><button type="button" class="ghost" data-act="boardReset">결과판 비우기</button></div>';
  }
  function onWorker(id, m, from) {
    // 한 응답의 차감·입금·장착·경험치가 모두 끝나야 본부 키를 쓴다.
    const outer = batching;
    batching = true;
    try { applyWorker(id, m, from); }
    finally {
      batching = outer;
      if (!outer && deferred) { deferred = false; save(); }
    }
  }
  function applyWorker(id, m, from) {
    const a = adv(id), rec = workers.get(id);
    if (!rec || rec !== from || m.session != null && rec.sessions.get(id) !== m.session) return;
    if (m.session != null && !m.blob && (m.status?.deposit || m.status?.stash || m.n)) return;
    if (m.ticket) {
      const op = m.type === 'collected' ? 'collect' : m.final ? 'stop' : 'save';
      const waiting = rec.waits.some(q => q.id === id && q.op === op && q.ticket === m.ticket);
      // 대기 만료 뒤에도 같은 세션에서 실제 차감한 입금은 한 번 정산한다.
      if (!waiting && !(m.transaction && !m.final && m.blob && (m.n || m.status?.deposit || m.status?.stash))) return;
    }
    if (m.transaction) {
      const seen = rec.transactions ||= new Map();
      if ((seen.get(id) || 0) >= m.transaction) return;
      seen.set(id, m.transaction);
    }
    if (m.type === 'rackRequest') {
      const equipping = [...eqWaits.values()].some(q => q.id === id);
      const entry = !failed && !equipping && !stopping.has(id) && availableRack().find(e => e.id === m.rackId);
      if (entry) { rackClaims.set(entry.id, id); pushRack(); }
      rec.w.postMessage({ type:'rackGrant', id, session:m.session, rackId:m.rackId, auto:m.auto, entry });
      return;
    }
    if (m.type === 'rackResult') {
      if (rackClaims.get(m.rackId) !== id) return;
      rackClaims.delete(m.rackId);
      if (!m.applied || !m.blob) {
        pushRack();
        if (m.applied) recover(rec);
        return;
      }
      a.blob = m.blob; delete a.workerXp;
      finishUnsaved(a);
      rackEvents([{ took:m.rackId, back:m.back, by:a.name }]); save();
      return;
    }
    if (m.type === 'joinFail') {
      for (const q of rec.waits.filter(q => q.id === id)) rec.waits.splice(rec.waits.indexOf(q), 1)[0](null);
      rec.sessions.delete(id); rec.members.delete(id); rec.fieldMembers.delete(id); workers.delete(id); dropEquipWaits(id, rec);   // v2.34f 코덱스 3
      if (a) {
        rollbackGrant(a);
        a.sum.note = '대기(작업자 합류 실패)';
        pushParty(a.partyOf); save(); render();
      }
      return;
    }
    if (!a) return;
    // 입금이 있는 상태 응답은 금고를 비운 개인 저장본과 함께 반영한다.
    if (m.blob && (m.type === 'saved' || m.type === 'status' || m.type === 'collected')) {
      a.blob = m.blob; delete a.workerXp;
      finishUnsaved(a);
    }
    if (m.status?.earned?.length) noteEarned(a, m.status.earned);
    if (m.status) delete m.status.earned;
    if (m.status?.ah) tally(a, m.status.ah);
    if (m.status?.lifts) {   // v2.26d 심층 던전 승강기: 한 모험가가 뚫으면 길드 전체가 같이 쓴다
      let up = false; const L = st.lifts ||= {};
      for (const [k, v] of Object.entries(m.status.lifts)) if ((v | 0) > (L[k] | 0)) { L[k] = v | 0; up = true; }
      if (up) { save(); pushGuild(); toast('심층 승강기 개통 · ' + Object.entries(L).map(([k, v]) => k + ' ' + (v + 1) + '층').join(' · ')); }
    }
    const transfer = m.status?.deposit || m.status?.stash || m.type === 'collected';
    if (transfer) vaultSync();
    if (m.status?.deposit > 0) { st.gold += m.status.deposit; delete m.status.deposit; save(); }
    if (m.status?.stash) { stashAdd(m.status.stash); delete m.status.stash; save(); }
    if (m.type === 'collected') { st.gold += m.n; save(); }
    if (transfer) vaultPush();
    if (m.status?.raid?.done && st.raid?.id === m.status.raid.id && st.raid.lead === id) finishRaid(m.status.raid.done);   // v2.30a 레이드 끝
    if (m.status && !m.status.raid && m.status.help !== (a.sum?.help || '') && m.status.help)   // v2.26e 보스 지원 알림
      toast(m.status.help === 'ask' ? '🆘 ' + a.name + ' 파티 · 보스 2번 실패, 지원 요청' : '🤝 ' + a.name + ' 파티 · 보스 지원 출발');
    if (m.status) { stripAlerts(a, a.sum || {}, m.status); trackRate(a, m.status); Object.assign(a.sum, m.status, { note: m.status.err ? '엔진 오류: ' + m.status.err : a.sum.redirect || '' }); }
    if (m.mask && rec) { rec.mask = m.mask; rec.maskImg = null; }
    if (m.rack?.length) { rackEvents(m.rack.filter(e => !e.took)); save(); }
    if (m.pxp && Object.keys(m.pxp).length) { partyXp(m.pxp); save(); }
    if (m.type === 'equipped') equipReply(a, m);   // v2.31b
    if (m.type === 'saved' && m.blob) save();
    if (m.status?.halted && rec?.ready) { recover(rec); return; }
    if ((m.type === 'saved' || m.type === 'collected') && !m.retry) {
      const op = m.type === 'collected' ? 'collect' : m.final ? 'stop' : 'save';
      const i = rec.waits.findIndex(q => !q.id || q.id === id && q.op === op && (!m.ticket || m.ticket === q.ticket));
      if (i >= 0) rec.waits.splice(i, 1)[0](m);
    }
    if (m.type === 'status') retryUnsaved(a, rec);
    // 여러 명의 상태가 한꺼번에 도착해도 화면은 한 번만 그린다.
    if (!workerRenderPending) {
      workerRenderPending = true;
      requestAnimationFrame(() => { workerRenderPending = false; render(); });
    }
  }
  let workerRenderPending = false;
  let ticket = 0;
  function ask(id, msg) {
    const rec = workers.get(id);
    if (!rec) return Promise.resolve(null);
    return new Promise(res => {
      Object.assign(res, { id, op: msg.type, ticket: ++ticket });
      rec.waits.push(res);
      rec.w.postMessage({ ...msg, id, ticket: res.ticket });
      // 종료는 최종 응답 또는 recover의 실제 작업자 종료까지 소유권을 유지한다.
      if (msg.type !== 'stop') setTimeout(() => {
        const i = rec.waits.indexOf(res);
        if (i >= 0) rec.waits.splice(i, 1)[0](null);
      }, 8000);
    });
  }
  function stopWorker(id, noRefill) {
    if (stopping.has(id)) return stopping.get(id);
    const rec = workers.get(id);
    if (!rec) return Promise.resolve(true);
    // 여러 파티를 한꺼번에 옮길 때, 먼저 빠진 대원이 옛 작업자에 다시 타지 않게 한다.
    const done = Promise.resolve().then(async () => {
      const results = await Promise.all(membersOf(id).filter(m => workers.has(m.id)).map(m => stopWorker(m.id, true)));
      if (results.includes(false)) return false;
      if (workers.get(id) !== rec) return true;
      const reply = await ask(id, {type: 'stop'});
      if ((!reply?.final || reply.blob === null || reply.session != null && !reply.blob) && workers.get(id) === rec) {
        toast('작업자 저장 실패 · 다시 시도해 주세요'); return false;
      }
      dropEquipWaits(id, rec);   // v2.34c 'stop' 답이 왔으면 그 앞의 'equip' 답도 이미 왔다(작업자는 순서대로 답함)
      if (workers.get(id) !== rec) return true;
      rec.sessions.delete(id); rec.members.delete(id); rec.fieldMembers.delete(id); workers.delete(id);
      if (!rec.members.size) rec.w.terminate();
      const a = adv(id);
      if (a) a.sum.note = '대기';
      return true;
    }).finally(() => {
      stopping.delete(id);
      if (!noRefill) fillWaiting();
    });
    stopping.set(id, done);
    return done;
  }
  setInterval(() => { if (!st) return; for (const id of workers.keys()) ask(id, { type: 'save' }); if (st.viewing) syncViewed(); else save(); }, 60000);
  setInterval(() => { try { raidTick(); } catch (e) { console.warn(e); } }, 5000);   // v2.30a
  // v2.22o 작업자 사고 대비: 멈췄거나(오류로 루프 정지) 15초 넘게 소식이 없으면(먹통) 끄고 마지막 저장본으로 다시 띄운다.
  //   10분에 3번 넘게 다시 켜면 그 모험가는 10분 쉬게 한다(계속 터지는 걸 무한 반복하지 않게).
  function recover(rec) {
    if (rec.dead) return; rec.dead = true;
    try { rec.w.terminate(); } catch {}
    for (const r of rec.waits.splice(0)) r(null);
    const ids = [...rec.members], now = Date.now();
    for (const id of ids) {
      workers.delete(id); dropEquipWaits(id, rec);
      const a = adv(id); if (!a) continue;
      rollbackGrant(a, true);
      a.restarts = (a.restarts || []).filter(t => now - t < 600000); a.restarts.push(now);
      if (a.restarts.length > 3) { a.engineHalt = now + 600000; a.sum.note = '⚠ 엔진이 자꾸 멈춰 10분 쉬는 중'; }
      else a.sum.note = '🔧 엔진이 멈춰 마지막 저장으로 다시 켜는 중';
    }
    save(); render();
    setTimeout(() => { for (const id of ids) { const a = adv(id); if (a && !a.partyOf) startWorker(a); } for (const id of ids) { const a = adv(id); if (a?.partyOf) startWorker(a); } }, 1500);
  }
  setInterval(() => {
    const now = Date.now();
    for (const rec of new Set(workers.values())) if (rec.ready ? now - rec.lastMsg > 15000 : now - rec.born > 90000) recover(rec);
  }, 5000);

  // ---- 시점 바꾸기 ----
  // v2.22i 보는 모험가의 창고 골드 칸은 길드 금고 그 자체: 바뀐 만큼 금고에 더하고 다시 금고 값으로 맞춘다
  //   장비·주문서·재료(창고 칸 전부)도 같은 식: st.stash가 길드 창고, 보는 모험가의 창고 칸은 그 사본.
  let vaultSeen = null;
  function nextUid() {
    return st.stashUid = Math.max(st.stashUid || 1, ...(st.stash || []).map(e => e.uid || 0)) + 1;
  }
  function repairOwnership() {
    const ids = new Set(), uids = new Set(), serials = new Map();
    const rows = new Map();
    function unique(it) {
      if (!it?.kind) return;
      while (!it.id || ids.has(it.id)) it.id = 'repair-' + (st.repairSerial = (st.repairSerial || 0) + 1);
      ids.add(it.id);
      const parts = /^(.+?)-(?:bow-)?([0-9]+)$/.exec(it.id);
      if (parts) serials.set(parts[1], Math.max(serials.get(parts[1]) || 0, +parts[2]));
      if (/^hq-(bow-)?[0-9]+$/.test(it.id)) st.craftSerial = Math.max(st.craftSerial || 0, +it.id.split('-').pop());
    }
    for (const a of st.advs) {
      a.sum ||= { lv: 1 };
      if (a.task?.aim === 'raid' && (!st.raid || a.task.raid?.id !== st.raid.id)) a.task = null;
      if (!a.blob) continue;
      let d;
      try { d = JSON.parse(a.blob); } catch { continue; }
      if (!d?.cls || !D().CLASSES[d.cls]) continue;
      d.gearOwner = a.id;
      const items = [...Object.values(d.gear || {}), ...(d.gearBag || [])].filter(Boolean);
      const t = d.pendingTemper, target = t && items.filter(it => it.id === t.itemId);
      const selected = t && (target.find(it => it.options?.[t.optIndex]?.key === t.oldOpt?.key && it.options?.[t.optIndex]?.value === t.oldOpt?.value) || target[0]);
      for (const it of items) unique(it);
      if (selected) t.itemId = selected.id;
      for (const e of [...(d.vault?.slots || []), ...(d.depotShared?.slots || [])]) unique(e.item);
      rows.set(a, d);
    }
    const t = st.hqTemper, matches = t && (st.stash || []).filter(e => e.uid === t.uid);
    const target = t && (matches.find(e => e.item?.options?.[t.optIndex]?.key === t.oldOpt?.key && e.item?.options?.[t.optIndex]?.value === t.oldOpt?.value) || matches[0]);
    for (const e of st.stash || []) if (e.k === 'gear') {
      if (!(e.uid > 0) || uids.has(e.uid)) e.uid = nextUid();
      uids.add(e.uid); st.stashUid = Math.max(st.stashUid || 1, e.uid); unique(e.item);
    }
    if (target) t.uid = target.uid;
    for (const e of st.rack || []) { unique(e.item); st.nextRack = Math.max(st.nextRack || 0, +String(e.id).slice(1) || 0); }
    for (const e of st.overflow || []) unique(e.item);
    for (const [a, d] of rows) {
      if (serials.has(a.id)) d.gearSerial = Math.max(d.gearSerial || 0, serials.get(a.id));
      a.blob = JSON.stringify(d);
    }
    st.awaySerial = Math.max(st.awaySerial || 0, serials.get('away') || 0);
    if (st.stash?.length) {
      const old = st.stash; st.stash = [];
      // 재련 중인 한 점은 이전 과정에서 대기 창고로 밀리지 않는다.
      if (target && (old.length > guild().vaultSlots || old.some(e => e.k === 'item' && e.n > D().VAULT_BOX.stackCap))) old.unshift(old.splice(old.indexOf(target), 1)[0]);
      for (const e of old) {
        if (e.k === 'gear' && st.stash.length < guild().vaultSlots) st.stash.push(e);
        else stashAdd([e]);
      }
    }
  }
  function drainOverflow() {
    if (st.overflow?.length && ((st.stash || []).length < guild().vaultSlots || st.overflow.some(e => e.k === 'item'))) stashAdd(st.overflow.splice(0));
    for (const [k, n] of Object.entries(st.raidPending || {})) st.raidPending[k] -= addRes(k, n);
  }
  function stashAdd(list) {
    const S = st.stash ||= [];
    for (const e of list || []) {
      if (e.k === 'item') {
        const n = G().addStack({ slots: S }, e.id, e.n, guild().vaultSlots, D().VAULT_BOX.stackCap);
        if (n < e.n) {
          const rest = st.overflow ||= [], h = rest.find(x => x.k === 'item' && x.id === e.id);
          if (h) h.n += e.n - n; else rest.push({ k: 'item', id: e.id, n: e.n - n });
        }
      } else if (e.k === 'gear') {
        const copy = JSON.parse(JSON.stringify(e));
        if (S.length < guild().vaultSlots) S.push({ ...copy, uid: nextUid() });
        else (st.overflow ||= []).push(copy);
      }
    }
  }
  function counts(slots) { const o = {}; for (const e of slots) if (e.k === 'item') o[e.id] = (o[e.id] || 0) + e.n; return o; }
  // 전환 중 장비·자재 편집은 잠그되, 기존 전경은 마지막 순간까지 저장할 수 있다.
  let viewBusy = false;
  const fgActor = () => st?.viewing ? G()?.S?.world?.localActor : null;
  // v2.34c 코덱스 검토 6: 본부가 쓰는 중인 장비(작업자 장착 대기·재련 선택 대기)는 마을 금고에서 못 꺼내게 표시
  const hqLocked = uid => pendingEq.has(uid) || st.hqTemper?.uid === uid;
  function markLocks() {
    const p = fgActor();
    for (const e of p?.vault?.slots || []) if (e.k === 'gear') { if (hqLocked(e.uid)) e.hqLock = true; else delete e.hqLock; }
  }
  // v2.34c 코덱스 검토 4: 본부에서 창고를 고친 뒤에는 전경 창고로 '밀어 넣기'만(다시 당겨 오면 옛 사본이 덮어씀)
  function vaultPush() {
    const p = fgActor();
    if (!p?.vault || vaultSeen == null) return;
    p.vault.gold = st.gold;
    p.vault.slots = JSON.parse(JSON.stringify(st.stash || []));
    p.vault.nextUid = (st.stashUid || 1) + 1;
    vaultSeen = { gold: st.gold, items: counts(st.stash || []), gear: new Set((st.stash || []).filter(e => e.k === 'gear').map(e => e.uid)) };
    markLocks();
  }
  function vaultSync() {
    const p = fgActor();
    if (!p?.vault) { vaultSeen = null; return; }
    const before = vaultSeen && JSON.stringify([vaultSeen.gold, vaultSeen.items, [...vaultSeen.gear]]);
    const v = Math.floor(p.vault.gold || 0), cur = p.vault.slots || [];
    st.stash ||= [];
    if (vaultSeen == null) {   // 처음 보면 이 모험가 창고에 있던 것을 길드 창고로 옮긴다
      st.gold = Math.max(0, st.gold + v); stashAdd(cur);
    } else {
      st.gold = Math.max(0, st.gold + v - vaultSeen.gold);
      const now = counts(cur);
      for (const id of new Set([...Object.keys(now), ...Object.keys(vaultSeen.items)])) {
        const d = (now[id] || 0) - (vaultSeen.items[id] || 0); if (!d) continue;
        if (d > 0) stashAdd([{ k: 'item', id, n: d }]);
        else G().removeStack({ slots: st.stash }, id, -d);
      }
      const curGear = new Map(cur.filter(e => e.k === 'gear').map(e => [e.uid, e]));
      st.stash = st.stash.filter(e => e.k !== 'gear' || !vaultSeen.gear.has(e.uid) || curGear.has(e.uid));   // 꺼내 간 장비
      for (const [uid, e] of curGear) {
        if (!vaultSeen.gear.has(uid)) stashAdd([e]);   // 새로 맡긴 장비
        else { const i = st.stash.findIndex(x => x.k === 'gear' && x.uid === uid); if (i >= 0) st.stash[i] = JSON.parse(JSON.stringify(e)); }   // 대장간 강화 따위로 바뀐 것
      }
    }
    for (const e of st.stash) if (e.hqLock) delete e.hqLock;
    const current = JSON.stringify([v, counts(cur), cur.filter(e => e.k === 'gear').map(e => e.uid)]);
    if (before !== current) needsSnapshot = true;
    vaultSeen = vaultSeen || {};
    drainOverflow(); vaultPush();
  }
  function foreground(id) { return id === st?.viewing ? fgActor() : guests.get(id); }
  function grantPending(a, p) {
    const n = wholeXp(a.pendingXp);
    if (!n || !G().withActor(p.id, () => G().grantXp(n))) return false;
    a.pendingXp = Math.max(0, a.pendingXp - n);
    needsSnapshot = true;
    return true;
  }
  function attachParty(leader, restart = false) {
    const g = G(), w = g.S.world, head = w.localActor, party = membersOf(leader.id);
    if (!party.length) { delete w.waitingParty; return; }
    if (g.S.cave || w.horde?.cave) { w.waitingParty = true; return; }
    delete w.waitingParty;
    w.viewParty = true;
    partyXp(g.partyXp());
    g.setGuildParty([]);
    for (const a of party) {
      if (workers.has(a.id)) continue;
      let p = guests.get(a.id);
      if (p && !restart && (p.caveId || p.autoHunt?.on)) continue;
      if (!p) {
        try { p = g.addGuestBlob(a.blob, a.id, a.blob ? undefined : { gearOwner: a.id, cls: a.cls, gender: a.gender, look: a.look }); }
        catch (e) { console.warn(e); }
        if (!p) { a.sum.note = '저장 복원 실패 · 합류 대기'; continue; }
        p.gearOwner = a.id;
        guests.set(a.id, p);
        w.fieldRosterTick = -1;
      }
      g.withActor(p.id, () => {
        g.applyGuild(guild()); g.setGuildParty([]);
        grantPending(a, p);
        if (p.twoOptions) p.twoOptions.enabled = true;
        if (p.autoHunt?.on) g.dispatch({ type: 'autoHunt', op: 'stop' });
        const ok = g.dispatch({ type: 'autoHunt', op: 'start', aim: 'xp', follow: head.id,
          route: leader.task?.route, homeRed: leader.task?.homeRed });
        a.sum.note = ok ? '' : '합류 대기';
      });
    }
  }
  function refreshViewed() {
    const g = G(), head = fgActor();
    if (!head) return;
    vaultSync();
    if (g.S.world.waitingParty && !g.S.cave && !g.S.world.horde?.cave) attachParty(adv(st.viewing));
    const events = g.rackEvents?.(), xp = g.partyXp?.();
    rackEvents(events); partyXp(xp);
    let changed = !!events?.length || !!Object.keys(xp || {}).length;
    for (const [id, p] of [[st.viewing, head], ...guests]) {
      const a = adv(id);
      if (grantPending(a, p)) changed = true;
      if (p !== head && p.vault) {
        const gold = Math.floor(p.vault.gold || 0);
        if (gold > 0) { p.vault.gold -= gold; st.gold += gold; changed = true; }
        if (p.vault.slots?.length) {
          const items = p.vault.slots.splice(0);
          stashAdd(items); changed = true;
        }
      }
      const r = g.autoHuntSummary?.(p);
      if (r) tally(a, { min: r.min, kills: r.kills, gold: Math.round(r.gold), scrolls: r.scrolls, bossMats: r.bossMats,
        good: r.good, deaths: r.deaths, fallback: r.fallback, land: r.land, route: r.route, aim: r.aim });
      for (const [key, n] of Object.entries(p.deepReach || {})) {
        const lifts = st.lifts ||= {};
        if (n > (lifts[key] || 0)) { lifts[key] = n; pushGuild(); }
      }
      Object.assign(a.sum, { lv: p.lv, xp: p.xp, hp: Math.round(p.hp), maxhp: p.maxhp, gold: Math.floor(p.gold),
        red: p.inv?.red || 0, dead: !!p.dead, kills: p.kills, cave: !!p.caveId, region: g.S.region,
        phase: p.autoHunt?.on ? p.autoHunt.phase : 'manual', seal: p.res?.dungeonSeal | 0,
        lands: Object.entries(p.regions || {}).filter(([, r]) => r?.campFound).map(([k]) => k) });
    }
    if (changed) vaultPush();
    return changed || needsSnapshot;
  }
  function syncViewed(refreshed = false) {
    const g = G(), p = fgActor();
    if (!p) return !needsSnapshot;
    needsSnapshot = true;
    if (!refreshed) refreshViewed();
    // 전원 직렬화가 끝나기 전에는 아무도 빼지 않는다. 개인 저장에 공용 창고 사본은 남기지 않는다.
    const vault = p.vault, snapshots = new Map();
    try {
      if (vault) p.vault = { ...vault, gold: 0, slots: [] };
      if (!g.saveGame()) return fail();
      const head = JSON.parse(localStorage.getItem(SAVE_KEY));
      delete head.vault;
      snapshots.set(st.viewing, JSON.stringify(head));
      for (const id of guests.keys()) snapshots.set(id, g.guestBlob(id));
      if ([...snapshots.values()].some(b => !b)) return fail();
      for (const [id, blob] of snapshots) adv(id).blob = blob;
      needsSnapshot = false;
      return save();
    } catch { return fail(); }
    finally { p.vault = vault; }
  }
  function releaseGuest(id) {
    const blob = G().removeGuest(id);
    if (!blob) return false;
    adv(id).blob = blob;
    guests.delete(id);
    return true;
  }
  function view(id) { return enqueue(() => viewNow(id)); }
  async function viewNow(id) {
    const a = adv(id), g = G();
    if (!a || a.partyOf) return;
    if (inRaid(a)) return toast('🛡 레이드 중엔 보기로 못 옮겨요 — 끝나면 원래 일로 돌아와요');
    if (st.viewing === id) { attachParty(a); syncViewed(); return close(); }
    const prev = adv(st.viewing), team = [a, ...membersOf(id)];
    for (const m of team) reserved.add(m.id);
    try {
      // 기다리는 동안에는 이전 세계가 계속 주인이다. 마지막 응답 뒤 동기적으로 교체한다.
      if (workers.has(id)) toast(a.name + ' 불러오는 중…');
      viewBusy = true;
      try {
        for (const m of team) if (workers.has(m.id) && !await stopWorker(m.id, true)) return;
      } finally { viewBusy = false; }
      if (team.some(m => workers.has(m.id)) || inRaid(a)) return;
      if (!syncViewed()) return toast('저장 실패 · 보기를 유지해요');
      if (a.blob) {
        try { localStorage.setItem(SAVE_KEY, a.blob); } catch { return fail(); }
        if (!g.loadGame()) {
          if (prev?.blob) localStorage.setItem(SAVE_KEY, prev.blob);
          return toast('저장 복원 실패 · 보기를 유지해요');
        }
      } else g.newGame(a.cls, a.gender, { gearOwner: a.id, look: a.look, race: 'human', twoPrologue: true, skipPrologue: true });
      // 이전 세계 전체가 교체됐다. 보따리는 이미 저장 사본에만 정산됐다.
      guests.clear(); vaultSeen = null; st.viewing = id;
      g.S.p.gearOwner = a.id;
      UI.showPlayer(g.S.p.cls);
      g.applyGuild(guild()); g.setGuildParty([]); g.setRack(availableRack());
      grantPending(a, g.S.world.localActor);
      applyTaskHere(a); attachParty(a); syncViewed();
      close(); toast('👁 ' + a.name + ' 시점');
    } finally {
      for (const m of team) reserved.delete(m.id);
      if (prev?.task && prev.id !== st.viewing) startWorker(prev);
      fillWaiting();
    }
  }
  function applyTaskHere(a) {
    const g = G(), p = g.S.world.localActor;
    if (p.autoHunt?.on) g.dispatch({ type: 'autoHunt', op: 'stop' });
    if (!a.task) return;
    const R = D().WORLD_REGIONS[a.task.land], here = D().worldRegion(g.S.region)?.id;
    if (here !== a.task.land && R?.camp && R.meadow) g.dev.moveRegion(a.task.land, false, true, R.camp);
    else if (here !== a.task.land && a.task.land === 'basin' && R?.legacy) { g.dev.stashRegion(); g.dev.moveRegion(R.legacy.id, false, false, R.camp); }   // 분지로(역마차와 같은 길)
    if (p.twoOptions) p.twoOptions.enabled = true;
    if (a.task.abyssTier && p.demonSiege?.throne?.firstEver) g.setDemonSiegeTier?.(p, Math.min(p.demonSiege.maxTier | 0 || 1, a.task.abyssTier));   // v2.49h
    g.dispatch({ type: 'autoHunt', op: 'start', route: a.task.route, homeRed: a.task.homeRed, aim: a.task.aim, dungeon: a.task.dungeon || null });
  }
  function setTask(id, task) { return enqueue(() => setTaskNow(id, task)); }
  async function setTaskNow(id, task) {
    const a = adv(id);
    if (!a || a.partyOf) return;
    if (st.viewing === id) {
      if (!syncViewed()) return toast('저장 실패 · 파견을 유지해요');
      const g = G();
      for (const p of g.S.players.values()) if (p.caveId) g.leaveActorFromCave(p, g.S.world);
    }
    a.task = task; if (a.sum) delete a.sum.redirect; save();
    if (st.viewing === id) { applyTaskHere(a); attachParty(a, true); syncViewed(); return render(); }
    if (workers.has(id)) { if (!await stopWorker(id, true)) return; if (task) startWorker(a); }   // v2.22l 땅·목적이 바뀌면 맞는 채널로 다시
    else if (task) startWorker(a);
    fillWaiting();
    render();
  }
  async function collect(id) {
    const a = adv(id);
    if (blocked()) return;
    if (foreground(id)) {
      const p = foreground(id), n = Math.floor(p.gold / 2);
      p.gold -= n; st.gold += n; if (!syncViewed()) return; toast(a.name + '에게서 회비 ' + n + '골드');
    } else if (workers.has(id)) {
      const m = await ask(id, { type: 'collect', n: Math.floor((a.sum.gold || 0) / 2) });
      if (m && !failed) toast(a.name + '에게서 회비 ' + m.n + '골드');
    }
    else toast('쉬는 모험가는 보기로 불러온 뒤 받을 수 있다');
    render();
  }
  function hire(i) {
    if (blocked()) return toast(failureText);
    vaultSync();
    const r = st.board[i], cost = hireCost();
    if (!r) return;
    if (st.advs.length >= hallCap(guild().hall)) return toast('숙소가 가득 찼다 (' + st.advs.length + '/' + hallCap(guild().hall) + ') · 길드 숙소를 늘리자');
    if (st.gold < cost) return toast('금고가 모자라다 (' + cost + '골드)');
    st.gold -= cost; st.advs.push(newAdv(r)); st.board[i] = recruit(); vaultPush(); if (!save()) return; render();
    toast(r.name + ' 고용!');
  }
  // ---- 시험 ----
  async function setMaxWorkers(n) {
    st.workerLimit = n; save();
    while (realWorkers().size > n) {
      const all = [...realWorkers()], last = all.reverse().find(r => all.some(o => o !== r && o.land === r.land)) || all[0];   // v2.30a 코덱스 1-3: 같은 땅 두 번째 채널부터 닫는다(다른 땅이 굶지 않게)
      for (const id of [...last.members]) if (!await stopWorker(id, true)) return;
    }
    for (const a of st.advs) if (a.task && !a.partyOf) a.sum.note = '';
    fillWaiting();
    toast('동시 작업자 ' + n + '개'); render();
  }
  function testGold() { st.gold += 10000; save(); toast('금고 +10000 (시험)'); render(); }
  function testHire() {
    for (let i = 0; i < 4; i++) st.advs.push(newAdv(recruit()));
    save(); toast('모험가 4명 공짜 고용 (시험)'); render();
  }
  // ---- v2.22g 길드 방침: 고르면 파티원이 아닌 모험가 전원에게 목적을 나눠 준다(높은 레벨부터 성 방어 → 돈·주문서·희귀템 → 나머지 레벨업) ----
  const POLICY = {
    grow: { name: '성장', hint: '전원 레벨업', want: {} },
    balance: { name: '균형', hint: '성 방어 1 · 돈 1 · 주문서 1 · 나머지 레벨업', want: { defend: 1, gold: 1, scroll: 1 } },
    money: { name: '돈', hint: '절반 돈 벌기 · 나머지 레벨업', want: { gold: .5 } },
    gear: { name: '장비', hint: '희귀템 1 · 주문서 1 · 재료 1 · 나머지 레벨업', want: { rare: 1, scroll: 1, mats: 1 } },
    guard: { name: '수비', hint: '성 방어 2 · 나머지 레벨업', want: { defend: 2 } },
  };
  function bestLand(a, allowed) {   // 레벨업용: 야영지 찾은 땅 중 권장 레벨이 (내 레벨-3) 이하에서 가장 높은 곳
    const lv = a.sum?.lv || 1, R = D().WORLD_REGIONS;
    return [...new Set(['basin', ...(a.sum?.lands || [])])].filter(l => R[l]?.levels && !R[l].raidOnly && R[l].levels.entry <= Math.max(1, lv - 3) && (!allowed || allowed.includes(l)))
      .sort((x, y) => R[y].levels.entry - R[x].levels.entry)[0] || 'basin';
  }
  // v2.29e 방침 배치: 먼저 각자 맞는 곳을 고르고(던전 목적은 레벨 맞는 높은 티어로 승격), 땅이 작업자 수보다 많으면
  // 인원이 많은 땅부터 작업자 수만큼 남기고 나머지는 그 안에서 다시 고른다(열린 작업자에 합승 → '대기' 없음)
  function planPolicy(list, slots) {
    const AIMS = D().AUTO_HUNT.aims, out = new Map();
    const pick = (a, aim, allowed) => {
      const A = AIMS[aim] || {};
      if (A.cave) { const b = bestDungeonFor(a, aim, { upgrade: true, allowed }); if (b) return { aim: b.aim, land: b.land, dungeon: b.dungeon }; }
      return { aim, land: A.cave && !A.wide || A.basin ? 'basin' : bestLand(a, allowed) };
    };
    list.forEach((a, i) => { const aim = slots[i] && aimOpen(slots[i]) ? slots[i] : 'xp'; out.set(a.id, { want: aim, ...pick(a, aim) }); });   // 작전실이 아직 안 연 목적은 레벨업으로
    const counted = list.filter(a => a.id !== st.viewing), cap = maxWorkers(), lands = new Map();
    for (const a of counted) { const l = out.get(a.id).land, e = lands.get(l) || { n: 0, lv: 0, must: false }; e.n += 1 + membersOf(a.id).length; e.lv += a.sum?.lv || 1; e.must ||= !!AIMS[out.get(a.id).want]?.basin; lands.set(l, e); }
    if (lands.size <= cap) return out;
    const allowed = [...lands.entries()].sort(([, x], [, y]) => (y.must - x.must) || (y.n - x.n) || (y.lv - x.lv)).slice(0, cap).map(([l]) => l);
    // v2.29f 안티 검토 4: 남은 땅 중 갈 수 있는 곳이 없는 모험가가 있으면 분지를 꼭 남긴다(모르는 높은 땅에 떨구지 않게)
    if (!allowed.includes('basin') && counted.some(a => !allowed.includes(out.get(a.id).land) && !allowed.some(l => (a.sum?.lands || []).includes(l) && bestLand(a, [l]) === l))) allowed[allowed.length - 1] = 'basin';
    for (const a of counted) {
      const t = out.get(a.id); if (allowed.includes(t.land)) continue;
      let u = pick(a, t.want, allowed);
      if (!allowed.includes(u.land)) u = { aim: 'xp', land: bestLand(a, allowed) };
      if (!allowed.includes(u.land)) u = { aim: 'xp', land: allowed.includes('basin') ? 'basin' : allowed[0] };
      out.set(a.id, { want: t.want, ...u });
    }
    return out;
  }
  // ---- v2.30a D4a 레이드 소집(안티 D4 지시서, 주인 '추천대로' 12-15) ----
  // 파티 여럿(8~12명)을 레이드 땅 작업자 하나에 태운다. 대장은 입구에서 모으고 들어가고, 나머지 파티장은 대장 지원으로 붙는다.
  // 한 번 돌면 원래 하던 일로. 레이드는 작업자 전용이라 보기를 다른 모험가로 옮긴다.
  // v2.30b D4b: 레이드 3종(용광로 Lv22 · 칼데라 Lv30 · 제단 Lv38). 키를 안 주면 용광로(v2.30a 호환)
  const RAID_KEY = 'waste_smelter';
  const RAIDS = () => Object.entries(window.CaveRooms?.config || {}).filter(([, c]) => c.kind === 'raid').sort((x, y) => x[1].level - y[1].level).map(([k]) => k);
  const raidCfg = (key = RAID_KEY) => window.CaveRooms?.config?.[key];
  const inRaid = a => !!a && (a.task?.aim === 'raid' || adv(a.partyOf)?.task?.aim === 'raid');
  const raidRules = key => D().raidRules ? D().raidRules(key) : D().RAID_RULES;   // v2.35b 레이드마다 인원·쉬는 시간
  // 구 본부는 밀림 제단 전적 + 개인 밀림 야영지로 참가 자격을 판정했다.
  // 한 번만 변환해 이후 밀림 제단을 깨더라도 새 개방 조건을 건너뛰지 않는다.
  function migrateFieldRaid() {
    if (st.fieldRaidMoved) return;
    let complete = true;
    const oldOpen = st.raidClears?.jungle_altar > 0 || st.raidClears?.four_altar > 0 || st.raid?.key === 'four_altar';
    for (const a of st.advs) {
      let d;
      try { if (a.blob) d = JSON.parse(a.blob); } catch { /* 손상된 저장은 그대로 둔다 */ }
      const r = d && (d.regions ||= {}), lands = (a.sum ||= {}).lands ||= [];
      const running = a.task?.dungeon === 'four_altar';
      if (running) a.task.land = 'lost';
      if (!running && !r?.monolith?.bossFirst && !r?.lost?.open && !lands.includes('lost') &&
          !(oldOpen && (lands.includes('jungle') || r?.jungle?.campFound))) continue;
      if (!lands.includes('lost')) lands.push('lost');
      if (a.blob && !r) complete = false;
      if (r) {
        Object.assign(r.lost ||= {}, { open:true, arrived:true, campFound:true });
        a.blob = JSON.stringify(d);
      }
    }
    st.fieldRaidMoved = complete;
  }
  const islandOpen = () => st.advs.some(a => a.sum?.lands?.includes('lost'));
  function hasLand(a, land) {
    const lands = a?.sum?.lands || [];
    return lands.includes(land) || (land === 'lost' && lands.includes('monolith') && islandOpen());
  }
  function raidLocked(key) {
    const cfg = raidCfg(key);
    if (cfg?.field && !islandOpen()) return D().FIELD_RAID.locked;
    const a = cfg?.after;
    return a && !(st.raidClears?.[a] > 0) ? (raidCfg(a)?.name || a) + ' 성공 뒤 열려요' : '';
  }
  const raidCdLeft = (key = RAID_KEY) => Math.max(0, (st.raidCd?.[key] || 0) - Date.now());
  const partySize = id => 1 + membersOf(id).length;
  const raidSet = ids => new Set(ids.flatMap(id => [id, ...membersOf(id).map(m => m.id)]));
  function raidFor(a) {   // 대장이 야영지를 찾은 레이드 중 대장 레벨에 맞는 가장 높은 것(없으면 가장 낮은 것)
    const open = RAIDS().filter(k => hasLand(a, raidCfg(k).land) && !raidLocked(k));
    return open.filter(k => raidCfg(k).level <= (a.sum?.lv || 1)).pop() || open[0] || RAID_KEY;
  }
  function raidPick(leadId, key = RAID_KEY) {   // 처음 고른 파티: 대장 + 레벨 높은 파티부터 8명 넘을 때까지(12명 안)
    const cfg = raidCfg(key), R = raidRules(key), out = [leadId];
    let n = partySize(leadId);
    for (const l of st.advs.filter(l => !l.partyOf && l.id !== leadId && hasLand(l, cfg?.land)).sort((x, y) => (y.sum?.lv || 1) - (x.sum?.lv || 1))) {
      if (n >= R.minPlayers) break;
      if (n + partySize(l.id) <= R.maxPlayers) { out.push(l.id); n += partySize(l.id); }
    }
    return out;
  }
  function raidCheck(leadId, ids, key = RAID_KEY) {
    const R = raidRules(key), cfg = raidCfg(key), n = ids.reduce((x, id) => x + partySize(id), 0);
    if (!cfg) return '레이드 준비 중';
    if (raidLocked(key)) return raidLocked(key);
    if (st.raid) return '이미 레이드 진행 중';
    if (raidCdLeft(key) > 0) return '재도전 ' + Math.ceil(raidCdLeft(key) / 60000) + '분 남음';
    if (!aimOpen('raid')) return '작전실 ' + D().AUTO_HUNT.aims.raid.ops + '단계부터';
    if (ids.some(id => !hasLand(adv(id), cfg.land))) return cfg.field ? D().FIELD_RAID.needCamp : landName(cfg.land) + ' 야영지를 찾은 파티만';
    if (n < R.minPlayers || n > R.maxPlayers) return '편성 ' + n + '명 — ' + R.minPlayers + '~' + R.maxPlayers + '명이어야 해요';
    const set = raidSet(ids);
    if (st.viewing && set.has(st.viewing) && !st.advs.some(x => !x.partyOf && !set.has(x.id))) return '화면에 비출 모험가 1명은 남겨야 해요';
    const keep = [...realWorkers()].filter(r => [...r.members].some(m => !set.has(m)));   // 레이드로 빠지고 남는 작업자
    if (!keep.some(r => r.land === cfg.land && [...r.members].filter(m => !set.has(m)).length + n <= WORKER_ADV_MAX) && keep.length >= maxWorkers())   // v2.35e 코덱스 검토 6: 레이드로 빠질 인원은 빼고 센다
      return '작업자 ' + maxWorkers() + '개 모두 사용 중 — 한 땅을 비워 주세요';
    return '';
  }
  async function startRaid(leadId, ids, homeRed, key = RAID_KEY) {
    ids = [leadId, ...ids.filter(x => x !== leadId)];
    const why = raidCheck(leadId, ids, key); if (why) { toast(why); return false; }
    const cfg = raidCfg(key), set = raidSet(ids), size = set.size;
    if (st.viewing && set.has(st.viewing)) {
      const alt = st.advs.find(x => !x.partyOf && !set.has(x.id));
      toast('🛡 ' + adv(st.viewing).name + ' 레이드 합류 · 보기는 ' + alt.name + '(으)로');
      await view(alt.id);
      if (st.viewing !== alt.id) return false;
    }
    const id = 'r' + Date.now().toString(36);
    st.raid = { id, key, lead: leadId, parties: ids, size, prev: Object.fromEntries(ids.map(x => [x, adv(x).task || null])), at: Date.now() };
    st.lastRaidSquad = { key, ids: ids.slice() };
    save();
    const base = { land: cfg.land, aim: 'raid', dungeon: key, route: 'sweep', homeRed };
    await setTask(leadId, { ...base, raid: { id, size, lead: null } });
    for (const x of ids.slice(1)) await setTask(x, { ...base, raid: { id, size, lead: leadId } });
    toast('🛡 레이드 소집 · ' + cfg.name + ' · ' + size + '명 · ' + adv(leadId).name + ' 대장');
    stripAlert('🛡 ' + cfg.name + ' 레이드 소집 ' + size + '명', 'up');
    return true;
  }
  async function finishRaid(outcome) {
    const r = st.raid; if (!r) return;
    st.raid = null;
    const R = raidRules(r.key), cd = outcome === 'clear' ? R.clearCd : outcome === 'fallen' ? R.wipeCd : 0;
    if (cd) (st.raidCd ||= {})[r.key] = Date.now() + cd * 1000;
    if (outcome === 'clear') deliverRaid(r.key);   // v2.31a 본부 공방 몫
    st.raidLog = [{ key: r.key, outcome, size: r.size, at: Date.now() }, ...(st.raidLog || [])].slice(0, 3);
    const returning = r.parties.map(adv).filter(a => a?.task?.aim === 'raid');
    for (const a of returning) a.task = r.prev[a.id] || null;
    save();
    for (const a of returning) await setTask(a.id, a.task);
    const name = window.CaveRooms?.config?.[r.key]?.name || '레이드', text = outcome === 'clear' ? '🏆 ' + name + ' 레이드 성공!' : outcome === 'fallen' ? '💀 ' + name + ' 레이드 전멸 · 5분 뒤 다시' : '🛡 ' + name + ' 레이드 해산';
    toast(text + ' · 원래 일로'); stripAlert(text, outcome === 'clear' ? 'drop' : 'up'); render();
  }
  function raidTick() {   // 너무 오래 안 끝나면(입구에서 못 모임 등) 해산
    const r = st?.raid; if (!r) return;
    const L = adv(r.lead);
    if (!L || L.task?.aim !== 'raid' || L.task.raid?.id !== r.id || Date.now() - r.at > D().RAID_RULES.giveUpSec * 1000) finishRaid('cancel');
  }
  // v2.30c D4c 레이드 현황: 작업자가 대장 상태에 층·보스 체력%·생존을 실어 보낸다
  function raidFight(r) {
    if (!r?.inside) return '';
    if (r.field) {   // v2.35b 필드 레이드: 동✔ 서62% 북41% 남✔ · 부활 2:15 → 열리면 태초왕 체력
      const F = r.field, N = { east: '동', west: '서', north: '북', south: '남' };
      const head = F.opened ? '태초왕 ' + (r.boss ?? '?') + '%' : Object.entries(F.sides).map(([k, v]) => N[k] + (v === '✔' ? '✔' : (v ?? '?') + '%')).join(' ') + (F.revive != null ? ' · 부활 ' + Math.floor(Math.max(0, F.revive) / 60) + ':' + String(Math.max(0, F.revive) % 60).padStart(2, '0') : '');
      const dirs = keys => keys.map(k => N[k]).join('');
      const buffs = F.blessings?.length ? ' · 축복' + F.blessings.length : '';
      const cores = F.cores?.length ? ' · 핵 ' + dirs(F.cores) + ' ' + F.left + '초' : '';
      const powers = F.reclaimed?.length ? ' · 권능 ' + dirs(F.reclaimed) : '';
      return head + buffs + cores + powers + (r.members ? ' · 생존 ' + r.alive + '/' + r.members : '');
    }
    return (r.floor ? r.floor + '층' : '') + (r.boss != null ? ' 보스 ' + r.boss + '%' : r.floor === 1 ? ' 전초' : '') + (r.members ? ' · 생존 ' + r.alive + '/' + r.members : '');
  }
  const mins = ms => Math.max(0, Math.floor(ms / 60000)) + '분';
  function raidLine(a) {
    const r = a.sum?.raid, cfg = raidCfg(st.raid?.key || a.task?.dungeon || RAID_KEY), lead = st.raid?.lead === a.id;
    return '🛡 레이드 · ' + (cfg?.name || '') + ' · ' + (r?.inside ? '전투 중' + (lead && raidFight(r) ? ' · ' + raidFight(r) : '') : lead ? '입구 집결 ' + (r?.here || 1) + '/' + (st.raid?.size || '?') + '명' : (adv(st.raid?.lead)?.name || '대장') + '에게 합류 중');
  }
  function raidBanner() {   // 본부 위 한 줄(새 단추 없음)
    const R = st.raid; if (!R) return '';
    const cfg = raidCfg(R.key), r = adv(R.lead)?.sum?.raid;
    const status = r?.inside ? raidFight(r) || '전투 중' : '입구 집결 ' + (r?.here || 1) + '/' + R.size;
    const parts = ['🛡 레이드 진행 중', cfg?.name || '', R.size + '명', ...status.split(' · '), mins(Date.now() - R.at) + ' 지남'];
    return '<p class="hq-help hq-raid-banner" style="color:#ffd166">' +
      parts.map(part => '<span>' + part + '</span>').join(' · ') + '</p>';
  }
  const OUT_NAME = { clear: '성공', fallen: '전멸', cancel: '해산' };
  function renderRaidSend(a) {
    if (!sending.raidKey || !raidCfg(sending.raidKey)) sending.raidKey = raidFor(a);
    const key = sending.raidKey, cfg = raidCfg(key), R = raidRules(key);
    if (!sending.raidWith || sending.raidWithKey !== key) { sending.raidWith = raidPick(a.id, key); sending.raidWithKey = key; }
    const ids = [a.id, ...sending.raidWith.filter(x => x !== a.id)], n = ids.reduce((x, id) => x + partySize(id), 0);
    const why = raidCheck(a.id, ids, key), lv = Math.round([...raidSet(ids)].reduce((x, id) => x + (adv(id)?.sum?.lv || 1), 0) / Math.max(1, n));
    const others = st.advs.filter(l => !l.partyOf && l.id !== a.id);
    const last = st.lastRaidSquad?.key === key && st.lastRaidSquad.ids[0] === a.id && st.lastRaidSquad.ids.length > 1 && st.lastRaidSquad.ids.every(x => adv(x) && !adv(x).partyOf);
    return '<h3>레이드 <small>본부 소집 전용</small></h3><div class="hq-pick">' + RAIDS().map(k => { const c = raidCfg(k), cd = raidCdLeft(k); return '<button type="button" style="flex-direction:column;gap:2px" data-raid="' + k + '" aria-pressed="' + (k === key) + '">' + c.name + '<small>Lv' + c.level + (c.field ? ' · ' + landName(c.land) + ' · 필드 ' + raidRules(k).minPlayers + '~' + raidRules(k).maxPlayers + '인' : '') + (raidLocked(k) ? ' · 🔒' : cd ? ' · 재도전 ' + Math.ceil(cd / 60000) + '분' : '') + '</small></button>'; }).join('') + '</div>' +
      '<p class="hq-help">🛡 ' + (cfg?.name || '') + ' · ' + landName(cfg?.land) + ' · 권장 Lv' + (cfg?.level || '?') + (cfg?.field ? ' · 동서남북 수호자 넷 → 중앙 보스' : ' · ' + (cfg?.maxDepth || 2) + '층') + ' · ' + R.minPlayers + '~' + R.maxPlayers + '명 · ★' + cfg.tier + '티어 · 인장 안 씀</p>' +
      '<h3>파티 고르기 <small>' + a.name + ' 대장 · 파티 단위</small>' + (last ? ' <button type="button" data-act="raidLast" class="ghost">지난 편성</button>' : '') + '</h3><div class="hq-pick">' +
      others.map(l => { const ok = hasLand(l, cfg?.land); return '<button type="button" style="flex-direction:column;gap:2px" data-raidp="' + l.id + '" aria-pressed="' + ids.includes(l.id) + '"' + (ok ? '' : ' disabled') + '>' + '<span>' + icon[l.cls] + ' ' + l.name + '</span><small>Lv' + (l.sum?.lv || 1) + ' · ' + partySize(l.id) + '명' + (ok ? '' : ' · 야영지 없음') + '</small></button>'; }).join('') + '</div>' +
      '<p class="hq-help" style="color:' + (why ? '#ffd166' : '#9be37a') + '">편성 ' + n + '/' + R.maxPlayers + '명 (최소 ' + R.minPlayers + ') · 평균 Lv' + lv + (why ? ' · ' + why : ' · 출발 가능') + '</p>' +
      '<p class="hq-help">한 번 돌고(성공·전멸) 원래 하던 일로 돌아와요. 성공 뒤 ' + R.clearCd / 60 + '분 · 전멸 뒤 ' + R.wipeCd / 60 + '분 쉬어요.' +
      (st.raidLog?.length ? '<br>최근: ' + st.raidLog.map(x => (raidCfg(x.key)?.name || x.key) + ' ' + (OUT_NAME[x.outcome] || x.outcome) + ' ' + x.size + '명').join(' · ') : '') + '</p>';
  }
  // ---- v2.31a D5a 본부 공방(안티 D5 제안서) — 잿가루·레이드 재료 → 물약·주문서·장비, 길드 창고 장비 분해 ----
  const WS = () => D().HQ_WORKSHOP;
  const hqRes = () => { const r = st.hqRes ||= {}; for (const k of ['ash', ...Object.keys(WS().mats)]) r[k] = Math.max(0, r[k] | 0); return r; };
  const resCap = k => k === 'ash' ? WS().cap.ash : WS().cap.mat;
  const resRoom = k => Math.max(0, resCap(k) - (hqRes()[k] | 0));
  function addRes(k, n) { const r = hqRes(), got = Math.min(resRoom(k), Math.max(0, n | 0)); r[k] = (r[k] | 0) + got; return got; }   // v2.34c 검토 7: 실제로 들어간 양
  function deliverRaid(key) {   // 레이드 성공 본부 몫(개인 보상과 따로)
    (st.raidClears ||= {})[key] = (st.raidClears[key] | 0) + 1;
    for (const [k, n] of Object.entries(WS().raidDeliver[key] || {})) {
      const extra = n - addRes(k, n);
      if (extra) { const due = st.raidPending ||= {}; due[k] = (due[k] || 0) + extra; }
    }
  }
  function recipeOpen(rc) {
    const u = rc.unlock; if (!u) return true;
    if ((u.raids || [u.raid]).some(k => (st.raidClears?.[k] | 0) > 0)) return true;   // v2.44a 네 날개 중 하나
    const ds = G()?.S?.players?.get('local')?.demonSiege;   // v2.46a 33부 7-1: 전경으로 깬 마왕성도 공방을 연다
    if (ds && (rc.id === 'raid_demon_outer' && ds.outer?.firstEver || rc.id === 'raid_demon_wing' && Object.values(ds.wingFirst || {}).some(Boolean) || rc.id === 'raid_demon_inner' && ds.inner?.firstEver || (rc.id === 'tier7' || rc.id === 'raid_demon_throne') && ds.throne?.firstEver)) return true;   // v2.47a
    return !!u.land && st.advs.some(a => (a.sum?.lands || []).includes(u.land));
  }
  const lockText = rc => rc.unlock.label ? rc.unlock.label + ' 필요' : !rc.unlock.raid ? landName(rc.unlock.land) + ' 야영지 필요' : (window.CaveRooms?.config?.[rc.unlock.raid]?.name || '레이드') + ' 1회 성공' + (rc.unlock.land ? ' 또는 ' + landName(rc.unlock.land) + ' 야영지' : '') + ' 필요';
  const costText = c => Object.entries(c).map(([k, n]) => (k === 'ash' ? '잿가루' : WS().mats[k]) + ' ' + n).join(' · ');
  const stashFull = () => (st.stash ||= []).length >= guild().vaultSlots;
  function stashItem(id, n) {   // 길드 창고에 물건 넣기(같은 것끼리 쌓임 · 새 칸이 없으면 실패)
    const slots = st.stash.map(e => ({ ...e }));
    if (G().addStack({ slots }, id, n, guild().vaultSlots, D().VAULT_BOX.stackCap) !== n) return false;
    st.stash = slots; return true;
  }
  const workCls = () => st.workCls || adv(st.viewing)?.cls || 'knight';
  function rollGrade(table) {
    const odds = D().DUNGEON_DROP_GRADE_TABLE?.[table] || [0, 1, 0], grades = Object.keys(D().GEAR_GRADE);
    let x = Math.random(); for (let i = 0; i < odds.length; i++) { x -= odds[i]; if (x < 0) return grades[i]; }
    return grades[odds.length - 1];
  }
  function makeGear(spec, cat, cls) {   // 무기 = 그 직업 무기 · 방어구 = 방패·갑옷·허리띠(기사는 방패 포함)
    const KG = window.KnightGear, p = { id: 'hq', cls, gearSerial: st.craftSerial = (st.craftSerial | 0) + 1 }, w = { rng: Math.random };
    const C = D().KNIGHT_GEAR, kinds = KG.kindsFor(p).filter(k => (KG.slotOf(k) === 'weapon') === (cat === 'weapon'));
    const grade = rollGrade(spec.table), pool = (D().DUNGEON_SPECIAL.pools[spec.raid || spec.pool] || []).filter(k => C.recipes[k] && kinds.includes(C.recipes[k][1]));
    const sp = pool.length && Math.random() < (spec.special || 0) ? pool[Math.floor(Math.random() * pool.length)] : null;
    const it = KG.generate(p, w, grade, sp ? C.recipes[sp][1] : kinds[Math.floor(Math.random() * kinds.length)], spec.tier, !!spec.raid);
    if (sp) it.special = sp;
    it.origin = 'hq';
    if (spec.raid) it.raidKey = spec.raid;
    return it;
  }
  function craft(id, cat = 'weapon') {
    if (failed) return failureText;
    const rc = WS().recipes.find(r => r.id === id), r = hqRes();
    if (!rc) return '없는 제작';
    if (!recipeOpen(rc)) return lockText(rc);
    if (Object.entries(rc.cost).some(([k, n]) => (r[k] | 0) < n)) return '자재 부족 · ' + costText(rc.cost);
    vaultSync();
    const before = { stash: (st.stash ||= []).slice(), res: { ...r }, due: { ...st.raidPending } };
    let got;
    if (rc.gear) {
      if (stashFull()) return '길드 창고가 가득 참 — 먼저 분해하세요';
      const cls = workCls(), it = makeGear(rc.gear, cat, cls);
      st.stash.push({ k: 'gear', slot: window.KnightGear.slotOf(it.kind), cls, lv: 0, item: it, uid: nextUid() });
      got = window.KnightGear.name(it);
    } else if (rc.give.item) {
      if (!stashItem(rc.give.item, rc.give.n)) return '길드 창고가 가득 참';
      got = '붉은 물약 ' + rc.give.n + '병';
    } else {
      const id2 = cat === 'armor' ? 'matArmor' : 'matWeapon';
      if (!stashItem(id2, rc.give.scroll)) return '길드 창고가 가득 참';
      got = itemName(id2) + ' ' + rc.give.scroll + '장';
    }
    for (const [k, n] of Object.entries(rc.cost)) r[k] -= n;
    drainOverflow(); vaultPush();
    if (!save()) {
      st.stash = before.stash; Object.assign(r, before.res); st.raidPending = before.due;
      vaultPush(); return failureText;
    }
    return '🔨 ' + got + ' → 길드 창고';
  }
  function raidKeyOf(it) {   // v2.34c 검토 8: 직접 드롭 ★는 raidKey가 없던 시절 것도 출처(origin)로 되찾는다
    if (it.raidKey) return it.raidKey;
    const cfg = window.CaveRooms?.config || {};
    return Object.keys(WS().raidDeliver).find(k => k === it.origin || cfg[k]?.origin && cfg[k].origin === it.origin) || null;
  }
  function salvageValue(e) {
    const it = e.item || {}, X = WS().salvage, t = Math.max(1, Math.min(X.tier.length - 1, it.tier | 0 || 1));   // v2.35e 코덱스 검토 7: 5티어 백금도 표대로(14)
    return { ash: X.tier[t] + (it.raid === 1 ? X.raid : 0) + X.perLevel * (it.lv | 0), mat: it.raid === 1 ? (WS().raidDeliver[raidKeyOf(it)] ? Object.keys(WS().raidDeliver[raidKeyOf(it)]).find(k => k !== 'ash') : 'blackIron') : null };
  }
  const needsConfirm = e => e.item?.raid === 1 || (e.item?.lv | 0) >= 5;
  let salvageArm = null;
  function salvage(uid, force = false) {
    if (failed) return failureText;
    vaultSync();
    const S = st.stash ||= [], i = S.findIndex(e => e.k === 'gear' && e.uid === uid);
    if (i < 0) return '창고에 없는 장비';
    if (pendingEq.has(uid)) return '장착 중인 장비';
    if (st.hqTemper?.uid === uid) return '재련 선택 대기 중인 장비';
    const e = S[i];
    if (e.item?.locked || e.item?.star) return '잠금·대표 장비';
    if (needsConfirm(e) && !force && salvageArm !== uid) { salvageArm = uid; return '한 번 더 누르면 분해'; }
    const v = salvageValue(e);
    if (resRoom('ash') < v.ash || v.mat && resRoom(v.mat) < WS().salvage.raidMat) { salvageArm = null; return '자재함이 가득 참 — 먼저 공방에서 쓰세요'; }
    salvageArm = null;
    S.splice(i, 1); addRes('ash', v.ash); if (v.mat) addRes(v.mat, WS().salvage.raidMat);
    drainOverflow(); vaultPush(); if (!save()) return failureText;
    return '잿가루 +' + v.ash + (v.mat ? ' · ' + WS().mats[v.mat] + ' +' + WS().salvage.raidMat : '');
  }
  function collectRes() {
    if (failed) return failureText;
    if (viewBusy) return '보기 바꾸는 중 — 잠시 뒤 다시';
    const keys = Object.keys(WS().mats), got = { ash: 0 };
    const take = (k, have) => { const n = Math.min(Math.max(0, have | 0), resRoom(k) - (got[k] | 0)); if (n > 0) got[k] = (got[k] | 0) + n; return Math.max(0, n); };   // v2.34c 검토 7: 자재함에 들어갈 만큼만 뺀다
    vaultSync();
    st.stash = (st.stash || []).filter(e => { if (e.k === 'item' && keys.includes(e.id)) { e.n -= take(e.id, e.n); return e.n > 0; } return true; });
    const p = fgActor();
    for (const p of [fgActor(), ...guests.values()]) if (p) { p.gearAsh = (p.gearAsh | 0) - take('ash', p.gearAsh); for (const k of keys) if (p.res) p.res[k] = (p.res[k] | 0) - take(k, p.res[k]); }
    for (const a of st.advs) {
      if (foreground(a.id) || workers.has(a.id) || !a.blob) continue;
      try {
        const d = JSON.parse(a.blob); let changed = false;
        if (d.gearAsh > 0) { const n = take('ash', d.gearAsh); if (n) { d.gearAsh -= n; changed = true; } }
        for (const k of keys) if (d.res?.[k] > 0) { const n = take(k, d.res[k]); if (n) { d.res[k] -= n; changed = true; } }
        if (changed) a.blob = JSON.stringify(d);
      } catch (e) { console.warn(e); }
    }
    for (const [k, n] of Object.entries(got)) addRes(k, n);
    vaultPush(); if (!(p ? syncViewed() : save())) return failureText;
    const txt = Object.entries(got).filter(([, n]) => n > 0).map(([k, n]) => (k === 'ash' ? '잿가루' : WS().mats[k]) + ' +' + n).join(' · ');
    const full = ['ash', ...keys].some(k => !resRoom(k));
    return txt ? '📥 ' + txt + (full ? ' · 자재함 가득(나머지는 그대로)' : '') : full ? '자재함이 가득 참' : '모을 자재가 없어요(일하는 모험가 것은 쉬거나 보기로 바꿨을 때)';
  }
  function renderWorkshop() {
    const r = hqRes(), cls = workCls(), cat = st.workCat || 'weapon', gear = (st.stash || []).filter(e => e.k === 'gear');
    const CLS = ['knight', 'archer', 'crossbow', 'wizard', 'mage', 'peddler'].filter(c => D().CLASSES?.[c]);
    const due = Object.entries(st.raidPending || {}).filter(([, n]) => n > 0);
    const waiting = [st.overflow?.length && '창고 대기 ' + st.overflow.length + '건', ...due.map(([k, n]) => (WS().mats[k] || '잿가루') + ' ' + n)].filter(Boolean);
    return (waiting.length ? '<p class="hq-help">빈자리 생기면 자동 입고 · ' + waiting.join(' · ') + '</p>' : '') + '<h3>🔨 공방 <small>잿가루·레이드 재료로 빚기 · 결과는 길드 창고</small></h3>' +
      '<p class="hq-help" style="color:#73edce">자재함 · 잿가루 ' + r.ash + ' · ' + Object.entries(WS().mats).map(([k, n]) => n + ' ' + r[k]).join(' · ') + '</p>' +
      '<div class="hq-pick"><button type="button" data-act="wcollect">📥 자재 걷기</button>' +
      '<button type="button" data-act="wcat" aria-pressed="' + (cat === 'weapon') + '" data-k="weapon">무기</button><button type="button" data-act="wcat" aria-pressed="' + (cat === 'armor') + '" data-k="armor">방어구</button>' +
      '<button type="button" data-act="wcls">' + (icon[cls] || '') + ' ' + (D().CLASSES?.[cls]?.name || cls) + '용</button></div>' +
      '<div class="hq-pick">' + WS().recipes.map(rc => { const open = recipeOpen(rc), can = open && Object.entries(rc.cost).every(([k, n]) => (r[k] | 0) >= n);
        return '<button type="button" style="flex-direction:column;gap:2px' + (rc.gear?.raid ? ';border-color:#ffd166' : '') + '" data-act="wcraft" data-k="' + rc.id + '"' + (can ? '' : ' disabled') + '>' + rc.name + '<small>' + (open ? costText(rc.cost) : '🔒 ' + lockText(rc)) + '</small></button>'; }).join('') + '</div>' +
      '<div class="hq-pick"><button type="button" data-act="eqall" style="border-color:#9be37a">⚡ 길드 자동 배분</button><button type="button" data-act="wbulk" style="border-color:' + (bulkArm ? '#ffd166' : '#73edce') + '">🧹 분해(' + (st.bulkTier || 2) + 'T↓)' + (bulkArm ? '<small>한 번 더</small>' : '') + '</button><button type="button" data-act="wbulkt">기준 ' + (st.bulkTier || 2) + 'T↓</button><button type="button" data-act="wtemper"' + (st.hqTemper ? ' style="border-color:#ffd166"' : '') + '>⚒ 옵션 재련' + (st.hqTemper ? '<small>선택 대기</small>' : '') + '</button></div>' +
      (gear.length ? '<p class="hq-help">길드 창고 장비 ' + gear.length + '점 · 분해하면 잿가루(★는 재료도)</p><div class="hq-pick">' + gear.slice(-12).reverse().map(e => { const v = salvageValue(e), arm = salvageArm === e.uid;
        return '<button type="button" style="flex-direction:column;gap:2px;border-color:' + (arm ? '#ffd166' : '#73edce') + '" data-act="wsalv" data-u="' + e.uid + '">' + (e.item ? window.KnightGear.name(e.item) : gearLabel(e)) + '<small>' + (arm ? '정말 분해?' : '분해 → 잿 ' + v.ash + (v.mat ? ' · ' + WS().mats[v.mat] + ' 1' : '')) + '</small></button>'; }).join('') + '</div>' : '');
  }
  // ---- v2.31b D5b 본부 장비 배분(안티 D5b 지시서, 주인 '추천대로' 12-15) ----
  //   보는 모험가 = 전경에서 바로 · 쉬는 모험가 = 저장본(a.blob)을 고침 · 일하는 모험가 = 작업자에 'equip'(사냥은 그대로)
  //   빠진 장비는 길드 창고로. 자동 장착은 점수(KnightGear.score)가 더 높을 때만, ★도 점수대로(벗은 ★는 창고에 보관)
  const KG = () => window.KnightGear;
  const pendingEq = new Set(), eqWaits = new Map(), gearCache = new Map();
  let eqSeq = 0, equipPick = null, bulkArm = false;
  function gearOf(a) {   // 지금 낀 장비(읽기만)
    if (foreground(a.id)) return foreground(a.id).gear || null;
    if (workers.has(a.id)) return a.sum?.gear || null;
    if (!a.blob) return null;
    const c = gearCache.get(a.id); if (c?.blob === a.blob) return c.gear;
    let gear = null; try { const d = JSON.parse(a.blob); gear = Array.isArray(d.gearBag) && d.gear || null; } catch {}
    gearCache.set(a.id, { blob: a.blob, gear }); return gear;
  }
  const gsc = it => it?.kind ? KG().score(it) : 0;
  function fitsAdv(a, e) {
    if (e.k !== 'gear' || !e.item?.kind || pendingEq.has(e.uid) || st.hqTemper?.uid === e.uid) return false;
    const p = { cls: a.cls }, k = e.item.kind;
    return KG().kindsFor(p).includes(k) && (KG().slotOf(k) !== 'weapon' || KG().weaponKinds(p).includes(k));
  }
  function autoPick(a, gear, pool) {   // 부위마다 더 강한 것 하나(무기 먼저 — 방패를 버리는 양손 무기는 무기+방패보다 강할 때만)
    gear = gear || {};
    const cand = pool.filter(e => fitsAdv(a, e)), oneH = k => KG().oneHand(k);
    const by = slot => cand.filter(e => KG().slotOf(e.item.kind) === slot).sort((x, y) => gsc(y.item) - gsc(x.item));
    const ops = []; let weapon = gear.weapon;
    const w = by('weapon').find(e => gsc(e.item) > gsc(weapon) + (a.cls !== 'knight' && !oneH(e.item.kind) && oneH(weapon?.kind) ? gsc(gear.shield) : 0));
    if (w) { ops.push(w); weapon = w.item; }
    for (const slot of ['shield', 'armor', 'belt']) {
      if (slot === 'shield' && !oneH(weapon?.kind)) continue;
      const c = by(slot)[0]; if (c && gsc(c.item) > gsc(gear[slot])) ops.push(c);
    }
    return ops;
  }
  function equipLocal(p, ops) {
    const out = { applied: [], returned: [], skipped: [] };
    for (const e of ops) { const r = KG().equipDirect(p, JSON.parse(JSON.stringify(e.item))); if (r.ok) { out.applied.push(e.uid); out.returned.push(...r.returned); } else out.skipped.push(r.reason); }
    return out;
  }
  function settleEquip(a, applied, returned) {   // 낀 것은 창고에서 빼고 벗은 것은 창고로 — 한 번에
    vaultSync();
    const S = st.stash ||= [];
    for (const u of applied) { const i = S.findIndex(e => e.k === 'gear' && e.uid === u); if (i >= 0) S.splice(i, 1); }
    for (const it of returned) if (it?.kind) stashAdd([{ k: 'gear', slot: KG().slotOf(it.kind), cls: a.cls, lv: it.lv | 0, item: it }]);
    drainOverflow(); vaultPush();
    return foreground(a.id) ? syncViewed() : save();
  }
  // v2.34c 코덱스 검토 1·3: 요청마다 한 번만 정산. 5초가 지나도 잠금은 풀지 않는다(늦은 답이 오거나, 작업자가 멈춰 답이 끝내 안 올 때만 푼다)
  function askEquip(id, ops, better) {
    const rec = workers.get(id); if (!rec) return Promise.resolve(null);
    const reqId = 'eq' + (++eqSeq), uids = ops.map(e => e.uid);
    for (const u of uids) pendingEq.add(u);
    markLocks();
    return new Promise(res => {
      eqWaits.set(reqId, { id, uids, res, rec });
      rec.w.postMessage({ type: 'equip', id, reqId, better: !!better, ops: ops.map(e => ({ uid: e.uid, item: e.item })) });
      setTimeout(() => { const q = eqWaits.get(reqId); if (q && q.res) { const f = q.res; q.res = null; f(null); } }, 5000);
    });
  }
  // v2.34f 코덱스 1: 작업자가 갈아입었는데 저장본이 안 왔으면 정산을 미루고 잠금을 유지 → 다음 저장본이 오면 그때 정산
  function finishUnsaved(a) {
    for (const [k, q] of eqWaits) if (q.id === a.id && q.unsaved) {
      const m = q.unsaved, applied = m.applied.filter(u => q.uids.includes(u));
      const d = JSON.parse(a.blob);
      const owned = new Set([...Object.values(d.gear || {}), ...(d.gearBag || []), ...(m.returned || [])].map(it => it?.id));
      if (!applied.every(u => owned.has(stashGearByUid(u)?.item?.id))) continue;
      eqWaits.delete(k); for (const u of q.uids) pendingEq.delete(u);
      settleEquip(a, applied, m.returned || []);
    }
  }
  // v2.34h 코덱스 3: 저장본이 계속 안 오면 5초마다 다시 요청(잠금은 저장본이 올 때까지, 쉬기·복구 때는 dropEquipWaits가 푼다)
  function retryUnsaved(a, rec) {
    for (const q of eqWaits.values()) if (q.id === a.id && q.unsaved && q.rec === rec && Date.now() - (q.retryAt || 0) > 5000) {
      q.retryAt = Date.now(); try { rec.w.postMessage({ type: 'save', id: a.id, retry: true }); } catch {}
    }
  }
  function equipReply(a, m) {
    const q = eqWaits.get(m.reqId);
    if (!q || q.id !== a.id || q.unsaved) return;   // 모르는(이미 정산했거나 버린) 요청은 무시
    if (m.applied?.length && !m.blob) {
      q.unsaved = m; if (m.gear) a.sum.gear = m.gear;
      q.retryAt = Date.now(); try { q.rec?.w.postMessage({ type: 'save', id: a.id, retry: true }); } catch {}
      if (q.res) { const f = q.res; q.res = null; f(m); }
      return;
    }
    eqWaits.delete(m.reqId);
    for (const u of q.uids) pendingEq.delete(u);
    if (m.blob) { a.blob = m.blob; delete a.workerXp; }   // 저장본을 먼저 맞춘 뒤 창고를 정산하고 한 번에 저장
    if (m.gear) a.sum.gear = m.gear;
    if (m.applied?.length) settleEquip(a, m.applied.filter(u => q.uids.includes(u)), m.returned || []);
    else { markLocks(); save(); }
    if (q.res) { const f = q.res; q.res = null; f(m); }
  }
  function dropEquipWaits(id, rec) {   // 작업자가 끝났는데 답이 없던 요청: 작업자는 그 저장본 이전으로 돌아가므로 창고 장비는 그대로 두고 잠금만 푼다
    releaseClaims(id);
    for (const [k, q] of eqWaits) if (q.id === id && (!rec || q.rec === rec)) {
      eqWaits.delete(k); for (const u of q.uids) pendingEq.delete(u);
      if (q.res) { const f = q.res; q.res = null; f(null); }
    }
    markLocks();
  }
  async function equipTo(id, ops, better = false) {
    const a = adv(id);
    if (failed) return { n: 0, text: failureText };
    if (viewBusy) return { n: 0, text: '보기 바꾸는 중 — 잠시 뒤 다시' };
    if ([...rackClaims.values()].includes(id) || [...eqWaits.values()].some(q => q.id === id)) return { n: 0, text: '장착 처리 중 — 잠시 뒤 다시' };
    vaultSync();
    ops = [...new Set((ops || []).map(e => e.uid))].filter(uid => !hqLocked(uid)).map(stashGearByUid).filter(Boolean);   // v2.34c 검토 2: 연타·대기 장비는 다시 확인
    if (!a || !ops.length) return { n: 0, text: '바꿀 장비가 없어요' };
    if (inRaid(a)) return { n: 0, text: '🛡 레이드 중엔 장비 교체 불가 — 끝나면 갈아입힐 수 있어요' };
    const gear = gearOf(a);
    if (!gear) return { n: 0, text: workers.has(id) ? '장비 정보를 받는 중 — 잠시 뒤 다시' : '한 번 보내거나 본 뒤 장착할 수 있어요' };
    const sim = equipLocal({ id, cls: a.cls, gear: JSON.parse(JSON.stringify(gear)) }, ops);
    if (!sim.applied.length) return { n: 0, text: sim.skipped[0] || '낄 수 없는 장비' };
    if (sim.returned.length - sim.applied.length > guild().vaultSlots - (st.stash || []).length) return { n: 0, text: '길드 창고에 빈 칸이 필요해요' };
    let n;
    if (foreground(id)) {
      const r = equipLocal(foreground(id), ops); if (!settleEquip(a, r.applied, r.returned)) return { n: 0, text: failureText }; n = r.applied.length;
    } else if (workers.has(id)) {
      const m = await askEquip(id, ops, better);
      if (!m) return { n: 0, text: '작업자 응답 없음 — 잠시 뒤 다시' };
      n = m.applied?.length || 0;
    } else {
      const d = JSON.parse(a.blob), p = { id, cls: d.cls || a.cls, gear: d.gear, gearBag: d.gearBag || [], pendingTemper: d.pendingTemper || null };
      const r = equipLocal(p, ops);
      if (r.applied.length) { if (p.fieldWeapon != null) d.fieldWeapon = p.fieldWeapon; a.blob = JSON.stringify(d); settleEquip(a, r.applied, r.returned); }
      else if (r.skipped.length) return { n: 0, text: r.skipped[0] };
      n = r.applied.length;
    }
    if (failed) return { n: 0, text: failureText };
    return { n, text: n ? '⚔ ' + a.name + ' 장비 ' + n + '개 교체 · 벗은 것은 길드 창고로' : '이미 더 강한 장비를 끼고 있어요' };
  }
  const autoEquip = id => { const a = adv(id); return equipTo(id, autoPick(a, gearOf(a), st.stash || []), true); };
  async function autoEquipAll() {   // 레벨 높은 순(같으면 파티장 먼저) — 벗은 장비가 아래로 물려진다
    const list = st.advs.filter(a => !inRaid(a) && gearOf(a)).sort((x, y) => (y.sum?.lv | 0) - (x.sum?.lv | 0) || !!x.partyOf - !!y.partyOf);
    let n = 0, who = 0;
    for (const a of list) { const r = await equipTo(a.id, autoPick(a, gearOf(a), st.stash || []), true); if (r.n) { n += r.n; who++; } }
    return n ? '⚡ ' + who + '명 · 장비 ' + n + '개 갈아입힘' : '더 강한 창고 장비가 없어요';
  }
  const bulkList = () => (st.stash || []).filter(e => e.k === 'gear' && e.item && !pendingEq.has(e.uid) && st.hqTemper?.uid !== e.uid && !e.item.locked && !e.item.star && (e.item.tier | 0 || 1) <= (st.bulkTier || 2) && e.item.raid !== 1 && (e.item.lv | 0) < 5);
  function salvageBulk(force = false) {
    if (failed) return failureText;
    vaultSync();
    const L = bulkList(); if (!L.length) { bulkArm = false; return '분해할 저티어 장비가 없어요'; }
    const sum = L.reduce((n, e) => n + salvageValue(e).ash, 0);
    const signature = JSON.stringify(L.map(e => [e.uid, e.item.id, salvageValue(e).ash]));
    if (!force && bulkArm !== signature) { bulkArm = signature; return L.length + '점 → 잿가루 +' + sum + ' · 한 번 더 누르면 분해'; }
    bulkArm = false;
    if (resRoom('ash') < sum) return '자재함 잿가루 칸 부족(' + resRoom('ash') + ' 남음) — 먼저 공방에서 쓰세요';
    st.stash = st.stash.filter(e => !L.includes(e)); addRes('ash', sum);
    drainOverflow(); vaultPush(); if (!save()) return failureText;
    return '🧹 ' + L.length + '점 일괄 분해 → 잿가루 +' + sum;
  }
  const upCount = a => { const g = gearOf(a); return g && !inRaid(a) ? autoPick(a, g, st.stash || []).length : 0; };
  function renderEquip() {
    const a = adv(equipPick), g = gearOf(a) || {}, SL = { weapon: '무기', shield: '방패', armor: '갑옷', belt: '허리띠' };
    const lock = inRaid(a) ? '🛡 레이드 중엔 장비 교체 불가' : !gearOf(a) ? (workers.has(a.id) ? '장비 정보를 받는 중' : '한 번 보내거나 본 뒤 장착할 수 있어요') : '';
    const where = st.viewing === a.id ? '보는 중' : foreground(a.id) || workers.has(a.id) ? '사냥 중 · 그 자리에서 갈아입음' : '쉬는 중';
    const tag = it => (it.tier > 1 ? it.tier + 'T ' : '') + (it.lv ? '+' + it.lv + ' ' : '');
    const cand = (st.stash || []).filter(e => fitsAdv(a, e)).map(e => ({ e, d: gsc(e.item) - gsc(g[KG().slotOf(e.item.kind)]) })).sort((x, y) => y.d - x.d);
    const ups = lock ? 0 : autoPick(a, g, st.stash || []).length;
    return setBox('<div class="sheet rpg-sheet hq-box"><header><h2>⚔ ' + icon[a.cls] + ' ' + a.name + ' 장비</h2></header>' +
      '<p class="hq-help">' + (D().CLASSES[a.cls]?.name || a.cls) + ' Lv' + (a.sum?.lv || 1) + ' · ' + where + '</p>' +
      (lock ? '<p class="hq-help" style="color:#ffd166">' + lock + '</p>' : '') +
      '<div class="hq-pick">' + ['weapon', 'shield', 'armor', 'belt'].map(s => { const it = g[s]; return '<button type="button" disabled style="flex-direction:column;gap:2px' + (it?.raid === 1 ? ';border-color:#ffd166' : '') + '">' + SL[s] + '<small>' + (it?.kind ? KG().name(it) + ' ' + tag(it) + '· ' + gsc(it) + '점' : '없음') + '</small></button>'; }).join('') + '</div>' +
      '<div class="hq-act"><button type="button" data-act="eqauto"' + (ups ? ' style="border-color:#9be37a"' : ' disabled') + '>⚡ 더 강한 것 자동 장착' + (ups ? ' (' + ups + '부위 ↑)' : '') + '</button></div>' +
      '<h3>길드 창고 — 이 모험가가 낄 수 있는 장비 <small>' + cand.length + '점 · 누르면 바로 장착</small></h3>' +
      '<div class="hq-pick">' + cand.slice(0, 24).map(({ e, d }) => '<button type="button" data-act="eqone" data-u="' + e.uid + '"' + (lock ? ' disabled' : '') + ' style="flex-direction:column;gap:2px;border-color:' + (e.item.raid === 1 ? '#ffd166' : d > 0 ? '#9be37a' : '#5c6670') + '">' + KG().name(e.item) + ' ' + tag(e.item) + '<small style="color:' + (d > 0 ? '#9be37a' : '#9aa4b2') + '">' + (d > 0 ? '+' + d + '점 ⬆' : d + '점') + '</small></button>').join('') + '</div>' +
      '<div class="hq-act"><button type="button" class="ghost" data-act="back">뒤로</button></div><p id="hq-toast" hidden></p></div>');
  }
  // ---- v2.31c D5c 본부 옵션 재련(안티 D5c 지시서, 주인 '추천대로' 12-15) — 담금질(KnightGear.rollTemper) 재사용 ----
  //   길드 창고 장비만 · 일반 = 잿가루(개인 담금질 값) 전체 범위 · 정밀 = 잿가루 더 + 레이드 재료 1(자동 지정), 위쪽 절반 · 전/후 고르기(st.hqTemper 1건)
  let temperPick = null, temperOpen = false;   // {uid, opt} 시트에서 고른 장비·줄
  const OPT_NAME = k => D().GEAR_OPTIONS[k]?.[0] || k;
  function temperMat(it) {
    if (it.raid === 1) return Object.keys(WS().raidDeliver[raidKeyOf(it)] || {}).find(k => k !== 'ash') || 'blackIron';
    return (it.tier | 0) >= 4 ? 'whiteSulfur' : 'blackIron';
  }
  function temperPrice(it, mode) {
    if (mode === 'precision') return { ash: WS().temper.precisionAsh[it.grade] ?? null, mat: temperMat(it), n: WS().temper.precisionMat };
    return { ash: KG().temperCost(it), mat: null, n: 0 };
  }
  function stashGearByUid(uid) { return (st.stash || []).find(e => e.k === 'gear' && e.uid === uid); }
  function hqTemperRoll(uid, optIndex, mode = 'normal', rng = Math.random) {
    if (failed) return failureText;
    if (st.hqTemper) { if (stashGearByUid(st.hqTemper.uid)) return '먼저 뽑은 옵션을 선택하세요'; st.hqTemper = null; }
    vaultSync();
    const e = stashGearByUid(uid), it = e?.item;
    if (!it) return '창고에 없는 장비';
    if (pendingEq.has(uid)) return '장착 중인 장비';
    if (!it.grade || !it.options?.[optIndex]) return '재련할 옵션이 없어요';
    const c = temperPrice(it, mode), r = hqRes();
    if (c.ash == null) return '재련할 수 없는 장비';
    if (r.ash < c.ash || c.mat && (r[c.mat] | 0) < c.n) return '자재 부족 · 잿가루 ' + c.ash + (c.mat ? ' · ' + WS().mats[c.mat] + ' ' + c.n : '');
    const newOpt = KG().rollTemper(it, optIndex, { rng }, mode === 'precision' ? { highHalf: true } : null);
    if (!newOpt) return '바꿀 옵션 후보가 없어요';
    r.ash -= c.ash; if (c.mat) r[c.mat] -= c.n;
    const old = it.options[optIndex];
    st.hqTemper = { uid, optIndex, mode, oldOpt: { key: old.key, value: old.value }, newOpt, cost: { ash: c.ash, mat: c.mat, n: c.n } };
    markLocks(); if (!save()) return failureText;
    return '⚒ ' + OPT_NAME(newOpt.key) + ' +' + newOpt.value + ' — 적용할지 고르세요';
  }
  function hqTemperApply() {
    if (failed) return failureText;
    const t = st.hqTemper; if (!t) return '고를 옵션이 없어요';
    vaultSync();
    const e = stashGearByUid(t.uid); st.hqTemper = null;
    if (!e?.item?.options?.[t.optIndex]) { save(); return '장비가 창고에 없어요'; }
    e.item.options[t.optIndex] = { key: t.newOpt.key, value: t.newOpt.value };
    drainOverflow(); vaultPush(); if (!save()) return failureText;
    return '✅ ' + OPT_NAME(t.newOpt.key) + ' +' + t.newOpt.value + ' 적용';
  }
  function temperFx(T) {   // v2.31d 망치·슬롯 연출(TemperFX)
    const e = stashGearByUid(T.uid), it = e?.item; if (!it || !window.TemperFX) return;
    try {
      const g = D().GEAR_GRADE[it.grade], def = D().GEAR_OPTIONS[T.newOpt.key], tv = v => it.tier > 1 || it.raid === 1 ? Math.max(1, Math.round(v * KG().TIER(it).optMul)) : v;
      const cands = KG().temperCandidates(it, T.optIndex, T.mode === 'precision' ? { highHalf: true } : null).map(c => ({ label: c.label, low: tv(c.low), high: tv(c.high) }));
      const after = JSON.parse(JSON.stringify(it)); after.options[T.optIndex] = T.newOpt;
      const d = gsc(after) - gsc(it), hi = def && g ? tv(def[3][g.rank - 1][1]) : Infinity;
      window.TemperFX.play({ name: (T.mode === 'precision' ? '정밀 · ' : '') + KG().name(it) + ' · ' + (T.optIndex + 1) + '칸', cands, result: { label: OPT_NAME(T.newOpt.key), value: T.newOpt.value }, kind: window.TemperFX.kindOf(0, d, T.newOpt.value, hi), subText: '점수 ' + (d > 0 ? '+' : '') + d + ' · 적용/유지는 아래에서' });
    } catch (x) { console.warn(x); }
  }
  function hqTemperKeep() {
    if (failed) return failureText;
    const t = st.hqTemper; st.hqTemper = null; markLocks();
    if (!save()) return failureText;
    return t ? '기존 옵션 유지' : '고를 옵션이 없어요';
  }
  function renderTemper() {
    if (st.hqTemper && !stashGearByUid(st.hqTemper.uid)) st.hqTemper = null;
    const T = st.hqTemper, r = hqRes();
    if (T) temperPick = { uid: T.uid, opt: T.optIndex };
    const list = (st.stash || []).filter(e => e.k === 'gear' && e.item?.grade && e.item.options?.length && !pendingEq.has(e.uid))
      .sort((x, y) => (T && (y.uid === T.uid) - (x.uid === T.uid)) || (y.item.raid === 1) - (x.item.raid === 1) || (y.item.tier | 0) - (x.item.tier | 0) || gsc(y.item) - gsc(x.item)).slice(0, 24);   // v2.34c 검토 9: 선택 대기 장비는 늘 맨 앞
    if (temperPick && !list.some(e => e.uid === temperPick.uid)) temperPick = null;
    const sel = temperPick && stashGearByUid(temperPick.uid), it = sel?.item;
    const tag = x => (x.tier > 1 ? x.tier + 'T ' : '') + (x.lv ? '+' + x.lv : '');
    let body = '';
    if (it) {
      const cands = KG().temperCandidates(it, temperPick.opt);
      const range = o => { const def = D().GEAR_OPTIONS[o.key], g = D().GEAR_GRADE[it.grade]; if (!def || !g) return ''; const [lo, hi] = def[3][g.rank - 1], t = v => it.tier > 1 || it.raid === 1 ? Math.max(1, Math.round(v * KG().TIER(it).optMul)) : v; return '범위 ' + t(lo) + '~' + t(hi); };
      body += '<p class="hq-help"><b>' + KG().name(it) + '</b> ' + tag(it) + ' · ' + gsc(it) + '점 <small>(강화 그대로)</small></p>' +
        '<div class="hq-pick">' + it.options.map((o, i) => '<button type="button" data-act="tline" data-i="' + i + '"' + (T ? ' disabled' : '') + ' aria-pressed="' + (i === temperPick.opt) + '" style="flex-direction:column;gap:2px' + (i === temperPick.opt ? ';border-color:#73edce' : '') + '">' + OPT_NAME(o.key) + ' +' + o.value + '<small>' + range(o) + '</small></button>').join('') + '</div>';
      if (T) {
        const after = JSON.parse(JSON.stringify(it)); after.options[T.optIndex] = T.newOpt;
        const d = gsc(after) - gsc(it);
        body += '<p class="hq-help">기존 ' + OPT_NAME(T.oldOpt.key) + ' +' + T.oldOpt.value + ' → 새 옵션 <b style="color:' + (d > 0 ? '#9be37a' : '#9aa4b2') + '">' + OPT_NAME(T.newOpt.key) + ' +' + T.newOpt.value + '</b> · 점수 ' + (d > 0 ? '+' + d + ' ⬆' : d) + '</p>' +
          '<div class="hq-act"><button type="button" data-act="tapply" style="border-color:#9be37a">✅ 새 옵션 적용</button><button type="button" class="ghost" data-act="tkeep">기존 유지</button></div>';
      } else if (cands.length) {
        const pn = temperPrice(it, 'normal'), pp = temperPrice(it, 'precision');
        const can = c => c.ash != null && r.ash >= c.ash && (!c.mat || (r[c.mat] | 0) >= c.n);
        body += '<div class="hq-pick"><button type="button" data-act="troll" data-k="normal"' + (can(pn) ? '' : ' disabled') + ' style="flex-direction:column;gap:2px;border-color:#73edce">일반 재련<small>잿 ' + pn.ash + ' · 전체 범위</small></button>' +
          '<button type="button" data-act="troll" data-k="precision"' + (can(pp) ? '' : ' disabled') + ' style="flex-direction:column;gap:2px;border-color:#ffd166">정밀 재련<small>잿 ' + pp.ash + ' · ' + WS().mats[pp.mat] + ' ' + pp.n + ' · 위쪽 절반</small></button></div>';
      } else body += '<p class="hq-help">이 줄은 바꿀 후보가 없어요</p>';
    }
    return setBox('<div class="sheet rpg-sheet hq-box"><header><h2>⚒ 장비 옵션 재련</h2></header>' +
      '<p class="hq-help" style="color:#73edce">자재함 · 잿가루 ' + r.ash + ' · ' + Object.entries(WS().mats).map(([k, n]) => n + ' ' + r[k]).join(' · ') + '</p>' +
      '<p class="hq-help">길드 창고 장비만 · 낀 장비는 ⚔ 장비에서 벗긴 뒤 · 옵션 한 줄을 다시 굴리고 전/후 중 고름</p>' + body +
      '<h3>창고 장비 <small>' + list.length + '점</small></h3><div class="hq-pick">' + list.map(e => '<button type="button" data-act="tpick" data-u="' + e.uid + '"' + (T && T.uid !== e.uid ? ' disabled' : '') + ' style="flex-direction:column;gap:2px;border-color:' + (temperPick?.uid === e.uid || e.item.raid === 1 ? '#ffd166' : (e.item.tier | 0) >= 4 ? '#c77dff' : '#5c6670') + '">' + KG().name(e.item) + ' ' + tag(e.item) + '<small>' + e.item.options.map(o => (D().GEAR_OPTIONS[o.key]?.[1] || o.key) + o.value).join(' · ') + '</small></button>').join('') + '</div>' +
      '<div class="hq-act"><button type="button" class="ghost" data-act="back">뒤로</button></div><p id="hq-toast" hidden></p></div>');
  }
  function applyPolicy(k) {
    const P = POLICY[k]; if (!P) return;
    const list = st.advs.filter(a => !a.partyOf && !inRaid(a)).sort((x, y) => (y.sum?.lv || 1) - (x.sum?.lv || 1)), slots = [];   // v2.30a 레이드 중인 파티는 방침에서 뺀다
    for (const [aim, n] of Object.entries(P.want)) for (let i = 0; i < (n < 1 ? Math.floor(list.length * n) : n); i++) slots.push(aim);
    const homeRed = D().AUTO_HUNT.homeRed[0];
    const plan = planPolicy(list, slots);
    const tasks = new Map(list.map(a => { const t = plan.get(a.id); return [a.id, { land: t.land, route: 'sweep', homeRed: a.task?.homeRed ?? homeRed, aim: t.aim, ...(t.dungeon && { dungeon: t.dungeon }) }]; }));
    for (const a of list) a.task = tasks.get(a.id);   // 장부는 바로 바꾸고
    (async () => { for (const a of list) await setTask(a.id, tasks.get(a.id)); fillWaiting(); })();   // v2.29f 안티 검토 7: 작업자는 차례로 옮긴 뒤 대기 한 번 더
    st.policy = k; save();
    const landsUsed = new Set(list.filter(a => a.id !== st.viewing).map(a => plan.get(a.id).land)).size;   // 안티 검토 9: 작업자 쓰는 땅만
    toast('🧭 ' + P.name + ' 방침 · ' + list.length + '명 배치 (' + landsUsed + '개 땅)');
  }
  function renderPolicy() {
    return '<h3>🧭 길드 방침 <small>누르면 파티원 빼고 전원 다시 배치</small></h3><div class="hq-pick">' +
      Object.entries(POLICY).map(([k, P]) => { const shut = Object.keys(P.want).filter(a => !aimOpen(a)).map(a => D().AUTO_HUNT.aims[a].name); return '<button type="button" data-act="policy" data-k="' + k + '" aria-pressed="' + (st.policy === k) + '"><b>' + P.name + '</b><small>' + P.hint + (shut.length ? ' · 🔒' + shut.join('·') + '→레벨업' : '') + '</small></button>'; }).join('') + '</div>';
  }
  function testSendAll() {
    let n = 0;
    for (const a of st.advs) if (!a.task && !a.partyOf && st.viewing !== a.id) { setTask(a.id, { land: 'basin', route: 'sweep', homeRed: D().AUTO_HUNT.homeRed[0] }); n++; }
    toast('쉬던 ' + n + '명 분지로 출발 (시험)');
  }
  function reroll() { if (blocked()) return; vaultSync(); if (st.gold < 100) return toast('금고가 모자라다'); st.gold -= 100; st.board = []; for (let i = 0; i < 3; i++) st.board.push(recruit()); vaultPush(); save(); render(); }

  // ---- 화면 ----
  const box = document.createElement('div');
  box.id = 'hq'; box.className = 'overlay hidden';
  const btn = document.createElement('button');
  btn.id = 'hq-open'; btn.type = 'button'; btn.hidden = true; btn.textContent = '🏰 본부';
  let sending = null, partyPick = null, toastT = 0;
  const icon = { knight: '🛡', archer: '🏹', crossbow: '🎯', wizard: '🔮', mage: '🦴', peddler: '⚗' };
  const phaseName = { hunt: '사냥 중', recall: '귀환 중', town: '채비 중', toCave: '던전으로', off: '멈춤', manual: '직접 조작' };
  function toast(t) {
    const el = $('hq-toast'); if (!el) return;
    el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 2600);
  }
  function statusLine(a) {
    const s = a.sum || {};
    if (a.partyOf && st.viewing === a.partyOf) {
      const p = guests.get(a.id), lead = fgActor();
      return '🤝 ' + adv(a.partyOf).name + ' 파티 · ' + (!p ? s.note || '합류 대기' : p.dead || p.hp <= 0 ? '쓰러짐' :
        p.caveId && p.caveId === lead?.caveId ? '같은 던전에서 전투 중' : !p.autoHunt?.on ? '합류 대기' :
        p.autoHunt.phase === 'town' ? '채비 중' : p.autoHunt.phase === 'recall' ? '귀환 중' : lead?.caveId || p.autoHunt.phase === 'toCave' ? '입구로 이동 중' : '들판 동행 중');
    }
    if (a.partyOf) return '🤝 ' + (adv(a.partyOf)?.name || '') + ' 파티 · ' + (workers.has(a.id) ? '같은 세계에서 따라다니며 사냥 · 체력 ' + Math.round(100 * (a.sum.hp || 0) / (a.sum.maxhp || 1)) + '%' : s.note || adv(a.partyOf)?.sum?.note || '동료로 같이 싸우는 중');
    if (st.viewing === a.id) return '👁 보는 중 · ' + (phaseName[s.phase] || '') ;
    if (!a.task) return '쉬는 중';
    if (a.task.aim === 'raid') return raidLine(a);   // v2.30a
    const dk = taskDungeonKey(a.task), dm = dk ? dungeonMeta(dk, D().AUTO_HUNT.aims?.[a.task.aim]?.deep) : {};
    const aimD = D().AUTO_HUNT.aims?.[a.task.aim || 'xp'], where = (aimD && a.task.aim && a.task.aim !== 'xp' ? aimD.name + ' · ' : '') + landName(a.task.land) + ' · ' + (dk && !aimD.deep && !(a.task.land === 'basin' && !a.task.dungeon) ? dm.name + ' · ' : '') + (aimD?.deep ? (dk && a.task.land !== 'basin' ? dm.name + ' · ' : '') + '심층 ' + (dm.floors || D().DEEP_CAVE?.floors || 10) + '층' + ((st.lifts?.[dk] | 0) ? ' · 승강기 ' + ((st.lifts[dk] | 0) + 1) + '층' : '') : aimD?.cave ? '던전 끝까지' : D().AUTO_HUNT.routes[a.task.route]?.name || '');   // v2.29e 실제 던전 이름·층수·승강기
    if (s.note) return where + ' · ' + s.note;
    if (s.invading > 0 && workers.has(a.id)) return where + ' · 🚨 침공 ' + s.invading + '마리' + (s.calling ? ' · 막으러 감' : '');
    if (a.ahLast?.fallback && workers.has(a.id)) return where + ' · ⚠ ' + a.ahLast.fallback + ' · ' + (s.dead ? '쓰러짐' : phaseName[s.phase] || '');
    if (!workers.has(a.id)) return where + ' · 대기';
    return where + ' · ' + (s.dead ? '쓰러짐' : s.cave ? '던전 안' : phaseName[s.phase] || '준비 중') + (s.maxhp ? ' · 체력 ' + Math.round(100 * s.hp / s.maxhp) + '%' : '') + ' · 물약 ' + (s.red ?? '-');
  }
  let lastView = '';
  // ---- v2.22p 채널 지도: 한 세계(채널)에 2명 넘게 돌면 작은 지도에 점으로 ----
  let mapRecs = [], mapAt = 0;
  const DOT = { knight: '#9fc3e6', archer: '#8fd16a', crossbow: '#e6d27a', wizard: '#b79cff', mage: '#73edce', peddler: '#9be37a' };
  function mapsHtml() {
    mapRecs = [...new Set(workers.values())].filter(r => r.members.size >= 2 && r.mask && !r.dead);
    if (!mapRecs.length) return '';
    return '<h3>🗺 채널 지도 <small>같은 세계에서 같이 도는 모험가</small></h3><div class="hq-maps">' + mapRecs.map((r, i) =>
      '<figure class="hq-map"><canvas width="220" height="220" data-ch="' + i + '"></canvas><figcaption>' + (r.mask.cave ? '던전' : landName(r.mask.land)) + ' · ' + r.members.size + '명</figcaption></figure>').join('') + '</div>';
  }
  function maskImage(mk) {
    const c = document.createElement('canvas'); c.width = c.height = mk.n;
    const x = c.getContext('2d'), img = x.createImageData(mk.n, mk.n);
    for (let k = 0; k < mk.n * mk.n; k++) { const o = mk.bits[k] === '1', q = k * 4; img.data[q] = o ? 52 : 20; img.data[q + 1] = o ? 78 : 22; img.data[q + 2] = o ? 46 : 26; img.data[q + 3] = 255; }
    x.putImageData(img, 0, 0); return c;
  }
  function drawMaps() {
    for (const cv of box.querySelectorAll('canvas[data-ch]')) {
      const r = mapRecs[+cv.dataset.ch]; if (!r?.mask) continue;
      const x = cv.getContext('2d'), W = cv.width, k = W / r.mask.size;
      r.maskImg ||= maskImage(r.mask);
      x.imageSmoothingEnabled = false; x.drawImage(r.maskImg, 0, 0, W, W);
      const ox = r.mask.ox || 0, oy = r.mask.oy || 0;
      if (r.mask.camp) { const cx = (r.mask.camp[0] - ox) * k, cy = (r.mask.camp[1] - oy) * k; x.fillStyle = '#d9b25a'; x.fillRect(cx - 4, cy - 4, 8, 8); x.fillStyle = '#1d1f22'; x.fillRect(cx - 2, cy - 2, 4, 4); }
      x.font = 'bold 9px sans-serif'; x.textAlign = 'center';
      for (const id of r.members) {
        const a = adv(id), L = a?.sum?.live; if (!L || L.x == null) continue;
        const px = (L.x - ox) * k, py = (L.y - oy) * k;
        x.fillStyle = a.sum.dead ? '#777' : DOT[a.cls] || '#ddd';
        x.beginPath(); x.arc(px, py, 3.5, 0, 7); x.fill();
        if (a.partyOf || membersOf(id).length) { x.strokeStyle = '#d9b25a'; x.lineWidth = 1.5; x.stroke(); }
        if (L.act === 'fight') { x.strokeStyle = '#ffffffaa'; x.lineWidth = 1; x.beginPath(); x.arc(px, py, 6, 0, 7); x.stroke(); }
        x.fillStyle = '#fff'; x.fillText((L.cave ? '⛩' : '') + a.name.slice(0, 2), px, py - 6);
      }
    }
  }
  function render() {
    if (!st || box.classList.contains('hidden')) return;
    // 1초마다 다시 그려도 내려 둔 자리를 지킨다(전에는 매번 맨 위로 튀었다)
    const view = sending ? 'send' : partyPick ? 'party' : equipPick ? 'equip' : temperOpen ? 'temper' : hqRoom, keep = view === lastView ? box.querySelector('.hq-box')?.scrollTop || 0 : 0;
    lastView = view;
    renderView(); drawMaps();
    const sh = box.querySelector('.hq-box'); if (sh && keep) sh.scrollTop = keep;
  }
  let lastBox = '';
  // ---- v2.33a 현황판(U3): 돌고 있는 모든 파티를 한 판에. 줄 하나 = 그 파티의 옆으로 흐르는 요약 화면(HQLive) ----
  //   틀(누가 어느 줄)은 사람이 바뀔 때만 다시 만들고, 숫자·막대·위험 표시는 boardTick이 0.5초마다 그 칸만 고친다(폰 발열).
  let hqRoom = 'board';
  // 방: [제목, 줄 이름, 16×16 픽셀 아이콘]
  const ROOMS = { board: ['현황판', '현황판', 'M1 2h6v6H1zM9 2h6v6H9zM1 10h6v5H1zM9 10h6v5H9z'], roster: ['모험가 명부', '명부', 'M3 1h10v14H3zM5 3v2h6V3zM5 7v1h6V7zM5 10v1h4v-1z'],
    hire: ['고용 게시판', '모집', 'M2 2h12v9H2zM7 11h2v4H7zM4 4h5v1H4zM4 6h7v1H4z'], stock: ['길드 창고', '창고', 'M1 6l7-4 7 4v9H1zM4 9h8v5H4z'], fac: ['마을 시설', '시설', 'M2 14V6l3-3 3 3 3-3 3 3v8zM6 9h4v5H6z'] };
  function roomsHtml() {
    const up = st.advs.reduce((n, a) => n + (upCount(a) ? 1 : 0), 0);   // 창고: 더 좋은 장비가 있는 모험가 수
    return '<nav class="hq-rooms" aria-label="본부 방">' + Object.entries(ROOMS).map(([k, [, n, d]]) =>
      '<button type="button" data-act="room" data-room="' + k + '" aria-pressed="' + (hqRoom === k) + '"><svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="' + d + '"/></svg>' + n +
      (k === 'stock' && up ? '<i class="hq-room-dot">' + up + '</i>' : '') + '</button>').join('') + '</nav>';
  }
  const leadersOf = () => ordered().filter(a => !a.partyOf || !adv(a.partyOf));
  const runningLead = a => st.viewing === a.id || workers.has(a.id) || !!a.task;
  function whereOf(a) {
    if (!a.task) return st.viewing === a.id ? '직접 조작' : '쉬는 중';
    const A = D().AUTO_HUNT.aims?.[a.task.aim || 'xp'] || {}, dk = taskDungeonKey(a.task), dm = dk ? dungeonMeta(dk, A.deep) : null;
    return (dm?.name && (a.sum?.cave || a.task.aim === 'raid') ? dm.name : landName(a.task.land)) + (A.name ? ' · ' + A.name : '');
  }
  function crewOf(a) { return [a, ...membersOf(a.id)]; }
  function vitals(m) { const p = foreground(m.id), q = m.sum || {}; return p ? { hp: p.hp, maxhp: p.maxhp, dead: !!p.dead, red: p.inv?.red || 0 } : { hp: q.hp, maxhp: q.maxhp, dead: !!q.dead, red: q.red }; }
  function rowState(a) {   // 태그 · 위험도(높을수록 급함) · 알림 글
    const s = a.sum || {}, live = st.viewing === a.id ? G()?.liveState?.(G().S.p) : s.live;
    let worst = null, risk = 0;
    for (const m of crewOf(a)) {
      const v = vitals(m), r = v.maxhp ? v.hp / v.maxhp : 1;
      if (v.dead) { risk = Math.max(risk, 3); worst ||= m.name + ' 쓰러짐'; continue; }
      if (r < .35 && (st.viewing === a.id || workers.has(a.id))) { const k = 2 + (.35 - r); if (k > risk) { risk = k; worst = m.name + ' 체력 ' + Math.round(r * 100) + '%' + (v.red != null ? ' · 물약 ' + v.red + '병' : ''); } }
    }
    const homeRed = a.task?.homeRed ?? 0, lowRed = workers.has(a.id) && s.red != null && s.red <= homeRed + 5 && s.phase === 'hunt';
    if (lowRed && risk < 1) { risk = 1; worst = a.name + ' 물약 ' + s.red + '병 · 곧 귀환'; }
    const running = st.viewing === a.id || workers.has(a.id);
    const tag = !a.task && st.viewing !== a.id ? ['쉬는 중', 'rest'] : s.dead ? ['쓰러짐', 'warn'] : live?.act === 'boss' ? ['보스 ' + Math.round(100 * (live.boss?.r ?? 1)) + '%', 'boss'] :
      risk >= 2 ? ['위험', 'warn'] : !running ? ['대기', 'rest'] : s.phase === 'town' || s.phase === 'recall' || live?.town ? ['채비', 'rest'] : live?.cave ? ['던전', 'ok'] : live?.act === 'fight' ? ['사냥', 'ok'] : ['이동', 'ok'];
    return { tag, risk, worst };
  }
  // v2.39a 시험 단추 줄: 폰에서는 설정(화면·소리)이 본부 화면에 가려 안 보여서, 시험 기능을 현황판에서 바로 켠다(주인 12-16).
  function testRowHtml() {
    let nc = false; try { nc = localStorage.getItem('rp_new_castle') === '1'; } catch (_) {}
    const am = window.DIR8?.astra | 0;
    return '<small class="hq-test-lb">시험 기능</small><div class="hq-pick hq-test"><button type="button" data-new-castle aria-pressed="' + nc + '">새 성 <span>' + (nc ? '켬' : '끔') + '</span></button>' +
      '<button type="button" data-hq-astra aria-pressed="' + (am > 0) + '">새 화풍 ' + (am > 0 ? '켬' : '끔') + '</button>' +
      '<button type="button" data-castle-lab>성문 방어전</button></div>' +
      '<div class="hq-pick hq-test"><button type="button" data-hq-tour>🧭 전 맵 순회(자동전투)</button></div>' +
      '<div class="hq-pick hq-test hq-tour-parts">🧭 나눠 돌기: ' + (() => { const n = window.MAP_TOUR?.landCount?.() || 20, out = []; for (let a = 1; a <= n; a += 4) out.push('<button type="button" data-hq-tour="' + a + '-' + Math.min(n, a + 3) + '">' + a + '~' + Math.min(n, a + 3) + '</button>'); return out.join(' '); })() + ' <button type="button" data-hq-tour="demon">마왕성</button></div>' +
      '<div class="hq-pick hq-test"><button type="button" data-dg-editor>🛠 던전 에디터 (방 조각 · 층 틀)</button></div>' +   // v2.52b 40부
      '<div class="hq-pick hq-test hq-tour-parts">🕳 던전 순회: ' + (() => { const n = window.MAP_TOUR?.dungeonCount?.() || 19, out = []; for (let a = 1; a <= n; a += 4) out.push('<button type="button" data-hq-tour="dg:' + a + '-' + Math.min(n, a + 3) + '">' + a + '~' + Math.min(n, a + 3) + '</button>'); return out.join(' '); })() + '</div>' +   // v2.51h 주인 텔레그램 5780·5782: 던전을 4개씩 빠르게 돌며 맵 시험   // v2.48n 주인: 4개 하면 멈추는 것 같아 4개씩   // v2.41b
      '<small class="hq-test-lb">🏰 마왕성까지 바로 · Lv65·7티어·물약 (보는 모험가 저장을 덮어씀)</small><div class="hq-pick hq-test hq-qa-demon">' + [['outer', '외성'], ['wings', '날개'], ['inner', '내성'], ['throne', '왕좌'], ['retal', '보복']].map(([k, t]) => '<button type="button" data-qa-demon="' + k + '">' + t + '</button>').join('') + '</div>' +   // v2.48h 주인: 순회 단추 옆으로
      '<div class="hq-pick hq-test"><button type="button" data-hq-lite="light" aria-pressed="' + !!window.RP_LITE?.on + '">가볍게(폰) ' + (window.RP_LITE?.on ? '켬' : '끔') + '</button>' +
      '<button type="button" data-hq-lite="perf" aria-pressed="' + !!window.RP_LITE?.perf + '">속도 표시 ' + (window.RP_LITE?.perf ? '켬' : '끔') + '</button></div>';   // v2.39m
  }
  document.addEventListener('click', e => {
    const b = e.target?.closest?.('[data-hq-astra]'); if (!b || !window.DIR8?.setAstra) return;
    const on = window.DIR8.setAstra(window.DIR8.astra > 0 ? 0 : 1) > 0;
    b.setAttribute('aria-pressed', on); b.textContent = '새 화풍 ' + (on ? '켬' : '끔');
  });
  async function tourPrep(want) {   // v2.41i 순회가 페이지를 새로 연 뒤에도 같은 모험가로 이어 가게 밖에서도 부른다
    const id = (want && leadersOf().some(a => a.id === want) ? want : null) || st.viewing || leadersOf().find(a => !inRaid(a))?.id;
    if (!id) return null;
    if (st.viewing !== id) await view(id);
    for (let i = 0; i < 40 && st.viewing !== id; i++) await new Promise(r => setTimeout(r, 250));
    if (st.viewing !== id) return null;
    box.classList.add('hidden');
    return id;
  }
  window.HQ_TOUR_PREP = tourPrep;
  document.addEventListener('click', async e => {   // v2.41b 전 맵 순회(주인 텔레그램 5556·5557): 모험가 한 명을 보기로 열고 모든 땅을 돌며 자동 사냥
    const b = e.target?.closest?.('[data-hq-tour]'); if (!b || !window.MAP_TOUR) return;
    if (window.MAP_TOUR.running) return toast('이미 순회 중이에요');
    // 아티팩트 화면은 confirm() 창을 막는다(주인 텔레그램 5559) → 단추를 한 번 더 누르면 시작
    const part = b.dataset.hqTour, label0 = b._label0 ||= b.textContent;
    const dg = part && part.startsWith('dg:') ? part.slice(3).split('-').map(Number) : null;   // v2.51h 던전 순회
    const range = dg ? null : part === 'demon' ? ['demon'] : part ? part.split('-').map(Number) : null;   // v2.48n 나눠 돌기
    if (!(b._armAt > Date.now() - 5000)) { b._armAt = Date.now(); b.textContent = part ? '한 번 더' : '한 번 더 누르면 시작 (만렙으로 땅마다 걸어서 · 오래 걸림 · 끝나면 저장은 원래대로)'; setTimeout(() => { if (b.isConnected && Date.now() - b._armAt >= 5000) b.textContent = label0; }, 5100); return; }
    b._armAt = 0; b.textContent = part ? '준비 중…' : '🧭 순회 준비 중…';
    if (!window.MAP_TOUR.backup()) return toast('저장을 떠 둘 자리가 모자라서 시작하지 않았어요');
    const id = await tourPrep();
    if (!id) return toast('모험가를 불러오지 못했어요');
    const r = await window.MAP_TOUR.start({ backedUp: true, heroId: id, range, dungeons: dg });
    if (r !== true && r) toast(r);
  });
  document.addEventListener('click', async e => {   // v2.48h 마왕성까지 바로: 모험가 한 명을 보기로 열고(순회와 같은 방법) 그 모험가를 마왕성 야영지로
    const b = e.target?.closest?.('.hq-qa-demon [data-qa-demon]'); if (!b || !window.GAME?.qaDemonJump) return;
    const label = b.textContent;
    if (!(b._armAt > Date.now() - 5000)) { b._armAt = Date.now(); b.textContent = '한 번 더'; setTimeout(() => { if (b.isConnected && Date.now() - b._armAt >= 5000) b.textContent = label; }, 5100); return; }
    b._armAt = 0; b.textContent = label;
    const id = await tourPrep();
    if (!id) return toast('모험가를 불러오지 못했어요');
    if (!window.GAME.qaDemonJump(b.dataset.qaDemon)) toast('마왕성으로 못 보냈어요');
  });
  document.addEventListener('click', e => {   // v2.39m 가볍게·속도 표시
    const b = e.target?.closest?.('[data-hq-lite]'); if (!b || !window.RP_LITE) return;
    const k = b.dataset.hqLite, on = window.RP_LITE.toggle(k);
    b.setAttribute('aria-pressed', on); b.textContent = (k === 'perf' ? '속도 표시 ' : '가볍게(폰) ') + (on ? '켬' : '끔');
  });
  function renderBoardHQ() {
    const L = leadersOf(), run = L.filter(runningLead), idle = L.filter(a => !runningLead(a));
    const people = run.reduce((n, a) => n + crewOf(a).length, 0);
    const html = '<div class="sheet rpg-sheet hq-box hq-board-room"><header><h2>현황판</h2><span class="hq-gold" data-bt="gold">금고 ' + st.gold + '골드</span>' +
      '<button type="button" class="ghost" data-act="strip" title="화면 아래 작은 줄로 파티 모험만 보기">▁ 작은 줄</button>' +
      (st.viewing ? '<button type="button" class="ghost" data-act="close">닫기</button>' : '') + '</header>' +
      '<p class="hqb-sum">' + run.length + '팀 · ' + people + '명 움직이는 중' + (idle.length ? ' · 쉬는 ' + idle.reduce((n, a) => n + crewOf(a).length, 0) + '명' : '') + '</p>' +
      '<button type="button" class="hqb-alert" data-bt="alert" data-act="view" hidden><i></i><span></span><u>보러 가기</u></button>' + raidBanner() +
      (run.length ? run.map(a => '<section class="hqb-row" data-row="' + a.id + '"><div class="hqb-hd"><b>' + a.name + (membersOf(a.id).length ? ' 팀' : '') + '</b><small data-bt="where"></small><em data-bt="tag"></em></div>' +
        '<button type="button" class="hqb-cv" data-act="view" data-id="' + a.id + '" aria-label="' + a.name + ' 보기"><span data-live="' + a.id + '"></span></button>' +
        '<div class="hqb-crew">' + crewOf(a).map(m => '<span data-m="' + m.id + '">' + m.name + '<u><b></b></u></span>').join('') + '</div></section>').join('')
        : '<p class="hqb-empty">돌고 있는 파티가 없어요 · 관리에서 모험가를 보내 주세요</p>') +
      (idle.length ? '<div class="hqb-idle"><small>쉬는 중</small>' + idle.map(a => '<button type="button" data-act="send" data-id="' + a.id + '">' + a.name + (membersOf(a.id).length ? ' +' + membersOf(a.id).length : '') + '</button>').join('') + '</div>' : '') +
      testRowHtml() + '<p id="hq-toast" hidden></p>' + roomsHtml() + '</div>';
    if (setBox(html)) window.HQLive?.mount(box);
    boardTick();
  }
  // v2.33d 명부: 장부 한 줄(얼굴·이름·상태·체력) + 행동 하나. 줄을 누르면 나머지 단추가 펼쳐진다.
  let rosterOpen = null;
  const LEDGER_FACE = ['knight', 'archer', 'crossbow', 'wizard', 'mage', 'lancer', 'berserker', 'dual', 'thrower', 'peddler'];   // art/room/cls_*.png
  function ledgerRow(a) {
    const v = vitals(a), pct = v.dead ? 0 : v.maxhp ? Math.max(0, Math.min(100, Math.round(100 * v.hp / v.maxhp))) : 100;
    const working = st.viewing === a.id || workers.has(a.id) || !!a.task || !!a.partyOf, dot = v.dead ? 'dead' : !working ? 'rest' : pct < 35 ? 'low' : 'ok';
    const main = a.partyOf ? '' : working ? '<button type="button" class="hq-lgo" data-act="view" data-id="' + a.id + '">보기</button>' : '<button type="button" class="hq-lgo go" data-act="send" data-id="' + a.id + '">보내기</button>';
    const n = upCount(a), open = rosterOpen === a.id;
    const tools = open ? '<div class="hq-ltools">' + (a.partyOf ? '' : working ? '<button type="button" data-act="send" data-id="' + a.id + '">보내기</button>' : '<button type="button" data-act="view" data-id="' + a.id + '">보기</button>') +
      (a.task && !a.partyOf ? '<button type="button" data-act="rest" data-id="' + a.id + '">쉬기</button>' : '') + '<button type="button" data-act="party" data-id="' + a.id + '">파티</button>' +
      '<button type="button" data-act="equip" data-id="' + a.id + '"' + (n ? ' class="up"' : '') + '>장비' + (n ? ' ↑' + n : '') + '</button>' + (a.partyOf ? '' : '<button type="button" data-act="collect" data-id="' + a.id + '">회비</button>') +
      (a.log?.min ? '<small>' + logLine(a.log) + '</small>' : '') + '</div>' : '';
    return '<div class="hq-lrow' + (a.partyOf ? ' member' : '') + (open ? ' open' : '') + (st.viewing === a.id ? ' viewing' : '') + '"><button type="button" class="hq-lmain" data-act="rexp" data-id="' + a.id + '" aria-expanded="' + open + '">' +
      '<i class="hq-face" style="background-image:url(art/room/cls_' + (LEDGER_FACE.includes(a.cls) ? a.cls : 'knight') + '.png)"></i><span class="hq-ltxt"><b>' + a.name + '</b><em>' + (D().CLASSES[a.cls]?.name || a.cls) + ' Lv' + (a.sum?.lv || 1) + (n ? ' · <span class="up">장비 ↑' + n + '</span>' : '') + '</em>' +
      '<small><i class="hq-dot ' + dot + '"></i>' + (a.partyOf && a.partyOf !== st.viewing ? (adv(a.partyOf)?.name || '') + ' 파티 · ' + (v.dead ? '쓰러짐' : '체력 ' + pct + '%') : statusLine(a)) + '</small><u><b class="' + dot + '" style="width:' + pct + '%"></b></u></span></button>' + main + '</div>' + tools;
  }
  let boardSig = '';
  function boardTick() {   // 0.5초마다: 이미 있는 칸의 글·막대만 고친다(innerHTML 다시 쓰기 없음)
    if (hqRoom !== 'board' || box.classList.contains('hidden') || sending || partyPick || equipPick || temperOpen) return;
    const sig = leadersOf().map(a => a.id + ':' + runningLead(a) + ':' + membersOf(a.id).map(m => m.id).join(',')).join('|') + '|' + st.viewing;
    if (sig !== boardSig) { boardSig = sig; return renderBoardHQ(); }
    const set = (el, k, v) => { if (el && el[k] !== v) el[k] = v; };
    let top = null;
    for (const row of box.querySelectorAll('.hqb-row')) {
      const a = adv(row.dataset.row); if (!a) continue;
      const r = rowState(a);
      set(row.querySelector('[data-bt="where"]'), 'textContent', whereOf(a));
      const tg = row.querySelector('[data-bt="tag"]'); set(tg, 'textContent', r.tag[0]); set(tg, 'className', 't-' + r.tag[1]);
      row.classList.toggle('warn', r.risk >= 2);
      for (const sp of row.querySelectorAll('[data-m]')) {
        const m = adv(sp.dataset.m); if (!m) continue;
        const v = vitals(m), pct = v.dead ? 0 : v.maxhp ? Math.max(0, Math.min(100, Math.round(100 * v.hp / v.maxhp))) : 100, b = sp.querySelector('b');
        if (b) { set(b.style, 'width', pct + '%'); set(b, 'className', v.dead ? 'dead' : pct < 35 ? 'low' : ''); }
      }
      if (r.risk >= 1 && (!top || r.risk > top.r.risk)) top = { a, r };
    }
    const al = box.querySelector('[data-bt="alert"]');
    if (al) { al.hidden = !top; if (top) { al.dataset.id = top.a.id; set(al.querySelector('span'), 'textContent', top.a.name + (membersOf(top.a.id).length ? ' 팀' : '') + ' · ' + top.r.worst); } }
    set(box.querySelector('[data-bt="gold"]'), 'textContent', '금고 ' + st.gold + '골드');
  }
  function setBox(h) { if (h === lastBox && box.firstChild) return false; lastBox = h; box.innerHTML = h; return true; }   // v2.22w 바뀐 게 없으면 다시 안 그린다(폰 발열)
  function renderView() {
    const clsName = c => D().CLASSES[c]?.name || c;
    if (sending) return renderSend();
    if (partyPick) return renderParty();
    if (equipPick) return renderEquip();
    if (temperOpen) return renderTemper();
    if (hqRoom === 'board') return renderBoardHQ();
    // v2.33c 관리 한 장 → 방 넷: 명부(사람·파티·보내기) · 모집(고용 게시판) · 창고(장비대·공방·배분·재련) · 시설(마을 시설·시험)
    const R = ROOMS[hqRoom] ? hqRoom : 'roster';
    const head = '<header><h2>' + ROOMS[R][0] + '</h2><span class="hq-gold">금고 ' + st.gold + '골드</span>' +
      '<button type="button" class="ghost" data-act="strip" title="화면 아래 작은 줄로 파티 모험만 보기">▁ 작은 줄</button>' +
      (st.viewing ? '<button type="button" class="ghost" data-act="close">닫기</button>' : '') + '</header>';
    const roster = () => awayHtml() + raidBanner() +
      '<div class="hq-ledger"><div class="hq-lhead"><b>모험가 명부</b><span>정원 ' + st.advs.length + '/' + hallCap(guild().hall) + '</span></div>' + ordered().map(ledgerRow).join('') + '</div>' +
      renderPolicy() + mapsHtml() + renderBoard();
    const hireRoom = () => '<h3>고용 게시판 <small>' + hireCost() + '골드 · 정원 ' + st.advs.length + '/' + hallCap(guild().hall) + '</small></h3><div class="hq-board">' + st.board.map((r, i) => '<button type="button" data-act="hire" data-i="' + i + '"><b>' + icon[r.cls] + ' ' + r.name + '</b><small>' + clsName(r.cls) + ' · Lv1</small></button>').join('') +
      '<button type="button" class="ghost" data-act="reroll">새로 뽑기<small>100골드</small></button></div>';
    const stock = () => renderRack() + renderWorkshop();
    const fac = () => '<h3>마을 시설 <small>모든 모험가에게</small></h3><div class="hq-fac">' + Object.entries(FAC).map(([k, F]) => { const lv = guild()[k], c = F.cost[lv - F.from];
        return '<button type="button" data-act="fac" data-k="' + k + '"' + (c == null ? ' disabled' : '') + '><b>' + F.icon + ' ' + F.name + ' ' + (lv - F.from) + '/' + F.cost.length + '</b><small>' + (typeof F.desc === 'function' ? F.desc(Math.max(1, lv)) : F.desc) + '</small><small>' + (c == null ? '최고 단계' : c + '골드') + '</small></button>'; }).join('') + '</div>' +
      '<h3>시험 <small>작업자 ' + realWorkers().size + '개 · 모험가 ' + workers.size + '명</small></h3><p class="hq-help">동시 작업자(땅) 수</p><div class="hq-pick">' + workerSteps().map(n => '<button type="button" data-act="maxw" data-n="' + n + '" aria-pressed="' + (n === maxWorkers()) + '">' + n + '개</button>').join('') + '</div>' +
      '<div class="hq-pick"><button type="button" data-act="tgold">금고 +10000</button><button type="button" data-act="thire">4명 공짜 고용</button><button type="button" data-act="tsend">쉬는 모험가 전부 출발</button></div>';
    const body = { roster, hire: hireRoom, stock, fac }[R]();
    if (setBox('<div class="sheet rpg-sheet hq-box hq-room-' + R + '">' + head + body +
      (workerBroken ? '<p class="hq-warn">이 주소에서는 백그라운드 엔진이 막혀 안 보는 모험가가 멈춰 있어요.</p>' : '') +
      '<p id="hq-toast" hidden></p>' + roomsHtml() + '</div>')) window.HQLive?.mount(box);
  }
  // v2.29e 보내기 화면 던전 요약(새 단추 없음: 땅 알약 안 작은 줄 + 고른 땅 카드 + 작업자 만원 안내)
  const TIER_COLOR = { 1: '#b8c4c2', 2: '#9be37a', 3: '#73edce', 4: '#c77dff' };
  function openOn(l, a) { let n = 0; const mine = workers.get(a?.id); for (const r of realWorkers()) if (r.land === l && r !== mine) n += r.members.size; return n; }   // 남의 작업자만(합승할 자리)
  function landPill(a, A, aim, l, rec) {
    const ks = landDungeons(A, l); if (!ks.length) return '';
    const ms = ks.map(k => dungeonMeta(k, A.deep)), m = ms[ms.length - 1], lv = ms.length > 1 ? ms[0].level + '~' + m.level : m.level, open = openOn(l, a);
    return '<small>' + (rec?.land === l ? '<b style="color:#ffd166">★추천</b> ' : '') + KIND_NAME[m.kind] + ' ' + m.floors + '층 · Lv' + lv + ' · ' + m.tier + 'T' + (open ? ' <span style="color:#9be37a">● ' + open + '/24</span>' : '') + '</small>';
  }
  function dungeonCard(a, A, l) {
    const ks = landDungeons(A, l); if (!ks.length) return '';
    if (sending && !BASIN_KEYS.includes(sending.dungeon)) sending.dungeon = null;
    const auto = l === 'basin' && ks.length > 1 && !sending?.dungeon, b = auto ? bestDungeonFor(a, sending?.aim || 'gold', { allowed: ['basin'] }) : null;
    const k = l === 'basin' && ks.length > 1 ? (sending?.dungeon || b?.meta?.key || 'cave') : ks[0], m = dungeonMeta(k, A.deep), { eff } = partyLv(a), gap = eff - m.level;
    const fit = gap >= -2 ? ['적정', '#9be37a'] : gap >= -5 ? ['도전', '#ffd166'] : ['버거움', '#c77dff'];
    const lift = m.kind === 'deep' ? ' · ' + ((st.lifts?.[k] | 0) ? '승강기 ' + ((st.lifts[k] | 0) + 1) + '층' : '승강기 아직(1층부터)') : '';
    const spec = m.tier >= 2 ? '보스 특화 완제품' : '보스 특화는 인장 판에서만', seal = a.sum?.seal != null ? ' (보유 ' + a.sum.seal + '/' + (D().DUNGEON_SEAL?.cap || 30) + ')' : '';
    return '<div class="hq-help hq-dun-card"><b>' + m.name + '</b>' + (auto ? ' <small>(자동 추천)</small>' : '') + ' · ' + KIND_NAME[m.kind] + ' ' + m.floors + '층 · <b style="color:' + TIER_COLOR[m.tier] + '">' + m.tier + '티어</b><br>' +
      '권장 Lv' + m.level + ' · <b style="color:' + fit[1] + '">' + fit[0] + '</b> (파티 Lv' + eff + ')' + lift + '<br>' +
      (m.mat ? itemName(m.mat) + ' · ' : '') + spec + ' · ' + (m.tier >= 2 ? '토벌 인장 자동 사용(0장이면 무료)' : '자동 사냥은 인장 아낌') + seal + '</div>';
  }
  function fullHint(a, l) {
    const all = realWorkers(), open = new Set([...all].map(r => r.land)), mine = workers.get(a.id);
    const empties = mine && mine.members.size <= 1 + membersOf(a.id).length;   // v2.29f 안티 검토 8: 내가 빠지면 비는 작업자일 때만 자리가 난다
    if (st.viewing === a.id || all.size < maxWorkers() || open.has(l) || empties && [...all].filter(r => r !== mine).length < maxWorkers()) return '';
    return '<p class="hq-help" style="color:#ffd166">작업자 ' + all.size + '/' + maxWorkers() + ' 사용 중 — 열린 땅(' + [...open].map(landName).join(' · ') + ')으로 보내면 바로 합승해요</p>';
  }
  // v2.49h 37부 작업 5: 마왕 첫 토벌을 한 모험가를 공성 야영지로 보낼 때 심연 단 고르기(그 모험가 저장의 최고 단까지)
  function abyssOf(a) { try { const d = JSON.parse(a.blob || 'null'), ds = d?.demonSiege; return ds?.throne?.firstEver ? { max: Math.max(1, ds.maxTier | 0 || 2), tier: Math.max(1, ds.tier | 0 || 1) } : null; } catch { return null; } }
  function abyssPick(a) {
    const s = sending.land === 'siege_camp' && abyssOf(a); if (!s) return '';
    const cur = Math.min(s.max, sending.abyssTier || s.tier);
    return '<h3>심연 단 <small>최고 ' + s.max + '단까지</small></h3><div class="hq-pick">' + [1, 2, 3, 4, 5].map(t => '<button type="button" data-abyss="' + t + '" aria-pressed="' + (t === cur) + '"' + (t > s.max ? ' disabled' : '') + '>' + t + '단' + (t > s.max ? ' 🔒' : '') + '</button>').join('') + '</div>';
  }
  function renderSend() {
    const a = adv(sending.id), A0 = D().AUTO_HUNT.aims[sending.aim] || {}, wideAim = A0.wide;
    // v2.27c 광역 소탕은 광역 던전이 있는 땅(야영지를 찾은 곳)만. v2.29a 심층·던전 목적도 그 던전이 있는 땅만
    const lands = [...new Set(['basin', ...(a.sum?.lands || [])])].filter(l => D().WORLD_REGIONS[l] && aimLand(A0, l));
    if (wideAim && !lands.length) lands.push('steppe');
    if (!lands.includes(sending.land)) sending.land = lands.includes(a.task?.land) ? a.task.land : lands[lands.length - 1];
    const routes = routesFor(sending.land);
    if (!routes.some(r => r.id === sending.route)) sending.route = 'sweep';
    const aims = D().AUTO_HUNT.aims, aim = aims[sending.aim] && aimOpen(sending.aim) ? sending.aim : 'xp', A = aims[aim], fixed = A.basin || A.cave && !A.wide && lands.length < 2;
    const rec = A.cave ? bestDungeonFor(a, aim) : null;   // v2.29e ★추천
    return setBox('<div class="sheet rpg-sheet hq-box"><header><h2>' + icon[a.cls] + ' ' + a.name + ' 보내기</h2></header>' +
      '<h3>목적 <small>🗺 작전실을 올리면 더 열림</small></h3><div class="hq-pick hq-aims">' + Object.entries(aims).map(([k, v]) => '<button type="button" data-aim="' + k + '" aria-pressed="' + (k === aim) + '"' + (aimOpen(k) ? '' : ' disabled') + '>' + (aimOpen(k) ? '' : '🔒') + v.name + (aimOpen(k) ? '' : ' <small>작전실 ' + v.ops + '</small>') + '</button>').join('') + '</div>' +
      '<p class="hq-help">' + A.hint + '</p>' + (A.raid ? renderRaidSend(a) :
      (A.cave && !A.deep && !A.wide && sending.land !== 'basin' && !fixed ? '<p class="hq-help">던전: ' + (D().HORDE_DUNGEONS?.[taskDungeon(A, sending.land)]?.name || '') + '</p>' : '') +
      (A.cave && !A.deep && !A.wide && (sending.land === 'basin' || fixed) ? '<h3>던전 <small>분지 던전 중 고르기</small></h3><div class="hq-pick">' + [[null, '자동']].concat(Object.keys(DUNGEON_NAMES).map(k => [k, DUNGEON_NAMES[k]])).map(([k, n]) => '<button type="button" data-dun="' + (k || '') + '" aria-pressed="' + ((sending.dungeon || null) === k) + '">' + n + '</button>').join('') + '</div>' : '') +
      (fixed ? '<p class="hq-help">땅: 붉은샘 분지' + (A.cave ? ' · 던전 끝까지 돌고 나와 채비 후 다시' : '') + '</p>' :
      '<h3>땅 <small>야영지를 찾은 땅만</small></h3><div class="hq-pick">' + lands.map(l => '<button type="button" data-land="' + l + '" aria-pressed="' + (l === sending.land) + '">' + landName(l) + (A.cave ? landPill(a, A, aim, l, rec) : '') + '</button>').join('') + '</div>' +
      (A.cave ? '' : '<h3>동선</h3><div class="hq-pick">' + routes.map(r => '<button type="button" data-route="' + r.id + '" aria-pressed="' + (r.id === sending.route) + '">' + r.name + '</button>').join('') + '</div>')) +
      (A.cave ? dungeonCard(a, A, sending.land) : '') + fullHint(a, sending.land)) + abyssPick(a) +
      '<h3>빨간 물약이 몇 병 남으면 귀환</h3><div class="hq-pick">' + [...D().AUTO_HUNT.homeRed].sort((x, y) => x - y).map(n => '<button type="button" data-red="' + n + '" aria-pressed="' + (n === sending.homeRed) + '">' + n + '병</button>').join('') + '</div>' +
      '<div class="hq-act"><button type="button" data-act="go">출발</button><button type="button" class="ghost" data-act="back">뒤로</button></div><p id="hq-toast" hidden></p></div>');
  }
  function gearLabel(e) { return (D().CLASSES[e.cls]?.name || e.cls) + ' ' + slotName[e.slot] + ' +' + e.lv; }
  function renderRack() {
    const rack = st.rack || [], g = G(), mine = st.viewing && g?.vaultGear ? g.vaultGear() : [];
    return '<h3>🗡 장비대 <small>마을 들를 때 직업 맞고 더 좋은 걸 알아서 꺼내 씀</small></h3>' +
      (rack.length ? '<div class="hq-pick">' + rack.map(e => '<button type="button" data-act="rtake" data-r="' + e.id + '"' + (st.viewing ? '' : ' disabled') + '>' + gearLabel(e) + (e.by ? ' <small>' + e.by + '</small>' : '') + '</button>').join('') + '</div>' : '<p class="hq-help">비어 있어요. 보는 모험가 금고의 장비를 걸 수 있어요(대장간에서 강화한 뒤 금고에 맡기고 여기서 걸기).</p>') +
      (mine.length ? '<p class="hq-help">' + (adv(st.viewing)?.name || '') + ' 금고 장비 → 걸기</p><div class="hq-pick">' + mine.map(e => '<button type="button" data-act="rhang" data-u="' + e.uid + '">' + gearLabel(e) + '</button>').join('') + '</div>' : '');
  }
  function renderParty() {
    const a = adv(partyPick), leaders = st.advs.filter(l => l.id !== a.id && !l.partyOf && membersOf(a.id).length === 0);
    const leader = adv(a.partyOf) || a;
    const roster = [leader, ...membersOf(leader.id)];
    return setBox('<div class="sheet rpg-sheet hq-box"><header><h2>🤝 ' + icon[a.cls] + ' ' + a.name + ' 파티</h2></header>' +
      (roster.length > 1 ? '<p class="hq-party">' + roster.map(m => (m === leader ? '파티장 ' : '') + icon[m.cls] + ' ' + m.name).join(' · ') + '</p>' : '') +
      '<p class="hq-help">파티장을 고르면 그 모험가 세상에서 동료로 같이 다니며 싸워요(파티장 포함 4명까지). 파티원은 그동안 따로 사냥하지 않아요.</p>' +
      (membersOf(a.id).length ? '<p class="hq-help">이 모험가가 파티장이에요. 파티원 쪽에서 나오기를 누르면 풀려요.</p>' : '<div class="hq-pick">' + leaders.map(l => '<button type="button" data-leader="' + l.id + '" aria-pressed="' + (a.partyOf === l.id) + '">' + icon[l.cls] + ' ' + l.name + ' (' + membersOf(l.id).length + '/3)</button>').join('') + '</div>') +
      '<div class="hq-act">' + (a.partyOf ? '<button type="button" data-act="leave">파티 나오기</button>' : '') + '<button type="button" class="ghost" data-act="back">뒤로</button></div><p id="hq-toast" hidden></p></div>');
  }
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (partyPick) {
      if (b.dataset.leader) return joinParty(partyPick, b.dataset.leader);
      if (b.dataset.act === 'leave') return joinParty(partyPick, null);
      if (b.dataset.act === 'back') { partyPick = null; return render(); }
      return;
    }
    if (temperOpen) {   // v2.31c 재련 시트
      const a2 = b.dataset.act;
      if (a2 === 'back') { temperOpen = false; return render(); }
      if (a2 === 'tpick') { temperPick = { uid: +b.dataset.u, opt: 0 }; return render(); }
      if (a2 === 'tline' && temperPick) { temperPick.opt = +b.dataset.i; return render(); }
      if (a2 === 'troll' && temperPick) { const t = hqTemperRoll(temperPick.uid, temperPick.opt, b.dataset.k); render(); toast(t); if (st.hqTemper) temperFx(st.hqTemper); return; }
      if (a2 === 'tapply') { const t = hqTemperApply(); render(); toast(t); return; }
      if (a2 === 'tkeep') { const t = hqTemperKeep(); render(); toast(t); return; }
      return;
    }
    if (equipPick) {   // v2.31b 장비 시트
      const id = equipPick;
      if (b.dataset.act === 'back') { equipPick = null; return render(); }
      if (b.dataset.act === 'eqauto') { autoEquip(id).then(r => { render(); toast(r.text); }); return; }
      if (b.dataset.act === 'eqone') { const e = (st.stash || []).find(x => x.k === 'gear' && x.uid === +b.dataset.u); if (e) equipTo(id, [e]).then(r => { render(); toast(r.text); }); return; }
      return;
    }
    if (sending) {
      if (b.dataset.aim) { sending.aim = b.dataset.aim; return render(); }
      if (b.dataset.raid) { sending.raidKey = b.dataset.raid; return render(); }   // v2.30b
      if (b.dataset.act === 'raidLast') { sending.raidWith = st.lastRaidSquad.ids.slice(1); sending.raidWithKey = sending.raidKey; return render(); }
      if (b.dataset.raidp) { const w = sending.raidWith || [], x = b.dataset.raidp; sending.raidWith = w.includes(x) ? w.filter(y => y !== x) : [...w, x]; return render(); }   // v2.30a
      if (b.dataset.land) { sending.land = b.dataset.land; if (!BASIN_KEYS.includes(sending.dungeon)) sending.dungeon = null; return render(); }
      if (b.dataset.route) { sending.route = b.dataset.route; return render(); }
      if (b.dataset.red) { sending.homeRed = +b.dataset.red; return render(); }
      if (b.dataset.abyss) { sending.abyssTier = +b.dataset.abyss; return render(); }   // v2.49h
      if (b.dataset.dun != null) { sending.dungeon = b.dataset.dun || null; return render(); }
      if (b.dataset.act === 'back') { sending = null; return render(); }
      if (b.dataset.act === 'go' && sending.aim === 'raid') { const { id, homeRed, raidWith, raidKey } = sending; startRaid(id, raidWith || [], homeRed, raidKey).then(ok => { if (ok) { sending = null; render(); } }); return; }
      if (b.dataset.act === 'go') { const { id, land, route, homeRed, aim, dungeon, abyssTier } = sending, A = D().AUTO_HUNT.aims[aim] || {}; sending = null; const L = pinLand(A, land), dun = taskDungeon(A, L, dungeon); toast(adv(id).name + ' 출발! · ' + (A.name || '')); setTask(id, { land: L, route, homeRed, aim, ...(dun ? { dungeon: dun } : {}), ...(L === 'siege_camp' && abyssTier ? { abyssTier } : {}) }); return; }
      return;
    }
    const id = b.dataset.id, act = b.dataset.act;
    if (act === 'close') return close();
    if (act === 'strip') return openStrip();
    if (act === 'rexp') { rosterOpen = rosterOpen === id ? null : id; return render(); }   // v2.33d 명부 줄 펼치기
    if (act === 'room') { hqRoom = ROOMS[b.dataset.room] ? b.dataset.room : 'board'; boardSig = ''; const sh = box.querySelector('.hq-box'); render(); const nb = box.querySelector('.hq-box'); if (nb && nb !== sh) nb.scrollTop = 0; return; }
    if (act === 'awayOk') { st.away = null; save(); return render(); }
    if (act === 'view') return view(id);
    if (act === 'send') { const a = adv(id); sending = { id, aim: a.task?.aim || 'xp', land: a.task?.land, route: a.task?.route || 'sweep', homeRed: a.task?.homeRed ?? D().AUTO_HUNT.homeRed[0], dungeon: a.task?.dungeon || null }; return render(); }
    if (act === 'rest') return setTask(id, null);
    if (act === 'collect') return collect(id);
    if (act === 'hire') return hire(+b.dataset.i);
    if (act === 'reroll') return reroll();
    if (act === 'fac') return facUp(b.dataset.k);
    if (act === 'policy') return applyPolicy(b.dataset.k);
    if (act === 'boardReset') { st.aimLog = {}; for (const x of st.advs) { x.log = {}; } save(); return render(); }
    if (act === 'maxw') return setMaxWorkers(+b.dataset.n);
    if (act === 'tgold') return testGold();
    if (act === 'thire') return testHire();
    if (act === 'tsend') return testSendAll();
    if (act === 'party') { partyPick = id; return render(); }
    if (act === 'wcraft') { const t = craft(b.dataset.k, st.workCat || 'weapon'); render(); toast(t); return; }   // v2.31a 공방
    if (act === 'wsalv') { const t = salvage(+b.dataset.u); render(); toast(t); return; }
    if (act === 'wtemper') { temperOpen = true; return render(); }   // v2.31c
    if (act === 'equip') { equipPick = id; return render(); }   // v2.31b
    if (act === 'eqall') { autoEquipAll().then(t => { render(); toast(t); }); return; }
    if (act === 'wbulk') { const t = salvageBulk(); render(); toast(t); return; }
    if (act === 'wbulkt') { st.bulkTier = (st.bulkTier || 2) % 3 + 1; bulkArm = false; save(); return render(); }
    if (act === 'wcollect') { const t = collectRes(); render(); toast(t); return; }
    if (act === 'wcat') { st.workCat = b.dataset.k; save(); return render(); }
    if (act === 'wcls') { const L = ['knight', 'archer', 'crossbow', 'wizard', 'mage', 'peddler'].filter(c => D().CLASSES?.[c]); st.workCls = L[(L.indexOf(workCls()) + 1) % L.length]; save(); return render(); }
    if (act === 'rhang' || act === 'rtake') {
      const g = G(), r = act === 'rhang' ? g.rackHang(+b.dataset.u) : g.rackTake(b.dataset.r);
      if (r !== true) toast(r); return render();
    }
  });
  // v2.22s 데스크톱 작은 창(?desk=1): 작은 줄이면 창을 줄이고, 본부·게임이면 키운다(맥 껍데기 앱에 알림)
  const DESK = /[?&]desk=1/.test(location.search);
  function deskSize(k) { try { window.webkit?.messageHandlers?.rp?.postMessage(k); } catch {} }
  function open() { deskSize('big'); document.body.classList.remove('strip-on'); if (st.viewing) syncViewed(); strip.classList.add('hidden'); box.classList.remove('hidden'); render(); }
  // ---- v2.22q 작은 줄 보기(스팀 '월급루팡용' 시안): 게임은 뒤에서 계속 돌고, 화면 아래 가는 줄에 파티별 작은 실시간 그림만 ----
  const strip = document.createElement('div'); strip.id = 'hq-strip'; strip.className = 'hidden'; document.body.appendChild(strip);
  function stripLeaders() { return ordered().filter(a => !a.partyOf && (workers.has(a.id) || st.viewing === a.id)); }
  function renderStrip() {
    const row = strip.querySelector('.st-row'), keep = row ? row.scrollLeft : 0, L = stripLeaders();
    const hunting = st.advs.filter(a => workers.has(a.id) || st.viewing === a.id).length;
    const html = '<div class="st-shade">작은 줄 보기 · 게임은 뒤에서 계속 돌아가요<br><small>줄을 누르면 길드 본부로</small></div>' +
      alertsHtml() + '<div class="st-bar"><div class="st-info"><b>🏰 ' + st.gold + '</b><span>' + hunting + '명 사냥</span></div><div class="st-row">' +
      (L.length ? L.map(a => '<div class="st-cell"><div class="st-cv" data-live="' + a.id + '"></div><span>' + a.name + ' Lv' + (a.sum?.lv || 1) + (membersOf(a.id).length ? ' +' + membersOf(a.id).length : '') + '</span></div>').join('')
        : '<p class="st-none">사냥 나간 모험가가 없어요</p>') + '</div></div>';
    if (html === strip._html) return;   // 바뀐 게 없으면 그대로(알림 움직임이 매초 다시 안 튀게)
    strip._html = html; strip.innerHTML = html;
    window.HQLive?.mount(strip);
    const r2 = strip.querySelector('.st-row'); if (r2) r2.scrollLeft = keep;
  }
  // v2.22r 작은 줄 알림 띠: 레벨업·좋은 드랍·쓰러짐·성 침공을 줄 위에 6초
  const alerts = [], GRADE = { forged: '벼린', radiant: '빛나는' };
  function stripAlert(t, tone) { alerts.push({ t, tone, at: Date.now() }); if (alerts.length > 6) alerts.shift(); if (!strip.classList.contains('hidden')) renderStrip(); }
  function stripAlerts(a, prev, s) {
    if (s.err || prev.lv == null) return;
    if ((s.ah?.bossMats || 0) > (prev.ah?.bossMats || 0)) {
      const mat=D().HQ_GUARD.matByRegion[s.ah.land];
      if(mat)stripAlert('💎 ' + a.name + ' ' + mat.name + ' 획득!', 'drop');
    }
    if (s.lv > prev.lv) stripAlert('⬆ ' + a.name + ' Lv' + s.lv, 'up');
    if ((s.dropSeq || 0) > (prev.dropSeq || 0) && GRADE[s.dropGrade]) stripAlert('✨ ' + a.name + ' ' + GRADE[s.dropGrade] + ' 장비!', 'drop');
    if (s.dead && !prev.dead) stripAlert('💤 ' + a.name + ' 쓰러짐', 'down');
    if ((s.invading || 0) > 0 && !(prev.invading > 0) && Date.now() - (stripAlerts.inv || 0) > 60000) { stripAlerts.inv = Date.now(); stripAlert('🏰 성에 침공대! ' + s.invading + '마리', 'inv'); }
  }
  function alertsHtml() { const now = Date.now(); const L = alerts.filter(x => now - x.at < 6000).slice(-2); return '<div class="st-alerts">' + L.map(x => '<span class="st-al ' + x.tone + '">' + x.t + '</span>').join('') + '</div>'; }
  function openStrip() { deskSize('small'); document.body.classList.add('strip-on'); box.classList.add('hidden'); strip.classList.remove('hidden'); renderStrip(); }
  strip.addEventListener('click', open);   // 옆으로 미는 건 click이 안 생겨서 그냥 누르면 본부로
  setInterval(() => { if (!strip.classList.contains('hidden')) renderStrip(); }, 1000);
  function close() { if (!st.viewing) return; box.classList.add('hidden'); sending = null; equipPick = null; temperOpen = false; }
  btn.addEventListener('click', open);
  // 작은 실시간 화면(js/hq_live.js)에 넘길 모험가 상태
  function liveInfo(id) {
    const a = adv(id); if (!a) return null;
    const s = a.sum || {}, g = G();
    let kills = s.kills || 0, hp = s.hp, maxhp = s.maxhp, dead = s.dead, phase = s.phase;
    let dropSeq = s.dropSeq || 0, dropGrade = s.dropGrade, live = workers.has(id) ? s.live : null;
    if (st.viewing === id && g?.S?.p) { const p = g.S.p; live = g.liveState?.(p) || null; dropSeq = p.hqDropSeq || 0; dropGrade = p.hqDropGrade; kills = p.kills || 0; hp = p.hp; maxhp = p.maxhp; dead = p.dead; phase = p.autoHunt?.on ? p.autoHunt.phase : 'manual'; }
    const running = st.viewing === id || workers.has(id);
    const mode = dead ? 'dead' : (!running || phase === 'off' || !phase) ? 'rest' : (phase === 'recall' || phase === 'town') ? 'town' : 'hunt';
    const label = { dead: '쓰러짐', rest: phase === 'off' ? '멈춤' : a.task ? '대기' : '쉬는 중', town: phase === 'recall' ? '귀환 중' : '채비 중', hunt: st.viewing === id && phase === 'manual' ? '직접 조작' : '' }[mode];
    const vit = m => { const p = foreground(m.id); const q = m.sum || {};   // v2.33a 현황판: 대원마다 실제 체력·물약·레벨·드랍
      return p ? { hp: p.hp, maxhp: p.maxhp, dead: !!p.dead, red: p.inv?.red || 0, lv: p.lv, dropSeq: p.hqDropSeq || 0, dropGrade: p.hqDropGrade } : { hp: q.hp, maxhp: q.maxhp, dead: !!q.dead, red: q.red, lv: q.lv, dropSeq: q.dropSeq || 0, dropGrade: q.dropGrade }; };
    const me = vit(a);
    return { cls: a.cls, gender: a.gender, look: a.look, land: live?.land || a.task?.land || 'basin', mode, live: running && !dead ? live : null, kills, hp, maxhp, label, dropSeq, dropGrade, red: me.red, lv: me.lv,
      party: membersOf(id).map(m => ({ cls: m.cls, gender: m.gender, look: m.look, ...vit(m) })) };
  }
  setInterval(() => { if (!strip.classList.contains('hidden')) window.HQLive?.tick(liveInfo); if (!box.classList.contains('hidden') && !sending && !partyPick) { window.HQLive?.tick(liveInfo); if (performance.now() - mapAt > 500) { mapAt = performance.now(); boardTick(); drawMaps(); } } }, 66);
  setInterval(() => {   // 단추 보이기·본부 화면 새로 그리기
    const g = G();
    btn.hidden = !ready || !st?.viewing || !box.classList.contains('hidden') || !g?.S;
    if (!st) return;
    if (!box.classList.contains('hidden') && !sending && !partyPick) render();
    if (fgActor()) try { if (refreshViewed()) syncViewed(true); } catch (e) { console.warn(e); }
  }, 1000);

  function boot() {
    if (ready) return;
    if (!window.GAME || !window.UI?.start) return void setTimeout(boot, 100);
    ready = true;
    document.body.classList.add('hq-mode');
    document.body.appendChild(box); document.body.appendChild(btn);
    warning.hidden = true; document.body.appendChild(warning);
    try {
      st = load();
      if (!st) create();
      repairOwnership();
    } catch {
      st = null; ready = false;
      return fail('본부를 읽지 못했어요 · 원본 저장을 유지합니다');
    }
    for (const a of st.advs) rollbackGrant(a);
    const migrating = !st.fieldRaidMoved;
    if (migrating) migrateFieldRaid();
    st.viewing = null;   // 켜면 본부부터
    settleAway();
    if (migrating) save();
    $('select')?.classList.add('hidden');
    const again = $('again');
    if (again) { again.textContent = '🏰 본부로'; again.onclick = () => { $('dead').classList.add('hidden'); open(); }; }
    box.classList.remove('hidden'); render();
    fillWaiting();
    if (DESK) { document.body.classList.add('desk'); openStrip(); }
    const checkpoint = () => st.viewing ? syncViewed() : save();
    addEventListener('beforeunload', checkpoint);
    addEventListener('pagehide', checkpoint);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { checkpoint(); for (const id of workers.keys()) if (!stopping.has(id)) ask(id, { type: 'save' }); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  // v2.22w covering: 맥 작은 줄 창(desk)에선 안 보이는 게임 화면을 안 그린다
  window.GuildHQ = { blocked, owns: p => !!st?.viewing && (p === G().S.players.get('local') || guests.get(p.id) === p), commitEconomy, covering: () => ready && (!box.classList.contains('hidden') || document.body.classList.contains('desk') && document.body.classList.contains('strip-on')), open, close, view, setTask, joinParty, facUp, state: () => st, workers: () => workers, openStrip, alerts: () => alerts, settleAway: () => { settleAway(); render(); }, saveAll: async () => { syncViewed(); for (const id of [...workers.keys()]) await ask(id, { type: 'save' }); save(); }, raid: { startRaid, finishRaid, raidCheck, raidPick, raidTick, raidLine, raidFor, RAIDS }, workshop: { craft, salvage, collectRes, hqRes, recipeOpen, salvageValue, deliverRaid }, temper: { roll: hqTemperRoll, apply: hqTemperApply, keep: hqTemperKeep, price: temperPrice, open: () => { temperOpen = true; render(); } }, equip: { equipTo, autoEquip, autoEquipAll, autoPick, salvageBulk, gearOf, upCount, open: id => { equipPick = id; render(); } },  d3c: { bestDungeonFor, planPolicy, applyPolicy, dungeonMeta, statusLine, landPill, dungeonCard, maxWorkers } };   // v2.29e d3c: 검사용
})();
