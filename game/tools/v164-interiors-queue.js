// jsc tools/v164-interiors-queue.js -- .
const root=arguments[0] || '.', originalRead=readFile;
load(root+'/tools/v202-monster-fixture.js');
globalThis.readFile=path=>{
  const source=originalRead(path);
  return path.endsWith('/js/game.js') ? source.replace('  window.GAME = {',`  window.R={
    trimRegionArt,roomTargets,findPath,townStructure,heroMoveSpeed,updateTownLife,beginOutbreak,
    get drops(){return drops;}, view(){[camX,camY]=toScreenRaw(DATA.FIELD1.center,DATA.FIELD1.center);VW=VH=3000;}
  };
  window.GAME = {`):source;
};
load(root+'/tools/party-engine.js');
globalThis.readFile=originalRead;
const action=(type,fields={})=>G.dispatch({type,actorId:'local',...fields});
const enter=id=>check(action('enterInterior',{id}),'입장 '+id);
const leave=()=>check(action('exitInterior'),'퇴장');
const snap=value=>JSON.stringify(value);
function hash(value) {
  let h=2166136261;
  for (const ch of snap(value)) h=Math.imul(h^ch.charCodeAt(0),16777619);
  return h>>>0;
}
let calls=0;
const seed=rng(131);Math.random=()=>{calls++;return seed();};
G.newGame('knight');
check(calls===2 * firstFieldCount() && G.S.mons.length===firstFieldCount() && firstFieldSnapshot(G.S.mons) &&
  hash(originalMonsterDefinitions(DATA.MONSTERS))===3540689066,'시드 131과 몬스터 정의');
