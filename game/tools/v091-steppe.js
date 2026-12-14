// v1.16 범위 규칙과 직업 설명을 반영한 고정 표본.
// game/에서 jsc tools/v091-steppe.js -- . [perf]
const root = arguments[0] || '.';
load(root+'/tools/v202-monster-fixture.js');
const mode = arguments[1];
function check(ok,label) { if (!ok) throw Error(label); }
const close = (a,b) => Math.abs(a-b) < 1e-6;
function hash(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h^c.charCodeAt(0),16777619);
  return h>>>0;
}
// 운동·타격·그림은 게임 함수를 쓴다. 시험에서만 무리의 시작 위치와 시계를 고정한다.
function instrumentWalk(s) {
  return s.replace('  window.GAME = {','  window.steppeTest = { spawnSteppeNest, buildGrid, signalSteppeCharges, insideCamp, hurtPlayer, fx };\n  window.GAME = {');
}
load(root+'/tools/v062-engine.js');
const G=GAME, F=fightTest, T=steppeTest, R=DATA.WORLD_REGIONS.steppe;
function fresh(cls='knight') {
  localStorage.data.clear(); Math.random=rng(91); G.newGame(cls); G.unlockStage(2,true);
  const p=G.S.p;
  p.chain=p.autoPot=false;
  p.regions.steppe.open=p.regions.steppe.arrived=p.regions.steppe.campFound=true;
  check(G.takeCoach('steppe'),'시험 야영지 이동');
  return p;
}
function tick(n,dt=.05) { for (let i=0;i<n;i++) G.update(dt); }

function performanceTrial(steppe,fullField) {
  const p=fresh();
  let active;
  if (steppe) {
    p.x=35; p.y=32;
    const packs=G.S.steppePacks;
    const third=T.spawnSteppeNest({at:[p.x+2,p.y+1],mix:{bison:4}});
    packs.push(third);
    const nearby=[packs[0],packs[3],third,packs[2]];
    active=nearby.flatMap(pack=>pack.members);
    for (const [i,pack] of nearby.entries()) for (const [slot,m] of pack.members.entries()) {
      m.x=m.homeX=p.x+(i%2?2:-2);
      m.y=m.homeY=p.y+(i<2?1:-1)+(slot%4-1.5)*.85;
    }
    if (!fullField) { G.S.steppePacks=nearby; G.S.mons=active; }
  } else {
    check(G.takeCoach('basin'),'분지 이동');
    const [x,y]=DATA.FIELD1.wide.nests[0].at;
    p.x=x+.5; p.y=y+.5;
    active=G.S.mons.slice().sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).slice(0,17);
    if (!fullField) G.S.mons=active;
    for (const [i,m] of active.entries()) {
      m.x=m.homeX=p.x+(i%2?2:-2);
      m.y=m.homeY=p.y+(Math.floor(i/2)%4-1.5)*.85;
    }
    for (const k in DATA.NESTS) G.nestSt(k).peace=3600;
  }
  check(active.length===17,'혼잡 표본 17마리');
  p.lv=12; p.maxhp=p.c.base.hp+11*p.c.grow.hp; p.def=p.c.base.def+11*p.c.grow.def;
  for (const m of active) { m.asleep=false; m.target=p; m.state='chase'; }
  const times=[];
  for (let i=0;i<2160;i++) {
    p.hp=p.maxhp; // 두 진영 모두 공격자 17마리를 유지한 채 제자리에서 받는다.
    const start=preciseTime(); G.update(1/60);
    if (i>=360) times.push((preciseTime()-start)*1000);
  }
  check(!p.dead && active.every(m=>!m.dead),'비교 중 교전 유지');
  times.sort((a,b)=>a-b);
  return {region:steppe?'steppe':'wide',fullField,actors:G.S.mons.length,ticks:times.length,
    mean:times.reduce((a,b)=>a+b)/times.length,median:times[900],p95:times[1710],max:times.at(-1)};
}

