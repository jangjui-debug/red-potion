// A floor is a strip of authored rooms. Gates and rewards belong to this run.
window.HordeCave=(()=>{
  const C=DATA.HORDE_CAVE={
    floors:[[['pack',24],['hall',26],['elite',1],['rest',0]],
      [['pack',28],['hall',40],['elite',2],['rest',0]],
      [['hall',30],['elite',2],['boss',1]]],
    masks:{
      pack:['##.....##','#.......#','.........','.........','.........','.........','.........','#.......#','##.....##'],
      hall:['#.......#','.........','.........','.........','.........','.........','.........','.........','#.......#'],
      elite:['###...###','##.....##','#.......#','.........','.........','.........','#.......#','##.....##','###...###'],
      rest:['#########','###...###','##.....##','#.......#','.........','.........','##.....##','###...###','#########'],
      boss:['##.....##','#.......#','.........','.........','.........','.........','.........','#.......#','##.....##']
    },
    corridor:4,guards:[8,9,10],escort:18,extraCap:6,extraBatch:3,escortLow:3,bossGuard:1,initial:.4,warn:.6,waves:[2,5],
    scale:[1,1.2,1.45],level:5,hp:1,eliteHp:.48,bite:6,bossHp:1.5,bossDamage:.36,thresholds:[.66,.33],adds:15,
    bagTarget:150,darkSpeed:1.2,heal:1.15,stun:1,igniteRange:1.9,lockMax:.3,flash:.2,entryDepth:.8,
    drop:{normal:{gold:1.5,scroll:.05},elite:{gold:25,scroll:.35,material:1},
      room:{gold:20,scroll:.05,material:.5},chest:{gold:80,scroll:.3,material:2},
      boss:{gold:250,scroll:3,material:3}}
  };
  const mid=6.5;
  // v2.26d 심층 던전(D1): '깊이'(1~N층)와 '층 틀'(1·2·3, 지금 3층 던전의 방 구성)을 나눈다.
  //   보통 던전은 깊이=틀(1·2·3). 심층은 문지기 층(3·6)과 마지막 층이 보스 틀(3), 나머지는 1·2 틀을 번갈아 쓰고
  //   틀보다 깊은 만큼 몹 체력·피해·보상을 올린다. 문지기를 잡으면 나가지 않고 쉼터(물약 채움·상자)에서 다음 깊이로.
  const DEEP=DATA.DEEP_CAVE={floors:10,gates:[3,6],hp:.16,damage:.08,loot:.22};
  const maxDepth=c=>c.depthMax||CaveRooms.config[c.dungeon]?.maxDepth||3;
  const depthOf=c=>c.depth||c.floor||1;
  // v2.29a 돌파형(kind 'delve', 4층 협곡): 3층보다 깊어도 문지기·승강기·깊이 배율 없이 1·2·2…·3(마지막 보스) 틀
  const isDeep=c=>maxDepth(c)>3 && CaveRooms.config[c.dungeon]?.kind!=='delve' && !CaveRooms.config[c.dungeon]?.layered;   // v2.53a 40부 4층으로 늘린 던전(layered)은 심층이 아님: 1·2·2·보스
  function templateOf(c,depth){
    const n=maxDepth(c);
    if(n<3) return depth>=n?3:1;          // v2.27a 1~2층 던전: 마지막 층이 보스 틀
    if(n===3) return Math.min(3,depth);
    if(!isDeep(c)) return depth>=n?3:depth===1?1:2;
    if(depth>=n || DEEP.gates.includes(depth)) return 3;
    return depth%2?1:2;
  }
  const extraDepth=c=>!isDeep(c)?0:Math.max(0,depthOf(c)-(c.floor||1));   // 틀보다 더 깊은 만큼
  const depthHp=c=>1+DEEP.hp*extraDepth(c);
  const depthDamage=c=>1+DEEP.damage*extraDepth(c);
  const depthLoot=c=>1+DEEP.loot*extraDepth(c);
  function layout(floor) {
    const sections=[],tiles=Array.from({length:13},()=>[]);let x=2;
    for(const [i,[kind,count]] of C.floors[floor-1].entries()){
      if(i){
        const width=i===2?3:2;
        sections.push({kind:'passage',x,end:x+C.corridor,room:i-1,count:C.guards[floor-1]});
        for(let j=0;j<C.corridor;j++) for(let y=6;y<6+width;y++) tiles[y][x+j]='tfloor';
        x+=C.corridor;
      }
      const mask=C.masks[kind],end=x+mask[0].length;
      sections.push({kind,count,x,end,room:i});
      mask.forEach((row,y)=>[...row].forEach((cell,j)=>{if(cell==='.') tiles[y+2][x+j]='tfloor';}));
      x=end;
    }
    return {shape:'strip',freeRoam:false,bossGate:null,sections,tiles,width:x+2,height:tiles.length,entry:[2.5,mid],stairs:[x-.5,mid]};
  }
  const enabled=()=>localStorage.getItem('redpotion.hordeCave')!=='0';
  function share(c,p){return c.shares[p.id] ||= {gold:0,weapon:0,armor:0,east:0,gear:[]};}
  function resetFloor(w,depth,skip=false){
    const c0=w.horde.cave;c0.depth=depth;const floor=templateOf(c0,depth);
    // 심층: 세 층마다 방 짜임을 새로 섞는다(같은 1·2·3 틀이 그대로 되풀이되지 않게). 씨앗에서 정해져 결정적
    if(maxDepth(c0)>3 && c0.plan){const block=Math.floor((depth-1)/3);if((c0.planBlock||0)!==block){c0.plan=CaveRooms.assemble(c0.dungeon,(c0.seed+block*2654435761)>>>0);c0.planBlock=block;}}
    const c=w.horde.cave,h=w.horde,map=c.plan?null:layout(floor);
    if(w.activeInstance){
      // 지난 층에서 날아오던 화살과 예약 공격은 여기서 끝난다.
      w.activeInstance.projs.length=w.activeInstance.fx.length=0;
    }
    if(c.forceFloor && floor!==c.forceFloor){delete c.forceFloor;delete c.forceShape;}
    Object.assign(c,{floor,map,section:skip && map?map.sections.length-1:0,phase:'entry',lit:false,brazier:null,pending:[],marks:[],fight:null});
    delete h.backfires;delete h.quills;delete h.vortices;delete h.storms;delete h.spellFx;delete h.barrels;delete h.bolts;h.grid.clear();h.byId.clear();h.active=h.elites=0;w.monsters.length=h.rings.length=h.zones.length=0;
    for(const p of w.players.filter(KnightGear.supported)){
      if(p.caveInput && (p.hp<=0 || p.dead)){p.hp=Math.max(1,Math.ceil(p.maxhp*.35));p.dead=false;}   // v2.26h 안티 검토 11: 층 중간에 쓰러진 대원은 새 층에서 35%로 일어난다
      placeActor(p,h,map?map.sections[c.section].x+.5:0,mid);
    }
    if(c.plan) CaveRooms.reset(w,c,skip);
    else {delete c.objects;delete h.shots;}
  }
  function placeActor(p,h,x,y){
    p.caveInput ||= {ready:[...p.fieldSkillReady],auto:p.fieldAutoSkills};
    Object.assign(p.caveInput,{directions:{},held:null,nextDrink:0});
    Object.assign(p,{x,y,hordeOpen:h.open,prisonMove:true,
      focusId:null,destination:null,hordeSwing:null,lockT:0,manual:false});
  }
  const section=c=>c.map.sections[c.section];
  function create(w,p,options={}){
    const h=HordeTrial.create({kind:1,weapon:p.fieldWeapon}),c=h.cave={shares:Object.create(null),kills:0};
    c.forceShape=['strip','maze','plaza','nest','warren','expanse'].includes(options.forceShape)?options.forceShape:null;c.dungeon=options.dungeon||'cave';c.seed=(options.seed??Math.floor(w.rng()*4294967296))>>>0;
    c.plan=options.shuffle===false?null:CaveRooms.assemble(c.dungeon,c.seed);
    c.riskDoorCount=0;c.choices=[];c.sealRun=!!options.sealRun;   // v2.29d 토벌 인장 판
    c.throneDefend=!!options.throneDefend;   // v2.50c 39부 왕좌 지키기
    c.depthMax=Math.max(1,Math.min(20,options.floors|0||CaveRooms.config[c.dungeon]?.maxDepth||3));c.startDepth=Math.max(1,Math.min(c.depthMax,options.startDepth|0||1));
    window.Abyss?.setup(w,c,p,options);   // v2.49b 37부 심연 단수·주간 변주(마왕성 6던전만)
    h.autoSkills=p.fieldAutoSkills;
    h.open=(x,y)=>{
      if(c.plan) return CaveRooms.open(c,x,y);
      const s=section(c);
      return c.map.tiles[Math.floor(y)]?.[Math.floor(x)]==='tfloor' &&
        x>=s.x && x<s.end+(c.phase==='clear'?1.5:0);
    };
    h.onKill=(actor,n,m)=>{
      if(m.remnant)return FieldRaid.breakCore(w,c,m);
      if(m.alarm) return;
      if(c.dungeon==='crypt') CaveRooms.leaveBones(w,m);
      if(c.wing) DemonWings.onDeath(w,c,m);   // v2.44c 백골탑 부활
      if(c.throne) DemonThrone.onDeath(w,c,m);   // v2.47b 왕좌 친위병 부활(북 날개를 안 깼을 때)
      if(c.inner) InnerSanctum.onDeath(w,c,m);   // v2.46b 내성 친위병 부활(북 날개를 안 깼을 때)
      if(m.revived || m.endlessSpawn || m.selfBlast){CaveRooms.checkClear(w,actor);return;}
      if(c.abyss)Abyss.onKill(w,c,actor,m);   // v2.49b
      if(!m.boss && !c.bossCleanup)GAME.caveRelief(w,c.dungeon,m);
      c.kills++;actor.kills++;
      GAME.brewKills(actor,w,1);
      if(m.guardian)FieldRaid.down(w,c,m,actor);   // v2.35b 필드 레이드 수호자
      if(m.boss){   // v2.26h 안티 검토 9: 보스 보상은 막타 한 명이 아니라 방에서 살아 싸운 모두에게. 5명 이상이면 장비 확률을 줄인다
        const team=w.players.filter(a=>a.caveInput && a.hp>0 && !a.dead),n=team.length||1,gs=n>=5?Math.max(.45,4/n):1;
        for(const a of team.length?team:[actor])reward(w,a,'boss',m,gs);
      } else reward(w,actor,m.elite?'elite':'normal',m);
      if(c.killGoal && !m.boss && section(c).kind!=='boss')CaveGround.addGauge(w,actor,m.elite?DATA.WIDE_CAVE.score.elite:DATA.WIDE_CAVE.score.normal);   // v2.27b 광역 토벌 게이지
      if(m.boss && c.throne && m.throneBoss){DemonThrone.onBossDown(w,c,m,actor);c.fight=null;c.bossCleanup=true;return;}   // v2.47c 마왕: 보상 먼저 확정, 판은 왕좌 핵을 부숴야 끝
      if(m.boss && c.inner && m.innerBoss && !InnerSanctum.down(w,c,m,actor))return;   // v2.46b 쌍보스: 하나만 쓰러지면 판이 끝나지 않음
      if(m.boss){
        if(c.altar)FieldRaid.finish(w,c);
        if(c.inner)InnerSanctum.finish(w,c,actor);   // v2.46b
        if(c.outer)OuterSiege.finish(w,c,actor);   // v2.42b
        if(c.wing)DemonWings.finish(w,c,actor);   // v2.44b
        c.fight=null;c.bossCleanup=true;
        if(c.dungeon==='crypt'){c.sealed=true;for(const o of c.objects)if(o.kind==='bone')o.hp=0;}
        if(c.plan){
          while(c.waves<CaveRooms.config[c.dungeon].bossAdds.length) CaveRooms.spawn(w,actor,CaveRooms.config[c.dungeon].bossAdds[c.waves++]);
          for(const other of w.monsters.slice()) if(!other.dead) HordeTrial.hit(actor,w,other,other.hp+1,false,{},null,true);
        }
        for(const other of w.monsters) if(!other.dead){
          other.dead=true;other.fell=w.t;other.flightX=other.flightY=0;HordeTrial.index(h,other);
          h.active--;if(other.elite) h.elites--;
        }
      }
      if(m.boss){delete c.bossCleanup;GAME.caveRelief(w,c.dungeon,m);}
      if(c.map.freeRoam && section(c).kind!=='boss')return;
      if(!h.active && c.phase==='fight' && !c.objects?.some(o=>o.hp>0 && ['goal','chest'].includes(o.kind))){
        if(!c.pending.length && !c.objects?.some(o=>o.kind==='bone' && o.hp)) clear(w,actor);
        else if(!c.plan) c.pending[0].at=Math.min(c.pending[0].at,w.t+C.warn);
      }
    };
    return h;
  }
  const quantity=(n,w)=>Math.floor(n)+(n%1>0 && w.rng()<n%1?1:0);
  function reward(w,p,type,at,gearScale=1){
    const c=w.horde.cave,b=share(c,p),cfg=CaveRooms.config[c.dungeon],d0=(cfg.drop||C.drop)[type],lm=depthLoot(c)*(c.abyss?c.abyss.T.loot:1),SL=c.sealRun?DATA.DUNGEON_SEAL:null;
    const d=lm===1 && !SL?d0:{...d0,gold:d0.gold*lm*(SL?SL.goldMul:1),scroll:(d0.scroll||0)*lm*(SL?SL.scrollMul:1),material:(d0.material||0)*lm},gold=quantity(d.gold,w);   // v2.29d 인장 판 ×1.5
    const material=quantity(d.material || 0,w);b.gold+=gold;const region=cfg.material||'east';b[region]=(b[region]||0)+material;
    if(d.ash)b.ash=(b.ash||0)+quantity(d.ash,w);
    const scroll=quantity((d.scroll || 0)*(type==='normal' && section(c).door?.loot.double?2:1),w);
    for(let i=0;i<scroll;i++) b[w.rng()<.5?'weapon':'armor']++;
    const gearOk=gearScale>=1 || w.rng()<gearScale;
    const bossSrc=cfg.kind==='raid'?cfg.raidTable||'raidBoss':c.sealRun || c.riskDoorCount>=cfg.riskGoal?'riskBoss':'caveBoss';   // v2.30a 레이드 보스 표
    if(type==='boss' && gearOk && cfg.drop && w.rng()<cfg.extra)KnightGear.award(p,w,bossSrc,at,c.marks);
    const before=c.marks.length;
    const source=(c.plan || c.sealRun) && type==='boss'?bossSrc:   // v2.29d 인장 판 보스는 위험 문 보스 표
      type==='elite' && section(c).door?.loot.eliteGear?'forkElite':type;
    if(gearOk)KnightGear.award(p,w,source,at,c.marks);
    if(c.marks.length===before) c.marks.push({x:at.x,y:at.y,born:w.t,until:w.t+(scroll?2:material?1.3:.7)});
    Object.assign(c.marks.at(-1),{type,gold,scroll,material,region});
  }
  const RES_MATS=()=>['ore','essence','blackIron','frostResin','mireAmber',...Object.keys(DATA.LAND_MATS||{})];
  function payShare(p,b,fallen,time){
    if(!b)return;
    const keep=n=>fallen?Math.ceil(n/2):n;
    // 저장 사본 정산은 생산량이 아니다. 실제로 받은 사냥 보상만 본부에 보고한다.
    if(window.SIM_WORKER && p.autoHunt?.on && !p.snapshot){
      for(const id of ['east','west','north','south','fang','jelly',...RES_MATS(),'weapon','armor'])
        if(b[id]) (p.earned ||= []).push({k:'item',id:id==='weapon'?'matWeapon':id==='armor'?'matArmor':id,n:keep(b[id])});
    }
    if(b.ash) p.gearAsh=(p.gearAsh||0)+keep(b.ash);
    p.gold+=keep(b.gold);for(const key of ['east','west','north','south','fang','jelly']) if(b[key])p.inv[key]=(p.inv[key]||0)+keep(b[key]);
    for(const key of RES_MATS()) if(b[key])(p.res||={})[key]=(p.res[key]||0)+keep(b[key]);   // v2.27a 바깥 땅 재료는 p.res
    for(const k of ['weapon','armor']) p.mats[k]=(p.mats[k]||0)+keep(b[k]);
    // v2.29g 가방이 가득 차 못 받은 보따리 장비는 사라지지 않고 잿가루로(전엔 소리 없이 없어짐)
    let over=0,overAsh=0;
    for(const k of b.gear.slice(0,keep(b.gear.length))){
      const it=typeof k==='object'?k:KnightGear.item(p,k),n=p.gearBag.length,a=p.gearAsh||0;
      if(typeof k==='object')KnightGear.receive(p,it);
      else if(n<DATA.KNIGHT_GEAR.capacity)p.gearBag.push(it);
      if(p.gearBag.length===n && (p.gearAsh||0)===a){const x=KnightGear.ash(it);p.gearAsh=a+x;over++;overAsh+=x;}
    }
    if(over)p.callout={text:'장비 가방 가득 · '+over+'개 잿가루 +'+overAsh,until:time+3};
  }
  // v2.26d 문지기(마지막이 아닌 보스 틀 층)를 깨고 출구에 닿으면: 나가지 않고 쉼터로. 승강기(다음 시작 깊이)도 연다.
  function deeper(w,api){
    const c=w.horde?.cave;
    if(!c || depthOf(c)>=maxDepth(c)) return false;
    c.phase='rest';
    const alive=w.players.filter(a=>a.caveInput && a.hp>0 && !a.dead);
    const at=c.map?.exit || (c.map?.stairs && {x:c.map.stairs[0],y:c.map.stairs[1]}) || alive[0] || {x:0,y:0};
    for(const a of alive){
      reward(w,a,'chest',at);share(c,a).cart=api?.refill?.(a,w);
      if(isDeep(c) && DEEP.gates.includes(depthOf(c))){
        const r=a.deepReach ||= {};
        if((r[c.dungeon]||0)<depthOf(c)) r[c.dungeon]=depthOf(c);   // 다음엔 이 깊이 다음 층부터 바로 들어갈 수 있다
      }
    }
    w.events?.push({kind:'roomMessage',actorId:alive[0]?.id,message:'문지기 격파 · '+(depthOf(c)+1)+'층으로 내려가는 길이 열렸다'});
    return true;
  }
  function settle(w,fallen){
    const c=w.horde.cave;
    for(const p of w.players){
      const b=c.shares[p.id];if(!b) continue;
      payShare(p,b,fallen || p.hp<=0,w.t);
      delete c.shares[p.id];
    }
  }
  function spawn(w,p,n,elite=false,side=0){
    const h=w.horde,c=h.cave,s=section(c),pass=s.kind==='passage',tune=DATA.WORLD_REGIONS.basin.wideHorde.tune;
    n=Math.min(n,DATA.HORDE.fieldCap-h.active);
    if(n<=0) return;
    HordeTrial.spawn(p,w,n,elite);
    for(const [i,m] of w.monsters.slice(-n).entries()){
      const cfg=CaveRooms.config[c.dungeon],kind=elite?cfg.elite:m.serial%3?cfg.melee:cfg.shooter;
      const d=HordeTrial.grade(DATA.MONSTERS[kind],C.level,elite,i);
      const x=pass?s.x+.4+(i%5)*.62:s.x+4+(w.rng()-.5)*(side?2:5);
      const y=pass?mid+(i%2)*.75:mid+(side?side*3:(w.rng()-.5)*4);
      d.hp=Math.round(d.hp*(elite?tune.eliteHp*C.eliteHp:tune.hp)*C.hp*C.scale[c.floor-1]*depthHp(c));
      if(c.dungeon==='cave' && HordeTrial.twoEnabled(p))d.hp=Math.round(d.hp*CaveRooms.config.cave.twoHealth);
      Object.assign(m,{kind,d,x,y,baseSpeed:d.hordeSpd||1,roomSpeed:d.hordeSpd||1,hp:d.hp,max:d.hp,hordeOpen:h.open,prisonMove:true});
      HordeTrial.index(h,m);
    }
    return w.monsters.at(-1);
  }
  // v2.52d 40부 찐 보스: 맨 아래층(마지막 깊이) 보스가 하루 1번(오전 9시에 바뀜) 캐릭터마다 진짜로 나온다.
  //   잡은 날은 약한 '그림자 보스'(형 결정 2). 설정은 DUNGEON_MAPS.dungeons[던전].trueBoss {name, hp, power, gold, material}
  const dayKey=(t=Date.now())=>{const d=new Date(t-9*3600e3);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
  // v2.54c 정리안 A(형 텔레그램 5842 "추천대로"): 9층 이상 심층 새 판은 층 사이 쉼터에서 빨간 물약을 보급(귀환 없이 끝까지)
  function restSupply(w,c,alive){
    const S=window.DUNGEON_MAPS?.restSupply;if(!S || c.map?.shape!=='built' || maxDepth(c)<S.minDepth)return 0;
    for(const a of alive){if(!a.inv)continue;a.inv.red=(a.inv.red||0)+S.red;a.callout={text:'층 보급 · 빨간 물약 +'+S.red,until:w.t+3};}
    return S.red;
  }
  // v2.54c 정리안 C: 찐 보스를 인원에 맞춤(혼자·둘·셋 이상). 셋 이상은 dungeons[던전].trueBoss 그대로
  function trueBossScale(w,T){
    const n=w.players.filter(a=>a.caveInput && !a.dead).length,R=window.DUNGEON_MAPS?.trueBossSolo,k=n>=3||!R?null:R[n<=1?0:1];
    return k?{hp:(T.hp||3)*k.hp,power:1+((T.power||1.3)-1)*k.power}:{hp:T.hp||3,power:T.power||1.3};
  }
  function trueBossOf(w,c,p,m){
    c.trueBoss=c.shadowBoss=false;
    const T=!window.RP_OLD_DUNGEONS && window.DUNGEON_MAPS?.dungeons?.[c.dungeon]?.trueBoss;if(!T || depthOf(c)<maxDepth(c))return;
    const day=window.RP_DAY_KEY||dayKey(),done=p.trueBoss?.[c.dungeon]===day;
    if(T.art)m.trueArt=T.art;   // v2.54b 찐 보스 전용 그림(그림이 아직 없으면 원래 보스 그림)
    if(!done){
      const K=trueBossScale(w,T);m.hp=m.max=Math.round(m.max*K.hp);m.attackMul=(m.attackMul||1)*K.power;m.trueBoss=true;c.trueBoss=day;
      m.dungeonBoss={...m.dungeonBoss,name:T.name||m.dungeonBoss.name};
      for(const a of w.players)if(a.caveInput)a.callout={text:'찐 보스 「'+(T.name||m.dungeonBoss.name)+'」 출현! · 오늘 한 번',until:w.t+4};
    }else{
      m.hp=m.max=Math.round(m.max*(T.shadowHp||.6));m.shadow=true;c.shadowBoss=true;
      m.dungeonBoss={...m.dungeonBoss,name:'그림자 '+m.dungeonBoss.name};
      for(const a of w.players)if(a.caveInput)a.callout={text:'오늘 찐 보스는 잡았다 · 그림자 보스 (내일 오전 9시에 다시)',until:w.t+4};
    }
  }
  function trueBossWin(w,c,p){
    const T=window.DUNGEON_MAPS?.dungeons?.[c.dungeon]?.trueBoss;if(!T || !c.trueBoss)return;
    const cfg=CaveRooms.config[c.dungeon],region=cfg.material||'east';
    for(const a of w.players.filter(o=>o.caveInput)){
      (a.trueBoss ||= {})[c.dungeon]=c.trueBoss;a.trueBossWins=(a.trueBossWins|0)+1;
      const b=share(c,a);b.gold+=T.gold||600;b[region]=(b[region]||0)+(T.material||8);
      if(a.hp>0)for(let i=0;i<(T.chests||2);i++)KnightGear.award(a,w,'chest',p,c.marks);
      a.callout={text:'찐 보스 처치! · 금화 '+(T.gold||600)+' · 재료 '+(T.material||8)+' · 장비 상자 '+(T.chests||2),until:w.t+4};
    }
    c.trueBoss=false;
  }
  function clear(w,p){
    const c=w.horde.cave,s=section(c);
    if(c.phase==='clear') return;
    if(c.wing && !c.wing.done || c.outer && !c.outer.done || c.inner && !c.inner.done || c.throne && !c.throne.done) return;   // v2.44e 날개·외성은 군단장·수문장을 잡아야 끝(몹이 잠깐 비었다고 끝나지 않게)
    if(c.plan) CaveRooms.loot(w,p,s);
    c.phase='clear';c.opened=w.t;
    if(s.kind!=='passage') reward(w,p,'room',p);
    // v2.28 대채석장 최종 보스: 참여 대원의 옛 채석장(quarry) 처치 기록도 올린다 (D2 문서 508행). v2.29a 옛 입구를 이어받은 던전 모두(legacySite)
    const site=CaveRooms.config[c.dungeon]?.legacySite;
    if(site && s.kind==='boss' && depthOf(c)>=maxDepth(c)) for(const actor of w.players.filter(a=>a.caveInput)) ((actor.dungeons ||= {})[site] ||= { wins: 0 }).wins=(actor.dungeons[site].wins|0)+1;
    if(!c.shadowBoss && (s.kind==='boss' || c.plan && s.id==='R06' && !s.door && c.floor===3)) for(const actor of w.players.filter(a=>a.caveInput && a.hp>0)) KnightGear.award(actor,w,'chest',p,c.marks);   // v2.52d 그림자 보스는 끝 상자 없음
    if(s.kind==='boss')trueBossWin(w,c,p);
  }
  function start(w,p,api){
    const h=w.horde,c=h.cave,s=section(c);
    Object.assign(c,{phase:'fight',start:w.t,pending:[],extra:0,coverShown:false,lit:false,waves:0,
      brazier:!c.plan && ['pack','hall','elite'].includes(s.kind)?{x:s.x+4.5,y:mid}:null});
    if(c.plan && CaveRooms.start(w,p,s)) return;
    if(s.kind==='rest'){
      c.phase='rest';
      for(const actor of w.players.filter(a=>a.caveInput && a.hp>0)){
        reward(w,actor,'chest',{x:s.x+1,y:mid});
        share(c,actor).cart=api.refill(actor,w);
      }
    }else if(s.kind==='passage') spawn(w,p,s.count);
    else if(s.kind==='elite'){spawn(w,p,C.escort);spawn(w,p,s.count,true);}
    else if(s.kind==='boss'){
      const chief=()=>c.plan?CaveRooms.spawn(w,p,1,['elite']):spawn(w,p,1,true);
      chief();
      const m=chief(),b=CaveRooms.bossOf(c);
      if(c.dungeon==='den'||CaveRooms.config[c.dungeon]?.bossDef?.kind)m.kind=b.kind;
      const RR=DATA.raidRules(c.dungeon),raidN=CaveRooms.config[c.dungeon]?.kind==='raid'?w.players.filter(a=>a.caveInput && a.hp>0).length:0;   // v2.30a 레이드: 8명 넘는 1명마다 보스 체력 +12%
      const base=m.max*(c.plan?CaveRooms.config[c.dungeon].bossHp:C.bossHp)*(raidN?(RR.bossHpMul||1):1);
      m.boss=true;m.hp=m.max=Math.round(base*(raidN?1+Math.max(0,raidN-RR.minPlayers)*RR.hpPerExtra:1));
      if(raidN){c.raidBase=base;c.raidN=raidN;}   // v2.32b 코덱스 검토 5: 늦게 합류하면 bossTick이 체력 비율을 지킨 채 늘린다
      m.dungeonBoss={...b,name:CaveRooms.config[c.dungeon].bossName||b.name,phases:b.phases.map(({patterns})=>({patterns}))};
      c.bossId=m.id;
      trueBossOf(w,c,p,m);   // v2.52d 40부 하루 1번 찐 보스 / 그림자 보스
      c.fight={get m(){return h.byId.get(c.bossId);},age:0,next:2,basic:0,recovery:0,phase:0,queue:[],addAt:0,pools:[]};BOSS_PARTS.init(c.fight);
    }else{
      const initial=Math.round(s.count*C.initial),left=s.count-initial;
      spawn(w,p,initial);
      c.pending=C.waves.map((at,i)=>({at:w.t+at,side:i?1:-1,n:i?Math.ceil(left/2):Math.floor(left/2)}));
    }
  }
  // Keep the last escort beside its captain without creating unlimited reinforcements.
  // A lethal blow's excess damage still lands, even when the player keeps targeting the guard.
  function cover(w,m){
    const h=w.horde,c=h.cave;
    if(c.plan || m.elite || c.extra<C.extraCap || !h.elites || h.active-h.elites!==1 || section(c).kind!=='elite') return null;
    return w.monsters.find(o=>o.elite && !o.dead);
  }
  function ignite(w,p){
    const c=w.horde.cave,b=c.brazier;
    if(c.plan) CaveRooms.strike(w,p);
    if(!b || c.lit || c.phase!=='fight' || Math.hypot(p.x-b.x,p.y-b.y)>C.igniteRange) return;
    c.lit=true;if(c.plan) p.hp=Math.min(p.maxhp,p.hp+CaveRooms.config[c.dungeon].heal);
    for(const m of w.monsters) if(!m.dead) m.stunUntil=w.t+C.stun;
  }
  function tick(w,p,dt,api){
    const h=w.horde,c=h.cave,s=section(c),alive=w.players.filter(a=>a.caveInput && a.hp>0 && !a.dead);
    c.marks=c.marks.filter(m=>m.until>w.t);
    if(!w.players.length) return;
    if(!alive.length){if(c.altar)FieldRaid.finish(w,c);return 'fallen';}
    if(!alive.includes(p)) p=alive[0];
    if(c.plan) return CaveRooms.tick(w,p,dt,api,alive);
    if(c.phase==='entry' && alive.some(a=>a.x>=s.x+C.entryDepth)) start(w,p,api);
    else if(c.phase==='clear'){
      if(s.kind==='boss' && (w.activeInstance ? p.x>=s.end-1 : alive.some(a=>a.x>=s.end-1))) return 'exit';
      if(alive.some(a=>a.x>=s.end)){
        c.section++;c.phase='entry';c.brazier=null;c.lit=false;
        for(const a of alive) if(a.x<s.end){a.x=s.end+.1;a.y=mid;}
        start(w,p,api);
      }
    }
    if(c.phase!=='fight') return;
    while(c.pending.length && w.t>=c.pending[0].at){
      const wave=c.pending.shift();spawn(w,p,wave.n,false,wave.side);
    }
    if(section(c).kind==='elite' && h.elites && h.active-h.elites<C.escortLow && c.extra<C.extraCap){
      spawn(w,p,C.extraBatch);c.extra+=C.extraBatch;
    }
    bossTick(w,alive,dt);
    if(!h.active && !c.pending.length) clear(w,p);
  }
  function bossTick(w,alive,dt){
    const h=w.horde,c=h.cave;
    if(c.fight){
      const m=h.byId.get(c.bossId);
      if(c.raidBase && m && m.hp>0){   // v2.32b 레이드 보스전 중 늦게 들어온 대원만큼 최대 체력(비율 유지)
        const RR=DATA.raidRules(c.dungeon),n=Math.min(RR.maxPlayers,alive.length);
        if(n>c.raidN){const r=m.hp/m.max;c.raidN=n;m.max=Math.round(c.raidBase*(1+Math.max(0,n-RR.minPlayers)*RR.hpPerExtra));m.hp=Math.max(1,Math.round(m.max*r));}
      }
      while(c.waves<C.thresholds.length && m.hp<=m.max*C.thresholds[c.waves]){
        if(c.dungeon==='mine') CaveRooms.launchCart(w,c.waves);
        if(c.plan) CaveRooms.spawn(w,alive[0],CaveRooms.config[c.dungeon].bossAdds[c.waves]);
        else spawn(w,alive[0],C.adds,false,c.waves?1:-1);
        c.waves++;
      }
      BOSS_PARTS.update(c.fight,alive,dt,c.altar?FieldRaid.partsApi(w,c,c.fight):{
        walk:h.open,face:(m,a)=>{m.face=m.x-m.y<a.x-a.y?1:-1;},
        chase:(m,a,dt)=>{const dx=a.x-m.x,dy=a.y-m.y,d=Math.hypot(dx,dy)||1;
          const x=m.x+dx/d*dt*2,y=m.y+dy/d*dt*2;if(h.open(x,y)){m.x=x;m.y=y;HordeTrial.index(h,m);}},
        hurt:(amount,m,periodic,part,actor)=>HordeTrial.hurt(actor,w,m,amount*C.bossDamage*(c.plan && part?.type==='basic'?CaveRooms.config[c.dungeon].bossBasic:1)*(c.fight.age>DATA.RAID_RULES.enrageSec && CaveRooms.config[c.dungeon]?.kind==='raid'?DATA.RAID_RULES.enrageMul:1)),   // v2.30a 레이드 5분 넘으면 광폭(피해 ×2)
        staggered:m=>m.breakUntil>w.t,roar:()=>{},impact:shapes=>{for(const shape of shapes) h.rings.push({...shape,radius:shape.r,end:w.t+.25});}
      });
    }
  }
  return {reward,begin:start,finish:clear,bossTick,enabled,create,resetFloor,placeActor,section,share,payShare,settle,tick,cover,ignite,mid,restSupply,trueBossScale,
    deeper,depthOf,maxDepth,isDeep,depthHp,depthDamage,templateOf,startDepth:c=>c.startDepth||1};
})();

// Layout randomness is isolated from combat and loot rolls.
window.CaveRooms=(()=>{
  const rooms=DATA.ROOM_TEMPLATE_TABLE={};
  const rows=[
    ['표준 무리방',9,11,26,14,2,18,30],['기둥 회랑방',9,13,25,13,2,18,25],
    ['사방 포위방',11,11,28,12,2,19,25],['좁은 목 봉쇄방',5,15,22,12,2,16,20],
    ['화로 거점방',9,11,18,10,1,15,0],['정예 결전방',11,11,24,13,1,24,25],
    ['보물 매복방',9,9,24,0,1,18,0],['양면 협공 복도',3,18,24,10,1,14,25],
    ['압착 밀벽방',11,12,24,14,1,14,25],['붕괴 교량방',4,18,22,16,1,15,25],
    ['갈림길 전실',13,6,0,0,0,3,100],['층간 쉼터',9,8,0,0,0,8,100],['보스방',13,13,21,2,2,35,100]];
  rows.forEach(([name,width,length,count,initial,waves,seconds,weight],i)=>{
    const id='R'+String(i+1).padStart(2,'0');rooms[id]={id,name,width,length,count,initial,waves,seconds,weight,doors:i===10?3:i===12?1:2};
  });
  const door=(id,count,icons,danger,units={},loot={})=>({id,count,icons,danger,units,loot});
  const pairs=DATA.FORK_PAIR_TABLE={
    P01:[[1,2,3],door('R03',24,'scroll scroll','arrow',{shot:14},{scroll:1,double:true}),door('R05',18,'fire','none')],
    P02:[[1,2,3],door('R06',22,'gear','crown',{elite:2},{gear:'forkForged'}),door('R01',30,'gold','bolt',{hp:.7},{gold:180})],
    P03:[[1,2],door('R02',24,'bag','shield',{armor:4},{east:4}),door('R01',26,'ash','bomb',{bomb:8},{ash:6})],
    P04:[[2,3],door('R07',25,'scroll scroll','bomb crown',{elite:1},{scroll:2,gear:'forkHalf'}),door('R05',20,'fire bag','none',{},{east:2})],
    P05:[[3],door('R03',24,'gear','crown crown',{elite:2,shot:12,power:1.2},{gear:'forkRadiant'}),door('R04',22,'scroll','shield',{armor:3},{scroll:1})],
    P06:[[1,2],door('R03',38,'gold','bolt bolt',{hp:.55},{gold:140}),door('R02',17,'ash gear','shield',{elite:1,heavyElite:true,armor:4},{ash:5,eliteGear:true})],
    P07:[[1,2],door('R02',28,'scroll','arrow',{shot:12},{scroll:1,haste:true}),door('R05',18,'fire','none')],
    P08:[[2,3],door('R07',25,'gear gold','bomb',{bomb:8,elite:1},{chests:2,gold:120,ash:4}),door('R01',22,'scroll bag','shield',{armor:3},{scroll:1,east:2})]
  };
  const config=DATA.DUNGEON_CONFIG_TABLE={cave:{twoHealth:1.60,budget:[105,115,90],art:'cave',melee:'goblin',shooter:'rockGob',elite:'gobChief',bomb:'bomber',boss:'cave',
    center:14.5,lane:5,threshold:1.5,thirdFireOffer:.25,normalCap:2,trapCap:2,tolerance:4,riskGoal:2,heal:72,armorHp:2.5,wideReduction:.45,haste:1.25,hasteTime:20,bossAdds:[10,9],bossBasic:.8,damage:[1.48,1.12,1.2],health:[.96,.88,1.04],bossHp:1.22,blastRadius:2.2,blastDamage:9,bombWind:.7,bombCooldown:4}};
  const themes={
    den:{art:'den',tile:'cave',material:'south',drop:DATA.HORDE_CAVE.drop,extra:.15,gradeShift:.05,melee:'wolf',shooter:'boar',elite:'bigbear',
      kinds:{fast:'wilddog',armor:'boar',bomb:'slime',chant:'wolf'},guard:{melee:9,fast:6,shot:4},
      floors:[{melee:66,fast:20,armor:8,shot:9,elite:2},{melee:68,fast:20,armor:12,shot:12,elite:3},{melee:40,fast:14,armor:8,shot:6,elite:1}],
      props:['gnawed_bones','paw_trail','claw_rock']},
    mine:{art:'mine',tile:'fort',material:'west',extra:.10,gradeShift:.04,melee:'orc',shooter:'orcSpear',elite:'ogre',bossName:'무쇠 오우거',
      kinds:{armor:'ironOrc',bomb:'bomber',siege:'ramcrew'},guard:{melee:9,bomb:4,shot:4,armor:2},
      floors:[{melee:66,bomb:14,shot:18,armor:5,elite:2},{melee:62,bomb:16,shot:25,armor:9,elite:3},{melee:33,bomb:10,shot:14,armor:7,siege:4,elite:1}],
      props:['ore_pile','lantern_post','support_arch'],drop:{normal:{gold:1.5,scroll:.055},elite:{gold:20,scroll:.35,material:.45,ash:.5},room:{gold:0},chest:{gold:25,scroll:.3},boss:{gold:85,scroll:4,material:2}}},
    crypt:{art:'crypt',tile:'crypt',material:'north',extra:.25,gradeShift:.09,melee:'skelSoldier',shooter:'skelarcher',elite:'skelSoldier',bossName:'해골 대장군',
      wraithSlow:.8,wraithDuration:1.5,kinds:{armor:'skelSoldier',ghoul:'ghoul',wraith:'wraith'},guard:{melee:8,ghoul:5,shot:4,wraith:2},
      floors:[{melee:54,ghoul:24,shot:20,armor:5,elite:2},{melee:46,ghoul:24,wraith:10,shot:24,armor:8,elite:3},{melee:26,ghoul:14,wraith:9,shot:13,armor:6,elite:1}],
      props:['coffin_0','candle_stand','broken_statue'],drop:{normal:{gold:2,scroll:.06},elite:{gold:25,scroll:.35,material:.5},room:{gold:0},chest:{gold:45,scroll:.3},boss:{gold:110,scroll:5,material:2}}},
    // v2.27b D2 광역 던전(바깥 땅). 숫자는 처음 값 — 밸런스는 나중에.
    steppe_camp:{name:'검은갈기 약탈 야영굴',kind:'wide',land:'steppe',origin:'steppe',reliefKey:null,level:13,maxDepth:1,wideBudget:[252],
      art:'den',tile:'cave',material:'south',extra:.20,gradeShift:.06,riskGoal:2,melee:'raider',shooter:'raiderSpear',elite:'bison',
      kinds:{fast:'hound',armor:'bison',bomb:'bomber',chant:'raider'},guard:{melee:6,fast:6,shot:4},
      bossName:'약탈대장 질풍기수',bossDef:{from:'den',name:'약탈대장 질풍기수',kind:'raider'},bossHp:1.35,bossAdds:[10,10],
      floors:[{melee:60,fast:20,armor:8,shot:12,elite:2},{melee:60,fast:20,armor:8,shot:12,elite:2},{melee:40,fast:14,armor:8,shot:6,elite:1}],
      props:['gnawed_bones','paw_trail','claw_rock'],
      drop:{normal:{gold:2,scroll:.055},elite:{gold:28,scroll:.4,material:.6,ash:1},room:{gold:0},chest:{gold:40,scroll:.5,ash:1},boss:{gold:220,scroll:4,material:3,ash:3}}},
    plateau_quarry:{name:'옛 난쟁이 대채석장',kind:'wide',land:'plateau',origin:'plateau',reliefKey:null,level:15,maxDepth:2,wideBudget:[264,296],
      art:'mine',tile:'fort',material:'ore',extra:.25,gradeShift:.08,riskGoal:2,melee:'ashBoar',shooter:'ashSlinger',elite:'stoneSpirit',bomb:'powderRunner',
      kinds:{armor:'shellToad',shield:'shellToad',bomb:'powderRunner',giant:'stoneSpirit'},guard:{melee:6,armor:4,shot:5,bomb:2},
      bossName:'채석장 거신 바위주먹',bossDef:{from:'mine',name:'채석장 거신 바위주먹',kind:'stoneSpirit'},bossHp:1.55,bossAdds:[12,12],
      floors:[{melee:60,bomb:10,shot:20,armor:8,elite:2},{melee:60,bomb:10,shot:20,armor:8,elite:2},{melee:33,bomb:8,shot:14,armor:7,elite:1}],
      props:['ore_pile','lantern_post','support_arch'],
      drop:{normal:{gold:2.2,scroll:.055},elite:{gold:32,scroll:.4,material:.6,ash:1},room:{gold:0},chest:{gold:45,scroll:.5,ash:1},boss:{gold:260,scroll:5,material:3,ash:4}}},
    // v2.29a D3a 바깥 땅 던전 6곳(설계_D3_작업지시_안티.md 2-1절). 몹·보스 패턴·그림은 있는 것만. 숫자는 처음 값 — 밸런스는 나중에.
    //   kind: deep(심층, 3·6층 문지기·승강기) / delve(돌파, 문지기 없이 마지막 층 보스) / wide(광역). tier: 장비 티어(1~4).
    desert_pyramid:{name:'파묻힌 태양 피라미드',kind:'deep',land:'desert',origin:'desert',reliefKey:null,level:16,maxDepth:10,tier:2,budget:[95,105,80],
      art:'crypt',tile:'crypt',floor:'sand',material:'stormGlass',extra:.25,gradeShift:.08,riskGoal:2,melee:'sandBandit',shooter:'desertScorpion',elite:'mummy',
      kinds:{fast:'duneJackal',armor:'mummy',runner:'duneJackal',giant:'mummy'},guard:{melee:8,fast:5,shot:4,armor:2},
      bossName:'태양무덤 파라오',bossDef:{from:'crypt',name:'태양무덤 파라오',kind:'mummy'},bossHp:1.45,bossAdds:[10,10],
      floors:[{melee:54,fast:22,shot:20,armor:5,elite:2},{melee:46,fast:24,shot:26,armor:8,elite:3},{melee:26,fast:16,shot:13,armor:6,elite:1}],
      props:['coffin_0','candle_stand','broken_statue'],stripExtras:['runner','giant'],roamRoles:['melee','fast','shot','armor','runner','giant'],
      drop:{normal:{gold:2.2,scroll:.06},elite:{gold:30,scroll:.38,material:.6,ash:1},room:{gold:0},chest:{gold:50,scroll:.4,ash:1},boss:{gold:320,scroll:5,material:3,ash:3}}},
    canyon_gorge:{name:'단층 바람회랑',kind:'delve',land:'canyon',origin:'canyon',reliefKey:null,level:23,maxDepth:4,tier:3,budget:[110,120,95],
      art:'mine',tile:'fort',material:'faultTopaz',extra:.28,gradeShift:.10,riskGoal:2,melee:'canyonBoar',shooter:'cliffQuill',elite:'faultGiant',
      kinds:{fast:'canyonRider',armor:'faultGiant',bomb:'powderRunner'},guard:{melee:9,fast:5,shot:4,armor:2},
      bossName:'단층 파괴자 황옥거인',bossDef:{from:'mine',name:'단층 파괴자 황옥거인',kind:'faultGiant'},bossHp:1.75,bossAdds:[11,11],
      floors:[{melee:66,fast:16,shot:18,armor:5,elite:2},{melee:62,fast:18,shot:25,armor:9,elite:3},{melee:33,fast:10,shot:14,armor:7,elite:1}],
      props:['ore_pile','lantern_post','support_arch'],stripExtras:['fast','armor'],roamRoles:['melee','shot','fast','armor','bomb'],
      drop:{normal:{gold:2.4,scroll:.065},elite:{gold:34,scroll:.4,material:.6,ash:1},room:{gold:0},chest:{gold:55,scroll:.45,ash:1},boss:{gold:340,scroll:6,material:3,ash:4}}},
    // v2.35d 새 땅 1 백염 소금벌 돌파 4층(5티어 백금 첫 장비). 단층 바람회랑 판을 소금 몹으로, 수치는 Lv41에 맞춘 처음 값
    saltflat_mine:{name:'침수된 소금 광갱',kind:'delve',land:'saltflat',origin:'saltflat',reliefKey:null,level:41,maxDepth:4,tier:5,budget:[125,135,105],
      art:'mine',tile:'fort',material:'saltBloom',extra:.3,gradeShift:.12,riskGoal:2,melee:'brineHound',shooter:'saltHarpooner',elite:'wreckBrute',
      kinds:{fast:'brineHound',armor:'brineCrab',shield:'brineCrab',chant:'crystalCaller',giant:'wreckBrute'},guard:{melee:9,fast:5,shot:4,armor:3},
      bossName:'염수갱 감독관 백각거인',bossDef:{from:'mine',name:'염수갱 감독관 백각거인',kind:'wreckBrute'},bossHp:2.3,bossAdds:[12,12],
      floors:[{melee:66,fast:16,shot:18,armor:6,elite:2},{melee:62,fast:18,shot:25,armor:10,elite:3},{melee:34,fast:10,shot:14,armor:8,elite:1}],
      props:['ore_pile','lantern_post','support_arch'],stripExtras:['fast','armor'],roamRoles:['melee','shot','fast','armor','chant'],
      drop:{normal:{gold:4.8,scroll:.08},elite:{gold:58,scroll:.55,material:.7,ash:1},room:{gold:0},chest:{gold:95,scroll:.7,ash:2},boss:{gold:620,scroll:9,material:4,ash:8}}},
    taiga_frostroot:{name:'얼어붙은 세계수 뿌리굴',kind:'wide',land:'taiga',origin:'taiga',reliefKey:null,level:24,maxDepth:2,tier:3,wideBudget:[272,304],legacySite:'frostroot',
      art:'den',tile:'cave',material:'frostResin',extra:.30,gradeShift:.11,riskGoal:2,melee:'snowWolf',shooter:'frostArcher',elite:'frostTroll',
      kinds:{fast:'snowWolf',armor:'frostBear',giant:'frostTroll',charge:'iceStag'},guard:{melee:6,fast:6,shot:4},
      bossName:'뿌리파수 고대 트롤',bossDef:{from:'den',name:'뿌리파수 고대 트롤',kind:'frostTroll'},bossHp:1.85,bossAdds:[12,12],
      floors:[{melee:60,fast:20,armor:8,shot:12,elite:2},{melee:60,fast:20,armor:8,shot:12,elite:2},{melee:40,fast:14,armor:8,shot:6,elite:1}],
      props:['gnawed_bones','paw_trail','claw_rock'],roamRoles:['fast','melee','armor','shot','charge','melee'],
      drop:{normal:{gold:2.6,scroll:.06},elite:{gold:36,scroll:.42,material:.6,ash:1},room:{gold:0},chest:{gold:55,scroll:.5,ash:1},boss:{gold:380,scroll:6,material:3,ash:5}}},
    swamp_sunken:{name:'수몰된 고대 수문 지하도',kind:'deep',land:'swamp',origin:'swamp',reliefKey:null,level:27,maxDepth:9,tier:3,budget:[98,108,84],legacySite:'sunken',
      art:'crypt',tile:'fort',material:'mireAmber',extra:.32,gradeShift:.12,riskGoal:2,melee:'giantMireSlime',shooter:'marshJavelineer',elite:'shellGuard',
      kinds:{armor:'carapaceCrab',shield:'shellGuard',giant:'shellGuard'},guard:{melee:8,shot:5,armor:3},
      bossName:'수문지기 고대 갑각거수',bossDef:{from:'mine',name:'수문지기 고대 갑각거수',kind:'shellGuard'},bossHp:1.70,bossAdds:[12,12],
      floors:[{melee:66,shot:20,armor:8,elite:2},{melee:62,shot:25,armor:12,elite:3},{melee:36,shot:14,armor:9,elite:1}],
      props:['coffin_0','candle_stand','broken_statue'],stripExtras:['shield','giant'],roamRoles:['melee','shot','armor','shield','melee','shot'],
      drop:{normal:{gold:2.8,scroll:.065},elite:{gold:38,scroll:.42,material:.65,ash:1},room:{gold:0},chest:{gold:60,scroll:.5,ash:1},boss:{gold:420,scroll:6,material:4,ash:4}}},
    monolith_vault:{name:'파묻힌 천문 회랑',kind:'deep',land:'monolith',origin:'monolith',reliefKey:null,level:46,maxDepth:10,tier:5,budget:[110,120,96],   // v2.35f 별빛 거석원 심층(안티 설계 1-6)
      art:'crypt',tile:'crypt',material:'starIron',extra:.38,gradeShift:.15,riskGoal:2,melee:'ruinPanther',shooter:'prismCaster',elite:'monolithGolem',
      kinds:{armor:'bronzeSentinel',shield:'bronzeSentinel',fast:'ruinPanther',bomb:'lodestoneOrb',giant:'monolithGolem'},guard:{melee:8,shot:5,armor:3,bomb:2},
      bossName:'태엽 천문관 황동거신',bossDef:{from:'crypt',name:'태엽 천문관 황동거신',kind:'monolithGolem'},bossHp:2.25,bossAdds:[13,13],
      floors:[{melee:52,fast:20,shot:22,armor:6,bomb:6,elite:2},{melee:46,fast:22,shot:26,armor:9,bomb:8,elite:3},{melee:28,fast:14,shot:14,armor:7,bomb:4,elite:1}],
      props:['coffin_0','candle_stand','broken_statue'],stripExtras:['shield','bomb'],roamRoles:['melee','shot','shield','fast','bomb','giant'],
      drop:{normal:{gold:5.4,scroll:.085},elite:{gold:66,scroll:.6,material:.75,ash:1},room:{gold:0},chest:{gold:110,scroll:.75,ash:2},boss:{gold:720,scroll:10,material:5,ash:9}}},
    ice_citadel:{name:'만년빙 거울 성채',kind:'deep',land:'ice',origin:'ice',reliefKey:null,level:32,maxDepth:10,tier:4,budget:[102,112,88],
      art:'crypt',tile:'fort',material:'iceCrystal',extra:.36,gradeShift:.14,riskGoal:2,melee:'frostRider',shooter:'frostArcher',elite:'permafrostShield',
      kinds:{armor:'permafrostShield',shield:'permafrostShield',fast:'iceSlime'},guard:{melee:8,shot:5,armor:3},
      bossName:'거울왕좌의 청빙 군주',bossDef:{from:'crypt',name:'거울왕좌의 청빙 군주',kind:'permafrostShield'},bossHp:1.95,bossAdds:[12,12],
      floors:[{melee:54,fast:20,shot:20,armor:5,elite:2},{melee:46,fast:22,shot:26,armor:8,elite:3},{melee:26,fast:14,shot:13,armor:6,elite:1}],
      props:['coffin_0','candle_stand','broken_statue'],stripExtras:['shield','fast'],roamRoles:['melee','shot','shield','fast','melee','shot'],
      drop:{normal:{gold:3.2,scroll:.07},elite:{gold:44,scroll:.45,material:.7,ash:1},room:{gold:0},chest:{gold:70,scroll:.55,ash:2},boss:{gold:520,scroll:7,material:4,ash:5}}},
    skyridge_bastion:{name:'구름마루 풍차 요새',kind:'wide',land:'skyridge',origin:'skyridge',reliefKey:null,level:52,maxDepth:2,tier:5,wideBudget:[296,324],   // v2.35g 구름마루 광역(안티 설계 1-6)
      art:'mine',tile:'fort',material:'skyPlume',extra:.42,gradeShift:.16,riskGoal:2,melee:'cragIbex',shooter:'stormJavelineer',elite:'tempestRoc',
      kinds:{fast:'galeRider',armor:'bastionWard',shield:'bastionWard',chant:'bastionWard',giant:'tempestRoc'},guard:{melee:7,fast:4,armor:4,shot:5},
      bossName:'폭풍기관장 철날개',bossDef:{from:'mine',name:'폭풍기관장 철날개',kind:'tempestRoc'},bossHp:2.75,bossAdds:[15,15],
      floors:[{melee:58,fast:16,shot:20,armor:8,elite:2},{melee:58,fast:16,shot:20,armor:8,elite:2},{melee:34,fast:10,shot:14,armor:8,elite:1}],
      props:['ore_pile','lantern_post','support_arch'],roamRoles:['fast','shot','armor','melee','chant','giant'],
      drop:{normal:{gold:6.2,scroll:.09},elite:{gold:76,scroll:.65,material:.8,ash:1},room:{gold:0},chest:{gold:125,scroll:.8,ash:2},boss:{gold:840,scroll:11,material:5,ash:10}}},
    // v2.42a 마왕성 2단계(29부): 외성 공성 마당. v2.42b부터 72×48 한 판(OuterSiege가 4단계 흐름을 돌린다). 처음 값
    demon_outer:{name:'마왕성 외성 공성 마당',kind:'siege',land:'siege_camp',origin:'siege_camp',reliefKey:null,level:60,maxDepth:1,tier:6,wideBudget:[300,330],
      art:'mine',tile:'wwest',material:'siegeWedge',extra:.45,gradeShift:.18,riskGoal:2,melee:'chainEnforcer',shooter:'abyssMage',elite:'ironBreaker',
      kinds:{fast:'galeRider',armor:'obsidianGuard',shield:'obsidianGuard',chant:'hexBellringer',giant:'ironBreaker'},guard:{melee:7,fast:3,armor:5,shot:5},
      bossName:'수문장 철갑 집행관',bossDef:{from:'mine',name:'수문장 철갑 집행관',kind:'outerGateLord',phases:DATA.OUTER_GATE_PHASES},bossHp:3.1,bossAdds:[9,14],   // v2.42d 66%·33% 친위 9·14(29부 6-3)
      floors:[{melee:58,fast:12,shot:22,armor:10,elite:2},{melee:58,fast:12,shot:22,armor:10,elite:2},{melee:34,fast:8,shot:14,armor:9,elite:1}],
      props:['ore_pile','lantern_post','support_arch'],roamRoles:['melee','shot','armor','fast','chant','giant'],
      drop:{normal:{gold:7,scroll:.1},elite:{gold:84,scroll:.7,material:.8,ash:1},room:{gold:0},chest:{gold:140,scroll:.85,ash:2},boss:{gold:960,scroll:12,material:4,ash:11}}},
    // v2.44b 마왕성 3단계(31부): 네 날개. 무리·보상 틀은 외성에서 물려받고 맵·흐름은 DemonWings. 처음 값
    ...Object.fromEntries([['north',61,'wraithCaster','wingBoneLord','strandSkeleton','strandArcher'],['west',61,'ironBreaker','wingIronLord','chainEnforcer','abyssMage'],['east',62,'hexBellringer','wingBellLord','chainEnforcer','abyssMage'],['south',62,'obsidianGuard','abyssDevourer','blightBeast','abyssMage']].map(([k,lv,elite,lord,melee,shooter])=>['demon_wing_'+k,{name:'마왕성 '+DATA.DEMON_WINGS[k].name,kind:'siege',land:'siege_camp',origin:'siege_camp',reliefKey:null,level:lv,maxDepth:1,tier:6,wideBudget:[300,330],
      art:'mine',tile:'w'+k,material:'legionSeal',extra:.45,   // v2.44e 날개마다 코덱스 130 바닥·벽(칠흑·청회·재보라·암청록)
     gradeShift:.2,riskGoal:2,melee,shooter,elite,
      kinds:{fast:'galeRider',armor:'obsidianGuard',shield:'obsidianGuard',chant:'hexBellringer',giant:'ironBreaker',bomb:'lodestoneOrb'},guard:{melee:7,fast:3,armor:5,shot:5},
      bossName:DATA.DEMON_WINGS[k].bossName,bossDef:{from:'mine',name:DATA.DEMON_WINGS[k].bossName,kind:lord,phases:DATA.DEMON_WING_PHASES[k]||DATA.OUTER_GATE_PHASES},bossHp:3.2,bossAdds:[16,16],   // v2.44c 북·동 군단장 · v2.44e 주석에 묻혀 있던 bossHp·bossAdds 살림
      floors:[{melee:58,fast:12,shot:22,armor:10,elite:2},{melee:58,fast:12,shot:22,armor:10,elite:2},{melee:34,fast:8,shot:14,armor:9,elite:1}],
      props:['ore_pile','lantern_post','support_arch'],roamRoles:['melee','shot','armor','fast','chant','giant'],
      drop:{normal:{gold:7.4,scroll:.1},elite:{gold:90,scroll:.7,material:.3,ash:1},room:{gold:0},chest:{gold:150,scroll:.85,ash:2},boss:{gold:0,scroll:0,material:0,ash:0}}}])),
    // v2.46b 마왕성 4단계(33부): 내성 회랑. 흐름은 InnerSanctum, 보상은 InnerSanctum.finish. 처음 값
    demon_inner:{name:'마왕성 내성 회랑',kind:'siege',land:'siege_camp',origin:'siege_camp',reliefKey:null,level:63,maxDepth:1,tier:6,wideBudget:[300,330],
      art:'mine',tile:'weast',material:'royalCrest',extra:.4,gradeShift:.22,riskGoal:2,melee:'chainEnforcer',shooter:'abyssMage',elite:'hexBellringer',
      kinds:{fast:'galeRider',armor:'obsidianGuard',shield:'obsidianGuard',chant:'hexBellringer',giant:'ironBreaker',bomb:'lodestoneOrb'},guard:{melee:7,fast:3,armor:5,shot:5},
      bossName:'친위 기사단장 2인조',bossDef:{from:'mine',name:'친위 기사단장 2인조',kind:'innerCaptainBlade',phases:DATA.OUTER_GATE_PHASES},bossHp:3.2,bossAdds:[14,14,14],
      floors:[{melee:58,fast:12,shot:22,armor:12,elite:2},{melee:58,fast:12,shot:22,armor:12,elite:2},{melee:34,fast:8,shot:14,armor:9,elite:1}],
      props:['ore_pile','lantern_post','support_arch'],roamRoles:['armor','melee','shot','armor','chant','melee'],
      drop:{normal:{gold:7.8,scroll:.1},elite:{gold:96,scroll:.7,material:.3,ash:1},room:{gold:0},chest:{gold:160,scroll:.85,ash:2},boss:{gold:0,scroll:0,material:0,ash:0}}},
    // v2.51a 39부 ③ 침공 지휘: 본성 모양 '인간 왕국 성'. 흐름은 HumanKeep. 처음 값
    human_keep:{name:'인간 왕국 성',kind:'siege',land:'siege_camp',origin:'siege_camp',reliefKey:null,level:65,maxDepth:1,tier:7,wideBudget:[240,260],
      art:'mine',tile:'fort',material:'legionSeal',extra:.3,gradeShift:.2,riskGoal:2,melee:'knightSquire',shooter:'knightSquire',elite:'knightWander',
      kinds:{fast:'knightSquire',armor:'knightSquire',shield:'knightSquire',chant:'knightSquire',giant:'knightSquire'},guard:{melee:7,fast:3,armor:5,shot:5},
      bossName:'성주',bossDef:{from:'mine',name:'성주',kind:'knightWander',phases:DATA.OUTER_GATE_PHASES},bossHp:3,bossAdds:[8,8],
      floors:[{melee:58,fast:12,shot:22,armor:12,elite:2},{melee:58,fast:12,shot:22,armor:12,elite:2},{melee:34,fast:8,shot:14,armor:9,elite:1}],
      props:['lantern_post','support_arch'],roamRoles:['melee','shot','armor'],
      drop:{normal:{gold:5,scroll:.05},elite:{gold:60,scroll:.5,material:.3,ash:0},room:{gold:0},chest:{gold:0,scroll:0,ash:0},boss:{gold:0,scroll:0,material:0,ash:0}}},
    // v2.47b 마왕성 5단계(35부): 심연 왕좌의 방. 흐름은 DemonThrone, 보상은 DemonThrone.onBossDown. 7티어 심연 장비. 처음 값
    demon_throne:{name:'심연 왕좌의 방',kind:'siege',land:'siege_camp',origin:'siege_camp',reliefKey:null,level:65,maxDepth:1,tier:7,wideBudget:[240,260],
      art:'mine',tile:'wnorth',material:'abyssCore',extra:.4,gradeShift:.25,riskGoal:2,melee:'chainEnforcer',shooter:'abyssMage',elite:'hexBellringer',
      kinds:{fast:'galeRider',armor:'obsidianGuard',shield:'obsidianGuard',chant:'hexBellringer',giant:'ironBreaker',bomb:'lodestoneOrb'},guard:{melee:7,fast:3,armor:5,shot:5},
      bossName:'칠흑의 마왕',bossDef:{from:'mine',name:'칠흑의 마왕',kind:'demonKing',phases:DATA.OUTER_GATE_PHASES},bossHp:3.2,bossAdds:[12,12,12],
      floors:[{melee:58,fast:12,shot:22,armor:12,elite:2},{melee:58,fast:12,shot:22,armor:12,elite:2},{melee:34,fast:8,shot:14,armor:9,elite:1}],
      props:['ore_pile','lantern_post','support_arch'],roamRoles:['armor','melee','shot','armor','chant','melee'],
      drop:{normal:{gold:8.2,scroll:.1},elite:{gold:100,scroll:.7,material:.25,ash:1},room:{gold:0},chest:{gold:170,scroll:.85,ash:2},boss:{gold:0,scroll:0,material:0,ash:0}}},
    jungle_temple:{name:'고대 밀림 지하 사원',kind:'wide',land:'jungle',origin:'jungle',reliefKey:null,level:35,maxDepth:2,tier:4,wideBudget:[284,316],
      art:'crypt',tile:'crypt',floor:'jungle',material:'venomSap',extra:.40,gradeShift:.15,riskGoal:2,melee:'jungleStalker',shooter:'blowgunner',elite:'thornBrute',
      kinds:{fast:'jungleStalker',armor:'barkShield',shield:'barkShield',giant:'thornBrute',slime:'vineSlime'},guard:{melee:6,armor:4,shot:5},
      bossName:'밀림 사원 수호거수',bossDef:{from:'cave',name:'밀림 사원 수호거수',kind:'thornBrute'},bossHp:2.25,bossAdds:[14,14],
      floors:[{melee:60,fast:10,shot:20,armor:8,elite:2},{melee:60,fast:10,shot:20,armor:8,elite:2},{melee:33,fast:8,shot:14,armor:7,elite:1}],
      props:['coffin_0','candle_stand','broken_statue'],roamRoles:['fast','shot','armor','melee','slime','giant'],
      drop:{normal:{gold:4.2,scroll:.07},elite:{gold:50,scroll:.48,material:.7,ash:1},room:{gold:0},chest:{gold:80,scroll:.6,ash:2},boss:{gold:600,scroll:8,material:4,ash:6}}},
    // v2.30a D4a 레이드(안티 D4 지시서 2-3절): 8~12명 한 방, 2층(전초 → 보스 전당). 옛 용광로 입구 자리. 보스 체력은 8명 기준(넘는 1명마다 +12%). 처음 값
    waste_smelter:{name:'무쇠 용광로',kind:'raid',land:'waste',origin:'waste',reliefKey:null,level:22,maxDepth:2,tier:3,budget:[110,120,100],legacySite:'smelter',
      art:'mine',tile:'fort',material:'blackIron',extra:.5,gradeShift:.10,riskGoal:2,melee:'ironOrc',shooter:'orcSpear',elite:'ironShielder',
      kinds:{fast:'chainRider',armor:'ironShielder',shield:'ironShielder',bomb:'powderRunner'},guard:{melee:10,fast:6,shot:5,armor:3},
      bossName:'용광로 군주 철혈거인',bossDef:{from:'mine',name:'용광로 군주 철혈거인',kind:'ironShielder',phases:DATA.RAID_BOSS_PHASES.waste_smelter},bossHp:4.8,bossAdds:[10,10],
      floors:[{melee:70,fast:16,shot:18,armor:6,elite:3},{melee:70,fast:16,shot:18,armor:6,elite:3},{melee:40,fast:10,shot:14,armor:8,elite:2}],
      props:['ore_pile','lantern_post','support_arch'],stripExtras:['fast','shield'],roamRoles:['melee','shot','fast','armor','bomb'],
      drop:{normal:{gold:2.6,scroll:.07},elite:{gold:40,scroll:.45,material:.7,ash:1},room:{gold:0},chest:{gold:70,scroll:.6,ash:2},boss:{gold:650,scroll:8,material:4,ash:8}}},
    // v2.30b D4b 레이드 2종(안티 지시서 2-3절 표 · 처음 값). 입구는 땅의 raidSite. 4티어 레이드급(칼데라 벼린/빛 반반, 제단 빛 확정)
    volcano_caldera:{name:'화산 칼데라',kind:'raid',land:'volcano',origin:'volcano',reliefKey:null,level:30,maxDepth:2,tier:4,budget:[120,120,100],raidTable:'raidBossHi',
      art:'cave',tile:'cave',material:'whiteSulfur',extra:.5,gradeShift:.12,riskGoal:2,melee:'emberGhoul',shooter:'cinderCaster',elite:'obsidianShield',
      kinds:{armor:'obsidianShield',shield:'obsidianShield',bomb:'sulfurBomber'},guard:{melee:10,shot:5,armor:3,bomb:3},
      bossName:'칼데라 심장 흑요거수',bossDef:{from:'crypt',name:'칼데라 심장 흑요거수',kind:'obsidianShield',phases:DATA.RAID_BOSS_PHASES.volcano_caldera},bossHp:5.8,bossAdds:[12,12],
      floors:[{melee:72,shot:20,armor:8,bomb:12,elite:3},{melee:72,shot:20,armor:8,bomb:12,elite:3},{melee:40,shot:14,armor:8,bomb:8,elite:2}],
      props:['gnawed_bones','claw_rock','broken_statue'],stripExtras:['shield','bomb'],roamRoles:['melee','shot','armor','bomb'],
      drop:{normal:{gold:3,scroll:.075},elite:{gold:46,scroll:.5,material:.7,ash:1},room:{gold:0},chest:{gold:80,scroll:.65,ash:2},boss:{gold:900,scroll:10,material:4,ash:10}}},
    jungle_altar:{name:'밀림 제단',kind:'raid',land:'jungle',origin:'jungle',reliefKey:null,level:38,maxDepth:2,tier:4,budget:[130,130,110],raidTable:'raidBossTop',
      art:'crypt',tile:'crypt',floor:'jungle',material:'venomSap',extra:.5,gradeShift:.15,riskGoal:2,melee:'jungleStalker',shooter:'blowgunner',elite:'thornBrute',
      kinds:{fast:'jungleStalker',armor:'barkShield',shield:'barkShield',giant:'thornBrute',slime:'vineSlime'},guard:{melee:8,fast:4,armor:4,shot:5},
      bossName:'고대 제단 군주 가시왕',bossDef:{from:'cave',name:'고대 제단 군주 가시왕',kind:'thornBrute',phases:DATA.RAID_BOSS_PHASES.jungle_altar},bossHp:7.2,bossAdds:[12,14],
      floors:[{melee:66,fast:12,shot:22,armor:10,elite:3},{melee:66,fast:12,shot:22,armor:10,elite:3},{melee:36,fast:8,shot:14,armor:8,elite:2}],
      props:['coffin_0','candle_stand','broken_statue'],roamRoles:['fast','shot','armor','melee','slime','giant'],
      drop:{normal:{gold:4.6,scroll:.08},elite:{gold:56,scroll:.55,material:.75,ash:1},room:{gold:0},chest:{gold:90,scroll:.7,ash:2},boss:{gold:1250,scroll:12,material:5,ash:12}}}
  };
  // v2.35b 필드 레이드 1차: 밀림 제단을 바탕으로 한 원형 제단 섬 한 판(FieldRaid가 수호자 넷·중앙 보스를 돌린다). 성좌거신 처치 뒤 열림
  const field=DATA.FIELD_RAID;
  themes.four_altar={...themes.jungle_altar,name:DATA.WORLD_REGIONS.lost.altarSite.name,land:'lost',origin:'lost',level:field.level,tier:field.tier,damage:field.damage,maxDepth:1,after:null,legacySite:'altarSite',field:true,material:'sealCore',
    melee:'ruinPanther',shooter:'prismCaster',elite:'monolithGolem',
    kinds:{fast:'galeRider',armor:'bastionWard',shield:'bastionWard',bomb:'lodestoneOrb',giant:'monolithGolem',slime:'vineSlime'},
    raidRules:field.raidRules,bossName:field.boss.name,bossHp:field.bossHp,bossAdds:[0,0],
    bossDef:{from:'cave',name:field.boss.name,kind:field.boss.kind,deferDamageCap:field.deferDamageCap,phases:DATA.RAID_BOSS_PHASES.four_altar},
    drop:field.drop};
  const devices=DATA.HORDE_ROOM_DEVICES={
    powder:{hits:2,fuse:.7,radius:3,splash:.45,hurt:12,shield:8,broken:10,armor:.65,exposed:1.25,regen:12,ash:[1,2],oreChance:.5,gold:15},
    cart:{warn:1,travel:1.4,reach:.85,hurt:18},
    bone:{chance:.5,delay:5,hp:.4},urn:{hits:2,splash:.25},stone:{health:6,bonus:.1,stun:3,radius:3}
  };
  for(const [key,theme] of Object.entries(themes))config[key]={...config.cave,...theme};
  for(const [key,shapes] of Object.entries({cave:['maze','strip','maze'],mine:['strip','plaza','plaza'],crypt:['maze','plaza','maze'],den:['nest','nest','plaza'],steppe_camp:['expanse','expanse','expanse'],plateau_quarry:['warren','warren','warren'],
    desert_pyramid:['maze','strip','plaza'],canyon_gorge:['strip','strip','plaza'],taiga_frostroot:['warren','warren','warren'],swamp_sunken:['maze','plaza','maze'],ice_citadel:['strip','plaza','maze'],human_keep:['keep','keep','keep'],jungle_temple:['expanse','expanse','expanse'],demon_outer:['siege','siege','siege'],demon_wing_north:['wing','wing','wing'],demon_wing_west:['wing','wing','wing'],demon_wing_east:['wing','wing','wing'],demon_wing_south:['wing','wing','wing'],demon_inner:['inner','inner','inner'],demon_throne:['throne','throne','throne'],waste_smelter:['strip','plaza','plaza'],volcano_caldera:['strip','plaza','plaza'],jungle_altar:['plaza','plaza','plaza'],saltflat_mine:['strip','strip','plaza'],four_altar:['altar','altar','altar'],monolith_vault:['strip','plaza','maze'],skyridge_bastion:['expanse','expanse','expanse']}))config[key].floorShapes=shapes;
  // v2.53a 40부: 던전 데이터(DUNGEON_MAPS)에 최소 층이 있으면 늘린다(형: 최소 4층)
  if(!window.RP_OLD_DUNGEONS)for(const [k,d] of Object.entries(window.DUNGEON_MAPS?.dungeons||{}))if(config[k] && d.floors){config[k].maxDepth=Math.max(config[k].maxDepth||3,d.floors);if(d.layered)config[k].layered=true;}
  config.cave.kinds={armor:'scrapGob',bomb:'bomber',chant:'gobDrummer'};
  Object.assign(config.mine.kinds,{shield:'orcShield',chant:'orcHorn'});
  Object.assign(config.crypt.kinds,{runner:'paleGhoul',chant:'wraithCaster',bomb:'soulJar',giant:'graveGiant'});
  Object.assign(config.den.kinds,{bomb:'venomSlime',chant:'silverWolf'});config.den.shooter='quillboar';
  config.mine.stripExtras=['shield','chant'];
  config.crypt.stripExtras=['runner','chant','bomb','giant'];
  config.cave.roamRoles=['melee','shot','chant','bomb','armor'];
  config.mine.roamRoles=['melee','shot','shield','bomb','chant','siege'];
  config.crypt.roamRoles=['melee','shot','runner','bomb','chant','giant'];
  config.den.roamRoles=['fast','chant','bomb','shot'];
  DATA.WIDE_DUNGEON_BY_LAND={steppe:'steppe_camp',plateau:'plateau_quarry',taiga:'taiga_frostroot',jungle:'jungle_temple',skyridge:'skyridge_bastion'};   // v2.35g
    // v2.27c 땅별 광역 던전 (v2.29a 설림·밀림)
  DATA.DEEP_DUNGEON_BY_LAND={basin:'crypt',desert:'desert_pyramid',swamp:'swamp_sunken',ice:'ice_citadel',monolith:'monolith_vault'};   // v2.35f 천문 회랑
    // v2.29a 땅별 심층 던전
  DATA.DELVE_DUNGEON_BY_LAND={canyon:'canyon_gorge',saltflat:'saltflat_mine'};   // v2.35d 소금 광갱   // v2.29a 분지 밖 돌파 던전(분지는 굴·광산·묘지·소굴 그대로)
  for(const k of ['cave','den','mine','crypt'])config[k].tier=1;
  config.steppe_camp.tier=config.plateau_quarry.tier=2;config.plateau_quarry.legacySite='quarry';
  config.steppe_camp.roamRoles=['fast','melee','shot','fast','armor','melee'];
  config.plateau_quarry.roamRoles=['melee','shot','armor','melee','bomb','shot'];
  DATA.HORDE_DUNGEONS=config;
  // Slot and floor eligibility belongs with the authored room data.
  for(const [id,slots] of Object.entries({R01:[1,2],R02:[1,2,3],R03:[1,2],R04:[1,2],R05:[2],R06:[2,3,4],
    R07:[2],R08:[3],R09:[3],R10:[3],R11:['fork'],R12:['rest'],R13:[4]})){
    rooms[id].slots=slots;rooms[id].floors=id==='R12'?[1,2]:id==='R13'?[3]:[1,2,3];
  }
  const pools=DATA.FLOOR_SPAWN_POOL_TABLE={cave:[
    {melee:78,shot:20,armor:5,elite:2,initial:.55,gap:2.5},
    {melee:77,shot:26,armor:9,elite:3,initial:.50,gap:2.2},
    {melee:42,shot:18,armor:8,elite:1,initial:.50,gap:2}
  ]};
  for(const [key,theme] of Object.entries(themes))pools[key]=theme.floors.map((row,i)=>({...row,initial:pools.cave[i].initial,gap:pools.cave[i].gap}));
  const traps=DATA.BREAKTHROUGH_TRAP_TABLE={
    R08:{limit:14,period:3,alarms:3,batch:6,barriers:[6,12,17],hits:3,target:4},
    R09:{limit:12.5,period:1.5,damage:9,step:2.5,minWidth:2,target:4},
    R10:{limit:15,period:3,warn:1.5,damage:24,lock:.3,chunk:3,sections:5,barrels:[6,12],hits:2,splash:.45,radius:3,target:2}
  };
  DATA.DUNGEON_DROP_GRADE_TABLE={raidBoss:[0,.6,.4],raidBossHi:[0,.5,.5],raidBossTop:[0,0,1],caveBoss:[.30,.58,.12],riskBoss:[0,.75,.25],forkForged:[0,.85,.15],forkRadiant:[0,.65,.35],forkHalf:[.30,.16,.04],forkElite:[.20,.08,.02],wideChest:[.12,.12,.04]};
  for(const [dungeon,cfg] of Object.entries(themes)){
    for(const source of ['riskBoss','forkForged','forkRadiant']){
      const [rough,forged,radiant]=DATA.DUNGEON_DROP_GRADE_TABLE[source];
      DATA.DUNGEON_DROP_GRADE_TABLE[dungeon+'.'+source]=[rough,forged-cfg.gradeShift,radiant+cfg.gradeShift];
    }
  }
  function shuffle(list,rng){
    const copy=list.slice();
    for(let i=copy.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}
    return copy;
  }
  function weighted(list,rng){
    let n=rng()*list.reduce((sum,id)=>sum+rooms[id].weight,0);
    return list.find(id=>(n-=rooms[id].weight)<0)||list.at(-1);
  }
  function assemble(dungeon,seed){
    const cfg=config[dungeon],rng=GameRandom.randomFor(dungeon+':'+(seed>>>0));
    // Reject whole candidates so every combination of the two doors remains legal.
    const fireOffer=rng()<cfg.thirdFireOffer;
    for(;;){
      const floors=[],used={},seen=new Set(),taken=[];
      for(let f=1;f<=cfg.budget.length;f++){
        const first=weighted(Object.keys(rooms).filter(id=>rooms[id].slots.includes(1) && id!==floors.at(-1)?.first && (used[id]||0)<cfg.normalCap),rng);
        if(!first) break;
        used[first]=(used[first]||0)+1;
        const eligible=Object.keys(pairs).filter(k=>!seen.has(k) && pairs[k][0].includes(f) &&
          (f!==3 || pairs[k].slice(1).some(d=>d.id==='R05')===fireOffer) &&
          pairs[k].slice(1).every(d=>d.id!==first && (used[d.id]||0)<cfg.normalCap));
        if(!eligible.length) break;
        const pair=shuffle(eligible,rng)[0],doors=pairs[pair].slice(1);seen.add(pair);
        for(const id of new Set(doors.map(d=>d.id))) if(id<='R04') used[id]=(used[id]||0)+1;
        const options=[f===3?'R06':'R02',...Object.keys(traps).filter(id=>taken.length<cfg.trapCap && !taken.includes(id))]
          .filter(id=>!doors.some(d=>d.id===id) && (used[id]||0)<cfg.normalCap);
        if(!options.length) break;
        const third=weighted(options,rng),last=f===3?'R13':'R06';
        if(traps[third]) taken.push(third);else used[third]=(used[third]||0)+1;
        const delta=doors.map(d=>cfg.budget[f-1]-rooms[first].count-d.count-rooms[third].count-rooms[last].count);
        const adjust=n=>Math.abs(n)>cfg.tolerance?Math.round(n/2):0,common=Math.max(-rooms[first].count+rooms[first].initial,Math.min(...delta.map(adjust)));
        const details=Array.from({length:6},()=>({holes:shuffle([0,1,2,3,4,5],rng).slice(0,3+Math.floor(rng()*2)),preset:Math.floor(rng()*2)}));
        floors.push({first,pair,third,last,firstCount:rooms[first].count+common,thirdCounts:delta.map(n=>rooms[third].count+(themes[dungeon]?n:2*adjust(n))-common),details});
      }
      if(floors.length===cfg.budget.length) return floors;
    }
  }
  function layout(c){
    const cfg=config[c.dungeon],f=c.plan[c.floor-1],center=cfg.center;
    const ids=[f.first,'R11',null,f.third,f.last,...(c.floor<3?['R12']:[])];
    const lanes=[center-cfg.lane,center+cfg.lane];
    const depth=id=>id?rooms[id].length:13;
    let bottom=ids.reduce((n,id)=>n+depth(id),3);
    // Long strip presets have unused margins. Crop only blank rows and columns.
    const originalWidth=Math.ceil(center*2),trim=Math.max(0,bottom+2+23-96);
    bottom-=Math.min(2,trim);
    const height=bottom+2-Math.max(0,trim-2),width=Math.min(originalWidth,96-height),tiles=Array.from({length:height},()=>Array(width));
    const sections=ids.map((id,i)=>{
      const length=depth(id),top=bottom-length;
      const s={...f.details[i],id,room:i,top,bottom,center,x:center-4.5,end:top,kind:id==='R11'?'fork':id==='R12'?'rest':id==='R13'?'boss':'pack',
        count:i===0?f.firstCount:rooms[id]?.count||0};
      for(let y=top;y<bottom;y++) for(let x=0;x<width;x++){
        const dx=Math.abs(x+.5-center),z=bottom-y-.5;
        let open=id?dx<rooms[id].width/2+.01:lanes.some(cx=>Math.abs(x+.5-cx)<4);
        if(id==='R04' && z>3 && z<length-2) open=dx<=1;
        if(id==='R02' && [4,8].includes(Math.floor(z)) && x===Math.floor(center)+(s.preset?1:-1)) open=false;
        if(id==='R08' && [5,11].includes(Math.floor(z)) && x===Math.floor(center)-1) open=false;
        if(id==='R10') open=z>length-5?dx<=3:x>=Math.floor(center)-1 && x<Math.floor(center)+3;
        if(i===2){
          const side=Number(x+.5>center),choice=pairs[f.pair][side+1],offset=Math.abs(x+.5-lanes[side]);
          if(choice.id==='R04' && z>2 && z<length-3) open=offset<=1;
          if(choice.id==='R02' && [4,8].includes(Math.floor(z)) && x===Math.floor(lanes[side])+(s.preset?1:-1)) open=false;
          if(z>length-3)open=dx<=cfg.lane+2;
        }
        if(open) tiles[y][x]='tfloor';
      }
      encircle(s);bottom=top;return s;
    });
    return {shape:'strip',freeRoam:false,bossGate:null,sections,tiles,width,height,entry:[center,sections[0].bottom-.5],stairs:[center,bottom+.5],lanes,maze:true};
  }
  function reset(w,c,skip){
    const shape=c.forceShape || (window.DungeonBuild?.planFor(c)?'built':config[c.dungeon].floorShapes[c.floor-1]);   // v2.52a 40부: 데이터가 있는 던전은 조립한 큰 층
    c.map=shape==='strip'?layout(c):CaveGround.layout(c,shape);
    if(!c.map.freeRoam)distribute(c,true);
    c.section=skip && !c.map.freeRoam?c.map.sections.length-1:0;
    Object.assign(c,{phase:'entry',pending:[],marks:[],fight:null,brazier:null,objects:[],lit:false,burst:null,carts:[],flashes:[]});
    const s=HordeCave.section(c);
    for(const a of w.players.filter(a=>a.caveInput)) Object.assign(a,{x:s.center,y:s.bottom-.5});
    if(c.map.freeRoam)CaveGround.reset(w,c,skip);
    w.horde.shots=Array.from({length:DATA.HORDE.shot.slots},()=>({phase:null,last:-Infinity}));
    w.horde.shotTile=(x,y)=>c.map.tiles[y]?.[x]==='tfloor';w.horde.hurt=HordeTrial.hurt;
  }
  function open(c,x,y){
    if(c.map.freeRoam)return c.map.tiles[Math.floor(y)]?.[Math.floor(x)]==='tfloor' && !c.lockedTiles.has(Math.floor(y)*c.map.width+Math.floor(x));
    const s=HordeCave.section(c);
    if(!s || c.map.tiles[Math.floor(y)]?.[Math.floor(x)]!=='tfloor' || y>=s.bottom) return false;
    if(s.kind==='fork' && y<s.top+1) return y>=s.top-config[c.dungeon].threshold-.5 && c.map.lanes.some(cx=>Math.abs(cx-x)<1.4);
    if(y<s.top-(c.phase==='clear'?1:0)) return false;
    if(s.door && y>s.top+3 && Math.abs(s.center-x)>=4) return false;
    if(s.id==='R08' && c.objects.some(o=>o.kind==='bar' && o.hp>0 && y<o.y-.3)) return false;
    if(s.id==='R09' && c.phase==='fight' && Math.abs(s.center-x)>c.wallWidth/2) return false;
    return s.id!=='R10' || y<=s.bottom-(c.collapsed||0)*traps.R10.chunk;
  }
  function choose(c,side){
    const plan=c.plan[c.floor-1],d=pairs[plan.pair][side+1],s=c.map.sections[2];
    Object.assign(s,{door:d,side,id:d.id,count:d.count,center:c.map.lanes[side]});
    encircle(s);c.choices[c.floor-1]=side;c.map.sections[3].count=plan.thirdCounts[side];distribute(c,false);
  }
  function pit(s,n){
    const length=s.bottom-s.top,offset=Math.min(2.8,(rooms[s.id].width-1)/2);
    if((s.id==='R03' || s.id==='R07' || s.id==='R02') && n>=4){
      return {x:s.center,y:n===4?s.top+1.5:s.bottom-1.5};
    }
    return {x:s.center+(n%2?offset:-offset),y:s.bottom-(Math.floor(n/2)+1)*length/4};
  }
  function encircle(s){
    // Four-face ambushes always activate a hole on each face. The two lateral
    // choices still come from the room's seeded preset.
    if(s.id==='R03' || s.id==='R07'){
      s.holes=[s.holes.find(n=>n<4 && n%2===0)??0,s.holes.find(n=>n<4 && n%2===1)??1,4,5];
    }
  }
  const roleKeys=['elite','armor','shot'];
  function required(s,floor){
    if(s.door)return s.door.units;
    if(s.id==='R09')return {armor:3,shot:6};
    if(s.id==='R10')return {armor:5,shot:6};
    if(s.id==='R06')return {elite:floor===2?2:1};
    return {};
  }
  function flexible(s){return !s.door && !['R09','R10','R13'].includes(s.id);}
  function roster(c,s,n){
    if(themes[c.dungeon]){
      const offset=c.map.sections.slice(0,c.section).reduce((total,room)=>total+room.count,0);
      const roles=(s.roster||c.floorRoles.slice(offset,offset+n)).slice();
      // 띠형 지정 병종 수를 지키고 일반 근접 자리 일부에만 새 병종을 배치한다.
      const extras=config[c.dungeon].stripExtras;
      if (extras) {
        let melee=0;
        for (const [i,role] of roles.entries()) {
          if (role==='melee' && ++melee%4===0)
            roles[i]=extras[(c.section+melee/4-1)%extras.length];
        }
      }
      return roles;
    }
    const counts=Object.assign({},required(s,c.floor),s.assigned),roles=[];
    for(const key of ['elite','armor','shot','bomb'])for(let i=0;i<(counts[key]||0) && roles.length<n;i++)roles.push(key);
    while(roles.length<n)roles.push('melee');
    if(s.id==='R10')return roles.filter(k=>k!=='shot').concat(roles.filter(k=>k==='shot'));
    return roles;
  }
  // Both sides share the first fight. Reserve the larger fixed demand of the two
  // doors, then distribute remaining floor roles when a player crosses a sill.
  function distribute(c,first){
    const theme=themes[c.dungeon];
    if(theme){
      const sections=c.map.sections,plan=c.plan[c.floor-1],last=sections[4],third=sections[3];
      const preferred=s=>{
        const units=required(s,c.floor);
        return {...units,bomb:c.dungeon==='crypt'?0:units.bomb,ghoul:c.dungeon==='crypt'?units.bomb:0};
      };
      // Reserve scarce roles before filling rooms from the shuffled deck. Both doors
      // share the same first pack, and only the chosen branch consumes the reserve.
      function take(deck,units){
        const group=[];
        for(const key of ['elite','armor','shot','bomb','ghoul']){
          for(let i=0;i<(units[key]||0);i++){
            const index=deck.indexOf(key);
            if(index<0)break;
            group.push(...deck.splice(index,1));
          }
        }
        return group;
      }
      if(first){
        const deck=row=>shuffle(Object.entries(row).flatMap(([role,n])=>Array(n).fill(role)),GameRandom.randomFor(c.dungeon+':'+c.seed+':'+c.floor));
        c.floorRoles=deck(theme.floors[c.floor-1]);c.guards=deck(theme.guard);
        const remaining=c.floorRoles.slice(),reserve={};
        for(const door of pairs[plan.pair].slice(1)){
          for(const [role,n] of Object.entries(preferred({door})))reserve[role]=Math.max(reserve[role]||0,n||0);
        }
        const fixed=take(remaining,preferred(last)).concat(take(remaining,reserve),take(remaining,preferred(third)));
        remaining.push(...fixed);
        sections[0].roster=remaining.splice(0,sections[0].count);c.remainingRoles=remaining;
      }else{
        const remaining=c.remainingRoles.slice(),door=sections[2];
        last.roster=take(remaining,preferred(last));
        door.roster=take(remaining,preferred(door));
        third.roster=take(remaining,preferred(third));
        for(const s of [door,third,last])if(s.id!=='R13')s.roster.push(...remaining.splice(0,s.count-s.roster.length));
      }
      return;
    }
    const pool=pools[c.dungeon][c.floor-1],f=c.plan[c.floor-1],sections=c.map.sections;
    const third=sections[3],last=sections[4],doors=pairs[f.pair].slice(1);
    const targets=first?[sections[0]]:[third,last].filter(v=>v.id!=='R13');
    for(const s of targets)s.assigned={...required(s,c.floor)};
    for(const key of roleKeys){
      let need;
      if(first){
        const reserved=Math.max(...doors.map(d=>d.units[key]||0))+(required(third,c.floor)[key]||0)+(last.id==='R13'?0:required(last,c.floor)[key]||0);
        need=Math.max(0,Math.min(pool[key]-reserved,Math.round(pool[key]*sections[0].count/(pool.melee+pool.armor+pool.shot+pool.elite))));
      }else{
        need=pool[key]-(sections[0].assigned?.[key]||0)-(sections[2].door.units[key]||0);
        for(const s of targets)need-=s.assigned[key]||0;
      }
      const slots=targets.filter(flexible);
      for(const [i,s] of slots.entries()){
        const roomLeft=s.count-Object.values(s.assigned).reduce((a,b)=>a+b,0);
        const take=Math.max(0,Math.min(roomLeft,Math.round(need/(slots.length-i))));
        s.assigned[key]=(s.assigned[key]||0)+take;need-=take;
      }
    }
  }
  function spawn(w,p,n,roles=null,hole=null){
    const h=w.horde,c=h.cave,s=HordeCave.section(c),cfg=config[c.dungeon];
    n=Math.min(n,(c.map.cap || 46)-h.active);
    if(n<=0)return null;
    for(let i=0;i<n;i++){
      const role=roles?.shift()||(s.kind==='boss' && cfg.guard?c.guards?.shift():null)||'melee';
      const elite=role==='elite',armor=role==='armor'||role==='shield'||elite && s.door?.units.heavyElite;
      HordeTrial.spawn(p,w,1,elite);
      const m=w.monsters.at(-1),kind=cfg.kinds?.[role] || (elite?cfg.elite:role==='shot'?cfg.shooter:role==='bomb' && DATA.MONSTERS[cfg.bomb]?cfg.bomb:cfg.melee);
      const d=HordeTrial.grade((kind==='bomber'?DATA.HORDE_BOMBER:HordeTrial.monsterDef(kind))||DATA.DUNGEON_ADD_BASE[kind],cfg.level||DATA.HORDE_CAVE.level,elite,i),u=s.door?.units;
      const tune=DATA.WORLD_REGIONS.basin.wideHorde.tune;
      d.hp=Math.max(1,Math.round(d.hp*(elite?tune.eliteHp*DATA.HORDE_CAVE.eliteHp:tune.hp)*cfg.health[c.floor-1]*(armor?cfg.armorHp:1)*(u?.hp||1)*HordeCave.depthHp(c)));
      if(cfg.twoHealth && HordeTrial.twoEnabled(p))d.hp=Math.round(d.hp*cfg.twoHealth);
      const origin=c.map.freeRoam && (typeof hole==='object' && hole || s.kind!=='boss' && p);
      const at=origin?{x:origin.x,y:origin.y}:pit(s,hole==null?s.holes[m.serial%s.holes.length]:s.holes[(hole+i)%s.holes.length]);
      if(s.id==='R10' && role==='shot') at.y=s.top+2;
      if(c.map.tiles[Math.floor(at.y)]?.[Math.floor(at.x)]!=='tfloor' || s.door && Math.abs(at.x-s.center)>=3.5) at.x=s.center;
      if(s.id==='R08' && role!=='melee')at.x=s.center;
      Object.assign(m,at,{kind,d,hp:d.hp,max:d.hp,armor,role:role==='shot'?'shooter':role,rangeMove:1,shotReady:w.t,hordeOpen:h.open,prisonMove:true,attackMul:elite?u?.power||1:1});
      m.baseSpeed=m.roomSpeed=d.hordeSpd||1;
      if(role==='ghoul')m.baseSpeed=m.roomSpeed=d.spd/DATA.MONSTERS.skelSoldier.spd;
      if(role==='wraith' && !c.map.freeRoam){
        const half=Math.min(rooms[s.id].width/2,s.door?3.5:Infinity);
        m.hordeOpen=(x,y)=>Math.abs(x-s.center)<half && y>=s.top && y<s.bottom;
      }
      HordeTrial.index(h,m);
    }
    return w.monsters.at(-1);
  }
  const object=(s,kind,z,hp)=>({kind,x:s.center,y:s.bottom-z,hp,max:hp});
  function placeDevices(w,s){
    const c=w.horde.cave;
    c.sealed=false;c.carts=[];c.flashes=[];
    if(!s.count)return;
    const boss=s.kind==='boss',depth=s.bottom-s.top;
    function put(kind,dx,z,hp){
      const o=object(s,kind,z,hp);o.x+=dx;
      if(!c.map.tiles[Math.floor(o.y)]?.[Math.floor(o.x)])o.x=s.center;
      c.objects.push(o);return o;
    }
    if(c.dungeon==='mine'){
      const offsets=boss?[[-3,3],[3,3],[-3,depth-3],[3,depth-3]]:[[0,3],[1,depth-3],...(!s.preset?[]:[[-1,depth/2]])];
      for(const [dx,z] of offsets)put('powder',dx,z,devices.powder.hits);
      if(c.floor<config.mine.budget.length && s.room===0){const barrel=c.objects[1];put('vein',barrel.x-s.center,depth-2,0).intact=true;}
    }else if(c.dungeon==='crypt'){
      if(!boss)put('urn',0,depth-2,devices.urn.hits);
      if(boss){
        const hp=Math.round(HordeTrial.grade(DATA.MONSTERS.skelSoldier,DATA.HORDE_CAVE.level,false,0).hp*
          DATA.WORLD_REGIONS.basin.wideHorde.tune.hp*config.crypt.health[c.floor-1]*devices.stone.health*HordeCave.depthHp(c));   // v2.26h 안티 검토 12: 심층 깊이 체력
        for(const [dx,z] of [[0,depth-2],[-3,depth/2],[3,depth/2]])put('stone',dx,z+(dx?0:1),hp);
      }
    }
  }
  function leaveBones(w,m){
    const c=w.horde.cave,boss=HordeCave.section(c).kind==='boss';
    if(c.sealed || m.boss || m.revived || m.endlessSpawn || !['melee','shooter'].includes(m.role) ||
       boss && !c.objects.some(o=>o.kind==='stone' && o.hp) || w.rng()>=devices.bone.chance)return;
    c.objects.push({kind:'bone',x:m.x,y:m.y,hp:1,groupTag:m.groupTag,role:m.role==='shooter'?'shot':'melee',at:w.t+devices.bone.delay});
  }
  function checkClear(w,p){
    const c=w.horde.cave;
    if(c.map.freeRoam && HordeCave.section(c).kind!=='boss')return;
    if(c.phase==='fight' && !w.horde.active && !c.pending.length &&
      !c.objects.some(o=>o.hp && ['goal','chest','bone'].includes(o.kind)))HordeCave.finish(w,p);
  }
  function flash(c,w,o,r,color){c.flashes.push({x:o.x,y:o.y,r,color,at:w.t});}
  function shatter(w,p,o){
    const c=w.horde.cave;
    if(o.kind==='powder'){o.at=w.t+devices.powder.fuse;o.actorId=p.id;return;}
    if(o.kind==='bone'){flash(c,w,o,1,'#c49af5');checkClear(w,p);return;}
    if(o.kind!=='urn' && o.kind!=='stone')return;
    if(o.kind==='urn'){
      c.sealed=true;
      for(const b of c.objects)if(b.kind==='bone' && b.hp){b.hp=0;flash(c,w,b,1,'#92e8de');}
    }
    flash(c,w,o,devices.stone.radius,'#b593f1');
    for(const m of w.monsters.slice()){
      if(m.dead)continue;
      if(o.kind==='urn')HordeTrial.hit(p,w,m,m.max*devices.urn.splash,false,{},null,true);
      else if(m.boss)m.breakUntil=w.t+devices.stone.stun;
      else if(Math.hypot(o.x-m.x,o.y-m.y)<=devices.stone.radius)HordeTrial.hit(p,w,m,m.hp+1,false,{},null,true);
    }
    checkClear(w,p);
  }
  function launchCart(w,axis){
    const c=w.horde.cave,s=HordeCave.section(c);
    c.carts.push({axis,x:s.center,y:(s.top+s.bottom)/2,start:w.t,hits:[]});
  }
  function deviceTick(w,p,s,alive){
    const c=w.horde.cave,d=devices.powder,t=devices.cart;
    c.flashes=c.flashes.filter(f=>w.t-f.at<d.fuse);
    for(const o of c.objects){
      if(o.kind==='bone' && o.hp && w.t>=o.at && w.horde.active<(c.map.cap||46)){
        o.hp=0;const m=spawn(w,p,1,[o.role],c.map.freeRoam?o:null);
        Object.assign(m,{revived:true,groupTag:o.groupTag,x:o.x,y:o.y,hp:Math.max(1,Math.round(m.max*devices.bone.hp))});
        HordeTrial.index(w.horde,m);
      }
      if(o.kind!=='powder')continue;
      if(o.reload && w.t>=o.reload){o.hp=o.max;o.reload=0;}
      if(!o.at || w.t<o.at)continue;
      o.at=0;if(s.kind==='boss')o.reload=w.t+d.regen;
      const actor=alive.find(a=>a.id===o.actorId)||p;
      flash(c,w,o,d.radius,'#73edce');
      for(const a of alive)if(Math.hypot(a.x-o.x,a.y-o.y)<=d.radius)HordeTrial.hurt(a,w,{nonlethal:true},d.hurt);
      for(const m of w.monsters.slice())if(!m.dead && Math.hypot(m.x-o.x,m.y-o.y)<=d.radius){
        m.shieldOff=w.t+d.shield;
        if(m.boss)m.exposed=w.t+d.broken;
        else HordeTrial.hit(actor,w,m,m.max*d.splash,false,{},null,true);
      }
      const vein=c.objects.find(v=>v.intact && Math.hypot(v.x-o.x,v.y-o.y)<=d.radius);
      if(vein){
        vein.intact=false;const b=HordeCave.share(c,actor);
        b.ash=(b.ash||0)+d.ash[Math.floor(w.rng()*d.ash.length)];
        if(w.rng()<d.oreChance)b.west=(b.west||0)+1;else b.gold+=d.gold;
      }
    }
    for(const cart of c.carts){
      const u=(w.t-cart.start-t.warn)/t.travel;
      if(u<0)continue;
      const length=s.bottom-s.top,pos=(Math.min(1,u)-.5)*length;
      for(const a of alive){
        const dx=a.x-cart.x,dy=a.y-cart.y;
        if(!cart.hits.includes(a.id) && Math.abs(cart.axis?dx:dy)<=t.reach && Math.abs((cart.axis?dy:dx)-pos)<=t.reach){
          cart.hits.push(a.id);HordeTrial.hurt(a,w,{nonlethal:true},t.hurt);
        }
      }
    }
    c.carts=c.carts.filter(cart=>w.t-cart.start<t.warn+t.travel);
  }
  function start(w,p,s){
    const c=w.horde.cave,f=pools[c.dungeon][c.floor-1],t=traps[s.id],r=rooms[s.id];
    Object.assign(c,{objects:[],start:w.t,wallWidth:r?.width,collapsed:0,pulses:0,brazier:null,lit:false,pending:[],phase:'fight'});
    if(themes[c.dungeon]) placeDevices(w,s);
    if(s.kind==='rest' || s.kind==='boss') return false;
    if(s.kind==='fork'){c.phase='choose';return true;}
    if(s.id==='R05') c.brazier={x:s.center,y:(s.top+s.bottom)/2};
    if(s.door?.loot.haste) c.objects.push(object(s,'haste',4,1));
    const roles=roster(c,s,s.count),count=t?Math.min(s.count,r.initial):Math.min(s.count,Math.round(r.count*f.initial));
    if(s.id==='R07'){
      const chests=s.door.loot.chests||1;
      for(let i=0;i<chests;i++){
        const chest=object(s,'chest',4+i*4,1);
        if(themes[c.dungeon] && chests===2 && i===0) chest.roles=roles.splice(0,Math.floor(roles.length/2));
        else if(chests===2 && i===0){
          chest.roles=[...Array(4).fill('bomb'),...Array(8).fill('melee')];
          for(const role of chest.roles)roles.splice(roles.indexOf(role),1);
        }else chest.roles=roles.splice(0);
        c.objects.push(chest);
      }
      return true;
    }
    if(t){
      for(const z of t.barriers||[]) c.objects.push(object(s,'bar',z,t.hits));
      for(const z of t.barrels||[]) c.objects.push(object(s,'barrel',z,t.hits));
      const hp=s.id==='R09'?Math.round(HordeTrial.grade(HordeTrial.monsterDef(config[c.dungeon].melee),config[c.dungeon].level||DATA.HORDE_CAVE.level,false,0).hp*DATA.WORLD_REGIONS.basin.wideHorde.tune.hp*t.target*HordeCave.depthHp(c)):t.target;
      c.objects.push(object(s,'goal',r.length-1,hp));
    }
    spawn(w,p,count,roles);
    for(let i=0;i<r.waves && roles.length;i++){
      const baseWave=Math.floor((r.count-count)/r.waves);
      const batch=roles.splice(0,i===r.waves-1?roles.length:Math.min(roles.length,baseWave));
      c.pending.push({roles:batch,n:batch.length,at:w.t+(i+1)*f.gap,hole:i});
    }
    return true;
  }
  function loot(w,p,s){
    const c=w.horde.cave,b=HordeCave.share(c,p),l=s.door?.loot;
    if(!l) return;
    for(const k of ['gold','east','ash']) if(l[k]){const key=k==='east'?config[c.dungeon].material||k:k;b[key]=(b[key]||0)+l[k];}
    for(let i=0;i<(l.scroll||0);i++) b[w.rng()<.5?'weapon':'armor']++;
    if(l.gear) KnightGear.award(p,w,l.gear,p,c.marks);
    if(s.door.danger!=='none') c.riskDoorCount++;
  }
  // With hazards on both doors, the higher potion estimate is the risk route.
  const riskSide=id=>id==='P03'||id==='P06'?1:0;
  function nearDevice(w,p){
    const c=w.horde.cave,r=p.fieldWeapon===1?2.8:1.9;
    return (c.phase==='fight' || (c.map.shape==='maze' || CaveGround.isWide(c.map.shape)) && c.phase==='clear') && (c.objects.some(o=>o.hp && Math.hypot(p.x-o.x,p.y-o.y)<=r) ||
      c.brazier && !c.lit && Math.hypot(p.x-c.brazier.x,p.y-c.brazier.y)<=DATA.HORDE_CAVE.igniteRange);
  }
  function strike(w,p){
    const c=w.horde.cave,s=HordeCave.section(c);
    if(c.phase!=='fight' && !((c.map.shape==='maze' || CaveGround.isWide(c.map.shape)) && c.phase==='clear')) return;
    const range=p.fieldWeapon===1?2.8:1.9;
    for(const o of c.objects){
      if(o.hp<=0 || Math.hypot(p.x-o.x,p.y-o.y)>range) continue;
      if(o.kind==='goal' && s.id==='R08' && c.objects.some(b=>b.kind==='bar' && b.hp)) continue;
      if(c.outer && OuterSiege.blocked(c,o)) continue;   // v2.42b 목책 셋을 부숴야 철문
      if(c.wing && DemonWings.blocked(c,o)) continue;   // v2.44b 봉인 기둥 전엔 기믹 안 맞음
      if(c.inner && InnerSanctum.blocked(c,o)) continue;   // v2.46b 사슬 전엔 제어석 무적
      if(c.throne && DemonThrone.blocked(c,o)) continue;   // v2.47b 마왕 살아 있으면 왕좌 핵 무적
      if(c.keep && HumanKeep.blocked(c,o)) continue;   // v2.51a 성문 먼저
      let damage=['stone','broodNest'].includes(o.kind)?Math.max(1,p.atk):o.kind==='goal' && s.id==='R09'?Math.max(1,p.atk):1;
      if(c.wing?.conq?.west || c.outer?.westDown || c.inner?.conq?.west || c.throne?.conq?.west) damage*=2;   // v2.44d 맞물림 ③: 서쪽 병기창을 깨면 구조물 1타 = 2
      o.hp=Math.max(0,o.hp-damage);
      if(o.hp>0) continue;
      if(c.map.freeRoam)CaveGround.breakObject(w,p,o);
      if(themes[c.dungeon])shatter(w,p,o);
      if(o.kind==='haste') p.caveInput.hasteUntil=w.t+config[c.dungeon].hasteTime;
      if(o.kind==='chest'){
        spawn(w,p,o.roles.length,o.roles);
        if(s.door.loot.chests) KnightGear.award(p,w,'chest',o,c.marks);
      }
      if(o.kind==='barrel'){
        for(const m of w.monsters.slice()) if(!m.dead && Math.hypot(o.x-m.x,o.y-m.y)<=traps.R10.radius) HordeTrial.hit(p,w,m,m.max*traps.R10.splash,false,{},null,true);
      }
      if(o.kind==='goal'){
        if(c.dungeon==='crypt'){c.sealed=true;for(const b of c.objects)if(b.kind==='bone')b.hp=0;}
        for(const wave of c.pending) spawn(w,p,wave.n,wave.roles,wave.hole);
        c.pending=[];const count=w.horde.active;
        for(const m of w.monsters.slice()) if(!m.dead) HordeTrial.hit(p,w,m,m.hp+1,false,{},null,true);
        if(themes[c.dungeon]){
          const b=HordeCave.share(c,p);b.ash=(b.ash||0)+devices.powder.ash[Math.floor(w.rng()*devices.powder.ash.length)];
          KnightGear.award(p,w,'trap',o,c.marks);
        }
        c.burst={x:o.x,y:o.y,count,at:w.t};c.wallWidth=rooms[s.id].width;
        HordeCave.finish(w,p);c.marks=[];
      }
    }
  }
  function pressure(w,p,s,alive){
    const c=w.horde.cave,t=traps[s.id],age=w.t-c.start;
    const cfg=config[c.dungeon];
    for(const m of w.monsters)if(!m.dead && m.role==='bomb' && !m.d.volatile){
      if(m.igniteAt && w.t>=m.igniteAt){
        for(const a of alive)if(Math.hypot(a.x-m.x,a.y-m.y)<cfg.blastRadius)HordeTrial.hurt(a,w,m,cfg.blastDamage);
        m.igniteAt=0;m.bombReady=w.t+cfg.bombCooldown;
      }else if(!m.igniteAt && !(m.bombReady>w.t) && alive.some(a=>Math.hypot(a.x-m.x,a.y-m.y)<cfg.blastRadius)){
        m.igniteAt=w.t+cfg.bombWind;
      }
    }
    if(!t) return;
    if(s.id==='R08' && c.pulses<t.alarms && age>=t.limit+c.pulses*t.period){
      for(let i=0;i<t.batch && w.horde.active<46;i++)spawn(w,p,1).alarm=true;
      c.pulses++;
    }
    if(s.id==='R09'){
      c.wallWidth=Math.max(t.minWidth,rooms[s.id].width-2*Math.floor(age/t.step));
      for(const a of [...alive,...w.monsters.filter(m=>!m.dead)]){
        a.x=Math.max(s.center-c.wallWidth/2+.1,Math.min(s.center+c.wallWidth/2-.1,a.x));
        if(a.serial) HordeTrial.index(w.horde,a);
      }
      if(age>=t.limit+c.pulses*t.period){for(const a of alive) HordeTrial.hurt(a,w,{},t.damage);c.pulses++;}
    }
    if(s.id==='R10' && c.collapsed<t.sections && age>=(c.collapsed+1)*t.period){
      const edge=s.bottom-++c.collapsed*t.chunk;
      for(const a of alive) if(a.y>=edge){a.y=edge-.5;a.lockT=t.lock;HordeTrial.hurt(a,w,{},t.damage);}
      for(const m of w.monsters.slice()) if(!m.dead && m.y>=edge){
        m.y=edge-.5;HordeTrial.index(w.horde,m);HordeTrial.hit(p,w,m,m.max*.5,false,{},null,true);
      }
    }
  }
  function tick(w,p,dt,api,alive){
    const c=w.horde.cave,s=HordeCave.section(c);
    if(c.map.freeRoam)return CaveGround.tick(w,p,dt,api,alive);
    if(c.phase==='entry' && alive.some(a=>a.y<s.bottom-.8)) HordeCave.begin(w,p,api);
    if(c.phase==='choose'){
      const a=alive.find(a=>a.y<=s.top-config[c.dungeon].threshold);
      if(!a) return;
      choose(c,Number(a.x>config[c.dungeon].center));
    }else if(c.phase==='clear'){
      if(c.dungeon==='mine' && c.objects.some(o=>o.kind==='powder' && o.at))deviceTick(w,p,s,alive);
      if(s.kind==='boss' && (w.activeInstance ? p.y<s.top+1 : alive.some(a=>a.y<s.top+1))) return 'exit';
      if(!alive.some(a=>a.y<s.top)) return;
    }else if(c.phase==='fight'){
      while(c.pending.length && c.pending[0].at<=w.t){
        const wave=c.pending.shift();spawn(w,p,wave.n,wave.roles,wave.hole);
      }
      if(themes[c.dungeon]) deviceTick(w,p,s,alive);
      pressure(w,p,s,alive);
      if(c.fight) HordeCave.bossTick(w,alive,dt);
      return;
    }else return;
    c.section++;
    const next=HordeCave.section(c);
    for(const a of alive){a.x=next.center;a.y=next.bottom-.6;a.focusId=a.destination=null;}
    HordeCave.begin(w,p,api);
  }
  // v2.27a 보스 정의: 던전 설정에 bossDef가 있으면 그것(바깥 땅 새 던전), 없으면 DUNGEON 정의(boss 키 또는 던전 키).
  function bossOf(c){
    const cfg=config[c.dungeon]||{},base=DUNGEON.definitions[cfg.bossDef?.from||c.dungeon]?.boss||DUNGEON.definitions[cfg.boss]?.boss;
    return cfg.bossDef?{...base,...cfg.bossDef}:base;
  }
  return {bossOf,pressure,deviceTick,leaveBones,launchCart,checkClear,assemble,layout,open,reset,choose,start,tick,spawn,loot,nearDevice,strike,riskSide,rooms,pairs,traps,config,pit};
})();

// Free-roaming floors share the strip's combat, devices, loot and boss routines.
window.CaveGround=(()=>{
  const caps={maze:44,plaza:60,nest:64,warren:64,expanse:64,built:64,altar:DATA.FIELD_RAID.arena.cap,siege:135,wing:135,inner:DATA.DEMON_INNER.cap,throne:DATA.DEMON_THRONE.cap,keep:DATA.HUMAN_KEEP?.cap||130};   // v2.42b 외성 135(29부 4-3) · v2.44b 날개 135(31부 4절)
  const WIDE=DATA.WIDE_CAVE={wakeRadius:14,sleepRadius:24,sleepIdleSec:5,sleepEvery:1,spawnStep:12,compactEvery:5,corpseKeepSec:1.5,goalRatio:.75,
    score:{normal:1,elite:5,node:18,chestBonus:6},node:{hits:4,splash:.55,radius:3.5,gold:30,ash:[2,3],material:.5},chest:{hits:3,red:10,ash:2,scroll:.6,guards:6}};
  const point=(x,y)=>({x:x+.5,y:y+.5});
  function rect(m,x,y,width,height,tile='tfloor'){
    for(let row=y;row<y+height;row++)m.tiles[row].fill(tile,x,x+width);
  }
  function room(m,at,size){rect(m,Math.floor(at.x)-(size>>1),Math.floor(at.y)-(size>>1),size,size);}
  // 두 점 사이 복도(폭 wide). 축이 다르면 한 번 꺾는 L자(v2.27b 광역 대각 이웃용). 축이 같으면 예전과 같은 칸.
  function passage(m,a,b,wide=4){
    const ax=Math.floor(a.x),ay=Math.floor(a.y),bx=Math.floor(b.x),by=Math.floor(b.y),h=wide>>1;
    if(ax!==bx)rect(m,Math.min(ax,bx),ay-h+1,Math.abs(ax-bx)+1,wide);
    if(ay!==by)rect(m,bx-h+1,Math.min(ay,by),wide,Math.abs(ay-by)+1);
  }
  function maze(m,c){
    const n=c.floor===2?4:3,rand=GameRandom.randomFor('hordeMaze:'+c.dungeon+':'+c.seed+':'+c.floor);
    let plan;
    for(let i=0;i<8 && !plan;i++){
      const v=DUNGEON.treePlan(n,DUNGEON.styles[c.dungeon]||DUNGEON.styles[CaveRooms.config[c.dungeon]?.art]||DUNGEON.styles.cave,true,rand);
      if(v && (c.floor!==3 || v.end!==4))plan=v;
    }
    if(!plan){
      const links=Array.from({length:n*n},()=>[]);
      for(let i=1;i<n*n;i++){
        const prev=i%n?i-1:i-n;links[i].push(prev);links[prev].push(i);
      }
      const start=n-1,end=n*n-1,{parent}=DUNGEON.graphSearch(links,start),path=[];
      for(let i=end;i!==-1;i=parent[i])path.unshift(i);
      plan={links,start,end,path};
    }
    const {links,start,end,path}=plan;
    const points=links.map((_,i)=>{
      let x=i%n,y=Math.floor(i/n);
      if(c.floor===3){
        if(end>=6)y=2-y;
        else if(end>=3){[x,y]=[y,end%3===0?x:2-x];}
        return point(9+x*13,20+y*12);
      }
      const span=n===4?11:12;
      return point(7+x*span,7+y*span);
    });
    const halls=[path[Math.floor(path.length/3)],path[Math.floor(path.length*2/3)]];
    const treasure=links.findIndex((ns,i)=>ns.length===1 && i!==start && i!==end);
    links.forEach((ns,i)=>{
      room(m,points[i],halls.includes(i)?11:i===end || i===treasure?9:7);
      for(const j of ns)if(i<j)passage(m,points[i],points[j]);
    });
    m.entry=points[start];m.exit=points[end];m.requiredHalls=halls.map(i=>points[i]);
    m.treasure=points[treasure];m.groups=points.filter((_,i)=>!halls.includes(i) && i!==treasure && i!==start).slice(0,4);
    const a=points[path[0]],b=points[path[1]],dx=Math.sign(b.x-a.x),dy=Math.sign(b.y-a.y);
    m.trigger={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    m.ambushPockets=[-1,1].map(sign=>{
      const at=point(Math.floor(m.trigger.x)+sign*(2*dx+2*dy),Math.floor(m.trigger.y)+sign*(2*dy+2*dx));
      room(m,at,3);return at;
    });
  }
  function plaza(m,c){
    const cy=c.floor===3?29:17;
    m.center=point(18,cy);m.entry=point(18,cy+17);m.exit=point(18,cy-14);
    rect(m,12,cy+13,12,6);rect(m,16,cy+10,5,4);if(c.floor===3)rect(m,17,cy-15,4,5);else rect(m,14,cy-16,8,6);
    for(let j=0;j<24;j++){
      const cut=Math.max(0,4-j,j-19);rect(m,6+cut,cy-12+j,24-cut*2,1);
    }
    m.pillars=[];
    for(const dx of [-5,4])for(const dy of [-5,4]){
      rect(m,18+dx,cy+dy,2,2,'wall');m.pillars.push(point(18+dx,cy+dy));
    }
    m.arches=[];
    for(const x of [4,30])for(const dy of [-7,0,7]){
      rect(m,x,cy+dy-1,2,3);m.arches.push(point(x,cy+dy));
    }
    if(c.dungeon==='crypt')for(const dx of [-6,6]){
      rect(m,17+dx,cy-14,3,2);m.arches.push(point(18+dx,cy-13));
    }
  }
  function nest(m,c){
    const y=c.floor===3?31:22;
    m.center=point(22,y);m.entry=point(22,y+6);m.exit=m.center;
    for(let j=0;j<16;j++){
      const cut=Math.max(0,3-j,j-12);
      rect(m,14+cut,y-8+j,16-2*cut,1);
    }
    m.nests=[point(4,y),point(39,y),point(22,c.floor===3?20:y-18)];
    if(c.floor!==1)m.nests.push(point(26,y+(c.floor===3?15:17)));
    for(const at of m.nests){
      const start=at.y>y+8?{x:at.x,y:m.center.y}:m.center;
      passage(m,start,at);room(m,at,9);
    }
    if(c.floor===3)m.exit=point(22,c.floor===3?20:y-17);
  }
  // v2.27b 광역(D2) 지형 두 가지. 76~84칸 넓은 순환 맵이라 되돌아가는 막다른 길이 없다.
  //   warren: 5×5 방을 신장 트리 + 바깥 고리 + 가로지름길로 잇는다. 입구 남쪽 가운데(22), 출구 북쪽 가운데(2).
  //   expanse: 가운데 팔각 대광장 + 바깥 8방위 방 고리 + 네 갈래 대로.
  const isWide=s=>s==='warren'||s==='expanse'||s==='built';   // v2.52a 조립 층도 넓은 판처럼 무리를 재우고 깨운다
  function wideRand(kind,c){return GameRandom.randomFor(kind+':'+c.dungeon+':'+c.seed+':'+HordeCave.depthOf(c));}
  function warren(m,c){
    const n=5,boss=c.floor===3,y0=boss?20:10,rand=wideRand('hordeWarren',c);
    const points=Array.from({length:n*n},(_,i)=>point(10+(i%n)*14,y0+Math.floor(i/n)*14));
    const links=points.map(()=>new Set()),start=22,end=2;
    const nb=i=>[i%n?i-1:-1,i%n<n-1?i+1:-1,i-n,i+n].filter(j=>j>=0 && j<n*n);
    const join=(i,j)=>{links[i].add(j);links[j].add(i);};
    // 1) 무작위 DFS 신장 트리: 모든 방이 이어진다.
    const seen=new Set([start]),stack=[start];
    while(stack.length){
      const at=stack.at(-1),next=nb(at).filter(j=>!seen.has(j));
      if(!next.length){stack.pop();continue;}
      const j=next[Math.floor(rand()*next.length)];join(at,j);seen.add(j);stack.push(j);
    }
    // 2) 바깥 고리 3) 안쪽 가로지름길
    const rim=[0,1,2,3,4,9,14,19,24,23,22,21,20,15,10,5];
    rim.forEach((i,k)=>{const j=rim[(k+1)%rim.length];if(rand()<.80)join(i,j);});
    for(let i=0;i<n*n;i++)for(const j of nb(i))if(i<j && !links[i].has(j) && rand()<.42)join(i,j);
    // 특수 방: 보물방(연결 적은 구석 2곳), 기물방(대각 요충지), 군락
    const order=points.map((_,i)=>i).filter(i=>i!==start && i!==end && i!==12);
    const treasures=order.slice().sort((a,b)=>links[a].size-links[b].size || hashI(a,c)-hashI(b,c)).slice(0,2);
    const spots=[6,8,12,16,18].filter(i=>!treasures.includes(i)).slice(0,boss?4:3);
    const pool=order.filter(i=>!treasures.includes(i));
    for(let i=pool.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
    const groups=[12,...pool].slice(0,12+Math.floor(rand()*3));
    points.forEach((at,i)=>{
      room(m,at,i===12?13:spots.includes(i)?11:treasures.includes(i)?9:(i*7+c.seed)%2?11:9);
      for(const j of links[i])if(i<j)passage(m,at,points[j]);
    });
    m.entry=points[start];m.exit=points[end];m.center=points[12];
    m.treasures=treasures.map(i=>points[i]);m.deviceSpots=spots.map(i=>points[i]);
    m.wideGroups=groups.map(i=>({...points[i],big:i===12}));
  }
  function expanse(m,c){
    const boss=c.floor===3,cx=40,cy=boss?46:40,rand=wideRand('hordeExpanse',c);
    m.center=point(cx,cy);
    for(let j=-11;j<=10;j++){const cut=Math.max(0,-7-j,j-6);rect(m,cx-11+cut,cy+j,22-cut*2,1);}
    m.pillars=[];
    for(const dx of [-5,4])for(const dy of [-5,4]){rect(m,cx+dx,cy+dy,2,2,'wall');m.pillars.push(point(cx+dx,cy+dy));}
    const ring=[[40,cy-24],[62,cy-18],[66,cy],[62,cy+18],[40,cy+25],[18,cy+18],[14,cy],[18,cy-18]].map(([x,y])=>point(x,y));
    ring.forEach((at,i)=>room(m,at,i%2?11:13));
    ring.forEach((at,i)=>passage(m,at,ring[(i+1)%8]));
    for(const i of [0,2,4,6])passage(m,m.center,ring[i],5);
    const mids=[[-13,-11],[13,-11],[13,11],[-13,11]].map(([dx,dy])=>point(cx+dx,cy+dy));
    mids.forEach((at,i)=>{room(m,at,9);passage(m,at,m.center);passage(m,at,ring[[7,1,3,5][i]]);});
    const diag=[1,3,5,7];
    for(let i=diag.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[diag[i],diag[j]]=[diag[j],diag[i]];}
    const treasures=diag.slice(0,2),spots=[...diag.slice(2),rand()<.5?2:6];
    if(boss)spots.push(spots.at(-1)===2?6:2);
    m.entry=ring[4];m.exit=ring[0];
    m.treasures=treasures.map(i=>ring[i]);m.deviceSpots=spots.map(i=>ring[i]);
    const roomsLeft=[0,1,2,3,5,6,7].filter(i=>!treasures.includes(i)).map(i=>ring[i]);
    const halfway=[0,2,4,6].map(i=>({x:(m.center.x+ring[i].x)/2,y:(m.center.y+ring[i].y)/2}));
    m.wideGroups=[{...m.center,big:true},...roomsLeft,...mids,...halfway].slice(0,12+Math.floor(rand()*2));
  }
  const hashI=(i,c)=>((i*2654435761+c.seed)>>>0)%997;
  // v2.35b 필드 레이드: 둥근 섬 하나. 남서 야영지, 동서남북 성소(반지름 ring), 가운데 봉인 결계(seal 안은 잠김)
  function altar(m,c){
    const A=DATA.FIELD_RAID.arena,o=A.size/2;
    for(let y=0;y<A.size;y++)for(let x=0;x<A.size;x++)if(Math.hypot(x+.5-o,y+.5-o)<=A.outer)m.tiles[y][x]='tfloor';
    // 성소 사이 바위 무더기(방위끼리 몹이 덜 엉키게) — 순환길(반지름 ring)과 다리 자리는 비운다
    for(const deg of [45,135,225,315])for(const r of [15,19,33]){
      const t=deg*Math.PI/180,cx=Math.floor(o+Math.cos(t)*r),cy=Math.floor(o+Math.sin(t)*r);
      if(Math.abs(r-A.ring)>4)rect(m,cx-1,cy-1,3,3,'wall');
    }
    m.center=point(o,o);m.entry=point(o+A.camp[0],o+A.camp[1]);m.exit=point(o+A.camp[0]+1,o+A.camp[1]+1);
    m.shrines=Object.fromEntries(Object.entries(DATA.FIELD_RAID.sides).map(([k,v])=>[k,point(o+v.at[0]*A.ring,o+v.at[1]*A.ring)]));
  }
  function layout(c,shape){
    if(shape==='built')return DungeonBuild.layout(c,caps);   // v2.52a 40부 조립 층
    if(shape==='siege')return OuterSiege.layout(c,caps.siege);   // v2.42b
    if(shape==='wing')return DemonWings.layout(c,caps.wing);   // v2.44b
    if(shape==='inner')return InnerSanctum.layout(c,caps.inner);   // v2.46b
    if(shape==='throne')return DemonThrone.layout(c,caps.throne);   // v2.47b
    if(shape==='keep')return HumanKeep.layout(c,caps.keep);   // v2.51a
    if(shape==='altar'){
      const N=DATA.FIELD_RAID.arena.size,m={width:N,height:N,shape,cap:caps.altar,freeRoam:true,maze:true,bossGate:null,tiles:Array.from({length:N},()=>Array(N).fill('wall'))};
      altar(m,c);
      m.sections=[{id:'ALT',kind:'boss',room:0,top:0,bottom:N,center:m.entry.x,holes:[0]}];
      m.stairs=[m.exit.x,m.exit.y];m.entry=[m.entry.x,m.entry.y];return m;
    }
    const boss=c.floor===3;
    const [width,height]=shape==='warren'?[76,boss?84:76]:shape==='expanse'?[80,boss?84:80]:shape==='maze'?(boss?[46,50]:c.floor===2?[48,48]:[42,42]):
      shape==='plaza'?[36,boss?52:38]:boss?[44,52]:[44,44];
    const m={width,height,shape,cap:caps[shape],freeRoam:true,maze:true,bossGate:null,
      tiles:Array.from({length:height},()=>Array(width).fill('wall'))};
    ({maze,plaza,nest,warren,expanse})[shape](m,c);
    m.sections=[{kind:'pack',room:0,top:0,bottom:height,center:m.entry.x}];
    if(boss){
      const x=Math.floor(m.exit.x),bottom=14;
      rect(m,x-1,bottom,4,Math.floor(m.exit.y)-bottom+1);
      const depth=13;
      rect(m,x-6,bottom-depth,13,depth);m.bossGate=point(x,bottom);
      m.sections.push({id:'R13',kind:'boss',room:1,count:21,top:bottom-depth,bottom,center:x+.5,holes:[0,1,2,3],preset:0});
      m.exit=point(x,bottom-depth+1);
    }
    m.stairs=[m.exit.x,m.exit.y];m.entry=[m.entry.x,m.entry.y];return m;
  }
  function gate(c,closed){
    const m=c.map;c.lockedTiles.clear();
    c.walkFields?.clear();
    if(!closed)return;
    const g=m.bossGate || m.exit,idx=Math.floor(g.y)*m.width+Math.floor(g.x);
    if(m.bossGate)for(let dx=-1;dx<=2;dx++)c.lockedTiles.add(idx+dx);
    else c.lockedTiles.add(idx);
  }
  function reset(w,c,skip){
    const m=c.map;c.lockedTiles=new Set();gate(c,true);
    if(m.shape!=='wing')c.wing=null;   // v2.44b 날개 뒤 다른 판
    if(m.shape!=='inner')c.inner=null;   // v2.46b
    if(m.shape!=='throne')c.throne=null;   // v2.47b
    if(m.shape!=='keep')c.keep=null;   // v2.51a
    if(m.shape!=='siege')c.outer=null;   // v2.44d 외성 뒤 다른 판(외성 상태가 남아 구조물 부수기가 외성으로 가던 것)
    c.spawned=0;c.walkFields=new Map();c.sealed=false;c.start=w.t;c.hallsDone=0;c.guards=[];c.warnings=[];c.groups=[];c.reinforceAt=w.t;
    const put=(kind,at,hp)=>{const o={kind,...at,hp,max:hp};c.objects.push(o);return o;};
    if(m.shape==='maze'){
      c.groups=m.groups.map((at,i)=>({...at,left:c.floor===3?4:10,id:'pack'+i}));
      m.requiredHalls.forEach((at,i)=>c.groups.push({...at,left:26,id:'hall'+i,hall:true}));
      put('mazeChest',m.treasure,2).prize=w.rng()<.5?(w.rng()<.5?'weapon':'armor'):'material';c.ambushed=false;
      if(c.dungeon==='crypt')put('urn',m.requiredHalls[0],2);
    }else if(isWide(m.shape)){
      // v2.27b 광역: 군락은 숫자 기록만(몹 0마리). 다가가면 깨우고, 멀어지면 다시 재운다.
      const cfg=CaveRooms.config[c.dungeon],rand=wideRand('widePack',c),total=(m.shape==='built' && window.DUNGEON_MAPS?.dungeons?.[c.dungeon]?.budget?.[c.floor-1])||cfg.wideBudget?.[HordeCave.depthOf(c)-1]||264;   // v2.53a 조립 층은 던전 데이터의 몹 수
      const spots=m.wideGroups,weights=spots.map(g=>g.big?1.5:1),sum=weights.reduce((a,b)=>a+b,0);
      const counts=weights.map(wt=>Math.floor(total*wt/sum));
      for(let i=0;counts.reduce((a,b)=>a+b,0)<total;i++)counts[i%counts.length]++;
      const roles=cfg.roamRoles||['melee','melee','shot'];let elites=0,normals=0;
      c.groups=spots.map((at,i)=>{
        const list=Array.from({length:counts[i]},(_,k)=>roles[Math.floor(rand()*roles.length)]);
        if(i%2===0){list[0]='elite';elites++;}
        normals+=list.length-(list[0]==='elite');
        return {x:at.x,y:at.y,id:'wg'+i,left:list.length,roles:list,awake:false};
      });
      // v2.52c 40부 중간보스 방: 무리 하나처럼 다가가면 깨어나고(자동 사냥도 찾아감), 안에 들어서면 문이 닫힌다
      c.mid=null;c.gaugeFull=false;
      if(m.midBoss){c.groups.push({x:m.midBoss.x,y:m.midBoss.y,id:'mid',left:1,roles:['elite'],awake:false,mid:true});c.mid={state:'wait'};}
      c.groupMap=new Map(c.groups.map(g=>[g.id,g]));
      for(const at of m.deviceSpots)put('wideNode',at,WIDE.node.hits);
      for(const at of m.treasures)put('wideChest',at,WIDE.chest.hits);
      const S=WIDE.score;
      c.killGauge=0;c.killGoal=Math.max(40,Math.round((normals*S.normal+elites*S.elite+m.deviceSpots.length*S.node)*WIDE.goalRatio));
      c.sleepCheckAt=w.t+WIDE.sleepEvery;c.compactAt=w.t+WIDE.compactEvery;
    }else if(m.shape==='altar')FieldRaid.reset(w,c);
    else if(m.shape==='siege')OuterSiege.reset(w,c);   // v2.42b
    else if(m.shape==='wing')DemonWings.reset(w,c);   // v2.44b
    else if(m.shape==='inner')InnerSanctum.reset(w,c);   // v2.46b
    else if(m.shape==='throne')DemonThrone.reset(w,c);   // v2.47b
    else if(m.shape==='keep')HumanKeep.reset(w,c);   // v2.51a
    else if(m.shape==='nest'){
      const cfg=CaveRooms.config[c.dungeon],boar=DATA.MONSTERS[CaveRooms.config.den.kinds.armor];
      const grade=HordeTrial.grade(boar,DATA.HORDE_CAVE.level,false,0);
      const health=Math.round(grade.hp*DATA.WORLD_REGIONS.basin.wideHorde.tune.hp*cfg.health[c.floor-1]);
      const hp=Math.round(6*(HordeTrial.twoEnabled(w.players[0]||w.localActor)?Math.round(health*cfg.twoHealth):health)*HordeCave.depthHp(c));
      for(const at of m.nests)Object.assign(put('broodNest',at,hp),{spawns:0,guards:c.floor===1?6:4,nextAt:w.t+3.5});
    }else{
      c.reserve=c.floor===3?60:90;c.archIndex=0;
      const at=(dx,dy)=>({x:m.center.x+dx,y:m.center.y+dy});
      if(c.dungeon==='mine'){
        for(const [dx,dy] of [[0,-4],[-4,0],[4,0]])put('powder',at(dx,dy),2);
        put('vein',at(0,-6),0).intact=true;
      }else if(c.dungeon==='crypt'){put('urn',at(-4,0),2);put('urn',at(4,0),2);}
      else c.brazier=at(0,1);
    }
    for(const a of w.players.filter(a=>a.caveInput))[a.x,a.y]=m.entry;
    if(skip)complete(w,c);
  }
  function complete(w,c){
    c.groups=[];c.warnings=[];c.ambushed=true;
    for(const o of c.objects)if(o.kind==='broodNest')o.hp=0;
    if(c.map.shape==='maze')c.hallsDone=2;
    unlock(w,c);
  }
  function unlock(w,c){gate(c,false);c.phase='clear';c.opened=w.t;}
  // One shared route field per survivor tile, rebuilt after gate changes.
  function nextStep(c,m,p){
    const map=c.map,W=map.width,tile=(x,y)=>Math.floor(y)*W+Math.floor(x);
    const goal=tile(p.x,p.y);
    let field=c.walkFields.get(p.id);
    if(field?.goal!==goal){
      const next=new Int32Array(W*map.height).fill(-1),queue=[goal];
      next[goal]=goal;
      for(let i=0;i<queue.length;i++){
        const at=queue[i];
        for(const n of [at-1,at+1,at-W,at+W]){
          if(Math.abs(n%W-at%W)>1)continue;
          if(next[n]!==-1 || !CaveRooms.open(c,n%W+.5,Math.floor(n/W)+.5))continue;
          next[n]=at;queue.push(n);
        }
      }
      field={goal,next};c.walkFields.set(p.id,field);
    }
    const n=field.next[tile(m.x,m.y)];
    return n>=0?point(n%W,Math.floor(n/W)):null;
  }
  function batch(w,p,at,n,tag,flags={}){
    const h=w.horde,c=h.cave,m=c.map;
    const roles=CaveRooms.config[c.dungeon].roamRoles;
    for(let i=0;i<n && h.active<m.cap;i++){
      const pos={x:at.x+(w.rng()-.5)*2,y:at.y+(w.rng()-.5)*2};
      const role=flags.elite && !i?'elite':flags.role || roles[c.spawned%roles.length];
      c.spawned++;
      let origin=pos;
      if(!CaveRooms.open(c,pos.x,pos.y)){
        origin=CaveRooms.open(c,at.x,at.y)?at:{x:at.x+1,y:at.y};
      }
      const mob=CaveRooms.spawn(w,p,1,[role],origin);
      Object.assign(mob,{groupTag:tag,endlessSpawn:!!flags.endless});
    }
  }
  const near=(alive,at,r)=>alive.some(a=>Math.hypot(a.x-at.x,a.y-at.y)<=r);
  function breakObject(w,p,o){
    const c=w.horde.cave,b=HordeCave.share(c,p),region=CaveRooms.config[c.dungeon].material||'east';
    if(c.outer)return OuterSiege.broke(w,p,o);   // v2.42b
    if(c.wing)return DemonWings.broke(w,p,o);   // v2.44b
    if(c.inner)return InnerSanctum.broke(w,p,o);   // v2.46b
    if(c.throne)return DemonThrone.broke(w,p,o);   // v2.47b
    if(c.keep)return HumanKeep.broke(w,p,o);   // v2.51a
    if(o.kind==='mazeChest'){
      if(o.prize!=='material')b[o.prize]++;
      else b[region]=(b[region]||0)+2;
      p.inv.red+=12;c.groups.push({...o,left:8,id:'guard',awake:true});
    }else if(o.kind==='wideNode'){
      // v2.27b 광역 핵심 기물: 둘레 적에게 큰 피해 + 잿가루 + 토벌 점수
      const N=WIDE.node;b.gold+=N.gold;b.ash=(b.ash||0)+N.ash[Math.floor(w.rng()*N.ash.length)];if(w.rng()<N.material)b[region]=(b[region]||0)+1;
      c.flashes.push({x:o.x,y:o.y,r:N.radius,color:'#73edce',at:w.t});
      for(const m of w.monsters.slice())if(!m.dead && !m.boss && Math.hypot(o.x-m.x,o.y-m.y)<=N.radius)HordeTrial.hit(p,w,m,m.max*N.splash,false,{},null,true);
      addGauge(w,p,WIDE.score.node);
    }else if(o.kind==='wideChest'){
      // v2.27b 숨은 보물방 상자: 물약·잿가루·주문서·장비 추첨, 열면 지키던 무리가 덮친다. 둘 다 열면 보스 보상이 오른다(riskDoorCount).
      const C=WIDE.chest,cfg=CaveRooms.config[c.dungeon];
      p.inv.red=(p.inv.red||0)+C.red;b.ash=(b.ash||0)+C.ash;if(w.rng()<C.scroll)b[w.rng()<.5?'weapon':'armor']++;
      c.riskDoorCount=(c.riskDoorCount||0)+1;KnightGear.award(p,w,'wideChest',o,c.marks);
      const g={x:o.x,y:o.y,id:'wc'+c.riskDoorCount,left:C.guards+1,roles:['elite',...Array.from({length:C.guards},(_,i)=>i%2?'shot':'melee')],awake:true};
      c.groups.push(g);c.groupMap?.set(g.id,g);
      if(c.phase==='fight'){c.killGauge=Math.min(c.killGoal,(c.killGauge||0)+WIDE.score.chestBonus);if(c.killGauge>=c.killGoal)unlockWide(w,c,p);}
    }else if(o.kind==='broodNest'){
      b.gold+=25;b[region]=(b[region]||0)+1;GAME.caveRelief(w,c.dungeon,{elite:true});
      c.burst={x:o.x,y:o.y,at:w.t};
      for(const m of w.monsters.slice())if(!m.dead && Math.hypot(o.x-m.x,o.y-m.y)<=2.5)HordeTrial.hit(p,w,m,m.max*.5,false,{},null,true);
    }
  }
  function tick(w,p,dt,api,alive){
    const h=w.horde,c=h.cave,m=c.map,s=HordeCave.section(c);
    if(m.shape==='altar')return FieldRaid.tick(w,p,dt,api,alive);   // v2.35b
    if(m.shape==='siege')return OuterSiege.tick(w,p,dt,api,alive);   // v2.42b
    if(m.shape==='wing')return DemonWings.tick(w,p,dt,api,alive);   // v2.44b
    if(m.shape==='inner')return InnerSanctum.tick(w,p,dt,api,alive);   // v2.46b
    if(m.shape==='throne')return DemonThrone.tick(w,p,dt,api,alive);   // v2.47b
    if(m.shape==='keep')return HumanKeep.tick(w,p,dt,api,alive);   // v2.51a
    CaveRooms.deviceTick(w,p,s,alive);
    if(s.kind==='boss'){
      if(c.fight)HordeCave.bossTick(w,alive,dt);
      if(c.phase==='clear' && (w.activeInstance ? Math.hypot(p.x-m.exit.x,p.y-m.exit.y)<=1.1 : near(alive,m.exit,1.1)))return 'exit';
      return;
    }
    if(c.phase==='rest')return;
    if(c.phase==='clear'){
      if(m.bossGate && alive.some(a=>a.y<m.bossGate.y-.5)){
        // The party crosses together before the sill closes.
        for(const a of alive){a.x=m.bossGate.x;a.y=m.bossGate.y-2;}
        delete h.backfires;delete h.quills;w.monsters.splice(0);h.active=h.elites=0;h.grid.clear();h.byId.clear();c.groups=[];c.warnings=[];
        gate(c,true);c.section=1;c.guards=Object.entries(CaveRooms.config[c.dungeon].guard||{}).flatMap(([role,n])=>Array(n).fill(role));HordeCave.begin(w,p,api);
      }else if(!m.bossGate && near(alive,m.exit,1.1)){
        c.phase='rest';
        if(isWide(m.shape)){c.groups=[];w.monsters.splice(0);h.active=h.elites=0;h.grid.clear();h.byId.clear();}   // 광역: 쉼터 중엔 남은 무리를 치운다
        for(const a of alive){HordeCave.reward(w,a,'chest',m.exit);HordeCave.share(c,a).cart=api.refill?.(a,w);}
        HordeCave.restSupply(w,c,alive);
      }
      if(!(m.shape==='maze' || isWide(m.shape)) || c.phase!=='clear')return;
    }
    if(c.phase==='entry'){
      if(m.shape==='plaza' && !alive.some(a=>a.y<m.center.y+12))return;
      c.phase='fight';c.start=w.t;
      if(m.shape==='plaza'){
        for(const a of alive)if(a.y>=m.center.y+12){a.x=m.center.x;a.y=m.center.y+10;}
        for(let x=16;x<21;x++)c.lockedTiles.add((Math.floor(m.center.y)+12)*m.width+x);
        for(const at of m.pillars)batch(w,p,{x:at.x+2,y:at.y},3,null,{role:'shot'});
        batch(w,p,m.center,24);
        c.reinforceAt=w.t+1.8;
      }
      if(m.shape==='nest'){
        batch(w,p,m.center,20);
        m.nests.forEach((at,i)=>batch(w,p,at,10,null,{elite:c.floor===2 && !i}));
      }
    }
    CaveRooms.pressure(w,p,s,alive);
    if(m.shape==='maze'){
      if(!c.ambushed && near(alive,m.trigger,2)){
        c.ambushed=true;c.warnings=m.ambushPockets.map(at=>({...at,at:w.t+.55}));
      }
      if(c.warnings.length && w.t>=c.warnings[0].at && h.active<=m.cap-16){
        for(const at of c.warnings)batch(w,p,at,8);c.warnings=[];
      }
      for(const g of c.groups){
        if(!g.awake && near(alive,g,12))g.awake=true;
        if(!g.awake || !g.left)continue;
        if(g.hall && g.left<=12 && groupAlive(w,c,g.id))continue;
        const n=Math.min(g.hall && g.left>12?g.left-12:g.left,m.cap-h.active);
        batch(w,p,g,n,g.id);g.left-=n;
      }
      if(c.phase==='fight')c.hallsDone=c.groups.filter(g=>g.hall && !g.left && !groupAlive(w,c,g.id)).length;
      if(c.hallsDone===2 && c.phase==='fight')unlock(w,c);
    }else if(isWide(m.shape)){
      wideTick(w,p,alive);
    }else if(m.shape==='plaza'){
      if(c.warnings.length && w.t>=c.warnings[0].at){
        for(const at of c.warnings){const n=Math.min(5,c.reserve,m.cap-h.active);batch(w,p,at,n);c.reserve-=n;}
        c.warnings=[];c.reinforceAt=w.t+1.8;
      }else if(c.reserve && !c.warnings.length && h.active<=48 && w.t>=c.reinforceAt){
        c.warnings=Array.from({length:3},()=>({...m.arches[c.archIndex++%m.arches.length],at:w.t+.6}));
      }
      if(!c.reserve && !h.active && !c.objects.some(o=>o.kind==='bone' && o.hp))unlock(w,c);
    }else{
      const nests=c.objects.filter(o=>o.kind==='broodNest' && o.hp);
      for(const o of nests)if(o.guards && near(alive,o,9)){
        const count=Math.min(o.guards,m.cap-h.active);
        batch(w,p,o,count);o.guards-=count;
      }
      for(const o of nests)if(o.nextAt<=w.t && near(alive,o,18) && h.active<60){
        batch(w,p,o,4,null,{endless:++o.spawns>2});o.nextAt=w.t+4.5;
        c.flashes.push({...o,at:w.t,r:1,color:'#ffd266'});
      }
      if(!nests.length && !h.active && !c.objects.some(o=>o.kind==='bone' && o.hp))unlock(w,c);
    }
  }
  // v2.27b 광역 틱: 깨우기(14칸) · 재우기(24칸, 5초) · 시체 압축 · 안전망
  function wideTick(w,p,alive){
    const h=w.horde,c=h.cave,m=c.map;
    if(c.phase==='fight')for(const g of c.groups)if(!g.awake && g.left && near(alive,g,WIDE.wakeRadius))g.awake=true;
    let budget=WIDE.spawnStep;
    for(const g of c.groups){
      if(!g.awake || !g.left || budget<=0 || h.active>=m.cap)continue;
      if(g.mid){midSpawn(w,p,c,g);budget--;continue;}
      const n=Math.min(g.left,m.cap-h.active,budget);
      for(let i=0;i<n;i++){
        const role=g.roles.shift()||'melee',pos={x:g.x+(w.rng()-.5)*5,y:g.y+(w.rng()-.5)*5};
        const mob=CaveRooms.spawn(w,p,1,[role],CaveRooms.open(c,pos.x,pos.y)?pos:{x:g.x,y:g.y});
        if(mob)Object.assign(mob,{groupTag:g.id,packRole:role,nearAt:w.t});
      }
      g.left-=n;budget-=n;
    }
    if(c.mid)midTick(w,p,c,alive);
    if(w.t>=c.sleepCheckAt){
      c.sleepCheckAt=w.t+WIDE.sleepEvery;
      let slept=0;
      for(const mob of w.monsters){
        if(mob.dead || mob.boss || mob.elite || !mob.groupTag || mob.revived || mob.endlessSpawn || mob.hp<mob.max)continue;
        const g=c.groupMap.get(mob.groupTag);if(!g)continue;
        if(near(alive,mob,WIDE.sleepRadius)){mob.nearAt=w.t;continue;}
        if(w.t-(mob.nearAt||0)<WIDE.sleepIdleSec)continue;
        g.left++;g.roles.push(mob.packRole||'melee');
        mob.dead=true;HordeTrial.index(h,mob);h.byId.delete(mob.id);h.active--;mob.sleptOut=true;slept++;
      }
      if(slept){
        c.slept=(c.slept||0)+slept;
        for(const g of c.groups)if(g.awake && g.left && !w.monsters.some(o=>!o.dead && o.groupTag===g.id))g.awake=false;
        compact(w,c);
      }
    }
    if(w.t>=c.compactAt){c.compactAt=w.t+WIDE.compactEvery;compact(w,c);}
    if(c.phase==='fight' && !h.active && c.groups.every(g=>!g.left) && !c.objects.some(o=>o.hp>0 && o.kind==='wideNode')){
      c.killGauge=c.killGoal;unlockWide(w,c,p);
    }
  }
  function compact(w,c){
    const h=w.horde;let write=0;
    for(const mob of w.monsters){
      if(mob.sleptOut || mob.dead && w.t-(mob.fell??w.t)>WIDE.corpseKeepSec){h.byId.delete(mob.id);continue;}
      w.monsters[write++]=mob;
    }
    w.monsters.length=write;
  }
  function addGauge(w,p,points){
    const c=w.horde.cave;
    if(!c.killGoal || c.phase!=='fight')return;
    c.killGauge=Math.min(c.killGoal,(c.killGauge||0)+points);
    if(c.killGauge>=c.killGoal)unlockWide(w,c,p);
  }
  // v2.52c 중간보스: 이름·체력 배수·졸개는 DUNGEON_MAPS.dungeons[던전].mid
  function midSpawn(w,p,c,g){
    const D=window.DUNGEON_MAPS?.dungeons?.[c.dungeon]?.mid||{},cfg=CaveRooms.config[c.dungeon];
    g.left=0;g.roles=[];
    const boss=CaveRooms.spawn(w,p,1,['elite'],{x:g.x,y:g.y});
    if(!boss){c.mid={state:'done'};return;}
    boss.max=boss.hp=Math.round(boss.max*(D.hp||8));
    const nm=c.map.midBoss?.name||D.name;   // v2.54a 층마다 다른 중간보스 이름(네 수호자)
    boss.d={...boss.d,hp:boss.max,name:nm||boss.d?.name};
    Object.assign(boss,{midBoss:true,elite:true,groupTag:'mid',packRole:'elite',nearAt:w.t,title:nm});
    const art=D.arts?.[(c.map.midBoss?.depth||HordeCave.depthOf(c))-1]||D.art;if(art){boss.trueArt=art;boss.artScale=.8;}   // v2.54f 중간보스 전용 그림(그림이 아직 없으면 정예 그림) · v2.54i 고침: depthOf는 이 영역에 없어서 v2.54f~h는 중간보스가 나올 때 오류
    const roles=cfg.roamRoles||['melee'];
    for(let i=0;i<(D.adds??6);i++){
      const r=roles[i%roles.length],pos={x:g.x+(w.rng()-.5)*7,y:g.y+(w.rng()-.5)*7};
      const a=CaveRooms.spawn(w,p,1,[r],CaveRooms.open(c,pos.x,pos.y)?pos:{x:g.x,y:g.y});
      if(a)Object.assign(a,{groupTag:'midAdd',packRole:r});
    }
    c.mid={state:'fight',id:boss.id,locked:false,at:w.t};
    for(const a of w.players)if(a.caveInput)a.callout={text:'중간보스 「'+(nm||'수호자')+'」!',until:w.t+3};
  }
  function midTick(w,p,c,alive){
    const M=c.mid,mb=c.map.midBoss;if(!mb || M.state!=='fight')return;
    const [x0,y0,x1,y1]=mb.box,inside=a=>a.x>x0+1 && a.x<x1-1 && a.y>y0+1 && a.y<y1-1;
    const boss=w.monsters.find(o=>o.id===M.id && o.midBoss);
    const lock=on=>{for(const i of mb.doors)on?c.lockedTiles.add(i):c.lockedTiles.delete(i);c.walkFields?.clear();M.locked=on;};
    if(!boss || boss.dead){
      if(M.locked)lock(false);
      M.state='done';c.midDone=(c.midDone||0)+1;
      c.objects.push({kind:'wideChest',x:mb.x,y:mb.y,hp:WIDE.chest.hits,max:WIDE.chest.hits,mid:true});
      c.flashes.push({x:mb.x,y:mb.y,r:3,color:'#73edce',at:w.t});
      for(const a of w.players)if(a.caveInput)a.callout={text:'중간보스 처치! · 문이 열렸다'+(c.gaugeFull?' · 계단이 열렸다':''),until:w.t+3};
      if(c.gaugeFull)unlockWide(w,c,p);
      return;
    }
    const someoneIn=alive.some(inside);
    if(!M.locked && someoneIn && inside(boss))lock(true);
    else if(M.locked && !someoneIn)lock(false);   // 다 쓰러지거나 빠져나가면 문을 연다(갇힘 방지)
  }
  function unlockWide(w,c,p){
    if(c.phase!=='fight')return;
    if(c.mid && c.mid.state!=='done'){   // v2.52c 중간보스를 잡아야 계단이 열린다
      if(!c.gaugeFull){c.gaugeFull=true;for(const a of w.players)if(a.caveInput)a.callout={text:'토벌 100% · 중간보스를 잡으면 계단이 열린다',until:w.t+3};}
      return;
    }
    unlock(w,c);
    const g=c.map.bossGate||c.map.exit;
    c.flashes.push({x:g.x,y:g.y,r:2.5,color:'#73edce',at:w.t});
    const text='토벌 100%! · '+(c.map.bossGate?'북쪽 보스문이 열렸다':'아래층 계단이 열렸다');
    for(const a of w.players)if(a.caveInput)a.callout={text,until:w.t+3};
  }
  function groupAlive(w,c,id){
    return w.monsters.some(m=>!m.dead && m.groupTag===id) || c.objects.some(o=>o.kind==='bone' && o.hp && o.groupTag===id);
  }
  return {nextStep,layout,reset,tick,breakObject,addGauge,isWide};
})();

// v2.35h 필드 레이드 「네 수호자의 제단」 2차. 레이드 방(CaveRooms 판) 위에 얹는다:
//   들어가면 동서남북 성소에 수호자와 호위가 서고, 가운데는 잠겨 있다. 수호자는 성소를 멀리 못 떠난다(방위끼리 안 엉킴).
//   다른 수호자가 살아 있으면 피해가 줄고, 공명 부활하면 그 방위의 축복을 회수한다.
//   넷 다 쓰러지면 결계가 풀리고 가운데에 태초왕(3단계)이 나온다. 잡으면 방이 끝나고 야영지로 나간다.
window.FieldRaid=(()=>{
  const F=()=>DATA.FIELD_RAID,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const isAltar=c=>c?.map?.shape==='altar';
  function reset(w,c){
    const A=F().arena,o=A.size/2,m=c.map;
    c.lockedTiles.clear();
    for(let y=0;y<A.size;y++)for(let x=0;x<A.size;x++)if(Math.hypot(x+.5-o,y+.5-o)<=A.seal)c.lockedTiles.add(y*m.width+x);
    c.altar={sides:Object.fromEntries(F().order.map(k=>[k,{key:k,id:null,fight:null,down:false,downAt:0,kills:0,revives:0,half:false,broodAt:0}])),
      blessings:{},cores:{},reclaimed:{},opened:false,revives:0,sectors:{},guardN:0,bossAt:0,waves:0};
  }
  function spawnKey(w,c,p,role,at){   // 수호자·태초왕은 몹 상한에 막히면 안 된다
    const cap=c.map.cap;c.map.cap=Infinity;
    try{return CaveRooms.spawn(w,p,1,[role],{x:at.x,y:at.y});}finally{c.map.cap=cap;}
  }
  function escort(w,c,p,k,n){
    const S=F().sides[k],at=c.map.shrines[k],roles=Object.entries(S.escort).flatMap(([r,q])=>Array(q).fill(r));
    const list=n==null?roles:Array.from({length:n},(_,i)=>roles[i%roles.length]);
    list.forEach((role,i)=>{
      const t=i/list.length*Math.PI*2,r=3+i%3,mob=CaveRooms.spawn(w,p,1,[role],{x:at.x+Math.cos(t)*r,y:at.y+Math.sin(t)*r});
      if(mob)mob.altarSide=k;
    });
  }
  function fightOf(h,get){return {get m(){return h.byId.get(get());},age:0,next:2.5,basic:0,recovery:0,phase:0,queue:[],addAt:0,pools:[]};}
  function raise(w,c,p,k,ratio=1,adds=null){
    const S=F().sides[k],at=c.map.shrines[k],sd=c.altar.sides[k],h=w.horde;
    const m=spawnKey(w,c,p,'elite',at);
    if(!m)return null;
    Object.assign(m,{kind:S.kind,guardian:k,home:{x:at.x,y:at.y}});
    c.altar.blessings[k]=false;
    m.max=guardMax(c,m);m.hp=Math.max(1,Math.round(m.max*ratio));
    m.dungeonBoss={...CaveRooms.bossOf(c),name:S.name,kind:S.kind,phases:DATA.RAID_BOSS_PHASES['altar_'+k].map(({patterns})=>({patterns}))};
    Object.assign(sd,{id:m.id,down:false,half:ratio<=F().halfAt});
    sd.fight=fightOf(h,()=>sd.id);BOSS_PARTS.init(sd.fight);m.bossFight=sd.fight;
    escort(w,c,p,k,adds);
    return m;
  }
  function partsApi(w,c,f){
    const h=w.horde,C=DATA.HORDE_CAVE,RR=DATA.raidRules(c.dungeon);
    return {deferFlurryCap:F().deferDamageCap,walk:h.open,face:(m,a)=>{m.face=m.x-m.y<a.x-a.y?1:-1;},
      chase:(m,a,dt)=>{const dx=a.x-m.x,dy=a.y-m.y,d=Math.hypot(dx,dy)||1,x=m.x+dx/d*dt*2,y=m.y+dy/d*dt*2;if(h.open(x,y)){m.x=x;m.y=y;HordeTrial.index(h,m);}},
      hurt:(amount,m,periodic,part,actor)=>{
        const R=m.boss && c.altar.reclaimed,S=F().sides,basic=part?.type==='basic';
        const mul=(basic?CaveRooms.config[c.dungeon].bossBasic:1)*(f.age>RR.enrageSec?RR.enrageMul:1)*
          (R?.east?S.east.reclaim.dmgMul:1)*(R?.north&&!basic?S.north.reclaim.dmgMul:1);
        const cap=(part?.cap??F().cap)+(R?.north?S.north.reclaim.capAdd:0);
        HordeTrial.hurt(actor,w,m,amount*C.bossDamage*F().bossDamageMul*mul,cap);
      },
      tauntTarget:(m,players)=>m.guardian && m.tauntUntil>w.t && players.find(a=>a.id===m.tauntBy),
      staggered:m=>m.breakUntil>w.t || m.guardian && m.staggerUntil>w.t,roar:()=>{},impact:shapes=>{for(const shape of shapes)h.rings.push({...shape,radius:shape.r,end:w.t+.25});}};
  }
  const team=w=>w.players.filter(a=>a.caveInput && a.hp>0 && !a.dead);
  function down(w,c,m,actor){
    const A=c.altar,sd=A?.sides[m.guardian];
    if(!sd || sd.down)return;
    Object.assign(sd,{down:true,downAt:w.t,fight:null});sd.kills++;
    A.blessings[m.guardian]=true;
    for(const a of team(w)){
      HordeCave.share(c,a).gold+=F().downGold;
      a.inv.red=(a.inv.red||0)+F().downRed;
      a.inv.orange=(a.inv.orange||0)+F().downOrange;
    }
    c.flashes?.push({x:m.x,y:m.y,r:F().flashRadius,color:F().sides[m.guardian].color,at:w.t});
    // v2.35e 코덱스 검토 8: 같은 틱에 먼저 쓰러진 수호자의 부활 시각이 지났으면 부활이 먼저다
    for(const k of F().order){const o=A.sides[k];if(o!==sd && o.down && w.t-o.downAt>=F().reviveSec){o.revives++;A.revives++;raise(w,c,actor,k,F().reviveHp,F().reviveAdds);}}
    if(F().order.every(k=>A.sides[k].down))openCenter(w,c,actor);
  }
  function openCenter(w,c,p){
    const A=c.altar,h=w.horde,cfg=CaveRooms.config[c.dungeon],RR=DATA.raidRules(c.dungeon),n=team(w).length;
    A.opened=true;A.bossAt=w.t;c.lockedTiles.clear();c.walkFields?.clear();
    const m=spawnKey(w,c,p,'elite',c.map.center),b=CaveRooms.bossOf(c);
    if(!m)return;
    const base=m.max*cfg.bossHp*(RR.bossHpMul||1);
    m.boss=true;m.kind=F().boss.kind;m.hp=m.max=Math.round(base*(1+Math.max(0,n-RR.minPlayers)*RR.hpPerExtra));
    c.raidBase=base;c.raidN=n;
    m.dungeonBoss={...b,name:F().boss.name,thresholds:[F().boss.secondAt,F().remnant.atHp],phases:b.phases.map(({patterns})=>({patterns}))};
    c.bossId=m.id;c.fight=fightOf(h,()=>c.bossId);BOSS_PARTS.init(c.fight);
  }
  function bridgeAdds(w,c,p,n){   // 2·3단계 시작: 네 다리에서 호위가 가운데로
    const o=c.map.center,r=F().arena.seal+2;
    for(const k of F().order){
      const v=F().sides[k].at,roles=Object.entries(F().sides[k].escort).flatMap(([role,q])=>Array(q).fill(role));
      for(let i=0;i<Math.round(n/4);i++)CaveRooms.spawn(w,p,1,[roles[i%roles.length]],{x:o.x+v[0]*r+(i%3-1),y:o.y+v[1]*r+((i>>1)%3-1)});
    }
  }
  function tick(w,p,dt,api,alive){
    const h=w.horde,c=h.cave,A=c.altar;
    if(!A)return;
    if(c.phase==='clear')return (w.activeInstance?dist(p,c.map.exit)<=1.6:alive.some(a=>dist(a,c.map.exit)<=1.6))?'exit':undefined;
    // 첫 파티가 먼저 입장한다. 지원 파티가 도착할 때 기존 체력 비율을 지킨다.
    const joined=!A.opened && alive.length>A.guardN;
    if(joined)A.guardN=alive.length;
    if(c.phase==='entry'){c.phase='fight';c.start=w.t;for(const k of F().order)raise(w,c,p,k);}
    for(const k of F().order){
      const sd=A.sides[k];
      if(sd.down){
        if(!A.opened && w.t-sd.downAt>=F().reviveSec){sd.revives++;A.revives++;raise(w,c,alive[0],k,F().reviveHp,F().reviveAdds);}   // 수호자 공명 부활
        continue;
      }
      const m=h.byId.get(sd.id);
      if(!m || m.dead)continue;
      if(joined){
        const max=guardMax(c,m);
        if(m.max!==max){m.hp=Math.max(1,Math.round(max*m.hp/m.max));m.max=max;}
      }
      m.ward=1-F().ward*F().order.filter(o=>o!==k && !A.sides[o].down).length;
      const d=dist(m,m.home);
      if(d>F().leash){m.x=m.home.x+(m.x-m.home.x)/d*F().leash;m.y=m.home.y+(m.y-m.home.y)/d*F().leash;HordeTrial.index(h,m);}
      const near=alive.filter(a=>dist(a,m)<=F().aggro);
      if(!near.length)continue;
      if(!sd.half && m.hp<=m.max*F().halfAt){sd.half=true;escort(w,c,near[0],k,F().halfAdds);}
      const B=F().sides[k].brood;
      if(B && w.t>=sd.broodAt){if(sd.broodAt)escort(w,c,near[0],k,B.n);sd.broodAt=w.t+B.every;}   // 남: 수풀어미가 졸개를 계속 낳는다
      BOSS_PARTS.update(sd.fight,near,dt,partsApi(w,c,sd.fight));
    }
    if(c.fight){
      const b=h.byId.get(c.bossId);
      if(!b || b.dead)return;
      const thresholds=b.dungeonBoss.thresholds;
      while(A.waves<thresholds.length && b.hp<=b.max*thresholds[A.waves]){
        bridgeAdds(w,c,alive[0],F().boss.adds);
        if(++A.waves===thresholds.length)spawnCores(w,c,alive);
      }
      if(A.deadline || A.reclaimed.south)tickCores(w,c,alive,b,dt);
      HordeCave.bossTick(w,alive,dt);
    }
  }
  // 자동 사냥: 파티장마다 방위 하나(먼저 온 순서로 동·서·북·남). 자기 수호자가 쓰러지면 남은 곳 중 덜 붙은·체력 많은 곳으로, 열리면 가운데로
  const coreParty=p=>p.autoHunt?.follow??p.id;
  function coreFor(c,p,h){
    const cores=Object.values(c.altar.cores);
    const x=cores.find(o=>o.lead===p.id) || cores.find(o=>o.party===coreParty(p));
    return x && h.byId.get(x.id);
  }
  function goal(c,p,h){
    const A=c?.altar;
    if(!A)return null;
    if(c.phase==='clear')return c.map.exit;
    if(A.opened){
      const core=coreFor(c,p,h);
      if(core)return core;
      const b=h.byId.get(c.bossId);
      return b && !b.dead?{x:b.x,y:b.y}:c.map.center;
    }
    const count=k=>Object.values(A.sectors).filter(x=>x===k).length;
    let k=A.sectors[p.id];
    if(!k)k=A.sectors[p.id]=F().order.find(x=>!count(x)) || F().order.slice().sort((a,b)=>count(a)-count(b))[0];
    if(A.sides[k].down){
      const live=F().order.filter(x=>!A.sides[x].down);
      if(!live.length)return c.map.center;
      const hp=x=>{const m=h.byId.get(A.sides[x].id);return m?m.hp/m.max:0;};
      k=A.sectors[p.id]=live.sort((a,b)=>count(a)-count(b) || hp(b)-hp(a))[0];
    }
    const m=h.byId.get(A.sides[k].id);
    return m && !m.dead?{x:m.x,y:m.y}:c.map.shrines[k];
  }
  const actions=c=>isAltar(c)?Object.values(c.altar?.sides||{}).map(sd=>sd.fight?.action).filter(Boolean):[];
  function hpPercent(m){
    if(!m || !(m.max>0) || !Number.isFinite(m.hp))return null;
    return m.dead || m.hp<=0?0:Math.max(1,Math.round(m.hp/m.max*100));
  }
  function summary(c,h,now){   // 본부 현황: 방위별 ✔/체력%, 부활까지 남은 초, 태초왕 체력%
    const A=c?.altar;
    if(!A)return null;
    const sides={};let revive=null;
    for(const k of F().order){
      const sd=A.sides[k],m=h.byId.get(sd.id);
      sides[k]=sd.down?'✔':hpPercent(m);
      if(sd.down && !A.opened){const left=Math.ceil(sd.downAt+F().reviveSec-now);revive=revive==null?left:Math.min(revive,left);}
    }
    const blessings=F().order.filter(k=>A.blessings[k]),cores=Object.keys(A.cores);
    return {sides,revive,opened:A.opened,revives:A.revives,blessings,cores,reclaimed:Object.keys(A.reclaimed),
      left:cores.length?Math.max(0,Math.ceil(A.deadline-now)):null};
  }
  // 방 상태에서만 읽는다. 모험가·저장본에는 축복을 복사하지 않는다.
  function bonus(p,w,k){
    const c=w?.horde?.cave;
    if(!c?.altar?.blessings[k] || c.phase!=='fight' || !p?.caveInput || !w.players.includes(p) ||
       (w.activeInstance && p.caveId!==w.activeInstance.id))return;
    return F().sides[k].blessing;
  }
  function scaled(c,n,base,extra){
    return base*(1+Math.max(0,n-DATA.raidRules(c.dungeon).minPlayers)*extra);
  }
  function guardMax(c,m){
    return Math.round(m.d.hp*scaled(c,c.altar.guardN,F().guardHp,F().guardHpPerExtra));
  }
  function spawnCores(w,c,alive){
    const A=c.altar,R=F().remnant,keys=F().order.slice();
    A.deadline=w.t+R.limitSec;
    while(keys.length && Object.keys(A.cores).length<R.count){
      const [key]=keys.splice(Math.floor(w.rng()*keys.length),1);
      const m=spawnKey(w,c,alive[0],'elite',c.map.shrines[key]);
      m.remnant=key;m.immobile=true;m.d.name='수호자 잔영 핵';
      m.hp=m.max=Math.round(m.max*scaled(c,alive.length,R.coreHp,R.coreHpPerExtra));
      A.cores[key]={key,id:m.id};
    }
  }
  function assignCores(c,alive){
    const A=c.altar,cores=Object.values(A.cores);
    // 최초 파티 ID는 유지하고 실제 담당자만 생존 대원으로 교체한다.
    const members=alive.filter(p=>p.autoHunt?.on), groups=new Map();
    for(const p of members){
      const id=coreParty(p);
      if(!groups.has(id) || p.id===id)groups.set(id,p);
    }
    for(const x of cores){
      const head=groups.get(x.party);
      if(head){x.lead=head.id;groups.delete(x.party);}
      else {delete x.party;delete x.lead;}
    }
    // 먼저 원래 방위를, 다음으로 가까운 파티를 배정한다.
    for(const home of [true,false])for(const x of cores){
      if(x.lead!=null || !groups.size)continue;
      const at=c.map.shrines[x.key];
      const heads=[...groups.values()].filter(p=>!home || A.sectors[coreParty(p)]===x.key);
      heads.sort((a,b)=>dist(a,at)-dist(b,at));
      if(heads.length){
        x.lead=heads[0].id;x.party=coreParty(heads[0]);groups.delete(x.party);
      }
    }
    // 파티 수가 핵보다 적으면 남은 대원 한 명을 따로 보낸다.
    for(const x of cores)if(x.lead==null){
      const spare=members.find(p=>!cores.some(o=>o.lead===p.id));
      if(spare)x.lead=spare.id;
    }
  }
  function removeCore(w,m){
    if(!m || m.dead)return;
    m.dead=true;m.fell=w.t;m.flightX=m.flightY=0;
    HordeTrial.index(w.horde,m);w.horde.active--;w.horde.elites--;
  }
  function reclaim(w,c,k){
    const A=c.altar,b=c.fight.m,r=F().sides[k].reclaim;
    removeCore(w,w.horde.byId.get(A.cores[k].id));
    delete A.cores[k];A.reclaimed[k]=true;
    if(r.wardMul)b.ward=Math.max(F().wardFloor,(b.ward||1)*r.wardMul);
    if(r.intervalMul){
      b.dungeonBoss.interval*=r.intervalMul;
      if(c.fight.next>c.fight.age)c.fight.next=c.fight.age+(c.fight.next-c.fight.age)*r.intervalMul;
    }
    if(r.extraAdds){A.healed=0;A.nextAdds=w.t+r.extraAdds.every;}
  }
  function breakCore(w,c,m){
    const A=c.altar,k=m.remnant;
    if(A.cores[k]?.id!==m.id)return;
    if(w.t>=A.deadline)return reclaim(w,c,k);
    delete A.cores[k];
    for(const a of team(w))a.inv.red=(a.inv.red||0)+F().remnant.breakRed;
    const b=c.fight.m;
    b.breakUntil=Math.max(b.breakUntil||0,w.t+F().remnant.breakStun);
    c.flashes.push({x:m.x,y:m.y,r:F().flashRadius,color:F().sides[k].color,at:w.t});
  }
  function tickCores(w,c,alive,b,dt){
    const A=c.altar;
    if(A.deadline){
      if(w.t>=A.deadline)for(const k of Object.keys(A.cores))reclaim(w,c,k);
      else assignCores(c,alive);
      if(!Object.keys(A.cores).length)A.deadline=0;
    }
    if(A.reclaimed.south){
      const r=F().sides.south.reclaim;
      const heal=Math.max(0,Math.min(b.max-b.hp,b.max*r.regenCap-A.healed,b.max*r.regenPct*dt));
      b.hp+=heal;A.healed+=heal;
      if(w.t>=A.nextAdds){bridgeAdds(w,c,alive[0],r.extraAdds.n);A.nextAdds+=r.extraAdds.every;}
    }
  }
  function finish(w,c){
    for(const x of Object.values(c.altar.cores))removeCore(w,w.horde.byId.get(x.id));
    Object.assign(c.altar,{blessings:{},cores:{},reclaimed:{},deadline:0,healed:0,nextAdds:0});
  }
  return {reset,tick,down,goal,actions,summary,hpPercent,isAltar,coreFor,bonus,breakCore,finish,partsApi};
})();
// v2.42b 마왕성 2단계 작업 2(29부 2·3절): 외성 공성 마당 72×48 한 판 + 역공성 4단계(처음 값).
//   1 목책 세 줄 → 외성 철문(목책을 다 부숴야 철문이 맞는다) · 2 성벽 위 마력 포대 6기 · 3 안마당 증원 사슬기둥 2개 · 4 수문장 철갑 집행관.
//   부술 것은 c.objects(때릴 때마다 1씩, 둥지·기물과 같은 규칙), 막힌 길은 c.lockedTiles. 같은 주에 철문을 부쉈으면 3단계부터(29부 결정 ①).
//   공성추 호위·포대 탄막·아군 노포·의용대는 작업 3, 자동 사냥·본부 합류는 작업 5.
window.OuterSiege=(()=>{
  const W=72,H=48,LANE=[30,41];
  const OS=DATA.OUTER_SIEGE={
    entry:[36,43.5],exit:[36,3.5],boss:[36,8.5],gateAt:[36,22.2],
    palisades:[34,29,24],turrets:[[24.5,17.5],[17.5,17.5],[10.5,17.5],[47.5,17.5],[54.5,17.5],[61.5,17.5]],pillars:[[11.5,9.5],[60.5,9.5]],arches:[[5.5,9.5],[66.5,9.5]],
    hits:{palisade:14,gate:32,turret:10,pillar:18},   // 처음 값: 한 번 칠 때 1씩
    // v2.42c 작업 3(29부 3-2·5-2): 공성추·적 포대 탄막·아군 노포·노획 포대. 처음 값
    ram:{at:[36,40.5],hp:4500,spd:2.2,startSec:3,slowN:5,slowR:3,slowMul:.4,dpsEach:30,palEvery:3,palRatio:.5,gateEvery:10,gateRatio:.2,repair:15,rushCd:10,stunR:3.5,stunSec:1.2},
    shell:{every:4.5,warn:1.3,r:2,power:180,cap:.12,range:30},
    ballista:{at:[[26.5,40.5],[45.5,40.5]],every:3.2,range:15,ratio:.22},
    captured:{at:[[24.5,17.5],[47.5,17.5]],every:6,r:2.5,ratio:.18,bossRatio:.015},
    routeQuiet:{2:[2,5],3:[2,5,4]},   // 열린 공성로 수 → 처음부터 꺼진 포대(양 끝부터)
    wave:{every:7,n:10,first:36,cap:135},
    reward:{first:{gold:1600,xp:12000,scroll:6,obsidianShard:8,siegeWedge:4,ash:15,gear:'outerFirst'},repeat:{gold:850,xp:6000,scroll:4,obsidianShard:4,siegeWedge:2,ash:10,gear:'outerRepeat',extra:.35}},   // v2.42d 29부 6-4 처음 값
    lord:{hp:46000,perExtra:.15,solo:4,cart:{at:[28.5,6.5],hits:10,red:30,orange:4}}
  };
  const isSiege=c=>c?.map?.shape==='siege';
  const point=(x,y)=>({x,y});
  function layout(c,cap){
    const m={width:W,height:H,shape:'siege',cap,freeRoam:true,maze:true,bossGate:null,tiles:Array.from({length:H},()=>Array(W).fill('wall'))};
    const set=(x0,y0,x1,y1,t)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)m.tiles[y][x]=t;};
    set(4,3,67,45,'tfloor');
    set(4,20,29,21,'wall');set(42,20,67,21,'wall');                 // 성벽 앞 절벽(두께 2)
    set(4,15,23,15,'wall');set(28,15,29,15,'wall');set(42,15,43,15,'wall');set(48,15,67,15,'wall');   // 성벽 뒷턱(계단 24..27·44..47, 철문 통로 30..41만 열림)
    set(4,15,5,19,'wall');set(66,15,67,19,'wall');                  // 성벽 양 끝
    m.entry=point(...OS.entry);m.exit=point(...OS.exit);m.center=point(36,24);
    m.sections=[{id:'SIEGE',kind:'boss',room:0,top:0,bottom:H,center:36,holes:[0]}];
    m.stairs=[m.exit.x,m.exit.y];m.entry=[m.entry.x,m.entry.y];return m;
  }
  const lockRow=(c,y,x0,x1)=>{for(let x=x0;x<=x1;x++)c.lockedTiles.add(y*W+x);};
  function syncLocks(c){
    const O=c.outer;c.lockedTiles.clear();
    for(const o of c.objects)if(o.kind==='siegePalisade' && o.hp>0)lockRow(c,o.row,...LANE);
    if(!O.gateDown)for(let y=18;y<=21;y++)lockRow(c,y,...LANE);
    if(!O.turretsDown){lockRow(c,14,...LANE);lockRow(c,15,24,27);lockRow(c,15,44,47);}   // 안마당 결계(계단 포함)
    c.walkFields?.clear();
  }
  const ownerOf=w=>w.players.find(a=>a.caveInput) || w.localActor || w.players[0];
  const stateOf=p=>window.GAME?.siegeState && p?.regions ? GAME.siegeState(p) : null;
  function reset(w,c){
    const H_=OS.hits,put=(kind,x,y,hp,extra={})=>{const o={kind,x,y,hp,max:hp,...extra};c.objects.push(o);return o;};
    const owner=ownerOf(w),ds=stateOf(owner),o=ds?.outer||{},R=OS.ram;
    const routes=owner?.regions?Object.values(DATA.DEMON_SIEGE_ROUTES).filter(r=>owner.regions[r.target]?.open).length:1;
    c.outer={routes,ram:{x:R.at[0],y:R.at[1],hp:R.hp,max:R.hp,down:false,repairAt:0,moveAt:w.t+R.startSec,hitAt:0,rushAt:0},shells:[],shellAt:w.t+2,boltAt:[w.t+1,w.t+1.6],capAt:0,stage:1,gateDown:!!o.gateBroken,turretsDown:!!(o.gateBroken && o.turretsDown),pillarsDown:false,waveAt:w.t+3,started:false,shortcut:!!o.gateBroken,bossUp:false};
    for(const y of OS.palisades)put('siegePalisade',36,y+.5,c.outer.gateDown?0:H_.palisade,{row:y});
    put('siegeGate',...OS.gateAt,c.outer.gateDown?0:H_.gate);
    c.outer.westDown=!!ds?.wings?.west;   // v2.44d 맞물림 ③(31부 3-3)
    const quiet=c.outer.westDown?OS.turrets.map((t,i)=>i):OS.routeQuiet[Math.min(3,routes)]||[];
    OS.turrets.forEach(([x,y],i)=>put('siegeTurret',x,y,c.outer.turretsDown || quiet.includes(i)?0:H_.turret,{side:i<3?'west':'east',quiet:quiet.includes(i)}));
    OS.pillars.forEach(([x,y],i)=>put('siegePillar',x,y,H_.pillar,{side:i?'east':'west'}));
    c.outer.stage=c.outer.turretsDown?3:c.outer.gateDown?2:1;
    syncLocks(c);
  }
  const left=(c,kind)=>c.objects.filter(o=>o.kind===kind && o.hp>0).length;
  function blocked(c,o){
    if(!c.outer)return false;
    if(o.kind==='siegeGate')return left(c,'siegePalisade')>0;
    if(o.kind==='siegePillar')return !c.outer.turretsDown;
    return false;
  }
  function spawnAt(w,c,p,n,at,spread=2.2){
    n=Abyss.count(c,n);   // v2.49b 증원 물량
    const roles=CaveRooms.config[c.dungeon].roamRoles;
    for(let i=0;i<n && w.horde.active<c.map.cap;i++){
      const x=at[0]+(w.rng()-.5)*spread*2,y=at[1]+(w.rng()-.5)*spread*2;
      const pos=CaveRooms.open(c,x,y)?{x,y}:{x:at[0],y:at[1]};
      const role=roles[(c.spawned=(c.spawned||0)+1)%roles.length];
      const m=CaveRooms.spawn(w,p,1,[role],pos);if(m)m.outerWave=c.outer.stage;
    }
  }
  function frontOf(c){
    const O=c.outer;
    if(O.stage===1){const row=OS.palisades.find(y=>c.objects.some(o=>o.kind==='siegePalisade' && o.row===y && o.hp>0));return [[12,(row??22)-1],[60,(row??22)-1],[36,(row??24)-2.5]];}
    if(O.stage===2)return OS.turrets.filter((t,i)=>c.objects.find(o=>o.kind==='siegeTurret' && o.x===t[0] && o.y===t[1])?.hp>0).map(([x,y])=>[x,y]);
    if(O.stage===3)return OS.arches.filter((a,i)=>c.objects.filter(o=>o.kind==='siegePillar')[i]?.hp>0);
    return [];
  }
  function stageUp(w,c,p,say){
    const O=c.outer,ds=stateOf(p);
    if(O.stage===1 && O.gateDown){O.stage=2;if(ds){ds.outer.gateBroken=true;ds.gateBroken=true;}say&&say('외성 철문이 무너졌다! 성벽 위 마력 포대를 부숴라.');}
    if(O.stage===2 && !left(c,'siegeTurret')){O.turretsDown=true;O.stage=3;if(ds)ds.outer.turretsDown=true;say&&say('포대가 잠잠해졌다. 안마당 증원 사슬기둥 둘을 끊어라!');}
    if(O.stage===3 && O.turretsDown && !left(c,'siegePillar')){O.pillarsDown=true;O.stage=4;raiseBoss(w,c,p);say&&say(CaveRooms.config[c.dungeon].bossName+'이(가) 안마당에 나타났다!');}
    syncLocks(c);
  }
  function raiseBoss(w,c,p){
    if(c.outer.bossUp)return;c.outer.bossUp=true;
    const h=w.horde,cfg=CaveRooms.config[c.dungeon],b=CaveRooms.bossOf(c),cap=c.map.cap;c.map.cap=Infinity;
    let m;try{m=CaveRooms.spawn(w,p,1,['elite'],{x:OS.boss[0],y:OS.boss[1]});}finally{c.map.cap=cap;}
    if(!m)return;
    const nTeam=w.players.filter(a=>a.caveInput && !a.dead).length,B=OS.lord;
    m.kind=b.kind;m.d={...m.d,...DATA.MONSTERS.outerGateLord,tier:m.d.tier};m.boss=true;m.hp=m.max=Math.round(B.hp*(1+Math.max(0,nTeam-B.solo)*B.perExtra));m.outerBoss=true;
    m.dungeonBoss={...b,name:cfg.bossName||b.name,thresholds:[.66,.33],phases:b.phases.map(({patterns})=>({patterns}))};
    c.waves=9;c.outer.addWave=0;c.bossId=m.id;c.fight={get m(){return h.byId.get(c.bossId);},age:0,next:2,basic:0,recovery:0,phase:0,queue:[],addAt:0,pools:[]};BOSS_PARTS.init(c.fight);
    spawnAt(w,c,p,10,OS.boss,4);
  }
  function broke(w,p,o){
    const c=w.horde.cave,b=HordeCave.share(c,p);
    b.gold=(b.gold||0)+(o.kind==='siegeGate'?120:o.kind==='siegePillar'?60:25);
    c.flashes?.push({x:o.x,y:o.y,r:o.kind==='siegeGate'?4:2.2,color:'#48e5e0',at:w.t});
    if(o.kind==='siegeGate')c.outer.gateDown=true;
    if(o.kind==='siegeCart'){const sc=w.horde?.cave?.supplyCut||1,K={red:Math.round(OS.lord.cart.red*sc),orange:Math.round(OS.lord.cart.orange*sc)};for(const a of w.players.filter(a=>a.caveInput && !a.dead)){a.inv.red=(a.inv.red||0)+K.red;a.inv.orange=(a.inv.orange||0)+K.orange;}GAME.say?.('보급 수레 · 빨간 물약 +'+K.red+' 주황 물약 +'+K.orange,'gold');return;}
    stageUp(w,c,p,t=>GAME.say?.(t,'gold'));
  }
  function tick(w,p,dt,api,alive){
    const h=w.horde,c=h.cave,O=c.outer;
    if(!O)return;
    if(c.phase==='clear')return (w.activeInstance?Math.hypot(p.x-c.map.exit.x,p.y-c.map.exit.y)<=1.6:alive.some(a=>Math.hypot(a.x-c.map.exit.x,a.y-c.map.exit.y)<=1.6))?'exit':undefined;
    if(c.phase==='entry'){c.phase='fight';c.start=w.t;}
    if(!O.started){O.started=true;const f=frontOf(c);for(const at of f)spawnAt(w,c,p,Math.ceil(OS.wave.first/Math.max(1,f.length)),at,3);}
    if(O.stage<4 && w.t>=O.waveAt){
      O.waveAt=w.t+OS.wave.every;
      const f=frontOf(c);if(f.length){const at=f[Math.floor(w.rng()*f.length)];spawnAt(w,c,p,OS.wave.n,at,2.5);}
    }
    ramTick(w,c,p,dt);shellTick(w,c,p,alive);allyTick(w,c,p);
    if(O.bossUp){const m=w.horde.byId.get(c.bossId),adds=CaveRooms.config[c.dungeon].bossAdds,th=[.66,.33];   // v2.42d 친위 9·14(29부 6-3)
      while(m && O.addWave<th.length && m.hp<=m.max*th[O.addWave]){const cap=c.map.cap;c.map.cap=Infinity;try{spawnAt(w,c,p,adds[O.addWave],[36,12.5],6);}finally{c.map.cap=cap;}O.addWave++;}}
    if(O.bossUp && !O.cartUp){const m=w.horde.byId.get(c.bossId);if(m && m.hp<=m.max*.66){O.cartUp=true;const K=OS.lord.cart;c.objects.push({kind:'siegeCart',x:K.at[0],y:K.at[1],hp:K.hits,max:K.hits});GAME.say?.('노획 보급 수레가 나타났다 · 부수면 물약','gold');}}
    if(c.fight)HordeCave.bossTick(w,alive,dt);
  }
  const foes=w=>w.monsters.filter(m=>!m.dead && m.hp>0);
  function ramTick(w,c,p,dt){
    const O=c.outer,r=O.ram,R=OS.ram;
    if(O.gateDown || O.stage>1)return;
    if(r.down){if(w.t>=r.repairAt){r.down=false;r.hp=r.max;GAME.say?.('공성추 수리 끝 · 다시 전진!','gold');}return;}
    if(w.t<r.moveAt)return;
    const near=foes(w).filter(m=>Math.hypot(m.x-r.x,m.y-r.y)<=R.slowR).length;
    if(near){r.hp-=near*R.dpsEach*dt;if(r.hp<=0){r.hp=0;r.down=true;r.repairAt=w.t+R.repair;GAME.say?.('공성추가 부서졌다! '+R.repair+'초 뒤 다시 움직인다.','dim');return;}}
    const pal=c.objects.filter(o=>o.kind==='siegePalisade' && o.hp>0 && o.row<r.y).sort((a,b)=>b.row-a.row)[0];
    const gate=c.objects.find(o=>o.kind==='siegeGate');
    const stopY=pal?pal.row+1.4:gate.y+.9;
    if(r.y>stopY){r.y=Math.max(stopY,r.y-R.spd*(near>=R.slowN?R.slowMul:1)*dt);return;}
    if(w.t<r.hitAt)return;
    const o=pal||gate;
    r.hitAt=w.t+(pal?R.palEvery:R.gateEvery);
    o.hp=Math.max(0,o.hp-Math.ceil(o.max*(pal?R.palRatio:R.gateRatio)));
    c.flashes?.push({x:o.x,y:o.y,r:pal?1.8:R.stunR,color:'#d8dce8',at:w.t});
    if(!pal)for(const m of foes(w))if(!m.boss && Math.hypot(m.x-o.x,m.y-o.y)<=R.stunR)m.stunUntil=Math.max(m.stunUntil||0,w.t+R.stunSec);
    if(o.hp<=0)broke(w,p,o);else if(pal)syncLocks(c);
  }
  function shellTick(w,c,p,alive){
    const O=c.outer,S=OS.shell;
    for(const s of O.shells.splice(0)){
      if(w.t<s.at){O.shells.push(s);continue;}
      c.flashes?.push({x:s.x,y:s.y,r:S.r,color:'#8c52ff',at:w.t});
      for(const a of alive)if(Math.hypot(a.x-s.x,a.y-s.y)<=S.r)HordeTrial.hurt(a,w,{x:s.x,y:s.y,dead:true,d:null},S.power,S.cap);
      if(Math.hypot(O.ram.x-s.x,O.ram.y-s.y)<=S.r && !O.ram.down)O.ram.hp=Math.max(1,O.ram.hp-S.power);
    }
    if(O.turretsDown || w.t<O.shellAt)return;
    O.shellAt=w.t+S.every;
    for(const t of c.objects)if(t.kind==='siegeTurret' && t.hp>0){
      const tg=[...alive,...(O.ram.down || O.gateDown?[]:[O.ram])].filter(a=>Math.hypot(a.x-t.x,a.y-t.y)<=S.range);
      if(!tg.length)continue;
      const a=tg[Math.floor(w.rng()*tg.length)];
      O.shells.push({x:a.x+(w.rng()-.5)*1.5,y:a.y+(w.rng()-.5)*1.5,at:w.t+S.warn,from:t});
    }
  }
  function allyTick(w,c,p){
    const O=c.outer,B=OS.ballista,K=OS.captured,hitRatio=(m,ratio)=>HordeTrial.hit(p,w,m,Math.max(1,m.max*ratio),false,{},null,true);
    if(O.stage<=2)B.at.forEach(([x,y],i)=>{
      if(w.t<O.boltAt[i])return;O.boltAt[i]=w.t+B.every;
      const m=foes(w).filter(m=>!m.boss && Math.hypot(m.x-x,m.y-y)<=B.range).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
      if(m){hitRatio(m,B.ratio);c.flashes?.push({x:m.x,y:m.y,r:.8,color:'#d9e6dc',at:w.t});}
    });
    if(O.turretsDown && w.t>=O.capAt){
      O.capAt=w.t+K.every;
      const list=foes(w).filter(m=>m.y<15.5);
      const m=list[Math.floor(w.rng()*list.length)];
      if(m){c.flashes?.push({x:m.x,y:m.y,r:K.r,color:'#48e5e0',at:w.t});for(const o of foes(w))if(Math.hypot(o.x-m.x,o.y-m.y)<=K.r)hitRatio(o,o.boss?K.bossRatio:K.ratio);}
    }
  }
  // 단추: 공성추 진격(바로 출발) · 부서졌으면 긴급 수리(남은 시간 절반, 쿨 10초)
  function action(w,c,op){
    const O=c?.outer;if(!O)return false;
    if(op==='ram'){
      const r=O.ram;if(O.gateDown)return false;
      if(r.down){if(w.t<r.rushAt)return false;r.rushAt=w.t+OS.ram.rushCd;r.repairAt=w.t+(r.repairAt-w.t)/2;return true;}
      r.moveAt=Math.min(r.moveAt,w.t);return true;
    }
    return false;
  }
  function finish(w,c,actor){
    if(!c.outer || c.outer.done)return;c.outer.done=true;c.phase='clear';
    const team=w.players.filter(a=>a.caveInput && a.hp>0 && !a.dead),R=OS.reward;
    for(const a of team.length?team:[actor]){
      const ds=stateOf(a),first=!ds?.outer.cleared,r=first?R.first:R.repeat,b=HordeCave.share(c,a);
      if(ds)GAME.noteAbyssStageClear?.(ds,c.abyss?.tier||ds.tier);   // v2.49b 37부 2-4 이번 주기 최저 단
      b.gold+=r.gold;b.siegeWedge=(b.siegeWedge||0)+r.siegeWedge;b.obsidianShard=(b.obsidianShard||0)+r.obsidianShard;b.ash=(b.ash||0)+r.ash;
      for(let i=0;i<r.scroll;i++)b[i%2?'armor':'weapon']++;
      GAME.awardXp?.(a,r.xp);
      const at={x:OS.boss[0],y:OS.boss[1]};KnightGear.award(a,w,r.gear,at,c.marks);
      if(r.extra && w.rng()<r.extra)KnightGear.award(a,w,'outerExtra',at,c.marks);
      Abyss.stagePay(w,c,b,'outer',first,r.gold,a);   // v2.49c
      if(ds)Object.assign(ds.outer,{gateBroken:true,turretsDown:true,cleared:true,firstEver:true,clears:(ds.outer.clears|0)+1});
    }
    c.lockedTiles.clear();c.walkFields?.clear();
    for(const m of w.monsters.slice())if(!m.dead && !m.boss)HordeTrial.hit(actor,w,m,m.hp+1,false,{},null,true);
  }
  function goal(c){   // 지금 칠 것(자동 사냥·안내 화살표)
    if(!c?.outer)return null;
    if(c.phase==='clear')return c.map.exit;
    const pick=kind=>c.objects.find(o=>o.kind===kind && o.hp>0 && !blocked(c,o));
    return c.outer.stage===1?(pick('siegePalisade')||pick('siegeGate')):c.outer.stage===2?pick('siegeTurret'):c.outer.stage===3?pick('siegePillar'):null;
  }
  function status(c){
    const O=c?.outer;if(!O)return '';
    if(c.phase==='clear')return '외성 제압 · 위쪽 출구로';
    if(O.stage===1){const n=left(c,'siegePalisade');return n?'1단계 · 흑철 목책 '+n+'줄 남음':'1단계 · 외성 철문 '+Math.ceil(100*(c.objects.find(o=>o.kind==='siegeGate')?.hp||0)/OS.hits.gate)+'%';}
    if(O.stage===2)return '2단계 · 성벽 마력 포대 '+left(c,'siegeTurret')+'기';
    if(O.stage===3)return '3단계 · 증원 사슬기둥 '+left(c,'siegePillar')+'/2';
    return '4단계 · '+CaveRooms.config[c.dungeon].bossName;
  }
  return {layout,reset,tick,blocked,broke,finish,goal,status,isSiege,syncLocks,action};
})();

// v2.44b 마왕성 3단계(31부 2·3절): 네 날개 공통 3구간 전진형 맵. 1구간 봉인 기둥 → 2구간 날개 기믹 → 3구간 군단장 단상. 처음 값
// 날개마다 다른 기믹 효과·군단장 패턴은 v2.44c~d에서 얹는다(지금은 부수면 넘어가는 표적).
window.DemonWings=(()=>{
  const DW=DATA.DEMON_WING_MAPS={
    north:{w:56,h:44,seal:30,relic:'wingObelisk',relics:[[13.5,23],[28,21],[42.5,23]],turrets:[[11,18.5],[45,18.5]],carts:[[15,9.5],[41,9.5]],hp:52000},
    west:{w:60,h:44,seal:30,relic:'wingCrucible',relics:[[19.5,21.5],[40.5,21.5]],turrets:[[11.5,25],[48.5,25]],carts:[[17,9.5],[43,9.5]],channel:[26,18,33,28],hp:55000},
    east:{w:56,h:44,seal:30,relic:'wingBellPillar',relics:[[17.5,22.5],[38.5,22.5]],turrets:[],carts:[[15,9.5],[41,9.5]],bellAt:[28,22.5],poison:[[8,26,16,29],[40,26,48,29]],hp:50000},
    south:{w:58,h:42,seal:29,relic:'wingTrough',relics:[[13.5,22],[29,20.5],[44.5,22]],turrets:[],carts:[[16,9.5],[42,9.5]],pillars:[[19,19],[35,19],[19,24],[35,24]],hp:58000}
  };
  // v2.44c 31부 3-2: 날개 기믹 효과·군단장 소환. 처음 값
  const FX={revive:{r:12,delay:12,hp:.5},obeliskBlast:{r:8,ratio:.4},
    bolt:{every:14,n:8,r:2.6,warn:1.6,power:120,cap:.07},bell:{r:6,ratio:.8},poison:{every:1,power:14,cap:.03},
    summon:{north:{every:20,roles:{melee:10,shot:4}},east:{every:20,roles:{shot:6,bomb:6}},west:{every:22,roles:{armor:8,melee:4}},south:{every:19,roles:{melee:12}}},
    // v2.44d 서·남 기믹과 네 날개 맞물림(31부 3-3)
    crucible:{warn:1.8,flood:4,ratio:.6,stun:2.5,allyPower:12,allyCap:.02},trough:{r:7,ratio:.35,haste:1.2},
    shell:{every:4.5,warn:1.3,r:2,power:150,cap:.1,range:22},bombard:{every:16,r:4.5,ratio:.18},supportBolt:{every:22,n:2},shade:{every:32,n:22}};
  DATA.DEMON_WING_FX=FX;
  const RULE={hits:{seal:18,wingObelisk:14,wingCrucible:14,wingBellPillar:15,wingTrough:12,wingTurret:10,wingCart:10},first:36,wave:{every:7,n:10},guards:64,cap:135,solo:4,perExtra:.15,
    cart:{red:30,orange:10},reward:{gold:1700,xp:14000,shard:6,ash:12,gear:'wingWin',extra:.5}};
  DATA.DEMON_WING_RULE=RULE;
  const keyOf=c=>(c?.dungeon||'').replace('demon_wing_','');
  const isWing=c=>c?.map?.shape==='wing';
  const point=(x,y)=>({x,y});
  function layout(c,cap){
    const k=keyOf(c),D=DW[k],W=D.w,H=D.h,cx=W/2;
    const m={width:W,height:H,shape:'wing',cap,freeRoam:true,maze:true,bossGate:null,tiles:Array.from({length:H},()=>Array(W).fill('wall'))};
    const set=(x0,y0,x1,y1,t)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)m.tiles[y][x]=t;};
    set(3,3,W-4,H-4,'tfloor');                                   // 바깥 통짜 벽 3겹
    set(3,15,W-4,16,'wall');set(cx-4,15,cx+3,16,'tfloor');        // 단상 격벽 + 결계 자리(8칸)
    set(3,D.seal,W-4,D.seal+1,'wall');set(cx-4,D.seal,cx+3,D.seal+1,'tfloor');set(7,D.seal,12,D.seal+1,'tfloor');set(W-13,D.seal,W-8,D.seal+1,'tfloor');   // 1구간 격벽 + 가운데·보조문
    for(const [x,y] of D.pillars||[])set(x,y,x+3,y+3,'wall');    // 사육장 통짜 기둥 4×4
    m.entry=point(cx,H-4.5);m.exit=point(cx,3.5);m.center=point(cx,22);m.shortcut=point(cx,D.seal-1.5);
    m.sections=[{id:'WING',kind:'boss',room:0,top:0,bottom:H,center:cx,holes:[0]}];
    m.stairs=[m.exit.x,m.exit.y];m.entry=[m.entry.x,m.entry.y];return m;
  }
  const ownerOf=w=>w.players.find(a=>a.caveInput) || w.localActor || w.players[0];
  const stateOf=p=>window.GAME?.siegeState && p?.regions ? GAME.siegeState(p) : null;
  function syncLocks(c){
    const k=keyOf(c),D=DW[k],W=D.w,cx=W/2,O=c.wing;c.lockedTiles.clear();
    const lock=(x0,y0,x1,y1)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)c.lockedTiles.add(y*W+x);};
    if(O.stage<2){lock(cx-4,D.seal,cx+3,D.seal+1);lock(7,D.seal,12,D.seal+1);lock(W-13,D.seal,W-8,D.seal+1);}
    if(O.stage<3)lock(cx-4,15,cx+3,16);
    c.walkFields?.clear();
  }
  function reset(w,c){
    const k=keyOf(c),D=DW[k],cx=D.w/2,owner=ownerOf(w),ds=stateOf(owner),put=(kind,x,y,hp,extra={})=>{const o={kind,x,y,hp,max:hp,...extra};c.objects.push(o);return o;};
    const side=DATA.DEMON_WINGS[k].sideRoute,ambush=!!(ds && !ds.outer.gateBroken && side && owner.regions?.[side]?.bossFirst),shortcut=!!ds?.wings?.[k];
    c.wing={key:k,stage:shortcut?2:1,ambush,shortcut,focus:ds?.focusWing===k,waveAt:w.t+3,started:false,bossUp:false,addWave:0,cartUp:false,
      conq:{north:!!ds?.wings?.north,west:!!ds?.wings?.west,east:!!ds?.wings?.east,south:!!ds?.wings?.south},floods:[],shells:[],shellAt:w.t+3,bombAt:w.t+8,sboltAt:w.t+10,shadeAt:w.t+20,
      revives:[],revived:0,noRevive:!!ds?.wings?.east,bolts:[],boltAt:w.t+6,bellDown:false,poisonAt:w.t+1,noPoison:!!ds?.wings?.south,sumAt:0};
    const seal=Math.round(RULE.hits.seal*(ambush?DATA.DEMON_WING_RULES.ambushPillar:1));
    put('wingSeal',cx,D.seal+.5,shortcut?0:seal);
    for(const [x,y] of D.relics){const hp=RULE.hits[D.relic];put(D.relic,x,y,shortcut?Math.ceil(hp*DATA.DEMON_WING_RULES.shortcutHits):hp,{relic:true});}
    for(const [x,y] of D.turrets)put('wingTurret',x,y,ds?.wings?.west?0:RULE.hits.wingTurret);   // 서쪽 병기창을 깬 회차면 적 포대 침묵
    if(shortcut){const [x,y]=[c.map.shortcut.x,c.map.shortcut.y];c.map.entry=[x,y];for(const a of w.players.filter(a=>a.caveInput)){a.x=x;a.y=y;}}   // 31부 3-4 도르래 지름길
    syncLocks(c);
  }
  const left=(c,f)=>c.objects.filter(o=>o.hp>0 && f(o)).length;
  function blocked(c,o){ return !!c.wing && o.relic && c.wing.stage<2; }
  function spawnAt(w,c,p,n,at,spread=2.2){
    n=Abyss.count(c,n);   // v2.49b 증원 물량
    const roles=CaveRooms.config[c.dungeon].roamRoles;
    for(let i=0;i<n && w.horde.active<c.map.cap;i++){
      const x=at[0]+(w.rng()-.5)*spread*2,y=at[1]+(w.rng()-.5)*spread*2;
      const pos=CaveRooms.open(c,x,y)?{x,y}:{x:at[0],y:at[1]};
      const role=roles[(c.spawned=(c.spawned||0)+1)%roles.length];
      const m=CaveRooms.spawn(w,p,1,[role],pos);if(m)m.wingWave=c.wing.stage;
    }
  }
  function frontOf(c){
    const D=DW[keyOf(c)],cx=D.w/2,O=c.wing;
    if(O.stage===1)return [[cx,D.seal+4],[10,D.seal+4],[D.w-10,D.seal+4]];
    if(O.stage===2)return c.objects.filter(o=>o.relic && o.hp>0).map(o=>[o.x,o.y+1.5]);
    return [[cx,11]];
  }
  function stageUp(w,c,p,say){
    const O=c.wing;
    if(O.stage===1 && !left(c,o=>o.kind==='wingSeal')){O.stage=2;say&&say('봉인 기둥이 부서졌다! 광장의 '+relicName(c)+'을(를) 부숴라.');}
    if(O.stage===2 && !left(c,o=>o.relic)){O.stage=3;raiseBoss(w,c,p);say&&say(DATA.DEMON_WINGS[O.key].bossName+'이(가) 단상에 나타났다!');}
    syncLocks(c);
  }
  const RELIC_NAME={wingObelisk:'부활 비석',wingCrucible:'마력 도가니',wingBellPillar:'대종 사슬 기둥',wingTrough:'광폭 먹이통'};
  const relicName=c=>RELIC_NAME[DW[keyOf(c)].relic];
  function raiseBoss(w,c,p){
    const O=c.wing;if(O.bossUp)return;O.bossUp=true;
    const D=DW[O.key],cx=D.w/2,h=w.horde,cfg=CaveRooms.config[c.dungeon],b=CaveRooms.bossOf(c),cap=c.map.cap;c.map.cap=Infinity;
    let m;try{m=CaveRooms.spawn(w,p,1,['elite'],{x:cx,y:8});}finally{c.map.cap=cap;}
    if(!m)return;
    const nTeam=w.players.filter(a=>a.caveInput && !a.dead).length;
    m.kind=b.kind;m.d={...m.d,...DATA.MONSTERS[b.kind],tier:m.d.tier};m.boss=true;m.hp=m.max=Math.round(D.hp*(1+Math.max(0,nTeam-RULE.solo)*RULE.perExtra));m.wingBoss=O.key;
    m.dungeonBoss={...b,name:cfg.bossName||b.name,thresholds:[.66,.33],phases:b.phases.map(({patterns})=>({patterns}))};
    c.waves=9;c.bossId=m.id;c.fight={get m(){return h.byId.get(c.bossId);},age:0,next:2,basic:0,recovery:0,phase:0,queue:[],addAt:0,pools:[]};BOSS_PARTS.init(c.fight);
    c.map.cap=Infinity;try{spawnAt(w,c,p,Math.round(RULE.guards/2),[cx,10],6);}finally{c.map.cap=cap;}
  }
  function broke(w,p,o){
    const c=w.horde.cave,b=HordeCave.share(c,p);
    b.gold=(b.gold||0)+(o.kind==='wingSeal'?80:o.relic?60:25);
    c.flashes?.push({x:o.x,y:o.y,r:o.relic?3:2,color:'#48e5e0',at:w.t});
    const foes=()=>w.monsters.filter(m=>!m.dead && m.hp>0 && !m.boss),hitR=(x,y,r,ratio)=>{for(const m of foes())if(Math.hypot(m.x-x,m.y-y)<=r)HordeTrial.hit(p,w,m,Math.max(1,m.max*ratio),false,{},null,true);};
    if(o.kind==='wingObelisk'){hitR(o.x,o.y,FX.obeliskBlast.r,FX.obeliskBlast.ratio);c.flashes?.push({x:o.x,y:o.y,r:FX.obeliskBlast.r,color:'#9fd8ff',at:w.t});}   // 청백 충격파
    if(o.kind==='wingBellPillar' && !left(c,x=>x.kind==='wingBellPillar')){   // 두 기둥 다 → 대종 추락, 낙뢰 멈춤
      const [bx,by]=DW.east.bellAt;c.wing.bellDown=true;c.wing.bolts.length=0;hitR(bx,by,FX.bell.r,FX.bell.ratio);c.flashes?.push({x:bx,y:by,r:FX.bell.r,color:'#8c52ff',at:w.t});GAME.say?.('흑마력 대종이 광장 한가운데로 떨어졌다!','gold');}
    if(o.kind==='wingCrucible'){c.wing.floods.push({at:w.t+FX.crucible.warn,until:w.t+FX.crucible.warn+FX.crucible.flood,hit:false,allyAt:0});GAME.say?.('도가니가 기울었다 · 청백 쇳물이 수로로 쏟아진다!','gold');}
    if(o.kind==='wingTrough'){hitR(o.x,o.y,FX.trough.r,FX.trough.ratio);for(const m of foes())if(Math.hypot(m.x-o.x,m.y-o.y)<=FX.trough.r)m.wingWeak=true;c.flashes?.push({x:o.x,y:o.y,r:FX.trough.r,color:'#8c52ff',at:w.t});}
    if(o.kind==='wingCart'){const sc=w.horde?.cave?.supplyCut||1,K={red:Math.round(RULE.cart.red*sc),orange:Math.round(RULE.cart.orange*sc)};for(const a of w.players.filter(a=>a.caveInput && !a.dead)){a.inv.red=(a.inv.red||0)+K.red;a.inv.orange=(a.inv.orange||0)+K.orange;}GAME.say?.('보급 수레 · 빨간 물약 +'+K.red+' 주황 물약 +'+K.orange,'gold');return;}
    stageUp(w,c,p,t=>GAME.say?.(t,'gold'));
  }
  function tick(w,p,dt,api,alive){
    const c=w.horde.cave,O=c.wing;if(!O)return;
    if(c.phase==='clear')return (w.activeInstance?Math.hypot(p.x-c.map.exit.x,p.y-c.map.exit.y)<=1.6:alive.some(a=>Math.hypot(a.x-c.map.exit.x,a.y-c.map.exit.y)<=1.6))?'exit':undefined;
    if(c.phase==='entry'){c.phase='fight';c.start=w.t;}
    if(!O.started){O.started=true;const f=frontOf(c);for(const at of f)spawnAt(w,c,p,Math.ceil(RULE.first/Math.max(1,f.length)),at,3);}
    if(O.stage<3 && w.t>=O.waveAt){
      O.waveAt=w.t+RULE.wave.every;
      const f=frontOf(c);if(f.length){const n=Math.round(RULE.wave.n*(O.focus?DATA.DEMON_WING_RULES.focusMul:1));spawnAt(w,c,p,n,f[Math.floor(w.rng()*f.length)],2.5);}
    }
    if(O.bossUp){
      const m=w.horde.byId.get(c.bossId),th=[.66,.33],D=DW[O.key];
      while(m && O.addWave<th.length && m.hp<=m.max*th[O.addWave]){const cap=c.map.cap;c.map.cap=Infinity;try{spawnAt(w,c,p,Math.round(RULE.guards/4),[D.w/2,11],6);}finally{c.map.cap=cap;}O.addWave++;}
      if(m && !O.cartUp && m.hp<=m.max*.9){O.cartUp=true;for(const [x,y] of D.carts)c.objects.push({kind:'wingCart',x,y,hp:RULE.hits.wingCart,max:RULE.hits.wingCart});GAME.say?.('단상 양옆에 노획 보급 수레 · 부수면 물약','gold');}
    }
    effects(w,c,p,alive);
    if(c.fight)HordeCave.bossTick(w,alive,dt);
  }
  function effects(w,c,p,alive){
    const O=c.wing,D=DW[O.key],hurt=(a,x,y,P)=>HordeTrial.hurt(a,w,{x,y,dead:true,d:null},P.power,P.cap);
    for(const r of O.revives.splice(0)){   // 북: 비석 곁 해골 1회 부활
      if(w.t<r.at){O.revives.push(r);continue;}
      if(!left(c,o=>o.kind==='wingObelisk') || w.horde.active>=c.map.cap)continue;
      const m=CaveRooms.spawn(w,p,1,[r.role],{x:r.x,y:r.y});
      if(m){m.hp=Math.max(1,Math.round(m.max*FX.revive.hp));m.revived=true;m.wingRevived=true;O.revived++;c.flashes?.push({x:r.x,y:r.y,r:1.4,color:'#9fd8ff',at:w.t});}
    }
    if(O.key==='east' && !O.bellDown && w.t>=O.boltAt && alive.length){   // 동: 종소리 낙뢰
      O.boltAt=w.t+FX.bolt.every;
      for(let i=0;i<FX.bolt.n;i++){const a=alive[i%alive.length],x=a.x+(w.rng()-.5)*9,y=a.y+(w.rng()-.5)*7;if(CaveRooms.open(c,x,y))O.bolts.push({x,y,at:w.t+FX.bolt.warn});}
    }
    for(const b of O.bolts.splice(0)){
      if(w.t<b.at){O.bolts.push(b);continue;}
      c.flashes?.push({x:b.x,y:b.y,r:FX.bolt.r,color:'#8c52ff',at:w.t});
      for(const a of alive)if(Math.hypot(a.x-b.x,a.y-b.y)<=FX.bolt.r)hurt(a,b.x,b.y,FX.bolt);
    }
    if(D.poison && !O.noPoison && w.t>=O.poisonAt){   // 동: 독침수 바닥(남쪽 사육장을 깨면 사라짐)
      O.poisonAt=w.t+FX.poison.every;
      for(const a of alive)if(D.poison.some(([x0,y0,x1,y1])=>a.x>=x0 && a.x<x1+1 && a.y>=y0 && a.y<y1+1))hurt(a,a.x,a.y,FX.poison);
    }
    const foes=w.monsters.filter(m=>!m.dead && m.hp>0 && !m.boss),hitM=(m,ratio)=>HordeTrial.hit(p,w,m,Math.max(1,m.max*ratio),false,{},null,true);
    if(D.channel)for(const f of O.floods){   // 서: 청백 쇳물 범람(수로 위 적 60% + 경직, 아군은 약하게)
      const [x0,y0,x1,y1]=D.channel,inCh=a=>a.x>=x0 && a.x<x1+1 && a.y>=y0 && a.y<y1+1;
      if(w.t>=f.at && !f.hit){f.hit=true;for(const m of foes)if(inCh(m)){hitM(m,FX.crucible.ratio);m.stunUntil=Math.max(m.stunUntil||0,w.t+FX.crucible.stun);}c.flashes?.push({x:(x0+x1+1)/2,y:(y0+y1+1)/2,r:5,color:'#48e5e0',at:w.t});}
      if(w.t>=f.at && w.t<f.until && w.t>=f.allyAt){f.allyAt=w.t+1;for(const a of alive)if(inCh(a))hurt(a,a.x,a.y,{power:FX.crucible.allyPower,cap:FX.crucible.allyCap});}
    }
    O.floods=O.floods.filter(f=>w.t<f.until);
    if(D.relic==='wingTrough'){const on=left(c,o=>o.kind==='wingTrough')>0;for(const m of foes)if(m.kind==='blightBeast')m.roomSpeed=(m.baseSpeed||1)*(on?FX.trough.haste:1);}   // 남: 먹이통이 성하면 마수 +20%
    for(const s of O.shells.splice(0)){   // 적 지원 포대(서쪽 병기창을 깨면 처음부터 침묵)
      if(w.t<s.at){O.shells.push(s);continue;}
      c.flashes?.push({x:s.x,y:s.y,r:FX.shell.r,color:'#8c52ff',at:w.t});
      for(const a of alive)if(Math.hypot(a.x-s.x,a.y-s.y)<=FX.shell.r)hurt(a,s.x,s.y,FX.shell);
    }
    if(w.t>=O.shellAt){O.shellAt=w.t+FX.shell.every;for(const t of c.objects)if(t.kind==='wingTurret' && t.hp>0){const tg=alive.filter(a=>Math.hypot(a.x-t.x,a.y-t.y)<=FX.shell.range);if(tg.length){const a=tg[Math.floor(w.rng()*tg.length)];O.shells.push({x:a.x+(w.rng()-.5)*1.5,y:a.y+(w.rng()-.5)*1.5,at:w.t+FX.shell.warn});}}}
    if(O.conq.west && w.t>=O.bombAt && foes.length){   // 맞물림 ③: 아군 노획 청록 포격
      O.bombAt=w.t+FX.bombard.every;const m=foes[Math.floor(w.rng()*foes.length)];
      c.flashes?.push({x:m.x,y:m.y,r:FX.bombard.r,color:'#48e5e0',at:w.t});for(const o of foes)if(Math.hypot(o.x-m.x,o.y-m.y)<=FX.bombard.r)hitM(o,FX.bombard.ratio);
    }
    if(O.key!=='east' && !O.conq.east && w.t>=O.sboltAt && alive.length){   // 동쪽 종탑이 서 있으면 22초마다 원거리 낙뢰 2발
      O.sboltAt=w.t+FX.supportBolt.every;for(let i=0;i<FX.supportBolt.n;i++){const a=alive[i%alive.length];O.bolts.push({x:a.x+(w.rng()-.5)*2,y:a.y+(w.rng()-.5)*2,at:w.t+FX.bolt.warn});}
    }
    if(O.key!=='north' && !O.conq.north && O.stage<4 && w.t>=O.shadeAt){   // 북쪽 사령탑이 서 있으면 32초마다 망령 증원
      O.shadeAt=w.t+FX.shade.every;O.shades=(O.shades||0)+1;const f=frontOf(c);if(f.length)spawnAt(w,c,p,FX.shade.n,f[Math.floor(w.rng()*f.length)],3);
    }
    const S=FX.summon[O.key];   // 군단장 정기 소환
    if(S && O.bossUp && w.t>=O.sumAt){
      const m=w.horde.byId.get(c.bossId);
      if(O.sumAt && m && !m.dead)for(const [role,n] of Object.entries(S.roles))for(let i=0;i<n && w.horde.active<c.map.cap;i++){const x=m.x+(w.rng()-.5)*8,y=m.y+2+(w.rng()-.5)*4;CaveRooms.spawn(w,p,1,[role],CaveRooms.open(c,x,y)?{x,y}:{x:m.x,y:m.y+2});}   // 상한 135 안에서만
      O.sumAt=w.t+S.every;
    }
  }
  function onDeath(w,c,m){
    const O=c.wing;if(!O || O.key!=='north' || O.noRevive || m.boss || m.revived || m.d?.material!=='bone')return;
    if(!c.objects.some(o=>o.kind==='wingObelisk' && o.hp>0 && Math.hypot(o.x-m.x,o.y-m.y)<=FX.revive.r))return;
    O.revives.push({x:m.x,y:m.y,at:w.t+FX.revive.delay,role:m.role==='shooter'?'shot':'melee'});
  }
  function finish(w,c,actor){
    const O=c.wing;if(!O || O.done)return;O.done=true;O.stage=4;c.phase='clear';
    const team=w.players.filter(a=>a.caveInput && a.hp>0 && !a.dead),R=RULE.reward,WR=DATA.DEMON_WING_RULES,D=DW[O.key];
    for(const a of team.length?team:[actor]){
      const ds=stateOf(a),weekFirst=!ds?.wings?.[O.key],r=ds?GAME.clearDemonWing(a,O.key,c.abyss?.tier):null,b=HordeCave.share(c,a),focus=ds?.focusWing===O.key;
      b.gold+=R.gold;b.obsidianShard=(b.obsidianShard||0)+R.shard;b.ash=(b.ash||0)+R.ash;b.legionSeal=(b.legionSeal||0)+WR.seal+(weekFirst?WR.sealFirstWeek:0);
      const sc=focus?WR.focusScroll:WR.scroll;for(let i=0;i<sc;i++)b[i%2?'armor':'weapon']++;
      if(r?.bonus){const B=r.bonus;b.legionSeal+=B.legionSeal;b.gold+=B.gold;for(let i=0;i<B.scroll;i++)b[i%2?'armor':'weapon']++;GAME.say?.('네 날개 완주! 군단 인장 +'+B.legionSeal+' · 주문서 +'+B.scroll+' · '+B.gold+'금','gold');}
      GAME.awardXp?.(a,R.xp);
      const at={x:D.w/2,y:8};KnightGear.award(a,w,R.gear,at,c.marks);if(w.rng()<R.extra)KnightGear.award(a,w,R.gear,at,c.marks);
      Abyss.stagePay(w,c,b,'wing',weekFirst,R.gold,a);   // v2.49c
    }
    c.lockedTiles.clear();c.walkFields?.clear();
    for(const m of w.monsters.slice())if(!m.dead && !m.boss)HordeTrial.hit(actor,w,m,m.hp+1,false,{},null,true);
  }
  function goal(c,a,h){   // v2.44e 자동 사냥 목표. 파티장마다 다른 파티가 노리지 않은 기믹을 먼저(31부 5-1, 거리 ×0.6)
    if(!c?.wing)return null;
    if(c.phase==='clear')return c.map.exit;
    if(c.wing.stage===1)return c.objects.find(o=>o.kind==='wingSeal' && o.hp>0)||null;
    if(c.wing.stage===2){
      const list=c.objects.filter(o=>o.relic && o.hp>0);if(!list.length)return null;if(!a)return list[0];
      const aims=c.wing.aims||={},taken=new Set(Object.entries(aims).filter(([id])=>id!==String(a.id)).map(([,i])=>i));
      const pick=list.reduce((best,o)=>{const s=Math.hypot(o.x-a.x,o.y-a.y)*(taken.has(c.objects.indexOf(o))?1:.6);return !best || s<best.s?{o,s}:best;},null).o;
      aims[a.id]=c.objects.indexOf(pick);return pick;
    }
    const boss=h?.byId?.get(c.bossId),cart=c.objects.find(o=>o.kind==='wingCart' && o.hp>0);
    if(cart && boss && boss.hp<=boss.max*.45)return cart;   // 31부 5-3 ④: 군단장 45% 아래면 수레부터
    return null;
  }
  function status(c){
    const O=c?.wing;if(!O)return '';
    const name=DATA.DEMON_WINGS[O.key].short;
    if(c.phase==='clear')return name+' 정복 · 위쪽 출구로';
    const badge=(O.conq.west?' · 노획 포격':'')+(O.key!=='north' && O.conq.north?' · 망령 증원 끊김':'')+(O.key==='north' && O.noRevive?' · 부활 끊김':'')+(O.key==='east' && O.noPoison?' · 독 바닥 없음':'')+(O.key==='east' && O.bellDown?' · 낙뢰 멈춤':'');
    if(O.stage===1)return name+' 1구간 · 사슬 봉인 기둥'+(O.ambush?' (기습 -50%)':'')+badge;
    if(O.stage===2)return name+' 2구간 · '+relicName(c)+' '+left(c,o=>o.relic)+'기'+(O.shortcut?' · ⚡지름길':'')+badge;
    return name+' 3구간 · '+DATA.DEMON_WINGS[O.key].bossName;
  }
  return {layout,reset,tick,blocked,broke,finish,goal,status,isWing,syncLocks,keyOf,onDeath};
})();

