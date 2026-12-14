// v1.16 범위 규칙과 직업 설명을 반영한 고정 표본.
// jsc tools/v082-peddler.js -- .
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');

function checkCartDamage(levels,grade) {
  const peaks=[0,0,0,0], team=['peddler','crossbow','archer'];
  for (const lv of levels) for (const cls of Object.keys(D.CLASSES)) for (const dense of [false,true]) {
    const solo=measure(cls,0,dense,false,[],lv,grade);
    for (const flag of [false,true]) {
      const baseline=flag ? measure(cls,0,dense,true,[],lv,grade) : solo;
      for (let n=1;n<=3;n++) {
        const ratio=(measure(cls,n,dense,flag,team,lv,grade)-baseline)/solo;
        check(ratio>0 && ratio<=D.GUILD.escort.caps[n],cls+' '+n+'명 손질 포함 화력 '+ratio);
        peaks[n]=Math.max(peaks[n],ratio);
      }
    }
  }
  print('60초 '+grade+' Lv'+levels.join('·')+' 손질 포함 최대 '+peaks.slice(1).map(n=>(n*100).toFixed(2)+'%').join(' / '));
}
checkCartDamage([9],'hero');
checkCartDamage([5,18],'normal');

const mission=()=>G.escortParty()?.mission;
const cargo=()=>mission()?.cart?.red || 0;
function bottles(drunk=0) {
  return G.depotOf().red+cargo()+G.S.p.inv.red+drunk+G.S.p.potsUsed+
    G.guildOf().roster.reduce((n,a)=>n+(a.pots?.red||0)+(a.escortRed||0),0);
}
function depart(team,stock=64) {
  fresh(); G.depotOf().red=stock; G.depotOf().orange=0; G.S.p.inv.red=10;
  const members=team.map(cls=>hire(cls));
  check(G.guildOrder(0,'escort'),'동행 출발');
  return members;
}
check(Object.keys(D.CLASSES).length===10 && D.CLASSES.peddler && Object.keys(D.GUILD.classes).length===10,'주인공 10·길드 10');
check(D.GUILD.classes.peddler.line==='앞줄' && !D.GUILD.classes.peddler.wall,'약장수 앞줄');
for (const stock of [0,11,27,64]) {
  const members=depart(['peddler','peddler','knight'],stock);
  check(members.every((a,i)=>a.escortRed===Math.max(0,Math.min(18,stock-18*i))),'주머니 우선 지급');
  check(cargo()===Math.max(0,Math.min(G.cartCapacity(),stock-54)) && G.depotOf().red===Math.max(0,stock-54-G.cartCapacity()),'수레 한 대·재고 부족');
  check(bottles()===stock+10 && G.depotOf().orange===0,'출발 장부·주황 재고 없음');
}
{
  fresh(); const first=hire('knight'), seller=hire('peddler');
  G.depotOf().red=2; seller.pots={red:38,orange:0}; const sum=bottles();
  check(G.guildOrder(0,'escort') && first.escortRed===18 && seller.escortRed===18 && cargo()===4 &&
    sum===bottles(),'뒤 대원이 보관한 병도 전원 주머니부터');
}
// All endings start from the same saved allocation. Reload twice before settling.
for (const ending of ['복귀','귀환','사망','부상','부상 뒤 사망','창고 만석']) {
  let [seller,guard]=depart(['peddler','knight']);
  let p=G.S.p;
  const expected=bottles();
  check(close(G.sharpenedAttack(),p.atk*1.08) && !G.canSupply(),'출발 때 손질·성 보급 금지');
  G.enterCave('cave');
  check(!G.canSupply() && !G.cartSupply('bag',1),'일반 층 금지');
  seller.hp=guard.hp=1;
  check(F.guildDrink(seller,2,false)==='red' && F.guildDrink(guard,2,false)==='red' && cargo()===28,'교전 중 자기 주머니');
  p.hp--; check(G.drink('red') && bottles(2)===expected,'주인공 한 병');
  F.openDungeonFloor(3);
  const base=p.atk;
  F.refreshStats(); F.refreshStats(); check(p.atk===base && close(G.sharpenedAttack(),base*1.08),'재계산 비중첩');
  G.switchClass('lancer'); check(close(G.sharpenedAttack(),p.atk*1.08),'직업 변경 유지');
  check(G.cartSupply(seller.id,1)===1 && !G.cartSupply(seller.id,1),'대원 18병 한도');
  check(G.cartSupply(seller.id,-1)===-1 && G.cartSupply('bag',-1)===-1 && G.cartSupply('bag',1)===1,'빈자리로 되싣기');
  const foe=F.spawnMon('wolf',p.x+1,p.y); foe.target=p;
  check(!G.canSupply() && !G.cartSupply('all'),'쉼터 교전 차단'); foe.dead=true;
  // Leave space for exactly one red bottle by loading arrows of their actual weight.
  p.arrows=Math.floor((G.carryMax()-G.weight()+p.arrows*D.ARROW.w-D.POTIONS.red.w)/D.ARROW.w);
  while (G.bagRedSpace()>1) p.arrows++;
  check(G.bagRedSpace()===1,'가방 여유 1병');
  check(G.cartSupply('all')===3 && seller.escortRed===18 && guard.escortRed===18 && p.inv.red===10 && cargo()===25,'모두 채우기·무게');
  check(!G.cartSupply('bag',1) && G.weight()<=G.carryMax()+1e-9,'무게 초과 거절');
  check(G.cartSupply('bag',-1)===-1 && G.cartSupply('bag',1)===1,'가방 되싣기');
  G.saveGame();
  for(let i=0;i<2;i++) {
    check(G.loadGame() && cargo()===25 && bottles(2)===expected && G.canSupply(),'저장 재개 장부');
    p=G.S.p; [seller,guard]=G.guildMembers(G.escortParty());
    check(close(G.sharpenedAttack(),p.atk*1.08),'저장 손질');
  }
  let total=expected;
  if (ending==='창고 만석') {
    const room=D.DEPOT.cap-G.depotPts();
    G.depotOf().red+=room; total+=room;
  }
  if (ending.startsWith('부상') || ending==='창고 만석') {
    F.hurtAlly(seller,seller.hp+100);
    check(!mission().cart && !G.escortParty().ids.includes(seller.id) && !G.canSupply(),'부상 정산');
    check(G.depotOf().red===(ending==='창고 만석' ? D.DEPOT.cap : 43) && guard.escortRed===18,'부상 직후 항목별 장부');
    if (ending==='창고 만석') check(seller.pots.red===43 && G.depotPts()===D.DEPOT.cap,'초과분 43병 보관');
    F.openDungeonFloor(4); F.openDungeonFloor(3);
    check(!mission().sharp,'다음 쉼터에서 손질 만료');
    if (ending==='부상 뒤 사망') {
      F.hurtPlayer(p.hp+100,foe,true); check(p.dead,'부상 후 사망'); G.respawn();
    } else { check(G.townReturn(),'부상 후 귀환'); F.updateRecall(2); }
    check(G.guildRecall(0),'부상 후 조 복귀');
  } else if (ending==='사망') {
    F.hurtPlayer(p.hp+100,foe,true);
    check(p.dead && !mission().cart && !mission().sharp && bottles(2)===total,'사망 즉시 정산');
    G.respawn(); F.updateEscort(.05);
  } else if (ending==='귀환') {
    check(G.townReturn(),'귀환 시작'); F.updateRecall(2); F.updateEscort(.05);
  } else {
    G.exitCave();
    // Cross the castle boundary and recall the team after the walk home.
    F.updateEscort(.05); [p.x,p.y]=D.FIELD1.spawn; F.updateEscort(.05);
    check(!mission().cart && !mission().sharp,'걸어서 귀성');
    check(G.guildRecall(0),'조 복귀');
  }
  const finalDepot=ending==='창고 만석' ? D.DEPOT.cap : mission() ? 25 : 61;
  const remaining=G.guildOf().roster.reduce((n,a)=>n+(a.escortRed||0)+(a.pots?.red||0),0);
  check(G.depotOf().red===finalDepot && remaining===total-finalDepot-13 && p.inv.red===10 && p.potsUsed===1,'항목별 끝 장부 '+ending);
  check(!cargo() && !mission()?.sharp && bottles(2)===total,'끝 장부 '+ending);
  G.saveGame(); G.loadGame();
  check(bottles(2)===total && !cargo(),'정산 뒤 저장 '+ending);
  print(ending+' 빨강 합계 '+total+'병 (마신 병 3 포함)');
}
{
  const [a,b]=depart(['peddler','knight'],38);
  a.hp=b.hp=1; F.guildDrink(a,2,false); F.guildDrink(b,2,false);
  G.enterCave('cave'); F.openDungeonFloor(3);
  check(G.cartSupply('all')===2 && G.S.p.inv.red===10 && a.escortRed===18 && b.escortRed===18,'2병 모두 주머니 먼저');
  F.openDungeonFloor(5);
  const p=G.S.p, at=F.cartPose(); p.x+=2;
  check(!G.canSupply() && !G.cartSupply('bag',-1) && at.x===G.S.cave.layout.entry[0] && at.y===G.S.cave.layout.entry[1] &&
    F.cartPose().x===at.x,'보스 입구 정차·보급 금지');
}
{
  const [a]=depart(['peddler']); const total=bottles();
  check(G.guildRecall(0) && !G.escortParty() && bottles()===total,'성에서 즉시 조 복귀');
  G.guildOrder(0,'escort'); G.enterCave('mine'); F.openDungeonFloor(6);
  check(G.canSupply(),'7층 던전의 6층 쉼터');
  F.hurtAlly(a,1e5);
  check(!G.escortParty() && !F.cartPose() && bottles()===total,'마지막 동행 부상');
}
{
  depart(['peddler','archer']); const p=G.S.p;
  const region=D.worldRegion('steppe'); G.setSteppeTest(true); p.regions.steppe.arrived=true;
  F.moveRegion('steppe',false,true,region.camp);
  check(!G.canSupply(),'발견 전 야영지');
  F.updateWorldPaths(); F.updateEscort(.05);
  check(G.canSupply() && mission().sharp,'발견한 야영지'); p.x+=2;
  check(!G.canSupply(),'한적한 들판 차단'); p.x-=2;
  p.target=F.spawnMon('wolf',p.x+1,p.y);
  check(!G.canSupply(),'야영지 교전 차단');
  const before=bottles();
  F.hurtPlayer(p.hp+100,p.target,true); G.respawn(); F.updateEscort(.05);
  check(!mission().cart && !mission().sharp && bottles()===before,'성 밖 부활로 재적재 불가');
  check(G.S.region==='steppe' && p.x===region.camp[0] && p.y===region.camp[1],'발견한 현지 야영지에서 부활');
  check(G.townReturn(),'본성 귀환'); F.updateRecall(2);
  outside(p); F.updateEscort(.05);
  check(cargo()===28 && mission().sharp && bottles()===before,'다음 성 출발 정산·재적재');

}
{
  const [a]=depart(['peddler']); const p=G.S.p;
  G.enterCave('cave'); F.updateEscort(.01);
  const c=G.S.cave, r=c.layout.rooms.find(z=>z.type==='hall'), cart=F.cartPose();
  check(cart && !('hp' in cart) && F.walkable(cart.x,cart.y) && !F.mazeTargetPresent(cart) &&
    F.mazeMembers().length===1 && F.mazeMembers()[0]===a,'충돌·적 표적·인원에서 제외');
  [p.x,p.y]=r.center.map(n=>n+.5); a.x=p.x; a.y=p.y;
  check(!DUNGEON.contains(r,cart.x,cart.y) && F.closeHall(c,r,c.progress.floors[c.floor]) && c.bars.has(r.id),'수레가 밖에 있어도 문 닫힘');
  const parked=F.cartPose();
  check(parked && DUNGEON.contains(r,parked.x,parked.y) && F.walkable(parked.x,parked.y),'닫힌 방 안 수레 주차');
}
{
  const [a]=depart(['peddler']); G.enterCave('cave');
  for (let i=0;i<18;i++) { a.hp=1; check(F.guildDrink(a,2,false)==='red','주머니 18회 음용'); }
  a.hp=1;
  check(!F.guildDrink(a,2,false) && a.escortRed===0 && cargo()===46,'빈 주머니에서 수레 음용 금지');
}
for (const duty of ['gate','nest','wall']) {
  fresh(); const a=hire('peddler');
  if (duty==='wall') check(!G.guildPost(0,a.id),'성벽 원거리 전용');
  else check(G.guildOrder(0,duty,duty==='gate'?'east':'cave'),'일반 임무 배치');
  check(!mission() && !F.cartPose() && G.sharpenedAttack()===G.S.p.atk && !G.canSupply(),'동행 밖 효과 없음 '+duty);
}
{
  const [a]=depart(['peddler']); outside(G.S.p); a.x=G.S.p.x; a.y=G.S.p.y;
  const foes=[1,2.7,5].map(d=>F.spawnMon('wolf',a.x+d,a.y)); foes.forEach(m=>m.hp=m.max=1000);
  const positions=foes.map(m=>[m.x,m.y]);
  G.setPartyBehavior(a,'together',35,0,'ready');
  foes[1].x=a.x+1.4; positions[1][0]=foes[1].x;
  const attack=()=>F.guildAttack(a,foes,.01,false,false,null,1,foes[0]);
  attack(); check(a.escortSkills.button1===22 && close(F.guildAction.get(a).windup-G.S.t,.25),'동행 달이기 예고·재사용');
  G.S.t+=.24; attack(); check(foes.every(m=>m.hp===1000),'예고 중 무피해');
  G.S.t+=.01; attack(); check(foes[0].hp<1000 && foes[1].hp<1000 && foes[2].hp===1000,'대상 주변 1회 타격');
  const after=foes.map(m=>m.hp); attack();
  check(foes.every((m,i)=>m.x===positions[i][0] && m.y===positions[i][1] && m.hp===after[i]),'밀치기·중복 타격 없음');
}
{
  depart(['archer','knight','thrower']); G.saveGame();
  const d=G.readSave();
  const saved=d.guild.parties[0].mission;
  check(saved.cart.red===10 && saved.cart.capacity===120 && saved.sharp===false,'기본 마차 저장 형식');
  // Reconstruct the pre-cart save used by the migration round trip below.
  d.depot.red+=saved.cart.red;
  delete saved.cart; delete saved.sharp;
  localStorage.setItem('red-potion-save-v1',JSON.stringify(d));
  for (let i=0;i<2;i++) check(G.loadGame() && !G.canSupply() && !F.cartPose() && G.sharpenedAttack()===G.S.p.atk && G.depotOf().red===10,'v14 옛 동행 호환');
}

