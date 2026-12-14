// Shared mixed-door knight controller for the v1.90 and v1.91 measurements.
function driveHordeExpedition({w,p,c},seed,weapon,dungeon,maxTicks=12000,returnAt=0){
  const dt=.05,R=CaveRooms,cmd=(type,opts={})=>G.dispatch({type,...opts});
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
  // Same mixed-door controller, loadout and tick interval as the v1.89 cave bot.
  const used=[0,0,0],ledger=HordeCave.share(c,p);
  const startingAsh=p.gearAsh||0,started=w.t;
  let doorWait=0;
  let ticks=0;
  while(w.horde?.cave && ticks++<maxTicks){
    const s=HordeCave.section(c),f=c.floor-1;
    if(c.phase==='rest'){cmd('caveNext');continue;}
    // For fixed-duration economy samples, spend the remainder at the cleared exit.
    if(returnAt && c.phase==='clear' && s.kind==='boss' && p.y<s.top+1+p.c.spd*dt &&
       w.t-started+dt<returnAt-1e-8){
      drive(p,p.x,p.y);G.update(dt);doorWait+=dt;continue;
    }
    const pot=p.potsUsed;
    if(p.hp<p.maxhp-G.potHeal('red',p))cmd('drink',{kind:'red'});
    let target;
    if(c.phase==='choose'){
      const side=(seed+f)%2,x=c.map.lanes[side];
      target={x,y:Math.abs(p.x-x)>.7?s.top+2:s.top-1.7};
    }else if(c.phase==='clear'){
      const x=R.config[dungeon].center;
      target=s.door && p.y>s.top+2?{x:s.center,y:s.top+1.5}:{x,y:Math.abs(x-p.x)>1?s.top+1.5:s.top+(s.kind==='boss'?.5:-.5)};
    }else if(c.phase==='entry')target={x:s.center,y:s.bottom-1.5};
    else {
      const barrier=dungeon!=='cave' && s.id==='R08' && c.objects.find(o=>o.kind==='bar' && o.hp);
      target=barrier||c.objects.find(o=>o.hp>0)||(!c.lit && c.brazier)||
        w.monsters.filter(m=>!m.dead).sort((a,b)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(p.x-b.x,p.y-b.y))[0];
      cmd('attack');
      for(let slot=0;slot<3;slot++)cmd('fieldSkill',{slot});
    }
    if(target && s.id==='R02' && c.phase==='fight')target=waypoint(w.horde,p,target);
    drive(p,target?.x??p.x,target?.y??p.y);
    G.update(dt);used[f]+=p.potsUsed-pot;
  }
  const win=c.floor===3 && c.phase==='clear' && !w.horde?.cave;
  return {dungeon,seed,weapon,win,time:+(ticks*dt).toFixed(2),...(returnAt && {elapsed:w.t-started,doorWait}),used,kills:c.kills,
    loot:{gold:ledger.gold,scroll:ledger.weapon+ledger.armor,material:ledger[R.config[dungeon].material||'east']||0,
      ash:ledger.ash||0,settledAsh:(p.gearAsh||0)-startingAsh,grades:['rough','forged','radiant'].map(g=>ledger.gear.filter(it=>it.grade===g).length)}};
}
