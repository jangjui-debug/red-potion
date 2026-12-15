// game/ 안에서 jsc tools/v056-facility.js -- .
const root = arguments[0] || '.';
const original = load;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return original(path);
  const entry = '  window.GAME = {';
  (0, eval)(readFile(path).replace(entry, `  window.fixture = { castle, oilThreshold, beginOutbreak, updateSiege, updateFacilities,
    heatBurst, newSwing, chooseFacility, facilityActions, drawFacilityGround, drawSiegeShots, drawDefenses, fx };
` + entry));
};
load(root + '/tools/headless-engine.js');
DATA.DEFENSE.matchup.on = false;   // v2.34g: 이 검사는 포대 자체 수치(정확한 피해·범위)를 잰다. 포대×적 상성은 tools/v234g-matchup.js가 따로 검사
globalThis.load = original;
const F = fixture, D = DATA.DEFENSE, key = 'red-potion-save-v1';
function check(ok, why) { if (!ok) throw Error(why); }
const near = (a,b) => Math.abs(a-b) < 1e-6;
function field() {
  Math.random = rng(56);
  GAME.newGame('knight'); GAME.unlockStage(2, true);
  GAME.S.mons = [];
  GAME.S.p.gold = 30000;
  GAME.S.p.chain = false;
  return GAME.S.p;
}
function build(i,type,lv) {
  for (let n=0; n<lv; n++) check(GAME.defBuild(i,type), type+' 설치·승급');
  return GAME.defsOf()[i];
}
function troops(list) {
  const front = GAME.startSiege(list, { side: 'east', test: false });
  check(front, '시험 전선');
  for (const m of front.mons) m.hp = m.max = 3000;
  return front.mons.slice();
}
function advance(seconds) {
  for (let n=0; n<Math.round(seconds*20); n++) {
    GAME.S.t += .05; F.updateSiege(.05);
  }
}
const damage = m => m.max-m.hp;
for (let lv=1; lv<=3; lv++) {
  field();
  const g = F.oilThreshold('east');
  check(!GAME.defBuild(0,'oil'), '망루에서 문턱에 붓기 금지');
  const [a,b,c] = troops([0,1.59,1.61].map(r => ['goblin',g.x+r,g.y]));
  build(4,'oil',lv);
  advance(.45);
  check(!GAME.S.siegeDefense.oil?.east && GAME.S.siegeDefense.shots.some(s => s.kind==='steam'), '0.5초 김 예고');
  F.drawSiegeShots(); advance(.05); F.drawFacilityGround();
  check(near(GAME.S.siegeDefense.oil.east.left,3), '문턱에 기름');
  advance(.95); check(!damage(a), '첫 초 이전 피해');
  advance(.05); check(damage(a)===D.oil.dmg[lv-1], '기름 첫 틱');
  advance(2);
  check(damage(a)===3*D.oil.dmg[lv-1] && damage(b)===damage(a) && !damage(c) && !GAME.S.siegeDefense.oil?.east,'기름 범위·총 3틱');
  advance(10.5); check(!GAME.S.siegeDefense.shots.length, '14초 전 재사용 금지');
  advance(.05); check(GAME.S.siegeDefense.shots.some(s => s.kind==='steam'), '14초 재사용');
}
for (let lv=1; lv<=3; lv++) {
  field(); const s = F.castle().slots[4];
  const [large,captain,edge,wide,fourth,far,back] = troops([
    ['ogre',s.x+1,s.y],['goblin',s.x+3,s.y],['goblin',s.x+8,s.y+.39],
    ['goblin',s.x+2,s.y+.41],['goblin',s.x+8,s.y],['goblin',s.x+8.01,s.y],['goblin',s.x-1,s.y]]);
  captain.elite = true; build(4,'ballista',lv);
  advance(.05); const d = D.ballista.dmg[lv-1];
  check(damage(large)===d*1.5 && damage(captain)===d*1.5 && damage(edge)===d &&
    [wide,fourth,far,back].every(m => !damage(m)), '쇠뇌 대형·대장·반폭·사거리·관통 3명');
  F.drawSiegeShots(); advance(2.95); check(damage(edge)===d,'쇠뇌 조기 재발사');
  advance(.05); check(damage(edge)===2*d,'쇠뇌 3초');
}
for (let lv=1; lv<=3; lv++) {
  const p = field(), s = F.castle().slots[4], df = build(4,'herb',lv);
  Object.assign(p,{ x:s.x+3, y:s.y, maxhp:1000, chainRest:1e6 });
  p.depot = {red:52,orange:0};
  function gulp(kind,auto,bonus) {
    // v1.14 솥 증폭은 즉시분과 예약된 잔열의 합으로 검사한다.
    GAME.S.t+=.6; p.hotTicks=[]; p.hp=100; p.inv[kind]=10;
    check(GAME.drink(kind,auto) && near(p.hp+p.hotTicks.reduce((sum,t)=>sum+t.hp,0),100+GAME.potHeal(kind)*(1+bonus)), '회복량 '+kind+' '+bonus);
  }
  gulp('red',false,0); check(!df.on && GAME.defToggle(4),'기본 꺼짐');
  for (const k of ['red','orange']) gulp(k,false,D.herb.bonus[lv-1]);
  gulp('red',true,0);
  p.x+=.01; gulp('orange',false,0); p.x-=.01;
  F.updateFacilities(3.95); check(p.depot.red===52,'4초 이전 재고');
  F.updateFacilities(.05); check(p.depot.red===51,'4초 한 병');
  F.updateFacilities(4); check(p.depot.red===50,'창고 잠금선 도달');
  F.updateFacilities(4); gulp('red',false,0); check(p.depot.red===50,'창고 비축 하드락');
  p.depot.red=60; df.hp=0; F.updateFacilities(4); gulp('red',false,0);
  check(p.depot.red===60,'고장 중 연료 정지');
  check(GAME.defToggle(4) && !df.on,'수동 끄기');
}
{
  const p=field(), s=F.castle().slots[4];
  build(4,'herb',1); build(0,'herb',1); GAME.defToggle(4); GAME.defToggle(0);
  Object.assign(p,{x:s.x,y:s.y}); GAME.depotOf().red=51;
  F.updateFacilities(4);
  check(p.depot.red===50 && !GAME.herbBonus(),'두 솥이 같은 프레임에 마지막 비축병을 쓰지 않음');
  p.depot.red=52;
  check(near(GAME.herbBonus(),.1),'비축 보충 후 수동 켜짐 설정 복귀');
}
for (let lv=1; lv<=3; lv++) {
  field(); const g = F.castle().gates.east, T = D.saw;
  const points = Array.from({length:29}, () => ['goblin',g.x+2,g.y]);
  points.push(['goblin',g.x+6.01,g.y],['goblin',g.x-.1,g.y],
    ['goblin',g.x+5,g.y+T.radius+.01],['goblin',g.x+10+T.blast-.01,g.y],['goblin',g.x+10+T.blast+.01,g.y]);
  const ms = troops(points); build(4,'saw',lv);
  // Outside the blade corridor but inside the trigger radius. Exclude it from the initial count.
  ms[31].x=g.x+7;
  advance(.05); check(!GAME.S.siegeDefense.shots.length,'29명·뒤쪽·6칸 밖 발사 금지');
  ms[29].x=g.x+6; advance(.05);
  const sh=GAME.S.siegeDefense.shots.find(s => s.kind==='saw');
  check(sh && !damage(ms[0]),'30명·6칸 경계 발동');
  advance(.25); check(damage(ms[0])===T.dmg[lv-1],'톱날 첫 접촉');
  advance(.25); check(damage(ms[0])===T.dmg[lv-1],'0.3초 이내 중복 피해');
  ms[0].x=g.x+.6*T.speed; advance(.05); check(damage(ms[0])===2*T.dmg[lv-1],'0.3초 간격');
  for (let i=0; i<12; i++) { ms[0].x=g.x+sh.t*T.speed; advance(.05); }
  check(damage(ms[0])===3*T.dmg[lv-1],'움직이는 적도 최대 3회');
  advance(1.4); F.drawSiegeShots();
  check(sh.hit && damage(ms[32])===T.dmg[lv-1] && !damage(ms[31]) && !damage(ms[33]),'10칸 종점 폭발·폭 밖');
  advance(19.3); check(!GAME.S.siegeDefense.shots.length,'22초 전 재발사 금지');
  advance(.15); check(GAME.S.siegeDefense.shots.some(s=>s.kind==='saw'),'22초 재발사');
}
print('신규 4종 1~3단계 · 간격·경계·대상·창고 잠금·고장 통과');
for (const source of ['arrow','heat']) {
  const p=field(), g=F.oilThreshold('east'), [m] = troops([['ogre',g.x,g.y]]);
  build(4,'oil',1); advance(.5);
  const pool=GAME.S.siegeDefense.oil.east;
  if (source==='arrow') {
    build(5,'archer',2); advance(.05); check(!pool.fire,'2단 화살은 점화하지 않음');
    m.x+=2; build(5,'archer',1); advance(.05); check(!pool.fire,'기름 밖 불화살');
    m.x=g.x; GAME.S.siegeDefense.defCd[5]=0; advance(.05);
  } else {
    p.y=g.y; p.x=g.x+DATA.BURST.radius+D.oil.range+.02; F.heatBurst(p,m,F.newSwing());
    check(!pool.fire,'열기 폭발 두 원의 교차 범위 밖');
    p.x-=.04; F.heatBurst(p,m,F.newSwing());
  }
  check(pool.fire && near(pool.left,5),'5초 점화 '+source);
  if (source==='arrow') GAME.defRemove(5);
  m.burnTicks=0; const hp=m.hp;
  advance(1); check(m.hp===hp-2*D.oil.dmg[0],'화염 2배 피해');
  p.x=g.x+2; p.y=g.y; F.heatBurst(p,m,F.newSwing());
  check(near(pool.left,4),'두 번째 점화 금지');
  const before = m.hp; advance(4);
  check(!GAME.S.siegeDefense.oil?.east && near(before-m.hp,8*D.oil.dmg[0]),'화염 총 5틱 뒤 소멸');
}
for (const type of ['oil','ballista','saw']) {
  const p=field(), g=F.oilThreshold('east');
  const mobs=troops(Array.from({length:type==='saw' ? D.saw.count : 1},()=>['goblin',g.x,g.y]));
  for (const m of mobs) m.hp=1;
  const df=build(4,type,1), before=[p.xp,p.kills,p.gold,GAME.drops.length];
  df.hp=0; F.updateFacilities(DATA.FRONT.facilityDown-.05); advance(.05);
  check(!mobs.some(m=>m.dead),type+' 고장 중 발동 금지');
  F.updateFacilities(.06); check(df.hp===Math.ceil(D.hp[0]*DATA.FRONT.facilityRestart),type+' 자동 복구');
  advance(type==='oil' ? 1.55 : .05);
  check(mobs.every(m=>m.dead) && p.xp===before[0] && p.kills===before[1] && p.gold===before[2] && GAME.drops.length===before[3],
    type+' 실제 전리품 허용 적 시설 단독 처치 보상 0');
}
{
  const p=field(), s=F.castle().slots[4];
  const select=()=>GAME.S.siegeSelection={slot:4,...s,side:undefined,lift:s.top+10};
  select(); const gold=p.gold;
  check(F.facilityActions(4).length===6,'빈 자리 여섯 선택');
  F.chooseFacility('oil'); F.chooseFacility('herb');
  check(!GAME.defsOf()[4] && gold===p.gold,'미리보기·다른 아이콘 무과금');
  F.chooseFacility('herb'); check(GAME.defsOf()[4].lv===1 && p.gold===gold-90,'같은 아이콘 설치 확정');
  for (const action of ['toggle','herb','herb']) {
    select(); F.chooseFacility(action); F.chooseFacility(action);
  }
  GAME.saveGame(); check(GAME.readSave().v===16 && GAME.loadGame(),'v16 저장');
  const df=GAME.defsOf()[4];
  check(df.on && df.lv===3 && df.t==='herb','강화 후 켜짐 저장 왕복');
  df.hp=0; const hero=GAME.S.p; hero.x=s.x; hero.y=s.y;
  check(GAME.facilityRepair(4) && df.hp===D.hp[2],'근접 유료 수리');
  select(); F.chooseFacility('remove'); check(GAME.defsOf()[4],'철거 확인 전 유지');
  F.chooseFacility('remove'); check(!GAME.defsOf()[4] && GAME.loadGame() && !GAME.defsOf()[4],'철거 저장 왕복');
  const old=GAME.readSave(); old.v=8;
  old.walls[1].defs=[{t:'archer',lv:3,hp:0,down:7},null,{t:'catapult',lv:2,hp:44}];
  localStorage.setItem(key,JSON.stringify(old));
  check(GAME.loadGame(),'v8 불러오기'); const ds=GAME.defsOf();
  check(ds.length===16 && ds[0].down===7 && ds[2].hp===44 && ds[2].lv===2 && ds.slice(3).every(slot=>slot===null),'v8 위치·고장·내구도 이행');
  GAME.saveGame(); check(GAME.readSave().v===16,'이행 저장');
}
{
  field(); F.beginOutbreak('watch'); GAME.saveGame();
  const old=GAME.readSave(); old.v=8;
  delete old.sieges[0].outbreak.screen;
  localStorage.setItem(key,JSON.stringify(old)); check(GAME.loadGame(),'진행 중 v8 범람 복원');
  check(!GAME.S.sieges[0].outbreak.screen,'v8 진행 중 대형 보존');
  field(); F.beginOutbreak('watch'); GAME.saveGame(); GAME.loadGame();
  check(GAME.S.sieges[0].outbreak.screen.share===D.screen.south.share,'v9 새 범람 대형 왕복');
}
{
  field();
  const cap=DATA.FEEL.react.sparkMax, draw=context.fillRect;
  const shots=GAME.S.siegeDefense.shots;
  for (let i=0; i<8; i++) shots.push({kind:'saw',t:2.6,life:2.5,fx:80,fy:80,dx:1,dy:0,hit:true});
  for (const budget of [0,2]) {
    DATA.FEEL.react.sparkMax=budget;
    let arms=0;
    context.fillRect=()=>{ if (context.fillStyle==='#e7a155') arms++; };
    F.drawSiegeShots(); check(arms===budget*2,'톱날 종점 불꽃 예산 '+budget);
  }
  DATA.FEEL.react.sparkMax=cap; context.fillRect=draw;
}
{
  const stub=UI;
  original(root+'/js/ui.js');
  const real=UI; globalThis.UI=stub;
  field();
  for (const type of D.types) {
    const button={dataset:{wall:'build:'+type}};
    check(real.wallClick({target:{closest:()=>button}}) && GAME.defsOf()[4].t===type,'관리소 설치 '+type);
    const html=document.getElementById('wall-box').innerHTML;
    check(D.types.every(t=>html.includes('data-wall="build:'+t+'"')) && D.slots.length===16 && D.slots.every(name=>html.includes(name)),'관리소 16자리·6종 가격표');
  }
  globalThis.UI=real;
  for (const [w,h] of [[320,568],[360,740],[390,844],[568,320],[667,375],[844,390]]) {
    const rect={left:0,top:0,right:w,bottom:h}, bar=h-84, pad=bar-182;
    const obs=[{left:0,right:w,top:bar,bottom:h},{left:18,right:186,top:pad,bottom:bar-14},
      {left:w-208,right:w-18,top:pad-2,bottom:bar-14}];
    for (const x of [18,w/2,w-18]) for (const n of [2,3,4,6]) {
      const y=h*.6, layout=UI.facilityLayout(rect,x,y,obs,n);
      check(layout,w+'×'+h+' 위쪽 메뉴 배치');
      const placed=[];
      for (const r of [...layout.buttons,layout.hint]) {
        check(r.left>=0 && r.left+r.w<=w && r.top>=0 && r.top+r.h<=y &&
          ![...obs,...placed].some(o=>r.left<o.right && r.left+r.w>o.left && r.top<o.bottom && r.top+r.h>o.top),'조작부·아이콘 겹침');
        placed.push({left:r.left,right:r.left+r.w,top:r.top,bottom:r.top+r.h});
      }
      check(layout.buttons.every(b=>b.w>=44 && b.h>=44),'44px 표적');
    }
  }
}
print('두 연쇄 각 1회 · 단독 처치 보상 0 · 2탭 설치·강화·철거 · v8→v16 · 폰 6개 크기 통과');
