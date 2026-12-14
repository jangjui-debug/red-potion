// v2.25 스트레스 측정 도구(회귀 밖, m 이름)
//   주인+손님 둘(저장본 없는 새 모험가) 같이 사냥 → 손님 저장 → 주인 빠짐(주인 넘겨받기) → 파티원 따라가기 → 일부러 멈춤(halted)
// 여섯 번째 인수는 마지막 몇 명을 던전에 넣을지 정한다. 예: basin 6 180 0 0 3
const caveCount=Number(globalThis.arguments?.[5] || 0);
let roomSeconds=0, roomTicks=0;
const root='.', originalLoad=load;
if(caveCount){
  // 측정할 때만 방 갱신 전체에 시계를 붙인다.
  globalThis.load=path=>{
    if(!path.endsWith('/js/game.js'))return originalLoad(path);
    const marker='  window.GAME = {';
    const timer=`const updateRoom=tickCaveInstance;
      tickCaveInstance=(inst,w,dt)=>{
        const start=preciseTime();updateRoom(inst,w,dt);
        roomSeconds+=preciseTime()-start;roomTicks++;
      };
`;
    (0,eval)(readFile(path).replace(marker,timer+marker));
  };
}
load('./tools/headless-engine.js');
globalThis.load=originalLoad;
function check(ok,msg){if(!ok)throw Error(msg);}
localStorage.removeItem ||= function(k){this.data.delete(k);};
const sent=[];let ticks=[],now=0;
globalThis.self=globalThis;globalThis.postMessage=m=>sent.push(m);globalThis.importScripts=()=>{};globalThis.close=()=>{};
globalThis.setInterval=(fn,ms)=>{ticks.push({fn,ms});return ticks.length;};globalThis.clearInterval=id=>{if(ticks[id-1])ticks[id-1].fn=()=>{};};
globalThis.performance={now:()=>now};
Math.random=rng(7);globalThis.performance={now:()=>now};localStorage.data.clear();
(new Function(readFile('./js/sim_worker.js')))();   // 작업자 파일은 자기 범위에서(엔진 흉내와 이름 겹침 피함)

const send=m=>self.onmessage({data:m});
// v2.25 스트레스 측정(회귀 밖): jsc tools/m225-stress.js -- <땅> <명수> <초> [파티수]
//   한 작업자(채널)에 N명을 넣고 돌리며 1초 시뮬당 실제 계산 ms, 가장 긴 틱, 넣기·빼기·저장 지연, 저장본 크기를 잰다.
const A=globalThis.arguments||[],LAND=A[0]||'basin',N=+(A[1]||6),SEC=+(A[2]||120),PARTY=+(A[3]||0);
const R=DATA.WORLD_REGIONS[LAND];
const cls=['knight','wizard','crossbow','archer','knight','wizard','crossbow','archer'];
const task={land:LAND,route:'sweep',homeRed:5,aim:'xp'};
const wall=()=>Date.now();
const T={};const tm=(k,fn)=>{const t=wall();const r=fn();(T[k]||=[]).push(wall()-t);return r;};
tm('init',()=>send({type:'init',id:'a1',blob:null,cls:'knight',gender:'male',look:{},task,guild:null,party:[],rack:[],grantXp:0,scripts:[],base:''}));
for(let i=2;i<=N;i++){const t=PARTY&&i<=1+PARTY?{...task,follow:'a1'}:task;tm('joinFresh',()=>send({type:'join',id:'a'+i,blob:null,cls:cls[(i-1)%8],gender:'male',look:{},task:t,guild:null,party:[],grantXp:0}));}
// 바깥 땅: 입장 레벨+2, 야영지 찾은 상태로 맞추고 자동 사냥 다시 시작
const LV=+(A[4]||0)||((R?.levels?.entry||1)+2);
if(LAND!=='basin'){for(let i=1;i<=N;i++){const id='a'+i;const P=GAME.S.players;const act=[...P.values()].find(a=>a.id===id)||(i===1?GAME.S.world.localActor:null);if(!act)continue;GAME.withActor(act.id,()=>{act.lv=LV;act.xp=0;GAME.dev.refreshStats(act);act.hp=act.maxhp;act.inv.red=Math.max(act.inv.red||0,120);act.gold=Math.max(act.gold||0,3000);const rg=act.regions[LAND]||(act.regions[LAND]={});Object.assign(rg,{open:true,arrived:true,campFound:true});});
  const t=PARTY&&i>1&&i<=1+PARTY?{...task,follow:'a1'}:task;send({type:'task',id,task:t});}}
