// game/ 안에서 jsc tools/v058-guild.js -- .
const root = arguments[0] || '.';
const originalLoad = load, listeners = {};
function listen(id) {
  const el=document.getElementById(id);
  el.addEventListener=(type,fn)=>{listeners[id+'/'+type]=fn;};
}
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  listen('view'); listen('post-drawer');
  const marker = '  window.GAME = {';
  (0,eval)(readFile(path).replace(marker,`  window.guildTest = {addGuildRecruit, guildMaxHp, updateGuildDefender,
    guildAction, hurtAlly, guardTarget, siegeStep, castle, postPosition, walkable, updateGuild, updateTraining,
    drawWallPost, drawGuildUnit, defensePick, selectPost, toScreen, postLift, groundMembers,
    camera(x,y,w,h) { [camX,camY]=toScreenRaw(x,y); VW=w; VH=h; },
    controls:syncDefenseControls};
`+marker));
};
load(root+'/tools/headless-engine.js');
globalThis.load = originalLoad;
const G=GAME, F=guildTest, D=DATA, saveKey='red-potion-save-v1';
const check=(condition,message)=>{if (!condition) throw Error(message);};
const close=(a,b)=>Math.abs(a-b)<1e-6;
const normalHp=[205,180,175,160,160,155,150,140], normalHit=[34,34,39,29,34,44,29,24];
const classes=['knight','lancer','berserker','dual','archer','crossbow','thrower','mage'];
function fresh(level=1) {
  Math.random=rng(5800); G.newGame('knight'); G.unlockStage(2,true);
  G.S.p.well.autoBuy=false; // 급여만 비교하는 창고 보급 시험
  Object.assign(G.S.p,{lv:9,gold:10000,chain:false});
  G.S.mons.length=0;
  while(G.guildOf().level<level) G.guildUpgrade();
  for (const k in D.NESTS) G.nestSt(k).peace=3600;
  return G.guildOf();
}
function hire(cls,grade='normal',lv=5) {
  const g=G.guildOf(), id=g.nextId++;
  g.recruits.push({id,cls,lv,grade,name:cls,traits:grade==='normal'?['bold']:['bold','greedy'],wait:600});
  check(G.guildHire(id),'고용 '+cls);
  return g.roster.at(-1);
}
function siege(side,kind,x,y) {
  const sg=G.startSiege([[kind,x,y]],{side});
  const m=sg.mons[0]; m.hp=m.max=10000; return m;
}
function tickUnit(a,side,live,dt,wall) {
  F.updateGuildDefender(a,side,0,1,G.wallOf().gates[side],live,dt,wall);
}
const indexOf=(side,n=0)=>D.WALL_POSTS.findIndex(p=>p.side===side && p.index===n);
for (let level=1;level<=3;level++) {
  const g=fresh(level), counts={normal:0,elite:0,hero:0}, seen=new Set();
  Math.random=rng(5800+level);
  for(let i=0;i<20000;i++) {
    F.addGuildRecruit(g); const a=g.recruits.pop();
    counts[a.grade]++; seen.add(a.cls);
    check(a.lv<=G.S.p.lv && a.lv<=D.MAX_LV,'방문 레벨');
    check(a.grade==='normal'?a.traits.length===1:a.traits.length===2 &&
      ['bold','careful'].includes(a.traits[0]) && ['greedy','steady'].includes(a.traits[1]),'방문 성격');
  }
  check(Object.keys(D.CLASSES).length===10 && seen.size===10 && Object.keys(D.GUILD.classes).every(c=>seen.has(c)),'길드 10직업 모집·주인공 10직업');
  for(const [i,grade] of ['elite','hero'].entries()) {
    const expected=[[10,0],[20,2],[30,5]][level-1][i];
    check(expected?Math.abs(counts[grade]/200-expected)<1:counts[grade]===0,'등급 확률 '+level+' '+grade);
  }
  print('길드 '+level+'단계 방문 20000명 '+JSON.stringify(counts));
}
for(const grade of ['normal','elite','hero']) {
  const g=fresh(3);
  classes.forEach((cls,i)=>{
    const before=G.S.p.gold,a=hire(cls,grade);
    check(before-G.S.p.gold==={normal:54,elite:73,hero:98}[grade],'계약 금액');
    check(a.hp===Math.round(normalHp[i]*(grade==='normal'?1:1.15)) &&
      G.guildDamage(a)===Math.round(normalHit[i]*(grade==='normal'?1:1.05)),'능력 '+cls);
    check(G.guildPay([a])===Math.ceil(9*(grade==='normal'?1:1.25)*{normal:1,elite:1.10,hero:1.25}[grade]),'출전 보수');
    check(!G.guildHire(a.id),'고용 재입력');
  });
  check(g.roster.length===8,'3단계 정원');
}
{
  const g=fresh(3);
  const actors=classes.map(c=>hire(c));
  for(const [i,a] of actors.entries()) check(G.guildPost(i,a.id)===(i>=4),'배치 직업 '+a.cls);
}
for(const [level,cap] of [[1,2],[2,4],[3,8]]) {
  const g=fresh(level);
  for(let i=0;i<Math.min(8,cap+1);i++) {
    const a=hire('archer');
    const before=G.S.p.gold;
    check(G.guildPost(i,a.id)===(i<cap) && before-G.S.p.gold===(i<cap?G.guildPay([a]):0),'단계별 사수 정원');
    if(i<cap) check(!G.guildPost(i,a.id)&&!G.guildAssign(0,a.id),'연타·중복 차단');
  }
  check(g.posts.filter(Boolean).length===cap,'발판 수');
  const a=g.roster[0],before=G.S.p.gold;
  check(G.guildPost(7,a.id) && G.S.p.gold===before && g.posts[0]===null,'무료 이동·원래 점유 해제');
}
for(const cls of ['archer','crossbow','thrower','mage','wizard']) {
  const g=fresh(),a=hire(cls),seat=indexOf('east');
  check(G.guildPost(seat,a.id),'사수대 출전');
  const reach={archer:7.5,crossbow:8,thrower:6,mage:6.5,wizard:6.25}[cls];
  const m=siege('east','goblin',a.x+reach+.01,a.y), hp=m.hp;
  tickUnit(a,'east',[m],.05,true); check(m.hp===hp,'사거리 바깥');
  m.x=a.x-.01; tickUnit(a,'east',[m],.05,true); check(m.hp===hp,'성 안 반원 제외');
  m.x=a.x+reach; tickUnit(a,'east',[m],.05,true);
  if (cls === 'wizard') {
    check(m.hp === hp,'성벽 마법 화살 비행');
    G.S.t += .32; tickUnit(a,'east',[m],0,true);
  }
  check(m.hp===hp-Math.round(G.guildDamage(a)*D.GUILD.postDamage) && a._d8===DIR8.sector(2,1),'끝 사거리·방향·피해');
  G.S.hero.flag={x:a.x+3,y:a.y,until:G.S.t+8,region:1};
  a.cd=1; tickUnit(a,'east',[],.5,true); check(close(a.cd,.4),'깃발 3칸 +20%');
  G.S.hero.flag.x+=.01; a.cd=1; tickUnit(a,'east',[],.5,true); check(close(a.cd,.5),'깃발 바깥');
  m.elite=true; m.hp=1; a.cd=0; tickUnit(a,'east',[m],.05,true); check(m.hp===1&&!m.dead,'대장 단독 마무리 차단');
  check(!G.guildGateMembers('east').includes(a) && F.guardTarget(m)!==a,'감면·저지 미참여');
  F.hurtAlly(a,999); check(a.hp===a.max,'근접 면역');
}
for(const kind of ['rockGob','orcSpear','skelarcher']) {
  const g=fresh(),a=hire('archer'),seat=indexOf('east');
  G.guildPost(seat,a.id);
  const m=siege('east',kind,a.x+1,a.y), w=G.wallOf(), hp=w.hp;
  m.guardAtk=8;
  for(let i=1;i<=3;i++) {
    const before=w.hp;
    m.structureCd=0; F.siegeStep(m,.01);
    check(i===3 ? a.hp===a.max-6 && w.hp===before : a.hp===a.max && w.hp<before,'원거리 3회 중 1회 '+kind);
  }
  m.x=a.x+D.SIEGE_ROLE[kind].range+.1; m.postVolley=2; m.structureCd=0;
  F.siegeStep(m,.01); check(a.hp===a.max-6,'적 사거리 바깥');
  m.x=a.x+1; m.postVolley=2; m.structureCd=0;
  a.pots={red:1,orange:1}; a.hp=1; F.siegeStep(m,.01);
  check(!a.hp&&a.respawn===60&&g.posts[seat]===null && !G.guildPost(seat,a.id),'전사·발판 해제');
  F.updateGuild(59.99,0); check(!a.hp,'60초 이전');
  F.updateGuild(.02,0); check(a.hp===a.max && !g.posts.includes(a.id),'회복 완료 후 대기');
}
{
  const g=fresh(), a=hire('archer','normal',1), b=hire('mage','normal',1);
  check(G.trainingMembers().includes(a),'훈련 시작');
  G.guildAssign(0,a.id); G.guildAssign(1,b.id);
  G.S.p.dungeons={cave:{wins:1},watch:{wins:1},fort:{wins:1}};
  const seat=indexOf('west'),gold=G.S.p.gold; G.S.p.gold=0;
  check(!G.guildPost(seat,a.id)&&g.parties[0].ids.includes(a.id),'실패 원자성');
  G.S.p.gold=gold; check(G.guildPost(seat,a.id)&&!g.parties[0].ids.length&&!G.trainingMembers().includes(a),'대기 편성에서 사수 전환');
  check(G.guildOrder(1,'nest','cave')&&!G.guildPost(0,b.id)&&!G.trainingMembers().includes(b),'파견·사수·훈련 중복 방지');
  const c=hire('knight'); G.guildAssign(0,c.id);
  check(!G.guildOrder(0,'nest','watch'),'단계별 파견 상한');
  G.guildPost(seat,null); check(G.trainingMembers().includes(a),'근무 종료 훈련 재개');
}
for(const side of ['east','south','west','north']) {
  fresh(); const a=hire('knight'); G.guildAssign(0,a.id);
  const gate=F.castle().gates[side], gold=G.S.p.gold;
  check(G.guildOrder(0,'gate',side,'yard') && gold-G.S.p.gold===G.guildPay([a]),'안마당 근무');
  check(F.walkable(a.x,a.y)&&close(Math.hypot(a.x-gate.x,a.y-gate.y),2.75)&&!G.guildGateMembers(side).length,'안마당 2.75칸');
  const m=siege(side,'goblin',gate.x+.1*gate.dx,gate.y+.1*gate.dy);
  tickUnit(a,side,[m],.05,false); check(m.hp===m.max && F.guardTarget(m)!==a,'문밖 불간섭');
  m.x=a.x+.1; m.y=a.y; m.intruder=true; tickUnit(a,side,[m],.05,false);
  check(m.hp<m.max && F.guardTarget(m)===a,'돌파 요격');
  const paid=G.S.p.gold;
  check(G.guildOrder(0,'gate',side,'front') && G.guildGateMembers(side)[0]===a && G.S.p.gold===paid,'무료 태세 변경');
  check(D.WALL_POSTS.filter(p=>p.side===side).some(p=>{
    const pos=F.postPosition(p);
    return Math.hypot(pos.x-gate.x-gate.dx,pos.y-gate.y-gate.dy)<=D.BANNER.radius;
  }),'문밖 깃발 도달');
}
for (const cls of classes) {
  const g=fresh(),a=hire(cls,'hero');
  G.guildAssign(0,a.id); G.guildOrder(0,'gate','east');
  const gate=F.castle().gates.east, m=siege('east','boar',gate.x+2.5,gate.y);
  a.x=m.x; a.y=m.y-.25;
  const uses=[];
  for (let i=0;i<550;i++) {
    G.S.t=i*.05;
    m.state='chargeWind';
    F.updateGuild(.05,0);
    const before=a.specialCd||0;
    tickUnit(a,'east',[m],.05,false);
    if (a.specialCd>before) uses.push(G.S.t);
  }
  check(uses.length===3 && uses.slice(1).every((t,i)=>t-uses[i]>=12-1e-7),'특기 12초 제한 '+cls+' '+uses);
  check(m.hp<m.max,'영웅 공격 '+cls);
}
for(const cls of classes) {
  fresh(); const a=hire(cls,'hero'), wall=D.GUILD.classes[cls].wall;
  if(wall) G.guildPost(indexOf('east'),a.id);
  else { G.guildAssign(0,a.id); G.guildOrder(0,'gate','east'); a.x=F.castle().gates.east.x+2.35; }
  const sg=G.startSiege([['boar',a.x+1,a.y],['goblin',a.x+1.2,a.y+.05],['boar',a.x+1.3,a.y-.04]],{side:'east'});
  const mobs=sg.mons;
  for(const [i,m] of mobs.entries()) { m.hp=m.max=1000+i*100; m.state='chase'; }
  if(cls==='lancer') mobs[0].state='chargeWind';
  const draw=DIR8.draw, calls=[];
  DIR8.draw=(ctx,kind,act,sec,frame)=>{calls.push([kind,act,sec,frame]);return true;};
  try {
    tickUnit(a,'east',mobs,.001,wall);
    F.drawGuildUnit(a,100,100);
    check(!!F.guildAction.get(a)?.windup && mobs.every(m=>m.hp===m.max),'공통 전조 '+cls);
    G.S.t+=.26; tickUnit(a,'east',mobs,.001,wall);
    const damage=Math.round(G.guildDamage(a)*(wall?D.GUILD.postDamage:1));
    F.drawGuildUnit(a,100,100);
    check(calls.some(([kind,act,sec])=>kind===cls && act==='atkA' && sec>=0 && sec<8),'직업 DIR8 공격 '+cls);
    if(cls==='knight') { const hp=a.hp; F.hurtAlly(a,20); check(hp-a.hp===9,'가로막기 방호'); }
    if(cls==='lancer') check(mobs[0].state==='chase'&&mobs[0].chargeCd>0&&mobs[0].hitStunT>0,'일반 돌진 끊기');
    if(cls==='berserker') check(mobs.every(m=>m.hp<m.max),'주변 회전 베기');
    if(cls==='dual') {
      const hits=[];
      for(const seconds of [0,.10,.20]) { G.S.t=.26+seconds; tickUnit(a,'east',mobs,.01,wall); hits.push(mobs[0].max-mobs[0].hp); }
      check(hits[0]<hits[1] && hits[1]<hits[2] && hits[2]===[0,1,2].reduce((sum,i)=>sum+Math.round((Math.floor(damage/3)+Number(i<damage%3))*D.GUILD.gateDamage),0),'연속 베기 세 동작 한 타분');
    }
    if(cls==='archer'||cls==='thrower') check(mobs.every(m=>m.max>m.hp) &&
      mobs.reduce((n,m)=>n+m.max-m.hp,0)===damage,'특기 분산 총량 '+cls);
    if(cls==='crossbow') check(mobs[2].max-mobs[2].hp===damage && mobs[0].max===mobs[0].hp,'큰 적 저격');
    if(cls==='mage') {
      tickUnit(a,'east',mobs,.01,wall);
      check(mobs.every(m=>m.boneSlow>0) && calls.some(c=>c[0]==='skeleton'),'가시 뼈 지대·해골 시전');
      G.S.t+=3.1; mobs.forEach(m=>m.boneSlow=0); tickUnit(a,'east',mobs,.01,wall);
      check(mobs.every(m=>!m.boneSlow),'지대 종료');
    }
  } finally { DIR8.draw=draw; }
}
{
  fresh(); const mage=hire('mage'), friend=hire('archer'), ground=hire('knight');
  G.guildPost(indexOf('east'),mage.id); G.guildPost(indexOf('east',1),friend.id);
  G.guildAssign(0,ground.id); G.guildOrder(0,'gate','east');
  const p=G.S.p; Object.assign(p,{x:mage.x,y:mage.y,hp:1});
  friend.hp=30; ground.hp=1;
  tickUnit(mage,'east',[],.01,true);
  check(friend.hp===38 && ground.hp===1 && p.hp===1,'성벽 법사 같은 문 사수 1인 8 회복');
  tickUnit(mage,'east',[],5.9,true); check(friend.hp===38,'6초 회복 제한');
  tickUnit(mage,'east',[],.11,true); check(friend.hp===46,'6초 후 회복');
}
{
  const g=fresh(3); const members=['knight','archer','mage','berserker'].map(cls=>hire(cls));
  G.guildAssign(0,members[1].id); G.guildOrder(0,'gate','east');
  G.guildAssign(1,members[2].id); G.guildOrder(1,'nest','cave');
  G.saveGame(); const d=G.readSave(), oldRoles=['shield','bow','healer','axe'];
  d.v=10; delete d.guild.posts; d.guild.nextId=1;
  for(const [i,a] of d.guild.roster.entries()) {
    delete a.cls; delete a.grade; delete a.traits;
    Object.assign(a,{role:oldRoles[i],trait:'careful',xp:57,respawn:i===3?22:0,hp:i===3?0:45,max:90});
  }
  d.guild.recruits=[{id:99,role:'axe',trait:'bold',lv:12,wait:321,name:'옛손님'}];
  d.guild.parties[1].mission.elapsed=42; d.guild.parties[1].mission.round=2;
  d.at=Date.now(); localStorage.setItem(saveKey,JSON.stringify(d));
  check(G.loadGame(),'v10 읽기');
  const next=G.guildOf();
  check(next.schema===4&&G.readSave().v===16&&next.posts.length===8&&next.posts.every(id=>id===null),'v16 이행');
  for(const [i,a] of next.roster.entries()) check(a.cls===members[i].cls && a.grade==='normal'&&a.traits.join()==='careful'&&
    a.hp===(i===3?0:Math.round(a.max*.5))&&a.xp===57,'직군·등급·체력 비율·성격');
  check(next.recruits[0].cls==='berserker'&&next.recruits[0].lv===12&&next.nextId>99&&next.roster[3].respawn===22,'후보·부상');
  check(next.parties[0].mission.stance==='front'&&next.parties[1].mission.elapsed===42&&next.parties[1].mission.round===2,'진행 임무');
  const ledger=()=>JSON.stringify([G.S.p.gold,G.S.p.depot,G.guildOf().parties,G.guildOf().roster.map(a=>[a.id,a.pots,a.respawn,a.hp])]);
  const before=ledger(); check(G.loadGame()&&ledger()===before,'반복 불러오기 비용·지급 없음');
  const a=G.guildOf().roster[1]; G.guildRecall(0); G.guildPost(0,a.id); a.specialCd=8; G.saveGame();
  const paid=ledger(); G.loadGame();
  check(G.guildOf().posts[0]===a.id && G.guildOf().roster[1].specialCd===8 && ledger()===paid,'발판·시계 왕복');
}
{
  const g=fresh(3), hero=hire('archer','hero'), knight=hire('knight'), mage=hire('mage');
  const backup=UI;
  const uiSource=readFile(root+'/js/ui.js');
  (0,eval)(uiSource.replace('  return ui;',`  ui.testGuild = {
    show() {activeShopTab='guild'; renderGuild(window.GAME.S.p);}, guildClick
  }; return ui;`));
  const ui=UI, node=id=>document.getElementById(id);
  const click=op=>({target:{closest:()=>({dataset:{guild:op}})}});
  ui.testGuild.show();
  const panel=()=>['guild-nav','guild-list','guild-info'].map(id=>node(id).innerHTML).join('');
  function press(key) {
    check(panel().includes('data-guild="'+key+'"'),'길드 버튼 '+key);
    ui.testGuild.guildClick(click(key));
  }
  for(const key of ['view:team','pick:'+knight.id,'slot:0','assign:'+knight.id,'pick:'+hero.id,'slot:0','assign:'+hero.id]) press(key);
  check(g.parties[0].ids.join()===String(hero.id),'선택한 편성 칸 교체');
  for(const key of ['view:wall','wall:0:'+hero.id]) press(key);
  check(g.posts[0]===hero.id,'길드 배치 적용');
  for(const [w,h] of [[320,568],[360,740],[390,844],[568,320],[667,375],[844,390]]) {
    const rect={left:0,top:0,right:w,bottom:h,width:w,height:h};
    const pad=h-84-182;
    const box=(x,y,width,height)=>({left:x,top:y,width,height,right:x+width,bottom:y+height});
    const obstacles=[box(0,h-84,w,84),box(0,pad,144,150),box(w-158,pad,158,150)];
    node('view').getBoundingClientRect=()=>rect;
    ['bottom','vpad','vbtns'].forEach((id,i)=>node(id).getBoundingClientRect=()=>obstacles[i]);
    const drawer=node('post-drawer');
    Object.defineProperty(drawer,'offsetHeight',{configurable:true,get:()=>Math.min(110,parseFloat(drawer.style.maxHeight)||110)});
    for(const [i,post] of D.WALL_POSTS.entries()) {
      const position=F.postPosition(post); F.camera(position.x,position.y,w,h);
      const [x,y]=F.toScreen(position.x,position.y);
      const ev={clientX:x,clientY:y-F.postLift(post.side)};
      check(F.defensePick(ev)?.post===i,'발판·시설 분리 '+i);
      F.selectPost(i);
      check(!drawer.hidden && parseFloat(drawer.style.top)>=0 &&
        parseFloat(drawer.style.top)+drawer.offsetHeight<=pad,'폰 조작부 분리 '+w+'×'+h);
      if(g.posts[i]==null) {
        check(drawer.innerHTML.includes('data-guild="post:'+mage.id+'"')&&
          !drawer.innerHTML.includes('data-guild="post:'+knight.id+'"'),'현장 명단 직업 필터');
      }
    }
  }
  F.selectPost(0); check(node('post-drawer').innerHTML.includes('내리기'),'근무자 선택');
  check(node('post-drawer').innerHTML.includes('data-guild="inspect:'+hero.id+'"'),'근무자 상세 버튼');
  listeners['post-drawer/click'](click('inspect:'+hero.id));
  check(node('post-profile-info').innerHTML.includes('<strong>'+hero.name+'</strong>') &&
    node('post-profile-info').innerHTML.includes('세 줄기 관통') && g.posts[0]===hero.id,'현장 상세 열기·배치 유지');
  ui.postDrawer(null); F.selectPost(0);
  listeners['post-drawer/click'](click('replace'));
  listeners['post-drawer/click'](click('post:'+mage.id));
  check(g.posts[0]===mage.id && !G.S.siegeSelection,'현장 교체');
  const door=indexOf('east'),pos=F.postPosition(D.WALL_POSTS[door]);
  F.camera(pos.x,pos.y,390,844);
  node('view').getBoundingClientRect=()=>({left:0,top:0,width:390,height:844,right:390,bottom:844});
  const [x,y]=F.toScreen(pos.x,pos.y);
  listeners['view/pointerdown']({clientX:x,clientY:y-F.postLift('east')});
  listeners['post-drawer/click'](click('post:'+hero.id));
  check(g.posts[door]===hero.id && node('post-drawer').hidden,'현장 발판→카드 2탭');
  globalThis.UI=backup;
}
print('v0.58 길드 · 10직업 · 등급 · 계약 · 성벽 전투 · 태세 · 훈련 · 저장 이행 통과');
