// jsc tools/v062-walk.js -- . [mode] [dungeon] [floor] [seeds] [party] [level] [class] [hp] [def]
// --observe counts hits and distances. --close=N selects an approach distance.
// --skill-stats measures hero damage and ultimate usage. --no-q skips both buttons. --cost reports red/orange quantities and replacement cost.
// --orange=N sets finite orange stock (default 0). --trace prints each expedition tick.
// --escort-cart=N selects the companion peddler's load. --hero-cart keeps the default team. --no-cart-drink keeps shelter supply.
// --depot=N uses a fixed departure warehouse for matched expeditions (before escort pockets).
// --hero-load=N sets the hero cart cargo. --direct-limit=N caps direct drinks in a trial.
// --beasts=0|1|3 reports party damage, injuries and bottles. --beast-hero tests a solo beastfolk hero.
// --generation=75 replays recorded walks using their original dungeon rules.
// Plain runs preserve the original output. --passive enables the v0.79 hero passives.
const walkArgs=Array.from(arguments);
const walkOptions=walkArgs.filter(arg=>arg.startsWith('--'));
const gearFlag=walkOptions.find(s=>/^--gear=(poor|normal|best)$/.test(s));
globalThis.walkGear=gearFlag?.slice(7);
const positional=walkArgs.filter(arg=>!arg.startsWith('--'));
const root=positional[0] || '.';
globalThis.WALK_LV=+positional[6]||11; globalThis.WALK_CLS=positional[7]||'knight';
globalThis.WALK_HP=+positional[8]||1; globalThis.WALK_DEF=+positional[9]||0;
const closeFlag=walkOptions.find(arg=>arg.startsWith('--close='));
const closeRange=closeFlag ? Number(closeFlag.slice(8)) : 0;
if (closeFlag && !(Number.isFinite(closeRange) && closeRange>0)) throw Error('접근 거리 오류');
const teamFlag=walkOptions.find(s=>/^--beasts=[013]$/.test(s));
const heroBeast=walkOptions.includes('--beast-hero');
if (teamFlag || heroBeast) {
  load(root+'/tools/v092-sample.js');
  globalThis.raceSample=installRaceSample(Number(teamFlag?.slice(-1)||0),heroBeast);
}
const skillStats=walkOptions.includes('--skill-stats');
globalThis.walkSkillStats=skillStats;
const observe=walkOptions.includes('--observe');
const passive=walkOptions.includes('--passive');
if (passive && walkOptions.includes('--no-passive')) throw Error('패시브 켬·끔 중 하나를 고르세요');
globalThis.walkPassiveOff=!passive;
const finite=walkOptions.includes('--finite');
const heroRun=walkOptions.includes('--hero-cart') || (finite && (WALK_CLS!=='knight' || positional[5]==='0'));
const noQ=walkOptions.includes('--no-q');
const noX=walkOptions.includes('--no-x');
globalThis.walkCartDrinkOff=walkOptions.includes('--no-cart-drink');
if ((heroRun || walkCartDrinkOff) && !finite) throw Error('유한 원정 전용 옵션');
function stockOption(kind,fallback) {
  const flag=walkOptions.find(s=>s.startsWith('--'+kind+'='));
  if (!flag) return fallback;
  const value=flag.split('=')[1];
  if (!finite || !/^\d+$/.test(value) || !Number.isSafeInteger(+value)) throw Error('출발 수량 오류 '+flag);
  return +value;
}
const startRed=stockOption('red',100), startOrange=stockOption('orange',0);
const escortCart=stockOption('escort-cart',null);
if (escortCart!==null && (heroRun || positional[5]!=='3')) throw Error('동행 약장수 비교는 기사와 동행 3명');
const heroLoad=stockOption('hero-load',null);
globalThis.walkDirectLimit=stockOption('direct-limit',null);
if ((heroLoad!==null || walkDirectLimit!==null) && WALK_CLS!=='peddler') throw Error('주인공 약장수 전용 옵션');
const warehouse=stockOption('depot',null);
if (warehouse!==null && (!heroRun || heroLoad!==null || escortCart!==null)) throw Error('--depot은 주인공 원정의 출발 재고 옵션');
const trace=walkOptions.includes('--trace');
if (trace && !finite) throw Error('틱 추적은 원정 전용');
if (walkOptions.some(s=>s!==gearFlag && s!==teamFlag && s!=="--beast-hero" && !/^--(?:red|orange|depot|escort-cart|hero-load|direct-limit)=\d+$/.test(s) && s!==closeFlag && !['--skill-stats','--finite','--observe','--passive','--no-passive','--hero-cart','--no-cart-drink','--no-q','--cost','--no-x','--trace','--generation=75'].includes(s))) throw Error('알 수 없는 걷기 옵션');
function stockAt(p) {
  return {red:p.inv.red,orange:p.inv.orange,cart:GAME.cartLedger()?.cart?.red || 0,usableCart:GAME.cartDrinkStock() || 0};
}
// Read these before the game settles the cart and removes boss adds on death.
let death=null;
if (finite) globalThis.walkRecordDeath=(p,from)=>{
  death={...stockAt(p),foes:GAME.S.mons.filter(m=>!m.dead).length,killer:from?.d?.name};
};
if (observe) load(root+'/tools/v079-walk-observer.js');
load(root+'/tools/v062-engine.js');
if (warehouse>DATA.DEPOT.cap) throw Error('창고 한도 초과');
const walkGeneration=walkOptions.includes('--generation=75') ? 75 : DUNGEON.version;
const F=fightTest,dt=.05;
const roundTime=t=>+t.toFixed(2);
const point=at=>({x:at[0],y:at[1]});
const center=z=>z.center.map(v=>v+.5);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

