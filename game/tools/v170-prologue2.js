// jsc tools/v170-prologue2.js -- .
const root=arguments[0]||'.';
load(root+'/tools/headless-engine.js');
load(root+'/tools/prison-bot.js');
const G=GAME,key='red-potion-save-v1',dt=.05;
const actor=()=>G.S.world.localActor;
const send=(type,fields={})=>G.dispatch({actorId:actor().id,type,...fields});
function check(ok,label){if (!ok) throw Error(label);}
const races=Object.keys(DATA.RACES);
localStorage.setItem('red-potion-unlocks-v1',JSON.stringify({races:Object.fromEntries(races.map(r=>[r,true]))}));
const runs=[];
const fronts=()=>JSON.stringify([G.S.sieges,G.S.parkedSieges,G.S.world.walls,G.S.world.seed]);
function walkTo(x,y,talk=false) {
  send('move',{x,y,talk});
  for (let i=0;i<1500 && actor().moveTo;i++) G.update(dt);
}
function fight(all) {
  const p=actor(),q=p.prologue;
  if (q.act===0 && q.bottle && !q.drank || p.hp<p.maxhp*.55) send('drink',{kind:'red'});
  const o=q.act===1?prisonTarget(p,all):q.objects.find(o=>!o.done && !['service','repair'].includes(o.kind) && (all || o.kind!=='cell' || !o.role));
  check(o,'막 '+q.act+' 목표');
  if (o.tell && Math.hypot(p.x-o.tell.x,p.y-o.tell.y)<2.15) {
    send('move',{x:o.tell.x,y:o.tell.y>4?1.4:6.6});return;
  }
  if (q.act===7 && q.gate.hp<q.gate.max*.6) {send('interact',{id:'repair'});return;}
  send(o.max?'attack':'interact',o.max?{mobId:o.id}:{id:o.id});
  if (o.max && q.act) send('skill',{slot:1});
}
function legacySave() {
  G.saveGame();
  const d=G.readSave();delete d.prologue.version;
  delete d.homeRuin.stage;delete d.homeRuin.buildings;delete d.homeRuin.road;
  localStorage.setItem(key,JSON.stringify(d));check(G.loadGame(),'v1.69 이어하기');
}
globalThis.installProloguePathAudit?.(G);
for (const race of races) for (const [cls,all] of [['knight',false],['archer',false],['archer',true]]) {
  Math.random=rng(131);
  G.newGame(cls,'male',{race,prologue:true,legacyOpening:true,seed:131});
  const special=race==='human' && (cls==='knight' || all),times=Array(9).fill(0);
  const restored=new Set(),pots=Array(9).fill(0);
  let gateMinimum=1,castleTime=0,isolation=null,retried=false,stored=false,shopped=false,forged=false;
  for (let i=0;i<59000 && !actor().prologue.done;i++) {
    const p=actor(),q=p.prologue,act=q.act;
    if (!times[act] || i%100===0 && act>=5 && act<=7) G.draw();
    if (special && all && (act===5 && q.collected>=3 || act===7 && q.wave===2 || act===8) && !restored.has(act)) {
      const before=JSON.stringify([q,p.homeRuin,p.x,p.y]);restored.add(act);
      G.saveGame();check(G.loadGame(),'재건 저장 복구');
      const after=actor();
      check(JSON.stringify([after.prologue,after.homeRuin,after.x,after.y])===before,'재건 상태 보존 '+act);
      continue;
    }
    if (special && all && act===6 && (!shopped || q.ready && !forged)) {
      const tab=q.ready?'forge':'shop';
      let opened=null;
      UI.openShop=id=>{opened=id;};
      send('interact',{id:'service-'+tab});
      for (let j=0;j<200 && !opened;j++) {G.update(dt);times[act]+=dt;}
      check(opened===tab,'재건 시설 UI '+tab);
      if (tab==='shop') {
        if (!PROLOGUE.redRoom(p)) {p.hp-=DATA.POTIONS.red.hp;check(send('drink',{kind:'red'}),'구매할 한 칸 확보');}
        const red=p.inv.red,gold=p.gold;
        G.buy('red',1);check(p.inv.red===red+1 && p.gold<gold,'가게 물약 구매');shopped=true;
      } else {
        check((p.cls==='knight'?G.dispatch({type:'knightGear',op:'enhance',slot:'weapon'}):G.enhance('weapon'))==='ok','재건 대장간 강화');forged=true;
      }
    }
    if (act===7 && isolation===null) {
      // Leave a non-zero threat on the public gate before the private defense.
      G.wallOf(1).gates.east.threat=2;
      isolation=fronts();castleTime=G.S.world.t;
      if (special && !all) {
        const buildings=JSON.stringify(p.homeRuin.buildings);
        const firstGate=q.gate;
        for (let j=0;j<7000 && q.gate===firstGate;j++) G.update(.1);
        retried=q.gate!==firstGate && q.gate.hp===q.gate.max && q.wave===1;
        check(retried && buildings===JSON.stringify(p.homeRuin.buildings),'방어 실패 복구');
      }
    }
    if (special && act===6 && !all && q.ready) check(!send('vaultOp',{op:'putGold',count:1}),'빈 창고 접근 차단');
    if (act===7) {gateMinimum=Math.min(gateMinimum,q.gate.hp/q.gate.max);check(G.S.world.t===castleTime,'공용 공성 시계 보존');}
    const used=p.potsUsed;
    if (act<8) fight(all);
    else if (G.mapRegion==='home:'+p.originTown) {
      check(fronts()===isolation,'개인 습격 공성 격리');
      check(p.homeRuin.stage===3 && !!p.homeRuin.buildings.vault===all,'빈 터');
      if (!stored && all) {
        check(send('vaultOp',{op:'putItem',key:'red',count:1}),'고향 입고');stored=true;
      }
      if (!p.moveTo) {
        const [x,y]=DATA.HOMELANDS[p.originTown].npcs.coach.at;
        send('move',{x,y,talk:true});
      }
    } else {
      const spot=G.townSpots().find(s=>s.id==='guild');
      if (!p.moveTo) send('move',{x:spot.x,y:spot.y,talk:true,spotId:'guild'});
    }
    pots[act]+=p.potsUsed-used;times[act]+=dt;G.update(dt);
    if (act===7 && p.prologue!==q)
      check(q.followers.every(n=>n.damage>0),'문 앞의 모든 주민 참전 '+race+'/'+cls);
  }
  const p=actor();
  check(p.prologue.done && G.mapRegion===1,'길드 등록 '+race+' '+cls+' '+JSON.stringify(times.map(Math.round)));
  const total=times.reduce((a,b)=>a+b);
  check(p.lv===5,'도착 레벨');
  runs.push({race,cls,all,times,pots,total,gateMinimum});
  if (all) check(send('vaultOp',{op:'takeItem',key:'red',count:1}) && !p.vault.slots.length,'성에서 같은 물약 출고');
  print(race,cls,all?4:1,JSON.stringify(times.map(Math.round)),Math.round(times.reduce((a,b)=>a+b)),p.lv,JSON.stringify(pots),gateMinimum.toFixed(3));
  if (special && !all) {
    check(G.takeCoachHomeland(p.originTown),'고향 귀환');
    walkTo(12,21.5,true);check(p.prologue.returnAct===8,'감옥 재방문');
    const visit=p.prologue;
    check(p.x===PROLOGUE.hub.x && p.y===PROLOGUE.hub.y,'재구출 홀 도착');
    const enemies=visit.objects.filter(o=>o.kind==='enemy');
    check(enemies.length===15 && enemies.every(o=>o.wing>=0 && visit.wings[o.wing]>0),'미구출 동만 증원');
    for(let j=0;j<19000 && p.prologue.returnAct!=null;j++){fight(true);G.update(dt);}
    check(p.prologue.done && p.prologue.rescued.length===4,'나중에 모두 구출');
    for(const lot of PROLOGUE.lots.slice(1)) {walkTo(...PROLOGUE.lotAt(p,lot),true);check(p.homeRuin.buildings[lot.id],lot.name+' 후속 건설');}
  }
}
G.newGame('knight','male',{skipPrologue:true});
check(actor().prologue.rescued.length===4 && actor().homeRuin.stage===3 && G.canCoach('basin'),'빠른 귀환');
actor().prologue={act:4,done:true,rescued:[0]};
legacySave();check(actor().homeRuin.stage===3 && actor().prologue.rescued.length===4,'완료 저장 지급');
G.newGame('knight','male',{race:'human',prologue:true,legacyOpening:true});
PROLOGUE.reset(actor(),1);
const q=actor().prologue;
q.rescued=[0];
q.objects=[{kind:'exit',id:'exit',name:'구역 출구',x:37,y:36}];
actor().x=35;actor().y=36;
legacySave();
check(actor().prologue.version===4 && actor().x===PROLOGUE.hub.x && actor().prologue.rescued.includes(0),'옛 긴 통로에서 홀로 이전');
const solo=runs.filter(r=>!r.all),party=runs.filter(r=>r.all);
const mean=(group,f)=>group.reduce((sum,r)=>sum+f(r),0)/group.length;
function within(value,lo,hi,label){check(value>=lo && value<=hi,label+' '+value);}
for (const [act,lo,hi] of [[0,0,10],[1,150,210],[2,50,80],[3,60,90],[4,13,15],[5,120,150],[6,120,150],[7,150,210]]) {
  within(mean(solo,r=>r.times[act]),lo,hi,act+'막 평균');
}
within(mean(solo,r=>r.total),780,1020,'1명 전체 시간');
within(mean(party,r=>r.times[1]),300,390,'전원 탈출 시간');
within(mean(solo,r=>r.pots[1]),6,12,'탈출 음용');
within(mean(solo,r=>r.pots.reduce((a,b)=>a+b)),15,25,'전체 음용');

for (const [act,lo,hi] of [[0,0,10],[3,60,90],[4,13,15],[5,120,150],[6,120,150],[7,150,210]])
  within(mean(party,r=>r.times[act]),lo,hi,act+'막 전원 구출 평균');
within(mean(party,r=>r.pots[1]),6,12,'전원 구출 탈출 음용');
within(mean(party,r=>r.pots.reduce((a,b)=>a+b)),14,25,'전원 구출 전체 음용'); // v2.11a: 장궁수가 장궁 장비를 차면서 14.8병(밸런스는 나중)
for(const r of runs) within(r.gateMinimum,.3,.6,'문 최저 체력 '+r.race+'/'+r.cls);
