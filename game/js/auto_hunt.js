// 붉은 물약 — 자동 사냥(v2.21). 사냥만 풀자동: 동선대로 무리를 찾아 싸우고(두 단추 자동 전투), 물약이 떨어지거나
//   짐이 차면 귀환 → 창고에 맡기기 → 물약 채우기 → 다시 출발. 죽으면 깨어나 다시 채비해서 나간다.
//   강화·파티·장비는 건드리지 않는다. 게임 안쪽은 api로만 만진다(여러 명 구조: 상태는 actor.autoHunt에 둔다).
(() => {
  'use strict';
  const D = () => window.DATA.AUTO_HUNT;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function scrollTotal(p) {   // 가진 주문서 + 창고에 맡긴 주문서
    let n = (p.mats?.weapon | 0) + (p.mats?.armor | 0);
    for (const e of p.vault?.slots || []) if (e.id === 'matWeapon' || e.id === 'matArmor') n += e.n | 0;
    return n;
  }

  function routes(api,p) {
    const W = api.land()?.wide, R = D().routes, out = ['here'];
    if (api.cave(p)) return ['cave1', 'cave2', 'cave3'].map(id => ({ id, ...R[id] }));
    if (W?.holds?.length) out.push('outpost', 'village', 'hq');
    if (api.land()?.meadow || api.groups()?.length) out.push('sweep');
    return out.map(id => ({ id, ...R[id] }));
  }
  function canStart(p, api) {
    if (p.dead) return '쓰러진 채로는 켤 수 없다';
    if (api.cave(p)) return '';
    if (api.busy(p)) return '지금은 자동 사냥을 켤 수 없다';
    const land = api.land();
    if (!land?.meadow && !api.fieldLand(p)) return '사냥터에서만 켤 수 있다';
    if (land?.meadow && !api.campFound(p)) return '이 땅의 야영지를 먼저 찾아야 한다';
    return '';
  }
  function start(p, w, api, route = 'here', homeRed = D().homeRed[0], aim = 'xp', dungeon = null) {
    const why = canStart(p, api);
    if (why) { api.say(why, 'bad'); return false; }
    if (!routes(api,p).some(r => r.id === route)) route = 'here';
    const land = api.land(), cv = api.cave(p), basin = land?.id === 'basin';
    if (!D().aims?.[aim]) aim = 'xp';
    if (p.guildHq && (p.guildHq.ops | 0) < (D().aims[aim].ops | 0)) { api.say('🤖 ' + D().aims[aim].name + '은(는) 길드 작전실 ' + D().aims[aim].ops + '단계부터 · 레벨업으로', 'dim'); aim = 'xp'; }   // v2.22i 길드 시설로 목적 열기
    if (aim === 'hq' && (!w.fieldHorde?.holds?.size || cv)) {
      api.say('🤖 본거지·보스 재료는 바깥 땅에서 · 여기서는 레벨업으로', 'dim'); aim = 'xp';
    }
    const AIM = D().aims[aim];
    if (AIM.forceRoute && routes(api,p).some(r => r.id === AIM.forceRoute)) route = AIM.forceRoute;
    // v2.27c 광역 소탕: 이 땅에 광역 던전이 있어야 한다(대초원·고원). 들어가는 곳은 입구 앞 대기점.
    const CFG = window.CaveRooms?.config || {};
    const wKey = AIM.wide && !cv ? (dungeon && CFG[dungeon]?.kind === 'wide' ? dungeon : DATA.WIDE_DUNGEON_BY_LAND?.[land?.id]) : null;
    if (AIM.wide && !cv && !wKey) { api.say('🤖 광역 소탕은 대초원·고원·설림·밀림에서 · 여기서는 레벨업으로', 'dim'); aim = 'xp'; }
    // v2.29a D3a 심층: 분지는 지하 묘지(예전 그대로 제자리 입장), 사막·늪·빙원은 그 땅 심층 던전 입구로 걸어간다
    const dKey = AIM.deep && !cv && !basin ? (dungeon && CFG[dungeon]?.kind === 'deep' && CFG[dungeon].land === land?.id ? dungeon : DATA.DEEP_DUNGEON_BY_LAND?.[land?.id]) : null;
    if (AIM.deep && !cv && !basin && !dKey) { api.say('🤖 심층 원정은 분지·사막·늪·빙원에서 · 여기서는 레벨업으로', 'dim'); aim = 'xp'; }
    // v2.29a D3a 돌파(협곡 4층): 던전을 콕 집어 보낸 경우에만(본부). 들판에서 그냥 켜면 예전처럼 분지 밖은 레벨업
    const vKey = D().aims[aim].cave && !D().aims[aim].wide && !D().aims[aim].deep && !D().aims[aim].raid && !cv && !basin && dungeon && CFG[dungeon]?.kind === 'delve' && CFG[dungeon].land === land?.id ? dungeon : null;
    // v2.30a D4a 레이드: 그 땅의 레이드 던전 입구로(본부 소집 때만 dungeon을 박아 보낸다)
    const rKey = D().aims[aim].raid && !cv && dungeon && CFG[dungeon]?.kind === 'raid' && CFG[dungeon].land === land?.id ? dungeon : null;
    if (D().aims[aim].raid && !cv && !rKey) { api.say('🤖 레이드는 본부에서 소집해 그 땅에서 · 여기서는 레벨업으로', 'dim'); aim = 'xp'; }
    if (!D().aims[aim].wide && !dKey && !vKey && !rKey && (D().aims[aim].cave || D().aims[aim].basin) && !basin && !cv) { api.say('🤖 ' + AIM.name + '은(는) 붉은샘 분지에서 · 이 땅에선 레벨업으로', 'dim'); aim = 'xp'; }
    let toCave = false;
    const sKey = !cv && land?.id === 'siege_camp' && CFG.demon_outer ? siegePick(p) : null;   // v2.50c 통치 중엔 왕좌 지키기만(siegePick)   // v2.42e 합동 공성 야영지에서 켜면 외성 역공성으로(29부 작업 5) · v2.44e 외성을 깼으면 네 날개 차례로(31부 5-3)
    if (sKey) { route = 'cave3'; toCave = true; }
    else if (D().aims[aim].cave && !cv && api.caveOk?.(p) !== false) { route = 'cave3'; toCave = true; }   // 던전 목적: 채비 뒤 던전 입구로 걸어가 들어간다(v2.29g 분지도 둥지 입구로 · 입구를 못 찾으면 예전처럼 그 자리)
    else if (aim === 'defend' || D().aims[aim].cave && !cv) route = routes(api,p).some(r => r.id === 'sweep') ? 'sweep' : route;
    if (cv && !/^cave/.test(route)) route = 'cave3';
    p.autoHunt = {
      on: true, route, homeRed, aim, phase: !cv && api.inTown(p) ? 'town' : toCave ? 'toCave' : 'hunt', land: land.id,
      floors: D().routes[route].floors, cave: cv ? { dungeon: cv.dungeon, entry: null, floors: cv.floors > 3 ? cv.floors : D().routes[route].floors } : toCave ? (wKey ? wideCave(wKey, land) : dKey || vKey || rKey || sKey ? siteCave(dKey || vKey || rKey || sKey, land) : AIM.deep ? { dungeon: AIM.deep, entry: api.nestEntry?.(AIM.deep) || { x: p.x, y: p.y }, floors: DATA.DEEP_CAVE?.floors || 10, deep: true } : { dungeon: dungeon && window.CaveRooms?.config?.[dungeon] ? dungeon : null, entry: api.nestEntry?.(dungeon && window.CaveRooms?.config?.[dungeon] ? dungeon : 'cave') || { x: p.x, y: p.y }, floors: 3 }) : null,
      anchor: { x: p.x, y: p.y }, wp: 0, next: 0, goal: null, goalAt: 0, lastPos: { x: p.x, y: p.y, t: w.t }, skip: {},
      recallTry: 0, recallSince: 0, deadAt: 0, townAt: 0,
      prev: { auto: !!p.twoOptions?.auto, swing: !!p.autoSwing, pot: !!p.autoPot },
      stats: { t0: w.t, lv: p.lv, xp: p.xp, gold: p.gold, kills: p.kills || 0, spent: 0, bought: 0, trips: 0, deaths: 0, sc0: scrollTotal(p) },
    };
    if (api.inTown(p) && route === 'here' && !toCave) {   // 마을에서 켜면 '제자리'는 쓸 데가 없다 → 땅 전체
      p.autoHunt.route = routes(api,p).some(r => r.id === 'sweep') ? 'sweep' : 'here';
    }
    combat(p, true);
    api.say('🤖 자동 사냥 시작 · ' + D().aims[aim].name + ' · ' + D().routes[p.autoHunt.route].name + ' · 물약 ' + homeRed + '병 남으면 귀환', 'gold');
    return true;
  }
  function combat(p, on) {
    if (p.twoOptions?.enabled) p.twoOptions.auto = on;
    else { p.autoSwing = on; p.autoPot = on; }
  }
  function stop(p, w, api, why) {
    const s = p.autoHunt;
    if (!s?.on) return null;
    s.on = false; s.why = why || '';
    if (s.raid && !s.raid.lead && !s.raid.hq && !s.raidDone) { s.raidDone = 'retreat'; w.helpCalls?.delete(p.id); }   // v2.32b 코덱스 검토 3: 대장이 멈추면 본부가 바로 해산
    if (p.twoOptions?.enabled) p.twoOptions.auto = s.prev.auto;
    else { p.autoSwing = s.prev.swing; p.autoPot = s.prev.pot; }
    if (s.goal) p.moveTo = null;
    const r = summary(p, w);
    api.say('🤖 자동 사냥 끝' + (why ? ' (' + why + ')' : '') + ' · ' + r.text, 'gold');
    return r;
  }
  function summary(p, w) {
    const s = p.autoHunt.stats, min = Math.max(0, (w.t - s.t0) / 60);
    const kills = (p.kills || 0) - s.kills, gold = p.gold - s.gold + s.spent + (s.stored || 0) + (s.scrollGold || 0);
    const lv = p.lv - s.lv, scrolls = Math.max(0, scrollTotal(p) - (s.sc0 ?? scrollTotal(p)));   // 주운 것 + 만든 것 + 산 것
    const text = Math.round(min) + '분 · 처치 ' + kills + ' · 골드 +' + Math.round(gold) + (lv ? ' · 레벨 +' + lv : '') +
      (s.bosses || s.bossLost ? ' · 보스 ' + (s.bosses || 0) + '승' + (s.bossLost ? ' ' + s.bossLost + '패' : '') : '') + (s.fallback ? ' · ⚠ ' + s.fallback : '') + (scrolls ? ' · 주문서 +' + scrolls + (s.scrolls ? '(만듦·삼 ' + s.scrolls + ')' : '') : '') + (s.kept ? ' · 장비 보관 ' + s.kept : '') + (s.sold ? ' · 장비 판매 ' + s.sold : '') +
      (s.guards ? ' · 호위대 ' + s.guards + '(재료 +' + (s.bossMats || 0) + ')' : '') + ' · 물약 ' + s.bought + '병 산 것 · 마을 ' + s.trips + '번' + (s.deaths ? ' · 쓰러짐 ' + s.deaths : '');
    return { min, kills, gold, lv, guards: s.guards || 0, bossMats: s.bossMats || 0, bought: s.bought, trips: s.trips, deaths: s.deaths, scrolls, made: s.scrolls || 0, kept: s.kept || 0, sold: s.sold || 0, good: s.good || 0, fallback: s.fallback || '', land: p.autoHunt.land, route: p.autoHunt.route, aim: p.autoHunt.aim, text };
  }

  // 사냥할 수 있는 몹: 들판 무리(보스·보스 호위·물체·수레 빼고), 보스 문 근처와 야영지 안은 빼고.
  function huntable(m, p, api, s, w) {
    if (m.dead || !(m.hp > 0) || m.canyonPillar || m.supplyCart || m.bossProp || m.dungeonBoss || m.dungeonAdd || m.chiefAdd || m.ally) return false;
    if (s.skip[m.id] > w.t) return false;
    const gate = api.bossGate();
    if (gate && Math.hypot(m.x - gate[0], m.y - gate[1]) < D().bossAvoid) return false;
    return !api.insideCamp(m.x, m.y);
  }
  // 사냥 대상 후보: 넓은 땅은 무리(잠든 무리는 몹 목록에 아직 없다) 자리, 옛 땅은 몹 하나하나.
  function candidates(p, api, s, w) {
    const groups = api.groups(), gate = api.bossGate(), out = [];
    const avoid = [...(s.avoid || []), ...api.entrances()];
    const okAt = (x, y) => !(gate && Math.hypot(x - gate[0], y - gate[1]) < D().bossAvoid) && !api.insideCamp(x, y) && !avoid.some(a => Math.hypot(x - a.x, y - a.y) < D().avoidR);
    if (groups?.length) {
      for (const g of groups) {
        if (s.skip['g' + g.id] > w.t || !g.members.some(m => !m.dead && m.hp > 0)) continue;
        const m = g.members.find(m => !m.dead && m.hp > 0), x = g.asleep ? g.x : m.x, y = g.asleep ? g.y : m.y;
        if (okAt(x, y)) out.push({ x, y, id: 'g' + g.id, elite: g.members.some(o => o.elite && !o.dead), guard: g.type === 'hqGuard', holdId: g.holdId, tier: g.tier, camp: g.strongholdId || null, side: String(g.id).split('-')[0] });
      }
      return out;
    }
    for (const m of api.monsters()) if (huntable(m, p, api, s, w)) out.push({ x: m.x, y: m.y, id: m.id, elite: !!m.elite });
    return out;
  }
  function waypoints(api, route) {
    const W = api.land()?.wide, tier = D().routes[route]?.tier;
    if (!W?.holds || !tier) return [];
    const order = { '동쪽': 0, '가운데': 1, '남쪽': 2 };
    return W.holds.filter(h => h.tier === tier).sort((a, b) => order[a.way] - order[b.way]).map(h => ({ x: h.at[0], y: h.at[1] }));
  }
  // 성 방어: ① 쳐들어오는 무리 ② 거의 꽉 찬 거점(넘치면 성으로 온다) ③ 성 둘레.
  function defendGoal(p, w, api, s, list) {
    const F = D().defend, castle = api.camp(), at = castle ? { x: castle[0], y: castle[1] } : s.anchor;
    let best = null, bd = Infinity;
    for (const m of api.sieges?.() || []) {   // 막혀서(성벽 너머 따위) 못 잡은 몹은 잠시 넘긴다
      const d = dist(m, p);
      if (d < bd && dist(m, at) < F.siegeR && !(s.skip['s' + m.id] > w.t)) { bd = d; best = m; }
    }
    if (best) return { x: best.x, y: best.y, id: 's' + best.id, siege: true };
    const rp = api.rallyPoint?.(p);   // v2.40e 새 성: 침공군이 아직 안 보이면 공격받는 문 안쪽에 선다
    if (rp) return { x: rp.x, y: rp.y, id: null, rest: true };
    const camp = (api.strongholds?.() || []).filter(c => !c.fallen && c.ratio >= F.campRatio && dist(c, at) < F.campR && !(s.skip['c' + c.id] > w.t)).sort((a, b) => b.ratio - a.ratio)[0];   // 성 가까운 거점이 넘치기 직전이면
    if (camp) {
      const mine = list.filter(m => m.camp === camp.id);
      if (mine.length) { const m = mine.reduce((a, b) => dist(a, p) < dist(b, p) ? a : b); return { x: m.x, y: m.y, id: m.id }; }
      return { x: camp.x, y: camp.y, id: 'c' + camp.id };
    }
    return { center: at, radius: F.castleR };
  }
  const SIDES = ['east', 'west', 'north', 'south'];
  function matSide(p) {   // 재료 모으기: 가진 것 + 창고 것이 가장 적은 방향
    const have = k => (p.inv?.[k] | 0) + (p.vault?.slots || []).reduce((n, e) => n + (e.id === k ? e.n | 0 : 0), 0);
    return SIDES.reduce((a, b) => have(b) < have(a) ? b : a);
  }
  function pickGoal(p, w, api, s) {
    let list = candidates(p, api, s, w);
    const A = D(), AIM = A.aims?.[s.aim] || {};
    if (s.aim === 'mats') { s.side ||= matSide(p); const mine = list.filter(m => m.side === s.side); if (mine.length) list = mine; }
    if (AIM.bossLv) {   // 정예·보스: 넉넉하면 땅 보스 관문으로(가까이 가면 보스전이 열린다)
      const b = api.boss?.();
      if (b && !api.bossOpen?.() && (b.required!=null ? p.lv >= b.required : p.lv >= Math.min(DATA.MAX_LV, b.level + AIM.bossLv)) && !(s.bossCool > w.t) && (p.inv?.red || 0) >= (s.bossTrip ? 20 : 40)) {   // 한 번 나서면 가는 길 싸움으로 피가 줄어도 계속 간다
        s.bossTrip = true;
        return { x: b.gate[0], y: b.gate[1], id: null, boss: true };
      }
      s.bossTrip = false;
    }
    if (AIM.eliteOnly) { const el = list.filter(m => m.elite || m.guard); if (el.length) list = el; }
    if (p.hp < p.maxhp * A.eliteFull && (p.inv?.red || 0) > s.homeRed) { const plain = list.filter(m => !m.elite || m.guard || s.aim === 'hq' && m.holdId); if (plain.length) list = plain; }   // 정예 무리는 피를 거의 다 채웠을 때만
    let center = null, radius = Infinity;
    // 성 방어 호출: 분지 들판에서 다른 목적으로 사냥하다가도 침공대가 오면 먼저 막는다
    s.calling = s.aim !== 'defend' && api.land()?.id === 'basin' && (!s.cave || !!s.defendTrip) && (api.invading?.() || 0) > 0;
    if (s.calling) { const g = defendGoal(p, w, api, s, list); if (!g.center) return g; }
    const L = s.follow ? api.actor?.(s.follow) : null;
    // v2.22o 채널 나눠 쓰기: 같은 세계의 다른 자동 사냥 모험가(내 파티는 빼고)가 붙어 있는 거점·무리는 덜 고른다
    const rivals = L ? [] : (w.players || []).filter(o => o !== p && !o.dead && o.autoHunt?.on && o.autoHunt.phase === 'hunt' && o.autoHunt.follow !== p.id && o.id !== s.follow);
    const taken = c => rivals.some(o => dist(o, c) <= A.holdRadius || (o.autoHunt.goal && dist(o.autoHunt.goal, c) <= A.holdRadius));
    if (L && !L.dead && ((w.viewParty && !L.autoHunt?.on) || L.autoHunt?.on && L.autoHunt.phase === 'hunt') && !L.caveInput) {   // v2.22m 파티원: 파티장 곁에서 싸운다
      if (dist(L, p) > A.followR) return { x: L.x, y: L.y, id: null, follow: true };
      center = { x: L.x, y: L.y }; radius = A.followFight;
      // v2.34n 원거리 파티장은 멀리서 쏜다: 파티장이 노리는 무리 쪽까지 범위를 넓혀 파티원도 같은 무리를 친다
      const lg = rangedCls(L) && L.autoHunt?.goal;
      // v2.34q 실제 쏘는 거리 안의 목표만(먼 목표로 파티원이 흩어지지 않게 — 코덱스 13-8)
      if (lg && lg.id != null && dist(lg, L) > 3 && dist(lg, L) <= A.followR) { center = { x: (L.x + lg.x) / 2, y: (L.y + lg.y) / 2 }; radius = A.followFight + dist(lg, L) / 2; }
    }
    else if (s.aim === 'defend') { const g = defendGoal(p, w, api, s, list); if (!g.center) return g; center = g.center; radius = g.radius; }
    else if (s.route === 'here') { center = s.anchor; radius = A.leash; }
    else if (D().routes[s.route]?.tier) {
      const wps = waypoints(api, s.route);
      if (!wps.length) { center = s.anchor; radius = A.leash; }
      else {
        const holds = s.route === 'hq' && w.fieldHorde?.holds;
        const atHold = (m, c) => holds ? m.holdId && dist(holds.get(m.holdId), c) <= 1 : dist(m, c) <= A.holdRadius;
        for (const free of rivals.length ? [true, false] : [false]) {   // 먼저 다른 모험가가 없는 거점, 없으면 아무 데나
          for (let k = 0; k < wps.length && !center; k++) {
            const c = wps[(s.wp + k) % wps.length];
            if ((!free || !taken(c)) && list.some(m => atHold(m, c))) { s.wp = (s.wp + k) % wps.length; center = c; }
          }
          if (center) break;
        }
        if (!center && !holds) { s.wp = (s.wp + 1) % wps.length; center = wps[s.wp]; }   // 다 비었으면 다음 거점으로 가서 다시 날 때까지
        radius = A.holdRadius;
      }
    }
    let best = null; const scored = [];
    for (const m of list) {
      const nearGuard = m.guard && dist(m,p) <= window.DATA.HQ_GUARD.claimRadius;
      if (center && !nearGuard && (dist(m, center) > radius || s.aim === 'hq' && !L && !m.holdId)) continue;
      if (L?.autoHunt && radius > A.followFight && m.id !== L.autoHunt.goal?.id && dist(m, L) > A.followFight) continue;   // v2.34s 넓힌 범위는 파티장 목표에만(코덱스 14-11)
      let d = dist(m, p) / (m.guard ? A.aims.hq.guardBonus : m.elite && AIM.elite ? AIM.elite : 1);
      for (const o of rivals) if (dist(o, m) <= A.crowdR || (o.autoHunt.goal && (o.autoHunt.goal.id === m.id || dist(o.autoHunt.goal, m) <= A.crowdR))) d += A.crowdCost;   // 이미 가는 중인 무리도   // 희귀템·주문서: 정예 있는 무리를 더 멀리서도 고른다
      scored.push([d, m]);
    }
    // v2.39t 강·해자 건너편 몹: 걸어서 닿는 길이 없으면 그 목표는 잠시 빼고 다음으로 가까운 것을 본다(강가 벽타기 방지). 활·주문은 건너편도 쏠 수 있어 그대로.
    scored.sort((a, b) => a[0] - b[0]);
    const check = api.reach && !rangedCls(p);
    for (let k = 0; k < scored.length && k < 4; k++) {
      const m = scored[k][1];
      if (check && !(s.okId === m.id && s.okUntil > w.t) && dist(m, p) > 2.5) {
        if (!api.reach(p, m.x, m.y)) { s.skip[m.id] = w.t + A.skip; s.stats.blocked = (s.stats.blocked || 0) + 1; continue; }
        s.okId = m.id; s.okUntil = w.t + 2;
      }
      best = m; break;
    }
    if (best) {
      // v2.34n 원거리 파티원(활·주문은 서 있어야 쏜다): 적 발밑까지 걷지 않고 쏠 거리에서 멈춘다
      const R = L && rangedCls(p) ? (p.cls === 'mage' ? (D().mageStand ?? 3.8) : D().rangedStand) : 0   /* v2.43b 소환 법사는 소환수 뒤 3.8칸 */, d = dist(best, p);
      if (R && d > R) return { x: best.x + (p.x - best.x) / d * R, y: best.y + (p.y - best.y) / d * R, id: best.id };
      return { x: best.x, y: best.y, id: best.id };
    }
    if (L && center && dist(L, p) > (rangedCls(p) ? D().rangedFollow : 3)) return { x: L.x, y: L.y, id: null, follow: true };   // 파티장 곁이 비었으면 붙어 다닌다(원거리는 조금 떨어져도 그대로)
    if (L && center && rangedCls(p)) return { x: p.x, y: p.y, id: null, rest: true };   // v2.34q 원거리 파티원은 6칸 안이면 제자리 대기(코덱스 13-9)
    return center ? { x: center.x, y: center.y, id: null, rest: true } : null;
  }
  const RANGED = new Set(['archer', 'crossbow', 'thrower', 'wizard', 'mage']);
  function rangedCls(p) { return RANGED.has(p.cls); }
  function foesNear(p, api, r) {
    let n = 0;
    for (const m of api.monsters()) if (!m.dead && m.hp > 0 && !m.asleep && !m.canyonPillar && !m.supplyCart && !m.bossProp && !m.ally && dist(m, p) <= r) n++;
    return n;
  }
  // 줍기: 싸움이 끝나면(몹이 안 붙어 있을 때만) 근처 떨어진 것부터. 사냥보다 앞서진 않지만 꼭 줍는다.
  function nearLoot(p, api, s) {
    let best = null, bd = D().lootR;
    for (const it of api.drops() || []) {
      if (it.warned || s.badLoot?.has(it)) continue;
      const d = dist(it, p);
      if (d < bd) { bd = d; best = it; }
    }
    return best;
  }
  function needHome(p, api, s) {
    if ((api.drops() || []).some(it => it.warned && dist(it, p) < D().lootR)) return true;   // 무거워 못 줍는 게 생기면 창고로
    if ((p.inv?.red || 0) <= 0 && p.hp < p.maxhp * D().lowHp) return true;   // 물약 없이 다쳤으면(기사는 반피 아래서 버티기만 한다)
    return (p.inv?.red || 0) <= s.homeRed || api.carry(p) > D().full;   // 느려질 만큼 무거우면
  }

  // 안전 장치: 너무 자주 쓰러지면 한 단계 쉽게. 돌기 동선 → 땅 전체, 던전 층 줄이기, 야영지 찾은 더 쉬운 땅으로, 그래도 안 되면 물약 일찍 귀환.
  function stepDown(p, w, api, s) {
    const tone = s.aim === 'hq' ? 'dim' : 'bad';
    const R = window.DATA.WORLD_REGIONS, cur = R[s.land], say = t => { s.stats.fallback = t; (s.stats.fallbacks ||= []).push(t); api.say('🤖 너무 자주 쓰러져서 ' + t, tone); };
    if (D().routes[s.route]?.tier) { if (s.aim === 'hq') s.aim = 'xp'; s.route = 'sweep'; return say('땅 전체 훑기로'); }
    if (s.cave && s.cave.floors > 1) { s.cave.floors--; s.floors = s.cave.floors; s.route = 'cave' + Math.min(3, s.cave.floors);   /* v2.26h 안티 검토 5: 심층(10층)에서 cave9 같은 없는 동선이 되면 저장 왕복에서 자동 사냥이 사라졌다 */ return say('던전 ' + s.cave.floors + '층까지만'); }
    const easier = Object.values(R).filter(r => r.camp && r.levels && r.levels.entry < (cur?.levels?.entry ?? 0) && (r.id === 'basin' || p.regions?.[r.id]?.campFound))
      .sort((a, b) => b.levels.entry - a.levels.entry)[0];
    if (easier && !s.cave && !window.SIM_WORKER && !p.sim) { s.land = easier.id; s.route = 'sweep'; return say(easier.name + '(으)로 옮김'); }
    const red = [...D().homeRed].sort((a, b) => a - b).find(n => n > s.homeRed);
    if (red) { s.homeRed = red; return say('물약 ' + red + '병 남으면 귀환'); }
  }
  function tick(p, w, api) {
    const s = p.autoHunt, A = D();
    if (!s?.on) return;
    if (w.t < s.next) return;
    s.next = w.t + A.think;
    // 다른 땅으로 넘어갔으면(길목·쓰러져 큰 마을) 그 땅에서 다시 고른다: 야영지가 있으면 계속, 없으면 멈춤.
    const land = api.land();
    if (p.dead) {
      if (!s.deadAt) s.deadAt = w.t;
      if (w.t - s.deadAt >= A.deadWait) {
        s.deadAt = 0; s.stats.deaths++;
        if (s.inBoss) { s.inBoss = false; s.bossTrip = false; s.bossCool = w.t + ((D().aims[s.aim] || {}).bossLoseCool || 600); s.stats.bossLost = (s.stats.bossLost || 0) + 1; }
        s.deathLog = [...(s.deathLog || []), w.t].filter(t => w.t - t <= A.safety.window);
        if (s.deathLog.length >= A.safety.deaths) { s.deathLog = []; stepDown(p, w, api, s); }
        api.respawn(p); s.phase = 'town'; s.townAt = 0; s.goal = null;
      }
      return;
    }
    if (land?.id !== s.land && !(s.defendTrip && land?.id === 'basin')) {   // v2.48d 본성 방어 귀환 중엔 분지가 맞는 땅
      if (s.phase === 'town' && api.inTown(p)) { /* 큰 마을에서 채비만 하고 돌아갈 길은 없으니 멈춘다 */ }
      else return void stop(p, w, api, '다른 땅으로 넘어감');
    }
    if (api.oldCave()) {   // 길을 가다 옛 동굴 입구를 밟아 들어갔으면 바로 나와서 그 둘레는 피한다
      api.leaveOldCave(); (s.avoid ||= []).push({ x: p.x, y: p.y });
      if (s.goal?.id != null) s.skip[s.goal.id] = w.t + 600;
      s.goal = null; p.moveTo = null; return;
    }
    if (land?.id==='basin' && !s.inBoss && s.phase==='hunt' && s.goal?.boss && s.aim==='boss' && !api.busy(p)) api.enterBasin(p);
    if (api.bossFight?.(p)) { s.inBoss = true; return; }
    if (s.inBoss) { s.inBoss = false; s.bossTrip = false; const A2 = D().aims[s.aim] || {}; s.bossCool = w.t + (A2.bossCool || 90); s.stats.bosses = (s.stats.bosses || 0) + 1; s.goal = null; }
    if (api.busy(p)) return;   // 보스전·습격 따위는 자동 전투만 이어 간다
    if (s.cave && !s.cave.entry && !api.cave(p)) s.cave.entry = { x: p.x, y: p.y };   // 동굴에서 나오면 선 자리가 입구
    // v2.26e 보스 지원: 파티장·혼자인 모험가가 들판에서 사냥 중이면 같은 땅의 지원 요청을 받아 간다
    if (!s.follow && !s.cave && !p.caveId && s.phase === 'hunt' && !s.calling && !s.helping) pickHelp(p, w, api, s);
    if (s.helping && !p.caveId) {
      const R = api.actor(s.helping.id), open = (api.helpCalls?.() || []).some(c => c.leaderId === s.helping.id);
      if (!R?.autoHunt?.on || !R.autoHunt.cave || (!open && !R.caveId) || w.t > s.helping.until) {
        delete s.helping; if (s.phase === 'toCave') { s.phase = 'hunt'; p.moveTo = null; }
      }
    }
    const leader = s.follow && api.actor(s.follow) || s.helping && api.actor(s.helping.id);
    const helpEntry = L => L?.autoHunt?.helping && api.actor(L.autoHunt.helping.id)?.autoHunt?.cave?.entry;
    if ((w.viewParty && leader?.caveId || leader?.autoHunt?.on && (leader.caveId || leader.autoHunt.cave || leader.autoHunt.helping)) &&
        (s.phase === 'hunt' || s.phase === 'toCave')) {
      const entry = api.partyEntry(leader) || leader.autoHunt.cave?.entry || helpEntry(leader);
      if (entry) {
        s.phase = 'toCave';
        const at = !leader.caveId && leader.autoHunt.phase === 'toCave' && dist(p, leader) > A.followR ? leader : entry;
        if (dist(p, at) > 1.5) {
          if (!p.moveTo || w.t - s.goalAt > 2) { api.moveTo(p, at.x, at.y); s.goalAt = w.t; }
        } else {
          p.moveTo = null;
          if (leader.caveId) api.partyJoin(p, leader);
        }
        return;
      }
    }
    if (s.follow && s.phase === 'toCave') {
      // 입구로 가던 중 파티장이 파견을 끝내면 빈 방을 새로 열지 않는다.
      s.phase = 'hunt'; s.cave = null; s.goal = null; p.moveTo = null;
    }
    if (s.cave && s.phase === 'hunt') { s.phase = 'recall'; s.recallSince = w.t; }   // 동굴 밖인데 사냥 중이면(쓰러져 나옴) 채비부터
    if (s.phase === 'defend') return defendTrip(p, w, api, s);
    if (s.phase === 'toCave') return toCave(p, w, api, s);
    if (s.phase === 'hunt') return hunt(p, w, api, s);
    if (s.phase === 'recall') return recall(p, w, api, s);
    if (s.phase === 'town') return town(p, w, api, s);
  }
  const eliteMemo = new WeakMap();   // 모험가 → (정예 → 다친 적 있음·되돌이 횟수). 저장 안 함
  function hunt(p, w, api, s) {
    const A = D();
    if (needHome(p, api, s)) { s.phase = 'recall'; s.recallSince = w.t; s.recallTry = 0; if (s.goal) { p.moveTo = null; s.goal = null; } return; }
    // v2.25e 빠져나오기(자동 전투 잠깐 끔)가 끝나면 무엇보다 먼저 자동 전투를 되켠다. 전엔 아래 '붙었으면 맡긴다'가 먼저 돌아가 버려서
    // 몹이 붙은 채로는 영영 안 켜졌다 → 석궁수가 정예 들소 옆에서 몇 분씩 맞기만 함(기사는 빠져나오기가 드물어 덜 보임).
    if (s.escapeUntil && s.escapeUntil <= w.t) { s.escapeUntil = 0; combat(p, true); }
    const near = foesNear(p, api, A.engage), kills = p.kills || 0, hpR = p.hp / p.maxhp;
    // v2.22j 전투 머리 ① 싸움 중 70% 아래면 물약(기본 자동은 50%라 몰리면 못 따라감)
    if (near && hpR < A.fightPot) api.topUp?.(p);
    // ② 28% 아래로 몰리면 몹 반대쪽으로 잠깐 물러나며 마신다
    if (near && hpR < A.flee && !(s.fleeUntil > w.t) && !(s.fleeCool > w.t) && (p.inv?.red || 0) > 0) {
      let fx = 0, fy = 0;
      for (const m of api.monsters()) if (!m.dead && m.hp > 0 && !m.ally && dist(m, p) < A.engage) { const d = Math.max(.5, dist(m, p)); fx += (p.x - m.x) / d; fy += (p.y - m.y) / d; }
      const camp = api.camp(), L = Math.hypot(fx, fy) || 1;
      let tx = p.x + fx / L * 6, ty = p.y + fy / L * 6;
      if (camp) { const cx = camp[0] - p.x, cy = camp[1] - p.y, cl = Math.hypot(cx, cy) || 1; tx += cx / cl * 3; ty += cy / cl * 3; }   // 야영지 쪽으로 살짝 틀어서
      s.fleeUntil = w.t + A.fleeFor; s.fleeCool = w.t + A.fleeFor * 3; s.stats.flees = (s.stats.flees || 0) + 1;
      s.goal = { x: tx, y: ty, id: null, flee: true }; s.goalAt = w.t; api.moveTo(p, tx, ty);
    }
    if (s.fleeUntil > w.t) { api.topUp?.(p); return; }
    // ③ 싸움 사이엔 85%까지 채우고 나서 다음 무리로(다시 살아나면 반피라 그대로 나가면 죽는다)
    if (s.topHp != null && p.hp <= s.topHp && w.t - s.topAt > 3) s.topFail = w.t + 20;   // 3초 마셔도 안 오르면(못 마시는 자리) 잠시 그냥 간다
    if (!near && hpR < A.topUp && (p.inv?.red || 0) > s.homeRed && !(s.topFail > w.t)) {
      if (s.topHp == null || p.hp > s.topHp) { s.topHp = p.hp; s.topAt = w.t; }
      api.topUp?.(p);
      if (!s.goal?.loot) { if (s.goal) { s.goal = null; p.moveTo = null; } s.lastPos = { x: p.x, y: p.y, t: w.t }; return; }
    }
    else s.topHp = null;
    // v2.25f 정예 되돌이: 쫓아온 정예를 다 못 잡고 정예가 제자리로 돌아가 피를 다 채우는 게 두 번이면 그 무리는 한동안 포기하고 빠져나온다
    //  (화력 약한 모험가가 몇 분씩 같은 정예와 실랑이하던 것)
    {
      let memo = eliteMemo.get(p); if (!memo) eliteMemo.set(p, memo = new Map());
      for (const m of api.monsters()) {
        if (!m.elite || m.dead || m.boss || dist(m, p) > A.engage + 4) continue;
        const e = memo.get(m) || { hurt: false, resets: 0 }; memo.set(m, e);
        if (m.hp < m.max) e.hurt = true;
        else if (e.hurt) { e.hurt = false; e.resets++; }
        if (e.resets >= 2) {
          memo.delete(m); const g = api.groups?.()?.find(g => g.members.includes(m)); if (g) s.skip['g' + g.id] = w.t + A.skip * 2; s.stats.eliteGiveUp = (s.stats.eliteGiveUp || 0) + 1;
          const L = dist(m, p) || 1, tx = p.x + (p.x - m.x) / L * 10, ty = p.y + (p.y - m.y) / L * 10;
          combat(p, false); s.escapeUntil = w.t + 3; s.fightAt = w.t;
          s.goal = { x: tx, y: ty, id: null, rest: true }; s.goalAt = w.t; api.moveTo(p, tx, ty);
          return;
        }
      }
      if (memo.size > 40) memo.clear();
    }
    // v2.39u 코덱스 검토 1·2: 싸움이 '진행 중'인지는 내 체력이 아니라 처치 수와 둘레 적 체력 합이 줄었는지로 본다(맞기만 해도 체력이 변해 정체 12초가 영영 안 걸렸다).
    //  빠져나오는 중(escapeUntil)이면 아래 '붙었으면 맡긴다'보다 먼저 돌아 나간다(전엔 다음 판단에서 이동이 바로 취소됐다).
    let foeHp = 0;
    if (near) for (const m of api.monsters()) if (!m.dead && m.hp > 0 && !m.ally && dist(m, p) <= A.engage) foeHp += m.hp;
    if (kills !== s.fightKills || foeHp < (s.fightFoeHp ?? Infinity) - .5 || !near) { s.fightKills = kills; s.fightAt = w.t; }
    s.fightFoeHp = foeHp;
    if (s.escapeUntil > w.t) return;
    if (near && w.t - (s.fightAt || 0) < A.stall) {   // 붙었으면 자동 전투에 맡긴다(아무 일 없이 오래 멈춰 있으면 다른 곳으로)
      // v2.48e 두 단추가 켜져 있어도 그 자리에서 두 단추가 안 도는 곳(본성 분지)이면 평타로 가장 가까운 적을 직접 잡는다(전엔 아무도 안 때렸다)
      if (p.twoOptions?.enabled && api.twoActive && !api.twoActive(p) && (!p.target || p.target.dead)) { let b = null, bd = A.engage; for (const m of api.monsters()) { if (m.dead || m.hp <= 0 || m.ally || m.asleep) continue; const d = dist(m, p); if (d < bd) { bd = d; b = m; } } if (b) p.target = b; }
      if (s.goal) { p.moveTo = null; s.goal = null; }
      s.lastPos = { x: p.x, y: p.y, t: w.t };
      return;
    }
    // v2.22j 서로 못 닿는 몹(울타리·벽 너머)에 자동 전투가 붙잡혀 멈춰 서면: 자동 전투를 잠깐 끄고 몹 반대쪽으로 걸어 나온다
    if (s.escapeUntil > w.t) return;
    if (s.escapeUntil) { s.escapeUntil = 0; combat(p, true); }
    if (near && w.t - (s.fightAt || 0) >= A.stall) {
      let fx = 0, fy = 0;
      for (const m of api.monsters()) if (!m.dead && m.hp > 0 && !m.ally && dist(m, p) < A.engage) { fx += p.x - m.x; fy += p.y - m.y; }
      const L = Math.hypot(fx, fy) || 1, k = s.escK = ((s.escK || 0) + 1) % 3, ang = Math.atan2(fy / L, fx / L) + (k - 1) * .9;
      combat(p, false); s.escapeUntil = w.t + 3; s.fightAt = w.t; s.stats.escapes = (s.stats.escapes || 0) + 1;
      const tx = p.x + Math.cos(ang) * 9, ty = p.y + Math.sin(ang) * 9;
      s.goal = { x: tx, y: ty, id: null, rest: true }; s.goalAt = w.t + 3; api.moveTo(p, tx, ty);
      return;
    }
    if (near && s.goal?.id != null && dist(s.goal, p) < A.engage) { s.skip[s.goal.id] = w.t + A.skip; s.goal = null; }
    if (near && s.aim === 'defend') for (const m of api.sieges?.() || []) if (dist(m, p) < A.engage) s.skip['s' + m.id] = w.t + A.skip;   // 붙어 있는데 오래 안 죽으면 그 둘레 침공 몹은 넘김
    if (!near) {
      const it = s.bossTrip ? null : nearLoot(p, api, s);   // 보스 가는 길엔 줍지 않는다(짐이 차면 돌아가 버림)
      if (it) {
        if (s.loot !== it) { s.loot = it; s.lootAt = w.t; }
        if (w.t - s.lootAt > A.lootGiveUp) { (s.badLoot ||= new Set()).add(it); s.loot = null; return; }   // 못 닿는 자리
        s.goal = { x: it.x, y: it.y, id: null, loot: true }; s.goalAt = w.t; s.lastPos = { x: p.x, y: p.y, t: w.t };
        api.moveTo(p, it.x, it.y);
        return;
      }
      if (s.goal?.loot) { s.goal = null; p.moveTo = null; }
    }
    // 막힘: 몇 초째 제자리면 그 목표를 잠시 빼고 다시 고른다.
    if (s.goal && w.t - s.lastPos.t > A.stuck) {
      // 제자리이거나, 같은 목표인데 몇 초째 안 가까워지면(길이 막혀 맴돎) 그 목표는 잠시 뺀다
      const gd = dist(s.goal, p), same = s.lastPos.gx != null && Math.hypot(s.goal.x - s.lastPos.gx, s.goal.y - s.lastPos.gy) < 2;
      const circling = same && gd > 3 && gd > s.lastPos.gd - 1;
      if (Math.hypot(p.x - s.lastPos.x, p.y - s.lastPos.y) < .5 || circling) { if (s.goal.id != null) s.skip[s.goal.id] = w.t + A.skip; s.goal = null; p.moveTo = null; }
      s.lastPos = { x: p.x, y: p.y, t: w.t, gd, gx: s.goal?.x, gy: s.goal?.y };
    }
    // 길을 못 찾으면 이동이 바로 지워진다: 그 목표는 넘기고, 여러 번 이어지면 야영지 쪽으로 한 번 물러났다 다시.
    if (s.goal && !p.moveTo && w.t - s.goalAt < 1 && dist(s.goal, p) > 2) {
      if (s.goal.id != null) s.skip[s.goal.id] = w.t + A.skip;
      s.goal = null; s.misses = (s.misses || 0) + 1;
      if (s.misses >= 3 && api.unstick?.(p)) { s.misses = 0; s.stats.unstuck = (s.stats.unstuck || 0) + 1; return; }   // 길 찾기가 연달아 실패하면 끼인 자리부터 빠져나온다
      if (s.misses >= 3 && s.misses < 6) {   // 막다른 곳: 먼 길은 못 찾아도 가까운 데는 간다 → 방향을 돌려 가며 8칸씩 걸어 나간다
        const k = s.wanderK = ((s.wanderK || 0) + 3) % 8, ang = k * Math.PI / 4;
        const tx = p.x + Math.cos(ang) * 8, ty = p.y + Math.sin(ang) * 8;
        api.moveTo(p, tx, ty); s.goal = { x: tx, y: ty, id: null, rest: true }; s.goalAt = w.t + 2; s.stats.wander = (s.stats.wander || 0) + 1;
        return;
      }
      if (s.misses >= 6) { const camp = api.camp(); s.misses = 0; if (camp) { api.moveTo(p, camp[0], camp[1]); s.goal = { x: camp[0], y: camp[1], id: null, rest: true }; s.goalAt = w.t + 3; } }
      return;
    }
    if (s.goal && p.moveTo) s.misses = 0;
    if (!s.goal || w.t - s.goalAt > 1.5 || !p.moveTo) {
      const g = pickGoal(p, w, api, s);
      if (!g) return;
      if (g.rest && dist(g, p) < 3) { s.goal = null; if (p.moveTo) p.moveTo = null; return; }   // v2.34s 이전 이동 명령도 거둔다(코덱스 14-12)   // 거점·제자리 둘레가 비었으면 다시 날 때까지 기다린다
      s.goal = g; s.goalAt = w.t;
      api.moveTo(p, g.x, g.y);
    }
  }
  function recall(p, w, api, s) {
    const A = D();
    if (api.inTown(p)) { s.phase = 'town'; s.townAt = 0; combat(p, true); return; }
    if (p.recallT > 0) { combat(p, false); return; }   // 외우는 중: 움직이면 끊기니 자동 전투를 잠시 끈다
    const waited = w.t - s.recallSince;
    if (waited > A.recallGiveUp) {   // 귀환이 계속 막히면 걸어서 야영지로
      const camp = api.camp();
      if (camp && !p.moveTo) api.moveTo(p, camp[0], camp[1]);
      combat(p, true);
      return;
    }
    if (waited < A.recallFight && foesNear(p, api, A.safe)) { combat(p, true); return; }   // 몹이 붙어 있으면 잠깐 정리(못 잡는 몹이면 그냥 외운다)
    combat(p, false); p.moveTo = null;
    if (api.townReturn(p)) s.recallTry++;
  }
  function town(p, w, api, s) {
    const A = D();
    if (!api.inTown(p)) {
      const camp = api.camp();
      if (camp && !p.moveTo) api.moveTo(p, camp[0], camp[1]);
      return;
    }
    if (!s.townAt) { s.townAt = w.t; p.moveTo = null; return; }
    if (w.t - s.townAt < A.townWait) return;
    const AIM = D().aims?.[s.aim] || {}, st = s.stats;
    // v2.22i 창고 골드는 길드 금고라 꺼내 쓰지 않는다: 주머니 골드(keepGold+번 것)로만 물약·주문서를 산다
    const tidy = api.tidyGear?.(p, !!AIM.sell);   // 장비 가방(8칸) 정리: 좋은 건 창고에, 나머지는 판다(가득 차면 새 장비를 버리게 되니)
    if (tidy) { st.kept = (st.kept || 0) + tidy.kept; st.sold = (st.sold || 0) + tidy.sold; }
    if (AIM.scrolls) { const r = api.craftScrolls?.(p); if (r) { st.scrolls = (st.scrolls || 0) + r.n; st.scrollGold = (st.scrollGold || 0) + r.gold; } }
    api.putLoot(p);
    s.stats.gear = (s.stats.gear || 0) + (api.rackAuto?.(p) || 0);   // 길드 장비대에서 더 좋은 장비
    const gift = Math.min((p.guildHq?.spring | 0) * 15, Math.max(0, D().stock - (p.inv.red || 0)));   // 길드 물약 샘
    if (gift > 0) { p.inv.red = (p.inv.red || 0) + gift; s.stats.gift = (s.stats.gift || 0) + gift; }
    const gold = p.gold, red = p.inv.red || 0;
    api.fillBag(p, Math.max(0, D().stock - red));   // 늘 같은 양만 채운다(너무 사서 무거워지지 않게)
    // v2.26e 장시간 방치: 분지 무리 보상 물약이 채움 양보다 계속 쌓여(3시간 400병+) 무거워 멈췄다 → 넘치는 만큼 창고에
    for (const k of ['red', 'orange']) { const extra = (p.inv[k] || 0) - (k === 'red' ? D().stock : 40); if (extra > 0) api.putItem?.(p, k, extra); }
    s.stats.spent += Math.max(0, gold - p.gold); s.stats.bought += Math.max(0, (p.inv.red || 0) - red);
    if (AIM.scrolls) { const r = api.buyScrolls?.(p, D().scrollKeep); if (r) { st.scrolls = (st.scrolls || 0) + r.n; st.scrollGold = (st.scrollGold || 0) + r.gold; } }
    s.stats.stored = (s.stats.stored || 0) + api.putGold(p, A.keepGold);   // 물약 값만 남기고 골드도 창고에
    s.stats.trips++;
    if ((p.inv.red || 0) <= s.homeRed) return void stop(p, w, api, api.goldShort(p) ? '물약을 살 골드가 모자람' : '가방이 무거워 물약을 못 채움');
    if (api.carry(p) > A.full) return void stop(p, w, api, '창고가 가득 차 짐을 못 맡김');
    if (api.land()?.id !== s.land) {   // 쓰러져 큰 마을에서 깼으면 채비 뒤 역마차로 사냥하던 땅 야영지로
      if (!api.coach?.(s.land)) return void stop(p, w, api, '사냥하던 땅으로 돌아갈 역마차가 없음');
      s.stats.coach = (s.stats.coach || 0) + 1;
    }
    if (s.defendTrip?.done) s.defendTrip = null;   // v2.48d 본성 방어를 마치고 야영지로 돌아왔다
    if (s.aim === 'mats') s.side = matSide(p);   // 마을 들를 때마다 다시 고른다
    // v2.48d 36부 5-3: 마왕성 자동 공성 중 보복 대기면 본성으로 귀환해 막고 온다(야영지 [역침공 자동 귀환 방어] 기본 켬)
    if (s.cave?.siegePick && p.autoHunt?.autoDefend !== false && api.retalAuto?.(p) !== false && api.retalArmed?.(p) && api.coach?.('basin')) {
      s.defendTrip = { back: s.land, at: w.t }; s.phase = 'defend'; s.goal = null; s.townAt = 0; s.skip = {}; s.stats.defends = (s.stats.defends || 0) + 1;
      api.say?.('🟣 마왕군 보복 — 본성으로 귀환해 막는다', 'gold'); combat(p, true); return;
    }
    s.phase = s.cave ? 'toCave' : 'hunt'; s.goal = null; s.townAt = 0; s.skip = {};
    combat(p, true);
  }
  // v2.48d 본성 방어 귀환: 보복이 끝나면(대기 풀림·판 끝) 야영지로 돌아가 다음 공성 판
  function defendTrip(p, w, api, s) {
    if (!api.retalBusy?.(p) || w.t - (s.defendTrip?.at || 0) > 600) {   // 끝나면 성 안으로 들어가 채비 → 채비 끝에 역마차로 야영지(town 의 '사냥하던 땅으로')
      s.defendTrip = { ...s.defendTrip, done: true }; s.goal = null; p.moveTo = null;
      s.phase = 'recall'; s.recallSince = w.t; s.recallTry = 0; return;
    }
    return hunt(p, w, api, s);
  }
  function pickHelp(p, w, api, s) {
    const H = window.DATA.HELP_RAID;
    if (!H || !api.helpCalls || (s.helpCheck || 0) > w.t) return;
    s.helpCheck = w.t + 5;
    if ((p.inv?.red || 0) < (s.homeRed || 0) + H.minRed) return;
    for (const c of api.helpCalls()) {
      if (c.raid || c.leaderId === p.id || c.helpers.size >= H.parties || w.t >= c.until) continue;   // v2.30a 레이드 소집은 아무나 못 낀다
      const R = api.actor(c.leaderId);
      if (!R?.autoHunt?.on || !R.autoHunt.cave || R.autoHunt.follow === p.id) continue;
      c.helpers.add(p.id); s.helping = { id: c.leaderId, until: c.until + H.join };
      s.stats.helps = (s.stats.helps || 0) + 1; s.goal = null; p.moveTo = null;
      api.say?.('🆘 ' + (c.name || '다른 파티') + ' 보스 지원 출발', 'good');
      return;
    }
  }
  // v2.27c 광역 던전 입구 앞(들판 대기점). v2.29a 늪·설림은 옛 입구, 사막·협곡·빙원·밀림은 dungeonSite
  // v2.30a D4a 레이드: 이 모험가가 따르는 레이드 대장(지원 대장 본인 · 그 파티원)
  function raidHead(a, api) {
    const s = a.autoHunt; if (!s?.on) return null;
    if (s.helping?.raid) return s.helping.id;
    const L = s.follow && api.actor(s.follow);
    return L?.autoHunt?.helping?.raid ? L.autoHunt.helping.id : s.follow || null;
  }
  // 본부 레이드 소집: 대장(lead 없음)은 입구에서 모으고 들어간다. 나머지 파티장은 대장 지원으로 붙는다.
  function raidSetup(p, w, api, r) {
    const s = p.autoHunt; if (!s?.on || !r) return false;
    s.raid = { id: r.id, size: Math.max(1, r.size | 0), lead: r.lead || null, hq: r.hq || null };
    if (r.lead || r.hq) { s.cave = null; if (s.phase === 'toCave') s.phase = 'hunt'; s.route = routes(api, p).some(x => x.id === 'sweep') ? 'sweep' : 'here'; }
    if (r.lead) s.helping = { id: r.lead, until: Infinity, raid: true };
    return true;
  }
  function raidLink(p, leadId) {   // 대장이 같은 작업자에 늦게 들어오면 그때 잇는다
    const s = p.autoHunt; if (!s?.on || !s.raid || !leadId || s.helping?.id === leadId) return false;
    s.raid.lead = leadId; s.helping = { id: leadId, until: Infinity, raid: true }; return true;
  }
  function siteApproach(key, land) {
    const legacy = window.CaveRooms.config[key]?.legacySite;
    const e = legacy && land[legacy] ? land[legacy] : land.wideCamp?.dungeon === key ? land.wideCamp : land.dungeonSite?.dungeon === key ? land.dungeonSite : land.raidSite?.dungeon === key ? land.raidSite : null;   // v2.30b 레이드 입구
    return e?.approach ? { x: e.approach[0], y: e.approach[1] } : null;
  }
  function wideCave(key, land) {
    return { dungeon: key, entry: siteApproach(key, land), floors: window.CaveRooms.config[key].maxDepth || 1, wide: true };
  }
  function siteCave(key, land) {   // v2.29a 바깥 땅 심층·돌파 던전
    const cfg = window.CaveRooms.config[key], wing = /^demon_(wing_|inner$|throne$)/.test(key);
    return { dungeon: key, entry: siteApproach(wing ? 'demon_outer' : key, land), floors: cfg.maxDepth || 3, deep: cfg.kind === 'deep' || undefined, outer: true, siegePick: land?.id === 'siege_camp' || undefined };
  }
  // v2.44e 31부 5-3: 외성 철문이 닫혀 있으면 외성 → 정석 순서(동·북·서·남)로 안 깬 날개 → 다 깼으면 집중 날개 지름길 반복
  const WING_ORDER = ['east', 'north', 'west', 'south'];
  function siegePick(p) {
    const CFG = window.CaveRooms.config, ds = window.GAME?.siegeState && p?.regions ? window.GAME.siegeState(p) : p?.demonSiege;
    if (ds?.reign?.on && CFG.demon_throne) return 'demon_throne';   // v2.50c 39부: 통치 중 자동 사냥은 왕좌 지키기만(도전이 올 때까지 입구에서 기다림)
    if (!ds?.outer?.gateBroken || !CFG.demon_wing_east) return 'demon_outer';
    const next = WING_ORDER.find(k => !ds.wings?.[k] && CFG['demon_wing_' + k]);
    if (!next && ds.inner?.cleared && CFG.demon_throne) return 'demon_throne';   // v2.47c 35부 5-3: 내성까지 깼으면 왕좌 반복
    if (!next && CFG.demon_inner) return 'demon_inner';   // v2.46c 33부 결정 ①: 네 날개를 다 깼으면 내성(이번 주 지름길 반복)
    return 'demon_wing_' + (next || (CFG['demon_wing_' + ds.focusWing] ? ds.focusWing : 'east'));
  }
  function toCave(p, w, api, s) {   // 채비를 마치고 동굴 입구로 걸어가 다시 들어간다
    const at = s.cave.entry;
    if (!at) return void stop(p, w, api, '던전 입구를 모름');
    if (dist(at, p) > 1.5) { if (!p.moveTo || w.t - (s.goalAt || 0) > 2) { api.moveTo(p, at.x, at.y); s.goalAt = w.t; } return; }
    p.moveTo = null;
    // v2.26e 지원 요청을 냈고 지원 파티가 오는 중이면 입구에서 잠깐(최대 wait초) 기다렸다 같이 들어간다
    const H = window.DATA.HELP_RAID, call = H && (api.helpCalls?.() || []).find(c => c.leaderId === p.id);
    // v2.30a D4a 레이드 대장: 소집된 파티가 입구에 다 모일 때까지(최대 gatherSec) 기다렸다 같이 들어간다
    if (s.raid && !s.raid.lead) {
      const R = window.DATA.raidRules(s.cave?.dungeon);   // v2.35b 레이드마다 인원 규칙
      s.raid.gatherUntil ||= w.t + R.gatherSec;
      const here = 1 + (w.players || []).filter(a => a !== p && !a.dead && !a.caveId && raidHead(a, api) === p.id && dist(a, at) <= H.near * 2).length;
      s.raid.here = here;
      if (here < s.raid.size && w.t < s.raid.gatherUntil) return;
      if (here < R.minPlayers) {   // v2.32b 코덱스 검토 2: 집결 시간이 지나도 최소 인원이 안 되면 들어가지 않고 해산
        s.raidDone = 'retreat'; s.cave = null; s.phase = 'hunt'; w.helpCalls?.delete(p.id);
        api.say?.('🤖 레이드 인원 ' + here + '/' + R.minPlayers + ' · 모이지 않아 해산', 'dim');
        return;
      }
    } else if (call && !call.raid) {   // 아직 아무도 안 받았어도 잠깐은 기다린다(받을 틈)
      call.waitUntil ||= w.t + H.wait;
      const late = !call.helpers.size || [...call.helpers].map(id => api.actor(id)).some(a => a?.autoHunt?.helping?.id === p.id && !a.caveId && dist(a, at) > H.near);
      if (late && w.t < call.waitUntil) return;
    }
    // v2.26d 심층: 깬 문지기 다음 층부터(승강기). 승강기 해금은 모험가마다 기록된다
    if (s.cave.siegePick) s.cave.dungeon = siegePick(p);   // v2.44e 판마다 다음 날개를 다시 고른다
    const deep = s.cave.deep ? { floors: s.cave.floors, startDepth: Math.min(s.cave.floors, (p.deepReach?.[s.cave.dungeon] || 0) + 1) } : s.cave.outer ? { floors: s.cave.floors } : null;
    const defend = s.cave.dungeon === 'demon_throne' && p.demonSiege?.reign?.on;   // v2.50c
    if (defend && !window.GAME?.reignChallenge?.(p)?.due) return;
    if (api.caveEnter(p, s.cave.dungeon, defend ? { ...(deep || {}), throneDefend: true } : deep)) { s.phase = 'hunt'; s.seen = {}; s.path = null; if (s.raid) s.raid.entered = w.t; }
    else stop(p, w, api, '던전에 들어갈 수 없음');
  }

  // ---- 던전(동굴) 자동: 방을 차례로 돌며 정리 → 출구 → 다음 층(정한 층까지) → 물약이 모자라거나 끝 층이면 나와서 채비 → 다시 들어감.
  function bfs(api, from, goals) {   // 칸 격자 너비 우선 탐색: 가장 가까운 목표까지 길(칸 가운데 점들)
    const cv = api.cave(from), W = cv.width, H = cv.height, open = cv.open;
    const sx = Math.floor(from.x), sy = Math.floor(from.y), key = (x, y) => y * W + x;
    const want = new Map();
    for (const g of goals) { const k = key(Math.floor(g.x), Math.floor(g.y)); if (!want.has(k)) want.set(k, g); }
    const prev = new Int32Array(W * H).fill(-2), q = [key(sx, sy)];
    prev[q[0]] = -1;
    for (let i = 0; i < q.length; i++) {
      const k = q[i], x = k % W, y = (k - x) / W;
      if (want.has(k)) {
        const path = [];
        for (let c = k; c !== -1; c = prev[c]) path.push({ x: c % W + .5, y: Math.floor(c / W) + .5 });
        return { goal: want.get(k), path: path.reverse() };
      }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, nk = key(nx, ny);
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || prev[nk] !== -2 || !open(nx + .5, ny + .5)) continue;
        prev[nk] = k; q.push(nk);
      }
    }
    return null;
  }
  function unwall(p, open) {   // 벽 칸에 끼었으면(문이 닫히며 걸침 따위) 가장 가까운 열린 칸으로 빼낸다
    if (!open || open(p.x, p.y)) return false;
    let best = null, bd = Infinity;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const x = Math.floor(p.x) + dx + .5, y = Math.floor(p.y) + dy + .5, d = Math.hypot(x - p.x, y - p.y);
      if (d < bd && open(x, y)) { bd = d; best = { x, y }; }
    }
    if (!best) return false;
    p.x = best.x; p.y = best.y; p.destination = null; return true;
  }
  // v2.30b 보스 예고(원·도넛·통로) 안에 서 있으면 가장 가까운 안전한 곳으로 피한다(레이드 포자 파동은 보스 곁 안전 원으로).
  function inDanger(a, x, y) {
    for (const s of a.circles || []) { const d = Math.hypot(x - s.x, y - s.y); if (d <= s.r + .3 && !(s.inner && d < s.inner - .3)) return true; }
    for (const l of a.rays || (a.lane ? [a.lane] : [])) {
      const dx = x - l.x, dy = y - l.y, along = dx * l.dx + dy * l.dy;
      if (along >= -.5 && along <= l.length + .5 && Math.abs(dx * l.dy - dy * l.dx) <= l.width + .35) return true;
    }
    return false;
  }
  function dodge(p, w, open) {
    const c = w.horde?.cave;
    // v2.32b 코덱스 검토 6: 연타는 첫 타 뒤에도 남은 타가 있으면 위험. v2.35b 필드 레이드는 수호자 넷의 예고도 본다
    const list = [c?.fight?.action, ...(window.FieldRaid?.actions(c) || [])].filter(a => a && (a.remaining > 0 || a.type === 'flurry' && a.index < (a.part?.beats?.length || 0)));
    const WF = DATA.DEMON_WING_FX, shells = c?.wing ? [...c.wing.shells.map(s => ({ x: s.x, y: s.y, r: WF.shell.r })), ...c.wing.bolts.map(b => ({ x: b.x, y: b.y, r: WF.bolt.r }))] : c?.outer?.shells || [], sr = (DATA.OUTER_SIEGE?.shell.r || 2) + .4;   // v2.42e 외성 포대 예고 원 · v2.44e 날개 포대 탄·낙뢰
    const inner = c?.inner ? (x, y) => window.InnerSanctum.danger(c, x, y) : c?.throne ? (x, y) => window.DemonThrone.danger(c, x, y) : null;   // v2.46c 내성 쌍보스 예고·낙뢰·포대 · v2.47c 마왕 예고(심장 파동은 물약으로 맞받음)
    const hz = c?.abyss?.hazards || [];   // v2.49e 37부 작업 5: 심연 저주·축복 예고 원(여진·친위 폭발·탄막)
    const danger = (x, y) => list.some(a => inDanger(a, x, y)) || shells.some(s => Math.hypot(x - s.x, y - s.y) <= (s.r ? s.r + .4 : sr)) || hz.some(z => Math.hypot(x - z.x, y - z.y) <= z.r + .4) || !!inner?.(x, y);
    if ((!list.length && !shells.length && !hz.length && !inner) || !danger(p.x, p.y)) return false;
    for (const r of [.8, 1.6, 2.4, 3.2, 4.5, 6, 8, 10]) for (let i = 0; i < 16; i++) {
      const t = i * Math.PI / 8, x = p.x + Math.cos(t) * r, y = p.y + Math.sin(t) * r;
      if ((!open || open(x, y)) && !danger(x, y)) { p.destination = { x, y }; return true; }
    }
    return false;
  }
  // 핵 담당 파티는 주변 전투보다 성소 이동이 먼저다. 대원도 같은 길찾기 표를 쓴다.
  function seekCore(p,w,c){
    if(!c?.altar?.deadline)return false;
    const core=FieldRaid.coreFor(c,p,w.horde);
    if(!core)return false;
    p.autoHunt.path=null;
    p.destination=dist(p,core)<=DATA.FIELD_RAID.remnant.stopRange?null:
      HordeTrial.visible(w.horde,p,core)?{x:core.x,y:core.y}:CaveGround.nextStep(c,p,core);
    return true;
  }
  function caveFollowerTick(p, leader, w, c) {
    const s = p.autoHunt;
    if (!s?.on || w.t < s.next) return;
    s.next = w.t + D().think;
    combat(p, true);
    if (unwall(p, w.horde?.open)) return;   // v2.26h 안티 검토 11: 대원도 문간 벽 끼임에서 빠져나온다
    if (dodge(p, w, w.horde?.open)) return;   // v2.30b
    if (seekCore(p,w,c))return;
    if (dist(p, leader) <= 1) return;
    if (CaveGround.isWide?.(c.map.shape)) combat(p, dist(p, leader) <= 9);   // v2.27c 넓은 맵: 9칸 넘게 처지면 싸움 멈추고 리더에게 붙는다
    // 미로와 둥지에서는 몹도 쓰는 리더 쪽 길을 세 대원이 같이 본다.
    p.destination = c.map.freeRoam ? CaveGround.nextStep(c, p, leader) : { x: leader.x, y: leader.y };
  }
  function caveTick(p, w, api) {
    const s = p.autoHunt, A = D();
    if (!s?.on || w.t < s.next) return;
    s.next = w.t + A.think;
    const cv = api.cave(p);
    if (!cv) return;
    s.cave ||= { dungeon: cv.dungeon, entry: null, floors: s.floors || A.caveFloors };
    if (p.hp <= 0) return;
    if (cv.phase === 'rest') {   // 층을 다 깼다
      combat(p, false); p.destination = null;
      // v2.26d 심층: 다음 층이 문지기·마지막 보스인데 물약이 넉넉하지 않으면 보따리 챙겨 돌아간다(전멸하면 절반을 잃는다)
      const gateNext = cv.floors > 3 && ((DATA.DEEP_CAVE?.gates || []).includes(cv.floor + 1) || cv.floor + 1 >= cv.floors);
      const thin = gateNext && (p.inv?.red || 0) < s.homeRed + (cv.floor + 1 >= cv.floors ? 12 : 8);
      const home = needHome(p, api, s) || cv.floor >= s.cave.floors || cv.last || thin;
      if (w.t - (s.restAt || (s.restAt = w.t)) < A.townWait || cv.pulling && w.t - s.restAt < 3) return;   // v2.29g 장비가 보따리로 빨려 드는 걸 보고 다음 층으로
      s.restAt = 0; s.seen = {};
      if (home) { if (s.raid && !s.raid.lead) { s.raidDone = cv.last ? 'clear' : 'retreat'; s.cave = null; }   // v2.30a 레이드는 한 번만 돈다
        api.caveLeave(p); s.phase = 'recall'; s.recallSince = w.t; return; }
      api.caveNext(p); combat(p, true); return;
    }
    combat(p, true);
    if (unwall(p, cv.open)) { s.path = null; return; }
    if (dodge(p, w, cv.open)) { s.path = null; return; }   // v2.30b 보스 예고 피하기
    if (cv.altar && seekCore(p,w,w.horde.cave))return;
    if (cv.siege) {   // v2.42e 외성 공성: 목책·철문 → 포대 → 사슬기둥 → 수문장 → 출구. 몹은 걸으며 친다(무리가 끝없이 나와 다 잡고 갈 수 없다)
      const g = cv.siege(p);
      if (g) {
        if (dist(g, p) <= (g.boss ? 1.4 : 1.15)) { p.destination = null; s.path = null; return; }
        if (!s.path || !s.path.length || w.t - (s.pathAt || 0) > 1) { const r = bfs(api, p, [g]); s.path = r ? r.path.slice(1) : null; s.pathAt = w.t; }
        while (s.path?.length && dist(s.path[0], p) < .35) s.path.shift();
        p.destination = s.path?.length ? { x: s.path[Math.min(1, s.path.length - 1)].x, y: s.path[Math.min(1, s.path.length - 1)].y } : { x: g.x, y: g.y };
        return;
      }
    }
    const foes = api.caveFoes(p), near = foes.some(m => dist(m, p) <= A.engage), kills = p.kills || 0;
    // 진전 = 처치가 늘거나 가까운 몹 피가 줄었을 때(굴은 둥지에서 계속 나와 몹 수로는 못 잰다)
    const nearHp = foes.reduce((n, m) => n + (dist(m, p) <= A.engage ? m.hp : 0), 0);
    if (kills !== s.fightKills || nearHp < (s.fightHpSum ?? Infinity) - 1 || !near) { s.fightKills = kills; s.fightAt = w.t; }
    s.fightHpSum = nearHp;
    const stalled = near && w.t - (s.fightAt || 0) > A.caveStall;
    // 원거리 대원이 먼저 싸울 때 기사도 칼이 닿는 곳까지 다가간다.
    if (near && !stalled && w.activeInstance?.memberIds.size > 1 && p.cls === 'knight') {
      const target = foes.reduce((a,b)=>dist(a,p)<dist(b,p)?a:b);
      if (dist(target,p)>1.5) {
        const path = cv.free ? bfs(api,p,[target]) : null;
        p.destination = path?.path[1] || {x:target.x,y:target.y};
        return;
      }
    }
    if (near && !stalled) { p.destination = null; s.path = null; return; }
    if (stalled) {   // 붙어 있는데 아무도 안 죽으면(모서리 너머·벽 틈) 그 몹 칸까지 길을 찾아 붙는다
      const m = foes.reduce((a, b) => dist(a, p) < dist(b, p) ? a : b);
      // 모서리 너머라면 벽 쪽으로 비비지 말고 열린 이웃 칸을 거친다.
      const close = dist(m, p) < .8, hidden = close && !HordeTrial.visible(w.horde, p, m);
      if (close && !hidden) { p.destination = { x: m.x + (p.x < m.x ? -.5 : .5), y: m.y }; return; }
      const r = bfs(api, p, [{ x: m.x, y: m.y }]);
      const n = r?.path[Math.min(hidden ? 1 : 2, r.path.length - 1)];
      p.destination = n ? { x: n.x, y: n.y } : { x: m.x, y: m.y };
      return;
    }
    if (!cv.free) {   // 줄 모양 동굴: 방이 위로 이어진다. 몹이 없으면 지금 방 위쪽(문)으로 걸어 올라간다(갈림길은 번갈아 왼쪽·오른쪽).
      const sec = cv.section, g = foes.length ? foes.reduce((a, b) => dist(a, p) < dist(b, p) ? a : b) : null;
      if (g) { p.destination = { x: g.x, y: g.y }; return; }
      if (!sec) return;
      if (cv.phase === 'choose' && cv.lanes?.length) {   // 갈림길: 갈 때마다 왼쪽·오른쪽을 번갈아
        if (s.lastChoose !== sec) { s.forks = (s.forks || 0) + 1; s.lastChoose = sec; }
        const x = cv.lanes[s.forks % cv.lanes.length];
        p.destination = Math.abs(p.x - x) > .5 ? { x, y: Math.max(p.y, sec.top + 1.5) } : { x, y: sec.top - 2.2 };
        return;
      }
      // 위쪽 문 자리는 방마다 달라서, 방 위 줄의 열린 칸 아무 데나 닿는 길을 찾는다.
      if (!s.path || !s.path.length || w.t - (s.pathAt || 0) > 1) {
        const row = Math.floor(sec.top) - 1, goals = [];
        for (let x = 0; x < cv.width; x++) if (cv.open(x + .5, row + .5)) goals.push({ x: x + .5, y: row + .5 });
        const r = goals.length ? bfs(api, p, goals) : null;
        s.path = r ? r.path.slice(1) : [{ x: sec.center, y: sec.top - 1.2 }]; s.pathAt = w.t;
      }
      while (s.path?.length > 1 && dist(s.path[0], p) < .35) s.path.shift();
      if (s.path?.length) { const n = s.path[Math.min(1, s.path.length - 1)]; p.destination = { x: n.x, y: n.y }; }
      return;
    }
    if (cv.altar) {   // v2.35b 필드 레이드: 내 방위 수호자 → 남은 방위 지원 → 가운데 태초왕 → 끝나면 야영지
      const g = cv.altar(p);
      if (!g) return;
      if (dist(g, p) <= 1.2) { p.destination = null; return; }
      if (!s.path || !s.path.length || w.t - (s.pathAt || 0) > 1) { const r = bfs(api, p, [g]); s.path = r ? r.path.slice(1) : null; s.pathAt = w.t; }
      while (s.path?.length && dist(s.path[0], p) < .35) s.path.shift();
      p.destination = s.path?.length ? { x: s.path[Math.min(1, s.path.length - 1)].x, y: s.path[Math.min(1, s.path.length - 1)].y } : { x: g.x, y: g.y };
      return;
    }
    if (cv.wide) {   // v2.27c 광역: 가까운 기물·상자 → 게이지 다 차면 (가까운 보물상자 뒤) 열린 문 → 아니면 남은 군락·기물·상자 중 걸어서 가장 가까운 곳
      const close = [...cv.wideDevices, ...cv.wideChests].filter(o => dist(o, p) <= 4);
      let goals = close.length ? close
        : cv.phase === 'clear' ? [...cv.wideChests.filter(o => dist(o, p) <= 16 || s.aim === 'rare'), cv.exit]
        : [...foes.filter(m => dist(m, p) <= 18), ...cv.liveGroups, ...cv.wideDevices, ...cv.wideChests];
      if (!goals.length) goals = foes.length ? foes : [cv.exit];
      goals = goals.filter(Boolean);
      if (!s.path || !s.path.length || w.t - (s.pathAt || 0) > 1) { const r = bfs(api, p, goals); s.path = r ? r.path.slice(1) : null; s.pathAt = w.t; }
      while (s.path?.length && dist(s.path[0], p) < .35) s.path.shift();
      if (s.path?.length) { const n = s.path[Math.min(1, s.path.length - 1)]; p.destination = { x: n.x, y: n.y }; }
      else if (close.length) p.destination = { x: close[0].x, y: close[0].y + .9 };
      return;
    }
    s.seen ||= {};
    for (const pt of cv.points) if (dist(pt, p) < 2) s.seen[pt.x + ',' + pt.y] = true;
    const unseen = cv.points.filter(pt => !s.seen[pt.x + ',' + pt.y]);
    // 굴: 둥지가 몹을 끝없이 낳는다(처치로 안 셈) → 둥지가 남아 있으면 둥지부터 부순다
    let goals = cv.nests?.length ? cv.nests : foes.length ? foes : cv.phase === 'clear' ? [cv.exit] : unseen.length ? unseen : [cv.exit, cv.center];   // 굴: 남은 둥지부터
    goals = goals.filter(Boolean);
    if (!goals.length) return;
    if (!s.path || !s.path.length || w.t - (s.pathAt || 0) > 1) {
      const r = bfs(api, p, goals);
      s.path = r ? r.path.slice(1) : null; s.pathAt = w.t;
      if (r || !foes.length) s.noPath = 0;
      else if (!s.noPath) s.noPath = w.t;
      else if (w.t - s.noPath > A.caveStall + 3) {   // 잠긴 문 반대편에 몹이 남아 서로 못 닿으면(문간에 걸렸던 경우) 그 몹 옆 열린 칸으로 옮긴다
        s.noPath = 0;
        const m = foes.reduce((a, b) => dist(a, p) < dist(b, p) ? a : b);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          const x = Math.floor(m.x) + dx + .5, y = Math.floor(m.y) + dy + .5;
          if (cv.open(x, y)) { p.x = x; p.y = y; p.destination = null; s.path = null; s.moved = (s.moved || 0) + 1; break; }
        }
      }
      if (!r && !foes.length) for (const g of goals) s.seen[g.x + ',' + g.y] = true;   // 닿을 수 없는 자리는 넘긴다
    }
    while (s.path?.length && dist(s.path[0], p) < .35) s.path.shift();
    if (s.path?.length) { const n = s.path[Math.min(1, s.path.length - 1)]; p.destination = { x: n.x, y: n.y }; }
  }

  window.AutoHunt = { routes, canStart, start, stop, tick, pickGoal, caveTick, caveFollowerTick, summary, raidSetup, raidLink, raidHead };
})();