{
  const [a,b]=depart(['peddler','knight']); G.enterCave('cave'); F.openDungeonFloor(3);
  const node=id=>document.getElementById(id), dialog=node('cart-supply');
  dialog.showModal=()=>{dialog.open=true;}; dialog.close=()=>{dialog.open=false;};
  const source=readFile(root+'/js/ui.js').replace('  return ui;',
    '  ui.cartTest={bindCartControls,syncCart,profilePages}; return ui;');
  (0,eval)(source);
  const {bindCartControls,syncCart,profilePages}=UI.cartTest;
  check(profilePages(a,'skills').includes('수레: 빨강 600병 · 쉼터 보급 · 손질'),'길드 스킬 줄');
  bindCartControls(G); syncCart(G); node('s-cart').onclick();
  check(dialog.open && !node('s-cart').hidden && !node('s-sharp').hidden && node('cart-count').textContent.includes('28 / 600') &&
    [a.name,b.name,'주인공 가방'].every(n=>node('cart-rows').innerHTML.includes(n)),'HUD·보급 창');
  node('cart-rows').onclick({target:{closest:()=>({dataset:{cartId:'bag',delta:1}})}});
  check(cargo()===27,'가방 + 버튼');
  node('cart-fill').onclick(); check(cargo()===0 && node('cart-fill').disabled,'모두 채우기 버튼');
  F.openDungeonFloor(4); syncCart(G); check(!dialog.open && node('s-cart').hidden,'이동 뒤 창 닫힘');
}

