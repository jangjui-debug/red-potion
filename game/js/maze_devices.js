// v0.63. Coordinates in the design are tile indices. Actor positions use tile centers.
window.MAZE_DEVICES = (() => {
  const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  const decor={
    cave:['loot_pile','prop_beam','bomb_barrel'], lookout:['rock_stock','rope_coil','rag_flag'],
    den:['nest','claw_rock','gnawed_bones'], watch:['fallen_pillar','vine_rubble','old_shield'],
    mine:['ore_pile','support_arch','lantern_post'], fort:['weapon_rack','trophy_pole'],
    crypt:['candle_stand','broken_statue'], spire:['knight_banner','armor_stand']
  };
  const cell=(L,at)=>Math.floor(at[1])*L.width+Math.floor(at[0]);
  const center=(L,k)=>[k%L.width+.5,Math.floor(k/L.width)+.5];
  const atCenter=at=>at.map(v=>Math.floor(v)+.5);
  function flood(L,from,blocked=new Set(),wide=false) {
    const w=L.width, parent=new Int16Array(w*L.height).fill(-1);
    const free=k=>L.tiles[Math.floor(k/w)]?.[k%w]==='tfloor' && !blocked.has(k);
    const fits=k=>free(k) && (!wide || [-w-1,-w,-w+1,-1,1,w-1,w,w+1].every(d=>free(k+d)));
    const start=cell(L,from), queue=[];
    if (fits(start)) {parent[start]=start; queue.push(start);}
    for (let i=0;i<queue.length;i++) for (const d of [1,-1,w,-w]) {
      const next=queue[i]+d;
      if (parent[next]===-1 && fits(next)) {parent[next]=queue[i]; queue.push(next);}
    }
    return parent;
  }
  function opened(o,state) {
    if (o.requires) return o.requires.every(id=>state.devices?.[id]===true);
    return state.devices?.[o.id]===true;
  }
  function blockers(L,state) {
    const cells=new Set();
    for (const o of L.devices || []) if (o.cells && !opened(o,state))
      for (const k of o.cells) cells.add(k);
    return cells;
  }
  function build(L,key,rand) {
    if (!L.maze) return true;
    const w=L.width, pick=n=>Math.floor(rand()*n);
    function shuffled(list) {
      const copy=list.slice();
      for (let i=copy.length-1;i>0;i--) {const j=pick(i+1); [copy[i],copy[j]]=[copy[j],copy[i]];}
      return copy;
    }
    L.devices=[]; L.decor=[]; L.decals=[]; L.windows=[];
    const open=(x,y)=>L.tiles[y]?.[x]==='tfloor';
    const used=new Set([...L.chests,...L.torches].map(o=>cell(L,o.at)));
    for (const at of [L.entry,L.stairs,...L.rooms.flatMap(r=>r.spawns.map(s=>s.at))]) used.add(cell(L,at));
    function add(type,at,fields={}) {
      const o={id:type+L.devices.length,type,at:atCenter(at),...fields};
      L.devices.push(o); used.add(cell(L,at));
      for (const k of o.cells || []) used.add(k);
      return o;
    }
    function corner(z) {
      const pts=[];
      for (let y=z.y;y<z.y+z.h;y++) for (let x=z.x;x<z.x+z.w;x++)
        if (open(x,y) && !used.has(y*w+x) && Math.abs(x-z.center[0])>=2 && Math.abs(y-z.center[1])>=2 &&
            dirs.some(([dx,dy])=>!open(x+dx,y+dy)))
          pts.push([x,y]);
      return shuffled(pts)[0];
    }
    const rooms=L.zones.filter(z=>z.w), halls=rooms.filter(z=>z.type==='hall');
    const sides=rooms.filter(z=>!L.path.includes(z.id));
    const edges=shuffled(L.gates).map(g=>{
      const a=L.zones[g.a].center,b=L.zones[g.b].center,axis=a[0]===b[0]?1:0;
      return {...g,axis,dir:axis?'nw':'ne',step:axis?w:1,across:axis?1:w};
    });
    const lastHall=Math.max(...halls.map(z=>L.path.indexOf(z.id)));
    if (key==='fort' || key==='spire' || key==='crypt' && L.rules.elite) {
      const seal=key==='crypt',dest=seal?shuffled(L.chests)[0]:null;
      const need=key==='fort'?1:2;
      let gate;
      for (const e of edges) {
        if (seal ? e.a!==dest.id && e.b!==dest.id :
            Math.min(L.path.indexOf(e.a),L.path.indexOf(e.b))<(key==='fort'?lastHall:1) ||
            Math.abs(L.path.indexOf(e.a)-L.path.indexOf(e.b))!==1) continue;
        const k=cell(L,e.at),cells=[k-e.across,k,k+e.across],blocked=new Set(cells);
        if (cells.some(t=>L.rooms.some(r=>r.waves && DUNGEON.contains(r,...center(L,t))) ||
            [...L.patrols,...L.ambushes].some(g=>g.spawns.some(s=>cell(L,s.at)===t)))) continue;
        const tree=flood(L,L.entry,blocked);
        if (tree[cell(L,dest?.at || L.stairs)]!==-1) continue;
        const choices=shuffled(sides).filter(z=>tree[cell(L,z.center)]!==-1 && corner(z));
        if (choices.length<need) continue;
        const controls=choices.slice(0,need).map(z=>add(seal?'rune':key==='fort'?'lever':'pillar',corner(z),
          {hits:seal?0:1,zone:z.id,...(key==='spire'?{maxHp:Math.round(48*L.rules.hp)}:{})}));
        gate=add(seal?'seal':key==='fort'?'bars':'ward',e.at,{cells,dir:e.dir,requires:controls.map(o=>o.id)});
        if (dest) {dest.prize='scroll';dest.lock=gate.id;}
        if (key==='fort') {
          const lever=controls[0], path=flood(L,lever.at,blocked),target=cell(L,lever.at);
          let k=cells[1]+(tree[cells[1]-e.step]>=0?-e.step:e.step);
          if (path[k]<0) return false;
          const route=[cells[1],k];
          while (k!==target) {k=path[k];route.push(k);}
          for (let i=1;i<route.length;i++) {
            const from=route[i-1],to=route[i],a=center(L,from),b=center(L,to);
            L.decals.push({at:[(a[0]+b[0])/2,(a[1]+b[1])/2],from,to,art:'chain_'+(Math.abs(to-from)===1?'nw':'ne')});
          }
        }
        break;
      }
      if (!gate) return false;
    }
    // Excavate towards an unused seam from each side, leaving a single three-tile panel.
    const seams=[];
    for (const a of L.zones) for (const [dx,dy] of [[1,0],[0,1]]) {
      if (dx && a.id%L.n===L.n-1) continue;
      const b=L.zones[a.id+dx+dy*L.n];
      if (!b || L.links[a.id].includes(b.id) || a.type==='hall' || b.type==='hall') continue;
      const mid=a.center.map((v,i)=>v+(i===0?dx:dy)*Math.ceil(L.span/2));
      const k=cell(L,mid),cross=dx?w:1,cells=[k-cross,k,k+cross];
      if (cells.some(t=>open(...center(L,t).map(Math.floor)))) continue;
      seams.push({a,b,dx,dy,mid,cells,dir:dx?'ne':'nw'});
    }
    function tunnel(s,type) {
      const {a,b,dx,dy,mid,cells,dir}=s;
      for (let i=0;i<=L.span;i++) for (let j=-1;j<=1;j++)
        L.tiles[a.center[1]+dy*i+dx*j][a.center[0]+dx*i+dy*j]='tfloor';
      return add(type,mid,{cells,dir,ends:[a.id,b.id],hits:type==='crack'?3:0});
    }
    const cracked=new Set();
    if (key==='cave') {
      const count=2+pick(2);
      for (const s of shuffled(seams).slice(0,count)) {
        cracked.add(s);
        const o=tunnel(s,'crack');
        if (cracked.size===1) {
          // A lateral niche can only be entered through the middle of the cracked panel.
          const cross=s.dx?w:1,k=cell(L,s.mid)+2*cross;
          if ([k,k+cross,k+s.dx+s.dy*w,k-s.dx-s.dy*w].some(t=>open(...center(L,t).map(Math.floor)))) return false;
          const [x,y]=center(L,k).map(Math.floor); L.tiles[y][x]='tfloor';
          L.chests.push({id:'alcove',at:center(L,k),prize:'gold',lock:o.id}); used.add(k);
        }
      }
      if (cracked.size<2) return false;
    }
    // A shortcut may only connect the entrance and exit neighborhoods. Keep other locks intact.
    const graphDistance=(from)=>{
      const d=L.zones.map(()=>Infinity),q=[from]; d[from]=0;
      for(let i=0;i<q.length;i++) for(const b of L.links[q[i]]) if(d[b]===Infinity) {d[b]=d[q[i]]+1;q.push(b);}
      return d;
    };
    const early=graphDistance(L.start),late=graphDistance(L.end);
    const locked=flood(L,L.entry,blockers(L,{}));
    for (const s of shuffled(seams)) {
      if (cracked.has(s)) continue;
      const far=early[s.a.id]<early[s.b.id]?s.b:s.a,near=far===s.a?s.b:s.a;
      if (early[near.id]>2 || late[far.id]>2 || early[far.id]-early[near.id]<4 ||
          far.type==='treasure' || near.type==='treasure') continue;
      if (L.devices.some(o=>o.requires) && (locked[cell(L,far.center)]<0)!==(locked[cell(L,near.center)]<0)) continue;
      const o=tunnel(s,'bolt'),sign=far===s.b?1:-1;
      o.latch=atCenter([s.mid[0]+sign*s.dx,s.mid[1]+sign*s.dy]); break;
    }
    if (key==='lookout') {
      const patrolCells=new Set([...L.patrols,...L.ambushes].flatMap(g=>g.spawns.map(slot=>cell(L,slot.at))));
      for (const r of L.rooms.filter(r=>r.waves || r.type==='small')) {
        for (const [dx,dy] of shuffled(dirs)) {
          const x=r.center[0]+2*dx,y=r.center[1]+2*dy;
          const cells=[-1,0,1].map(j=>(y+j*dx)*w+x+j*dy);
          const behind=atCenter([x+dx,y+dy]);
          if (!open(...behind.map(Math.floor)) || !DUNGEON.contains(r,...behind) ||
              r.threshold?.includes(cell(L,behind)) || cells.some(k=>patrolCells.has(k) ||
                r.threshold?.includes(k) || !open(...center(L,k).map(Math.floor)))) continue;
          const blocked=blockers(L,{});
          for (const k of cells) blocked.add(k);
          const wide=flood(L,L.entry,blocked,true);
          for (const k of r.threshold || []) blocked.add(k);
          if (!L.zones.every(z=>wide[cell(L,z.center)]>=0) || flood(L,r.center,blocked)[cell(L,behind)]<0) continue;
          r.spawns[0].kind='rockGob'; r.spawns[0].at=behind;
          for (const slot of r.spawns.slice(1)) if (blocked.has(cell(L,slot.at))) slot.at=atCenter(r.center);
          const fence=add('fence',[x,y],{cells,dir:dx?'ne':'nw',hits:5,behind,room:r.id});
          r.spawns[0].fence=fence.id;
          break;
        }
      }
      if (!L.devices.some(o=>o.type==='fence')) return false;
    }
    if (key==='mine') {
      const count=1+pick(3);
      for (const e of edges.filter(e=>![e.a,e.b].some(i=>L.zones[i].type==='hall')).slice(0,count)) {
        const start=L.zones[e.a].center,end=L.zones[e.b].center;
        for (let k=cell(L,start)+e.step;k<cell(L,end);k+=e.step)
          L.decals.push({at:center(L,k),art:'rail_'+(e.axis?'ne':'nw')});
        add('cart',e.at,{hits:1,axis:e.axis,min:start[e.axis]+1.5,max:end[e.axis]-.5});
      }
    }
    if (key==='watch') {
      const pastHall=graphDistance(L.path[lastHall]);
      const z=shuffled(sides).find(z=>L.links[z.id].length===1 && early[z.id]>lastHall &&
        early[z.id]===lastHall+pastHall[z.id] && late[z.id]<early[z.id] && corner(z));
      if (z) add('hole',corner(z));
      for (const g of [...L.ambushes,...L.patrols]) g.spawns[0].kind='plainBoar';
    }
    if (key==='fort') for (const r of L.rooms.filter(r=>r.call)) add('drum',corner(r) || r.center,{hits:4,room:r.id});
    const explosives=2+pick(3);
    for (let i=0;i<explosives;i++) {
      const z=halls[Math.floor(i/2)%halls.length],e=edges.find(e=>!used.has(cell(L,e.at)) &&
        ![e.a,e.b].some(id=>L.zones[id].type==='hall'));
      add(['fort','watch','lookout','mine'].includes(key)?'jar':'stone',
        i%2 && e?e.at:corner(z) || z.center,{hits:1});
    }
    const herbs=1+pick(3);
    for (let i=0;i<herbs;i++) {
      const z=shuffled(rooms).find(z=>corner(z));
      if (!z) return false;
      add('herb',corner(z),{hits:1});
    }
    for (const z of L.zones) {
      const choices=dirs.map(([dx,dy])=>[z.center[0]+dx,z.center[1]+dy])
        .filter(([x,y])=>open(x,y) && dirs.some(([dx,dy])=>!open(x+dx,y+dy)) && !used.has(y*w+x));
      const at=z.w?corner(z):shuffled(choices)[0];
      if (at) {L.decor.push({at:atCenter(at),art:decor[key][pick(decor[key].length)]});used.add(cell(L,at));}
      if (key==='den' || key==='spire') L.decals.push({at:atCenter(z.center),art:key==='den'?'paw_trail':'glass_light'});
      if (L.links[z.id].length>=3) {
        const torch=L.torches.find(t=>Math.hypot(t.at[0]-z.center[0],t.at[1]-z.center[1])<3);
        if (torch) torch.brazier=true;
        else L.torches.push({at:atCenter([z.center[0]+1,z.center[1]]),brazier:true});
      }
    }
    // Detect room faces against a single layer of masonry, including the stair landing.
    for (const z of [...rooms.filter(z=>['treasure','elite'].includes(z.type)),
        {...L.zones[L.end],x:L.zones[L.end].center[0]-3,y:L.zones[L.end].center[1]-3,w:7,h:7}]) {
      for (const [dx,dy] of dirs) for (let j=0;j<(dx?z.h:z.w);j++) {
        const x=dx?z.x+(dx>0?z.w-1:0):z.x+j, y=dy?z.y+(dy>0?z.h-1:0):z.y+j;
        const outside=[x+2*dx,y+2*dy];
        if (!open(x,y) || open(x+dx,y+dy) || !open(...outside) ||
            rooms.some(r=>DUNGEON.contains(r,...outside))) continue;
        L.windows.push({at:atCenter([x+dx,y+dy]),face:[x+dx+.5+Math.abs(dx)*.5,y+dy+.5+Math.abs(dy)*.5],from:atCenter(outside),zone:z.id,dir:dx?'ne':'nw'});
      }
    }
    return true;
  }
  // Use the same solid cells as the movement engine. A one-tile flood alone cannot
  // detect a fence that leaves a walkable slit too narrow for the party.
  function validate(L) {
    const blocked=blockers(L,{}),closed=flood(L,L.entry,blocked),wide=flood(L,L.entry,blocked,true);
    const free=flood(L,L.entry),openWide=flood(L,L.entry,new Set(),true);
    const has=(tree,at)=>tree[cell(L,at)]>=0;
    if (!L.zones.every(z=>has(openWide,z.center) && (!has(closed,z.center) || has(wide,z.center))) ||
        !has(openWide,L.stairs)) return false;
    if ([...L.rooms,...L.patrols,...L.ambushes].some(g=>g.spawns.some(s=>blocked.has(cell(L,s.at))))) return false;
    for (const o of L.devices) {
      if (o.requires) {
        const prize=L.chests.find(ch=>ch.lock===o.id);
        const goal=prize?.at || L.stairs;
        if (has(closed,goal) || !has(free,goal) || !o.requires.every(id=>{
          const control=L.devices.find(d=>d.id===id);return control && has(closed,control.at);
        })) return false;
        if (has(flood(L,L.entry,new Set(o.cells)),goal)) return false;
      }
      if (o.type==='fence' && !has(closed,o.behind)) return false;
      if (['crack','bolt'].includes(o.type) && (o.cells.length!==3 || !has(openWide,o.at))) return false;
    }
    return L.chests.every(ch=>has(free,ch.at) && (!ch.lock || !has(closed,ch.at)));
  }
  return {build,validate,blockers,opened,cell,center,flood};
})();
