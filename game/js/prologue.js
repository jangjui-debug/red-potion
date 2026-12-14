// Private encounter state. Coordinates, prisoners and opponents belong to one actor.
window.PROLOGUE = (() => {
  const colors={enemy:'#cab981',tell:'#edbb56',guide:'#f3dfae'};
  // WebKit versions without Canvas filters still implement saturation compositing.
  const graySheets=new WeakMap();
  function enemySheet(source) {
    if (graySheets.has(source)) return graySheets.get(source);
    const sheet=document.createElement('canvas');
    sheet.width=source.naturalWidth || source.width;sheet.height=source.naturalHeight || source.height;
    const g=sheet.getContext('2d');
    g.drawImage(source,0,0);
    g.globalCompositeOperation='saturation';g.fillStyle='#808080';g.fillRect(0,0,sheet.width,sheet.height);
    g.globalCompositeOperation='destination-in';g.drawImage(source,0,0);
    graySheets.set(source,sheet);return sheet;
  }
  const roles=['약장수','대장장이','창고지기','경비대장'];
  const hub={x:132,y:132}, hallRadius=35;
  const wings=[
    ['창살 감방',0,-1,'maze/common/gate_bars_ne'],
    ['노역장',.96,-.28,'props/in_anvil_set'],
    ['창고',.60,.80,'props/in_barrels'],
    ['독방',-.60,.80,'maze/common/bolt_door_0'],
    ['간수 숙소',-.96,-.28,'props/in_inn_bed']
  ];
  function wingPoint(i,along,side=0) {
    const [,dx,dy]=wings[i];
    return {x:hub.x+dx*along-dy*side,y:hub.y+dy*along+dx*side};
  }
  function wingAt(p) {
    let best=0,score=-Infinity;
    wings.forEach(([,dx,dy],i)=>{
      const along=(p.x-hub.x)*dx+(p.y-hub.y)*dy;
      if (along>score) {score=along;best=i;}
    });
    return best;
  }
  function prisonFloor(x,y) {
    const rx=x-hub.x,ry=y-hub.y;
    if (rx*rx+ry*ry<=hallRadius*hallRadius) return true;
    return wings.some(([,dx,dy],i)=>{
      const along=rx*dx+ry*dy,side=ry*dx-rx*dy;
      if (along<0 || along>128) return false;
      const bay=along>114 || Math.floor((along+i*5)/13)%3===1;
      return Math.abs(side)<(bay?6+i*.4:3);
    });
  }
  function roll(p,world) {
    const stream={seed:p.prologue.seed ?? world.seed,rng:world.rng};
    const n=stream.rng();p.prologue.seed=stream.seed;return n;
  }
  function layout(p,world) {
    if (p.prologue.wings) return;
    const order=[-1,0,1,2,3];
    for (let i=4;i>0;i--) {
      const j=Math.floor(roll(p,world)*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
    }
    p.prologue.wings=order;
  }
  const guards={
    club:{name:'곤봉 간수',hp:30,damage:.18,windup:3.6,speed:1.45,range:1.5,art:'ghoul'},
    key:{name:'열쇠 간수',hp:29,damage:.13,windup:1.85,speed:1.85,range:1.5,art:'ramcrew'},
    bow:{name:'석궁 간수',hp:22,damage:.14,windup:1.25,speed:1.35,range:7.4,art:'skelarcher'}
  };
  const lengths=[265,265,18,40,36,36,36,36];
  const lanes=act=>act===3?3:1;
  const height=act=>act<=1?265:act>=4?36:lanes(act)*8;
  function floor(act,x,y,wingsByRole) {
    if (act===0) {
      const i=wingsByRole.indexOf(-1),[,dx,dy]=wings[i],rx=x-hub.x,ry=y-hub.y;
      const along=rx*dx+ry*dy;
      return along>=116 && along<128 && Math.abs(ry*dx-rx*dy)<4;
    }
    if (act===1) return prisonFloor(x,y);
    if (x<0 || x>=lengths[act] || y<0 || y>=height(act)) return false;
    if (lanes(act)===1) return true;
    const row=Math.floor(y/8),local=y-row*8;
    if (local>=1 && local<7) return x>=1 && x<39;
    const seam=local<1?row-1:row;
    return seam>=0 && seam<lanes(act)-1 && (seam%2===0?x>=34 && x<39:x>=1 && x<6);
  }
  function passage(act,a,b) {
    if (act===1) {
      const outsideA=distance(a,hub)>hallRadius,outsideB=distance(b,hub)>hallRadius;
      const i=wingAt(a),j=wingAt(b);
      if (outsideA || outsideB) {
        const k=outsideA?i:j,[,dx,dy]=wings[k];
        const along=(a.x-hub.x)*dx+(a.y-hub.y)*dy;
        const lateral=(a.y-hub.y)*dx-(a.x-hub.x)*dy;
        if (outsideA && (!outsideB || i!==j)) {
          if (Math.abs(lateral)>1) return wingPoint(i,along);
          return wingPoint(i,hallRadius-2);
        }
        if (!outsideA && (along<hallRadius-3 || Math.abs(lateral)>1))
          return wingPoint(j,hallRadius-2);
        if (distance(a,b)>8) {
          if (Math.abs(lateral)>1) return wingPoint(k,along);
          return wingPoint(k,(b.x-hub.x)*dx+(b.y-hub.y)*dy);
        }
      }
      return b;
    }
    if (lanes(act)===1) return b;
    const row=Math.floor(a.y/8),dest=Math.floor(b.y/8),cy=row*8+4;
    if (row===dest) {
      if (Math.abs(a.x-b.x)>.8 && Math.abs(a.y-cy)>.25) return {x:a.x,y:cy};
      if (Math.abs(a.x-b.x)>.8) return {x:b.x,y:cy};
      return b;
    }
    const step=Math.sign(dest-row),seam=Math.min(row,row+step),cx=seam%2===0?36.5:3.5;
    if (Math.abs(a.x-cx)>.35) {
      if (Math.abs(a.y-cy)>.25) return {x:a.x,y:cy};
      return {x:cx,y:cy};
    }
    return {x:cx,y:cy+8*step};
  }
  // Keep only the component containing the entrance. Four-way connectivity is
  // sufficient here since a legal diagonal also has both orthogonal neighbors.
  const maps=new Map(), routes=new WeakMap(), guides=new WeakMap();
  function walkMap(act,town,wingsByRole) {
    const start=act===0?wingsByRole.indexOf(-1):-1;
    const key=act>=4?town:act+'/'+start;
    if (maps.has(key)) return maps.get(key);
    const width=lengths[act],h=height(act),bits=new Uint8Array(width*h);
    const rows=act>=4 && PROLOGUE.navigation.homeTileRows(DATA.HOMELANDS[town]);
    const blocked=new Set(['water','rockEdge','forestEdge','tbld']);
    for (let y=0;y<h;y++) for (let x=0;x<width;x++) {
      if (rows?!blocked.has(rows[y][x]):floor(act,x+.5,y+.5,wingsByRole)) bits[y*width+x]=1;
    }
    const entry=act===0?wingPoint(start,125):act===1?hub:act>=4?{x:9,y:19}:{x:2,y:4};
    const grid={width,open:(x,y)=>x>=0 && x<width && y>=0 && y<h && bits[y*width+x]===2};
    const cells=[],approaches=new WeakMap();
    function nearest(at) {
      const x=Math.floor(at.x),y=Math.floor(at.y);
      if (grid.open(x,y)) return at;
      const cached=approaches.get(at);
      if (cached && cached.x===at.x && cached.y===at.y) return cached.cell;
      let best=cells[0],min=Infinity;
      for (const cell of cells) {
        const d=Math.hypot(cell.x-at.x,cell.y-at.y);
        if (d<min) {min=d;best=cell;}
      }
      approaches.set(at,{x:at.x,y:at.y,cell:best});
      return best;
    }
    let seed=Math.floor(entry.y)*width+Math.floor(entry.x),min=Infinity;
    if (!bits[seed]) for (let k=0;k<bits.length;k++) if (bits[k]) {
      const d=Math.hypot(k%width+.5-entry.x,Math.floor(k/width)+.5-entry.y);
      if (d<min) {min=d;seed=k;}
    }
    const queue=[seed];bits[seed]=2;
    for (let n=0;n<queue.length;n++) {
      const k=queue[n],x=k%width,y=Math.floor(k/width);
      cells.push({x:x+.5,y:y+.5});
      for (const j of [x>0?k-1:-1,x+1<width?k+1:-1,k-width,k+width]) {
        if (bits[j]===1) {bits[j]=2;queue.push(j);}
      }
    }
    grid.nearest=nearest;maps.set(key,grid);return grid;
  }
  const mapFor=p=>walkMap(p.prologue.act,p.originTown,p.prologue.wings);
  function snap(grid,at) {
    if (at) {const pos=grid.nearest(at);at.x=pos.x;at.y=pos.y;}
  }
  function restorePositions(p) {
    const q=p.prologue,grid=mapFor(p);
    for (const at of [p,q.cartPos,...q.followers,...q.objects.filter(o=>o.max || o.kind==='service')]) snap(grid,at);
    for (const o of q.objects) if (o.kind==='service') {
      const lot=lots.find(l=>l.id===o.tab);
      if (lot) [o.x,o.y]=lotAt(p,lot);
    }
    for (const at of q.trail) snap(grid,at);
    if (q.dest) snap(grid,q.dest);
  }
  const clear=(grid,a,b)=>PROLOGUE.navigation.clearTileLine(a.x,a.y,b.x,b.y,grid.open);
  function waypoint(p,a,goal,cache) {
    const grid=mapFor(p),b=grid.nearest(goal);
    // Long prison routes use the hall and the spoke entrances as intermediate
    // goals. The shared A* only handles obstructed segments within one wing.
    const act=p.prologue.act;
    let end=act===3 || act===1 && distance(a,b)>8 ? passage(act,a,b) : b;
    if (!grid.open(Math.floor(end.x),Math.floor(end.y))) end=b;
    if (clear(grid,a,end)) return end;
    const tx=Math.floor(end.x),ty=Math.floor(end.y);
    const route=cache.get(a);
    if (route && route.grid===grid && route.tx===tx && route.ty===ty) {
      let step=route.path[route.index];
      while (step && distance(a,step)<.00001) step=route.path[++route.index];
      if (step && clear(grid,a,step)) return step;
    }
    const sx=Math.floor(a.x),sy=Math.floor(a.y);
    const path=PROLOGUE.navigation.gridPath(grid.width,0,0,sx,sy,tx,ty,grid.open,Infinity,false)
      .map(([x,y])=>({x,y}));
    cache.set(a,{grid,tx,ty,path,index:0});
    return path[0] || a;
  }
  const guide=(p,goal)=>waypoint(p,p,goal,guides);
  function travel(p,a,goal,speed,dt,gap=0) {
    const step=waypoint(p,a,goal,routes);
    return follow(a,step,speed,dt,step===goal?gap:0);
  }
  function slide(grid,p,goal,speed,dt) {
    const step={x:p.x,y:p.y};
    follow(step,goal,speed,dt);
    for (const end of [step,{x:step.x,y:p.y},{x:p.x,y:step.y}]) {
      if (distance(p,end)>0 && clear(grid,p,end)) {Object.assign(p,end);return true;}
    }
    return false;
  }
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function targets(act,q) {
    const list=[];
    function put(id,name,x,y,kind,hp=0,role=null) {
      list.push({id,name,x,y,kind,hp,max:hp,role});
    }
    if (act===0) {
      const i=q.wings.indexOf(-1),bottle=wingPoint(i,122),door=wingPoint(i,117);
      put('bottle','빨간 물약',bottle.x,bottle.y,'bottle');
      put('door','감방 문',door.x,door.y,'door',28);
    }
    if (act===1) {
      function guard(id,wing,at,type,patrol) {
        const g=guards[type];
        list.push({id,wing,...at,kind:'enemy',type,name:g.name,hp:g.hp,max:g.hp,art:g.art,patrol});
      }
      for (const [wing,role] of q.wings.entries()) {
        if (q.returnAct!=null && (role<0 || q.rescued.includes(role))) continue;
        for (const [n,type] of ['club','bow','club','key','club'].entries()) {
          guard('guard'+wing+'-'+n,wing,wingPoint(wing,n<2?54:95,(n<2?n:n-3)*1.1),type);
        }
        if (role>=0) {
          const at=wingPoint(wing,122);
          put('cell'+role,roles[role]+'의 감방',at.x,at.y,'cell',48,role);
          list[list.length-1].wing=wing;
        }
        const at=wingPoint(wing,role<0?122:124,2);
        list.push({id:'chest'+wing,kind:'chest',name:wing===2?'물약 선반':'물약 상자',wing,...at,asset:wing===2?'props/in_potion_shelf':'maze/common/chest_potion_0'});
      }
      if (q.returnAct==null) for (let i=0;i<10;i++) {
        const start=wings[q.wings.indexOf(-1)];
        const angle=Math.atan2(start[2],start[1])+Math.floor(i/2)*Math.PI*2/5+(i%2)*.045;
        const at={x:hub.x+31*Math.cos(angle),y:hub.y+31*Math.sin(angle)};
        guard('patrol'+i,-1,at,i%2===0?'bow':'club',{...at,angle});
      }
      put('exit','홀의 큰 문',hub.x,hub.y+6,'exit');
    }
    if (act===2) {
      put('warden','간수장',11,4,'boss',1130);
      put('exit','바깥 계단',16,4,'exit');
    }
    if (act===3) {
      put('cart','버려진 물약 마차',7,4,'cart');
      for (const [i,y] of [1.7,6.3,5.6].entries()) put('hound'+i,'매복한 들개',22+i,y,'enemy',84);
      put('exit','고향 이정표',37,20,'exit');
    }
    if (act===4) put('well','마른 우물',9,19,'well');
    return list;
  }
  const lots=[
    {id:'shop',name:'물약 가게',at:[6,19],art:'town/potion_shop_lv1'},
    {id:'forge',name:'대장간',at:[8,16],art:'town/blacksmith_lv1'},
    {id:'vault',name:'개인 창고',at:[10.5,16.5],art:'town/personal_vault_se'}
  ];
  function lotAt(actor,lot) {
    const [x,y]=DATA.HOMELANDS[actor.originTown]?.lotAt?.[lot.id] || lot.at;
    const at=walkMap(4,actor.originTown).nearest({x,y});
    return [at.x,at.y];
  }
  const huntCount=9;
  const hostile=o=>['enemy','hunt','boss','raider'].includes(o.kind);
  const allies=[
    {hp:52,atk:3,gap:2.2,range:5,tip:'뒤에서 물약을 던져 아군을 회복해요'},
    {hp:170,atk:17,gap:1.1,range:1.5,tip:'앞줄에서 적을 끌어당겨요'},
    {hp:68,atk:6,gap:1.6,range:5,tip:'물약을 주워요 · 가방 한도 +12병'},
    {hp:110,atk:17,gap:1.35,range:1.6,tip:'앞줄에서 세 번째 공격마다 넓게 베어요'}
  ];
  function redRoom(p) {
    return Math.max(0,(p.prologue.rescued.includes(2)?36:24)-p.inv.red);
  }
  function strike(p,o,amount,from,now) {
    if (o.hp<=0) return;
    const hp=o.hp;o.hp=Math.max(0,hp-amount);o.hitAt=now;o.awake=true;
    (p.prologue.events ||= []).push({x:o.x,y:o.y,amount:Math.round(amount),kill:o.hp===0});
    recoil(p,o,from);if (!o.hp) o.fellAt=now;
    return hp-o.hp;
  }
  function recoil(p,o,from) {
    if (o.hp && o.kind!=='boss') {
      const d=distance(from,o) || 1,step=.16/d;
      const at={x:o.x+(o.x-from.x)*step,y:o.y+(o.y-from.y)*step};
      if (clear(mapFor(p),o,at)) Object.assign(o,at);
    }
  }
  function harm(p,unit,amount,now,foe) {
    if (unit===p) {PROLOGUE.combat.hurt(p,amount,foe);return;}
    unit.hp-=amount;unit.hurtAt=now;
    (p.prologue.events ||= []).push({x:unit.x,y:unit.y,amount:Math.ceil(amount)});
    if (unit.hp<=0) {unit.hp=0;unit.revive=now+8;unit.downAt=now;}

  }
  function companion(p,n,foes,dt,now) {
    const q=p.prologue,a=allies[n.role];
    n.hp ??= a.hp;n.moving=false;
    if (!n.hp) {if (n.revive>now) return;n.hp=a.hp;}
    const patients=[p,...q.followers].filter(u=>u.hp>0 && distance(n,u)<7 && u.hp<(u===p?p.maxhp:allies[u.role].hp));
    if (!n.role && patients.length && now>=(n.healAt||0)) {
      const u=patients[0],amt=Math.min(5,(u===p?p.maxhp:allies[u.role].hp)-u.hp);
      u.hp+=amt;n.healAt=now+6;n.healed=(n.healed||0)+amt;
      (q.events ||= []).push({x:u.x,y:u.y,amount:'+'+Math.ceil(amt),heal:true});n.toss={x:u.x,y:u.y,at:now};
    }
    const reach=q.act===7 && n.role%2===0?9:a.range;
    const holdingRear=(q.act===5 || q.act===6) && n.role===3;
    const candidates=foes.filter(o=>(!holdingRear || distance(p,o)<2.6) && o.hp>0 && (o.awake || o.kind==='raider' || q.focus===o.id) && distance(n,o)<(q.act===7?Math.max(4,reach):8));
    const o=candidates.sort((a,b)=>distance(n,a)-distance(n,b))[0];
    n.engaged=!!o && (q.act===7 || distance(n,p)<9);
    if (!n.engaged) return;
    if (q.act!==7 || n.role===3 && distance(o,q.gate)<3)
      n.moving=travel(p,n,o,4.4,dt,a.range*.82);
    if (distance(n,o)>reach || !clear(mapFor(p),n,o) || now<(n.next||0)) return;
    n.next=now+a.gap;n.swings=(n.swings||0)+1;n.hitAt=now;n.toss={x:o.x,y:o.y,at:now};
    const targets=n.role===3 && n.swings%3===0?candidates.filter(v=>distance(n,v)<2 && clear(mapFor(p),n,v)):[o];
    for (const v of targets) {
      const flank=n.role===3 && v.kind==='boss' && q.followers.some(front=>front.role===1 && front.hp>0 && distance(front,v)<2.5);
      const dealt=strike(p,v,a.atk+(flank?15:0),n,now);
      n.damage=(n.damage||0)+dealt;
    }
  }
  function hunt(p,index) {
    const q=p.prologue,h=DATA.HOMELANDS[p.originTown];
    const nest=h.nests[q.act===5?2:1];
    const kinds=Object.keys(nest.mix),d=h.monsters[kinds[index%kinds.length]];
    const hp=209+(q.act-5)*54;
    return {id:'hunt'+q.huntSerial++,kind:'hunt',ranged:index%3===1,name:d.name,art:DATA.MONSTERS[d.base]?.pixel?d.base:d.sprite==='slime'?'ghoul':'wilddog',
      loot:d.loot||'fang',xp:48,gold:d.gold,...mapFor(p).nearest({x:nest.at[0]+(index%3)-1,y:nest.at[1]+(index%2)}),hp,max:hp};
  }
  function huntingPack(p) {
    const q=p.prologue;
    for (let i=q.collected;i<Math.min(huntCount,q.collected+3);i++) q.objects.push(hunt(p,i));
  }
  function homeAct(p,act) {
    reset(p,act);
    const q=p.prologue;
    p.x=9;p.y=19;q.followers=q.rescued.filter(role=>role===3 || act===7).map(role=>({role,x:14+role*.35,y:18}));q.collected=0;q.materials={};q.hauling=false;q.huntSerial=0;
    if (act===5 || act===6) {
      q.objects=[{id:'quest',kind:'quest',name:act===5?'약장수의 의뢰':'작업장 재건',x:7,y:20.5}];
      if (act===6) addServices(p);
    } else {
      for (const n of q.followers) if (n.role<3) [n.x,n.y]=lotAt(p,lots[n.role]);
      q.gate={hp:DATA.WALL.gateHp[0],max:DATA.WALL.gateHp[0],x:14,y:18};
      q.raidTime=0;q.wave=0;q.objects=[{kind:'repair',id:'repair',name:'고향 문 · 수리',x:14,y:18}];

      nextRaider(p);
    }
    restorePositions(p);
  }
  function readyHome(p) {
    const q=p.prologue;
    q.ready=true;q.focus=null;
    q.objects=[{id:'departure',kind:'departure',name:'고향 문 · 방어 시작',x:14,y:18}];
    addServices(p);
  }
  function addServices(p) {
    for (const [role,lot] of lots.entries()) {
      if (p.homeRuin.buildings[lot.id]) p.prologue.objects.push({
        id:'service-'+lot.id,kind:'service',tab:lot.id,role,name:lot.name,x:lotAt(p,lot)[0],y:lotAt(p,lot)[1]
      });
    }
  }
  const raidCount=4;
  function nextRaider(p) {
    const q=p.prologue,w=++q.wave;
    q.waveGate=q.gate.hp;
    for (let i=0;i<(w===4?4:3);i++) {
      const boss=w===4 && i===3,hp=boss?925:524;
      const flank=w===2;
      const [x,y]=flank?lotAt(p,lots[1]):[24,17];
      q.objects.push({kind:'raider',id:'wave'+w+'-'+i,name:boss?'잔당 우두머리':'간수장의 잔당',
        flank,art:boss?'ramcrew':i===1?'skelarcher':'ghoul',...mapFor(p).nearest({x:x+(flank?-1:0)+i*.8,y:y+i%3}),hp,max:hp});
    }
  }
  function retryWave(p) {
    const q=p.prologue,w=q.wave,hp=q.waveGate;
    homeAct(p,7);q.wave=w-1;q.gate.hp=hp;
    q.objects=q.objects.filter(o=>o.kind!=='raider');nextRaider(p);
  }
  function fullHome(p) {
    const h=p.homeRuin ||= {};
    Object.assign(h,{id:p.originTown,stage:3,well:true,road:true,buildings:{shop:true,forge:true,vault:true}});
    h.stock ??= 4;h.fraction ??= 0;
    p.prologue={version:2,act:8,done:true,rescued:[0,1,2,3]};
  }
  function reset(p,act,fromCell=false) {
    const q=p.prologue, cartStock=q.cart?.red ?? 0;
    if (q.act!==act || !q.checkpoint) q.checkpoint={red:p.inv.red,loot:[]};
    Object.assign(q,{act,zone:0,objects:targets(act,q),followers:[],trail:[],trailSeq:-1,focus:null,dest:null,
      ready:false,cast:false,events:[],swing:0,drink:0,message:'',messageUntil:0,cart:act===4?{red:cartStock}:null,cartPos:null,bottle:false,drank:false});
    for (const o of q.objects) {
      if (o.kind==='cell' && q.rescued.includes(o.role) || o.kind==='chest' && q.checkpoint.loot.includes(o.id)) o.done=true;
    }
    p.x=act===4?31:2;p.y=act===4?18:4;p.moving=false;
    if (act===0) Object.assign(p,wingPoint(q.wings.indexOf(-1),125));
    if (act===1) Object.assign(p,fromCell?wingPoint(q.wings.indexOf(-1),117):hub);
    for (const role of q.rescued) q.followers.push({role,x:p.x,y:p.y});
    restorePositions(p);
  }
  function begin(p,world) {
    p.homeRuin={id:p.originTown,stage:0,road:false,buildings:{},well:false,stock:0,fraction:0};
    p.prologue={version:4,done:false,rescued:[]};p.inv.red=0;p.hp=p.maxhp-DATA.POTIONS.red.hp;
    layout(p,world);reset(p,0);
  }
  function homeNpc(p,role) {
    const h=DATA.HOMELANDS[p.originTown];
    const n=(h?.npcs?h:DATA.HOMELANDS[DATA.RACES[p.originRace || p.race]?.homeTown] || DATA.HOMELANDS.spring_hollow).npcs;
    return [n.supply,n.elder||n.smith,n.coach,n.guard||n.elder||n.smith][role];
  }
  const sceneTime=(q,world)=>q.clock ?? world.t;
  function hint(p,world) {
    const q=p.prologue,now=sceneTime(q,world);
    if (q.act===8) return world.region===1?'출발 · 성의 모험가 길드에서 등록':'출발 · 마부에게 말을 거세요';
    if (q.rescueUntil>now) return q.rescueTip;
    if (q.messageUntil>now) return q.message;
    if (q.returnAct!=null) return '재구출 · 감방을 열고 출구로';
    if (q.ready) return '재건 완료 · 시설을 둘러보고 문에서 방어 시작';

    if (q.act===7) return '습격 '+q.wave+'/'+raidCount+' · 문 '+Math.ceil(100*q.gate.hp/q.gate.max)+'% · 문을 눌러 수리';
    if (q.act===5 || q.act===6) {
      if (!q.objects[0].done) return q.act===5?'재건 · 우물가 약장수의 의뢰':'재건 · 우물가 작업장 조사';
      if (q.hauling) return '재건 · 모은 자재를 우물가 일꾼에게 운반';
      return q.collected<huntCount?'앞마당 사냥 · 재건 재료 '+q.collected+'/'+huntCount:'재료 완성 · 우물가에서 건설';
    }
    if (q.act===2 && q.objects[0].tell) return '내려치기 · 금빛 고리 밖으로!';
    if (q.act===0) return !q.bottle?wings[q.wings.indexOf(-1)][0]+' · 바닥의 빨간 병 줍기':!q.drank?'물약 1 · 감방에서 입은 상처 회복':'감방 문을 눌러 부수기';
    if (q.act===1) return q.rescued.includes(0)?'홀의 큰 문 열림 · 다른 감방은 선택':'약장수 · '+wings[q.wings.indexOf(0)][0]+'의 금빛 표식';
    if (q.act===2) return '간수장 · 공격하고 금빛 고리를 피하세요';
    if (q.act===3) return q.cart?'귀환 · 마차와 고향 이정표까지 ↘':'귀환 · 버려진 물약 마차를 조사하세요 ↘';
    return DATA.HOMELANDS[p.originTown].name+' · 마른 우물을 조사하세요 ↘';
  }
  function say(q,world,text) {q.message=text;q.messageUntil=sceneTime(q,world)+2.4;}
  function action(p,world,a) {
    const q=p.prologue,now=sceneTime(q,world);
    if (a.type==='move') {
      if (!Number.isFinite(a.x)||!Number.isFinite(a.y)) return false;
      q.dest={...mapFor(p).nearest({x:a.x,y:a.y})};q.focus=null;return true;
    }
    if (a.type==='skill' && (!q.act || a.slot===2 || !DATA.skillOpen(p.cls,'button1',p.lv))) return false;
    if (a.type==='drink') {
      if (a.kind && a.kind!=='red') return false;
      const stock=p.inv.red?p.inv:q.cart;
      if (a.phase==='release'||!stock?.red||q.drink>now) return false;
      if (!PROLOGUE.combat.drink(p,world)) return false;
      q.drank=true;
      if (q.act===1) q.checkpoint.drinks=(q.checkpoint.drinks||0)+1;
      q.drink=now+DATA.POTIONS.red.minGap;return true;
    }
    if (!['attack','skill','interact'].includes(a.type)) return false;
    const valid=q.objects.filter(o=>!o.done && (a.type==='interact'?!o.max:o.max>0) &&
      (q.act!==0 || o.kind!=='door' || q.drank));
    const id=a.id ?? a.mobId;
    const focused=a.type==='skill' && valid.find(o=>o.id===q.focus && hostile(o));
    const nearby=valid.filter(o=>distance(p,o)<(hostile(o)?8:5)).sort((l,r)=>distance(p,l)-distance(p,r));
    const o=id?valid.find(o=>o.id===id):focused || nearby.find(hostile) ||
      (a.type!=='skill' && nearby[0]);
    if (!o) {
      if (a.type!=='skill' || !['mage','wizard','peddler'].includes(p.cls)) return false;
      q.cast=true;return true;
    }
    q.focus=o.id;q.dest=null;
    q.cast=a.type==='skill';
    return true;
  }
  function follow(a,b,speed,dt,gap=0) {
    const d=distance(a,b),step=Math.min(speed*dt,Math.max(0,d-gap));
    if (!step) return false;
    a.x+=(b.x-a.x)*step/d;a.y+=(b.y-a.y)*step/d;return true;
  }
  function tick(p,world,dt,keys,finish,followFootstep,rewardXp,repair) {
    const q=p.prologue,now=sceneTime(q,world);
    if (p.hp<=0 || p.dead) {
      if (q.act===1) {p.inv.red+=q.checkpoint.drinks||0;q.checkpoint.drinks=0;}
      p.inv.red=Math.max(p.inv.red,q.checkpoint.red);
      p.dead=false;p.hp=p.maxhp-(q.act===0?DATA.POTIONS.red.hp:0);
      if (q.act===7) retryWave(p);
      else if (q.act>=5) {p.x=9;p.y=19;snap(mapFor(p),p);q.focus=null;}
      else reset(p,q.act);
      return;
    }
    for (const o of q.objects) if (o.pickup) {
      const porter=q.followers.find(n=>n.role===2 && n.hp!==0);
      if ((distance(p,o)<2.5 && clear(mapFor(p),p,o) || porter && distance(porter,o)<8 && clear(mapFor(p),porter,o)) && redRoom(p)>0) {
        o.pickup=false;p.inv.red++;say(q,world,'빨간 물약 +1');
      }
    }
    const target=q.objects.find(o=>o.id===q.focus && !o.done);
    const dx=Number(!!keys.d)-Number(!!keys.a),dy=Number(!!keys.s)-Number(!!keys.w);
    if (dx||dy) {q.focus=null;q.dest=null;}
    const goal=dx||dy?{x:p.x+dx+dy,y:p.y+dy-dx}:target||q.dest;
    const old=p.x-p.y;
    const speed=q.hauling?1.05:q.cart?1.46:q.act===1?(q.rescued.length>1?3.48:3.36):2.35;
    if (dx||dy) {routes.delete(p);p.moving=slide(mapFor(p),p,goal,speed,dt);}
    else p.moving=!!goal && travel(p,p,goal,speed,dt,target ? hostile(target)?PROLOGUE.combat.range(p)*.88:.95 : 0);
    if (p.moving) {p.face=p.x-p.y>=old?1:-1;p.walkT+=dt;}

    if (!q.trail.length || distance(p,q.trail[q.trail.length-1])>=.38) {
      q.trail.push({x:p.x,y:p.y,seq:++q.trailSeq});
      if (q.trail.length>64) q.trail.shift();
    }
    const foes=q.objects.filter(o=>hostile(o) && !o.done);
    for (const n of q.followers) companion(p,n,foes,dt,now);
    const line=q.act===7?[]:q.followers.slice().sort((a,b)=>b.role%2-a.role%2);
    if (q.cart || q.hauling) {q.cartPos ||= {x:p.x,y:p.y};line.push(q.cartPos);}
    line.forEach((member,i)=>{
      const mark=followFootstep(q,member,i);
      if (member.hp!==0 && !member.engaged) member.moving=travel(p,member,mark,4.6,dt);
    });
    if (q.act===7) {
      const gate=mapFor(p).nearest(q.gate);
      for (const foe of foes) if (foe.hp>0) {
        const smith=foe.flank && q.followers.find(n=>n.role===1 && n.hp>0 && distance(n,foe)<3);
        if (smith) {
          travel(p,foe,smith,1.25,dt,1);
          if (distance(foe,smith)<1.5 && now>=(foe.next||0)) {harm(p,smith,30,now,foe);foe.next=now+3;}
        } else travel(p,foe,gate,1.25,dt,.85);
        if (foe.art==='ramcrew' && distance(p,foe)<7 && clear(mapFor(p),foe,p) && now>=(foe.throwAt||0)) {
          harm(p,p,3,now,foe);foe.throwAt=now+6.9;foe.aimAt=now;
        }
        if (foe.art==='skelarcher' && distance(foe,gate)<7 && now>=(foe.volley||0)) {
          q.gate.hp-=q.gate.max*.014;foe.volley=now+7;foe.struckAt=now;
          if (distance(foe,p)<8 && clear(mapFor(p),foe,p)) harm(p,p,q.wave===4?4:2,now,foe);
        }
        if (distance(foe,gate)<1.25) {
          q.gate.hp-=q.gate.max*.00155*dt;
          if (now>=(foe.next||0)) {
            const unit=q.followers.find(n=>n.role===1 && n.hp>0 && distance(foe,n)<2) ||
              q.followers.find(n=>n.hp>0 && distance(foe,n)<2);
            if (unit) harm(p,unit,foe.art==='ramcrew'?44:30,now,foe);
            foe.next=now+3;
          }
        }
      }
      if (q.gate.hp<=0) {retryWave(p);say(q,world,'문이 무너졌다 · 이번 물결 다시 방어');return;}
    }
    for (const foe of foes) if (foe.hp<=0) {
      defeat(p,world,foe,rewardXp);
      if (foe.kind==='raider' && !q.objects.some(o=>o.kind==='raider' && !o.done)) {
        if (q.wave===raidCount) {finish(p,world);return;}
        nextRaider(p);
      }
    }
    for (const o of q.objects) {
      if (o.done||!['enemy','boss','hunt'].includes(o.kind)) continue;
      if (o.type && guards[o.type]) {
        const tank=q.followers.find(n=>n.role===1 && n.hp>0 && distance(n,o)<3);
        const victim=tank || p,g=guards[o.type],d=distance(o,victim);
        if (d<Math.max(6,g.range+1)) o.awake=true;
        if (!o.awake && o.patrol) {
          const t=now*.28+o.patrol.angle;
          const at={x:o.patrol.x+2*Math.cos(t),y:o.patrol.y+2*Math.sin(t)};
          if (clear(mapFor(p),o,at)) Object.assign(o,at);
          else travel(p,o,at,g.speed,dt);
        }
        if (o.awake) {
          travel(p,o,victim,g.speed,dt,g.range-.25);
          if (distance(o,victim)<=g.range && clear(mapFor(p),o,victim)) {
            const windup=o.type==='bow' ? .28 : g.windup;
            o.next ??= now+windup;
            if (now>=o.next) {harm(p,victim,p.maxhp*g.damage,now,o);o.struckAt=now;o.next=now+4;}
          } else o.next=null;
        }
        continue;
      }
      if (q.act===3 && q.cart && p.x>=15 && !o.awake) {o.awake=true;say(q,world,'매복 · 길 양쪽에서 들개가 달려옵니다');}
      if (distance(p,o)<5 && Math.abs(p.y-o.y)<4) o.awake=true;
      if (!o.awake) continue;
      const victim=q.followers.find(n=>n.role===1 && n.hp>0 && distance(n,o)<2.5) || p;
      if (!o.tell) travel(p,o,victim,1.45,dt,o.ranged?5.6:1);
      if (o.tell) {
        if (now>=o.tell.at) {
          for (const unit of [p,...q.followers]) if (unit.hp>0 && distance(unit,o.tell)<1.85) harm(p,unit,9,now,o);
          o.tell=null;o.big=now+7;
        }
      } else if (distance(victim,o)<(o.kind==='hunt' && o.ranged?6.8:1.6) && clear(mapFor(p),victim,o)) {
        if (now>=(o.next||0)) {
          harm(p,victim,o.kind==='boss'?5:o.ranged?3:2,now,o);
          o.next=now+(o.kind==='boss'?3:9);
        }
        if (o.kind==='boss' && now>=(o.big||0)) o.tell={x:victim.x,y:victim.y,at:now+1.5};
      }
    }
    if(q.act===3 && q.roadEscape && q.cart && !q.objects.some(o=>o.kind==='enemy' && !o.done)) {
      const exit=q.objects.find(o=>o.kind==='exit');
      if(exit && distance(p,exit)<=1.4) {finish(p,world);return;}
    }
    if (p.hp<=0 || !target || q.focus!==target.id) return;
    const grid=mapFor(p),approach=grid.nearest(target);
    if (distance(p,approach)>1.4 || !clear(grid,p,approach)) return;
    if (target.kind==='door' && !q.drank) {q.focus=null;return;}
    if (hostile(target) || target.done) return;
    if (target.hp>0) {
      if (q.swing>now) return;
      const variance=roll(p,world);
      if (target.kind==='cell' && q.keys?.includes(target.wing)) target.hp=1;
      target.hp=Math.max(0,target.hp-(10+Math.round(p.atk*.2)+Math.floor(variance*3)));
      p.attackT=p.attackDur=.36;q.swing=now+1.02;target.hitAt=now;
      if (target.hp) return;
    }
    const kind=target.kind;
    if (kind==='departure') {q.ready=false;homeAct(p,7);return;}
    if (kind==='service') {q.focus=null;return target.tab;}
    if (kind==='repair') {
      repair(p,q.gate,q.gate.max);q.focus=null;return;
    }
    if (kind==='supplies') {
      target.done=true;q.focus=null;q.hauling=true;
      const more=q.collected<huntCount;
      q.objects.push({id:more?'delivery'+q.collected:'build',kind:more?'delivery':'build',name:more?'자재 내려놓기':'마지막 자재로 건설',asset:'town/decor_supplies',x:7,y:19});
      return;
    }
    if (kind==='quest' || kind==='delivery') {
      q.cartPos=null;
      target.done=true;q.hauling=false;q.focus=null;huntingPack(p);return;
    }
    if (kind==='build') {
      q.hauling=false;q.cartPos=null;
      for (const [item,count] of Object.entries(q.materials)) {
        const pocket=Object.hasOwn(p.inv,item)?p.inv:p.res;
        const missing=Math.max(0,count-(pocket[item]||0));
        if (missing) {
          target.done=true;q.collected-=missing;q.materials[item]-=missing;
          huntingPack(p);q.focus=null;return;
        }
      }
      for (const [item,count] of Object.entries(q.materials)) {
        const pocket=Object.hasOwn(p.inv,item)?p.inv:p.res;
        pocket[item]-=count;
      }
      finish(p,world);return;
    }
    if (kind==='chest' && q.objects.some(o=>o.wing===target.wing && o.kind==='cell' && !o.done)) {
      say(q,world,'감방 문을 먼저 여세요');q.focus=null;return;
    }
    if (kind==='exit') {
      if (q.act!==1 && q.objects.some(o=>!o.done && ['enemy','boss'].includes(o.kind))) {
        say(q,world,'길을 지키는 적을 먼저 쓰러뜨리세요');q.focus=null;return;
      }
      if (q.act===1 && !q.rescued.includes(0) || q.act===3 && !q.cart) {
        say(q,world,q.act===1?'약장수를 데리고 가세요':'물약 마차를 데리고 가세요');q.focus=null;return;
      }
      if (q.returnAct!=null || q.act===3 && q.roadEscape) {finish(p,world);return;}
      reset(p,q.act+1);return;
    }
    target.done=true;q.focus=null;
    if (kind==='bottle') {p.inv.red++;q.bottle=true;}
    if (kind==='door') reset(p,1,true);
    if (kind==='chest' && !q.checkpoint.loot.includes(target.id)) {
      const bottles=Math.min(5,redRoom(p));
      q.checkpoint.loot.push(target.id);p.inv.red+=bottles;say(q,world,target.name+' · 빨간 물약 '+bottles+'병');
    }
    if (kind==='cell') {
      q.rescued.push(target.role);q.followers.push({role:target.role,x:target.x,y:target.y});
      q.rescueTip=roles[target.role]+' · '+allies[target.role].tip;q.rescueUntil=now+3;
    }
    if (kind==='cart') {if(q.roadEscape) p.inv.red=Math.max(DATA.PRISON_ESCAPE.cartMinimum,p.inv.red);q.cart={red:4};q.cartPos={x:target.x,y:target.y};}
    if (kind==='well') finish(p,world);
  }
  function defeat(p,world,target,rewardXp) {
    const q=p.prologue;
    target.done=true;
    if (q.focus===target.id) {
      const next=p.chain!==false && q.objects.filter(o=>!o.done && o.hp>0 && hostile(o) &&
        distance(p,o)<=DATA.CHAIN.range && clear(mapFor(p),p,o)).sort((a,b)=>distance(p,a)-distance(p,b))[0];
      q.focus=next?.id || null;
    }
    if (target.kind==='hunt') {
      const pocket=Object.hasOwn(p.inv,target.loot)?p.inv:p.res;
      pocket[target.loot]=(pocket[target.loot]||0)+1;
      q.materials[target.loot]=(q.materials[target.loot]||0)+1;
      q.collected++;rewardXp(target.xp);p.gold+=target.gold;
      if (!q.objects.some(o=>o.kind==='hunt' && !o.done)) {
        const nest=DATA.HOMELANDS[p.originTown].nests[q.act===5?2:1];
        q.objects.push({id:'supplies'+q.collected,kind:'supplies',name:'재건 자재 싣기',asset:'town/decor_supplies',
          ...mapFor(p).nearest({x:nest.at[0],y:nest.at[1]})});
        say(q,world,'사냥터 확보 · 자재를 싣고 우물가로');

      }
    }
    if (target.type==='key') {
      q.keys ||= [];
      if (!q.keys.includes(target.wing)) q.keys.push(target.wing);
    }
    const id=q.zone+'/'+target.id;
    if (q.checkpoint.loot.includes(id)) return;
    q.checkpoint.loot.push(id);
    if (p.cls==='archer') p.arrows=Math.min(p.c.kit.arrows,p.arrows+18);
    if (target.kind==='raider') return;
    if (target.kind!=='hunt') p.gold+=2;
    if (!target.type || roll(p,world)<.55) {
      target.dropped=true;target.pickup=true;
    }
  }
  return {readyHome,redRoom,recoil,mapFor,hostile,strike,allies,walkMap,restorePositions,guide,layout,hub,wings,wingPoint,guards,sceneTime,colors,enemySheet,lots,lotAt,addServices,homeAct,fullHome,roles,lengths,height,floor,passage,begin,reset,tick,action,hint,homeNpc};
})();
