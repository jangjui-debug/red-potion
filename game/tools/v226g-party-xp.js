// game/에서 jsc tools/v226g-party-xp.js -- .   v2.26g 자동 사냥 파티 처치 경험치 나누기: 들판(분지) 같은 레벨 4인 파티의 경험치 차이가 줄어드는지
const root='.';
load('./tools/headless-engine.js');
function check(ok,msg){if(!ok)throw Error(msg);}
function run(keep){
  window.SIM_WORKER=true;localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(2267);
  GAME.newGame('knight','male',{seed:2267,race:'human',twoPrologue:true,skipPrologue:true});
  DATA.GUILD_PARTY_XP.keep=keep;
  const team=[];
  for(const cls of ['knight','archer','crossbow','wizard']){
    const p=!team.length ? GAME.S.p : GAME.addGuestBlob(null,'x'+cls,{cls,gender:'female'});
    p.lv=16;p.xp=0;p.gold=20000;p.inv.red=150;p.twoOptions.enabled=true;
    GAME.applyGearBench('normal',p.lv,p);GAME.dev.refreshStats(p);p.hp=p.maxhp;
    check(GAME.dispatch({type:'autoHunt',actorId:p.id,op:'start',aim:'xp',follow:team[0]?.id,route:'sweep',homeRed:5}),'시작');
    team.push(p);
  }
  const xp0=team.map(p=>({lv:p.lv,xp:p.xp}));
  for(let i=0;i<30*360;i++)GAME.update(1/30);
  const tot=p=>{let t=p.xp;for(let l=16;l<p.lv;l++)t+=DATA.XP_NEXT[l-1];return t;};
  const xp=team.map(tot),kills=team.map(p=>p.kills||0),avg=xp.reduce((a,b)=>a+b,0)/4;
  return {keep,xp,kills,spread:+((Math.max(...xp)-Math.min(...xp))/avg*100).toFixed(0)};
}
const before=run(1),after=run(.6);
print(JSON.stringify(before));print(JSON.stringify(after));
check(after.spread<before.spread,'파티 경험치 차이 줄어듦');
check(after.xp.every(x=>x>0),'모두 경험치');
print('PASS v2.26g 파티 경험치 나누기 · 차이 '+before.spread+'% → '+after.spread+'%');
