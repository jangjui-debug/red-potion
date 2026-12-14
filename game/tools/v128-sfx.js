// game/에서 jsc tools/v128-sfx.js -- .
const root = arguments[0] || '.', original = load;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return original(path);
  (0,eval)(readFile(path).replace('  window.GAME = {',
    '  window.events128={basicAttack,spawnMon,castle,wellDoor,invadeTown,dropScroll,feelSave};\n  window.GAME = {'));
};
load(root+'/tools/headless-engine.js');
globalThis.load = original;
const G=GAME, A=G.SFX, E=events128;
function check(ok,label) { if (!ok) throw Error(label); }
const near=(a,b)=>Math.abs(a-b)<1e-8;
Math.random=rng(128);
G.newGame('knight');
let clock=1, sources=[], gains=[], filters=[];
const allGains=[];
function node(extra={}) { return {connect(n){(this.outputs ||= []).push(n); this.out=n; return n;}, ...extra}; }
function param() { return {writes:[],setValueAtTime(v,t){this.writes.push([v,t]);},exponentialRampToValueAtTime(){}}; }
function source(extra) {
  const s=node({start(t){this.begin=t;},stop(t){this.end=t;},...extra});
  sources.push(s); return s;
}
globalThis.AudioContext=class {
  get currentTime(){return clock;}
  get sampleRate(){return 8000;}
  createBuffer(_,n){return {getChannelData:()=>new Float32Array(n)};}
  createBufferSource(){return source({playbackRate:{}});}
  createGain(){const n=node({gain:param()}); gains.push(n); allGains.push(n); return n;}
  createOscillator(){return source({frequency:param()});}
  createBiquadFilter(){const n=node({frequency:{}}); filters.push(n); return n;}
};
const savedRandom=Math.random;
Math.random=()=>{throw Error('효과음에서 전투 난수 사용');};
for (const [name,...args] of [
  ['gulp','red',0,false],['gulp','orange',5,true],['gulp','blue',2],['holdPulse','red',2],
  ['emptyPot'],['orangeSurge'],['reboundLunge'],['parryRing',true],['parry'],['accent',true,true],
  ['gateSignal','east'],['outbreakSiren','west'],['hornBlow','south'],['hornBlow','north',true],
  ['wellPump',3,.8],['wellDrip',.5],['wellStun'],['depotFill',35,60],['depotRaid'],
  ['gearBreak'],['forgeHammer',true],['level'],['rareDrop'],['uiTap','open'],['uiTap','close'],['uiTap','err']]) {
  clock+=2;
  const n=sources.length; A[name](...args); check(sources.length>n,name+' 합성');
}
for (let i=0;i<=7;i++) {
  clock++; gains=[]; A.gulp('red',i,true);
  const peak=Math.max(...gains.flatMap(g=>g.gain.writes.map(w=>w[0])));
  check(near(peak,.165*Math.max(.8,1-i*.04)),i+'연속 꿀꺽 음량');
  check(filters.at(-1).frequency.value===(i>=4?1020:1250),'기포 고역');
}
for (const [name,gap,args] of [['emptyPot',.18,[]],['uiTap',.045,[]],['wellStun',.9,[]],
    ['depotRaid',.9,[]],['outbreakSiren',1.2,['west']]]) {
  clock+=2; A[name](...args); const n=sources.length;
  clock+=gap-.001; A[name](...args); check(n===sources.length,name+' 중복 억제');
  clock+=.001; A[name](...args); check(n<sources.length,name+' 재생 복귀');
}
clock+=2; sources=[];
for (let i=0;i<16;i++) A.bolt();
A.wellDrip(1); check(sources.length===16,'16 보이스 환경음 생략');
for (let i=0;i<8;i++) A.bolt();
A.wellDrip(1); check(sources.length===24,'24 보이스 포화');
A.emptyPot(); A.parryRing(true);
check(sources.length===32 && sources.filter(s=>s.end!==clock+.012).length===24,'P0 발음과 실제 24개 상한');
check(gains.filter(g=>g.gain.writes.some(([v,t])=>v===.0001 && near(t,clock+.010))).length===8,'회수 전 10ms 감쇠');
A.parry(); A.accent(false,false); A.moraleDrop();
const mix=allGains.find(g=>g.outputs?.length===2);
const [wet,dry]=mix.outputs;
const ducked=[wet.out,wet.out.out,wet.out.out.out].reduce((gain,bus)=>gain*bus.gain.writes.at(-3)[0],wet.gain.value);
check(near(dry.gain.value+wet.gain.value,1) && dry.gain.value+ducked>=.16,'동시 덕킹 버스 하한');
const count=sources.length; A.gulp('red',1,true);
check(sources.length===count+5 && filters.at(-1).type==='bandpass','포화 중 물약 기포');
clock+=2; A.setPrefs({env:false,ui:false}); const n=sources.length;
A.wellDrip(1); A.wellPump(2,1); A.uiTap(); check(sources.length===n,'환경·단추 끔');
A.setVolume(0); A.parry();
check(A.muted && A.getPrefs().volume===0 && sources.length===n,'음량 0');
const stored=localStorage.getItem('rp_audio1');
check(stored===JSON.stringify(A.getPrefs()),'음량 별도 저장');
G.feelApply({sfx:{layers:false,jitter:.02}}); E.feelSave();
check(DATA.FEEL.sfx.polyMax===24 && DATA.FEEL.sfx.materialMix===1,'옛 손맛 설정');
const feel=localStorage.getItem('rp_feel2');
const env=createGlobalObject(); env.root=root; env.stored=stored; env.feel=feel;
env.eval(`const loadOriginal=load; globalThis.load=path=>{
  if (path.endsWith('/js/game.js')) {localStorage.setItem('rp_audio1',stored); localStorage.setItem('rp_feel2',feel);}
  return loadOriginal(path);
}; load(root+'/tools/headless-engine.js');`);
check(JSON.stringify(env.GAME.SFX.getPrefs())===stored && env.GAME.SFX.muted &&
      JSON.stringify(env.DATA.FEEL.sfx)===JSON.stringify(DATA.FEEL.sfx),'새 세션 설정 복원');
