// jsc tools/v204a-party.js -- .
const root=arguments[0] || '.';
load(root+'/tools/headless-engine.js');
const G=GAME, D=DATA, send=(type,fields={})=>G.dispatch({type,...fields});
function check(ok,msg){if(!ok)throw Error(msg);}
function close(a,b,eps=1e-4){return Math.abs(a-b)<=eps;}
function clearStore(){localStorage.data.clear();}

// 1. 동료 0명일 때 v2.03b와 같은 결과(난수 소비 순서 불변)
function snapshotWideRun(withDisabledToggle){
  clearStore();
  localStorage.setItem('redpotion.fieldHorde','1');
  localStorage.setItem('rp_guide_skip','1');
  engineStart('knight','male',{seed:2041,defaultField:true});
  send('firstField');
  send('fieldStageNext');
  const w=G.S.world, p=w.localActor;
  for(const k in D.NESTS) G.nestSt(k).peace=3600;
  let rngCalls=0;
  const origRng=w.rng.bind(w);
  w.rng=()=>{rngCalls++;return origRng();};
  if(withDisabledToggle){
    const homeSpot=G.wellDoor();
    const ox=p.x,oy=p.y;
    p.x=homeSpot.x;p.y=homeSpot.y;
    check(send('fieldParty',{op:'devCycle',actorId:p.id}),'0→2 순환');
    check(send('fieldParty',{op:'devCycle',actorId:p.id}),'2→4 순환');
    check(w.fieldHorde.party.length===4,'성안 4명 생성');
    check(send('fieldParty',{op:'toggle',actorId:p.id}),'두고 가기 전환');
    check(p.fieldParty.enabled===false && w.fieldHorde.party.length===0,'두고 가기 0명');
    p.x=ox;p.y=oy;
  }
  check(w.fieldHorde.layoutVersion===200 && w.fieldHorde.party.length===0,'초기 들판 동료 0명');
  rngCalls=0;
  check(send('fieldCamp'),'동료 없는 비교 전투');
  const target=w.fieldHorde.members.find(m=>!m.dead && !m.asleep && !w.fieldHorde.groups[m.packId].asleep);
  check(target,'비교 전투 표적');
  p.x=target.x;p.y=target.y;target.hp=1;p.target=target;
  for(let i=0;i<240;i++){
    if(i%12===0) send('attack');
    if(p.hp<p.maxhp*.6 && p.inv.red>0) G.drink('red');
    G.update(.05);
  }
  const mobs=w.monsters.filter(m=>!m.dead).slice(0,25).map(m=>[m.id,m.x.toFixed(4),m.y.toFixed(4),m.hp]);
  return {
    rngCalls,
    t:w.t.toFixed(4),
    hero:[p.x.toFixed(4),p.y.toFixed(4),p.hp,p.xp,p.gold,p.kills],
    active:w.fieldHorde.active,
    mobs,
  };
}
const cleanZero=snapshotWideRun(false);
const toggledZero=snapshotWideRun(true);
check(cleanZero.rngCalls>0 && cleanZero.rngCalls===toggledZero.rngCalls,'동료 0명 난수 호출 횟수 불변 '+[cleanZero.rngCalls,toggledZero.rngCalls]);
check(JSON.stringify(cleanZero)===JSON.stringify(toggledZero),'동료 0명 시뮬레이션 결과 불변');

