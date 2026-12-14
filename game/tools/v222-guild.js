// v2.22 길드 본부 게임 쪽: 마을 시설 적용·물약 샘·길드 파티·장비대
const root='.',dt=1/60;load('./tools/party-engine.js');
function run(p,sec,until){for(let i=0;i<60*sec;i++){G.update(dt);if(until&&until())return true;}return false;}
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(31);
G.newGame('knight','male',{race:'human',twoPrologue:true,skipPrologue:true});const p=G.S.p;
for(let i=0;i<30;i++)G.update(dt);
// 시설
const heal0=G.potHeal?G.potHeal('red',p):null;
check(G.applyGuild({lab:2,bag:1,wall:3,spring:2}),'시설 적용');
check(p.up.conc===2 && p.up.bag===1,'공방·짐 단계 '+p.up.conc+' '+p.up.bag);
const w=G.wallOf(1);check(w.lv===3 && w.hp>0,'성벽 3단계 '+w.lv+' '+w.hp);
G.applyGuild({lab:1,bag:0,wall:2,spring:2});check(p.up.conc===2 && w.lv===3,'낮은 단계로 안 내려감');
// 파티
check(G.setGuildParty([{id:'a2',name:'사샤',cls:'archer',gender:'female',look:{cloth:2,shape:1},lv:1},{id:'a3',name:'하나',cls:'wizard',gender:'female',look:{cloth:3},lv:1}]),'파티 넣기');
const fp=p.fieldParty;check(fp.slots.filter(s=>String(s.id).startsWith('g:')).length===2,'파티 칸 2 '+JSON.stringify(fp.slots));
run(p,3);
const allies=(G.S.world.fieldHorde.party||[]).filter(u=>String(u.advId).startsWith('g:'));
check(allies.length===2,'동료가 들판에 나옴 '+allies.length);
G.dispatch({type:'autoHunt',op:'start',route:'sweep',homeRed:5});run(p,40);G.dispatch({type:'autoHunt',op:'stop'});
check(allies.some(u=>u.lastSwing>0),'동료가 싸움 '+JSON.stringify(Object.keys(allies[0])).slice(0,300));
G.setGuildParty([{id:'a2',name:'사샤',cls:'archer',gender:'female',look:{},lv:1}]);
check(fp.slots.filter(s=>String(s.id).startsWith('g:')).length===1,'파티 줄이기');
// 장비대 + 물약 샘(자동 사냥 마을 들르기)
G.setRack([{id:'r1',slot:'weapon',cls:'knight',lv:7},{id:'r2',slot:'armor',cls:'wizard',lv:9},{id:'r3',slot:'armor',cls:'knight',lv:5}]);
const wLv=p.gear.weapon.lv;
check(G.dispatch({type:'autoHunt',op:'start',route:'sweep',homeRed:20}),'자동 사냥');
p.inv.red=1;
run(p,90,()=>p.autoHunt.stats.trips>=1 && p.autoHunt.phase==='hunt');
const evs=G.rackEvents();
check(p.gear.weapon.lv===7 && p.gear.armor.lv===9,'장비대에서(갑옷은 직업 공용 규칙) 맞는 것 꺼내 씀 '+p.gear.weapon.lv+' '+p.gear.armor.lv);
check(evs.filter(e=>e.took).map(e=>e.took).sort().join()==='r1,r2','꺼낸 기록 '+JSON.stringify(evs));
check(evs.some(e=>e.back && e.back.slot==='weapon' && e.back.lv===wLv),'쓰던 무기는 장비대로');
check(p.autoHunt.stats.gift>0,'물약 샘 공짜 물약 '+p.autoHunt.stats.gift);
G.dispatch({type:'autoHunt',op:'stop'});
// 걸기
const box=p.vault;box.slots.push({uid:box.nextUid++,k:'gear',slot:'weapon',cls:'knight',lv:4});
const uid=box.slots[box.slots.length-1].uid;
const r=G.rackHang(uid);
check(r===true || r==='마을에서만 걸 수 있다','걸기 '+r);
if(r===true)check(G.rackEvents().some(e=>e.back&&e.back.lv===4),'걸기 기록');
// 파티 경험치 나누기
{
  G.setGuildParty([{id:'a2',name:'사샤',cls:'archer',gender:'female',look:{},lv:p.lv},{id:'a3',name:'하나',cls:'wizard',gender:'female',look:{},lv:p.lv+10}]);
  G.partyXp();
  const xp0=p.xp,lv0=p.lv;G.S.p.lv=lv0;
  G.grantXp(0);
  const before=p.xp;
  G.gainXp?G.gainXp(100):null;
}
{
  const X=D.GUILD_PARTY_XP,L=p.lv;
  G.setGuildParty([{id:'a2',name:'사샤',cls:'archer',gender:'female',look:{},lv:L},{id:'a3',name:'하나',cls:'wizard',gender:'female',look:{},lv:L+10}]);
  G.partyXp();
  const before=p.xp+0, lvB=p.lv;
  check(G.grantXp(0)===true,'grantXp');
  // 나누기는 awardXp 안에서: 직접 넣어 보기
  G.dev?.awardXp ? 0 : 0;
  const out0=G.partyXp();
  G.S.world.localActor===p;
  G.dispatch({type:'autoHunt',op:'start',route:'sweep',homeRed:5});run(p,30);G.dispatch({type:'autoHunt',op:'stop'});
  const out=G.partyXp();
  check(out.a2>0 && out.a3>0,'파티원 몫 '+JSON.stringify(out));
  const gap=10,adj=Math.max(X.min,1-(gap-X.freeGap)*X.perGap);
  const ratio=out.a3/out.a2, want=(L+10)/L*adj;
  check(Math.abs(ratio-want)<.02*want,'레벨 비율·차이 조정 '+ratio.toFixed(3)+' 기대 '+want.toFixed(3));
  const lvBefore=p.lv;G.grantXp(1e6);check(p.lv>lvBefore,'받은 경험치로 레벨업');
}
print('v2.22 길드 통과');
