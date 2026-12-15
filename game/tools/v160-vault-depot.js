// jsc tools/v160-vault-depot.js -- .
const root=arguments[0] || '.',readOriginal=readFile;
globalThis.readFile=(path,...args)=>{
  const data=readOriginal(path,...args);
  return path.endsWith('/js/game.js') ? data.replace('  window.GAME = {',
    '  window.boxTest={townStructure,raidDepot,guildResupply,guildStow,loadCart,tickDepotDonation,enterHomeland,homeChestAt,autoCartRefill,townBuildingCenter,toScreenRaw,stepToward,heroMoveSpeed};  window.GAME = {') : data;
};
load(root+'/tools/party-engine.js');
DATA.DEFENSE.noPotionLoot=false;   // v2.34n 물약 약탈은 기본 꺼짐 — 이 검사는 약탈 계산 자체를 본다
globalThis.readFile=readOriginal;
load(root+'/tools/png-alpha.js');
const B=boxTest;
const send=(type,op,fields={},actorId='local')=>G.dispatch(JSON.parse(JSON.stringify({type,op,actorId,...fields})));
const vault=(op,fields,id)=>send('vaultOp',op,fields,id);
const depot=(op,fields,id)=>send('depotSharedOp',op,fields,id);
const copy=value=>JSON.parse(JSON.stringify(value));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const go=(actor,id)=>{const {x,y}=G.townSpots().find(s=>s.id===id);Object.assign(actor,{x,y});};
function test(name,fn){fn();print('PASS '+name);}
test('소유권 · 정수 수량 · 공유와 격리',()=>{
  const p=fresh(),w=G.S.world;
  check(Object.hasOwn(p,'vault') && !Object.hasOwn(w,'vault') && Object.hasOwn(w,'depotShared') && !Object.hasOwn(p,'depotShared'),'소유자');
  check(Object.keys(w.depot).sort().join()==='orange,red','수조 키');
  const guest={...p,id:'guest',vault:G.freshVault(),inv:{...p.inv,red:15}};
  G.S.players.set(guest.id,guest);
  const prior=p.inv.red;
  check(!vault('putItem',{key:'red',count:.5},'guest'),'정수만');
  check(vault('putItem',{key:'red',count:5},'guest') && !p.vault.slots.length && p.inv.red===prior && guest.inv.red===10,'개인 격리');
  check(depot('donateItem',{key:'red',count:10},'guest') && depot('takeItem',{key:'red',count:10}) && p.inv.red===prior+10 && !guest.inv.red,'두 사람 입출고');
  p.res.ore=160000;p.mats.weapon=2;
  check(vault('putItem',{key:'ore',count:'all'}) && p.vault.slots.length===16 && p.vault.slots.every(e=>e.n===9999) && p.res.ore===16,'개인 묶음 상한');
  check(!vault('putItem',{key:'matWeapon'}) && vault('takeItem',{key:'ore',count:1}) && vault('putItem',{key:'ore',count:'all'}) && p.res.ore===16,'만석 묶음 병합');
  check(vault('takeItem',{key:'ore',count:'all'}) && !p.vault.slots.length && p.res.ore===160000,'빈 묶음 제거');
  p.res.ore=1000;
  check(depot('donateItem',{key:'ore',count:'all'}) && eq(w.depotShared.slots.map(e=>e.n),[999,1]),'공용 묶음 상한');
  outside(p);check(!vault('takeGold') && !depot('takeItem',{key:'ore'}),'성 밖 원격 접근 거절');
});
test('예비 장비 구매·강화·만석 맞교환',()=>{
  const p=fresh(); go(p,'spareChest');p.cross={ironWeapon:true,frostWeapon:true};
  p.gear.weapon.lv=5;F.refreshStats(p);const atk=p.atk;
  check(vault('storeGear',{slot:'weapon'}) && !p.gear.weapon && G.buyGear('weapon')==='ok','맡기고 구매');
  p.mats.weapon=2;G.S.world.seed=1;
  check(G.enhance('weapon')==='ok' && G.enhance('weapon')==='ok','+2 강화');
  const box=p.vault,uid=box.slots[0].uid;
  while (box.slots.length<G.vaultSlots(p)) box.slots.push({uid:box.nextUid++,k:'gear',slot:'weapon',cls:'archer',lv:0});
  check(!vault('storeGear',{slot:'armor'}) && !vault('equipGear',{uid:box.slots[1].uid}),'만석·직업 거절');
  check(vault('equipGear',{uid}) && p.atk===atk && p.gear.weapon.lv===5 && box.slots[0].lv===2 && box.slots[0].uid!==uid && box.slots.length===16,'맞교환·단조');
});
test('무게·비상금·야영지와 마차 총량',()=>{
  const p=fresh(),w=G.S.world;
  for(const key of ['jelly','fang','arrows','red']) {
    if (key==='arrows') p.arrows=10; else p.inv[key]=10;
    const before=G.weight(p),unit=(D.POTIONS[key] || D.LOOT[key] || D.ARROW).w;
    check(vault('putItem',{key,count:10}) && close(before-G.weight(p),10*unit),'즉시 무게 '+key);
  }
  p.inv.red=Math.floor((G.carryMax(p)-G.weight(p)-.51)/D.POTIONS.red.w);
  const free=G.carryMax(p)-G.weight(p);
  check(vault('takeItem',{key:'jelly',count:10}) && p.inv.jelly===Math.floor(free/D.LOOT.jelly.w) && G.weight(p)<=G.carryMax(p),'무게 한도');
  p.gold=110;p.wallDebt=10;check(vault('putGold',{count:100}),'예치');
  G.update(.05);check(p.gold===10 && p.wallDebt===10,'v2.34q 가진 돈으로는 외상 안 갚음');
  p.gold+=10;G.update(.05);check(p.gold===10 && !p.wallDebt,'새로 번 10G로 갚음');p.gold=0;
  w.well.autoBuy=true;w.depot.red=0;B.guildResupply({cls:'archer',name:'대원',pots:{red:0,orange:0}});
  check(p.vault.gold===100 && !p.gold && !p.wallDebt,'외상·자동구매');
  p.gold=10000;w.depot.red=500;hire('archer');check(G.guildOrder(0,'escort'),'출정');
  const land=D.WORLD_REGIONS.steppe;
  F.moveRegion('steppe',false,true,land.camp);p.regions.steppe.campFound=true;[p.x,p.y]=land.camp;
  p.inv.red=0;p.inv.jelly=2000;
  check(G.atEscortCamp(p) && G.weight(p)>G.carrySlow(p) && vault('putAllLoot') && G.weight(p)<G.carrySlow(p),'야영지 보관');
  p.x+=6;F.alignEscort(G.escortParty());F.updateEscort(.05);G.S.t+=2;
  const cart=G.cartLedger().cart;const sum=()=>p.inv.red+cart.red+w.depot.red+G.stored(p.vault,'red');
  const before=sum();check(B.autoCartRefill(p,w)===6 && p.inv.red===6 && sum()===before,'자동 보충 총량');
});
test('약탈 100회·함락·완파 중 개인 인출',()=>{
  const p=fresh(),w=G.S.world;
  go(p,'treasury');p.inv.jelly=8;
  check(vault('putGold',{count:100}) && vault('storeGear',{slot:'weapon'}) && depot('donateItem',{key:'jelly',count:7}),'초기 입고');
  const before=copy([p.vault,w.depotShared.slots,w.depotShared.gold]);
  w.depot.red=1000;
  for(let i=0;i<100;i++) B.raidDepot({depotInitialPts:1000,depotLootedPts:0});
  check(w.depot.red<1000,'실제 약탈');
  G.wallOf().hp=G.wallOf().innerWallHp=0;
  B.townStructure('treasury').state.hp=B.townStructure('depot').state.hp=0;
  G.S.sieges.push({mons:[{intruder:true,x:p.x,y:p.y}]});
  check(G.townUnderAttack() && eq(before,[p.vault,w.depotShared.slots,w.depotShared.gold]),'보관 손실 0');
  check(!depot('takeItem',{key:'jelly'}) && !depot('donateGold'),'잠금');
  G.S.sieges[0].mons[0].kind='goblin';
  p.gear.weapon={lv:1};
  check(vault('takeGold',{count:20}) && vault('equipGear',{uid:1}) && p.vault.slots[0].lv===1,'비상 맞교환');
  load(root+'/js/ui.js');
  check(UI.canOpenTab('vault'),'완파 중 탭');
});
test('보급 등급·시뮬레이션 일자·순기부·수리 기금',()=>{
  const p=fresh(),w=G.S.world,b=w.depotShared;
  for(const key of ['brave','matArmor','matWeapon','essence','blackIron','frostResin','mireAmber'])
    check(!depot('donateItem',{key}),key+' 제한');
  p.gear.weapon.lv=4;check(!depot('donateGear',{slot:'weapon'}),'+4 거절');
  for(let lv=0;lv<=3;lv++) {
    p.gear.weapon={lv};check(depot('donateGear',{slot:'weapon'}) && depot('takeGear',{uid:b.slots[0].uid}) && p.gear.weapon.lv===lv,'+0~3');
  }
  p.res.ore=100;
  const initial=p.renown;
  for(let i=0;i<20;i++) check(depot('donateItem',{key:'ore',count:25}) && depot('takeItem',{key:'ore',count:25}),'반복');
  check(p.renown-initial===2 && b.log.length===30,'명성 중복·장부 상한');
  check(depot('donateItem',{key:'ore',count:100}) && p.renown-initial===5,'일일 명성 상한');
  const guest={...p,id:'guest',gold:0,res:{...p.res}};G.S.players.set('guest',guest);
  check(depot('takeItem',{key:'ore',count:100},'guest') && guest.res.ore===75 && !b.gold,'무료 300점 부분 인출');
  guest.gold=4;
  check(depot('takeItem',{key:'ore',count:1},'guest') && b.gold===4 && guest.gold===0,'초과 비용');
  G.S.t+=1800;
  check(depot('takeItem',{key:'ore',count:1},'guest') && b.gold===4 && b.actors.guest.freeUsed===4,'새날');
  go(p,'guard');const structure=B.townStructure('treasury');structure.state.hp=structure.max-16;p.gold=1;
  check(G.orderTownRepair('treasury') && !p.gold && b.gold===3,'공동 수리비');
  const archer={...p,id:'bow',arrows:100,gold:1};G.S.players.set('bow',archer);
  check(depot('donateItem',{key:'arrows',count:100},'bow'),'화살 기부');
  const rec=b.actors.bow;rec.takenVal=rec.freeUsed=300;
  const fund=b.gold;
  for(let i=0;i<20;i++) check(depot('takeItem',{key:'arrows',count:1},'bow'),'화살 분할 인출');
  check(!archer.gold && b.gold===fund+1 && rec.takenVal===301,'화살 20발 누적 1점');
  check(!depot('takeItem',{key:'arrows',count:1},'bow'),'유료 한도 거절');
});
test('수조 전용 자동 보급 · 비번 대원 기부와 독립 시드',()=>{
  let calls=0;const r=rng(131);Math.random=()=>{calls++;return r();};
  G.newGame('knight');
  check(calls===2 * firstFieldCount() && G.S.mons.length===firstFieldCount() && firstFieldSnapshot(G.S.mons),'시드 131');
  const p=fresh(),w=G.S.world,a=hire('archer',16);
  p.arrows=10;check(depot('donateItem',{key:'red'}) && depot('donateItem',{key:'arrows'}) && depot('donateGear',{slot:'armor'}),'공용 재고');
  const before=copy(w.depotShared.slots);
  B.guildResupply(a);B.guildStow(a);B.loadCart({},[a],p,w);
  check(eq(before,w.depotShared.slots),'자동 보급 격리');
  const seed=w.seed, log=w.depotShared.log;
  G.S.t=89;B.tickDepotDonation(p,w);check(eq(before,w.depotShared.slots),'90초 전');
  G.S.t=90;B.tickDepotDonation(p,w);
  const e=w.depotShared.slots.at(-1);
  check(log.at(-1)[2]==='npc' && ['jelly','fang'].includes(e.id) && e.n>=1 && e.n<=(e.id==='jelly'?3:2) && seed===w.seed,'비번 기부·시드');
});
function walledWalk(p,members) {
  const w=G.S.world;
  [p.x,p.y]=D.FIELD1.spawn;w.depot.red=600;
  check(G.guildOrder(0,'escort'),'행렬 출발');
  let stuck=0;
  for (const [x,y] of [[(DATA.FIELD1.center+7.5),(DATA.FIELD1.center-0.5)],[(DATA.FIELD1.center+13.5),(DATA.FIELD1.center-0.5)],[(DATA.FIELD1.center+13.5),(DATA.FIELD1.center-2.8)]]) {
    for(let i=0;i<500 && Math.hypot(p.x-x,p.y-y)>.13;i++) {
      G.S.t+=.05;B.stepToward(p,x,y,B.heroMoveSpeed(p,w),.05,w);F.updateEscort(.05,p,w);
      const cart=G.cartPoseOf(p,w);check(cart && F.walkable(cart.x,cart.y),'마차 마당 보행');
      for(const a of members) {check(F.walkable(a.x,a.y),'동행 발판');stuck=Math.max(stuck,a.stuck);}
    }
    check(Math.hypot(p.x-x,p.y-y)<=.13,'궤짝 마당 접근');
  }
  check(stuck===0,'마당 최대 정체 '+stuck);
  G.guildRecall(0);
}
test('대장간 PNG 실제 알파 · 각 거점 · 본관 증축',()=>{
  const p=fresh(),s=G.townSpots().find(s=>s.id==='spareChest');go(p,s.id);
  check(eq(s.at,[32.5,16.2]) && F.walkable(s.x,s.y) && !vault('upgrade'),'보행 궤짝');
  const chest=pngAlpha(readOriginal(root+'/art/px/maze/common/chest_0.png','binary'));
  for(const [building,file,ax,ay] of [['shop','potion_shop_sw',101,184],['smithy','blacksmith_sw',107,196]]) {
    const b=B.townBuildingCenter(building), mask=pngAlpha(readOriginal(root+'/art/px/town/'+file+'.png','binary'));
    for(const phase of [0,.25,.5,.75]) {
      const origin=(spot,x,y)=>B.toScreenRaw(spot.x,spot.y).map((v,i)=>Math.round(v+phase)-(i?y:x));
      const [cx,cy]=origin(s,32,52),[bx,by]=origin(b,ax,ay);
      let overlap=0;chest.alpha.forEach((a,i)=>{const x=cx+i%chest.w-bx,y=cy+Math.floor(i/chest.w)-by;
        if (a && x>=0 && y>=0 && x<mask.w && y<mask.h && mask.alpha[y*mask.w+x]) overlap++;});
      check(!overlap,file+' '+overlap+'px');
    }
  }
  const team=['knight','archer','thrower'].map(cls=>hire(cls,9,'normal'));
  walledWalk(p,team);
  p.inv.jelly=10;p.inv.fang=6;
  check(vault('putAllLoot'),'재료 예치');go(p,'treasury');check(vault('upgrade') && p.vault.lv===2 && !p.vault.slots.length,'본관 증축과 비용');
  for(const id of ['steppe','plateau','waste','taiga','swamp']) {
    const land=D.WORLD_REGIONS[id];F.moveRegion(land.legacy?.id ?? id,false,true,land.camp);p.regions[id].campFound=true;[p.x,p.y]=land.camp;
    check(vault('putGold') && vault('takeGold') && !vault('upgrade'),id);
  }
  for(const home of Object.values(D.HOMELANDS).filter(h=>h.mode==='subzone')) {
    B.enterHomeland(home.id,B.homeChestAt(home),true);
    check(F.walkable(p.x,p.y) && G.atEscortCamp(p) && vault('putGold') && vault('takeGold') && !vault('upgrade'),home.id);
  }
});
test('v1~15 저장·무추가쓰기·RP1 정화',()=>{
  const p=fresh(),w=G.S.world,key='red-potion-save-v1';
  G.saveGame();const old=G.readSave();check(!('vault' in old) && !('depotShared' in old),'초기 키 생략');
  p.name='<검사>';G.S.t=2040;
  check(vault('putGold') && vault('storeGear',{slot:'weapon'}) && vault('putItem',{key:'red'}) && depot('donateItem',{key:'red'}),'저장 준비');
  check(w.depotShared.log.at(-1)[1]==='검사','이름 정화');
  const snapshot=()=>JSON.stringify([G.S.world.localActor.vault,G.S.world.depotShared]);
  const expect=snapshot(),backup=G.exportBackup();
  check(G.loadGame() && snapshot()===expect && G.S.t===2040,'저장 왕복·일자');
  G.replaceBackup(backup.code);check(backup.code.startsWith('RP1:') && snapshot()===expect,'RP1 왕복');
  const write=localStorage.setItem;
  for(let v=1;v<=15;v++) {
    write.call(localStorage,key,JSON.stringify({...old,v,townLayoutV:4}));
    let writes=0;localStorage.setItem=function(...args){writes++;write.apply(this,args);};
    check(G.loadGame() && G.loadGame() && writes===1 && eq(G.S.world.localActor.vault,G.freshVault()) && !G.S.world.depotShared.slots.length,'이행 v'+v);
    localStorage.setItem=write;
  }
});
