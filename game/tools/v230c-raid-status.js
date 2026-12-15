// v2.30c D4c 작업자 레이드 상태: game/에서 jsc tools/v230c-raid-status.js -- .
//   sim_worker가 레이드 대장 상태에 층·보스%·생존/인원을 싣는지(던전 안), 밖이면 inside:false인지.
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
check(last('a1')&&!last('a1').err,'시작');
run(1);const p=GAME.S.world.localActor;p.autoHunt.raid={id:'rX',size:10,lead:null,hq:null};
run(2);let r=last('a1').raid;
check(r && r.id==='rX' && r.lead===true && r.inside===false && r.floor===undefined,'밖 '+JSON.stringify(r));
const ok=GAME.dispatch({type:'caveEnter',dungeon:'cave',actorId:p.id});
run(2);r=last('a1').raid;print('ok',JSON.stringify(ok),JSON.stringify(r),p.caveId);
check(r.inside===true && r.floor===1 && r.members===1 && r.alive===1 && r.boss===null,'안 '+JSON.stringify(r));
check(!last('a1').err,'오류 없음 '+last('a1').err);
print('v230c-raid-status 통과');
