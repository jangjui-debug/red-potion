// v1.16 단일 평타와 범위 상한을 적용한 검사.
// game/에서 jsc tools/v105-hitfeel.js -- .
const root = arguments[0] || '.', originalLoad = load;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  const marker = '  window.GAME = {';
  (0, eval)(readFile(path).replace(marker, `  window.hitTest = {
    spawnMon, basicAttack, takeFreezeFrame, hitKnock, cameraShake,
    get camera() { return pendingCamera; }, get frozen() { return visFrozen; },
    get stop() { return visFreezeT; }, get held() { return potHoldT; }
  };\n` + marker));
};
load(root + '/tools/headless-engine.js');
globalThis.load = originalLoad;
const F = hitTest, dt = 1/60;
function check(ok, label) { if (!ok) throw Error(label); }
function near(a,b) { return Math.abs(a-b) < 1e-8; }
function scene(cls='knight') {
  Math.random = rng(105);
  GAME.newGame(cls);
  const p = GAME.S.p, town = DATA.FIELD1.town;
  Object.assign(p,{x:town.x1+5, y:(town.y0+town.y1+1)/2, chain:false, autoPot:false});
  GAME.S.mons = [];
  return p;
}
function foe(p, dx=.6, dy=0) {
  const m = F.spawnMon('slime',p.x+dx,p.y+dy);
  m.d = {...m.d, spd:0, atk:0, aggro:0};
  m.atkCd = 999;
  return m;
}
function minute(render) {
  const p = scene();
  performance.now = () => GAME.S.t*1000;
  let m, kills=0, damage=0;
  for (let tick=1; tick<=3600; tick++) {
    if (!m || m.dead) p.target = m = foe(p);
    const hp = m.hp;
    GAME.update(dt);
    if (render) GAME.draw();
    else F.takeFreezeFrame(tick*dt,dt);
    damage += hp-m.hp;
    if (m.dead) kills++;
  }
  return [kills,damage];
}
// v1.04에서 같은 시드·표적·3,600회 갱신으로 먼저 잰 기록. 마지막 타의 초과 피해도 센다.
const [kills,damage] = minute();
check(kills===18 && damage===1104, '1분 기록 '+kills+'처치 / '+damage+'피해');
const rendered = minute(true);
check(rendered[0]===kills && rendered[1]===damage,'3,600장을 실제로 그린 1분 기록 '+rendered);

const rules = DATA.HIT_FEEL, rows = rules.attacks;
function startHit(cls, before, dx=.6) {
  const p=scene(cls), m=foe(p,dx);
  m.hp=m.max=999;
  p.target=m;
  before?.(p,m);
  F.basicAttack(m);
  const initial=m.hp;
  for (let i=0;i<70 && m.hp===initial;i++) GAME.update(dt);
  check(m.hp<initial && m.impactLook,cls+' 적중');
  return m;
}
function verify(m,key,gain=1) {
  const row=rows[key], look=m.impactLook;
  check(near(F.stop,Math.min(rules.maxStopMs,row.stopMs*gain)/1000),key+' 멈춤 '+F.stop);
  check(near(m.hitFlashMax,row.whiteMs*gain/1000) && near(look.scale,row.fxScale*gain),key+' 번쩍과 크기');
  check(near(F.camera.power,row.shakePx*gain*(m.boss?rules.bossShake:1)) &&
    near(F.camera.duration,row.shakeMs*gain/1000),key+' 카메라 세기·시간');
  const axis = row.axis==='down' ? [0,1] : row.axis==='up' ? [0,-1] :
    row.axis==='side' ? [Math.sign(m.x-GAME.S.p.x),0] : m.hitAxis;
  const [x,y]=F.cameraShake(false,0,0);
  const amp=row.shakePx*gain*(m.boss?rules.bossShake:1);
  check(near(x,axis[0]*amp) && near(y,axis[1]*amp),key+' 첫 장 방향');
  const pos=[m.x,m.y]; m.hitT=.115;
  const [kx,ky]=F.hitKnock(m);
  check(near(kx,axis[0]*row.pushPx*gain) && near(ky,axis[1]*row.pushPx*gain) &&
    pos[0]===m.x && pos[1]===m.y,key+' 그림만 밀림');
}
const combo=['atkA','atkB','atkC','atkD','atkH','atkB'];
for (const [i,key] of combo.entries()) {
  const m=startHit('knight',p=>p.combo=i-1,i===1?-.6:.6);
  check(GAME.S.p.knightContact.act===key,'연타 '+(i+1));
  verify(m,key);
}
for (const [cls,key] of [['archer','archer'],['crossbow','crossbow'],['thrower','thrower'],['mage','magic'],['wizard','magic']]) {
  verify(startHit(cls),key);
}
{
  const p=scene('wizard'), m=foe(p);
  p.atkCd=99; p.target=m; m.hp=m.max=999;
  GAME.useSkill();
  for (let i=0;i<60 && m.hp===m.max;i++) GAME.update(dt);
  verify(m,'fireball');
}
verify(startHit('knight',(_,m)=>m.hp=1),'atkA',rules.accent);
verify(startHit('knight',(_,m)=>m.hp=m.max=24),'atkA',rules.accent);
verify(startHit('knight',(_,m)=>m.boss=true),'atkA');
check(new Set(Object.values(rows).map(r=>JSON.stringify(r))).size===Object.keys(rows).length,
  '공격마다 다른 손맛 값');

