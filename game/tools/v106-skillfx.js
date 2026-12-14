// jsc tools/v106-skillfx.js -- .
const painted=new Set();
const root = arguments[0] || '.', originalLoad = load;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  originalLoad(root+'/js/post.js');
  const gfxSource=readFile(root+'/js/gfx.js');
  (0,eval)(gfxSource.replace('      ctx.drawImage(stamp,',
    "      painted.add(e.fxId+'/'+layer.prim); ctx.drawImage(stamp,"));
  const marker = '  window.GAME = {';
  (0,eval)(readFile(path).replace(marker, '  window.fxTest={fx,projs,spawnMon,basicAttack,hurtPlayer,takeFreezeFrame,spawnSkillFx,buildGrid};\n'+marker));
};
load(root+'/tools/headless-engine.js');
globalThis.load = originalLoad;
const F = fxTest, dt = 1/60;
function check(ok, label) { if (!ok) throw Error(label); }
function scene(cls) {
  Math.random = rng(105);
  GAME.newGame(cls);
  const p=GAME.S.p, town=DATA.FIELD1.town;
  Object.assign(p,{x:town.x1+5, y:(town.y0+town.y1+1)/2, chain:false, autoPot:false});
  GAME.S.mons=[];
  performance.now=()=>GAME.S.t*1000;
  return p;
}
function foe(p,dx=.6,dy=0) {
  const m=F.spawnMon('slime',p.x+dx,p.y+dy);
  m.d={...m.d,spd:0,atk:0,aggro:0};
  m.atkCd=999;
  return m;
}
function minute(cls,render=false) {
  const p=scene(cls);
  let m, kills=0, damage=0;
  for (let tick=1; tick<=3600; tick++) {
    if (!m || m.dead) p.target=m=foe(p);
    const hp=m.hp;
    GAME.update(dt);
    if (render) GAME.draw(); else F.takeFreezeFrame(tick*dt,dt);
    damage+=hp-m.hp;
    if (m.dead) kills++;
  }
  return [kills,damage];
}

// 1분간 [처치 수, 초과 피해 포함 총 피해]. 그리기를 켜고 꺼도 같은 값이어야 한다.
const baseline={knight:[18,1104],archer:[12,825],mage:[5,324],dual:[16,1048],
  berserker:[12,768],lancer:[17,1100],crossbow:[16,1008],thrower:[16,1029],wizard:[14,936],peddler:[19,1230]}; // v1.37 직업 조정으로 갱신
