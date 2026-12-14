// 실제 워커 메시지, 실제 플레이어 타격 및 귀환 창고 검증
const root=typeof arguments==='undefined'?'.':arguments[0] || '.';
globalThis.keepFieldFeel=true;
load(root+'/tools/party-engine.js');
localStorage.removeItem ||= function(k){this.data.delete(k);};
const sent=[],ticks=[];
globalThis.self=globalThis;globalThis.postMessage=m=>sent.push(m);globalThis.importScripts=()=>{};
globalThis.setInterval=(fn,ms)=>ticks.push({fn,ms});
globalThis.clearInterval=()=>{};
const startGame=G.newGame;
G.newGame=(cls,gender,options)=>startGame(cls,gender,{...options,seed:224});
(new Function(readFile(root+'/js/sim_worker.js')))();
const task={land:'desert',route:'sweep',aim:'xp',homeRed:5};
function join(id){
  self.onmessage({data:{type:id==='a1'?'init':'join',id,scripts:[],base:'',cls:'knight',
    task:{...task,follow:id==='a2'?'a1':null},guild:{ops:1}}});
}
['a1','a2','a3'].forEach(join);
check(!sent.some(m=>m.type==='joinFail'||m.status?.err),'워커 시작');
const w=G.S.world,[a1,a2,a3]=w.players,h=w.fieldHorde,hold=[...h.holds.values()][0];
for(const a of w.players){a.regions.desert.campFound=true;}
self.onmessage({data:{type:'task',id:'a2',task:{...task,follow:'a1'}}});
check(a2.autoHunt.follow===a1.id,'파티원 따라가기');
for(const a of [a1,a2,a3]){a.x=hold.x;a.y=hold.y;}
h.refreshGroups(true);
for(const id of hold.basePackIds) for(const m of h.groups[id].members) F.hurtMon(m,1e7,{ref:a1});
join('a4');
const a4=G.S.players.get('a4');
check(G.S.world===w && hold.state==='active' && Math.hypot(a4.x-hold.x,a4.y-hold.y)>200,'난입 뒤 손님 접속·먼 야영지');
const guards=h.groups[hold.guardPackId].members;
F.hurtMon(guards[0],1,{ref:a3});
check(hold.contributors.has(a3.id) && !hold.contributors.has(a2.id),'타격만 해도 기여');
const xp=p=>[p.lv,p.xp,p.fieldXpTenths||0].join('/');
const scroll=p=>p.mats.weapon+p.mats.armor;
const before=w.players.map(p=>({xp:xp(p),sc:scroll(p),gold:p.gold}));
for(const m of guards) F.hurtMon(m,1e7,{ref:a3});
for(const [i,p] of w.players.entries()){
  const n=i===3?0:1;
  check((p.res.stormGlass||0)===n && scroll(p)-before[i].sc===n,'각자 보상 '+p.id);
  check((xp(p)!==before[i].xp)===(p===a3) && (p.gold>before[i].gold)===(p===a3),'막타 경험치·골드 '+p.id);
}
for(const p of [a2,a3]){
  [p.x,p.y]=D.WORLD_REGIONS.desert.camp;
  check(G.dispatch({type:'vaultOp',actorId:p.id,op:'putAllLoot'}),'야영지 창고 '+p.id);
}
ticks.find(t=>t.ms===1000).fn();
check(sent.some(m=>m.id==='a2' && m.status?.ah?.bossMats===1),'본부 카드 재료 누계');
for(const p of [a2,a3])check(sent.some(m=>m.id===p.id && m.status?.stash?.some(e=>e.k==='item' && e.id==='stormGlass' && e.n===1)),'본부로 전달 '+p.id);
// 두 번째 전투에서 경계 밖 기여자·파티원, 바로 곁의 비기여 솔로까지 가린다.
G.dev.guardTrial('spawn',a1,w);
a1.x=hold.x+DATA.HQ_GUARD.contributorMaxR+.1;a1.y=hold.y;
a2.x=hold.x+DATA.HQ_GUARD.claimRadius+.1;a2.y=hold.y;
for(const a of [a3,a4]){a.x=hold.x;a.y=hold.y;}
const balances=w.players.map(p=>p.res.stormGlass||0);
for(const m of h.groups[hold.guardPackId].members) F.hurtMon(m,1e7,{ref:a3});
check(w.players.every((p,i)=>(p.res.stormGlass||0)-balances[i]===(p===a3?1:0)),'거리 밖 기여자·파티원과 근처 비기여 솔로 제외');
print('v2.24 사막 채널 네 명 보상·창고 검사 통과');
