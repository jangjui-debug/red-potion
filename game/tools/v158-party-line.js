// jsc tools/v158-party-line.js -- . [balance|walk|baseline path-to-v157|no-cart]
const root=arguments[0] || '.';
const readEngine=readFile;
globalThis.readFile=(path,...args)=>{
  const data=readEngine(path,...args);
  if (!path.endsWith('/js/game.js')) return data;
  return data.replace('  window.GAME = {',`  window.lineTest={stepToward,pfAllow,walkTile,clearWalkLine,partyState,recordFootstep,
    autoCartRefill,damageCart,hitCartsAlong,updateFieldEscorts,spawnNewLands,detonateMazeBomb,selectFormation,escortAttackDamage,formationPointFor,heroMoveSpeed,
    invadeTown,classShot,returnCart,updateCart,enterHomeland};  window.GAME = {`);
};
load(root+'/tools/party-engine.js');
globalThis.readFile=readEngine;
const T=lineTest,dt=.05;
const cart=()=>G.cartLedger()?.cart;
const members=()=>G.guildMembers(G.escortParty());
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mode=(mode,actorId='local')=>G.dispatch({actorId,type:'formation',mode});
function depart(team=['knight','archer','thrower'],lv=3,hero='knight') {
  const p=fresh(lv,hero);
  G.depotOf().red=600;
  for (const cls of team) hire(cls,9,'normal');
  check(G.guildOrder(0,'escort'),'동행 출정');
  return p;
}
function walk(p,path,saturated=false) {
  const world=G.S.world,group=members();
  let maxGap=0,maxStuck=0;
  for (const [x,y] of path) {
    const goal={x,y};
    for (let frame=0;frame<500 && distance(p,goal)>.13;frame++) {
      G.S.t+=dt;
      if (saturated) for(let i=0;i<9;i++) T.pfAllow({id:'budget'+i});
      T.stepToward(p,x,y,T.heroMoveSpeed(p,world),dt,world);
      F.updateEscort(dt);
      const at=G.cartPoseOf(p,world);
      check(at && F.walkable(at.x,at.y),'마차 발판 '+[x,y]);
      for (const a of group) {
        check(F.walkable(a.x,a.y),'동행 발판 '+[x,y,a.x,a.y]);
        maxGap=Math.max(maxGap,distance(a,p)); maxStuck=Math.max(maxStuck,a.stuck);
      }
    }
    check(distance(p,goal)<=.13,'경로 미도착 '+[x,y,p.x,p.y]);
  }
  check(maxGap<=8 && maxStuck<.9,'고삐·정체 '+[maxGap,maxStuck]);
  print('보행 최대 이격 '+maxGap.toFixed(3)+'칸 · 정체 '+maxStuck.toFixed(2)+'초');
}
function rotate(x,y,n) { while(n--) [x,y]=[2*DATA.FIELD1.center-y,x]; return [x,y]; }
const cases=[];
function test(name,run) { cases.push([name,run]); }
test('성역·네 아치·고리 대로·협로·동문·연못·늪 판자길',()=>{
  const p=depart();
  check(!T.clearWalkLine((DATA.FIELD1.center+5.85),(DATA.FIELD1.center-0.95),(DATA.FIELD1.center+6.12),(DATA.FIELD1.center-1.15)),'아치 대각 모서리 보행 차단');
  check(members().every(a=>F.walkable(a.x,a.y)) && new Set(members().map(a=>a.x+'/'+a.y)).size===3,'우물 옆 정렬');
  walk(p,[[(DATA.FIELD1.center+4.5),(DATA.FIELD1.center-4.5)],[(DATA.FIELD1.center+8.5),(DATA.FIELD1.center-4.5)]]);
  for(let i=0;i<4;i++) walk(p,[[(DATA.FIELD1.center+8.5),(DATA.FIELD1.center+0.5)],[(DATA.FIELD1.center+4.5),(DATA.FIELD1.center+0.5)],[(DATA.FIELD1.center+8.5),(DATA.FIELD1.center+0.5)]].map(([x,y])=>rotate(x,y,i)));
  walk(p,[[(DATA.FIELD1.center-10.5),(DATA.FIELD1.center-10.5)],[(DATA.FIELD1.center+8.5),(DATA.FIELD1.center-10.5)],[(DATA.FIELD1.center+8.5),(DATA.FIELD1.center+8.5)],[(DATA.FIELD1.center-9.5),(DATA.FIELD1.center+8.5)],[(DATA.FIELD1.center+17.5),(DATA.FIELD1.center-5.5)],[(DATA.FIELD1.center+13.5),(DATA.FIELD1.center-17.5)],[(DATA.FIELD1.center+20.5),(DATA.FIELD1.center+0.5)],[(DATA.FIELD1.center+20.5),(DATA.FIELD1.center-4.5)]]);
  // Follow a route around the nearest actual water cell east of the outer gate.
  let pond;
  const {town,size,center}=D.FIELD1;
  for(let x=town.x1+1;x<size && !pond;x++) for(let y=center;y<size;y++) {
    if(G.tiles[y][x]==='water' && [[-2,-2],[3,-3],[4,3]].every(([dx,dy])=>F.walkable(x+dx+.5,y+dy+.5))) {
      pond=[x,y];break;
    }
  }
  check(pond,'동문 밖 물가');
  walk(p,[[-2,-2],[3,-3],[4,3]].map(([dx,dy])=>[pond[0]+dx+.5,pond[1]+dy+.5]));
  for(const region of ['steppe','waste','taiga']) {
    const land=D.WORLD_REGIONS[region];
    F.moveRegion(region,false,true,land.meadow.entry);F.updateEscort(dt);
    walk(p,[land.camp,land.meadow.nests[0].at]);
  }
  const home=D.HOMELANDS.wind_tents;
  T.enterHomeland(home.id,home.parentLink.homeAt,true);
  walk(p,[home.nests[0].at]);
  const land=D.WORLD_REGIONS.swamp;
  F.moveRegion('swamp',false,true,land.camp); F.updateEscort(dt);
  walk(p,land.roads[1].map(([x,y])=>[x+.5,y+.5]));
  const trail=p.partyState.trail;
  check(trail.length>9 && trail.every(pt=>F.walkable(pt.x,pt.y)),'판자길 실제 발자국');
  const last=trail.length-1;
  for(const [i,a] of members().entries()) check(distance(a,trail[last-(i+1)*2])<1.5,'행군 순서 '+i);
});
test('공성 길찾기 예산 포화와 청동 결계',()=>{
  for(const cls of ['knight','peddler']) {
    const p=depart([cls,'archer','thrower']),w=G.wallOf(),gate=F.castle().gates.east;
    const siege=G.startSiege(Array.from({length:16},(_,i)=>['ogre',gate.x+gate.dx*(.8+Math.floor(i/4)),gate.y+(i%4-1.5)*.2]),{side:'east'});
    for(let i=0;i<4800 && !siege.mons.some(m=>m.outerIntruder);i++) G.update(dt);
    check(w.gates.east.hp===0 && w.innerGates.east.hp>0 && siege.mons.some(m=>m.outerIntruder),'침입군 외성 돌파');
    const loaded=cart();
    walk(p,[[(DATA.FIELD1.center+23),DATA.FIELD1.center],[(DATA.FIELD1.center+8.5),(DATA.FIELD1.center-4.5)],[(DATA.FIELD1.center+4.5),(DATA.FIELD1.center-4.5)],[(DATA.FIELD1.center+4.2),(DATA.FIELD1.center+3.2)],[(DATA.FIELD1.center+23),DATA.FIELD1.center]],true);
    check(loaded===cart(),'출정 장부 유지');
  }
});
test('광산 다중 생존자 봉인과 후미 마차',()=>{
  const p=depart(); G.enterCave('mine'); F.updateEscort(dt);
  const c=G.S.cave,r=c.layout.rooms.find(z=>z.type==='hall'),state=c.progress.floors[c.floor];
  const guest={id:'guest',x:p.x,y:p.y,dead:false};
  G.S.players.set(guest.id,guest);
  [p.x,p.y]=r.center.map(n=>n+.5);
  for(const a of members()) Object.assign(a,{x:p.x,y:p.y});
  check(!F.closeHall(c,r,state),'후미 생존자 대기');
  guest.x=p.x;guest.y=p.y;
  check(F.closeHall(c,r,state) && c.bars.has(r.id),'두 생존자 입장 후 봉인');
  const at=G.cartPoseOf(p,G.S.world);
  check(at && DUNGEON.contains(r,at.x,at.y) && F.walkable(at.x,at.y),'창살 안쪽 주차');
  check([...c.bars.get(r.id)].some(k=>Math.abs(at.x-(k%c.layout.width+.5))+Math.abs(at.y-(Math.floor(k/c.layout.width)+.5))===1),'문턱 바로 안쪽 칸');
  p.target=F.spawnMon('wolf',p.x+.5,p.y);
  p.inv.red=0;
  for(let i=0;i<100;i++){G.S.t+=dt;F.updateEscort(dt);const pos=G.cartPoseOf(p,G.S.world);check(DUNGEON.contains(r,pos.x,pos.y),'봉인 안 보행');}
  check(p.inv.red===0,'봉인 방 교전 중 보충 중지');
});
test('세 단계 기본·약장수 대원·약장수 주인공',()=>{
  for(const tier of [1,2,3]) for(const [cls,hero] of [['knight','knight'],['peddler','knight'],['knight','peddler']]) {
    const p=depart([cls],tier,hero),premium=[cls,hero].includes('peddler');
    outside(p); F.updateEscort(dt);
    check(cart()?.capacity===(premium?[300,450,600]:[60,90,120])[tier-1],'정량 '+[tier,cls,hero]);
    check(G.cartLedger().sharp===premium && close(G.sharpenedAttack(p),p.atk*(premium?1.08:1)),'갈기 특전');
  }
});
test('자동 보충 거리·간격·무게',()=>{
  const p=depart(['archer'],1),w=G.S.world;
  outside(p);F.alignEscort(G.escortParty());p.inv.red=0;G.S.t=2;
  const initial=cart().red;
  check(T.autoCartRefill(p,w)===6 && !T.autoCartRefill(p,w),'첫 6병과 재사용');
  G.S.t+=.99;check(!T.autoCartRefill(p,w),'1초 전 차단');
  G.S.t+=.01;check(T.autoCartRefill(p,w)===6 && cart().red===initial-12,'1초 후 6병');
  G.S.t++;const start=p.x;p.x+=5;
  check(distance(G.cartPoseOf(p,w),p)>2 && !T.autoCartRefill(p,w),'거리 차단');p.x=start;
  p.arrows+=Math.ceil((G.carrySlow()-G.weight())/D.ARROW.w);
  check(!T.autoCartRefill(p,w),'쾌속 한도 차단');
  p.inv.red=0;
  p.arrows=Math.max(0,Math.round((G.carrySlow()-G.weight()+p.arrows*D.ARROW.w-D.POTIONS.red.w)/D.ARROW.w));
  const before=G.weight();
  T.autoCartRefill(p,w);
  check(before<G.carrySlow(p) && G.weight(p)<G.carrySlow(p),'한 병 여유에서 감속 방지');
});
test('근접·돌진·비행 구간의 파손 상한',()=>{
  // Exercise the normal attack branches separately from the long, deterministic cap trial.
  for(const type of ['windup','charging','projectile']) {
    const p=depart(['knight'],1,'peddler'),w=G.S.world;outside(p);F.updateEscort(dt);mode('column');G.toggleEscort();
    // Trace each strike through the wagon at the end of the trail.
    p.partyState.trail=[{x:p.x,y:p.y,seq:0}];
    const at=G.cartPoseOf(p,w),m=F.spawnMon('boar',at.x,at.y);
    Object.assign(m,{state:type==='projectile'?'chase':type,target:p,windT:0,chargeT:.5,chargeDir:{x:1,y:0}});
    G.S.t=2;
    if (type==='projectile') { T.classShot('boneArrow',p,()=>{},m);G.update(dt); }
    else F.updateMon(m,dt);
    check(cart()?.broken===(type==='charging'?4:2),'실제 공격 경로 '+type);
  }
  for(const [cls,lv,cap] of [['knight',1,60],['peddler',3,600]]) {
    const p=depart([cls],lv),world=G.S.world;outside(p);F.alignEscort(G.escortParty());mode('column');
    const cargo=cart(),initial=cargo.red,m=F.spawnMon('boar',p.x+1,p.y);
    for(let i=0;i<70;i++) {
      G.S.t+=1.51;
      const pose=G.cartPoseOf(p,world);
      T.hitCartsAlong(world,m,pose.x-1,pose.y,pose.x+1,pose.y,i%3===1);
      const balance=cargo.red;
      T.hitCartsAlong(world,m,pose.x,pose.y,pose.x,pose.y,true);
      check(cargo.red===balance,'동일 시각 재피격 차단');
    }
    check(cart()===cargo && cargo.broken===Math.ceil(cap*.15) && initial===cargo.red+cargo.broken,'출정 파손 '+cap);
  }
});
test('일반 들판 증원·이탈과 고정 둥지 보존',()=>{
  for (const count of [1,2,3]) {
    const p=depart(['knight','archer','thrower'].slice(0,count)),w=G.S.world;
    T.spawnNewLands();
    const zone=D.NEWLANDS.west.zones[1];
    [p.x,p.y]=zone.at;
    const original=w.monsters.slice(),seed=w.seed;G.S.t+=2;
    T.updateFieldEscorts(w);
    const extra=w.monsters.filter(m=>m.fieldEscort && m.hitPack===zone);
    check(extra.length===Math.max(2,count) && w.seed===seed && w.partySeed!=null,'동행 인원·별도 난수 '+[count,extra.length,seed,w.seed,w.partySeed]);
    check(w.monsters.every(m=>!m.fieldEscort || Array.isArray(m.hitPack.wolf) || m.hitPack.mix),'일반 구역 전용');
    G.S.t+=2;T.updateFieldEscorts(w);
    check(extra.every(m=>w.monsters.includes(m)),'증원 중복 생성 방지');
    [p.x,p.y]=D.FIELD1.spawn;G.S.t+=2;T.updateFieldEscorts(w);
    check(w.monsters.length===original.length && original.every(m=>w.monsters.includes(m) && !m.escortPackActive),'이탈 후 원래 무리');
  }
});
test('화약 광역은 실제 반경 안의 동행 마차만 파손',()=>{
  const p=depart(['knight']);G.enterCave('mine');F.updateEscort(dt);mode('column');
  const w=G.S.world,at=G.cartPoseOf(p,w);
  const bomb=F.spawnMon('wolf',at.x,at.y);
  Object.assign(bomb,{mazeBomb:5,noReward:true});G.S.t+=2;
  T.detonateMazeBomb(bomb);
  check(cart().broken===4,'광산 폭발 중심의 강타 파손');
});
test('명령 순환·교전 수치·어그로·자동 전개 간격',()=>{
  const p=depart(),world=G.S.world;outside(p);F.alignEscort(G.escortParty());
  for(const next of ['column','wedge','line','auto']) { mode('cycle');check((p.guild.behavior.formation || 'auto')===next,'순환 '+next); }
  G.toggleEscort();mode('cycle');check(G.escortParty().mission.command==='follow' && !p.guild.behavior.formation,'대기 해제');
  const m=F.spawnMon('wolf',p.x+.6,p.y);m.target=p;m.state='chase';
  for(const a of members()) Object.assign(a,{x:p.x,y:p.y});
  const damage=[];
  for(const [key,expected] of [['column',17],['wedge',16],['line',18]]) {
    mode(key);const hp=p.hp;F.hurtPlayer(17,m);check(hp-p.hp===expected,'피격량 '+key);p.hp=hp;
    const a=members()[0];a.escortRemainder=0;
    let sum=0;for(let i=0;i<500;i++) sum+=T.escortAttackDamage(a,m,3);
    damage.push(sum);F.updateMon(m,.01);check(m.target===a,'앞줄 기사 표적 유지 '+key);
  }
  check(Math.abs(damage[0]/damage[1]-.95)<.002 && Math.abs(damage[2]/damage[1]-1.08)<.002,'실제 타격 예산 '+damage);
  for(let i=0;i<8;i++) {
    const mob=F.spawnMon('wolf',p.x+.25,p.y+.1);
    Object.assign(mob,{state:'windup',windT:0,target:p});
    const before=p.hp;F.updateMon(mob,.05);
    check(mob.target===p && p.hp<before,'여덟 적 연속 타격 '+i);p.hp=before;
  }
  const hp=p.hp;F.hurtPlayer(1e5,m);check(hp-p.hp<=Math.floor(p.maxhp*.12),'12% 상한');p.hp=hp;
  mode('auto');Object.assign(p,{x:(DATA.FIELD1.center-0.5),y:(DATA.FIELD1.center-6.5)});
  T.selectFormation(p,world,[]);check(p.partyState.activeFormation==='column','두 칸 아치');
  let open;
  for(let x=118;x<150 && !open;x++) for(let y=70;y<116;y++)
    if (Array.from({length:9},(_,i)=>i-4).every(i=>T.walkTile(x+i,y) && T.walkTile(x,y+i))) {open={x:x+.5,y:y+.5};break;}
  check(open,'실제 폭 9칸 들판');Object.assign(p,open);
  const pack=Array.from({length:3},(_,i)=>F.spawnMon('wolf',p.x+i*.2,p.y+.6));
  pack.forEach(f=>f.target=p);T.selectFormation(p,world,pack);check(p.partyState.activeFormation==='column','2초 이전');
  G.S.t+=2;T.selectFormation(p,world,pack);check(p.partyState.activeFormation==='line','넓은 포위');
  G.S.t+=2;T.selectFormation(p,world,pack.slice(0,1));check(p.partyState.activeFormation==='wedge','일반 교전');
});
function total(p) {
  return p.inv.red+p.potsUsed+G.depotOf().red+(p.cartOverflow||0)+(p.settledCartBroken||0)+(cart()?.red||0)+(cart()?.broken||0)+
    G.guildOf().roster.reduce((sum,a)=>sum+(a.escortRed||0)+(a.pots?.red||0),0);
}
test('반납·재출발·만석·부상·저장·RP1 총량',()=>{
  const p=depart(['knight'],1),world=G.S.world,initial=total(p);
  outside(p);F.updateEscort(dt);mode('column');
  T.damageCart(p,world,F.spawnMon('wolf',p.x,p.y));
  check(total(p)===initial && cart().broken===2,'피격 직후 총량');
  G.saveGame();
  const saved=G.readSave().guild.parties[0].mission.cart;
  check(saved.broken===2 && Object.keys(saved).sort().join()==='broken,capacity,red','출정 저장 장부');
  [p.x,p.y]=D.FIELD1.spawn;F.updateEscort(dt);
  check(!cart() && total(p)===initial,'성문 반납');
  outside(p);F.updateEscort(dt);check(cart() && total(p)===initial,'재출발');
  G.depotOf().orange=0;
  const added=D.DEPOT.cap-G.depotOf().red;G.depotOf().red+=added;
  F.hurtAlly(members()[0],1e5);
  check(!G.escortParty() && p.cartOverflow>0 && total(p)===initial+added,'마지막 부상·만석 반납');
  G.saveGame();check(G.loadGame() && total(G.S.p)===initial+added,'저장 왕복');
  const backup=G.exportBackup();check(backup.code.startsWith('RP1:'),'RP1');
  G.replaceBackup(backup.code);check(total(G.S.p)===initial+added,'백업 왕복');
  const away=depart(['archer'],1);
  G.enterCave('mine');mode('line');F.updateEscort(dt);
  const start=total(away),foe=F.spawnMon('wolf',away.x+.2,away.y);
  T.damageCart(away,G.S.world,foe);
  G.saveGame();check(G.loadGame() && cart().broken===2 && total(G.S.p)===start,'출정 중 저장 복원');
  const activeBackup=G.exportBackup();G.replaceBackup(activeBackup.code);
  check(cart().broken===2 && G.guildOf().behavior.formation==='line' && total(G.S.p)===start,'출정 중 백업·선호 진형');
});
test('플레이어별 명령과 draw 이벤트 소비',()=>{
  const p=depart(['archer'],1),world=G.S.world;
  // v2.29a 손님도 실제 모험가처럼 온전한 상태로(명령 뒤 저장이 손님 몫으로 돈다). 장부는 따로
  const guest={...p,id:'guest',dead:false,x:p.x,y:p.y,guild:JSON.parse(JSON.stringify(p.guild)),partyState:undefined};G.S.players.set(guest.id,guest);
  const played=[],names=['formationShift','cartHit','cartRefill'],original=names.map(key=>G.SFX[key]);
  for(const key of names) G.SFX[key]=()=>played.push(key);
  mode('line','guest');check(!p.guild.behavior.formation && guest.guild.behavior.formation==='line' && guest.partyState!==p.partyState,'손님 장부 분리');
  check(world.events.some(e=>e.kind==='formationShift' && e.actorId==='guest'),'발신자 이벤트');
  G.S.players.delete(guest.id);outside(p);F.alignEscort(G.escortParty());mode('line');
  p.inv.red=0;G.S.t=2;
  G.update(dt);T.damageCart(p,world,F.spawnMon('wolf',p.x,p.y));
  check(!played.length && names.every(key=>world.events.some(e=>e.kind===key)),'시뮬레이션 중 효과음 대기');
  G.draw();check(!world.events.length && names.every(key=>played.includes(key)),'그리기에서 세 효과음 소비');
  names.forEach((key,i)=>G.SFX[key]=original[i]);
});
test('따라와·지점 대기 대원당 두 표적',()=>{
  const p=depart(['knight','lancer','archer']),w=G.S.world;
  outside(p);F.alignEscort(G.escortParty());
  const [tank,spear,bow]=members();
  for (const a of [tank,spear,bow]) Object.assign(a,{x:p.x+1,y:p.y});
  const foes=Array.from({length:6},()=>F.spawnMon('orc',p.x+1.2,p.y));
  for (const m of foes) {
    Object.assign(m,{target:p,state:'chase',atkCd:0});
    F.updateMon(m,.01);
  }
  const count=a=>foes.filter(m=>m.target===a).length;
  check(count(tank)===2 && count(spear)===2 && count(p)===2 && !count(bow),'따라와 앞줄 정원');
  G.toggleEscort();
  for (const m of foes) Object.assign(m,{state:'chase',screening:null,target:p});
  for (const m of foes) F.updateMon(m,.01);
  check(count(tank)===2 && count(spear)===2 && count(p)===2 && !count(bow),'대기 앞줄 정원');
  const seed=w.seed;
  mode('wedge');G.S.t+=2;
  T.damageCart(p,w,foes[0]);
  check(w.partySeed!=null && w.seed===seed,'차폐 난수 독립');
  const next=GameRandom.next(w.partySeed);
  G.saveGame();check(G.loadGame() && G.S.world.partyRng()===next/4294967296,'저장한 차폐 난수 재개');
});
test('정지·접근 보충 및 교전 중 마차 속도',()=>{
  for(const moving of [false,true]) {
    const p=depart(),w=G.S.world;Object.assign(p,{x:125.5,y:94.5});F.alignEscort(G.escortParty());mode('column');
    p.inv.red=0;
    if(moving) p.target=F.spawnMon('orc',p.x+1,p.y);
    let prev={...G.cartPoseOf(p,w)};
    for(let i=0;i<60;i++) {
      if(moving && distance(p,prev)>.3) T.stepToward(p,prev.x,prev.y,3,dt,w);
      G.S.t+=dt;F.updateEscort(dt);
      const at=G.cartPoseOf(p,w);
      check(distance(prev,at)<.5,'마차가 한 프레임에 위치 변경');prev={...at};
    }
    check(moving ? p.inv.red===0 : p.inv.red>=6,'교전 중단·비전투 보충 '+moving);
    if (moving) {
      p.target.dead=true;p.target=null;
      for(let i=0;i<80;i++){G.S.t+=dt;F.updateEscort(dt);}
      check(p.inv.red>=6,'교전이 끝난 뒤 보충 재개');
    }
  }
});
test('대원만 교전하는 넓은 들판',()=>{
  const p=depart();Object.assign(p,{x:123.5,y:94.5});F.alignEscort(G.escortParty());
  for(let i=0;i<4;i++) F.spawnMon('wolf',p.x+.3,p.y).target=members()[i%2];
  for(let i=0;i<70;i++){G.S.t+=dt;F.updateEscort(dt);}
  check(p.partyState.combatUntil>G.S.t && p.partyState.activeFormation==='line','대원 표적 네 마리 횡대 유지');
});
test('종대 두 후열 근접 사거리',()=>{
  const p=depart(['archer','knight','dual']);G.enterCave('mine');F.updateEscort(dt);mode('column');
  const r=G.S.cave.layout.rooms.find(r=>r.type==='hall');[p.x,p.y]=r.center.map(v=>v+.5);
  const foe=F.spawnMon('wolf',p.x+.7,p.y);
  for(const i of [1,2]) {
    const a=members()[i];Object.assign(a,{x:p.x,y:p.y});
    const at=T.formationPointFor(p,G.S.world,i,foe,false,a);
    check(distance(at,foe)<=D.GUILD.classes[a.cls].range-.1,'후열 실좌표 사거리 '+i);
  }
  for(const a of members()) Object.assign(a,{x:p.x,y:p.y,cd:0});
  F.closeHall(G.S.cave,r,G.S.cave.progress.floors[G.S.cave.floor]);
  p.target=foe;foe.target=p;foe.hp=foe.max=10000;
  F.buildGrid();
  const fired=new Set();
  for(let i=0;i<100;i++){
    G.S.t+=dt;F.updateEscort(dt);
    for(const a of members().slice(1)) if(a.cd>dt) fired.add(a.id);
  }
  check(fired.size===2 && foe.hp<10000,'두 후열 모두 평타 발동');
});
test('공성·원정 부활 뒤 마차 재출발',()=>{
  for(const region of ['siege','steppe','waste','taiga','swamp']) {
    const p=depart();
    if(region==='siege') G.startSiege([['ogre',(DATA.FIELD1.center+22),DATA.FIELD1.center]],{side:'east'});
    else F.moveRegion(region,false,true,D.WORLD_REGIONS[region].camp);
    p.dead=true;G.respawn();F.updateEscort(dt);
    if(region!=='siege') { p.x+=5;F.updateEscort(dt); }
    check(cart()?.capacity===120,'부활 재적재 '+region);
  }
});
test('직업 전환·약장수 부상 시 마차 정량',()=>{
  const p=depart();outside(p);F.updateEscort(dt);G.switchClass('peddler');
  check(cart()?.capacity===600 && G.cartLedger().sharp,'약장수 승급');
  G.switchClass('knight');check(cart()?.capacity===120 && !G.cartLedger().sharp,'기본 정량 복귀');
  depart(['peddler','knight']);outside(G.S.p);F.updateEscort(dt);
  F.guildInjure(members()[0],false);F.updateEscort(dt);check(cart()?.capacity===120 && !G.cartLedger().sharp,'부상 후 기본 마차');
});
test('원정 모닥불 적재',()=>{
  const p=depart();F.moveRegion('steppe',false,true,D.WORLD_REGIONS.steppe.camp);
  p.regions.steppe.campFound=true;F.updateEscort(dt);cart().red=18;G.depotOf().red=400;
  G.dispatch({type:'refillEscort',actorId:p.id});check(cart().red===120,'모닥불 마차 적재');
});
test('서랍 스크롤 취소·자동 진형 표시',()=>{
  const env=createGlobalObject();env.root=root;
  env.eval(`globalThis.window=globalThis;globalThis.document={addEventListener(){},getElementById(){return {addEventListener(){}};}};
    (0,eval)(readFile(root+'/js/ui.js'));
    const events={},button={id:'s-escort',dataset:{},setAttribute(){},addEventListener(k,f){events[k]=f;}};
    const calls=[],g={S:{localId:'local',p:{partyState:{activeFormation:'line'}}},SFX:{unlock(){}},
      D:{GUILD:{formations:{auto:{name:'자동',short:'자동'}}}},guildOf:()=>({behavior:{}}),
      dispatch:a=>calls.push(a),cartLedger:()=>({cart:{red:5}}),escortParty:()=>({ids:[1,2,3],mission:{command:'follow'}})};
    let timer;globalThis.setTimeout=f=>(timer=f,1);globalThis.clearTimeout=()=>timer=null;
    UI.bindEscortButton(button,g);
    const e={pointerId:1,clientX:0,clientY:0,button:0,preventDefault(){throw Error('서랍 기본 동작 차단');}};
    events.pointerdown(e);events.pointermove({...e,clientY:12});events.pointerup(e);
    if(timer || calls.length) throw Error('스크롤 중 명령');
    events.pointerdown(e);events.pointerup(e);
    if(calls.length!==1) throw Error('탭 누락');
    button.id='v-escort';UI.syncEscortButton(button,g);
    if(button.textContent!=='자동━' || button.dataset.members!=='●●●▪') throw Error('횡대·잔량 표시');`);
});
test('출정 위치는 명령 주인 기준',()=>{
  const p=fresh();hire('knight');const guest={...p,id:'guest',guild:JSON.parse(JSON.stringify(p.guild))};
  G.S.players.set(guest.id,guest);outside(p);
  check(G.guildOrder(0,'escort',null,'front','boss',guest,G.S.world),'성 안 손님 출정');
  check(!G.escortParty(p) && G.guildMembers(G.escortParty(guest),guest)[0].escortOwnerId==='guest','출정 대원 소유자');
});
test('v088 기사 동굴 4층 시드 6 완주',()=>{
  const env=createGlobalObject();
  env.historicalEscortTargets=true;
  env.arguments=[root,'shortest','cave','4','6','3','5','knight','1','0','--passive'];
  const rows=[];env.print=line=>rows.push(JSON.parse(line));
  env.load(root+'/tools/v062-walk.js');
  check(rows[5]?.seed===6 && rows[5].clear && !rows[5].dead,'봉인 방 생존 및 계단 도달');
});
const errors=[];
for(const [label,run] of cases) {
  try {run();print('PASS '+label);}
  catch(error){errors.push(label+' — '+error);print('FAIL '+errors.at(-1)+' '+error.stack.split('\n').slice(1,3).join(' '));}
}
if(errors.length) throw Error(errors.join('\n'));

