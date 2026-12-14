// v2.22u 채널 경험치 검사: 같은 채널 주인이 남이 잡은 몹(침공대·작은 슬라임) 경험치를 가져가지 않는지(안티 설계_채널균형 0단계): sim_worker.js를 jsc에서 그대로 돌린다(작업자 흉내).
//   주인+손님 둘(저장본 없는 새 모험가) 같이 사냥 → 손님 저장 → 주인 빠짐(주인 넘겨받기) → 파티원 따라가기 → 일부러 멈춤(halted)
const root='.';load('./tools/headless-engine.js');
function check(ok,msg){if(!ok)throw Error(msg);}
localStorage.removeItem ||= function(k){this.data.delete(k);};
const sent=[];let ticks=[],now=0;
globalThis.self=globalThis;globalThis.postMessage=m=>sent.push(m);globalThis.importScripts=()=>{};globalThis.close=()=>{};
globalThis.setInterval=(fn,ms)=>{ticks.push({fn,ms});return ticks.length;};globalThis.clearInterval=id=>{if(ticks[id-1])ticks[id-1].fn=()=>{};};
globalThis.performance={now:()=>now};
Math.random=rng(7);localStorage.data.clear();
(new Function(readFile('./js/sim_worker.js')))();   // 작업자 파일은 자기 범위에서(엔진 흉내와 이름 겹침 피함)
const send=m=>self.onmessage({data:m});
const task={land:'basin',route:'sweep',homeRed:5,aim:'xp'};
function run(sec){const loop=ticks.find(t=>t.ms===50),st=ticks.find(t=>t.ms===1000);for(let i=0;i<sec*20;i++){now+=50;loop.fn();if(i%20===19)st.fn();}}
const last=id=>[...sent].reverse().find(m=>m.id===id&&m.status)?.status;

//{land:'basin',route:'sweep',homeRed:5,aim:'xp'};
const ids=['a1','a2','a3'];
send({type:'init',id:'a1',blob:null,cls:'knight',gender:'male',look:{},task,guild:null,party:[],rack:[],grantXp:0,scripts:[],base:''});
send({type:'join',id:'a2',blob:null,cls:'knight',gender:'female',look:{},task,guild:null,party:[],grantXp:0});
send({type:'join',id:'a3',blob:null,cls:'knight',gender:'male',look:{},task,guild:null,party:[],grantXp:0});
check(!sent.some(m=>m.type==='joinFail'),'손님 넣기 실패 없음');
const need=GAME.D?GAME.D.XP_NEXT:DATA.XP_NEXT;
const tot=s=>{let t=s.xp||0;for(let i=0;i<(s.lv||1)-1;i++)t+=need[i]||0;return t;};
const prev={},leak={a1:0,a2:0,a3:0},xpSum={a1:0,a2:0,a3:0};
for(let sec=0;sec<240;sec++){
  run(1);
  for(const id of ids){const s=last(id);if(!s)continue;const x=tot(s),k=s.kills;const p=prev[id];
    if(p){const dx=x-p.x,dk=k-p.k;if(dx>0){xpSum[id]+=dx;if(dk<=0)leak[id]+=dx;}}
    prev[id]={x,k};}
}
const kills=ids.map(id=>last(id).kills),per=ids.map((id,i)=>xpSum[id]/Math.max(1,kills[i]));
print('4분 처치',kills,'경험치',ids.map(i=>xpSum[i]),'처치당',per.map(v=>v.toFixed(2)),'처치 없이 받은 경험치',ids.map(i=>leak[i]));
check(kills.every(k=>k>10),'셋 다 사냥');
check(leak.a1<=Math.max(30,xpSum.a1*.05),'주인이 남의 처치 경험치를 안 가져감 '+leak.a1);
const mx=Math.max(...per),mn=Math.min(...per);check(mx<=mn*1.3+0.5,'같은 직업 처치당 경험치 차이 30% 이내 '+per.map(v=>v.toFixed(2)));
// 대초원 보스전은 연 사람(a2)만 보스전 중: 다른 모험가(a3)는 자동 사냥이 멈추지 않는다
const P=GAME.S.players,keep=GAME.S.steppeFight;GAME.S.steppeFight={owner:'a2',m:{x:-999,y:-999}};
const busy='지금은 자동 사냥을 켤 수 없다';
check(GAME.autoHuntWhy(P.get('a2'))===busy,'보스전 연 사람은 보스전 중');
check(GAME.autoHuntWhy(P.get('a3'))!==busy,'다른 사람은 보스전 중 아님 '+GAME.autoHuntWhy(P.get('a3')));
GAME.S.steppeFight=keep;
print('v2.23 채널 경험치·보스전 주인 검사 통과');
