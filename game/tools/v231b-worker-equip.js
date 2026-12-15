// v2.31b D5b 작업자 안 장비 바꾸기: game/에서 jsc tools/v231b-worker-equip.js -- .  상태에 장비 · equip 메시지(주인·손님) · better면 약한 건 건너뜀 · 사냥 계속
const root='.';load('./tools/headless-engine.js');
function check(ok,msg){if(!ok)throw Error(msg);}
localStorage.removeItem ||= function(k){this.data.delete(k);};
const sent=[];let ticks=[],now=0;
globalThis.self=globalThis;globalThis.postMessage=m=>sent.push(m);globalThis.importScripts=()=>{};globalThis.close=()=>{};
globalThis.setInterval=(fn,ms)=>{ticks.push({fn,ms});return ticks.length;};globalThis.clearInterval=id=>{if(ticks[id-1])ticks[id-1].fn=()=>{};};
globalThis.performance={now:()=>now};localStorage.data.clear();
(new Function(readFile('./js/sim_worker.js')))();
const send=m=>self.onmessage({data:m});
function run(sec){const loop=ticks.find(t=>t.ms===50),st=ticks.find(t=>t.ms===1000);for(let i=0;i<sec*20;i++){now+=50;loop.fn();if(i%20===19)st.fn();}}
const task={land:'basin',route:'sweep',homeRed:5,aim:'xp'};
send({type:'init',id:'a1',blob:null,cls:'knight',gender:'male',look:{},task,guild:null,party:[],rack:[],grantXp:0,scripts:[],base:''});
send({type:'join',id:'a2',blob:null,cls:'wizard',gender:'male',look:{},task,guild:null,party:[],grantXp:0});
run(20);
const st=id=>[...sent].reverse().find(m=>m.id===id&&m.status)?.status;
check(st('a1').gear?.weapon && st('a2').gear?.weapon,'상태에 장비');
const it=KnightGear.generate({id:'x',cls:'wizard',gearSerial:1},{rng:()=>.5},'radiant','stormWand',4,false);
send({type:'equip',id:'a2',reqId:'eq1',better:true,ops:[{uid:7,item:it}]});
const r=sent.find(m=>m.type==='equipped');
check(r && r.applied[0]===7 && r.returned.length===1 && r.gear.weapon.grade==='radiant' && r.blob && JSON.parse(r.blob).gear.weapon.grade==='radiant','손님 장착 '+JSON.stringify(r&&{a:r.applied,s:r.skipped}));
send({type:'equip',id:'a2',reqId:'eq2',better:true,ops:[{uid:8,item:KnightGear.generate({id:'x',cls:'wizard',gearSerial:2},{rng:()=>.5},'rough','stormWand',1,false)}]});
const r2=sent.filter(m=>m.type==='equipped')[1];check(r2.skipped[0]===8 && !r2.blob,'약한 건 건너뜀');
const sw=KnightGear.generate({id:'x',cls:'knight',gearSerial:3},{rng:()=>.5},'radiant','sword',4,false);
send({type:'equip',id:'a1',reqId:'eq3',better:false,ops:[{uid:9,item:sw}]});
const r3=sent.filter(m=>m.type==='equipped')[2];check(r3.applied[0]===9 && JSON.parse(r3.blob).gear.weapon.tier===4,'주인 장착');
run(20);check(st('a1').gear.weapon.tier===4 && st('a2').gear.weapon.tier===4,'사냥 계속 · 장비 유지');
print('작업자 장착 통과');
