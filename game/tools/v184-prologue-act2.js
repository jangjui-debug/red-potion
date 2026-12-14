// jsc tools/v184-prologue-act2.js -- .
load((arguments[0]||'.')+'/tools/v182-prologue-act1.js');
const joined=[],acted=new Set();
let peak=0,tell=false,heavy=false;
for(const scene of [5,6]) results.push(playScene(scene,(w,h,p)=>{
  if(h.party.length>joined.length) joined.push(h.party.at(-1).cls);
  for(const ally of h.party) if(ally.shotAt || ally.attackT>0) acted.add(ally.cls);
  if(scene===6) {
    peak=Math.max(peak,h.active);
    for(const m of w.monsters) if(m.elite) {if(m.tell) tell=true;if(m.attackAt!=null) heavy=true;}
    check(w.monsters.every(m=>!(m.flee>w.t)),'도주');
  }
}));
check(joined.join()==='peddler,wizard,archer,knight' && acted.size===4,'구출 대열 '+joined+' / '+[...acted]);
check(tell && heavy && peak>12,'군락·강공격 '+[tell,heavy,peak]);
check(world().localActor.prologue.act===3 && world().localActor.prologue.rescued.join()==='0,1,2,3','지상 이음매');
const total=results.reduce((sum,r)=>sum+r.t,0);
print('장면 1~6 '+total.toFixed(2)+'초');

// Keep the cart and signpost on the normal route to scene seven.
for(let i=0;i<8000 && !world().horde && world().localActor.prologue.act===3;i++) {
  const p=world().localActor,q=p.prologue,live=q.objects.filter(o=>!o.done);
  const target=live.find(o=>o.kind==='cart') || live.find(o=>o.kind==='enemy') || live.find(o=>o.kind==='exit' || o.kind==='well');
  send(target.max?'attack':'interact',{id:target.id});
  if(target.max) send('skill',{id:target.id});
  if(p.hp<p.maxhp*.65) send('drink',{kind:'red'});
  G.update(.05);
}
check(world().horde.escape.scene===7,'마차와 마을 어귀 연결');

window.location={search:'?dev=1'};
start();
for(let scene=2;scene<=5;scene++) {
  check(send('escapeDev') && world().horde.escape.scene===scene,'개발 순환 '+scene);
}
function approachObject() {
  const w=world(),p=w.localActor,obj=G.escapeObject(w.horde);
  check(obj && !send('interact'),'거리 제한');
  for(let i=0;i<400;i++) {
    walk(p,obj);
    if(send('interact')) {walk(p,p);return;}
    G.update(.05);
  }
  throw Error('조사 불가 '+obj.label);
}
approachObject();
G.update(.05);
let w=world(),p=w.localActor,h=w.horde;
p.hp=p.maxhp*.2;
G.update(.05);
check(p.hp>=p.maxhp*.5 && h.escape.aidReady>w.t,'약장수 비상 회복');
p.hp=p.maxhp*.2;G.update(.05);check(p.hp<p.maxhp*.4,'비상 회복 연속 금지');
const checkpoint=[p.inv.red,h.escape.aidReady];
G.saveGame();check(G.loadGame(),'구출 중 불러오기');
w=world();p=w.localActor;h=w.horde;G.update(.05);
check(p.x===69.5 && p.inv.red===checkpoint[0] && h.escape.aidReady===checkpoint[1] &&
      h.party.length===1 && h.party[0].cls==='peddler','구출·재고·재사용 보존');
p.hp=0;G.update(.05);

check(w.horde!==h && p.hp===p.maxhp && p.inv.red===3 && p.x===69.5,'입구와 세 병');
h=w.horde;
while(!h.active) {walk(p,G.escapeTarget(p,w));G.update(.05);}
p.inv.red=2;
for(let i=0;i<1500 && !h.totals.kills;i++) {walk(p,p);send('attack');send('fieldSkill',{slot:0});G.update(.05);}
check(h.totals.kills>=1 && p.inv.red>=3,'첫 처치 확정 보급');
send('escapeDev');h=w.horde;
check(h.escape.scene===6,'개발 광장');
let overlap=false;
for(const direction of ['w','s']) {
  send('move',{directions:{w:direction==='w',s:direction==='s',a:false,d:false}});
  for(let step=0;step<32;step++) {
    const x=p.x,y=p.y;G.update(.05);
    const moved=Math.hypot(x-p.x,y-p.y);
    check(Math.abs(moved-p.c.spd*.05)<1e-6,'동료 대열 안에서 온전한 이동 속도');
    if(h.party.some(a=>Math.hypot(a.x-p.x,a.y-p.y)<.35)) overlap=true;
  }
}
walk(p,p);check(overlap && Math.abs(p.x-69.5)<1e-6,'동료 관통과 되돌아오기');
approachObject();
while(h.waveIndex===0) {walk(p,G.escapeTarget(p,w));G.update(.05);}
walk(p,p);
while(h.waveIndex<3) G.update(.05);
check(h.active===38 && h.elites===2,'광장 최대 마릿수 '+h.active);
const ms=[];
for(let i=0;i<400;i++) {
  const before=preciseTime();G.update(.005);ms.push((preciseTime()-before)*1000);
  check(h.active===38,'최대 부하 유지');
}
print('광장 38마리 + 동료 4명 400틱 평균 '+(ms.reduce((a,b)=>a+b)/400).toFixed(3)+'ms · 최대 '+Math.max(...ms).toFixed(3)+'ms');
G.saveGame();check(G.loadGame(),'광장 중간 저장');w=world();p=w.localActor;G.update(.05);
check(p.x===69.5 && w.horde.escape.barrel && !w.horde.active && w.horde.party.length===4,'광장 입구 복귀');
check(send('escapeDev') && w.horde.escape.scene===7,'개발 어귀 진입');

for(const cls of Object.keys(DATA.CLASSES).filter(cls=>cls!=='knight')) {
  G.newGame(cls,'male',{prologue:true});
  check(!world().horde && world().localActor.prologue.act===0,cls+' 독방');
}
for(const done of [false,true]) {
  G.newGame('knight','male',done?{skipPrologue:true}:{prologue:true,legacyOpening:true});
  const old=JSON.stringify(world().localActor.prologue);G.saveGame();
  check(G.loadGame() && !world().horde && JSON.stringify(world().localActor.prologue)===old,'기존 저장');
}
start();delete world().horde.escape.edition;G.saveGame();check(G.loadGame(),'v1.83 진행 저장');
for(let i=0;i<4;i++) send('escapeDev');
check(!world().horde && world().localActor.prologue.act===1,'이전 기사 구출 이음매');
