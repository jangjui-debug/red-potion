// v2.22l~r 채널(한 작업자에 여러 모험가) 자동 검사: sim_worker.js를 jsc에서 그대로 돌린다(작업자 흉내).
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
send({type:'init',id:'a1',blob:null,cls:'knight',gender:'male',look:{},task,guild:null,party:[],rack:[],grantXp:0,scripts:[],base:''});
check(last('a1')&&!last('a1').err,'주인 시작 '+JSON.stringify(last('a1')?.err));
send({type:'join',id:'a2',blob:null,cls:'wizard',gender:'female',look:{},task,guild:null,party:[],grantXp:0});
send({type:'join',id:'a3',blob:null,cls:'crossbow',gender:'male',look:{},task:{...task,follow:'a1'},guild:null,party:[],grantXp:0});
check(!sent.some(m=>m.type==='joinFail'),'손님 넣기 실패 없음');
run(120);
const s1=last('a1'),s2=last('a2'),s3=last('a3');
print('2분 처치',s1.kills,s2.kills,s3.kills,'채널',s1.channel);
check(s1.channel===3,'한 채널 3명');
check(s1.kills>10&&s2.kills>10&&s3.kills>5,'셋 다 사냥 '+[s1.kills,s2.kills,s3.kills]);
check(sent.some(m=>m.mask&&m.mask.bits.length===48*48),'채널 지도 모양을 보냄');
check(s1.live&&s1.live.x!=null,'지도 점 위치');
const P=GAME.S.players,g3=P.get('a3'),host=GAME.S.world.localActor;
const d=Math.hypot(g3.x-host.x,g3.y-host.y);print('파티원 거리',d.toFixed(1));check(d<15,'파티원이 파티장 곁 '+d.toFixed(1));
send({type:'save',id:'a2'});const sv=sent.at(-1);check(sv.type==='saved'&&sv.blob&&JSON.parse(sv.blob).cls==='wizard','손님 저장본');
send({type:'stop',id:'a1'});const fin=sent.at(-1);check(fin.final&&fin.blob&&JSON.parse(fin.blob).cls==='knight'&&!fin.empty,'주인 빠짐 저장본');
check(GAME.S.world.localActor&&GAME.S.players.size===2,'다른 모험가가 주인 넘겨받음 '+GAME.S.players.size);
const k2=last('a2').kills;run(40);check(last('a2').kills>k2,'넘겨받은 뒤에도 사냥 '+k2+'→'+last('a2').kills);
send({type:'devCrash'});run(2);check(last('a2').halted===true,'멈추면 halted 알림');
print('v2.22 채널 검사 통과');
