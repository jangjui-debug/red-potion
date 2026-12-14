// v2.29g 본부: 같은 땅 들판이 꽉 차면 두 번째 채널 → 작업자도 없으면 그 땅 던전으로 → 그래도 안 되면 이유 있는 대기.
// game/에서 jsc tools/v229g-hq-overflow.js -- .
const root='.';
load('./tools/headless-engine.js');
function check(ok,msg){if(!ok)throw Error(msg);}
globalThis.location={search:''};globalThis.navigator={userAgent:'iPhone'};
globalThis.URL=class{constructor(){this.href='./js/';}};
globalThis.setTimeout=globalThis.clearTimeout=globalThis.setInterval=()=>0;
const create=document.createElement;
document.createElement=tag=>{const e=create(tag);e.addEventListener=(n,f)=>{e[n]=f;};return e;};
class FakeWorker{messages=[];postMessage(m){this.messages.push(m);if(m.type==='stop')this.onmessage({data:{id:m.id,type:'saved',final:true}});}terminate(){}}
globalThis.Worker=FakeWorker;globalThis.requestAnimationFrame=()=>0;
const mk=(id,lv,leader)=>({id,name:id,cls:'knight',gender:'male',sum:{lv,lands:[]},partyOf:leader,task:null});
const advs=[
  mk('리안',20),mk('하나',20,'리안'),mk('에린',20,'리안'),mk('라',20,'리안'),mk('마',20,'리안'),   // 5명
  mk('아론',20),mk('오린',20,'아론'),mk('가람',20,'아론'),                                           // 3명 → 들판 8명 꽉
  mk('세번',20),mk('세1',20,'세번'),mk('세2',20,'세번'),mk('세3',20,'세번'),mk('세4',20,'세번'),mk('세5',20,'세번'),                                           // 같은 땅 2채널
  mk('초원',20),                                                                                      // 3번째 작업자
  mk('넘침',20),mk('넘1',20,'넘침'),                                                                  // 작업자 없음 → 분지 던전
  mk('아기',1),mk('아기1',1,'아기'),                                                                 // 레벨 낮아 던전 못 감 → 대기
];
localStorage.setItem('rp_hq_v1',JSON.stringify({advs,board:[],fac:{ops:3},gold:100,nextId:40,lastSeen:Date.now()}));
load('./js/guild_hq.js');
const H=GuildHQ,st=H.state(),A=id=>st.advs.find(a=>a.id===id),W=H.workers();
const xp=land=>({aim:'xp',land,route:'sweep'});
(async()=>{
  check(H.d3c.maxWorkers()===3,'폰 작업자 3');
  await H.setTask('리안',xp('basin'));
  await H.setTask('아론',xp('basin'));
  check(W.get('리안')===W.get('아론') && W.get('리안').fieldMembers.size===8,'한 채널 8명');
  await H.setTask('세번',xp('basin'));
  check(W.has('세번') && W.get('세번')!==W.get('리안') && W.get('세번').land==='basin' && W.has('세1'),'꽉 차면 분지 두 번째 채널');
  await H.setTask('초원',xp('steppe'));
  check(new Set(W.values()).size===3,'작업자 3개');
  await H.setTask('넘침',xp('basin'));
  const n=A('넘침');
  print('넘침',JSON.stringify(n.task),n.sum.note);
  check(W.has('넘침') && W.has('넘1') && D_cave(n.task.aim) && n.task.land==='basin' && /꽉 차서/.test(n.sum.note),'작업자 없으면 같은 땅 던전으로');
  check(W.get('넘침').land==='basin' && new Set(W.values()).size===3,'새 작업자 안 띄움');
  await H.setTask('아기',xp('basin'));
  const k=A('아기');
  print('아기',JSON.stringify(k.task),k.sum.note);
  check(!W.has('아기') && k.task.aim==='xp' && /들판 꽉 참/.test(k.sum.note),'못 가면 이유 있는 대기');
  print('v229g 들판 넘침 통과');
})().catch(e=>{print('FAIL',e.message);throw e;});
function D_cave(aim){return !!DATA.AUTO_HUNT.aims[aim]?.cave;}
