// game/에서 jsc tools/v112-fortify.js -- .
const root = arguments[0] || '.';
const originalLoad = load;
globalThis.load = path => {
  if (!path.endsWith('/game.js')) return originalLoad(path);
  (0,eval)(readFile(path).replace('  window.GAME = {',
    '  window.fortTest = {applyWedgeFunnel, fortifiedHit, chooseFacility, siegeStep, wedgePoints, facilityHit, areaFacilityHit, defenseTarget, pfAllow};\n  window.GAME = {'));
};
load(root+'/tools/headless-engine.js');
DATA.DEFENSE.matchup.on = false;   // v2.34g: 이 검사는 포대 자체 수치(정확한 피해·범위)를 잰다. 포대×적 상성은 tools/v234g-matchup.js가 따로 검사
function check(ok, message) { if (!ok) throw Error(message); }
function fresh() {
  Math.random = rng(112);
  GAME.newGame('knight'); GAME.unlockStage(2,true);
  const p = GAME.S.p;
  p.lv = 5; p.gold = 2000; p.x = p.y = DATA.FIELD1.center; GAME.S.mons.length = 0;
  return p;
}
const gate = {gateModSide:'east'}, outside = {outworkSide:'east'};
function checkFortifyRules() {
  let p = fresh(), w = GAME.wallOf(), g = w.gates.east;
  check(!GAME.fortifyAction({gateModSide:'outside'},'bar') && GAME.pilotSide('west'), '4방면만 허용');
  check(fortTest.wedgePoints('east').every((p,i)=>p.x===(DATA.FIELD1.center+21.6) && Math.abs(p.y-[(DATA.FIELD1.center-2.25),(DATA.FIELD1.center+2.25)][i])<1e-8),'목책 좌표');
  GAME.S.siegeSelection = outside;
  fortTest.chooseFacility('wedge');
  check(!g.outwork && p.gold===2000,'첫 탭 미리보기');
  fortTest.chooseFacility('wedge');
  check(g.outwork?.hp===360 && p.gold===1890,'둘째 탭 설치');
  const sg = GAME.startSiege([['goblin',(DATA.FIELD1.center+21),(DATA.FIELD1.center+2)]],{side:'east',test:false}), m = sg.mons[0];
  fortTest.applyWedgeFunnel(m,.05);
  check(Math.abs(m.y-(DATA.FIELD1.center+2-DATA.FORTIFY.outworks.wedge.slideSpeed*.05))<1e-8 && g.outwork.hp===358,'중심선 유도·접촉 마모');
  fortTest.applyWedgeFunnel(m,.05);
  check(g.outwork.hp===358,'접촉 간격');
  check(fortTest.fortifiedHit(g,m,20,false)===16 && g.outwork.hp===354,'20% 분담');
  g.outwork.hp=1;
  check(fortTest.fortifiedHit(g,m,20,false)===19 && g.outwork.hp===0,'완파');
  const last=m.y; fortTest.applyWedgeFunnel(m,.05);
  check(last===m.y && fortTest.fortifiedHit(g,m,20,false)===20,'잔해 효과 종료');
  check(!GAME.fortifyAction(outside,'mend'),'목책 분담 피격 직후 수리 잠금');
  g.buildLock=0;
  const gold=p.gold;
  check(GAME.fortifyAction(outside,'mend') && p.gold===gold-30 && g.outwork.hp===360,'완파 수리');
  check(GAME.fortifyAction(gate,'bar') && g.hp===522 && GAME.gateMax(w)===360 && GAME.gateDefOf(w,'east')===3,'빗장 내구·방어');
  check(GAME.fortifyAction(gate,'spike') && g.hp===360 && GAME.gateDefOf(w,'east')===2,'가시 교체');
  g.hp=0; check(!GAME.fortifyAction(gate,'bar'),'파손 교체 금지');
  g.hp=360; m.hp=2; m.floodRole='captain';
  fortTest.fortifiedHit(g,m,20,true); check(m.hp===1 && !m.dead,'대장 반사 하한');
  m.x=(DATA.FIELD1.center+19.8); m.y=DATA.FIELD1.center; m.hp=50;
  fortTest.siegeStep(m,.05);
  check(m.hp===50-DATA.FORTIFY.gateMods.spike.spikeTickDmg,'문턱 가시 첫 피해');
  GAME.S.t+=DATA.FORTIFY.gateMods.spike.spikeTickCd-.01;
  fortTest.siegeStep(m,.05);
  check(m.hp===50-DATA.FORTIFY.gateMods.spike.spikeTickDmg,'같은 적 가시 대기');
  GAME.S.t+=.02;
  fortTest.siegeStep(m,.05);
  check(m.hp===50-2*DATA.FORTIFY.gateMods.spike.spikeTickDmg,'문턱 가시 재발동');
  fortTest.areaFacilityHit(m,30,{});
  fortTest.facilityHit(m,30);
  check(m.hp===1 && !m.dead && !fortTest.defenseTarget([m],m.x,m.y,2),'시설 피해 하한과 표적 해제');
  m.flood=true; m.floodRole='grunt'; m.hp=100; g.outwork.hp=0;
  const reflected=Math.min(34,Math.max(10,Math.round(m.d.atk*.55)));
  check(fortTest.fortifiedHit(g,m,20,false)===15 && m.hp===100-reflected,'가시 반사와 졸개 성문 피해 경감');
  GAME.endSiege('retreat',sg);
  g.buildLock=0;
  check(GAME.fortifyAction(gate,'bar'),'빗장 재설치');
  check(GAME.caveFlood('cave'),'범람 열기');
  GAME.update(.05);
  const wave=GAME.S.sieges.find(s=>s.side==='east');
  check(!GAME.fortifyAction(outside,'clear') && !GAME.fortifyAction(gate,'strip'),'범람 공사 잠금');
  // 실제 범람 객체에 성문을 공격할 대장 하나를 배치한다.
  const attacker=m;
  Object.assign(attacker,{siege:wave, dead:false, elite:true, flood:true, floodRole:'captain',
    gathering:false, siegePath:[], x:(DATA.FIELD1.center+19.65),y:DATA.FIELD1.center,structureCd:0, hp:100, max:100});
  wave.mons.push(attacker); GAME.S.mons.push(attacker);
  g.outwork.hp=0;
  fortTest.siegeStep(attacker,.05);
  const raw=Math.round(DATA.FRONT.floodCaptainStrike.east*DATA.FRONT.formation.east.gateStrike);
  check(g.hp===522-Math.round(raw*.5) && attacker.barHalved,'대장 첫 강타 반감');
  check(fortTest.fortifiedHit(g,attacker,196,true)===196,'개체별 1회');
  check(fortTest.fortifiedHit(g,attacker,100,false)===69,'빗장 방어 차감 후 상시 감쇄');
  g.outwork.hp=184;
  GAME.saveGame(); check(GAME.readSave().v===16 && GAME.loadGame(),'저장 왕복');
  g=GAME.wallOf().gates.east;
  check(g.mod==='bar' && g.hp===522-Math.round(raw*.5) && g.outwork.hp===184 && GAME.S.sieges.some(s=>s.mons.some(m=>m.barHalved)), '범람 중 무장 복원');
  const save=GAME.readSave(); save.v=14;
  Object.assign(save.walls[1].gates.east,{hp:127,mod:'unknown',outwork:{t:'old'}});
  delete save.walls[1].gates.west.mod;
  localStorage.setItem('red-potion-save-v1',JSON.stringify(save)); check(GAME.loadGame(),'v14 불러오기');
  g=GAME.wallOf().gates.east; check(g.hp===127 && g.mod===null && g.outwork===null,'구버전 내구 보존');
  p=fresh(); w=GAME.wallOf(); g=w.gates.east;
  GAME.fortifyAction(gate,'spike');
  const squad=GAME.startSiege(Array.from({length:4},(_,i)=>['goblin',(DATA.FIELD1.center+19.65),(DATA.FIELD1.center-0.3)+.2*i]),{side:'east',test:false});
  for(let i=0;i<2400 && g.hp && squad.mons.every(m=>!m.dead);i++)
    for(const goblin of squad.mons) if(!goblin.dead) fortTest.siegeStep(goblin,.05);
  check(g.hp>0 && squad.mons.some(m=>m.dead) && !p.xp && !p.kills,'일반 출격 가시 단독 처치');
  p=fresh(); w=GAME.wallOf(); p.bossWinCur=true; p.tokens=6; p.inv.jelly=6; p.inv.fang=11;
  check(GAME.wallUpgrade() && w.lv===2 && p.inv.jelly===0 && p.inv.fang===7,'목재 단계 재료');
  check(!GAME.wallUpgrade() && p.gold===1900 && p.tokens===4,'강화 실패 시 재료 보존');
  p.inv.fang=8; check(GAME.wallUpgrade() && w.lv===3 && p.tokens===0,'3단계');
  p.res={essence:16,ore:18}; p.gold=1290; check(GAME.wallUpgrade() && GAME.wallUpgrade() && !p.gold && !p.res.ore && !p.res.essence,'4·5단계 탑 재화');
}
checkFortifyRules();
const actors = Array.from({length:9}, () => ({}));
check(actors.filter(fortTest.pfAllow).length===8,'야외 길찾기 예산');
GAME.S.t+=.05;
check(actors.slice(0,8).filter(fortTest.pfAllow).length===7 && fortTest.pfAllow(actors[8]),'대기 개체 다음 프레임 우선');
print('v1.12 무장 설치·교체·파손·수리·반격·첫 강타·구버전 및 범람 저장 통과');
