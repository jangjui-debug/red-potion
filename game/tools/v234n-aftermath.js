// jsc tools/v234n-aftermath.js -- .
// v2.34n 디펜스 D-3 2부: 패배 계단 후유증(고전·외성 함락·내성 함락) · 효과 · 수습(골드·수리·토벌) · 저장
const root=arguments[0] || '.';
const rawRead=readFile;
globalThis.readFile=path=>{
  if(!path.endsWith('/js/game.js'))return rawRead(path);
  return rawRead(path).replace('  window.GAME = {','  window.Q={recordDefenseSummary,defenseStats,makeFront,aftermathWell,aftermathRespawn,tickAftermath,produceWell,raidDepot};\n  window.GAME = {');
};
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
let w=enter(2),p=w.localActor;
const wall=G.wallOf(1,w),A=D.DEFENSE.aftermath;
function fight(side,pct,how='win',extra={}){
  const sg=Q.makeFront(side);Object.assign(sg,extra);
  wall.gates[side].hp=Math.round(G.gateMax(wall,side)*pct);
  Q.defenseStats(sg).chest=false;
  Q.recordDefenseSummary(w,sg,how);
  w.sieges.splice(w.sieges.indexOf(sg),1);
  return w.lastDefenseLog[0];
}
// 1 철벽 승리는 후유증 없음
fight('east',.9);
ok(!G.aftermathOf(w),'철벽 승 → 후유증 없음');
// 2 고전(30% 미만) → 1단: 그 문 문지기만 부활 +6초, 우물 그대로
let t=fight('east',.2);
let a=G.aftermathOf(w);
ok(a && a.step===1 && a.side==='east' && /고전 후유증 60초/.test(t),'고전 → 1단 '+t);
ok(Q.aftermathRespawn({kind:'guard',side:'east'},w)===6 && Q.aftermathRespawn({kind:'guard',side:'west'},w)===0 && Q.aftermathWell(w)===1,'1단 효과');
ok(G.dispatch({type:'castleDefense',actorId:p.id,op:'settle'})!==true,'1단은 골드 수습 없음(수리로)');
// 3 시간이 지나면 풀림
G.wallOf(1,w).after.until=w.t-.01;ok(!G.aftermathOf(w),'60초 뒤 해제');   // 세계 시각은 읽기 전용이라 만료 시각을 당김
// 4 결사항전 승리 → 2단: 우물 -25%, 60G 수습
w.lastStand={active:false,timed:true,sides:[]};
t=fight('south',.9,'lastStandWin');
a=G.aftermathOf(w);
ok(a.step===2 && Q.aftermathWell(w)===.75,'외성 함락 → 2단 우물 -25%');
// 더 가벼운 단계는 덮어쓰지 않음
fight('north',.1);
ok(G.aftermathOf(w).step===2,'1단이 2단을 덮지 않음');
p.gold=1000;
ok(G.dispatch({type:'castleDefense',actorId:p.id,op:'settle'})===true && p.gold===1000-A[2].fee && !G.aftermathOf(w),'60G 수습');
// 5 내성 함락 → 3단: 응급 복구 15%만 바로, 나머지 외상
p.gold=400;p.wallDebt=0;
t=fight('west',0,'lose',{sanctumFallen:true,invaded:true});
a=G.aftermathOf(w);
ok(a.step===3 && p.gold===400-60 && p.wallDebt===120 && /응급 복구 180G/.test(t),'내성 함락 → 3단 응급 복구 '+p.gold+'/'+p.wallDebt+' '+t);
ok(Q.aftermathWell(w)===.6,'3단 우물 -40%');
// 6 그 방면 거점 토벌하면 해제
const camp=w.fieldHorde.camps.find(c=>c.side==='west');
G.wallOf(1,w).after.at=-1;camp.fallUntil=w.t+30;camp.fellAt=w.t;Q.tickAftermath(w);   // v2.34q 실제 토벌 시각(fellAt)
ok(!G.aftermathOf(w),'서쪽 거점 토벌 → 해제');
camp.fallUntil=null;
// 7 우물 양수 감소 실제 적용
const well=G.S.world.well;
fight('west',0,'lose',{sanctumFallen:true,invaded:true});
well.rRem=0;Q.produceWell(1);const slow=well.rRem;
G.wallOf(1,w).after=null;well.rRem=0;Q.produceWell(1);const full=well.rRem;
ok(full>0 && Math.abs(slow-full*.6)<1e-9,'우물 양수 ×0.6 '+slow+' vs '+full);
// 8 물약 약탈 없음(주인 결정)
{const d=G.S.world.depot || G.depotOf?.(),sg=Q.makeFront('east');sg.depotInitialPts=999;sg.depotLootedPts=0;
 const before=JSON.stringify([d.red,d.orange]);Q.raidDepot(sg,w);
 ok(D.DEFENSE.noPotionLoot && JSON.stringify([d.red,d.orange])===before,'창고 물약 약탈 없음 '+before);w.sieges.splice(w.sieges.indexOf(sg),1);}
// 9 저장 유지
fight('east',.2);
G.saveGame();G.loadGame();
ok(G.aftermathOf(G.S.world)?.step===1,'후유증 저장 유지');
print('v234n-aftermath 통과 · 단언 '+n+'개');
