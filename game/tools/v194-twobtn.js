// jsc tools/v194-twobtn.js -- .
globalThis.twoRegression=true;
load((arguments[0]||'.')+'/tools/v194-bot.js');
DATA.TWO_BUTTON.combo.defaultOn=false; // v2.10i: 이 검사는 옛 두 단추(콤보 끔)를 기준으로 본다
globalThis.gfxPreview=true;load(root+'/js/two_controls.js');globalThis.gfxPreview=false;
const H=HordeTrial,T=DATA.TWO_BUTTON;
function check(v,name){if(!v)throw Error(name);}
function close(a,b){return Math.abs(a-b)<1e-6;}
const baseline=sample('off',false);
check(baseline.kills>0 && !baseline.blue && !baseline.orange,'수정 전 씨앗 194 들판');
const cmd=(type,data={})=>G.dispatch({type,...data});
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');
G.newGame('knight',null,{seed:194});
let w=G.S.world,p=w.localActor;
cmd('fieldStageNext');cmd('fieldCamp');
check(!H.twoActive(p,w),'옛 기본값');
G.saveGame();check(!G.readSave().twoOptions && G.loadGame(),'옛 저장 로드');w=G.S.world;p=w.localActor;
check(!H.twoActive(p,w),'옛 저장 모드 끔');
cmd('twoOption',{key:'enabled'});cmd('twoOption',{key:'fixed'});cmd('twoOption',{key:'auto'});
G.saveGame();check(G.loadGame(),'로드');w=G.S.world;p=w.localActor;
check(p.twoOptions.enabled && p.twoOptions.fixed && p.twoOptions.auto,'옵션 저장');
cmd('twoOption',{key:'auto'});cmd('fieldCamp');
p.maxhp=100000;p.hp=30000;p.autoPot=p.fieldAutoSkills=true;p.fightT=w.t;
const field=w.fieldHorde,qty=p.inv.red;
// Hold HP below the legacy auto-drink threshold for the full minute, including elite hits.
for(let i=0;i<1200;i++){p.hp=p.maxhp*.3;G.update(.05);check(!p.dead,'60초 교전 생존 표본');}
check(!field.totals.swings && p.inv.red===qty && !p.target,'들판 60초 무입력');
[p.x,p.y]=DATA.FIELD1.spawn;check(G.twoSafeWeapon(p,w) && !H.twoActive(p,w),'마을');
localStorage.setItem('redpotion.tidyRed','100');w.bld.bench=1;p.lv=5;p.gold=3000;p.inv.red=p.inv.blue=p.inv.orange=0;
cmd('tidy');check(p.inv.red===60 && p.inv.blue===40,'빨강 파랑 6대4');
check(p.cauldron.cartReserve.red===144 && p.cauldron.cartReserve.blue===96,'수레 6대4');
for(const k of ['spear','sword','shield'])p.gearBag.push(KnightGear.item(p,k));
check(cmd('fieldSkill',{key:'weapon'}),'마을 교체');
for(const dungeon of ['mine','crypt','cave']){
  check(cmd('caveEnter',{dungeon,shuffle:true,seed:194}) && H.twoActive(p,w),'던전 '+dungeon);
}
const h=w.horde;
p.x=p.y=16.5;h.open=()=>true;
p.hp=p.maxhp=1000;p.mp=p.maxmp=100;p.inv.red=p.inv.blue=1000;
const api={range:()=>2,speed:()=>2,damage:(a,m,n)=>100*n,poise(){}};
function layout(offsets){
  h.grid.clear();h.byId.clear();h.active=h.elites=0;w.monsters.length=0;
  H.spawn(p,w,offsets.length);
  return w.monsters.map((m,i)=>{
    Object.assign(m,{hp:10000,max:10000,x:p.x+offsets[i][0],y:p.y+offsets[i][1],hordeOpen:h.open});
    H.index(h,m);return m;
  });
}
const press=(color,phase='tap')=>H.twoPress(p,w,{phase,color},api);
const tick=dt=>{G.S.t+=dt;H.twoTick(p,w,api);};
function reset(){
  delete p.twoFight;p.hordeSwing=null;p.comboIndex=0;p.lastSwing=-Infinity;
  p.hp=p.maxhp;p.mp=p.maxmp;p.twoOptions.auto=false;
  tick(.01);return p.twoFight;
}
function hold(color){press(color,'down');tick(T.hold);press(color,'held');press(color,'up');}
function sequence(colors,gap=.3){for(const color of colors){tick(gap);press(color);}}
let s=reset(),mob=layout([[1,0]])[0];p.hp-=60;p.mp-=20;
let red=p.inv.red,blue=p.inv.blue,swings=h.totals.swings;
press('red');check(p.hp===946 && s.red===1 && p.inv.red===red-1 && h.totals.swings===swings+1,'빨강');
p.hp=p.maxhp;tick(.25);press('red');check(s.red===2,'만피');
tick(.25);press('blue');check(p.mp===86 && s.blue===1 && close(mob.hp,9725) && p.inv.blue===blue-1,'파랑');
p.mp=p.maxmp;tick(.25);press('blue');check(s.blue===2,'만마나');
s=reset();red=p.inv.red;press('red');tick(.08);press('red');tick(.08);press('red');
check(p.inv.red===red && s.redRapid>w.t && H.twoMove(p,w)===1.15,'연타와 공용 간격');
tick(.09);check(p.inv.red===red && !s.pending && s.red===2,'예약 1회 및 공속');tick(1);check(H.twoMove(p,w)===1,'연타 종료');
s=reset();mob=layout([[1.8,0]])[0];press('blue');tick(.1);press('blue');tick(.1);press('blue');tick(.05);check(mob.hp<10000,'파랑 연타 범위');
s=reset();s.red=s.blue=12;H.twoCombat(p,w);tick(7.99);
check(s.red===12,'교전 유지');tick(.02);check(s.red===11 && s.blue===11,'냉각 시작');tick(2);check(s.red===10,'마디 보호');
s=reset();s.red=s.blue=10;sequence(['red','blue','red','blue']);
check(close(s.fever-w.t,5) && close(s.ready-w.t,12),'피버');
red=p.inv.red;blue=p.inv.blue;tick(4.7);press('red');tick(.25);press('blue');check(p.inv.red===red && p.inv.blue===blue,'피버 무료');
p.hp-=20;tick(.25);press('red');check(p.inv.red===red-1,'피버 종료');const ready=s.ready;sequence(['red','blue','red','blue']);check(s.ready===ready,'피버 재사용 제한');
tick(ready-w.t);s.red=s.blue=10;sequence(['red','blue','red','blue']);check(s.ready>ready && s.fever>w.t,'피버 재발동');
s=reset();p.hp=500;red=p.inv.red;sequence(['red','blue','red'],.85);check(!s.haste && p.hp===512 && p.inv.red===red-2,'조합 실패 기본 효과');
s=reset();p.inv.red=p.inv.blue=0;p.hp=p.mp=10;press('red');check(s.lastBasic.level===1 && p.hp===10 && !s.red,'빈 빨강');
mob=layout([[1,0]])[0];tick(.25);press('blue');check(mob.hp<10000 && s.blue===1 && p.mp===6,'빈 파랑');
s=reset();p.inv.red=p.inv.blue=100;p.twoOptions.auto=true;layout([[.3,0],[.4,0],[.5,0]]);
for(let i=0;i<30;i++)tick(.25);
check(s.red===10 && !s.blue && !s.haste && !s.fever && !s.shard && !s.ready,'자동 제한');
const count=p.twoCount;press('red','down');tick(.5);check(p.twoCount===count,'손 길게 우선');press('red','up');
const x=p.x,y=p.y;layout([[5,0]]);tick(1);check(p.x===x && p.y===y && p.twoCount===count,'자동 제자리');
const rect={left:0,top:0,width:90,height:90};
check(TwoGesture.near(106,45,rect) && !TwoGesture.near(107,45,rect),'16px 둘레');
check(!TwoGesture.directions(11,0) && TwoGesture.directions(12,0).d && TwoGesture.directions(-20,-20).w,'끌기 문턱·방향');
layout([[.5,0]]);
check(cmd('point',{x:x+.5,y}) && !p.focusId && p.destination.x===x+.5,'이동 명령');
check(cmd('move',{directions:{d:true}}) && p.caveInput.directions.d,'패드 이동');
check(!cmd('fieldSkill',{key:'weapon'}) && !cmd('attack') && !cmd('drink',{kind:'red'}),'전투 단추 차단');
h.cave.phase='rest';check(G.twoSafeWeapon(p,w) && cmd('fieldSkill',{key:'weapon'}),'쉼터 교체');
for(const kind of ['greatsword','spear','sword']){
  h.cave.phase='rest';for(let i=0;i<3 && p.gear.weapon.kind!==kind;i++)cmd('fieldSkill',{key:'weapon'});
  h.cave.phase='fight';reset();layout([[.25,0],[.7,.7],[-.6,0],[1.3,0]]);
  const hpBefore=w.monsters.map(m=>m.hp);press('red');const a=s.lastBasic;
  const n=w.monsters.filter((m,i)=>m.hp<hpBefore[i]).length;
  check(p.gear.weapon.kind===kind && n>0,kind+' 평타');
  if(kind==='greatsword')check(n>=1 && n<=3,'양손검 넓은 부채꼴');
  if(kind==='spear')check(n===2 && close(p.twoFight.lastBasic.radius,2.4) && w.monsters[1].hp===10000,'창 직선');
  if(kind==='sword')check(n>=1 && n<=3 && H.shieldDamage(p,w,100)<100,'검방 방어');
}
for(const cls of ['crossbow','wizard'])check(H.twoActive({...p,cls,c:cls==='wizard'?DATA.WIZARD.hero:DATA.CROSSBOW.hero},w),'시험 직업 '+cls);
check(!H.twoActive(p,{horde:{escape:{}}}) && !H.twoActive(p,{}),'장면 격리');
print('PASS v1.94 기준 전투·입력·조합·경제 상태·세 무기·저장');
