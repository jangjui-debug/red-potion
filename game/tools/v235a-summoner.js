// jsc tools/v235a-summoner.js -- .
// v2.35a~b 소환 법사(백골 군단장) 부활: 생성·장비·두 단추 몸체 · 해골 군단(상한·교체·수혈·공명·완충·죽음) · 저장
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
const T=D.TWO_BUTTON,H=HordeTrial;
// 1 데이터
ok(T.jobs.mage && T.combo.mage?.finishers.length===5 && T.skills.mage?.blue.length===3,'두 단추 키트');
ok(T.create.names.mage==='백골 소환','생성 화면 이름');
ok(KnightGear.oneHand('oathGrimoire') && !KnightGear.oneHand('legionCodex'),'서약의 백골서만 한손');
ok(D.STATS.classes.mage && D.STATS.classes.mage.hp.base>D.STATS.classes.wizard.hp.base,'능력치 판(법사보다 튼튼)');
// 2 시작: 두 단추 몸체 + 장비
let w=enter(2,'mage'),p=w.localActor;
G.activateHordeClass?.(p);
const lv0=p.lv;p.lv=Math.max(p.lv,10);   // v2.43a: 상한 4기는 2구간(Lv10)부터(30부 결정 ②)
ok(p.c===D.MAGE.hero,'두 단추 몸체');
ok(KnightGear.supported(p) && p.gear?.weapon?.kind==='oathGrimoire','시작 무기 서약의 백골서 '+p.gear?.weapon?.kind);
ok(H.boneActor(p),'소환 법사 판정');
// 3 상한·교체
const h=w.fieldHorde;h.bones=[];
for(let i=0;i<6;i++)H.boneSpawn(p,w,'guard',{});
ok(H.bonesOf(h,p).length===4 && H.boneCap(p,w)===4,'혼자 4기 상한 '+H.bonesOf(h,p).length);
const weak=H.bonesOf(h,p)[1];weak.hp=1.5;
H.boneSpawn(p,w,'archer',{});
ok(!h.bones.includes(weak) && H.bonesOf(h,p).some(b=>b.kind==='archer'),'가장 다친 해골을 교체');
// 4 물약 수혈·피격 공명
for(const b of H.bonesOf(h,p))b.hp=b.maxhp*.3;
H.boneDrink(p,w);
ok(H.bonesOf(h,p).every(b=>Math.abs(b.hp/b.maxhp-.65)<.01) && p.boneDrinkUntil>w.t,'물약 → 해골 35% 회복 + 강화');
H.boneHurt(p,w);
ok(p.boneHurtUntil>w.t && H.bonesOf(h,p).every(b=>b.nextBoost),'맞으면 해골 공명');
// 5 4+1 완충 + 거신병
h.bones=[];
H.boneSkill(p,w,h,T.combo.mage.finishers[4],false,{damage:()=>1},null);
const mine=H.bonesOf(h,p);
ok(mine.length===4 && mine.filter(b=>b.kind==='giant').length===1,'무덤 군단 강림: 상한까지 + 거신병 1 '+mine.map(b=>b.kind));
// 6 무기: 군단 묘비록 +1기
p.gear.weapon.kind='legionCodex';
ok(H.boneCap(p,w)===5,'군단 묘비록 상한 5');
ok(D.MAGE.summon?.partyCap===3 || DATA.MAGE.partyCap===3 || /partyCap:3/.test(readFile(root+'/js/data.js')),'파티 상한 3(v2.35c)');
p.gear.weapon.kind='oathGrimoire';
p.lv=lv0;   // 싸움 검사는 원래 레벨(몹 세기가 레벨을 따른다)
// 7 실제로 싸운다: 30초 돌려 해골 피해가 들어가고 죽은 해골은 사라진다
h.bones=[];for(let i=0;i<3;i++)H.boneSpawn(p,w,'mix',{});
const foe=w.monsters.find(m=>!m.dead && m.packId!=null);
if(foe){p.x=foe.x-2;p.y=foe.y;for(const b of h.bones){b.x=foe.x-1;b.y=foe.y;}}
const hp0=w.monsters.filter(m=>!m.dead).reduce((a,m)=>a+m.hp,0);
for(let i=0;i<300;i++)G.update(.1);
const hp1=w.monsters.filter(m=>!m.dead).reduce((a,m)=>a+m.hp,0);
ok(!foe || hp1<hp0,'해골이 싸움 '+Math.round(hp0)+'→'+Math.round(hp1));
ok(h.bones.every(b=>b.hp>1 && !(b.restUntil>w.t)),'쓰러진 해골은 남지 않음');
// 8 저장·불러오기
G.saveGame();G.loadGame();
ok(G.S.world.localActor.c===D.MAGE.hero,'불러와도 두 단추 소환 법사');
// 9 길드 본부·색
const hq=readFile(root+'/js/guild_hq.js'),game=readFile(root+'/js/game.js');
ok(/CLASSES = \[[^\]]*'mage'[^\]]*\]/.test(hq),'본부 모집에 소환 법사');   // v2.45a 행상이 뒤에 붙어도 소환 법사가 있으면 된다
ok(/strokeStyle='#73edce'/.test(game.slice(game.indexOf('function drawBone'),game.indexOf('function drawBone')+900)),'해골 아군 고리는 청록');
const fx=JSON.stringify([T.skills.mage,T.combo.mage]);
ok(!/red_|blood|fire|ember/.test(fx),'빨강 계열 효과 없음');
print('v235a-summoner 통과 · 단언 '+n+'개');
