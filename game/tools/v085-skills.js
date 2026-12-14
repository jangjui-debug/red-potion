// v1.16 범위 규칙과 직업 설명을 반영한 고정 표본.
// jsc tools/v085-skills.js -- .
// v1.14 빨강 홀드 0.26초, 수동 입력은 실제로 마실 수 있는 시각에 보낸다.
const root=arguments[0] || '.';
const lights=[];
globalThis.RedPotionGfx={flash:(scene,x,y,kind)=>lights.push(kind),townLamps:()=>[]};
load(root+'/tools/party-engine.js');
const loss=m=>m.max-m.hp;
function drinkRed() {
  G.S.t = Math.max(G.S.t,G.S.p.potCd);
  return G.drink('red');
}
function arena(cls,lv) {
  G.holdPotion(null);
  const p=fresh(1,cls,lv);
  outside(p); p.atkCd=999; p.mp=p.maxmp=256;
  return p;
}
function foe(dx,dy=0) {
  const p=G.S.p, m=F.spawnMon('slime',p.x+dx,p.y+dy);
  m.d={...m.d,def:0,atk:0,aggro:0,spd:0}; m.hp=m.max=10000;
  m.bossProp=true; m.target=p; m.atkCd=999;
  return m;
}
function untouched(m,x,y) {
  check(m.x===x && m.y===y && !m.heroPush && !m.hitStunT && !(m.staggerUntil>G.S.t),'자리·행동 유지');
}
function step(n) { for (let i=0;i<n;i++) G.update(.01); }
function digest(str) {
  let h=2166136261;
  for (const c of str) h=Math.imul(h^c.charCodeAt(0),16777619);
  return h>>>0;
}
const others=Object.entries(D.CLASSES).filter(([cls])=>cls!=='knight' && cls!=='wizard');
check(digest(JSON.stringify(Object.fromEntries(others)))===0x47f6e014,'v0.84 다른 여덟 직업 정의');
check(Object.keys(D.skills).length===10,'열 직업');
for (const cls of Object.keys(D.CLASSES)) {
  const row=D.skills[cls];
  check(Object.keys(row.slots).join()===D.skillOrder.join() && row.member.basic && row.member.heroText && row.member.heroName,'다섯 칸과 대원 설명 '+cls);
  for (const [key,s] of Object.entries(row.slots)) {
    check(s.name && s.text && Number.isInteger(s.level) && typeof s.implemented==='boolean' &&
      (s.implemented ? s.tags.length>0 : s.name==='준비 중'),'칸 정의 '+cls+key);
    for (const lv of [1,2,3,5,6,7,8,11,12,17,18,20])
      check(D.skillOpen(cls,key,lv)===(s.implemented && lv>=s.level),'레벨 판정 '+cls+key);
  }
}
check(D.skillOpen('knight','passive1',1) && D.skillOpen('knight','passive2',1) &&
  D.skillOpen('wizard','passive1',1) && D.skillOpen('wizard','button1',1) &&
  !D.skillOpen('archer','passive1',2) && D.skillOpen('archer','passive1',3),'기존 해금 유지');
{
  const p=arena('knight',1), main=foe(1), side=foe(1,.8), far=foe(1,1.2);
  p.target=main; lights.length=0;
  for (const keydown of hotkeys) keydown({key:'q',preventDefault(){}});
  check(loss(main)>loss(side) && loss(side)>0 && !loss(far) && p.skillCd===8 && lights.length===1,'내려찍기 범위와 단일 섬광');
  untouched(main,p.x+1,p.y); untouched(side,p.x+1,p.y+.8);
  const before=main.hp;
  for (const keydown of hotkeys) keydown({key:'q',preventDefault(){}});
  check(!G.useSkill2() && main.hp===before && p.skill2Cd===0,'1레벨 잠금·버튼 1 대기');
  p.lv=6; check(!G.useSkill2(),'6레벨 잠금'); p.lv=7;
  check(G.useSkill2() && p.skill2Cd===10 && before-main.hp===p.atk,'무피격 되베기');
  check(!G.useSkill2(),'버튼 2 재사용 차단');
  p.maxhp=1000; // 80 피해도 단발 상한 안에서 되베기 창만 검사한다.
  const retaliate=(amount,age)=>{
    p.hp=p.maxhp; F.hurtPlayer(amount,main); check(p.hp===p.maxhp-amount,'실제 피해 그대로');
    p.hp=p.maxhp; G.S.t+=age; p.skill2Cd=0;
    const hp=main.hp; G.useSkill2(); return hp-main.hp;
  };
  G.S.t+=3; const light=retaliate(10,0);
  G.S.t+=3; const heavy=retaliate(40,0);
  check(heavy>light && light>p.atk && retaliate(80,2.01)===p.atk,'피해량과 2초 창');
  check(!p.skillCharge,'18 전 기사 충전 없음');
}
{
  const p=arena('knight',18), m=foe(1), line=foe(5,.4), off=foe(3,1), back=foe(-1);
  const cap=D.skills.knight.slots.ultimate.need;
  for (let i=0;i<cap+1;i++) F.hurtPlayer(1,m);
  check(p.skillCharge===cap && G.S.log.filter(l=>l.msg.includes('준비됨')).length===1,'충전 상한과 준비 알림 한 번');
  p.target=m; G.useSkill(); check(p.skillCharge===cap,'내려찍기에 강화 보존');
  lights.length=0; G.useSkill2();
  check(!p.skillCharge && loss(line)>0 && !loss(off) && !loss(back) && lights.length===1,'대지 가르기 직선·소모');
  untouched(line,p.x+5,p.y+.4);
}
{
  const p=arena('wizard',11), m=foe(2), side=foe(2,.5);
  p.target=m; p.mp=13; check(!G.useSkill2() && p.mp===13 && !p.skill2Cd,'번개 창 마나 부족');
  p.mp=14; check(G.useSkill2() && p.mp===0 && p.skill2Cd===10 && loss(m)>p.atk && !loss(side),'번개 창 단일·비용');
  p.hp-=20; drinkRed(); check(!p.tech.catalyst && p.mp===3,'11레벨 물약');
  p.lv=12; p.target=m.target=side.target=null; drinkRed(); check(!p.tech.catalyst,'교전 밖 회복');
  m.target=p; m.x+=12; drinkRed(); check(!p.tech.catalyst,'멀리 남은 표적은 교전에서 제외');
  m.x-=12; p.hp=p.maxhp; drinkRed(); check(!p.tech.catalyst,'체력 가득 찬 마나 보충');
  p.hp-=20; p.mp=1; G.drink('blue'); check(!p.tech.catalyst,'파랑 제외');
  drinkRed(); drinkRed(); check(p.tech.catalyst===true,'두 병이 한 번만 준비');
  p.skill2Cd=0; p.target=m;
  let hp=m.hp; G.useSkill2(); const scaled=hp-m.hp;
  hp=m.hp; p.skill2Cd=0; G.useSkill2();
  check(!p.tech.catalyst && scaled===Math.round(p.atk*D.skills.wizard.slots.button2.mult*(1+D.skills.wizard.slots.passive2.bonus)) && scaled>hp-m.hp,'번개 창 촉매 한 번');
  p.hp-=30; p.mp=100; drinkRed(); G.useSkill();
  const power=p.tech.fireball.power, cast=p.castT, inv=p.inv.red, before=p.hp;
  G.S.t+=D.POTIONS.red.minGap; G.holdPotion('red');
  check(!p.skillCharge && cast===.35 && p.castT===cast && p.inv.red===inv-1 && p.hp>before &&
    power===1+D.skills.wizard.slots.passive2.bonus && p.tech.catalyst,'시전 중 즉시 복용·다음 주문 준비');
  G.holdPotion(null); lights.length=0; hp=m.hp; step(36);
  check(m.hp===hp-Math.round(p.atk*p.c.skill.mult*power) && lights.length===1,'강화 불덩이·광역 섬광 한 번');
  check(D.STR.hold.every===.26,'물약 연타 간격');
}
{
  const p=arena('wizard',18), mobs=Array.from({length:7},(_,i)=>foe(1+i*.46));
  p.target=mobs[0]; const cap=D.skills.wizard.slots.ultimate.need;
  for(let i=0;i<cap;i++){ p.mp=p.maxmp; p.skillCd=0; G.useSkill(); step(36); }
  check(p.skillCharge===cap,'주문 횟수로 폭주 준비');
  p.mp=0; check(!G.useSkill2() && p.skillCharge===cap,'실패한 주문은 강화 보존');
  const before=mobs.map(m=>m.hp); p.mp=p.maxmp; lights.length=0; G.useSkill2();
  check(!p.skillCharge && mobs.filter((m,i)=>m.hp<before[i]).length===5 && lights.length===1,'첫 표적과 네 번 도약·섬광 한 번');
  mobs.forEach((m,i)=>check(!m.heroPush && m.x===p.x+1+i*.46,'번개 이동 없음'));
}
{
  const p=arena('peddler',18), a=foe(.55), b=foe(.65,.3);
  p.target=a; G.useSkill(); p.hp-=10; lights.length=0; drinkRed();
  check(loss(a)>0 && loss(b)>0 && !lights.length && F.fx.some(e=>e.steam),'붉은 김 피해와 고리·섬광 없음');
  p.tech.swings=2; lights.length=0; F.basicAttack(a); step(25);
  check(lights.length===1,'수레 휘두르기 섬광 한 번');
}
for (const cls of ['knight','wizard']) for (const reason of ['switch','death']) {
  const p=arena(cls,18), m=foe(1); p.target=m;
  p.skillCharge=1; p.skill2Cd=2;
  if (cls==='wizard') G.useSkill();
  else F.basicAttack(m);
  if (reason==='death') { p.hp=1; F.hurtPlayer(2,m); check(p.dead,'사망'); G.respawn(); }
  else { G.switchClass(cls==='knight'?'wizard':'knight'); G.switchClass(cls); }
  p.atkCd=999; p.target=null; step(50);
  check(!p.skillCharge && !p.skill2Cd && !p.castT && !p.tech.wounds && !p.tech.fireball && !loss(m),'예약·충전 정리 '+cls+reason);
}
{
  const p=arena('wizard',18); p.skillCd=4;p.skill2Cd=7;p.skillCharge=2;
  G.saveGame();const d=G.readSave();
  check(d.v===16 && G.loadGame() && G.S.p.skillCd===4 && G.S.p.skill2Cd===7 && G.S.p.skillCharge===2,'v16 왕복');
  delete d.skillTimers; d.lv=6;
  localStorage.setItem('red-potion-save-v1',JSON.stringify(d)); G.loadGame();
  check(!G.S.p.skillCd && !G.S.p.skill2Cd && !G.S.p.skillCharge && !G.useSkill2(),'옛 저장 기본값·레벨에서 재계산');
}
{
  const p=arena('knight',6), m=foe(1);
  p.xp=D.XP_NEXT[5]-1; m.bossProp=false; m.hp=1; p.target=m;
  G.useSkill();
  check(p.lv===7 && p.skillNews.includes('button2') && G.S.log.some(l=>l.msg.includes('스킬 열림 · 되베기')),'레벨업 실제 알림');
  const engineUI=UI, node=id=>document.getElementById(id);
  (0,eval)(readFile(root+'/js/ui.js').replace('  return ui;',
    '  ui.bindSkills=bindSkillControls; ui.profilePages=profilePages; return ui;'));
  node('skill-book').showModal=function(){this.open=true;};
  UI.bindSkills(G); node('skills-open').onclick();
  check(node('skill-book').open && node('skill-cells').innerHTML.includes('Lv18에 열림') &&
    node('skill-cells').innerHTML.includes(' · 새') && node('skill-cells').innerHTML.match(/data-skill=/g).length===5,'다섯 칸과 새 표시');
  node('skill-cells').onclick({target:{closest:()=>({dataset:{skill:'button2'}})}});
  check(node('skill-detail').textContent.includes('최근 2초') && !p.skillNews.includes('button2'),'짧은 누르기로 고정 설명·읽음');
  const member={cls:'knight',grade:'normal',lv:1,traits:['steady']};
  const copy=D.skills.knight.member;
  D.skills.knight.member={basic:'표에서 읽은 평타',heroName:'표에서 읽은 이름',heroText:'표에서 읽은 영웅 특기'};
  let html=UI.profilePages(member,'skills');
  check(html.includes('표에서 읽은 평타') && !html.includes('표에서 읽은 영웅 특기'),'일반 대원은 기본 칸만');
  member.grade='hero'; html=UI.profilePages(member,'skills');
  check(html.includes('표에서 읽은 영웅 특기') && html.includes('표에서 읽은 이름') && html.includes('되베기') && (html.match(/class="available"/g)||[]).length===3,'영웅 대원 특기 표 연결');
  D.skills.knight.member=copy; globalThis.UI=engineUI;
}
{
  const p=arena('wizard',7), m=foe(1); p.target=m;
  for (const keydown of hotkeys) keydown({key:'x',preventDefault(){}});
  check(p.skill2Cd===10 && loss(m)>0,'X 실제 입력');
}
for (const [cls] of others) {
  const p=arena(cls,6), target=foe(1);
  p.target=target; const mp=p.mp;
  check(!G.useSkill2() && !loss(target) && p.mp===mp && !p.skill2Cd && !p.skillCharge,'해금 전 버튼 무효 '+cls);
}
// Full records, including the trailing newline. Six seeds solo and with three companions.
load(root+'/tools/historical-skills.js');
// v1.14 물약 간격과 피격 밀림을 적용한 동일 조건의 걷기 기록.
const golden={
  archer:[0x3ef1b8fa,0x1efd928e],mage:[0xcdcad4b1,0xb57ae352], // v1.22 사냥 수치로 갱신
  berserker:[0x1f16a22d,0x32855936],lancer:[0xff0c17bd,0x7b18e841], // v1.37 직업 조정으로 갱신
  dual:[0x7a6dcc64,0x65b4fe8f],crossbow:[0x7b4b3651,0xb453ca8f], // v1.37 직업 조정으로 갱신
  thrower:[0xc608c746,0x538f497e],peddler:[0xf3a4b6af,0x492499d7] // v1.37 직업 조정으로 갱신
};
for (const [cls,expected] of Object.entries(golden)) {
  for (const [i,[key,floor,party,lv]] of [['cave',4,0,5],['mine',5,3,11]].entries()) {
    const env=createGlobalObject(); env.root=root;
    env.historicalEscortTargets=true; env.args=[root,'shortest',key,String(floor),'6',String(party),String(lv),cls,'1',historicalWalkDefense(cls,lv),'--passive'];
    // Exercise the same button set as the original v0.84 recording.
    if (cls==='berserker') env.args.push('--no-q');
    if (cls!=='berserker') env.args.push('--no-x');
    const output=env.eval(`
      let lines='';
      Function('arguments','print',readFile(root+'/tools/v062-walk.js'))(args,line=>lines+=line+'\\n');
      lines;
    `);
    check(digest(output)===expected[i],'v0.93 걷기 '+key+' '+cls);
  }
}
load(root+'/tools/gfx-engine.js');
const preview=boot('high');
preview.eval(`
  window.gfxPreview=true; PIXEL_ENV.whenReady=()=>Promise.resolve(); Math.random=rng(85);
  document.getElementById('skill-book').showModal=function(){this.open=true;};
  (0,eval)(readFile(root+'/js/ui.js')); UI.update=()=>{};
  localStorage.setItem('red-potion-save-v1','원본');
`);
for (const name of ['skillBook','knightSlam','wizardBolt']) {
  preview.eval("var ready=false, problem=''; GAME.gfx.demo('"+name+"').then(()=>ready=true,e=>problem=String(e)+' '+e.stack)");
  drainMicrotasks();
  check(preview.eval('ready'),name+' 그리기 '+preview.eval('problem'));
  check(preview.eval("GAME.S.p.lv===20 && localStorage.getItem('red-potion-save-v1')==='원본'"),'데모 레벨·저장 격리');
  if (name==='skillBook') check(preview.eval("document.getElementById('skill-book').open && document.getElementById('skill-cells').innerHTML.includes('대지 가르기')"),'기사 스킬 창');
  if (name==='knightSlam') check(preview.eval('GAME.S.p.skillCd===8'),'실제 내려찍기');
  if (name==='wizardBolt') check(preview.eval("GAME.S.p.skill2Cd===10 && !GAME.S.p.skillCharge && GAME.S.mons.filter(m=>m.hitT>0).length>=3"),'실제 도약 장면');
}
print('v0.85 통과 · 50칸·해금·두 버튼·물약·강화·정리·v16·길드·섬광·다른 8직업 걷기 96판·데모 세 장면');
