// game/에서 jsc tools/v140-orc-home.js -- .
const root=arguments[0] || '.', HKEY='red-potion-unlocks-v1';
function instrumentWalk(src) {
  return src.replace('  window.GAME = {','  window.homeTest={updateWorldPaths,updateRecall,hurtPlayer,gainXp,tickHomeBoss,walkable,finishSummon,losePoise,currentPoise,addGuildRecruit,guildRecruit,regionProgress,raceIncoming,raceBasic,beastState,racePotion,get map(){return curMapRegion}};\n  window.GAME = {');
}
const shellLoad=load;
globalThis.load=path=>{
  if (path.endsWith('/js/sprites.js')) {
    const create=document.createElement;
    document.createElement=tag=>{
      const el=create(tag);
      if (tag==='button') el.append=label=>{el.textContent=label;};
      if (tag==='canvas') el.toDataURL=()=>'data:,';
      return el;
    };
  }
  return shellLoad(path);
};
load(root+'/tools/v062-engine.js');
globalThis.load=shellLoad;
const G=GAME,F=fightTest,T=homeTest,D=DATA,h=D.HOMELANDS.slag_forge;
const check=(ok,name)=>{if (!ok) throw Error(name);};
const place=(p,at)=>{[p.x,p.y]=at;};
const at=(p,point)=>p.x===point[0] && p.y===point[1];

localStorage.removeItem=k=>localStorage.data.delete(k);
function roundTrip() {
  const p=G.S.p, pos=[p.x,p.y], origin=[p.originRace,p.originTown], q=JSON.stringify(p.homeland);
  G.saveGame();
  const d=G.readSave();
  check(d.origin.race===h.race && d.origin.town===h.id,'저장 출신');
  check(d.v===16 && D.WORLD_REGIONS[d.regionId] && d.regionId===(p.homeland.active?h.parentRegion:'basin'),'저장 지역');
  const b=G.exportBackup(); G.markBackup(b.at);
  const snapshot=JSON.stringify(G.readSave());
  check(b.code.startsWith('RP1:') && G.loadGame(),'이어하기');
  G.replaceBackup(b.code);
  const loaded=G.S.p;
  check(JSON.stringify(G.readSave())===snapshot && JSON.stringify(loaded.homeland)===q &&
    at(loaded,pos) && loaded.originRace===origin[0] && loaded.originTown===origin[1] && loaded.race===p.race,'백업 왕복');
  return loaded;
}
// v1.29의 시드 131 스냅샷. 난수 스트림과 실제 몬스터 배치를 함께 비교한다.
const nextRandom=rng(131); let randomCalls=0;
Math.random=()=>{randomCalls++;return nextRandom();};
G.newGame('knight','male');

check(randomCalls===2 * firstFieldCount() && G.S.mons.length===firstFieldCount() && firstFieldSnapshot(G.S.mons) && at(G.S.p,D.FIELD1.spawn),'인간 시작 시드');
Math.random=rng(131);
check(Object.keys(h.monsters).every(id=>!(id in D.MONSTERS)),'고향 마물 원본 분리');
check(!G.startRaceUnlocked('orc'),'빈 저장 잠금');
const nodes=id=>document.getElementById(id);
const options=nodes('pick-options');
for (const el of [options,nodes('classes')]) el.appendChild=child=>el.children.push(child);
Object.defineProperty(options,'textContent',{set(){this.children.length=0;}});
document.querySelectorAll=()=>[];
globalThis.Option=class {};
globalThis.WORLD_MAP={prepare:()=>Promise.resolve(),draw:noop};
globalThis.requestAnimationFrame=noop;
nodes('world-select').add=nodes('pick-title').focus=nodes('world-close').focus=nodes('world-open').focus=nodes('skill-book').showModal=noop;
load(root+'/js/ui.js'); UI.init();
const pick=label=>options.children.find(b=>b.textContent===label);
const liveUI=UI;
check(options.children.length===6 && pick('인간') && !pick('인간').disabled &&
  options.children.filter(b=>b.disabled && b.textContent.endsWith(' · 잠김')).length===5 &&
  pick('오크 · 잠김')?.disabled,'빈 저장 시작 화면');
