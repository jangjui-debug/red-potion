// v1.16 단일 평타와 범위 상한을 적용한 검사.
// game/에서 jsc tools/v076-guild.js -- .
const root=arguments[0]||'.';
load(root+'/tools/headless-engine.js');
const G=GAME, D=DATA, engineUI=UI, node=id=>document.getElementById(id);
const check=(value,label)=>{ if (!value) throw Error(label); };
document.querySelectorAll=()=>[];
const uiSource=readFile(root+'/js/ui.js');
(0,eval)(uiSource.replace('  return ui;', '  ui.testGuildClick=guildClick; return ui;'));
const ui=UI;
const shop=node('shop'), classes=new Set(['hidden']);
shop.classList={
  contains:key=>classes.has(key), add:key=>classes.add(key), remove:key=>classes.delete(key),
  toggle:(key,on)=>{ if (on??!classes.has(key)) classes.add(key); else classes.delete(key); }
};
const list=()=>node('guild-list').innerHTML, info=()=>node('guild-info').innerHTML, wide=()=>node('guild-wide').innerHTML;
function visible() {
  return node('guild-nav').innerHTML+(node('guild-wide').hidden?list()+info():wide());
}
function click(op) {
  const button=Array.from(visible().matchAll(/<button\b[^>]*>/g),m=>m[0]).find(b=>b.includes('data-guild="'+op+'"'));
  check(button && !button.includes('disabled'),'보이는 활성 버튼 '+op);
  ui.testGuildClick({target:{closest:()=>({dataset:{guild:op}})}});
}
function fresh(level=1) {
  globalThis.UI=engineUI; Math.random=rng(76);
  G.newGame('knight'); G.unlockStage(2,true);
  Object.assign(G.S.p,{lv:10,gold:5000});
  const g=G.guildOf(); while (g.level<level) G.guildUpgrade();
  G.S.mons.length=0;
  for (const k in D.NESTS) G.nestSt(k).peace=3600;
  Object.assign(G.depotOf(),{red:150,orange:20});
  globalThis.UI=ui;
  return g;
}
function add(g,cls,grade='normal',lv=5) {
  const id=g.nextId++;
  const a={id,cls,grade,lv,name:'대원'+id,traits:grade==='normal'?['careful']:['bold','greedy'],wait:600};
  g.recruits.push(a); return a;
}
function member(g,cls,grade,lv) {
  const a=add(g,cls,grade,lv); check(G.guildHire(a.id),'준비 고용'); return a;
}
function open() { classes.add('hidden'); ui.openShop('guild'); }
function refresh() { ui.setShopTab('guild'); }
function detailIs(a) { return info().includes('<strong>'+a.name+'</strong>'); }
function ledger(g) {
  return JSON.stringify([G.S.p.gold,G.depotOf(),g.roster,g.recruits,g.posts,g.parties,g.loot]);
}

