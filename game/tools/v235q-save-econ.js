// game/에서 jsc tools/v235q-save-econ.js -- .
// 감사 보고서의 경계 시점마다 실제 저장 키를 다시 읽는다. 검사 진입점은 메모리에만 추가한다.
const root='.', raw=load;
globalThis.load=f=>f.endsWith('/js/game.js')
  ? (0,eval)(readFile(f).replace('window.GAME = {','window.GAME = {addSiegeChest,dropScroll,'))
  : raw(f);
load('./tools/headless-engine.js');
globalThis.location={search:''};globalThis.navigator={userAgent:'iPhone'};
globalThis.URL=class{constructor(){this.href='./js/';}};
const timers=[];
globalThis.setTimeout=(f,ms)=>{if(ms===8000)timers.push(f);return 0;};
globalThis.setInterval=globalThis.clearTimeout=globalThis.requestAnimationFrame=()=>0;
globalThis.Worker=class{messages=[];postMessage(m){this.messages.push(m);}terminate(){}};
const G=GAME,K='red-potion-save-v1',B='rp_hq_v1',J=JSON.stringify,KG=KnightGear;
let checks=0,serial=0;
function ok(value,msg){if(!value)throw Error(msg);checks++;}
const read=()=>JSON.parse(localStorage.getItem(K)),disk=()=>JSON.parse(localStorage.getItem(B));
const dc=id=>disk().advs.find(a=>a.id===id),d=(id='D')=>JSON.parse(dc(id).blob);
const p=()=>G.S.world.localActor, restore=row=>{localStorage.setItem(K,J(row));return G.loadGame();};
const gear=(grade='rough',tier=1)=>KG.generate({id:'test',cls:'knight',gearSerial:++serial},{rng:()=>.5},grade,'armor',tier,false);
const entry=(item,uid)=>({k:'gear',cls:'knight',slot:'armor',item,lv:item.lv,uid});
const ore=n=>({k:'item',id:'ore',n});
const code=readFile('js/guild_hq.js').replace('window.GuildHQ = {',
  'window.GuildHQ = {syncViewed,save,ask,stopWorker,startWorker,recover,onWorker,partyXp,takeXp,collect,stashAdd,migrateFieldRaid,repairOwnership,');
