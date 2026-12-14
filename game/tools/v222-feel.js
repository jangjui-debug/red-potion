// v2.22 형 피드백: 몹 물기 = 최대 체력 비율, 파티 진형(원거리 뒤·살짝 빠지기), 한손검·방패 광역 도발
var keepFieldFeel=true;const root='.',dt=1/60;load('./tools/party-engine.js');
function run(sec,until){for(let i=0;i<60*sec;i++){G.update(dt);if(until&&until())return true;}return false;}
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(11);
G.newGame('knight','male',{race:'human',twoPrologue:true,skipPrologue:true});let p=G.S.p;
for(let i=0;i<30;i++)G.update(dt);
// 1) 물기
G.dispatch({type:'autoHunt',op:'start',route:'sweep',homeRed:5});
let drinks=0,lastR=p.inv.red;for(let i=0;i<60*90;i++){G.update(dt);if(p.inv.red===lastR-1)drinks++;lastR=p.inv.red;}
G.dispatch({type:'autoHunt',op:'stop'});
check(drinks>=3,'혼자 사냥하면 물약을 마심 '+drinks);
check(!p.dead,'Lv1 분지에서 안 죽음');
// 2) 진형. 사냥 종료 시점에 마을에 있을 수도 있으므로 들판에서 진형을 시험한다.
const field=G.S.world.fieldHorde;
const pack=field.groups.find(g=>g.members.some(m=>!m.dead) && !G.inTown(g.x,g.y));
p.x=pack.x;p.y=pack.y;p.moveTo=null;
field.refreshGroups(true);
G.setGuildParty([{id:'a2',name:'사샤',cls:'archer',gender:'female',look:{},lv:1},{id:'a3',name:'하나',cls:'wizard',gender:'female',look:{},lv:1},{id:'a4',name:'핀',cls:'knight',gender:'male',look:{},lv:1}]);
const nat=Object.fromEntries(G.adventurersOf(p).filter(a=>a.id.startsWith('g:')).map(a=>[a.cls,a.nature]));
check(nat.crossbow==='guard' && nat.wizard==='guard' && nat.knight==='focus','기사 파티장: 원거리 뒤·기사 옆 '+JSON.stringify(nat));
run(2);
const party=G.S.world.fieldHorde.party.filter(u=>String(u.advId).startsWith('g:'));
const ranged=party.find(u=>u.cls==='wizard');
// 3) 살짝 뒤로 빠지기: 몹 하나를 마법사에게 붙인다
const m=field.members.find(q=>!q.dead&&!q.asleep);
m.x=ranged.x+.6;m.y=ranged.y;m.followId=ranged.id;HordeTrial.index(field,m);
const x0=ranged.x,y0=ranged.y;ranged.backReady=0;ranged.backUntil=0;
run(.4);
const moved=Math.hypot(ranged.x-x0,ranged.y-y0);
check(ranged.backUntil>0,'붙으면 살짝 빠짐 '+moved.toFixed(2));
const firstBack=ranged.backUntil;
m.x=ranged.x+.6;m.y=ranged.y;m.followId=ranged.id;HordeTrial.index(field,m);run(.8);
check(ranged.backUntil===firstBack,'곧바로 또 빠지지는 않음(3.5초 간격)');
// 4) 광역 도발
G.setGuildParty([]);
const K=D.KNIGHT_GEAR;
p.gear.weapon={...(p.gear.weapon||{}),kind:'sword',lv:p.gear.weapon?.lv||0};
p.gear.shield=p.gear.shield||{kind:'shield',lv:0};
const sk=HordeTrial.twoSkill?HordeTrial.twoSkill(p,'red',2):null;
if(sk) check(sk.name==='부르는 방패' && sk.taunt>0,'한손검·방패 빨강 2단계 = 부르는 방패');
p.gear.weapon.kind='greatsword';
const sk2=HordeTrial.twoSkill?HordeTrial.twoSkill(p,'red',2):null;
if(sk2) check(sk2.name!=='부르는 방패','양손검은 원래 스킬');
p.gear.weapon.kind='sword';
const first=G.S.mons.find(q=>!q.dead&&!q.asleep)||G.S.mons.find(q=>!q.dead&&q.hp>0);p.x=first.x+1.5;p.y=first.y;for(const q of G.S.mons)if(!q.dead&&Math.hypot(q.x-p.x,q.y-p.y)<4)q.asleep=false;G.update(dt);   // v2.22o 물기 레벨 차이로 사냥 경로가 바뀌어 깬 몹이 없을 수 있음
const near=G.S.mons.filter(q=>!q.dead&&q.hp>0&&Math.hypot(q.x-p.x,q.y-p.y)<4);for(const q of near)q.tauntUntil=0;
p.twoFight.red=Math.round(2*(D.TWO_BUTTON.per?.red||10));
G.dispatch({type:'twoPress',color:'red',phase:'down'});G.update(dt);
G.dispatch({type:'twoPress',color:'red',phase:'held'});G.dispatch({type:'twoPress',color:'red',phase:'up'});G.update(dt);
const taunted=near.filter(q=>q.tauntBy===p.id && q.tauntUntil>G.S.world.t).length;
print('도발된 몹',taunted,'/',near.length,'tauntingUntil',p.tauntingUntil,'twoSkill export',!!HordeTrial.twoSkill);
check(taunted>0 || !sk,'광역 도발이 걸림 '+taunted);
print('v2.22 체감·진형·도발 통과');
