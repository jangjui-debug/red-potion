// jsc tools/v181-loop.js -- . [baseline | path to original v1.80] [path to original v1.79]
const root=arguments[0]||'.', control=arguments[1];
load(root+'/tools/party-engine.js');
const dt=.05;
load(root+'/js/dev.js');
load(root+'/tools/basin-fixture.js');
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function nearest(p,rows) {
  let best=null;
  for(const row of rows) if(!best || distance(p,row)<distance(p,best)) best=row;
  return best;
}
if(D.WORLD_REGIONS.basin.wideHorde.version===200 && !control){
  const w=enter(2),h=w.fieldHorde,c=h.camps[0],p=w.localActor;
  Object.assign(p,{x:c.x,y:c.y});h.refreshGroups(true);
  const troops=c.groups.flatMap(g=>g.members),elite=troops.find(m=>m.elite);
  const gold=p.gold,red=p.inv.red;
  for(const m of troops)if(m!==elite)strike(m);
  check(p.gold===gold && p.inv.red===red && c.fallUntil==null,'정예 생존 중 보상');
  strike(elite);strike(elite);
  check(p.gold===gold+h.loop.campGold && p.inv.red===red+h.loop.campRed && close(c.fallUntil,w.t+240),'전초 보상 1회');
  p.inv.red=h.loop.low-1;
  check(HordeTrial.huntTarget(p,h)?.supply,'보급 안내');
  print('PASS v181 사냥 회귀 · 전초 정리와 보급');quit();
}
function runLoop(weapon,westGate=false) {
  const w=enter(2),p=w.localActor,h=w.fieldHorde;
  // Same isolated field as the three-minute control. Starting fixture only.
  DEV_PANEL.peace(600);
  p.lv=5;
  const st=G.dev.statsFor(p.cls,5),speed=G.speedTier(p.cls,5);
  Object.assign(p,{hp:st.hp,maxhp:st.hp,mp:st.mp,maxmp:st.mp,aspd:speed.aspd,speedTier:speed.tier});
  G.dev.refreshStats(p);
  for(const kind of ['spear','sword','shield']) p.gearBag.push(KnightGear.item(p,kind));
  for(let n=0;n<weapon;n++) check(G.dispatch({type:'fieldSkill',key:'weapon'}),'무기 선택');
  check(G.dispatch({type:'fieldSkill',key:'autoSkills'}),'자동 기술');
  if(westGate) {
    // Supplemental sample when the east-gate loop never visits a three-squad camp.
    const point={x:D.FIELD1.town.x0-1.5,y:D.FIELD1.center+.5};
    G.dispatch({type:'move',...point});
    for(let i=0;i<1500 && distance(p,point)>.2;i++) G.update(dt);
    check(distance(p,point)<=.2,'보충 측정 서문까지 걸어가기');
  }
  const units=[...h.camps,...h.groups.filter(g=>g.type==='squad')];
  const groups=u=>u.groups||[u],alive=u=>groups(u).some(g=>g.members.some(m=>!m.dead));
  const rows={squad:[],camp3:[],camp4:[]};
  let hp=p.hp,damage=0,goal,start,held=false,trips=0,reviveSupply=0,revived=false,town=false,returning=false;
  let walk=0,allWalk=0,longestAll=0,longest=0,moving=0,earned=0,loot=0,found=0,deaths=0,lastKill=0;
  Object.defineProperty(p,'hp',{configurable:true,get:()=>hp,set:v=>{damage+=Math.max(0,hp-v);hp=v;}});
  const started=w.t;
  const low=D.WORLD_REGIONS.basin.wideHorde.loop?.low??10;
  for(let i=0;i<12000;i++) {
    if(p.dead) {G.respawn();revived=true;goal=null;start=null;returning=true;}
    if(!goal && p.inv.red<low) returning=true;
    if(returning && G.inTown(p.x,p.y)) {
      const old=p.inv.red;
      G.sellLoot();G.buy('red',50);
      check(p.inv.red>old,'보급 구매 실패 '+p.gold+'G '+p.inv.red+'병');
      returning=false;town=true;
    }
    if(returning) {
      if(!p.recallT) G.dispatch({type:'recall'});
    } else {
      if(!goal) {goal=nearest(p,units.filter(alive));start=null;}
      const targets=groups(goal).flatMap(g=>g.members).filter(m=>!m.dead);
      const m=nearest(p,targets);
      if(m.asleep) {
        if(!p.moveTo) G.dispatch({type:'move',x:m.homeX,y:m.homeY});
      } else if(p.target!==m && !G.dispatch({type:'attack',mobId:m.id})) {
        G.dispatch({type:'move',x:m.homeX,y:m.homeY});
      }
      if(!start && (distance(p,m)<=G.playerRange(p)+.5 || groups(goal).some(g=>g.state==='chase'))) {
        start=[w.t,p.potsUsed,damage];
        if(town) {
          if(revived) reviveSupply++;else trips++;
          town=false;revived=false;
        }
      }
    }
    const press=p.hp<p.maxhp*.75 && p.inv.red>0;
    if(press!==held) {G.holdPotion(press?'red':null);held=press;}
    const x=p.x,y=p.y,red=p.inv.red,gold=p.gold,pots=p.potsUsed,kills=p.kills,before=damage,items=p.inv.jelly+p.inv.fang;
    G.update(dt);
    loot+=Math.max(0,p.inv.jelly+p.inv.fang-items);
    earned+=Math.max(0,p.gold-gold);
    found+=Math.max(0,p.inv.red-red+p.potsUsed-pots);
    if(p.dead) deaths++;
    if(kills!==p.kills) lastKill=i;
    check(i-lastKill<1500,'75초 처치 정체 '+[weapon,i,p.x,p.y,p.inv.red,goal?.id,p.recallT]);
    const moved=p.moving && Math.hypot(x-p.x,y-p.y)>.001;
    if(moved) moving+=dt;
    const walking=moved && !p.attackT && !p.hordeSwing && damage===before && kills===p.kills;
    allWalk=walking?allWalk+dt:0;longestAll=Math.max(longestAll,allWalk);
    if(walking && !returning && !town) walk+=dt;
    else walk=0;
    longest=Math.max(longest,walk);
    if(goal && !alive(goal)) {
      if(start) rows[goal.groups?'camp'+goal.groups.length:'squad'].push([w.t-start[0],p.potsUsed-start[1],damage-start[2]]);
      goal=null;start=null;
    }
  }
  check(close(w.t-started,600),'600초 진행');
  if(control!=='baseline') check(trips>0 && rows.squad.length && rows.camp3.length+rows.camp4.length,'귀환·구매·전투 재개');
  const ratio=(found+earned/(G.potPrice('red',50)/50))/p.potsUsed;
  print(D.HORDE.weapons[weapon],JSON.stringify({kills:p.kills,pots:p.potsUsed,found,gold:+earned.toFixed(1),loot,trips,reviveSupply,movePct:+(moving/6).toFixed(1),deaths,longest:+longest.toFixed(2),longestAll:+longestAll.toFixed(2),ratio:+ratio.toFixed(2)}));
  for(const [key,samples] of Object.entries(rows)) {
    const stats=[0,1,2].map(k=>{
      const a=samples.map(s=>s[k]).sort((x,y)=>x-y),n=a.length;
      return n?[((a[(n-1)>>1]+a[n>>1])/2).toFixed(1),a[n-1].toFixed(1)].join('/'): '-';
    });
    print(key,samples.length,...stats);
  }
  return {ratio,deaths,longest,three:rows.camp3.length};
}
for(let k=0;k<3;k++) {
  const r=runLoop(k);
  if(!r.three && control==='baseline') {
    print('동문 3분대 표본 없음 · 서문 보충 측정');
    check(runLoop(k,true).three>0,'서문 3분대 표본');
  }
  if(control!=='baseline') {
    check(Number.isFinite(r.ratio) && r.ratio>=.8 && r.deaths<3,'10분 수지/사망 한계');
    if(r.ratio<1.1 || r.ratio>1.5 || r.deaths>1 || r.longest>25)
      print('경고',D.HORDE.weapons[k],'수지 1.1~1.5 / 사망 0~1 / 최장 걷기 25초 이내',JSON.stringify(r));
  }
}
if(control!=='baseline') {
  let w=enter(2),h=w.fieldHorde,c=h.camps[0],p=w.localActor;
  const atCamp=()=>{
    Object.assign(p,{x:c.x,y:c.y,chain:false});h.refreshGroups(true);
  };
  atCamp();
  const clear=()=>{
    const gold=p.gold,red=p.inv.red;
    const mobs=c.groups.flatMap(g=>g.members),elite=mobs.find(m=>m.elite);
    for(const m of mobs) if(m!==elite) strike(m);
    check(p.gold===gold && p.inv.red===red && c.clearAt==null,'정예 생존 중 보상');
    strike(elite);strike(elite);
    check(p.gold===gold+h.loop.campGold && p.inv.red===red+h.loop.campRed && close(c.clearAt,w.t+h.loop.campWait),'정리 1회');
  };
  clear();
  tick(40);const remaining=c.clearAt-w.t;
  const savedRed=p.inv.red,savedGold=p.gold;
  G.saveGame();check(G.loadGame(),'군락 저장');
  w=G.S.world;h=w.fieldHorde;c=h.camps[0];p=w.localActor;
  check(p.inv.red===savedRed && p.gold===Math.trunc(savedGold),'로드 중 보상 중복 지급 '+JSON.stringify([savedRed,p.inv.red,savedGold,p.gold]));
  check(close(c.clearAt-w.t,remaining) && c.groups.every(g=>g.members.every(m=>m.dead)),'남은 시간');
  const red=p.inv.red,gold=p.gold;
  Object.assign(p,{x:c.x+8,y:c.y});
  const api={safe:()=>false,escorts:()=>[],outside:()=>true};
  G.S.t+=remaining+1;HordeTrial.fieldTick(w,h,dt,api);
  check(c.groups.every(g=>g.members.every(m=>m.dead)) && p.inv.red===red && p.gold===gold,'8칸 재생 보류·로드 후 중복 보상');
  p.x+=.1;HordeTrial.fieldTick(w,h,dt,api);
  check(c.clearAt==null && c.groups.every(g=>g.members.every(m=>!m.dead)),'군락 동시 재생');
  atCamp();clear();
  p.inv.red=h.loop.low;
  const live=h.camps[1];
  Object.assign(p,{x:live.x,y:live.y});h.refreshGroups(true);
  check(!HordeTrial.huntTarget(p,h) && h.members.some(m=>!m.dead && distance(m,p)<=12),'전투 중 안내 숨김');
  [p.x,p.y]=D.FIELD1.spawn;h.refreshGroups(true);
  const expected=nearest(p,h.hunts.filter(unit=>(unit.groups||[unit]).some(g=>g.members.some(m=>!m.dead))));
  check(HordeTrial.huntTarget(p,h)?.id===expected.id,'가까운 생존 무리');
  p.inv.red=h.loop.low-1;
  const supply=HordeTrial.huntTarget(p,h);
  check(supply.supply && distance(supply,nearest(p,h.gates))===0,'보급 문');
  check(G.dispatch({type:'huntRecord'}) && p.showHunt,'기록 켬');
  check(G.dispatch({type:'huntReset'}) && !p.huntLog,'기록 지우기');
  check(G.dispatch({type:'huntRecord'}) && !p.showHunt,'기록 끔');

  HordeTrial.huntEvent(p,w,3,2,6,4);
  Object.assign(p,{x:96.5,y:96.5});
  HordeTrial.fieldTick(w,h,dt,api);
  check(p.huntLog.kills===3 && p.huntLog.red===2 && p.huntLog.gold===6 && p.huntLog.drank===4,'기록 합계');
  G.S.t+=300.01;HordeTrial.fieldTick(w,h,dt,api);
  check(!p.huntLog.kills && !p.huntLog.red && !p.huntLog.gold && !p.huntLog.drank,'최근 5분 만료');
  const other=enter(2,'archer').fieldHorde;
  check(!other.loop && G.switchClass('knight') && other.loop,'기사 전환');
  check(G.switchClass('archer') && !other.loop && other.groups[0].members[0].d.gold===D.WORLD_REGIONS.basin.wideHorde.gold,'전직 후 일반 보상');
  check(!enter(1).fieldHorde.loop,'2단계 한정');
  // Compare the specialized outdoor movement predicate with the original on every tile.
  const originalTile=other.groups[0].members[0].hordeOpen;
  const fastTile=h.groups[0].members[0].hordeOpen;
  enter(2);
  for(let y=0;y<D.FIELD1.size;y++) for(let x=0;x<D.FIELD1.size;x++)
    check(originalTile(x+.5,y+.5)===fastTile(x+.5,y+.5),'보행 판정 '+x+','+y);
  const ordinary=hunt(false,2),current=hunt(true,2);
  for(const key of ['xp','gold','loot']) check(Math.abs(current[key]/ordinary[key]-1)<=.15,'3분 대조 '+key);
  print('3분 일반/넓은 들판',JSON.stringify(ordinary),JSON.stringify(current));

  // Keep both performance realms fresh. The damage observer used by the ten-minute
  // bot installs an HP accessor and would otherwise bias only the current engine.
  function realm(path,disableLoop) {
    return runString('const root='+JSON.stringify(path)+';load(root+"/tools/party-engine.js");const dt=.05;load(root+"/tools/basin-fixture.js");'+
      (disableLoop?'delete D.WORLD_REGIONS.basin.wideHorde.loop;':'')+
      'globalThis.sample=()=>bench(2,true);globalThis.oldSave=()=>{const w=enter(2),g=w.fieldHorde.groups[0];Object.assign(w.localActor,{x:g.x,y:g.y});w.fieldHorde.refreshGroups(true);strike(g.members[0]);G.saveGame();return JSON.stringify(G.readSave());};');
  }
  const engines=[realm(control||root,!control),realm(root,false)];
  for(const engine of [control && engines[0],arguments[2] && realm(arguments[2],false)].filter(Boolean)) {
    localStorage.setItem('red-potion-save-v1',engine.oldSave());check(G.loadGame(),'구판 원본 불러오기');
    check(G.S.world.fieldHorde.groups[0].members[0].dead,'구판 처치 상태');
  }
  const samples=[[],[]];
  for(let i=0;i<11;i++) for(const k of [i%2,1-i%2]) {
    const row=engines[k].sample();
    if(i>=2) samples[k].push(row);
  }
  const median=samples.map(rows=>[0,1].map(k=>rows.map(row=>row[k]).sort((a,b)=>a-b)[4]));
  print('200마리 400틱 평균/최대 ms, 9회 중앙값',control?'v1.80 원본':'v1.80 설정',JSON.stringify(median));
  check(median[1].every((ms,k)=>ms<=median[0][k]*1.2),'성능 1.2배');
  print('v181-loop 통과');
}
