// game/에서 jsc tools/v235o-view-party.js -- .
const root='.';
load('./tools/headless-engine.js');
const G=GAME, D=DATA, events={}, held=[];
let checks=0, hold=false;
function ok(x,msg){if(!x)throw Error(msg);checks++;}
globalThis.location={search:''};globalThis.navigator={userAgent:'iPhone'};
globalThis.URL=class{constructor(){this.href='./js/';}};
globalThis.setTimeout=globalThis.clearTimeout=globalThis.requestAnimationFrame=()=>0;
globalThis.setInterval=()=>0;
globalThis.addEventListener=document.addEventListener=(k,f)=>events[k]=f;
// 별도 JSC 전역에 실제 sim_worker를 띄운다. 메시지만 복사하고 종료 응답 순서를 제어한다.
class TestWorker {
  constructor(){
    const scope=this.scope=createGlobalObject();
    scope.self=scope;
    scope.eval("globalThis.setInterval=()=>1;globalThis.addEventListener=globalThis.clearInterval=globalThis.close=()=>{};globalThis.importScripts=(...paths)=>paths.forEach(path=>load(path));");
    scope.postMessage=msg=>{
      const data=JSON.parse(JSON.stringify(msg)),send=()=>this.onmessage({data});
      if(hold && data.final)held.push(send);else send();
    };
    try{scope.load("./js/sim_worker.js");}catch(e){print("작업자",e,e.stack);throw e;}
  }
  postMessage(m){this.scope.onmessage({data:JSON.parse(JSON.stringify(m))});}
  terminate(){this.closed=true;}
}
globalThis.Worker=TestWorker;
Math.random=rng(23527);
localStorage.setItem('redpotion.fieldHorde','1');
const advs=['knight','archer','crossbow','wizard','knight','mage'].map((cls,i)=>({
  id:'a'+i,name:'대원'+i,gender:'male',cls,sum:{lv:1},partyOf:i>=1&&i<=3?'a0':null,pendingXp:i+1
}));
localStorage.setItem('rp_hq_v1',JSON.stringify({advs,board:[],gold:100,stashUid:1,fac:{ops:3},nextId:10,lastSeen:Date.now()}));
load('./js/guild_hq.js');
const H=GuildHQ,S=H.state(),W=H.workers(),A=i=>S.advs[i],P=i=>i?G.S.players.get(A(i).id):G.S.p;
const blob=i=>JSON.parse(A(i).blob),team=()=>[0,1,2,3].map(P);
function checkpoint(){
  events.pagehide();
  for(const [i,p] of team().entries()){
    const d=blob(i),a=A(i);
    ok(d.cls===p.cls && d.lv===p.lv && d.xp===p.xp && a.sum.lv===p.lv && a.sum.xp===p.xp,'개인 저장·요약 '+i);
    ok(!a.pendingXp && !W.has(a.id),'중복 소유 '+i);
  }
  ok(!Object.keys(G.partyXp()).length,'그림 동료 경험치 없음');
}
function stepUntil(fn,n,msg){
  for(let i=0;i<n;i++){G.update(1/30);if(fn())return;}
  throw Error(msg+' '+team().map(p=>[p?.autoHunt?.phase,p?.caveId,p?.hp,p?.kills,p?.x,p?.y].join('/')).join(' '));
}
const task=(aim,land='basin')=>({land,aim,route:'sweep',homeRed:5,...(aim==='gold'?{dungeon:'cave'}:{})});
async function room(aim,land,key){
  const list=team(),L=P(0),w=G.S.world;
  for(const p of list){
    p.lv=40;p.gold=20000;p.inv.red=200;p.xp=0;
    G.applyGearBench('normal',p.lv,p);G.dev.refreshStats(p);p.hp=p.maxhp;
  }
  Object.assign(L.regions[land],{open:true,arrived:true,campFound:true});
  await H.setTask('a0',task(aim,land));
  ok(L.autoHunt?.aim===aim,'목적 '+aim);
  stepUntil(()=>L.caveId && list.every(p=>p.caveId===L.caveId),5400,aim+' 동반 입장');
  const inst=w.instances.get(L.caveId), c=inst.horde.cave;
  ok(!w.horde && G.viewerHorde()===inst.horde && inst.dungeon===key && inst.memberIds.size===4,'전경 방 '+key);
  ok(aim!=='deep'||c.depthMax===10,'심층 10층');
  const xp=list.map(p=>p.xp),kills=list.map(p=>p.kills);
  stepUntil(()=>list.every((p,i)=>p.kills>kills[i]),3600,aim+' 공동 전투');
  ok(list.every(p=>p.caveId===inst.id),'같은 방에서 각자 처치');
  // 무리 던전 몹의 기본 경험치는 0. 같은 방에서 기존 처치 분배 경로로 한 건을 넣는다.
  const X=D.GUILD_PARTY_XP;
  G.withActor(list[2].id,()=>G.dev.gainXp(100));
  list.forEach((p,i)=>ok(p.xp===xp[i]+Math.round(i===2?100*X.keep:100*(1-X.keep)*(1+3*X.bonus)/3),'실제 배우 경험치 분배 '+i));
  const oneFloor=HordeCave.maxDepth(c)===1;
  stepUntil(()=>oneFloor?c.phase==='clear' && HordeCave.section(c).kind==='boss':c.phase==='rest',5400,aim+' 보스·쉼터');
  ok(list.every(p=>p.caveId===inst.id && c.shares[p.id]),'층 보상 네 명');
  const want=list.map((p,i)=>{
    const b=HordeCave.share(c,p);b.gold+=100+i;b.weapon+=1+i;
    return [p.gold+b.gold,(p.mats.weapon||0)+b.weapon,p.xp];
  });
  checkpoint();checkpoint();
  for(const [i,p] of list.entries()){
    const d=blob(i);
    ok(d.gold===want[i][0] && d.mats.weapon===want[i][1] && d.xp===want[i][2],'저장 사본 한 번 '+i+' '+JSON.stringify([d.gold,d.mats.weapon,d.xp,want[i],p.gold,p.mats.weapon]));
    ok(d.pos[0]===inst.entryPos.get(p.id).x,'입구 복원 '+i);
  }
  ok(!G.dispatch({type:'caveReturn',actorId:list[1].id}),'손님은 퇴장 지시 불가');
  if(oneFloor)stepUntil(()=>!L.caveId,1800,'보스 뒤 자동 퇴장');
  else ok(G.dispatch({type:'caveReturn'}),'나가기 '+key);
  ok(!w.instances.size && list.every(p=>!p.caveId),'전원 퇴장');
  checkpoint();
  for(const [i,p] of list.entries())ok(p.gold===want[i][0] && p.mats.weapon===want[i][1] && p.xp===want[i][2] && blob(i).gold===p.gold,'실제 지급 한 번 '+i);
  print(key,'전원 입장·전투·정산 통과');
}
async function reopen(saved){
  const scope=createGlobalObject();
  scope.eval("globalThis.root='.'; load('./tools/headless-engine.js');globalThis.location={search:''};globalThis.navigator={userAgent:'iPhone'};globalThis.setInterval=globalThis.clearTimeout=globalThis.setTimeout=globalThis.requestAnimationFrame=()=>0;");
  scope.localStorage.setItem('redpotion.fieldHorde','1');
  scope.localStorage.setItem('rp_hq_v1',JSON.stringify(saved));
  scope.load('./js/guild_hq.js');
  await scope.GuildHQ.view('a0');
  const g=scope.GAME,h=scope.GuildHQ;
  ok(g.S.players.size===4 && !g.S.world.instances.size && h.state().gold===saved.gold,'창 재시작 · 전원 입구 복원 및 금고');
  for(let i=0;i<4;i++){
    const p=i?g.S.players.get(A(i).id):g.S.p,d=JSON.parse(saved.advs[i].blob);
    ok(p.xp===d.xp && p.lv===d.lv && p.gold===d.gold && p.mats.weapon===d.mats.weapon,'창 재시작 개인 몫 '+i);
    ok(p.gearBag.length===d.gearBag.length && !p.caveId && h.state().advs[i].sum.xp===p.xp,'창 재시작 장비·요약 '+i);
  }
}
async function transfers(){
  await H.setTask('a0',null);
  const head=P(0),w=G.S.world,crew=team();
  for(const p of crew.slice(1))p.autoHunt.phase='hunt';
  ok(G.dispatch({type:'caveEnter',dungeon:'cave',seed:235}),'수동 입장');
  const inst=w.instances.get(head.caveId), c=inst.horde.cave;
  ok(inst.memberIds.size===4 && !head.autoHunt?.on,'수동 파티장 동행');
  const x0=head.xp;
  G.withActor(P(1).id,()=>G.dev.gainXp(100));
  ok(head.xp===x0+Math.round(100*(1-D.GUILD_PARTY_XP.keep)*(1+D.GUILD_PARTY_XP.bonus*3)/3),'수동 파티장 분배');
  const p=P(2),b=HordeCave.share(c,p),money=p.gold+37;
  b.gold=37;b.weapon=5;
  const prior=S.gold;
  p.vault.gold=41;p.vault.slots.push({k:'item',id:'matWeapon',n:7});
  const amt=()=>S.stash.find(x=>x.id==='matWeapon')?.n||0,base=amt();
  G.drops.push({x:head.x,y:head.y,n:88,kind:'gold',t:0});
  checkpoint();H.open();H.close();await H.view('a0');events.beforeunload();
  ok(G.S.world===w && P(2)===p && inst.memberIds.size===4,'본부·같은 보기 유지');
  ok(S.gold===prior+41 && amt()===base+7 && !blob(2).vault?.gold && !blob(2).vault?.slots?.length,'창고 입금 한 번');
  const saved=JSON.parse(localStorage.getItem('rp_hq_v1'));
  ok(JSON.parse(saved.advs[2].blob).gold===money && p.gold===money-37,'창 닫기 사본 정산');
  ok(blob(0).drops.some(d=>d.n===88) && [1,2,3].every(i=>!blob(i).drops.length),'미수거 들판 물건은 주인만 저장');
  await reopen(saved);
  const armor=KnightGear.generate(p,{rng:()=>.5},'radiant','armor',3,false);
  const entry={k:'gear',slot:'armor',cls:p.cls,lv:armor.lv,item:armor,uid:++S.stashUid};
  S.stash.push(entry);
  ok((await H.equip.equipTo('a2',[entry])).n===1 && p.gear.armor.grade==='radiant','손님 장착');
  ok(blob(2).gear.armor.grade==='radiant' && !S.stash.some(x=>x.uid===entry.uid),'장비 저장·창고 회수');
  const real=G.guestBlob;G.guestBlob=id=>id==='a2'?null:real(id);
  await H.joinParty('a2',null);await H.view('a4');
  ok(S.viewing==='a0' && P(2)===p && A(2).partyOf==='a0','저장 실패 때 손님·보기 유지');
  G.guestBlob=real;
  await H.joinParty('a2',null);
  ok(!P(2) && !inst.memberIds.has('a2') && !c.shares.a2 && !W.has('a2'),'던전 중 탈퇴');
  ok(blob(2).gold===money && blob(2).xp===p.xp && blob(2).gear.armor.grade==='radiant','탈퇴 정산');
  await H.joinParty('a2','a0');
  ok(P(2)!==p && P(2).gold===money && P(2).xp===p.xp && G.S.players.size===4,'재가입 중복 없음');
  const late=P(2);
  Object.assign(late,inst.entryPos.get(head.id));late.autoHunt.phase='hunt';
  stepUntil(()=>late.caveId===head.caveId,60,'수동 파티장 늦은 합류');
  ok(inst.memberIds.size===4,'같은 방 재합류');
  await H.setTask('a0',task('gold'));
  ok(!w.instances.size && team().every(p=>!p.caveId),'임무 변경 시 방 회수');
  for(const p of team().slice(1))p.autoHunt.phase='hunt';
  ok(G.dispatch({type:'caveEnter',dungeon:'cave',seed:235}),'보기 전환용 입장');
  const room=w.instances.get(head.caveId);
  const wanted=team().map((p,i)=>{
    const b=HordeCave.share(room.horde.cave,p);b.gold=51+i;
    return {gold:p.gold+b.gold,xp:p.xp};
  });
  await H.view('a4');
  const rec=W.get('a0');
  ok(G.S.players.size===1 && rec?.members.size===4,'이전 파티 전원 작업자로');
  wanted.forEach((v,i)=>ok(W.get(A(i).id)===rec && blob(i).gold===v.gold && blob(i).xp===v.xp,'작업자 인계 '+i));
  const engine=rec.w.scope.GAME;
  ok(engine.S.players.size===4 && engine.S.players.get('a2').gear.armor.grade==='radiant','실제 작업자 4인 복원·장비');
  engine.withActor('a2',()=>engine.grantXp(11));wanted[2].xp+=11;
  const session=rec.sessions.get('a2'),oldGold=S.gold;
  rec.w.onmessage({data:{type:'saved',id:'a2',session:session-1,blob:'old',status:{deposit:999}}});
  ok(A(2).blob!=='old' && S.gold===oldGold,'같은 채널 이전 가입의 응답 무시');
  hold=true;
  const switching=H.view('a0');
  for(let i=0;i<20;i++)await 0;
  ok(held.length===3 && S.viewing==='a4','전환 중 이전 주인 유지');
  rec.w.onmessage({data:{type:'saved',id:'a1',final:false,blob:A(1).blob}});
  for(let i=0;i<10;i++)await 0;
  ok(W.has('a1') && S.viewing==='a4','중간 저장과 종료 구분');
  held.pop()();held.pop()();
  for(let i=0;i<10;i++)await 0;
  ok(W.has('a1') && !W.has('a3') && !W.has('a2'),'역순 종료 응답');
  events.beforeunload();
  hold=false;held.pop()();await switching;
  ok(S.viewing==='a0' && rec.w.closed && !W.size,'작업자 종료 후 전경 복원');
  const before=A(1).blob,gold=S.gold;
  rec.w.onmessage({data:{type:'saved',id:'a1',blob:'old',status:{deposit:999,xp:0},pxp:{a1:777},final:true}});
  ok(A(1).blob===before && S.gold===gold && !A(1).pendingXp,'늦은 작업자 응답 무시');
  checkpoint();
  wanted.forEach((v,i)=>ok(P(i).gold===v.gold && P(i).xp===v.xp,'왕복 보상·경험치 '+i));
  ok(P(2).gear.armor.grade==='radiant','왕복 장비');
  await Promise.all([H.view('a4'),H.joinParty('a3',null),H.view('a0')]);
  ok(S.viewing==='a0' && G.S.players.size===3 && !P(3) && !W.has('a3') && blob(3).xp===wanted[3].xp,'연속 보기·이탈 직렬화');
  A(5).blob='bad';
  await H.joinParty('a5','a0');
  ok(!P(5) && A(5).blob==='bad' && A(5).pendingXp===6 && /복원 실패/.test(H.d3c.statusLine(A(5))),'손상된 저장본·미지급 보존');
}
async function raidSwitch(){
  await H.joinParty('a5',null);
  await H.joinParty('a3','a0');
  const l=P(0),s=l.autoHunt;
  s.phase='toCave';s.next=0;s.cave.entry={x:l.x,y:l.y};
  G.update(1/30);
  ok(s.phase==='hunt' && !l.caveId,'다음 틱 입장 예약');
  await H.setTask('a0',null);
  G.update(1/30);
  ok(!l.caveId && !G.S.world.instances.size,'쉬기 직전 입장 예약 취소');
  for(const p of team()){
    p.regions.waste.campFound=true;
    if(p.sim)p.autoHunt.phase='hunt';
  }
  for(let i=0;i<4;i++)S.advs.push({id:'r'+i,name:'원정'+i,cls:'knight',gender:'male',partyOf:i?'r0':null,sum:{lv:30,lands:['waste']}});
  ok(G.dispatch({type:'caveEnter',dungeon:'cave',seed:235}),'소집 전 던전 입장');
  const guest=P(1),gold=guest.gold+73;
  HordeCave.share(G.viewerHorde().cave,guest).gold=73;
  checkpoint();
  ok(await H.raid.startRaid('a0',['r0'],5),'보는 파티 레이드 소집');
  const rec=W.get('a0');
  ok(S.viewing==='a4' && G.S.players.size===1 && rec?.members.size===8 && rec.land==='waste','보기 자동 전환과 레이드 작업자 8인');
  ok(rec.w.scope.GAME.S.players.get('a1').gold===gold && blob(1).gold===gold,'레이드 전환 보상 한 번');
  await H.view('a0');
  ok(S.viewing==='a4' && W.get('a0')===rec,'레이드 인원 보기 차단');
}
let failure,done=false;
(async()=>{
  await H.view('a0');
  ok(!window.SIM_WORKER && G.S.players.size===4,'전경 4명');
  for(const [i,p] of team().entries()){
    ok(p.xp===i+1 && !A(i).pendingXp,'미지급 1회 '+i);
    ok(!G.fieldPartyOf(p).slots.some(s=>String(s.id).startsWith('g:')),'그림 동료 제거');
    if(i)ok(p.sim && p.autoHunt?.follow===P(0).id,'실제 손님 추종');
  }
  await room('gold','basin','cave');
  await room('wide','steppe','steppe_camp');
  await room('deep','basin','crypt');
  await transfers();
  await raidSwitch();
  print('v235o-view-party 통과 · 단언 '+checks+'개');
  done=true;
})().catch(e=>{failure=e;});
drainMicrotasks();
if(failure)throw failure;
if(!done)throw Error('검사 미완료');
