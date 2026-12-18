// game/에서 jsc tools/v245d-peddler-recipes.js -- .
// v2.45d 32부 작업 4: 행상 특화 무기 3종(대장간 레시피·던전 보스 특화 풀) · +4 발현 / +7 각성 수치 · 행상이 잡으면 행상이 쓸 것만
var keepFieldFeel=true;const root='.';load('./tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
const X=DATA.DUNGEON_SPECIAL,KG=KnightGear,R=DATA.KNIGHT_GEAR.recipes,CR=CaveRooms.config;
// 1 레시피 3종
for(const [k,kind] of [['brewClub','herbClub'],['ironPestle','giantPestle'],['jadeCenser','censerFlail']]){
  ok(R[k] && R[k][1]===kind && R[k][3]===400 && Object.values(R[k][2]).reduce((a,b)=>a+b,0)===16,'레시피 '+k+' 재료 16 + 400G');
  ok(Object.values(X.pools).some(pool=>pool.includes(k)),'보스 특화 풀에 '+k);
}
ok(!JSON.stringify([R.brewClub,R.ironPestle,R.jadeCenser]).match(/#f[0-9a-f]{2}0{2}|red_/i),'빨강 없음');
// 2 +0 / +4 / +7
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(2455);
G.newGame('peddler',null,{seed:2455,selection:true});
const p=G.S.p;if(p.prologue)p.prologue.done=true;
G.dev.moveRegion('steppe',false,true,D.WORLD_REGIONS.steppe.camp);for(let i=0;i<10;i++)G.update(1/30);   // 들판에 서면 두 단추 몸이 된다
ok(p.c===D.PEDDLER.hero,'두 단추 행상');
p.gear.weapon={...KG.item(p,'giantPestle'),special:'ironPestle',lv:0};p.gear.shield=null;
const pw=lv=>{p.gear.weapon.lv=lv;return KG.power(p,'ironPestle');};
ok(pw(0)===0 && pw(4)===.18 && pw(7)===.30,'대공이 +0/+4/+7 = 0/.18/.30');
p.gear.weapon={...KG.item(p,'herbClub'),special:'brewClub',lv:7};
ok(KG.power(p,'brewClub')===4,'약탕기 곤봉 각성 +4');
// 3 행상이 잡으면 행상이 쓸 것만
function counter(seed){const r=rng(seed);const f=()=>r();return f;}
function fake(dungeon,seed){const max=HordeCave.maxDepth({dungeon});return {t:0,rng:counter(seed),horde:{cave:{dungeon,depth:max,floor:Math.min(3,max),marks:[]}},players:[p]};}
const kinds=KG.kindsFor(p);let got=0,mine=0;
for(let i=0;i<600;i++){const w=fake('taiga_frostroot',9000+i);KG.award(p,w,'boss',{x:0,y:0},w.horde.cave.marks,true);for(const mk of w.horde.cave.marks){const it=mk.item;if(!it?.special)continue;got++;ok(kinds.includes(it.kind),'행상 착용 가능 '+it.kind);if(it.special==='jadeCenser')mine++;}}
ok(got>0 && mine>0,'행상 특화 받음 '+got+' (향로봉 '+mine+')');
print('v245d-peddler-recipes 통과 · 단언 '+n+'개');
