// game/ 에서 jsc tools/v059-party.js -- .
const root = arguments[0] || '.';
load(root+'/tools/party-engine.js');
for (const level of [1,2,3]) {
  const p=fresh(level);
  for(let i=0;i<level;i++) hire('archer');
  const extra=hire('knight'), gold=p.gold;
  check(!G.guildOrder(0,'escort')&&p.gold===gold,'인원 초과 비용 차단');
  G.guildAssign(0,extra.id);
  check(G.guildOrder(0,'escort')&&!G.guildOrder(0,'escort'),'길드 정원·재출발 차단');
  const party=G.escortParty(), a=G.guildMembers(party)[0];
  check(!G.guildPost(0,a.id)&&!G.guildAssign(1,a.id)&&!G.guildDismiss(a.id),'겸임 차단');
  check(G.guildAssign(1,extra.id)&&!G.guildOrder(1,'escort'),'동행 한 조');
  outside(p);
  check(!G.guildRecall(0)&&!G.guildAssign(0,a.id),'성 밖 복귀·편성 차단');
  check(G.toggleEscort()&&party.mission.command==='hold','지점 명령');
  const {x,y}=a; F.updateEscort(.1); check(close(a.x,x)&&close(a.y,y),'지점 유지');
  G.saveGame(); const d=G.readSave();
  check(d.v===16&&G.loadGame()&&G.guildOf().parties[0].mission.command==='hold','v16 동행 명령 재개');
  check(G.S.p.gold===d.gold&&G.depotOf().red===0&&G.escortParty().mission.cart.red===64-18*level&&G.guildOf().roster[0].escortRed===18,'로드 재지불·재보급 없음');
  check(G.toggleEscort()&&G.escortParty().mission.command==='follow','따라와 명령');
}
{
  fresh(); const a=hire('archer'), b=hire('mage');
  b.traits[0]='careful'; G.depotOf().red=19; G.depotOf().orange=0;
  check(G.guildOrder(0,'escort')&&a.escortRed===18&&b.escortRed===1&&G.depotOf().orange===0,'주머니 분배');
  a.hp=a.max*.35; b.hp=b.max*.54; F.updateEscort(.05);
  check(a.escortRed===18&&b.escortRed===0,'35%/55% 문턱');
  a.hp=a.max*.34; F.updateEscort(.05); check(a.escortRed===17,'일반 복용');
  G.depotOf().red=20;
  for(let i=0;i<17;i++){a.hp=2;F.updateEscort(1.21);}
  check(a.hp>0&&a.escortRed===0&&G.depotOf().red===20,'소진 후 생존·창고 분리');
  const p=G.S.p; outside(p); F.alignEscort(G.escortParty());
  const enemy=F.spawnMon('orc',a.x,a.y); a.hp=1;
  F.hurtPlayer(20,enemy);
  check(!a.hp&&a.respawn===60&&!G.escortParty().ids.includes(a.id),'적 명중 → 귀환');
  F.updateGuild(59,0); check(!a.hp,'59초 회복 중');
  F.updateGuild(1,0); check(a.hp===a.max&&!G.escortParty().ids.includes(a.id),'60초 후 대기');
}
{
  const p=fresh(), a=hire('archer',5,'normal');
  G.guildOrder(0,'escort'); outside(p); F.alignEscort(G.escortParty());
  const m=F.spawnMon('slime',p.x+.5,p.y); m.hp=1; p.target=m;
  F.updateEscort(.05);
  check(m.dead&&p.xp===m.d.xp&&a.xp===m.d.xp&&p.kills===1,'들판 보상·동행 경험치');
  check(G.drops.some(d=>d.kind==='gold'&&d.n===m.d.gold)&&!G.guildOf().loot.gold,'보통 골드 드롭');
  const siege=G.startSiege([['goblin',a.x,a.y]],{side:'east',test:false}).mons[0];
  const xp=p.xp; siege.hp=1;
  F.guildStrike(a,siege,10,false);
  check(p.xp===xp+siege.d.xp&&!G.guildOf().loot.gold,'성문 보상 귀속');
  check(G.enterCave('cave'),'던전 입장');
  const near=()=>Math.hypot(a.x-p.x,a.y-p.y)<2&&F.walkable(a.x,a.y);
  check(near(),'던전 동행');
  const room=G.S.cave.layout.rooms.find(r=>r.type==='small');
  [p.x,p.y]=room.center.map(n=>n+.5); F.updateDungeon(.05);
  const foe=G.S.mons.find(m=>m.encounter===room.id), oldXp=p.xp, oldGold=p.gold, allyXp=a.xp;
  a.x=foe.x; a.y=foe.y; F.guildStrike(a,foe,foe.hp,false);
  check(p.xp===oldXp+foe.d.xp&&p.gold===oldGold+foe.d.gold&&a.xp===allyXp+foe.d.xp,'던전 양측 보상');
  F.openDungeonFloor(1); [p.x,p.y]=room.center.map(n=>n+.5); F.updateDungeon(.05);
  const survivors=G.S.mons.filter(m=>m.encounter===room.id);
  check(survivors.length===room.spawns.length-1 && survivors.every(m=>m.dungeonSlot!==foe.dungeonSlot) &&
    a.xp===allyXp+foe.d.xp && p.gold===oldGold+foe.d.gold,'저장된 던전 보상 중복 차단');
  G.toggleEscort(); F.openDungeonFloor(2);
  check(near()&&G.escortParty().mission.command==='follow','층 이동 지점 해제');
  F.openDungeonFloor(5);
  const boss=G.S.cave.fight.m; boss.hp=2; F.guildStrike(a,boss,99,false);
  check(near()&&boss.hp===1&&!boss.dead,'보스방 동행·주인공 마무리');
  G.toggleEscort(); G.saveGame(); check(G.loadGame()&&G.S.cave&&G.escortParty(),'던전 저장 재개');
  const party=G.escortParty(), member=G.guildMembers(party)[0];
  check(Math.hypot(member.x-G.S.p.x,member.y-G.S.p.y)<2&&member.escortRed===18&&party.mission.command==='hold','복원한 층 옆에 정렬·명령 보존');
  G.exitCave(); const player=G.S.p;
  [player.x,player.y]=D.FIELD1.spawn;
  for (const key in player.bld) player.bld[key]=2;
  check(G.startTower(),'탑 입장');
  G.toggleEscort(); G.S.tower.phase='rest'; G.S.tower.restT=.01; G.update(.05);
  check(G.S.tower.floor===2&&party.mission.command==='follow'&&Math.hypot(member.x-player.x,member.y-player.y)<2,'탑 층 동행');
  G.endTower(true); check(G.travel(2,false,true),'지역 이동'); G.update(.05);
  check(Math.hypot(member.x-player.x,member.y-player.y)<2,'고원 동행');
}
{
  const p=fresh(), a=hire('archer',9,'normal');
  G.guildOrder(0,'escort'); outside(p); F.alignEscort(G.escortParty());
  const m=F.spawnMon('wolf',a.x,a.y+.2);
  m.target=p; m.state='chase'; G.toggleEscort(); p.x+=6;
  F.updateEscort(.05); check(m.target===p,'뒷줄 지점 근무자는 시선을 끌지 않음');
  G.setPartyBehavior(a,'together',35,2); a.cd=0;
  F.updateEscort(.05); check(m.target===a,'앞줄 지점 근무자 피격 대상');
  G.setPartyBehavior(a,'together',35);
  p.x-=6; F.updateMon(m,.05); check(m.target===p,'주인공 우선');
  G.toggleEscort(); a.x=p.x+7; a.y=p.y;
  F.camera(a.x,a.y); const x=a.x; F.updateEscort(.05);
  check(Math.abs(x-a.x)<1,'줄 안에서는 화면 안 좌표 유지');
  a.x=p.x+10; F.updateEscort(.05);
  check(Math.hypot(a.x-p.x,a.y-p.y)<=8,'화면 안에서도 여덟 칸 줄');
  a.x=p.x+100; F.camera(p.x,p.y); F.updateEscort(.05);
  check(Math.hypot(a.x-p.x,a.y-p.y)<2,'화면 밖 재정렬');
  const focus=F.spawnMon('wolf',p.x,p.y+.5), outer=F.spawnMon('wolf',p.x,p.y+3);
  m.dead=true; focus.target=outer.target=p; p.target=focus; a.cd=0; G.S.t++;
  F.updateEscort(.05);
  check(focus.hp<focus.max&&outer.hp===outer.max,'주인공 표적 집중');
  focus.hp=focus.max; p.target=null; a.cd=0; G.S.t++;
  F.updateEscort(.05);
  check(outer.hp<outer.max&&focus.hp===focus.max,'포위 외곽 우선');
}
{
  const p=fresh(), a=hire('archer');
  outside(p); const gold=p.gold, red=G.depotOf().red;
  check(!G.guildOrder(0,'escort')&&p.gold===gold&&G.depotOf().red===red,'성 밖 신규 출발 차단');
  const gate=G.wallOf().gates.east, guard=F.gateAllies('east',gate)[0];
  const enemy=F.spawnMon('wolf',guard.x,guard.y);
  const sectors=new Set(), draws=[], original=DIR8.draw;
  F.camera(guard.x,guard.y);
  DIR8.draw=(ctx,cls,act,sector,_f,_x,_y,_t,look)=>{draws.push({cls,act,sector,look});return true;};
  for(let n=0;n<8;n++){
    const angle=n*Math.PI/4, u=Math.cos(angle), v=Math.sin(angle);
    enemy.x=guard.x+(v+u/2)*.4; enemy.y=guard.y+(v-u/2)*.4;
    enemy.dummy=true; guard.cd=0;
    F.updateAlly(guard,[enemy],D.FRONT.guard,.05);
    F.drawGateAllies(); sectors.add(guard._d8);
  }
  DIR8.draw=original;
  check(sectors.size===8&&draws.filter(d=>d.cls.startsWith('knight')&&d.act==='atkA'&&d.look?.dye?.metal).length>=8,'경비병 8방향 중갑 기사 공격 시트·쇠 염색');
}
function expedition(depth,classes,full=false) {
  fresh(); const actors=classes.map(cls=>hire(cls,9)), party=G.guildOf().parties[0];
  if (full) Object.assign(G.guildOf().loot,G.GUILD_CAPS);
  check(G.guildOrder(0,'nest','cave','front',depth),'파견 출발');
  const plan=G.dispatchPlan('cave',depth,actors);
  const m=party.mission;
  Math.random=()=>.01;
  let t=0;
  while(party.mission&&t<181) {F.updateGuildDispatch(.1);t+=.1;}
  check(Math.abs(t-D.GUILD.dispatch[depth].seconds/plan.speed)<.11,'귀환 시각 '+t);
  const receipt=party.receipt;
  check(receipt&&receipt.star.cls&&receipt.star.name&&receipt.quote&&Array.isArray(receipt.injured),'영수증 필드');
  check(receipt.red+receipt.orange===m.stats.red+m.stats.orange&&receipt.floor===(depth==='boss'?5:3),'층·물약 집계');
  check(close(64+8-receipt.red-receipt.orange,
    G.depotOf().red+G.depotOf().orange),'실재고와 영수증 일치');
  const gold=G.guildOf().loot.gold;
  G.saveGame(); check(G.loadGame()&&JSON.stringify(G.guildOf().parties[0].receipt)===JSON.stringify(receipt),'영수증 저장');
  F.updateGuildDispatch(1); check(G.guildOf().loot.gold===gold,'이중 정산 차단');
  return {receipt,gold,plan,t};
}
const scout=expedition('scout',['knight','lancer','berserker','dual']);
const boss=expedition('boss',['knight','lancer','berserker','dual']);
check(close(scout.t,90)&&close(boss.t,180)&&boss.gold>scout.gold&&boss.receipt.boxes>scout.receipt.boxes&&
  boss.receipt.result.includes('격파'),'두 깊이 보상·보스 판정');
