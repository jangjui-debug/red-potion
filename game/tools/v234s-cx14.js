// jsc tools/v234s-cx14.js -- .
// v2.34s 코덱스 14차 재검: 사건 번호로 한 번 정산(결사항전·성역 함락) · 연승 보상 순서 무관 · 외상은 금고 출납 제외
// · 오프라인 우물 후유증 · 토벌 시각 저장 · 상자 번호 · 초소 카드 · 파티원 추적/대기 · 연쇄 번개 · 충차 방향 · 소품 순서
const root=arguments[0] || '.';
const rawRead=readFile;
globalThis.readFile=path=>{
  if(!path.endsWith('/js/game.js'))return rawRead(path);
  return rawRead(path).replace('!canUseVault(actor,world,a.op)','!(window.VAULT_OK || canUseVault(actor,world,a.op))').replace('  window.GAME = {','  window.Q={recordDefenseSummary,defenseStats,makeFront,tickAftermath,addSiegeChest,winLastStand,fallSanctum,storageOp};\n  window.GAME = {');
};
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
let w=enter(2),p=w.localActor;
const wall=()=>G.wallOf(1,w);
function front(side,pct,extra={}){
  const sg=Q.makeFront(side);Object.assign(sg,extra);
  wall().gates[side].hp=Math.round(G.gateMax(wall(),side)*pct);
  Q.defenseStats(sg).chest=false;
  return sg;
}
function fight(side,pct,how='win',extra={}){
  const sg=front(side,pct,extra);
  Q.recordDefenseSummary(w,sg,how);
  w.sieges.splice(w.sieges.indexOf(sg),1);
  return w.lastDefenseLog[0];
}
// 1 실제 결사항전 승리: 먼저 정리된 전선(cleared)과 남은 전선이 한 사건 → 연승 5→2, 장부 보상 한 줄
wall().after=null;wall().streak=5;
const inv={id:'cx14-a',kind:'coalition'};
const sgE=front('east',.95,{invasion:inv});w.sieges.splice(w.sieges.indexOf(sgE),1);
const sgW=front('west',.95,{invasion:inv});w.sieges.splice(w.sieges.indexOf(sgW),1);
w.lastStand={active:true,sides:['east','west'],endAt:w.t+100,cleared:[
  {side:'east',invaded:true,stats:Q.defenseStats(sgE)},{side:'west',invaded:true,stats:Q.defenseStats(sgW),invasion:inv}]};
