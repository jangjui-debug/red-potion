// game/에서 jsc tools/v116-single.js -- .
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');

function crowd(cls) {
  const p=fresh(1,cls,18);
  outside(p);
  Object.assign(p,{atk:40,atkCd:999,mp:200,stamina:40});
  // 생성 순서를 섞어 격자의 앞 세 마리를 고르는 오류도 잡는다.
  const foes=[.60,1.08,.84,.68,1,.76,.92,1.16].map(dx=>{
    const m=F.spawnMon('slime',p.x+dx,p.y);
    m.d={...m.d,def:4,spd:0,aggro:0};
    Object.assign(m,{max:10000,hp:10000,atkCd:999,bossProp:true,staggerUntil:999});
    return m;
  });
  F.buildGrid();
  p.target=foes[0];
  return {p,foes};
}
function step(seconds) {
  for (let i=0;i<Math.ceil(seconds*100);i++) G.update(.01);
}
const loss=m=>m.max-m.hp;
function hit(p) {
  F.basicAttack(p.target);
  p.atkCd=999;
  step(.6);
}
for (const cls of Object.keys(D.CLASSES)) {
  const {p,foes}=crowd(cls);
  Object.assign(p.tech,{reactionUntil:10,thrusts:3,fanReady:true,quiver:2});
  hit(p);
  check(loss(foes[0])>0 && foes.slice(1).every(m=>!loss(m)),cls+' 일반 평타 한 마리');
}
for (const combo of [0,1,2]) {
  const {p,foes}=crowd('knight');
  p.combo=combo;
  hit(p);
  check(loss(foes[0])>0 && foes.slice(1).every(m=>!loss(m)),'기사 '+(combo+2)+'타 단일');
}
for (const [cls,tech,hero] of [
  ['knight',{}, {combo:3}],['knight',{}, {combo:4}],['berserker',{swings:2}],
  ['dual',{combo:9,lastHit:0}],['lancer',{focus:3}],['crossbow',{bolts:1}],
  ['peddler',{swings:2}],['wizard',{shots:3}],['thrower',{knives:5}],['archer',{}, {shotIdx:5}]
]) {
  const {p,foes}=crowd(cls);
  Object.assign(p.tech,tech); Object.assign(p,hero);
  hit(p);
  const main=loss(foes[0]);
  check(main>0,cls+' 주기 강타의 본 대상');
  const sides=foes.slice(1).sort((a,b)=>a.x-b.x);
  check(sides.every((m,i)=>loss(m)===(i<3 ? Math.round(main*.5) : 0)),cls+' 가까운 셋 절반 피해 '+foes.map(loss));
}
{
  const {p,foes}=crowd('lancer');
  p.tech.focus=3;
  foes[3].y+=.6;  // 본 대상 바로 뒤에 있지만 창의 폭을 벗어났다.
  F.buildGrid(); hit(p);
  check(!loss(foes[3]) && foes.filter(loss).length===4,'창은 줄 밖의 적을 건너뛴다');
}
for (const [cls,button] of [['knight',1],['berserker',1],['dual',1],['wizard',1],
  ['peddler',1],['peddler',2],['mage',2],['knight',2],['crossbow',2],['lancer',2],['berserker',2],['dual',2],['thrower',2]]) {
  const {p,foes}=crowd(cls);
  p.skillCharge=D.skills[cls].slots.ultimate.need;
  if (button===1) G.useSkill(); else G.useSkill2();
  if (cls==='peddler' && button===1) { p.hp-=10; G.drink('red'); }
  step(2);
  const struck=foes.filter(loss);
  check(struck.includes(p.target) && struck.length===6,cls+' 버튼 '+button+' 본 대상과 다섯 마리 '+struck.length);
}
{
  const {p,foes}=crowd('knight');
  const outside=F.spawnMon('slime',p.x+D.BURST.radius+.5,p.y);
  outside.d={...outside.d,spd:0,aggro:0}; outside.atkCd=999;
  const untouched=outside.hp;
  G.S.hero.heat=D.BURST.need; G.S.hero.lastDrink=G.S.t;
  hit(p);
  const wave=Math.round(D.dmg(p.atk,1,1,foes[0].d.def)*D.BURST.mult);
  check(G.S.hero.bursts===1 && outside.hp===untouched && foes.slice(1).every(m=>loss(m)===wave),'열기 폭발은 반경 안 모두 같은 기존 피해');
}
print('v1.16 통과 · 10직업 단일 평타 · 주기 강타의 거리·마릿수·절반 피해 · 버튼 범위 · 열기 폭발');
