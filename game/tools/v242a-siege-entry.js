// game/에서 jsc tools/v242a-siege-entry.js -- .
// v2.42a 마왕성 2단계 작업 1(29부): p.demonSiege 저장·주간 주기·새 공성 선포, 6티어 흑요석·흑철 공성 쐐기, 야영지 → 외성(아치·단추) 입장.
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');localStorage.setItem('redpotion.horde','1');Math.random=rng(421);
G.newGame('knight',null,{seed:421,selection:true});
let p=G.S.p;if(p.prologue)p.prologue.done=true;p.lv=60;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
const SC=D.WORLD_REGIONS.siege_camp,C=CaveRooms.config.demon_outer;
// 데이터
ok(D.GEAR_TIER_TABLE[6]?.baseBonus===21 && D.GEAR_TIER_TABLE[6].prefix==='흑요석 ','6티어 흑요석');
ok(D.LAND_MATS.siegeWedge?.name==='흑철 공성 쐐기' && D.VAULT_BOX.storableItems.includes('siegeWedge'),'흑철 공성 쐐기 재료·금고');
ok(D.HQ_WORKSHOP.recipes.some(r=>r.id==='tier6' && r.gear.tier===6) && D.HQ_WORKSHOP.recipes.some(r=>r.id==='raid_demon_outer' && r.cost.siegeWedge===4),'본부 공방 6티어·외성 ★ 제작식');
ok(D.HQ_WORKSHOP.salvage.tier[6]===19 && D.DUNGEON_SPECIAL.pools.demon_outer.length===9,'분해값·특화 풀');   // v2.45d 행상 비취 향로봉 추가
ok(C && C.level===60 && C.tier===6 && C.bossName==='수문장 철갑 집행관' && C.material==='siegeWedge','외성 던전 틀(임시 광역)');
ok(SC.dungeonSite?.dungeon==='demon_outer' && SC.dungeonSite.at[0]===14.5,'야영지 외성 정문 입구');
ok(p.res.siegeWedge===0,'새 캐릭터 쐐기 0');
// 기본 상태·주간
const ds=G.siegeState();
ok(ds.outer.gateBroken===false && ds.outer.clears===0 && ds.cycleWeek===G.siegeWeekKey(),'처음 공성 상태');
const wk=G.siegeWeekKey(new Date(2026,11,17,13).getTime());
ok(wk==='2026-12-14' && G.siegeWeekKey(new Date(2026,11,14,0,30).getTime())==='2026-12-14' && G.siegeWeekKey(new Date(2026,11,20,23).getTime())==='2026-12-14','주간 키 = 로컬 월요일');
// 열기: 공성 야영지 → 마왕성 카드
for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
p.res.siegeWedge=3;p.demonSiege.outer={gateBroken:true,turretsDown:true,cleared:true,firstEver:true,clears:2};p.demonSiege.cycleWeek='2020-01-06';
G.dev.moveRegion('siege_camp',false,true,SC.camp);for(let i=0;i<3;i++)G.update(dt);
G.saveGame();
// 옛 저장: demonSiege 없음 + routes만 있는 경우
{ const raw=JSON.parse(localStorage.getItem('red-potion-save-v1') || 'null');
  ok(raw && raw.demonSiege && raw.demonSiege.routes.southEast===true && raw.demonSiege.routes.northEast===false,'저장에 routes 같이 적음');
  ok(raw.res.siegeWedge===3,'쐐기 저장');
  const old=JSON.parse(JSON.stringify(raw));delete old.demonSiege;old.regions.demon_castle && (old.regions.demon_castle.open=false);
  localStorage.setItem('red-potion-save-v1',JSON.stringify(old));
  ok(G.loadGame(),'옛 저장 불러오기');p=G.S.p;
  ok(p.regions.demon_castle?.open===true,'공성 야영지 열린 옛 저장 → 마왕성 카드 열림');
  ok(G.siegeState().outer.gateBroken===false && G.siegeState().outer.clears===0,'demonSiege 없는 옛 저장 = 처음 상태');
  const r2=JSON.parse(JSON.stringify(raw));r2.demonSiege.routes.westSea=true;localStorage.setItem('red-potion-save-v1',JSON.stringify(r2));
  ok(G.loadGame() && G.S.p.regions.black_tide.open===true,'routes.westSea 참 → 검은 파도 열림');p=G.S.p;
  // 지난주 저장 → 이번 주 진행만 되돌림
  const o=G.siegeState().outer;
  ok(o.gateBroken===false && o.cleared===false && o.turretsDown===false && o.firstEver===true && o.clears===2,'지난주 → 철문·토벌 되돌림, 첫 돌파·누적 유지');
  ok(p.res.siegeWedge===3,'쐐기 불러오기'); }
// 새 공성 선포
{ const o=G.siegeState().outer;p.gold=500;
  ok(G.resetDemonSiege()===false,'처음 상태면 선포 안 함');
  o.gateBroken=true;p.gold=500;if(G.S.p.towns&&G.S.p.towns[1])G.S.p.towns[1].tokens=0;
  ok(G.resetDemonSiege()===false && p.gold===500 && o.gateBroken===true,'돈·증표 모자라면 안 깎음');
  p.gold=1500;ok(G.resetDemonSiege()===true && p.gold===500 && o.gateBroken===false && G.siegeState().resets===1,'1000금 내고 새 공성');
  o.cleared=true;p.gold=0;p.towns ||= {};(p.towns[1] ||= {}).tokens=7;
  ok(G.resetDemonSiege()===true && p.towns[1].tokens===2 && o.cleared===false,'금 없으면 분지 증표 5개'); }
// 정찰: 15.5에서는 정찰만, 아치 한가운데서 입장
[p.x,p.y]=[15.5,15.5];G.S.siegeScoutSaid=false;for(let i=0;i<10;i++)G.update(dt);
ok(G.S.siegeScoutSaid===true && G.S.region==='siege_camp' && !G.S.world.horde?.cave,'외성문 앞(15.5) = 정찰만');
ok(/1\/3갈래|2\/3갈래/.test(G.siegeScout()) && /철문/.test(G.siegeScout()),'정찰 문구에 철문 상태');
[p.x,p.y]=[14.5,14.5];for(let i=0;i<10;i++)G.update(dt);
ok(G.S.world.horde?.cave?.dungeon==='demon_outer','아치 한가운데 → 외성 '+(G.S.world.horde?.cave?.dungeon));
for(let i=0;i<60;i++)G.update(dt);
ok(G.S.mons.filter(m=>!m.dead).length>0,'외성 안 적 '+G.S.mons.filter(m=>!m.dead).length);
// 나가서 단추로 다시
G.dev.moveRegion('siege_camp',false,true,SC.camp);for(let i=0;i<5;i++)G.update(dt);
if(G.S.world.horde?.cave && G.exitHorde) G.exitHorde();
for(let i=0;i<5;i++)G.update(dt);
ok(G.enterOuterSiege() && G.S.world.horde?.cave?.dungeon==='demon_outer','출격 단추 → 외성');
print('v242a-siege-entry 통과 · 단언 '+n+'개');
