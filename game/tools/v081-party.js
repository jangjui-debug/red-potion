// jsc tools/v081-party.js -- . [walk together|outer|shooter 25|35|55 shortest cave 4 6 3 5 archer --observe --passive]
const partyArgs=Array.from(arguments);
const partyRoot=partyArgs[0] || '.';
function replaceOnce(source,from,to) {
  if (source.split(from).length!==2) throw Error('검사 위치를 찾지 못함 '+from);
  return source.replace(from,to);
}
function measureBehavior() {
  globalThis.root=partyRoot;
  const [,,target,potion,...rest]=partyArgs;
  if (!['together','outer','shooter'].includes(target) || ![25,35,55].includes(+potion)) throw Error('행동 인자 오류');
  // Use the same walk and observer. Count actual pocket use, including members sent home injured.
  const loadGameFile=load;
  globalThis.load=path=>{
    if (!path.endsWith('/tools/v079-walk-observer.js')) return loadGameFile(path);
    loadGameFile(path);
    const observeSource=instrumentWalk;
    globalThis.instrumentWalk=source=>{
      source=replaceOnce(source,'a[kind==="orange" ? "escortOrange" : "escortRed"]--;','a[kind==="orange" ? "escortOrange" : "escortRed"]--; partyCounts.bottles++;');
      source=replaceOnce(source,'function guildInjure(a, visible) {','function guildInjure(a, visible) { if (a.escortRed!=null) partyCounts.injuries++;');
      return observeSource(source);
    };
  };
  globalThis.preparePartyWalk=()=>{
    globalThis.partyCounts={bottles:0,injuries:0};
    for (const a of GAME.guildMembers(GAME.escortParty()))
      GAME.setPartyBehavior(a,target==='shooter' && a.cls!=='archer' ? 'together' : target,+potion);
  };
  let source=readFile(partyRoot+'/tools/v062-walk.js');
  const flags=rest.includes('--observe') ? rest : [...rest,'--observe'];
  source=replaceOnce(source,'Array.from(arguments)',JSON.stringify([partyRoot,...flags]));
  source=replaceOnce(source,'if (observe) globalThis.walkObserver=observeWalk(p);','preparePartyWalk(); if (observe) globalThis.walkObserver=observeWalk(p);');
  source=replaceOnce(source,'return {...skillReport','return {partyCounts,...skillReport');
  (0,eval)(source);
}
if (partyArgs[1]==='walk') measureBehavior();
else checkBehavior();

