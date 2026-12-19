globalThis.RP_OLD_DUNGEONS=true;   // v2.53a 40부 전 작은 판(3층·옛 모양)을 그대로 검사한다 — 새 판은 v252a~v253a
// jsc tools/v190-mine-crypt.js -- .
const root=arguments[0]||'.';
load(root+'/tools/party-engine.js');
const R=CaveRooms, C=HordeCave, cfg=D.HORDE_ROOM_DEVICES;
function enter(dungeon){
  G.newGame('knight',null,{seed:190});
  check(G.dispatch({type:'caveEnter',forceShape:'strip',dungeon,seed:190}),'entry '+dungeon);
  const w=G.S.world,p=w.localActor,c=w.horde.cave;
  p.autoSwing=false;p.caveInput.auto=false;
  return {w,p,c};
}
function begin({w,p,c},floor=1,boss=false){
  C.resetFloor(w,floor,boss);C.begin(w,p,{});
}
function smash({w,p},o){
  p.x=o.x;p.y=o.y;
  while(o.hp)R.strike(w,p);
}
function step({w,p},dt){G.S.t+=dt;C.tick(w,p,dt,{});}
const hit=(run,m,amount=m.hp*4)=>HordeTrial.hit(run.p,run.w,m,amount,false,{},null,true);
const countRoles=arr=>arr.reduce((a,k)=>(a[k]=(a[k]||0)+1,a),{});
const baseline=JSON.stringify(R.assemble('cave',189));
check([...baseline].reduce((h,k)=>(Math.imul(h,31)+k.charCodeAt(0))>>>0,0)===2745875447,'v189 fixed seed');
function clearRoom(run){
  const {w,p,c}=run;
  for(let i=0;i<40 && c.phase==='fight';i++){
    for(const o of c.objects)if(o.hp && ['bar','goal','chest','urn','bone'].includes(o.kind))smash(run,o);
    for(const m of w.monsters.slice())if(!m.dead)hit(run,m);
    step(run,.5);
  }
  check(c.phase==='clear','clear '+C.section(c).id);
}
for(const dungeon of ['cave','mine','crypt']){
  for(let seed=0;seed<100;seed++){
    const plan=R.assemble(dungeon,seed);
    check(plan.filter(f=>R.traps[f.third]).length<=2,'trap cap');
    for(let mask=0;mask<8;mask++){
      let total=0;
      plan.forEach((f,i)=>{
        const side=(mask>>i)&1,door=R.pairs[f.pair][1+side];
        const ids=R.layout({plan,floor:i+1,dungeon}).sections.map(s=>s.id);
        check(ids.join()===[f.first,'R11',null,f.third,f.last,...(i<2?['R12']:[])].join(),'slots');
        const n=f.firstCount+door.count+f.thirdCounts[side]+R.rooms[f.last].count;
        if(dungeon!=='cave')check(n===R.config[dungeon].budget[i],'floor quota');total+=n;
      });
      check(total>=295 && total<=325,'budget');
    }
  }
  const run=enter(dungeon),{p,w,c}=run,theme=R.config[dungeon];
  if(theme.floors){
    for(let seed=0;seed<100;seed++){
      c.seed=seed;c.plan=R.assemble(dungeon,seed);
      for(let floor=1;floor<=3;floor++)for(const side of [0,1]){
        C.resetFloor(w,floor);R.choose(c,side);
        const fights=c.map.sections.filter(s=>s.count && s.kind!=='boss');
        check(fights.every(s=>s.roster.length===s.count),'room quotas '+[seed,floor,side]);
        const actual=countRoles(fights.flatMap(s=>s.roster));
        for(const [key,n] of Object.entries(theme.floors[floor-1]))check(actual[key]===n,'chosen branch roster '+key);
      }
    }
    for(let floor=1;floor<=3;floor++){
      begin(run,floor);const actual=countRoles(c.floorRoles);
      for(const [role,n] of Object.entries(theme.floors[floor-1]))check(actual[role]===n,'roster '+role);
      for(const m of w.monsters){
        const kind=m.role==='shooter'?theme.shooter:m.elite?theme.elite:theme.kinds[m.role]||theme.melee;
        check(m.kind===kind,'spawn '+dungeon+m.role);
      }
    }
  }
  check((theme.drop||D.HORDE_CAVE.drop).normal.scroll===({cave:.05,mine:.055,crypt:.06})[dungeon],'scroll');
  for(let floor=1;floor<=2;floor++){
    C.resetFloor(w,floor);
    check(G.dispatch({type:'caveFork'}),'fork jump');
    const fork=C.section(c);
    p.x=c.map.lanes[R.riskSide(c.plan[floor-1].pair)];p.y=fork.top-2;
    step(run,.05);clearRoom(run);
    check(c.riskDoorCount===floor,'earned risk');
  }
  begin(run,3,true);
  hit(run,c.fight.m);
  const b=C.share(c,p);
  check(b.gear.some(it=>it.grade==='forged'||it.grade==='radiant') && c.marks.some(m=>m.type==='boss' && ['forged','radiant'].includes(m.grade)),'boss escrow');
  const region=theme.material||'east';check(b[region]>0,'material');
  if(theme.floors)check(D.GEAR_DROP[dungeon+'.normal'].length===3,'gear row');
  b[region]=5;const before=p.inv[region]||0;p.hp=0;G.update(.05);
  check(!w.horde?.cave && p.inv[region]===before+3,'half loss');
  G.saveGame();check(G.loadGame() && G.S.p.inv[region]===before+3,'restored');
}
// 병종표 변경으로 원래 띠형의 지정 자리와 사수가 함께 바뀌는 회귀를 잡는다.
for(const [dungeon,slots] of Object.entries({
  mine:{shot:'orcSpear',armor:'ironOrc',siege:'ramcrew',shield:'orcShield',chant:'orcHorn'},
  crypt:{shot:'skelarcher',ghoul:'ghoul',wraith:'wraith',runner:'paleGhoul',chant:'wraithCaster',giant:'graveGiant'}
})){
  const run=enter(dungeon);begin(run);
  for(const [role,kind] of Object.entries(slots)){
    const m=R.spawn(run.w,run.p,1,[role]);
    check(m?.kind===kind && m.role===(role==='shot'?'shooter':role),'띠형 '+dungeon+' '+role);
  }
}
const mine=enter('mine');begin(mine);
const powder=mine.c.objects.find(o=>o.kind==='powder'),target=mine.w.monsters[0];
Object.assign(target,{x:powder.x,y:powder.y});const full=target.hp;
smash(mine,powder);
check(powder.at>mine.w.t && target.hp===full,'fuse');
mine.p.hp=2;step(mine,cfg.powder.fuse+.01);
check(mine.p.hp===1 && close(target.hp,full-target.max*cfg.powder.splash),'blast');
begin(mine,3,true);
const king=mine.c.fight.m,barrels=mine.c.objects.filter(o=>o.kind==='powder');
check(barrels.length===4,'racks');king.hp=king.max*.65;step(mine,.05);
check(mine.c.carts.length===1 && mine.w.horde.active===12,'cart threshold');
const cart=mine.c.carts[0];mine.p.x=cart.x;mine.p.y=cart.y;mine.p.hp=mine.p.maxhp;
step(mine,cfg.cart.warn+cfg.cart.travel/2);
check(cart.hits.includes(mine.p.id) && mine.p.hp<mine.p.maxhp,'cart impact');
king.hp=king.max*.32;step(mine,.05);
check(mine.c.carts.some(o=>o.axis===1) && mine.w.horde.active===21,'crossing and final reserve');
king.x=barrels[0].x;king.y=barrels[0].y;smash(mine,barrels[0]);step(mine,.71);
check(king.exposed>mine.w.t && barrels[0].reload>mine.w.t,'armor off');
step(mine,cfg.powder.regen);check(barrels[0].hp===2,'rack respawn');
const crypt=enter('crypt');begin(crypt);
const {w,p,c}=crypt;
function bone(){
  const m=R.spawn(w,p,1,['melee']);
  const rng=w.rng;
  w.rng=function(){w.rng=rng;return .1;};
  hit(crypt,m);return c.objects.filter(o=>o.kind==='bone').at(-1);
}
const first=bone();check(first.hp,'pile');smash(crypt,first);step(crypt,5.01);
check(!w.monsters.some(m=>m.revived),'prevented');
bone();step(crypt,5.01);
const ghost=w.monsters.find(m=>m.revived);check(ghost && ghost.hp===Math.round(ghost.max*.4),'revived');
const state=()=>JSON.stringify([p.kills,c.kills,w.horde.totals.kills,C.share(c,p),p.cauldron]);
const old=state();hit(crypt,ghost);check(old===state(),'no second payout');
const pile=bone(),living=w.monsters.find(m=>!m.dead),life=living.hp;
smash(crypt,c.objects.find(o=>o.kind==='urn'));
check(c.sealed && !pile.hp && living.hp<life,'urn chain');
begin(crypt,3,true);const stone=c.objects.find(o=>o.kind==='stone');
check(c.objects.filter(o=>o.kind==='stone').length===3,'three stones');
const add=R.spawn(w,p,1,['ghoul']);Object.assign(add,{x:stone.x,y:stone.y});
smash(crypt,stone);check(add.dead && c.fight.m.breakUntil===w.t+3,'stone stagger');
for(const dungeon of ['mine','crypt'])for(const enabled of [false,true]){
  G.newGame('knight',null,{seed:190});G.unlockStage(2,true);
  const actor=G.S.p;actor.lv=15;actor.dungeons||={};actor.dungeons[D.NESTS[dungeon].needs]={wins:1};
  localStorage.setItem('redpotion.hordeCave',enabled?'1':'0');
  [actor.x,actor.y]=D.FIELD1.entrances.find(e=>e.key===dungeon).at;G.update(.05);
  check(enabled?G.S.world.horde?.cave?.dungeon===dungeon:G.S.cave?.site===dungeon,'entrance '+dungeon+enabled);
}
print('300 seeds × 8 paths; rosters, physical entrances, devices, payouts and saves OK');
