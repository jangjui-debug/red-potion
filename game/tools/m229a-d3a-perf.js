// v2.28 D2 광역 성능 검사: game/에서 jsc tools/m227b-wide-perf.js
//   고원 작업자 1개에 들판 사냥 2파티(8명) + 옛 난쟁이 대채석장 광역 4파티(16명) = 24명, 180초.
//   m226-dungeon-stress.js를 바탕으로, 광역 방 4개가 따로 열리는지와 기준 숫자(D2 문서 591행)를 본다.
// v2.29a D3a 성능 검사: game/에서 jsc tools/m229a-d3a-perf.js
//   ① 밀림 작업자 1개에 들판 2파티(8명) + 고대 밀림 지하 사원(광역, 가장 무거움) 4파티(16명) = 24명, 180초
//   ② 작업자 3개(사막 피라미드 심층 · 협곡 바람회랑 돌파 · 밀림 사원 광역) 각 들판 4명 + 던전 4명 = 24명
//   m227b-wide-perf.js를 바탕으로 땅·던전·목적을 인자로 받는다. 기준은 D3 문서 5-2절.
function measure(land, fieldParties, caveParties, WIDE, AIM, DUN){
  const timers=[], latest=new Map(), ticks=[], joined=[], removed=[];
  let now=0, saved=null, faults=0;
  globalThis.self=globalThis;
  globalThis.addEventListener=()=>{};
  globalThis.navigator={userAgent:'JSC'};
  globalThis.performance={now:()=>now};
  globalThis.setInterval=(fn,ms)=>timers.push({fn,ms});
  globalThis.clearInterval=id=>{timers[id-1].fn=()=>{};};
  globalThis.close=()=>{};
  globalThis.importScripts=(...names)=>names.forEach(name=>load(name));
  globalThis.postMessage=m=>{
    if(m.status){latest.set(m.id,m.status);if(m.status.err || m.status.halted)faults++;}
    if(m.type==='joinFail')throw Error('합류 실패 '+m.id);
    if(m.type==='saved')saved=m.blob;
  };
  Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  let seed=7;
  (new Function(readFile('./js/sim_worker.js')))();
  const scripts=['sprites','art_tile','art_px','art_dir','data','maze_paint','maze_devices','rng','dungeon','boss_parts','prologue','horde','horde_cave','auto_hunt','land_art','land_themes','game'].map(s=>s+'.js');
  const send=m=>self.onmessage({data:m});
  const ms=()=>preciseTime()*1000;
  const classes=['knight','archer','crossbow','wizard'];
  const roster=[], rooms=new Set();
  for(let i=0;i<(fieldParties+caveParties)*4;i++){
    const group=Math.floor(i/4),slot=i%4,dungeon=group>=fieldParties?WIDE:null;
    const task={land,route:'sweep',homeRed:5,aim:dungeon && !slot?AIM:'xp',...(dungeon && !slot && DUN?{dungeon:DUN}:{}),follow:slot?'a'+(group*4):null};
    const id='a'+i,msg={id,task,cls:classes[slot],gender:'male',guild:{ops:2,bag:2,spring:2},party:[],scripts,base:'./js/'};
    const t=ms();
    send({...msg,type:i?'join':'init'});
    if(i)joined.push(ms()-t);
    const p=i?GAME.S.players.get(id):GAME.S.p;
    p.lv=dungeon?40:(DATA.WORLD_REGIONS[land].levels.entry+6);
    Object.assign(p.regions[land],{open:true,arrived:true,campFound:true});p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};p.gold=12000;p.inv.red=120;
    GAME.applyGearBench('normal',p.lv,p);GAME.dev.refreshStats(p);p.hp=p.maxhp;
    send({id,type:'task',task});
    if(dungeon && !slot && p.autoHunt.cave?.dungeon!==WIDE)throw Error('던전 채비 실패 '+JSON.stringify(p.autoHunt.cave));
    roster.push({p,msg,kills:p.kills});
  }
  const loop=timers.find(t=>t.ms===50),status=timers.find(t=>t.ms===1000);
  // 작업자의 50ms 호출 한 번은 엔진 틱 두 번으로 나뉜다.
  // 광역 맵 만들기 시간: CaveGround.layout을 감싸서 warren·expanse만 잰다.
  const maps=[],layoutOf=CaveGround.layout;
  CaveGround.layout=(c,shape)=>{const t=ms(),m=layoutOf(c,shape);if(shape==='warren'||shape==='expanse')maps.push(ms()-t);return m;};
  // 방 하나 입장 직후 추가 힙: 방이 다 열릴 때까지 1초마다 GC 후 힙을 재고, 방 수가 늘어난 1초의 증가분을 본다(들판 8명 몫이 섞여 약간 큼).
  const roomHeap=[];let gcHeap=(fullGC(),gcHeapSize()),gcRooms=0;
  const update=GAME.update;
  GAME.update=dt=>{
    const start=ms();update(dt);ticks.push(ms()-start);
  };
  let total=0,loopMax=0,together=false,maxRooms=0,maxMons=0;
  for(let i=1;i<=3600;i++){
    now+=50;
    const t=ms();loop.fn();loopMax=Math.max(loopMax,ms()-t);
    if(i%20===0)status.fn();
    total+=ms()-t;
    if(i%20===0 && gcRooms<caveParties){
      const n=GAME.S.world.instances.size;fullGC();const h=gcHeapSize();
      if(n>gcRooms)roomHeap.push((h-gcHeap)/1048576/(n-gcRooms));
      gcHeap=h;gcRooms=Math.max(gcRooms,n);
    }
    if(i%20===0){
      let n=0;for(const inst of GAME.S.world.instances.values()){n++;maxMons=Math.max(maxMons,inst.mons?.length||0);}
      maxRooms=Math.max(maxRooms,n);
    }
    if(i%20===0 && !together){
      const world=GAME.S.world;
      together=roster.every(({p},j)=>{
        if(j<fieldParties*4)return !p.caveId;
        const inst=world.instances.get(p.caveId),lead=roster[j-j%4].p;
        return inst?.memberIds.size===4 && p.caveId===lead.caveId &&
          inst.dungeon===WIDE;
      });
      for(const inst of world.instances.values())if(inst.memberIds.size===4)rooms.add(inst.id);
    }
  }
  const kills=roster.map(({p,msg,kills})=>latest.get(msg.id).kills-kills);
  if(faults || !together || kills.some(n=>!(n>0)) || rooms.size<caveParties)
    throw Error(land+' 오류 '+faults+' 방 '+[...rooms]+' 처치 '+kills);
  for(let i=0;i<3;i++)fullGC();
  const heap=gcHeapSize()/1048576;
  function takeOut({msg,p}){
    saved=null;
    const start=ms();send({type:'stop',id:msg.id});removed.push(ms()-start);
    if(!saved || JSON.parse(saved).kills!==p.kills)throw Error('이탈 저장 실패 '+msg.id);
    return saved;
  }
  const last=roster.at(-1),blob=takeOut(last);
  const start=ms();send({...last.msg,type:'join',blob});joined.push(ms()-start);
  if(!GAME.S.players.has(last.msg.id))throw Error('재합류 실패');
  // 주인부터 차례로 빼서 주인 승계와 마지막 방 닫기까지 잰다.
  for(const member of roster)takeOut(member);
  if(faults || GAME.S.world.instances.size)throw Error('종료 때 오류 또는 남은 방');
  ticks.sort((a,b)=>a-b);
  return {land,heap,ms:total/180,loopMax,max:ticks.at(-1),p99:ticks[Math.ceil(ticks.length*.99)-1],
    join:Math.max(...joined),stop:Math.max(...removed),rooms:rooms.size,maxRooms,mapMs:maps.reduce((a,b)=>a+b,0)/Math.max(1,maps.length),mapMax:Math.max(0,...maps),maps:maps.length,roomHeap:Math.max(0,...roomHeap),maxMons,kills,faults};
}
function agent(args){$262.agent.start('try{$262.agent.report(JSON.stringify(('+measure.toString()+')(...'+JSON.stringify(args)+')))}catch(e){$262.agent.report(JSON.stringify({error:String(e),stack:e.stack}))}');}
function collect(n){const out=[];for(let i=0;i<n;i++){const r=JSON.parse(waitForReport());if(r.error)throw Error(r.error+' '+r.stack);print(JSON.stringify(r));out.push(r);}return out;}
// ① 밀림 1작업자 24명
agent(['jungle',2,4,'jungle_temple','wide',null]);
const [r]=collect(1);
const fails=[r.ms<=21||'ms/초 '+r.ms.toFixed(2),r.max<=10||'최장 틱 '+r.max.toFixed(2),r.p99<=4||'p99 '+r.p99.toFixed(2),r.heap<=50||'힙 '+r.heap.toFixed(1),r.maps>0||'광역 맵 안 만듦',r.mapMs<=1||'맵 '+r.mapMs.toFixed(2)+'ms',r.roomHeap<=0.55||'방당 힙 '+r.roomHeap.toFixed(2),r.rooms>=4||'방 '+r.rooms].filter(x=>x!==true);
if(fails.length)throw Error('m229a ① 기준 넘음: '+fails.join(', '));
print('① 밀림 24명 '+r.ms.toFixed(2)+' ms/초, 힙 '+r.heap.toFixed(1)+' MiB, 방 '+r.rooms+', 맵 '+r.mapMs.toFixed(2)+' ms, 방당 힙 +'+r.roomHeap.toFixed(2)+' MiB');
// ② 3작업자(땅마다 JSC 스레드 하나) 들판 4 + 던전 4
for(const a of [['desert',1,1,'desert_pyramid','deep',null],['canyon',1,1,'canyon_gorge','gold','canyon_gorge'],['jungle',1,1,'jungle_temple','wide',null]])agent(a);
const rs=collect(3),ms=rs.reduce((n,x)=>n+x.ms,0),heap=rs.reduce((n,x)=>n+x.heap,0);
const fails2=[ms<=32||'합산 ms/초 '+ms.toFixed(2),heap<=135||'합산 힙 '+heap.toFixed(1),...rs.map(x=>x.ms<=14||x.land+' ms/초 '+x.ms.toFixed(2))].filter(x=>x!==true);
if(fails2.length)throw Error('m229a ② 기준 넘음: '+fails2.join(', '));
print('② 3작업자 합계 '+ms.toFixed(2)+' ms/초, 힙 '+heap.toFixed(1)+' MiB');
print('m229a-d3a-perf 통과');