// v2.46b 마왕성 4단계(33부 2·3절, 주인 '추천대로' 12-18): 내성 회랑 52×48.
// 1구간 쌍둥이 봉인륜(한쪽을 깨면 45초 공명, 그 안에 반대편까지 → 두 다리 결계가 함께 열림) → 2구간 친위 광장 사슬 4·제어석 → 3구간 친위 기사단장 2인조.
// 깬 날개는 사슬 기둥이 처음부터 부서져 있고, 안 깬 날개 1곳마다 쌍보스 체력 +25%·받는 피해 −10%p(결정 ①). 처음 값
window.InnerSanctum=(()=>{
  const I=DATA.DEMON_INNER,WK=['north','west','east','south'];
  const isInner=c=>c?.map?.shape==='inner';
  const point=(x,y)=>({x,y});
  const ownerOf=w=>w.players.find(a=>a.caveInput) || w.localActor || w.players[0];
  const stateOf=p=>window.GAME?.siegeState && p?.regions ? GAME.siegeState(p) : null;
  const left=(c,f)=>c.objects.filter(o=>o.hp>0 && f(o)).length;
  const team=w=>w.players.filter(a=>a.caveInput && a.hp>0 && !a.dead);
  const say=t=>GAME.say?.(t,'gold');
  const CHAIN_X=[15.5,22.5,29.5,36.5],TURRETS=[[6.5,27.5],[45.5,27.5],[6.5,18.5],[45.5,18.5]],BOSS_AT={blade:[20,8],ward:[32,8]},CARTS=[[10,8.5],[42,8.5]];
  const BOSS_KIND={blade:'innerCaptainBlade',ward:'innerCaptainWard'},BOSS_COL={blade:'#48e5e0',ward:'#c77dff'};
  function layout(c,cap){
    const W=I.w,H=I.h,m={width:W,height:H,shape:'inner',cap,freeRoam:true,maze:true,bossGate:null,tiles:Array.from({length:H},()=>Array(W).fill('wall'))};
    const set=(x0,y0,x1,y1,t)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)m.tiles[y][x]=t;};
    set(3,3,48,12,'tfloor');set(22,13,29,14,'tfloor');set(3,15,48,21,'tfloor');   // 결전장 · 친위 대문 · 친위 광장
    set(6,22,17,33,'tfloor');set(34,22,45,33,'tfloor');set(3,34,48,44,'tfloor');  // 서교 · 동교 · 남단 집결 광장(가운데 심연 협곡은 통짜 벽)
    m.entry=point(26,43.5);m.exit=point(26,3.5);m.center=point(26,19.5);m.shortcut=point(26,21.5);
    m.sections=[{id:'INNER',kind:'boss',room:0,top:0,bottom:H,center:26,holes:[0]}];
    m.stairs=[m.exit.x,m.exit.y];m.entry=[m.entry.x,m.entry.y];return m;
  }
  function syncLocks(c){
    const O=c.inner,W=I.w;c.lockedTiles.clear();
    const lock=(x0,y0,x1,y1)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)c.lockedTiles.add(y*W+x);};
    if(O.stage<2){lock(6,22,17,23);lock(34,22,45,23);}   // 두 다리 북단 결계(두 봉인륜이 함께 깨질 때 동시에)
    if(O.stage<3)lock(22,13,29,14);                     // 친위 대문
    c.walkFields?.clear();
  }
  function reset(w,c){
    const owner=ownerOf(w),ds=stateOf(owner),conq=Object.fromEntries(WK.map(k=>[k,!!ds?.wings?.[k]])),missing=WK.filter(k=>!conq[k]).length,shortcut=!!ds?.inner?.bridgesOpen;
    const put=(kind,x,y,hp,extra={})=>{const o={kind,x,y,hp,max:Math.max(1,hp),...extra};c.objects.push(o);return o;};
    c.inner={stage:shortcut?2:1,conq,missing,shortcut,started:false,waveAt:w.t+3,resUntil:0,bossUp:false,bosses:{},addWave:0,cartUp:false,rage:false,
      revives:[],bolts:[],shells:[],warns:[],shellAt:w.t+3,boltAt:w.t+6,poisonAt:w.t+1,done:false};
    for(const [x,side] of [[11.5,'west'],[40.5,'east']])put('innerWheel',x,27.5,shortcut?0:I.hits.wheel,{side,max:I.hits.wheel});
    for(const [x,y] of TURRETS)put('innerTurret',x,y,conq.west?0:I.hits.turret,{max:I.hits.turret});   // 서쪽 병기창을 깼으면 포대 침묵
    WK.forEach((k,i)=>put('innerChain',CHAIN_X[i],17.5,conq[k]?0:I.hits.chain,{wing:k,max:I.hits.chain}));   // 깬 날개의 사슬은 처음부터 잔해
    put('innerCore',26,19.5,I.hits.core);
    if(shortcut){const {x,y}=c.map.shortcut;c.map.entry=[x,y];for(const a of w.players.filter(a=>a.caveInput)){a.x=x;a.y=y;}}   // 33부 3-3 쌍둥이교 지름길
    syncLocks(c);
  }
  function blocked(c,o){
    const O=c.inner;if(!O)return false;
    if(o.kind==='innerChain')return O.stage<2;
    if(o.kind==='innerCore')return O.stage<2 || left(c,x=>x.kind==='innerChain')>0;
    return false;
  }
  function spawnAt(w,c,p,n,at,spread=2.2,force=false){
    n=Abyss.count(c,n);   // v2.49b 증원 물량
    const roles=CaveRooms.config[c.dungeon].roamRoles,cap=c.map.cap;if(force)c.map.cap=Infinity;
    try{for(let i=0;i<n && w.horde.active<c.map.cap;i++){
      const x=at[0]+(w.rng()-.5)*spread*2,y=at[1]+(w.rng()-.5)*spread*2;
      const role=roles[(c.spawned=(c.spawned||0)+1)%roles.length];
      CaveRooms.spawn(w,p,1,[role],CaveRooms.open(c,x,y)?{x,y}:{x:at[0],y:at[1]});
    }}finally{c.map.cap=cap;}
  }
  function frontOf(c){
    const O=c.inner;
    if(O.stage===1)return c.objects.filter(o=>o.kind==='innerWheel' && o.hp>0).map(o=>[o.x,o.y+2.5]).concat([[26,38]]);
    if(O.stage===2){const l=c.objects.filter(o=>(o.kind==='innerChain' || o.kind==='innerCore') && o.hp>0).map(o=>[o.x,o.y+1.5]);return l.length?l:[[26,19]];}
    return [[26,9]];
  }
  function setState(w,f){for(const a of team(w).length?team(w):[ownerOf(w)]){const ds=stateOf(a);if(ds){ds.inner||={};f(ds.inner);}}}
  function broke(w,p,o){
    const c=w.horde.cave,O=c.inner,b=HordeCave.share(c,p);
    b.gold=(b.gold||0)+(o.kind==='innerWheel'?90:o.kind==='innerCore'?120:30);
    c.flashes?.push({x:o.x,y:o.y,r:2.4,color:'#48e5e0',at:w.t});
    if(o.kind==='innerWheel'){
      const other=c.objects.find(x=>x.kind==='innerWheel' && x!==o);
      if(other && other.hp>0){o.resonating=true;O.resUntil=w.t+I.resonance;say('봉인륜이 공명한다! '+I.resonance+'초 안에 반대편 봉인륜을 부숴라');}
      else{O.resUntil=0;for(const x of c.objects)if(x.kind==='innerWheel')x.resonating=false;O.stage=2;setState(w,s=>s.bridgesOpen=true);say('쌍둥이 봉인륜이 함께 부서졌다! 두 다리 결계가 열린다 · 다음 주까지 지름길');}
    }
    if(o.kind==='innerChain'){const n=left(c,x=>x.kind==='innerChain');say(n?'사슬 기둥 하나가 끊어졌다 · '+n+'개 남음':'사슬이 모두 끊어졌다! 가운데 친위 결계 제어석을 부숴라');}
    if(o.kind==='innerCore'){O.stage=3;setState(w,s=>s.chainsBroken=true);raiseBosses(w,c,p);say('친위 대문이 열렸다! 검성 발카르와 방패장 모르가가 나섰다');}
    if(o.kind==='innerCart'){const K=I.cart,mul=(O.conq.south?K.southMul:1)*(w.horde?.cave?.supplyCut||1),red=Math.round(K.red*mul),orange=Math.round(K.orange*mul);for(const a of team(w)){a.inv.red=(a.inv.red||0)+red;a.inv.orange=(a.inv.orange||0)+orange;}say('보급 수레 · 빨간 물약 +'+red+' 주황 물약 +'+orange);}
    syncLocks(c);
  }
  function raiseBosses(w,c,p){
    const O=c.inner;if(O.bossUp)return;O.bossUp=true;
    const n=team(w).length,hp=Math.round(I.hp*(1+O.missing*I.missing.hp)*(1+Math.max(0,n-I.solo)*I.perExtra)),cut=Math.min(I.cutMax,O.missing*I.missing.cut);
    for(const side of ['blade','ward']){
      const cap=c.map.cap;c.map.cap=Infinity;let m;
      try{m=CaveRooms.spawn(w,p,1,['elite'],{x:BOSS_AT[side][0],y:BOSS_AT[side][1]});}finally{c.map.cap=cap;}
      if(!m)continue;
      const kind=BOSS_KIND[side];m.kind=kind;m.d={...m.d,...DATA.MONSTERS[kind],tier:m.d.tier};m.boss=true;m.hp=m.max=hp;m.innerBoss=side;m.innerCut=cut;m.wardHits=0;
      O.bosses[side]=m.id;O['next_'+side]=w.t+2+(side==='ward'?2.2:0);   // 두 예고가 같은 때 겹치지 않게 2.2초 어긋남
    }
    c.bossId=O.bosses.blade;c.waves=9;c.fight=null;
    spawnAt(w,c,p,Math.round(I.guards/2),[26,10],6,true);
  }
  const bossesOf=(w,c)=>['blade','ward'].map(s=>w.horde.byId.get(c.inner.bosses[s])).filter(m=>m && !m.dead && m.hp>0);
  function ratio(w,c){   // 두 단장 합산 체력 비율
    const O=c.inner;let hp=0,max=0;for(const s of ['blade','ward']){const m=w.horde.byId.get(O.bosses[s]);if(!m)continue;max+=m.max;hp+=m.dead?0:Math.max(0,m.hp);}
    return max?hp/max:1;
  }
  // 한 단장이 먼저 쓰러지면: 중간 전리품 + 남은 단장에 혈맹 결계막(18타, 받는 피해 50%↓) + 공격 주기 15% 빠르게. 마지막 단장이면 true
  function down(w,c,m,actor){
    const O=c.inner,rest=bossesOf(w,c).filter(x=>x!==m);
    if(!rest.length)return true;
    for(const a of team(w)){a.inv.orange=(a.inv.orange||0)+I.midDrop.orange;const b=HordeCave.share(c,a);b.obsidianShard=(b.obsidianShard||0)+I.midDrop.shard;}
    const s=rest[0];s.wardHits=I.hits.ward;O.rage=true;c.bossId=s.id;
    c.flashes?.push({x:s.x,y:s.y,r:3,color:'#c77dff',at:w.t});
    say(m.d.name+' 쓰러짐! 주황 물약 +'+I.midDrop.orange+' · '+s.d.name+' 혈맹 각성(결계막 '+I.hits.ward+'타)');
    return false;
  }
  // HordeTrial.hit에서 부름: 강행 돌파 감쇄 · 혈맹 결계막
  function damage(w,m,amount){
    const c=w.horde?.cave;if(!c?.inner || !m.innerBoss)return amount;
    amount*=1-(m.innerCut||0);
    if(m.wardHits>0){amount*=1-I.wardCut;m.wardHits=Math.max(0,m.wardHits-(c.inner.conq.west?2:1));if(!m.wardHits){say('혈맹 결계막이 깨졌다!');c.flashes?.push({x:m.x,y:m.y,r:2.6,color:'#48e5e0',at:w.t});}}
    return amount;
  }
  function onDeath(w,c,m){   // 북쪽 날개를 안 깼으면 친위병 30%가 60% 체력으로 한 번 일어남
    const O=c.inner;if(!O || O.conq.north || m.boss || m.revived || m.kind!=='obsidianGuard' || w.rng()>=I.revive.chance)return;
    O.revives.push({x:m.x,y:m.y,at:w.t+I.revive.delay});
  }
  function finish(w,c,actor){
    const O=c.inner;if(!O || O.done)return;O.done=true;O.stage=4;c.phase='clear';
    const list=team(w);
    for(const a of list.length?list:[actor]){
      const r=stateOf(a)?GAME.clearDemonInner(a,O.missing,c.abyss?.tier):{first:false},R=r.first?I.first:I.repeat,b=HordeCave.share(c,a);
      b.gold=(b.gold||0)+R.gold;b.royalCrest=(b.royalCrest||0)+R.royalCrest;b.obsidianShard=(b.obsidianShard||0)+R.shard;
      b.legionSeal=(b.legionSeal||0)+R.legionSeal+(R.sealExtra && w.rng()<R.sealExtra?1:0);
      const sc=R.scroll+O.missing*(r.first?I.missing.scrollFirst:I.missing.scrollRepeat);for(let i=0;i<sc;i++)b[i%2?'armor':'weapon']=(b[i%2?'armor':'weapon']||0)+1;
      GAME.awardXp?.(a,18000);
      const at={x:26,y:7},n=R.gear+(R.gearExtra && w.rng()<R.gearExtra?1:0);for(let i=0;i<n;i++)KnightGear.award(a,w,'wingWin',at,c.marks);
      Abyss.stagePay(w,c,b,'inner',r.first,R.gold,a);   // v2.49c
    }
    say('친위 기사단장 2인조 격파! 왕좌 봉인 대문의 첫 빗장이 풀렸다'+(O.missing?' · 강행 돌파 '+O.missing+'날개':''));
    c.lockedTiles.clear();c.walkFields?.clear();
    for(const m of w.monsters.slice())if(!m.dead && !m.boss)HordeTrial.hit(actor,w,m,m.hp+1,false,{},null,true);
  }
  // 예고 장판 모양: lane(보스→목표 직선) · circle(보스 둘레) · cross(보스 중심 십자) · donut(품 안은 안전)
  function inShape(s,x,y){
    const dx=x-s.x,dy=y-s.y,d=Math.hypot(dx,dy);
    if(s.kind==='circle')return d<=s.r;
    if(s.kind==='donut')return d>=s.inner && d<=s.r;
    const lane=(ux,uy,half)=>{const t=dx*ux+dy*uy;return t>=-.5 && t<=s.len && Math.abs(dx*uy-dy*ux)<=s.w/2;};
    if(s.kind==='lane')return lane(s.ux,s.uy);
    if(s.kind==='cross')return Math.abs(dy)<=s.w/2 && Math.abs(dx)<=s.len/2 || Math.abs(dx)<=s.w/2 && Math.abs(dy)<=s.len/2;
    return false;
  }
  function danger(c,x,y){return !!c?.inner && (c.inner.warns.some(s=>inShape(s,x,y)) || c.inner.bolts.some(b=>Math.hypot(x-b.x,y-b.y)<=I.bolt.r+.4) || c.inner.shells.some(s=>Math.hypot(x-s.x,y-s.y)<=I.shell.r+.4));}
  function bossTick(w,c,alive){
    const O=c.inner,r=ratio(w,c),phase=O.rage || r<=I.phaseAt[1]?2:r<=I.phaseAt[0]?1:0;
    for(const m of bossesOf(w,c)){
      const side=m.innerBoss,key='next_'+side;if(w.t<O[key] || !alive.length)continue;
      const P=I[side][phase],tg=alive.reduce((a,b)=>Math.hypot(b.x-m.x,b.y-m.y)<Math.hypot(a.x-m.x,a.y-m.y)?b:a),d=Math.hypot(tg.x-m.x,tg.y-m.y)||1;
      O.warns.push({...P,x:m.x,y:m.y,ux:(tg.x-m.x)/d,uy:(tg.y-m.y)/d,at:w.t+P.warn,side,color:BOSS_COL[side]});
      O[key]=w.t+P.warn+P.cd*(O.rage?I.rage:1);
    }
    for(const s of O.warns.splice(0)){
      if(w.t<s.at){O.warns.push(s);continue;}
      c.flashes?.push({x:s.x,y:s.y,r:s.r||s.len/2||3,color:s.color,at:w.t});
      for(const a of alive)if(inShape(s,a.x,a.y))HordeTrial.hurt(a,w,{x:s.x,y:s.y,dead:true,d:null},s.power,I.hitCap);
    }
    if(r<=1){
      while(O.addWave<I.adds.length && r<=I.adds[O.addWave]){spawnAt(w,c,ownerOf(w),Math.round(I.addWave/2),[O.addWave%2?40:12,9],5,true);O.addWave++;}
      if(!O.cartUp && r<=.85){O.cartUp=true;for(const [x,y] of CARTS)c.objects.push({kind:'innerCart',x,y,hp:I.hits.cart,max:I.hits.cart});say('결전장 양옆에 보급 수레 · 부수면 물약');}
    }
  }
  function effects(w,c,p,alive){
    const O=c.inner,hurt=(a,x,y,P)=>HordeTrial.hurt(a,w,{x,y,dead:true,d:null},P.power,P.cap);
    for(const r of O.revives.splice(0)){
      if(w.t<r.at){O.revives.push(r);continue;}
      if(w.horde.active>=c.map.cap)continue;
      const m=CaveRooms.spawn(w,p,1,['armor'],{x:r.x,y:r.y});
      if(m){m.hp=Math.max(1,Math.round(m.max*I.revive.hp));m.revived=true;c.flashes?.push({x:r.x,y:r.y,r:1.4,color:'#48e5e0',at:w.t});}
    }
    if(!O.conq.east && w.t>=O.boltAt && alive.length){   // 동쪽 종탑을 안 깼으면 9초마다 주술 낙뢰
      O.boltAt=w.t+I.bolt.every;
      for(let i=0;i<I.bolt.n;i++){const a=alive[i%alive.length],x=a.x+(w.rng()-.5)*6,y=a.y+(w.rng()-.5)*5;if(CaveRooms.open(c,x,y))O.bolts.push({x,y,at:w.t+I.bolt.warn});}
    }
    for(const b of O.bolts.splice(0)){
      if(w.t<b.at){O.bolts.push(b);continue;}
      c.flashes?.push({x:b.x,y:b.y,r:I.bolt.r,color:'#8c52ff',at:w.t});
      for(const a of alive)if(Math.hypot(a.x-b.x,a.y-b.y)<=I.bolt.r)hurt(a,b.x,b.y,I.bolt);
    }
    if(!O.conq.south && w.t>=O.poisonAt){   // 남쪽 사육장을 안 깼으면 두 다리에 독기
      O.poisonAt=w.t+I.poison.every;
      for(const a of alive)if(a.y>=22 && a.y<34 && (a.x>=6 && a.x<18 || a.x>=34 && a.x<46))hurt(a,a.x,a.y,I.poison);
    }
    for(const s of O.shells.splice(0)){
      if(w.t<s.at){O.shells.push(s);continue;}
      c.flashes?.push({x:s.x,y:s.y,r:I.shell.r,color:'#8c52ff',at:w.t});
      for(const a of alive)if(Math.hypot(a.x-s.x,a.y-s.y)<=I.shell.r)hurt(a,s.x,s.y,I.shell);
    }
    if(w.t>=O.shellAt){O.shellAt=w.t+I.shell.every;for(const t of c.objects)if(t.kind==='innerTurret' && t.hp>0){const tg=alive.filter(a=>Math.hypot(a.x-t.x,a.y-t.y)<=I.shell.range);if(tg.length){const a=tg[Math.floor(w.rng()*tg.length)];O.shells.push({x:a.x+(w.rng()-.5)*1.5,y:a.y+(w.rng()-.5)*1.5,at:w.t+I.shell.warn});}}}
  }
  function tick(w,p,dt,api,alive){
    const c=w.horde.cave,O=c.inner;if(!O)return;
    if(c.phase==='clear')return (w.activeInstance?Math.hypot(p.x-c.map.exit.x,p.y-c.map.exit.y)<=1.6:alive.some(a=>Math.hypot(a.x-c.map.exit.x,a.y-c.map.exit.y)<=1.6))?'exit':undefined;
    if(c.phase==='entry'){c.phase='fight';c.start=w.t;}
    if(!O.started){O.started=true;const f=frontOf(c);for(const at of f)spawnAt(w,c,p,Math.ceil(I.first36/f.length),at,3);}
    if(O.stage===1 && O.resUntil && w.t>O.resUntil){   // 45초가 지나면 먼저 깬 봉인륜이 절반으로 되살아남
      O.resUntil=0;for(const o of c.objects)if(o.kind==='innerWheel' && o.resonating){o.resonating=false;o.hp=Math.ceil(I.hits.wheel*I.regrow);}
      say('공명이 끝났다 · 봉인륜이 절반으로 되살아났다');
    }
    if(O.stage<3 && w.t>=O.waveAt){O.waveAt=w.t+I.wave.every;const f=frontOf(c);spawnAt(w,c,p,I.wave.n,f[Math.floor(w.rng()*f.length)],2.5);}
    if(O.bossUp)bossTick(w,c,alive);
    effects(w,c,p,alive);
    militiaTick(w,c,p);
  }
  // 33부 5-2: [🛡 의용대 · 500G] 혼자일 때 반대편 다리 봉인륜(2구간은 남은 사슬·제어석)을 1초에 1.2타로 두드리는 중갑병 넷(60초). 처음 값
  const MILITIA={gold:500,dur:60,rate:1.2,men:4,splash:{r:2.6,ratio:.1}};
  function militiaTarget(c){
    const O=c.inner,M=O.militia;
    if(O.stage===1)return c.objects.find(o=>o.kind==='innerWheel' && o.side===M.side && o.hp>0) || c.objects.find(o=>o.kind==='innerWheel' && o.hp>0) || null;
    if(O.stage===2)return c.objects.find(o=>o.kind==='innerChain' && o.hp>0) || (blocked(c,c.objects.find(o=>o.kind==='innerCore'))?null:c.objects.find(o=>o.kind==='innerCore' && o.hp>0)) || null;
    return null;
  }
  function militiaTick(w,c,p){
    const O=c.inner,M=O.militia;if(!M)return;
    if(w.t>=M.until || O.stage>=3){O.militia=null;return;}
    const o=militiaTarget(c);M.at=o?{x:o.x,y:o.y}:null;if(!o || w.t<M.hitAt)return;
    M.hitAt=w.t+1/MILITIA.rate;
    o.hp=Math.max(0,o.hp-(O.conq.west?2:1));
    for(const m of w.monsters.slice())if(!m.dead && !m.boss && Math.hypot(m.x-o.x,m.y-o.y)<=MILITIA.splash.r)HordeTrial.hit(p,w,m,Math.max(1,m.max*MILITIA.splash.ratio),false,{},null,true);
    if(o.hp<=0)broke(w,p,o);
  }
  function action(w,c,op,p){
    const O=c?.inner;if(!O || op!=='militia')return false;
    if(O.militia || O.stage>=3 || c.phase!=='fight')return false;
    if((p.gold|0)<MILITIA.gold){GAME.say?.('의용대를 부르려면 '+MILITIA.gold+'금이 필요하다.','dim');return false;}
    p.gold-=MILITIA.gold;
    O.militia={side:p.x<26?'east':'west',until:w.t+MILITIA.dur,hitAt:w.t+1.5,men:MILITIA.men};
    say('의용대 중갑병 '+MILITIA.men+'명이 '+(O.militia.side==='east'?'동쪽':'서쪽')+' 다리로 간다');return true;
  }
  function goal(c,a,h){   // 자동 사냥 목표: 파티마다 다른 봉인륜(31부와 같은 방식, 거리 ×0.6)
    const O=c?.inner;if(!O)return null;
    if(c.phase==='clear')return c.map.exit;
    const pick=list=>{if(!list.length)return null;if(!a)return list[0];
      const aims=O.aims||={},taken=new Set(Object.entries(aims).filter(([id])=>id!==String(a.id)).map(([,i])=>i));
      const o=list.reduce((best,o)=>{const s=Math.hypot(o.x-a.x,o.y-a.y)*(taken.has(c.objects.indexOf(o))?1:.6);return !best || s<best.s?{o,s}:best;},null).o;aims[a.id]=c.objects.indexOf(o);return o;};
    if(O.stage===1){const wheels=c.objects.filter(o=>o.kind==='innerWheel' && o.hp>0);return pick(O.resUntil?wheels:wheels);}
    if(O.stage===2){const ch=c.objects.filter(o=>o.kind==='innerChain' && o.hp>0);return ch.length?pick(ch):c.objects.find(o=>o.kind==='innerCore' && o.hp>0)||null;}
    const cart=c.objects.find(o=>o.kind==='innerCart' && o.hp>0),b=h?.byId?.get(c.bossId);
    if(cart && b && b.hp<=b.max*.45)return cart;
    return null;
  }
  function status(c){
    const O=c?.inner;if(!O)return '';
    if(c.phase==='clear')return '내성 회랑 돌파 · 북쪽 왕좌 대문으로';
    const badge=O.missing?' · 강행 '+O.missing+'날개':' · 사슬 4/4 해제';
    if(O.stage===1)return '1구간 · 쌍둥이 봉인륜'+(O.resUntil?' · 공명 중':'')+badge;
    if(O.stage===2)return '2구간 · 친위 광장 사슬 '+left(c,o=>o.kind==='innerChain')+'개'+(O.shortcut?' · ⚡지름길':'')+badge;
    const h=window.GAME?.S?.world?.horde,pct=s=>{const m=h?.byId?.get(O.bosses[s]);return !m || m.dead || m.hp<=0?'✕':Math.ceil(100*m.hp/m.max)+'%';};
    return '3구간 · 발카르 '+pct('blade')+' · 모르가 '+pct('ward')+(O.rage?' · 혈맹 각성':'');   // 두 단장 체력(머리 위 막대와 함께)
  }
  return {layout,reset,tick,blocked,broke,finish,down,damage,onDeath,goal,status,isInner,syncLocks,danger,inShape,ratio,action,MILITIA};
})();

