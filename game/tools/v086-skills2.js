// v1.16 범위 규칙과 직업 설명을 반영한 고정 표본.
// jsc tools/v086-skills2.js -- .
// v1.14 빨강 홀드 0.26초, 수동 입력은 실제로 마실 수 있는 시각에 보낸다.
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');
function arena(cls,lv) {
  G.holdPotion(null);
  const p=fresh(1,cls,lv);
  outside(p); p.atkCd=999;
  return p;
}
function foe(dx,dy=0,hp=10000) {
  const p=G.S.p, m=F.spawnMon('slime',p.x+dx,p.y+dy);
  m.d={...m.d,def:0,atk:0,aggro:0,spd:0};
  m.bossProp=true; m.atkCd=999; m.target=p; m.max=hp;
  const hits=m.hits=[];
  Object.defineProperty(m,'hp',{get:()=>hp,set(v){if (v<hp) hits.push(hp-v); hp=v;}});
  return m;
}
function step(seconds) {
  for(let i=0;i<Math.round(seconds*100);i++) G.update(.01);
}
function runSequence(p) {
  const x=p.x,y=p.y;
  p.moveTo={x:x+4,y}; G.padKeys.d=true;
  for(let i=0;p.tech.sequence && i<900;i++) {
    G.update(.01);
    check(p.x===x && p.y===y && !p.moving,'제자리');
  }
  G.padKeys.d=false;
  check(!p.tech.sequence,'예약 타격 완료');
}
function unchanged(m,x,y) {
  check(m.x===x && m.y===y && !m.heroPush && !m.hitStunT && !m.slowT && !(m.breakUntil>G.S.t),'적 위치·제어 효과');
}
const rows={lancer:['집중','강화 찌르기','파성 관통격','연속 찌르기','전열 꿰기'],
  berserker:['피의 역류','혈기 폭발','도끼 내려찍기','피의 회전','끓는 피']};
