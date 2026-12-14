// game/에서 jsc tools/m226-dungeon-stress.js. 땅마다 별도 JSC 스레드와 힙을 쓴다.
function measure(land, fieldParties, caveParties){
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
  const classes=['knight','archer','crossbow','wizard'],dungeons=['cave','crypt','den','mine'];
  const roster=[], rooms=new Set();
  for(let i=0;i<(fieldParties+caveParties)*4;i++){
    const group=Math.floor(i/4),slot=i%4,dungeon=dungeons[group-fieldParties];
    const task={land,route:'sweep',homeRed:5,aim:dungeon && !slot?'gold':'xp',follow:slot?'a'+(group*4):null};
    const id='a'+i,msg={id,task,cls:classes[slot],gender:'male',guild:{ops:2,bag:2,spring:2},party:[],scripts,base:'./js/'};
    const t=ms();
    send({...msg,type:i?'join':'init'});
    if(i)joined.push(ms()-t);
    const p=i?GAME.S.players.get(id):GAME.S.p;
    p.lv=dungeon?(slot?18:40):(DATA.WORLD_REGIONS[land].levels.entry+6);
    p.regions[land].campFound=true;p.gold=12000;p.inv.red=120;
    GAME.applyGearBench('normal',p.lv,p);GAME.dev.refreshStats(p);p.hp=p.maxhp;
    send({id,type:'task',task});
    if(dungeon && !slot)p.autoHunt.cave.dungeon=dungeon;
    roster.push({p,msg,kills:p.kills});
  }
  const loop=timers.find(t=>t.ms===50),status=timers.find(t=>t.ms===1000);
  // 작업자의 50ms 호출 한 번은 엔진 틱 두 번으로 나뉜다.
  const update=GAME.update;
  GAME.update=dt=>{
    const start=ms();update(dt);ticks.push(ms()-start);
  };
  let total=0,loopMax=0,together=false;
  for(let i=1;i<=3600;i++){
    now+=50;
    const t=ms();loop.fn();loopMax=Math.max(loopMax,ms()-t);
    if(i%20===0)status.fn();
    total+=ms()-t;
    if(i%20===0 && !together){
      const world=GAME.S.world;
      together=roster.every(({p},j)=>{
        if(j<fieldParties*4)return !p.caveId;
        const inst=world.instances.get(p.caveId),lead=roster[j-j%4].p;
        return inst?.memberIds.size===4 && p.caveId===lead.caveId &&
          inst.dungeon===dungeons[Math.floor(j/4)-fieldParties];
      });
      for(const inst of world.instances.values())if(inst.memberIds.size===4)rooms.add(inst.dungeon);
    }
  }
  const kills=roster.map(({p,msg,kills})=>latest.get(msg.id).kills-kills);
  if(faults || !together || kills.some(n=>!(n>0)) || rooms.size!==caveParties)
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
    join:Math.max(...joined),stop:Math.max(...removed),kills,faults};
}
for(const layout of [[['basin',2,4]],[['basin',0,4],['desert',1,0],['volcano',1,0]]]){
  for(const args of layout){
    $262.agent.start('try{$262.agent.report(JSON.stringify(('+measure.toString()+')(...'+JSON.stringify(args)+')))}catch(e){$262.agent.report(JSON.stringify({error:String(e),stack:e.stack}))}');
  }
  let heap=0,ms=0;
  for(const args of layout){
    const result=JSON.parse(waitForReport());
    if(result.error)throw Error(result.error+' '+result.stack);
    heap+=result.heap;ms+=result.ms;print(JSON.stringify(result));
  }
  print(layout.length+'작업자 합계 '+heap.toFixed(2)+' MiB, '+ms.toFixed(2)+' ms/초');
}
