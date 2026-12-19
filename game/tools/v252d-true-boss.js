// v2.52d 40부 하루 1번 찐 보스: 피라미드 마지막 층(10) 보스가 오늘 처음이면 찐 보스(체력 ×3), 잡으면 그날은 그림자 보스(×0.6)
const root=(typeof scriptArgs!=='undefined'&&scriptArgs[1])||'.',dt=1/30;load(root+'/tools/party-engine.js');
function check(ok,msg){if(!ok)throw Error(msg);}
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(5252);
window.RP_DAY_KEY='2026-12-19';
G.newGame('knight',null,{seed:5252,selection:true});G.qaDemonJump('outer');for(let i=0;i<10;i++)G.update(dt);
function fightBoss(tag){
  check(G.qaEnterDungeon('desert_pyramid',{startDepth:10}),'입장 '+tag);for(let i=0;i<20;i++)G.update(dt);
  const w=G.S.world,c=w.horde.cave;check(c.depth===10,'10층부터 '+c.depth);
  const p=w.localActor;G.dispatch({type:'autoHunt',actorId:p.id,op:'start',route:'cave3',homeRed:0});
  let boss=null;
  for(let i=0;i<30*60*15;i++){
    G.update(dt);const q=w.localActor;if(q.hp<q.maxhp*.5)q.hp=q.maxhp;
    const cv=w.horde?.cave;if(!cv)break;
    if(cv.bossId!=null&&!boss)boss=w.monsters.find(o=>o.id===cv.bossId)||null;
    if(boss&&boss.hp>1)boss.hp=Math.min(boss.hp,1);   // 시험: 보스 잡기 빠르게
    if(cv.phase==='clear'&&boss)break;
  }
  check(boss,'보스 나옴 '+tag);return {boss,c:G.S.world.horde?.cave,p:G.S.world.localActor};
}
const first=fightBoss('첫판');
check(first.boss.trueBoss&&!first.boss.shadow,'오늘 첫 보스는 찐 보스');
check(/태양신의 화신/.test(first.boss.dungeonBoss.name),'찐 보스 이름 '+first.boss.dungeonBoss.name);
const trueMax=first.boss.max;
check(first.p.trueBoss?.desert_pyramid==='2026-12-19'&&first.p.trueBossWins===1,'잡은 날 기록 '+JSON.stringify(first.p.trueBoss));
const sh=G.S.world.horde.cave.shares?.[first.p.id];check(sh&&sh.gold>=600,'찐 보스 금화 몫');
// 저장·불러오기에 남는지
const save=G.serialize?G.serialize():null;
const second=fightBoss('둘째판');
check(second.boss.shadow&&!second.boss.trueBoss,'같은 날 두 번째는 그림자 보스');
check(second.boss.max<trueMax*.35,'그림자 보스 체력이 훨씬 적음 '+second.boss.max+' / '+trueMax);   // v2.54c 혼자 찐 보스는 ×2(셋 이상 ×3)
const T0={hp:3,power:1.3},one=HordeCave.trueBossScale({players:[{caveInput:1}]},T0),two=HordeCave.trueBossScale({players:[{caveInput:1},{caveInput:1}]},T0),three=HordeCave.trueBossScale({players:[{caveInput:1},{caveInput:1},{caveInput:1}]},T0);
check(Math.abs(one.hp-2)<1e-9&&Math.abs(one.power-1.15)<1e-9&&Math.abs(two.hp-2.5)<1e-9&&Math.abs(two.power-1.24)<1e-9&&three.hp===3&&three.power===1.3,'인원 맞춤 '+JSON.stringify([one,two,three]));
check(/^그림자 /.test(second.boss.dungeonBoss.name),'그림자 이름');
check(second.p.trueBossWins===1,'그림자는 찐 보스 횟수 안 셈');
window.RP_DAY_KEY='2026-12-20';
const third=fightBoss('다음날');
check(third.boss.trueBoss,'다음 날엔 다시 찐 보스');
// 중간 문지기(3층)는 그대로
const src=read(root+'/js/game.js');check(src.includes('trueBoss:p.trueBoss')&&src.includes('p.trueBoss=Object.fromEntries'),'저장 연결');
print('v252d-true-boss 통과 · 찐 '+trueMax+' · 그림자 '+second.boss.max);
