// game/에서 jsc tools/v244a-wings-save.js -- .
// v2.44a 마왕성 3단계 작업 1(31부): 네 날개 저장(wingFirst·wingClears·focusWing·allWingsBonus)·주간/재선포·출격 조건(정문·암문·수문)·군단 인장·공방 제작식.
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');localStorage.setItem('redpotion.horde','1');Math.random=rng(441);
G.newGame('knight',null,{seed:441,selection:true});
let p=G.S.p;if(p.prologue)p.prologue.done=true;p.lv=60;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
// 데이터
ok(Object.keys(D.DEMON_WINGS).join()==='north,west,east,south','네 날개');
ok(D.DEMON_WINGS.north.sideRoute==='skull_strait' && D.DEMON_WINGS.south.sideRoute==='black_tide' && !D.DEMON_WINGS.east.sideRoute,'암문·수문 전초');
ok(D.LAND_MATS.legionSeal?.name==='심연 군단 인장' && D.VAULT_BOX.storableItems.includes('legionSeal') && p.res.legionSeal===0,'군단 인장 재료·금고·새 캐릭터 0');
const rc=D.HQ_WORKSHOP.recipes.find(r=>r.id==='raid_demon_wing');
ok(rc && rc.cost.legionSeal===8 && rc.cost.obsidianShard===12 && rc.cost.siegeWedge===4 && rc.gear.table==='raidBossTop' && rc.unlock.raids.length===4,'공방 군단장 ★ 제작식');
// 기본 상태
let ds=G.siegeState();
ok(Object.values(ds.wings).every(v=>v===false) && Object.values(ds.wingFirst).every(v=>v===false) && Object.values(ds.wingClears).every(v=>v===0) && ds.focusWing==='east' && ds.allWingsBonus===false,'처음 날개 상태');
// 잠김: 정문·전초 모두 없음
ok(['north','west','east','south'].every(k=>!G.wingAccess(k).ok),'정문 전엔 네 날개 잠김');
ok(G.enterDemonWing('east')===false && !G.S.world.horde?.cave,'잠긴 날개 출격 안 됨');
// 암문·수문 기습(결정 ③)
p.regions.skull_strait.bossFirst=true;
ok(G.wingAccess('north').ok && G.wingAccess('north').ambush && !G.wingAccess('west').ok && !G.wingAccess('south').ok,'해골 해협 수문장 → 북쪽만 기습');
p.regions.black_tide.bossFirst=true;
ok(G.wingAccess('south').ok && G.wingAccess('south').ambush && !G.wingAccess('east').ok,'검은 파도 수문장 → 남쪽 기습');
// 정문 파쇄 → 넷 다, 기습 표시 없음
ds.outer.gateBroken=true;
ok(['north','west','east','south'].every(k=>G.wingAccess(k).ok && !G.wingAccess(k).ambush),'정문 파쇄 → 네 날개 정면');
// 아직 맵 없음(v2.44b) → 공사 중 안내, 입장 안 됨
for(const id of ['siege_camp','iron_ridge'])Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
if(!CaveRooms.config.demon_wing_east)ok(G.enterDemonWing('east')===false && !G.S.world.horde?.cave,'맵 전엔 공사 중');
// 군단장 처치 기록
let r=G.clearDemonWing(p,'east');
ok(r.first && r.focus && !r.bonus && ds.wings.east && ds.wingFirst.east && ds.wingClears.east===1,'동쪽 첫 정복(집중 날개)');
ok(G.wingAccess('east').shortcut===true && G.wingAccess('west').shortcut===false,'깬 날개 = 지름길');
r=G.clearDemonWing(p,'east');ok(!r.first && ds.wingClears.east===2,'같은 주 두 번째');
G.clearDemonWing(p,'north');G.clearDemonWing(p,'west');r=G.clearDemonWing(p,'south');
ok(r.bonus && r.bonus.legionSeal===4 && r.bonus.gold===2500 && ds.allWingsBonus,'4날개 완주 보너스');
r=G.clearDemonWing(p,'north');ok(!r.bonus,'완주 보너스는 회차당 한 번');
// 저장 → 옛 저장(v2.42e 모양) 불러오기
G.saveGame();
{ const raw=JSON.parse(localStorage.getItem('red-potion-save-v1'));
  ok(raw.demonSiege.wingFirst.south===true && raw.demonSiege.wingClears.north===2 && raw.demonSiege.focusWing==='east','저장에 날개 기록');
  const old=JSON.parse(JSON.stringify(raw));
  for(const k of ['wingFirst','wingClears','focusWing','allWingsBonus'])delete old.demonSiege[k];
  old.demonSiege.wings={north:true,west:false,east:false,south:false};
  localStorage.setItem('red-potion-save-v1',JSON.stringify(old));
  ok(G.loadGame(),'옛 저장 불러오기');p=G.S.p;ds=G.siegeState();
  ok(ds.wingFirst.north===true && ds.wingFirst.west===false && ds.wingClears.north===0 && ds.focusWing==='east' && ds.allWingsBonus===false,'옛 저장: wings 참 → 첫 정복, 나머지 기본값'); }
// 지난주 → 날개·보너스 초기화, 첫 정복·누적 유지, 집중 날개 바뀜
{ localStorage.setItem('red-potion-save-v1',JSON.stringify(JSON.parse(JSON.stringify((()=>{G.saveGame();const s=JSON.parse(localStorage.getItem('red-potion-save-v1'));s.demonSiege.cycleWeek='2020-01-06';s.demonSiege.wings={north:true,west:true,east:true,south:true};s.demonSiege.wingClears={north:3,west:1,east:2,south:1};s.demonSiege.allWingsBonus=true;s.demonSiege.focusWing='west';return s;})()))));
  ok(G.loadGame(),'지난주 저장');p=G.S.p;ds=G.siegeState();
  ok(Object.values(ds.wings).every(v=>!v) && !ds.allWingsBonus,'주간: 약화·완주 보너스 초기화');
  ok(ds.wingClears.north===3 && ds.wingFirst.west===true,'주간: 첫 정복·누적 유지');
  ok(ds.focusWing!=='west' && ['north','east','south'].includes(ds.focusWing),'주간: 집중 날개 재추첨 '+ds.focusWing); }
// 새 공성 선포: 날개만 깬 상태여도 가능, 1000금, 집중 바뀜
{ ds=G.siegeState();ds.wings.east=true;const before=ds.focusWing;p.gold=1500;
  ok(G.resetDemonSiege()===true && p.gold===500 && !ds.wings.east && ds.focusWing!==before && ds.wingFirst.east===true && ds.resets>=1,'재선포: 1000금·날개 초기화·집중 교체('+before+'→'+ds.focusWing+')'); }
print('v244a-wings-save '+n+' ok');