// 2. 프롤로그 건너뛰기 → 0명 시작 → 성안/고향 무료 기본 동료 2명 영입 · 켜고 끄기 · 시험창 0/2/4 순환
{
  clearStore();
  localStorage.setItem('redpotion.fieldHorde','1');
  engineStart('knight','male',{race:'human',selection:true,skipPrologue:true,seed:2042});
  let w=G.S.world, p=w.localActor;
  check(G.S.stage===2 && w.fieldHorde.layoutVersion===200,'건너뛰기 넓은 분지');
  check(G.fieldPartyOf(p).members.length===0 && w.fieldHorde.party.length===0,'건너뛰기 초기 동료 0명');

  // 들판(성 밖)에서는 동료 영입·전환 거부
  p.x=D.FIELD1.town.x1+6;p.y=D.FIELD1.center+.5;
  check(!G.inTown(p.x,p.y) && !G.canManageFieldParty(p,w),'들판 관리 불가 판정');
  check(!send('fieldParty',{op:'recruit',actorId:p.id}) && !send('fieldParty',{op:'toggle',actorId:p.id}),'들판 영입·전환 차단');

  // 성안에서 무료 기본 동료 2명 영입
  {const d=G.wellDoor();p.x=d.x;p.y=d.y;}
  const goldBefore=p.gold;
  check(G.canManageFieldParty(p,w),'성안 관리 가능');
  check(send('fieldParty',{op:'recruit',actorId:p.id}),'성안 기본 동료 2명 무료 영입');
  check(p.gold===goldBefore && G.fieldPartyOf(p).members.join(',')==='0,3' && w.fieldHorde.party.length===2,'무료 2명(약장수·경비대장) 합류');
  check(w.fieldHorde.party.map(a=>a.role.name).join(',')==='약사,방패','기본 2명 역할(약사·방패)');

  // 성안에서 두고 가기 / 데려가기 토글
  check(send('fieldParty',{op:'toggle',actorId:p.id}) && !p.fieldParty.enabled && w.fieldHorde.party.length===0,'성안 두고 가기');
  check(send('fieldParty',{op:'toggle',actorId:p.id}) && p.fieldParty.enabled && w.fieldHorde.party.length===2,'성안 다시 데려가기');

  // 고향에서도 토글 가능 확인
  check(G.takeCoachHomeland('spring_hollow') && G.mapRegion==='home:spring_hollow','고향 이동');
  check(G.canManageFieldParty(p,w),'고향 관리 가능');
  check(send('fieldParty',{op:'toggle',actorId:p.id}) && !p.fieldParty.enabled,'고향 두고 가기');
  check(send('fieldParty',{op:'toggle',actorId:p.id}) && p.fieldParty.enabled,'고향 데려가기');
  [p.x,p.y]=D.HOMELANDS.spring_hollow.parentLink.homeAt;G.update(.1);
  check(G.mapRegion===1 && w.fieldHorde.party.length===2,'고향에서 분지 복귀 후 2명 유지');

  // 시험 창 순환 단추: 2 → 4 → 0 → 2 → 4
  check(send('fieldParty',{op:'devCycle',actorId:p.id}) && w.fieldHorde.party.length===4,'시험 순환 2→4명');
  check(w.fieldHorde.party.map(a=>a.cls).join(',')==='peddler,wizard,archer,knight','4명 직업 구성');
  check(send('fieldParty',{op:'devCycle',actorId:p.id}) && w.fieldHorde.party.length===0,'시험 순환 4→0명');
  check(send('fieldParty',{op:'devCycle',actorId:p.id}) && w.fieldHorde.party.length===2,'시험 순환 0→2명');
  check(send('fieldParty',{op:'devCycle',actorId:p.id}) && w.fieldHorde.party.length===4,'시험 순환 2→4명 복귀');
}

// 3. 프롤로그 실제 구출 수 연동 (장면 진행으로 4명 구출 → 고향 → 넓은 분지 4명 동행)
{
  clearStore();
  localStorage.setItem('redpotion.fieldHorde','1');
  window.location={search:'?dev=1'};
  engineStart('wizard','male',{race:'human',selection:true,skipPrologue:false,seed:2043});
  for(let i=0;i<12 && G.S.world.horde?.escape;i++) send('escapeDev');
  delete window.location;
  const w=G.S.world, p=w.localActor;
  check(G.mapRegion==='home:spring_hollow' && p.prologue.rescued.length===4,'프롤로그 4명 구출 완료');
  check(G.fieldPartyOf(p).members.join(',')==='0,1,2,3','구출 주민 4명 명단 동기화');
  [p.x,p.y]=D.HOMELANDS.spring_hollow.parentLink.homeAt;G.update(.1);
  check(w.fieldHorde?.layoutVersion===200 && w.fieldHorde.party.length===4,'프롤로그 졸업 후 들판 4명 합류');
}

