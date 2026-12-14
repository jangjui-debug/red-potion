// jsc tools/v173-prologue-combat.js -- .
const root=arguments[0] || '.';
const originalRead=readFile,numbers=[];
globalThis.readFile=path=>{
  const src=originalRead(path);
  if (!path.endsWith('/js/game.js')) return src;
  const mark='function floatText(x, y, text, color, big, opts) {';
  return src.replace(mark,mark+'numbers.push(String(text));');
};
load(root+'/tools/party-engine.js');
globalThis.readFile=originalRead;
const dt=.05;
function start(cls='knight',roles=[]) {
  G.newGame(cls,'male',{race:'human',prologue:true,legacyOpening:true,seed:131});
  const p=G.S.world.localActor;
  p.prologue.rescued=roles.slice();PROLOGUE.reset(p,2);
  return p;
}
function order(p,type,o){return G.dispatch({actorId:p.id,type,id:o.id,slot:1});}
function step(n){for(let i=0;i<n;i++) G.update(dt);}
let hits=0,kills=0,gulps=0;
for (const [key,observe] of [['hit',()=>hits++],['killConfirm',()=>kills++],['gulp',()=>gulps++]]) {
  const fn=G.SFX[key];G.SFX[key]=(...args)=>{observe();return fn(...args);};
}
// Compare the same skill against an unarmoured single target in both engines.
for (const cls of ['knight','berserker','dual','lancer','archer','wizard','crossbow','thrower']) {
  const p=fresh(1,cls,1);outside(p);
  const m=F.spawnMon('slime',p.x+.7,p.y);
  Object.assign(m,{d:{...m.d,def:0,atk:0,spd:0},hp:2000,max:2000,atkCd:999,bossProp:true});
  p.target=m;p.atkCd=999;G.useSkill();step(30);
  const expected=2000-m.hp;
  const hero=start(cls),o=hero.prologue.objects[0];
  Object.assign(o,{hp:2000,max:2000,x:hero.x+.7,y:hero.y});
  hero.atkCd=999;
  const before=hits,numberStart=numbers.length;order(hero,'skill',o);step(30);
  check(expected>0 && 2000-o.hp===expected,cls+' 스킬 피해 '+(2000-o.hp)+' / '+expected);
  check(hits>before && numbers.slice(numberStart).filter(n=>/^\d/.test(n)).length>=hits-before,cls+' 타격마다 수치와 명중음');
}
{
  const p=start(),q=p.prologue,o=q.objects[0];
  o.x=p.x+.8;o.y=p.y;o.hp=4;p.hp-=16;p.inv.red=1;
  const before=[hits,kills,gulps,numbers.length];
  check(G.dispatch({type:'drink',actorId:p.id,kind:'red'}),'물약 사용');
  order(p,'attack',o);step(18);
  check(o.done && hits===before[0]+1 && kills===before[1]+1 && gulps===before[2]+1,'명중·처치·음용 효과음');
  check(numbers.slice(before[3]).some(n=>/^\d+/.test(n)),'치명타 피해 숫자');
}
function warden(roles,cls='knight') {
  const p=start(cls),q=p.prologue;
  PROLOGUE.reset(p,1);
  const publicClock=G.S.world.t,fieldSeed=G.S.world.seed,field=JSON.stringify(G.S.mons);
  for(const role of roles) {
    const cell=q.objects.find(o=>o.kind==='cell' && o.role===role);
    p.x=cell.x;p.y=cell.y;
    order(p,'attack',cell);
    for(let i=0;i<180 && !cell.done;i++) G.update(dt);
    check(cell.done && q.followers.some(n=>n.role===role) && PROLOGUE.hint(p,G.S.world).includes(PROLOGUE.roles[role]),'감방 합류와 역할 안내');
  }
  check(q.rescued.join()===roles.join(),'구출 순서');
  const exit=q.objects.find(o=>o.kind==='exit');p.x=exit.x;p.y=exit.y;
  order(p,'interact',exit);step(1);
  check(q.act===2 && G.S.world.t===publicClock && G.S.world.seed===fieldSeed && JSON.stringify(G.S.mons)===field,'첫 전투의 공용 세계 격리');
  const boss=q.objects[0];
  p.hp-=24;p.inv.red=24;
  for (let i=0;i<2400 && !boss.done;i++) {
    if(p.hp<p.maxhp*.55) G.dispatch({type:'drink',actorId:p.id});
    order(p,'attack',boss);order(p,'skill',boss);G.update(dt);
    if (boss.done) {
      check(q.followers.every(n=>n.damage>0) && q.followers.find(n=>!n.role).healed>0,'역할별 전투 '+JSON.stringify(q.followers));
      return (i+1)*dt;
    }
  }
  throw Error('간수장 제한 시간');
}
const alone=warden([0]);
for (const order of [[0,1,2,3],[2,3,1,0],[3,0,2,1],[1,2,0,3]]) {
  const party=warden(order);
  check(party<=alone*.5,'간수장 시간 '+order+' '+party+'/'+alone);
  print('간수장',order.join(''),party,alone);
}
for(const cls of Object.keys(D.CLASSES)) {
  const solo=warden([0],cls),group=warden([0,1,2,3],cls);
  check(group<=solo/2,cls+' 간수장 시간 '+group+'/'+solo);
}
{
  const p=start('knight',[0,1,2,3]),q=p.prologue;
  PROLOGUE.reset(p,1);
  for (const o of q.objects.filter(PROLOGUE.hostile)) {
    const pack=q.objects.filter(v=>PROLOGUE.hostile(v) && Math.hypot(v.x-o.x,v.y-o.y)<3);
    check(pack.length>=2 && pack.length<=4,'간수 무리 '+o.id);
  }
  const porter=q.followers.find(n=>n.role===2);
  p.inv.red=24;const bottle={id:'test-drop',kind:'enemy',x:porter.x+6,y:porter.y,hp:0,max:1,done:true,pickup:true};
  q.objects.push(bottle);
  check(PROLOGUE.redRoom(p)===12,'창고지기 증설');
  G.update(dt);check(p.inv.red===25 && !bottle.pickup && Math.hypot(p.x-bottle.x,p.y-bottle.y)>2.5,'짐꾼 원거리 수거');
  p.inv.red=36;bottle.pickup=true;G.update(dt);
  check(bottle.pickup && p.inv.red===36,'가득 찬 가방은 바닥에 보존');
  const tank=q.followers.find(n=>n.role===1);
  const guard=q.objects.find(o=>o.type==='club');
  Object.assign(tank,{x:guard.x,y:guard.y,hp:1,next:999});guard.awake=true;guard.next=0;
  step(1);check(tank.hp===0,'동료 피격으로 쓰러짐');
  guard.done=true;step(170);check(tank.hp>0,'8초 뒤 기상');
  for (const act of [5,6]) {
    PROLOGUE.homeAct(p,act);const quest=q.objects[0];
    order(p,'interact',quest);step(80);
    check(q.objects.filter(o=>o.kind==='hunt').length===3,'사냥 무리 '+act);
  }
  PROLOGUE.homeAct(p,7);
  for (let wave=1;wave<=4;wave++) {
    const live=q.objects.filter(o=>o.kind==='raider' && !o.done);
    check(q.wave===wave && live.length===(wave===4?4:3),'습격 물결 인원');
    if (wave===4) check(live.some(o=>o.name.includes('우두머리')),'마지막 우두머리');
    if (wave===2 || wave===3) {
      live[0].hp=0;
      if(wave===2) q.gate.hp=0;else p.hp=0;
      step(1);check(q.wave===wave && q.objects.filter(o=>o.kind==='raider').every(o=>o.hp===o.max),'현재 물결 복구');
    }
    for(const o of q.objects.filter(o=>o.kind==='raider')) o.hp=0;
    step(1);
  }
}
// Different release labels share the v3 opening schema in 1.71 and 1.72.
for(const version of [0,2,3,3]) for(const act of [0,1,2,3,4,5,6,7]){
  const p=start('knight',[0,2]);
  if (act===0) p.hp=p.maxhp;
  if(act>=5) PROLOGUE.homeAct(p,act);else PROLOGUE.reset(p,act);
  p.homeRuin.buildings={shop:true};G.saveGame();
  const d=G.readSave();d.prologue.version=version;d.prologue.objects=[];d.pos=[.01,.01];
  localStorage.setItem('red-potion-save-v1',JSON.stringify(d));
  check(G.loadGame(),'저장 읽기');
  const after=G.S.world.localActor,q=after.prologue;
  check(q.version===4 && q.act===act && q.rescued.join()==='0,2' && after.homeRuin.buildings.shop &&
    (act!==0 || after.hp<after.maxhp) && q.objects.length && PROLOGUE.mapFor(after).open(Math.floor(after.x),Math.floor(after.y)),'막 처음에서 이어하기 '+version+'/'+act);
}
for(const name of ['v169-prologue','v172-prologue-path']){
  const env=createGlobalObject();env.arguments=[root];env.load(root+'/tools/'+name+'.js');
}
