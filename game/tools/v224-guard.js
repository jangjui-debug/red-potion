// game/에서 jsc tools/v224-guard.js -- .
const root=typeof arguments==='undefined'?'.':arguments[0] || '.';
globalThis.keepFieldFeel=true;
load(root+'/tools/party-engine.js');
const C=D.HQ_GUARD;
const scrolls=p=>p.mats.weapon+p.mats.armor;
const xp=p=>D.XP_NEXT.slice(0,p.lv-1).reduce((sum,v)=>sum+v,0)+p.xp+(p.fieldXpTenths||0)/10;
check(Object.values(C.palette).every(c=>['#73edce','#ffd166','#e6c4ff','#5f7370'].includes(c)),'호위대 팔레트');
for(const region of Object.keys(C.roster)){
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde','1');
  G.newGame('knight',null,{seed:224,selection:true});
  const p=G.S.p,R=D.WORLD_REGIONS[region];
  p.prologue.done=true;p.lv=17;F.refreshStats(p);p.hp=p.maxhp;
  G.dev.moveRegion(R.legacy?.id ?? region,false,true,R.camp);
  const w=G.S.world,h=w.fieldHorde,hold=[...h.holds.values()][0];
  check(h.holds.size===3 && h.groups.length===R.outerHorde.groups.length,region+' 입장');
  const logs=[],push=G.S.log.push;
  G.S.log.push=function(...rows){logs.push(...rows);return push.apply(this,rows);};
  const base=hold.basePackIds.map(i=>h.groups[i]);
  const approach=()=>{p.x=hold.x-2;p.y=hold.y;h.refreshGroups(true);};
  const clear=g=>{for(const m of g.members) if(!m.dead){F.hurtMon(m,1e8,{ref:p});check(m.dead,m.kind+' 처치');}};
  approach();
  const red=p.inv.red;
  clear(base[0]);
  check(hold.guardPackId===null && p.inv.red===red+8 && base[0].respawnAt===w.t+300,region+' 첫 분대');
  base.slice(1).forEach(clear);
  const packId=hold.guardPackId,pack=h.groups[packId];
  check(hold.state==='active' && pack.state==='chase' && pack.members.length===15 && pack.members.every(m=>m.target===p && !m.asleep && m.guard),'삼면 난입');
  check(pack.members.filter(m=>m.hqGuardLeader).length===1 && pack.members.filter(m=>m.hqGuardSub).length===2 &&
    pack.members.filter(m=>m.elite && m.affix && m.affixPaid).length===3,'대장·부관');
  for(const m of pack.members) for(const k of ['volatile','chant','deathSplit','shieldBash','tombSlam','deathQuills'])
    if(m.d[k]?.color)check(Object.values(C.palette).includes(m.d[k].color),region+' 기술 예고색 '+k);
  const mat=C.matByRegion[region],sc=scrolls(p),xp0=xp(p),gold=p.gold;
  const expectedGold=pack.members.reduce((n,m)=>n+Math.round(m.d.gold),0);
  const officer=pack.members[0];F.hurtMon(officer,10,{ref:p});const remaining=officer.hp;
  [p.x,p.y]=R.camp;h.refreshGroups(true);
  check(remaining<officer.max && officer.hp===remaining && pack.asleep && pack.members.length===15,'야영지에 다녀와도 호위대 유지');
  approach();
  const redBefore=p.inv.red;
  clear(pack);
  check(p.inv.red-redBefore===8,'격파 물약 8병');
  check(Math.abs(xp(p)-xp0-(12*Math.round(R.outerHorde.xp*10)+3*Math.round(R.outerHorde.xp*30*10))/10)<.01 && p.gold-gold===expectedGold,region+' 정상 경험치·골드 '+(xp(p)-xp0)+'/'+(p.gold-gold));
  check((!mat || p.res[mat.key]===1) && scrolls(p)-sc===(mat?1:2),region+' 전멸 보상');
  check(base.every(g=>g.respawnAt===w.t+300) && hold.state==='cooldown','재정비 시각');
  HordeTrial.huntKill(p,w,base[0].members[0]);
  check(hold.waveSeq===1 && hold.state==='cooldown','재정비 중 제압 무시');
  [p.x,p.y]=R.camp;h.refreshGroups(true);G.S.t+=301;
  G.update(1/30);
  check(hold.state==='ready' && base.every(g=>g.members.every(m=>!m.dead)),region+' 화면 밖 재건');
  approach();base.forEach(clear);
  check(hold.waveSeq===2 && h.groups.filter(g=>g.type==='hqGuard').length===1 && hold.guardPackId===packId,'같은 슬롯 재사용');
  clear(h.groups[hold.guardPackId]);
  check(!mat || p.res[mat.key]===2,region+' 2회차');
  check(logs.filter(e=>e.msg.includes('호위대')).length===4 && logs.filter(e=>e.msg.includes('호위대')).every(e=>e.cls==='gold'),'난입·격파 알림');
  check(hold.contributors.size===0,'다음 전투 전에 기여자 비우기');
  if(region==='desert'){
    G.dev.guardTrial('spawn',p,w);check(hold.state==='active','시험 창 쿨 해제·즉시 제압');
    G.dev.guardTrial('reset',p,w);
    check([...h.holds.values()].every(o=>o.state==='ready' && o.basePackIds.every(i=>h.groups[i].members.every(m=>!m.dead))),'시험 창 전체 초기화');
  }
  print(region,base.reduce((n,g)=>n+g.members.length,0)+'마리',hold.x,hold.y);
}
print('v2.24 본거지 10곳 검사 통과');
