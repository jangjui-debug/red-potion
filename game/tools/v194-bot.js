// jsc tools/v194-bot.js -- . [off|auto|hand]
const root=arguments[0]||'.';
load(root+'/tools/headless-engine.js');
load(root+'/tools/horde-expedition-bot.js');
const G=GAME, seed=194;
function sample(mode,cave){
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde','1');
  Math.random=GameRandom.seeded(seed);G.newGame('knight',null,{seed});
  const w=G.S.world,p=w.localActor,st=G.dev.statsFor('knight',5);
  Object.assign(p,{lv:5,hp:st.hp,maxhp:st.hp,mp:st.mp,maxmp:st.mp,aspd:G.speedTier('knight',5).aspd,autoPot:true});
  for(const kind of ['spear','sword','shield']) p.gearBag.push(KnightGear.item(p,kind));
  G.dev.refreshStats(p);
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
  let presses=0,downs=0,next=0,cycle=0;
  function hand(target,device){
    if(mode!=='hand'||w.t+1e-8<next||!device&&(!target||Math.hypot(p.x-target.x,p.y-target.y)>G.playerRange(p)+.1))return;
    const color=cycle++%2?'blue':'red',long=p.twoFight?.[color]>=9 && cycle%3===0;
    G.dispatch({type:'twoPress',color,phase:long?'down':'tap'});presses++;
    next=w.t+(long?.85:.4);
    if(long) held={color,end:w.t+.45};
  }
  let held=null;
  function release(){if(held&&w.t>=held.end){G.dispatch({type:'twoPress',color:held.color,phase:'held'});G.dispatch({type:'twoPress',color:held.color,phase:'up'});held=null;}}
  function closest(list){let best,d=Infinity;for(const m of list)if(!m.dead){const n=Math.hypot(p.x-m.x,p.y-m.y);if(n<d){d=n;best=m;}}return best;}
  let time=600,won=null,kills,stopped;
  if(cave){
    G.dispatch({type:'caveEnter',dungeon:'cave',shuffle:true,seed});
    const update=G.update,dispatch=G.dispatch,started=w.t;
    G.dispatch=action=>{
      if(['attack','fieldSkill','drink'].includes(action.type)){
        if(mode!=='off')return false;
        presses++;
      }
      return dispatch(action);
    };
    G.update=dt=>{release();hand(closest(w.monsters),CaveRooms.nearDevice(w,p));update(dt);};
    let result;try{result=driveHordeExpedition({p,w,c:w.horde.cave},seed,0,'cave');}finally{G.update=update;G.dispatch=dispatch;}
    kills=result.kills;time=+(w.t-started).toFixed(2);won=result.win;downs=Number(!won&&!w.horde?.cave);
    if(!won && w.horde?.cave){
      const c=w.horde.cave,m=closest(w.monsters);
      stopped={floor:c.floor,room:HordeCave.section(c).id,phase:c.phase,device:!!CaveRooms.nearDevice(w,p),enemies:w.horde.active,
        nearest:m?+Math.hypot(m.x-p.x,m.y-p.y).toFixed(2):null};
    }
  }else{
    const h=w.fieldHorde;
    for(let i=0;i<12000;i++){
      if(p.dead){downs++;G.respawn();}
      const m=closest(h.members);
      if(mode==='off' && m && (!p.target||p.target.dead)){presses++;G.dispatch({type:'attack',mobId:m.id});}
      if(!p.target&&!p.moveTo){const goal=m||HordeTrial.huntTarget(p,h);if(goal)G.dispatch({type:'move',x:goal.x,y:goal.y});}
      if(mode==='off'&&p.hp<p.maxhp*.75){presses++;G.drink('red',false,false,p,w);}
      release();hand(m,false);G.update(.05);
    }
    kills=p.kills;
  }
  return {mode,stopped,place:cave?'cave':'field',kills,time,won,...bottles,presses,auto:p.twoCount||0,per600:Math.round(presses*600/time),autoPer600:Math.round((p.twoCount||0)*600/time),downs};
}
if(!globalThis.twoRegression)for(const mode of arguments[1]?[arguments[1]]:['off','auto','hand'])for(const cave of [false,true])print(JSON.stringify(sample(mode,cave)));
