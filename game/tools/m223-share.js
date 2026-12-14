// v2.22v 채널 몫 측정(검사 아님, 회귀에서 빠지게 m 이름): 한 채널 N명 분지 한 사람 처치
//   주인+손님 둘(저장본 없는 새 모험가) 같이 사냥 → 손님 저장 → 주인 빠짐(주인 넘겨받기) → 파티원 따라가기 → 일부러 멈춤(halted)
const root='.';load('./tools/headless-engine.js');
function check(ok,msg){if(!ok)throw Error(msg);}
localStorage.removeItem ||= function(k){this.data.delete(k);};
const sent=[];let ticks=[],now=0;
globalThis.self=globalThis;globalThis.postMessage=m=>sent.push(m);globalThis.importScripts=()=>{};globalThis.close=()=>{};
globalThis.setInterval=(fn,ms)=>{ticks.push({fn,ms});return ticks.length;};globalThis.clearInterval=id=>{if(ticks[id-1])ticks[id-1].fn=()=>{};};
globalThis.performance={now:()=>now};
Math.random=rng(+(globalThis.arguments?.[2]||7));if(globalThis.arguments?.[3]==='off')DATA.CHANNEL_SHARE.unseenR=0;localStorage.data.clear();
(new Function(readFile('./js/sim_worker.js')))();   // 작업자 파일은 자기 범위에서(엔진 흉내와 이름 겹침 피함)
const send=m=>self.onmessage({data:m});

function run(sec){const loop=ticks.find(t=>t.ms===50),st=ticks.find(t=>t.ms===1000);for(let i=0;i<sec*20;i++){now+=50;loop.fn();if(i%20===19)st.fn();}}
const last=id=>[...sent].reverse().find(m=>m.id===id&&m.status)?.status;
// 사용: jsc tools/v223-share.js -- <명수> <초> [씨앗] [off]   (off = 옛 '화면 밖' 규칙)
const N=+(globalThis.arguments?.[0]||3),SEC=+(globalThis.arguments?.[1]||300);
const task={land:'basin',route:'sweep',homeRed:5,aim:'xp'},cls=['knight','wizard','crossbow','knight','wizard','crossbow'];
send({type:'init',id:'a1',blob:null,cls:cls[0],gender:'male',look:{},task,guild:null,party:[],rack:[],grantXp:0,scripts:[],base:''});
for(let i=2;i<=N;i++) send({type:'join',id:'a'+i,blob:null,cls:cls[i-1],gender:'male',look:{},task,guild:null,party:[],grantXp:0});
const t0=Date.now();run(SEC);
const ks=[];for(let i=1;i<=N;i++)ks.push(last('a'+i).kills);
const avg=ks.reduce((a,b)=>a+b,0)/N;
print('N='+N,'처치',ks.join(','),'평균',avg.toFixed(0),'최저',Math.min(...ks),'계산',((Date.now()-t0)/1000).toFixed(1)+'초');
