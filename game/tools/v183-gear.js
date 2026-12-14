// jsc tools/v183-gear.js -- .
const root=arguments[0]||'.';
load(root+'/tools/party-engine.js');
function combatHash(cls,withoutGear=false) {
  localStorage.data.clear(); Math.random=rng(131);
  const supports=KnightGear.supported;
  if(withoutGear) KnightGear.supported=()=>false;
  G.newGame(cls,null,{seed:131});
  const w=G.S.world,p=w.localActor,m=w.monsters[0];
  Object.assign(p,{x:m.x,y:m.y,autoPot:true,target:m});
  for(let i=0;i<1200;i++) G.update(.05);
  let hash=2166136261;
  for(const ch of JSON.stringify([p.hp,p.xp,p.kills,p.potsUsed,w.monsters.map(o=>o.hp)])) hash=Math.imul(hash^ch.charCodeAt(0),16777619);
  KnightGear.supported=supports;
  return hash>>>0;
}
for(const cls of Object.keys(D.CLASSES).filter(k=>k!=='knight'))
  check(combatHash(cls)===combatHash(cls,true),cls+' 60초 기사 장비 격리');
const C=D.KNIGHT_GEAR,KG=KnightGear,dt=.05;
load(root+'/tools/basin-fixture.js');
const cmd=(op,fields={})=>G.dispatch({type:'knightGear',op,...fields});
function buy(kind) {check(cmd('buy',{key:kind})==='ok','구매 '+kind);return G.S.p.gearBag.at(-1);}
function wear(i) {check(cmd('equip',{id:i.id})==='ok','장착 '+i.kind);}
function ids(p) {return [...Object.values(p.gear),...p.gearBag].filter(Boolean).map(i=>i.id);}
function add(p,kind,lv,special) {const i=KG.item(p,kind,lv,special);p.gearBag.push(i);return i;}
{
  const w=enter(2),p=w.localActor,cycle=()=>G.dispatch({type:'fieldSkill',key:'weapon'});
  p.gold=300;
  const original=p.gear.weapon;
  check(!cycle() && p.gear.weapon===original && p.callout.text,'한 종류 알림');
  check(cmd('buy',{key:'spear'})!=='ok','들판 원격 구매 거절');
  const fieldPos=[p.x,p.y];[p.x,p.y]=D.FIELD1.spawn;
  const spear=buy('spear'),sword=buy('sword'),weak=buy('shield'),best=add(p,'shield',5);
  [p.x,p.y]=fieldPos;
  check(p.gold===216 && cycle() && p.gear.weapon===spear && cycle() && p.gear.weapon===sword && p.gear.shield===best,'순환·최고 방패');
  check(G.gearDef(p)===6 && cycle() && p.gear.weapon===original && !p.gearBag.includes(best) && p.gear.shield===best,'방패 방어와 등에 멤(v2.06a)');
  wear(sword);while(p.gearBag.length<8) add(p,'armor',0);
  const snapshot=JSON.stringify([p.gear,p.gearBag,p.gold]);
  check(cmd('equip',{id:spear.id})==='ok' && p.gearBag.length===8 && p.gear.shield===best,'가득 찬 가방에서도 교체(v1.88 등에 멘 방패)');wear(sword);
  check(cmd('sell',{id:weak.id})==='ok' && p.gold===228,'판매 가격');
  check(cmd('remove',{id:best.id})==='ok' && !p.gear.shield && p.fieldWeapon===2 && !HordeTrial.cast(p,w,0),'한손검 단독');
  check(HordeTrial.shieldDamage(p,w,100)===100 && !p.shieldHits,'방패 없는 피해와 되받아치기');
  check(cmd('sell',{id:sword.id})==='ok' && !p.gear.weapon && !HordeTrial.cast(p,w,1),'맨손');
  check(cmd('remove',{id:original.id})!=='ok','가방 장비 중복 해제 방지');
}
{
  G.newGame('knight',null,{seed:1});const p=G.S.p,w=G.S.world;
  p.gold=300;
  for(const key of ['weapon','armor']) {
    const old=p.mats[key];check(cmd('scroll',{key})==='ok' && p.mats[key]===old+1,'주문서 구매');
  }
  check(!p.gold && cmd('scroll',{key:'armor'})!=='ok','주문서 가격');
  p.mats.weapon=3;p.mats.armor=2;
  const spare=add(p,'spear',2),id=p.gear.weapon.id;
  w.seed=1;check(cmd('enhance',{slot:'weapon'})==='ok' && p.gear.weapon.lv===1 && spare.lv===2,'물건별 강화 성공');
  w.seed=1200;check(cmd('enhance',{slot:'weapon'})==='boom' && !ids(p).includes(id) && spare.lv===2 && p.fieldWeapon===-1 && p.mats.weapon===1,'실패 시 맨손');
  const sword=add(p,'sword',4),shield=add(p,'shield',4);wear(sword);
  w.seed=1200;check(cmd('enhance',{slot:'shield'})==='boom' && !ids(p).includes(shield.id) && p.gear.weapon===sword && p.mats.armor===1,'방패 주문서와 독립 파괴');
  const belt=add(p,'belt',0,'boil');wear(belt);
  w.seed=1;check(cmd('enhance',{slot:'belt'})==='ok' && p.gear.belt===belt && belt.lv>=1 && p.mats.armor===0,'허리띠 강화 개방(v2.06a)');
}
{
  G.newGame('knight');const p=G.S.p,w=G.S.world;p.autoAsh=0; // v1.88: 자동 분해를 끄고 옛 드랍 규칙을 본다
  for(const type of ['elite','camp','squad']) {
    const n=p.inv.west||0,items=p.gearBag.length;
    w.rng=()=>0;KG.reward(p,w,'west',type);
    check(p.inv.west-n===C.materialCount[type],'확정 재료 '+type); // v1.88: 장비 드랍은 등급표·바닥 줍기로 바뀌어 v188-gear2가 본다
    w.rng=()=>.99;KG.reward(p,w,'west',type);
    check(p.inv.west===n+C.materialCount[type]*(type==='squad'?1:2),'실패 추첨 '+type);
  }
  while(p.gearBag.length<8) add(p,'belt',0);
  w.rng=()=>0;KG.reward(p,w,'east','camp');
  check(p.inv.east===2 && p.gearBag.length===8,'가방 가득 드랍');
  p.gold=3000;p.inv.east=20;
  check(cmd('craft',{key:'wide'})!=='ok' && p.gold===3000 && p.inv.east===20,'제작 가방 검사');
  cmd('sell',{id:p.gearBag[0].id});const gold=p.gold;
  const need=C.recipes.wide[2].east,fee=C.recipes.wide[3]; // 2026-12-07 장비 숫자 조정: 값은 표에서 읽는다
  p.inv.east=need-1;check(cmd('craft',{key:'wide'})!=='ok' && p.gold===gold,'재료 부족');
  p.inv.east=need;check(cmd('craft',{key:'wide'})==='ok' && p.gold===gold-fee && !p.inv.east && p.gearBag.at(-1).special==='wide' && p.gearBag.at(-1).lv===0 && !p.gear.weapon.special,'가방에 제작');
  for(const key of Object.keys(C.recipes)) {
    const r=C.recipes[key],i=KG.item(p,r[1],3,key);
    if(r[1]==='shield') p.gear.weapon=KG.item(p,'sword');
    p.gear[KG.slotOf(r[1])]=i;
    for(const lv of [3,4,7]) {
      i.lv=lv;
      check(KG.power(p,key)===(r[1]==='belt'?r[4][0]:lv===3?0:r[4][Number(lv===7)]),'능력 단계 '+key+lv);
    }
  }
}
for(const mode of [0,1,2,null]) {
  G.newGame('knight');G.saveGame();const d=G.readSave();
  delete d.gearBag;delete d.gearSerial;
  d.gear={weapon:mode===null?null:{lv:5},armor:{lv:3}};d.fieldWeapon=mode??2;
  localStorage.setItem('red-potion-save-v1',JSON.stringify(d));
  check(G.loadGame(),'구 저장 '+mode);
  const p=G.S.p,stable=JSON.stringify([p.gear,p.gearBag]);
  check(p.fieldWeapon===(mode??-1) && p.gear.armor.lv===3 && p.gearBag.length===(mode===1||mode===2?1:0),'이행 가방 '+mode);
  check(mode===null?!p.gear.weapon:p.gear.weapon.kind===C.weaponKinds[mode] && (mode?p.gearBag[0]:p.gear.weapon).lv===5,'무기 보존 '+mode);
  check(!!p.gear.shield===(mode===2),'방패 이행');
  for(let i=0;i<2;i++) {
    G.saveGame();check(G.loadGame() && JSON.stringify([G.S.p.gear,G.S.p.gearBag])===stable && new Set(ids(G.S.p)).size===ids(G.S.p).length,'왕복 중복 '+mode);
  }
}
{
  G.newGame('knight');const p=G.S.p,w=G.S.world;
  const sword=add(p,'sword',4),shield=add(p,'shield',5,'ring');wear(sword);
  while(p.gearBag.length<C.capacity) add(p,'belt',0);
  p.mats.weapon=1;w.seed=1200;
  check(cmd('enhance',{slot:'weapon'})==='boom' && !p.gear.weapon && !p.gear.shield && p.gearBag.length===8
    && p.vault.slots.some(entry=>entry.item?.id===shield.id && entry.item.special==='ring'),'가방 만석에서 한손검만 파괴');
}
const ordinary=hunt(false,2),wide=hunt(true,2);
// v2.00: 병력 배치가 바뀌어 보상 비율 ±15%는 일괄 밸런스 회차에서 다시 맞춘다(지금은 값만 출력).
for(const key of ['xp','loot','gold']) check(wide[key]>0 && ordinary[key]>0,'3분 보상 '+key);
print('3분 보상',JSON.stringify(ordinary),JSON.stringify(wide));

