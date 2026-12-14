// game/에서 jsc tools/v226b-multi-cave.js
// 검사에서만 현재 장면의 실제 배열과 방 전환을 들여다본다.
const root='.',originalLoad=load;
globalThis.load=path=>{
  if(!path.endsWith('/js/game.js'))return originalLoad(path);
  const marker='  window.GAME = {';
  (0,eval)(readFile(path).replace(marker,
    '  window.sceneTest={withInstance,lists:()=>[S.mons,fx,projs,drops]};\n'+marker));
};
load('./tools/headless-engine.js');globalThis.load=originalLoad;
function solo(dungeon){
  localStorage.data.clear();Math.random=rng(226);
  localStorage.setItem('redpotion.fieldHorde','1');
  GAME.newGame('knight','male',{seed:226,race:'human',twoPrologue:true,skipPrologue:true});
  const p=GAME.S.p,w=GAME.S.world;
  p.lv=16;GAME.applyGearBench('normal',16,p);GAME.dev.refreshStats(p);p.hp=p.maxhp;p.gold=3000;p.inv.red=120;
  if(dungeon)GAME.dispatch({type:'caveEnter',dungeon:'cave',seed:8});
  GAME.dispatch({type:'autoHunt',op:'start',route:dungeon?'cave3':'sweep',homeRed:5});
  let hash=2166136261;
  for(let i=0;i<1800;i++){
    GAME.update(1/30);
    if(i%30===29){
      const c=w.horde?.cave;
      const row=JSON.stringify([p.x,p.y,p.hp,p.kills,p.gold,p.xp,p.mats,p.gearBag,w.seed,c?.floor,c?.section,c?.phase,c?.shares,
        GAME.S.mons.map(m=>[m.id,m.x,m.y,m.hp])]);
      for(let j=0;j<row.length;j++)hash=Math.imul(hash^row.charCodeAt(j),16777619);
    }
  }
  return hash>>>0;
}
function check(ok,msg){if(!ok)throw Error(msg);}
check(solo(false)===762848697 && solo(true)===3709047732,'본편의 수정 전 60초 기록과 다름');

// 주인은 동굴에, 손님 둘은 다른 던전에 넣는다. 나머지 손님 셋이 들판을 맡는다.
window.SIM_WORKER=true;
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(17);
localStorage.removeItem=k=>localStorage.data.delete(k);
GAME.newGame('knight','male',{seed:226,race:'human',twoPrologue:true,skipPrologue:true});
const w=GAME.S.world, roster=GAME.S.players;
const dungeons={local:'cave',den:'den',mine:'mine'};
for(const [id,cls] of [['den','wizard'],['mine','crossbow'],['f1','knight'],['f2','wizard'],['f3','crossbow']])
  GAME.addGuestBlob(null,id,{cls,gender:'female'});