// Reuse the roaming hunter, gear and field populations from balance-sim. Measure actual HP writes.
if (['balance','baseline','no-cart'].includes(arguments[1])) {
  const baseline=arguments[1]==='baseline';
  if (baseline && !arguments[2]) throw Error('v1.57 game 경로 필요');
  const engineRoot=baseline ? arguments[2] : root;
  const env=createGlobalObject();
  env.root=engineRoot;
  env.baseline=baseline;
  env.noCart=arguments[1]==='no-cart';
  env.arguments=[engineRoot,'^west/zone[25]$','3','9','knight','roam','3','body','--gear=normal','--boss-hit'];
  env.eval(`const engineLoad=load;
    globalThis.load=path=>{
      if (!path.endsWith('/js/game.js')) return engineLoad(path);
      const source=readFile(path).replace('  window.GAME = {','  window.huntDoors=()=>Object.keys(D.NESTS).map(nestDoor);  window.GAME = {').replaceAll('m.hp -= amount;',\`
        if (globalThis.hitSample) {
          const key=src?.adventurer ? 'party' : src?.ref===S.p ? 'hero' : 'other';
          hitSample[key]+=Math.min(m.hp,amount);
        }
        m.hp -= amount;\`);
      (0,eval)(source);
    };`);
  let source=readEngine(root+'/tools/balance-sim.js')
    .replace('const huntLimit = 90;', 'const huntLimit = 180;')
    .replace('p.inv.red = p.inv.orange = 1;', `p.inv.red=p.inv.orange=0;
      p.inv.red=Math.max(0,Math.ceil((GAME.carrySlow()-GAME.weight())/D.POTIONS.red.w)-1);`)
    .replace('p.inv.red=1; p.inv.orange=boss && !huntBench ? 0 : 1;', '')
    .replace('const limit = place.side ? frontLimit : boss ? 180 : huntLimit;', 'const limit=1800;')
    .replace('if (pack && pack.members.every(m=>m.dead)) break;', 'if (!p.inv.red && p.hp<p.maxhp*.72 && !GAME.cartLedger()?.cart?.red) break;')
    .replace("GAME.depotOf().red=place.chief ? 27 : 24;", "GAME.depotOf().red=600;")
    .replace("['archer','knight','thrower']", "['knight','archer','thrower']")
    // Patrol two actual orc camps. After clearing one, walk to the next before engaging again.
    .replace('Math.hypot(p.x - m.homeX, p.y - m.homeY) <= 14','[D.NEWLANDS.west.zones[1],D.NEWLANDS.west.zones[4]].includes(m.hitPack)')
    .replace('let roomIndex = 0;', `let zoneIndex=place.id.endsWith('2') ? 1 : 4;
      let waypoint=null, restUntil=0, traveling=false, combatTime=0, lineTime=0;
      let roomIndex = 0;`)
    .replace('p.target = null;\n    const split', `p.target=null;
      const zone=D.NEWLANDS.west.zones[zoneIndex];
      if (waypoint && Math.hypot(p.x-waypoint[0],p.y-waypoint[1])<1) {
        waypoint=null;
        restUntil=S.t+2.5;
      }
      if (traveling && !waypoint && Math.hypot(p.x-zone.at[0],p.y-zone.at[1])<3) traveling=false;
      if (!traveling && !S.mons.some(m=>m.hitPack===zone && !m.dead)) {
        zoneIndex=zoneIndex===1 ? 4 : 1;
        traveling=true;
        waypoint=[44,108];
      }
      if (traveling) {
        const [x,y]=waypoint || D.NEWLANDS.west.zones[zoneIndex].at;
        const cart=GAME.cartLedger()?.cart;
        const missing=GAME.carrySlow()-GAME.weight();
        const needsSupply=D.GUILD.escortCart && cart?.red && p.inv.red<(p.inv.red+missing/D.POTIONS.red.w)*D.GUILD.escortCart.refillTriggerRatio;
        const loading=!waypoint && needsSupply && S.t<restUntil+cart.capacity/D.GUILD.escortCart.refillBatch;
        p.moveTo=S.t<restUntil || loading ? null : {x:x+.5,y:y+.5};
      }
      const split`)
    .replace('if (split && !m.minion)', 'if (traveling || m.hitPack!==zone) continue; if (split && !m.minion)')
    .replace('const taken = damage - damageBefore;', `const taken=damage-damageBefore;
      if (taken || S.mons.some(m=>!m.dead && (m.target===p || team.includes(m.target)) &&
        Math.hypot(m.x-p.x,m.y-p.y)<=Math.max(2,m.d.range))) combatTime+=dt;
      if (p.partyState?.activeFormation==='line') lineTime+=dt;`)
    .replace('frames++;', `if (frames+1===Math.round(huntLimit/dt)) {
        const time=(frames+1)*dt, interval=Math.ceil(D.STR.hold.every/dt-1e-9)*dt;
        const dps=damage/time, ledger=GAME.cartLedger()?.cart;
        globalThis.sample={time,dps,pressure:100*damage*interval/(combatTime*heal.red),
          roam:100*dps*interval/heal.red,combatTime,lineTime,allyDps:hitSample.party/time,
          share:100*hitSample.party/(hitSample.hero+hitSample.party || 1),pockets:escortPots,
          broken:(ledger?.broken || 0)+(p.settledCartBroken || 0),maxHit:100*peakHit};
      }
      frames++;`)
    .replace('const range = Math.hypot(p.x - m.x, p.y - m.y);', `const range=Math.hypot(p.x-m.x,p.y-m.y);
      if (huntDoors().some(([x,y])=>{
        const dx=m.x-p.x,dy=m.y-p.y;
        const f=Math.max(0,Math.min(1,((x-p.x)*dx+(y-p.y)*dy)/(range*range || 1)));
        return Math.hypot(x-p.x-f*dx,y-p.y-f*dy)<1.5;
      })) continue;`)
    .replace("const team = steppe && GAME.escortParty()", "const team = GAME.escortParty()")
    .replace('const p = setup(place, cls, lv, seed);',`const p=setup(place,cls,lv,seed);
      if (!baseline) GAME.dispatch({actorId:p.id,type:'formation',mode:trialMode});
      if (noCart) {
        const ledger=GAME.cartLedger(p);
        GAME.depotOf().red+=ledger.cart.red;
        delete ledger.cart;
      }
      globalThis.hitSample={hero:0,party:0,other:0};`);
  source=source.slice(0,source.indexOf('for (const place of places.filter'))+`
    for (const trialMode of baseline ? ['v157'] : noCart ? ['auto'] : ['column','wedge','line','auto']) {
      globalThis.trialMode=trialMode;
      const rows=[];
      for (let seed=1;seed<=3;seed++) {
        globalThis.sample=null;
        const result=trial(places.find(place=>place.id==='west/zone'+(seed===2 ? 5 : 2)),'knight',9,seed,false);
        rows.push({seed,...sample,minutes:result.elapsed/60,dead:result.death});

      }
      print(trialMode+' '+JSON.stringify(rows));
    }`;
  const results={};
  env.print=line=>{
    print(line);
    const split=line.indexOf(' ');
    results[line.slice(0,split)]=JSON.parse(line.slice(split+1));
  };
  env.eval(source);
  if (baseline || env.noCart) quit();
  const middle=(key,stat)=>results[key].map(row=>row[stat]).sort((a,b)=>a-b)[1];
  const misses=[];
  for (const [key,rows] of Object.entries(results)) {
    check(rows.length===3 && rows.every(row=>Math.abs(row.time-180)<.06),'180초 표본 '+key);
    check(rows.every(row=>row.maxHit<=12 && row.broken<=18),'피격·출정 상한 '+key);
    const pressure=middle(key,'pressure'),duration=middle(key,'minutes');
    if (!(pressure>=50 && pressure<=85)) misses.push(key+' 물약 압박률 '+pressure.toFixed(2)+'%');
    const roam=middle(key,'roam');
    if (!(roam>=28 && roam<=45)) misses.push(key+' 순회 압박 '+roam.toFixed(2)+'%');
    if (duration<10 || duration>20) misses.push(key+' 체류 '+duration.toFixed(2)+'분 이상');
    const diff=100*(middle(key,'dps')/middle('column','dps')-1);
    if (Math.abs(diff)>8) misses.push(key+' 초당 피격 편차 '+diff.toFixed(2)+'%');
    const output=100*(middle(key,'allyDps')/middle('wedge','allyDps')-1);
    if (key==='column' && Math.abs(output+5)>1.5 || key==='line' && Math.abs(output-8)>2)
      misses.push(key+' 동행 화력 편차 '+output.toFixed(2)+'%');
  }
  if (!(middle('line','dps')>middle('column','dps') && middle('column','dps')>middle('wedge','dps'))) misses.push('피격 위계');
  if (!results.auto.every(row=>row.lineTime>0)) misses.push('자동 횡대 전환');
  if (misses.length) throw Error('야외 허용 범위 미달 · '+misses.join(' · '));
}