function skill(key,count,finisher=false) {
  const p=scene(), targets=[];
  p.lv=18;
  for(let i=0;i<count;i++) {
    const m=foe(p,.6+i*.001); m.hp=m.max=999; targets.push(m);
  }
  p.target=targets[0];
  if (finisher) targets[Math.min(5,count-1)].hp=1;
  if (key==='earth') p.skillCharge=DATA.skills.knight.slots.ultimate.need;
  if (key==='slam') GAME.useSkill(); else GAME.useSkill2();
  check(targets.every((m,i)=>i<6 ? m.hp<m.max && m.impactLook : m.hp===m.max),key+' 범위 전체 적중');
  return targets;
}
for (const key of ['slam','counter','earth']) verify(skill(key,1)[0],key);
skill('slam',1,true);
const one=F.stop;
const crowd=skill('slam',80,true);
check(crowd[5].dead && near(F.stop,one) && F.stop<=rules.maxStopMs/1000,
  '주변타 마무리를 포함한 80마리 한 번 멈춤');
DATA.FEEL.hitstop.scale=2.5; skill('slam',80,true);
check(near(F.stop,rules.maxStopMs/1000),'멈춤 배율을 올려도 상한');
DATA.FEEL.hitstop.scale=1;

// 누르고 있던 빨간 물약의 다음 복용을 멈춤 구간 안에서 실제로 발생시킨다.
{
  const p=scene(), m=foe(p);
  p.atkCd=99; p.target=m; p.hp=8;
  m.max=m.hp=999; m.state='chase'; m.target=p;
  GAME.holdPotion('red');
  for (let i=0;i<20 && F.held>.025;i++) GAME.update(dt);
  check(F.held>0 && F.held<=.025,'다음 물약까지 남은 시간');
  p.lv=18; GAME.useSkill();
  const before={t:GAME.S.t,cd:p.skillCd,atk:p.atkCd,bottles:p.inv.red,ai:m.atkCd};
  performance.now=()=>GAME.S.t*1000;
  for(let i=0;i<3;i++) { GAME.draw(); check(F.frozen,'내려찍기 타격 장'); GAME.update(dt); }
  check(near(GAME.S.t-before.t,3*dt) && near(before.cd-p.skillCd,3*dt) &&
    near(before.atk-p.atkCd,3*dt) && near(before.ai-m.atkCd,3*dt),'전투·공격·스킬·몬스터 시계');
  check(p.inv.red===before.bottles-1 && F.held>0 && p.drinkT>0,'멈춤 중 연속 복용');
  GAME.holdPotion(null);
}
DATA.FEEL.shake.scale=0; skill('slam',1);
check(F.stop<=rules.quietStopMs/1000 && F.cameraShake(true,dt,10).every(v=>v===0),'흔들림 배율 0');
DATA.FEEL.shake.scale=1;
load(root+'/tools/gfx-engine.js');
const off=boot('off',false,false,root,source=>source.replace('  window.GAME = {',
  '  window.quietTest={reactFreeze,cameraShake,get stop(){return visFreezeT;},kick(){shake=8;camKickT=1;camKickA=5;}}; window.GAME = {'));
check(off.eval(`GAME.newGame('knight'); quietTest.kick(); quietTest.reactFreeze(null,.1);
  quietTest.stop===DATA.HIT_FEEL.quietStopMs/1000 && quietTest.cameraShake(true,.016,12).every(v=>v===0)`),
  '화면 연출 끔에서 보스 흔들림과 카메라 킥');
print('v1.05 통과 · 기사 6타·스킬 3종·원거리와 마법·강한 명중·처치·보스·동시 80마리·멈춤 중 복용과 전투 시계·1분 18처치 1104피해');