function enter(p){
  check(GAME.dispatch({type:'caveEnter',actorId:p.id,dungeon:dungeons[p.id],seed:8,forceShape:'strip'}),'입장 '+p.id);
  check(GAME.dispatch({type:'autoHunt',op:'start',actorId:p.id,route:'cave1',homeRed:5}),'던전 사냥 '+p.id);
}
for(const p of roster.values()){
  p.lv=24;p.gold=3100+roster.size*p.id.length;p.inv.red=120;
  GAME.applyGearBench('normal',24,p);GAME.dev.refreshStats(p);p.hp=p.maxhp;
  if(dungeons[p.id])enter(p);
  else check(GAME.dispatch({type:'autoHunt',actorId:p.id,op:'start',route:'sweep',homeRed:5}),'들판 사냥');
}
// 같은 좌표의 서로 다른 바닥템과 지연 효과가 자기 장면에만 남는지 확인한다.
const fieldLists=sceneTest.lists(),fired=[],arrived=[];
for(const inst of w.instances.values()){
  const token={kind:'gold',n:7,x:1,y:1};
  inst.drops.push(token);
  inst.fx.push({type:'delay',t:0,life:.02,fire(){
    check(w.activeInstance===inst && sceneTest.lists()[3].includes(token),'다른 방의 효과 실행');
    fired.push(inst.id);
  }});
  const a=roster.get(inst.leaderId);
  inst.projs.push({kind:'검사용',x:a.x,y:a.y,tgt:{x:a.x,y:a.y},speed:10,onHit(){
    check(w.activeInstance===inst && w.localActor===a,'다른 방에 투사체 명중');
    arrived.push(inst.id);
  }});
  const mark={};
  try{sceneTest.withInstance(inst,()=>{throw mark;});}catch(e){check(e===mark,'방 예외');}
  check(sceneTest.lists().every((list,i)=>list===fieldLists[i]),'방을 나온 뒤 배열 복구');
}
check(w.players.length===6 && w.instances.size===3,'세계 전체 명단');
const wins=new Set(), paid=new Set();
const pay=HordeCave.payShare;
HordeCave.payShare=(p,b,fallen,t)=>{
  if(!b || roster.get(p.id)!==p)return pay(p,b,fallen,t);
  const other=[...roster.values()].filter(a=>a!==p);
  const wallet=a=>JSON.stringify([a.gold,a.inv,a.mats,a.gearBag,a.gearAsh]);
  const before=other.map(wallet),gold=p.gold,mats={...p.mats},inv={...p.inv};
  const keep=n=>fallen?Math.ceil(n/2):n;
  pay(p,b,fallen,t);
  check(p.gold===gold+keep(b.gold) && ['weapon','armor'].every(k=>p.mats[k]===mats[k]+keep(b[k])) &&
    ['east','west','north','south'].every(k=>(p.inv[k]||0)===(inv[k]||0)+keep(b[k]||0)),p.id+' 정산 금액');
  check(other.every((a,i)=>wallet(a)===before[i]),'다른 사람 가방 변경');
  if(!fallen && b.gold>0 && w.activeInstance)paid.add(p.id);
};