globalThis.UI=new Proxy({},{get:()=>noop});
G.newGame('knight');
let p=G.S.p;
G.unlockStage(2,true);
function winWest(key) {
  check(G.enterCave(key),'서쪽 던전 입장 '+key);
  F.openDungeonFloor(DUNGEON.definitions[key].floors);
  F.killMon(G.S.cave.fight.m); G.exitCave();
}
winWest('mine'); check(!G.startRaceUnlocked('orc'),'광산만 완료');
T.guildRecruit(0);
check(G.guildOf().met.orc && G.guildOf().recruits.some(a=>a.race==='orc'),'광산 첫 방문 지원자');
winWest('fort'); check(!G.startRaceUnlocked('orc') && p.regions.waste.open,'두 보스 길목 개방');
place(p,D.FIELD1.exits.west); T.updateWorldPaths();
place(p,D.WASTE_WARLORD.gate); T.updateWorldPaths(); F.killMon(G.S.steppeFight.m);
check(JSON.parse(localStorage.getItem(HKEY)).races.orc,'대족장 해금');
place(p,D.WORLD_REGIONS.waste.links[0].at); T.updateWorldPaths();
for (let v=1;v<=15;v++) {
  const record=T.regionProgress({v,dungeons:{mine:{wins:1},fort:{wins:3}}}).waste;
  check(record.open && record.bossFirst,'과거 서쪽 승리 기록 v'+v);
}
for (const region of ['plateau','steppe']) p.regions[region].bossFirst=true;
const totals={}, guild=G.guildOf();
for (let i=0;i<3000;i++) {
  let calls=0;
  T.addGuildRecruit(guild,0,()=>++calls===5 ? (i+.5)/3000/400 : .5);
  const race=guild.recruits.pop().race;
  totals[race]=(totals[race] || 0)+1;
  check(calls===5,'모집 난수 횟수');
}
check(totals.human===900 && ['orc','beastfolk','dwarf'].every(k=>totals[k]===700),'동시 해금 비율과 인간 30%');
G.newGame('peddler','male',{race:'orc'});
p=G.S.p;
check(p.originRace===h.race && p.originTown===h.id && p.guide.skipped && p.depot.red===80 && p.depot.orange===6,'약장수 출신과 창고');
p.gold=10000; p.inv.jelly=100;
const stock=p.depot.red;
G.updateWell(3600); check(!G.canUpgradeWell() && p.depot.red===stock,'고향 우물 격리');
for (let i=0;i<2;i++) {
  place(p,h.trial.gate); G.update(.01);
  check(p.haul.cart?.red>0,'고향 출정 적재');
  place(p,h.spawn); G.update(.01);
  check(p.haul.cartHome==='ready' && !p.haul.cart,'고향 수레 반납');
}
G.newGame('knight','male',{race:'orc',guide:true}); p=G.S.p;
check(p.originRace===h.race && p.race===h.race && p.originTown===h.id && p.guide.skipped &&
  p.depot.red===80 && p.depot.orange===6 && at(p,h.spawn) && G.atEscortCamp() && G.tiles.length===36 &&
  T.map==='home:'+h.id && G.S.steppePacks.length===3,'오크 첫 출발');
place(p,h.parentLink.homeAt); T.updateWorldPaths(); check(p.homeland.active && !G.ironEmberOpen() && !G.mixIronEmber() && !G.canCoach('basin'),'북쪽 오르막 잠금');
check(G.townReturn(),'귀환 시작'); T.updateRecall(2); check(at(p,h.spawn),'귀환 도착');
p.dead=true; G.respawn(); check(!p.dead && at(p,h.spawn),'고향 부활');
place(p,[14.23456,18.12345]); p=roundTrip();
let stores=G.depotOf().red+p.inv.red;
for (const m of G.S.mons.slice(0,h.cull.count)) F.killMon(m);
check(p.homeland.quest==='trial' && p.homeland.kills===12 && p.gold===90 && G.depotOf().red+p.inv.red===stores+30,'열두 마리 의뢰');
place(p,h.trial.gate); T.updateWorldPaths(); check(!G.S.homeBoss,'Lv4 시련 잠금');
// 실제 처치 보상으로 다음 레벨에 닿는지 검사한다.
function huntToLevel(level) {
  for (let wave=0;wave<20 && p.lv<level;wave++) {
    for (const m of G.S.mons) {
      if (m.dead) { m.respawnT=0; F.updateMon(m,.05); }
      if (!m.dead) F.killMon(m);
      if (p.lv>=level) break;
    }
  }
  check(p.lv>=level,'고향 사냥으로 Lv'+level+' 달성');
}
huntToLevel(h.trial.level);
T.updateWorldPaths(); let boss=G.S.homeBoss;
check(boss?.d.name===h.trial.name,'철문 시련 시작');
place(p,[boss.x-1,boss.y]); T.tickHomeBoss(boss,.05);
check(boss.warning.at-G.S.t===1.5 && !boss.warning.line,'원형 예고');
p.hp=p.maxhp; const before=p.hp; G.S.t+=1.5; T.tickHomeBoss(boss,.05);
check(before>p.hp && before-p.hp<=Math.floor(p.maxhp*.12),'내려찍기 피해 상한');
boss.hp=boss.max/2; G.S.t+=2; T.tickHomeBoss(boss,.05);
check(G.S.mons.filter(m=>m.trialAdd && m.kind==='clanConscript').length===2 && boss.warning.line && boss.warning.at-G.S.t===1.5,'호위 둘과 돌진 예고');
check(at(boss.totem,[boss.x+h.trial.totem.offset[0],boss.y+h.trial.totem.offset[1]]),'군기 위치');
const lane=boss.warning, prior=p.hp;
G.S.t=lane.at; T.tickHomeBoss(boss,.05);
check(at(boss,[lane.x+lane.dx*lane.length,lane.y+lane.dy*lane.length]) &&
  prior>p.hp && prior-p.hp<=Math.floor(p.maxhp*.12),'직선 돌진과 피해 상한');