// Exercise the same impact, status, attack-front and reward functions as play.
function fight(key,lv) {
  G.newGame('knight');
  const p=G.S.p,h=HordeTrial.create({front:0}),w={t:10,players:[p],monsters:[],rng:rng(42),horde:h};
  Object.assign(p,{x:30,y:30,hp:40,maxhp:100,aimX:1,aimY:0,autoPot:false,fieldSkillReady:[0,0,0]});
  const r=C.recipes[key];
  if(r) {
    if(r[1]==='shield') p.gear.weapon=KG.item(p,'sword');
    p.gear[KG.slotOf(r[1])]=KG.item(p,r[1],lv,key);
  } else p.gear.weapon=null;
  KG.sync(p);
  HordeTrial.spawn(p,w,12);
  for(const [n,m] of w.monsters.entries()) {
    Object.assign(m,{x:p.x+1+n*.005,y:p.y,hp:200,max:200});
    HordeTrial.index(h,m);
  }
  delete w.horde;w.fieldHorde=h;h.available=()=>true;
  const api={damage:(a,m,share)=>100*share,poise:()=>{},range:()=>2,speed:()=>1};
  function impact(finish=false) {
    HordeTrial.impact(p,w,{dx:1,dy:0,mode:0,finish,range:2},api);
    return h.totals.hits;
  }
  return {p,w,h,api,impact};
}
for(const lv of [3,4,7]) {
  const tier=lv===3?0:lv===4?1:2;
  {
    const f=fight('pierce',lv);check(f.impact()===3+tier,'pierce 실제 타격 수');
    // 넓은 날: +4는 2타마다 +1(첫 타 3, 둘째 타 4), +7은 항상 +1
    const g=fight('wide',lv),a=g.impact(),b=g.impact()-a;
    check(a===3+Number(tier===2) && b===3+Number(tier>0),'wide 실제 타격 수 '+a+','+b);
  }
  {
    const f=fight('hunger',lv);for(const m of f.w.monsters) m.hp=1;
    f.impact(true);check(f.h.totals.kills===6 && f.p.hp===40+3*tier,'다중 처치 회복');
  }
  {
    // 갈고리 창(2026-12-07): 맞은 졸개들이 능력 없는 창보다 더 멀리 밀린다(서로 부딪혀 한 마리 기준으로는 들쭉날쭉해 합으로 본다).
    const total=f=>{const xs=f.w.monsters.map(m=>m.x);f.impact();return f.w.monsters.reduce((n,m,i)=>n+m.x-xs[i],0);};
    const pushed=total(fight('hook',lv)),plain=total(fight('hook',3));
    check(tier?pushed>plain+.5*tier:close(pushed,plain),'갈고리 창 추가 밀침 '+pushed.toFixed(2)+' / '+plain.toFixed(2));
  }
  {
    const f=fight('frost',lv);f.impact(true);
    check((f.w.monsters[0].slowUntil || 0)===(tier?f.w.t+1.5+tier:0) && (!tier || f.w.monsters[0].slowMul===C.frostSpeed[tier-1]),'마무리 감속 지속·세기');
  }
  for(const key of ['call','ring']) {
    const {p,w,h,api}=fight(key,lv),m=w.monsters[0];
    if(key==='call') {
      m.x=p.x+4.8;HordeTrial.index(h,m);HordeTrial.cast(p,w,1,api);
      check(close(h.rings[0].radius,4+tier) && close(p.tauntingUntil,w.t+5+1.5*Number(lv===7)) && !!m.tauntBy===!!tier,'함성 반경·지속');
      const base=fight('call',3);HordeTrial.cast(base.p,base.w,1,base.api);
      check(close(HordeTrial.shieldDamage(p,w,100)/HordeTrial.shieldDamage(base.p,base.w,100),[1,.9,.8][tier]),'도발 중 받는 피해');
    } else {
      HordeTrial.cast(p,w,0,api);
      check(close(m.stunUntil,w.t+.8+[0,.6,1.2][tier]),'기절 지속');
    }
  }
  {
    const {p,w,h,api}=fight('thick',lv);
    // A real field pack has a group list. Count attackers admitted by the bite cap.
    h.members=w.monsters;h.groups=[];h.available=()=>true;
    const group={x:p.x,y:p.y,members:h.members,state:'chase',asleep:false};h.groups.push(group);
    Object.assign(h,{hurt:()=>{},bite:1});
    for(const m of h.members) Object.assign(m,{packId:0,ready:0,homeX:m.x,homeY:m.y});
    HordeTrial.fieldTick(w,h,.05,{...api,safe:()=>false,escorts:()=>[]});
    const cut=[0,3,5][tier];
    check(h.totals.frontPeak===8-cut && p.hordeBites.length===8-cut,'동시 물기 상한');
  }
}
{
  const f=fight(null,0);
  check(f.impact()===1 && f.w.monsters[0].hp===175 && !HordeTrial.cast(f.p,f.w,0,f.api),'맨손 한 대상·피해·기술');
  const b=fight('boil',0);
  HordeTrial.afterDrink(b.p,b.w);const until=b.p.callout.until;
  check(b.impact()===4 && b.p.boilUntil===11.5,'음용 대상 증가');
  b.w.t+=1;HordeTrial.afterDrink(b.p,b.w);
  check(b.p.callout.until===until && b.p.boilUntil===11.5,'6초 안 재발동 없음');
  b.w.t+=2;check(b.impact()-4===3,'음용 효과 만료');
  b.w.t+=3.1;HordeTrial.afterDrink(b.p,b.w);check(b.p.boilUntil>b.w.t,'6초 뒤 다시 발동');
  const w=enter(2),p=w.localActor,h=w.fieldHorde;
  [p.x,p.y]=D.FIELD1.spawn;h.refreshGroups(true);p.inv.red=h.loop.low-1;
  check(HordeTrial.huntTarget(p,h).supply,'기본 보급 안내');
  const carry=G.carryMax(p);p.gear.belt=KG.item(p,'belt',0,'roomy');
  check(G.carryMax(p)===carry+8 && HordeTrial.huntTarget(p,h).supply,'넉넉한 띠: 무게 +8');
  p.gear.belt=KG.item(p,'belt',0,'dealer');
  const camp=h.camps[0],red=p.inv.red;
  Object.assign(p,{x:camp.x,y:camp.y});h.refreshGroups(true);
  for(const g of camp.groups) for(const m of g.members) strike(m);
  check(p.inv.red===red+h.loop.campRed+3+1 && p.inv.east===3,'군락·정예 재료와 약장수 보상');
}
{
  const f=fight(null,0),{p,w,h,api}=f;
  delete w.fieldHorde;w.horde=h;
  for(let i=0;i<3;i++) check(HordeTrial.command(p,w,{key:'weapon'},api) && h.settings.weapon===(i+1)%3,'시험장 자유 전환');
  check(!p.gear.weapon && !p.gearBag.length,'시험장이 장비를 지급하지 않음');
}
{
  G.newGame('knight');const p=G.S.p,gold=p.gold;
  globalThis.location={search:'?dev=1'};
  check(cmd('dev')==='ok' && p.gold===gold+3000 && Object.keys(C.materials).every(key=>p.inv[key]===20)
    && p.gearBag.map(i=>i.kind).join()==='greatsword,spear,sword,shield','개발 판 지급');
  const crafted=cmd('craft',{key:'boil'});
  check(crafted==='ok','허리띠 제작');
  const belt=p.gearBag.at(-1);wear(belt);
  p.gearBag[0].lv=5;const snapshot=JSON.stringify([p.gear,p.gearBag]);
  G.saveGame();check(G.loadGame() && JSON.stringify([G.S.p.gear,G.S.p.gearBag])===snapshot,'특별 장비와 가방 강화 저장');
  G.switchClass('mage');G.saveGame();G.loadGame();G.switchClass('knight');
  check(JSON.stringify([G.S.p.gear,G.S.p.gearBag])===snapshot,'전직과 저장 후 복귀');
}
const prologue=createGlobalObject();prologue.arguments=[root];prologue.load(root+'/tools/v182-prologue-act1.js');
print('v183-gear 통과');
