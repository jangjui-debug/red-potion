// jsc tools/v109-peddler-boss.js -- . [--rows] [--sample]
const root=arguments[0] || '.';
const sample=!Array.from(arguments).includes('--full');
const seeds=sample ? 1 : 6;
const genders=sample ? ['male'] : ['male','female'];
const raw=Array.from(arguments).includes('--rows');
load(root+'/tools/party-engine.js');

const roster=['archer','knight','thrower'];
const heroes=['peddler','knight','berserker','archer'];
const encounters=[
  ['cave',5],['lookout',5],['den',8],['watch',8],['cave',11],['mine',11],['fort',11],
  ['crypt',12],['spire',12],['field',11],['plateau',11],['steppe',15],['steppe',18]
];

function bossTrial(place,lv,cls,gender,party,seed,red,orange,preparedSteam=0) {
  Math.random=rng(seed); localStorage.data.clear();
  G.newGame(cls,gender); G.unlockStage(2,true);
  const p=G.S.p, S=G.S;
  Object.assign(p,{lv,gold:5000,chain:false,autoPot:false});
  F.refreshStats();
  p.hp=p.maxhp=p.c.base.hp+p.c.grow.hp*(lv-1);
  p.mp=p.maxmp=p.c.base.mp+p.c.grow.mp*(lv-1);
  const speed=G.speedTier(cls,lv);
  p.speedTier=speed.tier; p.aspd=speed.aspd;
  if (!preparedSteam) G.applyGearBench('normal',lv);
  while (G.guildOf().level<party) G.guildUpgrade();
  G.depotOf().red=24+D.RACES.human.strength.pocket*party;
  if (party) {
    for (const member of roster) hire(member,lv,'normal');
    check(G.guildOrder(0,'escort'),'동행 출발');
  }
  p.inv.red=red; p.inv.orange=orange; p.arrows=cls==='archer' ? 400 : 0;
  for (const k in D.NESTS) G.nestSt(k).peace=3600;
  // Depart before entering the arena, so the real cart has already been packed.
  if (place==='plateau') {
    check(G.travel(2,false,true),'고원 이동');
    [p.x,p.y]=D.BOSS2.enter;
  } else outside(p);
  F.updateEscort(.05);
  const cargo=p.haul?.cart;
  check(cls==='peddler' ? cargo?.red===24 : !cargo,'출발 재고');
  if (preparedSteam) p.haul.steamReserve=preparedSteam;
  if (DUNGEON.definitions[place]) {
    p.dungeons ||= {};
    p.dungeons[place]={generation:DUNGEON.version,run:seed,rest:DUNGEON.definitions[place].floors,floors:{}};
    check(G.enterCave(place),'던전 입장');
  } else if (place==='plateau') {
    F.updateWorldPaths();
  } else if (place==='steppe') {
    [p.x,p.y]=D.FIELD1.spawn;
    Object.assign(p.regions.steppe,{open:true,arrived:true,campFound:true});
    check(G.takeCoach('steppe'),'초원 이동');
    [p.x,p.y]=D.STEPPE_CHIEF.gate;
    F.updateWorldPaths();
  } else {
    const b=G.curReg().boss;
    p.cleared[b.needStage]=true; Object.assign(p.bld,b.needBld);
    check(G.startBoss(),'지역 보스 입장');
  }
  const cave=S.cave, boss=(cave?.fight || S.steppeFight || S.boss)?.m;
  check(boss && p.gender===gender,'보스와 주인공');
  const entryCart=p.haul?.cart?.red || 0, entryBag=p.inv.red;
  const haul=p.haul, initialSteam=haul?.steamReserve;
  check(entryCart===(cls==='peddler' ? 24 : 0),'입장 수레 적재');
  const locked=!G.cartDrinkStock() && !G.canSupply();
  check(G.weight()<=G.carryMax(),'출발 가방 무게');
  check(locked,'보스전 수레 잠금');
  if (preparedSteam) return {entryBag,reserve:initialSteam};
  let held=null, frames=0, steam=0, casts=0, barrels=0;
  const active=()=>cave ? !cave.victory : place==='steppe' || place==='plateau' ? !!S.steppeFight : !!S.boss;
  while (!p.dead && active() && frames<6000) {
    // Regional kings shield themselves behind their summoned minions.
    const adds=S.boss ? S.mons.filter(m=>m.minion && !m.dead) : [];
    p.target=adds.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0] || boss;
    if (!p.skillCd) { G.useSkill(); if (p.skillCd>0) casts++; }
    const range=D.skills[cls].slots.button2.botRange;
    if (!p.skill2Cd && (!range || Math.hypot(p.target.x-p.x,p.target.y-p.y)<=range) && G.useSkill2()) barrels++;
    if (S.steppeFight) {
      const [x,y]=boss.dungeonBoss.arena;
      if (Math.hypot(p.x-x,p.y-y)>=11) {
        p.target=null; p.moveTo={x,y};
      }
    }
    const before=p.tech.steamAt;
    const next=potionResponse(p,held);
    if (next!==held) { held=next; G.holdPotion(next); }
    p.xp=0; F.camera(p.x,p.y); G.update(.05); frames++;
    if (before!==p.tech.steamAt) steam++;
  }
  G.holdPotion(null);
  check(haul?.steamReserve===initialSteam,'보스전에서 비상약 재생산');
  const win=!!(cave?.victory || (place==='steppe' || place==='plateau' ? p.regions[place].bossFirst : p.bossWinCur));
  check(win!==p.dead || (!win && frames===6000),'종료 판정 '+JSON.stringify([place,cls,win,p.dead,frames]));
  return {mode:'boss',red,orange,place,lv,cls,gender,party,seed,win,dead:p.dead,pots:p.potsUsed,entryCart,entryBag,locked,
    seconds:frames/20,steam,casts,barrels,reserve:initialSteam || 0};
}