// Visit mandatory centers (and all chests in full mode) by shortest combined tile-path length.
function itinerary(L,full) {
  const goals=L.rooms.filter(r=>r.type==='hall' || r.type==='elite').map(r=>({at:center(r),room:r}));
  if (full) for (const chest of L.chests) goals.push({at:chest.at,chest});
  const points=[L.entry,...goals.map(g=>g.at),L.stairs];
  const costs=points.map(a=>points.map(b=>{
    const path=F.findPath(...a,...b);
    let last=a,cost=0;
    for (const at of path) {cost+=distance(last,at); last=at;}
    return cost+distance(last,b);
  }));
  const memo=new Map();
  function visit(from,mask) {
    if (!mask) return {cost:costs[from].at(-1),order:[]};
    const key=from+','+mask;
    if (memo.has(key)) return memo.get(key);
    let best={cost:Infinity};
    for (let i=0;i<goals.length;i++) if (mask & (1<<i)) {
      const tail=visit(i+1,mask^(1<<i)),cost=costs[from][i+1]+tail.cost;
      if (cost<best.cost) best={cost,order:[goals[i],...tail.order]};
    }
    memo.set(key,best); return best;
  }
  const order=visit(0,(1<<goals.length)-1).order;
  return state=>order.find(g=>g.chest ? !state.chests[g.chest.id] :
    g.room.type==='elite' ? !state.key : !state.rooms[g.room.id])?.at || L.stairs;
}
// Only inspect exits from a center the bot has physically reached. Backtrack through known links.
function firstVisit(L) {
  const known=new Map(), visited=new Set();
  let goal=L.start,exit=null;
  return (state,p)=>{
    const at=center(L.zones[goal]);
    if (exit===goal && DUNGEON.stairsReady(L,state)) return L.stairs;
    if (distance([p.x,p.y],at)>.45) return at;
    if (L.zones[goal].type==='hall' && !state.rooms['z'+goal]) return at;
    visited.add(goal);
    if (goal===L.end) exit=goal;
    const sealed=L.chests.find(ch=>ch.lock && L.devices.some(o=>o.id===ch.lock && o.type==='seal' && !MAZE_DEVICES.opened(o,state)));
    known.set(goal,L.links[goal].filter(id=>id!==sealed?.id).sort((a,b)=>a-b));
    const open=exit!=null && DUNGEON.stairsReady(L,state);
    if (open && goal===exit) return L.stairs;
    const queue=[goal],parent=new Map([[goal,null]]);
    for (let head=0;head<queue.length;head++) {
      let n=queue[head];
      if (open ? n===exit : !visited.has(n)) {
        while (parent.get(n)!==goal) n=parent.get(n);
        goal=n; return center(L.zones[n]);
      }
      for (const next of known.get(n) || []) if (!parent.has(next)) {
        parent.set(next,n); queue.push(next);
      }
    }
    throw Error('발견한 갈림길에서 다음 목적지를 찾지 못함');
  };
}
// At the stair landing take cardinal steps around its automatic transition radius.
function skirtStair(p,L,goal) {
  const w=L.width, key=(x,y)=>Math.floor(y)*w+Math.floor(x);
  const start=key(p.x,p.y), end=key(...goal),queue=[start],parent=new Map([[start,-1]]);
  for (let i=0;i<queue.length;i++) {
    let k=queue[i];
    if (k===end) {
      if (k===start) return goal;
      while (parent.get(k)!==start) k=parent.get(k);
      return [k%w+.5,Math.floor(k/w)+.5];
    }
    for (const n of [k+1,k-1,k+w,k-w]) {
      const at=[n%w+.5,Math.floor(n/w)+.5];
      if (parent.has(n) || distance(at,L.stairs)<1.6 || !F.walkable(...at)) continue;
      parent.set(n,k); queue.push(n);
    }
  }
  return goal;
}
function walk(key,floor,seed,party,mode,run=null) {
  const p=run?.player || startTrial(key,floor,seed,party,walkGeneration), S=GAME.S,c=S.cave,L=c.layout,state=F.dungeonFloorState();
  globalThis.raceSample?.prepare(p);
  if (skillStats) globalThis.skillSample={basic:0,button:0,other:0,self:0,ultimate:[],spinHeal:0,boilHeal:0,potionHeal:0};
  if (skillStats && p.cls==='archer') Object.assign(skillSample,{stances:0,counters:0});
  if (observe) globalThis.walkObserver=observeWalk(p);
  const special=L.rest || L.boss;
  const navigate=special ? ()=>L.stairs : mode==='first'?firstVisit(L):itinerary(L,mode==='full');
  // Route to a control only if the intended goal is behind its closed gate.
  let routeKey='',blocked=false;
  function steer(goal) {
    if (special) return point(goal);
    const lock=L.devices.find(o=>['bars','ward'].includes(o.type) && !MAZE_DEVICES.opened(o,state));
    const chest=L.chests.find(ch=>ch.at===goal && ch.lock);
    const optional=chest && L.devices.find(o=>o.id===chest.lock && !MAZE_DEVICES.opened(o,state));
    const gate=optional || lock;
    if (gate) {
      const stamp=c.doorRevision+','+goal;
      if (stamp!==routeKey) {
        routeKey=stamp;
        blocked=F.findPath(p.x,p.y,...goal).outcome!=='arrived';
      }
      if (blocked || optional || goal===L.stairs) {
        const controls=gate.requires ? L.devices.filter(o=>gate.requires.includes(o.id) && !MAZE_DEVICES.opened(o,state)) : [gate];
        const control=controls.sort((a,b)=>distance([p.x,p.y],a.at)-distance([p.x,p.y],b.at))[0];
        if (control) return {...point(control.at),device:control.hits?control.id:undefined};
      }
    }
    return point(goal);
  }
  const use={red:0,orange:0}, combatUse={red:0,orange:0};
  const heal={red:GAME.potHeal('red'),orange:GAME.potHeal('orange')};
  let hp=p.hp,damage=0;
  Object.defineProperty(p,'hp',{enumerable:true,configurable:true,get:()=>hp,set:v=>{if(v<hp) damage+=hp-v; hp=v;}});
  const branches=new Set();
  let peak=0,last={},hallT=0,hallDmg=0,elapsed=0,combat=0,travel=0,gaps=0,quiet=0,sales=0,held=null,lastEvent=0,goal;
  let stalled=0, detour=[], stalledTarget;
  let stationary=0,lastAction;
  while (!p.dead && S.cave===c && c.floor===floor && !c.victory && elapsed<1200) {
    const cart=run && p.haul?.cart, beforeCart=cart?.red, beforeHp=p.hp;
    const was=p.potsUsed,beforeDamage=damage,beforeX=p.x,beforeY=p.y;
    const collecting=mode==='full' && L.chests.some(g=>!state.chests[g.id]);
    const skirt=collecting && distance([p.x,p.y],L.stairs)<4;
    const near=S.mons.filter(m=>!m.dead && m.target && Math.hypot(m.x-p.x,m.y-p.y)<=9 && F.sightBetween(p,m) &&
      (!collecting || distance([m.x,m.y],L.stairs)>3 || Math.hypot(m.x-p.x,m.y-p.y)<=GAME.playerRange(p)));
    near.sort((a,b)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(p.x-b.x,p.y-b.y));
    const hall=c.bars?.size ? S.mons.find(m=>!m.dead && c.bars.has(m.encounter)) : null;
    p.target=near[0] || hall || (L.boss ? c.fight.m : null);
    if (p.target || c.bars?.size) p.moveTo=null;
    else { goal=navigate(state,p); p.moveTo=steer(skirt ? skirtStair(p,L,goal) : goal); }
    // A wall can catch the actor's shoulder on a direct approach to an unseen foe.
    // After eight stationary seconds, walk the tile centers a player can click.
    if (detour.length) {
      if (distance([p.x,p.y],detour[0])<.10) detour.shift();
      if (detour.length) { p.target=null; p.moveTo=point(detour[0]); }
    }
    const chase=p.target,enemyHp=chase?.hp;
    const next=potionResponse(p,held);
    if (next!==held) {held=next; GAME.holdPotion(held);}
    if (WALK_CLS!=='knight') { if ('arrows' in p) p.arrows=Math.max(p.arrows,10); p.mp=p.maxmp; }
    if (p.target && !noQ) {
      if (!p.skillCd) GAME.useSkill();
      const range=DATA.skills[p.cls].slots.button2.botRange;
      if (!noX && !p.skill2Cd && (!range || near.some(m=>Math.hypot(m.x-p.x,m.y-p.y)<=range))) {
        const cap=DATA.skills[p.cls].slots.ultimate.need;
        const ready=skillStats && cap && p.skillCharge===cap;
        if (GAME.useSkill2()) {
          if (skillStats && p.cls==='archer') skillSample.stances++;
          if (ready) skillSample.ultimate.push({time:roundTime(elapsed),combat:roundTime(combat),room:[...c.bars.keys()].join(',')});
        }
      }
    }
    if (closeRange && p.target && distance([p.x,p.y],[p.target.x,p.target.y])>closeRange) {
      p.moveTo={x:p.target.x,y:p.target.y};
      p.target=null;
    }
    if (run) lastAction={target:p.target?.d?.name || null,move:p.moveTo ? [p.moveTo.x,p.moveTo.y] : null,potion:held};
    if (observe) walkObserver.sample(S.mons,!!(near.length || hall || c.bars?.size),dt);
    p.xp=0; F.camera(); GAME.update(dt);
    if (cart) run.direct+=beforeCart-cart.red;
    elapsed+=dt;
    if (chase && !chase.dead && (Math.hypot(p.x-chase.x,p.y-chase.y)>GAME.playerRange(p) || !F.sightBetween(p,chase)) && Math.hypot(p.x-beforeX,p.y-beforeY)<.005) {
      stalled=chase===stalledTarget ? stalled+dt : 0;
      if (stalled>=8) {
        const route=F.findPath(p.x,p.y,chase.x,chase.y);
        if (route.outcome==='arrived') detour=[[Math.floor(p.x)+.5,Math.floor(p.y)+.5],...route];
        stalled=0;
      }
    } else stalled=0;
    stalledTarget=chase;
    const fight=!!(near.length || hall || c.bars?.size || damage>beforeDamage);
    if (held) { use[held]+=p.potsUsed-was; if (fight) combatUse[held]+=p.potsUsed-was; }
    if (run) { if (!p.inv.red && !p.inv.orange) run.empty ??=floor; }
    else p.inv.red=p.inv.orange=1;
    for (const k in DATA.LOOT) {sales+=p.inv[k]*DATA.LOOT[k].price; p.inv[k]=0;}
    const live=S.mons.filter(m=>!m.dead && m.target).length; if (live>peak) peak=live; if (!p.dead) last={foes:live,hall:c.bars?.size||0,melee:S.mons.filter(m=>!m.dead && m.target && Math.hypot(m.x-p.x,m.y-p.y)<2).length};
    if (c.bars?.size) { hallT+=dt; hallDmg+=damage-beforeDamage; }
    if (fight) combat+=dt;
    else if (p.moving || p.x!==beforeX || p.y!==beforeY) travel+=dt;
    if (run) {
      const moved=Math.hypot(p.x-beforeX,p.y-beforeY)>=.001;
      const exchanged=damage>beforeDamage || (chase && chase.hp!==enemyHp);
      stationary=moved || exchanged ? 0 : stationary+dt;
      if (trace) print(JSON.stringify({seed,floor,t:roundTime(elapsed),beforeHp,hp:p.hp,dead:p.dead,...(death || stockAt(p)),
        foes:death?.foes ?? S.mons.filter(m=>!m.dead).length,action:lastAction,drank:p.potsUsed-was}));
    }
    if (p.dead || S.cave!==c || c.floor!==floor || c.victory) break;
    if (special) continue;
    for (const z of L.zones) if (L.links[z.id].length>=3 && !branches.has(z.id) && F.discovered(c,...z.center)) branches.add(z.id);
    const events=branches.size+Object.keys(state.chests).length+Object.keys(state.ambush).length;
    if (fight || events!==lastEvent) quiet=0;
    else if (p.moving) { if (quiet<=12 && quiet+dt>12) gaps++; quiet+=dt; }
    lastEvent=events;
  }
  GAME.holdPotion(null);
  const clear=!p.dead && (c.victory || S.cave===c && c.floor===floor+1);
  if (clear && mode==='full' && L.chests.some(g=>!state.chests[g.id])) throw Error('미개봉 상자를 남기고 계단 진입');
  if (!run && !clear && !p.dead) throw Error(JSON.stringify({key,floor,seed,party,mode,stuck:[p.x,p.y],goal,
    hall:[...c.bars.keys()],foes:S.mons.filter(m=>!m.dead && m.target).map(m=>[m.encounter,m.x,m.y])}));
  if (run && !clear) {
    const stock=death || stockAt(p);
    let reason;
    if (p.dead) reason=stock.red || stock.orange || stock.cart ? 'dead' : 'empty';
    else reason=elapsed>=1200 && stationary<30 ? 'timeout' : 'stuck';
    run.end={reason,hp:p.hp,dead:p.dead,...stock,foes:stock.foes ?? S.mons.filter(m=>!m.dead).length,action:lastAction};
    if (!p.dead) Object.assign(run.end,{x:p.x,y:p.y,goal,stationary:roundTime(stationary),leftDungeon:S.cave!==c});
  }
  const n=combatUse.red+combatUse.orange;
  const meanHeal=n ? (heal.red*combatUse.red+heal.orange*combatUse.orange)/n : heal.red;
  const round=v=>+v.toFixed(2);
  const expenses=walkOptions.includes('--cost') ? {...use, cost:use.red*GAME.potPrice('red',1)+use.orange*GAME.potPrice('orange',1)} : {};
  const healCapacity=meanHeal/(Math.ceil(DATA.STR.hold.every/dt-1e-9)*dt);
  const skillReport=skillStats ? {skills:skillSample,damage:round(damage),enemyDamage:round(damage-skillSample.self),
    healCapacity,netPressure:combat ? round(100*(damage-skillSample.spinHeal-skillSample.boilHeal)/(combat*healCapacity)) : 0} : {};
  return {...skillReport,...(globalThis.raceSample ? {race:{...raceSample.values}} : {}),...expenses,...(observe ? {observed:walkObserver.result()} : {}),key,floor,seed,party,mode,clear,dead:p.dead,time:round(elapsed),move:round(travel),fight:round(combat),
    movePct:round(100*travel/elapsed),fightPct:round(100*combat/elapsed),gaps,
    pressure:combat ? round(100*damage*Math.ceil(DATA.STR.hold.every/dt-1e-9)*dt/(combat*meanHeal)) : 0,
    bottles:use.red+use.orange,income:p.gold+sales,peak,last,hallT:round(hallT),hallDamage:round(hallDmg),hallDps:hallT?round(hallDmg/hallT):0,healPs:round(meanHeal/DATA.STR.hold.every)};
}
const [mode='all',key='all',fl='all',seeds='5',party='all']=positional.slice(1);
function expeditionStockValue(p) {
  const depot=GAME.depotOf();
  const stored=GAME.guildOf().roster.reduce((n,a)=>n+(a.escortRed || 0)+(a.pots?.red || 0),0);
  const red=p.inv.red+(GAME.cartLedger()?.cart?.red || 0)+(p.cartOverflow || 0)+depot.red+stored;
  return red*GAME.potPrice('red',1)+p.inv.orange*GAME.potPrice('orange',1);
}
// Keep one actor and RNG stream through ordinary floors, shelters and the boss.
function expedition(seed,front,capacity) {
  const count=Number(party);
  const pockets=count*DATA.RACES.human.strength.pocket;
  const tier=DATA.GUILD.cart.capacities.findIndex(n=>n>=capacity)+1;
  if (!tier) throw Error('길드 수레 정량 초과');
  const retainedPockets=warehouse===null && pockets+capacity>DATA.DEPOT.cap;
  const stock={tier,retainedPockets,depot:warehouse ?? capacity+(retainedPockets ? 0 : pockets),
    red:startRed,orange:startOrange,team:['archer',front,'thrower']};
  globalThis.walkDirectUsed=0;
  const p=startTrial(key,1,seed,count,walkGeneration,stock), S=GAME.S,c=S.cave;
  const startCart=stockAt(p).cart;
  const expectedLoad=warehouse===null ? capacity : Math.min(capacity,Math.max(0,warehouse-pockets));
  if ((front==='peddler' || WALK_CLS==='peddler') && startCart!==expectedLoad) throw Error('출발 수레 재고 불일치');
  const trackCost=walkOptions.includes('--cost'), floors=[];
  const run={player:p,direct:0,empty:startRed || startOrange ? null : 1}, times=[];
  let received=0,bossBag=null,bossPockets=null,bossCart=null,reached=1;
  death=null;
  while (!run.end && !c.victory) {
    reached=c.floor;
    if (c.layout.boss) {
      if (GAME.cartDrinkStock()) throw Error('보스층에서 수레 열림');
      bossCart=stockAt(p).cart;
      bossBag=p.inv.red+p.inv.orange;
      bossPockets=GAME.guildOf().roster.reduce((n,a)=>n+(a.escortRed||0),0);
    } else if (c.layout.rest) received+=GAME.cartSupply('all');
    const goldBefore=p.gold, before=trackCost ? expeditionStockValue(p) : 0;
    const row=walk(key,reached,seed,count,'shortest',run);
    times.push(row.time);
    if (trackCost) floors.push({floor:reached,income:row.income-goldBefore,bottles:row.bottles,restock:before-expeditionStockValue(p)});
  }
  return {...(trackCost ? {bottles:p.potsUsed,floors} : {}),hero:WALK_CLS,cartDrink:!walkCartDrinkOff,bossCart,direct:run.direct,
    seed,front,capacity,startCart,startRed,startOrange,empty:run.empty,reached,bossBag,bossPockets,
    injuries:count-(GAME.escortParty()?.ids.length||0),received,clear:!!c.victory && !run.end,reason:run.end?.reason || 'cleared',end:run.end || null,times};
}
if (finite) {
  if (mode!=='expedition' || !(key==='sunken' || key==='frostroot' || key==='quarry' || key==='smelter' || [5,7].includes(DUNGEON.definitions[key]?.floors)) ||
      !Object.hasOwn(DATA.CLASSES,WALK_CLS) || !['0','3'].includes(party) || fl!=='1' || !(Number.isInteger(+seeds) && +seeds>0))
    throw Error('원정 인자: expedition cave 1 씨앗수 동행수 레벨 직업 --finite [--red=N] [--orange=N]');
  for (let seed=1;seed<=+seeds;seed++) {
    if (heroRun) {
      const defaultLoad=DATA.GUILD.cart.capacities[Number(party)===3 ? 2 : 0];
      const capacity=WALK_CLS==='peddler' ? heroLoad ?? defaultLoad : 0;
      print(JSON.stringify(expedition(seed,'knight',capacity)));
      continue;
    }
    if (escortCart!==null) { print(JSON.stringify(expedition(seed,'peddler',escortCart))); continue; }
    for (const front of ['knight','lancer','berserker','dual']) print(JSON.stringify(expedition(seed,front,0)));
    for (const cap of [24,32,40]) print(JSON.stringify(expedition(seed,'peddler',cap)));
  }
} else {
  if (!['first','shortest','full','all'].includes(mode) || key!=='all' && !DUNGEON.definitions[key] ||
      (fl!=='all' && ![1,2,4,5].includes(+fl)) || !['all','0','3'].includes(party) || !(+seeds>0 && Number.isInteger(+seeds))) throw Error('측정 인자 오류');
  for (const [k,def] of Object.entries(DUNGEON.definitions)) if (key==='all' || key===k)
    for (const floor of [1,2,4,5].filter(f=>f<def.floors && (fl==='all' || f===+fl)))
      for (const policy of mode==='all'?['first','shortest','full']:[mode])
        for (const count of party==='all'?[0,3]:[+party])
          for (let seed=1;seed<=+seeds;seed++) print(JSON.stringify(walk(k,floor,seed,count,policy)));
}
