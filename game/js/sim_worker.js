// 붉은 물약 — 안 보이는 모험가를 진짜로 돌리는 백그라운드 엔진(v2.22, 웹 워커).
//   화면 없이 게임 코드를 그대로 불러(검사용 화면 없는 엔진과 같은 방식) 그 모험가 저장으로 이어서 자동 사냥을 돌린다.
//   주고받기: init{id,blob,task,base} → status(2초마다) · save 요청 → saved{blob} · collect{n} → 골드 덜기 · stop → saved 후 끝.
'use strict';
const noop = () => {};
const ctx2d = new Proxy({}, {
  get: (c, name) => name === 'measureText' ? () => ({ width: 0 }) :
    name === 'createLinearGradient' || name === 'createRadialGradient' || name === 'createPattern' ? () => ({ addColorStop: noop }) :
    name === 'createImageData' || name === 'getImageData' ? (w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)) }) : c[name] ?? noop,
  set: () => true,
});
function element() {
  return {
    style: {}, dataset: {}, children: [], classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    addEventListener: noop, removeEventListener: noop, setAttribute: noop, getAttribute: () => null, appendChild: noop, append: noop, remove: noop,
    querySelector: element, querySelectorAll: () => [], getContext: () => ctx2d, focus: noop, click: noop,
    getBoundingClientRect: () => ({ width: 1024, height: 768, left: 0, top: 0, right: 1024, bottom: 768 }),
    width: 1024, height: 768, hidden: true, textContent: '', innerHTML: '',
  };
}
self.window = self;
const elements = new Map();
self.document = {
  getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); },
  createElement: element, body: element(), documentElement: element(), addEventListener: noop, removeEventListener: noop,
  querySelector: element, querySelectorAll: () => [], getElementsByName: () => [], readyState: 'complete', fonts: { load: () => Promise.resolve() },
};
self.Image = class { set src(v) { this._s = v; } get src() { return this._s; } };
try { self.innerWidth = 1024; self.innerHeight = 768; self.devicePixelRatio = 1; } catch {}
// navigator는 워커에 이미 있다(읽기 전용).
self.requestAnimationFrame = () => 0;
const store = new Map();
Object.defineProperty(self, 'localStorage', { value: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) } });
self.UI = new Proxy({}, { get: (o, k) => o[k] ?? noop });
self.SFX = new Proxy({}, { get: () => noop });
self.SIM_WORKER = true;

