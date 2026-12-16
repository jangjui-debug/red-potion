// v1.16 범위 규칙과 직업 설명을 반영한 고정 표본.
// game/에서 jsc tools/v111-party.js -- .
const root=arguments[0] || '.';
function checkHashes() {
  // v1.46 무동행 일반 전투만 구역별 2시드로 고정한다.
  // v1.56 동문 표본은 성 안팎 이동과 사선 변경을 포함한다.
  const expected={'field/nest1':834460352,'steppe/nest3':3596838041,'plateau/nest1':2752855728 /* v2.35g 고원 동쪽 구름계단 산길이 길 하나를 더 깐다(출구를 빼면 옛 값 1428514034) */,'gate/east':2973737328 /* v2.35o 범람 대장은 옛 방식(잡으면 졸개 전원 도주, 새 지휘는 일반 침공만) — 이걸 되돌리면 v2.35m 3447588797. v2.35m 공성 AI 5: 대장 지휘·퇴각·재집결 — 지휘·퇴각을 끄고 옛 도주를 되돌리면 v2.34m 3535259013. v2.34m 우회를 마친 분대에 늦게 붙은 병사도 분대 문으로(코덱스 4) — 그 한 줄을 끄면 v2.34j 3544361976. v2.34j 분대를 편성 방면(home)으로 묶음 — 그 한 줄을 되돌리면 v2.34h 2130911829. v2.34h 우회한 적을 도착한 문 수비대가 상대(frontSide·sideFoes) — 그 두 줄을 되돌리면 v2.34g 1306459080. v2.34g D-2 포대×적 상성·모서리 사거리 — DATA.DEFENSE.matchup.on=false면 v2.34f 520784489. v2.34f 분대를 전선(우회한 문)별로 묶음 — 이 줄을 되돌리면 v2.34e 1573083787. v2.34e 원거리 분대가 길드 수비 2명+ 문 앞에 독안개(SCORCH_CHOKE). 독안개를 끄면(choke.guards 99) v2.34b 569074837, 작전을 끄면 v2.34a 1972561812, 성벽 구간까지 끄면 v2.16 1902622950 */};
  const baseline=measureZone('^(field/nest1|steppe/nest3|plateau/nest1|gate/east)$',2,15,0,undefined,true);
  if (baseline.length!==4) throw Error('불변 표본 수');
  const failures=[];
  for (const line of baseline) {
    let hash=2166136261;
    for (const c of line) hash=Math.imul(hash^c.charCodeAt(0),16777619);
    const id = JSON.parse(line).id, actual = hash >>> 0;
    print(id + " " + actual);
    if (actual !== expected[id]) failures.push(id);
  }
  if (failures.length) throw Error('전투 해시 '+failures.join(', '));
}
if (arguments[1] === '--hash') {
  checkHashes();
  print('v1.11 전투 해시 통과');
  quit();
}
load(root+'/tools/party-engine.js');

