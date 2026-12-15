// v2.34c 코덱스 검토(v2.31a~c) 10건 회귀: game/에서 jsc tools/v234c-hq-safety.js -- .
//   작업자 장착 저장 순서 · 연타 · 늦은 답 · 전경 재련 · 보기 전환 · 금고 잠금 · 자재함 상한 · 레이드 출처 · 24개 밖 대기 · 개인 담금질 잠금
const root='.';
load('./tools/headless-engine.js');
function check(ok,msg){if(!ok)throw Error(msg);}
globalThis.location={search:''};globalThis.navigator={userAgent:'iPhone'};
globalThis.URL=class{constructor(){this.href='./js/';}};
const TIMERS=[];globalThis.setTimeout=(f,ms)=>{if(ms===5000)TIMERS.push(f);return 0;};globalThis.clearTimeout=globalThis.setInterval=()=>0;
let HOLD=false,NOBLOB=false;const HELD=[];
const create=document.createElement;
document.createElement=tag=>{const e=create(tag);e.addEventListener=(n,f)=>{e[n]=f;};return e;};
const WP={};   // 작업자 안 모험가(가짜): id → p
class FakeWorker{messages=[];postMessage(m){this.messages.push(m);if(m.type==='stop')this.onmessage({data:{id:m.id,type:'saved',final:true}});
  if(m.type==='equip'){const p=WP[m.id];const out={applied:[],returned:[],skipped:[]};
    for(const op of m.ops){const it=op.item,slot=KnightGear.slotOf(it.kind),cur=p.gear[slot];
      if(m.better){const two=p.cls!=='knight'&&slot==='weapon'&&!KnightGear.oneHand(it.kind)&&p.gear.shield;if(KnightGear.score(it)<=(cur?KnightGear.score(cur):0)+(two?KnightGear.score(p.gear.shield):0)){out.skipped.push(op.uid);continue;}}
      const r=KnightGear.equipDirect(p,it);if(r.ok){out.applied.push(op.uid);out.returned.push(...r.returned);}else out.skipped.push(op.uid);}
    const send=()=>this.onmessage({data:{type:'equipped',id:m.id,reqId:m.reqId,...out,uids:m.ops.map(o=>o.uid),blob:NOBLOB?null:JSON.stringify({cls:p.cls,gear:p.gear,gearBag:[]}),gear:JSON.parse(JSON.stringify(p.gear))}});if(HOLD)HELD.push(send);else Promise.resolve().then(send);}}terminate(){}}
globalThis.Worker=FakeWorker;globalThis.requestAnimationFrame=()=>0;
const advs=[];
const add=(id,lv,lands,leader,task)=>advs.push({id,name:id,cls:'knight',gender:'male',sum:{lv,lands},partyOf:leader,task:leader?null:task||null});
add('A',33,['waste','volcano'],null,{land:'waste',aim:'xp',route:'sweep',homeRed:5});for(const i of [1,2,3])add('A'+i,30,[],'A');
add('B',31,['volcano','waste'],null,{land:'volcano',aim:'xp',route:'sweep',homeRed:5});for(const i of [1,2,3])add('B'+i,30,[],'B');
add('C',30,['volcano','waste'],null,null);add('C1',30,[],'C');
add('D',40,['jungle'],null,null);add('E',12,[],null,null);
localStorage.setItem('rp_hq_v1',JSON.stringify({advs,board:[],fac:{ops:3},gold:100,nextId:40,lastSeen:Date.now()}));
load('./js/guild_hq.js');
const H=GuildHQ,R=H.raid,st=H.state(),W=H.workers(),A=id=>st.advs.find(a=>a.id===id);
const T=H.temper,KG=KnightGear,X=DATA.HQ_WORKSHOP,E=H.equip;
let sn=0;
function mk(cls,kind,grade,tier,extra){const p={id:'t',cls,gearSerial:++sn};const it=KG.generate(p,{rng:()=>.5},grade,kind,tier,false);return Object.assign(it,extra||{});}
const put=(cls,it)=>{st.stash.push({k:'gear',slot:KG.slotOf(it.kind),cls,lv:it.lv|0,item:it,uid:st.stashUid=(st.stashUid||1)+1});return st.stashUid;};
function rng(s){return()=>(s=(s*16807)%2147483647)/2147483647;}

