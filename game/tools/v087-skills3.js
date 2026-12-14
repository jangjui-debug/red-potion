// v1.16 단일 평타와 범위 상한을 적용한 검사.
// jsc tools/v087-skills3.js -- .
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');
function arena(cls,lv) {
  G.holdPotion(null);
  const p=fresh(1,cls,lv);
  outside(p);
  p.atkCd=999;
  return p;
}
function foe(dx,dy=0) {
  const p=G.S.p, m=F.spawnMon('slime',p.x+dx,p.y+dy);
  m.d={...m.d,def:0,aggro:0,spd:0};
  m.bossProp=true; m.max=10000; m.atkCd=999; m.target=p;
  let hp=m.max;
  m.hits=[];
  Object.defineProperty(m,'hp',{get:()=>hp,set(v){if (v<hp) m.hits.push(hp-v); hp=v;}});
  return m;
}
function step(seconds) {
  for (let i=0;i<Math.round(seconds*100);i++) G.update(.01);
}
function atRest(m,x,y) {
  check(m.x===x && m.y===y && !m.heroPush && !m.hitStunT && !m.slowT && !(m.breakUntil>G.S.t),'적의 자리와 행동');
}
function heal(p) {
  // v1.14 연속 복용은 최소 간격을 두고 검사한다.
  G.S.t=Math.max(G.S.t,p.potCd); p.hp=p.maxhp-15;
  const n=p.potsUsed,h=p.hp;
  G.holdPotion('red'); G.holdPotion(null);
  check(p.potsUsed===n+1 && close(p.hp-h,Math.min(G.potHeal('red'),15)),'즉시 한 병 회복');
}
const rows={
  dual:['연격','붉은 잔상','회오리','난무','교차 베기'],
  archer:['가까운 화살','등 뒤의 화살통','바람 세 줄기','맞받아 쏘기','화살비']
};
for (const [cls,names] of Object.entries(rows)) {
  D.skillOrder.forEach((key,i)=>{
    const lv=(cls==='dual' ? [1,1,1,7,18] : [3,12,1,7,18])[i];
    check(D.skills[cls].slots[key].name===names[i] && !D.skillOpen(cls,key,lv-1) && D.skillOpen(cls,key,lv),'해금 '+names[i]);
  });
  const p=arena(cls,6), m=foe(1); p.target=m;
  check(!G.useSkill2() && !p.skill2Cd,'6레벨 X 잠금');
  p.lv=7;
  check(G.useSkill2() && !G.useSkill2(),'7레벨 X와 재사용 대기');
  F.hurtPlayer(4,m);step(1.5);
  check(!p.skillCharge,'7레벨 충전 안 함');
}
{
  const p=arena('dual',18), m=foe(1), side=foe(-1), x=p.x, y=p.y, st=p.stamina;
  p.target=m;
  check(G.useSkill2() && p.skill2Cd===10 && p.stamina===st,'난무 발동');
  G.padKeys.d=true; p.moveTo={x:x+2,y};
  for (let i=0;i<180 && p.tech.sequence;i++) {
    step(.01);
    check(!p.moving && p.x===x && p.y===y,'난무 제자리');
    check(p.tech.combo===m.hits.length,'명중 한 번마다 연격 한 칸');
  }
  G.padKeys.d=false; p.moveTo=null;
  check(m.hits.length===8 && !side.hits.length && !p.skillCharge && !p.tech.sequence,'난무 단일 대상 여덟 타');
  atRest(m,x+1,y);
  p.tech.combo=9; F.basicAttack(m); p.atkCd=999; step(.5);
  check(p.skillCharge===1 && side.hits.length===1,'평타 열 번째 회전으로 한 칸');
  p.skillCharge=D.skills.dual.slots.ultimate.need-1; p.tech.combo=9; p.skill2Cd=0;
  check(G.useSkill2() && p.skillCharge===D.skills.dual.slots.ultimate.need,'난무 회전으로 준비');
  step(1.5);
  const far=foe(0,2.3), beyond=foe(0,2.8), left=foe(-2.2);
  p.tech.combo=0; p.skill2Cd=0;
  check(G.useSkill2() && !p.skillCharge,'준비된 다음 난무에 소비');
  const sk=D.skills.dual.slots.button2;
  step(7*sk.gap-.02);
  check(!far.hits.length && !left.hits.length,'마지막 타격 전');
  step(.04);
  check(far.hits.length===1 && left.hits.length===1 && !beyond.hits.length,'마지막 사방에 한 번');
  atRest(left,x-2.2,y);
}
{
  const p=arena('archer',18), attacker=foe(1.6), selected=foe(-1.5);
  p.target=selected; p.arrows=0;
  const sk=D.skills.archer.slots.button2;
  p.stamina=sk.stamina-1;
  check(!G.useSkill2() && !p.skill2Cd,'기력 부족');
  p.stamina=sk.stamina;const hp=p.hp;
  check(G.useSkill2() && p.skill2Cd===14 && p.stamina===0 && p.tech.counter.until===G.S.t+6,'6초 자세와 기력 비용');
  F.hurtPlayer(2,attacker,true);
  for(let i=0;i<9;i++) F.hurtPlayer(2,attacker);
  check(p.hp===hp-20 && F.projs.filter(pr=>pr.kind==='counterArrow' && pr.tgt===attacker).length===8 &&
    p.skillCharge===8 && !p.arrows && !p.stamina,'피해 전부 적용·직격당 한 발·최대 여덟·화살 추가 비용 없음');
  step(.5);
  check(attacker.hits.length===8 && !selected.hits.length && p.tech.counter.left===0,'실제로 공격한 적에게 여덟 발');
  atRest(attacker,p.x+1.6,p.y);
  p.skill2Cd=0;p.stamina=40;G.useSkill2();
  step(5.99);F.hurtPlayer(2,attacker);
  const charge=p.skillCharge;
  step(.02);F.hurtPlayer(2,attacker);
  check(charge===9 && p.skillCharge===charge && !p.tech.counter,'6초 경계');
}
{
  const p=arena('archer',18), sk=D.skills.archer.slots, target=foe(2);
  const sides=[-1,1].map(s=>foe(1.8*Math.cos(sk.ultimate.angle),s*1.8*Math.sin(sk.ultimate.angle)));
  p.skillCharge=sk.ultimate.need-1;G.useSkill2();F.hurtPlayer(1,target);
  check(p.skillCharge===sk.ultimate.need && F.projs.length===1,'준비시킨 자세는 한 갈래');
  step(.4);p.skill2Cd=0;p.stamina=40;p.target=target;G.useSkill();
  check(p.arrows===p.c.kit.arrows-3 && p.stamina===22 && p.skillCharge===sk.ultimate.need,'Q 화살 세 발·기력 18·충전 유지');
  step(.6); p.stamina=40;
  check(G.useSkill2() && !p.skillCharge && p.tech.counter.empowered,'강화 자세');
  const arrows=p.arrows,st=p.stamina,hits=target.hits.length;
  F.hurtPlayer(2,target);
  check(F.projs.length===3 && p.skillCharge===3 && p.arrows===arrows && p.stamina===st,'세 방향 발사·발사 수 충전');
  step(.5);
  check(target.hits.length===hits+1 && sides.every(m=>m.hits.length===1),'세 방향 실제 명중');
  sides.forEach((m,i)=>atRest(m,p.x+1.8*Math.cos(sk.ultimate.angle),p.y+(i?1:-1)*1.8*Math.sin(sk.ultimate.angle)));
}
{
  const p=arena('archer',11), m=foe(2), behind=foe(3.6);p.target=m;
  heal(p);check(!p.tech.quiver,'11레벨 화살통 잠금');
  p.lv=12;p.hp=p.maxhp;G.holdPotion('red');G.holdPotion(null);
  check(!p.tech.quiver,'회복 0');
  p.target=m.target=behind.target=null;heal(p);check(!p.tech.quiver,'비전투 회복');
  p.target=m; m.target=p;
  p.inv.red=0;p.hp-=10;G.holdPotion('red');G.holdPotion(null);
  check(!p.tech.quiver,'빈 병 주머니');
  p.inv.red=10;heal(p);heal(p);check(p.tech.quiver===2,'두 번 복용해도 두 발');
  G.useSkill();step(.7);check(p.tech.quiver===2,'Q가 관통 횟수를 쓰지 않음');
  p.arrows=0; F.basicAttack(m); p.atkCd=999; step(.3);
  check(p.tech.quiver===2,'화살 없는 평타');
  p.arrows=3;
  for(let i=1;i<=3;i++) {
    p.shotIdx=5; F.basicAttack(m);p.atkCd=999;step(.55);
    check(behind.hits.length===Math.min(i,2) && p.tech.quiver===Math.max(2-i,0) && p.arrows===3-i,'관통 평타 '+i);
  }
  atRest(behind,p.x+3.6,p.y);
}
for (const cls of Object.keys(rows)) {
  const p=arena(cls,18), m=foe(1);
  m.siege=true; p.target=m; p.skillCharge=D.skills[cls].slots.ultimate.need;
  const before=p.skillCharge;
  check(!G.useSkill2() && p.skillCharge===before && !p.skill2Cd,'성 방어전 X와 충전 보존');
  heal(p);
  check(!p.tech.quiver,'성 방어전 물약은 관통을 준비하지 않음');
}
for (const cls of Object.keys(rows)) {
  const p=arena(cls,18);
  p.skillCd=3; p.skill2Cd=4; p.skillCharge=5;
  G.saveGame();check(G.loadGame(),'저장 복구');
  const q=G.S.p;
  check(q.skillCd===3 && q.skill2Cd===4 && q.skillCharge===5,'v14 두 버튼과 충전 보존');
}
for (const cls of Object.keys(rows)) for (const death of [false,true]) {
  const p=arena(cls,18), m=foe(1); p.target=m;
  G.useSkill2(); heal(p); p.skillCharge=3; F.hurtPlayer(2,m);
  if (death) { p.hp=1; F.hurtPlayer(2,m);check(p.dead,'사망');G.respawn(); }
  else check(G.switchClass('knight'),'전직');
  const hits=m.hits.length;p.atkCd=999;p.target=null;step(1.5);
  check(!p.tech.counter && !p.tech.quiver && !p.tech.sequence && !p.skillCharge && !p.skill2Cd && !p.skillCd &&
    m.hits.length===hits,'전직·사망 뒤 잔여 피해와 직업 상태 정리');
}
{
  const engineUI=UI;
  (0,eval)(readFile(root+'/js/ui.js'));
  document.getElementById('skill-book').showModal=function(){this.open=true;};
  for(const [cls,names] of Object.entries(rows)) {
    arena(cls,18);UI.openSkillBook();
    const html=document.getElementById('skill-cells').innerHTML;
    check(!html.includes('준비 중') && names.every(s=>html.includes(s)),cls+' 스킬 표');
  }
  globalThis.UI=engineUI;
}
// The two-tile requirement belongs to the walking bot. Manual stance has no target requirement.
{
  const env=createGlobalObject();
  env.root=root;
  env.args=[root,'shortest','den','2','1','0','8','archer','1','0','--passive'];
  const casts=env.eval(`
    globalThis.checkedStances=0;
    const use='if (GAME.useSkill2()) {';
    const probe=\`if (GAME.useSkill2()) {
      if (!near.some(m=>m.target && Math.hypot(m.x-p.x,m.y-p.y)<=2)) throw Error('먼 거리에서 맞받기');
      checkedStances++;\`;
    const walk=readFile(root+'/tools/v062-walk.js');
    if (walk.split(use).length!==2) throw Error('걷기 X 측정 위치');
    Function('arguments','print',walk.replace(use,probe))(args,()=>{});
    checkedStances;`);
  check(casts>0 && D.skills.archer.slots.button2.botRange===2,'교전 중 2칸 안에서만 맞받기');
}
function digest(str) {
  let h=2166136261;
  for(const c of str) h=Math.imul(h^c.charCodeAt(0),16777619);
  return h>>>0;
}
const others=Object.keys(D.CLASSES).filter(k=>!(k in rows));
load(root+'/tools/historical-skills.js');
check(digest(JSON.stringify(others.map(k=>historicalSkillRow(k,86))))===0xd23828bc,'v0.86 다른 여덟 직업과 대원 정의');
// v1.14 물약 간격과 피격 밀림을 적용한 동일 조건의 걷기 기록.
const golden={knight:[0xf12737a8,0x57dc2ec4],wizard:[0xb522f6e0,0x46c63061],lancer:[0x6ae5e838,0x3a87ec1b], // v1.37 직업 조정으로 갱신
  berserker:[0x6a534c6d,0x7a5ad15c],mage:[0xa793e988,0xb57ae352],crossbow:[0x24772299,0xb453ca8f], // v1.37 직업 조정으로 갱신
  thrower:[0xb9ef72ef,0x538f497e],peddler:[0x36a72207,0x492499d7]}; // v1.37 직업 조정으로 갱신