for (const size of [0,4,6,8]) {
  const g=fresh(size===8?3:size===6?2:1);
  const team=Object.keys(G.guildClasses).slice(0,size).map((cls,i)=>member(g,cls,i===0?'hero':'normal',i+2));
  const visitor=add(g,'archer','elite',2), before=ledger(g);
  open();
  check((list().match(/class="member-card /g)||[]).length===8,'명단 여덟 칸 '+size);
  check((list().match(/\+ 빈자리/g)||[]).length===8-size,'빈자리 '+size);
  if (size) {
    check(detailIs(team[0]),'첫 대원 자동 선택');
    click('pick:'+team[1].id); check(detailIs(team[1]),'단일 탭 상세 변경');
    click('page:skills'); click('page:stats');
    click('view:table');
    check((wide().match(/<tr data-guild="row:/g)||[]).length===size,'비교 행 수');
    for (const k of ['name','race','cls','grade','lv','hp','hit','every','range','traits','skill','duty']) click('sort:'+k);
    click('sort:lv'); check(wide().indexOf('<tr data-guild="row:'+team[0].id+'"')<wide().indexOf('<tr data-guild="row:'+team[1].id+'"'),'레벨 오름차순');
    click('sort:lv'); check(wide().indexOf('<tr data-guild="row:'+team[0].id+'"')>wide().indexOf('<tr data-guild="row:'+team[1].id+'"'),'레벨 내림차순');
    click('row:'+team[0].id); check(wide().includes('row:'+team[0].id+'" class="selected"'),'표에서 선택');
    click('row:'+team[0].id); check(node('guild-wide').hidden && detailIs(team[0]),'같은 행 재선택');
  } else check(info().includes('첫 대원 모집'),'빈 명단 모집 안내');
  click('tab:hire'); click('pick:'+visitor.id); check(detailIs(visitor),'후보 읽기');
  click('view:supplies'); click('tab:members'); click('view:dispatch'); click('depth:boss'); click('party:1');
  click('tab:members'); check(ledger(g)===before,'읽는 동안 편성·금화·병·임무 그대로');
}

for (const level of [1,2,3]) {
  const g=fresh(level), team=Array.from({length:4},()=>member(g,'knight'));
  open(); click('view:team');
  for (let i=0;i<4;i++) {
    click('pick:'+team[i].id); click('slot:'+i); click('assign:'+team[i].id);
  }
  check(g.parties[0].ids.join()===team.map(a=>a.id).join(),'네 자리 편성');
  for (let i=3;i>=level;i--) { click('pick:'+team[i].id); click('assign:'+team[i].id); }
  const bottles=G.depotOf().red, gold=G.S.p.gold;
  const cargo=Math.min([60,90,120][level-1], bottles-level*18);
  click('order:escort');
  check(g.parties[0].mission.type==='escort' && G.depotOf().red===bottles-level*18-cargo &&
    g.parties[0].mission.cart.red===cargo &&
    G.S.p.gold===gold-G.guildPay(team.slice(0,level)),level+'명 출발 비용·보급');
  for (let i=0;i<level;i++) check(list().includes('<em>동행'+(i+1)+'</em>'),'동행 순번');
  click('recall'); check(!g.parties[0].mission && G.depotOf().red===bottles,'복귀·병 반납');
}

{
  const g=fresh(3), bow=member(g,'archer','hero'), mage=member(g,'mage','elite'), hurt=member(g,'knight');
  Object.assign(hurt,{hp:0,respawn:25});
  open(); click('pick:'+hurt.id); check(detailIs(hurt)&&info().includes('부상 25초'),'부상 상세');
  click('pick:'+bow.id); click('view:team'); click('view:wall');
  click('wall:0:'+bow.id); check(g.posts[0]===bow.id,'사수 배치');
  click('pick:'+mage.id); click('wall:0:'+mage.id); check(g.posts[0]===mage.id,'사수 교체');
  click('view:detail'); click('pick:'+mage.id); check(detailIs(mage)&&list().includes('<em>성벽</em>'),'근무 중 상세');
  ui.inspectPost(mage.id);
  check(node('post-profile-info').innerHTML.includes('지상 기준')&&node('post-profile-info').innerHTML.includes('6초마다 8 회복'),'현장 같은 상세');
  mage.hp=8; refresh(); check(detailIs(mage)&&list().includes('체력 8/'+mage.max),'체력 갱신·선택 유지');
  click('view:team'); click('view:wall'); click('unwall:'+mage.id); check(g.posts[0]==null,'사수 내리기');
  click('view:team'); click('assign:'+mage.id); click('view:gate'); click('order:gate:east');
  check(g.parties[0].mission.target==='east'&&list().includes('<em>문 앞</em>'),'성문 출발');
  const gold=G.S.p.gold;
  click('stance:yard'); click('order:gate:west');
  check(g.parties[0].mission.stance==='yard'&&g.parties[0].mission.target==='west'&&G.S.p.gold===gold,'성문 태세·이동');
  click('recall'); click('view:dispatch'); click('depth:boss'); click('order:nest:cave');
  check(g.parties[0].mission.depth==='boss'&&g.parties[0].mission.target==='cave','깊이·목적지');
  click('recall'); check(g.parties[0].receipt,'파견 영수증 생성');
  click('view:supplies'); check(wide().includes(mage.name)&&wide().includes('복귀 완료'),'영수증 내용');
  click('receipt:'+g.parties[0].receipt.seq); check(!g.parties[0].receipt,'영수증 닫기');
  g.loot.gold=35; refresh(); const wallet=G.S.p.gold;
  click('claim'); check(!g.loot.gold&&G.S.p.gold===wallet+35,'상자 수령');
}

{
  const g=fresh(), own=member(g,'archer','normal',6);
  const same=add(g,'archer','hero',3), line=add(g,'thrower','elite',7), solo=add(g,'knight');
  open(); click('tab:hire');
  click('pick:'+same.id);
  check(info().includes('후보와 내 대원</b> · '+own.name),'같은 직업 우선');
  const s=G.guildClasses.archer, ref={...same,grade:'normal'};
  check(info().includes(G.guildMaxHp(same)+'<i class="higher">▲')&&info().includes(G.guildDamage(same)+'<i class="higher">▲')&&
    info().includes(s.every+'초</b>')&&info().includes(s.range+'칸</b>')&&info().includes(s.block+'명</b>'),'지상 수치·일반 대비 방향');
  check(info().includes('▼'+(G.guildMaxHp(own)-G.guildMaxHp(same)))&&G.guildMaxHp(same)>G.guildMaxHp(ref),'보유 대원보다 낮은 체력');
  const maxHp=G.guildMaxHp, hit=G.guildDamage;
  try {
    G.guildMaxHp=a=>maxHp(a)+(a.id===same.id&&a.grade==='hero'?1000:0);
    G.guildDamage=a=>hit(a)+(a.id===same.id&&a.grade==='hero'?500:0);
    refresh(); check(info().includes((maxHp(same)+1000)+'<i')&&info().includes((hit(same)+500)+'<i'),'전투 함수 직접 사용');
  } finally { G.guildMaxHp=maxHp; G.guildDamage=hit; }
  click('pick:'+line.id); check(info().includes('후보와 내 대원</b> · '+own.name),'같은 줄 대체');
  click('pick:'+solo.id); check(info().includes('비교할 앞줄 대원이 없습니다'),'비교 상대 없음');
  const cost=G.guildHireCost(same), gold=G.S.p.gold;
  click('pick:'+same.id); click('hire:'+same.id); check(g.roster.includes(same)&&G.S.p.gold===gold-cost,'상세 고용');
  for (const a of [line,solo]) { click('pick:'+a.id); click('hire:'+a.id); }
  const next=add(g,'mage'); refresh(); click('release'); click('pick:'+own.id); click('dismiss:'+own.id);
  check(g.roster.includes(own)&&info().includes('종료 확정'),'종료 재확인');
  click('pick:'+same.id); click('pick:'+own.id); click('dismiss:'+own.id);
  check(g.roster.includes(own),'대원 변경 시 확인 해제');
  click('dismiss:'+own.id); check(!g.roster.includes(own)&&detailIs(next),'빈자리와 후보 복귀');
  click('hire:'+next.id); click('view:supplies'); click('upgrade'); check(g.level===2,'길드 확장');
}
const index=readFile(root+'/index.html'), oldName='요정'+' 궁수';
check(index.includes('<title>붉은 물약 v2.16</title>')&&index.includes('<h1>붉은 물약 v2.16</h1>'),'버전');
check(D.CLASSES.archer.name==='장궁수'&&D.GUILD.classes.archer.name==='장궁수','주인공·길드 공통 이름');
check(!index.includes(oldName),'HTML 표시 이름');
for (const script of index.matchAll(/<script src="([^"]+)"/g)) {
  for (const line of readFile(root+'/'+script[1]).split('\n')) {
    if (line.includes(oldName)) check(line.trimStart().startsWith('//'),'표시 이름 '+script[1]);
  }
}
print('v0.76 길드 · 읽기·정렬·현장 상세·편성·임무·보급·모집·계약·이름 통과');
