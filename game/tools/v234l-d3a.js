// jsc tools/v234l-d3a.js -- .
// v2.34l 디펜스 D-3 1부: 정찰 3단(65%부터 정확 마릿수·★·특수병 종류·2파 확률) · 철벽 연승(+1/유지/-1/절반/0, 상자 +4%/단, 저장)
const root=arguments[0] || '.';
const rawRead=readFile;
globalThis.readFile=path=>{
  if(!path.endsWith('/js/game.js'))return rawRead(path);
  return rawRead(path).replace('  function scoutLevel(w,side){','  function scoutLevel(w,side){if(window.__lv)return window.__lv(side);   // 검사: 수비 인원 대신 눈금 고정\n')
    .replace('  window.GAME = {','  window.Q={frontRules,recordDefenseSummary,defenseStats,makeFront};\n  window.GAME = {');
};
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
let w=enter(2),p=w.localActor;p.gold=20000;
const camps=side=>w.fieldHorde.camps.filter(c=>c.side===side);
const capOf=c=>Q.frontRules.tiers[c.tier].cap;
const setRatio=(side,r)=>{for(const c of camps(side))c.pop=capOf(c)*(c===camps(side)[0]?r:.1);};
for(const side of ['east','west','north','south'])setRatio(side,.3);
// 1 진짜 눈금: 망루+수비 0명 = 1단 (3단 조건 아님)
G.dispatch({type:'fortify',actorId:p.id,side:'east',target:'roadPost',key:'watchpost'});
setRatio('east',.7);
{const r0=G.scoutReports(w).find(r=>r.side==='east');ok(r0 && r0.level===1,'망루만 = 1단 '+JSON.stringify(r0 && [r0.level,r0.stage,r0.text]));}
// 2 3단: 65%(징후)에 정확한 마릿수·★·특수병 종류·2파 확률
window.__lv=side=>side==='east'?3:0;
let r=G.scoutReports(w).find(x=>x.side==='east');
const cell=G.mixCell('east',r.count);
ok(r.stage===1 && new RegExp(r.count+'기').test(r.text) && /★\d/.test(r.text),'3단 65% 정확 마릿수·★ '+r.text);
ok(r.intel && (!cell || /2파 \d+%/.test(r.intel)) && (!cell || Object.entries(cell.specials).every(([k,v])=>!v || r.intel.includes(String(v)))),'3단 특수병·2파 '+r.intel);
window.__lv=side=>side==='east'?2:0;
r=G.scoutReports(w).find(x=>x.side==='east');
ok(!r.intel && !new RegExp(' '+r.count+'기').test(r.text),'2단 65%엔 특수병·정확 마릿수 없음 '+r.text);
window.__lv=null;
// 3 철벽 연승
const wall=G.wallOf(1,w),K=D.DEFENSE.streak;
function fight(side,pct,how='win',extra={}){
  const sg=Q.makeFront(side);Object.assign(sg,extra);
  wall.gates[side].hp=Math.round(G.gateMax(wall,side)*pct);
  Q.defenseStats(sg).chest=false;
  Q.recordDefenseSummary(w,sg,how);
  w.sieges.splice(w.sieges.indexOf(sg),1);
  return w.lastDefenseLog[0];
}
wall.streak=0;wall.chests=[];
let t=fight('east',.9);
ok(wall.streak===1 && /철벽 1연승/.test(t),'70%↑ 승 → 1연승 '+t);
const base=wall.chests.at(-1);
fight('east',.95);fight('east',.8);
ok(wall.streak===3,'3연승');
const ch3=wall.chests.at(-1);
ok(ch3.streak===3,'상자에 연승 표시');
fight('east',.5);
ok(wall.streak===3,'30~69% 승 → 유지');
t=fight('east',.2);
ok(wall.streak===2 && /연승 3→2/.test(t),'30% 미만 승 → -1 '+t);
for(let i=0;i<6;i++)fight('south',1);
ok(wall.streak===K.max,'상한 5');
w.lastStand={active:false,timed:true,sides:[]};fight('south',.9,'lastStandWin');
ok(wall.streak===2,'결사항전 승리 → 절반');
fight('south',0,'lose',{invaded:true});
ok(wall.streak===1,'외성 돌파 패배 → -1');
fight('south',0,'lose',{sanctumFallen:true,invaded:true});
ok(wall.streak===0,'내성 함락 → 0');
// 4 상자 보너스 +4%/단 (같은 위협 상자 비교)
wall.streak=4;wall.chests=[];Math.random=()=>.5;w.rng=()=>.5;
fight('west',.9);
const c5=wall.chests.at(-1);
wall.streak=0;wall.chests=[];w.rng=()=>.5;
const sg0=Q.makeFront('west');wall.gates.west.hp=G.gateMax(wall,'west')*.5;Q.defenseStats(sg0).chest=false;Q.recordDefenseSummary(w,sg0,'win');w.sieges.splice(w.sieges.indexOf(sg0),1);
const c0=wall.chests.at(-1);
ok(c5.streak===5 && c5.gold===Math.round(c0.gold*(1+K.chestPer*5)),'5연승 상자 골드 +20% '+c5.gold+' vs '+c0.gold);
// 5 저장 유지 · 물약 손실 없음 규칙(텍스트)
wall.streak=3;G.saveGame();G.loadGame();
ok(G.wallOf(1,G.S.world).streak===3,'연승 저장 유지');
print('v234l-d3a 통과 · 단언 '+n+'개');
