// game/에서 jsc tools/v120-potion-data.js -- .
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');

G.newGame('knight');
let p=G.S.p;
check(p.lv===1 && p.race==='human' && G.carryMax()===50,'Lv1 인간 기사 무게 한도');
check(p.inv.orange===15 && p.inv.red+G.bagRedSpace()===467,'기본 주황 15병과 빨강 467병');
p.inv.orange=0;
check(p.inv.red+G.bagRedSpace()===500,'빨강만 채운 가방');
for (const [kind,hp,price,w,gap,hold,levels] of [
  ['red',6,2,.10,.20,.26,[6,7,8,10,11,12]],
  ['orange',20,8,.22,.32,.40,[20,24,28,32,36,40]]
]) {
  const pot=D.POTIONS[kind];
  check(pot.hp===hp && pot.price===price && pot.w===w && pot.minGap===gap && pot.hold===hold,kind+' 한 병');
  for (const [i,value] of levels.entries()) {
    p.up.conc=Math.min(3,i); p.cross={conc4:i>=4,conc5:i===5};
    check(G.potHeal(kind)===value,kind+' 농도 '+i);
  }
}
p.up.redMastery=1;
p.lv=18; check(G.potHeal('red')===12,'숙련 레벨 직전');
p.lv=19; check(G.potHeal('red')===13 && G.potHeal('orange')===40,'숙련은 빨강에만 적용');
for (const [level,price] of [80,76,70,70,70].entries()) {
  p.bld.shop=level; check(G.potPrice('orange',10)===price,'열 병 묶음 '+level);
}
const combo=D.ALCHEMY.combo;
check(combo.window===.9 && combo.need===4 && combo.rest===3.5 && combo.bonus.join()==='0,4,6,8','연타 콤보');
check(D.AUTO_POT.at===.38 && D.AUTO_POT.every===.65 && D.POTIONS.orange.hotShare===.25,'자동 음용·잔열');

p.up.conc=0; p.cross={}; p.up.redMastery=0; p.up.combo=3; p.hp=1; p.maxhp=100;
for (let i=1;i<=4;i++) {
  G.S.t+=.25;
  check(G.drink('red') && p.hp===1+6*i+(i===4 ? 8 : 0),'연속 음용 '+i);
}
check(close(p.chainRest-G.S.t,3.5),'콤보 휴식 시작');

p.hp=p.maxhp=100;
for (const [hp,held,want] of [[72,null,null],[71,null,'red'],[38,'red','red'],[37,'red','orange'],
    [54,'orange','orange'],[55,'orange','red']]) {
  p.hp=hp; p.inv.orange=1; check(potionResponse(p,held)===want,'봇 경계 '+hp);
}
p.reboundUntil=G.S.t+.5; check(potionResponse(p,'red')==='orange','받아넘기기');
p.inv.orange=0; check(potionResponse(p,'orange')==='red','주황 소진');

p=fresh(2); const a=hire('knight'), b=hire('archer'); b.race='beastfolk';
G.depotOf().orange=3;
check(G.guildOrder(0,'escort') && a.escortRed===18 && b.escortRed===14 &&
  a.escortOrange===2 && b.escortOrange===1 && G.depotOf().orange===0,'두 종족·창고 부족');
a.hp=1;
check(F.guildDrink(a,0,false)==='orange' && a.hp===21 && a.escortOrange===1,'위기용 주황');
a.hp=1; check(!F.guildDrink(a,.899,false) && F.guildDrink(a,.002,false)==='orange','대원 음용 간격');
G.saveGame(); check(G.readSave().v===16 && G.loadGame() && G.guildRecall(0),'저장 복원·동행 복귀');
check(G.depotOf().orange===1 && G.depotOf().red===64,'남은 물약 반납');

check(G.guildOrder(0,'gate','east'),'성문 배치');
const guard=G.guildGateMembers('east')[0];
check(guard.pots.red===20 && guard.pots.orange===1 && G.depotOf().orange===0,'성문 창고 차감');
check(G.guildRecall(0),'성문 복귀');
G.depotOf().orange=8;
check(G.guildOrder(0,'gate','east') && guard.pots.orange===2 && G.depotOf().orange===4,'성문 대원당 주황 두 병');

p=fresh(1,'peddler');
check(D.BOSS_BREW.limit===24 && D.BOSS_BREW.steamPerBottle===4 && G.enterCave('cave'),'비상약 원정');
p.inv.red=1; p.inv.orange=2; p.haul.steamReserve=96;
F.openDungeonFloor(5);
check(p.inv.red===22 && p.inv.orange===2 && p.haul.steamReserve===12,'합계 24병까지 보충');
F.openDungeonFloor(5);
check(p.inv.red===22 && p.haul.steamReserve===12,'재입장 중복 보충 방지');
print('v1.20 물약 수치·기사 적재량·봇 경계·동행 장부·비상약 상한 통과');
