// v1.16 단일 평타와 범위 상한을 적용한 검사.
// jsc tools/v088-skills4.js -- .
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');
function arena(cls,lv=18) {
  G.holdPotion(null);
  const p=fresh(1,cls,lv);
  outside(p); p.mp=p.maxmp=200; p.atkCd=999;
  return p;
}
function foe(dx,dy=0) {
  const p=G.S.p, m=F.spawnMon('slime',p.x+dx,p.y+dy);
  m.d={...m.d,def:0,spd:0,aggro:0}; m.bossProp=true; m.target=p; m.atkCd=999;
  m.start=[m.x,m.y]; m.hits=[]; let hp=m.max=10000;
  Object.defineProperty(m,'hp',{get:()=>hp,set(v){if(v<hp)m.hits.push(hp-v);hp=v;}});
  return m;
}
function step(n) { for(let i=0;i<n;i++) G.update(.01); }
function fixed(m) {
  check(close(m.x,m.start[0]) && close(m.y,m.start[1]) && !m.heroPush && !m.hitStunT &&
    !m.boneSlow && !m.slowT && !m.rootT && !(m.staggerUntil>G.S.t),'새 공격이 적 위치와 행동을 보존');
}
const classes=['crossbow','thrower','mage','peddler'];
const names=[['무거운 끝탄','저격','공성 볼트'],['도탄 폭발','폭탄 비수','연쇄 기폭'],
  ['주인의 피','뼈 가시','일제 내려치기'],['끓는 솥','약통 굴리기','맞불']];
