// 실제 본부를 열고 작업자가 받은 파견 메시지를 확인한다.
const root='.';
load('./tools/headless-engine.js');
function check(ok,msg){if(!ok)throw Error(msg);}
const desk=!!globalThis.testDesk;
globalThis.location={search:desk?'?desk=1':''};globalThis.navigator={userAgent:'iPhone'};
globalThis.URL=class{constructor(){this.href='./js/';}};
globalThis.setTimeout=globalThis.clearTimeout=globalThis.setInterval=()=>0;
const cards=[];
const create=document.createElement;
document.createElement=(tag)=>{
  const e=create(tag);cards.push(e);
  e.addEventListener=(name,fn)=>{e[name]=fn;};
  return e;
};
class FakeWorker{
  messages=[];
  postMessage(m){
    this.messages.push(m);
    if(m.type==='stop')this.onmessage({data:{id:m.id,type:'saved',final:true}});
  }
  terminate(){}
}
globalThis.Worker=FakeWorker;
globalThis.requestAnimationFrame=()=>0;
const advs=[];
function add(id,land,aim,leader){
  advs.push({id,name:id,cls:'knight',gender:'male',sum:{lv:24},partyOf:leader,
    task:leader?null:{land,aim,route:'sweep',homeRed:5}});
}
for(let i=0;i<6;i++){
  const leader='기사'+i;
  add(leader,'basin',i<2?'xp':'gold');
  for(let j=1;j<=3;j++)add(leader+'대원'+j,'basin','xp',leader);
}
add('초과','basin','gold');add('사막','desert','xp');add('화산','volcano','xp');
add('밀림','jungle','xp');add('사막대원','desert','xp');
localStorage.setItem('rp_hq_v1',JSON.stringify({advs,board:[],fac:{ops:3},gold:100,nextId:40,lastSeen:Date.now()}));
load('./js/guild_hq.js');
const h=GuildHQ,recs=h.workers(),basin=recs.get('기사0'),desert=recs.get('사막');
check(basin.members.size===24 && basin.fieldMembers.size===8,'분지 혼합 정원');
check([...recs.values()].every(r=>r.members.size<=24) && new Set(recs.values()).size===(desk?4:3),'기기별 작업자 수');
check(!recs.has('초과') && recs.has('밀림')===desk,'정원 밖 대기');
check(desert.land==='desert' && recs.get('화산').land==='volcano','땅 분리');
const n=desert.w.messages.length;
h.joinParty('사막대원','사막');
check(desert.w.messages.slice(n).every(m=>['party','task'].includes(m.type)) &&
  desert.w.messages.slice(n).some(m=>m.task?.follow==='사막'),'같은 세계 합류');
const box=cards.find(e=>e.id==='hq');
box.click({target:{closest:()=>({dataset:{act:'party',id:'기사3'}})}});
check([1,2,3].every(j=>box.innerHTML.includes('기사3대원'+j)),'던전 파티 화면 명단');

const click=dataset=>box.click({target:{closest:()=>({dataset})}});
click({act:'back'});
click({act:'maxw',n:'2'});drainMicrotasks();
check(new Set(recs.values()).size===2 && recs.get('기사0')===basin,'제한 낮추기');
click({act:'maxw',n:'4'});drainMicrotasks();
check(new Set(recs.values()).size===4 && recs.has('밀림'),'빈 땅 대기 해제');
h.setTask('기사5',null);drainMicrotasks();
check(recs.get('초과')===basin && basin.members.size===21,'같은 땅 정원 대기 해제');
const fieldTask=land=>({land,aim:'xp',route:'sweep',homeRed:5});
h.setTask('기사0',fieldTask('desert'));
h.setTask('기사1',fieldTask('volcano'));
drainMicrotasks();
for(const [id,land] of [['기사0','desert'],['기사1','volcano']]){
  const rec=recs.get(id);
  check(rec?.land===land && [1,2,3].every(j=>recs.get(id+'대원'+j)===rec),'두 파티 동시 이동');
}
print((desk?'데스크톱':'폰')+' 본부 배치·정원·파티 화면 통과');
if(!desk)runString("globalThis.testDesk=true;load('./tools/v226c-guild.js');");
