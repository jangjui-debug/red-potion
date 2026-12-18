// jsc tools/v245a-peddler-data.js -- .
// v2.45a 32부 작업 1: 행상(약장수) 두 단추 데이터·생성·장비·수레 혜택·옛 수레 장부 격리·저장, 실제로 싸우는지
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
const T=D.TWO_BUTTON,H=HordeTrial;
// 1 데이터
ok(T.jobs.peddler && T.combo.peddler?.steps.length===4 && T.combo.peddler.finishers.length===5 && T.skills.peddler?.red.length===3 && T.skills.peddler.blue.length===3,'두 단추 키트');
ok(T.create.names.peddler==='약장수','생성 화면 이름');
ok(KnightGear.oneHand('herbClub') && !KnightGear.oneHand('giantPestle') && !KnightGear.oneHand('censerFlail'),'약절구 곤봉만 한손');
const S=D.STATS.classes.peddler,sum=Object.values(S.base).reduce((a,b)=>a+b,0);
ok(sum===48 && S.atkPair.join()==='str,vit' && D.STATS.classAlias.peddler==='peddler','능력치 판(합 48 · 힘+체질)');
ok(D.CLASSES.peddler.base.hp===110,'옛 약장수 몸체는 그대로');
// 2 시작
let w=enter(2,'peddler'),p=w.localActor;
G.activateHordeClass?.(p);
ok(p.c===D.PEDDLER.hero,'두 단추 몸체');
ok(p.haul===undefined,'옛 수레 장부 없음(32부 결정 ①)');
ok(KnightGear.supported(p) && p.gear?.weapon?.kind==='herbClub' && !!p.gear.shield,'시작 무기 약절구 곤봉 + 방패 '+p.gear?.weapon?.kind);
ok(H.twoEnabled ? H.twoEnabled(p) || !p.twoOptions?.enabled : true,'두 단추 켤 수 있음');
// 3 수레 혜택: 무게
const oldCarry=(()=>{const q={...p,c:D.CLASSES.peddler,__proto__:Object.getPrototypeOf(p)};return G.carryMax?G.carryMax(q):0;})();
ok(!G.carryMax || G.carryMax(p)-oldCarry===D.PEDDLER.cart.carry[0],'수레 무게 +12 '+(G.carryMax&&G.carryMax(p))+' / 수레 없이 '+oldCarry);
// 4 양손 공이로 바꾸면 방패가 빠진다
const it=KnightGear.item(p,'giantPestle');p.gearBag.push(it);
G.dispatch({type:'knightEquip',actorId:p.id,id:it.id}) || G.equipKnightGear?.(p,it.id);
ok(!(p.gear.weapon?.kind==='giantPestle' && p.gear.shield),'양손 공이엔 방패 없음');
// 5 실제로 싸운다(두 단추 켜고 30초)
p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true,auto:true};
const foe=w.monsters.find(m=>!m.dead && m.packId!=null);
if(foe){p.x=foe.x-1.5;p.y=foe.y;}
const hp0=w.monsters.filter(m=>!m.dead).reduce((a,m)=>a+m.hp,0),k0=w.fieldHorde.totals?.kills||0;
for(let i=0;i<300;i++){G.update(.1);if(p.hp<p.maxhp*.3)p.hp=p.maxhp;}
const hp1=w.monsters.filter(m=>!m.dead).reduce((a,m)=>a+m.hp,0);
ok(!foe || hp1<hp0,'행상이 싸움 '+Math.round(hp0)+'→'+Math.round(hp1)+' 처치 '+((w.fieldHorde.totals?.kills||0)-k0));
// 6 저장·불러오기
G.saveGame();G.loadGame();
const q=G.S.world.localActor;
ok(q.c===D.PEDDLER.hero && q.haul===undefined,'불러와도 두 단추 행상');
// 7 빨강 없음
const fx=JSON.stringify([T.skills.peddler,T.combo.peddler,T.basic.weapons.herbClub,T.basic.weapons.giantPestle,T.basic.weapons.censerFlail]);
ok(!/red_|blood|fire|ember|#FF3654|#ff3654/.test(fx),'빨강 계열 효과 없음');
print('v245a-peddler-data 통과 · 단언 '+n+'개');
