// game/에서 jsc tools/m227-long-idle.js -- . [분=120]. v2.26e 장시간 방치: 24명(들판 2파티+던전 4파티) 한 작업자를 오래 돌리며 10분마다 늘어나는 것을 잰다.
function measure(land, fieldParties, caveParties, minutes){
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
  const W=()=>GAME.S.world,rows=[];
  let winMs=0,winTicks=0,winMax=0,lastKills=0;
  const steps=minutes*60*20;
  for(let i=1;i<=steps;i++){
    now+=50;
    const t=ms();loop.fn();const d=ms()-t;winMs+=d;winMax=Math.max(winMax,d);
    if(i%20===0)status.fn();
    if(i%(20*600)===0){
      for(let k=0;k<2;k++)fullGC();
      const w=W(),ps=roster.map(r=>r.p);
      let fx=0,pr=0,dr=0,mons=0;
      for(const inst of w.instances.values()){fx+=inst.fx?.length||0;pr+=inst.projs?.length||0;dr+=inst.drops?.length||0;mons+=inst.mons?.length||0;}
      const kills=roster.reduce((n,{msg})=>n+(latest.get(msg.id)?.kills||0),0);
      rows.push({min:i/1200,heap:+(gcHeapSize()/1048576).toFixed(1),msPerSec:+(winMs/600).toFixed(1),loopMax:+winMax.toFixed(1),
        rooms:w.instances.size,roomFx:fx,roomProj:pr,roomDrops:dr,roomMons:mons,fieldMons:GAME.S.mons.length,
        events:w.events?.length||0,help:w.helpCalls?.size||0,bag:Math.max(...ps.map(p=>p.gearBag?.length||0)),
        vault:Math.max(...ps.map(p=>p.vault?.slots?.length||0)),red:Math.min(...ps.map(p=>p.inv?.red||0)),
        lv:Math.min(...ps.map(p=>p.lv))+'~'+Math.max(...ps.map(p=>p.lv)),kills:kills-lastKills,faults,
        stopped:ps.filter(p=>!p.autoHunt?.on).length,why:[...new Set(ps.filter(p=>!p.autoHunt?.on).map(p=>p.autoHunt?.why))].join('|'),avoid:Math.max(...ps.map(p=>p.autoHunt?.avoid?.length||0)),skip:Math.max(...ps.map(p=>Object.keys(p.autoHunt?.skip||{}).length)),seen:Math.max(...ps.map(p=>Object.keys(p.autoHunt?.seen||{}).length)),hot:Math.max(...ps.map(p=>p.hotTicks?.length||0)),fb:Math.max(...ps.map(p=>p.autoHunt?.stats?.fallbacks?.length||0)),phases:[...new Set(ps.map(p=>p.autoHunt?.phase))].join('/')});
      lastKills=kills;winMs=0;winMax=0;
    }
  }
  return {land,rows,faults};
}
const minutes=+(arguments[1]||120);
$262.agent.start('try{$262.agent.report(JSON.stringify(('+measure.toString()+')("basin",2,4,'+minutes+')))}catch(e){$262.agent.report(JSON.stringify({error:String(e),stack:e.stack}))}');
const result=JSON.parse(waitForReport());
if(result.error)throw Error(result.error+' '+result.stack);
for(const r of result.rows)print(JSON.stringify(r));
const a=result.rows[1]||result.rows[0],b=result.rows.at(-1);
print('heap '+a.heap+'→'+b.heap+' MiB · ms/초 '+a.msPerSec+'→'+b.msPerSec+' · 오류 '+result.faults+' · 멈춘 모험가 '+b.stopped);
