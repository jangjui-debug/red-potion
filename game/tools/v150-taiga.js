// jsc tools/v150-taiga.js -- . [--flow-only]
const root=arguments[0] || '.';
load(root+'/tools/v202-monster-fixture.js');
function instrumentWalk(s) {
  return s.replace('  window.GAME = {','  window.taigaTest={updateWorldPaths,findPath,applyFrost,hurtPlayer,floodTroop,addSiegeChest,claimSiegeChests,gainXp};\n  window.GAME = {');
}
load(root+'/tools/v062-engine.js');
const G=GAME,F=fightTest,T=taigaTest,D=DATA,W=D.WORLD_REGIONS.taiga,B=D.TAIGA_ALPHA;
const check=(ok,msg)=>{if (!ok) throw Error(msg);};
const place=at=>{[G.S.p.x,G.S.p.y]=at;};
const walk=at=>{place(at);T.updateWorldPaths();};
const at=xy=>G.S.p.x===xy[0] && G.S.p.y===xy[1];
const random=rng(131); let calls=0;
Math.random=()=>{calls++;return random();};
G.newGame('knight','male');

check(calls===2 * firstFieldCount() && G.S.mons.length===firstFieldCount() && firstFieldSnapshot(G.S.mons),'인간 시작 난수·배치');
let monsterHash=2166136261;
for (const ch of JSON.stringify(originalMonsterDefinitions(D.MONSTERS))) monsterHash=Math.imul(monsterHash^ch.charCodeAt(0),16777619);
check(monsterHash>>>0===3540689066,'원본 몬스터');
for (const [kind,h,g,w,gap,hold] of [['red',6,2,.1,.20,.26],['orange',20,8,.22,.32,.40]]) {
  const pot=D.POTIONS[kind];check(pot.hp===h && pot.price===g && pot.w===w && pot.minGap===gap && pot.hold===hold,'물약 원본 '+kind);
}
G.saveGame();
const fresh=G.readSave(),key='red-potion-save-v1';
check(fresh.v===16 && fresh.taigaMeadow===1,'저장 형식');
for (let v=1;v<=15;v++) {
  const old={...fresh,v,gold:971,inv:{...fresh.inv,red:33},seen2:true,ashland:false,dungeons:{crypt:{wins:1},spire:{wins:2}}};
  delete old.taigaMeadow;
  localStorage.setItem(key,JSON.stringify(old));
  check(G.loadGame() && G.S.p.regions.taiga.bossFirst && G.S.p.gold===971 && G.S.p.inv.red===33,'옛 저장 '+v);
  const b=G.exportBackup(); check(b.code.startsWith('RP1:'),'백업 접두');
  G.replaceBackup(b.code);
  check(G.S.p.regions.taiga.open && G.S.p.dungeons.spire.wins===2,'과거 승리 복원 '+v);
}
localStorage.setItem(key,JSON.stringify(fresh));G.loadGame();localStorage.data.clear(); Math.random=rng(149); G.newGame('knight'); G.unlockStage(2,true);
let p=G.S.p;
for (const k of ['crypt','spire']) {
  check(G.enterCave(k),'서쪽 던전');F.openDungeonFloor(DUNGEON.definitions[k].floors);F.killMon(G.S.cave.fight.m);G.exitCave();
}
p.bossWin1=true;check(G.enterPass(true),'고원 진입');
p.x=D.PASS.rect.x0+D.PASS.rect.w-.6;G.update(.05);
walk(D.WORLD_REGIONS.plateau.camp);
check(p.regions.taiga.open && !p.regions.taiga.bossFirst && G.startRaceUnlocked('elf'),'북쪽 다리');
const trail=T.findPath(p.x,p.y,15.5,2.5);
check(trail.at(-1)?.join()==='15.5,2.5','돌담 야영지에서 북쪽 고개까지 길찾기');
walk([15.5,6.5]);check(G.mapRegion==='home:frost_bough','고원 고향 방문');
walk([8,8]);walk(D.HOMELANDS.frost_bough.parentLink.homeAt);
check(G.mapRegion===2 && at([15.5,6.5]),'고원 복귀');
walk([15.5,2.5]);check(G.mapRegion==='taiga' && G.tiles.length===512,'설림 도보 진입');
walk([2.5,10.5]);check(G.mapRegion===2 && at([15.5,4.5]),'북쪽 산길 복귀');
walk([15.5,2.5]);walk(W.camp);
check(p.regions.taiga.campFound && G.takeCoach('basin') && G.takeCoach('taiga'),'야영지 역마차');
walk([10.5,13.5]);G.saveGame();G.loadGame();p=G.S.p;
walk([8,8]);walk(D.HOMELANDS.frost_bough.parentLink.homeAt);
check(G.mapRegion==='taiga' && at([10.5,13.5]),'설림 고향 복귀');
const carts=G.S.mons.filter(m=>m.warmPot);
check(carts.length===4,'등불솥 네 곳');
p.inv.red=p.inv.orange=0;
const iron=p.res.frostResin, rand=Math.random;
Math.random=()=>.1;F.killMon(carts[0]);Math.random=rand;
check(p.inv.red===14 && p.inv.orange===1 && p.res.frostResin===iron+1,'첫 등불솥 약탈');
p.inv.red=10000;const depot={...G.depotOf()};F.killMon(carts[3]);
check(p.depot.red===depot.red+10 && p.depot.orange===depot.orange+1,'초과 물약 창고');
place([carts[0].x,carts[0].y]);const troll=G.S.mons.find(m=>m.kind==='frostTroll');
Object.assign(troll,{x:p.x+1,y:p.y,usedShell:true,shellUntil:G.S.t+3});const life=troll.hp;
p.hp-=10;check(G.drink('red'),'빨강 음용');check(troll.hp<life && troll.shellUntil===0 && p.potSteamReady===G.S.t+1.8,'온기 파동');
const savedPot=G.readSave().wasteCarts['pot:'+carts[0].homeX+','+carts[0].homeY];
check(savedPot===50,'등불솥 재생 시간 저장');
G.S.t+=50; G.update(.05);check(!carts[0].dead,'등불솥 재생');
walk(W.frostroot.at);check(G.S.cave?.site==='frostroot','뿌리 동굴 입장');
const layout=JSON.stringify(G.S.cave.layout.tiles);
p.hp=p.maxhp;p.frostStacks=2;p.frostUntil=G.S.t+5;
const caveHp=p.hp;T.hurtPlayer(10000,G.S.mons[0]);
check(caveHp-p.hp===Math.floor(p.maxhp*.12),'동굴 일반 적 단발 상한');
G.saveGame();G.loadGame();check(JSON.stringify(G.S.cave.layout.tiles)===layout,'회랑 저장');
F.openDungeonFloor(2);G.saveGame();G.loadGame();p=G.S.p;
check(G.S.cave.floor===2 && G.S.cave.fight.m.max===5400,'문지기 복원');
let money=p.gold, ore=p.res.frostResin,scroll=p.mats.weapon+p.mats.armor;
const supervisor=G.S.cave.fight.m;
p.hp=p.maxhp;const gateHp=p.hp;
T.hurtPlayer(10000,supervisor,false,{frostHit:2});
check(gateHp-p.hp===Math.floor(p.maxhp*.12) && p.frostStacks===2,'문지기 동상과 단발 상한');
supervisor.hp=supervisor.max*.5;F.updateMon(supervisor,.05);
check(G.S.cave.fight.prop?.bossProp.kind==='ore','반피 얼음 지맥 기둥');
F.killMon(supervisor);
check(p.gold===money+220 && p.res.frostResin===ore+4 && p.mats.weapon+p.mats.armor===scroll+2,'뿌리 동굴 보상');
place(G.S.cave.layout.stairs);F.updateDungeon(.05);
check(G.mapRegion==='taiga' && at(W.frostroot.approach) && p.dungeons.frostroot.wins===1,'뿌리 동굴 귀환');
walk(B.gate);const f=G.S.steppeFight;
check(f && f.m.max===B.hp,'우두머리 입장');
check(B.telegraphPalette.line==='#e8c252' && B.telegraphPalette.fill==='#6ad8e644','예고 색');
const tick=()=>{G.S.t+=.05;F.updateMon(f.m,.05);};
const until=fn=>{for(let i=0;i<900 && !fn();i++) tick();check(fn(),'우두머리 단계 진행');};
p.hp=p.maxhp=250;
until(()=>f.action?.type==='basic' && G.parryTime(f.m)>0);
F.hurtMon(f.m,2,{ref:p,swing:{...F.newSwing(),basic:true},heavy:true});
check(!f.action && Math.abs(f.m.staggerUntil-G.S.t-.8)<1e-6,'기본 공격 패링');
G.S.t=f.m.parryAt+.01;
until(()=>f.action?.part.parryable && G.parryTime(f.m)>0);
F.hurtMon(f.m,2,{ref:p,swing:F.newSwing(),heavy:true});
check(!f.pattern && !f.action,'내려찍기 패링');
G.S.t++;const hp=p.hp;T.hurtPlayer(9999,f.m);
check(hp-p.hp===30 && p.reboundUntil===G.S.t+.5,'단발 12%와 주황 수혈');
f.m.hp=f.m.max*.69;until(()=>f.cart);check(f.cart.warmPot && f.cart.max===160,'보스 등불솥');
until(()=>f.adds.length===4);
check(new Set(f.adds.map(m=>[m.homeX,m.homeY].join())).size===4,'포위 네 방향');
f.m.hp=f.m.max*.34; until(()=>f.action?.type==='lines');check(f.pattern.parts.length===3 && !f.adds.length,'호위 퇴장과 혹한의 숨결');
p.hp=p.maxhp;p.race='elf';p.frostStacks=2;p.frostUntil=G.S.t+5;G.S.t++;const lifeBefore=p.hp;
T.hurtPlayer(1000,f.m,false,{frostHit:1});check(lifeBefore-p.hp===Math.floor(p.maxhp*.12),'동상 상한');
p.up.warmCone=true;p.warmConeUntil=G.S.t+4;G.S.t++;const warmHp=p.hp;
T.hurtPlayer(1000,f.m,false,{frostHit:1});check(warmHp-p.hp===Math.round(Math.floor(p.maxhp*.12)*.85) && p.reboundUntil===G.S.t+.5,'클램프 뒤 온기 경감');
p.up.warmCone=false;p.reboundUntil=0;G.S.t++;
T.hurtPlayer(1000,f.m,false,{type:'basic'});check(!p.reboundUntil,'일반 공격 수혈 방지');
ore=p.res.frostResin;F.killMon(f.m);check(p.regions.taiga.bossFirst && p.res.frostResin===ore+5,'우두머리 보상');
place(W.camp);check(G.takeCoachHomeland('frost_bough'),'서리솔 마을 역마차');
walk([8,8]);walk(D.HOMELANDS.frost_bough.parentLink.homeAt);
check(G.mapRegion==='taiga' && at([10.5,13.5]),'역마차 방문 뒤 산길 복귀');
place(W.camp);check(G.takeCoach('basin'),'본성 복귀');
p.lv=24;p.xp=0;[25150,27500,30000].forEach(T.gainXp);check(p.lv===27 && p.xp===0,'최고 레벨');
p.regions.plateau.bossFirst=p.regions.waste.bossFirst=true;G.guildOf().level=3;
check(G.trainingCap()===24 && G.speedTier('knight',27).aspd===D.CLASSES.knight.speedTiers.at(-1)[1]*1.17,'성장');
p.res.frostResin=40;p.gold=4150;p.up.redMastery=2;p.gear.weapon.blackIron=p.gear.armor.blackIron=true;
const w=G.gearAtk(),a=G.gearDef(),enh=p.gear.weapon.lv,red=G.potHeal('red'),orange=G.potHeal('orange');
check(G.forgeFrostResin('weapon') && G.forgeFrostResin('armor') && p.gear.weapon.lv===enh && G.gearAtk()===w+3 && G.gearDef()===a+2,'은솔 단조');
check(G.refineRedPotion() && G.potHeal('red')===red+1 && G.potHeal('orange')===orange+2,'3차 정련');
check(G.upgradeFrostCoil() && p.well.frostCoil && p.gold===0 && p.res.frostResin===0,'증류관');
const forgedStats=[p.atk,p.def];
G.loadGame();p=G.S.p;check(p.atk===forgedStats[0] && p.def===forgedStats[1] && G.gearAtk()===w+3 && p.up.redMastery===3 && p.well.frostCoil,'시설 복원');
p.depot={red:0,orange:0};p.well.rRem=0;G.updateWell(60);
check(p.depot.red===D.WELL.levels[p.well.lv].redPerMin+3,'증류관 분당 생산');
p.inv.red=p.inv.orange=0;check(G.depotTake('red',1)===1 && p.coilUntil===G.S.t+180,'인출 온기');
p.frostStacks=p.frostUntil=p.frostImmuneUntil=0;
T.applyFrost(p,troll);check(!p.frostStacks && !p.coilUntil,'첫 동상 방어');
T.applyFrost(p,troll);check(p.frostStacks===1,'두 번째 동상 적용');
for (const won of [false,true]) for (const threat of [0,1,2,3]) {
  p.regions.taiga.bossFirst=won;
  const wave={key:'crypt',total:48,act:0,reinforced:true,threat},kinds=[];
  for(let i=0;i<48;i++) kinds.push(T.floodTroop(wave,Math.floor(i/16),i,i%16).kind);
  const enabled=won && threat>0;
  check(['frostTroll','iceStag'].every(k=>kinds.includes(k)===enabled),'북문 편성 '+threat);
  T.addSiegeChest(p.x,p.y,true,threat,'north');ore=p.res.frostResin;T.claimSiegeChests(p);
  check(p.res.frostResin-ore===(enabled?threat:0),'북문 상자 '+threat);
}
print('v1.50 진행·저장·전투 기믹 단위 검사 통과');
if (!Array.from(arguments).includes('--flow-only')) {
  let games=0,peak=0; const failures=[];
  function measure(tool,args) {
    const env=createGlobalObject(),rows=[];env.arguments=[root,...args];env.print=line=>rows.push(JSON.parse(line));
    env.load(root+'/tools/'+tool+'.js');return rows;
  }
  function sample(site,n,lv,classes,party,extra=[]) {
    const rows=measure('balance-sim',[site,String(n),lv,classes,'roam',String(party),'body','--gear=normal','--hunt-bench','--boss-hit','--cut-seeds=0',...extra]);
    for (const row of rows) {
      games+=row.seeds;peak=Math.max(peak,row.singleHitPct);
      print(JSON.stringify({...row,race:extra.includes('--elf-hero')?'elf':'human'}));
      if (row.cls==='knight' && row.id.startsWith('taiga/nest') && !(row.pressure>=60 && row.pressure<=75))
        failures.push(row.id+' 기사 압박 '+row.pressure+'%');
      if (row.id==='taiga/boss' && !(row.killTime>=68 && row.killTime<=82 && row.maxPressure4s>=120 && row.maxPressure4s<=140))
        failures.push(row.cls+' '+row.id+' 처치 '+row.killTime+'초, 4초 피크 '+row.maxPressure4s+'%');
      const won=(row.kills==null || row.kills===n) && (row.clears==null || row.clears===n);
      if (!won || row.deaths || row.peakEnemyFramePct>12.01 || !(row.singleHitPct<=12.000001)) failures.push(row.id);
    }
  }
  sample('^taiga/nest',2,'recommended','knight,berserker,archer,mage',0);
  sample('^taiga/frostRidge$',4,'24','knight',2);
  const walks=measure('v062-walk',['expedition','frostroot','1','6','0','23','knight','--finite','--passive','--gear=normal','--red=420']);
  games+=walks.length;for (const row of walks) print(JSON.stringify(row)); if (!(walks.length===6 && walks.every(r=>r.clear && r.reached===2))) failures.push('도보 원정');
  sample('^taiga/boss$',2,'25','knight,berserker,lancer,archer,mage',0);
  for (const race of ['human','elf']) sample('^taiga/boss$',3,'25','archer,lancer',0,race==='elf'?['--elf-hero']:[]);
  check(games===64,'표본 수');check(!failures.length,'미달 '+failures.join(', '));print('들판 32 · 동행 4 · 원정 6 · 우두머리 22 · 합계 '+games+'판 · 들판/보스 단발 최대 '+peak.toFixed(4)+'%');
}