if (mode==='perf') {
  for (const full of [false,true]) for (let i=0;i<4;i++) for (const region of [!!(i%2),!(i%2)])
    print(JSON.stringify(performanceTrial(region,full)));
} else {
  // 실제 보스 막타·도보 길목·양방향 역마차·저장 재개·무료 귀환 전체를 다시 실행한다.
  const world=createGlobalObject();
  world.arguments=[root];
  world.load(root+'/tools/v066-world.js');
  for (const version of [13,14]) for (const wins of [[1,0],[0,1],[2,1]]) {
    G.newGame('knight'); G.saveGame();
    const old=G.readSave(); old.v=version;
    if (version===13) delete old.regions;
    old.dungeons={cave:{wins:wins[0]},lookout:{wins:wins[1]}};
    localStorage.setItem('red-potion-save-v1',JSON.stringify(old));
    check(G.loadGame() && G.S.p.regions.steppe.open===!!(wins[0]&&wins[1]),'옛 저장 '+version+'/'+wins);
  }
  check(hash(JSON.stringify(originalMonsterDefinitions(DATA.MONSTERS)))===3540689066,'분지 전체 종 정의');
  check(DATA.WORLD_REGIONS.basin.links.find(link=>link.to==='steppe').name==='바람 대초원 길목','분지 동쪽 길목 이름');
  check(Object.keys(DATA.STEPPE_MONSTERS).length===4 && R.meadow.nests.length>=20 && R.meadow.size===512 && // v2.16 넓힌 대초원
    R.levels.entry===12 && R.meadow.maxLevel===15,'종·둥지·권장 레벨');

  {
    const p=fresh('peddler'), S=G.S;
    G.takeCoach('basin'); G.depotOf().red=48; G.takeCoach('steppe'); tick(1);
    const stock=G.cartLedger().cart.red, bag=p.inv.red;
    check(stock>0 && G.canSupply() && G.cartSupply('bag',1)===1 &&
      p.inv.red===bag+1 && G.cartLedger().cart.red===stock-1,'야영지 수레 실물 이전');
    const herd=S.steppePacks[0].members;
    for (const m of herd) {
      Object.assign(m,{x:p.x+R.meadow.campRadius+.05,y:p.y,state:'charging',target:p,
        chargeDir:{x:-1,y:0},chargeT:.7,chargeHit:false});
    }
    const hp=p.hp;
    for (let i=0;i<80;i++) {
      G.update(.05);
      check(!herd.some(m=>T.insideCamp(m.x,m.y)) && p.hp===hp,'야영지 안 침범·피해');
    }
    check(G.canSupply() && herd.every(m=>!m.target),'추격 해제와 보급');
    p.x=R.camp[0]+R.meadow.campRadius+.1;
    const spear=S.steppePacks[2].members.find(m=>m.kind==='raiderSpear');
    Object.assign(spear,{x:p.x+3,y:p.y,homeX:p.x+3,homeY:p.y,state:'windup',windT:.01,target:p,asleep:false});
    F.updateMon(spear,.05);
    const incoming=F.projs.at(-1);
    check(incoming?.kind==='javelin' && incoming.tgt===p,'야영지 밖 투창 발사');
    p.x=R.camp[0]+R.meadow.campRadius-.1;
    tick(5);
    check(!F.projs.includes(incoming) && p.hp===hp,'야영지 진입 후 날아오던 창 소멸');
  }
  {
    const p=fresh(), S=G.S, pack=S.steppePacks[0], line=pack.members;
    p.x=line[0].x+5; p.y=line.reduce((s,m)=>s+m.y,0)/line.length;
    const starts=line.map(m=>[m.x,m.y]); p.def=100;
    T.signalSteppeCharges(pack,p);
    check(line.length===4 && line.every(m=>m.state==='chargeWind' && m.chargeT===.9 &&
      close(m.chargeDir.x,1) && close(m.chargeDir.y,0) && close(m.chargeLength,8)),'같은 신호·평행한 예고선');
    const next=pack.next;
    tick(17);
    check(line.every((m,i)=>m.state==='chargeWind' && close(m.x,starts[i][0])),'0.85초까지 예고');
    tick(1);
    check(line.every(m=>m.state==='charging'),'0.9초 동시 출발');
    tick(13);
    check(line.every((m,i)=>m.state==='chase' && close(m.x,p.x+3) && close(m.y,starts[i][1]) &&
      m.x-starts[i][0]<=m.d.charge.dist),'통과 뒤 정지·거리 상한');
    while (S.t<next-.051) {
      G.update(.05); check(line.every(m=>m.state!=='chargeWind'),'휴식 중 재돌진 금지');
    }
    check(line.some(m=>m.attackAt>1.4),'휴식 중 평타');
    tick(3);
    check(line.every(m=>m.state==='chargeWind') && pack.next-next>=9-1e-6 && pack.next-next<=9.05+1e-6,'9초 뒤 무리 재돌진');
    line[0].dead=line[1].dead=true; line[0].respawnT=line[1].respawnT=Infinity; pack.next=0;
    for (const m of line.slice(2)) m.state='chase';
    T.signalSteppeCharges(pack,p);
    check(line.slice(2).every(m=>m.state==='chase'),'두 마리만 남으면 개별 돌진 없음');
    line[1].dead=false; T.signalSteppeCharges(pack,p);
    for (let i=0;i<40 && line[1].state!=='chargeWind';i++) tick(1);
    check(line.slice(1).every(m=>m.state==='chargeWind'),'세 마리 무리 신호');
  }
  {
    for (const [index,offset] of [[0,8.3],[2,5.4]]) {
      const p=fresh(), pack=G.S.steppePacks[index], chargers=pack.chargers;
      const first=chargers[0], charge=first.d.charge, start=first.x;
      p.x=start+offset;
      p.y=index===0 ? chargers.reduce((s,m)=>s+m.y,0)/chargers.length : first.y;
      T.signalSteppeCharges(pack,p);
      check(first.state==='chargeWind' && close(first.chargeLength,charge.dist),'먼 목표에서 돌진 거리 제한 '+index);
      for (let i=0;i<40 && ['chargeWind','charging'].includes(first.state);i++) tick(1);
      check(first.state==='chase' && close(first.x-start,charge.dist) && first.x>p.x,'최대 거리에서 실제 정지 '+index);
    }
  }
  {
    const p=fresh(), herd=G.S.steppePacks[0], line=herd.members;
    p.x=line[0].x; p.y=line[0].y+5;
    const x=line[0].x;
    tick(1);
    check(line.every(m=>m.state==='herdForm' && Math.abs(m.x-x)<.3),'옆에서 만나도 걸어서 정렬');
    for (let i=0;i<40 && line[0].state!=='chargeWind';i++) tick(1);
    const lanes=line.map(m=>m.x).sort((a,b)=>a-b);
    check(line.every(m=>m.state==='chargeWind' && close(m.chargeDir.y,1)) &&
      lanes.slice(1).every((x,i)=>x-lanes[i]>.72),'옆면 접근 예고선 네 줄 분리');
  }
  {
    const p=fresh(), S=G.S, pack=S.steppePacks[2], riders=pack.members.filter(m=>m.kind==='raider');
    p.x=riders[0].x+3; p.y=riders[0].y; p.def=100;
    T.signalSteppeCharges(pack,p);
    check(riders[0].state==='chargeWind' && riders[1].state==='idle','첫 기병');
    tick(25);
    check(riders[0].chargeHit && riders[0].x>p.x,'기병 통과');
    tick(61);
    check(riders[0].state!=='chargeWind' && riders[1].state==='chargeWind','두 번째 기병 차례');
    const spear=pack.members.find(m=>m.kind==='raiderSpear');
    Object.assign(spear,{x:p.x+3,y:p.y,state:'windup',windT:.01,target:p});
    F.updateMon(spear,.05);
    const pr=F.projs.at(-1);
    check(pr.kind==='javelin' && pr.from===spear && pr.tgt===p,'실제 창 투사체');
    const hp=p.hp; p.def=0; tick(1);
    check(F.projs.includes(pr) && pr.x<spear.x,'비행 중');
    tick(3); check(!F.projs.includes(pr) && p.hp<hp,'창 명중');
  }
  {
    const p=fresh('lancer'), S=G.S;
    for (const m of [S.steppePacks[0].members[0],S.steppePacks[2].members[0]]) {
      p.x=m.x-1.7; p.y=m.y;
      for (const state of ['chargeWind','charging']) {
        m.state=state; F.lanceImpact(p,m,false,F.newSwing());
        check(m.state==='chase' && m.chargeCd===m.d.charge.cd,'창으로 끊기 '+m.kind+'/'+state);
      }
    }
    const dogs=S.steppePacks[1].members;
    p.x=dogs[0].x+1; p.y=dogs[0].y; dogs[1].x=p.x+4;
    dogs.at(-1).x=p.x+9;
    T.buildGrid(); F.hurtMon(dogs[0],2,{ref:p});
    check(dogs[1].state==='chase' && dogs[1].target===p && !dogs.at(-1).target,'근처 사냥개만 호응');
  }
  {
    const p=fresh(), S=G.S, line=S.steppePacks[0].members;
    p.x=line[0].x+1; p.y=line[0].y; p.hp=p.maxhp=200; p.def=0;
    for (const m of line) {
      Object.assign(m,{x:p.x-.69,y:p.y,state:'charging',chargeT:.2,chargeDir:{x:1,y:0},chargeHit:false});
      m.basicAtk=999; F.updateMon(m,.05);
    }
    check(line.every(m=>m.chargeHit) && p.hp===176,'네 충돌 모두 판정·같은 틱 합계 12%');
    S.t+=.05; T.hurtPlayer(999,line[0]);
    check(p.hp===152,'다음 틱 예산 복구·단발 28% 이하');
  }

  load(root+'/tools/gfx-engine.js');
  const env=boot('high',false,true);
  env.eval(`window.gfxPreview=true; Math.random=rng(91);`);
  for (const [kind,base] of Object.entries({bison:'boar',raider:'wolfrider',hound:'wilddog',raiderSpear:'orcSpear'})) {
    const calls=env.eval(`(() => {
      const create=document.createElement; let canvases=0;
      document.createElement=name=>{if(name==='canvas') canvases++;return create(name);};
      try {
        const f=DIR8.frameInfo('${kind}','walk',0,0), source=DIR8.frameInfo('${base}','walk',0,0);
        if (!f || f.image===source.image) return -1;
        for (let i=0;i<48;i++) if (DIR8.frameInfo('${kind}','walk',i%8,i%6).image!==f.image) return -2;
        return canvases;
      } finally {document.createElement=create;}
    })()`);
    check(calls===1,kind+' 동작 시트 한 번 굽기');
  }
  for (const name of ['steppeHerd','steppeCamp','steppeRaid']) {
    check(env.eval(`RedPotionGfx.setupPreview('${name}')().preset==='steppe'`),'정지 장면 색감 '+name);
    if (name==='steppeHerd') check(env.eval("GAME.S.mons.filter(m=>m.state==='chargeWind').length===4"),'시연 예고선 4개');
    if (name==='steppeRaid') check(env.eval("fightTest.projs.some(pr=>pr.kind==='javelin')"),'시연 투창');
  }
// v1.14 물약 간격·잔열과 피격 밀림에 따라 같은 씨앗의 전투 기록이 달라졌다.
  const walks={cave:1390126660,lookout:1328654675,watch:3598904104,den:937353040, // v1.22 사냥 수치로 갱신
    mine:1779042818,fort:708066750,crypt:3640588195,spire:2301845363}; // v1.48 요새 1층 실측
  for (const [key,expected] of Object.entries(walks)) {
    const w=createGlobalObject();
    w.arguments=[root,'shortest',key,'1','6','0','12','knight','--passive','--generation=75'];
    const lines=[];
    w.print=line=>lines.push(line);
    w.load(root+'/tools/v062-walk.js');
    check(lines.length===6 && hash(lines.join('\n'))===expected,'v0.93 분지 걷기 출력 '+key);
  }
  print('대초원 이동·수레·무리 신호·투창·호응·창 저지·충돌 상한·구운 시트·시연 3종·분지 걷기 48회 통과');
}
