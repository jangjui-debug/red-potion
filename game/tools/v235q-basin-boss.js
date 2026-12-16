// game/에서 jsc tools/v235q-basin-boss.js -- .
var keepFieldFeel=true,keepCritEnabled=true;
const root=arguments[0]||'.', dt=.05;
load(root+'/tools/party-engine.js');
window.SIM_WORKER=true;
const lv=D.WORLD_REGIONS.basin.levels.boss;
let n=0;
function ok(c,msg){n++;check(c,msg);}
function run(cls,weapon,size,seed,walk){
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(seed);
  G.newGame(cls,'male',{seed,race:'human',twoPrologue:true,skipPrologue:true});
  const lead=G.S.p,w=G.S.world,team=[lead];
  lead.cleared[10]=true;Object.assign(w.bld,{bench:2,shop:2});
  if(size===4)for(const job of ['crossbow','wizard','mage'])team.push(G.addGuestBlob(null,'guest-'+job,{cls:job,gender:'male',race:'human'}));
  for(const p of team){
    p.lv=lv;p.statAlloc=G.recommendedAlloc(p.cls,lv);p.gold=20000;p.inv.red=220;
    p.twoOptions={...p.twoOptions,enabled:true,combo:true};
    if(p.cls==='knight'){
      p.gear.weapon=KnightGear.item(p,weapon);
      p.gear.shield=weapon==='sword'?KnightGear.item(p,'shield'):null;
    }
    G.applyGearBench('normal',lv,p);G.dev.refreshStats(p);p.hp=p.maxhp;
    if(walk){p.x=lead.x;p.y=lead.y;}
    else [p.x,p.y]=D.BOSS1.enter;
    ok(G.dispatch({type:'autoHunt',actorId:p.id,op:'start',route:'sweep',homeRed:5,aim:p===lead?'boss':'xp',follow:p===lead?null:lead.id}),'자동 사냥 '+p.cls);
  }
  ok(lead.autoHunt.aim==='boss' && G.bossReady(),'분지 도전 조건');
  if(weapon)ok(lead.gear.weapon.kind===weapon && !!lead.gear.shield===(weapon==='sword'),'기사 장비 '+weapon);
  // 보고서 7절처럼 입장한 전투와, 시작 위치에서 자동으로 관문을 찾는 경우를 모두 확인한다.
  if(!walk)ok(G.startBoss(),'관문 입장');
  let boss,begin,split=0,counts;
  for(let i=0;i<300/dt && !lead.dead && !lead.bossWinCur;i++){
    G.update(dt);
    if(G.S.boss){
      if(!boss){
        boss=G.S.boss.m;begin=walk?w.t:0;
        ok(G.liveState(lead).act==='boss','현황판 보스 표시');
        counts=team.map(p=>p.twoCount||0);
        ok(boss.max===D.BOSS1.hp && w.fieldHorde.paused,'무리 중지');
        ok(team.every(p=>HordeTrial.twoActive(p,w)),'두 단추 전투 유지');
      }
      split=Math.max(split,G.S.boss.split);
    }
  }
  const time=w.t-begin;
  ok(split===D.BOSS1.splits.length,'모든 분열 단계');
  ok(counts && team.every((p,i)=>p.twoCount>counts[i]),'전원 전투 참여');
  ok(boss && boss.hp<=0 && lead.bossWinCur && !lead.dead,'처치 '+cls);
  ok(!G.S.boss && !w.fieldHorde.paused,'들판 복원');
  for(let i=0;i<20 && !lead.autoHunt.stats.bosses;i++)G.update(dt);
  ok(lead.autoHunt.stats.bosses===1 && lead.autoHunt.bossCool>w.t,'자동 승리 집계·재도전 대기');
  return time;
}
const jobs=['knight','archer','crossbow','wizard','mage'];
ok(jobs.every(cls=>D.TWO_BUTTON.jobs[cls]),'두 단추 직업');
for(const cls of jobs)for(const weapon of cls==='knight'?['sword','greatsword','spear']:[null]){
  for(const size of [1,4]){
    for(const walk of [false,true]){
      const times=[235,236,237].map(seed=>run(cls,weapon,size,seed,walk));
      const mean=times.reduce((a,b)=>a+b,0)/times.length;
      print(cls,weapon||'',size+'인',walk?'자동 진입':'관문 시작',times.map(t=>t.toFixed(2)).join('/'),'평균',mean.toFixed(2));
    }
  }
}
print('PASS v235q-basin-boss · 단언 '+n+'개');