if (arguments[1]==='walk') {
  const env=createGlobalObject();
  env.root=root;
  env.arguments=[root,'walk','normal','balanced','default','shortest','mine','5','6','3','11','knight','--observe'];
  // Add read-only cart sampling to the existing v090 walk observer in its isolated trial.
  const src=readEngine(root+'/tools/v090-party2.js')
    .replace('if (S.cave===c && c.floor===floor && GAME.escortParty()) for', `if (S.cave===c && c.floor===floor && c.bars.size) {
      partySample.sealed=(partySample.sealed||0)+1;
      const at=GAME.cartPoseOf(p,S.world);
      if (at && [...c.bars.keys()].some(id=>DUNGEON.contains(c.layout.rooms.find(r=>r.id===id),at.x,at.y)) && F.walkable(at.x,at.y))
        partySample.parked=(partySample.parked||0)+1;
    }
    if (S.cave===c && c.floor===floor && GAME.escortParty()) for`);
  const rows=[];
  env.print=line=>{ print(line); rows.push(JSON.parse(line)); };
  env.eval(src);
  check(rows.length===6 && rows.every(r=>r.clear && r.partySample.maxGap<=8 &&
    r.partySample.sealed>0 && r.partySample.sealed===r.partySample.parked),'광산 5층 완주·봉인 유지율·이격');
}
