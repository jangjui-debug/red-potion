// v2.29g 던전 보따리 정산: 장비 가방이 가득 차도 보따리 장비가 소리 없이 사라지지 않고 잿가루로.
// game/에서 jsc tools/v229g-bag-full.js -- .
const root='.';
load('./tools/headless-engine.js');
function check(ok,msg){if(!ok)throw Error(msg);}
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(229);
GAME.newGame('knight','male',{seed:229,race:'human',twoPrologue:true,skipPrologue:true});
const w=GAME.S.world,p=GAME.S.p,cap=DATA.KNIGHT_GEAR.capacity;p.autoAsh=null;
p.gearBag=[];while(p.gearBag.length<cap)p.gearBag.push(KnightGear.generate(p,w,'forged'));
const gear=[KnightGear.generate(p,w,'rough'),KnightGear.generate(p,w,'forged'),'sword'];
const want=gear.reduce((n,g)=>n+KnightGear.ash(typeof g==='object'?g:KnightGear.item(p,g)),0);
const a0=p.gearAsh||0,b={gold:0,ash:0,weapon:0,armor:0,gear};
HordeCave.payShare(p,b,false,0);
check(p.gearBag.length===cap,'가방 그대로');
check((p.gearAsh||0)-a0===want,'못 받은 3개는 잿가루 '+((p.gearAsh||0)-a0)+'/'+want);
check(/가득 · 3개 잿가루/.test(p.callout?.text||''),'알림 '+p.callout?.text);
// 자리가 있으면 예전처럼 가방으로
p.gearBag.length=cap-1;const a1=p.gearAsh;
HordeCave.payShare(p,{gold:0,ash:0,weapon:0,armor:0,gear:[KnightGear.generate(p,w,'rough'),KnightGear.generate(p,w,'rough')]},false,0);
check(p.gearBag.length===cap && p.gearAsh>a1 && /1개/.test(p.callout.text),'한 칸 남으면 1개는 가방, 1개는 잿가루');
print('v229g-bag-full 통과');
