// v2.32b 코덱스 레이드 검토(docs/reviews/코덱스_검토_v230a-b_레이드.md) 고침: game/에서 jsc tools/v232b-raid-fixes.js -- .
//   1 레이드는 토벌 인장을 안 씀 · 2 집결 시간이 지나도 8명 미만이면 해산 · 3 대장이 멈추면 바로 해산 · 4 작업자 밖에선 레이드 시작 안 됨
var keepFieldFeel=true;const root='.',dt=1/30;load('./tools/party-engine.js');
const K='waste_smelter';
function boot(seed,worker){
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(seed);
  window.SIM_WORKER=worker;
  G.newGame('knight','male',{seed,race:'human',twoPrologue:true,skipPrologue:true});
  const p=G.S.p;if(p.prologue)p.prologue.done=true;
  Object.assign(p.regions.waste,{open:true,arrived:true,campFound:true});G.dev.moveRegion('waste',false,true,D.WORLD_REGIONS.waste.camp);
  for(let i=0;i<5;i++)G.update(dt);
  p.lv=28;p.gold=40000;p.inv.red=400;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
  G.applyGearBench('normal',p.lv,p);G.dev.refreshStats(p);p.hp=p.maxhp;
  return p;
}
// 1) 인장
{
  const p=boot(11,true),w=G.S.world;p.res.dungeonSeal=3;
  check(KnightGear.takeSeal(p,K,w)===false && p.res.dungeonSeal===3,'레이드 던전은 인장 안 씀');
  p.autoHunt=null;check(KnightGear.takeSeal(p,'cave',w)===true && p.res.dungeonSeal===2,'보통 던전은 그대로 씀');
}
// 2) 혼자(1/10) 모였다 → 집결 시간이 지나면 들어가지 않고 해산
{
  const p=boot(12,true),w=G.S.world;
  check(G.dispatch({type:'autoHunt',actorId:p.id,op:'start',route:'sweep',homeRed:5,aim:'raid',dungeon:K,raid:{id:'r2',size:10,lead:null}}),'대장 시작');
  check(p.autoHunt.aim==='raid' && p.autoHunt.cave?.dungeon===K,'레이드 채비');
  let entered=false;
  for(let i=0;i<5*60*30 && !p.autoHunt.raidDone;i++){G.update(dt);if(p.caveId)entered=true;}
  check(p.autoHunt.raidDone==='retreat','8명 미만 해산 '+p.autoHunt.raidDone+' here='+p.autoHunt.raid?.here);
  check(!entered && !p.caveId && !p.autoHunt.cave,'들어가지 않음');
  check(!w.helpCalls?.get(p.id),'소집 요청 지움');
}
// 3) 대장이 입장 전에 멈춤 → 바로 해산 신호
{
  const p=boot(13,true),w=G.S.world;
  check(G.dispatch({type:'autoHunt',actorId:p.id,op:'start',route:'sweep',homeRed:5,aim:'raid',dungeon:K,raid:{id:'r3',size:10,lead:null}}),'대장 시작');
  check(!!w.helpCalls?.get(p.id)?.raid,'소집 요청 열림');
  G.dispatch({type:'autoHunt',actorId:p.id,op:'stop'});
  check(p.autoHunt.raidDone==='retreat' && !w.helpCalls?.get(p.id),'멈추면 해산 '+p.autoHunt.raidDone);
}
// 4) 보는 화면(작업자 아님)에선 레이드로 시작되지 않음
{
  const p=boot(14,false);
  G.dispatch({type:'autoHunt',actorId:p.id,op:'start',route:'sweep',homeRed:5,aim:'raid',dungeon:K});
  check(!p.autoHunt?.on || p.autoHunt.aim!=='raid' && p.autoHunt.cave?.dungeon!==K,'작업자 밖 레이드 막음 '+p.autoHunt?.aim);
  const q=boot(15,false);
  G.dispatch({type:'autoHunt',actorId:q.id,op:'start',route:'sweep',homeRed:5,aim:'raid',dungeon:K,raid:{id:'r4',size:10,lead:null}});
  check(!q.autoHunt?.on || q.autoHunt.aim!=='raid','소집 정보가 있어도 작업자 밖이면 막음 '+q.autoHunt?.aim);
}
print('v232b-raid-fixes 통과');
