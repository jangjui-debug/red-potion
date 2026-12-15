// v2.30b D4b 본부 레이드 3종 고르기: game/에서 jsc tools/v230b-raid-hq.js -- .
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
add('A',33,['waste','volcano'],null,{land:'waste',aim:'xp',route:'sweep',homeRed:5});for(const i of [1,2,3])add('A'+i,30,[],'A');
add('B',31,['volcano'],null,{land:'volcano',aim:'xp',route:'sweep',homeRed:5});for(const i of [1,2,3])add('B'+i,30,[],'B');
add('C',30,['volcano','waste'],null,null);add('C1',30,[],'C');
add('D',40,['jungle'],null,null);
localStorage.setItem('rp_hq_v1',JSON.stringify({advs,board:[],fac:{ops:3},gold:100,nextId:40,lastSeen:Date.now()}));
load('./js/guild_hq.js');
const H=GuildHQ,R=H.raid,st=H.state(),W=H.workers(),A=id=>st.advs.find(a=>a.id===id);
(async()=>{
  check(R.RAIDS().join()==='waste_smelter,volcano_caldera,jungle_altar,four_altar','레이드 4종 레벨 순(v2.35b 필드 레이드 포함) '+R.RAIDS());
  check(R.raidFor(A('A'))==='volcano_caldera' && R.raidFor(A('D'))==='jungle_altar' && R.raidFor({sum:{lv:20,lands:['waste']}})==='waste_smelter','레벨·땅 맞춤 고르기');
  check(/야영지/.test(R.raidCheck('A',['A','B','C'],'waste_smelter')),'B는 황무지 야영지 없음');
  check(R.raidCheck('A',['A','B','C'],'volcano_caldera')==='','칼데라 10명 가능');
  check(await R.startRaid('A',['B','C'],5,'volcano_caldera'),'칼데라 소집');
  check(st.raid.key==='volcano_caldera' && A('B').task.dungeon==='volcano_caldera' && A('B').task.land==='volcano','칼데라 일감');
  const rec=W.get('A');check(rec.land==='volcano' && W.get('C1')===rec,'화산 작업자 하나');
  check(/화산 칼데라/.test(R.raidLine(A('A'))),'상태 줄 이름 '+R.raidLine(A('A')));
  rec.w.onmessage({data:{id:'A',type:'status',status:{raid:{id:st.raid.id,inside:true,lead:true,floor:2,boss:64,alive:9,members:10}}}});
  check(/2층 보스 64% · 생존 9\/10/.test(R.raidLine(A('A'))),'현황 줄(D4c) '+R.raidLine(A('A')));
  check(st.lastRaidSquad?.key==='volcano_caldera' && st.lastRaidSquad.ids.join()==='A,B,C','지난 편성 기억');
  rec.w.onmessage({data:{id:'A',type:'status',status:{raid:{id:st.raid.id,done:'fallen'}}}});
  for(let i=0;i<300;i++)await 0;
  check(!st.raid && st.raidCd.volcano_caldera>Date.now()+290e3 && !(st.raidCd.waste_smelter>Date.now()),'칼데라만 5분 쿨다운');
  check(/재도전/.test(R.raidCheck('A',['A','B','C'],'volcano_caldera')) && !/재도전/.test(R.raidCheck('A',['A','C'],'waste_smelter')),'쿨다운은 레이드마다');
  check(st.raidLog[0].key==='volcano_caldera' && st.raidLog[0].outcome==='fallen','전적');
  print('v230b-raid-hq 통과');
})().catch(e=>{print('FAIL',e.message);throw e;});
