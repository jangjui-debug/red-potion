// jsc tools/v182-prologue-act1.js -- .
const root=arguments[0] || '.';
load(root+'/tools/headless-engine.js');
const G=GAME,world=()=>G.S.world;
const send=(type,fields={})=>G.dispatch({type,actorId:world().localActor.id,...fields});
function check(ok,label){if(!ok) throw Error(label);}
function start(){G.newGame('knight','male',{prologue:true,seed:131});}
function walk(p,to) {
  const x=to.x-p.x,y=to.y-p.y,horizontal=x-y,vertical=x+y;
  send('move',{directions:{
    w:vertical<-.15 && -vertical>Math.abs(horizontal)*.42,
    s:vertical>.15 && vertical>Math.abs(horizontal)*.42,
    a:horizontal<-.15 && -horizontal>Math.abs(vertical)*.42,
    d:horizontal>.15 && horizontal>Math.abs(vertical)*.42
  }});
}
function playScene(scene,observe=()=>{}) {
  const w=world(),p=w.localActor,h=w.horde;
  let t=0,drank=0,cast=0,swaps=0,swapped=-1;
  check(h.escape.scene===scene,'시작 장면 '+scene);
  while(w.horde===h && t<420) {
    const obj=G.escapeObject(h),target=G.escapeTarget(p,w);
    if(obj && Math.hypot(obj.x-p.x,obj.y-p.y)<=2) send('interact');
    else if(h.active && target?.id) {
      walk(p,p);send('attack');
      if(h.escape.rack && swapped!==h.waveIndex && send('fieldSkill',{key:'weapon'})) {swapped=h.waveIndex;swaps++;}
      for(let slot=0;slot<3;slot++) if(send('fieldSkill',{slot})) cast++;
    } else if(target) walk(p,target);
    if(p.hp<p.maxhp*.8 && send('drink',{kind:'red'})) drank++;
    observe(w,h,p);G.update(.05);t+=.05;
    check(p.lockT<=.300001,'입력 잠금 '+scene+' '+p.lockT);
    check(w.horde===h || w.horde?.escape.scene!==scene,'봇 쓰러짐 '+scene+' '+t);
  }
  check(w.horde!==h,'통과 실패 '+JSON.stringify([scene,p.x,p.y,h.waveIndex,h.active,h.residents,p.focusId]));
  print('장면 '+scene+' '+t.toFixed(2)+'초 · 음용 '+drank+' · 기술 '+cast+' · 무기 '+swaps);
  return {t,drank,cast,swaps};
}
// Verify the first potion lesson separately so the timed traversal starts fresh.
start();
window.location={search:'?dev=1'};
send('escapeDev');
let lesson=world().horde,hero=world().localActor;
const chest=G.escapeObject(lesson);
check(!send('interact') && !send('drink',{kind:'red'}),'상자 접근 전 잠금');
while(!send('interact')) {walk(hero,chest);G.update(.05);}
check(lesson.active===7,'상자 개봉 즉시 첫 무리');
walk(hero,hero);
G.saveGame();check(G.loadGame(),'상자 저장');
lesson=world().horde;hero=world().localActor;
check(hero.x===69.5 && hero.inv.red===5 && !G.escapeObject(lesson),'입구 재개 및 중복 보급 방지');
hero.hp=hero.maxhp*.34;G.update(.05);
check(lesson.escape.warned && lesson.slow===1.5,'위기 예고');
const clockBefore=world().t;
for(let i=0;i<30;i++) G.update(.05);
check(Math.abs(world().t-clockBefore-.75)<1e-7,'위기 절반 속도');
G.update(.05);check(!lesson.slow,'한 번만 감속');
start();
const results=[];
for(let scene=1;scene<=4;scene++) {
  const h=world().horde,e=h.escape;
  check(!G.escapeAllowed(e,'weapon') && !G.escapeAllowed(e,'autoSkills'),'거치대 전');
  check(G.escapeAllowed(e,'potion')===(scene>=3) && G.escapeAllowed(e,'skill0')===(scene>=3),'해금 순서');
  for(let i=10;i<=69;i++) check(h.open(i-1,i)&&h.open(i+1,i)&&h.open(i,i),'통로 폭');
  results.push(playScene(scene,(w,h,p)=>{
    check(w.monsters.every(m=>m.dead || h.open(m.x,m.y)),'벽 밖 몬스터');
    if(scene===4 && e.swaps) {
      check(p.gear.weapon.kind===(e.swaps===1?'greatsword':'spear') && !p.gear.shield,'무기 순서와 방패 해제');
    }
  }));
}
check(results[1].drank && results[2].cast && results[3].swaps===2,'실제 전투 입력');