function expeditionTrials(cls,gender,party,depot) {
  const rows=[], env=createGlobalObject();
  env.WALK_GENDER=gender;
  env.arguments=[root,'expedition','cave','1',String(seeds),String(party),'11',cls,
    '--hero-cart','--finite','--passive','--cost','--gear=normal','--red=110','--orange=12','--depot='+depot];
  env.print=line=>{
    const r=JSON.parse(line);
    rows.push({mode:'expedition',place:'cave',lv:11,cls,gender,party,depot,seed:r.seed,win:r.clear,
      dead:!!r.end?.dead,pots:r.bottles,startCart:r.startCart,entryBag:r.bossBag,entryCart:r.bossCart,
      reached:r.bossBag!==null,reason:r.reason,direct:r.direct,received:r.received});
  };
  env.load(root+'/tools/v062-walk.js');
  check(env.GAME.S.p.gender===gender && rows.length===seeds,'유한 원정');
  return rows;
}

const mean=(rows,key)=>rows.reduce((sum,r)=>sum+Number(r[key]),0)/rows.length;
const percent=(rows,key)=>(100*mean(rows,key)).toFixed(1);
function summary(rows) {
  const entered=rows.filter(r=>r.entryBag!==null);
  const atDoor=entered.length ? mean(entered,'entryCart').toFixed(1)+' / '+mean(entered,'entryBag').toFixed(1) : '—';
  return [rows.length,percent(rows,'win'),percent(rows,'dead'),mean(rows,'pots').toFixed(1),
    entered.length,atDoor].join(' | ');
}
function report(label,rows) {
  if (!raw) print(label+' | '+summary(rows));
}

