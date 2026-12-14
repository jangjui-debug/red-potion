// v1.16 단일 평타와 범위 상한을 적용한 검사.
// game/에서 jsc tools/v115-hitfeel.js -- .
const root=arguments[0] || '.', originalLoad=load;
let freezes=0;
globalThis.load=path=>{
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  const marker='  window.GAME = {';
  (0,eval)(readFile(path).replace(marker,`  window.F={spawnMon,basicAttack,hurtMon,hitTint,fx,buildGrid,
    barTrail,barShake,damagePop,takeFreezeFrame,newSwing,deathPieces,
    get camera(){return pendingCamera},get stop(){return visFreezeT}
  };\n`+marker).replace('function reactFreeze(swing, direct = 0) {','$& freezes++;'));
};
load(root+'/tools/headless-engine.js');
globalThis.load=originalLoad;
const dt=1/60;
function check(ok,name) { if (!ok) throw Error(name); }
function near(a,b) { return Math.abs(a-b)<1e-8; }
function scene(cls='dual') {
  GAME.newGame(cls);
  const p=GAME.S.p, town=DATA.FIELD1.town;
  Object.assign(p,{x:town.x1+5,y:(town.y0+town.y1+1)/2,chain:false,autoPot:false});
  GAME.S.mons=[];
  performance.now=()=>GAME.S.t*1000;
  return p;
}
function foe(p,dx=.6) {
  const m=F.spawnMon('slime',p.x+dx,p.y);
  m.d={...m.d,spd:0,aggro:0,atk:0}; m.atkCd=999;
  return m;
}
// v1.14 원본의 300틱 실제 난수 호출 수·다음 값·초과 피해·처치 수.
for (const render of [false,true]) {
  let calls=0, damage=0, kills=0, m;
  const random=rng(115);
  Math.random=()=>{ calls++; return random(); };
  const p=scene();
  for (let i=1;i<=300;i++) {
    if (!m || m.dead) m=p.target=foe(p);
    const before=m.hp;
    GAME.update(dt);
    if (render) GAME.draw(); else F.takeFreezeFrame(i*dt,dt);
    damage+=before-m.hp;
    if (m.dead) kills++;
  }
  check(calls===546 && random()===.30349221639335155 && damage===80 && kills===1,'시드·피해·처치 '+render);
}
for (const [cls,special,state] of [
  ['dual','dualSpin',{combo:9,lastHit:0}],['berserker','berserkerWide',{swings:2}],
  ['lancer','lancerPierce',{focus:3}],['peddler','peddlerSweep',{swings:2}],
  ['crossbow','crossbowLast',{bolts:1}]
]) for (const heavy of [false,true]) {
  const p=scene(cls),m=p.target=foe(p), row=DATA.HIT_FEEL.attacks[heavy ? special : cls];
  m.max=m.hp=10000; m.d.bodySize='l';
  if (heavy) Object.assign(p.tech,state);
  F.basicAttack(m);
  for (let i=0;i<70 && m.hp===m.max;i++) GAME.update(dt);
  check(m.impactLook && near(m.hitFlashMax,row.whiteMs/1000) && near(F.camera.power,row.shakePx),cls+' 타격 연결 '+heavy);
  if (heavy && cls!=='crossbow') check(near(p.recoilUntil-GAME.S.t,.035) &&
    near(Math.hypot(p.recoilX,p.recoilY),2.5),cls+' 반동');
  const white=F.hitTint(m,2);
  m.hitFlashT=m.hitFlashMax*.54;
  const glow=F.hitTint(m,2);
  check(white.color==='#ffffff' && near(white.alpha,.425) && near(glow.alpha,.23) &&
    glow.color===(heavy?'#ffc94d':'#fff3c4'),cls+' 두 색조');
}
{
  const p=scene('knight'), offsets=[.6,.92,.84,.64,.72,.88,.68,.76,.80,.96];
  const mobs=offsets.map(dx=>foe(p,dx)); p.target=mobs[0]; p.lv=18;
  mobs.forEach(m=>m.max=m.hp=999); mobs[4].hp=1;
  F.buildGrid(); F.fx.length=0; freezes=0;
  const hp=mobs.map(m=>m.hp);
  GAME.useSkill();
  const numbers=F.fx.filter(e=>e.num), total=mobs.reduce((n,m,i)=>n+hp[i]-m.hp,0);
  check(numbers.length===1 && numbers[0].text===total+'!' && numbers[0].sub==='1처치','합산·꼬리표');
  check(mobs.sort((a,b)=>a.x-b.x).every((m,i)=>i<6 ? near(m.hitFlashDelay,i*.018) : m.hp===999),'거리순 여섯 마리 시차');
  check(freezes===1 && F.stop>0 && F.stop<=.110,'화면 멈춤 1회 상한');
}
{
  const p=scene('mage'), m=foe(p); m.hp=m.max=100; m.elite=true;
  F.hurtMon(m,40,{ref:p});
  m.hitFlashT=m.hitFlashMax*.5;
  check(F.hitTint(m,1).color==='#8ceeff','마법 잔광');
  check(F.barShake(m)===2 && F.barTrail(m)===1,'보스·정예 막대 시작');
  GAME.S.t+=.09; check(F.barShake(m)===0 && F.barTrail(m)===1,'막대 대기');
  GAME.S.t+=.13; check(near(F.barTrail(m),.8),'막대 반 감쇠');
  GAME.S.t+=.13; check(near(F.barTrail(m),.6),'막대 끝');
  for (const [kind,color] of [['tier','#ffb833'],['fuel','#ff922b'],['counter','#5ce8f5']]) {
    const swing=F.newSwing(), t=foe(p); t.hp=t.max=100; swing.fuel=kind==='fuel';
    if (kind==='counter') {t.state='windup';t.windT=.01;}
    F.hurtMon(t,kind==='tier'?31:1,{ref:p,swing,primary:true});
    const n=F.fx.filter(e=>e.num).at(-1);
    check(n.colBot===color && F.damagePop(n,0)===1.52,kind+' 숫자');
    n.t=.09; check(F.damagePop(n,.10)===1.28,kind+' 90ms 안착');
  }
}
{
  const p=scene(), a=foe(p), b=foe(p,.8), colors=new Set(['#ffd452','#ff9e36','#fff3c4','#8ceeff']);
  const saved=Math.random;
  Math.random=()=>{throw Error('새 연출의 난수 소비');};
  F.fx.length=0; F.deathPieces(a);
  const pieces=()=>F.fx.filter(e=>e.type==='pt');
  check(pieces().length===6 && pieces().every(e=>colors.has(e.color)),'사망 재질 6개');
  F.deathPieces(b);
  check([a,b].every(m=>pieces().filter(e=>e.x===m.x).length===3),'동시 처치 3개씩');
  F.fx.length=180; F.deathPieces(a); check(F.fx.length===180,'입자 상한');
  F.fx.length=0; Math.random=saved;
}
// 분노 평타의 실제 숫자·피격 파편을 공용/재질 연출 양쪽에서 검사한다.
for (const reaction of [false,true]) {
  const p=scene('knight'), m=p.target=foe(p);
  DATA.FEEL.react.on=reaction; p.hp=1; m.hp=m.max=999;
  F.fx.length=0; F.basicAttack(m);
  for (let i=0;i<70 && m.hp===m.max;i++) GAME.update(dt);
  const nums=F.fx.filter(e=>e.num), pts=F.fx.filter(e=>e.type==='pt');
  check(nums.length>0 && nums.every(e=>!/#ff(?:3654|5442|5e48|7a66)/i.test(e.color+' '+e.colBot)),
    '분노 피해 숫자 빨강 0');
  check(pts.length>0 && pts.every(e=>['#ffd452','#ff9e36','#fff3c4','#8ceeff'].includes(e.color)),
    '분노 피격 입자 팔레트');
}
DATA.FEEL.react.on=true;
// 실제 합성 경로에서 버퍼 크기와 음정·쿨타임을 기록한다.
{
  const p=scene(), m=foe(p);
  const noise=[], notes=[], filters=[];
  let clock=1;
  const param=()=>({setValueAtTime(){},exponentialRampToValueAtTime(){}});
  const node=()=>({connect(n){return n;},start(){},stop(){}});
  globalThis.AudioContext=class {
    get currentTime(){return clock;}
    get sampleRate(){return 8000;}
    createBuffer(_,size){noise.push(size);return {getChannelData:()=>new Float32Array(size)};}
    createBufferSource(){return node();}
    createGain(){return {...node(),gain:param()};}
    createOscillator(){return {...node(),frequency:{setValueAtTime(f){notes.push(f);},exponentialRampToValueAtTime(){}}};}
    createBiquadFilter(){const n={...node(),frequency:{}};filters.push(n);return n;}
  };
  const A=GAME.SFX, pitch=A.jitterHash(Math.round(GAME.S.t*1000),.055);
  F.fx.length=0;
  m.hp=1; F.hurtMon(m,1,{ref:p,swing:F.newSwing(),primary:true});
  check(F.fx.filter(e=>e.type==='pt' && e.z===12).length===6 && noise.includes(256),'플레이어 처치 연결');
  const saved=Math.random; Math.random=()=>{throw Error('합성음의 추가 난수 소비');};
  clock+=.044; check(!A.killConfirm(true),'44ms 억제');
  clock+=.001; const start=notes.length;
  check(A.killConfirm(true) && notes.length===start+2 && near(notes.at(-1),880*pitch) &&
    filters.at(-1).type==='bandpass' && near(filters.at(-1).frequency.value,2200*pitch),'45ms 정예 합성');
  for(let i=0;i<=5;i++) {
    p.soundStreak=i; A.classHit('dual',1,false);
    check(near(notes.at(-1),860*pitch*(1+.018*i)),'연타 음계 '+i);
  }
  A.classHit('dual',1,true);
  check(near(notes.at(-2),860*pitch*1.09*.92),'주기 강타 음정');
  const pitches=Array.from({length:60},(_,i)=>A.jitterHash(i,.055));
  check(new Set(pitches).size>50 && pitches.every((v,i)=>v===A.jitterHash(i,.055) && v>=.945 && v<=1.055),'음정 해시 범위');
  Math.random=saved;
}
// 실제 Canvas 마스크에서 기본 흰색과 잔광색, 알파 복구를 확인한다.
load(root+'/tools/gfx-engine.js');
const canvasEnv=boot('high');
check(canvasEnv.eval(`
  const ink=[], weights=[];
  globalThis.canvasProbe=(ctx,op,args,off)=>{
    if(off && op==='fillRect' && ctx.globalCompositeOperation==='source-in') ink.push(ctx.fillStyle);
    if(!off && op==='drawImage' && args[0]?.mask) weights.push(ctx.globalAlpha);
  };
  const ctx=document.getElementById('view').getContext('2d'), frame={image:{width:8,height:8}};
  ctx.globalAlpha=1;
  RedPotionGfx.drawHitTint(ctx,frame,0,0,.5);
  RedPotionGfx.drawHitTint(ctx,frame,0,0,{alpha:.85,color:'#ffffff'});
  RedPotionGfx.drawHitTint(ctx,frame,0,0,.46,'#ffc94d');
  ink.join()==='#fff,#ffffff,#ffc94d' && weights.join()==='0.5,0.85,0.46' && ctx.globalAlpha===1
`),'실루엣 색·밝기·기본 인자');
for (const key of ['dual.echo','thrower.blast','wizard.catalystHit'])
  check(['#ffd452','#ff9e36','#8ceeff'].includes(DATA.SKILL_FX[key].palette.main),key+' 적 몸 도장');
print('v1.15 통과 · 9개 타격 연결·2단 색조·6마리 합산과 시차·특수 숫자·처치 파편과 소리·연타 음정·정예 잔상·반동·시드');
