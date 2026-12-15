// v2.31b D5b 본부 장비 배분: game/에서 jsc tools/v231b-hq-equip.js -- .
//   equipDirect 규칙 · 쉬는/일하는(작업자 메시지) 모험가 장착 · 자동 장착(점수·양손) · 길드 배분 물려주기 · 레이드 잠금 · 일괄 분해 보호 · 색 규칙.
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
const E=H.equip,KG=KnightGear,X=DATA.HQ_WORKSHOP;
let sn=0;
function mk(cls,kind,grade,tier,extra){const p={id:'t',cls,gearSerial:++sn};const it=KG.generate(p,{rng:()=>.5},grade,kind,tier,false);return Object.assign(it,extra||{});}
const put=(cls,it)=>{st.stash.push({k:'gear',slot:KG.slotOf(it.kind),cls,lv:it.lv|0,item:it,uid:st.stashUid=(st.stashUid||1)+1});return st.stashUid;};
(async()=>{
  // 1~3 equipDirect 규칙
  const wz={cls:'wizard',gear:{weapon:mk('wizard','stormWand','rough',1),shield:mk('wizard','shield','rough',1),armor:null,belt:null}};
  check(KG.oneHand('stormWand'),'마법봉 한손');
  const two=Object.keys(DATA.WIZARD.weapons).find(k=>!KG.oneHand(k));
  let r=KG.equipDirect(wz,mk('wizard',two,'forged',2));
  check(r.ok && r.returned.length===2 && !wz.gear.shield,'양손 무기면 무기+방패 둘 다 창고로');
  r=KG.equipDirect(wz,mk('wizard','shield','forged',2));
  check(!r.ok && /마법봉 전용/.test(r.reason),'양손 무기엔 방패 못 낌');
  r=KG.equipDirect({cls:'archer',gear:{weapon:null}},mk('knight','sword','rough',1));
  check(!r.ok,'궁수에게 기사 검 막음');
  // 4 쉬는 모험가(저장본)
  st.stash=[];st.hqRes={ash:0};
  const kA=A('E');kA.blob=JSON.stringify({cls:'knight',gear:{weapon:mk('knight','sword','rough',1),shield:null,armor:mk('knight','armor','rough',1),belt:null},gearBag:[]});
  const better=mk('knight','armor','radiant',3),u1=put('knight',better);
  const t1=await E.equipTo('E',[st.stash.find(e=>e.uid===u1)]);
  check(t1.n===1 && JSON.parse(kA.blob).gear.armor.grade==='radiant','쉬는 모험가 저장본에 장착 '+t1.text);
  check(!st.stash.some(e=>e.uid===u1) && st.stash.length===1 && st.stash[0].item.kind==='armor' && st.stash[0].item.grade==='rough','벗은 갑옷은 창고로');
  check(/한 번 보내거나/.test((await E.equipTo('D',[st.stash[0]])).text) || !A('D').blob,'저장본 없는 신입은 막음');
  // 5 일하는 모험가(작업자 메시지)
  check(W.has('A'),'A는 작업자 있음');
  WP.A={cls:'knight',gear:{weapon:mk('knight','sword','rough',1),shield:mk('knight','shield','rough',1),armor:null,belt:null}};
  A('A').sum.gear=JSON.parse(JSON.stringify(WP.A.gear));
  const sw=mk('knight','sword','radiant',4),u2=put('knight',sw),n0=st.stash.length;
  check(E.upCount(A('A'))>=1,'⚔ 장비 ↑ 개수');
  const t2=await E.autoEquip('A');
  check(t2.n>=1 && WP.A.gear.weapon.grade==='radiant' && WP.A.gear.weapon.tier===4,'작업자 안에서 갈아입음 '+t2.text);
  check(!st.stash.some(e=>e.uid===u2) && st.stash.some(e=>e.item?.kind==='sword' && e.item.grade==='rough'),'창고 맞교환');
  check(A('A').sum.gear.weapon.grade==='radiant' && JSON.parse(A('A').blob).gear.weapon.grade==='radiant','본부 요약·저장본 갱신');
  // 6 better: 그사이 더 강한 걸 꼈으면 건너뜀
  const mid=mk('knight','armor','forged',2),u3=put('knight',mid);
  A('A').sum.gear.armor=null;WP.A.gear.armor=mk('knight','armor','radiant',4);
  const t3=await E.autoEquip('A');
  check(t3.n===0 && st.stash.some(e=>e.uid===u3),'작업자 쪽이 더 강하면 건너뛰고 창고 그대로');
  // 7 레이드 잠금
  A('A').task.aim='raid';
  check(/레이드 중/.test((await E.equipTo('A',[st.stash.find(e=>e.uid===u3)])).text),'레이드 중 잠금');
  A('A').task.aim='xp';
  // 8 자동 장착: 방패 낀 한손 → 양손은 무기+방패보다 강할 때만
  st.stash=[];
  const bow={cls:'crossbow'};const twoX=Object.keys(DATA.CROSSBOW.weapons).find(k=>!KG.oneHand(k)),oneX=Object.keys(DATA.CROSSBOW.weapons).find(k=>KG.oneHand(k));
  const g8={weapon:mk('crossbow',oneX,'radiant',2),shield:mk('crossbow','shield','radiant',2),armor:null,belt:null};
  const weak2=mk('crossbow',twoX,'forged',2);
  put('crossbow',weak2);
  const sum=KG.score(g8.weapon)+KG.score(g8.shield);
  const pick=E.autoPick({cls:'crossbow'},g8,st.stash);
  check(KG.score(weak2)>sum ? pick.length===1 : pick.length===0,'양손 전환 조건 '+KG.score(weak2)+' vs '+sum);
  const strong2=mk('crossbow',twoX,'radiant',4,{options:[{key:'atk',value:999}]});put('crossbow',strong2);
  check(E.autoPick({cls:'crossbow'},g8,st.stash).some(e=>e.item===strong2),'아주 강한 양손은 고름');
  // 9 길드 배분 물려주기: 같은 직업 고·저레벨
  st.stash=[];
  A('C').blob=JSON.stringify({cls:'knight',gear:{weapon:mk('knight','sword','rough',1),shield:null,armor:null,belt:null},gearBag:[]});
  A('C1').blob=JSON.stringify({cls:'knight',gear:{weapon:null,shield:null,armor:null,belt:null},gearBag:[]});
  A('C').sum.lv=35;A('C1').sum.lv=20;A('C1').partyOf='C';
  const top=mk('knight','sword','radiant',4);put('knight',top);
  for(const id of ['A','A1','A2','A3','B','B1','B2','B3','D','E'])A(id).blob=null;
  WP.A.gear.weapon=mk('knight','sword','radiant',4,{options:[{key:'atk',value:999}]});A('A').sum.gear=JSON.parse(JSON.stringify(WP.A.gear));
  WP.B={cls:'knight',gear:{weapon:mk('knight','sword','radiant',4,{options:[{key:'atk',value:999}]})}};A('B').sum.gear=JSON.parse(JSON.stringify(WP.B.gear));
  for(const id of ['A1','A2','A3','B1','B2','B3'])if(W.has(id)){WP[id]={cls:'knight',gear:{weapon:mk('knight','sword','radiant',4,{options:[{key:'atk',value:999}]})}};A(id).sum.gear=JSON.parse(JSON.stringify(WP[id].gear));}
  const t9=await E.autoEquipAll();
  const wC=JSON.parse(A('C').blob).gear.weapon,wC1=JSON.parse(A('C1').blob).gear.weapon;
  check(wC.grade==='radiant' && wC1.grade==='rough' && wC1.kind==='sword','고레벨이 최강, 벗은 거친 검은 저레벨에게 '+t9+' '+wC1.grade);
  check(!st.stash.some(e=>e.k==='gear'),'창고 장비 다 나감 '+JSON.stringify(st.stash.map(e=>e.item?.kind+e.item?.grade)));
  // 10 일괄 분해 보호
  st.stash=[];st.hqRes={ash:0};
  put('knight',mk('knight','armor','rough',1));put('knight',mk('knight','belt','forged',2));
  const keepR=put('knight',mk('knight','armor','forged',2,{raid:1}));const keepL=put('knight',mk('knight','armor','forged',2,{lv:5}));const keep3=put('knight',mk('knight','armor','forged',3));
  const s1=E.salvageBulk();
  check(/한 번 더/.test(s1) && st.stash.length===5,'1탭은 미리보기 '+s1);
  const s2=E.salvageBulk();
  check(st.hqRes.ash===2+4 && st.stash.length===3 && [keepR,keepL,keep3].every(u=>st.stash.some(e=>e.uid===u)),'1·2T만 분해, ★·+5·3T 남음 '+s2+' '+st.hqRes.ash);
  // 11 색 규칙
  const src=readFile('./js/guild_hq.js'),seg=src.slice(src.indexOf('v2.31b D5b'),src.indexOf('  function applyPolicy(k)'));
  check(!/#(f00|ff0000|e0[0-4]|ff3|d22|c00|ff4|ff5[0-9a-f]{3}|e6|b3|ff6[0-4])/i.test(seg),'D5b 화면에 빨강·주황 없음');
  print('v231b-hq-equip 통과');
})().catch(e=>{print('FAIL',e.message);throw e;});
