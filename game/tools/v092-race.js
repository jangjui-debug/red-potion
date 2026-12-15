// v1.16 범위 규칙과 직업 설명을 반영한 고정 표본.
// game/에서 jsc tools/v092-race.js -- .
// v1.14 빨강 홀드 0.26초, 수동 입력은 실제로 마실 수 있는 시각에 보낸다.
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');
const B=D.RACES.beastfolk, saveKey='red-potion-save-v1';
for (const r of Object.values(D.RACES)) {
  check(r.id && r.description && r.name,'종족 이름과 설명');
  if (r.active) check(r.skill.text && r.strength.text && r.weakness.text && r.mark.shape,'특성 표');
  else check(r.status==='아직 만나지 못함' && !r.skill,'미해금 자리');
}
check(Object.keys(D.RACES).length===6 && D.RACES.human.active && B.active,'여섯 자리와 활성 상태');
{
  fresh(); hire('mage'); const g=G.guildOf(); F.addGuildRecruit(g); g.recruitIn=180;
  G.saveGame(); const old=G.readSave(); old.guild.schema=3; delete old.guild.met; delete old.race;
  const ids=[...old.guild.roster,...old.guild.recruits].map(a=>{delete a.race; return a.id;});
  localStorage.setItem(saveKey,JSON.stringify(old));
  for (let i=0;i<2;i++) {
    check(G.loadGame(),'옛 저장 읽기');
    const g=G.guildOf(), people=[...g.roster,...g.recruits];
    check(g.schema===4 && people.every(a=>a.race==='human') && G.S.p.race==='human' &&
      people.map(a=>a.id).join()===ids.join(),'종족 이행과 ID');
    G.saveGame();
  }
}
for (const full of [false,true]) {
  const p=fresh(), g=G.guildOf();
  if (full) { hire('knight',5); hire('archer',8); }
  g.recruits=[]; g.recruitIn=170;
  if (full) for (let i=0;i<4;i++) F.addGuildRecruit(g);
  const original=g.recruits.map(a=>a.id);
  p.regions.steppe.open=p.regions.steppe.arrived=true;
  F.moveRegion('steppe',false,true,D.WORLD_REGIONS.steppe.camp);
  check(!g.met.beastfolk,'발견 직전');
  F.updateWorldPaths();
  check(p.regions.steppe.campFound,'실제 야영지 발견');
  if (full) {
    check(g.pendingBeastLevel===7 && g.recruits.map(a=>a.id).join()===original.join(),'만원일 때 보류');
    G.saveGame(); G.loadGame();
    G.guildOf().roster[0].lv=12;
    check(G.takeCoach("basin"),"본성으로 귀환");
    check(G.guildHire(original[0]),'후보를 고용하여 빈자리 마련');
  }
  const now=G.guildOf(), guests=now.recruits.filter(a=>a.race===B.id);
  check(now.met.beastfolk && guests.length===1 && guests[0].grade==='normal' &&
    guests[0].lv===(full?7:p.lv-1),'첫 방문 등급·레벨');
  check(G.S.log.filter(e=>e.msg==='초원에서 온 수인이 길드를 찾아왔다').length===1,'첫 알림 한 줄');
  const id=guests[0].id;
  for (let i=0;i<2;i++) {
    G.saveGame(); G.loadGame(); F.updateWorldPaths();
    check(G.guildOf().recruits.filter(a=>a.race===B.id).map(a=>a.id).join()===String(id),'반복 방문·이어하기');
  }
  const guild=G.guildOf(), classes=new Set(); let seen=0;
  for (let i=0;i<4000;i++) {
    F.addGuildRecruit(guild); const a=guild.recruits.pop();
    if (a.race!==B.id) continue;
    check(a.grade==='normal' && a.traits.length===1,'일반 방문자'); classes.add(a.cls); seen++;
  }
  check(classes.size===10 && Math.abs(seen/4000-B.visitorChance)<.025,'모든 직업·방문율');
}
{
  const p=fresh(), a=hire('knight',11,'normal');
  a.race=B.id;
  check(G.guildOrder(0,'escort'),'동행 출발');
  outside(p); Object.assign(a,{x:p.x,y:p.y});
  const m=F.spawnMon('wolf',p.x+.6,p.y), n=F.spawnMon('wolf',p.x+.7,p.y);
  m.target=n.target=p; m.hp=m.max=n.hp=n.max=9999;
  const heroHp=p.hp;
  const third=F.spawnMon('wolf',p.x+.5,p.y);
  F.hurtPlayer(10,third);
  check(p.hp===heroHp-10 && close(a.max-a.hp,Math.round(4*(1+B.weakness.first)*10)/10*.75),'주인공 전량·동행만 첫 피해 가산');
  const hp=a.hp;
  F.hurtAlly(a,20,false,m); F.hurtAlly(a,20,false,m); F.hurtAlly(a,20,false,n); F.hurtAlly(a,20,false,m);
  check(close(hp-a.hp,2*(20+Math.round(200*(1+B.weakness.first))/10)*.75),'두 적의 첫 타격만 가산');
  const attack=()=>F.guildAttack(a,[m,n],0,false,false,null,0,m);
  const base=G.guildDamage(a);
  for (let i=0;i<9;i++) {
    a.cd=0; const before=m.hp; attack();
    check(before-m.hp===Math.round(base*(1+Math.min(i*B.strength.step,B.strength.cap))),'연타 피해 '+i);
  }
  a.cd=0; const next=n.hp; F.guildAttack(a,[n],0,false,false,null,0,n);
  check(next-n.hp===base,'다른 적 첫 타격');
  const heal=G.potHeal('red'); a.hp=10; a.escortOrange=0;
  check(F.guildDrink(a,0,true)==='red' && a.hp===10+heal && a.potionCd===.9,'대원 실회복과 간격');
  const state=F.beastState(a);
  check(state.left===2,'두 평타 충전');
  const swing=()=>{
    a.cd=0; const hp=m.hp; attack();
    const basic=hp-m.hp, expected=F.guildAction.get(a).claw?.amount || 0;
    G.S.t+=.10; attack();
    check(close(hp-m.hp,basic+expected),'실제 덧타');
    return expected;
  };
  check(swing()>0 && state.left===1,'첫 평타');
  a.hp=10; F.guildDrink(a,1.2,true); check(state.left===1,'중첩·갱신 없음');
  check(swing()>0 && state.left===0 && !swing(),'두 번째 평타 뒤 종료');
  a.hp=10; F.guildDrink(a,1.2,true); check(!state.left,'재발동 간격');
  G.S.t=state.ready; a.hp=10; F.guildDrink(a,1.2,true); check(state.left===2,'간격 뒤 재발동');
}
{
  const p=fresh(1,'dual'); outside(p); p.race=B.id; p.inv.red=20;
  const heal=G.potHeal('red'), state=F.beastState(p);
  p.hp-=20; G.drink('red'); check(!state.left,'비전투 회복');
  const m=F.spawnMon('wolf',p.x+.4,p.y); m.target=p;
  G.S.t+=D.POTIONS.red.minGap; p.hp=p.maxhp; G.drink('red'); check(!state.left,'만피 수동 복용');
  const haste=Object.keys(D.POTIONS).find(k=>D.POTIONS[k].haste);
  p.inv[haste]=1; p.hp-=40; G.drink(haste); check(!state.left,'가속병 제외');
  G.S.t+=D.POTIONS.red.minGap; const before=p.hp; G.holdPotion('red');
  check(state.left===2 && p.hp===before+heal && D.STR.hold.every===.26,'주인공 실회복·누르기 간격');
  G.holdPotion(null);
  m.hp=m.max=9999; m.atkCd=999; p.target=m;
  F.buildGrid();
  for (let i=0;i<3;i++) {
    F.basicAttack(m);
    // Let the actual dual-wield impact resolve without starting another basic.
    p.target=null; p.atkCd=999;
    for (let j=0;j<12;j++) G.update(.05);
    check(state.left===Math.max(0,1-i),'주인공 평타당 한 번 소모 '+i);
  }
  [p.x,p.y]=D.FIELD1.spawn;
  const human=hire('dual',9,'normal'); check(G.guildOrder(0,'escort'),'인간 동행 출발'); outside(p);
  check(human.escortRed===18,'인간 주머니 18병'); human.x=p.x; human.y=p.y;
  for (let i=0;i<5;i++) { human.hp=1; F.guildDrink(human,1.2,true); }
  check(human.escortRed===15 && F.beastState(human).left===1,'인간 다섯 병 실회복');
}
{
  const maxima=[0,0,0];
  for (const hero of ['knight','archer']) for (const dense of [false,true]) for (const flag of [false,true]) {
    const team=['archer','knight','thrower'];
    const solo=measure(hero,0,dense,false,[]);
    const base=flag?measure(hero,0,dense,true,[]):solo;
    for (const count of [1,2,3]) {
      // Stress the ceiling with the claw on every basic in this fixture.
      const total=measure(hero,count,dense,flag,team,9,'normal',null,members=>{
        for (const a of members) { a.race=B.id; F.beastState(a).left=2; }
      });
      const extra=(total-base)/solo;
      check(extra>0 && extra<=D.GUILD.escort.caps[count],'60초 실피해 상한 '+[hero,count,dense,flag,extra]);
      maxima[count-1]=Math.max(maxima[count-1],extra);
    }
  }
  print('60초 최대 추가 화력(%) '+maxima.map(x=>(100*x).toFixed(2)).join(' / '));
}
{
// v1.14 물약 간격·잔열과 피격 밀림에 따라 같은 씨앗의 전투 기록이 달라졌다.
  // Entire v0.93 stdout, six seeds per call, including human effects.
  const cases=[['cave',4,1465690109,1157722471,3863999622,2100564278], // v1.22 사냥 수치로 갱신
    ['mine',5,4047344458,3257688230,3439893553,594256069], // v1.22 사냥 수치로 갱신
    ['fort',5,1449170602,137063922,1083909464,2414812537]]; // v1.22 사냥 수치로 갱신
  for (const [key,floor,...hashes] of cases) {
    for (const cls of ['knight','archer']) for (const count of [0,3]) {
      const env=createGlobalObject(), lines=[];
      env.historicalEscortTargets=true; env.arguments=[root,'shortest',key,String(floor),'6',String(count),'11',cls,'--passive'];
      env.print=s=>lines.push(s); env.load(root+'/tools/v062-walk.js');
      let h=2166136261;
      for (const ch of lines.join('\n')) h=Math.imul(h^ch.charCodeAt(0),16777619);
      check(lines.length===6 && h>>>0===hashes.shift(),'v0.93 출력 '+[cls,key,count]);
    }
  }
}
load(root+'/tools/gfx-engine.js');
for (const scene of ['beastfolk','guildBeastfolk']) {
  const env=boot('high',false,false,root,src=>src.replace('  window.GAME = {','  window.previewFx=fx; window.GAME = {'));
  env.scene=scene;
  env.eval(`
    window.gfxPreview=true; PIXEL_ENV.whenReady=()=>Promise.resolve();
    var controls=UI, result=false, failure=null, colors=[];
    document.querySelectorAll=()=>[];
    (0,eval)(readFile(root+'/js/ui.js').replace('  return ui;','  ui.compare=compareTable; return ui;'));
    var realUI=UI;
    window.UI=controls;
    if (scene==='guildBeastfolk') controls.openShop=(...args)=>realUI.openShop(...args);
    canvasProbe=(ctx,method)=>{if(method==='fillRect'||method==='fill') colors.push(ctx.fillStyle);};
    GAME.gfx.demo(scene).then(()=>result=true,e=>failure=String(e));
  `);
  drainMicrotasks();
  check(env.eval('result'),scene+' 시연 '+env.eval('failure'));
  if (scene==='beastfolk') {
    check(env.eval("GAME.guildMembers(GAME.escortParty()).filter(a=>a.race==='beastfolk').length===2 && colors.includes(DATA.RACES.beastfolk.mark.color) && previewFx.some(e=>e.type==='classCut' && e.color===DATA.RACES.beastfolk.mark.color)"),'두 발밑 표시와 덧타');
    check(env.eval(`(() => {
      const m=GAME.S.steppePacks[0].members[1];
      Object.assign(m,{state:'chargeWind',chargeT:.45,chargeDir:{x:-1,y:0},chargeLength:5});
      colors.length=0; GAME.draw();
      const mark=colors.indexOf(DATA.RACES.beastfolk.mark.color);
      return mark>=0 && colors.findIndex(c=>c?.startsWith?.('rgba(190, 124, 45,') || c==='#ff8a3414')>mark;   // v2.30b 새 돌진 예고 바탕색
    })()`),'발밑 발톱을 그린 뒤 들소의 예고 통로를 덮어 그림');
  } else {
    check(env.eval(`(() => {
      const html=document.getElementById('guild-info').innerHTML;
      const table=realUI.compare(GAME.guildOf(),[]);
      return [DATA.RACES.beastfolk.strength,DATA.RACES.beastfolk.weakness,DATA.RACES.beastfolk.skill].every(t=>html.includes(t.text)) &&
        html.includes('race-mark claw') && table.includes('sort:race') && table.includes('<td>수인</td>');
    })()`),'길드 상세와 비교 열');
  }
}
print('v0.92 종족·만남·저장·평타·물약·화력·걷기 72회·화면 시연 통과');