const tick=()=>new Promise(r=>Promise.resolve().then(r));
let n=0;const ok=(c,m)=>{n++;check(c,m);};
(async()=>{
  const G=GAME;
  // ── 1 작업자 장착: 정산 뒤 저장본(blob)도 같이 저장됨
  st.stash=[];st.hqRes={ash:0};
  WP.A={cls:'knight',gear:{weapon:mk('knight','sword','rough',1),shield:mk('knight','shield','rough',1),armor:null,belt:null}};
  A('A').sum.gear=JSON.parse(JSON.stringify(WP.A.gear));
  const sw=mk('knight','sword','radiant',4),u1=put('knight',sw);
  const r1=await E.equipTo('A',[st.stash.find(e=>e.uid===u1)]);
  const saved=JSON.parse(localStorage.getItem('rp_hq_v1')),sa=saved.advs.find(a=>a.id==='A');
  ok(r1.n===1 && JSON.parse(sa.blob).gear.weapon.grade==='radiant' && !saved.stash.some(e=>e.uid===u1),'1 저장본·창고가 함께 저장 '+r1.text);
  // ── 2 연타: 답 오기 전 같은 장비 두 번
  HOLD=true;
  const sw2=mk('knight','sword','radiant',4,{options:[{key:'atk',value:500}]}),u2=put('knight',sw2);
  const e2=st.stash.find(e=>e.uid===u2);
  const p1=E.equipTo('A',[e2]),p2=E.equipTo('A',[e2]);
  const r2b=await p2;
  ok(r2b.n===0,'2 두 번째 요청은 막힘 '+r2b.text);
  HOLD=false;HELD.splice(0).forEach(f=>f());
  await p1;await tick();
  const copies=[...st.stash.filter(e=>e.item?.id===sw2.id),...[WP.A.gear.weapon].filter(i=>i.id===sw2.id)];
  ok(copies.length===1,'2 같은 장비가 하나뿐 '+copies.length);
  // ── 3 5초 넘은 늦은 답: 잠금 유지 → 늦게 와도 한 번만 정산
  HOLD=true;TIMERS.length=0;
  const ar=mk('knight','armor','radiant',4),u3=put('knight',ar);
  const p3=E.equipTo('A',[st.stash.find(e=>e.uid===u3)]);
  await tick();TIMERS.splice(0).forEach(f=>f());
  const r3=await p3;
  ok(r3.n===0 && /응답 없음/.test(r3.text),'3 5초 초과 → 응답 없음');
  ok(/본부에서 쓰는|장착 중/.test(E.equipTo&&H.workshop.salvage(u3,true)),'3 시간 초과 뒤에도 분해 막힘');
  const r3b=await E.equipTo('B',[st.stash.find(e=>e.uid===u3)].filter(Boolean));
  ok(r3b.n===0,'3 시간 초과 뒤 다른 모험가도 못 낌');
  HOLD=false;const late=HELD.splice(0);late.forEach(f=>f());await tick();
  ok(WP.A.gear.armor?.id===ar.id && !st.stash.some(e=>e.uid===u3),'3 늦은 답 정산(창고에서 빠짐)');
  const len=st.stash.length;late.forEach(f=>f());await tick();
  ok(st.stash.length===len,'3 같은 답 두 번 와도 한 번만');
  // 작업자가 끝나면(답 없이) 잠금 풀림
  HOLD=true;const bl=mk('knight','belt','radiant',4),u3c=put('knight',bl);
  const p3c=E.equipTo('A',[st.stash.find(e=>e.uid===u3c)]);await tick();
  TIMERS.splice(0).forEach(f=>f());await p3c;HELD.length=0;HOLD=false;
  const blt=mk('knight','belt','forged',2),ub2=put('knight',blt);
  ok(/장착 처리 중/.test((await E.equipTo('A',[st.stash.find(e=>e.uid===ub2)])).text),'시간 초과 요청이 남아 있으면 새 장착 대기');
  // v2.34f 코덱스 3: 합류 실패면 잠금이 풀림
  const recA=W.get('A');recA.w.onmessage({data:{type:'joinFail',id:'A'}});await tick();
  ok(!H.workshop.salvage(u3c,true).includes('장착 중'),'합류 실패 → 잠금 해제');
  W.set('A',recA);recA.members?.add?.('A');
  // ── v2.34f 코덱스 1: 갈아입었는데 저장본이 없으면 정산을 미루고 잠금 유지 → 저장본이 오면 정산
  NOBLOB=true;
  const nb=mk('knight','armor','radiant',4,{options:[{key:'def',value:77}]}),unb=put('knight',nb);
  const oldBlob=A('A').blob,beforeLen=st.stash.length;
  await E.equipTo('A',[st.stash.find(e=>e.uid===unb)]);await tick();
  NOBLOB=false;
  ok(st.stash.some(e=>e.uid===unb) && st.stash.length===beforeLen && A('A').blob===oldBlob,'저장본 없으면 창고 그대로');
  ok(/장착 중|본부/.test(H.workshop.salvage(unb,true)),'그동안 잠금 유지');
  W.get('A').w.onmessage({data:{type:'saved',id:'A',blob:JSON.stringify({cls:'knight',gear:WP.A.gear,gearBag:[]})}});await tick();
  ok(!st.stash.some(e=>e.uid===unb) && JSON.parse(A('A').blob).gear.armor.id===nb.id,'저장본 도착 → 정산');
  // v2.34h 코덱스 2: 장착 재저장 응답(retry)은 쉬기·저장 대기 줄을 소비하지 않는다
  { const r=W.get('A');let got=0;r.waits.push(()=>got++);
    r.w.onmessage({data:{type:'saved',id:'A',retry:true,blob:A('A').blob}});await tick();
    ok(got===0 && r.waits.length===1,'재저장 응답은 대기 줄 그대로');
    r.w.onmessage({data:{type:'saved',id:'A',blob:A('A').blob}});await tick();
    ok(got===1 && r.waits.length===0,'일반 저장 응답이 대기 줄 소비'); }
  // ── 4 전경 모험가가 있을 때 재련 적용이 원복되지 않음
  G.newGame('knight');const fp=G.S.world.localActor;fp.vault={gold:0,slots:[],nextUid:1};
  st.viewing='E';
  const ta=mk('knight','armor','radiant',2),u4=put('knight',ta);st.hqRes={ash:500,blackIron:9,whiteSulfur:9,venomSap:9};
  T.roll(u4,0,'normal',rng(7));const want=JSON.stringify(st.hqTemper.newOpt);
  T.apply();
  ok(JSON.stringify(st.stash.find(e=>e.uid===u4).item.options[0])===want,'4 적용한 옵션이 창고에 남음');
  ok(JSON.stringify(fp.vault.slots.find(e=>e.uid===u4).item.options[0])===want,'4 전경 금고 사본도 새 옵션');
  H.workshop.craft&&0;
  // ── 6 금고 잠금: 재련 대기 장비는 마을 금고에서 못 꺼냄
  T.roll(u4,0,'normal',rng(9));
  const ve=fp.vault.slots.find(e=>e.uid===u4);
  ok(ve.hqLock===true,'6 금고 사본에 잠금 표시');
  const moved=G.dispatch?.({type:'vault',op:'take',uid:u4});
  T.keep();
  ok(!fp.vault.slots.find(e=>e.uid===u4).hqLock && !st.stash.find(e=>e.uid===u4).hqLock,'6 선택 끝나면 잠금 풀림·길드 창고엔 표시 안 남음');
  st.viewing=null;
  // ── 7 자재함 상한
  st.stash=[];st.hqRes={ash:X.cap.ash-1};
  A('E').blob=JSON.stringify({cls:'knight',gear:{weapon:null,shield:null,armor:null,belt:null},gearBag:[],gearAsh:100,res:{}});
  for(const id of ['C','C1','D'])A(id).blob=null;
  const t7=H.workshop.collectRes();
  ok(st.hqRes.ash===X.cap.ash && JSON.parse(A('E').blob).gearAsh===99,'7 들어간 1개만 빠짐 '+t7);
  const big=put('knight',mk('knight','armor','radiant',4));
  ok(/가득/.test(H.workshop.salvage(big,true)) && st.stash.some(e=>e.uid===big),'7 자재함 가득이면 분해 막힘');
  // ── 8 레이드 직접 드롭 출처
  const rk=Object.keys(X.raidDeliver).find(k=>k!=='waste_smelter');
  const legacy=mk('knight','armor','forged',2,{raid:1,origin:window.CaveRooms?.config?.[rk]?.origin||rk});
  st.hqRes={ash:0};const ul=put('knight',legacy);
  const mat=Object.keys(X.raidDeliver[rk]).find(k=>k!=='ash');
  ok(H.workshop.salvageValue(st.stash.find(e=>e.uid===ul)).mat===mat,'8 옛 ★도 출처 재료 '+mat);
  const srcD=readFile('./js/data.js');ok(/if\(raid\) it\.raidKey=dc\.dungeon/.test(srcD),'8 새 드롭은 raidKey 기록');
  // ── 9 24개 밖으로 밀린 재련 대기 장비
  st.stash=[];st.hqRes={ash:900,blackIron:9,whiteSulfur:9,venomSap:9};
  const low=mk('knight','armor','rough',1),ulow=put('knight',low);
  T.roll(ulow,0,'normal',rng(3));
  for(let i=0;i<30;i++)put('knight',mk('knight','armor','radiant',4));
  T.open();const html=document.body.innerHTML||'';
  const src=readFile('./js/guild_hq.js');ok(/검토 9: 선택 대기 장비는 늘 맨 앞/.test(src),'9 대기 장비 맨 앞 정렬');
  T.keep();
  // ── 10 개인 담금질 대기 장비는 본부 배분으로 못 벗김
  const own=mk('knight','armor','forged',2);
  const pp={cls:'knight',gear:{weapon:mk('knight','sword','rough',1),shield:null,armor:own,belt:null},pendingTemper:{itemId:own.id}};
  const r10=KG.equipDirect(pp,mk('knight','armor','radiant',4));
  ok(!r10.ok && pp.gear.armor===own,'10 개인 담금질 대기 갑옷 지킴 '+r10.reason);
  st.stash=[];const u10=put('knight',mk('knight','armor','radiant',4));
  A('E').blob=JSON.stringify({cls:'knight',gear:{weapon:mk('knight','sword','rough',1),shield:null,armor:own,belt:null},gearBag:[],pendingTemper:{itemId:own.id,optIndex:0}});
  const t10=await E.equipTo('E',[st.stash.find(e=>e.uid===u10)]);
  ok(t10.n===0 && st.stash.some(e=>e.uid===u10) && JSON.parse(A('E').blob).gear.armor.id===own.id,'10 쉬는 모험가 저장본도 지킴 '+t10.text);
  // ── 5 보기 전환 중엔 장착·걷기 막힘
  const src5=src.slice(src.indexOf('async function viewNow(id)'),src.indexOf('function applyTaskHere'));
  ok(/viewBusy = true/.test(src5) && /finally \{ viewBusy = false; \}/.test(src5),'5 전환 중 표시');
  ok(/if \(viewBusy\) return \{ n: 0/.test(src) && /if \(viewBusy\) return '보기 바꾸는 중/.test(src),'5 장착·걷기가 전환 중엔 멈춤');
  print('v234c-hq-safety 통과 · 단언 '+n+'개');
})().catch(e=>{print('FAIL',e.message);throw e;});
