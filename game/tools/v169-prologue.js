// jsc tools/v169-prologue.js -- .
const root=arguments[0]||'.';
load(root+'/tools/headless-engine.js');
load(root+'/tools/prison-bot.js');
function check(ok,message){if (!ok) throw Error(message);}
const G=GAME, key='red-potion-save-v1';
function send(type,fields={}){return G.dispatch({type,actorId:'local',...fields});}
const rand=rng(131);let calls=0;Math.random=()=>{calls++;return rand();};
G.newGame('knight');

check(calls===2 * firstFieldCount() && firstFieldSnapshot(G.S.mons),'시드 131');
G.saveGame();
const old=G.readSave(),pos=old.pos;
delete old.prologue;localStorage.setItem(key,JSON.stringify(old));
check(G.loadGame() && G.readSave().prologue.done && JSON.stringify(G.readSave().pos)===JSON.stringify(pos),'옛 저장 이전');
const races=Object.keys(DATA.RACES);
localStorage.setItem('red-potion-unlocks-v1',JSON.stringify({races:Object.fromEntries(races.map(r=>[r,true]))}));

for (const race of races) for (const cls of ['knight','archer']) {
  G.newGame(cls,'female',{race,prologue:true,legacyOpening:true,seed:131});
  let actor=G.S.world.localActor,reloaded=false,tellAt=0;
  const scenes=new Set();
  const all=cls==='archer',times=[0,0,0,0,0],pots=[0,0,0,0,0],dt=.05;
  for (let i=0;i<60000 && actor.prologue.act<5;i++) {
    const q=actor.prologue;
    check(actor.race===race && !send('recall'),'종족과 감옥 격리');
    if (!scenes.has(q.act)) {G.draw();scenes.add(q.act);}
    if (q.act===1 && q.objects.some(o=>o.kind==='enemy' && o.hp>0 && o.hp<o.max) && !reloaded) {
      const state=JSON.stringify(q),x=actor.x,y=actor.y;
      G.saveGame();check(G.loadGame(),'감옥 불러오기');actor=G.S.world.localActor;
      check(JSON.stringify(actor.prologue)===state && Math.abs(actor.x-x)<.01 && Math.abs(actor.y-y)<.01,'중간 저장');
      reloaded=true;continue;
    }
    if (q.act===0 && q.bottle && !q.drank || actor.hp<=actor.maxhp*.55) {
      if (send('drink')) pots[q.act]++;
    }
    const boss=q.objects.find(o=>o.kind==='boss');
    if (boss?.tell && boss.tell.at!==tellAt) {
      check(Math.abs(boss.tell.at-PROLOGUE.sceneTime(q,G.S.world)-1.5)<.0001,'내려치기 예고 1.5초');tellAt=boss.tell.at;
    }
    if (boss?.tell && Math.hypot(actor.x-boss.tell.x,actor.y-boss.tell.y)<2.15) {
      send('move',{x:boss.tell.x,y:boss.tell.y>4?1.4:6.6});
    } else {
      const target=q.act===1?prisonTarget(actor,all):q.objects.find(o=>!o.done && (all || o.kind!=='cell' || o.role===0));
      check(target,'목표');
      send(target.max?'attack':'interact',{id:target.id});
      if (q.act>0 && target.max) send('skill',{id:target.id});
    }
    times[q.act]+=dt;G.update(dt);
  }
  check(actor.prologue.act===5 && scenes.size===5 && tellAt>0 && reloaded && actor.homeRuin.well && actor.prologue.rescued.length===(all?4:1),'완주 '+race+'/'+cls);
  check(G.mapRegion==='home:'+DATA.RACES[race].homeTown && !G.canCoach('basin'),'성행 마차 잠금');
  check(times[2]>=(all?1:50) && times[2]<=(all?40:80) && pots[1]>=6 && pots[1]<=12,'간수장 시간·음용');


  print(race+' '+cls+' '+JSON.stringify(times.map(Math.round))+' bottles '+JSON.stringify(pots));
}
G.newGame('knight','male',{race:'human',prologue:true,legacyOpening:true});
const retry=G.S.world.localActor;
for (let i=0;i<18000 && !retry.prologue.rescued.includes(0);i++) {
  const q=retry.prologue;
  if (q.act===0 && q.bottle && !q.drank || retry.hp<retry.maxhp*.55) send('drink');
  const target=q.act===1?prisonTarget(retry,false):q.objects.find(o=>!o.done);
  send(target.max?'attack':'interact',{id:target.id});
  if (target.max && q.act) send('skill',{id:target.id});
  G.update(.05);
}
check(retry.prologue.rescued.includes(0),'재시작 준비');
const beforeDeath=[retry.inv.red,retry.gold];retry.hp=0;G.update(.05);
check(retry.prologue.act===1 && retry.x===PROLOGUE.hub.x && retry.hp===retry.maxhp &&
  retry.prologue.rescued.includes(0) && retry.inv.red>=beforeDeath[0] && retry.gold===beforeDeath[1],'무벌칙 막 재시작');
G.newGame('knight','male',{race:'human',skipPrologue:true});
check(G.S.world.localActor.prologue.done && G.mapRegion==='home:spring_hollow' && G.canCoach('basin'),'건너뛰기');
const home=DATA.HOMELANDS.spring_hollow, actor=G.S.world.localActor;
check(G.takeCoach('basin'),'샘골 역마차');
[actor.x,actor.y]=home.parentLink.parentAt;
check(!G.inTown(actor.x,actor.y) && send('move',{x:actor.x,y:actor.y,talk:true}),'성 밖 샘골 표지');
G.update(.05);
check(G.mapRegion==='home:'+home.id,'샘골 입구 터치 이동');
for (const color of Object.values(PROLOGUE.colors)) {
  const [r,g,b]=color.slice(1).match(/../g).map(s=>parseInt(s,16));
  check(g>=r*.73 || b>=r,'적성 빨강 '+color);
}
