// jsc tools/v095-cart.js -- .
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');
const node=id=>document.getElementById(id);
const dialog=node('cart-supply');
dialog.showModal=()=>{dialog.open=true;};
dialog.close=()=>{dialog.open=false;};
(0,eval)(readFile(root+'/js/ui.js').replace('  return ui;',
  '  ui.cartTest={bindCartControls,syncCart,profilePages}; return ui;'));
const {bindCartControls,syncCart,profilePages}=UI.cartTest;
bindCartControls(G);
const cart=()=>G.cartLedger()?.cart;
const depot=()=>G.depotOf();
const members=()=>G.guildOf().roster;
function total() {
  const p=G.S.p;
  return p.inv.red+p.potsUsed+depot().red+(cart()?.red || 0)+(p.cartOverflow || 0)+
    members().reduce((sum,a)=>sum+(a.pots?.red || 0)+(a.escortRed || 0),0);
}
function reopen() {
  G.saveGame(); check(G.loadGame(),'저장 다시 열기');
}
function click(id,delta) {
  const html=node('cart-rows').innerHTML;
  check(html.includes('data-cart-id="'+id+'" data-delta="'+delta+'"'),'보급 버튼 '+id+' '+delta);
  node('cart-rows').onclick({target:{closest:()=>({dataset:{cartId:String(id),delta:String(delta)}})}});
}
for (const [index,limit] of [300,450,600].entries()) {
  fresh(index+1,'peddler');
  Object.assign(depot(),{red:600,orange:0});
  check(G.enterCave('mine') && cart().red===limit && cart().capacity===limit,'출발 정량 '+limit);
  if (index<2) {
    check(G.guildUpgrade(),'확장');
    F.openDungeonFloor(3);
    check(!G.cartSupply('bag',-50) && G.cartCapacity(cart())===limit,'진행 중 원정의 정량');
    check(G.townReturn(),'귀환 시작'); F.updateRecall(2);
    check(!cart() && depot().red===600,'확장 후 반납');
    check(G.enterCave('mine') && cart().red===limit+150,'다음 출발부터 확장');
  }
}
{
  const p=fresh(3);
  Object.assign(depot(),{red:54,orange:0});
  hire('archer'); hire('peddler'); hire('knight');
  G.guildOrder(0,'escort'); G.enterCave('mine');
  check(!cart().red && members().every(a=>a.escortRed===18),'주머니만 채운 첫 원정');
  check(G.townReturn(),'조 귀환'); F.updateRecall(2);
  p.inv.red+=600;
  check(G.depotPut('red',600)===600,'성 창고에 600병 맡기기');
  outside(p); F.updateEscort(.05);
  check(cart().red===600 && !depot().red && members().every(a=>a.escortRed===18),'재출발 실적재 600');
}
for (const [stock,pockets,remaining] of [[21,[18,3,0],0],[65,[18,18,18],11]]) {
  fresh(3); depot().red=stock;
  hire('archer'); hire('peddler'); hire('knight');
  const before=total(); G.guildOrder(0,'escort');
  check(members().every((a,i)=>a.escortRed===pockets[i]) && cart().red===remaining &&
    depot().red===0 && total()===before,'창고 부족 '+stock);
}
for (const ending of ['귀환','사망']) {
  fresh(3);
  Object.assign(depot(),{red:600,orange:0});
  const id=hire('peddler').id; hire('archer'); hire('knight');
  const before=total();
  check(G.guildOrder(0,'escort') && cart().red===546 && members().every(a=>a.escortRed===18),'빈 주머니 세 개 먼저');
  check(profilePages(members()[0],'skills').includes('빨강 600병'),'길드 상세');
  G.enterCave('mine'); F.openDungeonFloor(3); UI.openCartSupply();
  check(dialog.open && node('cart-count').textContent.includes('546 / 600'),'보급 창 정량');
  const startBag=G.S.p.inv.red;
  click('bag',10); click('bag',50);
  check(cart().red===486 && G.S.p.inv.red===startBag+60,'묶음 받기');
  click('bag',-50); click('bag',-10);
  click('bag',-Infinity); check(cart().red===600 && !G.cartSupply('bag',-1),'정량까지 모두 싣기');
  click(id,-Infinity); check(members()[0].escortRed===18,'가득 찬 수레');
  click('bag',50); click(id,-Infinity); click(id,Infinity);
  check(members()[0].escortRed===18 && cart().red===550,'주머니 모두 싣고 받기');
  check(G.cartSupply(id,-50)===-18 && G.cartSupply(id,50)===18,'묶음 주머니 한도');
  const p=G.S.p;
  p.arrows+=Math.floor((G.carryMax()-G.weight()-D.POTIONS.red.w*3)/D.ARROW.w);
  const room=G.bagRedSpace();
  check(room>=3 && room<10,'가방 여유');
  click('bag',Infinity);
  check(cart().red===550-room && G.bagRedSpace()===0 && G.weight()<=G.carryMax()+1e-9,'묶음 가방 무게');
  click('bag',-50); check(cart().red===600-room,'되싣기');
  reopen(); reopen();
  check(total()===before && cart().red===600-room,'수백 병 저장·재개');
  F.openDungeonFloor(7); syncCart(G);
  check(!dialog.open && !G.cartSupply('bag',50) && !G.cartSupply('all'),'보스층 닫힘');
  depot().red=D.DEPOT.cap;
  const expected=before+D.DEPOT.cap, seller=members()[0], returned=cart().red+seller.escortRed;
  F.hurtAlly(seller,1e5);
  check(!cart() && seller.pots.red===returned && total()===expected,'부상 때 만석 반납 보관');
  reopen();
  if (ending==='사망') {
    F.hurtPlayer(1e5,F.spawnMon('wolf',G.S.p.x+1,G.S.p.y),true);
    check(G.S.p.dead,'사망'); G.respawn();
  } else { check(G.townReturn(),'귀환'); F.updateRecall(2); }
  check(G.guildRecall(0) && total()===expected,'부상 후 '+ending+'·조 복귀');
  reopen();
  G.S.p.arrows=0; G.S.p.up.bag=3; // 두 번에 걸쳐 600병을 들 가방
  check(G.depotTake('red',200)===200 && depot().red===D.DEPOT.cap && members()[0].pots.red===returned-200,'보관분 일부 반납');
  check(G.depotTake('red',400)===400 && members()[0].pots.red===Math.max(0,returned-600) && total()===expected,'다시 생긴 자리');
}
for (const hero of [true,false]) {
  fresh(1,hero?'peddler':'knight');
  if (!hero) { hire('peddler'); G.guildOrder(0,'escort'); }
  G.enterCave('cave'); G.saveGame();
  const old=G.readSave(), ledger=hero?old.haul:old.guild.parties[0].mission;
  old.depot.red+=ledger.cart.red-24; ledger.cart={red:24};
  const raw=JSON.stringify(old); localStorage.setItem('red-potion-save-v1',raw);
  check(G.loadGame() && cart().red===24 && G.cartCapacity(cart())===24,'옛 원정 적재량');
  const sum=total(); reopen();
  check(cart().red===24 && total()===sum,'옛 원정 중복 적재 없음');
}
{
  fresh(3,'peddler');
  Object.assign(depot(),{red:600,orange:0}); G.enterCave('mine');
  const size=()=>localStorage.getItem('red-potion-save-v1').length;
  G.saveGame(); const full=size();
  const saved=G.readSave(); const sample=JSON.stringify(saved);
  saved.haul.cart={red:24};
  const added=sample.length-JSON.stringify(saved).length;
  check(added>0 && added<=32,'수량을 수백 병으로 늘려도 장부 크기는 일정');
  print('동일 저장에서 옛 수레 대비 JSON 길이 차 '+added+'자 · 현재 '+full+'자');
  depot().red=D.DEPOT.cap; const expected=total();
  check(G.townReturn(),'단독 귀환'); F.updateRecall(2); reopen();
  check(G.S.p.cartOverflow===600 && total()===expected,'단독 만석 보관 600');
  G.S.p.up.bag=3;
  G.depotTake('red',150); reopen(); G.depotTake('red',450);
  check(!G.S.p.cartOverflow && depot().red===D.DEPOT.cap && total()===expected,'단독 보관분 2회 인출');
}
{
  G.newGame('peddler'); syncCart(G);
  check(!node('cart-hud-hint').hidden && node('cart-hud-hint').textContent.includes('창고에 물약을 맡기면'),'새 게임 HUD');
  G.unlockStage(2,true); G.enterCave('cave'); F.openDungeonFloor(3); UI.openCartSupply();
  check(!cart().red && !node('cart-hint').hidden && node('cart-hint').textContent===node('cart-hud-hint').textContent,'빈 수레 보급 창 안내');
  fresh(3); const a=hire('knight'), sum=total();
  G.guildOrder(0,'escort'); G.enterCave('cave'); F.openDungeonFloor(3); syncCart(G);
  check(a.escortRed===18 && cart()?.capacity===120 && cart().red===46 && G.cartLedger().sharp===false &&
    G.canSupply() && node('cart-hud-hint').hidden && total()===sum,'약장수 없는 조');
}
print('v0.95 통과 · 길드 단계·재출발·부상·귀환·사망·만석·옛 저장·묶음 보급·빈 수레 안내');