for (const [cls,names] of Object.entries(rows)) {
  D.skillOrder.forEach((k,i)=>{
    check(D.skills[cls].slots[k].name===names[i],'스킬 표 '+names[i]);
    for(const lv of [1,3,6,7,12,17,18,20])
      check(D.skillOpen(cls,k,lv)===(lv>=[1,1,1,7,18][i]),'열리는 레벨 '+k);
  });
  const p=arena(cls,6), m=foe(1); p.target=m;
  check(!G.useSkill2() && !m.hits.length && !p.skill2Cd,'6레벨 X 잠금');
  p.lv=7; check(G.useSkill2(),'7레벨 X'); runSequence(p);
  check(!p.skillCharge && !G.useSkill2(),'충전 잠금·재사용 대기');
}
{
  const p=arena('lancer',18), m=foe(1), rear=foe(3), off=foe(2,1.2), back=foe(-1);
  p.target=m;
  check(G.useSkill2() && p.skill2Cd===10,'창 X 발동');
  step(.38);
  check(m.hits.length===4 && !rear.hits.length,'첫 네 창은 한 대상');
  runSequence(p);
  check(m.hits.length===5 && rear.hits.length===1 && !off.hits.length && !back.hits.length &&
    p.skillCharge===5,'다섯 번째만 관통·한 찌르기당 한 칸');
  const need=D.skills.lancer.slots.ultimate.need;
  for(let i=0;i<need;i++) {p.skillCd=p.lockT=0; p.stamina=100; G.useSkill();}
  check(p.skillCharge===need,'기존 파성 관통격으로 충전');
  const far=foe(5), front=foe(.5), rearBefore=rear.hits.length; step(.01); p.skill2Cd=0;
  check(G.useSkill2() && !p.skillCharge,'준비된 다음 X 소모');
  runSequence(p);
  check(far.hits.length===5 && front.hits.length===5 && rear.hits.length===rearBefore+5 &&
    !off.hits.length && !back.hits.length && !p.skillCharge,'전열 다섯 번·범위 밖 제외');
  unchanged(far,p.x+5,p.y);
}
function bearCharge(useX) {
  const env=createGlobalObject(); env.root=root; env.useX=useX;
  return JSON.parse(env.eval(`
    globalThis.WALK_CLS='lancer'; globalThis.WALK_LV=18;
    load(root+'/tools/v062-engine.js');
    const p=startTrial('watch',5,1,0,DUNGEON.version), boss=GAME.S.cave.fight.m;
    p.x=boss.x-1.7; p.y=boss.y; p.atkCd=999; p.target=boss;
    for(let i=0;i<1000 && boss.state!=='chargeWind';i++) {GAME.S.t+=.05; fightTest.updateMon(boss,.05);}
    if(boss.state!=='chargeWind') throw Error('큰곰 왕 돌진 예고 없음');
    p.skillCharge=DATA.skills.lancer.slots.ultimate.need;
    const hp=boss.hp;
    if(useX && !GAME.useSkill2()) throw Error('보스에 X 발동 실패');
    const path=[];
    for(let i=0;i<80;i++) {
      GAME.update(.025);
      path.push([boss.state,boss.x,boss.y,p.hp]);
    }
    JSON.stringify([hp-boss.hp,path]);
  `));
}
const [plainLoss,plainPath]=bearCharge(false), [pierced,attackPath]=bearCharge(true);
check(pierced>plainLoss && plainPath.some(([state])=>state==='charging') &&
  JSON.stringify(plainPath)===JSON.stringify(attackPath),'큰곰 왕 실제 돌진 경로·피격 시각 유지');
{
  const p=arena('berserker',1), m=foe(1), side=foe(1,.7), far=foe(1,2);
  p.target=m;
  check(G.useSkill() && p.skillCd===8 && m.hits.length===1 && side.hits.length===1 &&
    !far.hits.length && !G.useSkill(),'1레벨 도끼 내려찍기 범위·재사용');
  unchanged(m,p.x+1,p.y);
}
function spin(ratio,empowered,extra=0) {
  const p=arena('berserker',empowered?18:7), m=foe(.8), far=foe(3);
  for(let i=0;i<extra;i++) foe(.7,.01*i);
  p.hp=p.maxhp*ratio; const before=p.hp; p.target=m;
  const slots=D.skills.berserker.slots,rule=empowered?slots.ultimate:slots.button2;
  if(empowered) p.skillCharge=rule.need;
  check(G.useSkill2() && p.skill2Cd===12 && !p.skillCharge,'회전 발동');
  runSequence(p);
  const dealt=G.S.mons.reduce((n,o)=>n+(o.hits||[]).reduce((a,b)=>a+b,0),0);
  check(close(p.hp-before,Math.min(p.maxhp-before,rule.healCap,dealt*rule.drain)),'실제 회복·최대 체력·발동당 상한');
  check(m.hits.length===(empowered?6:3) && !far.hits.length,'회전 타수와 반경');
  unchanged(m,p.x+.8,p.y);
  return m.hits[0];
}
check(spin(.25,false)>spin(.85,false),'낮은 체력 배율');
spin(.5,true); spin(.99,true,16); spin(.2,false,18); spin(.2,true,18);
{
  const p=arena('berserker',18), m=foe(1), cap=D.skills.berserker.slots.ultimate.need;
  const hp=p.hp;
  F.hurtPlayer(7,m);F.hurtPlayer(13,m,true);
  check(p.hp===hp-20 && p.skillCharge===20,'직접·지속 적 피해량 충전');
  p.tech.blood=100; p.target=m;
  F.basicAttack(m); step(.6); p.atkCd=999;
  check(p.hp<hp-20 && p.skillCharge===20,'자해는 혈기 폭발로만 소비');
  p.hp=p.maxhp;
  for(let i=0;i<Math.ceil(cap/10);i++) F.hurtPlayer(10,m);
  check(p.skillCharge===cap,'게이지 상한');
  G.useSkill();check(p.skillCharge===cap,'Q에 큰 기술 보존');
  m.siege=true;check(!G.useSkill2() && p.skillCharge===cap,'공성 표적 제외·실패 시 강화 보존');
}
{
  const p=arena('berserker',7), m=foe(.7,0,1);
  p.hp=p.maxhp/2; const hp=p.hp; p.target=m;
  G.useSkill2();
  check(close(p.hp-hp,D.skills.berserker.slots.button2.drain),'마지막 1 HP만 회복에 포함');
}
for(const cls of Object.keys(rows)) {
  const p=arena(cls,18), m=foe(1);p.target=m;p.hp=p.maxhp/2;
  G.useSkill2();
  const h=p.hp, heal=G.potHeal('red'), count=p.potsUsed;
  G.holdPotion('red');
  check(p.potsUsed===count+1 && close(p.hp-h,heal) && p.tech.sequence,'연타 중 첫 병 즉시 정상 회복');
  step(.25);check(p.potsUsed===count+1,'다음 병 전');
  step(.01);check(p.potsUsed===count+2 && close(G.potHeal('red'),heal) && D.STR.hold.every===.26,'연타 간격과 한 병');
  G.holdPotion(null);const hp=p.hp;F.hurtPlayer(11,m);
  check(close(p.hp,hp-11),'기술 도중 피격량');
  for(const reason of ['전직','사망']) {
    const p=arena(cls,18), m=foe(1);p.target=m;G.useSkill();G.useSkill2();p.skillCharge=3;
    if(reason==='전직') G.switchClass('dual');
    else {p.hp=1; F.hurtPlayer(2,m);check(p.dead,'사망 발생');G.respawn();}
    const hits=m.hits.length;p.atkCd=999;p.target=null;step(.7);
    check(!p.tech.sequence && !p.skillCharge && !p.skillCd && !p.skill2Cd && m.hits.length===hits,reason+' 뒤 정리');
  }
  const q=arena(cls,18); q.skillCd=3;q.skill2Cd=7;q.skillCharge=9;
  G.saveGame();check(G.loadGame() && G.S.p.skillCd===3 && G.S.p.skill2Cd===7 && G.S.p.skillCharge===9,'v14 왕복');
}