for (const [cls,expected] of Object.entries(baseline)) {
  for (const render of [false,true]) {
    const result=minute(cls,render);
    check(result.every((n,i)=>n===expected[i]),cls+' 1분 '+result+' / 기준 '+expected+' 그리기 '+render);
  }
}
GAME.gfx.set({quality:'high',bloom:false,tilt:false});
function frame() { GAME.draw(); }
function advance(n) {
  for (let i=0;i<n;i++) { GAME.update(dt); frame(); }
}
function duel(cls) {
  const p=scene(cls), m=foe(p,cls==='wizard'?2:.85);
  m.hp=m.max=10000; p.lv=18; p.target=m; p.atkCd=999;
  F.buildGrid();
  return {p,m};
}
function strike(p,m,n=30) {
  F.basicAttack(m); p.atkCd=999; frame(); advance(n);
}
function expect(...ids) {
  for (const id of ids) for (const layer of DATA.SKILL_FX[id].layers)
    check(painted.has(id+'/'+layer.prim),'실제 그림 누락 '+id+'/'+layer.prim);
}
{
  const {p,m}=duel('wizard');
  for (const id of ['ice','fire','ice','fusion']) {
    painted.clear(); strike(p,m); expect('wizard.'+id);
  }
  p.hp-=10; GAME.drink('red'); frame(); expect('wizard.catalyst');
  GAME.useSkill(); advance(25); expect('wizard.catalystHit');
}
{
  const {p,m}=duel('dual');
  p.hp-=10; GAME.drink('red'); strike(p,m); expect('dual.cut','dual.echo');
  p.tech.combo=9; strike(p,m); expect('dual.spin');
}
{
  const {p,m}=duel('lancer');
  p.hp--; GAME.drink('red'); frame(); expect('lancer.charge');
  for (let n=0;n<3;n++) strike(p,m);
  expect('lancer.tip','lancer.thrust');
  check(!painted.has('lancer.pierce/needle'),'집중을 모으는 중에는 관통선 없음');
  strike(p,m); expect('lancer.pierce');
}
{
  const {p,m}=duel('berserker');
  const px=p.x, py=p.y;
  for (let i=0;i<3;i++) F.hurtPlayer(Math.ceil(p.maxhp*.10),m);
  frame(); expect('berserker.reflux');
  // 세 번 맞아 혈기가 오른 뒤 같은 위치에서 평타 그림을 잰다.
  advance(12); p.lockT=0; p.x=px; p.y=py;
  for (let n=0;n<3;n++) strike(p,m);
  expect('berserker.axe','berserker.heat','berserker.sweep');
  GAME.useSkill(); frame(); expect('berserker.button1');
  check(!F.fx.some(e=>e.type==='slash' || e.type==='crack'),'도끼 Q 공용 검기·균열 중복');
}
{
  const {p,m}=duel('peddler');
  for (let n=0;n<3;n++) strike(p,m);
  GAME.useSkill(); p.hp--; GAME.drink('red'); frame();
  expect('peddler.pestle','peddler.cart','peddler.ignite','peddler.steam');
}
{
  const {p,m}=duel('crossbow');
  for (let n=0;n<6;n++) strike(p,m,15);
  p.hp--; GAME.drink('red'); frame();
  expect('crossbow.muzzle','crossbow.last','crossbow.reload');
}
{
  const {p,m}=duel('thrower');
  const next=foe(p,1.4); next.hp=10000; F.buildGrid();
  p.hp--; GAME.drink('red'); strike(p,m);
  p.tech.knives=5; strike(p,m);
  expect('thrower.knife','thrower.fan','thrower.bounce','thrower.blast');
}
for (const [cls,id] of [['archer','archer.release'],['mage','mage.cast']]) {
  const {p,m}=duel(cls); strike(p,m); expect(id);
}
{
  const {p,m}=duel('knight'); p.hp=p.maxhp*.5;
  for (let i=0;i<10;i++) strike(p,m);
  expect('knight.stance','knight.rage');
}
// 연출 폭주 중에도 실제 지연 판정은 실행되고, 예산은 만료 뒤 다시 쓸 수 있다.
{
  const {p,m}=duel('dual');
  let fired=0;
  F.fx.push({type:'delay',t:0,life:.01,fire:()=>fired++});
  for (let i=0;i<200;i++) F.spawnSkillFx('dual.cut',m);
  check(F.fx.filter(e=>e.fxId).length===DATA.SKILL_FX_LIMIT,'동시 전용 효과 상한');
  advance(12);
  check(fired===1 && F.fx.every(e=>!e.fxId),'예약 판정 및 효과 만료');
  F.spawnSkillFx('dual.cut',m); GAME.gfx.set({quality:'off'});
  painted.clear(); strike(p,m);
  check(!painted.size && F.fx.every(e=>!e.fxId),'도중 화면 연출 끔');
  GAME.gfx.set({quality:'low'}); strike(p,m); expect('dual.cut');
  const saved=DATA.SKILL_FX['dual.cut']; delete DATA.SKILL_FX['dual.cut'];
  strike(p,m,13); check(F.fx.some(e=>e.type==='classCut'),'정의 누락 시 기존 베기');
  DATA.SKILL_FX['dual.cut']=saved;
}
print('v1.06 통과 · 10직업 1분 전투 기록 일치 · 전용 효과·그리기 층·공용 복귀·끔·동시 '+DATA.SKILL_FX_LIMIT+'개');
