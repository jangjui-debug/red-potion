// Shared deterministic field scenarios for v178 and v179.
function hunt(enabled,stage) {
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde',enabled?'1':'0');
  Math.random=rng(131);
  G.newGame('knight',null,{seed:131});
  const p=G.S.p;
  if(stage===2) {
    G.unlockStage(2,true);p.lv=D.STAGES[1].unlockLv;
    const stats=G.dev.statsFor(p.cls,p.lv);p.maxhp=p.hp=stats.hp;p.maxmp=p.mp=stats.mp;G.dev.refreshStats(p);
    Object.assign(p,{aspd:G.speedTier(p.cls,p.lv).aspd,speedTier:G.speedTier(p.cls,p.lv).tier});
  }
  for(const key in D.NESTS) G.nestSt(key).peace=3600;
  p.x=118.5;p.y=96.5;p.autoPot=true;
  let earned=0,held=null,deaths=0;
  for(let i=0;i<3600;i++) {
    if(!p.target || p.target.dead) {
      let closest=null,best=Infinity;
      for(const m of G.S.mons) if(!m.dead && !m.siege) {
        const d=Math.hypot(p.x-m.x,p.y-m.y);
        if(d<best) {closest=m;best=d;}
      }
      p.target=closest;
    }
    if(p.dead) G.respawn();
    const next=potionResponse(p,held);
    if(next!==held) {held=next;G.holdPotion(next);}
    const oldXp=p.xp,oldLv=p.lv;
    if(p.target && Math.hypot(p.target.x-p.x,p.target.y-p.y)<=G.playerRange(p) && !p.skillCd) G.useSkill();
    const wasDead=p.dead;
    G.update(dt);
    earned+=Math.max(0,p.xp-oldXp+DATA.XP_NEXT.slice(oldLv-1,p.lv-1).reduce((a,b)=>a+b,0));
    if(p.dead && !wasDead) deaths++;
    if(i%20===0 && enabled) check(G.S.world.fieldHorde.active<=200,"사냥 중 상한");
  }

  return {kills:p.kills,xp:earned,gold:p.gold-30,loot:p.inv.jelly+p.inv.fang,pots:p.potsUsed,deaths};
}
function snapshot(place,cls='knight') {
  Math.random=rng(131);G.newGame(cls,null,{seed:131});
  if(place==='wide') G.unlockStage(2,true);
  const p=G.S.p,m=G.S.mons[0];
  p.x=m.x;p.y=m.y;p.autoPot=true;
  for(let i=0;i<1200;i++) G.update(dt);
  let hash=2166136261;
  for(const ch of JSON.stringify([p.hp,p.xp,G.S.mons.map(o=>o.hp)])) hash=Math.imul(hash^ch.charCodeAt(0),16777619);
  return hash>>>0;
}
function enter(stage,cls='knight') {
  localStorage.data.clear();
  Math.random=rng(131);
  G.newGame(cls,null,{seed:131,defaultField:true});
  G.dispatch({type:'firstField'});
  const w=G.S.world,old=w.fieldHorde;
  if(stage>1) {
    check(G.dispatch({type:'fieldStageNext'}),'단계 단추');
    check(!w.monsters.some(m=>old.byId.has(m.id)),'이전 단계 ID 제거');
  }
  check(w.fieldHorde && G.S.stage===stage,'단계 배치');
  return w;
}
const tick=n=>{for(let i=0;i<n;i++) G.update(dt);};
function strike(m) {F.guildStrike({id:'probe',x:m.x,y:m.y},m,1e6,false);}
function roster(w) {
  const h=w.fieldHorde,field=w.monsters.filter(m=>m.packId!=null);
  check(field.length===h.members.length && field.every(m=>h.byId.get(m.id)===m && !m.asleep),'실제 명단');
  check(field.filter(m=>!m.dead).length===h.active && h.active<=200,'생존 상한');
  const indexed=[...h.grid.values()].flatMap(bucket=>[...bucket]);
  check(indexed.length===h.active && indexed.every(m=>h.byId.has(m.id) && !m.asleep),'공격 범위 조회 명단');
}
function bench(stage,dense) {
  const w=enter(stage),p=w.localActor,h=w.fieldHorde,g=h.groups[0];
  p.x=g.x;p.y=g.y;p.autoPot=true;
  if(dense) {
    // Choose whole squads summing to 200. Keep every chosen centre at the actor.
    const sets=new Map([[0,[]]]);
    for(const pack of h.groups) for(const [n,chosen] of [...sets]) {
      const size=n+pack.members.length;
      if(size<=200 && !sets.has(size)) sets.set(size,[...chosen,pack]);
    }
    const chosen=sets.get(200);check(chosen,'200명 편성');
    for(const pack of h.groups) {
      pack.x=p.x+(chosen.includes(pack)?0:40);pack.y=p.y;pack.state='chase';
    }
    h.refreshGroups?.(true);
    if(h.shots) check(h.members.some(m=>m.role==='shooter'),'밀집에 사수 포함');
    for(const [i,m] of h.members.entries()) {
      const a=i*2.4,r=.24*Math.sqrt(i);
      m.x=p.x+Math.cos(a)*r;m.y=p.y+Math.sin(a)*r;
      HordeTrial.index(h,m);
      m.max=m.hp=10000;
    }
  }
  for(let i=0;i<20;i++) {p.hp=p.maxhp;G.update(dt);}
  gc();
  let sum=0,max=0;
  for(let i=0;i<400;i++) {
    p.hp=p.maxhp;
    const t=preciseTime();G.update(dt);const ms=(preciseTime()-t)*1000;
    sum+=ms;max=Math.max(ms,max);
    if(dense) check(h.active===200,'400틱 내내 200마리');
  }
  return [sum/400,max];
}

function checkBasinRecordings() {
  const recordings={"knight":[1073537684,2102608688],"archer":[1846136817,2301057213],"mage":[4066273668,3446127615],"dual":[3184143570,3301474594],"berserker":[3873048353,817856978],"lancer":[1073537684,243943490],"crossbow":[2816447263,2408466500],"thrower":[2995291710,3999331728],"wizard":[1358045966,3815856099],"peddler":[1073537684,3301474594]};
  for(const [cls,hashes] of Object.entries(recordings)) for(const [i,enabled] of ['1','0'].entries()) {
    localStorage.setItem('redpotion.fieldHorde',enabled);
    check(snapshot('basin',cls)===hashes[i],'마을 들판 60초 '+cls+'/'+enabled);
  }
  localStorage.setItem('redpotion.fieldHorde','0');check(snapshot('wide')===281719962,'넓은 들판 끔 60초');
}