for (const region of ['steppe','plateau']) {
  const p=fresh(2,'knight',16), first=hire('knight'), next=hire('archer');
  p.bossWin1=true;
  Object.assign(p.regions[region],{open:true,arrived:true,campFound:true});
  check(G.takeCoach(region) && G.atEscortCamp(),'야영지 도착 '+region);
  let tab;
  UI.openShop=value=>tab=value;
  check(G.interact() && tab==='camp','모닥불에서 동행 창 열기');
  check(G.guildAssign(0,next.id) && G.guildOrder(0,'escort'),'야영지에서 한 명 출발');
  first.escortRed-=4; G.depotOf().red=3;
  const gold=p.gold, count=first.escortRed;
  check(G.refillEscort()===3 && G.refillEscort()===0 && G.depotOf().red===0 &&
    first.escortRed===count+3 && p.gold===gold,'재고만큼 보충');
  check(G.guildRecall(0) && G.guildAssign(0,first.id) && G.guildAssign(0,next.id) &&
    G.guildOrder(0,'escort') && G.guildMembers(G.escortParty())[0]===next,'복귀·다른 대원 출발');
  p.x+=5;
  check(!G.atEscortCamp() && !G.guildRecall(0) && !G.refillEscort(),'모닥불 밖에서 꾸리기 차단');
}
{
  const p=fresh(3,'knight',15), tank=hire('knight'), spear=hire('lancer'), bow=hire('archer');
  G.guildOrder(0,'escort'); outside(p); F.alignEscort(G.escortParty());
  for (const a of [tank,spear,bow]) Object.assign(a,{x:p.x+1,y:p.y});
  const enemies=[];
  for (let i=0;i<6;i++) {
    const m=F.spawnMon('orc',p.x+1.2,p.y);
    Object.assign(m,{target:p,state:'chase',atkCd:0});
    F.updateMon(m,.01); enemies.push(m);
  }
  const count=a=>enemies.filter(m=>m.target===a).length;
  check(count(tank)===2 && count(spear)===2 && count(p)===2 && count(bow)===0,'대원당 두 마리');
  const foe=enemies.find(m=>m.target===tank), hp=tank.hp, heroHp=p.hp;
  foe.state='windup';foe.windT=.01;F.updateMon(foe,.05);
  check(tank.hp<hp && p.hp===heroHp,'대원에게 실제 피해');
  G.setPartyBehavior(bow,'together',35,2);
  const extra=enemies.find(m=>m.target===p);
  extra.state='chase'; F.updateMon(extra,.01);
  check(extra.target===bow,'앞줄에 붙기 선택');
  G.setPartyBehavior(bow,'together',35,1); F.updateMon(extra,.01);
  check(extra.target===p,'뒷줄 복귀');
  // 앞줄 정원이 남아 있어도 대장과 성문 돌격조는 표적을 넘기지 않는다.
  for (const m of enemies) m.dead=true;
  const rusher=F.spawnMon('orc',p.x+1.2,p.y);
  Object.assign(rusher,{siege:{side:'east'},rusher:true,roamer:true,target:p,state:'chase'});
  F.updateMon(rusher,.05);
  check(rusher.target===p && !rusher.screening,'성문 집착 적 제외');
  const chief=F.spawnMon('gobChief',p.x+1.2,p.y);
  Object.assign(chief,{target:p,state:'chase'}); F.updateMon(chief,.05);
  check(chief.target===p,'대장 표적');
}
{
  const p=fresh(1,'knight',16), land=D.WORLD_REGIONS.plateau, hunt=land.partyHunt;
  p.bossWin1=true; Object.assign(p.regions.plateau,{open:true,arrived:true,campFound:true});
  G.takeCoach('plateau');
  check(G.S.steppePacks.length>=4 && zoneParty(hunt)===3 && land.meadow.nests.every(n=>zoneParty(n)===1),'입구와 필수 무리');
  let shieldsEngaged=false;
  const sawShield=()=>G.S.steppePacks.find(pack=>pack.zone===hunt)?.members.some(m=>m.d.shield && m.target);
  // 모닥불에서 본길을 벗어나 샛길 굽이와 투석꾼 뒤편까지 실제 이동한다.
  for (const [x,y] of [[29.5,15.5],[37.5,3.5],[51.5,3.5]]) {
    p.target=null; p.moveTo={x,y};
    for (let i=0;i<300 && Math.hypot(p.x-x,p.y-y)>.25;i++) {
      G.update(.05);
      shieldsEngaged ||= !!sawShield();
    }
    check(Math.hypot(p.x-x,p.y-y)<=.25 && !p.dead,'샛길 도보 도착');
  }
  check(!shieldsEngaged,'샛길에서 파수꾼 줄 우회');
  const pack=G.S.steppePacks.find(g=>g.zone===hunt);
  check(pack.members.length===6 && pack.members.every(m=>m.hp===Math.round(D.ASH_MONSTERS[m.kind].hp*1.8)),'무리 여섯·체력 배수');
  check(hunt.materials===3 && pack.members.filter(m=>m.d.shield).length===3,'방패 셋과 재료 보상');
  for (const m of pack.members) F.updateMon(m,.05);
  check(pack.members.some(m=>m.kind==='ashSlinger' && m.target===p) &&
    pack.members.filter(m=>m.d.shield).every(m=>!m.target),'북쪽 샛길에서 투석꾼만 먼저 교전');
}

function measureZone(pattern,seeds,level,count,gear,hashOnly=false) {
  const env=createGlobalObject(), rows=[];
  env.arguments=[root,pattern,String(seeds),String(level),'knight','roam',String(count),'body','--front'];
  if (hashOnly) env.arguments.push('--cut-seeds=0');
  if (gear) env.arguments.push('--gear='+gear);
  env.print=line=>rows.push(line);
  env.load(root+'/tools/balance-sim.js');
  return rows;
}
// 같은 씨앗의 피격·음용·처치·수입·사망·중단 시간 회귀.
if (arguments[1] !== '--unit') {
  checkHashes();
  for (const [site,level] of [['steppe/nest3',15],['plateau/shieldRidge',16]]) {
    const gear=site==='plateau/shieldRidge' ? 'normal' : undefined;
    const [solo,party]=[0,2].map(n=>JSON.parse(measureZone('^'+site+'$',12,level,n,gear)[0]));
    check(party.pressure<solo.pressure-10,'주인공 압박 감소');
    if (site.startsWith('plateau')) {
      check(party.clears===12 && Math.max(solo.peakFramePct,party.peakFramePct)<=12,'선택 사냥터 완주·최대 피격');
      check(party.duration>=30 && party.duration<=45,'돌방패 능선 정리 30~45초');
      check(party.pressure>=60 && party.pressure<=75,'돌방패 능선 압박 60~75%');
    }
    print(party.name+' · 각 12판 · 혼자 '+solo.pressure+'% / 동행 둘 '+party.pressure+'% · '+solo.duration+'초 / '+party.duration+'초');
  }
}
print(arguments[1] === '--unit' ? 'v1.11 동행 단위 검사 통과' : 'v1.11 통과');