// v2.47b~c 마왕성 5단계(35부, 주인 결정 2026-12-18 '추천대로'): 심연 왕좌의 방 · 칠흑의 마왕 2형태. 44×44 기둥 없는 팔각 대전당. 처음 값
window.DemonThrone=(()=>{
  const T=DATA.DEMON_THRONE,WK=['north','west','east','south'];
  const isThrone=c=>c?.map?.shape==='throne';
  const point=(x,y)=>({x,y});
  const ownerOf=w=>w.players.find(a=>a.caveInput) || w.localActor || w.players[0];
  const stateOf=p=>window.GAME?.siegeState && p?.regions ? GAME.siegeState(p) : null;
  const team=w=>w.players.filter(a=>a.caveInput && a.hp>0 && !a.dead);
  const say=t=>GAME.say?.(t,'gold');
  const KING_AT=[22,11.5],CORE_AT=[22,6.2],RIFTS=[[6.5,11.5],[37.5,11.5],[5.5,22],[38.5,22]],CARTS1=[[9.5,16.5],[34.5,16.5]],CARTS2=[[9.5,27.5],[34.5,27.5]];
  // 35부 6-2 예고 패턴(보라·청록·황금만). 위력·cap은 처음 값
  const P={
    slash:{kind:'circle',r:4.8,warn:1.15,cd:6.5,power:175,cap:.16,color:'#8c52ff'},
    cross:{kind:'cross',w:2.4,len:32,warn:1.3,cd:8,power:165,cap:.15,color:'#48e5e0'},
    grid:{kind:'grid',gap:4.5,w:2,warn:1.25,cd:8.5,power:185,cap:.16,color:'#48e5e0'},
    pull:{kind:'circle',r:4.6,warn:1.35,cd:10.5,power:205,cap:.18,color:'#8c52ff',pull:{r:11,d:2.2}},
    chase:{kind:'circle',r:2.6,warn:.85,cd:7,power:170,cap:.14,color:'#8c52ff',n:3,gap:.55},
    donut:{kind:'donut',inner:2.8,r:7.8,warn:1.4,cd:8,power:195,cap:.17,color:'#48e5e0'},
    pulse:{kind:'pulse',warn:1.5,every:9,cap:.30,color:'#ffd166'},
    beam:{kind:'lane',w:3.6,len:24,warn:1.05,cd:7.5,power:240,cap:.24,color:'#48e5e0'},
    heat:{base:14,step:.2,every:5,cap:.05}
  };
  const PHASE_PATTERNS=[['slash','cross'],['grid','pull','slash'],['chase','donut','cross'],['beam','chase','donut']];
  function layout(c,cap){
    const W=T.w,H=T.h,m={width:W,height:H,shape:'throne',cap,freeRoam:true,maze:true,bossGate:null,tiles:Array.from({length:H},()=>Array(W).fill('wall'))};
    const set=(x0,y0,x1,y1,t)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)m.tiles[y][x]=t;};
    set(3,3,40,40,'tfloor');   // 기둥 0개 대전당
    for(const [x0,y0] of [[3,3],[35,3],[3,35],[35,35]])set(x0,y0,x0+5,y0+5,'wall');   // 네 귀퉁이 성채벽 6×6
    m.entry=point(22,38.5);m.exit=point(22,3.8);m.center=point(22,22);
    m.sections=[{id:'THRONE',kind:'boss',room:0,top:0,bottom:H,center:22,holes:[0]}];
    m.stairs=[m.exit.x,m.exit.y];m.entry=[m.entry.x,m.entry.y];return m;
  }
  function syncLocks(c){
    const O=c.throne,W=T.w;c.lockedTiles.clear();
    if(O.stage<3)for(let y=3;y<=4;y++)for(let x=19;x<=24;x++)c.lockedTiles.add(y*W+x);   // 북단 출구(왕좌 핵 파쇄 뒤 열림)
    c.walkFields?.clear();
  }
  function reset(w,c){
    const owner=ownerOf(w),ds=stateOf(owner),conq=Object.fromEntries(WK.map(k=>[k,!!ds?.wings?.[k]])),missing=WK.filter(k=>!conq[k]).length;
    c.throne={stage:1,conq,missing,started:false,openAt:w.t+1.5,kingUp:false,kingId:null,phase:0,morphed:false,morphUntil:0,overheatUntil:0,heatFrom:0,heatAt:0,
      waveAt:0,lastWave:false,carts1:false,carts2:false,warns:[],bolts:[],revives:[],next:0,pulseAt:0,boltAt:0,poisonAt:0,done:false,t0:w.t};
    if(c.throneDefend){c.throne.defend={heroes:[],squires:0,waveAt:0,npcAt:0,placed:false,won:false,lost:false};syncLocks(c);return;}   // v2.50c 지키는 판: 왕좌 핵 없음
    c.objects.push({kind:'throneCore',x:CORE_AT[0],y:CORE_AT[1],hp:T.hits.core,max:T.hits.core});
    syncLocks(c);
  }
  function blocked(c,o){return !!c.throne && o.kind==='throneCore' && c.throne.stage<2;}
  function spawnAt(w,c,p,n,at,spread=2.2,force=false){
    n=Abyss.count(c,n);   // v2.49b 증원 물량
    const roles=CaveRooms.config[c.dungeon].roamRoles,cap=c.map.cap;if(force)c.map.cap=Infinity;
    try{for(let i=0;i<n && w.horde.active<c.map.cap;i++){
      const x=at[0]+(w.rng()-.5)*spread*2,y=at[1]+(w.rng()-.5)*spread*2;
      const role=roles[(c.spawned=(c.spawned||0)+1)%roles.length];
      CaveRooms.spawn(w,p,1,[role],CaveRooms.open(c,x,y)?{x,y}:{x:at[0],y:at[1]});
    }}finally{c.map.cap=cap;}
  }
  const kingOf=(w,c)=>{const m=w.horde.byId.get(c.throne.kingId);return m && !m.dead && m.hp>0?m:null;};
  function raiseKing(w,c,p){
    const O=c.throne;if(O.kingUp)return;O.kingUp=true;
    const n=team(w).length,hp=Math.round(T.hp*(1+O.missing*T.missing.hp)*(1+Math.max(0,n-T.solo)*T.perExtra)),cut=Math.min(T.cutMax,O.missing*T.missing.cut);
    const cap=c.map.cap;c.map.cap=Infinity;let m;
    try{m=CaveRooms.spawn(w,p,1,['elite'],{x:KING_AT[0],y:KING_AT[1]});}finally{c.map.cap=cap;}
    if(!m)return;
    m.kind='demonKing';m.d={...m.d,...DATA.MONSTERS.demonKing,tier:m.d.tier};m.boss=true;m.hp=m.max=hp;m.throneBoss=true;m.throneCut=cut;m.noFlee=true;
    O.kingId=m.id;O.next=w.t+2;c.bossId=m.id;c.waves=9;c.fight=null;
    spawnAt(w,c,p,T.open,[22,15],8,true);
    say('칠흑의 마왕이 왕좌에서 일어섰다!'+(O.missing?' · 강행 '+O.missing+'날개(체력 +'+Math.round(O.missing*T.missing.hp*100)+'%)':''));
  }
  function addCarts(c,list){for(const [x,y] of list)c.objects.push({kind:'throneCart',x,y,hp:c.throne.conq.west?Math.ceil(T.hits.cart/2):T.hits.cart,max:T.hits.cart});}
  function morph(w,c,m){   // 45%: 같은 몹이 제자리에서 2형태로(표적·약화·어그로 유지)
    const O=c.throne;O.morphed=true;O.morphUntil=w.t+T.morphSec;
    m.kind='demonKingP2';m.d={...m.d,...DATA.MONSTERS.demonKingP2,tier:m.d.tier};
    c.flashes?.push({x:m.x,y:m.y,r:3.5,color:'#48e5e0',at:w.t},{x:m.x,y:m.y,r:2.4,color:'#8c52ff',at:w.t+.2});
    for(const a of team(w)){const dx=a.x-m.x,dy=a.y-m.y,d=Math.hypot(dx,dy)||1;if(d<=3.5){const nx=a.x+dx/d*1.8,ny=a.y+dy/d*1.8;if(CaveRooms.open(c,nx,ny)){a.x=nx;a.y=ny;}}}
    if(!O.carts2){O.carts2=true;addCarts(c,CARTS2);}
    say('흉갑이 깨지며 마왕이 각성했다! 드러난 심장 — 받는 피해 +'+Math.round((T.p2Taken-1)*100)+'% · 보급 수레 둘 더');
  }
  function ratio(w,c){const m=w.horde.byId.get(c.throne?.kingId);return m?(m.dead?0:Math.max(0,m.hp)/m.max):1;}
  // HordeTrial.hit에서 부름: 강행 감쇄 · 변신 감쇄 · 2형태 약점 · 광선 과열
  function damage(w,m,amount){
    const c=w.horde?.cave,O=c?.throne;if(!O || !m.throneBoss)return amount;
    amount*=1-(m.throneCut||0);
    if(w.t<O.morphUntil)amount*=1-T.morphCut;
    if(m.kind==='demonKingP2')amount*=T.p2Taken;
    if(w.t<O.overheatUntil)amount*=T.overheat.mul;
    if(!O.morphed && m.hp-amount<=m.max*T.morphAt){amount=Math.max(0,m.hp-Math.floor(m.max*T.morphAt));morph(w,c,m);}   // 45%에서 한 번 멈춰 변신
    return amount;
  }
  // 마왕을 쓰러뜨림: 보상 먼저 확정(직후 귀환해도 안 사라짐) + 잔당 정리 + 왕좌 핵 무적 해제. 판은 왕좌 핵을 부숴야 끝남
  function onBossDown(w,c,m,actor){
    const O=c.throne;if(!O || O.stage>=2)return;O.stage=2;
    const list=team(w),sec=w.t-O.t0;
    for(const a of list.length?list:[actor]){
      const r0=stateOf(a)?GAME.clearDemonThrone(a,O.missing,sec,c.abyss?.tier):{first:false},r={...r0,first:r0.weekFirst?r0.weekFirst.from===0:r0.tier?false:r0.first},R=r.first?T.first:T.repeat,b=HordeCave.share(c,a);   // v2.49c 재선포로 첫 대보상을 다시 못 받음(주 1회, 더 높은 단은 차액)
      b.gold=(b.gold||0)+R.gold;b.abyssCore=(b.abyssCore||0)+R.abyssCore+(R.coreExtra && w.rng()<R.coreExtra?1:0);
      b.royalCrest=(b.royalCrest||0)+R.royalCrest;b.legionSeal=(b.legionSeal||0)+R.legionSeal;b.obsidianShard=(b.obsidianShard||0)+R.shard;b.ash=(b.ash||0)+R.ash;
      const sc=R.scroll+O.missing*(r.first?T.missing.scrollFirst:T.missing.scrollRepeat);for(let i=0;i<sc;i++)b[i%2?'armor':'weapon']=(b[i%2?'armor':'weapon']||0)+1;
      GAME.awardXp?.(a,R.xp);
      const at={x:m.x,y:m.y},n=R.gear+(R.gearExtra && w.rng()<R.gearExtra?1:0);for(let i=0;i<n;i++)KnightGear.award(a,w,r.first && !i?'throneFirst':'throneWin',at,c.marks);
      Abyss.thronePay(w,c,a,b,r0,at);   // v2.49c 단별 대보상·반복 보상
      if(r.ever && a===ownerOf(w))say('부러진 흑요석 왕관 — 영구히 들 수 있는 무게 +'+T.carry+' · 북서의 먹구름이 걷힌다');
    }
    O.warns.length=0;O.bolts.length=0;
    for(const x of w.monsters.slice())if(!x.dead && !x.boss)HordeTrial.hit(actor,w,x,x.hp+1,false,{},null,true);
    say('칠흑의 마왕 토벌! 왕좌의 심연 핵을 부숴 결전을 끝내라'+(O.missing?' · 강행 돌파 '+O.missing+'날개':''));
  }
  function broke(w,p,o){
    const c=w.horde.cave,O=c.throne,b=HordeCave.share(c,p);
    c.flashes?.push({x:o.x,y:o.y,r:2.6,color:'#48e5e0',at:w.t});
    if(o.kind==='throneCart'){const K=T.cart,mul=(O.conq.south?K.southMul:1)*(w.horde?.cave?.supplyCut||1),red=Math.round(K.red*mul),orange=Math.round(K.orange*mul);for(const a of team(w)){a.inv.red=(a.inv.red||0)+red;a.inv.orange=(a.inv.orange||0)+orange;}say('노획 보급 수레 · 빨간 물약 +'+red+' 주황 물약 +'+orange);}
    if(o.kind==='throneCore'){
      O.stage=3;c.phase='clear';O.done=true;for(const a of team(w).length?team(w):[p])HordeCave.share(c,a).gold+=T.coreGold;
      c.flashes?.push({x:o.x,y:o.y-1,r:4,color:'#8c52ff',at:w.t+.15});
      say('심연 왕좌가 무너졌다! +'+T.coreGold+'금 · 북쪽 출구가 열렸다');
    }
    syncLocks(c);
  }
  function inShape(s,x,y){
    const dx=x-s.x,dy=y-s.y,d=Math.hypot(dx,dy);
    if(s.kind==='circle')return d<=s.r;
    if(s.kind==='donut')return d>=s.inner && d<=s.r;
    if(s.kind==='pulse')return true;
    if(s.kind==='lane'){const t=dx*s.ux+dy*s.uy;return t>=-.5 && t<=s.len && Math.abs(dx*s.uy-dy*s.ux)<=s.w/2;}
    if(s.kind==='cross')return Math.abs(dy)<=s.w/2 && Math.abs(dx)<=s.len/2 || Math.abs(dx)<=s.w/2 && Math.abs(dy)<=s.len/2;
    if(s.kind==='grid'){const mx=((x-s.x)%s.gap+s.gap)%s.gap,my=((y-s.y)%s.gap+s.gap)%s.gap;return mx<=s.w/2 || mx>=s.gap-s.w/2 || my<=s.w/2 || my>=s.gap-s.w/2;}
    return false;
  }
  // 자동 사냥이 피할 곳(방 전체 심장 파동은 피할 수 없으니 빼고 물약으로 맞받음)
  function danger(c,x,y){const O=c?.throne;return !!O && (O.warns.some(s=>s.kind!=='pulse' && inShape(s,x,y)) || O.bolts.some(b=>Math.hypot(x-b.x,y-b.y)<=b.r+.4));}
  function phaseOf(r){return r<=T.phaseAt[2]?3:r<=T.phaseAt[1]?2:r<=T.phaseAt[0]?1:0;}
  function cast(w,c,m,key,tg){
    const O=c.throne,S=P[key],d=Math.hypot(tg.x-m.x,tg.y-m.y)||1,ux=(tg.x-m.x)/d,uy=(tg.y-m.y)/d;
    if(key==='pull'){for(const a of team(w)){const dx=m.x-a.x,dy=m.y-a.y,dd=Math.hypot(dx,dy)||1;if(dd<=S.pull.r && dd>1.5){const k=Math.min(S.pull.d,dd-1.2),nx=a.x+dx/dd*k,ny=a.y+dy/dd*k;if(CaveRooms.open(c,nx,ny)){a.x=nx;a.y=ny;}}}O.warns.push({...S,x:m.x,y:m.y,at:w.t+S.warn});return;}
    if(key==='chase'){for(let i=0;i<S.n;i++)O.warns.push({...S,x:tg.x,y:tg.y,follow:tg.id,at:w.t+S.warn+i*S.gap,lock:w.t+i*S.gap});return;}
    if(key==='grid'){O.warns.push({...S,x:tg.x+(w.rng()-.5)*2,y:tg.y+(w.rng()-.5)*2,at:w.t+S.warn});return;}
    if(key==='beam'){O.warns.push({...S,x:m.x,y:m.y,ux,uy,at:w.t+S.warn,beam:true});return;}
    O.warns.push({...S,x:m.x,y:m.y,ux,uy,at:w.t+S.warn});
  }
  function bossTick(w,c,alive){
    const O=c.throne,m=kingOf(w,c);if(!m)return;
    const r=ratio(w,c),ph=phaseOf(r);
    if(ph>O.phase){
      O.phase=ph;
      if(ph>=1 && !O.carts1){O.carts1=true;addCarts(c,CARTS1);say('2페이즈 · 네 군단의 권능 · 양옆에 노획 보급 수레');}
      if(ph===3 && !O.lastWave){O.lastWave=true;O.heatFrom=w.t;O.heatAt=w.t+1;for(const at of RIFTS)spawnAt(w,c,ownerOf(w),Math.ceil(T.last/RIFTS.length),at,2.5);say('과부하! 최후의 친위대가 쏟아지고 방이 달아오른다 — 빨리 끝내라');}
    }
    if(w.t>=O.next && alive.length && w.t>=O.morphUntil){
      const list=PHASE_PATTERNS[ph],key=list[(O.cast=(O.cast||0)+1)%list.length],S=P[key];
      const tg=alive.reduce((a,b)=>Math.hypot(b.x-m.x,b.y-m.y)<Math.hypot(a.x-m.x,a.y-m.y)?b:a);
      cast(w,c,m,key,tg);
      O.next=w.t+S.warn+(key==='chase'?S.n*S.gap:0)+S.cd*(m.kind==='demonKingP2'?.77:1);
    }
    if(m.kind==='demonKingP2' && w.t>=O.pulseAt){O.pulseAt=w.t+P.pulse.every+P.pulse.warn;O.warns.push({...P.pulse,x:m.x,y:m.y,at:w.t+P.pulse.warn});}
    if(O.lastWave && w.t>=O.heatAt){   // 4P 과부하: 5초마다 +20%
      O.heatAt=w.t+1;const k=1+P.heat.step*Math.floor((w.t-O.heatFrom)/P.heat.every);
      for(const a of alive)HordeTrial.hurt(a,w,{x:a.x,y:a.y,dead:true,d:null},P.heat.base*k,P.heat.cap);
    }
    for(const s of O.warns.splice(0)){
      if(s.follow!=null && w.t<s.lock){const a=alive.find(x=>x.id===s.follow);if(a){s.x=a.x;s.y=a.y;}}
      if(w.t<s.at){O.warns.push(s);continue;}
      c.flashes?.push({x:s.x,y:s.y,r:s.kind==='pulse'?12:s.r||s.len/2||3,color:s.color,at:w.t});
      if(s.kind==='pulse'){for(const a of alive)HordeTrial.hurt(a,w,{x:s.x,y:s.y,dead:true,d:null},a.maxhp,s.cap);continue;}
      for(const a of alive)if(inShape(s,a.x,a.y))HordeTrial.hurt(a,w,{x:s.x,y:s.y,dead:true,d:null},s.power,T.hitCap>s.cap?s.cap:T.hitCap);
      if(s.beam){O.overheatUntil=w.t+T.overheat.sec;say('심장 과열! '+T.overheat.sec+'초 동안 받는 피해 ×'+T.overheat.mul);}
    }
  }
  // 안 깬 날개 지원(35부 6-2 2P③): 동=낙뢰, 북=친위병 부활, 남=다리 독기 대신 수레 줄임(addCarts), 서=수레·핵 타수 2배(addCarts·reset)
  function effects(w,c,p,alive){
    const O=c.throne;
    if(!O.conq.east && O.phase>=1 && w.t>=O.boltAt && alive.length){
      O.boltAt=w.t+9;
      for(let i=0;i<4;i++){const a=alive[i%alive.length],x=a.x+(w.rng()-.5)*6,y=a.y+(w.rng()-.5)*5;if(CaveRooms.open(c,x,y))O.bolts.push({x,y,r:2.4,at:w.t+1.6});}
    }
    for(const b of O.bolts.splice(0)){
      if(w.t<b.at){O.bolts.push(b);continue;}
      c.flashes?.push({x:b.x,y:b.y,r:b.r,color:'#8c52ff',at:w.t});
      for(const a of alive)if(Math.hypot(a.x-b.x,a.y-b.y)<=b.r)HordeTrial.hurt(a,w,{x:b.x,y:b.y,dead:true,d:null},110,.06);
    }
    for(const r of O.revives.splice(0)){
      if(w.t<r.at){O.revives.push(r);continue;}
      if(w.horde.active>=c.map.cap)continue;
      const m=CaveRooms.spawn(w,p,1,['armor'],{x:r.x,y:r.y});
      if(m){m.hp=Math.max(1,Math.round(m.max*.6));m.revived=true;}
    }
  }
  function onDeath(w,c,m){
    const O=c.throne;if(!O || O.conq.north || m.boss || m.revived || m.kind!=='obsidianGuard' || w.rng()>=.3)return;
    O.revives.push({x:m.x,y:m.y,at:w.t+6});
  }
  function tick(w,p,dt,api,alive){
    const c=w.horde.cave,O=c.throne;if(!O)return;
    if(O.defend && c.phase!=='clear')return defendTick(w,c,p,alive);   // v2.50c
    if(c.phase==='clear')return (w.activeInstance?Math.hypot(p.x-c.map.exit.x,p.y-c.map.exit.y)<=1.6:alive.some(a=>Math.hypot(a.x-c.map.exit.x,a.y-c.map.exit.y)<=1.6))?'exit':undefined;
    if(c.phase==='entry'){c.phase='fight';c.start=w.t;}
    if(!O.kingUp && (w.t>=O.openAt || alive.some(a=>a.y<=35)))raiseKing(w,c,p);
    if(O.stage===1 && O.kingUp && !O.lastWave && w.t>=O.waveAt){O.waveAt=w.t+T.wave.every;const at=RIFTS[Math.floor(w.rng()*RIFTS.length)];spawnAt(w,c,p,T.wave.n,at,2.5);}
    if(O.stage===1)bossTick(w,c,alive),effects(w,c,p,alive);
    militiaTick(w,c,p);
  }
  // v2.50c 39부 ② 왕좌 지키기: 내가 마왕. 떠돌이 용사단 넷 + 견습 무리가 남쪽 입구에서 밀고 온다. 넷을 다 쓰러뜨리면 공물, 내가 쓰러지면 퇴위
  const DEF=()=>DATA.DEMON_REIGN.defend;
  function spawnFoe(w,c,p,H,at,hp,atk){
    const cap=c.map.cap;c.map.cap=Infinity;let m;
    try{m=CaveRooms.spawn(w,p,1,['elite'],{x:at[0],y:at[1]});}finally{c.map.cap=cap;}
    if(!m)return null;
    m.kind=H.kind;m.d={...m.d,...DATA.MONSTERS[H.kind],tier:m.d.tier,atk:Math.round(atk)};m.hp=m.max=Math.max(1,Math.round(hp));m.challenger=true;m.noFlee=true;
    return m;
  }
  function squires(w,c,p,n){const D=DEF(),Q=D.squire;for(let i=0;i<n && w.horde.active<c.map.cap;i++){const x=22+(w.rng()-.5)*14,y=36.5+(w.rng()-.5)*3;if(CaveRooms.open(c,x,y))spawnFoe(w,c,p,Q,[x,y],D.heroHp*Q.hp,D.heroAtk*Q.atk);}}
  function defendTick(w,c,p,alive){
    const O=c.throne,F=O.defend,D=DEF();
    if(c.phase==='entry'){c.phase='fight';c.start=w.t;}
    if(!F.placed){F.placed=true;F.openAt=w.t+D.openSec;team(w).forEach((a,i)=>{const x=KING_AT[0]+(i-1.5)*1.6,y=KING_AT[1]+1.5;if(CaveRooms.open(c,x,y)){a.x=x;a.y=y;}});say('👑 왕좌 지키기 — '+DATA.DEMON_REIGN.challenger+'가 남쪽 문으로 들어온다');}
    if(!F.heroes.length && w.t>=F.openAt){
      const t=c.abyss?.tier||1,mul=1+(t-1)*.25;
      D.heroes.forEach((H,i)=>{const m=spawnFoe(w,c,p,H,[16+i*4,36],D.heroHp*H.hp*mul,D.heroAtk*H.atk);if(m)F.heroes.push(m.id);});
      squires(w,c,p,D.squire.open);F.waveAt=w.t+D.squire.every;
    }
    if(F.heroes.length){
      const left=F.heroes.filter(id=>{const m=w.horde.byId.get(id);return m && !m.dead && m.hp>0;}).length;
      if(!left){defendWon(w,c,p);return;}
      if(w.t>=F.waveAt){F.waveAt=w.t+D.squire.every;squires(w,c,p,D.squire.wave);}
    }
    // 사천왕 NPC(옛 친위 기사단장) 자리: 마왕 곁 무리를 일정 간격으로 쓸어 준다
    const npc=window.GAME?.reignOf?.(ownerOf(w))?.npc|0;
    if(npc && w.t>=F.npcAt){F.npcAt=w.t+1/(D.npc.rate*npc);let best=null,bd=1e9;for(const x of w.monsters)if(!x.dead && x.challenger){const d=Math.hypot(x.x-p.x,x.y-p.y);if(d<bd){bd=d;best=x;}}
      if(best && bd<=9){for(const x of w.monsters.slice())if(!x.dead && x.challenger && Math.hypot(x.x-best.x,x.y-best.y)<=D.npc.splash)HordeTrial.hit(p,w,x,Math.max(1,x.max*D.npc.ratio*(F.heroes.includes(x.id)?.15:1)),false,{},null,true);c.flashes?.push({x:best.x,y:best.y,r:D.npc.splash,color:'#8c52ff',at:w.t});}}
  }
  function defendWon(w,c,p){
    const O=c.throne,F=O.defend;if(F.won)return;F.won=true;O.stage=3;c.phase='clear';O.done=true;
    for(const x of w.monsters.slice())if(!x.dead && x.challenger)HordeTrial.hit(p,w,x,x.hp+1,false,{},null,true);
    for(const a of team(w).length?team(w):[p]){const r=window.GAME?.reignDefended?.(a,c.abyss?.tier||1);if(!r)continue;const b=HordeCave.share(c,a);b.gold=(b.gold||0)+r.gold;b.abyssCore=(b.abyssCore||0)+r.abyssCore;b.legionSeal=(b.legionSeal||0)+r.legionSeal;}
    syncLocks(c);say(DATA.DEMON_REIGN.defend.winMsg+' · 북쪽 출구로');
  }
  function heroDamage(m,amount){return m.challenger?amount*DEF().playerAtk:amount;}
  function heroTaken(w,value){return w.horde?.cave?.throne?.defend || w.horde?.cave?.keep?value/DEF().playerHp:value;}
  // 35부 5-2 솔로 보완: [🛡 의용대 · 500G] 60초 동안 중갑병 넷이 마왕 곁 잔당을 쓸고 수레를 부숴 줌. 처음 값
  const MILITIA={gold:T.militiaGold,dur:60,rate:1.2,men:4,splash:{r:3,ratio:.12}};
  function militiaTick(w,c,p){
    const O=c.throne,M=O.militia;if(!M)return;
    if(w.t>=M.until || O.stage>=2){O.militia=null;return;}
    const cart=c.objects.find(o=>o.kind==='throneCart' && o.hp>0),m=kingOf(w,c),o=cart||m;
    M.at=o?{x:o.x,y:o.y}:null;if(!o || w.t<M.hitAt)return;
    M.hitAt=w.t+1/MILITIA.rate;
    if(cart){cart.hp=Math.max(0,cart.hp-1);if(cart.hp<=0)broke(w,p,cart);}
    for(const x of w.monsters.slice())if(!x.dead && !x.boss && Math.hypot(x.x-o.x,x.y-o.y)<=MILITIA.splash.r)HordeTrial.hit(p,w,x,Math.max(1,x.max*MILITIA.splash.ratio),false,{},null,true);
  }
  function action(w,c,op,p){
    const O=c?.throne;if(!O || op!=='militia')return false;
    if(O.militia || O.stage>=2 || c.phase!=='fight')return false;
    if((p.gold|0)<MILITIA.gold){GAME.say?.('의용대를 부르려면 '+MILITIA.gold+'금이 필요하다.','dim');return false;}
    p.gold-=MILITIA.gold;O.militia={until:w.t+MILITIA.dur,hitAt:w.t+1.5,men:MILITIA.men};
    say('의용대 중갑병 '+MILITIA.men+'명이 왕좌의 방에 들어선다');return true;
  }
  function goal(c,a,h){
    const O=c?.throne;if(!O)return null;
    if(c.phase==='clear')return c.map.exit;
    if(O.stage===2)return c.objects.find(o=>o.kind==='throneCore' && o.hp>0)||c.map.exit;
    const cart=c.objects.find(o=>o.kind==='throneCart' && o.hp>0);
    if(cart && a && (a.hp<a.maxhp*.55 || (a.inv?.red|0)<60))return cart;
    return null;
  }
  function status(c){
    const O=c?.throne;if(!O)return '';
    if(O.defend){if(c.phase==='clear')return '왕좌를 지켰다 · 북쪽 출구로';const w=window.GAME?.S?.world,n=O.defend.heroes.filter(id=>{const m=w?.horde?.byId?.get(id);return m && !m.dead && m.hp>0;}).length;return '👑 왕좌 지키기 · '+(O.defend.heroes.length?DATA.DEMON_REIGN.challenger+' '+n+'/4 남음':'도전자 입장 중');}   // v2.50c
    if(c.phase==='clear')return '심연 왕좌 파쇄 · 북쪽 출구로';
    if(O.stage===2)return '마왕 토벌! 왕좌의 심연 핵을 부숴라';
    const m=window.GAME?.S?.world?.horde?.byId?.get(O.kingId),pct=m?Math.ceil(100*Math.max(0,m.hp)/m.max):100;
    const form=m?.kind==='demonKingP2'?'2형태':'1형태',heat=O.lastWave?' · 과부하':'',oh=window.GAME?.S?.world&&GAME.S.world.t<O.overheatUntil?' · 심장 과열!':'';
    return '칠흑의 마왕 '+form+' '+pct+'% · '+(O.phase+1)+'페이즈'+heat+oh+(O.missing?' · 강행 '+O.missing+'날개':' · 약화 4/4');
  }
  return {layout,reset,tick,blocked,broke,onBossDown,damage,onDeath,goal,status,isThrone,syncLocks,danger,inShape,ratio,action,MILITIA,P,heroDamage,heroTaken};
})();


