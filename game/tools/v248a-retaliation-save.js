// game/에서 jsc tools/v248a-retaliation-save.js -- .
// v2.48a 36부 작업 1: 보복 게이지·노획 설비 저장, 쌓이는 규칙, 공격 성문 2곳 고르기, 주간 리셋 대 새 공성 선포, 정복 날개 방면 평시 침공 -30%.
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
const R=D.DEMON_RETALIATION;
localStorage.data.clear();Math.random=rng(4801);
G.newGame('knight',null,{seed:4801,selection:true});
const p=G.S.p;if(p.prologue)p.prologue.done=true;p.lv=65;
// 1 옛 저장
let ds=G.siegeState();
ok(ds.retaliation && ds.retaliation.gauge===0 && ds.retaliation.armed===false && ds.retaliation.gates.length===0 && ds.retaliation.wins===0,'옛 저장 retaliation 기본값');
ok(ds.trophies && ds.trophies.turret===false && ds.trophies.furnace===false && ds.trophies.monument===false,'옛 저장 trophies 기본값');
ok(!JSON.stringify([R,D.DEMON_TROPHIES]).match(/#f[0-9a-f]00|#ff0000|crimson/i),'자료에 빨강 없음');
// 2 쌓기: 날개 3번 → 3칸
G.clearDemonWing(p,'east');G.clearDemonWing(p,'north');
ok(ds.retaliation.gauge===2 && !ds.retaliation.armed,'날개 둘 → 2칸');
const r3=G.clearDemonWing(p,'south');
ok(r3.retal.armed && ds.retaliation.gauge===3,'날개 셋 → 3칸 대기');
ok(JSON.stringify(ds.retaliation.gates)==='["west"]'.replace(']',',"'+ds.retaliation.gates[1]+'"]') && ds.retaliation.gates[0]==='west' && ds.retaliation.gates.length===2,'안 깬 서문 + 하나 '+ds.retaliation.gates);
// 3 대기 중 추가 클리어 → skipped
G.clearDemonWing(p,'west');const sk=G.clearDemonInner(p,0);
ok(ds.retaliation.skipped===2 && ds.retaliation.gauge===3,'대기 중엔 skipped만 '+ds.retaliation.skipped);
const t3=G.clearDemonThrone(p,0,200);
ok(t3.retal.autoResolve===true && !ds.retaliation.armed && ds.retaliation.gauge===0 && ds.retaliation.supplyCut,'세 판 무시 → 자동 해소(v2.48b부터 실제로 해소)');
ds.retaliation.gauge=2;G.addSiegeRetaliation(p,1);   // 재선포 유지 검사용으로 다시 대기
// 4 재선포 유지, 주간 리셋 0
p.gold=5000;ds.outer.gateBroken=true;
ok(G.resetDemonSiege(p),'새 공성 선포');
ds=G.siegeState();
ok(ds.retaliation.gauge===3 && ds.retaliation.armed,'재선포 뒤 보복 게이지 유지(결정 ③)');
ok(ds.wings.east===false && ds.inner.cleared===false,'재선포는 공성 진척만 초기화');
ds.cycleWeek='1999-W01';ds=G.siegeState();
ok(ds.retaliation.gauge===0 && !ds.retaliation.armed && ds.retaliation.gates.length===0,'월요일 주간 리셋 → 0');
// 5 모든 날개 깬 뒤 → 서·북
for(const k of ['east','north','south','west'])ds.wings[k]=true;
ds.retaliation.gauge=2;G.addSiegeRetaliation(p,1);
ok(ds.retaliation.armed && ds.retaliation.gates.join()==='west,north','네 날개 다 깨면 서·북문');
// 6 내성+왕좌 첫 토벌로 3칸(날개 0~1)
ds.cycleWeek='1999-W02';ds=G.siegeState();
G.clearDemonInner(p,4);ok(ds.retaliation.gauge===1,'내성 +1');
G.clearDemonThrone(p,4,300);ok(ds.retaliation.armed && ds.retaliation.gauge===3,'왕좌 주간 첫 토벌 +2 → 대기');
ok(ds.retaliation.gates.every(g=>!ds.wings[g]),'안 깬 날개 문 우선');
// 7 저장 왕복
G.saveGame();const raw=JSON.parse(localStorage.getItem('red-potion-save-v1'));
ok(JSON.stringify(raw).includes('"retaliation"') && JSON.stringify(raw).includes('"trophies"'),'저장에 들어감');
G.loadGame();ds=G.siegeState();
ok(ds.retaliation.armed && ds.retaliation.gates.length===2,'불러오기 뒤 그대로');
// 8 평시 침공 -30%
const NCDefense=window.NCDefense || (load(root+'/js/nc_invasion.js'),load(root+'/js/nc_defense.js'),window.NCDefense);
const P={raid:null},st={defenseScore:999,attack:['east'],retaliation:false};
const full=NCDefense.startRaid(P,st,rng(1),null).total;
const weak=NCDefense.startRaid(P,st,rng(1),{east:true}).total;
ok(full===90 && weak===63,'정복한 날개 방면 90 → 63 ('+full+'→'+weak+')');
st.retaliation=true;
const rw=NCDefense.startRaid(P,st,rng(1),{east:true}).total,rf=NCDefense.startRaid(P,st,rng(1),null).total;
ok(rw===rf && rw===69,'보복 침공은 약화 없음(v2.48b부터 문당 68+대장 1) '+rw+'/'+rf);
print('v248a-retaliation-save 통과 · 단언 '+n+'개');