for (const cls of others) for (const [i,args] of [['cave','all','6','0','5'],['mine','5','6','3','11']].entries()) {
  const env=createGlobalObject();env.root=root;env.historicalEscortTargets=true; env.args=[root,'shortest',...args,cls,'1',historicalWalkDefense(cls,args[4]),'--passive'];
  if (['crossbow','thrower','mage','peddler'].includes(cls)) env.args.push('--no-x');
  const output=env.eval("let lines='';Function('arguments','print',readFile(root+'/tools/v062-walk.js'))(args,s=>lines+=s+'\\n');lines;");
  check(digest(output)===golden[cls][i],'v0.93 걷기 '+cls+' '+args[0]);
}
load(root+'/tools/gfx-engine.js');
for (const [name,condition] of [['dualFlurry',"GAME.S.p.tech.sequence.index===2"],['archerCounter',"GAME.S.p.tech.counter.left===7 && GAME.S.p.hitT>0"]]) {
  const env=boot('high');env.name=name;
  env.eval("window.gfxPreview=true;PIXEL_ENV.whenReady=()=>Promise.resolve();localStorage.setItem('red-potion-save-v1','원본');");
  env.eval("var ready=false;GAME.gfx.demo(name).then(()=>ready=true)");drainMicrotasks();
  env.eval(`
    var arrowColors=new Set();
    globalThis.canvasProbe=(context,method)=>{
      if (method==='fillRect') arrowColors.add(context.fillStyle);
    };
    clock+=15000;globalThis.requestAnimationFrame=()=>{};GAME.frameOnce(clock);GAME.draw();
  `);
  if (name==='archerCounter') check(env.eval("arrowColors.has('#8effde') && arrowColors.has('#63fbd1')"),'되쏘는 화살과 자취 그리기');
  check(env.eval("ready && localStorage.getItem('red-potion-save-v1')==='원본' && "+condition),'데모 '+name);
}
print('v0.87 통과 · 난무·교차 베기·맞받아 쏘기·화살통·화살비, 해금·비용·정리, 8직업 걷기, 데모 두 장면');