let H,st,W,X,E;
const A=id=>st.advs.find(a=>a.id===id);
function boot(){
  const advs=['A','A1','B','D','E'].map(id=>({id,name:id,cls:'knight',gender:'male',sum:{lv:1,xp:0},
    partyOf:id==='A1'?'A':null,task:['A','B'].includes(id)?{land:id==='A'?'waste':'volcano',aim:'xp'}:null}));
  localStorage.setItem(B,J({advs,board:[],fac:{ops:3},gold:100,nextId:40,lastSeen:Date.now(),stash:[]}));
  (0,eval)(code);H=GuildHQ;st=H.state();W=H.workers();X=H.workshop;E=H.equip;
}
function worker(id){
  const z=createGlobalObject();
  z.eval(`globalThis.root='.';load('./tools/headless-engine.js');
    globalThis.self=globalThis;globalThis.sent=[];globalThis.postMessage=m=>sent.push(JSON.parse(JSON.stringify(m)));
    globalThis.importScripts=globalThis.close=globalThis.clearInterval=()=>{};
    globalThis.setInterval=(fn,ms)=>{if(ms===1000)globalThis.statusTick=fn;return 1;};
    (new Function(readFile('js/sim_worker.js')))();`);
  z.send=m=>z.onmessage({data:JSON.parse(J({id,...m}))});
  z.flush=()=>{for(const m of z.sent.splice(0))H.onWorker(id,JSON.parse(J(m)),W.get(id));};
  z.send({...W.get(id).w.messages[0],task:null,party:[],rack:st.rack||[]});
  z.flush();return z;
}
async function foreground(){
  boot();localStorage.setItem('redpotion.fieldHorde','1');
  H.partyXp({D:100});await H.view('D');
  ok(p().xp===100 && d().xp===100 && !dc('D').pendingXp,'P1-09 지급과 저장');
  p().gold=300;
  const world=G.S.world;
  for(let i=0;i<100;i++){
    await H.collect('D');await H.view('D');
    ok(G.S.world===world && p().gold+st.gold===400 && d().gold+disk().gold===400,'P1-01 회비 '+i);
  }
  const a=A('E');a.blob=J({cls:'retired',gold:123});
  await H.view('E');H.syncViewed();
  ok(st.viewing==='D' && d('E').cls==='retired' && d('E').gold===123,'P1-08 손상 원본');
  a.sum.lv=DATA.MAX_LV;
  a.blob=J({...d(),lv:DATA.MAX_LV-1,xp:DATA.XP_NEXT[DATA.MAX_LV-2]-1});
  H.partyXp({E:100});ok(a.pendingXp===1,'P1-11 실제 저장 기준 만렙 절삭');
  await H.view('E');ok(p().lv===DATA.MAX_LV && !p().xp,'P1-11 마지막 XP');
  await H.view('D');
  const gold=st.gold;
  for(let i=0;i<100;i++){
    ok(G.dispatch({type:'caveEnter',dungeon:'cave',seed:8}),'P1-02 동굴 입장 '+i);
    if(!i){
      const it=gear('radiant',4),e=entry(it,42);st.stash.push(e);
      const r=await E.equipTo('D',[e,e]);
      ok(r.n===1 && d().gear.armor.id===it.id && !disk().stash.some(x=>x.item.id===it.id),'P1-02 동굴 장착·중복 UID');
    }
    H.syncViewed();await H.view('E');await H.view('D');
    ok(!d().vault && disk().gold===gold && disk().stash.length===1,'P1-02 금고 재수입 '+i);
  }
  p().gold=777;const backup=G.exportBackup().code;await H.view('E');
  let rejected=false;try{G.replaceBackup(backup,false);}catch{rejected=true;}
  ok(rejected && p().gold!==777,'6.5 타인 RP1 차단');
}
async function storage(){
  boot();await H.view('D');
  Object.assign(p(),{x:244.6,y:243.5});p().res.ore=10;H.syncViewed();
  const move=(op,key,count)=>G.dispatch({type:'vaultOp',op,key,count});
  ok(move('putItem','ore',10) && d().res.ore===0 && disk().stash[0].n===10,'P1-04 입고 즉시 저장');
  ok(move('takeItem','ore',3) && d().res.ore===3 && disk().stash[0].n===7,'P1-04 인출 즉시 저장');
  st.gold=1000;H.facUp('lab');
  ok(p().vault.gold===200 && move('takeGold',null,1000) && p().gold===230 && disk().gold===0,'6.3 시설 구입 후 잔액');
  const write=localStorage.setItem.bind(localStorage);
  p().gearAsh=90;H.syncViewed();
  localStorage.setItem=(k,v)=>{if(k===K)throw Error('quota');write(k,v);};
  ok(X.collectRes().includes('실패') && !H.save() && d().gearAsh===90 && !disk().hqRes?.ash,'P1-06 이전 키 재사용 금지');
  localStorage.setItem=write;ok(H.syncViewed() && !d().gearAsh && disk().hqRes.ash===90,'P1-06 재시도 한 번');
  localStorage.setItem=(k,v)=>{if(k===B)throw Error('quota');write(k,v);};
  ok(X.craft('potions').includes('실패') && H.blocked() && st.hqRes.ash===90 && disk().hqRes.ash===90,'P1-07 저장 실패 표시와 원복');
  ok(X.craft('scrolls').includes('보류') && st.hqRes.ash===90,'P1-07 추가 거래 보류');
  localStorage.setItem=write;ok(H.save() && !H.blocked(),'P1-07 저장 복구');
  const first=KG.generate(p(),{rng:()=>.5},'radiant','armor',4,false);
  await H.view('E');
  const second=KG.generate(p(),{rng:()=>.5},'rough','armor',1,false);
  ok(first.id!==second.id,'P1-12 전경별 ID');
  p().gearBag.push(second);const e=entry(first,52);st.stash.push(e);
  const writes=[];
  localStorage.setItem=(key,v)=>{if(key===B)writes.push(JSON.parse(v));write(key,v);};
  await E.equipTo('E',[{...e,item:gear()},e]);localStorage.setItem=write;
  ok(writes.length===1 && d('E').gear.armor.id===first.id && !disk().stash.some(x=>x.item?.id===first.id),'6.2 실제 창고 원본으로 한 번만 장착');
  const action=(op,id)=>KG.action(p(),{op,id,optIndex:0},{rng:()=>.6});
  p().gearAsh=100;
  ok(action('temperRoll',second.id)==='ok' && p().pendingTemper.cost===KG.temperCost(second),'P1-12 올바른 담금질 대상');
  ok(G.rackHangBag(second.id)!==true && action('sell',second.id)!=='ok','P1-13 장비대·판매 차단');
  p().gearBag=[second,...Array.from({length:DATA.KNIGHT_GEAR.capacity-1},()=>({...gear(),locked:true}))];
  KG.receive(p(),gear('radiant',4));ok(p().gearBag.includes(second) && action('temperApply')==='ok','P1-13 만석 자동 분해');
  Object.assign(p(),{x:244.6,y:243.5});
  ok(action('temperRoll',first.id)==='ok' && !G.dispatch({type:'vaultOp',op:'storeGear',slot:'armor'}) && action('temperApply')==='ok','P1-13 착용 장비 금고 차단');
  p().vault.slots=[ore(15000),...Array.from({length:G.vaultSlots(p())-1},()=>({k:'item',id:'red',n:1}))];p().res.ore=10;
  ok(!move('putItem','ore',1) && p().res.ore===10 && p().vault.slots[0].n===15000,'P2-06 음수 이동 차단');
}
async function workers(){
  boot();
  const it={...gear('radiant',4),lv:5};
  st.rack=[{...entry(it),id:'r1'}];st.nextRack=1;
  const zs=['A','B'].map(id=>[id,worker(id)]);
  for(const [id,z] of zs){
    ok(z.GAME.rackTake('r1')!==true && z.GAME.S.p.gear.armor.id!==it.id,'P1-05 승인 이전 '+id);
    z.flush();
  }
  for(const [id,z] of zs){
    const reply=W.get(id).w.messages.find(m=>m.type==='rackGrant');
    ok(!!reply,'P1-05 응답 '+id);z.send(reply);z.flush();z.send({type:'save'});z.flush();
  }
  ok(['A','B'].filter(id=>d(id).gear.armor.id===it.id).length===1 && disk().rack.length===1 && disk().rack[0].item.id!==it.id,'P1-05 단독 인출·반납');
  const z=zs[0][1],q=z.GAME.S.p;
  q.gold=100;q.res.ore=10;z.send({type:'save'});z.flush();
  z.send({type:'collect',n:50});const msg=z.sent[0];z.flush();H.onWorker('A',msg,W.get('A'));
  ok(q.gold===50 && d('A').gold===50 && disk().gold===150,'P1-03 회비와 중복 응답');
  q.res.ore=0;q.vault.slots.push(ore(10));z.statusTick();z.flush();
  ok(!d('A').res.ore && disk().stash[0].n===10 && !A('A').rate.dep.N.ore,'P1-03/S-04 입고와 생산 분리');
  q.autoHunt={on:true};
  z.HordeCave.payShare(q,{weapon:3,armor:2,gold:0,gear:[]},false,0);
  delete q.autoHunt;
  z.statusTick();z.flush();
  ok(A('A').rate.dep.N.matWeapon===3 && A('A').rate.dep.N.matArmor===2,'S-04 실제 사냥 정산만 집계');
  const save=z.GAME.saveGame;z.GAME.saveGame=()=>false;
  q.vault.gold=33;q.vault.slots.push(ore(4));z.send({type:'collect',n:10});z.flush();
  ok(q.gold===50 && q.vault.gold===33 && q.vault.slots[0].n===4 && disk().gold===150,'P1-03 작업자 직렬화 실패 복원');
  z.GAME.saveGame=save;z.statusTick();z.flush();
  ok(disk().gold===183 && disk().stash[0].n===14,'P1-03 재전송');
  q.vault.slots.push(...Array.from({length:100},()=>entry(gear())));z.statusTick();z.flush();
  ok(disk().stash.length===72 && disk().overflow.length===29,'P2-06 동시 입고 초과분 보존');
  X.salvage(st.stash[1].uid,true);
  ok(st.stash.length===72 && st.overflow.length===28,'P2-06 빈자리 자동 입고');
  const other=zs[1][1],g=other.GAME,hung=gear();
  g.S.p.gearBag.push(hung);g.rackHangBag(hung.id);
  g.partyXp=()=>({D:11});
  other.send({type:'stop'});
  ok(other.sent[0].final && other.sent[0].pxp.D===11 && other.sent[0].rack[0].back.item.id===hung.id,'S-02 종료 직전 이벤트 포함');
  other.flush();
  ok(dc('D').pendingXp===11 && disk().rack.some(e=>e.item.id===hung.id),'S-02 마지막 정산 저장');
  const a=A('D');a.task={aim:'xp',land:'basin'};a.pendingXp=29;
  H.startWorker(a);const rec=W.get('D');
  ok(rec.w.messages.some(m=>m.grantXp===29),'P1-10 작업자 지급');
  H.recover(rec);ok(dc('D').pendingXp===29 && !dc('D').workerXp,'P1-10 첫 저장 전 복구');
  const r=W.get('A1');timers.length=0;
  const sibling=H.ask('A',{type:'save'}),siblingTicket=r.w.messages.at(-1).ticket;
  const sibling2=H.ask('A1',{type:'save'}),ticket2=r.w.messages.at(-1).ticket;
  H.onWorker('A1',{type:'saved',ticket:ticket2,blob:J({cls:'knight'})},r);
  ok((await sibling2).ticket===ticket2 && r.waits.length===1 && r.waits[0].id==='A','S-01 멤버·요청 역순 대응');
  H.onWorker('A',{type:'saved',ticket:siblingTicket,blob:dc('A').blob},r);
  await sibling;timers.length=0;
  const late=H.ask('A1',{type:'save'});timers.shift()();
  ok(await late===null && !r.waits.length,'S-01 시간 초과 대기 제거');
  const done=H.stopWorker('A1',true);await 0;await 0;await 0;
  const ticket=r.w.messages.at(-1).ticket;
  H.onWorker('A1',{type:'saved',ticket:ticket+1,final:true,blob:'bad'},r);
  ok(W.has('A1') && r.waits.length===1 && !timers.length,'P1-16 잘못된 종료 표 무시');
  H.onWorker('A1',{type:'saved',ticket,final:true,blob:J({cls:'knight',gold:99})},r);
  ok(await done && !W.has('A1') && d('A1').gold===99 && !r.waits.length,'P1-16 늦은 최종 저장');
  const u=entry(gear('radiant',4),999);st.stash[1]=u;
  const pending=E.equipTo('A',[u]),req=r.w.messages.at(-1);
  H.onWorker('A',{type:'equipped',reqId:req.reqId,applied:[u.uid],returned:[],blob:null},r);
  await pending;
  H.onWorker('A',{type:'saved',blob:dc('A').blob},r);
  ok(st.stash.includes(u) && X.salvage(u.uid,true).includes('장착 중'),'S-03 장착 전 저장본이면 잠금 유지');
  const row=d('A');row.gear.armor=u.item;
  H.onWorker('A',{type:'status',status:{deposit:7,halted:true},blob:J(row),pxp:{E:17}},Object.assign(r,{ready:true}));
  ok(d('A').gear.armor.id===u.item.id && !disk().stash.some(e=>e.item?.id===u.item.id),'S-03 저장본 도착 후 복구');
  ok(dc('E').pendingXp===17 && disk().gold===190,'S-05 정산 후 재시작');
}
async function migration(){
  boot();await H.view('D');
  const row=d();row.adventurers=Array.from({length:DATA.ADVENTURER.rosterCap},(_,i)=>({id:'hire'+i,cls:'knight'}));
  restore(row);G.setGuildParty([{id:'a1',cls:'knight',lv:1}]);G.saveGame();
  ok(read().adventurers.length===row.adventurers.length,'P1-14 임시 동료 저장 제외');
  G.setGuildParty([]);G.saveGame();
  ok(read().adventurers.every((a,i)=>a.id==='hire'+i) && read().adventurers.length===row.adventurers.length,'P1-14 고용 명단 복구');
  row.depotShared={gold:777,slots:[ore(88)]};row.walls[1].chests=[{gold:777}];
  G.S.world.depotShared.gold=11;G.wallOf(1).chests=[{gold:33}];
  let source=J(row);const original=localStorage.getItem(K);
  for(let i=0;i<5;i++){
    G.addGuestBlob(source,'q');source=G.removeGuest('q');const out=JSON.parse(source);
    ok(out.depotShared.gold===777 && out.depotShared.slots[0].n===88 && out.walls[1].chests[0].gold===777 && localStorage.getItem(K)===original,'P1-15 손님 세계 '+i);
  }
  row.vault={gold:100,slots:[ore(20),entry(gear(),7),entry(gear(),7)]};
  row.gear.armor={...gear('radiant',4),id:'local-108',lv:5};
  delete row.gearBag;delete row.gearSerial;
  ok(restore(row) && p().vault.lv===1 && p().vault.gold===100 && p().vault.slots[0].n===20,'P2-01 버전 누락 금고');
  ok(p().vault.nextUid>8 && p().vault.slots[1].uid!==p().vault.slots[2].uid,'P2-01 UID 복구');
  ok(p().gear.armor.grade==='radiant' && p().gear.armor.tier===4 && p().gear.armor.lv===5 && p().gearSerial>=108,'P2-02 현대 장비·일련번호');
  for(const extra of [{guild:{}},{prologue:{done:false}},{guild:{roster:null,parties:[{}],recruits:1}}])
    ok(restore({cls:'knight',...extra}),'P2-03 부분 저장 복구');
  Object.assign(row,{v:16,regionId:'unknown',region:2,regions:{2:{open:true,campFound:true,bossFirst:true}}});
  ok(restore(row) && G.S.region===2 && p().regions.plateau.campFound && p().regions.plateau.bossFirst,'P2-04 구 키');
  boot();const a=A('D');a.sum={lv:30,lands:['jungle']};a.blob=J({cls:'knight',lv:30});
  st.raidClears={jungle_altar:1};st.fieldRaidMoved=false;H.migrateFieldRaid();await H.view('D');H.syncViewed();
  ok(d().regions.lost.campFound && a.sum.lands.includes('lost') && st.fieldRaidMoved,'P2-04 사방 제단');
  const copy=gear();copy.id=d().gear.armor.id;
  const other=gear('radiant',4);other.id=copy.id;
  A('E').blob=J({cls:'knight',gearBag:[copy],pendingTemper:{itemId:copy.id,optIndex:0,oldOpt:copy.options[0]}});
  st.stash=[entry(copy,2),entry(other,2)];st.hqTemper={uid:2,optIndex:0,oldOpt:other.options[0]};
  st.rack=[{...entry({...other}),id:'r9'}];delete st.stashUid;
  H.repairOwnership();H.repairOwnership();
  const b=JSON.parse(A('E').blob);
  ok(new Set([d().gear.armor.id,b.gearBag[0].id,...st.stash.map(e=>e.item.id),st.rack[0].item.id]).size===5 && b.pendingTemper.itemId===b.gearBag[0].id,'P1-12 중복 ID·개인 대기 참조');
  ok(st.hqTemper.uid===st.stash[1].uid && st.hqTemper.uid!==st.stash[0].uid,'P2-05 창고 대기 참조');
  delete st.stashUid;H.stashAdd([entry(gear())]);
  ok(new Set(st.stash.map(e=>e.uid)).size===3,'P2-05 발급기 누락');
}
async function hq(){
  boot();
  for(const key of ['locked','star']){
    st.stash=[entry({...gear(),[key]:true},2)];X.salvage(2,true);
    ok(st.stash.length===1,'P2-07 단일 보호 '+key);
  }
  st.stash=[entry(gear(),3)];E.salvageBulk();st.stash.push(entry(gear(),4));E.salvageBulk();
  ok(st.stash.length===2,'P2-07 일괄 대상 변경 재확인');
  E.salvageBulk();ok(!st.stash.length,'P2-07 재확인 후 처리');
  st.hqRes={ash:9998,blackIron:999};X.deliverRaid('waste_smelter');
  ok(st.hqRes.ash===9999 && st.raidPending.ash===9 && st.raidPending.blackIron===4,'P2-08 초과분');
  X.craft('potions');ok(st.hqRes.ash===9999 && st.raidPending.ash===3,'P2-08 사용 후 자동 수령');
  st.raid={id:'R',key:'waste_smelter',lead:'A',parties:['A','B'],size:8,prev:{A:null,B:null}};
  for(const id of ['A','B'])A(id).task={aim:'raid',raid:{id:'R'},dungeon:'waste_smelter'};
  for(const rec of new Set(W.values()))rec.w.postMessage=m=>{
    if(m.type==='stop')H.onWorker(m.id,{type:'saved',final:true,ticket:m.ticket,blob:J({cls:'knight'})},rec);
  };
  const done=H.raid.finishRaid('clear');
  ok(!disk().raid && !dc('A').task && !dc('B').task && disk().raidClears.waste_smelter===2,'P2-09 최초 저장에 전원 복귀');
  await done;
  A('D').task={aim:'raid',raid:{id:'old'}};H.repairOwnership();ok(!A('D').task,'P2-09 고아 임무');
  H.partyXp({E:.49});ok(H.takeXp(A('E'))===0 && A('E').pendingXp===.49,'P3-01 소수 보존');
  H.partyXp({E:.62});await H.view('E');await H.view('D');await H.view('E');
  ok(d('E').xp===1 && Math.abs(dc('E').pendingXp-.11)<1e-9,'P3-01 보기 왕복');
  A('A').pendingXp=0;
  for(let i=0;i<10;i++)H.partyXp({A:.1});
  ok(H.takeXp(A('A'))===1 && !A('A').pendingXp,'P3-01 소수 누적 정수 경계');
  const recipes=DATA.HQ_WORKSHOP.recipes.map(r=>r.id);
  ok(new Set(recipes).size===recipes.length,'P3-02 제작 키 중복 없음');
  for(const id of ['potions','scrolls','tier2','tier3','tier4','tier5','raid_smelter','raid_caldera','raid_altar','raid_four_altar'])
    ok(recipes.includes(id),'P3-02 필수 제작법 '+id);
  for(let i=0;i<10000;i++){
    G.addSiegeChest(50,50,true,0,'west');
    G.drops.push({kind:'gold',n:1,x:260.2,y:259.2,t:36000});
  }
  const total=(list,k)=>list.reduce((n,x)=>n+(x[k]||0),0);
  const chests=G.wallOf(1).chests,gold=total(chests,'gold'),scrolls=total(chests,'scrolls');
  G.saveGame();G.loadGame();
  const saved=G.wallOf(1).chests;
  ok(saved.length<=DATA.SAVE_PILES.recentChests+1 && total(saved,'gold')===gold && total(saved,'scrolls')===scrolls,'P2-10 상자 보상 보존');
  ok(G.drops.length===1 && total(G.drops,'n')===10000,'P2-10 오래된 드롭');
  boot();
  const sample=J(read());
  st.advs=Array.from({length:18},(_,i)=>({id:'bench'+i,cls:'knight',sum:{lv:1},blob:sample}));
  const start=Date.now();
  ok(H.save() && disk().advs.length===18,'18명 직렬화');
  print('18명 본부 '+localStorage.getItem(B).length+'자 · 저장 및 재파싱 '+(Date.now()-start)+'ms');
  boot();st.hqRes={ash:100};H.save();(0,eval)(code);const stale=GuildHQ;
  X.craft('potions');stale.workshop.craft('scrolls');
  ok(stale.blocked() && disk().stash[0].id==='red' && disk().hqRes.ash===94,'6.4 오래된 탭 거부');
  localStorage.setItem(B,'{bad');(0,eval)(code);
  ok(!GuildHQ.state() && localStorage.getItem(B)==='{bad','S-06 손상 원본 보존');
}
let done=false,error;
(async()=>{
  await workers();await storage();await migration();await hq();await foreground();
  print('v235q-save-econ 통과 · 단언 '+checks+'개');done=true;
})().catch(e=>error=e);
drainMicrotasks();
if(error)throw error;
if(!done)throw Error('응답 미완료');