const direct=[],expeditions=[];
if (!raw) print('장소 | Lv | 빨강+주황 | 동행 | 성별 | 직업 | 판 | 격파% | 사망% | 주인공 음용/판 | 입장 | 입장 수레 / 가방 빨강');
const directSites=sample ? [['cave',11]] : encounters;
const bags=sample ? [[65,0]] : [[65,0],[200,30]];
for (const [place,lv] of directSites) for (const [red,orange] of bags) {
  for (const party of (sample?[0]:[0,3])) for (const gender of genders) {
    const group=[];
    for (const cls of heroes) {
      const runs=[];
      for (let seed=1;seed<=seeds;seed++) runs.push(bossTrial(place,lv,cls,gender,party,seed,red,orange));
      direct.push(...runs); group.push(...runs);
      if (raw) for (const row of runs) print(JSON.stringify(row));
      report([place,lv,red+'+'+orange,party,gender,cls].join(' | '),runs);
    }
    report([place,lv,red+'+'+orange,party,gender,'비교 평균'].join(' | '),group.filter(r=>r.cls!=='peddler'));
  }
}
if (!raw) print('굴 1층 출발 | 창고 빨강 | 동행 | 성별 | 직업 | 판 | 격파% | 사망% | 주인공 음용/판 | 입장 | 입장 수레 / 가방 빨강');
for (const party of [0,3]) for (const gender of genders) {

  for (const depot of [180]) {
    const group=[];
    for (const cls of heroes) {
      const runs=expeditionTrials(cls,gender,party,depot);
      expeditions.push(...runs);
      group.push(...runs);
      if (raw) for (const row of runs) print(JSON.stringify(row));
      report(['연속 원정',depot,party,gender,cls].join(' | '),runs);
    }
    report(['연속 원정',depot,party,gender,'비교 평균'].join(' | '),group.filter(r=>r.cls!=='peddler'));
  }
}
function comparison(label,rows) {
  const seller=rows.filter(r=>r.cls==='peddler'), controls=rows.filter(r=>r.cls!=='peddler');
  report(label+' 약장수',seller); report(label+' 비교 평균',controls);
  const target=mean(controls,'win'), actual=mean(seller,'win');
  const tolerance=seller.length===2 ? .5 : .15;
  check(Math.abs(actual-target)<=tolerance+1e-10,label+' 승률 차');
}
// These focused cases use the live drink, door, carry-weight and save paths.
function verifyReserve() {
  let p=fresh(1,'peddler',11);
  check(G.enterCave('cave'),'솥 원정 시작');
  const m=F.spawnMon('wolf',p.x+.8,p.y);
  m.hp=m.max=100000; m.target=p; p.target=m;
  p.inv.red=100;
  for (let i=0;i<100;i++) {
    if (!p.tech.brew) { G.S.t+=p.c.skill.cd; p.skillCd=0; G.useSkill(); }
    G.S.t+=.3; p.hp=p.maxhp-10;
    check(G.drink('red') && p.haul.steamReserve===Math.min(i+1,96),'김 4회당 1병·상한 24병');
  }
  F.openDungeonFloor(3); G.saveGame(); check(G.loadGame(),'쉼터 재개');
  p=G.S.p;
  check(p.haul.steamReserve===96,'솥 저장');
  p.inv.red=1; p.inv.orange=2;
  p.arrows+=Math.floor((G.carryMax()-G.weight()-2*D.POTIONS.red.w)/D.ARROW.w);
  check(G.bagRedSpace()===2,'무게 두 병');
  const cart=p.haul.cart.red;
  F.openDungeonFloor(5);
  check(p.inv.red===3 && p.haul.steamReserve===88 && p.haul.cart.red===cart,'무게 한도·실제 비용');
  F.openDungeonFloor(5);
  check(p.inv.red===3 && p.haul.steamReserve===88,'재입장 중복 없음');
  p.arrows=0; F.openDungeonFloor(5);
  check(p.inv.red===22 && p.inv.orange===2 && p.haul.steamReserve===12,'두 색 합쳐 24병');
  p=fresh(1,'peddler',11); outside(p); F.updateEscort(.05);
  const siege=G.startSiege([['goblin',p.x+.5,p.y]],{side:'east',test:true});
  check(siege && p.haul.cart,'방어전 시작');
  p.target=siege.mons[0]; p.target.target=p;
  const stock=p.haul.cart.red;
  G.useSkill(); p.hp-=10; G.drink('red');
  check(p.tech.brew===19 && !p.haul.steamReserve && p.haul.cart.red===stock,'성 방어전은 기존 붉은 김만 발동');
  for (const place of (sample ? ['plateau','steppe'] : ['field','plateau','steppe'])) {
    const row=bossTrial(place,15,'peddler','female',0,1,0,0,9);
    check(row.entryBag===2 && row.reserve===1,'지역 보스 입구·남은 김 '+place);
  }
}
verifyReserve();
comparison('보스 직행 전체',direct);
comparison('표준 연속 원정',expeditions);
const seller=expeditions.filter(r=>r.cls==='peddler');
check(mean(seller,'win')>=.75 && mean(expeditions,'win')>=.75,'표준 원정 완주율');
check(seller.some(r=>r.reached && r.win && r.entryBag>0),'표준 보급 입장·승리');


if (!raw) print('v1.09 통과 · 유한 원정·보스 직행·솥 비상약');