let compressor, panners=[];
env.AudioContext=class extends AudioContext {
  constructor(){super(); this.destination=node();}
  createDynamicsCompressor(){
    compressor=node({threshold:{},knee:{},ratio:{},attack:{},release:{}});
    return compressor;
  }
  createStereoPanner(){const p=node({pan:{}}); panners.push(p); return p;}
};
const restored=env.GAME.SFX;
restored.setVolume(.35);
for (const [side,value] of Object.entries({north:-.12,south:.12,east:.65,west:-.65})) {
  restored.gateSignal(side);
  check(panners.at(-1).pan.value===value && panners.at(-1).out.out===compressor,'방위와 버스 '+side);
}
check([compressor.threshold.value,compressor.knee.value,compressor.ratio.value,
  compressor.attack.value,compressor.release.value].join() === '-10,12,6,0.003,0.12','리미터 설정');
check(compressor.out.gain.value===.35,'마스터 음량');
restored.setMuted(true); check(compressor.out.gain.value===0,'마스터 음소거');
restored.toggle(); check(compressor.out.gain.value===.35,'음소거 복귀');
A.toggle(); check(!A.muted && A.getPrefs().volume>0,'M으로 음량 복구');
Math.random=savedRandom;

// Record the calls from real gameplay entry points independently of synthesis.
const calls=[];
for (const k of ['emptyPot','gulp','holdPulse','orangeSurge','reboundLunge','whiff','hornBlow',
  'wellStun','depotRaid','depotFill','gearBreak','forgeHammer','rareDrop']) A[k]=(...args)=>calls.push([k,...args]);
const heard=k=>calls.filter(c=>c[0]===k);
let p=G.S.p;
p.inv.red=0; G.drink('red'); G.drink('red',true);
check(heard('emptyPot').length===1,'수동 빈 병만 경고');
p.hp=1; p.maxhp=1000; p.inv.red=10;
for (let i=0;i<10;i++) {G.S.t+=.26; check(G.drink('red',false,true),'홀드 음용');}
check(heard('holdPulse').length===10 && heard('gulp').every((c,i)=>c[2]===i && c[3]),'매 병 박동과 콤보');
const gate=E.castle().gates.east;
p.x=gate.x+4; p.y=gate.y; G.S.t++; p.reboundUntil=G.S.t+.5; p.inv.orange=1;
check(G.drink('orange') && heard('orangeSurge').length===1,'수혈');
const m=E.spawnMon('slime',p.x+1,p.y); E.basicAttack(m);
check(heard('reboundLunge').length===1 && !heard('whiff').length,'다음 타격 돌진');
G.newGame('knight'); p=G.S.p;
G.unlockStage(2,true); p.lv=5; G.wallOf().lv=3; G.commanderState();
check(G.hornCall('north') && G.hornCall('north') &&
      JSON.stringify(heard('hornBlow'))==='[["hornBlow","north",false],["hornBlow","north",true]]','집결·수동 해제');
p.inv.red=10; G.depotPut('red',5); G.depotTake('red',2); p.gold=1000; G.fillBagFromShop();
check(heard('depotFill').length===3 && heard('depotFill')[2][2]>0,'창고 맡김·꺼냄·결제');
const door=E.wellDoor(), band=G.startSiege([['ogre',door.x,door.y]],{side:'east'}), invader=band.mons[0];
invader.intruder=true; E.invadeTown(invader,1,{});
G.S.t+=5; invader.building={key:'depot',x:invader.x,y:invader.y}; E.invadeTown(invader,3,{});
check(!heard('wellStun').length && !heard('depotRaid').length,'렌더 전 효과음 대기');
G.draw();
check(heard('wellStun').length===1 && heard('depotRaid').length===1,'시설 타격');
E.dropScroll(0,p); E.dropScroll(1,p); check(heard('rareDrop').length===1,'주문서 획득');
load(root+'/js/ui.js');
const button={target:{closest:s=>s==='[data-enh]'?{dataset:{enh:'weapon'}}:null}};
G.dispatch=()=> 'boom'; UI.forgeClick(button);
p.gear.weapon={lv:4}; G.dispatch=()=> 'ok'; UI.forgeClick(button);
check(heard('gearBreak').length===1 && heard('forgeHammer')[0][1],'대장간 파괴와 각성');
print('v1.28 합성·난수·피로 감쇠·24 보이스·이벤트·설정 복원 통과');
