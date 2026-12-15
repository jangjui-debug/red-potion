// jsc tools/v234q-cx13.js -- .
// v2.34q 코덱스 13차 지적: 후유증 저장 시각 · 같은 침공 한 번 정산(응급 복구비·연승) · 외상은 새 수입에서만 · 토벌 시각 · 상자 보너스 그 문에
const root=arguments[0] || '.';
const rawRead=readFile;
globalThis.readFile=path=>{
  if(!path.endsWith('/js/game.js'))return rawRead(path);
  return rawRead(path).replace('  window.GAME = {','  window.Q={recordDefenseSummary,defenseStats,makeFront,tickAftermath,addSiegeChest};\n  window.GAME = {');
};
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
let w=enter(2),p=w.localActor;
const wall=()=>G.wallOf(1,w);
function fight(side,pct,how='win',extra={}){
  const sg=Q.makeFront(side);Object.assign(sg,extra);
  wall().gates[side].hp=Math.round(G.gateMax(wall(),side)*pct);
  Q.defenseStats(sg).chest=false;
  Q.recordDefenseSummary(w,sg,how);
  w.sieges.splice(w.sieges.indexOf(sg),1);
  return w.lastDefenseLog[0];
}
// 1 연합 침공 내성 함락: 응급 복구비는 한 번
p.gold=400;p.wallDebt=0;
const inv={id:'cx13-a',kind:'coalition'};
fight('east',0,'lose',{sanctumFallen:true,invaded:true,invasion:inv});
fight('west',0,'lose',{sanctumFallen:true,invaded:true,invasion:inv});
ok(p.gold===340 && p.wallDebt===120,'복구비 한 번 '+p.gold+'/'+p.wallDebt);
// 2 외상은 가진 돈에서 안 빠지고 새로 번 골드에서만
G.update(.016);G.update(.016);
ok(p.gold===340 && p.wallDebt===120,'다음 틱에 전액 상환 안 함 '+p.gold+'/'+p.wallDebt);
p.gold+=50;G.update(.016);
ok(p.gold===340 && p.wallDebt===70,'새 수입 50G로 갚음 '+p.gold+'/'+p.wallDebt);
p.gold-=40;G.update(.016);p.gold+=10;G.update(.016);
ok(p.gold===300 && p.wallDebt===60,'쓰고 나서 번 10G만 '+p.gold+'/'+p.wallDebt);
// 3 연승: 같은 침공 두 문 철벽 → +1 한 번, 결사항전 반감도 한 번
wall().after=null;wall().streak=0;
const inv2={id:'cx13-b',kind:'coalition'};
fight('east',.95,'win',{invasion:inv2});fight('west',.95,'win',{invasion:inv2});
ok(wall().streak===1,'두 문 철벽 → 1연승 '+wall().streak);
wall().streak=5;w.lastStand={active:false,timed:true,sides:[]};
const inv3={id:'cx13-c',kind:'coalition'};
fight('east',.95,'lastStandWin',{invasion:inv3});fight('west',.95,'lastStandWin',{invasion:inv3});
ok(wall().streak===2,'결사항전 반감 한 번 5→'+wall().streak);
// 같은 침공에서 한 문은 철벽, 한 문은 돌파 → 나쁜 쪽
wall().streak=3;const inv4={id:'cx13-d',kind:'coalition'};
fight('east',.95,'win',{invasion:inv4});fight('west',.1,'lose',{invaded:true,invasion:inv4});
ok(wall().streak===2,'철벽+돌파 → 나쁜 쪽 3→'+wall().streak);
// 4 토벌 시각: 후유증 전에 무너뜨린 거점은 수습 못 함
wall().after=null;
const camp=w.fieldHorde.camps.find(c=>c.side==='west');
camp.fallUntil=w.t+200;camp.fellAt=w.t-50;
wall().after={step:2,side:'west',until:w.t+90,at:w.t};
Q.tickAftermath(w);ok(G.aftermathOf(w)?.step===2,'먼저 무너진 거점으로는 수습 안 됨');
camp.fellAt=w.t+1;Q.tickAftermath(w);ok(!G.aftermathOf(w),'후유증 뒤 토벌 → 수습');
camp.fallUntil=null;delete camp.fellAt;
// 5 상자 보너스는 그 문 상자에
wall().chests=[];wall().streak=4;
Q.addSiegeChest(1,1,true,1,'north',()=>.5);   // 다른 문 상자(먼저 생김)
const g=0;fight('south',.95,'win',{invasion:{id:'cx13-e'}});
const north=wall().chests.find(c=>c.side==='north'),south=wall().chests.find(c=>c.side==='south');
ok(north && !north.streak && south && south.streak,'연승 보너스는 남문 상자에 '+JSON.stringify(wall().chests.map(c=>[c.side,c.streak||0])));
// 6 저장·불러오기: 후유증 남은 시간 유지, 끝난 건 버림
wall().after={step:2,side:'east',until:w.t+40,at:w.t};
G.saveGame();G.loadGame();
let a=G.aftermathOf(G.S.world),left=a && a.until-G.S.world.t;
ok(a && left>35 && left<=40,'불러와도 남은 40초 '+left);
w=G.S.world;G.wallOf(1,w).after.until=w.t-1;
G.saveGame();G.loadGame();
ok(!G.wallOf(1,G.S.world).after,'끝난 후유증은 불러와도 없음');
print('v234q-cx13 통과 · 단언 '+n+'개');