function checkBehavior() {
  globalThis.root=partyRoot;
  const originalLoad=load;
  globalThis.load=path=>{
    if (!path.endsWith('/js/game.js')) return originalLoad(path);
    (0,eval)(replaceOnce(readFile(path),'  window.GAME = {',`  window.behaviorTest={
      spawnMon,buildGrid,updateEscort,guildAttack,guildDrink,guildAction,updateGuildDispatch,updateTraining,castle,alignEscort
    }; window.GAME = {`));
  };
  load(root+'/tools/headless-engine.js');
  globalThis.load=originalLoad;
  const G=GAME, F=behaviorTest, stubUI=UI;
  function check(ok,label) { if (!ok) throw Error(label); }
  function setup() {
    globalThis.UI=stubUI; localStorage.data.clear(); Math.random=rng(81);
    G.newGame('knight'); G.unlockStage(2,true);
    Object.assign(G.S.p,{lv:12,gold:5000});
    const g=G.guildOf(); while (g.level<3) G.guildUpgrade();
    G.S.mons.length=0;
    for (const key in DATA.NESTS) G.nestSt(key).peace=3600;
    Object.assign(G.depotOf(),{red:96,orange:8});
    return g;
  }
  function hire(cls,trait='steady') {
    const g=G.guildOf(), id=g.nextId++, a={id,cls,name:cls,traits:[trait],lv:5,grade:'normal',wait:600};
    g.recruits.push(a);
    check(G.guildHire(id) && G.guildAssign(0,id),'고용·편성');
    return a;
  }
  function escortTargets() {
    setup();
    const a=hire('archer'), p=G.S.p, gate=F.castle().gates.east;
    check(G.guildOrder(0,'escort'),'동행 시작');
    Object.assign(p,{x:gate.x+6,y:gate.y}); F.alignEscort(G.escortParty());
    const foe=(kind,dx)=>Object.assign(F.spawnMon(kind,p.x+dx,p.y),{target:p,state:'chase'});
    const attached=foe('wolf',.5), outer=foe('wolf',3.6), shooter=foe('rockGob',2.8);
    const attack=(expected,focus)=>{
      const live=G.S.mons.filter(m=>!m.dead);
      const before=live.map(m=>m.hp);
      p.target=focus; G.S.escortFocus=null; a.cd=0; a.x=p.x; a.y=p.y;
      G.S.t++; F.buildGrid(); F.updateEscort(.01);
      check(live.every((m,i)=>m===expected ? m.hp<before[i] : m.hp===before[i]),'실제 공격 대상 '+G.partyBehavior(a).target);
      check(live.every(m=>m.target===p),'따라와 중 적의 표적 보존');
    };
    attack(attached,attached); attack(outer,null);
    G.setPartyBehavior(a,'shooter',35); attack(shooter,attached);
    shooter.dead=true; attack(attached,attached); attack(outer,null);
    G.setPartyBehavior(a,'outer',35); attack(outer,attached);
    outer.dead=true; attack(null,attached);
    const far=foe('rockGob',8.1);
    // Put the archer within weapon range of the foe, at exactly the leash on hold.
    a.x=p.x+8; a.y=p.y; G.toggleEscort();
    for (const mode of ['outer','shooter']) {
      G.setPartyBehavior(a,mode,35); p.target=far; far.hp=far.max; a.cd=0;
      F.buildGrid(); F.updateEscort(.01); check(far.hp===far.max,'8칸 밖 제외 '+mode);
      far.x=p.x+8; a.cd=0; F.buildGrid(); F.updateEscort(.01);
      check(far.hp<far.max,'8칸 경계 포함 '+mode); far.x=p.x+8.1;
    }
  }
  function potions() {
    setup(); const a=hire('knight'); G.guildOrder(0,'escort');
    const inv=JSON.stringify(G.S.p.inv);
    for (const trait of Object.keys(G.GUILD_TRAITS)) for (const base of [25,35,55]) {
      a.traits=[trait]; G.setPartyBehavior(a,'together',base);
      const threshold=base+(trait==='careful'?20:0);
      check(G.behaviorPotion(a)===threshold,'성격 보정 '+trait);
      Object.assign(a,{max:100,hp:threshold,escortRed:8,escortOrange:0,potionCd:0});
      check(!F.guildDrink(a,0,false) && a.escortRed===8,'경계에서는 보류');
      a.hp-=.01;
      check(F.guildDrink(a,0,false)==='red' && a.escortRed===7 && a.potionCd===.9,'경계 바로 아래에서 음용');
      a.hp=1; check(!F.guildDrink(a,.89,false) && a.escortRed===7,'0.9초 간격');
    }
    check(inv===JSON.stringify(G.S.p.inv),'주인공 가방 보존');
  }
  function dutyResult(duty,mode,potion) {
    const g=setup(), a=hire('archer');
    G.setPartyBehavior(a,mode,potion);
    if (duty==='training') {
      check(G.trainingMembers().includes(a),'훈련 대상'); F.updateTraining(60);
      return [a.xp,a.trainingTurn,a.trainingSecs];
    }
    if (duty==='nest') {
      check(G.guildOrder(0,'nest','cave','front','scout'),'파견');
      a.hp*=.45;
      for (let i=0;i<181 && g.parties[0].mission;i++) F.updateGuildDispatch(1);
      check(g.parties[0].receipt,'파견 완료');
      return [g.parties[0].receipt,g.loot,G.depotOf(),a.hp];
    }
    const wall=duty==='wall';
    check(wall?G.guildPost(0,a.id):G.guildOrder(0,'gate','east'),'배치 '+duty);
    const gate=F.castle().gates[wall?DATA.WALL_POSTS[0].side:'east'];
    // Both foes are on the outer face of the wall. The nearer enemy uses the legacy defender priority.
    const foes=[.6,3].map(gap=>F.spawnMon('wolf',a.x+gate.dx*gap,a.y+gate.dy*gap));
    a.hp=a.max*.45; const waited=!F.guildDrink(a,0,false);
    a.hp=a.max*.35; const drank=F.guildDrink(a,0,false);
    a.cd=0; F.guildAttack(a,foes,.01,wall,false,gate,0,null);
    check(waited && drank && foes[0].hp<foes[0].max && foes[1].hp===foes[1].max,'근무 공격·복용 '+duty);
    return [a.hp,a.pots,foes.map(m=>m.hp)];
  }
  function menusAndSaves() {
    const g=setup(), team=[hire('archer','careful'),hire('knight'),hire('mage')], a=team[0];
    const node=id=>document.getElementById(id), dialog=node('party-behavior');
    dialog.showModal=()=>{dialog.open=true;};
    document.querySelectorAll=()=>[];
    (0,eval)(replaceOnce(readFile(root+'/js/ui.js'),'  return ui;',
      '  ui.testBehaviorClick=behaviorClick; ui.testGuildClick=guildClick; return ui;'));
    const ui=UI, html=()=>node('behavior-content').innerHTML;
    function click(op) {
      check(html().includes('data-behavior="'+op+'"'),'보이는 설정 '+op);
      ui.testBehaviorClick({target:{closest:()=>({dataset:{behavior:op}})}});
    }
    ui.openShop('guild');
    check(node('guild-nav').innerHTML.includes('data-guild="behavior"'),'길드 진입');
    ui.testGuildClick({target:{closest:()=>({dataset:{guild:'behavior'}})}});
    check(dialog.open && (html().match(/class="behavior-row"/g)||[]).length===3,'대원 3줄');
    check(!html().includes('준비 중') && (html().match(/자동 기술 없음/g)||[]).length===3 &&
      html().includes('옆에 붙기') && html().includes('두 걸음 뒤') &&
      html().includes('보통 55%') && html().includes('○●○'),'비활성 두 칸 · 최종 물약과 점');
    const before=JSON.stringify(g.behavior);
    ui.testBehaviorClick({target:{closest:()=>null}});
    check(before===JSON.stringify(g.behavior),'준비 중 눌림 불변');
    click('target:'+a.id); click('potion:'+a.id);
    check(html().includes('안전 75%') && node('guild-info').innerHTML.includes('바깥 적 · 물약 75%'),'설정·상세 동기화');
    click('preset:boss'); click('target:'+a.id); click('target:'+a.id);
    click('preset:defense'); click('potion:'+a.id); click('potion:'+a.id);
    const defense=JSON.stringify(g.behavior);
    click('recommend'); check(JSON.stringify(g.behavior)===defense,'추천 확인 전 보존');
    click('cancel'); check(JSON.stringify(g.behavior)===defense,'추천 취소');
    click('recommend'); click('apply');
    check(team.map(b=>G.partyBehavior(b).target).join()==='shooter,together,outer' &&
      team.every(b=>G.partyBehavior(b).potion===35),'직업별 추천 적용');
    click('preset:hunt'); check(G.partyBehavior(a).target==='outer' && G.behaviorPotion(a)===75,'사냥 복원');
    click('preset:boss'); check(G.partyBehavior(a).target==='shooter' && G.behaviorPotion(a)===55,'보스 복원');
    globalThis.UI=stubUI;
    const expected=JSON.stringify(g.behavior);
    check(G.readSave().v===16 && G.readSave().guild.schema===4 && G.loadGame() &&
      JSON.stringify(G.guildOf().behavior)===expected,'전체 묶음과 활성 묶음 저장');
    check(G.guildDismiss(a.id) && Object.keys(G.behaviorPresets).every(k=>!G.readSave().guild.behavior[k][a.id]),'계약 종료 ID 삭제');
    const next=G.guildOf(), b=next.roster[0];
    check(G.guildOrder(0,'escort'),'옛 저장용 출발');
    b.escortRed=3; next.loot.gold=21; G.saveGame();
    const data=G.readSave(); data.guild.schema=2; delete data.guild.behavior;
    const old=JSON.stringify(data), ledger=()=>JSON.stringify([G.S.p.gold,G.depotOf(),G.guildOf().loot,G.guildOf().parties,
      G.guildOf().roster.map(m=>[m.id,m.hp,m.escortRed,m.pots,m.xp])]);
    const oldLedger=ledger();
    for (let i=0;i<3;i++) {
      if (i<2) localStorage.setItem('red-potion-save-v1',old);
      check(G.loadGame() && ledger()===oldLedger,'구 저장 반복 이행 보급·보상·대원');
      check(G.guildOf().behavior.active==='hunt' && Object.keys(G.behaviorPresets).every(k=>!Object.keys(G.guildOf().behavior[k]).length) &&
        G.guildOf().roster.every(m=>G.partyBehavior(m).target==='together' && G.partyBehavior(m).potion===35),'구 저장 기본값');
    }
  }
  escortTargets(); potions(); menusAndSaves();
  for (const duty of ['gate','wall','nest','training']) {
    const before=JSON.stringify(dutyResult(duty,'together',35));
    for (const mode of ['outer','shooter']) check(JSON.stringify(dutyResult(duty,mode,55))===before,'임무 결과 '+duty+'/'+mode);
  }
  checkMotes();
  print('v0.81 통과 · 동행 대상·물약·줄·적 표적 · 성문·성벽·파견·훈련 · 설정 화면·추천·저장·계약 종료 · 실내 입자');
}

