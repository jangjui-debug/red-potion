// jsc tools/v153-bugfix.js -- .
const root=arguments[0] || '.';
function instrumentWalk(source) {
  source=source.replace('attack = 0, filterType, freq, q) {',
    'attack = 0, filterType, freq, q) { if (window.tones153) tones153.push([f0,f1,type]);')
    .replace("const controls = ['jitterHash'","window.materialVoice153=api.meat; const controls = ['jitterHash'")
    .replace('const n=Math.ceil(dist(p,target)*2);','window.guideTarget153=target; const n=Math.ceil(dist(p,target)*2);');
  return source.replace('  window.GAME = {','  window.repairTest={wallOpening,updateTownRepairs,drawGuideGround,bossHeader(m){cssW=360;cssH=640;drawBossHpBar(m,0);},enterHomeland,homePaths,moveRegion,fieldSpawn,wellDoor,guildHome,hurtPlayer,updateRecall};\n  window.GAME = {');
}
load(root+'/tools/v062-engine.js');
const G=GAME,T=repairTest,D=DATA,fail=[];
const check=(value,label)=>{if (!value) throw Error(label);};
function test(label,run) {
  localStorage.data.clear(); Math.random=rng(153); G.newGame('knight'); G.unlockStage(2,true);
  try { run(G.S.p); print('PASS '+label); } catch(e) {fail.push(label); print('FAIL '+label+' '+e);}
}
const uiSource=readFile(root+'/js/ui.js'), css=readFile(root+'/css/style.css');
for (const side of ['north','east','west','south']) test('파손구 '+side,()=>{
  const g=T.wallOpening(side);
  check(fightTest.walkable(g.x-2.1*g.dx,g.y-2.1*g.dy),'안쪽 통로');
});
for (const [id,region] of [['frost_bough',2],['reed_stilt','steppe'],['slag_forge','waste']]) test('고향 복귀 '+id,p=>{
  T.moveRegion(region,false,true); T.enterHomeland(id,D.HOMELANDS[id].parentLink.homeAt);
  T.enterHomeland(id); check(p.homeland.returnRegion===region,'모닥불 복귀 지역');
});
for (const region of ['steppe','waste','taiga','swamp']) {
  test('야영지 R '+region,p=>{
    T.moveRegion(region,false,true,D.WORLD_REGIONS[region].camp);
    const stub=window.UI;
    try {
      (0,eval)(uiSource.replace('  return ui;', '  ui.renderStages=renderStages; return ui;'));
      UI.renderStages(p);check(document.getElementById('stage-title').textContent,'제목');
    } finally {window.UI=stub;}
  });
  test('야영지 안전지대 '+region,p=>{
    const r=D.WORLD_REGIONS[region];p.regions[region].campFound=true;
    T.moveRegion(region,false,true,r.camp); check(G.inTown(p.x,p.y),'안전지대');
    check(String(T.fieldSpawn())===String(r.camp),'부활 좌표');
  });
}
test('약초 적용 전 반동 및 정수 피해',p=>{
  T.moveRegion('taiga',false,true,[32,30]); p.up.warmCone=true;p.warmConeUntil=G.S.t+10;
  for (const hp of [101,119,150,251]) {
    p.maxhp=p.hp=hp;p.reboundUntil=0;
    T.hurtPlayer(999,{land:true,x:p.x+1,y:p.y,d:{},state:'charging'});
    check(p.reboundUntil>G.S.t && hp-p.hp===Math.round(Math.floor(hp*.12)*.85),'HP '+hp+' 피해 '+(hp-p.hp));
  }
});
test('흑철 재구매',p=>{
  p.gold=5000;p.res.blackIron=10;check(G.forgeBlackIron('weapon'),'단조');
  const atk=G.gearAtk();p.gear.weapon=null;G.buyGear('weapon');check(G.gearAtk()===atk,'단조 보존');
});
test('고향 모닥불 귀환 중복',p=>{T.enterHomeland('reed_stilt');check(!G.townReturn(),'귀환 시전');});
test('우물 남쪽',p=>{const w=T.wellDoor();p.x=w.x;p.y=w.y+1.7;check(G.nearWellSupply(),'빠른 보충');});
test('길드 입구',()=>{const g=G.townSpots().find(s=>s.id==='guild');check(Math.hypot(g.x-T.guildHome().x,g.y-T.guildHome().y)<.1,'집결 좌표');});
test('공속 조기 개방',p=>{for (const lv of [19,24,27,30]) {
  p.bld.smithy=0;const tier=G.speedTier(p.cls,lv).tier;p.bld.smithy=2;
  check(G.speedTier(p.cls,lv-1).tier===tier,'Lv'+lv);
}});
test('설림 단독 훈련',p=>{p.lv=26;G.guildOf().level=3;p.regions.plateau.bossFirst=p.regions.taiga.bossFirst=true;
  check(G.trainingCap()===24,'상한 '+G.trainingCap());});