// 4. 들판 따라오기 · 순간이동 합류 · 쓰러짐(partyRest 5초) 뒤 부활 · 성안 안전지대 복귀 즉시 회복
{
  clearStore();
  localStorage.setItem('redpotion.fieldHorde','1');
  engineStart('knight','male',{race:'human',selection:true,skipPrologue:true,seed:2044});
  const w=G.S.world, p=w.localActor, h=w.fieldHorde;
  for(const k in D.NESTS) G.nestSt(k).peace=3600;
  send('fieldParty',{op:'devCycle',actorId:p.id}); // 2
  send('fieldParty',{op:'devCycle',actorId:p.id}); // 4
  check(h.party.length===4,'4명 준비');

  // 모든 군락·길 동물을 멀리 치운 평지에서 순수 따라오기 확인
  p.x=D.FIELD1.town.x1+8;p.y=D.FIELD1.center+.5;
  HordeTrial.party(p,w,0, {allyOpen:()=>true,safe:()=>false,inTown:()=>false});
  for(const a of h.party){a.x=p.x-1.2;a.y=p.y-.8;}
  const startX=p.x;
  p.twoOptions.enabled=true;
  send('twoPoint',{x:p.x+9,y:p.y});
  for(let i=0;i<80;i++) G.update(.05);
  check(p.x>startX+5,'주인공 들판 이동');
  check(h.party.every(a=>Math.hypot(a.x-p.x,a.y-p.y)<4.5 && a.x>startX+2),'동료 4명 따라오기');

  // 먼 거리 귀환/순간이동 시 즉시 뒤로 합류
  p.x+=30;p.destination=null;
  G.update(.05);
  check(h.party.every(a=>Math.hypot(a.x-p.x,a.y-p.y)<3.5),'장거리 이동 시 동료 즉시 합류');

  // 적 공격으로 동료 쓰러짐 → 1 체력 무릎 꿇기(partyRest) → 5초 뒤 만피 부활
  send('fieldCamp');
  const tank=h.party.find(a=>a.cls==='knight');
  const foe=w.monsters.find(m=>!m.dead && m.packId!=null && !h.groups[m.packId]?.asleep && m.role!=='shooter');
  check(!!tank && !!foe,'방패 동료와 들판 활성 적 존재');
  h.groups[foe.packId].state='chase';
  p.twoOptions.enabled=false;p.chain=false;p.target=null;p.destination=null;p.moveTo=null;
  p.aimX=1;p.aimY=0;
  tank.x=p.x+1.4;tank.y=p.y;tank.hp=1.02;
  for(const a of h.party){a.atkCd=99;a.healCd=99;a.iceAt=w.t+99;a.rainAt=w.t+99;a.meteorAt=w.t+99;}
  foe.x=tank.x+.35;foe.y=tank.y;foe.hp=9999;foe.ready=0;foe.tell=0;foe.stunUntil=0;
  HordeTrial.index(h,foe);
  for(let i=0;i<40 && !(tank.restUntil>w.t);i++){
    tank.hp=Math.min(tank.hp,1.02);
    p.atkCd=99;p.hp=p.maxhp;G.update(.05);
  }
  check(tank.hp===1 && tank.restUntil>w.t,'동료 치명타 시 쓰러짐(hp=1, restUntil 설정)');
  const restLeft=tank.restUntil-w.t;
  check(restLeft>4 && restLeft<=D.HORDE.partyRest+.1,'partyRest 대기 시간 '+restLeft);
  // 안전하지만 성 밖인 빈 평지로 옮겨 5.3초 경과 후 자연 부활 확인
  p.x=D.FIELD1.town.x1+8;p.y=D.FIELD1.center+.5;
  for(const a of h.party){a.x=p.x-1;a.y=p.y;}
  h.refreshGroups(true);
  for(let i=0;i<120 && tank.restUntil>0;i++){p.atkCd=99;G.update(.05);}
  check(tank.restUntil===0 && tank.hp===tank.maxhp,'partyRest 뒤 만피로 다시 일어남');

  // 성안(안전지대) 진입 시 함께 들어오고 즉시 체력·쓰러짐 회복
  const healer=h.party[0], mage=h.party[1];
  healer.hp=3;
  mage.hp=1;mage.restUntil=w.t+5;
  const gate=D.FIELD1.town;
  p.twoOptions.enabled=true;
  p.x=gate.x1+2.5;p.y=D.FIELD1.center+.5;p.destination=null;
  for(const a of h.party){a.x=p.x+.8;a.y=p.y;}
  check(!G.inTown(p.x,p.y),'성문 밖 출발');
  // 성문을 걸어서 성안 안쪽으로 진입
  send('twoPoint',{x:gate.x1-3.5,y:D.FIELD1.center+.5});
  for(let i=0;i<100;i++) G.update(.05);
  check(G.inTown(p.x,p.y),'주인공 성안 진입');
  check(h.party.every(a=>G.inTown(a.x,a.y)),'동료도 성문을 통과해 성안에 함께 들어옴');
  check(h.party.every(a=>a.hp===a.maxhp && !a.restUntil),'성안 복귀 시 전원 체력·쓰러짐 즉시 회복');
}

