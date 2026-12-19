globalThis.RP_OLD_DUNGEONS=true;   // v2.53a 40부 전 작은 판(3층·옛 모양)을 그대로 검사한다 — 새 판은 v252a~v253a
// jsc tools/v189-cave2.js -- . [bot|traps] [weapon] [runs] [risk|safe]
const root=arguments[0]||'.',mode=arguments[1],weapon=+(arguments[2]||0),runs=+(arguments[3]||20),policy=arguments[4]||'mixed';
load(root+'/tools/party-engine.js');
const dt=.05,R=CaveRooms,cmd=(type,opts={})=>G.dispatch({type,...opts});
function setup(seed,weapon=0,shuffle=true){
  G.newGame('knight',null,{seed});const w=G.S.world,p=w.localActor;
  Object.assign(p,{lv:5,autoPot:false,autoSwing:true,fieldWeapon:weapon,haul:{cart:{red:250,capacity:250}}});p.inv.red=150;
  p.gear.weapon=KnightGear.item(p,D.KNIGHT_GEAR.weaponKinds[weapon]);
  p.gear.shield=weapon===2?KnightGear.item(p,'shield'):null;F.refreshStats(p);
  p.hp=p.maxhp=G.dev.statsFor('knight',5).hp;
  const speed=G.speedTier('knight',5);p.aspd=speed.aspd;p.speedTier=speed.tier;
  check(cmd('caveEnter',{forceShape:'strip',seed,shuffle}),'enter');return {w,p,c:w.horde.cave};
}
function assembly(){
  for(let seed=0;seed<200;seed++){
    const plan=R.assemble('cave',seed);
    check(JSON.stringify(plan)===JSON.stringify(R.assemble('cave',seed)),'seed '+seed);
    check(new Set(plan.map(f=>f.pair)).size===3,'pair repeat');
    const traps=plan.filter(f=>R.traps[f.third]).map(f=>f.third);
    check(traps.length<=2 && new Set(traps).size===traps.length,'trap cap');
    for(let mask=0;mask<8;mask++){
      const sequence=[];let total=0;
      plan.forEach((f,i)=>{
        const side=(mask>>i)&1,d=R.pairs[f.pair][side+1];
        check(R.pairs[f.pair][0].includes(i+1) && f.first!==plan[i-1]?.first,'floor');
        sequence.push(f.first,d.id,f.third,f.last);
        total+=f.firstCount+d.count+f.thirdCounts[side]+R.rooms[f.last].count;
        const map=R.layout({dungeon:'cave',plan,floor:i+1});
        check(map.sections.map(s=>s.id).join()===[f.first,'R11',null,f.third,f.last,...(i<2?['R12']:[])].join(),'slots');
        check(f.details.every(v=>[3,4].includes(new Set(v.holes).size) && [0,1].includes(v.preset)),'holes');
      });
      check(total>=295 && total<=325,'budget '+total);
      check(sequence.every((id,i)=>id!==sequence[i-1]),'adjacent');
      for(const id of ['R01','R02','R03','R04'])check(sequence.filter(v=>v===id).length<=2,'repeat');
    }
  }
}
function strikeAll(w,p){for(const m of w.monsters.slice())if(!m.dead)HordeTrial.hit(p,w,m,m.hp+1,false,{},null,true);}
function functional(){
  assembly();const {w,p,c}=setup(189);
  for(const pair of Object.keys(R.pairs))for(const side of [0,1]){
    c.floor=R.pairs[pair][0][0];c.plan[c.floor-1].pair=pair;cmd('caveFork');
    check(!w.horde.active && c.phase==='choose','empty fork');
    const fork=HordeCave.section(c);p.x=c.map.lanes[side];p.y=fork.top-1.6;G.update(dt);
    const s=HordeCave.section(c),d=R.pairs[pair][side+1];
    check(s.id===d.id && s.side===side && !w.horde.open(c.map.lanes[1-side],s.bottom-2),'closed');
    const previous=c.kills,b=HordeCave.share(c,p),old=[b.gold,b.east,b.ash||0,c.riskDoorCount];
    for(const o of c.objects){p.x=o.x;p.y=o.y;R.strike(w,p);}
    for(let i=0;i<150;i++){strikeAll(w,p);if(c.phase==='clear')break;G.update(dt);}
    check(c.phase==='clear' && c.kills-previous===d.count,'selected count '+pair);
    check(b.gold>=old[0]+(d.loot.gold||0) && b.east>=old[1]+(d.loot.east||0) && (b.ash||0)===old[2]+(d.loot.ash||0),'loot');
    check(c.riskDoorCount===old[3]+Number(d.danger!=='none'),'risk');
  }
  for(let i=0;i<1000;i++)check(['forged','radiant'].includes(KnightGear.roll(w,'riskBoss')),'grade');
  w.bld.bench=1;G.devBrew(p,w,'brewFuel');
  for(const id of Object.keys(R.traps)){
    cmd('caveTrap');const s=HordeCave.section(c),before=[p.kills,c.kills,p.cauldron.fuel,p.cauldron.progress];check(s.id===id,'cycle');
    for(let i=0;i<340;i++){p.hp=p.maxhp;G.update(dt);check(p.hp>0,'single hit');}
    for(const o of c.objects){p.x=o.x;p.y=o.y;while(o.hp)R.strike(w,p);}
    check(c.phase==='clear' && w.horde.active===0 && c.burst && !c.marks.length,'shatter '+JSON.stringify([id,c.phase,w.horde.active,c.burst,c.marks.length,c.objects]));
    check(p.cauldron.fuel<before[2] || p.cauldron.progress!==before[3],'brew '+id);
    check(c.kills-before[1]===s.count && p.kills-before[0]===s.count,'kill ledger '+id);
  }
  // Resolve the real boss kill and inspect the graded item in the settlement ledger.
  c.riskDoorCount=2;
  for(let i=0;i<1000;i++){
    HordeCave.resetFloor(w,3,true);p.y=HordeCave.section(c).bottom-2;G.update(dt);
    const king=c.fight.m;HordeTrial.hit(p,w,king,king.hp+1,false,{},null,true);
    const awarded=c.marks.find(m=>m.type==='boss' && m.gear);
    check(awarded && ['forged','radiant'].includes(awarded.grade),'boss drop '+i);
    if(i===999)check(w.horde.active===0 && c.phase==='clear','boss clear');
    c.shares={};
  }
  const fallen=setup(331);
  const ledger=HordeCave.share(fallen.c,fallen.p);
  Object.assign(ledger,{ash:5,east:5,gold:5,gear:[KnightGear.generate(fallen.p,fallen.w,'forged','sword')]});
  const old=[fallen.p.gearAsh,fallen.p.gold,fallen.p.inv.east||0,fallen.p.gearBag.length];
  fallen.p.hp=0;G.update(dt);
  check(fallen.p.gearAsh===old[0]+3 && fallen.p.gold===old[1]+3 && fallen.p.inv.east===old[2]+3 && fallen.p.gearBag.length===old[3]+1,'settlement');
  const shelter=setup(991);shelter.p.inv.red=15;cmd('caveFloor');shelter.p.y=HordeCave.section(shelter.c).bottom-1;G.update(dt);
  check(shelter.c.phase==='rest' && shelter.p.inv.red===150 && cmd('caveNext') && shelter.c.floor===3,'rest');
  const legacy=setup(131,0,false);check(legacy.c.map.sections.map(s=>s.kind).join()==='pack,passage,hall,passage,elite,passage,rest','legacy');
  const save=JSON.stringify(G.readSave());G.saveGame();check(save===JSON.stringify(G.readSave()),'outside save');
  check(G.loadGame() && !G.S.world.horde?.cave,'reload outside');
  print('200 seeds × 8 paths, 16 doors, 3 traps, 1000 grades, legacy and save OK');
}
function drive(p,x,y){
  const dx=x-p.x,dy=y-p.y;
  const xx=Math.abs(dx)<.12?0:Math.sign(dx),yy=Math.abs(dy)<.12?0:Math.sign(dy);
  cmd('move',{directions:{d:xx>yy,a:xx<yy,s:xx+yy>0,w:xx+yy<0}});
}
// Follow walkable tile centers when a pillar interrupts a direct approach.
function waypoint(h,p,target){
  const clear=(x,y)=>{
    const steps=Math.ceil(Math.hypot(x-p.x,y-p.y)*5);
    for(let i=1;i<=steps;i++)if(!h.open(p.x+(x-p.x)*i/steps,p.y+(y-p.y)*i/steps))return false;
    return true;
  };
  if(clear(target.x,target.y))return target;
  const tx=Math.floor(target.x)+.5,ty=Math.floor(target.y)+.5;
  const queue=[{x:Math.floor(p.x)+.5,y:Math.floor(p.y)+.5,parent:null}],seen=new Set();
  for(let i=0;i<queue.length;i++){
    let at=queue[i];
    if(at.x===tx && at.y===ty){
      while(at.parent && !clear(at.x,at.y))at=at.parent;
      return at;
    }
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const x=at.x+dx,y=at.y+dy,key=x+','+y;
      if(h.open(x,y) && !seen.has(key)){seen.add(key);queue.push({x,y,parent:at});}
    }
  }
  return target;
}
function bot(seed,weapon,trapIndex=-1,delay=0){
  const {w,p,c}=setup(seed,weapon),used=[0,0,0],trail=[],trapTimes=[];
  if(trapIndex>=0){w.devCaveTrap=trapIndex;cmd('caveTrap');}
  let last='',ticks=0,goalAt=null,won=false,bossTime=null;
  while(w.horde?.cave && ticks++<12000){
    const s=HordeCave.section(c),f=c.floor-1,key=f+'-'+c.section,age=w.t-c.start;
    if(key!==last){goalAt=null;if(s.count)trail.push(s.id);last=key;}
    if(c.phase==='rest'){cmd('caveNext');continue;}
    if(c.phase==='clear' && s.kind==='boss' && bossTime==null)bossTime=age;
    if(c.phase==='clear' && R.traps[s.id] && !s.logged){
      trapTimes.push([s.id,+(w.t-c.start).toFixed(2)]);s.logged=true;
      if(trapIndex>=0){won=true;break;}
    }
    const pot=p.potsUsed;
    if(p.hp<p.maxhp-G.potHeal('red',p))cmd('drink',{kind:'red'});
    let target;
    if(c.phase==='choose'){
      const risk=R.riskSide(c.plan[f].pair),side=f===2 && policy!=='mixed'?1-risk:policy==='risk'?risk:policy==='safe'?1-risk:(seed+f)%2;
      const x=c.map.lanes[side];target={x,y:Math.abs(p.x-x)>.7?s.top+2:s.top-1.7};
    }else if(c.phase==='clear'){
      const x=R.config.cave.center;
      target=s.door && p.y>s.top+2?{x:s.center,y:s.top+1.5}:{x,y:Math.abs(x-p.x)>1?s.top+1.5:s.top+(s.kind==='boss'?.5:-.5)};
    }else if(c.phase==='entry')target={x:s.center,y:s.bottom-1.5};
    else {
      const obj=c.objects.find(o=>o.hp>0);
      target=obj||(!c.lit && c.brazier)||w.monsters.filter(m=>!m.dead).sort((a,b)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(p.x-b.x,p.y-b.y))[0];
      const inReach=obj?.kind==='goal' && Math.hypot(p.x-obj.x,p.y-obj.y)<(weapon===1?2.8:1.9);
      if(inReach && goalAt==null)goalAt=w.t;
      const holding=delay>0 && obj?.kind==='goal' && (goalAt==null || w.t<goalAt+delay);
      p.autoSwing=!holding;
      if(!holding)cmd('attack');
      for(let slot=0;slot<3;slot++)cmd('fieldSkill',{slot});
    }
    if(target && s.id==='R02' && c.phase==='fight') target=waypoint(w.horde,p,target);
    if(target)drive(p,target.x,target.y);else drive(p,p.x,p.y);
    G.update(dt);used[f]+=p.potsUsed-pot;
  }
  if(c.floor===3 && c.phase==='clear')bossTime=c.opened-c.start;
  won ||= c.floor===3 && c.phase==='clear' && !w.horde?.cave;
  return {seed,weapon,delay,win:won,time:+(ticks*dt).toFixed(2),used,kills:c.kills,gear:p.gearBag.filter(it=>it.grade==='forged'||it.grade==='radiant').length,trail,trapTimes,bossTime,
    stopped:won?undefined:[c.floor,HordeCave.section(c).id,c.phase,p.x,p.y,w.horde?.active,p.inv.red]};
}
if(mode==='bot'){
  let done=0;
  for(let seed=18900;done<runs;seed++){
    if(policy!=='mixed' && !R.assemble('cave',seed).every(f=>R.pairs[f.pair].some(d=>d.danger==='none')))continue;
    print(JSON.stringify(bot(seed,weapon)));done++;
  }
}
else if(mode==='traps')for(let i=0;i<runs;i++)for(let trap=0;trap<3;trap++)for(const delay of [0,6])print(JSON.stringify({...bot(18900+i,weapon,trap,delay),trap}));
else functional();
