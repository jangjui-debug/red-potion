// game/ 안에서 jsc tools/v235m-siege-ai5.js -- .
const root = arguments[0] || '.', rawRead = readFile;
globalThis.readFile = path => !path.endsWith('/js/game.js') ? rawRead(path) : rawRead(path)
  .replace('  window.GAME = {', `  window.Q = { planInvasion, deployInvasion, castle, facilityHit, siegeSpeed, siegeCycle,
    updateMorale, squadScore, siegeMonster, saveSiege, restoreSieges, updateMon, siegeStep, updateSiege, guildStrike, hurtMon };
  window.GAME = {`);
load(root + '/tools/party-engine.js');
load(root + '/tools/basin-fixture.js');
let n = 0, w;
const ok = (cond, msg) => { n++; check(cond, msg); };
const A = D.SIEGE_UNITS.alerts;
const notice = key => w.siegeAlerts?.banner.text === A[key].text && w.siegeAlerts.banner.color === A[key].color;
function invade(side, count, roll = .99, kind = 'overflow') {
  w = enter(2);
  const c = w.fieldHorde.camps.filter(c => c.side === side).sort((a,b) => b.pop-a.pop)[0];
  const random = w.rng; w.rng = () => roll;
  Q.planInvasion(w, c, kind, count, 0);
  Q.deployInvasion(w, c, null);
  w.rng = random;
  return w.sieges.find(s => s.side === side);
}
function place(m, d) {
  const g = Q.castle().gates[m.siege.side];
  Object.assign(m, { x:g.x + g.dx*d, y:g.y + g.dy*d, siegePath:null });
}
function reload(sg) {
  const rec = JSON.parse(JSON.stringify(Q.saveSiege(sg)));
  G.endSiege('clear', sg, false);
  Q.restoreSieges([rec]);
  return w.sieges.find(s => s.side === sg.side);
}
const hit = (m, dmg = 1e6) => Q.facilityHit(m, dmg);
const step = sg => Q.updateMorale(sg, .05);
const ordinary = sg => sg.mons.filter(m => !m.elite && !m.special && !m.decoy);
for (const [side, kind] of Object.entries({east:'gobChief',south:'silverWolf',west:'ogre',north:'graveGiant'})) {
  const sg = invade(side, 40, 0);
  ok(sg.commander?.kind === kind && !sg.commander.special && !sg.commander.decoy && sg.mons.length + sg.invasion.remaining === 40, side+' 중앙 대장 1기');
  ok(notice('BOSS_APPEAR'), side+' 등장 경보');
}
ok(!invade('west',39).commander, '39기 대장 없음');
let sg = invade('west',48), b = sg.commander, m = sg.mons[0], ban = sg.mons.find(o => o.special === 'banner');
place(b, 5); place(m, 9.5);
m.hp = m.max = 1000;
hit(m, 100);
ok(m.hp === 920 && Q.siegeSpeed(m) === 1.15 && Q.siegeCycle(m) === .8, '4.5칸 포함 오라');
place(m, 9.51); hit(m, 100);
ok(m.hp === 820 && Q.siegeSpeed(m) === 1 && Q.siegeCycle(m) === 1, '4.5칸 밖');
place(m, 4); place(ban, 4); hit(m, 100);
ok(m.hp === 775 && Q.siegeCycle(m) === .72, '깃발 중첩 하한');
const archer = Q.siegeMonster(sg,'orcSpear',m.x,m.y), q = m.squad;
q.lock = G.S.t + 9;
G.syncSegs(G.wallOf()).west_R = .4;
step(sg);
ok(q.forced && q.target === 'west_R' && q.plan === 'WALL_BREAKER' && q.lock === G.S.t + 8, '잠금 덮어쓰기');
ok(archer.squad.plan === 'TURRET_SNIPE' && notice('BOSS_DECREE'), '원거리 엄호·경보');
const max = b.max;
sg = reload(sg); b = sg.commander; m = sg.mons[0];
ok(b.max === max && m.squad.forced && sg.decreeAt === G.S.t + 12, '저장 후 대장·강제 유지');
hit(b);
ok(b.dead && b.hp === 0 && !sg.commander && !m.squad?.forced && notice('BOSS_ROUT'), '48기 포대 마무리·명령 해제');
sg = invade('west',48); b = sg.commander; m = sg.mons[0];
place(b,10.1); place(m,5); step(sg);
ok(!m.squad.forced, '성문 10칸 밖 지휘 없음');
const gate = G.wallOf().gates.west;
gate.mod = 'spike'; gate.allies = [{hp:1},{hp:1}];
place(b,10); step(sg);
ok(m.squad.forced && m.squad.plan === 'WALL_BREAKER', '개조문과 수비 2명');
gate.mod = null; G.S.t += 8; step(sg);
ok(!m.squad.forced, '8초 강제 종료');
G.S.t += 4; step(sg);
ok(m.squad.forced && m.squad.plan === 'GATE_RUSH', '12초 재하달');
sg = invade('west',48); b = sg.commander;
Q.guildStrike({id:'test',x:b.x,y:b.y,cls:'archer',traits:['bold','steady']},b,1e6,true);
ok(b.dead, '48기 초소 마무리');
sg = invade('east',72); b = sg.commander;
hit(b); ok(b.hp === 1 && !b.dead, '72기 포대 마무리 불가');
Q.hurtMon(b, 99, {ref:w.localActor});
ok(b.dead, '영웅 직접 마무리');
sg = invade('south',60,.99,'coalition'); b = sg.commander;
hit(b); ok(b.hp === 1 && !b.dead, '연합 대장 보호');
sg = invade('west',48); b = sg.commander; place(b, 5);
const troops = ordinary(sg);
for (const [i,o] of troops.entries()) place(o,i < 19 ? 6 : 20);
troops[19].hp = troops[19].max * .6;
step(sg);
ok(troops[0].squad.forced && troops[0].squad.plan === 'GATE_RUSH', '일제 돌격');
hit(b);
ok(troops[0].shockUntil === G.S.t + 1.2 && !troops[19].shockUntil, '6칸 경직');
ok(troops.filter(o => o.retreat).length === 13 && !sg.mons.some(o => o.special && o.retreat), '근처·부상 20기 중 13기 퇴각');
ok(!sg.squads.some(q => q.forced) && Q.siegeCycle(troops[15]) === 1, '사기 붕괴 즉시 오라·명령 소멸');
sg = invade('west',48); b = sg.commander;
for (const o of sg.mons.filter(o => o !== b).slice(14)) o.dead = true;
const gold = sg.mons.filter(o => o !== b && !o.dead).reduce((v,o) => v+o.d.gold,0);
hit(b); Q.updateSiege(.05);
ok(sg.fullRout && sg.result === 'win' && !w.sieges.includes(sg), '30% 이하 즉시 승리');
ok(sg.stats.routGold === gold && G.wallOf().chests.at(-1).routXp > 0 && sg.stats.returned === 1, '패주 보상·인구 환원');
sg = invade('west',48,0); b = sg.commander;
for (const o of sg.mons.filter(o=>o!==b).slice(4)) o.dead = true;
hit(b); ok(!sg.fullRout && sg.invasion.remaining>0, '후속파 대기 중 총퇴각 금지');
sg = invade('west',48); w.lastStand = {active:true}; hit(sg.commander);
ok(!sg.mons.some(o => o.retreat || o.shockUntil), '결사항전 중 붕괴 없음');
// 10인 분대의 실제 사상자와 뒤따르는 타 분대. 영웅 사망 시 전선 시계가 멈추므로 매 틱 생존 유지.
function shatter() {
  const s = invade('west',24);
  const foot = ordinary(s), first = foot.slice(0,10);
  for (const o of foot) place(o,3);
  for (const o of first) o.arrived = true;
  for (const o of first.slice(3)) hit(o);
  s.invasion.remaining = 8; step(s);
  ok(!first[0].retreat, '30% 생존 시 유지');
  hit(first[2]); s.invasion.remaining = 0; step(s);
  ok(!first[0].retreat, '후속 부재 시 유지');
  s.invasion.remaining = 8; step(s);
  ok(first[0].retreat?.reason === 'SQUAD_SHATTER' && notice('ENEMY_RETREAT'), '후속 대기 중 20% 궤멸·경보');
  return s;
}
sg = shatter(); m = sg.mons[0];
ok(m.structure == null && Q.siegeSpeed(m) === 1.35 && m.retreat.failed === 'GATE_RUSH:west', '공격 중지·실패 기억');
const point = sg.rallies.west;
for (let i=0;i<90 && m.retreat && Math.hypot(m.x-point.x,m.y-point.y)>2.5;i++) {
  for (const o of sg.mons.filter(o=>o.retreat)) Q.updateMon(o,.05);
  step(sg);
}
ok(m.retreat && Math.hypot(m.x-point.x,m.y-point.y)<=2.5, '4.5초 이내 실제 집결지 도착');
const rear = ordinary(sg).filter(o=>!o.dead && !o.retreat).slice(0,6);
rear.slice(0,5).forEach(o=>place(o,11.5)); step(sg);
ok(m.retreat && !sg.regroupCount, '7기 대기');
G.syncSegs(G.wallOf()).west_R = .1;
place(rear[5],11.5); step(sg);
ok(!m.retreat && sg.regroupCount === 1 && notice('ENEMY_REGROUP'), '8기 재집결·경보');
ok(Q.siegeSpeed(m) === 1.2 && m.chargeUntil === G.S.t + 4 && m.squad.plan === 'WALL_BREAKER', '4초 돌격·약한 벽 재평가 '+m.squad.plan);
const beforeWall = G.wallOf().segs.west_R;
for (let i=0;i<220 && G.wallOf().segs.west_R === beforeWall;i++) Q.siegeStep(m,.05,w);
ok(G.wallOf().segs.west_R < beforeWall, '재집결 뒤 실제 성벽 타격');
const rush = {plan:'GATE_RUSH',target:'west'};
ok(Q.squadScore({...m.squad,failed:[]},rush,sg,w)-Q.squadScore(m.squad,rush,sg,w) === 22, '실패 작전·목표만 22점 감점');
sg = reload(sg); m = sg.mons.find(o=>o.chargeUntil);
ok(sg.regroupCount === 1 && m.squad.failed[0] === 'GATE_RUSH:west', '저장 뒤 횟수·실패 기억');
place(m,3); m.arrived = true;
for (const o of sg.mons) if (o.squad === m.squad && o !== m) hit(o);
step(sg);
ok(m.fleeLeft === 3.5 && !m.retreat, '두 번째 궤멸은 즉시 패주');
for (let i=0;i<70 && !m.dead;i++) Q.updateMon(m,.05);
ok(m.dead, '3.5초 이내 소멸');
sg = reload(shatter()); m = sg.mons[0];
ok(m.retreat && sg.rallies.west.n === 2, '후퇴 중 저장 복원');
for (const o of sg.mons.filter(o=>o.retreat)) place(o,11.5);
for (let i=0;i<100;i++) step(sg);
ok(m.routed && !sg.regroupCount, '5초 합류 실패');
sg = shatter();
for (const o of sg.mons.filter(o=>o.retreat)) place(o,11.5);
Q.hurtMon(sg.mons[0],1e6,{ref:w.localActor}); step(sg);
ok(sg.mons[1].routed, '영웅이 집결지에서 절반 추격 처치');
const expected = {
  BOSS_APPEAR:'적군 대장이 나타나 공성군을 독려합니다',
  BOSS_DECREE:'대장이 군기를 흔들어 총돌격을 명합니다',
  BOSS_ROUT:'대장이 쓰러지자 적군 대열이 무너집니다',
  ENEMY_RETREAT:'밀려난 적군 잔당이 큰길로 물러납니다',
  ENEMY_REGROUP:'흩어진 적군이 후속대와 합쳐 밀려옵니다'
};
for (const [key,text] of Object.entries(expected)) {
  const a = A[key];
  ok(a.text === text, key+' 경보 원문');
  const [r,g,b] = a.color.slice(1).match(/../g).map(x=>parseInt(x,16));
  ok(a.text.length>=15 && a.text.length<=22 && !(r>200 && g<175 && b<120), a.text);
}
print('v235m-siege-ai5 통과 · 단언 '+n+'개');

