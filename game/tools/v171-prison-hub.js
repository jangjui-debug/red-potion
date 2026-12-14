// jsc tools/v171-prison-hub.js -- .
const root=arguments[0]||'.';
load(root+'/tools/headless-engine.js');
load(root+'/tools/prison-bot.js');
const G=GAME,dt=.05;
const player=()=>G.S.world.localActor;
const send=(type,id)=>G.dispatch({actorId:player().id,type,id});
function check(ok,label){if (!ok) throw Error(label);}
function start(cls,seed){G.newGame(cls,'male',{race:'human',prologue:true,legacyOpening:true,seed});return player();}
function near(p,o){p.x=o.x;p.y=o.y;}
const starts=new Set(),placements=Array.from({length:4},()=>new Set());
for(let i=1;i<=64;i++){
  const p=start('knight',Math.imul(i,2654435761)>>>0),q=p.prologue;
  const startWing=q.wings.indexOf(-1);
  starts.add(startWing);
  check(new Set(q.wings).size===5 && PROLOGUE.floor(0,p.x,p.y,q.wings),'시작 감방');
  for(let role=0;role<4;role++) placements[role].add(q.wings.indexOf(role));
  const saved=JSON.stringify([q.wings,p.x,p.y]);
  G.saveGame();check(G.loadGame(),'불러오기');
  check(JSON.stringify([player().prologue.wings,player().x,player().y])===saved,'시작과 주민 배치 유지');
}
check(starts.size===5 && placements.every(s=>s.size===5),'다섯 시작 동과 주민 순열');

for(const cls of Object.keys(DATA.CLASSES)) for(const type of Object.keys(PROLOGUE.guards)){
  const p=start(cls,131),q=p.prologue;PROLOGUE.reset(p,1);
  const o=q.objects.find(o=>o.type===type && o.wing>=0);
  q.objects=q.objects.filter(v=>v.kind!=='enemy' || v===o);
  near(p,o);const before=p.hp;
  for(let i=0;i<100 && p.hp===before;i++) G.update(dt);
  const damage=(before-p.hp)/p.maxhp;
  check(damage===Math.floor(p.maxhp*.12)/p.maxhp,cls+'/'+type+' 피해 '+damage);
  send('attack',o.id);
  let hits=0;
  for(let i=0;i<240 && !o.done;i++) {
    const hp=o.hp;G.update(dt);if(o.hp<hp) hits++;
  }
  const expected=cls==='mage'?(type==='bow'?3:4):
    ['wizard','crossbow','peddler'].includes(cls) || type==='bow'?2:3;
  check(o.done && hits===expected,cls+'/'+type+' 평타 '+hits);
}

for(const hasKey of [false,true]) {
  const p=start('knight',131),q=p.prologue;PROLOGUE.reset(p,1);
  const exit=q.objects.find(o=>o.kind==='exit'),cell=q.objects.find(o=>o.role===0 && o.kind==='cell');
  near(p,exit);send('interact',exit.id);G.update(dt);check(q.act===1 && !q.focus,'큰 문 잠김');
  if(hasKey){
    const key=q.objects.find(o=>o.type==='key' && o.wing===cell.wing);
    near(p,key);send('attack',key.id);
    for(let i=0;i<100 && !key.done;i++) G.update(dt);
    check(q.keys.includes(cell.wing),'해당 동 열쇠 획득');
  }
  near(p,cell);send('attack',cell.id);
  let blows=0;
  for(let i=0;i<150 && !cell.done;i++){
    const hp=cell.hp;G.update(dt);if(cell.hp<hp)blows++;
  }
  check(q.rescued.includes(0) && (hasKey?blows===1:blows>1),'열쇠와 감방 문');
  near(p,exit);send('interact',exit.id);G.update(dt);check(q.act===2,'간수가 남아도 열린 출구');
}

for(const version of [1,2]) for(const act of [0,1,2]){
  start('knight',131);G.saveGame();const save=G.readSave(),rescued=act?[0,2]:[];
  save.prologue={act,zone:1,done:false,rescued,objects:[{kind:'exit',id:'exit',x:37,y:version===1?36:20}]};
  if(version===2) save.prologue.version=2;
  save.pos=[3,4];localStorage.setItem('red-potion-save-v1',JSON.stringify(save));
  check(G.loadGame(),'구 저장 '+version+'/'+act);
  const p=player(),q=p.prologue;
  check(G.readSave().prologue.version===4 && q.act===act && q.version===4 && (act===1?p.x===PROLOGUE.hub.x && p.y===PROLOGUE.hub.y:PROLOGUE.floor(act,p.x,p.y,q.wings)),'홀에서 재개');
  check(JSON.stringify(q.rescued)===JSON.stringify(rescued) && q.objects.filter(o=>o.kind==='cell' && o.done).length===(act===1?rescued.length:0),'구출 기록 보존');
}

const escapes=[[],[]];
function escape(all,seed){
  const p=start(all?'archer':'knight',seed),q=p.prologue;
  let seconds=0,bottles=0;
  for(let tick=0;tick<13500 && q.act<2;tick++){
    if(q.act===0 && q.bottle && !q.drank || p.hp<=p.maxhp*.55){
      if(send('drink') && q.act===1)bottles++;
    }
    const o=q.act===1?prisonTarget(p,all):q.objects.find(o=>!o.done);
    send(o.max?'attack':'interact',o.id);
    if(o.max && q.act)send('skill',o.id);
    const act=q.act,objects=q.objects;
    if(act===1)seconds+=dt;
    G.update(dt);check(p.hp>0,'무사 탈출');
    if(act===1 && q.act===2){
      const guards=objects.filter(o=>o.kind==='enemy' && o.done),loot=guards.filter(o=>o.dropped).length;
      check(loot>0 && loot<guards.length,'간수 확률 드랍');
      if(seed===131) print(all?'전원':'필수',Math.round(seconds)+'초','음용',bottles,'처치',guards.length,'드랍',loot);
    }
  }
  check(q.act===2 && q.rescued.length===(all?4:1),'탈출 성공');
  check(seconds>=(all?300:150) && seconds<=(all?390:210) && bottles>=6 && bottles<=12,'개별 탈출 시간과 음용 '+seed);
  escapes[+all].push([seconds,bottles]);
}
for(const all of [false,true]){
  escape(all,131);
  for(let i=1;i<=64;i++) escape(all,Math.imul(i,2654435761)>>>0);
}
for (const [k,rows] of escapes.entries()) {
  const mean=i=>rows.reduce((sum,r)=>sum+r[i],0)/rows.length;
  check(mean(0)>=(k?300:150) && mean(0)<=(k?390:210) && mean(1)>=6 && mean(1)<=12,'시드별 평균 시간·음용 '+mean(0)+'/'+mean(1));
}
// Sample independent worlds; each death goes through dispatch and the normal loot roll.
let sample=0;
for(let i=1;i<=200;i++){
  const p=start('knight',Math.imul(i,2654435761)>>>0);PROLOGUE.reset(p,1);
  const o=p.prologue.objects.find(o=>o.type==='club');near(p,o);send('attack',o.id);
  for(let j=0;j<100 && !o.done;j++) G.update(dt);
  check(o.done,'표본 처치');if(o.dropped)sample++;
}
check(sample>=90 && sample<=120,'물약 표본 '+sample+'/200');
print('드랍 표본',sample+'/200','다섯 시작 동',starts.size,'직업',Object.keys(DATA.CLASSES).length);