const dungeonNames=['cave','den','mine'];
function heapBytes(){for(let i=0;i<3;i++)fullGC();return gcHeapSize();}
function openRooms(){
  for(let n=0;n<caveCount;n++){
    const id='a'+(N-caveCount+1+n),p=GAME.S.players.get(id);
    if(p.caveId)continue;
    check(GAME.dispatch({type:'caveEnter',actorId:id,dungeon:dungeonNames[n%3],seed:226+n}),'방 열기 '+id);
    check(GAME.dispatch({type:'autoHunt',actorId:id,op:'start',route:'cave3',homeRed:5}),'방 사냥 '+id);
  }
}
if(caveCount){
  check(Number.isInteger(caveCount) && caveCount>0 && caveCount<N && LAND==='basin','분지에 주인 한 명 이상 필요');
  for(let i=N-caveCount+1;i<=N;i++){
    const p=GAME.S.players.get('a'+i);
    p.lv=24;GAME.applyGearBench('normal',24,p);GAME.dev.refreshStats(p);p.hp=p.maxhp;p.inv.red=120;
  }
  const before=heapBytes();openRooms();
  print('입장 직후 방당 힙 '+((heapBytes()-before)/caveCount/1048576).toFixed(3)+' MB');
}
const loop=ticks.find(t=>t.ms===50),st=ticks.find(t=>t.ms===1000);
const ticksMs=[];let simMs=0;
for(let i=0;i<SEC*20;i++){now+=50;const t=wall();if(caveCount)openRooms();loop.fn();const d=wall()-t;ticksMs.push(d);simMs+=d;if(i%20===19){const t2=wall();st.fn();simMs+=wall()-t2;}}
const last=id=>[...sent].reverse().find(m=>m.id===id&&m.status)?.status;
const kills=[];for(let i=1;i<=N;i++)kills.push(last('a'+i)?.kills||0);
const sampleId=caveCount?'a'+N:'a2';
if(caveCount)openRooms();
const mixedHeap=caveCount ? heapBytes() : 0;
tm('save',()=>send({type:'save',id:sampleId}));const blob=sent.at(-1).blob||'';
tm('stop',()=>send({type:'stop',id:sampleId}));
if(caveCount)check(JSON.parse(sent.at(-1).blob).actorId===sampleId,'던전 손님 이탈');
tm('joinBlob',()=>send({type:'join',id:sampleId,blob,cls:'wizard',gender:'male',look:{},task,guild:null,party:[],grantXp:0}));
ticksMs.sort((a,b)=>b-a);let heap='-';try{fullGC();heap=((mixedHeap || gcHeapSize())/1048576).toFixed(0)+'MB';}catch{}
if(caveCount){
  check(!sent.some(m=>m.status?.err || m.status?.halted && m.type==='status'),'작업자 멈춤');
  check(GAME.S.players.get(sampleId).autoHunt.phase==='toCave','던전 손님 저장 지시 복원');
  print('방 갱신 '+roomTicks+'회 · 방당 틱 '+(roomSeconds*1e6/roomTicks).toFixed(2)+' µs · 방당 시뮬 1초 '+(roomSeconds*1000/SEC/caveCount).toFixed(2)+' ms');
}
const f=k=>T[k]?Math.max(...T[k])+'ms':'-';
print(`${LAND} N=${N} ${SEC}s 파티${PARTY} | 1초당 ${(simMs/SEC).toFixed(1)}ms(=${(simMs/SEC/10).toFixed(1)}% 한 코어) | 가장 긴 틱 ${ticksMs[0]}ms, 상위1% ${ticksMs[Math.floor(ticksMs.length/100)]}ms | init ${f('init')} 새로넣기 최대 ${f('joinFresh')} 저장본넣기 ${f('joinBlob')} 빼기 ${f('stop')} 저장 ${f('save')} | 힙 ${heap} | 저장본 ${(blob.length/1024).toFixed(0)}KB | 처치 ${kills.join(',')} | 몹 ${GAME.S.world.fieldHorde?.active??'-'}`);
