// v2.22g 성 방어 호출: 레벨업 목적이어도 분지 침공대가 오면 막으러 간다
var keepFieldFeel=true;const root='.',dt=1/30;load('./tools/party-engine.js');
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(331);
G.newGame('knight','male',{race:'human',twoPrologue:true,skipPrologue:true});const p=G.S.p;if(p.prologue)p.prologue.done=true;
p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true,auto:false};p.lv=16;G.applyGearBench('normal',16,p);p._statDirty=true;F.refreshStats(p);p.hp=p.maxhp;p.gold=3000;p.inv.red=60;
for(let i=0;i<10;i++)G.update(dt);
check(G.dispatch({type:'autoHunt',op:'start',route:'sweep',homeRed:5,aim:'xp'}),'시작');
let called=false;for(let i=0;i<30*60*8;i++){G.update(dt);if(p.autoHunt.calling)called=true;}
check(called,'침공대가 오면 막으러 감');
print('v2.22g 성 방어 호출 통과');
