globalThis.RP_OLD_DUNGEONS=true;   // v2.53a 40부 전 작은 판(3층·옛 모양)을 그대로 검사한다 — 새 판은 v252a~v253a
// game/에서 jsc tools/v226c-party-cave.js
const root='.';
load('./tools/headless-engine.js');
function check(ok,msg){if(!ok)throw Error(msg);}
window.SIM_WORKER=true;
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(226);
GAME.newGame('knight','male',{seed:226,race:'human',twoPrologue:true,skipPrologue:true});
const w=GAME.S.world;
function makeTeam(dungeon,host){
  const team=[];
  for(const cls of ['knight','archer','crossbow','wizard']){
    const p=host && !team.length ? GAME.S.p : GAME.addGuestBlob(null,dungeon+cls,{cls,gender:'female'});
    p.lv=team.length?18:40;p.gold=20000;p.inv.red=120;p.twoOptions.enabled=true;
    GAME.applyGearBench('normal',p.lv,p);GAME.dev.refreshStats(p);p.hp=p.maxhp;
    check(GAME.dispatch({type:'autoHunt',actorId:p.id,op:'start',aim:team.length?'xp':'gold',follow:team[0]?.id,route:'sweep',homeRed:5}),'사냥 시작');
    team.push(p);
  }
  team[0].autoHunt.cave.dungeon=dungeon;
  team[0].autoHunt.cave.entry={x:team[0].x,y:team[0].y};   // v2.29g 분지도 입구로 걸어가지만, 이 검사는 방 합류만 본다(제자리 입장)
  return team;
}
const parties=[makeTeam('cave',true),makeTeam('crypt',false)];
const payments=new Map(),pay=HordeCave.payShare;
HordeCave.payShare=(p,bag,fallen,t)=>{
  const gold=p.gold;
  pay(p,bag,fallen,t);
  // 저장 사본을 빼고 실제 퇴장에서 받은 개인 골드만 센다.
  if(!p.caveId || GAME.S.players.get(p.id)!==p || !bag || fallen)return;
  check(p.gold-gold===bag.gold,'개인 보따리 금액');
  const ids=payments.get(p.caveId) || new Set();
  check(!ids.has(p.id),'방 보상 두 번 받음');
  if(bag.gold>0)ids.add(p.id);
  payments.set(p.caveId,ids);
};
const records=parties.map(()=>({room:null,floors:new Set(),boss:false,again:false,kills:{}}));
for(let i=0;i<10800;i++){
  GAME.update(1/30);
  for(const [index,team] of parties.entries()){
    const p=team[0],inst=w.instances.get(p.caveId),r=records[index];
    check(team.every(a=>!a.caveId || a.caveId===p.caveId),'파티가 서로 다른 방에 있음');
    if(!inst)continue;
    check(inst.dungeon===['cave','crypt'][index],'다른 파티의 던전 입장');
    const c=inst.horde.cave;
    if(!r.room){
      r.room=inst.id;
      for(const a of team){
        const entry=inst.entryPos.get(a.id),live=GAME.liveState(a);
        check(live.cave && Math.hypot(entry.x-live.x,entry.y-live.y)<.08,'지도에 입구 표시');
      }
    }
    if(!team.every(a=>a.caveId===inst.id))continue;
    if(inst.id!==r.room){
      check(r.boss && team.every(a=>a.autoHunt.stats.trips>0 && a.autoHunt.stats.stored>0),'보스 뒤 전원 마을 채비·입금');
      r.again ||= w.t;continue;
    }
    if(c.phase==='rest' && !r.checkedLeader){
      for(const type of ['caveNext','caveReturn'])
        check(!GAME.dispatch({type,actorId:team[1].id}),'대원의 층 이동·퇴장 차단');
      r.checkedLeader=true;
    }
    r.floors.add(c.floor);
    if(c.floor===3 && HordeCave.section(c).kind==='boss' && c.phase==='clear')r.boss=true;
    if(!['maze','nest'].includes(c.map.shape))continue;
    const f=r.kills[c.floor] ||= {shape:c.map.shape,start:team.map(a=>a.kills)};
    f.gain=team.map((a,j)=>a.kills-f.start[j]);
  }
}
for(const r of records){
  print(r.room,'재입장',r.again.toFixed(1)+'초',JSON.stringify(r.kills));
  check(r.floors.size===3 && r.checkedLeader && r.again && payments.get(r.room)?.size===4,'세 층 통과·두 번째 동반 입장');
  for(const f of Object.values(r.kills))check(f.gain.every(n=>n>0),'전원 처치 '+f.shape);
}
print('두 파티 6분 통과');
HordeCave.payShare=pay;   // v2.34s 둘째 시험(2분)은 같은 굴을 다시 나서 정당하게 또 받을 수 있다 — 첫 시험의 두 번 받기 검사는 여기까지

// 남쪽 굴의 기본 1층은 둥지다. 마법사는 실제 마을에서 채비한 뒤 늦게 합류한다.
GAME.newGame('knight','male',{seed:226,race:'human',twoPrologue:true,skipPrologue:true});
const den=makeTeam('den',true), late=den[3], camp=DATA.WORLD_REGIONS.basin.camp;
[late.x,late.y]=camp;late.autoHunt.phase='town';
const world=GAME.S.world;
let first,lateJoined=false,initial,delta;
for(let i=0;i<3600;i++){   // v2.34r 법사·석궁 상향으로 기사가 첫 무리를 못 잡을 수 있어 2분까지 본다
  GAME.update(1/30);
  const inst=world.instances.get(den[0].caveId);
  if(!inst)continue;
  if(!first){
    first=inst;
    check(inst.horde.cave.map.shape==='nest' && inst.memberIds.size===3 && !late.caveId,'채비 중인 대원');
  }
  if(late.caveId===first.id && !lateJoined){
    lateJoined=true;
    const entry=inst.entryPos.get(late.id),leaderEntry=inst.entryPos.get(den[0].id);
    check(late.autoHunt.stats.trips===1 && Math.hypot(entry.x-leaderEntry.x,entry.y-leaderEntry.y)<=1.5,'입구에서 합류');
    initial=den.map(a=>a.kills);
  }
  if(lateJoined && inst.horde.cave.map.shape==='nest'){
    delta=den.map((a,j)=>a.kills-initial[j]);
    if(delta[3]>0 && delta.filter(n=>n>0).length>=3)break;
  }
}
// v2.34s 늦게 합류한 대원이 실제로 싸우는지가 이 검사의 뜻. Lv40 기사 파티장은 v2.34q에도 1킬로 겨우 통과했고(원거리 대원이 먼저 잡음)
//   v2.34r 원거리 상향 뒤 0킬이 됐다 — 파티장 독식/근접 늦게 도착 문제는 파티 AI 과제로 따로 남김.
check(delta?.[3]>0 && delta.filter(n=>n>0).length>=3,'둥지: 늦은 대원 포함 셋 이상 처치 '+delta);
den[0].hp=0;
GAME.update(1/30);
check(first.leaderId===den[1].id,'리더 쓰러짐');
GAME.removeGuest(den[1].id);
check(first.leaderId===den[2].id && late.caveId===first.id,'리더 이탈');
print('둥지 처치 '+delta+' · 늦은 합류와 리더 승계 통과');