const flag=boss.totem;
check(flag?.bossProp && flag.trialAdd && flag.hp===85 && flag.d.spd===0 &&
  flag.d.name==='대부족 군기' && G.S.mons.filter(m=>m.trialAdd).length===3,'대부족 군기 생성');
p.maxhp+=200; // 상한보다 작은 평타에서 군기의 배율을 구별한다.
const boosted=bossBasic();
F.hurtMon(flag,1000,{ref:p});
check(flag.dead && !G.S.mons.includes(flag),'군기 파괴');
function bossBasic() {
  place(p,[boss.x-.5,boss.y]); p.hp=p.maxhp;
  boss.nextAttack=G.S.t+1; boss.basicAt=G.S.t;
  T.tickHomeBoss(boss,0);
  return p.maxhp-p.hp;
}
const normal=bossBasic();
check(boosted>normal && Math.abs(boosted-1.18*Math.max(1,Math.round(boss.d.atk*.78*1.15-(p.def-G.gearDef())*.18)-G.gearDef()))<1e-7,'군기 평타 강화와 해제');
p.maxhp-=200; p.hp=p.maxhp;
const gold=p.gold; F.killMon(boss);
check(p.homeland.trialWon && p.gold===gold+120,'첫 승리 보상');
huntToLevel(h.join.minLv);
check(p.lv===5 && G.completeHomeland() && !G.completeHomeland() && p.tokens===14 && p.cleared.slice(1,6).every(Boolean) &&
  p.raid5 && G.S.stage===2 && G.guildOf().met.orc && at(p,D.FIELD1.spawn) && G.mixIronEmber(),'본성 합류');
