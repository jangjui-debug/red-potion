// v2.35b 본부 필드 레이드 소집: game/에서 jsc tools/v235b-field-hq.js -- .
//   성좌거신 처치 전엔 잠김 · 16명까지 · 환초 작업자 하나 · 방위 현황 줄 · 성공 15분 쉼.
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
const add=(id,lv,lands,leader)=>advs.push({id,name:id,cls:'knight',gender:'male',sum:{lv,lands},partyOf:leader,task:leader?null:{land:'jungle',aim:'xp',route:'sweep',homeRed:5}});
for(const L of ['A','B','C','D','E']){add(L,48,['jungle','monolith'],null);for(const i of [1,2,3])add(L+i,42,[],L);}
localStorage.setItem('rp_hq_v1',JSON.stringify({advs,board:[],fac:{ops:3},gold:100,nextId:60,lastSeen:Date.now()}));
load('./js/horde_cave.js');
load('./js/guild_hq.js');
const H=GuildHQ,R=H.raid,st=H.state(),W=H.workers(),A=id=>st.advs.find(a=>a.id===id);let n=0;const ok=(c,m)=>{n++;check(c,m);};
(async()=>{
  ok(R.RAIDS().join()==='waste_smelter,volcano_caldera,jungle_altar,four_altar','레이드 넷 레벨 순 '+R.RAIDS());
  ok(R.raidFor(A('A'))==='jungle_altar','잠긴 필드 레이드는 자동으로 안 고름 '+R.raidFor(A('A')));
  ok(/성좌거신 처치 뒤/.test(R.raidCheck('A',['A','B','C','D'],'four_altar')),'성좌거신 처치 전 잠김');
  A('A').sum.lands.push('lost');
  ok(R.raidFor(A('A'))==='four_altar','열리면 Lv 맞춤으로 고름');
  ok(R.raidCheck('A',['A','B','C','D'],'four_altar')==='','16명 가능');
  ok(/12명이어야/.test(R.raidCheck('A',['A','B','C','D'],'jungle_altar')),'옛 레이드는 그대로 12명 '+R.raidCheck('A',['A','B','C','D'],'jungle_altar'));
  ok(/16명이어야/.test(R.raidCheck('A',['A','B','C','D','E'],'four_altar')),'20명은 안 됨');
  ok(R.raidPick('A','four_altar').length>=2,'편성 자동');
  ok(await R.startRaid('A',['B','C','D'],5,'four_altar'),'소집');
  ok(st.raid.size===16 && A('D').task.dungeon==='four_altar' && A('D').task.land==='lost','일감');
  const rec=W.get('A');print([...W.entries()].map(([k,r])=>k+':'+[...r.members].join('/')).join(' '));ok(rec.land==='lost' && W.get('D3')===rec,'환초 작업자 하나 16명');
  rec.w.onmessage({data:{id:'A',type:'status',status:{raid:{id:st.raid.id,inside:true,lead:true,floor:1,boss:null,alive:15,members:16,field:{sides:{east:'✔',west:62,north:41,south:'✔'},revive:135,opened:false}}}}});
  ok(/동✔ 서62% 북41% 남✔ · 부활 2:15 · 생존 15\/16/.test(R.raidLine(A('A'))),'방위 현황 '+R.raidLine(A('A')));
  rec.w.onmessage({data:{id:'A',type:'status',status:{raid:{id:st.raid.id,inside:true,lead:true,floor:1,boss:47,alive:16,members:16,field:{sides:{east:'✔',west:'✔',north:'✔',south:'✔'},revive:null,opened:true,blessings:['east','west','north','south'],cores:['north','south'],left:23}}}}});
  ok(/태초왕 47%/.test(R.raidLine(A('A'))),'태초왕 현황 '+R.raidLine(A('A')));
  ok(/축복4 · 핵 북남 23초/.test(R.raidLine(A('A'))),'축복과 핵 시계');
  rec.w.onmessage({data:{id:'A',type:'status',status:{raid:{id:st.raid.id,done:'clear'}}}});
  for(let i=0;i<300;i++)await 0;
  ok(!st.raid && st.raidCd.four_altar>Date.now()+890e3 && st.raidClears.four_altar===1,'성공 15분 쉼·전적');
  print('v235b-field-hq 통과 · 단언 '+n+'개');
})().catch(e=>{print('FAIL',e.message);throw e;});