// 느린 실전 표본은 jsc tools/v235m-siege-ai5.js -- . --battle
// 네 방면의 출격을 예약한 뒤 실제 전투 루프로 진행한다. 적 좌표·피해·사망은 조작하지 않는다.
if (arguments[1] === '--battle') {
  let bosses = 0, falls = 0, retreats = 0, regroups = 0, routes = 0;
  for (const side of ['east','west','south','north']) for (const count of [48,72]) {
    const s = invade(side,count,count === 48 ? .2 : .8), p = w.localActor, g = Q.castle().gates[side];
    const leader = s.commander, seen = new Set();
    if (leader) bosses++;
    Object.assign(p, {x:g.x+g.dx*1.5, y:g.y+g.dy*1.5, chain:false, atk:90});
    if (!p.twoOptions?.enabled) G.dispatch({type:'twoOption',key:'enabled'});
    for (const [i,slot] of G.castleSlots().entries()) if (slot.side === side) G.defsOf()[i]={t:'archer',lv:2};
    for (let i=0;i<6000 && w.sieges.includes(s);i++) {
      p.dead=false; p.hp=p.maxhp;
      if (!p.target || p.target.dead || p.target.routed)
        p.target=s.mons.find(o=>!o.dead && !o.routed && Math.hypot(o.x-p.x,o.y-p.y)<G.playerRange(p));
      if (i%10===0 && s.mons.some(o=>!o.dead && Math.hypot(o.x-p.x,o.y-p.y)<3))
        G.dispatch({type:'twoPress',color:'blue',phase:'tap'});
      G.update(.05);
      for (const o of s.mons) if (o.retreat) seen.add(o);
    }
    if (leader?.hp<=0) falls++;
    if (seen.size) retreats++;
    regroups+=s.regroupCount||0;
    routes+=s.stats.routed||0;
    print(side,count,s.result||'시간 초과',Math.round(w.t)+'초','퇴각 '+seen.size+'기','재집결 '+(s.regroupCount||0)+'회');
  }
  print('거점 침공 8전 · 대장 '+bosses+'회 · 격파 '+falls+'회 · 전술 퇴각 발생 '+retreats+'전 · 재집결 '+regroups+'회 · 패주 '+routes+'기');
}