p=roundTrip();
check(p.up.ironEmber && !p.regions.waste.open,'출신 배합제 저장');
check(G.mixIronEmber() && !p.up.ironEmber && G.mixIronEmber(),'배합 빼기와 다시 섞기');
check(G.changeRace('human') && p.originRace===h.race && p.originTown===h.id && G.takeCoachHomeland(h.id),'인간 변신과 귀향');
const homeFoe=G.S.mons[0];
place(p,[homeFoe.x+.4,homeFoe.y]); homeFoe.target=p; homeFoe.asleep=false;
p.hp-=10;
check(G.drink('red') && p.ironEmberUntil===G.S.t+4,'귀향 뒤 빨간 물약으로 무쇠 불씨');
const guard=G.S.mons.find(m=>m.d.poiseMax===14);
const poise=T.currentPoise(guard); T.losePoise(guard,4);
check(T.currentPoise(guard)===poise-6,'불씨 가루 자세력');
const incoming=state=>{
  G.S.t+=.05; p.hp=p.maxhp;
  T.hurtPlayer(10,{state,x:p.x+1,y:p.y,d:{range:1}});
  return p.maxhp-p.hp;
};
check(incoming('chase')===10 && incoming('charging')===Math.round(10*.85),'일반 타격과 돌진 15% 경감');
G.S.t=p.ironEmberUntil; check(incoming('charging')===10,'불씨 효과 만료');
place(p,h.npcs.elder.at); p.lv=8;
const {weapon,armor}=p.mats;
check(G.claimHomelandMilestone() && !G.claimHomelandMilestone() && p.mats.weapon===weapon+1,'Lv8 이정표');
p.lv=12; check(G.claimHomelandMilestone() && !G.claimHomelandMilestone() && p.mats.armor===armor+1,'Lv12 이정표');
const now=Date.now;
check(Math.abs(p.raceReadyAt-now()-300000)<5000,'5분 대기');
Date.now=()=>p.raceReadyAt-1;
check(!G.changeRace(h.race),'종족 대기시간');
Date.now=()=>p.raceReadyAt;
check(G.changeRace(h.race) && G.takeCoach('basin') && T.map===1,'태생 복귀와 본성 역마차');
Date.now=now;
G.newGame('mage'); p=G.S.p;
check(G.startRaceUnlocked('orc') && !G.canCoachHomeland(h.id),'새 판 해금 유지 · 미방문');
G.unlockStage(2,true);
place(p,h.parentLink.basinAt); T.updateWorldPaths();
check(T.map===1 && T.walkable(...h.parentLink.basinAt),'서쪽 협곡 잠금과 통행');
winWest('fort'); winWest('mine');
place(p,h.camp); T.updateWorldPaths();
place(p,h.parentLink.basinAt); T.updateWorldPaths();
check(p.homelands[h.id].visited && p.homeland.done && !G.homelandGoal(),'인간 도보 방문');
p.lv=7; const old=[p.xp,p.gold,G.drops.length]; F.killMon(G.S.mons[0]);
check(old.join()===[p.xp,p.gold,G.drops.length].join(),'고레벨 보상 차단');
place(p,h.camp); T.updateWorldPaths(); place(p,h.parentLink.homeAt); T.updateWorldPaths();
check(T.map===1 && at(p,h.parentLink.basinAt),'서쪽 협곡 복귀');
place(p,D.FIELD1.spawn); check(G.canCoachHomeland(h.id),'방문자 역마차');
// 시작 화면을 다시 열어 계정 해금 단추와 선택 경로까지 검사한다.
globalThis.UI=liveUI; liveUI.toggleWorldMap();
nodes('world-select').value='waste'; nodes('world-select').onchange();
const coach=nodes('world-home');
check(!coach.hidden && coach.textContent==='무쇠화로 부락으로 역마차','세계지도 귀향 단추');
coach.onclick(); check(T.map==='home:'+h.id,'세계지도 역마차 도착');
nodes('again').onclick();
check(pick('오크 · 무쇠화로 부락') && !pick('오크 · 무쇠화로 부락').disabled,'해금된 시작 단추');
pick('오크 · 무쇠화로 부락').onclick();pick('남성').onclick();pick('근거리').onclick();
check(nodes('pick-path').textContent==='오크 › 남성 › 근거리','선택 경로');
nodes('classes').children.find(b=>b.dataset.cls==='knight').onclick();
check(G.S.p.race==='orc' && at(G.S.p,h.spawn),'화면에서 오크 시작');
p=G.S.p;
const foe=G.S.mons[0], other=G.S.mons[1], state=T.beastState(p);
place(p,[18,18]); place(foe,[20,18]); place(other,[20.01,18]);
for (const m of [foe,other]) Object.assign(m,{target:p,asleep:false});
const close=(a,b)=>Math.abs(a-b)<1e-8;
p.hp=p.maxhp;
check(close(T.raceIncoming(p,foe,10),11.8),'건강한 거친 호흡');
p.hp=p.maxhp*.65;
for (let i=0;i<3;i++) check(close(T.raceIncoming(p,foe,10),10.3),'부상 경계');
const hit=T.raceBasic(p,foe);
check(hit?.bonus===.24 && hit.poiseMul===1.35 && !T.raceBasic(p,foe),'네 번 피격당 맞불 한 번');
const shield=G.S.mons.find(m=>m.d.poiseMax===14);
place(shield,[18.5,18]); shield.max=shield.hp=500;
for (let i=0;i<4;i++) T.raceIncoming(p,shield,1);
const guardBefore=T.currentPoise(shield);
F.hurtMon(shield,10,{ref:p,primary:true,swing:{...F.newSwing(),basic:true,raceTarget:shield}});
check(shield.hp===488 && close(guardBefore-T.currentPoise(shield),2*1.35),'맞불 평타 실피해와 자세력');
p.hp=p.maxhp*.61+10;
T.racePotion(p,10,[foe]); check(!state.ready,'60% 초과 포효 잠금');
p.hp=p.maxhp*.6+10;
const damage=Math.max(1,Math.round(D.dmg(G.sharpenedAttack(p),1,1,foe.d.def)*.35));
const hp=foe.hp, far=other.hp;
T.racePotion(p,10,[foe,other]);
check(at(foe,[20,18]) && foe.hp===hp-damage && other.hp===far && close(state.ready,G.S.t+4.5),'포효 피해와 반경');
G.S.t+=4.49; T.racePotion(p,10,[foe]); check(foe.hp===hp-damage,'포효 대기');
G.S.t=state.ready; T.racePotion(p,10,[foe]); check(foe.hp===hp-2*damage,'포효 재발동');
globalThis.UI=new Proxy({},{get:()=>noop});
G.newGame('mage','male',{race:'orc'});
p=G.S.p; place(p,[18,18]); const target=G.S.mons[0]; place(target,[18.5,18]);
for (let i=0;i<4;i++) { G.S.t+=.1; T.hurtPlayer(1,target); }
T.finishSummon(); const sk=G.S.skels[0];
G.S.skels=[sk]; sk.rise=sk.atkCd=0; sk.target=target; place(sk,[18,18]);
const skHit=D.dmg(sk.st.atk,1,1,target.d.def),startHp=target.hp;
G.update(.01);
check(startHp-target.hp===Math.round(skHit*1.24) && !T.beastState(p).counterReady,'소환 해골 맞불 대리 소모');
print('v1.40 출발·의뢰·시련·합류·귀향·이정표·v16/RP1 통과');

