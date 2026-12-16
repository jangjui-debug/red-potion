// game/에서 jsc tools/v235l-raid-fixes3.js -- .
var keepFieldFeel=true,keepCritEnabled=true;
const root=arguments[0]||'.';
load(root+'/tools/party-engine.js');
const jobs=['knight','crossbow','wizard','mage'],dt=1/30,K='four_altar';
let n=0;
function ok(c,m){n++;check(c,m);}
function setup(land,cls,seed,size){
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(seed);
  window.SIM_WORKER=true;
  G.newGame(cls,'male',{seed,race:'human',twoPrologue:true,skipPrologue:true});
  const L=G.S.p,R=D.WORLD_REGIONS[land],team=[];
  if(L.prologue)L.prologue.done=true;
  Object.assign(L.regions[land],{open:true,arrived:true,campFound:true});
  G.dev.moveRegion(land,false,true,R.camp);
  for(let i=0;i<5;i++)G.update(.05);
  for(const job of [cls,...jobs.filter(k=>k!==cls)].slice(0,size)){
    const p=team.length?G.addGuestBlob(null,'g'+job,{cls:job,gender:'male',race:'human'}):L;
    Object.assign(p,{lv:R.levels.entry,gold:20000});p.inv.red=220;
    p.twoOptions={...p.twoOptions,enabled:true,combo:true};
    for(const item of Object.values(p.gear))if(item?.kind)item.tier=5;
    G.applyGearBench('normal',p.lv,p);G.ensureActorSkills(p);G.dev.refreshStats(p);p.hp=p.maxhp;p.mp=p.maxmp;
    if(p.regions?.[land])Object.assign(p.regions[land],{open:true,arrived:true,campFound:true});if(p.prologue)p.prologue.done=true;
    [p.x,p.y]=R.boss.def.gate;
    ok(G.dispatch({type:'autoHunt',actorId:p.id,op:'start',aim:'xp',route:'sweep',follow:team[0]?.id,homeRed:5}),'자동 사냥 '+job);
    team.push(p);
  }
  return team;
}
function bossRun(land,cls,seed,size,expected){
  const [p]=setup(land,cls,seed,size);
  let entered=false;
  for(let i=1;i<=6000;i++){
    G.update(.05);
    const m=G.S.steppeFight?.m;
    if(m && !entered){
      ok(m.max===expected,land+' '+size+'인 HP '+m.max);
      entered=true;
      if(size<4 || land==='jungle')return;
    }
    if(p.regions[land].bossFirst && entered)return i/20;
  }
  throw Error('시간 초과 '+[land,cls,seed,size]);
}
function bosses(){
  for(const [land,base,full] of [['saltflat',23500,29000],['monolith',29500,35500],['skyridge',36000,40000]]){
    for(let size=1;size<4;size++)bossRun(land,'knight',235,size,Math.round(base+(full-base)*(size-1)/3));
    for(const cls of jobs){
      const times=[235,236,237].map(seed=>bossRun(land,cls,seed,4,full));
      ok(times.every(t=>t>=40 && t<=50),land+" "+cls+" "+times);
      print(land,cls,times.join(' / '),'목표',times.filter(t=>t>=40 && t<=50).length+'/3');
    }
  }
  bossRun('jungle','knight',235,4,D.JUNGLE_TREANT.hp);
}
function start(){
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(2351);
  window.SIM_WORKER=true;
  G.newGame('knight','male',{seed:2351,race:'human',twoPrologue:true,skipPrologue:true});
  const L0=G.S.p;if(L0.prologue)L0.prologue.done=true;
  Object.assign(L0.regions.lost,{open:true,arrived:true,campFound:true});G.dev.moveRegion('lost',false,true,D.WORLD_REGIONS.lost.camp);
  for(let i=0;i<5;i++)G.update(dt);
  const w=G.S.world,all=[],heads=[],P=[['knight','archer','crossbow','wizard'],['knight','wizard','archer','mage']],SIZE=P.flat().length;
  let lead=null;
  for(const [pi,classes] of P.entries()){
    let head=null;
    for(const cls of classes){
      const p=!all.length?L0:G.addGuestBlob(null,'f'+pi+cls,{cls,gender:'female'});
      p.lv=44;p.gold=40000;p.inv.red=400;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
      G.applyGearBench('normal',p.lv,p);G.dev.refreshStats(p);p.hp=p.maxhp;
      if(all.length){p.x=L0.x+all.length*.3;p.y=L0.y+pi;if(p.regions?.lost)Object.assign(p.regions.lost,{open:true,arrived:true,campFound:true});}
      const a=head?{aim:'xp',follow:head.id}:{aim:'raid',dungeon:K,raid:{id:'fr1',size:SIZE,lead:lead?.id||null}};
      ok(G.dispatch({type:'autoHunt',actorId:p.id,op:'start',route:'sweep',homeRed:5,...a}),'시작 '+pi+cls);
      if(!head){head=p;heads.push(p);if(!lead)lead=p;}
      all.push(p);
    }
  }
  ok(lead.autoHunt.cave?.dungeon===K && lead.autoHunt.cave.entry,'대장 채비');
  return {w,lead,heads,all};
}
// 실제 워커 요약과 본부 문자열을 DOM 없이 검사한다.
function extract(file,name,next){
  const src=readFile(root+'/js/'+file+'.js');
  return Function('self','G',src.slice(src.indexOf('function '+name+'('),src.indexOf('function '+next+'('))+';return '+name)(window,G);
}
const info=extract('sim_worker','raidInfo','linkRaids'),line=extract('guild_hq','raidFight','raidLine');
function raid(mode){
  const {w,all,heads}=start(),tick=FieldRaid.tick;
  let A,c,h,b,cores,ready=false,base,a=all[1];
  const kill=o=>{o.hp=0;o.dead=true;};
  FieldRaid.tick=function(world,p,step,api,alive){
    const result=tick(world,p,step,api,alive);
    if(ready || alive.length!==8)return result;
    ready=true;h=w.horde;c=h.cave;A=c.altar;
    const guard=h.byId.get(A.sides.east.id);
    guard.hp=1;
    const status=()=>line({...info(a),inside:true});
    ok(status().includes('동1%'),'수호자 1% '+status());
    const max=guard.max;guard.max=0;
    ok(status().includes('동?%'),'수호자 미확인');
    guard.max=max;
    for(const k of D.FIELD_RAID.order){
      const m=h.byId.get(A.sides[k].id);
      HordeTrial.hit(a,w,m,m.max*10,false,h.twoApi,{noCrit:true},true);
    }
    b=c.fight.m;
    b.hp=1;
    ok(status().includes('태초왕 1%'),'태초왕 1% '+status());
    ok(line({inside:true,field:{opened:true}})==='태초왕 ?%','미확인');
    ok(FieldRaid.hpPercent({hp:0,max:100})===0 && FieldRaid.hpPercent({max:100})===null,'처치·누락');
    if(mode==='pot'){
      b.hp=b.max;
      a.twoOptions.enabled=false;a.hp=1;a.potCd=a.orangeCd=0;a.inv.orange=5;
      base=G.potHeal('orange',a)*(1+G.herbBonus());
      G.drink('orange',false,false,a,w);
      ok(a.hotTicks.length===3 && close(a.hp,1+base*1.2*.75),'축복 즉시 회복 '+[base,a.hp]);
      return result;
    }
    b.hp=b.max*D.FIELD_RAID.remnant.atHp;
    const rng=w.rng;w.rng=()=>0;
    try{tick(w,p,0,api,alive);}finally{w.rng=rng;}
    cores=Object.values(A.cores).map(x=>h.byId.get(x.id));
    ok(cores.length===2,'핵 생성');
    for(const o of all){o.x=b.x;o.y=b.y;}
    if(mode==='one')kill(heads[0]);
    if(mode==='both')heads.forEach(kill);
    if(mode==='single')all.slice(4).forEach(kill);
    return result;
  };
  try{for(let i=0;i<3600 && !ready;i++)G.update(dt);}finally{FieldRaid.tick=tick;}
  ok(ready,'8인 입장');
  if(mode==='pot'){
    const per=base*.25/3;
    for(let i=0;i<7;i++)G.update(dt);
    ok(a.hotTicks.length===2 && close(a.hp,1+base*1.2*.75+per*1.2),'방 안 첫 틱 '+a.hp);
    G.leaveActorFromCave(a,w);a.autoHunt.on=false;a.potCd=a.orangeCd=10;a.inv.red=a.inv.orange=0;
    const hp=a.hp;
    for(let i=0;i<15;i++)G.update(dt);
    ok(!a.caveId && !a.hotTicks.length && close(a.hp,hp+2*per),'퇴장 후 기본분 '+[hp,a.hp,per]);
    return;
  }
  if(mode==='moving'){
    const owner=all.find(o=>o.id===A.cores.east.lead),m=cores[0];
    const distance=()=>Math.hypot(owner.x-m.x,owner.y-m.y),initial=distance();
    for(let i=0;i<90 && distance()>initial-1;i++)G.update(dt);
    ok(distance()<initial && distance()>D.FIELD_RAID.remnant.stopRange,'담당자 이동 중');
    kill(owner);
  }
  G.update(dt);
  const survivors=all.filter(o=>o.hp>0);
  for(const m of cores){
    const owner=survivors.find(o=>o.id===A.cores[m.remnant]?.lead);
    ok(owner && FieldRaid.coreFor(c,owner,h)===m,mode+' 승계 '+m.remnant);
  }
  ok(survivors.every(o=>FieldRaid.coreFor(c,o,h)),mode+' 대원 배정');
  for(let i=0;i<1100 && A.deadline;i++)G.update(dt);
  print(mode,'파괴',cores.filter(m=>m.hp<=0).length,'회수',Object.keys(A.reclaimed).join()||'-');
  if(mode!=='single')ok(cores.every(m=>m.hp<=0) && !Object.keys(A.reclaimed).length,mode+' 제한 내 모두 파괴');
  ok(cores.every(m=>m.hp<m.max),mode+' 양쪽 핵 공격');
}
for(const mode of ['one','both','moving','single','pot'])raid(mode);
bosses();
print('v235l-raid-fixes3 통과 · 단언 '+n+'개');