// 5. 교전 검증: 길 동물 · 거점 정예 · 침공 행군대 · 성문 앞 침공 방어전 + 활성 180 상한 독립 + 물량 굴 격리
{
  clearStore();
  localStorage.setItem('redpotion.fieldHorde','1');
  engineStart('knight','male',{race:'human',selection:true,skipPrologue:true,seed:2045});
  const w=G.S.world, p=w.localActor, h=w.fieldHorde;
  for(const k in D.NESTS) G.nestSt(k).peace=3600;
  p.lv=8;G.dev.refreshStats(p);p.hp=p.maxhp;
  // 주인공은 공격하지 않게 막아 동료만의 처치 기여를 순수 검증
  p.twoOptions.enabled=false;p.chain=false;
  send('fieldParty',{op:'devCycle',actorId:p.id});
  send('fieldParty',{op:'devCycle',actorId:p.id});
  check(h.party.length===4,'교전 시험 4명');

  // 5-A. 길 동물(roadAnimal 분대) 교전·처치 기여 및 길 동물의 동료 표적 공격
  const roadGroup=h.groups.find(g=>g.type==='roadAnimal' && g.members.some(m=>!m.dead));
  const animal=roadGroup?.members.find(m=>!m.dead);
  check(!!animal,'길 동물 존재');
  p.x=animal.homeX-1.8;p.y=animal.homeY;p.target=null;p.aimX=1;p.aimY=0;
  h.refreshGroups(true);
  roadGroup.state='chase';
  animal.x=p.x+1.9;animal.y=p.y;HordeTrial.index(h,animal);
  for(const [i,a] of h.party.entries()){a.x=animal.x-.5-i*.15;a.y=animal.y;a.hp=a.maxhp;a.restUntil=0;}
  animal.hp=45;animal.max=45;
  const kills0=p.kills, xp0=p.xp;
  let animalTargetedAlly=false;
  const allyIds=new Set(h.party.map(a=>a.id));
  for(let i=0;i<140 && !animal.dead;i++){
    p.atkCd=99;p.target=null;p.hp=p.maxhp;
    G.update(.05);
    if(allyIds.has(animal.followId) || animal.target?.hordeParty) animalTargetedAlly=true;
  }
  check(animal.dead && p.kills>kills0 && p.xp>xp0,'동료가 길 동물을 교전·처치하고 주인공에게 보상 귀속');
  check(animalTargetedAlly,'길 동물이 동료를 표적으로 삼음');

  // 5-B. 거점 정예 및 군락 적 교전·처치 기여 + 통합 활성 180 상한 독립 확인
  const camp=h.camps.find(c=>c.tier==='village' && c.fallUntil==null);
  check(!!camp,'거점 존재');
  send('stronghold',{op:'visit',id:camp.id,actorId:p.id});
  p.x=camp.x-1.6;p.y=camp.y;p.target=null;
  h.refreshGroups(true);
  for(const a of h.party){a.x=p.x+.4;a.y=p.y;a.hp=a.maxhp;a.restUntil=0;}
  for(let i=0;i<20;i++){p.atkCd=99;p.hp=p.maxhp;G.update(.05);}
  check(h.party.length===4 && !w.monsters.some(m=>m.hordeParty),'동료는 적 목록(w.monsters)과 180 활성 상한에 포함되지 않음');
  const activeBefore=h.active;
  const campMobs=camp.groups.flatMap(g=>g.members).filter(m=>!m.dead);
  const elite=campMobs.find(m=>m.elite) || campMobs[0];
  check(!!elite && activeBefore>0,'거점 적·정예 활성화');
  elite.hp=Math.min(elite.hp,55);
  elite.x=p.x+1.5;elite.y=p.y;HordeTrial.index(h,elite);
  const kills1=p.kills;
  for(let i=0;i<160 && !elite.dead;i++){
    p.atkCd=99;p.target=null;p.hp=p.maxhp;
    for(const a of h.party) if(a.hp<a.maxhp*.5) a.hp=a.maxhp;
    G.update(.05);
  }
  check(elite.dead && p.kills>kills1 && camp.contributors.includes(p.id),'동료가 거점 정예를 처치하고 거점 기여도 기록');

  // 5-C. 침공 행군대 & 성문 앞 침공 방어전 참여
  const eastCamp=w.strongholds['east-camp-1'];
  check(send('stronghold',{op:'depart',id:eastCamp.id,actorId:p.id}),'동문 침공대 출발');
  const sg=w.sieges.find(s=>s.invasion && s.side==='east');
  check(!!sg && sg.mons.length>0,'침공 행군대 생성');
  const eastGate=D.FIELD1.town;
  const gatePos={x:eastGate.x1+2.2,y:D.FIELD1.center+.5};
  for(const [i,m] of sg.mons.entries()){
    m.x=gatePos.x+.9+(i%3)*.45;m.y=gatePos.y+Math.floor(i/3)*.35-.5;
    m.hp=Math.min(m.hp,35);
  }
  p.x=gatePos.x-.6;p.y=gatePos.y;p.target=null;
  for(const [i,a] of h.party.entries()){a.x=gatePos.x+.2;a.y=gatePos.y+(i-1.5)*.35;a.hp=a.maxhp;a.restUntil=0;}
  const invAlive0=sg.mons.filter(m=>!m.dead).length;
  let allyHurtInDefense=false;
  for(let i=0;i<140;i++){
    p.atkCd=99;p.target=null;p.hp=p.maxhp;
    G.update(.05);
    if(h.party.some(a=>a.hp<a.maxhp || a.restUntil>w.t)) allyHurtInDefense=true;
  }
  const invAlive1=sg.mons.filter(m=>!m.dead).length;
  check(invAlive1<invAlive0,'성문 앞 침공 방어전에서 동료가 침공군 처치 ('+invAlive0+'→'+invAlive1+')');
  check(allyHurtInDefense,'침공군이 성문 앞 방어전에서 동료와 교전(피격 확인)');
  send('stronghold',{op:'clear',id:eastCamp.id,actorId:p.id});

  // 5-D. 물량 굴(w.horde.cave) 진입 시 기존 굴 파티 규칙 유지(주민 동료 0명) 및 복귀 시 들판 파티 재합류
  check(send('caveEnter',{dungeon:'cave',shuffle:true}) && w.horde?.cave,'물량 굴 진입');
  check(w.horde.party.length===0,'물량 굴 안에는 들판 주민 동료가 따라오지 않음(기존 굴 규칙 유지)');
  w.horde.cave.phase='rest';
  check(send('caveReturn'),'굴 귀환');
  G.update(.05);
  check(!w.horde && w.fieldHorde?.party?.length===4,'굴 퇴장 후 넓은 들판 동료 4명 복원');
}