// v1.20 물약 수치·동행 보급·봇 전환을 적용한 동일 시드 기록.
// Compare complete JSON records against recorded v0.93 output (FNV-1a, including newlines).
for (const [count,options,golden] of [[0,[],895418709],[3,[],2669162009],[3,['--passive'],2669162009]]) {
  const env=createGlobalObject(); env.root=root; env.historicalEscortTargets=true; env.argv=[root,'shortest','cave','4','3',String(count),'--no-q',...options];
  const digest=env.eval(`
    let hash=2166136261;
    const capture=line=>{for (const ch of line+'\\n') hash=Math.imul(hash^ch.charCodeAt(0),16777619);};
    Function('arguments','print',readFile(root+'/tools/v062-walk.js'))(argv,capture);
    hash>>>0;
  `);
  check(digest===golden,'v0.93 걷기 출력 '+count+'명 '+options.join(' '));
}

load(root+'/tools/gfx-engine.js');
const preview=boot('high');
preview.eval(`
  window.gfxPreview=true; PIXEL_ENV.whenReady=()=>Promise.resolve(); Math.random=rng(82);
  const dialog=document.getElementById('cart-supply');
  dialog.showModal=()=>{dialog.open=true;}; dialog.close=()=>{dialog.open=false;};
  (0,eval)(readFile(root+'/js/ui.js'));
  UI.syncClass=()=>{}; UI.update=()=>{};
  localStorage.setItem('red-potion-save-v1','원본');
`);
for (const name of ['cart','cartWalk']) {
  preview.eval("globalThis.ready=false;globalThis.problem=null; GAME.gfx.demo('"+name+"').then(()=>ready=true,e=>problem=String(e)+' '+e.stack)");
  drainMicrotasks();
  check(preview.eval('ready'),name+' 데모 '+preview.eval('problem'));
  check(preview.eval("GAME.escortParty().mission.cart.red===300 && localStorage.getItem('red-potion-save-v1')==='원본'"),'데모와 본 저장 분리');
  if (name==='cart') check(preview.eval("document.getElementById('cart-supply').open && GAME.canSupply() && document.getElementById('cart-count').textContent.includes('300 / 300') && ['솔담','+10','+50','모두'].every(text=>document.getElementById('cart-rows').innerHTML.includes(text))"),'쉼터 미리보기');
  else check(preview.eval("GAME.S.cave.layout.maze && GAME.S.cartTrail.trail.length>6 && GAME.S.cartTrail.trail.every(p=>fightTest.walkable(p.x,p.y))"),'복도의 실제 발자국');
}
print('v0.82 통과 · 보급·손질·부상·정산·저장·공격·문턱·야영지·화면 경로·데모 2곳·v0.81 걷기 대조');