const fast=expedition('scout',['archer','archer','mage','knight'],true);
check(fast.receipt.boxes===0&&fast.t<90&&fast.plan.support,'상자 한도·귀환 단축');
{
  fresh(); const a=hire('archer',1);
  const none=G.dispatchPlan('crypt','boss',[a]), front=G.dispatchPlan('crypt','boss',[{...a,cls:'dual'}]);
  const healer=G.dispatchPlan('crypt','boss',[{...a,cls:'mage'}]);
  check(none.damage>front.damage&&healer.damage<none.damage&&none.safety==='위험','편성 피해 계수');
  G.guildOrder(0,'nest','cave','front','boss'); a.hp=1; F.updateGuildDispatch(10);
  check(G.guildOf().parties[0].receipt.injured.includes(a.name),'부상자 영수증');
}
// Equal-level, equally wounded front line. The fourth member changes from dual to mage.
function dispatchBottles(lastClass) {
  fresh(); const party=G.guildOf().parties[0];
  const team=['knight','lancer','dual',lastClass].map(cls=>hire(cls,5,'normal'));
  G.guildOrder(0,'nest','cave','front','scout');
  for(const a of team) a.hp=a.max*.4;
  for(let i=0;i<900 && party.mission;i++) F.updateGuildDispatch(.1);
  return party.receipt.red+party.receipt.orange;
}
const withoutSupport=dispatchBottles('dual'), withSupport=dispatchBottles('mage');
check(withSupport<withoutSupport,'지원의 실제 병 소모 감소 '+withSupport+'/'+withoutSupport);
print('같은 부상 상태 정찰 소모 · 법사 없음 '+withoutSupport+'병 / 법사 있음 '+withSupport+'병');
for(let level=1;level<=3;level++){
  fresh(level); const keys=['cave','watch','den'];
  for(let i=0;i<G.guildOf().parties.length;i++){
    hire('knight',9,'normal',i);
    check(G.guildOrder(i,'nest',keys[i])===(i<level),'동시 파견 정원');
  }
}
print('동행 편성·보급·부상·명령·보상·장면 이동·v16 왕복 및 가상 파견·영수증 통과');

