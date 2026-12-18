// v2.31a D5a 본부 공방: game/에서 jsc tools/v231a-workshop.js -- .
//   레이드 성공 납품 · 해금 · 제작(물약/주문서/티어/★) · 창고 만석 · 분해·★ 2번 누르기 · 자재 걷기 · 옛 본부 저장 호환.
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
add('B',31,['volcano','waste'],null,{land:'volcano',aim:'xp',route:'sweep',homeRed:5});for(const i of [1,2,3])add('B'+i,30,[],'B');
add('C',30,['volcano','waste'],null,null);add('C1',30,[],'C');
add('D',40,['jungle'],null,null);add('E',12,[],null,null);
localStorage.setItem('rp_hq_v1',JSON.stringify({advs,board:[],fac:{ops:3},gold:100,nextId:40,lastSeen:Date.now()}));
load('./js/guild_hq.js');
const H=GuildHQ,R=H.raid,st=H.state(),W=H.workers(),A=id=>st.advs.find(a=>a.id===id);
const WSF=H.workshop,X=DATA.HQ_WORKSHOP;
(async()=>{
  const r=WSF.hqRes();
  check(r.ash===0 && r.blackIron===0 && r.whiteSulfur===0 && r.venomSap===0,'옛 본부 저장: 자재함 0으로');
  check(Object.keys(DATA.DUNGEON_SPECIAL.pools).length===21,'특화 풀 21개(v2.35b 필드 레이드·v2.35d 소금 광갱·v2.35f 천문 회랑·v2.35g 풍차 요새·v2.42a 마왕성 외성·v2.47a 심연 왕좌)');
  check(X.recipes.length===16,'제작 16종');   // v2.47a 7티어 심연·칠흑 마왕 ★   // v2.46a 내성 친위 ★   // v2.35k 5티어·네 수호자 제단 제작법 추가 · v2.42a 6티어 흑요석·외성 ★ · v2.44a 군단장 ★
  // 레이드 성공 납품(전멸은 없음)
  check(await R.startRaid('A',['B','C'],5,'waste_smelter'),'용광로 소집');
  W.get('A').w.onmessage({data:{id:'A',type:'status',status:{raid:{id:st.raid.id,done:'fallen'}}}});
  for(let i=0;i<300;i++)await 0;
  check(WSF.hqRes().ash===0 && !(st.raidClears?.waste_smelter),'전멸은 납품 없음');
  st.raidCd={};
  check(await R.startRaid('A',['B','C'],5,'waste_smelter'),'용광로 다시');
  W.get('A').w.onmessage({data:{id:'A',type:'status',status:{raid:{id:st.raid.id,done:'clear'}}}});
  for(let i=0;i<300;i++)await 0;
  check(WSF.hqRes().ash===10 && WSF.hqRes().blackIron===4 && st.raidClears.waste_smelter===1,'성공 납품 잿 10 흑철 4 '+JSON.stringify(st.hqRes));
  // 해금
  const rc=id=>X.recipes.find(x=>x.id===id);
  check(WSF.recipeOpen(rc('raid_smelter')) && !WSF.recipeOpen(rc('raid_caldera')),'★ 해금은 그 레이드 성공');
  check(WSF.recipeOpen(rc('tier4')),'4티어 바탕은 화산 야영지로도 열림(A가 화산)');
  st.hqRes.ash=200;st.hqRes.whiteSulfur=20;
  check(/1회 성공/.test(WSF.craft('raid_caldera')) && st.hqRes.ash===200,'잠긴 제작은 자재 그대로');
  // 물약·주문서
  st.stash=[];
  check(/물약 50/.test(WSF.craft('potions')) && st.hqRes.ash===194,'물약 상자');
  check(st.stash.find(e=>e.id==='red').n===50,'창고 물약 50');
  check(/방어구 주문서 5/.test(WSF.craft('scrolls','armor')) && st.stash.find(e=>e.id==='matArmor').n===5 && st.hqRes.ash===182,'주문서 꾸러미');
  // ★ 장비
  st.hqRes.blackIron=8;
  const n0=st.stash.length;
  check(/길드 창고/.test(WSF.craft('raid_smelter','weapon')),'용광로 ★ 무기');
  const g=st.stash[st.stash.length-1];
  check(st.stash.length===n0+1 && g.k==='gear' && g.item.raid===1 && g.item.tier===3 && g.slot==='weapon' && g.item.raidKey==='waste_smelter','★ 장비 모양 '+JSON.stringify(g));
  check(st.hqRes.ash===142 && st.hqRes.blackIron===0,'★ 비용 잿 40 흑철 8');
  check(['forged','radiant'].includes(g.item.grade) && g.item.options.length>=2,'★ 등급 벼린 이상');
  check(/^\[(벼|빛)\] ★/.test(KnightGear.name(g.item)),'이름 '+KnightGear.name(g.item));
  // 방어구는 무기 아님 · 다른 직업용
  st.workCls='wizard';
  check(/길드 창고/.test(WSF.craft('tier2','armor')),'2티어 방어구');
  const g2=st.stash[st.stash.length-1];
  check(g2.slot!=='weapon' && g2.item.tier===2 && g2.cls==='wizard' && !g2.item.raid,'2티어 방어구 모양 '+g2.slot);
  check(/길드 창고/.test(WSF.craft('tier2','weapon')) && Object.keys(DATA.WIZARD.weapons).includes(st.stash[st.stash.length-1].item.kind),'마법사 무기');
  // 창고 만석
  const keep=st.stash;st.stash=Array.from({length:H.guild?H.guild().vaultSlots:72},(_, i)=>({k:'item',id:'x'+i,n:1}));
  const ash0=st.hqRes.ash;
  check(/가득/.test(WSF.craft('tier2','weapon')) && st.hqRes.ash===ash0,'만석이면 자재 그대로');
  st.stash=keep;
  // 분해
  const plain=st.stash.find(e=>e===g2),ashB=st.hqRes.ash;
  check(/잿가루 \+4/.test(WSF.salvage(plain.uid)) && st.hqRes.ash===ashB+4 && !st.stash.includes(plain),'2티어 분해 4');
  g.item.lv=2;
  check(/한 번 더/.test(WSF.salvage(g.uid)) && st.stash.includes(g),'★는 한 번 더 누르기');
  check(/잿가루 \+11 · 흑철 \+1/.test(WSF.salvage(g.uid)) && st.hqRes.blackIron===1,'★3티어+2 분해 7+2+2, 흑철 1');
  // 자재 걷기: 쉬는 모험가(작업자 없음) 저장본에서만
  A('D').blob=JSON.stringify({gearAsh:30,res:{venomSap:3,ore:5}});
  A('B').blob=JSON.stringify({gearAsh:99,res:{}});   // B는 일하는 중(작업자 있음)
  check(W.has('B') || W.get('B'),'B는 작업자 있음');
  st.stash.push({k:'item',id:'whiteSulfur',n:2});
  const a1=st.hqRes.ash,s1=st.hqRes.whiteSulfur;
  const t=WSF.collectRes();
  check(st.hqRes.ash===a1+30 && st.hqRes.venomSap===3 && st.hqRes.whiteSulfur===s1+2,'걷기 '+t+' '+JSON.stringify(st.hqRes));
  check(JSON.parse(A('D').blob).gearAsh===0 && JSON.parse(A('D').blob).res.ore===5 && JSON.parse(A('B').blob).gearAsh===99,'일하는 모험가와 다른 재료는 그대로');
  check(!st.stash.some(e=>e.id==='whiteSulfur'),'창고 유황도 자재함으로');
  // 상한
  st.hqRes.ash=9995;WSF.deliverRaid('jungle_altar');
  check(st.hqRes.ash===9999 && st.raidClears.jungle_altar===1,'상한 9999');
  check(/공방/.test(document.getElementById('hq-root')?.innerHTML||'공방') ,'화면');
  print('v231a-workshop 통과');
})().catch(e=>{print('FAIL',e.message);throw e;});
