globalThis.RP_OLD_DUNGEONS=true;   // v2.53a 40부 전 작은 판(3층·옛 모양)을 그대로 검사한다 — 새 판은 v252a~v253b
// game/에서 jsc tools/v221-autohunt.js -- .
// v2.21 자동 사냥: 사냥만 풀자동(동선 고르기·줍기·귀환·창고·물약·죽으면 다시). 경험치·골드 50%. 강화·파티는 안 건드림.
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
function start(land='steppe',lv=22){
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(221);
  G.newGame('knight',null,{seed:221,selection:true});
  const p=G.S.p;if(p.prologue)p.prologue.done=true;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true,auto:false};
  p.lv=lv;F.refreshStats(p);p.hp=p.maxhp;p.gold=5000;
  G.dev.moveRegion(land,false,true,D.WORLD_REGIONS[land].camp);for(let i=0;i<10;i++)G.update(dt);
  return p;
}
const run=(p,sec,until)=>{for(let i=0;i<60*sec;i++){G.update(dt);if(until?.())return i/60;}return -1;};
// 켜기 조건·동선 목록
{
  const p=start('jungle',30);
  p.regions.jungle.campFound=false;check(!G.dispatch({type:'autoHunt',op:'start',route:'sweep'}),'야영지 못 찾으면 못 켬');
  p.regions.jungle.campFound=true;
  const ids=G.autoHuntRoutes().map(r=>r.id).join(',');
  check(ids==='here,outpost,village,hq,sweep','넓은 땅 동선 '+ids);
  check(G.dispatch({type:'autoHunt',op:'start',route:'outpost',homeRed:5}) && p.autoHunt.on && p.twoOptions.auto,'켜면 자동 전투도 켬');
  run(p,40);
  const wps=D.WORLD_REGIONS.jungle.wide.holds.filter(h=>h.tier==='outpost').map(h=>h.at);
  const near=Math.min(...wps.map(([x,y])=>Math.hypot(p.x-x,p.y-y)));
  check(Math.hypot(p.x-D.WORLD_REGIONS.jungle.camp[0],p.y-D.WORLD_REGIONS.jungle.camp[1])>20,'전초 쪽으로 나감 '+near.toFixed(0));
  const r=G.dispatch({type:'autoHunt',op:'stop'});
  check(r && !p.autoHunt.on && p.twoOptions.auto===false,'끄면 자동 전투도 원래대로');
}
// 경험치·골드 절반
{
  const p=start('steppe',22);p.regions.steppe.campFound=true;
  const h=G.S.world.fieldHorde,g=h.groups.find(g=>g.members.length);
  const kill=on=>{const m=h.groups.flatMap(g=>g.members).find(m=>!m.dead && m.kind===g.members[0].kind && m.hp>0);
    p.autoHunt=on?{on:true,next:Infinity}:null;const xp=p.xp,ten=p.fieldXpTenths||0;m.hp=1;F.hurtMon(m,50,{ref:p,primary:true});G.update(dt);
    return (p.xp-xp)*10+(p.fieldXpTenths||0)-ten;};
  const off=kill(false),on=kill(true);p.autoHunt=null;
  check(off>0 && Math.abs(on-off*D.AUTO_HUNT.reward)<=1,'자동은 경험치 절반 '+off+'/'+on);
}
// 사냥 → 귀환 → 창고·물약 → 다시 출발
{
  const p=start('steppe',22);p.regions.steppe.campFound=true;
  const gearKey=()=>JSON.stringify([Object.entries(p.gear).map(([k,g])=>[k,g?.kind,g?.plus]),p.engrave||null,p.cross||null,p.party||null]),gear0=gearKey();
  check(G.dispatch({type:'autoHunt',op:'start',route:'sweep',homeRed:60}),'대초원 자동 사냥');
  const k0=p.kills||0,phases=new Set();let back=false;
  let forced=false;
  run(p,300,()=>{phases.add(p.autoHunt.phase);if(!forced && p.autoHunt.stats.trips>=1 && p.autoHunt.phase==='hunt' && (p.kills||0)-k0>20){forced=true;p.inv.red=1;}   // v2.22 야영지에서도 물약을 사서 금방 안 떨어지니 한 번 떨어뜨린다
    if(p.autoHunt.stats.trips>=2 && p.autoHunt.phase==='hunt')back=true;return back || !p.autoHunt.on;});
  check((p.kills||0)-k0>20,'잡음 '+((p.kills||0)-k0));
  check(phases.has('recall') && phases.has('town') && back,'귀환·마을·다시 출발 '+[...phases]);
  check((p.vault.slots||[]).some(s=>s.k==='item'),'주운 것 창고에 '+JSON.stringify(p.vault.slots).slice(0,120));
  check(p.autoHunt.stats.bought>0 && p.inv.red>60,'물약 채움 '+p.autoHunt.stats.bought+' '+p.inv.red);
  check(gearKey()===gear0,'강화·장비·파티 안 건드림');
}
// 죽으면 깨어나 다시 나감
{
  const p=start('jungle',20);p.regions.jungle.campFound=true;
  G.dispatch({type:'autoHunt',op:'start',route:'sweep',homeRed:5});
  run(p,30,()=>p.autoHunt.phase==='hunt' && Math.hypot(p.x-D.WORLD_REGIONS.jungle.camp[0],p.y-D.WORLD_REGIONS.jungle.camp[1])>12);
  const trips=p.autoHunt.stats.trips;
  F.hurtPlayer(p.hp+50,null);G.update(dt);
  check(p.dead,'쓰러짐');
  let again=false;run(p,120,()=>{if(p.autoHunt.stats.deaths>=1 && !p.dead && p.autoHunt.phase==='hunt' && p.autoHunt.stats.trips>trips)again=true;return again || !p.autoHunt.on;});
  check(again && p.inv.red>0,'깨어나 채비하고 다시 나감 '+p.autoHunt.stats.deaths+' '+p.inv.red+' '+p.autoHunt.on);
}
// 물약 없이 다치면 귀환
{
  const p=start('steppe',22);p.regions.steppe.campFound=true;
  G.dispatch({type:'autoHunt',op:'start',route:'sweep',homeRed:5});
  run(p,30,()=>p.autoHunt.phase==='hunt' && Math.hypot(p.x-D.WORLD_REGIONS.steppe.camp[0],p.y-D.WORLD_REGIONS.steppe.camp[1])>12);
  p.inv.red=0;p.hp=Math.floor(p.maxhp*.3);
  run(p,40,()=>p.autoHunt.phase==='town');
  check(p.autoHunt.phase==='town' || p.autoHunt.stats.trips>=2,'물약 없이 다치면 귀환 '+p.autoHunt.phase);
}
// 골드가 없으면 멈춤
{
  const p=start('steppe',22);p.regions.steppe.campFound=true;p.gold=0;p.inv.red=2;
  G.dispatch({type:'autoHunt',op:'start',route:'here',homeRed:5});
  run(p,10,()=>!p.autoHunt.on);
  check(!p.autoHunt.on,'물약 살 골드 없으면 멈춤');
}
// 던전: 층마다 방 돌며 정리 → 정한 층까지 → 나와서 채비 → 다시 들어감
{
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(222);
  G.newGame('knight',null,{seed:222,selection:true});const p=G.S.p;if(p.prologue)p.prologue.done=true;
  p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};p.lv=26;F.refreshStats(p);p.hp=p.maxhp;p.inv.red=150;p.gold=5000;
  for(let i=0;i<10;i++)G.update(dt);G.dispatch({type:'caveEnter'});
  check(G.autoHuntRoutes().map(r=>r.id).join(',')==='cave1,cave2,cave3','던전 동선');
  check(G.dispatch({type:'autoHunt',op:'start',route:'cave2',homeRed:5}),'던전 안에서 켬');
  const w=G.S.world,floors=new Set();let out=false,back=false;
  run(p,400,()=>{const c=w.horde?.cave;if(c)floors.add(c.floor);if(!c)out=true;if(out && c)back=true;return back || !p.autoHunt.on;});
  check(floors.has(1) && floors.has(2) && !floors.has(3),'2층까지 '+[...floors]);
  check(out && back && p.autoHunt.stats.trips>=1,'나와서 채비하고 다시 들어감 '+out+' '+back+' '+p.autoHunt.stats.trips);
  G.dispatch({type:'autoHunt',op:'stop'});
}
// v2.22 줍기·골드 맡기기
{
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(223);
  G.newGame('knight','male',{race:'human',twoPrologue:true,skipPrologue:true});const p=G.S.p;
  for(let i=0;i<30;i++)G.update(dt);
  check(G.dispatch({type:'autoHunt',op:'start',route:'sweep',homeRed:5}),'분지 자동 사냥');
  run(p,150);
  check((p.inv.jelly||0)+(p.inv.fang||0)>5,'몹이 떨군 것 주움 '+p.inv.jelly+' '+p.inv.fang);
  p.gold+=2000;p.inv.red=1;
  run(p,60,()=>p.autoHunt.stats.trips>=1 && p.autoHunt.phase==='hunt');
  check(p.vault.gold>0 && p.gold<=D.AUTO_HUNT.keepGold+1 && (p.vault.slots||[]).length,'창고에 템·골드 '+p.vault.gold+' '+p.gold+' '+p.autoHunt.phase+' '+p.autoHunt.stats.trips+' red'+p.inv.red+' recallT'+p.recallT+' inTown'+G.inTown(p.x,p.y));
  G.dispatch({type:'autoHunt',op:'stop'});
}
print('v2.21 자동 사냥 통과');
