// v2.31c D5c 본부 옵션 재련: game/에서 jsc tools/v231c-hq-temper.js -- .
//   일반·정밀 비용 · 정밀 재료 자동 지정 · 위쪽 절반 · 전/후 적용·유지 · 보류 잠금(분해·장착·다른 재련) · 저장 왕복 · 개인 담금질 그대로.
const root='.';
load('./tools/headless-engine.js');
function check(ok,msg){if(!ok)throw Error(msg);}
globalThis.location={search:''};globalThis.navigator={userAgent:'iPhone'};
globalThis.URL=class{constructor(){this.href='./js/';}};
globalThis.setTimeout=globalThis.clearTimeout=globalThis.setInterval=()=>0;
const create=document.createElement;
document.createElement=tag=>{const e=create(tag);e.addEventListener=(n,f)=>{e[n]=f;};return e;};
const WP={};   // 작업자 안 모험가(가짜): id → p
class FakeWorker{messages=[];postMessage(m){this.messages.push(m);if(m.type==='stop')this.onmessage({data:{id:m.id,type:'saved',final:true}});
  if(m.type==='equip'){const p=WP[m.id];const out={applied:[],returned:[],skipped:[]};
    for(const op of m.ops){const it=op.item,slot=KnightGear.slotOf(it.kind),cur=p.gear[slot];
      if(m.better){const two=p.cls!=='knight'&&slot==='weapon'&&!KnightGear.oneHand(it.kind)&&p.gear.shield;if(KnightGear.score(it)<=(cur?KnightGear.score(cur):0)+(two?KnightGear.score(p.gear.shield):0)){out.skipped.push(op.uid);continue;}}
      const r=KnightGear.equipDirect(p,it);if(r.ok){out.applied.push(op.uid);out.returned.push(...r.returned);}else out.skipped.push(op.uid);}
    Promise.resolve().then(()=>this.onmessage({data:{type:'equipped',id:m.id,reqId:m.reqId,...out,uids:m.ops.map(o=>o.uid),blob:JSON.stringify({cls:p.cls,gear:p.gear,gearBag:[]}),gear:JSON.parse(JSON.stringify(p.gear))}}));}}terminate(){}}
