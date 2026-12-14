// jsc tools/v197-bot.js -- . [knight|crossbow|wizard] [json]
const root=arguments[0]||'.';
load(root+'/tools/headless-engine.js');
load(root+'/tools/horde-expedition-bot.js');
const G=GAME, seed=194;
function sample(cls,mode,cave){
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde','1');
  Math.random=GameRandom.seeded(seed);G.newGame(cls,null,{seed,modernBow:cls==='crossbow',modernWizard:cls==='wizard'});
  const w=G.S.world,p=w.localActor,st=G.dev.statsFor(cls,5,p.c);
  Object.assign(p,{lv:5,hp:st.hp,maxhp:st.hp,mp:st.mp,maxmp:st.mp,aspd:G.speedTier(cls,5).aspd,autoPot:true});
  if(cls==='knight')for(const kind of ['spear','sword','shield']) p.gearBag.push(KnightGear.item(p,kind));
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
    const main=cls==='wizard'?'blue':'red',color=cycle++%2?(main==='blue'?'red':'blue'):main,long=p.twoFight?.[color]>=((p.twoUses?.[1]||0)>(p.twoUses?.[2]||0)?30:20);
    G.dispatch({type:'twoPress',color,phase:long?'down':'tap'});presses++;
    next=w.t+(long?.65:.4);
    if(long) held={color,end:w.t+DATA.TWO_BUTTON.hold};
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
      const inRange=mode!=='off' && m && !m.asleep && Math.hypot(p.x-m.x,p.y-m.y)<=G.playerRange(p);
      if(inRange && p.moveTo && p.moveTo!==p.twoFight?.autoStep)G.dispatch({type:'twoPoint',x:p.x,y:p.y});
      if(!(mode==='auto' && cls==='knight' && p.hp<=p.maxhp*.5)&&!inRange&&!p.target&&!p.moveTo){const goal=m||HordeTrial.huntTarget(p,h);if(goal)G.dispatch({type:'move',x:goal.x,y:goal.y});}
      if(mode==='off'&&p.hp<p.maxhp*.75){presses++;G.drink('red',false,false,p,w);}
      release();hand(m,false);G.update(.05);
    }
    kills=p.kills;
  }
  return {uses:p.twoUses||[0,0,0],cls,mode,stopped,place:cave?'cave':'field',kills,time,won,...bottles,presses,auto:p.twoCount||0,per600:Math.round(presses*600/time),autoPer600:Math.round((p.twoCount||0)*600/time),downs};
}
if(!globalThis.twoRegression){
  const oldRows=readFile(root+'/v1.96_변경내역.md').split('\n').filter(row=>
    /^\| (기사|석궁수|광역 법사) \| (끔|자동|손) \|/.test(row));
  const names={knight:'기사',crossbow:'석궁수',wizard:'광역 법사'},modes={off:'끔',auto:'자동',hand:'손'};
  print('| 버전 | 직업 | 조작 | 들판 처치 | 들판 빨강/파랑 | 누름 | 쓰러짐 | 굴 처치 | 굴 완주(초) | 굴 빨강/파랑 | 누름 | 쓰러짐 | 들판 1/2/3 | 굴 1/2/3 |');
  print('|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for(const cls of arguments[1]?[arguments[1]]:['knight','crossbow','wizard']){
    for(const mode of ['off','auto','hand']){
      const f=sample(cls,mode,false),c=sample(cls,mode,true);
      if(arguments[2]==='json'){print(JSON.stringify(f));print(JSON.stringify(c));}
      const old=oldRows.find(row=>row.startsWith('| '+names[cls]+' | '+modes[mode]+' |'));
      if(!old)throw Error('v1.96 기준 행 누락 '+cls+' '+mode);
      print('| 1.96 '+old);
      print('| '+['1.97',names[cls],modes[mode],f.kills,f.red+'/'+f.blue,f.presses+f.auto,f.downs,c.kills,
        c.won?c.time:'미완주 '+c.time,c.red+'/'+c.blue,c.presses+c.auto,c.downs,f.uses.join('/'),c.uses.join('/')].join(' | ')+' |');
    }
  }
}