{
  const previousUI=UI;
  (0,eval)(readFile(root+'/js/ui.js'));
  const book=document.getElementById('skill-book');
  book.showModal=function(){this.open=true;};
  for(const [cls,names] of Object.entries(rows)) {
    arena(cls,18); UI.openSkillBook();
    const cells=document.getElementById('skill-cells').innerHTML;
    check(book.open && !cells.includes('준비 중') && names.every(n=>cells.includes(n)),cls+' 스킬 창');
  }
  globalThis.UI=previousUI;
}

function digest(s) {
  let h=2166136261;
  for(const c of s) h=Math.imul(h^c.charCodeAt(0),16777619);
  return h>>>0;
}
const others=Object.keys(D.CLASSES).filter(k=>!(k in rows));
load(root+'/tools/historical-skills.js');
const historical=others.map(k=>historicalSkillRow(k,85));
check(digest(JSON.stringify(historical))===0x1b2a74aa,'다른 여덟 정의와 대원');
// v1.14 물약 간격과 피격 밀림을 적용한 동일 조건의 걷기 기록.
const golden={knight:[0xf12737a8,0x57dc2ec4],wizard:[0xb522f6e0,0x46c63061], // v1.37 직업 조정으로 갱신
  archer:[0x1a124230,0x1efd928e],mage:[0xa793e988,0xb57ae352],crossbow:[0x24772299,0xb453ca8f], // v1.37 직업 조정으로 갱신
  thrower:[0xb9ef72ef,0x538f497e],dual:[0x3ad36383,0x65b4fe8f],peddler:[0x36a72207,0x492499d7]}; // v1.37 직업 조정으로 갱신
for(const cls of others) for(const [i,args] of [['cave','all','6','0','5'],['mine','5','6','3','11']].entries()) {
  const env=createGlobalObject();env.historicalEscortTargets=true; env.args=[root,'shortest',...args,cls,'1',historicalWalkDefense(cls,args[4]),'--passive'];env.root=root;
  if (!['knight','wizard'].includes(cls)) env.args.push('--no-x');
  const lines=env.eval("let out=''; Function('arguments','print',readFile(root+'/tools/v062-walk.js'))(args,line=>out+=line+'\\n');out;");
  check(digest(lines)===golden[cls][i],'v0.93 걷기 '+cls+' '+args[0]);
}
load(root+'/tools/gfx-engine.js');load(root+'/tools/v086-frame.js');
const preview=boot('high');
preview.eval("window.gfxPreview=true; PIXEL_ENV.whenReady=()=>Promise.resolve(); localStorage.setItem('red-potion-save-v1','원본');");
for(const [name,cls] of [['lancerFlurry','lancer'],['berserkerSpin','berserker']]) {
  preview.name=name;
  preview.eval("var ready=false,problem=''; GAME.gfx.demo(name).then(()=>ready=true,e=>problem=String(e))");
  drainMicrotasks();
  preview.eval("clock+=15000; globalThis.requestAnimationFrame=()=>{}; GAME.frameOnce(clock);");
  check(preview.eval("ready && GAME.S.p.tech.sequence.index===2 && localStorage.getItem('red-potion-save-v1')==='원본'") &&
    preview.eval('GAME.S.p.cls')===cls,name+' 실제 기술·미리보기 격리 '+preview.eval('problem'));
}
// Use the cap from the actual compiled fragment source recorded by the high-quality mock.
// v1.15 거리순 시차의 첫 장. 맞은 적 중 먼저 번쩍인 도장의 실제 알파 합은 .85 이하.
const frame=steamFrame(root);
check(frame.post==='on' && frame.passes===3 && frame.screens>0 && frame.flashed>=3 && frame.flashImages>=1 && frame.flashImages<frame.flashed &&
  frame.flashGain>0 && frame.flashGain<=.850001 && frame.fxCounts['steam.ring']===1 && frame.bursts===0,'높음 실제 김 프레임');
check(frame.peak>0 && frame.peak+frame.bloomCap<.45 && frame.ceiling>0 && frame.ceiling<1,'주인공 위 2D + 빛 번짐 상한');
check(steamFrame(root,'body').peak===0 && steamFrame(root,'flash').flashImages===0 &&
  steamFrame(root,'bloom').passes===1,'겹별 제거 대조');
print('v0.86 통과 · 창·도끼 타격과 게이지, 회복, 물약, 보스, 정리, 8직업 걷기 192판, 김 덮임과 데모');