for (const [i,cls] of classes.entries()) {
  const row=D.skills[cls].slots;
  for(const [j,key] of ['passive2','button2','ultimate'].entries()) {
    const lv=[[12,1,3,12][i],7,18][j];
    check(row[key].name===names[i][j] && !D.skillOpen(cls,key,lv-1) && D.skillOpen(cls,key,lv),'해금 '+row[key].name);
  }
  const p=arena(cls,6); p.target=foe(1);
  check(!G.useSkill2() && !p.skill2Cd,'6레벨 X 잠금');
  p.lv=7;
  check(G.useSkill2() && p.skill2Cd===[12,10,10,12][i] && !G.useSkill2(),'7레벨 X · 재사용');
}
for(const type of ['small','large','elite','boss']) {
  const p=arena('crossbow'), m=foe(2); p.target=m;
  if (type==='large') m.d.bodySize='l';
  if (type==='elite') m.elite=true;
  if (type==='boss') m.dungeonBoss={};
  check(G.useSkill2(),'저격');
  step(35);
  p.hp-=10; const n=p.potsUsed,h=p.hp;
  G.holdPotion('red'); G.holdPotion(null);
  check(p.potsUsed===n+1 && p.hp===h+Math.min(10,G.potHeal('red')),'겨냥 도중 즉시 회복');
  step(24); check(!m.hits.length,'0.59초 명중 전');
  step(1);
  const mult=type==='small'?1.8:2.3;
  check(m.hits.length===1 && m.hits[0]===Math.round(G.sharpenedAttack(p)*mult),'0.60초 저격 배율 '+type);
  fixed(m);
}
for (const lv of [11,12,17,18]) {
  const p=arena('crossbow',lv), m=foe(1.4), side=foe(1.4,.7);
  p.tech.bolts=1; F.basicAttack(m); step(23);
  check(side.hits.length===+(lv>=12) && (lv<12 || side.hits[0]===Math.round(m.hits[0]*.5)),'끝탄 주변 충격');
  check(p.skillCharge===+(lv>=18),'탄창 끝탄만 충전');
  fixed(side);
}
{
  const p=arena('crossbow'), m=foe(2), front=foe(1), back=foe(6), off=foe(4,.8), behind=foe(-1);
  p.target=m; p.skillCharge=D.skills.crossbow.slots.ultimate.need;
  G.useSkill2(); step(60);
  check(!p.skillCharge && [front,m,back].every(o=>o.hits.length===1) &&
    !off.hits.length && !behind.hits.length,'공성 볼트 전방 직선 전체 한 번');
  [front,m,back].forEach(fixed);
}
{
  const p=arena('thrower'), m=foe(2), others=[foe(2,.65),foe(2,-.7),foe(2.8),foe(3.6)];
  p.target=m; p.skillCharge=D.skills.thrower.slots.ultimate.need;
  check(G.useSkill2() && !p.skillCharge,'연쇄 기폭 준비 소비');
  m.x+=.1; m.start[0]=m.x;
  step(49); check(!m.hits.length && close(p.tech.bombs[0].x,m.x),'붙은 표적 따라가기');
  step(1);
  check(m.hits.length===1 && p.tech.bombs.length===3 && p.tech.bombs.every(b=>b.small && !b.chain) &&
    new Set(p.tech.bombs.map(b=>b.target)).size===3,'작은 폭탄 세 적');
  step(50);
  const hits=others.reduce((s,o)=>s+o.hits.length,0);
  check(!p.tech.bombs && hits>3,'옮겨 붙은 폭탄 터짐');
  step(60); check(hits===others.reduce((s,o)=>s+o.hits.length,0),'재전파 없음');
  [m,...others].forEach(fixed);
}
{
  const p=arena('thrower'), hp=p.hp;
  check(G.useSkill2() && !p.tech.bombs[0].target,'무표적 발밑');
  const m=foe(.5); step(49); check(!m.hits.length,'발밑 지연');step(1);
  check(m.hits.length===1 && hp===p.hp,'발밑 폭발과 자기 피해 없음');
}
{
  const p=arena('thrower'), m=foe(1), other=foe(1,.8);
  p.tech.knives=5; F.basicAttack(m); step(40);
  check(other.hits.length===1 && p.skillCharge===1,'실제 도탄 한 번에 한 칸');
}
{
  const p=arena('mage'), m=foe(1), side=foe(1,.65); p.target=m;
  p.mp=7;check(!G.useSkill2() && !p.skill2Cd,'마나 부족');
  p.mp=200; G.useSkill(); step(82);
  const troops=G.S.skels;
  check(troops.length===2,'실제 소환');
  for (const s of troops) {s.atkCd=999; s.rise=0;}
  // An expired summon still present in the update list must not strike.
  troops.push({...troops[0],expire:0});
  p.skillCharge=D.skills.mage.slots.ultimate.need;
  const mp=p.mp;
  check(G.useSkill2() && p.mp===mp-8 && !p.skillCharge && p.tech.slam.troops.length===2,'뼈 가시 마나와 살아 있는 군단');
  check(m.hits.length===1 && side.hits.length===1,'가시 단발 광역');fixed(m);fixed(side);
  step(16); check(m.hits.length===3 && side.hits.length===1 && !p.skillCharge,'두 해골이 표적에만 한 번씩');
  fixed(m);fixed(side);step(17);check(!p.tech.slam,'돌격 종료');
  const s=troops[0]; s.target=m;s.x=m.x;s.y=m.y;s.atkCd=0;
  step(1);check(p.skillCharge===1,'해골 평타 충전');
}
{
  const p=arena('peddler',12), m=foe(1), far=foe(1.9);
  p.target=m;
  step(299);check(!m.hits.length,'3초 전 불똥 없음');
  step(1);check(m.hits.length===1 && !far.hits.length && m.hits[0]===Math.round(G.sharpenedAttack(p)*.38),'3초에 가까운 적 하나');
  step(200); G.padKeys.d=true; step(5); G.padKeys.d=false;
  check(!p.tech.boilTime,'걸으면 시간 초기화');
  p.target=m;step(298);check(m.hits.length===1,'다시 선 뒤 새 3초');
  fixed(m);
}
{
  const p=arena('peddler'), m=foe(1), far=foe(4), side=foe(1,.65);
  step(1); p.target=m;
  check(!!p.haul.cart,'수레 적재');
  const stock=p.haul.cart.red, hp=p.hp;
  F.hurtPlayer(20,m);step(301);
  F.hurtPlayer(12,m);
  check(p.hp===hp-32,'받은 피해 전량');
  p.skillCharge=D.skills.peddler.slots.ultimate.need;
  p.target=far; const bag=p.inv.red;
  const count=m.hits.length, sideCount=side.hits.length;
  G.useSkill2(); check(!!p.tech.barrel && !p.skillCharge,'약통 출발');
  F.hurtPlayer(8,m);step(40);
  check(!p.tech.barrel && m.hits.length===count+2 && side.hits.length===sideCount+2 &&
    !far.hits.length,'약통이 첫 적에서 터지고 맞불 한 번');
  check(m.hits.at(-1)===20 && p.hp===hp-40,'충돌 시각의 최근 3초만 반격, 피해 감소 없음');
  check(stock===p.haul.cart.red && p.inv.red===bag,'수레와 가방 재고 보존');
  fixed(m);fixed(side);
  p.target=m;G.useSkill();G.drink('red');
  check(p.skillCharge===1,'붉은 김 한 번에 한 칸');
}
{
  const p=arena('peddler',7), shooter=foe(4);
  p.target=shooter; G.useSkill2(); p.target=null;
  step(90);
  check(shooter.hits.length===1 && !p.tech.barrel,'원거리 표적까지 굴러서 명중');
  fixed(shooter);
}
// Compare the actual skeleton paths during the visible dash, with the same stationary target.
function slamPaths(empowered) {
  const p=arena('mage'), m=foe(3); p.target=m;
  G.useSkill(); step(82);
  const troops=G.S.skels;
  for (const s of troops) { s.atkCd=999; s.rise=0; }
  if (empowered) p.skillCharge=D.skills.mage.slots.ultimate.need;
  G.useSkill2();
  const path=[];
  for (let i=0;i<32;i++) { step(1); path.push(troops.map(s=>[s.x,s.y])); }
  return JSON.stringify(path);
}
check(slamPaths(false)===slamPaths(true),'일제 내려치기 중 해골 길막 위치와 시간 보존');
for(const cls of classes) for(const death of [false,true]) {
  const p=arena(cls), m=foe(1); p.target=m;
  p.skillCharge=D.skills[cls].slots.ultimate.need;
  G.useSkill2(); p.skillCharge=1;
  if(death){ p.hp=1; F.hurtPlayer(2,m);check(p.dead,'사망');G.respawn(); }
  else check(G.switchClass('knight'),'전직');
  const count=m.hits.length;p.atkCd=999;p.target=null;step(120);
  check(!p.skillCd && !p.skill2Cd && !p.skillCharge && !p.tech.snipe && !p.tech.bombs && !p.tech.slam &&
    !p.tech.barrel && !p.tech.boilTime && !p.tech.wounds && m.hits.length===count,'정리 '+cls);
}
for (const cls of classes) {
  const p=arena(cls);
  p.skillCd=3; p.skill2Cd=4; p.skillCharge=2;
  G.saveGame(); const old=G.readSave();
  check(G.loadGame() && G.S.p.skillCd===3 && G.S.p.skill2Cd===4 && G.S.p.skillCharge===2,'두 버튼·게이지 저장 '+cls);
  delete old.skillTimers;
  localStorage.setItem('red-potion-save-v1',JSON.stringify(old));
  check(G.loadGame() && !G.S.p.skill2Cd && !G.S.p.skillCharge &&
    G.S.p.skillCd===(cls==='peddler'?3:0),'v0.87 저장과 달이기 재사용 복원 '+cls);
}
{
  const engineUI=UI;
  (0,eval)(readFile(root+'/js/ui.js'));
  document.getElementById('skill-book').showModal=function(){ this.open=true; };
  check(Object.keys(D.skills).length===10 && D.skillOrder.length===5,'열 직업과 다섯 칸');
  for (const cls of Object.keys(D.CLASSES)) {
    arena(cls);UI.openSkillBook();
    const html=document.getElementById('skill-cells').innerHTML;
    check(!html.includes('준비 중') && D.skillOrder.every(k=>{
      const s=D.skills[cls].slots[k]; return s.implemented && html.includes(s.name);
    }),cls+' 스킬 표');
  }
  globalThis.UI=engineUI;
}
function digest(str) {
  let h=2166136261;
  for (const c of str) h=Math.imul(h^c.charCodeAt(0),16777619);
  return h>>>0;
}
const others=Object.keys(D.CLASSES).filter(k=>!classes.includes(k));
check(digest(JSON.stringify(others.map(k=>[k,D.CLASSES[k],D.skills[k],D.GUILD.classes[k]])))===0x3fc52386,'v0.87 여섯 직업 정의');
check(digest(JSON.stringify(D.GUILD.classes))===0x96adcede &&
  digest(JSON.stringify(Object.values(D.skills).map(s=>s.member)))===0x66536318,'열 길드 대원과 영웅 특기 정의');