function checkMotes() {
  load(root+'/tools/gfx-engine.js');
  const env=boot('high');
  env.eval(`
    const p=startTrial('mine',1,1,0,DUNGEON.version), cave=GAME.S.cave;
    GAME.gfx.set({grade:false,lights:false,combat:false,shadows:false,occlusion:false,motes:true});
    GAME.resize(); fightTest.camera(); cave.seen.fill(63); GAME.draw();
    if (!GAME.gfx.stats().moteCount) throw Error('밝은 미로 바닥');
    cave.seen.fill(0); GAME.draw();
    if (GAME.gfx.stats().moteCount) throw Error('미발견 칸에 입자');
    const view={w:320,h:180,screen:()=>[0,0],toWorld:(x,y)=>({x,y}),walkable:(x,y)=>x>=60 && x<220 && y<140,
      towerTorches:[[2,2]],scene:{},fx:[],drops:[],lamps:[],shakeX:0,shakeY:0};
    const g=document.getElementById('view').getContext('2d');
    let fills=0;
    const brush=new Proxy(g,{get(obj,key) {
      if (key!=='fillRect') return obj[key];
      return (x,y,w,h)=>{
        if (['#deddf5','#fff1b2'].includes(obj.fillStyle)) {
          for (let i=0;i<w;i++) for (let j=0;j<h;j++)
            if (!view.walkable(x+i,y+j)) throw Error('바닥 밖 입자 '+[x+i,y+j]);
          fills++;
        }
        obj.fillRect(x,y,w,h);
      };
    }});
    const scene={p,mons:[],t:2,tower:{},region:1};
    for (const quality of ['low','high']) {
      fills=0; GAME.gfx.set({quality}); RedPotionGfx.draw(brush,scene,view);
      if (!fills || fills!==GAME.gfx.stats().moteCount) throw Error('바닥 위 그리기 '+[quality,fills,GAME.gfx.stats().moteCount]);
    }
    view.walkable=()=>false; RedPotionGfx.draw(brush,scene,view);
    if (GAME.gfx.stats().moteCount) throw Error('빈 탑에서 그리기');
  `);
}