const logBefore=(w.lastDefenseLog||[]).length;
Q.winLastStand(w);
ok(wall().streak===2,'결사항전 반감 한 번 5→'+wall().streak);
const rows=(w.lastDefenseLog||[]).slice(0,(w.lastDefenseLog||[]).length-logBefore+2).filter(r=>/응급복구\+상자\+120G/.test(r));
ok(rows.length<=1,'보상 문구 한 번 '+rows.length);
// 2 성역 함락 한 번: 침공 ID가 다르거나 없어도 응급 복구비 한 번
wall().streak=0;p.gold=400;p.wallDebt=0;delete p.debtMark;w.lastStand=null;
const fa=front('east',0,{invaded:true,invasion:{id:'cx14-b1'}}),fb=front('west',0,{invaded:true});
for(const sg of [fa,fb])sg.mons.push({dead:false,outerIntruder:true,x:0,y:0});
Q.fallSanctum(w,{x:0,y:0});
ok(fa.eventId && fa.eventId===fb.eventId,'함락 전선이 같은 사건 번호');
for(const sg of [fa,fb]){Q.recordDefenseSummary(w,sg,'lose');w.sieges.splice(w.sieges.indexOf(sg),1);}
ok(p.gold===340 && p.wallDebt===120,'복구비 한 번 '+p.gold+'/'+p.wallDebt);
// 3 외상: 기준은 외상이 생긴 순간 → 첫 수입도 상환, 금고 출납은 수입 아님
p.gold+=50;G.update(.016);
ok(p.gold===340 && p.wallDebt===70,'첫 수입 50G 상환 '+p.gold+'/'+p.wallDebt);
p.vault ||= {};p.vault.gold=p.vault.gold||0;window.VAULT_OK=true;
const put=Q.storageOp(p,w,{op:'putGold',count:100},false);G.update(.016);
const take=Q.storageOp(p,w,{op:'takeGold',count:100},false);G.update(.016);
ok(put===true && take===true && p.gold===340 && p.wallDebt===70,'금고 넣고 빼도 상환 없음 '+put+'/'+take+' '+p.gold+'/'+p.wallDebt);
// 4 연승 사건 여럿: 8 → 9 → 8 순서로 끝나도 8은 한 번만
wall().streak=0;wall().after=null;p.wallDebt=0;
fight('east',.95,'win',{invasion:{id:'cx14-8'}});
fight('south',.95,'win',{invasion:{id:'cx14-9'}});
fight('west',.95,'win',{invasion:{id:'cx14-8'}});
ok(wall().streak===2,'교차 종료에도 8은 한 번 → '+wall().streak);
// 5 같은 사건 철벽+돌파: 먼저 만든 상자도 최종 연승으로
wall().streak=3;wall().chests=[];const inv5={id:'cx14-c',kind:'coalition'};
const s5=front('east',.95,{invasion:inv5});Q.defenseStats(s5).chest=true;
const c5=Q.addSiegeChest(1,1,true,1,'east',()=>.5);Q.defenseStats(s5).chestId=c5.id;const g0=c5.gold;
Q.recordDefenseSummary(w,s5,'win');w.sieges.splice(w.sieges.indexOf(s5),1);
fight('west',.1,'lose',{invaded:true,invasion:inv5});
ok(wall().streak===2 && c5.streak===2,'먼저 끝난 문 상자도 2연승 '+wall().streak+'/'+c5.streak);
// 6 같은 문 이전 상자는 보너스 안 받음(번호로)
wall().streak=2;wall().chests=[];
const old=Q.addSiegeChest(1,1,true,1,'south',()=>.5),oldGold=old.gold;
const s6=front('south',.95,{invasion:{id:'cx14-d'}});Q.defenseStats(s6).chest=true;
const newCh=Q.addSiegeChest(2,2,true,1,'south',()=>.5);Q.defenseStats(s6).chestId=newCh.id;
wall().chests.splice(wall().chests.indexOf(newCh),1);   // 새 상자를 먼저 주움
const gBefore=p.gold;
Q.recordDefenseSummary(w,s6,'win');w.sieges.splice(w.sieges.indexOf(s6),1);
ok(old.gold===oldGold && !old.streak,'이전 상자 그대로');
ok(p.gold>gBefore,'주운 상자 몫은 바로 지급 +'+(p.gold-gBefore));
// 7 토벌 시각 저장·복원
wall().after=null;
const camp=w.fieldHorde.camps.find(c=>c.side==='west');
wall().after={step:2,side:'west',until:w.t+90,at:w.t-20};
camp.fallUntil=w.t+100;camp.fellAt=w.t-1;
G.saveGame();G.loadGame();w=G.S.world;
const camp2=w.fieldHorde.camps.find(c=>c.id===camp.id);
ok(Number.isFinite(camp2.fellAt) && camp2.fellAt>G.aftermathOf(w).at,'토벌 시각 유지 '+camp2.fellAt+'>'+G.aftermathOf(w)?.at);
Q.tickAftermath(w);ok(!G.aftermathOf(w),'불러온 뒤에도 수습');
camp2.fallUntil=null;delete camp2.fellAt;
// 8 화면·코드 구조
const game=rawRead(root+'/js/game.js'),ui=rawRead(root+'/js/ui.js'),huntSrc=rawRead(root+'/js/auto_hunt.js');
ok(/d\.afterLeft=a\?Math\.max\(0,a\.until-d\.defenseAt\)/.test(game) && /rem=d\.afterLeft \|\| 0/.test(game),'우물은 옮기기 전 남은 시간으로');
ok(/옮기기 0G/.test(ui) && /G\.scoutGuards\?\.\(side\)/.test(ui),'초소 카드: 옮기기 표시 · 정찰과 같은 셈');
ok(/pt\.ids\.join\('\.'\)/.test(ui),'초소 서명에 편성');
ok(/m\.id !== L\.autoHunt\.goal\?\.id && dist\(m, L\) > A\.followFight/.test(huntSrc) && /p\.moveTo = null/.test(huntSrc),'파티원 추적 제한 · 대기 시 이동 취소');
ok(/for\(const q of e\.points \|\| \[e\]\)/.test(game),'연쇄 번개는 모든 지점 경계');
ok(/\(rg\.x - rg\.y\) - \(m\.x - m\.y\)/.test(game),'충차는 화면 좌우로');
ok(/drawSiegeProps\(null, frontSet\)/.test(game),'앞 병사 소품은 그 병사 뒤에');
print('v234s-cx14 통과 · 단언 '+n+'개');