test('재료 HUD',()=>{const hud=uiSource.slice(uiSource.indexOf("const ht = $('hud-tokens')"),uiSource.indexOf("const countLabel=$('n-red')"));
  check(['blackIron','frostResin','mireAmber'].every(k=>hud.includes(k)),'세 재료');});
test('연금술 특수 버튼',()=>check(/#pane-alchemy[^{}]*button[^{}]*\{[^}]*min-height:\s*44px/.test(css),'44px'));
for (const [region,site] of [[2,'quarry'],['waste','smelter'],['taiga','frostroot'],['swamp','sunken']]) test('원정 귀환 '+site,p=>{
  const r=D.worldRegion(region);p.regions[r.id].campFound=true;T.moveRegion(region,false,true);
  check(G.enterCave(site) && G.townReturn(),'원정 시전'); T.updateRecall(2);
  check(G.mapRegion===region && String([p.x,p.y])===String(r.camp),'현지 캠프');
});
for (const [region,id] of [['swamp','reed_stilt'],['taiga','frost_bough'],['waste','slag_forge']]) test('고향 출구 첫 도착 '+region,p=>{
  const h=D.HOMELANDS[id];p.regions[region].open=true; T.moveRegion(region,false,true);
  T.enterHomeland(id); [p.x,p.y]=h.parentLink.homeAt;T.homePaths();
  check(G.mapRegion===region && p.regions[region].arrived,'도착 기록');
  const pos=[p.x,p.y];G.saveGame();check(G.loadGame(),'저장 읽기');p=G.S.p;
  check(G.mapRegion===region && String([p.x,p.y])===String(pos),'출구 위치 복원');
  const r=D.worldRegion(region);[p.x,p.y]=r.camp;p.regions[region].campFound=true;
  check(G.takeCoach('basin') && G.takeCoach(region),'왕복 역마차');
});
test('벤치 단조 보존',p=>{p.gear.weapon.blackIron=true;
  G.applyGearBench('normal',24);check(p.gear.weapon.blackIron || p.cross.ironWeapon,'흑철');});
test('성벽 수리 시 막힌 안쪽 칸 복구',p=>{
  const w=G.wallOf(),g=T.wallOpening('west');
  Object.assign(w,{hp:0,repair:.01,wallBreach:'west'});
  p.x=g.x+.4;p.y=g.y-.5;
  const row=G.tiles[Math.floor(p.y)],col=Math.floor(p.x+1.1),old=row[col];
  try {
    row[col]='tbld';T.updateTownRepairs(.05);
    check(!w.wallBreach && fightTest.walkable(p.x,p.y),'수리 후 보행 가능');
  } finally {row[col]=old;}
});
test('고원 역마차 출발지',p=>{
  const r=D.worldRegion(2);Object.assign(p.regions.plateau,{open:true,campFound:true,arrived:true});
  T.moveRegion(2,false,true,r.camp);p.homelands={frost_bough:{id:'frost_bough',visited:true,done:true}};
  check(G.takeCoachHomeland('frost_bough') && p.homeland.returnRegion===2,'고원 기록');
});
test('옛 단조 저장·3차 단조 파괴·재구매',p=>{
  p.gear.weapon.blackIron=true;p.gold=5000;p.res.frostResin=10;p.res.mireAmber=12;
  G.saveGame();check(G.loadGame(),'저장 읽기');p=G.S.p;
  check(p.cross.ironWeapon && G.forgeFrostResin('weapon') && G.forgeMireAmber('weapon'),'단계 이행');
  const atk=G.gearAtk();p.mats.weapon=10;
  for (let i=0;i<10 && p.gear.weapon;i++) G.enhance('weapon');
  check(!p.gear.weapon && G.buyGear('weapon')==='ok' && G.gearAtk()===atk,'재구매 보너스');
  check(!G.forgeBlackIron('weapon') && !G.forgeFrostResin('weapon'),'중복 결제 금지');
  const backup=G.exportBackup();G.replaceBackup(backup.code);check(G.gearAtk()===atk,'RP1 귀속');
});
test('지역 수레 귀환 보존',()=>{
  G.newGame('peddler');const p=G.S.p,r=D.worldRegion('taiga');
  Object.assign(p.regions.taiga,{open:true,campFound:true,arrived:true});
  G.depotOf().red=48;T.moveRegion('taiga',false,true,r.meadow.entry);
  const stock=p.haul.cart?.red;check(stock>0 && G.townReturn(),'적재·시전');
  T.updateRecall(2);G.update(.05);
  check(p.haul.cart?.red===stock && p.haul.cartHome!=='waiting','재고·대기 상태');
});
for (const id of ['steppe','waste']) test('야영지 일반 상점 잠금 '+id,p=>{
  T.moveRegion(id,false,true,D.worldRegion(id).camp);
  const red=p.inv.red,gold=p.gold;G.buy('red',1);
  check(p.inv.red===red && p.gold===gold,'구매 차단');
});
test('360px 이름·분노·체력 배치',()=>{
  const texts=[],old=context.fillText, name='용광로 감독관 강철손';
  try {
    context.fillText=(label,x,y)=>texts.push({label,x,y});
    T.bossHeader({hp:10800,max:35600,d:{name},dungeonBoss:D.SMELTER_BOSS});
    const title=texts.find(t=>t.label===name),badge=texts.find(t=>t.label==='분노');
    const hp=texts.find(t=>String(t.label).includes('35,600'));
    check(title && badge && hp && Math.abs(hp.y-badge.y)>=11,'체력 줄 분리');
  } finally {context.fillText=old;}
});
test('후반 공속 배지',()=>{for (let tier=6;tier<=9;tier++) check(css.includes('.speed-pill.t'+tier),'단계 '+tier);});
test('고원·대초원 고향 출구 도착',p=>{
  for (const [region,id] of [[2,'frost_bough'],['steppe','reed_stilt']]) {
    const r=D.worldRegion(region),h=D.HOMELANDS[id];
    Object.assign(p.regions[r.id],{open:true,campFound:true,arrived:false});
    p.regions[h.parentRegion].open=true;T.moveRegion(region,false,true,r.camp);T.enterHomeland(id);
    [p.x,p.y]=h.parentLink.homeAt;T.homePaths();
    check(G.mapRegion===region && p.regions[r.id].arrived,r.id+' 도착');
  }
});
test('지역 대형 몬스터 효과음',()=>{
  for (const registry of [D.WASTE_MONSTERS,D.TAIGA_MONSTERS,D.SWAMP_MONSTERS]) {
    for (const [kind,stats] of Object.entries(registry)) if (stats.bodySize==='l') {
      window.tones153=[]; materialVoice153(kind);
      check(String(tones153[0])==='320,95,triangle',kind+' 대형 타격음');
    }
  }
  delete window.tones153;
});
test('창고 보충 가이드 목적지',p=>{
  p.guide={active:true,step:'returnDepot'};T.drawGuideGround();
  const w=T.wellDoor();check(guideTarget153.x===w.x && guideTarget153.y===w.y,'우물 문 좌표');
});
test('동상 동시 피격 합산 상한',p=>{
  T.moveRegion('taiga',false,true,[32,30]);p.maxhp=p.hp=101;p.frostStacks=2;p.frostUntil=G.S.t+4;
  const foe={steppeNest:{},x:p.x+1,y:p.y,d:{}};
  const hits=[];
  for (let i=0;i<3;i++) {const before=p.hp;T.hurtPlayer(4,foe);hits.push(before-p.hp);}
  check(hits.every(Number.isInteger) && p.maxhp-p.hp===Math.floor(p.maxhp*.12),'같은 틱 피해 '+hits);
});
if (fail.length) throw Error(fail.length+' failed');