const ids=Object.keys(D.INTERIORS), spots=['shopFront','alch','smith','guild','treasury','depot','inn'];
const shimUI=UI;
let menu;
function spyUI(){
  UI.openShop=(tab,b,page)=>{menu={tab,b,page};};UI.openInn=()=>{menu={tab:'inn'};};
  UI.openStages=()=>{menu={tab:'stages'};};UI.openTreasury=()=>{menu={tab:'ledger'};};
}
spyUI();
for (const [i,id] of ids.entries()) {
  const p=fresh(), spec=D.INTERIORS[id], spot=G.townSpots().find(s=>s.id===spots[i]);
  Object.assign(p,{x:spot.x,y:spot.y});menu=null;
  check(G.interact() && menu && !p.interior,id+' 야외 E');
  const [x,y]=spec.doorTrigger.map(n=>D.FIELD1.town.x0+n);
  p.x=x+.65;p.y=y;
  action('move',{x,y,enterInterior:id});
  for (let n=0;n<30 && !p.interior;n++) G.update(.05);
  check(p.interior?.id===id && close(p.x,spec.entry[0]),id+' 문 클릭 보행');
  if(id==='guild') G.guildOf().recruits.push({id:164,name:'물푸레',cls:'archer',hp:100,race:'human',wait:600});
  const targets=R.roomTargets(p).filter(t=>t.action);
  for (const t of targets) {
    const route=R.findPath(...spec.entry,t.x,t.y);
    check(route.length && Math.hypot(route.at(-1)[0]-t.x,route.at(-1)[1]-t.y)<=spec.interiorTalkR,id+' '+t.action+' 보행');
    [p.x,p.y]=route.at(-1);menu=null;
    const index=R.roomTargets(p).findIndex(a=>a.x===t.x && a.y===t.y && a.action===t.action);
    check(action('roomTarget',{index}),id+' 보조 조작');
    if(t.action==='chat') check(G.S.world.events.some(e=>e.message===t.line),'객원 담소');
    else check(menu?.tab===t.action && snap(menu.page)===snap(t.page),id+' 창구 '+t.action);
  }
  p.x=spec.npcX;p.y=3.5;menu=null;
  check(G.interact() && menu?.tab===spec.tab,id+' 카운터 E');
  const ui=UI;
  load(root+'/js/ui.js');spyUI();
  document.getElementById('shop').classList.contains=()=>true;
  menu=null;UI.toggleShop();check(menu?.tab===spec.tab,id+' B');globalThis.UI=ui;
  const exit=spec.exitMat;
  action('move',{x:exit[0]+.5,y:exit[2]+.4});
  for(let n=0;n<400 && p.interior;n++) G.update(.05);
  check(!p.interior && G.S.interiorLock===id && close(p.x,D.FIELD1.town.x0+spec.returnAt[0]) && close(p.y,D.FIELD1.town.x0+spec.returnAt[1]),id+' 매트 복귀');
  enter(id);check(action('recall') && !p.interior && !p.recallT,id+' 즉시 귀환');
  // Step out of the lock radius then walk across the threshold using keyboard axes.
  const sw=['shop','smithy','depot'].includes(id);
  p.x=x+(sw?0:1.3);p.y=y+(sw?1.3:0);G.update(.05);
  action('move',{directions:{w:true,[sw?'d':'a']:true}});
  for(let n=0;n<30 && !p.interior;n++) G.update(.05);
  action('move',{directions:{w:false,a:false,d:false}});
  check(p.interior?.id===id,id+' 문턱 보행 '+[p.x,p.y,x,y,p.moving,G.S.interiorLock,p.dead,p.castT]);leave();
}
{
  const p=fresh(),w=G.S.world;enter('inn');
  for(const [lv,gold,hp,cost,success] of [[1,20,1,0,true],[6,20,1,10,true],[6,2,1,0,true],[6,2,80,0,false]]) {
    Object.assign(p,{lv,gold,hp,mp:0,innRestUntilCd:0,trailUntil:0});
    const speed=R.heroMoveSpeed(p,w),visits=p.innVisits || 0;
    check(action('innRest')===success && p.gold===gold-cost,'약차 비용');
    if (!success) continue;
    check(p.hp===p.maxhp && p.mp===p.maxmp && p.trailUntil===w.t+15 && p.innRestUntilCd===w.t+30 &&
      p.innVisits===visits+1 && !action('innRest') && close(R.heroMoveSpeed(p,w),speed*1.25),'회복·속도·쿨타임');
    p.target={};check(close(R.heroMoveSpeed(p,w),speed),'교전 속도');p.target=null;
  }
  load(root+'/js/ui.js');document.getElementById('pane-inn').showModal=noop;
  Object.assign(p,{kills:234,potsUsed:45,settledCartBroken:17,passWins:6,renown:78,towerBest:{1:9},dungeons:{mine:{best:7}}});
  UI.openInn(p,w);
  for(const n of [234,45,17,6,78,9,7]) check(document.getElementById('inn-records').innerHTML.includes('<dd>'+n+'</dd>'),'기록 '+n);
  globalThis.UI=shimUI;leave();
}
{
  const p=fresh(),w=G.S.world;
  Object.assign(p.res,{blackIron:30,frostResin:30,mireAmber:50});
  enter('smithy');
  for(const op of ['forgeIron','forgeResin','forgeMire']) check(action(op,{slot:'weapon'}),'실내 단조 '+op);
  R.townStructure('inn').state.hp-=50;
  check(action('orderTownRepair',{key:'inn'}),'실내 수리');
  const job=R.townStructure('inn').state, left=job.repair;
  G.update(.05);check(close(job.repair,left-.05),'실시간 수리');
  leave();enter('treasury');check(G.canUseVault(p,w,'upgrade'),'실내 금고 확장 자격');leave();
  enter('bench');p.lv=29;p.up.redMastery=3;check(action('refinePotion') && p.up.redMastery===4,'실내 물약 정제');leave();
  enter('depot');check(action('upgradeWellFilter') && w.well.lotusFilter,'실내 우물 여과조');leave();
}
for(const cls of ['knight','peddler']) for(const siege of [false,true]) {
  const p=fresh(3,cls),w=G.S.world;
  for(const cls of ['knight','archer','peddler']) hire(cls);
  check(G.guildOrder(0,'escort'),'동행');const party=G.escortParty(), members=G.guildMembers(party);
  if(siege) G.startSiege([['ogre',(DATA.FIELD1.center+23),DATA.FIELD1.center]],{side:'east'});
  const ledger=G.cartLedger();ledger.cart={capacity:200,broken:3,red:150};ledger.cartAway=true;
  for(const id of ids) {
    enter(id);const before=snap(members.map(a=>[a.x,a.y,a.hp,a.escortRed]));
    G.update(.05);
    check(!G.cartPoseOf(p,w) && before===snap(members.map(a=>[a.x,a.y,a.hp,a.escortRed])),'주차와 대기 '+id);
    leave();const cart=G.cartPoseOf(p,w);
    check(ledger.cart.red===150 && ledger.cart.broken===3 && cart && F.walkable(cart.x,cart.y) && members.every(a=>F.walkable(a.x,a.y)),'행렬 복원 '+id);
  }
  action('escortCommand',{command:'hold'});const before=snap(members.map(a=>[a.x,a.y,a.escortHold]));
  enter('treasury');action('escortCommand',{command:'follow'});action('escortCommand',{command:'hold'});leave();
  check(before===snap(members.map(a=>[a.x,a.y,a.escortHold])),'야외 경계 위치');
}
{
  const p=fresh(),w=G.S.world,gate=G.wallOf().gates.east,g=F.castle().gates.east;
  enter('shop');
  const sg=G.startSiege([['ogre',g.x+8,g.y]],{side:'east'});
  check(G.S.interior.saved.mons.includes(sg.mons[0]) && !G.S.mons.includes(sg.mons[0]),'외부 공성 생성');
  const mob=sg.mons[0],start=mob.x,max=gate.hp;
  gate.peace=20;
  const initial=w.well.rRem;
  G.update(.05);
  check(close(gate.peace,19.95) && w.well.rRem!==initial,'실시간 성문·우물');
  for(let i=0;i<500 && gate.hp===max;i++) G.update(.05);
  check(start!==mob.x && gate.hp<max,'실내 체류 중 성문 타격');
  Object.assign(mob,{outerIntruder:true,x:(DATA.FIELD1.center+4),y:DATA.FIELD1.center});
  check(G.townUnderAttack() && !action('roomService'),'침입 중 거래 중지');
  for(const id of ['treasury','guild']) {leave();enter(id);check(action('roomService'),'긴급 창구 '+id);}
  const hp=p.hp;R.townStructure('guild').state.hp=0;G.update(.05);
  check(!p.interior && hp===p.hp && p.hitT>=1 && F.walkable(p.x,p.y),'건물 완파 안전 탈출');
  const css=readFile(root+'/css/style.css').split('#homeland-pill.room-exit')[1];
  check(css.includes('#f2b84b') && !/#[a-f][0-9a-f][0-4][0-9a-f][0-4][0-9a-f]/i.test(css),'실내 경보·여관 색상');
}
{
  const p=fresh();R.drops.push({x:DATA.FIELD1.center,y:DATA.FIELD1.center,kind:'gold',n:79,t:1});
  enter('smithy');Object.assign(p,{x:4.7,y:4.2});G.saveGame();
  const data=G.readSave(),code=G.exportBackup().code;
  check(snap(data.pos)===snap(G.S.interior.returnPos) && code.startsWith('RP1:'),'야외 저장 위치·백업');
  for(const load of [()=>G.loadGame(),()=>G.replaceBackup(code)]) {
    load();const a=G.S.world.localActor;
    check(a.interior?.id==='smithy' && close(a.x,4.7) && close(a.y,4.2),'실내 저장 왕복');
    leave();check(R.drops.some(d=>d.n===79),'야외 전리품');
  }
  delete data.interior;localStorage.setItem('red-potion-save-v1',snap(data));G.loadGame();
  check(!G.S.interior && snap([G.S.p.x,G.S.p.y])===snap(data.pos) && F.walkable(...data.pos),'구버전 복원');
  data.interior={id:'smithy',x:4,y:4};data.walls[1].town.smithy.hp=0;
  localStorage.setItem('red-potion-save-v1',snap(data));G.loadGame();
  check(!G.S.interior && !action('enterInterior',{id:'smithy'}) && snap([G.S.p.x,G.S.p.y])===snap(data.pos),'완파된 실내 저장 복원');
}
{
  const p=fresh();p.x=p.y=DATA.FIELD1.center;R.view();R.updateTownLife(.05);
  const life=G.S.townLife,ids=new Set(),old=new Map();let advanced=false;
  const worldSeed=G.S.world.seed, combatRandom=Math.random;
  Math.random=()=>{throw Error('행인 난수 격리');};
  const path=()=>snap(R.findPath((DATA.FIELD1.center+0.5),(DATA.FIELD1.center-0.5),(DATA.FIELD1.center+13.5),(DATA.FIELD1.center-0.5))),before=path();
  for(let i=0;i<2000;i++) {
    R.updateTownLife(.1);
    for(const a of life.walkers) {
      check(F.walkable(a.x,a.y),'행인 보행 '+[a.x,a.y]);
      if(a.ticket==null) continue;
      ids.add(life.ids[a.goal]);
      const rank=life.walkers.filter(b=>b.ticket!=null && b.ticket<a.ticket && b.goal===a.goal && b.queueLine===a.queueLine).length;
      if(old.get(a.ticket)>rank) advanced=true;
      old.set(a.ticket,rank);
    }
  }
  Math.random=combatRandom;check(worldSeed===G.S.world.seed,'월드 난수 보존');
  check(ids.size===10 && advanced && path()===before,'열 곳 대기·당겨 서기·주대로 '+[...ids]);
  R.beginOutbreak('cave');R.updateTownLife(.05);
  check(life.walkers.every(a=>a.ticket==null),'대기열 즉시 해산');
  for(let i=0;i<600;i++) R.updateTownLife(.05);
  check(life.walkers.every(a=>a.flee && a.hidden && life.doors.some(i=>a.node===life.stops[i])),'전원 대피');
  G.saveGame();check(!G.readSave().townLife,'행인 저장 제외');
}
{
  fresh();DIR8.setStyle('3d');let trims=0;
  const trim=DIR8.trimCache;DIR8.trimCache=(keep,party)=>{trims++;trim(keep,party);};
  R.trimRegionArt(G.S);
  for(const id of ids) {
    const count=trims;enter(id);R.trimRegionArt(G.S);R.trimRegionArt(G.S);
    leave();R.trimRegionArt(G.S);R.trimRegionArt(G.S);
    check(trims===count+2,id+' 입장·퇴장 첫 그리기만 캐시 정리');
  }
  DIR8.trimCache=trim;
}
print('v1.64 본관 7채·여관·동행·공성·저장·대기열·시드 검증 통과');
