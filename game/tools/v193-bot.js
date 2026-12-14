// jsc tools/v193-bot.js -- . [knight|crossbow|wizard]
const root=arguments[0]||'.';
load(root+'/tools/headless-engine.js');
load(root+'/tools/horde-expedition-bot.js');
const G=GAME,D=DATA;
function setup(cls){
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde','1');
  localStorage.setItem('redpotion.tidyRed','200');
  Math.random=GameRandom.seeded(192);
  G.newGame(cls,null,{seed:192,modernBow:cls==='crossbow',modernWizard:cls==='wizard'});
  const w=G.S.world,p=w.localActor,st=G.dev.statsFor(cls,5);
  Object.assign(p,{lv:5,hp:st.hp,maxhp:st.hp,aspd:G.speedTier(cls,5).aspd,gold:2000,autoPot:true});
  Object.assign(p.inv,{red:cls==='wizard'?80:200,blue:cls==='wizard'?120:0,orange:10});
  p.mp=p.maxmp=st.mp;
  p.spellMeter={damage:{},casts:0,stocked:0,bare:0};
  p.bottles={red:0,blue:0,orange:0};
  for(const key of Object.keys(p.bottles)){
    let qty=p.inv[key];
    Object.defineProperty(p.inv,key,{configurable:true,enumerable:true,get:()=>qty,set:n=>{
      p.bottles[key]+=Math.max(0,qty-n);qty=n;
    }});
  }
  if(cls==='knight') for(const kind of ['spear','sword','shield']) p.gearBag.push(KnightGear.item(p,kind));
  G.dev.refreshStats(p);
  for(const key in D.NESTS) G.nestSt(key).peace=2500;
  w.bld.bench=1;
  return {w,p};
}
function* field(cls){
  const {w,p}=setup(cls);
  G.dispatch({type:'fieldStageNext'});G.dispatch({type:'fieldCamp'});p.fieldAutoSkills=true;
  const h=w.fieldHorde,rounds=[],damage=[0,0,0];
  let combat=0,hot=0;
  for(let round=0;round<3;round++){
    const start=p.kills,used={...p.bottles};
    for(let i=0;i<12000;i++){
      if(i%240===0) yield;
      if(p.dead) G.respawn();
      if(i%240===0 && i){
        if(p.gearBag.length===D.KNIGHT_GEAR.capacity){
          const spare=p.gearBag.find(it=>!it.star && !it.locked && KnightGear.representative(p,it.kind)!==it);
          if(spare) G.dispatch({type:'knightGear',op:'salvage',id:spare.id});
        }
        G.dispatch({type:'fieldSkill',key:'weapon'});
      }
      let target,range=Infinity;
      for(const m of h.members) if(!m.dead){
        const d=Math.hypot(p.x-m.x,p.y-m.y);
        if(d<range){target=m;range=d;}
      }
      if(target && (!p.target || p.target.dead) && !G.dispatch({type:'attack',mobId:target.id}) && !p.moveTo)
        G.dispatch({type:'move',x:target.x,y:target.y});
      if(!target && !p.moveTo){
        const goal=HordeTrial.huntTarget(p,h);
        if(goal) G.dispatch({type:'move',x:goal.x,y:goal.y});
      }
      if(p.hp<p.maxhp*.75) G.drink('red',false,false,p,w);
      const fighting=range<=G.playerRange(p),before=p.kills;
      G.update(.05);
      if(fighting){combat++;if(!p.moving && (p.charge || p.heat)>=70) hot++;}
      if(p.fieldWeapon>=0) damage[p.fieldWeapon]+=p.kills-before;
    }
    if(p.dead) G.respawn();
    [p.x,p.y]=D.FIELD1.spawn;p.moveTo=p.target=null;
    // Count debits separately from loot-sale credits within the same shop visit.
    let balance=p.gold,spent=0;
    Object.defineProperty(p,'gold',{configurable:true,get:()=>balance,set:value=>{
      spent+=Math.max(0,balance-value);balance=value;
    }});
    G.dispatch({type:'tidy'});
    Object.defineProperty(p,'gold',{configurable:true,writable:true,value:balance});
    rounds.push({kills:p.kills-start,spent:Math.round(spent),red:p.bottles.red-used.red,blue:p.bottles.blue-used.blue,orange:p.bottles.orange-used.orange});
  }
  return {rounds,meter:p.spellMeter,hotPct:+(100*hot/Math.max(1,combat)).toFixed(1),
    killShare:damage.map(n=>+(100*n/Math.max(1,damage.reduce((a,b)=>a+b,0))).toFixed(1))};
}
function cave(cls){
  const {p,w}=setup(cls);
  p.inv.red=cls==='wizard'?60:150;p.inv.blue=cls==='wizard'?90:0;
  p.bottles.red=p.bottles.blue=p.bottles.orange=0;p.autoSwing=true;p.haul={cart:{red:cls==='wizard'?100:250,blue:cls==='wizard'?150:0,capacity:250}};
  G.dispatch({type:'caveEnter',forceShape:'strip',dungeon:'cave',shuffle:true,seed:18900});
  const result=driveHordeExpedition({p,w,c:w.horde.cave},18900,0,'cave');
  return {...result,bottles:p.bottles};
}
function* measure(cls){return {field:yield* field(cls),cave:cave(cls)};}
for(const cls of arguments[1]?[arguments[1]]:['knight','crossbow','wizard']){
  const sample=measure(cls);
  let result;
  do{result=sample.next();}while(!result.done);
  print(JSON.stringify({cls,...result.value}));
}
