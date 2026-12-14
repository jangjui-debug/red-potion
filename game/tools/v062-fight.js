// game/ 에서 jsc tools/v062-fight.js -- . check
const root=arguments[0] || '.';
if ((arguments[1] || 'check')!=='check') throw Error('check 모드를 사용하세요');
load(root+'/tools/v062-engine.js');
const F=fightTest,G=GAME;
let tests=0;
function check(condition,name) { if (!condition) throw Error(name); tests++; }
const living=id=>G.S.mons.filter(m=>m.encounter===id && !m.dead);
const state=()=>F.dungeonFloorState();
const place=(actor,at)=>{[actor.x,actor.y]=at; actor.path=null;};
const visit=r=>{place(G.S.p,r.center.map(n=>n+.5)); F.updateDungeon(.01);};
const tick=dt=>{G.S.t+=dt; F.updateDungeon(dt);};
const tile=(k,w)=>[k%w+.5,Math.floor(k/w)+.5];
let layouts=0,halls=0,ambushes=0,patrols=0,callers=0,ambushSeed,shoutSeed;
for (const generation of [62,DUNGEON.version]) for (const [key,def] of Object.entries(DUNGEON.definitions)) for (const floor of [1,2,4,5].filter(f=>f<def.floors))
  for (let seed=1;seed<=20;seed++) {
    const L=DUNGEON.generate(key,seed,floor,generation);
    check(JSON.stringify(L)===JSON.stringify(DUNGEON.generate(key,seed,floor,generation)),'씨앗 재현');
    check(L.patrols.length>=1 && L.patrols.length<=2 && L.ambushes.length<=2,'층 무리 수');
    for (const r of L.rooms.filter(r=>r.waves)) {
      check(r.waves.length===2 && r.waves.every(n=>n>=5 && n<=7) &&
        r.spawns.length===r.waves[0]+r.waves[1] && r.spawns.length>=(floor<=2?8:11) &&
        r.spawns.length<=(floor<=2?10:14) && r.interval>=2 && r.interval<=3,'물결 편성');
      check(r.threshold.length>=3 && r.spawns.every(s=>{
        const [x,y]=s.at.map(Math.floor);
        return L.tiles[y][x]==='tfloor' && DUNGEON.contains(r,x,y) && !r.threshold.includes(y*L.width+x);
      }),'봉인 안쪽 출현점'); halls++;
    }
    for (const g of L.ambushes) {
      check(g.tell>=.6 && g.tell<=.9 && g.pockets.every(at=>g.spawns.filter(s=>
        s.at.every((v,i)=>Math.floor(v)===Math.floor(at[i]))).length>=3) &&
        g.spawns.length<=10,'양쪽 홈과 전조'); ambushes++;
      if (generation===62 && key==='cave' && floor===1) ambushSeed=seed;
    }
    for (const g of L.patrols) {
      check(g.spawns.length>=3 && g.spawns.length<=4 && g.route.length>=4 &&
        g.route.every((at,i)=>{
          const id=L.zones.find(z=>z.center.every((v,k)=>v+.5===at[k])).id;
          const next=g.route[(i+1)%g.route.length];
          return L.links[id].some(n=>L.zones[n].center.every((v,k)=>v+.5===next[k]));
        }),'닫힌 순찰 고리'); patrols++;
    }
    for (const r of L.rooms.filter(r=>r.call)) {
      callers++; check(L.links[+r.id.slice(1)].includes(+r.call.slice(1)),'이웃 호출');
      if (generation===62 && key==='cave' && floor===1 && r.type==='small') shoutSeed=seed;
    }
    layouts++;
  }
print(JSON.stringify({layouts,halls,ambushes,patrols,callers}));

