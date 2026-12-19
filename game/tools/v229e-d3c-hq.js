globalThis.RP_OLD_DUNGEONS=true;   // v2.53a 40부 전 작은 판(3층·옛 모양)을 그대로 검사한다 — 새 판은 v252a~v253b
// v2.29e D3c-1 본부: game/에서 jsc tools/v229e-d3c-hq.js -- .
//   레벨 맞춤 던전 고르기(bestDungeonFor) · 방침 승격 · 작업자 수 안으로 땅 묶기 · 상태 줄 실제 던전 · 보내기 카드.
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
const OUT=['steppe','desert','plateau','canyon','taiga','swamp','ice','jungle'];
const advs=[
  {id:'초보',lv:9,lands:[]},
  {id:'삼십',lv:30,lands:OUT},
  {id:'파티장',lv:30,lands:OUT},{id:'대원1',lv:30,leader:'파티장'},{id:'대원2',lv:30,leader:'파티장'},{id:'대원3',lv:30,leader:'파티장'},
  {id:'끌개',lv:36,lands:OUT},{id:'아기',lv:18,leader:'끌개'},
].map(({id,lv,lands,leader})=>({id,name:id,cls:'knight',gender:'male',sum:{lv,lands:lands||[]},partyOf:leader,task:null}));
localStorage.setItem('rp_hq_v1',JSON.stringify({advs,board:[],fac:{ops:3},gold:100,nextId:40,lastSeen:Date.now()}));
load('./js/guild_hq.js');
const H=GuildHQ,T=H.d3c,st=H.state(),A=id=>st.advs.find(a=>a.id===id);
check(T.maxWorkers()===3,'폰 작업자 3');
// 1) 낮은 레벨·분지만: 예전 그대로(분지, 던전 자동)
{const b=T.bestDungeonFor(A('초보'),'gold',{upgrade:true});check(b && b.land==='basin' && b.aim==='gold' && b.dungeon===null,'초보 분지 '+JSON.stringify(b));}
// 2) Lv30 혼자(유효 30): 3티어 중 목적별
{
  const a=A('삼십'),g=T.bestDungeonFor(a,'gold',{upgrade:true}),sc=T.bestDungeonFor(a,'scroll',{upgrade:true}),r=T.bestDungeonFor(a,'rare',{upgrade:true});
  print('Lv30',JSON.stringify([g,sc,r].map(x=>[x.aim,x.land,x.dungeon,x.meta.tier])));
  check(g.meta.tier===3 && g.aim==='wide' && g.land==='taiga','돈 → 설림 광역');
  check(sc.aim==='scroll' && sc.land==='canyon' && sc.dungeon==='canyon_gorge','주문서 → 협곡 돌파');
  check(r.aim==='deep' && r.land==='swamp' && r.dungeon===null,'희귀 → 늪 심층');
  check(T.bestDungeonFor(a,'gold').land==='canyon','승격 없으면 같은 목적(돌파)만');
}
// 3) 4인 파티 Lv30 → 유효 33 → 4티어 빙원 심층
{const r=T.bestDungeonFor(A('파티장'),'rare',{upgrade:true});check(r.land==='ice' && r.meta.tier===4,'4인 파티 빙원 '+JSON.stringify([r.land,r.meta.level]));}
// 4) 낮은 대원이 끼면 6레벨 넘게 높은 곳은 빼기(36+18 → 평균27+1=28, 최소 18 → Lv24 이하)
{const r=T.bestDungeonFor(A('끌개'),'gold',{upgrade:true});check(r.meta.level-18<=6,'낮은 대원 안전턱 '+JSON.stringify([r.land,r.meta.level]));}
// 5) 작업자 수 안으로 땅 묶기: 땅 6곳으로 흩어지면 3곳으로
{
  const list=[];for(let i=0;i<6;i++){const a={id:'흩'+i,name:'흩'+i,cls:'knight',sum:{lv:40,lands:OUT},task:null};st.advs.push(a);list.push(a);}
  const plan=T.planPolicy(list,['gold','rare','scroll','wide','deep','xp']);
  const lands=new Set([...plan.values()].map(t=>t.land));
  print('묶기',JSON.stringify([...plan.values()].map(t=>[t.aim,t.land,t.dungeon||''])));
  check(lands.size<=3,'땅 3곳 이하 '+[...lands]);
  for(const t of plan.values()) if(D_aim(t.aim).cave) check(['basin',...OUT].includes(t.land),'던전 땅');
  st.advs.splice(st.advs.length-6,6);
}
function D_aim(k){return DATA.AUTO_HUNT.aims[k]||{};}
// 6) 상태 줄: 실제 던전 이름·층수
{
  const a=A('삼십');a.task={aim:'deep',land:'swamp',route:'sweep',homeRed:5};st.lifts={swamp_sunken:3};
  const line=T.statusLine(a);print(line);check(/수몰된/.test(line) && /9층/.test(line) && /승강기 4층/.test(line),'늪 심층 상태 줄');
  a.task={aim:'scroll',land:'canyon',dungeon:'canyon_gorge',route:'sweep',homeRed:5};check(/단층 바람회랑/.test(T.statusLine(a)),'협곡 상태 줄');
  a.task={aim:'gold',land:'basin',route:'sweep',homeRed:5};check(!/undefined/.test(T.statusLine(a)),'분지 상태 줄');
  a.task=null;
}
// 7) 보내기 카드: 빨강·주황 색 없음, 적정도
{
  const a=A('삼십'),Aw=DATA.AUTO_HUNT.aims.wide,pill=T.landPill(a,Aw,'wide','taiga',{land:'taiga'}),card=T.dungeonCard(a,Aw,'jungle');
  print(pill);print(card);
  check(/★추천/.test(pill) && /광역 2층/.test(pill) && /3T/.test(pill),'땅 알약');
  check(/도전/.test(card) && /4티어/.test(card),'밀림 카드 도전(-5)');check(/버거움/.test(T.dungeonCard(A('초보'),DATA.AUTO_HUNT.aims.wide,'jungle')),'초보 밀림 버거움');
  const used=(pill+card).match(/#[0-9a-f]{6}/gi)||[];check(used.every(c=>['#ffd166','#9be37a','#73edce','#c77dff','#b8c4c2'].includes(c.toLowerCase())) && !/red|orange/i.test(pill+card),'허용 색만 '+used);
}
// 8) 방침 적용: 토스트에 땅 수, 승격 배치
{
  T.applyPolicy('gear');
  const a=A('삼십');print('장비 방침',JSON.stringify(st.advs.filter(x=>!x.partyOf).map(x=>[x.id,x.task?.aim,x.task?.land,x.task?.dungeon||''])));
  check(st.advs.filter(x=>!x.partyOf).every(x=>x.task),'전원 배치');
  check(new Set(st.advs.filter(x=>!x.partyOf).map(x=>x.task.land)).size<=3,'방침 땅 3곳 이하');
}
print('v229e-d3c-hq 통과');
// v2.29f 안티 검토 고친 것
{
  // 4) 분지만 갈 수 있는 초보가 있으면 묶을 때 분지를 남긴다
  const list=[];for(let i=0;i<3;i++){const a={id:'고'+i,name:'고'+i,cls:'knight',sum:{lv:40,lands:OUT},task:null};st.advs.push(a);list.push(a);}
  const baby={id:'신입',name:'신입',cls:'knight',sum:{lv:5,lands:[]},task:null};st.advs.push(baby);list.push(baby);
  const plan=T.planPolicy(list,['wide','deep','scroll','xp']);
  print('분지 남기기',JSON.stringify([...plan.values()].map(t=>[t.aim,t.land])));
  check(plan.get('신입').land==='basin','초보는 분지');
  check(new Set([...plan.values()].map(t=>t.land)).size<=3,'그래도 3곳 이하');
  st.advs.splice(st.advs.length-4,4);
}
print('v229e-d3c-hq 검토 고침 통과');
