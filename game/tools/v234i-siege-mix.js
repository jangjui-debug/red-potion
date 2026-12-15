// game/ 안에서 jsc tools/v234i-siege-mix.js -- .
// v2.34i 공성 AI 4회차: 방면 × 위협 ★ 편성표 · 위협 ★ · 특수병 수 · 분대 성향 · 미끼 · 2파 · 최소 무리 미달
const root=arguments[0] || '.';
const rawRead=readFile;
globalThis.readFile=path=>{
  if(!path.endsWith('/js/game.js'))return rawRead(path);
  return rawRead(path).replace('  window.GAME = {','  window.Q={deployInvasion,planInvasion,squadScore,frontRules,castle};\n  window.GAME = {');
};
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
const MX=D.SIEGE_MIX,SIDES=['east','west','south','north'];
// 1 16칸 무결성 · ★ 오름차순 · 특수병 합 ≤ 최소 무리 30% · 확률·지연·비율 범위 · 성향 ±18
for(const side of SIDES){
  ok(MX[side].length===4,side+' 4칸');
  MX[side].forEach((c,t)=>{
    const sum=Object.values(c.specials).reduce((a,b)=>a+b,0);
    ok(c.min===[20,24,30,40][t] && sum>0 && sum<=c.min*.3,side+'★'+t+' 특수병 '+sum+'/'+c.min);
    ok(Object.keys(c.specials).every(k=>['ram','banner','ladder','sapper','catapult'].includes(k)),side+' 특수병 키');
    ok(Object.values(c.bias).every(v=>Math.abs(v)<=18) && Object.keys(c.bias).every(k=>D.SIEGE_PLANS.names[k]),side+' 성향 키·범위');
    ok(c.decoy>=0 && c.decoy<=1 && c.wave2.chance>=0 && c.wave2.chance<=1 && c.wave2.delay>=12 && c.wave2.ratio>=.35 && c.wave2.ratio<=.7,side+' 확률 범위');
    if(t)ok(sum>=Object.values(MX[side][t-1].specials).reduce((a,b)=>a+b,0),side+' 특수병 단조');
  });
}
// 2 위협 ★: 24·40·60
ok(G.siegeThreat(16)===0 && G.siegeThreat(24)===1 && G.siegeThreat(48)===2 && G.siegeThreat(72)===3,'★ 경계');
ok(G.mixCell('east',16)===null && G.mixCell('east',24)===MX.east[1] && G.mixCell('north',72)===MX.north[3],'칸 고르기');
// 3 실제 침공: 서(오크) ★2(48기) → 충차 2 · 깃발 2 · 투석기 1, 표 성향 기록
let w=enter(2),p=w.localActor;
const camp=side=>w.fieldHorde.camps.filter(c=>c.side===side).sort((a,b)=>b.pop-a.pop)[0];
function invade(side,count,rng){
  for(const s of [...w.sieges])G.endSiege?.('clear',s);
  const c=camp(side);w.rng=()=>rng;
  Q.planInvasion(w,c,'overflow',count,0);c.queuedInvasion.at=w.t;
  Q.deployInvasion(w,c,null);
  return w.sieges.find(s=>s.side===side);
}
let sg=invade('west',48,.99);
ok(sg && sg.invasion.mix?.threat===2 && sg.invasion.mix.cell,'서 ★2 기록 '+JSON.stringify(sg?.invasion.mix));
const cnt=k=>sg.mons.filter(m=>!m.dead && m.special===k).length;
ok(cnt('ram')===2 && cnt('banner')===2 && cnt('catapult')===1 && cnt('ladder')===0,'서 ★2 특수병 '+['ram','banner','catapult','ladder'].map(cnt));
ok(!sg.invasion.wave2 && sg.mons.length===48,'rng .99 → 2파 없음, 48기 한 번에');
// 4 성향: 서 ★2는 GATE_RUSH +15 → 같은 조건에서 동 ★2(-10)보다 25 높다
const q={cls:'heavy',plan:'GATE_RUSH',target:'west',side:'west',breaker:false};
const vW=Q.squadScore(q,{plan:'GATE_RUSH',target:'west'},sg,w);
const fake={...sg,side:'west',invasion:{...sg.invasion,mix:{threat:2,cell:true}},mons:[]};
const vNo=Q.squadScore(q,{plan:'GATE_RUSH',target:'west'},{...fake,invasion:{...fake.invasion,mix:{threat:2,cell:false}}},w);
ok(Math.abs(vW-vNo-15)<1e-9,'서 ★2 정면 돌파 +15 '+vW+' vs '+vNo);
// 5 동(고블린) ★3(72기) · rng 0 → 사다리 4 · 땅굴 3 · 깃발 1 · 투석기 1 · 미끼 · 2파(55% = 40기 보류, 15초)
sg=invade('east',72,0);
const c5=k=>sg.mons.filter(m=>!m.dead && m.special===k).length;
ok(c5('ladder')===4 && c5('sapper')===3 && c5('banner')===1 && c5('catapult')===1,'동 ★3 특수병 '+['ladder','sapper','banner','catapult'].map(c5));
ok(sg.mons.some(m=>m.decoy),'동 ★3 미끼');
ok(sg.invasion.wave2 && sg.invasion.wave2.count===40 && sg.mons.length===32 && sg.invasion.remaining===40 && sg.invasion.waveWait===15,'2파 보류 '+JSON.stringify(sg.invasion.wave2)+' '+sg.mons.length+' '+sg.invasion.remaining);
Q.deployInvasion(w,w.strongholds[sg.invasion.source],sg);
ok(sg.mons.length===72 && sg.invasion.remaining===0 && sg.invasion.wave2.said,'2파 투입 '+sg.mons.length);
// 6 최소 무리 미달(16기 · 복수 침공) → 특수병·미끼 없음
sg=invade('south',16,0);
ok(sg && !sg.mons.some(m=>m.special || m.decoy) && sg.invasion.mix?.threat===0 && !sg.invasion.mix.cell,'16기 → 일반 병사만');
// 7 정찰 2단계 이상이면 위협 ★ 표시
ok(/위협 ★/.test(readFile(root+'/js/game.js')),'정찰 줄에 위협 ★');
print('v234i-siege-mix 통과 · 단언 '+n+'개');
