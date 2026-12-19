globalThis.RP_OLD_DUNGEONS=true;   // v2.53a 40부 전 작은 판(3층·옛 모양)을 그대로 검사한다 — 새 판은 v252a~v253a
// game/에서 jsc tools/v226e-help.js -- .   v2.26e 보스 지원(헬프): 약한 파티가 보스 층에서 두 번 전멸 → 지원 요청 → 같은 땅 강한 파티가 와서 한 방에 같이 → 끝나면 원래 사냥으로
const root='.';
load('./tools/headless-engine.js');
function check(ok,msg){if(!ok)throw Error(msg);}
window.SIM_WORKER=true;
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(2265);
GAME.newGame('knight','male',{seed:2265,race:'human',twoPrologue:true,skipPrologue:true});
const w=GAME.S.world,H=DATA.HELP_RAID;
function makeTeam(tag,lv,aim,host){
  const team=[];
  for(const cls of ['knight','archer','crossbow','wizard']){
    const p=host && !team.length ? GAME.S.p : GAME.addGuestBlob(null,tag+cls,{cls,gender:'female'});
    p.lv=lv;p.gold=20000;p.inv.red=150;p.twoOptions.enabled=true;
    GAME.applyGearBench('normal',p.lv,p);GAME.dev.refreshStats(p);p.hp=p.maxhp;
    check(GAME.dispatch({type:'autoHunt',actorId:p.id,op:'start',aim:team.length?'xp':aim,follow:team[0]?.id,route:'sweep',homeRed:5}),'사냥 시작 '+tag);
    team.push(p);
  }
  return team;
}
const weak=makeTeam('weak',14,'gold',true), strong=makeTeam('strong',40,'xp',false);
const W=weak[0],S0=strong[0];
check(W.autoHunt.cave && !S0.autoHunt.cave,'약한 파티=던전, 강한 파티=들판');
let fails=0,lastRoom=null,asked=0,together=null,maxRoom=0,back=null,won=false,waitSeen=false;
const T=30*60*14;
for(let i=0;i<T;i++){
  GAME.update(1/30);
  const inst=w.instances.get(W.caveId);
  // 보스 층에서 두 번 전멸시키기(진짜 전멸 경로를 탄다)
  if(inst && inst.id!==lastRoom && fails<H.fails && weak.every(a=>a.caveId===inst.id)){
    lastRoom=inst.id;inst.horde.cave.floor=3;
    for(const id of inst.memberIds){const a=GAME.S.players.get(id);a.hp=0;a.dead=true;}
    fails++;continue;
  }
  const call=w.helpCalls?.get(W.id);
  if(call && !asked){asked=w.t;check(W.autoHunt.bossFails>=H.fails,'실패 횟수');}
  if(call?.waitUntil && !waitSeen)waitSeen=true;
  if(inst && fails>=H.fails){
    const ids=[...inst.memberIds];maxRoom=Math.max(maxRoom,ids.length);
    if(!together && strong.some(a=>a.caveId===inst.id))together={t:w.t,n:ids.length,strong:strong.filter(a=>a.caveId===inst.id).length,floor:HordeCave.depthOf(inst.horde.cave)};
    check(ids.length<=inst.maxPlayers,'정원 초과');
  }
  if(together && !won && !w.helpCalls?.get(W.id) && W.autoHunt.bossFails===0)won=w.t;
  if(won && !back && strong.every(a=>!a.caveId && !a.autoHunt.helping && !a.autoHunt.cave)){back=w.t;}
  if(back && i%300===0 && strong.every(a=>a.autoHunt.phase==='hunt'))break;
}
print(JSON.stringify({fails,asked:+(asked||0).toFixed(0),waited:waitSeen,together,maxRoom,won:+(won||0).toFixed(0),back:+(back||0).toFixed(0),
  phases:strong.map(a=>a.autoHunt.phase),helps:S0.autoHunt.stats.helps,helpWins:W.autoHunt.stats.helpWins,t:+w.t.toFixed(0)}));
check(fails===H.fails && asked,'두 번 실패 후 지원 요청');
check(together && maxRoom>=8,'지원 파티가 같은 방에 합류');
check(won,'지원 받아 보스 처치');
check(back,'지원 파티 원래 일로 복귀');
print('PASS v2.26e 보스 지원');
