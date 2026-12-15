// jsc tools/v234d-scout.js -- .
// v2.34d 디펜스 D-1: 정찰 보고(65% 징후 · 85% 확정 · 눈금 0~2단) · 북 울려 바로 부르기(70%+, 2초 뒤 출발, 골드·상자 +15%) · 장부 '밀린 수리 전부'
const root=arguments[0] || '.',dt=.05;
const rawRead=readFile;
globalThis.readFile=path=>{
  if(!path.endsWith('/js/game.js'))return rawRead(path);
  return rawRead(path).replace('  window.GAME = {','  window.Q={tickScout,siegeMonster,recordDefenseSummary,defenseStats,frontRules,castle};\n  window.GAME = {');
};
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
let w=enter(2),p=w.localActor,R=D.DEFENSE.scout;
p.gold=20000;
ok(w.basinStage>=2,'분지 2단계');
const camps=side=>w.fieldHorde.camps.filter(c=>c.side===side);
const capOf=c=>Q.frontRules.tiers[c.tier].cap;
const setRatio=(side,r)=>{for(const c of camps(side))c.pop=capOf(c)*(c===camps(side)[0]?r:.1);};
for(const side of ['east','west','north','south'])setRatio(side,.3);
// 1 조용할 땐 단계 0
let rep=G.scoutReports(w).find(r=>r.side==='east');
ok(rep && rep.stage===0 && !rep.canCall,'30% → 단계 0 '+rep?.text);
// 2 65% 징후 · 눈금 0단은 방위·덩치만
setRatio('east',.66);
rep=G.scoutReports(w).find(r=>r.side==='east');
ok(rep.stage===1 && rep.level===0 && /술렁임/.test(rep.text) && !/초/.test(rep.text) && !rep.canCall,'65% 징후 0단 '+rep.text);
Q.tickScout(w);
ok(camps('east')[0].scoutSaid===1,'징후 알림 한 번');
// 3 전초 망루 → 1단: 병종·예상 초
check(G.dispatch({type:'fortify',actorId:p.id,side:'east',target:'roadPost',key:'watchpost'}),'망루 건설');
rep=G.scoutReports(w).find(r=>r.side==='east');
ok(rep.level===1 && /\(\d+초\)/.test(rep.text) && rep.text.includes(rep.main),'망루 1단: 병종·초 '+rep.text);
// 4 85% 확정: 1단은 대략 마릿수, 판정은 2단부터
setRatio('east',.86);
rep=G.scoutReports(w).find(r=>r.side==='east');
ok(rep.stage===2 && /약\d+기/.test(rep.text) && !/방어충분|돌파위험/.test(rep.text) && rep.canCall,'85% 확정 1단 '+rep.text);
Q.tickScout(w);Q.tickScout(w);
ok(camps('east')[0].scoutSaid===2,'확정 알림');
// 5 70% 미만은 북 못 울림
setRatio('south',.6);
ok(G.dispatch({type:'castleDefense',actorId:p.id,op:'drum',side:'south'})!==true,'60%는 북 불가');
// 6 70%+ 북 → 2초 뒤 출발 · drum 표시 · 골드 +15%
setRatio('south',.72);
const sc=G.scoutReports(w).find(r=>r.side==='south');
ok(sc.canCall,'72% 북 가능');
ok(G.dispatch({type:'castleDefense',actorId:p.id,op:'drum',side:'south'})===true,'북 울림');
const camp=camps('south')[0],order=camp.queuedInvasion;
ok(order && order.drum && Math.abs(order.at-(w.t+R.callDelay))<1e-6 && order.kind==='overflow','2초 뒤 넘침 예약');
ok(!G.scoutReports(w).some(r=>r.side==='south'),'예약 뒤 그 문은 정찰 목록에서 빠짐(두 번 못 울림)');
ok(G.dispatch({type:'castleDefense',actorId:p.id,op:'drum',side:'south'})!==true,'두 번째 북 거절');
for(let i=0;i<120 && !w.sieges.some(s=>s.side==='south');i++)G.update(dt);
const sg=w.sieges.find(s=>s.side==='south');
ok(sg && sg.invasion.drum && sg.mons.length>0,'북 침공 출발 '+(sg&&sg.mons.length));
const m=sg.mons[0],plain=Q.siegeMonster(sg,m.kind,m.x,m.y);
ok(m.d.gold===Math.round(plain.d.gold*(1+R.earlyBonus)),'처치 골드 +15% '+m.d.gold+' vs '+plain.d.gold);
plain.dead=true;sg.mons.splice(sg.mons.indexOf(plain),1);
ok(camp.pop<capOf(camp)*.5,'거점 인구가 빠짐(넘침과 같음) '+(camp.pop/capOf(camp)).toFixed(2));
// 7 이기면 상자 골드 +15%
const wall=G.wallOf(1,w);wall.chests=[];wall.streak=0;wall.gates.south.hp=Math.round(G.gateMax(wall,'south')*.5);Q.defenseStats(sg).chest=false;   // v2.34l 연승 보너스가 안 붙는 조건(문 50%)
Q.recordDefenseSummary(w,sg,'win');
const ch=wall.chests.at(-1),tier=D.FRONT.threat[wall.gates.south.threat];
ok(ch && ch.drum && ch.gold===Math.round(tier.gold*(1+R.earlyBonus)),'상자 골드 +15% '+(ch&&ch.gold));
ok(/🥁\+15%/.test(w.lastDefenseLog[0]),'장부에 북 보너스 표시 '+w.lastDefenseLog[0]);
// 8 밀린 수리 전부: 성안에서만, 여러 곳을 한 번에
for(const s of w.sieges.slice())G.endSiege?.('clear',s,false);
w.sieges.length=0;
wall.gates.east.hp=Math.floor(G.gateMax(wall,'east')/2);wall.gates.west.hp=Math.floor(G.gateMax(wall,'west')/2);
p.x=200;p.y=200;
ok(G.repairAll()!==true,'성 밖에선 불가');
const t=Q.castle().town;p.x=(t.x0+t.x1)/2;p.y=(t.y0+t.y1)/2;
const g0=p.gold,r=G.repairAll();
ok(r===true && wall.gates.east.repair>0 && wall.gates.west.repair>0 && p.gold<g0,'성안 일괄 수리 '+r);
ok(G.repairAll()!==true,'다 맡긴 뒤엔 맡길 수리 없음');
// v2.34f 코덱스 9·10: 공성 중엔 금지 · 무너진 외문+내문은 한 번만 낸다
const inner=wall.innerGates.north,gN=wall.gates.north;
for(const j of G.repairJobs())if(j.state.repair)j.state.repair=0;
for(const j of G.repairJobs())if(j.key!=='north' && j.key!=='inner-north')j.state.hp=j.max;
gN.hp=0;gN.repair=0;inner.hp=0;inner.repair=0;
const fake={side:'south',mons:[{dead:false}],floods:[]};w.sieges.push(fake);
ok(G.repairAll()!==true,'성 밖 공성 중 일괄 수리 금지');
w.sieges.splice(w.sieges.indexOf(fake),1);
const jobN=G.repairJobs().find(j=>j.key==='north'),g1=p.gold;
ok(G.repairAll()===true && p.gold===g1-jobN.cost && inner.repair>0,'외문+내문 한 번만 '+(g1-p.gold)+' vs '+jobN.cost);
// 9 색 규칙: 정찰 카드·CSS에 빨강·진한 주황 없음
const ui=readFile(root+'/js/ui.js'),card=ui.slice(ui.indexOf('const renderScoutCard'),ui.indexOf("const bodyEl=$('defense-sheet-body');"));
const css=readFile(root+'/css/style.css'),cssD=css.slice(css.indexOf('/* v2.34d'));
ok(!/#(f00|ff0000|e0[0-4]|ff3|d22|c00|ff4|ff5[0-9a-f]{3}|ff6[0-4]|ff8|ff9[0-9a-f]{2}3|e6[0-4])/i.test(card+cssD),'D-1 화면 빨강·주황 없음');
print('v234d-scout 통과 · 단언 '+n+'개');
