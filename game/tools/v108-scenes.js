// Loaded inside the game closure only by v108-capture. No simulation ticks run between frames.
function installTelegraphScenes() {
  const q = window.tellQA = {visible:true, cases:[]};
  const cv2 = () => document.createElement('canvas');
  const dir = {x:Math.SQRT1_2,y:-Math.SQRT1_2};
  newGame('knight'); exitTown(true); unlockStage(2,true);
  GAME.setViewDist(2);
  q.reset = () => {
    window.qaSeed(108); newGame('knight'); exitTown(true); unlockStage(2,true);
    S.p.lv=20; S.t=4; S.p.target=null;
  };
  // Pick the middle of a patch when possible, away from the map boundary.
  const patches = (group, material) => {
    const keys=tiles.map((row,j)=>row.map((raw,i)=>material(raw,i,j)));
    const best=new Map();
    for(let j=4;j<keys.length-4;j++) for(let i=4;i<keys[j].length-4;i++) {
      const id=keys[j][i]; if(!id) continue;
      let score=0;
      for(let y=-3;y<=3;y++) for(let x=-3;x<=3;x++)
        if(keys[j+y]?.[i+x]===id) score+=8-Math.abs(x)-Math.abs(y);
      if(!best.has(id) || best.get(id).score<score) best.set(id,{id:group+'-'+id,group,x:i+.5,y:j+.5,score});
    }
    return [...best.values()].sort((a,b)=>a.id.localeCompare(b.id));
  };
  q.group = name => {
    const legacy=name.startsWith('legacy-'), group=legacy?name.slice(7):name;
    q.reset();
    D.FEEL.anim.legacyEnvironment=legacy;
    refreshEnvironmentArt();
    let places;
    if(group==='hard-field') {
      moveRegion(1,true,true);
      const xy=D.BOSS1.arena.map(n=>n+SHIFT);
      places=[{id:group,x:xy[0],y:xy[1]}];
    } else if(group==='field') places=patches(group,(raw,i,j)=>{
      if(raw==='wall') return null;
      if(legacy) return raw;
      if(insideCastle(i,j,F1.town))return 'town-'+raw;
      return fieldMaterial(i,j)?.kind || (raw==='tplanks' ? 'planks' : PX_FLOOR[raw]);
    });
    else if(group==='steppe' || group==='highland') {
      moveRegion(group==='steppe'?'steppe':2,false,true);
      places=patches(group,(raw,i,j)=>{
        if(group==='steppe') return raw==='rocky2'?'gravel_grass':PX_FLOOR[raw];
        if(raw==='grass') return hash2(i,j,59)<.14?'ashCrack':hash2(i,j,59)<.25?'ashRock':'ashGrass';
        if(raw==='flowers') return hash2(i,j,53)<.54?'ashRock':'ashCrack';
        return raw;
      });
    } else if(group==='pass') {
      S.p.bossWin1=true; if(!enterPass(true))throw Error('바람 고개');
      places=[24,32,39].flatMap((x,i)=>[0,2].map(d=>({id:'pass-'+['west','middle','east'][i]+(d?'-grass':''),x:x+.5,y:D.PASS.pathY+d+.5})));
    } else if(group.startsWith('tower')) {
      const region=Number(group.slice(-1)); moveRegion(region,false,true);
      S.tower={region,floor:1,phase:'fight',queue:[]}; genTiles(group); drawGround(group);curMapRegion='tower';
      places=[{id:group,x:TROOM.x0+TROOM.n/2,y:TROOM.y0+TROOM.n/2}];
    } else {
      S.p.dungeons={[group]:{generation:DG.version,run:108,rest:1,floors:{}}};
      if(!enterCave(group)) throw Error('던전 '+group);
      const c=S.cave, room=c.layout.zones[c.layout.start].center;
      places=[{id:group+'-hall',x:room[0]+.5,y:room[1]+.5},{id:group+'-arena',x:24,y:24}];
    }
    return legacy ? places.map(place=>({...place,id:'legacy-'+place.id})) : places;
  };
  q.locate = place => {
    if(place.id.endsWith('-arena')) openDungeonFloor(DG.definitions[S.cave.key].floors);
    if(S.cave?.seen) S.cave.seen.fill(63);
    q.origin=place; q.f=null; q.old=null; q.bomb=null;
    S.mons=[]; S.p.target=null; S.skels=[]; fx.length=drops.length=projs.length=0;
    S.p.x=place.x; S.p.y=place.y;
    if(S.cave?.fight) { S.cave.fight.action=null; S.cave.fight.pools=[]; }
    [camX,camY]=toScreenRaw(place.x,place.y); shake=0;
  };
  const add=(id,kind,extra={})=>q.cases.push({id,kind,...extra});
  for(const [region,B] of [[1,D.BOSS1],[2,D.BOSS2]]) for(const key of region===1?['slam','pulse']:['charge','quake'])
    add('boss-'+key,region===1?'slime':'boar',{key,spec:B[key],B});
  for (const region of [1,2]) {
    const b=D.TOWERS[region].boss;
    add('tower-'+b.special,b.kind,{key:b.special,spec:{...b,r:b.r||b.w},B:region===1?D.BOSS1:D.BOSS2});
  }
  for(const [key,b] of [...Object.entries(DG.definitions).map(([k,d])=>[k,d.boss]),['chief',D.STEPPE_CHIEF]]) {
    const seen=new Set();
    for(const phase of b.phases) for(const pattern of phase.patterns) for(const part of pattern.parts) {
      const signature=[pattern.id,part.type,part.count,part.angles,part.light,!!part.rock,part.radius,part.herd].join('-');
      if(seen.has(signature)) continue; seen.add(signature);
      const id=key+'-'+pattern.id+'-'+seen.size;
      add(id,b.kind||'bison',{part,b});
      if(part.type==='return') add(id+'-back',b.kind||'bison',{part,b,back:true});
      if(part.release) add(id+'-release',b.kind,{part:part.release,b});
    }
  }
  for(const id of ['pool','ore','fuse','wolf','boar','bison','elite-boar','aura','aura-charge','rockGob','orcSpear','raiderSpear','skelarcher'])
    add(id,({pool:'gobChief',ore:'ogre',fuse:'bomber','elite-boar':'boar',aura:'wolf','aura-charge':'boar'})[id]||id);
  q.paint=top=>{if(q.visible && q.f)drawDungeonWarnings(q.f,top);};
  q.prepare=(index,phase=.18)=>{
    const spec=q.spec=q.cases[index], {id,part}=spec, p=S.p, at=q.origin;
    window.qaSeed(108+index); S.t=4; S.mons=[]; S.boss=null; q.f=q.old=q.bomb=null; fx.length=0;
    // Face across the screen. Keep actors and locked edges in the view for both exposures.
    const offset=spec.back? -1:1;
    const lane=part?.length || spec.spec?.dist || (['wolf','boar','bison','elite-boar'].includes(id)?4:0);
    const along=(spec.back?-1:1)*Math.min(lane*.43,2.9);
    const m=spawnMon(spec.kind,at.x-dir.x*along,at.y-dir.y*along);
    m.bob=.4; m.face=offset; m.target=p; p.x=at.x+dir.x*1.65; p.y=at.y+dir.y*1.65;
    const f={m,phase:part?.herd===3?1:2,pools:[],adds:[],down:0};
    if(spec.key) {
      const a=spec.spec; q.old={kind:spec.key,ref:m,r:a.r||a.w,len:a.dist,dx:dir.x,dy:dir.y,t:a.warn*phase,warn:a.warn};
      m.boss=true; m.bossId=id.startsWith('tower')?(m.kind==='boar'?'t2':'t1'):spec.B.id||1;
      m.d={...m.d,name:spec.B.name};
      S.boss={m,B:spec.B,t:4,sp:{...q.old,done:0},rest:0,split:0};
      fx.push({...q.old,type:'bossWarn',life:a.warn+1});
    } else if(part) {
      m.dungeonBoss=spec.b;
      const target={...p,x:m.x+offset*dir.x*2.7,y:m.y+offset*dir.y*2.7};
      BOSS_PARTS.qaStart(f,target,part,{face:faceTo,walk:(x,y)=>Math.hypot(x-m.x,y-m.y)<=Math.max(5.5,part.length||0),guard:()=>m,horn(f,p,l,n){
        // The chief's game clamps adds inside the steppe. Translate that native formation to the sampled floor.
        const home={x:27,y:27}; chiefHorn(f,home,l,n);
        for(const o of f.adds){
          o.x=o.muster.x+=p.x-home.x; o.y=o.muster.y+=p.y-home.y;
          updateChiefAdd(o,1.5);
        }
      }});
      f.action.remaining*=1-phase;
      if(part.rock) f.action.rock=[{x:p.x,y:p.y,r:part.rock.radius}];
      q.f=f;
    } else if(id==='pool' || id==='ore') {
      if(id==='pool') f.pools=[{x:m.x,y:m.y,r:1.5}];
      else f.prop={x:m.x,y:m.y,bossProp:{kind:'ore',radius:2.7}};
      q.f=f;
    } else if(id==='fuse') {m.state='mazeFuse';m.fuseLeft=1-phase;q.bomb=m;}
    else if(id.startsWith('aura')) {
      m.elite=true; if(id==='aura-charge'){m.state='chargeWind';m.chargeDir=dir;m.chargeT=m.d.charge.tell*(1-phase);}
    } else if(lane) {
      m.elite=id==='elite-boar'; m.state='chargeWind';m.chargeDir=dir;m.chargeLength=lane;m.chargeT=m.d.charge.tell*(1-phase);
    } else {m.state='windup';m.windT=m.d.wind*(1-phase);}
    q.m=m;
  };
  q.overlap=()=>{
    const p=S.p;
    switchClass('wizard'); p.target=q.m;
    p.x=q.m.x+1.8; p.y=q.m.y-.5; p.hp=p.maxhp-15; p.inv.red=4; p.potCd=0;
    if(!drink('red'))throw Error('회복 장면');
    p.tech.fireball={x:q.m.x+.8,y:q.m.y+.25,power:1};p.castT=p.c.skill.cast*.46;
    for(const e of fx)if(e.type!=='bossWarn' && e.life)e.t=e.life*.3;

  };
  q.frame=visible=>{
    q.visible=visible;
    const p=S.p; [camX,camY]=toScreenRaw(q.origin.x,q.origin.y);
    shake=0; lastDrawMs=S.t*1000;
    draw();
    const out=cv2(); out.width=cv.width; out.height=cv.height;
    const g=out.getContext('2d'); g.drawImage(cv,0,0);
    for(const layer of document.querySelectorAll('canvas.post-layer')) if(!layer.hidden) g.drawImage(layer,0,0,out.width,out.height);
    return out;
  };
  q.points=()=>{
    const {m,spec:s}=q, f=q.f, a=f?.action, [sx,sy]=toScreen(m.x,m.y), pts=[];
    const point=(x,y)=>pts.push([x*ZOOM*DPR,y*ZOOM*DPR]);
    const ellipse=(x,y,rx,ry)=>{for(const t of [.08,.28,.52,.74,.91]) point(x+Math.cos(t*Math.PI)*rx,y+Math.sin(t*Math.PI)*ry);};
    const ring=c=>{const [x,y]=toScreen(c.x,c.y);ellipse(x,y,c.r*Math.sqrt(2)*32,c.r*Math.sqrt(2)*16);};
    const strip=l=>{for(const k of [.24,.53,.82]) for(const side of [-1,1])
      point(...toScreen(l.x+l.dx*l.length*k-side*l.dy*l.width,l.y+l.dy*l.length*k+side*l.dx*l.width));};
    if(q.old) {
      const e=q.old;
      if(e.kind==='charge') strip({x:m.x,y:m.y,length:e.len,width:e.r,dx:e.dx,dy:e.dy});
      else ellipse(sx,sy,45*e.r,22.6*e.r);
    } else if(a?.type==='soul') {
      const l=a.rays[0],[x,y]=toScreen(l.x,l.y);ellipse(x,y-9,10*(.45+.55*(1-a.remaining/a.warn)),10*(.45+.55*(1-a.remaining/a.warn)));
    } else if(a?.type==='shield') ellipse(sx,sy-24,31,37);
    else if(a?.rays || a?.lane) (a.rays||[a.lane]).forEach(strip);
    else if(a?.circles) for(const c of [...a.circles,...(a.rock||[])]) {ring(c);if(c.inner)ring({...c,r:c.inner});}
    else if(s.id==='fuse' || f) ring({x:m.x,y:m.y,r:s.id==='ore'?2.7:s.id==='pool'?1.5:mazeBlastRadius});
    else if(s.id.startsWith('aura')) ellipse(sx,sy,30+Math.sin(S.t*8)*2.2,12.5+Math.sin(S.t*8)*.88);
    else if(m.state==='chargeWind') {
      const [ex]=toScreen(m.x+dir.x*m.chargeLength,m.y+dir.y*m.chargeLength);
      for(const k of [.38,.59,.83]) for(const dy of m.kind==='wolf'?[0]:[-1,1]) point(sx+(ex-sx)*k,sy+dy*(m.elite?11:7.5));
    } else { const [x,y,h]=q.mark;point(x,y-h-10);point(x,y-h-5); }
    return pts.filter(([x,y])=>x>=6 && x<cv.width-6 && y>=6 && y<cv.height-6);
  };
  return q;
}