// v0.90 replaced escort specialties. Replay all ten legacy defender roles against the v0.89 traces.
{
  const env=createGlobalObject(); env.base=root; env.root=root;
  env.eval("Function('arguments',readFile(base+'/tools/v090-party2.js'))([base,'duties'])");
}
load(root+'/tools/historical-skills.js');
// v1.14 물약 간격·잔열과 피격 밀림에 따라 같은 씨앗의 전투 기록이 달라졌다.
const golden={knight:927830716,wizard:2661982029,dual:2304389542,archer:561515510,lancer:1841447034,berserker:627840270}; // v1.48 요새 1층 조정 반영
const levels={cave:5,lookout:5,den:8,watch:8,mine:11,fort:11,crypt:12,spire:12};
for (const cls of others) {
  let lines='';
  for (const [key,lv] of Object.entries(levels)) {
    const runs=[['all',0]];
    if (key==='cave' || key==='mine') runs.push([key==='cave'?4:5,3]);
    for (const [floor,party] of runs) {
      const env=createGlobalObject(); env.root=root;
      env.historicalEscortTargets=true; env.args=[root,'shortest',key,String(floor),'6',String(party),String(lv),cls,'1',historicalWalkDefense(cls,lv),'--passive','--generation=75'];
      lines+=env.eval("let out='';Function('arguments','print',readFile(root+'/tools/v062-walk.js'))(args,s=>out+=s+'\\n');out;");
    }
  }
  check(digest(lines)===golden[cls],'v0.93 전체 걷기 180판 '+cls);
}
load(root+'/tools/gfx-engine.js');load(root+'/tools/v086-frame.js');
for (const [name,cls,color] of [
  ['crossbowSnipe','crossbow','#e3b15c'],['throwerBomb','thrower','#ffcb68'],
  ['mageSpikes','mage','#e9e6cd'],['peddlerBarrel','peddler','#bb8552']
]) {
  const env=boot('high');env.name=name;env.ink=color;
  env.eval("window.gfxPreview=true;PIXEL_ENV.whenReady=()=>Promise.resolve();localStorage.setItem('red-potion-save-v1','원본');");
  env.eval("var ready=false;GAME.gfx.demo(name).then(()=>ready=true)");drainMicrotasks();
  env.eval("var seen=false;globalThis.canvasProbe=(ctx,method)=>{if(method==='fillRect' && ctx.fillStyle===ink)seen=true;}; clock+=15000;globalThis.requestAnimationFrame=()=>{};GAME.frameOnce(clock);GAME.draw();");
  check(env.eval("ready && seen && localStorage.getItem('red-potion-save-v1')==='원본'") && env.eval('GAME.S.p.cls')===cls,'15초 데모 '+name);
}
for (const scene of ['peddlerFight','peddlerBarrel']) {
  const f=steamFrame(root,'',86,scene);
  check(f.post==='on' && f.passes===3 && f.fxCounts['steam.ring']===1,'붉은 김 프레임 '+scene);
  if (scene==='peddlerBarrel') check(f.fxCounts.backfire===1 && f.fxCounts.herbSpark===1,'맞불·불똥 실제 발동');
  check(f.peak+f.bloomCap<.45,'주인공 위 덮임 '+scene+' '+JSON.stringify(f));
  print(scene+' 덮임 '+f.peak+' + '+f.bloomCap);
}
print('v0.88 통과 · 네 직업의 기술·해금·충전·정리, 50칸, 여섯 직업 걷기, 길드 정의, 데모 네 장면과 약장수 덮임');