// v2.51a 39부 ③ 침공 지휘(주인 12-19 "추천대로"): 마왕으로 통치하는 동안 하루 한 번, 본성(새 성 설계 rect46x36) 모양을 복사한 '인간 왕국 성'을 친다.
// 마왕군은 연출형(내 뒤에서 동문만 같이 침). 수비대는 떠돌이 용사단 그림. 동문 → 내성문 → 수호 깃발을 꺾으면 승리. 숫자는 처음 값.
window.HumanKeep=(()=>{
  const K=()=>DATA.HUMAN_KEEP,M=10;
  const point=(x,y)=>({x,y});
  const team=w=>w.players.filter(a=>a.caveInput && a.hp>0 && !a.dead);
  const say=t=>GAME.say?.(t,'gold');
  const GATES0=[{id:'east',name:'동문',rect:[44,16,45,19],hpMul:1},{id:'north',name:'북문',rect:[22,0,23,1],hpMul:1}];   // 표를 못 읽을 때(검사 엔진)
  function geo(){const L=window.CASTLE_LAYOUTS?.rect46x36||{gates:GATES0},b=L?.bounds||{w:46,h:36,wallThick:2,keep:{x:7,y:11,w:14,h:14,gate:[20,17,20,18]}};return {L,b,W:b.w+M*2,H:b.h+M*2,ox:M,oy:M};}
  function layout(c,cap){
    const {L,b,W,H,ox,oy}=geo(),m={width:W,height:H,shape:'keep',cap,freeRoam:true,maze:true,bossGate:null,tiles:Array.from({length:H},()=>Array(W).fill('wall'))};
    const set=(x0,y0,x1,y1,t)=>{for(let y=Math.max(0,y0);y<=Math.min(H-1,y1);y++)for(let x=Math.max(0,x0);x<=Math.min(W-1,x1);x++)m.tiles[y][x]=t;};
    set(2,2,W-3,H-3,'tfloor');
    const t=b.wallThick||2;   // 성벽 고리(본성 표 그대로)
    set(ox,oy,ox+b.w-1,oy+t-1,'wall');set(ox,oy+b.h-t,ox+b.w-1,oy+b.h-1,'wall');set(ox,oy,ox+t-1,oy+b.h-1,'wall');set(ox+b.w-t,oy,ox+b.w-1,oy+b.h-1,'wall');
    for(const g of (L?.gates||[]).filter(g=>K().gates.includes(g.id))){const [x0,y0,x1,y1]=g.rect;set(ox+x0,oy+y0,ox+x1,oy+y1,'tfloor');}
    const k=b.keep;set(ox+k.x,oy+k.y,ox+k.x+k.w-1,oy+k.y,'wall');set(ox+k.x,oy+k.y+k.h-1,ox+k.x+k.w-1,oy+k.y+k.h-1,'wall');set(ox+k.x,oy+k.y,ox+k.x,oy+k.y+k.h-1,'wall');set(ox+k.x+k.w-1,oy+k.y,ox+k.x+k.w-1,oy+k.y+k.h-1,'wall');
    {const [x0,y0,x1,y1]=k.gate;set(ox+x0,oy+y0,ox+x1,oy+y1,'tfloor');}
    m.entry=point(W-5,oy+17.5);m.exit=point(W-5,oy+19.5);m.center=point(ox+b.w/2,oy+b.h/2);
    m.sections=[{id:'KEEP',kind:'boss',room:0,top:0,bottom:H,center:m.center.x,holes:[0]}];
    m.stairs=[m.exit.x,m.exit.y];m.entry=[m.entry.x,m.entry.y];return m;
  }
  function syncLocks(c){
    const {L,b,W,ox,oy}=geo(),O=c.keep;c.lockedTiles.clear();
    const lock=(x0,y0,x1,y1)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)c.lockedTiles.add((oy+y)*W+(ox+x));};
    for(const o of c.objects)if(o.kind==='keepGate' && o.hp>0){const [x0,y0,x1,y1]=o.rect;lock(x0,y0,x1,y1);}
    c.walkFields?.clear();
  }
  function reset(w,c){
    const {L,b,ox,oy}=geo(),H_=K().hits,put=(kind,x,y,hp,extra={})=>{const o={kind,x,y,hp,max:hp,...extra};c.objects.push(o);return o;};
    const own=w.players.find(a=>a.caveInput)||w.localActor||w.players[0],ds=own?.demonSiege,tr=ds?.trophies||{},st=w.ncInvasion||window.GAME?.S?.world?.ncInvasion;
    const stage=Math.max(1,Math.min(5,(window.NCInvasion&&st?NCInvasion.stageOf(st.defenseScore||0):1)|0||1)),WL=L?.wall||{gateHp:[360],keepGateHp:[240]},gm=(WL.gateHp[stage-1]||360)/(WL.gateHp[0]||360),km=(WL.keepGateHp[stage-1]||240)/(WL.keepGateHp[0]||240)*(tr.furnace?K().trophy.furnaceGate:1);
    c.keep={started:false,openAt:w.t+2,waveAt:0,armyAt:w.t+4,army:K().army.n,heroes:[],won:false,t0:w.t,flagUp:true,stage,trophies:{turret:!!tr.turret,furnace:!!tr.furnace,monument:!!tr.monument},shots:[],shotAt:w.t+4};   // v2.51b 내 성벽 단계·노획 설비가 그대로 적의 방어로
    for(const g of (L?.gates||[]).filter(g=>K().gates.includes(g.id))){const [x0,y0,x1,y1]=g.rect;put('keepGate',ox+(x0+x1)/2+.5,oy+(y0+y1)/2+.5,Math.round(H_.gate*(g.hpMul||1)*gm),{rect:g.rect,gate:g.id,name:g.name});}
    for(const [x,y] of K().turrets.at.slice(0,K().turrets.n+(tr.turret?K().turrets.trophyExtra:0)))put('keepTurret',ox+x+.5,oy+y+.5,H_.turret);
    {const k=b.keep,[x0,y0,x1,y1]=k.gate;put('keepGate',ox+(x0+x1)/2+.5,oy+(y0+y1)/2+.5,Math.round(H_.keepGate*km),{rect:k.gate,gate:'keep',name:'내성문'});
     put('keepFlag',ox+k.x+k.w/2,oy+k.y+k.h/2,H_.flag);}
    if(K().legion?.on && own){   // v2.51e 실전 마왕군: 동문 밖에 내 편 무리를 세운다
      const h=w.horde,LG=K().legion,g=c.objects.find(o=>o.kind==='keepGate' && o.gate==='east'),ax=(g?.x||c.map.exit.x)+3.4,ay=g?.y||c.map.exit.y,look=DATA.IRON_RIDGE_MONSTERS?.obsidianGuard||DATA.WASTE_MONSTERS?.obsidianGuard||DATA.MONSTERS.goblin;
      h.legion=[];c.keep.order='charge';
      for(let i=0;i<LG.n;i++){const maxhp=Math.max(50,Math.round((own.maxhp||1000)*LG.hpMul));
        h.legion.push({legion:true,ally:true,hordeParty:true,ownerId:own.id,id:'legion:'+i,kind:'obsidianGuard',look,slot:i,role:{front:true,reach:LG.range},hordeOpen:h.open,prisonMove:true,takenMul:1,restSec:0,
          x:ax+(i%4)*1.1+(Math.floor(i/4)%2)*.5,y:ay-2+Math.floor(i/4)*1.2,hp:maxhp,maxhp,atkCd:.3+i*.07,attackT:0,attackDur:.3,hitT:0,lockT:0,walkT:0,moving:false,aimX:-1,aimY:0,face:-1,lv:own.lv,attackAt:-9});}
      c.keep.army=LG.n*LG.per;
    }
    syncLocks(c);
  }
  // v2.51e 마왕군 목표: 돌격이면 성문 → (부서지면) 그 문으로 들어가 내성문 → 깃발, 모여면 내 곁
  function legionGoal(c,b,p){
    const O=c?.keep;if(!O)return null;
    const LG=K().legion,a=b.slot*2.4;
    const {b:B,ox,oy}=geo(),k=B.keep,spread=((b.slot%5)-2)*.7;
    const inWall=(x,y)=>x>ox && x<ox+B.w && y>oy && y<oy+B.h,inKeep=(x,y)=>x>ox+k.x && x<ox+k.x+k.w && y>oy+k.y && y<oy+k.y+k.h;
    const gates=c.objects.filter(o=>o.kind==='keepGate' && o.gate!=='keep'),open=gates.filter(o=>o.hp<=0),kg=c.objects.find(o=>o.kind==='keepGate' && o.gate==='keep'),flag=c.objects.find(o=>o.kind==='keepFlag');
    if(O.order==='rally'){   // 벽 건너편이면 열린 문을 거쳐서
      if(inKeep(b.x,b.y)!==inKeep(p.x,p.y) && kg && kg.hp<=0){const o=inKeep(b.x,b.y)?1.8:-1.2;return {x:kg.x+o,y:kg.y,rally:true};}
      if(inWall(b.x,b.y)!==inWall(p.x,p.y) && open.length){const g=open.slice().sort((u,v)=>Math.hypot(u.x-b.x,u.y-b.y)-Math.hypot(v.x-b.x,v.y-b.y))[0],o=inWall(b.x,b.y)?1.8:-1.2;return g.gate==='north'?{x:g.x,y:g.y-o,rally:true}:{x:g.x+o,y:g.y,rally:true};}
      return {x:p.x+Math.cos(a)*LG.rallyR,y:p.y+Math.sin(a)*LG.rallyR,rally:true};
    }
    const front=(o,dx,dy)=>({x:o.x+dx,y:o.y+dy,gate:o});
    if(!open.length){const g=gates.find(o=>o.gate==='east' && o.hp>0)||gates.find(o=>o.hp>0);if(!g)return null;return g.gate==='north'?front(g,spread,-1.6):front(g,1.6,spread);}
    if(!inWall(b.x,b.y)){const g=open.find(o=>o.gate==='east')||open[0];return {x:g.x,y:g.y};}
    if(kg?.hp>0)return front(kg,1.6,spread);
    if(!inKeep(b.x,b.y))return {x:kg.x,y:kg.y};
    if(flag?.hp>0)return {x:flag.x+Math.cos(a)*1.4,y:flag.y+Math.sin(a)*1.4,gate:flag};
    return {x:p.x+Math.cos(a)*LG.rallyR,y:p.y+Math.sin(a)*LG.rallyR,rally:true};
  }
  // 성벽·내성벽 건너편 적은 못 친다(같은 쪽에 있을 때만 표적)
  function sameSide(c,a,m){
    if(!c?.keep)return true;const {b:B,ox,oy}=geo(),k=B.keep;
    const inWall=(x,y)=>x>ox+.5 && x<ox+B.w-.5 && y>oy+.5 && y<oy+B.h-.5,inKeep=(x,y)=>x>ox+k.x+.5 && x<ox+k.x+k.w-.5 && y>oy+k.y+.5 && y<oy+k.y+k.h-.5;
    return inWall(a.x,a.y)===inWall(m.x,m.y) && inKeep(a.x,a.y)===inKeep(m.x,m.y);
  }
  function legionSwing(w,p,o){
    const c=w.horde.cave;if(!c?.keep || o.hp<=0 || blocked(c,o))return;
    o.hp=Math.max(0,o.hp-K().legion.gateHit);c.flashes?.push({x:o.x+.6,y:o.y,r:1.2,color:'#8c52ff',at:w.t});
    if(o.hp<=0)CaveGround.breakObject(w,p,o);
  }
  function order(c){const O=c?.keep;if(!O)return null;O.order=O.order==='rally'?'charge':'rally';say(O.order==='rally'?'마왕군: 내 곁으로 모여라':'마왕군: 돌격!');return O.order;}
  const keepGateUp=c=>c.objects.some(o=>o.kind==='keepGate' && o.gate==='keep' && o.hp>0);
  const outerUp=c=>c.objects.some(o=>o.kind==='keepGate' && o.gate!=='keep' && o.hp>0);
  function blocked(c,o){if(!c.keep)return false;if(o.kind==='keepGate' && o.gate==='keep')return outerUp(c) && c.objects.filter(g=>g.kind==='keepGate' && g.gate!=='keep').every(g=>g.hp>0);if(o.kind==='keepFlag')return keepGateUp(c);return false;}
  function spawnFoe(w,c,p,H,at,hp,atk){
    const cap=c.map.cap;c.map.cap=Infinity;let m;
    try{m=CaveRooms.spawn(w,p,1,['elite'],{x:at[0],y:at[1]});}finally{c.map.cap=cap;}
    if(!m)return null;
    m.kind=H.kind;m.d={...m.d,...DATA.MONSTERS[H.kind],tier:m.d.tier,atk:Math.round(atk)};m.hp=m.max=Math.max(1,Math.round(hp));m.challenger=true;m.noFlee=true;
    return m;
  }
  function garrison(w,c,p,n,box){
    const D=DATA.DEMON_REIGN.defend,Q=D.squire,{ox,oy}=geo();
    for(let i=0;i<n && w.horde.active<c.map.cap;i++){const x=ox+box[0]+w.rng()*(box[2]-box[0]),y=oy+box[1]+w.rng()*(box[3]-box[1]);if(CaveRooms.open(c,x,y))spawnFoe(w,c,p,Q,[x,y],D.heroHp*Q.hp*K().squireHp,D.heroAtk*Q.atk);}
  }
  function tick(w,p,dt,api,alive){
    const c=w.horde.cave,O=c.keep;if(!O)return;
    if(c.phase==='clear')return (w.activeInstance?Math.hypot(p.x-c.map.exit.x,p.y-c.map.exit.y)<=1.6:alive.some(a=>Math.hypot(a.x-c.map.exit.x,a.y-c.map.exit.y)<=1.6))?'exit':undefined;
    if(c.phase==='entry'){c.phase='fight';c.start=w.t;}
    const k=geo().b.keep;
    if(!O.started && w.t>=O.openAt){O.started=true;
      garrison(w,c,p,K().garrison.yard,[24,4,42,31]);
      const D=DATA.DEMON_REIGN.defend,t=c.abyss?.tier||1;
      D.heroes.slice(0,K().captains+(O.trophies?.monument?1:0)).forEach((H,i)=>{const m=spawnFoe(w,c,p,H,[geo().ox+k.x+k.w/2+(i?1.5:-1.5),geo().oy+k.y+k.h/2+2],D.heroHp*H.hp*K().captainHp,D.heroAtk*H.atk);if(m)O.heroes.push(m.id);});
      O.waveAt=w.t+K().garrison.every;say('⚔ 마왕군이 '+DATA.HUMAN_KEEP.name+'을(를) 에워쌌다 — 동문을 부숴라');}
    if(O.started && w.t>=O.waveAt && c.objects.some(o=>o.kind==='keepFlag' && o.hp>0)){O.waveAt=w.t+K().garrison.every;garrison(w,c,p,K().garrison.wave,[24,4,42,31]);}
    // v2.51b 성벽 위 포대: 살아 있는 포대마다 사거리 안 마왕(플레이어)에게 예고 원 → 터짐(한 방 상한 있음)
    const T_=K().turrets;
    if(w.t>=O.shotAt && c.phase==='fight'){O.shotAt=w.t+T_.every;for(const o of c.objects){if(o.kind!=='keepTurret' || o.hp<=0)continue;const tg=team(w).filter(a=>Math.hypot(a.x-o.x,a.y-o.y)<=T_.range).sort((a,b)=>Math.hypot(a.x-o.x,a.y-o.y)-Math.hypot(b.x-o.x,b.y-o.y))[0];if(tg)O.shots.push({x:tg.x,y:tg.y,r:T_.r,at:w.t+T_.warn,from:o});}}
    for(const s of O.shots.slice()){if(w.t<s.at)continue;O.shots.splice(O.shots.indexOf(s),1);c.flashes?.push({x:s.x,y:s.y,r:s.r,color:'#d8dce8',at:w.t});for(const a of team(w))if(Math.hypot(a.x-s.x,a.y-s.y)<=s.r)HordeTrial.hurt(a,w,{nonlethal:true},Math.round(a.maxhp*T_.frac));}
    // 마왕군(연출형): 살아 있는 동안 동문을 같이 친다. 수가 줄면 덜 친다
    if(w.horde.legion){const LG=K().legion;O.army=Math.round(w.horde.legion.reduce((s,b)=>s+b.hp/b.maxhp,0)*LG.per);}   // v2.51e 실전 마왕군: 남은 체력 합이 곧 군세
    else if(O.army>0 && w.t>=O.armyAt){O.armyAt=w.t+K().army.every;const g=c.objects.find(o=>o.kind==='keepGate' && o.gate==='east' && o.hp>0);
      if(g){g.hp=Math.max(0,g.hp-Math.max(1,Math.round(K().army.hit*O.army/K().army.n)));O.army=Math.max(0,O.army-K().army.loss);c.flashes?.push({x:g.x+1,y:g.y,r:1.6,color:'#8c52ff',at:w.t});if(g.hp<=0)CaveGround.breakObject(w,p,g);}}
  }
  function broke(w,p,o){
    const c=w.horde.cave,O=c.keep,b=HordeCave.share(c,p);
    c.flashes?.push({x:o.x,y:o.y,r:o.kind==='keepFlag'?4:3,color:o.kind==='keepFlag'?'#ffd166':'#48e5e0',at:w.t});
    if(o.kind==='keepTurret'){b.gold=(b.gold||0)+K().reward.turretGold;O.shots=O.shots.filter(s=>s.from!==o);say('성벽 포대를 부쉈다');}
    if(o.kind==='keepGate'){b.gold=(b.gold||0)+K().reward.gateGold;say(o.name+'이(가) 무너졌다!'+(o.gate==='keep'?' 수호 깃발을 꺾어라':' 내성문으로'));}
    if(o.kind==='keepFlag' && !O.won){O.won=true;c.phase='clear';O.flagUp=false;
      for(const x of w.monsters.slice())if(!x.dead && x.challenger)HordeTrial.hit(p,w,x,x.hp+1,false,{},null,true);
      for(const a of team(w).length?team(w):[p]){const r=window.GAME?.keepRaidWon?.(a,Math.round(w.t-O.t0));if(!r)continue;const s=HordeCave.share(c,a);s.gold=(s.gold||0)+r.gold;s.legionSeal=(s.legionSeal||0)+r.legionSeal;s.royalCrest=(s.royalCrest||0)+r.royalCrest;s.obsidianShard=(s.obsidianShard||0)+r.shard;}
      say('🏴 수호 깃발을 꺾었다! '+DATA.HUMAN_KEEP.name+' 약탈 · 동쪽 들판으로 물러나라');}
    syncLocks(c);
  }
  function status(c){
    const O=c?.keep;if(!O)return '';
    if(c.phase==='clear')return '약탈 완료 · 동쪽 들판으로';
    const g=o=>o?Math.ceil(100*o.hp/o.max)+'%':'-',east=c.objects.find(o=>o.kind==='keepGate' && o.gate==='east'),kg=c.objects.find(o=>o.kind==='keepGate' && o.gate==='keep'),f=c.objects.find(o=>o.kind==='keepFlag');
    const tu=c.objects.filter(o=>o.kind==='keepTurret' && o.hp>0).length;
    return '⚔ 침공 지휘 · 성벽 '+O.stage+'단계 · 마왕군 '+O.army+(O.order?(O.order==='rally'?'(모여)':'(돌격)'):'')+(tu?' · 포대 '+tu:'')+' · '+(outerUp(c) && east?.hp>0?'동문 '+g(east):kg?.hp>0?'내성문 '+g(kg):'수호 깃발 '+g(f));
  }
  function goal(c){const O=c?.keep;if(!O)return null;if(c.phase==='clear')return c.map.exit;return c.objects.find(o=>o.hp>0 && !blocked(c,o) && o.kind!=='keepFlag' && o.gate==='east')||c.objects.find(o=>o.hp>0 && !blocked(c,o))||null;}
  function danger(c,x,y){return !!c?.keep?.shots?.some(s=>Math.hypot(x-s.x,y-s.y)<=s.r+.3);}
  return {layout,reset,tick,blocked,broke,status,goal,syncLocks,geo,danger,legionGoal,legionSwing,order,sameSide};
})();