// 각 사냥터에서 열 마리를 잡고 시련에서는 보스를 쓰러뜨릴 때까지 같은 엔진을 진행한다.
// 압박은 balance-sim과 같은 단위(초당 실제 피격량 / 홀드 물약의 초당 회복량)로 잰다.
function sample(cls,zone,seed) {
  Math.random=rng(seed); G.newGame(cls,'male',{race:h.race});
  const s=G.S,p=s.p,trial=zone===3,lv=zone+1,dt=.05;
  check(p.originTown===h.id && p.race===h.race,'오크 전투 표본 출신');
  if (lv>1) T.gainXp(D.XP_NEXT.slice(0,lv-1).reduce((a,b)=>a+b,0));
  G.depotTake('red','slow');
  let targetBoss;
  if (trial) {
    p.homeland.quest='trial'; place(p,h.trial.gate);
    T.updateWorldPaths(); targetBoss=s.homeBoss;
  } else place(p,h.nests[zone].at);
  let hp=p.hp,damage=0,peak=0,held=null;
  Object.defineProperty(p,'hp',{configurable:true,get:()=>hp,set(value){
    if (value<hp) {damage+=hp-value; peak=Math.max(peak,(hp-value)/p.maxhp);}
    hp=value;
  }});
  const initial=p.kills;
  const clear=()=>trial ? p.homeland.trialWon : p.kills-initial>=10;
  while (!p.dead && !clear() && s.t<160) {
    const foes=trial ? [targetBoss] : s.steppePacks[zone].members;
    if (!p.target || p.target.dead) p.target=foes.filter(m=>!m.dead)
      .sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0] || null;
    if (p.target && !p.skillCd) G.useSkill();
    const next=potionResponse(p,held);
    if (next!==held) {held=next;G.holdPotion(held);}
    G.update(dt);
  }
  G.holdPotion(null);
  const interval=Math.ceil(D.STR.hold.every/dt-1e-9)*dt;
  return {cls,zone,seed,clear:clear(),dead:p.dead,peak:100*peak,pressure:100*damage*interval/(s.t*G.potHeal('red'))};
}
function sampleAll(argumentsForHome) {
  const results=[], started=Date.now();
  const full=Array.from(argumentsForHome).includes('--full');
  const classes=full ? ['knight','peddler','berserker','archer','mage'] : ['knight', 'mage'];
  for (const cls of classes) {
    for (let zone=0;zone<4;zone++) for (let seed=1;seed<=(full ? (zone===3?4:2) : 1);seed++) {
      const row=sample(cls,zone,seed);results.push(row);
      print(JSON.stringify(row));
    }
  }
  const failed=results.filter(r=>{
    const melee=['knight','dual','lancer','berserker','peddler'].includes(r.cls);
    const [low,high]=r.zone===3 ? (melee?[48,78]:[28,65]) : (melee?[35,58]:[18,48]);
    return !r.clear || r.dead || r.peak>12.000001 || !(r.pressure>=low && r.pressure<=high);
  });
  check(results.length===(full?50:8) && Date.now()-started<120000,'전투 표본 수·시간');
  check(!failed.length,'고향 목표 미달 '+JSON.stringify(failed));
  print(results.length+'판 완주·압박·단발 통과');
}
if (!Array.from(arguments).includes('--flow-only')) sampleAll(arguments);