check(D.GUILD.escort.caps.slice(1).every((cap,i)=>cap<=[.20,.32,.36][i]),'인원별 출시 상한');
const peaks=[0,0,0,0], teams=[['berserker','archer','dual'],['thrower','mage','crossbow'],['knight','lancer','archer'],['wizard','wizard','wizard']];
for(const cls of Object.keys(D.CLASSES)){
  for(const dense of [false,true]){
    const solo=measure(cls,0,dense,false,[]);
    for(const flag of [false,true]){
      const base=flag?measure(cls,0,dense,true,[]):solo;
      for(const count of [1,2,3]) for(const team of teams){
        const extra=measure(cls,count,dense,flag,team)-base, ratio=extra/solo;
        check(extra>0 && ratio<=D.GUILD.escort.caps[count]+1e-9,cls+' '+count+'명 '+dense+'/'+flag+' '+ratio);
        peaks[count]=Math.max(peaks[count],100*ratio);
      }
    }
  }
}
// Check the weak and fast endpoints with normal adventurers (no specialty windup).
for(const lv of [5,18]) for(const cls of Object.keys(D.CLASSES)){
  const solo=measure(cls,0,false,false,[],lv);
  const base=measure(cls,0,false,true,[],lv);
  for(const count of [1,2,3]){
    const extra=measure(cls,count,false,true,['crossbow','dual','archer'],lv,'normal')-base;
    const ratio=extra/solo;
    check(extra>0 && ratio<=D.GUILD.escort.caps[count],cls+' Lv'+lv+' 일반 '+ratio);
    peaks[count]=Math.max(peaks[count],100*ratio);
  }
}
print('60초 10직업 단독/동행 · 단일/6기 · 깃발 끔/켬 · 4개 영웅 편성 최대 추가 피해율 '+peaks.slice(1).map(n=>n.toFixed(2)+'%').join(' / '));