// v2.22l 채널: 같은 땅 모험가 여럿을 한 세계에서 돌린다(첫 모험가가 '주인'=localActor, 나머지는 손님 플레이어).
//   메시지는 모두 id(모험가)를 단다. join{id,blob,task} · leave=stop{id} · save{id} · task{id} · collect{id}.
let G = null, hostId = null, timer = null, last = 0, err = '', maskKey = '';
const members = new Map();   // 모험가 id → { actor(세계 속 플레이어 id), task, dropSeq, dropGrade, best }
const SAVE_KEY = 'red-potion-save-v1';
const RANK = { forged: 2, radiant: 3 };
let transaction = 0;
function report(msg, session = members.get(msg.id)?.session) {
  const s = msg.status;
  if (msg.n || s?.deposit || s?.stash) {
    if (msg.type === 'status' || msg.type === 'collected') {
      try { msg.blob = blobOf(msg.id); } catch (e) { err = String(e); }
    }
    // 직렬화가 실패하면 입금도 보내지 않고 몸에 돌려놓는다.
    if (!msg.blob) {
      asMember(msg.id, () => {
        const p = G.S.world.localActor;
        p.gold += msg.n || 0;
        p.vault.gold += s.deposit || 0;
        if (s.stash) p.vault.slots.unshift(...s.stash);
      });
      s.deposit = 0; s.stash = null;
      if (msg.n) msg.n = 0;
    }
  }
  postMessage({ ...msg, session, transaction: ++transaction });
}
// 장비대 사본은 추천 전용. 실제 교환은 본부가 예약한 원본으로 한 번만 한다.
self.requestRack = (actor, rackId, auto) => {
  for (const [id, mem] of members) if (mem.actor === actor.id) {
    if (!mem.request) report({ type:'rackRequest', id, rackId:mem.request=rackId, auto });
    break;
  }
};
function asMember(mid, fn) { const m = members.get(mid); if (!m) return null; return G.withActor ? G.withActor(m.actor, fn) : fn(); }
function status(mid) {
  const mem = members.get(mid);
  if (!G?.S?.world || !mem) return { id: mid, err, halted: !timer };
  return asMember(mid, () => {
    const p = G.S.world.localActor;
    if (!p) return { id: mid, err, halted: !timer };
    // 화면이 없어 draw()가 비우던 알림 목록이 쌓이지 않게 여기서 비우고, 좋은 드랍(벼린·빛나는 장비)은 본부 작은 화면 빛기둥으로 알린다.
    for (const e of p.gearEvents?.splice(0) || []) if (RANK[e.grade] && RANK[e.grade] >= (RANK[mem.best] || 0)) mem.best = e.grade;
    p.brewEvents?.splice(0);
    if (G.S.world?.events?.length > 200) G.S.world.events.splice(0);   // v2.26e 화면이 없어 draw()가 안 비우는 세계 알림이 몇 시간 쌓이지 않게
    if (mem.best) { mem.dropSeq = (mem.dropSeq || 0) + 1; mem.dropGrade = mem.best; mem.best = null; }
    // v2.22i 창고 골드 = 길드 금고: 창고에 들어간 골드는 알림마다 본부 금고로 보낸다
    const deposit = Math.max(0, Math.floor(p.vault?.gold || 0)); if (deposit) p.vault.gold -= deposit;
    const stash = p.vault?.slots?.length ? p.vault.slots.splice(0) : null;   // 장비·주문서·재료도 길드 창고로
    return { id: mid, err, halted: !timer, earned:p.earned?.splice(0), deposit, stash, gear: p.gear || null, dropSeq: mem.dropSeq || 0, dropGrade: mem.dropGrade, live: G.liveState?.(p) || null, calling: !!p.autoHunt?.calling, invading: p.autoHunt?.on && G.S.region === 1 ? countInv() : 0, lv: p.lv, xp: p.xp, hp: Math.round(p.hp), maxhp: p.maxhp, gold: Math.floor(p.gold), red: p.inv?.red || 0, dead: !!p.dead,
      phase: p.autoHunt?.on ? p.autoHunt.phase : 'off', region: G.S.region, kills: p.kills || 0, cave: !!G.viewerHorde()?.cave, channel: members.size,
      help: G.S.world.helpCalls?.get(p.id)?.until > G.S.world.t ? 'ask' : p.autoHunt?.helping ? 'go' : '', lifts: p.deepReach || null, seal: p.res?.dungeonSeal | 0, raid: p.autoHunt?.raid ? { id: p.autoHunt.raid.id, done: p.autoHunt.raidDone || '', here: p.autoHunt.raid.here | 0, inside: !!p.caveId, lead: !p.autoHunt.raid.lead && !p.autoHunt.raid.hq, ...raidInfo(p) } : null, lands: Object.entries(p.regions || {}).filter(([, r]) => r?.campFound).map(([k]) => k), summary: G.autoHuntSummary(p)?.text || '', ah: ahSnap(p) };
  });
}
function countInv() { let n = 0; for (const sg of G.S.world.sieges || []) if (sg.invasion) for (const m of sg.mons || []) if (!m.dead && m.hp > 0) n++; return n; }
function ahSnap(p) {   // v2.22g 본부 결과판: 이번 자동 사냥 누계(텍스트 빼고)
  const r = G.autoHuntSummary(p); if (!r) return null;
  return { min: r.min, kills: r.kills, gold: Math.round(r.gold), scrolls: r.scrolls, bossMats:r.bossMats, good: r.good, deaths: r.deaths, lv: r.lv, fallback: r.fallback, land: r.land, route: r.route, aim: r.aim };
}
function applyTask(mid, move) {
  const mem = members.get(mid), task = mem?.task;
  if (!task) return;
  asMember(mid, () => {
    const p = G.S.world.localActor;
    if (task.land === 'lost') Object.assign(p.regions.lost, { open:true, arrived:true, campFound:true });
    if (move) {   // 주인만 땅을 옮긴다(손님은 이미 같은 땅 채널)
      const R = self.DATA.WORLD_REGIONS[task.land], here = self.DATA.worldRegion(G.S.region)?.id;
      if (task.land && here !== task.land && R?.camp && R.meadow) G.dev.moveRegion(task.land, false, true, R.camp);
      else if (task.land && here !== task.land && task.land === 'basin' && R?.legacy) { G.dev.stashRegion(); G.dev.moveRegion(R.legacy.id, false, false, R.camp); }   // 분지로(역마차와 같은 길)
    }
    if (p.twoOptions) p.twoOptions.enabled = true;
    if (task.abyssTier && p.demonSiege?.throne?.firstEver) p.demonSiege.tier = Math.max(1, Math.min(p.demonSiege.maxTier | 0 || 1, task.abyssTier | 0));   // v2.49h 본부에서 고른 심연 단
    // v2.30a D4a 레이드: 대장(raid.lead 없음)과 대장에 붙는 파티장. 대장이 아직 이 작업자에 없으면 linkRaids가 나중에 잇는다
    const R = task.raid, raid = R ? { id: R.id, size: R.size, lead: R.lead ? members.get(R.lead)?.actor || null : null, hq: R.lead || null } : null;
    G.dispatch({ type: 'autoHunt', op: 'start', route: task.route, homeRed: task.homeRed, aim: task.aim, dungeon: task.dungeon || null, actorId: p.id, follow: task.follow ? members.get(task.follow)?.actor || null : null, raid });
  });
}
function raidInfo(p) {   // v2.30c D4c 본부 레이드 현황: 층 · 보스 체력% · 생존/인원
  const inst = p.caveId && G.S.world.instances?.get(p.caveId); if (!inst) return {};
  const c = inst.horde?.cave, b = c?.bossId != null ? inst.horde.byId?.get(c.bossId) : null, ids = [...inst.memberIds];
  return { field: c && self.FieldRaid?.summary(c, inst.horde, G.S.world.t) || undefined, floor: c ? self.HordeCave.depthOf(c) : 0, boss: self.FieldRaid.hpPercent(b), members: ids.length,
    alive: ids.filter(id => { const a = G.S.players.get(id); return a && a.hp > 0 && !a.dead; }).length };
}
function linkRaids() {   // v2.30a 늦게 들어온 레이드 대장을 지원 파티장에게 잇는다
  for (const [mid, mem] of members) {
    const lead = mem.task?.raid?.lead, la = lead && members.get(lead)?.actor;
    if (!la) continue;
    const p = G.S.players.get(mem.actor);
    if (p) self.AutoHunt?.raidLink(p, la);
  }
}
function blobOf(mid) {
  const mem = members.get(mid); if (!mem) return null;
  if (mid === hostId) return G.saveGame() ? localStorage.getItem(SAVE_KEY) : null;
  return G.guestBlob(mem.actor);
}
function leave(mid) {   // 모험가를 채널에서 뺀다. 주인이 나가면 다른 모험가가 주인 자리를 넘겨받는다.
  const mem = members.get(mid); if (!mem) return null;
  let blob;
  if (mid !== hostId) { blob = G.removeGuest(mem.actor); if(blob)members.delete(mid); return blob; }
  blob = blobOf(mid);
  if(!blob)return null;
  G.leaveActorFromCave(G.S.world.localActor,G.S.world);
  const next = [...members.keys()].find(k => k !== mid);
  members.delete(mid);
  if (!next) return blob;
  const nm = members.get(next), S = G.S, old = S.localId, g = S.players.get(nm.actor);
  g.sim = false; S.localId = nm.actor; S.players.delete(old); hostId = next;
  return blob;
}
function loop() {
  const now = performance.now();
  let left = Math.min(.5, (now - last) / 1000); last = now;
  try { while (left > 1e-4) { const dt = Math.min(1 / 30, left); G.update(dt); left -= dt; } }
  catch (e) { err = String(e && e.message || e); for (const k of members.keys()) report({ type: 'status', id: k, status: status(k) }); clearInterval(timer); timer = null; }
}
function setup(mid, m) {
  asMember(mid, () => {
    G.S.world.localActor.gearOwner = mid;
    if (m.guild) G.applyGuild?.(m.guild);
    if (m.grantXp) G.grantXp?.(m.grantXp);
    if (m.party) G.setGuildParty?.(m.party);
  });
}
self.onmessage = e => {
  const m = e.data, mid = m.id;
  if (m.type === 'init') {
    hostId = mid; members.set(mid, { session: m.session, actor: 'local', task: m.task });
    try {
      self.HDART ||= { on: false, ready: false, scale: .25, img: {}, anc: {}, meta: {} };   // 화면용 큰 그림은 안 불러옴
      self.HDANIM ||= { on: false, ready: false, scale: .25, meta: {} };
      if (m.newCastle) localStorage.setItem('rp_new_castle', '1');   // v2.38 새 성(시험): 화면 쪽과 같은 지도로 돈다
      importScripts(...m.scripts.map(s => m.base + s));
      G = self.GAME;
      localStorage.setItem('redpotion.fieldHorde', '1');
      if (m.blob) { localStorage.setItem(SAVE_KEY, m.blob); if (!G.loadGame()) throw Error('저장 불러오기 실패'); }
      else G.newGame(m.cls, m.gender, { gearOwner:mid, look: m.look, race: 'human', twoPrologue: true, skipPrologue: true });
      members.get(mid).actor = G.S.localId;
      for (let i = 0; i < 5; i++) G.update(1 / 30);
      if (m.rack) G.setRack?.(m.rack);
      setup(mid, m);
      applyTask(mid, true);
    } catch (x) { err = String(x && x.message || x); report({ type: 'status', id: mid, status: status(mid) }); return; }
    last = performance.now();
    timer = setInterval(loop, 50);
    setInterval(() => {   // v2.22h 작은 화면이 실제 모습을 따라가게 1초마다 · 장비대·파티 경험치 알림은 한 번만
      let first = true;
      try { linkRaids(); } catch (x) { err = String(x); }
      const mk = G.S ? String(G.S.region) : '', mask = mk !== maskKey && G.mapMask ? G.mapMask(48) : null;   // v2.22p 채널 지도: 땅이 바뀔 때만 지도 모양을 보냄
      if (mask) maskKey = mk;
      for (const k of members.keys()) { report({ type: 'status', id: k, status: status(k), ...(first ? { rack: G.rackEvents?.() || [], pxp: G.partyXp?.() || {}, mask } : {}) }); first = false; }
    }, 1000);
    report({ type: 'status', id: mid, status: status(mid) });
  } else if (m.type === 'join') {
    // 파티장 저장을 못 읽었으면 뒤에 온 대원도 들판에 혼자 남기지 않는다.
    const targetLeader=members.get(m.task?.follow);
    if(m.task?.follow && !targetLeader){
      report({type:'joinFail',id:mid,grantXp:m.grantXp},m.session);return;
    }
    let g = null;
    try { g = G?.addGuestBlob ? (m.blob ? G.addGuestBlob(m.blob, mid) : G.addGuestBlob(null, mid, { gearOwner:mid, cls: m.cls, gender: m.gender, look: m.look })) : null; } catch (x) { err = String(x); }
    if (!g) { report({ type: 'joinFail', id: mid, grantXp: m.grantXp }, m.session); return; }
    const R = self.DATA.WORLD_REGIONS[m.task?.land];
    const leader=targetLeader && G.S.players.get(targetLeader.actor);
    const resume=(m.task?.follow ? leader?.autoHunt?.cave : !g.autoHunt?.follow) && g.autoHunt?.on && g.autoHunt.phase==='toCave' && g.autoHunt.cave?.entry &&
      g.autoHunt.land===m.task?.land && g.autoHunt.aim===m.task?.aim && !m.task?.raid && (!m.task?.dungeon || g.autoHunt.cave.dungeon===m.task.dungeon);   // v2.30a 코덱스 검토 1-1: 던전을 바꿨으면 새 임무로
    if (!resume && R?.camp) { g.x = R.camp[0] + .5; g.y = R.camp[1] + .5; }   // 채널 땅 야영지(마을)에서 시작
    members.set(mid, { session: m.session, actor: mid, task: m.task });
    setup(mid, m);
    if(resume)g.autoHunt.follow=members.get(m.task.follow)?.actor || null;
    else applyTask(mid, false);
    report({ type: 'status', id: mid, status: status(mid) });
  } else if (m.type === 'rackGrant') {
    const mem = members.get(mid);
    if (!mem || mem.session !== m.session || mem.request !== m.rackId) return;
    delete mem.request;
    if (!m.entry) return;
    const result = asMember(mid, () => G.rackGrant(m.entry, m.auto));
    let blob = null;
    if (result) try { blob = blobOf(mid); } catch (x) { err = String(x); }
    report({ type:'rackResult', id:mid, rackId:m.rackId, blob, applied:!!result, back:result?.back });
  } else if (m.type === 'save') {
    const st = status(mid);   // v2.34f 코덱스 12: 금고를 본부로 비운 뒤에 저장본을 만든다(복구 때 금고가 다시 들어오지 않게)
    let blob = null; try { blob = blobOf(mid); } catch (x) { err = String(x); }
    report({ type: 'saved', id: mid, ticket: m.ticket, blob, status: st, final: false, retry: !!m.retry });   // v2.34h retry: 장착 저장 재요청(대기 줄과 무관)
  } else if (m.type === 'stop') {
    const session = members.get(mid)?.session, st = status(mid);
    let blob = null; try { blob = leave(mid); } catch (x) { err = String(x); }
    report({ type: 'saved', id: mid, ticket: m.ticket, blob, status: st, final: true, rack: G.rackEvents?.(), pxp: G.partyXp?.(), empty: !members.size }, session);
    if (!members.size) { clearInterval(timer); close(); }
  } else if (m.type === 'collect') {
    const n = asMember(mid, () => { const p = G?.S?.world?.localActor; const k = p ? Math.min(Math.floor(p.gold), m.n) : 0; if (p) p.gold -= k; return k; }) || 0;
    report({ type: 'collected', id: mid, ticket: m.ticket, n, status: status(mid) });
  } else if (m.type === 'equip') {   // v2.31b 본부 장비 배분: 작업자 안에서 갈아입힌다(사냥·던전은 그대로). better면 지금 낀 것보다 강할 때만
    const out = { applied: [], returned: [], skipped: [] }; let blob = null, gear = null, eqStatus = null;
    try {
      asMember(mid, () => {
        const p = G.S.world.localActor, KG = self.KnightGear;
        if (!p?.gear) return;
        for (const op of m.ops || []) {
          const it = op.item, slot = KG.slotOf(it.kind), cur = p.gear[slot];
          if (m.better) {
            const two = p.cls !== 'knight' && slot === 'weapon' && !KG.oneHand(it.kind) && p.gear.shield;
            if (KG.score(it) <= (cur ? KG.score(cur) : 0) + (two ? KG.score(p.gear.shield) : 0)) { out.skipped.push(op.uid); continue; }
          }
          const r = KG.equipDirect(p, it);
          if (r.ok) { out.applied.push(op.uid); out.returned.push(...r.returned); } else out.skipped.push(op.uid);
        }
        gear = JSON.parse(JSON.stringify(p.gear));
      });
      if (out.applied.length) { eqStatus = status(mid); blob = blobOf(mid); }   // v2.34f 금고를 먼저 비우고 저장
    } catch (x) { err = String(x); }
    report({ type: 'equipped', id: mid, reqId: m.reqId, ...out, uids: (m.ops || []).map(o => o.uid), blob, gear, ...(eqStatus ? { status: eqStatus } : {}) });
  } else if (m.type === 'devCrash') { if (m.hang) { for (;;) {} } G.update = () => { throw Error('시험용 멈춤'); };   // 사고 대비 시험용
  } else if (m.type === 'rack') { try { G.setRack?.(m.rack); } catch (x) { err = String(x); }
  } else if (m.type === 'party') { try { asMember(mid, () => G.setGuildParty?.(m.party)); } catch (x) { err = String(x); }
  } else if (m.type === 'guild') { try { for (const k of members.keys()) asMember(k, () => G.applyGuild?.(m.guild)); } catch (x) { err = String(x); }
  } else if (m.type === 'task') {
    const mem=members.get(mid);
    if(!mem)return;
    mem.task=m.task;
    try {
      asMember(mid,()=>{
        const p=G.S.world.localActor;
        G.dispatch({type:'autoHunt',op:'stop'});
        // 같은 작업자에서는 몸을 다시 만들지 않고 이전 방에서만 나온다.
        // v2.26h 안티 검토 4: 쉬기·들판 임무·다른 방 리더로 바뀌면 지금 방에서 먼저 나온다(갇힘·좀비 방 막기)
        if(p.caveId){
          const leader=m.task?.follow && G.S.players.get(members.get(m.task.follow)?.actor);
          const caveAim=!!self.DATA.AUTO_HUNT.aims[m.task?.aim]?.cave;
          if(!m.task || (leader ? p.caveId!==leader.caveId : !caveAim))G.leaveActorFromCave(p,G.S.world);
        }
      });
      applyTask(mid,mid===hostId);
    } catch(x){err=String(x);}
  }
};