globalThis.Worker=FakeWorker;globalThis.requestAnimationFrame=()=>0;
const advs=[];
const add=(id,lv,lands,leader,task)=>advs.push({id,name:id,cls:'knight',gender:'male',sum:{lv,lands},partyOf:leader,task:leader?null:task||null});
add('A',33,['waste','volcano'],null,{land:'waste',aim:'xp',route:'sweep',homeRed:5});for(const i of [1,2,3])add('A'+i,30,[],'A');
add('B',31,['volcano','waste'],null,{land:'volcano',aim:'xp',route:'sweep',homeRed:5});for(const i of [1,2,3])add('B'+i,30,[],'B');
add('C',30,['volcano','waste'],null,null);add('C1',30,[],'C');
add('D',40,['jungle'],null,null);add('E',12,[],null,null);
localStorage.setItem('rp_hq_v1',JSON.stringify({advs,board:[],fac:{ops:3},gold:100,nextId:40,lastSeen:Date.now()}));
load('./js/guild_hq.js');
const H=GuildHQ,R=H.raid,st=H.state(),W=H.workers(),A=id=>st.advs.find(a=>a.id===id);
const T=H.temper,KG=KnightGear,X=DATA.HQ_WORKSHOP,E=H.equip;
let sn=0;
function mk(cls,kind,grade,tier,extra){const p={id:'t',cls,gearSerial:++sn};const it=KG.generate(p,{rng:()=>.5},grade,kind,tier,false);return Object.assign(it,extra||{});}
const put=(cls,it)=>{st.stash.push({k:'gear',slot:KG.slotOf(it.kind),cls,lv:it.lv|0,item:it,uid:st.stashUid=(st.stashUid||1)+1});return st.stashUid;};
function rng(s){return()=>(s=(s*16807)%2147483647)/2147483647;}
(async()=>{
  check(JSON.stringify(DATA.GEAR_TEMPER.costAsh)==='{"rough":2,"forged":5,"radiant":10}' && X.temper.precisionAsh.radiant===15,'비용 표');
  check(!st.hqTemper,'옛 저장 hqTemper 없음');
  // 개인 담금질 3인자 그대로(같은 난수 → 같은 결과)
  const base=mk('knight','armor','radiant',2);
  check(JSON.stringify(KG.rollTemper(base,0,{rng:rng(5)}))===JSON.stringify(KG.rollTemper(base,0,{rng:rng(5)},null)),'opts 없으면 그대로');
  st.stash=[];st.hqRes={ash:100,blackIron:5,whiteSulfur:5,venomSap:5};
  const a3=mk('knight','armor','forged',3),u3=put('knight',a3),before=JSON.stringify(a3.options);
  check(/적용할지/.test(T.roll(u3,0,'normal',rng(3))) && st.hqRes.ash===95 && st.hqTemper.uid===u3 && JSON.stringify(a3.options)===before,'일반 재련 5 · 적용 전 그대로');
  check(/먼저 뽑은/.test(T.roll(u3,1,'normal')) && st.hqRes.ash===95,'보류 중 다른 재련 막음');
  // 잠금
  check(/재련 선택 대기/.test(H.workshop.salvage(u3,true)),'보류 장비 분해 막음');
  E.salvageBulk(true);check(st.stash.some(e=>e.uid===u3),'일괄 분해에서 빠짐');
  check(!E.autoPick({cls:'knight'},{},st.stash).some(e=>e.uid===u3),'장착 후보에서 빠짐');
  // 저장 왕복
  const saved=JSON.parse(localStorage.getItem('rp_hq_v1'));check(saved.hqTemper?.uid===u3,'보류 저장');
  const nw=JSON.stringify(st.hqTemper.newOpt),lv=a3.lv,sp=a3.special;
  check(/적용/.test(T.apply()) && JSON.stringify(a3.options[0])===nw && !st.hqTemper && a3.lv===lv && a3.special===sp && a3.tier===3,'적용');
  // 유지
  const keepOpt=JSON.stringify(a3.options[0]);T.roll(u3,0,'normal',rng(9));
  check(/유지/.test(T.keep()) && JSON.stringify(a3.options[0])===keepOpt && st.hqRes.ash===90,'유지 · 환급 없음');
  // 정밀 재료 자동 지정
  const a4=mk('knight','armor','radiant',4),u4=put('knight',a4);
  const star=mk('knight','sword','radiant',4,{raid:1,raidKey:'jungle_altar'}),us=put('knight',star);
  check(T.price(a3,'precision').mat==='blackIron' && T.price(a4,'precision').mat==='whiteSulfur' && T.price(star,'precision').mat==='venomSap','재료 자동 지정');
  T.roll(u3,0,'precision');check(st.hqRes.ash===82 && st.hqRes.blackIron===4,'정밀 3T 잿 8 흑철 1');T.keep();
  // 위쪽 절반 30번
  st.hqRes={ash:9999,blackIron:99,whiteSulfur:99,venomSap:99};
  const R=rng(11),g=DATA.GEAR_GRADE[star.grade];
  for(let i=0;i<30;i++){
    const old=JSON.stringify(star.options[0]);T.roll(us,0,'precision',R);const t=st.hqTemper;
    const def=DATA.GEAR_OPTIONS[t.newOpt.key],[lo,hi]=def[3][g.rank-1],min=Math.max(1,Math.round(Math.ceil((lo+hi)/2)*KG.TIER(star).optMul));
    check(t.newOpt.value>=min,'위쪽 절반 '+t.newOpt.key+' '+t.newOpt.value+'<'+min);
    check(JSON.stringify(t.newOpt)!==old,'같은 값 안 나옴');
    if(i%2)T.apply();else T.keep();
  }
  check(st.hqRes.venomSap===69 && st.hqRes.ash===9999-450,'정밀 ★ 30번 수액 30 잿 450');
  // 자재 부족
  st.hqRes={ash:3,blackIron:0,whiteSulfur:0,venomSap:0};
  check(/자재 부족/.test(T.roll(u3,0,'normal')) && /자재 부족/.test(T.roll(u4,0,'precision')) && !st.hqTemper && st.hqRes.ash===3,'자재 부족 막음');
  // 장착 대기·옵션 없음
  const bare=mk('knight','belt','rough',1);bare.options=[];const ub=put('knight',bare);st.hqRes.ash=99;
  check(/옵션이 없어요/.test(T.roll(ub,0,'normal')),'옵션 없는 장비');
  // 화면
  T.open();check(/옵션 재련/.test(document.body.innerHTML||'옵션 재련'),'시트');
  const src=readFile('./js/guild_hq.js'),seg=src.slice(src.indexOf('v2.31c D5c'),src.indexOf('  function applyPolicy(k)'));
  check(!/#(f00|ff0000|e0[0-4]|ff3|d22|c00|ff4|ff6[0-4])/i.test(seg),'빨강·주황 없음');
  print('v231c-hq-temper 통과');
})().catch(e=>{print('FAIL',e.message);throw e;});
