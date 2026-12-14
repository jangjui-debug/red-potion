// v2.30a D4a 본부 레이드 소집: game/에서 jsc tools/v230a-raid-hq.js -- .
//   파티 고르기 · 인원/야영지/쿨다운 검사 · 레이드 땅 작업자 하나에 전원 · 보기 막기 · 방침 제외 · 끝나면 원래 일로 + 쿨다운.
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
const advs=[];
const add=(id,lv,lands,leader,task)=>advs.push({id,name:id,cls:'knight',gender:'male',sum:{lv,lands},partyOf:leader,task:leader?null:task||null});
add('A',30,['waste'],null,{land:'basin',aim:'xp',route:'sweep',homeRed:5});for(const i of [1,2,3])add('A'+i,28,[],'A');
add('B',29,['waste'],null,{land:'steppe',aim:'xp',route:'sweep',homeRed:5});for(const i of [1,2,3])add('B'+i,27,[],'B');
add('C',25,['waste'],null,null);add('C1',25,[],'C');
add('D',20,[],null,{land:'basin',aim:'gold',route:'sweep',homeRed:5});
localStorage.setItem('rp_hq_v1',JSON.stringify({advs,board:[],fac:{ops:3},gold:100,nextId:40,lastSeen:Date.now()}));
load('./js/guild_hq.js');
const H=GuildHQ,R=H.raid,st=H.state(),W=H.workers(),A=id=>st.advs.find(a=>a.id===id);
(async()=>{
  check(JSON.stringify(R.raidPick('A'))==='["A","B"]','처음 고른 파티 '+JSON.stringify(R.raidPick('A')));
  check(/편성 4명/.test(R.raidCheck('A',['A'])),'인원 모자람');
  check(/편성 14명/.test(R.raidCheck('A',['A','B','C','D']))||/야영지/.test(R.raidCheck('A',['A','B','C','D'])),'인원 넘침/야영지');
  check(/야영지/.test(R.raidCheck('A',['A','D'])),'야영지 없는 파티 '+R.raidCheck('A',['A','D']));
  check(R.raidCheck('A',['A','B','C'])==='','10명 가능');
  check(await R.startRaid('A',['B','C'],5),'소집');
  const r=st.raid;
  check(r && r.size===10 && r.lead==='A' && r.parties.join()==='A,B,C','레이드 장부 '+JSON.stringify(r));
  check(['A','B','C'].every(id=>A(id).task.aim==='raid' && A(id).task.land==='waste' && A(id).task.dungeon==='waste_smelter'),'파티장 일감');
  check(A('A').task.raid.lead===null && A('B').task.raid.lead==='A' && A('C').task.raid.lead==='A','대장/지원 연결');
  const rec=W.get('A');
  check(rec && rec.land==='waste' && ['A','A1','A2','A3','B','B1','B2','B3','C','C1'].every(id=>W.get(id)===rec) && rec.fieldMembers.size===0,'레이드 땅 작업자 하나에 10명 '+(rec&&[...rec.members].join()));
  check(new Set(W.values()).size<=3,'작업자 3개 안');
  const joinB=rec.w.messages.find(m=>m.type==='join' && m.id==='B');
  check(joinB?.task?.raid?.lead==='A' && joinB.task.raid.id===r.id,'작업자에 레이드 정보 전달');
  check(/레이드/.test(R.raidLine(A('A'))) && /합류/.test(R.raidLine(A('B'))),'상태 줄 '+R.raidLine(A('A'))+' / '+R.raidLine(A('B')));
  await H.view('B');check(!st.viewing,'레이드 중엔 보기 막음');
  check(/이미 레이드/.test(R.raidCheck('D',['D'])),'동시에 하나만');
  H.d3c.applyPolicy('gear');
  check(A('A').task.aim==='raid' && A('B').task.aim==='raid' && A('D').task.aim!=='raid','방침은 레이드 파티를 안 건드림');
  // 작업자가 '끝'을 알리면 원래 일로 + 쿨다운
  rec.w.onmessage({data:{id:'A',type:'status',status:{raid:{id:r.id,done:'clear'}}}});
  for(let i=0;i<300;i++)await 0;
  check(!st.raid,'레이드 끝');
  check(A('A').task?.land==='basin' && A('A').task.aim==='xp' && A('B').task?.land==='steppe' && A('C').task===null,'원래 일로 '+JSON.stringify([A('A').task,A('B').task,A('C').task]));
  const cd=st.raidCd.waste_smelter-Date.now();
  check(cd>590e3 && cd<=600e3,'성공 쿨다운 10분 '+cd);
  check(/재도전/.test(R.raidCheck('A',['A','B','C'])),'쿨다운 중 재소집 막음');
  check(st.raidLog?.[0]?.outcome==='clear','전적 기록');
  // 대장을 쉬게 하면 해산(쿨다운 없음)
  st.raidCd={};check(await R.startRaid('A',['B','C'],5),'다시 소집');
  await H.setTask('A',null);R.raidTick();for(let i=0;i<300;i++)await 0;
  check(!st.raid && !(st.raidCd.waste_smelter>Date.now()) && A('B').task?.aim!=='raid','대장 쉬면 해산');
  print('v230a-raid-hq 통과');
})().catch(e=>{print('FAIL',e.message);throw e;});
