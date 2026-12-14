// jsc tools/v198-bot.js -- . [field|cave] [knight|crossbow|wizard]
const root=arguments[0]||'.';
load(root+'/tools/headless-engine.js');
load(root+'/tools/horde-expedition-bot.js');
const G=GAME,T=DATA.TWO_BUTTON,H=HordeTrial;
function sample(cls,kind,mode,cave,enhancement,seed){
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde','1');
  Math.random=GameRandom.seeded(seed);G.newGame(cls,null,{seed,modernBow:cls==='crossbow',modernWizard:cls==='wizard'});
  const w=G.S.world,p=w.localActor,st=G.dev.statsFor(cls,5,p.c);
  Object.assign(p,{lv:5,hp:st.hp,maxhp:st.hp,mp:st.mp,maxmp:st.mp,aspd:G.speedTier(cls,5).aspd,autoPot:true});
  if(cls==='knight')for(const kind of ['spear','sword','shield']) p.gearBag.push(KnightGear.item(p,kind));
  p.gear.weapon=KnightGear.item(p,kind,enhancement);
  p.gear.shield=KnightGear.oneHand(kind)?KnightGear.item(p,'shield',enhancement):null;
  for(const slot of ['armor','belt'])p.gear[slot]=KnightGear.item(p,slot,enhancement);
  KnightGear.sync(p);G.dev.refreshStats(p);
  for(const key in DATA.NESTS) G.nestSt(key).peace=2500;
  G.dispatch({type:'fieldStageNext'});G.dispatch({type:'fieldCamp'});
  p.fieldAutoSkills=true;p.autoSwing=true;
  if(mode!=='off'){G.dispatch({type:'twoOption',key:'enabled'});if(mode==='auto')G.dispatch({type:'twoOption',key:'auto'});}
  Object.assign(p.inv,{red:300,blue:200,orange:10});
  const bottles={red:0,blue:0,orange:0};
  // Count only debits followed by the engine's consumption counter. Cave loss and transfers also debit inventory.
  let debited=null,used=p.potsUsed;
  for(const k in bottles){
    let n=p.inv[k];
    Object.defineProperty(p.inv,k,{configurable:true,enumerable:true,get:()=>n,set:v=>{debited=v===n-1?k:null;n=v;}});
  }
  Object.defineProperty(p,'potsUsed',{configurable:true,enumerable:true,get:()=>used,set:v=>{
    if(v>used && debited)bottles[debited]+=v-used;
    debited=null;used=v;
  }});
  const rules=T.humanHand,approach=rules.approach[cls];
  const weapon=T.basic.weapons[kind];
  let presses=0,downs=0,next=0,burst=0,goal=rules.goals[0],basic=0,dry=0,fevers=0,bossTime=0;
  let priorBasic,priorReady;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function closest(list){
    let nearest=null,best=Infinity;
    for(const m of list)if(!m.dead){const d=distance(m,p);if(d<best){nearest=m;best=d;}}
    return nearest;
  }
  function hand(h,m,device){
    const s=p.twoFight;
    if(!s || w.t+1e-8<next || !device && (!m || distance(m,p)>weapon.reach || !H.visible(h,p,m)))return;
    const level=H.basicLevel(s,'blue',w)-1;
    const radius=cls==='wizard'?T.basic.wizardRadius[level]:cls==='knight'?Math.max(weapon.radius||0,T.basic.knightRadius[level])+(weapon.extra||0):weapon.radius;
    const center=cls==='wizard' && kind!=='stormWand' && m?m:p;
    const foes=H.targets(h,center,radius,T.cap,true).filter(e=>{
      if(!m || cls!=='crossbow' && kind!=='spear')return true;
      return (e.x-p.x)*(m.x-p.x)+(e.y-p.y)*(m.y-p.y)>=distance(p,e)*distance(p,m)*Math.cos(weapon.arc*Math.PI/360);
    });
    const nearby=H.targets(h,p,weapon.reach,T.cap,true);
    let color,phase='tap';
    if(!burst && !(s.ready>w.t)){
      if(Math.floor(s.red/T.perLevel)+Math.floor(s.blue/T.perLevel)>=T.feverLevels && nearby.length>=rules.burstTargets)burst=rules.burstLength;
    }
    if(burst){color=burst%2?'blue':'red';burst--;}
    else{
      for(const key of ['red','blue']){
        if(s[key]<goal)continue;
        const skill=T.skills[cls][key][Math.floor(s[key]/T.perLevel)-1];
        const victims=key==='blue'?H.targets(h,p,skill.r,T.cap,true):nearby;
        if(key==='red'?victims.length>=rules.redSkillTargets:victims.length>=rules.blueSkillTargets || victims.some(e=>e.boss)){
          color=key;phase='orb';goal=goal===rules.goals[0]?rules.goals[1]:rules.goals[0];break;
        }
      }
      if(!color){
        color=p.hp<p.maxhp*rules.redHealth?'red':
          ['blue','red'].find(k=>s[k]>=goal-rules.finishCells && s[k]<goal)||
          (foes.length>=(cls==='wizard'?rules.wizardTargets:rules.blueTargets) || cls==='wizard' && s.reflux?'blue':'red');
      }
    }
    G.dispatch({type:'twoPress',phase,color});presses++;
    next=Math.max(next,w.t-.05)+(burst?rules.burstGap:rules.gap);
  }
  function sidestep(h,m){
    const step=rules.sideStep;
    for(const [dx,dy] of [[step,0],[-step,0],[0,step],[0,-step]]){
      const at={x:p.x+dx,y:p.y+dy};
      if(h.open(at.x,at.y) && H.visible(h,at,m))return at;
    }
  }
  const started=w.t;
  function observe(){
    const s=p.twoFight;
    if(s?.lastBasic && s.lastBasic!==priorBasic){
      priorBasic=s.lastBasic;basic++;if(priorBasic.dry)dry++;
    }
    if(s?.ready>w.t && priorReady!==s.ready){fevers++;priorReady=s.ready;}
  }
  let kills,won=null;
  if(cave){
    G.dispatch({type:'caveEnter',dungeon:'cave',shuffle:true,seed});
    const update=G.update,dispatch=G.dispatch;
    G.dispatch=action=>['attack','fieldSkill','drink'].includes(action.type)?false:dispatch(action);
    G.update=dt=>{
      const h=w.horde,c=h.cave,m=closest(w.monsters),device=CaveRooms.nearDevice(w,p);
      if(c.floor===3 && HordeCave.section(c).kind==='boss' && c.phase==='fight')bossTime+=dt;
      if(mode==='hand' && c.phase==='fight'){
        if(m && !device && !c.objects.some(o=>o.hp>0) && (!c.brazier || c.lit) && (cls!=='crossbow' || H.targets(h,p,weapon.reach,1,true).length)){
          if(distance(p,m)<=approach && H.visible(h,p,m))
            dispatch({type:'move',directions:{w:false,a:false,s:false,d:false}});
          else if(!H.visible(h,p,m)){
            const at=sidestep(h,m);
            if(at){dispatch({type:'move',directions:{w:false,a:false,s:false,d:false}});dispatch({type:'twoPoint',...at});}
          }
        }
        hand(h,(cls==='crossbow' && H.targets(h,p,weapon.reach,1,true)[0])||m,device);
      }
      update(dt);observe();
    };
    let result;
    try{result=driveHordeExpedition({p,w,c:w.horde.cave},seed,0,'cave');}
    finally{G.update=update;G.dispatch=dispatch;}
    kills=result.kills;won=result.win;downs=Number(!won&&!w.horde?.cave);
  }else{
    const h=w.fieldHorde;
    for(let i=0;i<12000;i++){
      if(p.dead){downs++;G.respawn();}
      const m=closest(h.members);
      const inRange=m && !m.asleep && distance(p,m)<=(mode==='hand'?Math.min(approach,weapon.reach):G.playerRange(p)) && (mode==='auto' && cls==='knight' || H.visible(h,p,m));
      if(inRange && p.moveTo && p.moveTo!==p.twoFight?.autoStep)G.dispatch({type:'twoPoint',x:p.x,y:p.y});
      if(!(mode==='auto' && cls==='knight' && p.hp<=p.maxhp*T.standHealth) && !inRange && !p.target && !p.moveTo){
        const goal=(mode==='hand' && m && !H.visible(h,p,m) && sidestep(h,m))||m||H.huntTarget(p,h);
        if(goal)G.dispatch({type:'move',x:goal.x,y:goal.y});
      }
      if(mode==='hand')hand(h,m,false);
      G.update(.05);observe();
    }
    kills=p.kills;
  }
  return {cls,kind,mode,seed,enhancement,cave,kills,time:+(w.t-started).toFixed(2),won,downs,...bottles,
    presses:presses+(p.twoCount||0),uses:p.twoUses||[0,0,0],basic,dry,fevers,bossTime:+bossTime.toFixed(2)};
}
const weapons={knight:['greatsword','sword','spear'],crossbow:Object.keys(DATA.CROSSBOW.weapons),wizard:Object.keys(DATA.WIZARD.weapons)};
for(const place of arguments[1]?[arguments[1]]:['field','cave'])
  for(const cls of arguments[2]?[arguments[2]]:Object.keys(weapons))
    for(const kind of place==='field'?weapons[cls]:weapons[cls].slice(0,1))
      for(const lv of place==='field'?[0]:[0,4,7])
        for(const mode of arguments[3]?[arguments[3]]:['auto','hand'])
          if(!arguments[4] || kind===arguments[4])for(const seed of place==='field'?[194,207,311]:[194])
            print(JSON.stringify(sample(cls,kind,mode,place==='cave',lv,seed)));