// 6. 저장·불러오기 (구성·데려감 여부·쓰러짐 남은 시간) 및 v2.03b 이하 옛 저장 호환
{
  clearStore();
  localStorage.setItem('redpotion.fieldHorde','1');
  engineStart('knight','male',{race:'human',selection:true,skipPrologue:true,seed:2046});
  let w=G.S.world, p=w.localActor, h=w.fieldHorde;
  for(const k in D.NESTS) G.nestSt(k).peace=3600;
  send('fieldParty',{op:'devCycle',actorId:p.id}); // 2
  send('fieldParty',{op:'devCycle',actorId:p.id}); // 4
  p.x=D.FIELD1.town.x1+10;p.y=D.FIELD1.center+.5;
  for(const [i,a] of h.party.entries()){a.x=p.x-1-i*.3;a.y=p.y;}
  h.party[0].hp=19;
  h.party[3].hp=1;h.party[3].restUntil=w.t+4.2;
  check(G.saveGame() && G.loadGame(),'쓰러짐 포함 들판 파티 저장·불러오기');
  w=G.S.world;p=w.localActor;h=w.fieldHorde;
  check(G.fieldPartyOf(p).members.join(',')==='0,1,2,3' && p.fieldParty.enabled,'4명 명단·데려감 복원');
  check(h.party.length===4 && h.party[0].hp===19,'부상 체력 복원');
  check(h.party[3].hp===1 && close(h.party[3].restUntil-w.t,4.2,.15),'쓰러짐 남은 시간 복원');

  // 두고 가기 상태 저장·불러오기
  {const d=G.wellDoor();p.x=d.x;p.y=d.y;}
  check(send('fieldParty',{op:'toggle',actorId:p.id}) && !p.fieldParty.enabled,'두고 가기 설정');
  check(G.saveGame() && G.loadGame(),'두고 가기 저장·불러오기');
  w=G.S.world;p=w.localActor;h=w.fieldHorde;
  check(p.fieldParty.enabled===false && h.party.length===0,'불러온 뒤에도 두고 가기 유지');

  // v2.03b 이하 옛 저장 호환 A: 프롤로그 직접 구출(version:4, rescued:[0,1,2])이고 fieldParty 필드가 없는 저장
  const rawA=JSON.parse(localStorage.getItem('red-potion-save-v1'));
  delete rawA.fieldParty;
  rawA.prologue={version:4,act:8,done:true,rescued:[0,1,2]};
  localStorage.setItem('red-potion-save-v1',JSON.stringify(rawA));
  check(G.loadGame(),'v2.03b 구출 저장 불러오기');
  check(G.fieldPartyOf(G.S.p).members.join(',')==='0,1,2' && G.S.world.fieldHorde.party.length===3,'v2.03b 구출 주민 3명 자동 승계');

  // v2.03b 이하 옛 저장 호환 B: 프롤로그 건너뛴 옛 저장(version:2, fieldParty 없음)
  const rawB=JSON.parse(localStorage.getItem('red-potion-save-v1'));
  delete rawB.fieldParty;
  rawB.prologue={version:2,act:8,done:true,rescued:[0,1,2,3]};
  localStorage.setItem('red-potion-save-v1',JSON.stringify(rawB));
  check(G.loadGame(),'v2.03b 건너뛴 옛 저장 불러오기');
  check(G.fieldPartyOf(G.S.p).members.length===0 && G.S.world.fieldHorde.party.length===0,'옛 건너뛴 저장은 0명으로 깨짐 없이 복원');
  {const d=G.wellDoor();G.S.p.x=d.x;G.S.p.y=d.y;}
  check(send('fieldParty',{op:'recruit',actorId:G.S.p.id}) && G.S.world.fieldHorde.party.length===2,'옛 저장에서도 성안 무료 기본 동료 2명 영입 가능');
}

print('v2.04a 들판 파티 · 0/2/4명·따라오기·교전·쓰러짐/회복·성안복귀·침공방어·저장·0명난수불변 통과');