// v2.49b 37부 작업 2: 심연 단수 배율 · 주간 변주(축복·저주) 전투 엔진. 마왕성 성안 6개 던전(외성·날개 넷·내성·왕좌)에만.
// 몹은 어느 길로 생겨나든 처음 보이는 틱에 한 번만 배율을 건다(abyssDone). 장판·예고 색은 청록·보라·백금만.
window.Abyss=(()=>{
  const RE=/^demon_(outer$|wing_|inner$|throne$)/;
  const isDemonSiege=c=>RE.test(c?.dungeon||'');
  const NONE={tier:1,bless:[],curses:[],blessMul:1,curseMul:1};
  function setup(w,c,p,options={}){
    if(!isDemonSiege(c))return null;
    const ds=window.GAME?.siegeState?.(p),A=DATA.DEMON_ABYSS_TIER;
    const tier=Math.max(1,Math.min(A.max,(options.abyssTier|0)||ds?.tier||1));
    const mods=options.abyssMods || (ds && window.GAME.abyssModsOf?GAME.abyssModsOf(ds,tier):{...NONE,tier});
    c.abyss={tier,T:A.tiers[tier],mods:{...mods,bless:(mods.bless||[]).slice(),curses:(mods.curses||[]).slice()},startedAt:w.t,kills:{},hazards:[],barrageAt:w.t+8,echoAt:w.t+12};
    return c.abyss;
  }
  // 변주 수치: 켜져 있으면 표의 값 × (축복 5단 1.30 · 저주 3·5단 1.25), 꺼져 있으면 0
  function mod(c,key,field){
    const a=c?.abyss;if(!a)return 0;
    const W=DATA.DEMON_WEEKLY_MODS;
    if(a.mods.bless.includes(key)){const b=W.blessings.find(x=>x.key===key);return (b?.[field]||0)*(a.mods.blessMul||1);}
    if(a.mods.curses.includes(key)){const k=W.curses.find(x=>x.key===key);return (k?.[field]||0)*(a.mods.curseMul||1);}
    return 0;
  }
  const on=(c,key)=>!!c?.abyss && (c.abyss.mods.bless.includes(key)||c.abyss.mods.curses.includes(key));
  const hpMul=c=>c?.abyss?c.abyss.T.hp:1, atkMul=c=>c?.abyss?c.abyss.T.atk:1;
  const lootMul=c=>c?.abyss?c.abyss.T.loot:1;
  function count(c,n){   // 예비 증원 물량(packMul) + 검은 증원. 동시 활성 상한은 spawnAt 이 그대로 지킨다
    if(!c?.abyss)return n;
    return Math.max(0,Math.round(n*c.abyss.T.pack*(1+mod(c,'endless_vanguard','reserve'))));
  }
  // 몹 첫 틱: 체력·공격·정예 승격·광란 속도·강철 맹약 보호막
  function prime(w,c,m){
    m.abyssDone=true;
    const a=c.abyss,T=a.T,h=w.horde;
    if(!m.boss && !m.elite && !m.alarm && !m.remnant){
      const add=T.elite+mod(c,'obsidian_captains','elite');
      if(add>0 && w.rng()<add){m.elite=true;m.abyssElite=true;m.hp*=2.5;m.max*=2.5;h.elites=(h.elites|0)+1;}
    }
    m.hp=Math.round(m.hp*T.hp);m.max=Math.round(m.max*T.hp);
    m.attackMul=(m.attackMul||1)*T.atk;
    const fr=mod(c,'frenzy_march','move');
    if(fr){m.baseSpeed=(m.baseSpeed||1)*(1+fr);m.roomSpeed=(m.roomSpeed||m.baseSpeed)*(1+fr);}
    const sh=mod(c,'iron_oath','shield');
    if(sh && (m.boss || m.elite))m.abyssShield=Math.round(m.max*sh);
  }
  const ring=(w,x,y,radius,color,life)=>{const h=w.horde;if(!h?.rings)return;if(h.rings.length>=60)h.rings.shift();h.rings.push({x,y,radius,color,end:w.t+life});};
  function hazard(w,c,x,y,r,warn,frac,color){c.abyss.hazards.push({x,y,r,at:w.t+warn,frac,color});ring(w,x,y,r,color,warn);}
  function tick(w,c,dt){
    const a=c?.abyss;if(!a)return;
    for(const m of w.monsters)if(!m.dead && !m.abyssDone)prime(w,c,m);
    const team=w.players.filter(p=>p.caveInput && !p.dead && p.hp>0);
    // v2.49h 37부 7: 3단부터 보스 발밑 룬 고리(3~4단 자수정, 5단 황금) — 기존 고리 그리기를 그대로 쓴다
    if(a.tier>=3 && !(a.runeAt>w.t)){a.runeAt=w.t+1.1;for(const m of w.monsters)if(m.boss && !m.dead){ring(w,m.x,m.y,1.6,a.tier>=5?'#ffd166':'#8c52ff',1.2);if(a.tier>=5)ring(w,m.x,m.y,2.2,'#48e5e0',1.2);}}
    // 터지는 예고 원
    if(a.hazards.length){
      const keep=[];
      for(const z of a.hazards){
        if(w.t<z.at){keep.push(z);continue;}
        ring(w,z.x,z.y,z.r,z.color,.25);
        for(const p of team)if((p.x-z.x)**2+(p.y-z.y)**2<=z.r*z.r)HordeTrial.hurt(p,w,{x:z.x,y:z.y,dead:true,d:null,abyssDone:true},p.maxhp*z.frac,z.frac);
      }
      a.hazards=keep;
    }
    const lead=team[0];if(!lead)return;
    // 심연 탄막: 포격 예고 원을 더(예고 1.4초, 주인공 근처)
    const extra=mod(c,'abyss_barrage','extraShots');
    if(extra && w.t>=a.barrageAt){
      const n=a.mods.curseMul>1?2:1,every=6*(1-mod(c,'abyss_barrage','reload'));a.barrageAt=w.t+every;
      for(let i=0;i<n;i++){const ang=w.rng()*Math.PI*2,d=1+w.rng()*2.5;hazard(w,c,lead.x+Math.cos(ang)*d,lead.y+Math.sin(ang)*d,2,1.4,.08,'#8c52ff');}
    }
    // 공명 여진: 보스 둘레 원형(예고 1.2초)
    const echo=mod(c,'echo_shock','dmg');
    if(echo && w.t>=a.echoAt){
      a.echoAt=w.t+12;
      const boss=w.monsters.find(m=>m.boss && !m.dead && m.hp>0 && Math.hypot(m.x-lead.x,m.y-lead.y)<10);
      if(boss)hazard(w,c,boss.x,boss.y,DATA.DEMON_WEEKLY_MODS.curses.find(k=>k.key==='echo_shock').radius,1.2,.12*echo,'#48e5e0');
    }
  }
  // 처치: 사슬 파쇄(정예 격파 → 둘레 졸개 최대 체력 25% + 경직) · 흑요석 친위(정예 사망 폭발 예고) · 혼백 수확(12처치마다 회복·파랑)
  function onKill(w,c,actor,m){
    const a=c?.abyss;if(!a)return;
    const W=DATA.DEMON_WEEKLY_MODS;
    if(m.elite && !m.boss){
      const cs=mod(c,'chain_shatter','maxHp');
      if(cs){const r=W.blessings.find(b=>b.key==='chain_shatter');ring(w,m.x,m.y,r.radius,r.color,.4);
        for(const o of w.monsters)if(o!==m && !o.dead && !o.elite && !o.boss && (o.x-m.x)**2+(o.y-m.y)**2<=r.radius*r.radius){o.stunUntil=Math.max(o.stunUntil||0,w.t+r.stun);HordeTrial.hit(actor,w,o,o.max*cs,false,w.horde.twoApi||{},{noCrit:true,abyss:true},true);}}
      const cap=mod(c,'obsidian_captains','blastHp');
      if(cap){const k=W.curses.find(x=>x.key==='obsidian_captains');hazard(w,c,m.x,m.y,k.blastRadius,k.blastWarn,cap,k.color);}
    }
    const sh=mod(c,'soul_harvest','heal');
    if(sh && actor && !actor.ally){
      const k=a.kills[actor.id]=(a.kills[actor.id]|0)+1,every=W.blessings.find(b=>b.key==='soul_harvest').every;
      if(k%every===0){actor.hp=Math.min(actor.maxhp,actor.hp+actor.maxhp*sh);HordeTrial.addLap?.(actor,w);}
    }
  }
  // 때릴 때(horde.js hit): 공성 강타(보스) · 선봉 합창(동료) · 강철 맹약 보호막
  function dealt(w,c,p,m,amount){
    if(!c?.abyss)return amount;
    if(m.boss)amount*=1+mod(c,'breaker_might','bossDmg');
    if(p?.ally || p?.summoned || p?.bone)amount*=1+mod(c,'vanguard_chorus','allyAtk');
    if(m.abyssShield>0){
      const take=Math.min(m.abyssShield,amount);m.abyssShield-=take;amount-=take;
      if(m.abyssShield<=0){const k=DATA.DEMON_WEEKLY_MODS.curses.find(x=>x.key==='iron_oath');m.abyssShield=0;ring(w,m.x,m.y,k.breakRadius,k.color,.4);
        for(const o of w.monsters)if(o!==m && !o.dead && (o.x-m.x)**2+(o.y-m.y)**2<=k.breakRadius*k.breakRadius)o.stunUntil=Math.max(o.stunUntil||0,w.t+k.breakStun);}
    }
    return amount;
  }
  // 맞을 때(horde.js hurt): 패턴(가짜 몹)은 단 공격 배율, 동료는 선봉 합창 감쇄, 한 방 상한 최대 체력 42%
  function taken(w,c,p,m,value){
    if(!c?.abyss)return value;
    if(!m?.abyssDone)value*=c.abyss.T.atk;
    if(p?.ally)value*=1-mod(c,'vanguard_chorus','allyTaken');
    return p?.maxhp?Math.min(value,p.maxhp*DATA.DEMON_ABYSS_TIER.hitCap):value;
  }
  // 물약을 마실 때: 끓는 약기운(둘레 최대 8기에 공격력 75%)
  function drink(w,p){
    const c=w.horde?.cave,v=mod(c,'boiling_blood','atk');if(!v || p.ally)return;
    const b=DATA.DEMON_WEEKLY_MODS.blessings.find(x=>x.key==='boiling_blood'),atk=(p.atk||p.c?.atk||50)*v;
    ring(w,p.x,p.y,b.radius,b.color,.35);
    const foes=w.monsters.filter(m=>!m.dead && m.hp>0 && (m.x-p.x)**2+(m.y-p.y)**2<=b.radius*b.radius).sort((x,y)=>((x.x-p.x)**2+(x.y-p.y)**2)-((y.x-p.x)**2+(y.y-p.y)**2)).slice(0,b.targets);
    for(const m of foes)HordeTrial.hit(p,w,m,atk,false,w.horde.twoApi||{},{noCrit:true,abyss:true},true);
  }
  // v2.49c 37부 4-2: 단별 보상. 외성·날개·내성: 골드 ×단 보상 배율, 주간 첫 토벌엔 주문서 +(단-1)·심연 핵 더. 왕좌: 주간 첫 대보상(같은 주 더 높은 단은 차액)·반복 보상을 1단 위로 얹는다
  function scrolls(b,n){for(let i=0;i<n;i++)b[i%2?'armor':'weapon']=(b[i%2?'armor':'weapon']||0)+1;}
  // v2.49e: 손님(다른 파티원)은 자기 최고 단+1까지만 보상 단으로 인정
  function payTier(c,p){const t=c.abyss.tier,ds=p?.demonSiege;return ds?Math.max(1,Math.min(t,(ds.maxTier|0||1)+1)):t;}
  function stagePay(w,c,b,stage,first,baseGold,p){
    const a=c?.abyss;if(!a)return;const tier=payTier(c,p),T=DATA.DEMON_ABYSS_TIER.tiers[tier];
    b.gold=(b.gold||0)+Math.round((baseGold||0)*(T.loot-1));
    if(first){scrolls(b,tier-1);const core=DATA.DEMON_ABYSS_TIER.stageCore[stage]?.[tier]|0;if(core)b.abyssCore=(b.abyssCore||0)+core;}
  }
  function thronePay(w,c,p,b,r,at){
    const a=c?.abyss;if(!a)return 0;
    const A=DATA.DEMON_ABYSS_TIER,diff=(tab,to,from)=>{const x=tab[to]||{},y=tab[Math.max(1,from)]||{};return {gold:Math.max(0,(x.gold|0)-(y.gold|0)),scroll:Math.max(0,(x.scroll|0)-(y.scroll|0)),core:Math.max(0,(x.core|0)-(y.core|0)),gear:Math.max(0,(x.gear|0)-(y.gear|0)),coreExtra:Math.max(0,(x.coreExtra||0)-(y.coreExtra||0))};};
    const tier=payTier(c,p),e=r?.weekFirst?diff(A.throneFirst,Math.min(r.weekFirst.to,tier),r.weekFirst.from||1):diff(A.throneRepeat,tier,1);
    b.gold=(b.gold||0)+e.gold;b.abyssCore=(b.abyssCore||0)+e.core+(e.coreExtra && w.rng()<e.coreExtra?1:0);scrolls(b,e.scroll);
    const sp5=r?.weekFirst && r.weekFirst.to>=5 && (r.weekFirst.from|0)<5 && !p.demonSiege?.abyssSpecial5;   // v2.49h 5단 첫 대보상 중 1개는 특화 보장(모험가마다 한 번)
    for(let i=0;i<e.gear;i++){if(sp5 && !i)c.forceSpecial=true;KnightGear.award(p,w,'throneFirst',at,c.marks);c.forceSpecial=false;}
    if(sp5 && e.gear && p.demonSiege)p.demonSiege.abyssSpecial5=true;
    return e.gear;
  }
  // 질풍 진군: 마왕성 안 이동·공격 속도
  const haste=(w,p,field)=>mod(w?.horde?.cave,'haste_draught',field);
  return {isDemonSiege,setup,mod,on,hpMul,atkMul,lootMul,count,tick,onKill,dealt,taken,drink,haste,prime,stagePay,thronePay,payTier};
})();
