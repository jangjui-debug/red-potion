// jsc tools/v245b-peddler-combat.js -- .
// v2.45b 32부 작업 2: 행상 약 엔진 — 2타 약병, 3타 산성 약화, 4타 약재 눈금 → 무료 음용, 마무리 장판(겹쳐도 15%), 마실 때 약기운 폭발·향기 보급, 수레 무게 단계
globalThis.twoRegression=true;
load((arguments[0]||'.')+'/tools/v195-bot.js');
const H=HordeTrial,T=DATA.TWO_BUTTON,P=DATA.PEDDLER;
let n=0;const ok=(c,m)=>{if(!c)throw Error(m);n++;};
const command=(type,options={})=>G.dispatch({type,...options});
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');
G.newGame('peddler',null,{seed:245});
let w=G.S.world,p=w.localActor;
command('fieldStageNext');command('fieldCamp');
command('twoOption',{key:'enabled'});
if(!p.twoOptions.combo)command('twoOption',{key:'combo'});
[p.x,p.y]=DATA.FIELD1.spawn;p.lv=5;
command('caveEnter',{dungeon:'cave',shuffle:true,seed:245});
const h=w.horde,c=h.cave;c.phase='fight';
ok(p.c===P.hero && H.pedActor(p),'두 단추 행상 몸 '+p.c.name);
p.x=p.y=16.5;h.open=h.shotTile=()=>true;
const api={damage:(a,m,x)=>100*x,range:a=>G.playerRange(a),speed:a=>a.aspd,poise(){}};
function layout(offsets){
  h.grid.clear();h.byId.clear();w.monsters.length=0;h.active=h.elites=0;
  H.spawn(p,w,offsets.length);
  for(const [i,m] of w.monsters.entries()){const o=offsets[i];Object.assign(m,{hp:1e6,max:1e6,x:p.x+o[0],y:p.y+o[1],hordeOpen:h.open,stunUntil:0});H.index(h,m);}
  return w.monsters;
}
const st=()=>H.pedTwoState(p,w);
function tick(dt){G.S.t+=dt;H.twoTick(p,w,api);}
function press(color,phase='tap'){return H.twoPress(p,w,{color,phase},api);}
function tap(color){press(color);tick(T.gap+.01);}
const hpSum=list=>list.reduce((a,m)=>a+m.hp,0);
// 1 2타 약병: 3칸 앞 적에게 날아가 터진다
let mons=layout([[1,0],[3.2,0]]);
tap('red');tap('red');
const s=st();ok(s && (s.brewThrows?.length>0 || mons[1].hp<1e6),'2타 약병 던짐');
const far0=mons[1].hp;tick(.5);
ok(mons[1].hp<1e6,'약병이 3칸 앞 적에 터짐 '+Math.round(1e6-mons[1].hp));
// 2 3타 산성 약화
tap('red');
ok(mons[0].brewVuln>0 && mons[0].brewVuln<=.15,'3타 산성 약화 '+mons[0].brewVuln);
// 3 4타 약재 눈금
const c0=p.brewCharge||0;tap('red');
ok((p.brewCharge||0)===c0+1 || p.freeBrews===1,'4타 약재 눈금 +1');
// 4 마무리 장판: 2+1 산성 장판, 4+1 맹독 안개 — 셋 겹쳐도 15%
mons=layout([[1,0],[1.5,.5],[2,0]]);
p.brewCharge=0;p.freeBrews=0;
for(let r=0;r<3;r++){tick(1.5);for(let i=0;i<4;i++)tap('red');tap('blue');}
const S2=st();
ok((S2.brewZones||[]).length>=1 && S2.brewZones.length<=3,'장판 1~3개 '+(S2.brewZones||[]).length);
const before=hpSum(mons);tick(1.2);
ok(hpSum(mons)<before,'장판 도트 피해');
ok(mons.every(m=>!(m.brewVuln>.15) && !(m.brewAtkCut>.15)),'겹쳐도 약화 15% 상한');
ok(mons.some(m=>m.brewAtkCut>0),'4+1 맹독 안개: 적 공격력 약화');
// 5 4타 5번 → 무료 음용 1회(가방 물약이 줄지 않는다)
p.freeBrews=0;p.brewCharge=0;
for(let r=0;r<5;r++){for(let i=0;i<4;i++)tap('red');tap('blue');tick(.5);}
ok(p.freeBrews===1,'4타 5번 = 무료 음용 1 ('+p.freeBrews+')');
p.hp=p.maxhp*.3;const red0=p.inv.red;tick(2);
ok(H.twoPotionOf(p,w),'마시기');
ok(p.inv.red===red0 && p.freeBrews===0,'무료 음용은 가방 물약 그대로 '+red0+'→'+p.inv.red);
// 6 마실 때 약기운 폭발 + 마신 횟수 5번마다 무료 1
mons=layout([[1,0],[-1,.5]]);
const b0=hpSum(mons);p.hp=p.maxhp*.3;tick(2);H.twoPotionOf(p,w);
ok(hpSum(mons)<b0 && mons.some(m=>m.brewAtkCut>0),'마시면 둘레 약기운 폭발·약화');
p.brewDrinks=0;p.freeBrews=0;
for(let i=0;i<5;i++){p.hp=p.maxhp*.3;tick(2);H.twoPotionOf(p,w);}
ok(p.freeBrews===1,'Lv5: 5병 마시면 무료 1');
// 7 향기 보급: 곁의 동료가 같이 회복
const mate=h.party?.[0];
if(mate){mate.x=p.x+1;mate.y=p.y;const mh=mate.hp=(mate.maxhp||mate.max)*.3;p.hp=p.maxhp*.3;p.scentAt=0;tick(2);H.twoPotionOf(p,w);ok(mate.hp>mh,'향기 보급: 동료 회복 '+Math.round(mh)+'→'+Math.round(mate.hp));}
// 8 수레 단계
const cm=lv=>{p.lv=lv;return P.cart.carry[P.cartTier(lv)];};
ok(cm(19)===12 && cm(20)===20 && cm(40)===30,'수레 무게 +12/+20/+30');
ok(P.cart.freeEvery[P.cartTier(20)]===4 && P.cart.freeEvery[P.cartTier(40)]===3,'무료 음용 4병·3병마다');
// 9 빨강 없음
const src=readFile((arguments[0]||'.')+'/js/horde.js'),eng=src.slice(src.indexOf('v2.45b 32부 작업 2'),src.indexOf('function afterDrink'));
ok(!/#f[0-9a-f]0{2}|#ff3|#e9|red_|blood|ember/i.test(eng+JSON.stringify([T.combo.peddler,T.skills.peddler])),'빨강 계열 색·효과 없음');
print('v245b-peddler-combat 통과 · 단언 '+n+'개');