const t0=w.t;
for(let i=0;i<5400;i++){
  for(const id of Object.keys(dungeons)){
    const a=roster.get(id);
    // 빠졌다 돌아온 손님은 저장된 지시로 스스로 입장한다.
    if(id==='den' && i>1500 && i<1530 && !a.caveId)continue;
    if(id==='den' && i===1530)check(a.caveId,'저장된 입구로 자동 재입장');
    if(!a.caveId)enter(a);
    const inst=w.instances.get(a.caveId),c=inst.horde.cave;
    if(c.section>0 || c.phase==='clear')wins.add(id);
  }
  if(i===1500){
    const den=roster.get('den'),inst=w.instances.get(den.caveId),entry=inst.entryPos.get('den');
    const other=[...w.instances.values()].filter(r=>r!==inst);
    const snapshot=()=>JSON.stringify([...other.map(r=>[r.horde.cave.floor,r.mons.map(m=>[m.id,m.x,m.y,m.hp]),r.drops,r.fx.length,r.projs.length]),
      ...[...roster.values()].filter(p=>p!==den).map(a=>[a.x,a.y,a.gold,a.hp]),GAME.S.mons.map(m=>[m.id,m.hp])]);
    const before=snapshot();
    const bag=HordeCave.share(inst.horde.cave,den);
    const gear=KnightGear.item(den,'armor');
    bag.gear.push(gear);
    const savedShare=JSON.stringify(inst.horde.cave.shares);
    const save=JSON.parse(GAME.guestBlob('den'));
    check(!den.gearBag.some(it=>it.id===gear.id) && save.gearBag.some(it=>it.id===gear.id),'저장 사본에만 장비 정산');
    check(JSON.stringify(inst.horde.cave.shares)===savedShare && save.actorId==='den' && save.cls==='wizard' &&
      save.gold===den.gold+(inst.horde.cave.shares.den?.gold||0) && save.pos[0]===entry.x && save.pos[1]===entry.y,'손님 저장');
    const blob=GAME.removeGuest('den'),actual=JSON.parse(blob);
    check(!w.instances.has(inst.id) && actual.gold===save.gold && JSON.stringify(actual.gearBag)===JSON.stringify(save.gearBag),'이탈 정산');
    check(snapshot()===before,'방을 닫을 때 다른 장면 변경');
    const guest=GAME.addGuestBlob(blob,'den');check(guest.gold===save.gold && guest.cls===den.cls && guest.gearBag.some(it=>it.id===gear.id),'다시 합류');
    check(guest.x===entry.x && guest.y===entry.y && guest.autoHunt.phase==='toCave','입구와 사냥 지시 복원');
  }
  if(i===2400){
    const p=roster.get('mine'),inst=w.instances.get(p.caveId);
    const others=[...w.instances.values()].filter(r=>r!==inst);
    const snap=()=>JSON.stringify([...others.map(r=>[r.horde.cave.section,r.mons.map(m=>[m.id,m.hp]),r.fx.length,r.drops,r.projs.length]),
      ...[...roster.values()].filter(a=>a!==p).map(a=>[a.x,a.y]),GAME.S.mons.map(m=>[m.id,m.hp])]);
    const before=snap();GAME.dispatch({type:'caveFloor',actorId:p.id});
    check(inst.horde.cave.floor===2 && before===snap(),'층 이동 격리');
  }
  GAME.update(1/30);
  check(!w.activeInstance && !w.horde && [...w.instances.values()].every(r=>r.mons!==GAME.S.mons),'들판 복원');
  for(const key of ['mons','fx','drops','projs']){
    const lists=[...w.instances.values()].map(r=>r[key]);
    check(new Set(lists).size===lists.length,'방 목록 공유 '+key);
  }
}
const kills=['f1','f2','f3'].map(k=>roster.get(k).kills);
check(arrived.length===3 && new Set(arrived).size===3,'투사체 세 방');
check(fired.length===3 && new Set(fired).size===3,'지연 효과 세 방');
check(kills.every(k=>k>30),'들판 처치 '+kills);
check(paid.size===3 && wins.size===3,'던전 방 통과 '+[...wins]+' 정산 '+[...paid]);
check(Math.abs(w.t-t0-180)<1e-7,'세계 시계');
// 다음 단계에서 쓸 합류 자리는 층을 리셋하지 않는다. 리더가 빠져도 방이 이어진다.
const mine=roster.get('mine');
if(!mine.caveId)enter(mine);
const room=w.instances.get(mine.caveId),floor=room.horde.cave.floor;
check(GAME.joinCaveInstance('f1',room.id) && !GAME.joinCaveInstance('f1',room.id),'대원 등록');
const f1=roster.get('f1');
check(f1.x===mine.x && f1.y===mine.y && room.maxPlayers===12,'합류 위치와 정원');
GAME.removeGuest('mine');
check(room.leaderId==='f1' && room.horde.cave.floor===floor && room.memberIds.size===1,'리더 이탈 뒤 방 보존');
// 모두 방에 있으면 들판 무리는 잠들고 방들은 같은 세계 시각으로 계속 돈다.
for(const a of roster.values())if(!a.caveId)enter(a);
const frozen=w.t;GAME.update(1/30);
check(w.fieldHorde.active===0 && Math.abs(w.t-frozen-1/30)<1e-8,'빈 들판');
const returning=['local','den'].map(id=>roster.get(id));
for(const a of returning){
  const c=w.instances.get(a.caveId).horde.cave;
  c.phase='rest';a.autoHunt.cave.floors=c.floor;a.autoHunt.restAt=w.t-10;a.autoHunt.next=0;
}
GAME.update(1/30);GAME.update(1/30);
check(returning.every(a=>!a.caveId),'같은 틱에 예약한 두 방 귀환');
print('들판 처치 '+kills+' · 던전 정산 '+[...paid]+' · 5400틱 간섭 0');
