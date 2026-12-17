// game/에서 jsc tools/v241o-siege-routes.js -- .
// v2.41o 마왕성 1단계 작업 3: 세 갈래 공성로 개방(26부 4-2표). 조건 미달이면 재료가 안 깎이고, 증표 대신 상위 재료 5개, 분지 밖에서는 숨은 분지 증표, 저장 왕복.
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');
load(root+'/js/worldmap.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
function start(){
  localStorage.data.clear();Math.random=rng(241);
  G.newGame('knight',null,{seed:241,selection:true});
  const p=G.S.p;if(p.prologue)p.prologue.done=true;return p;
}
const RT=D.DEMON_SIEGE_ROUTES;
ok(RT.southEast.target==='iron_ridge' && RT.northEast.target==='skull_strait' && RT.westSea.target==='black_tide','세 갈래 대상');
ok(G.siegeRouteFor('iron_ridge')==='southEast' && G.siegeRouteFor('basin')===null,'땅 → 공성로');
// 1) 아무것도 없으면: 막힘, 재료 그대로
{ const p=start(); p.inv.west=99; const before=JSON.stringify([p.inv,p.res,p.tokens]);
  const st=G.siegeRouteStatus('southEast');
  ok(!st.ok && !st.open && st.miss.some(s=>s.includes('보스')),'보스 없으면 막힘 '+st.miss);
  ok(G.openSiegeRoute('southEast').startsWith('부족') && JSON.stringify([p.inv,p.res,p.tokens])===before && !p.regions.iron_ridge.open,'실패하면 아무것도 안 깎임');
}
// 2) 보스는 잡았는데 재료 부족
{ const p=start(); p.regions.volcano.bossFirst=true; p.regions.skyridge.bossFirst=true; p.inv.west=39; p.tokens=50;
  const st=G.siegeRouteStatus('southEast');
  ok(!st.ok && st.miss.some(s=>s.includes('무쇠 39/40')),'무쇠 부족 표시 '+st.miss);
  ok(G.openSiegeRoute('southEast')!=='ok' && p.inv.west===39 && p.tokens===50,'부족하면 그대로');
}
// 3) 분지 안: 무쇠 40 + 증표 10
{ const p=start(); p.regions.volcano.bossFirst=true; p.regions.skyridge.bossFirst=true; p.inv.west=45; p.tokens=30;
  ok(G.S.region===1,'분지에서 시작');
  const st=G.siegeRouteStatus('southEast'); ok(st.ok && st.pay==='tokens' && st.cost==='무쇠 40 + 증표 10','증표로 낼 수 있음 '+st.cost);
  ok(G.openSiegeRoute('southEast')==='ok' && p.inv.west===5 && p.tokens===20 && p.regions.iron_ridge.open,'개방·차감');
  ok(G.siegeRouteStatus('southEast').open && G.openSiegeRoute('southEast')==='이미 열림' && p.inv.west===5,'두 번 안 깎임');
  ok(WORLD_MAP.stormState(p.regions)===1,'먹구름 1단계로');
  ok(!G.canCoach('iron_ridge'),'사냥터 맵 전이라 역마차 없음');
  G.saveGame(); ok(G.loadGame() && G.S.p.regions.iron_ridge.open && G.S.p.inv.west===5 && G.S.p.tokens===20,'저장 왕복');
}
// 4) 증표가 없으면 백열 유황 5개로
{ const p=start(); p.regions.volcano.bossFirst=true; p.regions.skyridge.bossFirst=true; p.inv.west=40; p.tokens=3; p.res.whiteSulfur=4;
  let st=G.siegeRouteStatus('southEast'); ok(!st.ok && st.miss.some(s=>s.includes('백열 유황 4/5')),'둘 다 모자람 '+st.miss);
  p.res.whiteSulfur=6; st=G.siegeRouteStatus('southEast'); ok(st.ok && st.pay==='alt' && st.cost==='무쇠 40 + 백열 유황 5','유황으로 대신 '+st.cost);
  ok(G.openSiegeRoute('southEast')==='ok' && p.res.whiteSulfur===1 && p.tokens===3 && p.inv.west===0,'유황 차감, 증표는 그대로');
}
// 5) 분지 밖: 숨은 분지 증표(p.towns[1].tokens)를 읽고 깎는다
{ const p=start(); p.regions.ice.bossFirst=true; p.regions.skyridge.bossFirst=true; p.inv.north=40;
  p.towns={...(p.towns||{}),1:{bld:{bench:0,shop:0,smithy:0,tower:0},tokens:12}};
  G.S.region='ice';   // 바깥 땅에 나가 있는 상태를 흉내(분지 증표는 towns[1]에 있고 p.tokens 는 그 땅 값)
  p.tokens=0;
  ok(G.basinTokens()===12,'분지 밖 증표 읽기');
  const st=G.siegeRouteStatus('northEast'); ok(st.ok && st.pay==='tokens','분지 밖에서도 증표로 '+st.miss);
  ok(G.openSiegeRoute('northEast')==='ok' && p.towns[1].tokens===2 && p.tokens===0 && p.inv.north===0 && p.regions.skull_strait.open,'숨은 증표 차감');
  G.S.region=1;
}
// 6) 제3공성로: 제단 제압(봉인핵) + 깃·힘줄
{ const p=start(); p.regions.skyridge.bossFirst=true; p.inv.east=30; p.inv.south=30;
  ok(G.siegeRouteStatus('westSea').miss.some(s=>s.includes('제단')),'제단 미제압');
  p.res.sealCore=1;
  const st=G.siegeRouteStatus('westSea'); ok(st.ok && st.cost==='누더기 깃 30 + 질긴 힘줄 30','제단 + 재료 '+st.cost);
  ok(G.openSiegeRoute('westSea')==='ok' && p.inv.east===0 && p.inv.south===0 && p.res.sealCore===1 && p.regions.black_tide.open,'봉인핵은 안 깎음');
}
// 7) 화면: 세계지도 카드에 단추가 있다
{ const html=readFile(root+'/index.html'), ui=readFile(root+'/js/ui.js');
  ok(html.includes('id="world-siege"') && /'관문 개방 · '/.test(ui) && /openSiegeRoute\(siegeKey\)/.test(ui),'관문 개방 단추');
}
print('v241o-siege-routes 통과 · 단언 '+n+'개');