function hallTest() {
  const p=startTrial('fort',1,3,3),c=G.S.cave,r=c.layout.rooms.find(r=>r.waves),w=c.layout.width;
  const [a,b,tail]=G.guildMembers(G.escortParty());
  place(p,tile(r.threshold[0],w)); F.updateDungeon(.05);
  check(!c.bars.size && !living(r.id).length,'주인공이 문턱에 있을 때 닫히지 않음');
  place(a,tile(r.threshold[0],w)); place(b,tile(r.threshold.at(-1),w)); b.escortHold={x:b.x,y:b.y};
  visit(r); check(!c.bars.size,'마지막 동행이 들어오기까지 문 열림');
  place(tail,r.center.map(n=>n+.5)); visit(r);
  check(c.bars.size===1 && living(r.id).length===r.waves[0],'홀 봉인과 첫 물결');
  check([p,a,b,...G.S.mons].every(o=>F.walkable(o.x,o.y)) && b.x===b.escortHold.x && b.y===b.escortHold.y,'문턱 비우기·대기자 보존');
  check(F.findPath(p.x,p.y,...c.layout.entry).outcome!=='arrived','봉인 우회 불가');
  const first=living(r.id)[0]; F.killMon(first); G.saveGame();
  check(G.loadGame(),'홀 저장 불러오기');
  const c2=G.S.cave; G.guildMembers(G.escortParty()).forEach(a=>place(a,r.center.map(n=>n+.5))); visit(r);
  check(living(r.id).length===r.waves[0]-1 && !living(r.id).some(m=>m.dungeonSlot===first.dungeonSlot),'첫 물결 복원');
  living(r.id).forEach(m=>F.killMon(m));
  check(!state().rooms[r.id] && c2.bars.size && !DUNGEON.stairsReady(c2.layout,state()),'대기 물결이 있으면 봉인 유지');
  tick(.01);
  check(living(r.id).length===r.waves[1] && living(r.id).every(m=>m.wave===1),'남은 두 마리 이하 조기 출현');
  F.killMon(living(r.id)[0]); G.saveGame(); G.loadGame(); G.guildMembers(G.escortParty()).forEach(a=>place(a,r.center.map(n=>n+.5))); visit(r);
  check(living(r.id).length===r.waves[1]-1 && living(r.id).every(m=>m.wave===1),'두 번째 물결 유료 슬롯 복원');
  living(r.id).forEach(m=>F.killMon(m));
  check(state().rooms[r.id] && !G.S.cave.bars.size && DUNGEON.stairsReady(G.S.cave.layout,state()) &&
    G.S.mons.some(m=>m.patrol && !m.dead),'순찰 생존 중 홀·계단 해제');
  check(F.findPath(G.S.p.x,G.S.p.y,...c2.layout.entry).outcome==='arrived','해제 후 경로 복구');
  const p2=startTrial('fort',1,3,0); visit(r); tick(r.interval-.02);
  check(living(r.id).length===r.waves[0],'물결 간격 대기'); tick(.03);
  check(living(r.id).length===r.spawns.length && !p2.dead,'시간 경과 뒤 일제 출현');
}
function ambushTest() {
  const p=startTrial('cave',1,ambushSeed,3),g=G.S.cave.layout.ambushes[0];
  const [a]=G.guildMembers(G.escortParty());
  place(p,g.at); F.updateDungeon(.01);
  check(state().ambush[g.id]==='warning' && !living(g.id).length,'매복 예고');
  place(p,g.pockets[0]); place(a,g.pockets[1]); tick(g.tell);
  check(!living(g.id).length && state().ambush[g.id]==='sprung','양측 점유 시 발밑 출현 대기');
  place(a,g.at); tick(.05);
  check(living(g.id).length>=3 && living(g.id).length<=5,'빈 쪽만 먼저 출현');
  place(p,g.at); tick(.05); check(living(g.id).length===g.spawns.length,'정해 둔 슬롯 전부 도보 출발');
  const paid=living(g.id)[0].dungeonSlot; F.killMon(living(g.id)[0]); G.saveGame(); G.loadGame(); tick(.05);
  check(living(g.id).length===g.spawns.length-1 && living(g.id).every(m=>m.dungeonSlot!==paid),'발동한 매복 생존자 복구');
  living(g.id).forEach(m=>F.killMon(m)); place(G.S.p,g.at); tick(2);
  check(!living(g.id).length && state().rooms[g.id],'재발동 금지');
}
function patrolTest() {
  const p=startTrial('cave',1,1,0),c=G.S.cave,g=c.layout.patrols[0],team=living(g.id),m=team[0];
  const far=c.layout.zones.map(z=>z.center.map(v=>v+.5)).find(at=>
    Math.hypot(at[0]-m.x,at[1]-m.y)>12 && Math.abs(at[0]-m.x)>2 && Math.abs(at[1]-m.y)>2);
  const canvas=document.getElementById('field-minimap'); canvas.width=canvas.height=192;
  const oldArc=context.arc,dots=[];
  context.arc=(x,y)=>{if (context.fillStyle==='#ff464a') dots.push([x,y]);};
  const hidden=G.S.mons.filter(o=>o.patrol && !F.discovered(c,o.x,o.y));
  check(hidden.length>0,'안개 속 순찰 표본');
  G.S.t=2; F.drawDungeonMap();
  check(hidden.every(o=>dots.some(([x,y])=>x===o.x*3 && y===o.y*3)),'안개 속 순찰 붉은 점');
  dots.length=0; G.S.t=2.5; F.drawDungeonMap();
  check(!dots.length,'주인공 정지 중 점 깜빡임'); context.arc=oldArc;
  place(p,far); const old=[m.x,m.y];
  for (let i=0;i<20;i++) F.updateMon(m,.05);
  check(m.state==='patrol' && Math.hypot(m.x-old[0],m.y-old[1])>.5,'비교전 순찰 이동');
  place(p,[m.x,m.y]); F.updateMon(m,.05);
  check(team.every(o=>o.target===p),'여섯 칸 탐지와 무리 추격');
  Math.random=()=>.15;
  const red=p.inv.red,gold=p.gold,xp=p.xp; F.killMon(m); F.killMon(m);
  check(p.inv.red===red+1 && p.gold===gold+m.d.gold && p.xp===xp+m.d.xp,'순찰 물약·골드·경험치 한 번');
  const r=c.layout.rooms.find(r=>r.type==='small'); visit(r);
  F.killMon(living(r.id)[0]); check(p.inv.red===red+1,'같은 15% 주사위 일반 물약 없음');
  G.saveGame(); G.loadGame();
  check(living(g.id).length===team.length-1 && !living(g.id).some(o=>o.dungeonSlot===m.dungeonSlot),'순찰 재충원 금지');
}
function shoutTest(stop,deadTeam) {
  startTrial('cave',1,shoutSeed,0);
  const c=G.S.cave,r=c.layout.rooms.find(r=>r.type==='small' && r.call);
  const team=living(r.call);
  if (deadTeam) team.forEach(m=>F.killMon(m));
  visit(r);
  const m=living(r.id).find(m=>m.shoutAt!=null), count=G.S.mons.length;
  check(m && Math.abs(m.shoutAt-G.S.t-5.5)<1e-8,'고함 예고 시간');
  tick(4); check(!team.some(o=>o.bonus),'4초 뒤 준비');
  if (stop) F.killMon(m);
  tick(1.49); check(!team.some(o=>o.bonus),'1.5초 예고 중');
  tick(.02);
  check(G.S.mons.length===count,'고함 신규 생성 금지');
  if (stop || deadTeam) check(!team.some(o=>o.bonus),'척후병 차단·죽은 무리');
  else {
    check(team.every(o=>o.bonus && o.target===G.S.p) && state().calls[r.id],'기존 이웃 합류');
    const gold=G.S.p.gold; F.killMon(team[0]);
    check(G.S.p.gold-gold===Math.round(team[0].d.gold*1.5),'증원 골드 50%');
    G.saveGame(); G.loadGame();
    check(living(r.call).length===team.length-1 && living(r.call).every(o=>o.bonus),'증원 소속·보너스 복원');
  }
}
function sealedCallTest() {
  let seed=1,r;
  for (;seed<=50;seed++) {
    r=DUNGEON.generate('fort',seed,1,62).rooms.find(o=>o.waves && o.call);
    if (r) break;
  }
  check(!!r,'홀 고함꾼 표본');
  startTrial('fort',1,seed,0); visit(r);
  const team=living(r.call); tick(6);
  check(team.length>0 && state().calls[r.id] && team.every(m=>!m.bonus && !m.target),'닫힌 문 밖 이웃은 합류하지 않음');
}
hallTest(); ambushTest(); patrolTest(); sealedCallTest(); shoutTest(false,false); shoutTest(true,false); shoutTest(false,true);
function wallTest() {
  const p=startTrial('cave',1,2,3),c=G.S.cave;
  // Two floor faces touch at a corner. One blocked orthogonal neighbor breaks line of sight.
  let pair;
  for (let y=2;y<62 && !pair;y++) for (let x=2;x<62 && !pair;x++) {
    for (const s of [-1,1]) {
      const a=[x+.6,y+(s===1?.6:.4)],b=[x+1.4,y+(s===1?1.4:-.4)];   // v0.69: 벽 여백(0.34) 안쪽 자리로
      if (F.walkable(...a) && F.walkable(...b) &&
          !F.sightBetween({x:a[0],y:a[1]},{x:b[0],y:b[1]}) &&
          F.findPath(...a,...b).outcome==='arrived') pair=[a,b];
    }
  }
  check(!!pair,'우회 가능한 벽 모퉁이');
  const [home,other]=pair,m=G.S.mons.find(o=>o.patrol),a=G.guildMembers(G.escortParty())[0];
  place(p,home); place(a,home); place(m,other); m.state='chase'; m.target=p; m.atkCd=0;
  const hp=m.hp; p.atkCd=0; F.basicAttack(m); F.hurtMon(m,17,{ref:p}); F.hurtMon(m,17,{adventurer:a});
  check(!p.atkCd && m.hp===hp,'기사 시작·명중·동행 명중 때 벽 차단');
  for (const reach of [1.25,4.5]) {
    place(m,other); const x=m.x,y=m.y;
    m.d={...m.d,range:reach,charge:null}; m.atkCd=0; m.state='chase'; m.target=p;
    F.updateMon(m,.05);
    check(m.state==='chase' && Math.hypot(m.x-x,m.y-y)>0,'사격선 막히면 이동 '+reach);
    m.state='windup'; m.windT=.01; place(m,other);
    const life=p.hp; F.updateMon(m,.05); check(p.hp===life,'적 명중 때 벽 검사 '+reach);
  }
  let hits=0;
  F.classShot('boneArrow',p,()=>hits++,m);
  place(m,home); F.classShot('boneArrow',p,()=>hits++,m);
  place(p,other); G.update(.05);
  check(hits===0,'발사 후 숨은 대상 명중 차단');
  // An unobstructed projectile in the same fixture must resolve.
  place(m,home); place(p,home); F.classShot('boneArrow',p,()=>hits++,m); G.update(.05);
  check(hits===1,'열린 사격선 실제 명중');
  F.drawMazeProps(c); F.drawDungeonMap();
}
function trailTest() {
  const p=startTrial('fort',1,3,3),c=G.S.cave,L=c.layout;
  const members=G.guildMembers(G.escortParty());
  let chain;
  for (const z of L.zones.filter(z=>z.type==='corridor')) {
    const neighbors=L.links[z.id].map(id=>L.zones[id]).filter(q=>q.type!=='hall');
    const h=neighbors.find(q=>q.center[1]===z.center[1]),v=neighbors.find(q=>q.center[0]===z.center[0]);
    if (h && v) {chain=[h,z,v]; break;}
  }
  check(!!chain,'ㄱ자 경로');
  const way=chain.map(z=>z.center.map(n=>n+.5));
  place(p,way[0]); members.forEach(a=>place(a,way[0])); c.trail.length=0;
  for (const at of way.slice(1)) for (let i=0;i<400 && Math.hypot(p.x-at[0],p.y-at[1])>.08;i++) {
    F.stepToward(p,...at,3,.05); G.S.t+=.05; F.camera(); F.updateEscort(.05);
    check(members.every(a=>F.walkable(a.x,a.y)),'동행 이동 중 벽 침범 없음');
  }
  for (let i=0;i<30;i++) F.updateEscort(.05);
  const gaps=members.map(a=>Math.hypot(a.x-p.x,a.y-p.y));
  check(gaps[0]<gaps[1] && gaps[1]<gaps[2] && gaps[2]<5,'세 대원 모퉁이 순서·간격');
  const far=L.zones.map(z=>z.center.map(v=>v+.5)).find(at=>Math.hypot(p.x-at[0],p.y-at[1])>30);
  place(members[0],far); F.camera(); F.updateEscort(.05);
  check(Math.hypot(p.x-members[0].x,p.y-members[0].y)<4,'12칸 밖 화면 밖 발자국 복귀');
  place(members[1],far); G.toggleEscort(); F.updateEscort(.05);
  check(members[1].x===far[0] && members[1].y===far[1],'hold 원위치');
}
wallTest(); trailTest();
print('물결·봉인·저장·매복·순찰·고함·벽·동행 검사 '+tests+'개 통과');