// The same 60-second budget, with a nearby focus and a shooter in the outer group.
for (const mode of ['outer','shooter']) {
  const values=[], team=['archer','thrower','crossbow'];
  const sample=(n,flag)=>measure('archer',n,true,flag,team,9,'hero',mode);
  const solo=sample(0,false);
  for (const flag of [false,true]) {
    const base=flag?sample(0,true):solo;
    for (const n of [1,2,3]) {
      const extra=(sample(n,flag)-base)/solo;
      check(extra>0 && extra<=D.GUILD.escort.caps[n],mode+' '+n+'명 화력 '+extra);
      values[n]=Math.max(values[n]||0,extra*100);
    }
  }
  print(mode+' 60초 추가 피해율 '+values.slice(1).map(v=>v.toFixed(2)+'%').join(' / '));
}

// Exercise the guild's delegated clicks and the shared HUD/pad state using real UI code.
{
  const p=fresh(), a=hire('archer');
  const code=readFile(root+'/js/ui.js');
  (0,eval)(code.replace('  return ui;',`  ui.partyTestOpen=()=>{activeShopTab='guild';renderGuild(window.GAME.S.p);};
    ui.partyTestClick=guildClick; return ui;`));
  const click=op=>{
    const pane=document.getElementById('guild-wide').hidden?'guild-info':'guild-wide';
    const html=document.getElementById('guild-nav').innerHTML+document.getElementById(pane).innerHTML;
    check(html.includes('data-guild="'+op+'"'),'길드 조작 경로 '+op);
    UI.partyTestClick({target:{closest:()=>({dataset:{guild:op}})}});
  };
  const box=document.getElementById('guild-wide'), button=element();
  UI.partyTestOpen(); click('view:dispatch');
  check(box.innerHTML.includes('얕은 정찰')&&box.innerHTML.includes('앞줄 없음')&&box.innerHTML.includes('위험'),'출발 전 구성 안내');
  click('depth:boss'); click('order:nest:cave'); click('recall');
  click('view:supplies');
  check(box.innerHTML.includes('guild-receipt')&&box.innerHTML.includes('art/px/dir/archer_idle.png')&&box.innerHTML.includes(a.name),'영수증 그림·활약자');
  click('receipt:'+G.guildOf().parties[0].receipt.seq);
  check(!box.innerHTML.includes('guild-receipt'),'영수증 닫기');
  UI.syncEscortButton(button,G); check(button.hidden,'빈 편성 버튼 숨김');
  click('view:team'); click('order:escort');
  UI.syncEscortButton(button,G); check(!button.hidden&&button.textContent==='따라와','동행 출발 버튼');
  for(const fn of hotkeys) fn({key:'z',repeat:false});
  UI.syncEscortButton(button,G); check(button.textContent==='여기 지켜','Z 단축키·버튼 동기화');
  click('recall'); UI.syncEscortButton(button,G); check(button.hidden,'복귀 버튼 숨김');
  print('길드 출발·회수·영수증·키보드·명령 버튼 상태 통과');
}
