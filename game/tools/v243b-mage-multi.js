// game/에서 jsc tools/v243b-mage-multi.js -- .
// v2.43b 30부 작업 3: 한 채널 두 소환 법사(구간 따로·전장 8기), 퇴장 즉시 소환수 정리, 멀리 떨어지면 주인 곁으로, 본부 현황판 pets, 자동 사냥 3.8칸.
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
const H=HordeTrial;
const w=enter(2,'mage'),p=w.localActor;G.activateHordeClass?.(p);
const h=w.fieldHorde;
const blob=G.addGuestBlob(null,'g-mage',{cls:'mage',gender:'male'});
const guest=G.S.players.get('g-mage');
ok(!!guest,'손님 법사 입장');
guest.lv=55;G.activateHordeClass?.(guest);guest.x=p.x+2;guest.y=p.y;guest.hp=guest.maxhp=Math.max(guest.maxhp||0,500);
p.lv=12;h.bones=[];
for(let i=0;i<6;i++){H.boneSpawn(p,w,'mix',{});H.boneSpawn(guest,w,'mix',{});}
ok(h.bones.length<=8,'한 채널 전장 상한 8 이하 '+h.bones.length);
ok(H.bonesOf(h,p).length>0 && H.bonesOf(h,p).every(b=>b.unit.startsWith('sum_t2_')),'Lv12 법사 = 2구간 '+H.bonesOf(h,p).map(b=>b.unit));
ok(H.bonesOf(h,guest).length>0 && H.bonesOf(h,guest).every(b=>b.unit.startsWith('sum_t6_')),'Lv55 법사 = 6구간 '+H.bonesOf(h,guest).map(b=>b.unit));
const st=G.liveState(p);
ok(st?.pets?.length>0 && st.pets.every(u=>/^sum_t2_/.test(u)),'본부 현황판 pets '+JSON.stringify(st?.pets));
// 멀리 떨어진 소환수는 주인 곁으로
const b0=H.bonesOf(h,p)[0];b0.x=p.x+30;b0.y=p.y;G.update(.05);
ok(Math.hypot(b0.x-p.x,b0.y-p.y)<5,'20칸 넘게 떨어진 소환수 → 주인 곁 '+Math.hypot(b0.x-p.x,b0.y-p.y).toFixed(1));
G.removeGuest('g-mage');
ok(h.bones.every(b=>b.ownerId!=='g-mage'),'퇴장 즉시 손님 소환수 0기');
ok(H.bonesOf(h,p).length>0,'내 소환수는 그대로');
ok(H.dropBones(w,p.id)>0 && !H.bonesOf(h,p).length,'dropBones');
ok(D.AUTO_HUNT?.mageStand===3.8 || /mageStand: 3\.8/.test(readFile(root+'/js/data.js')),'자동 사냥 법사 3.8칸');
ok(/L\?\.pets/.test(readFile(root+'/js/hq_live.js')),'현황판이 pets를 그림');
print('v243b-mage-multi 통과 · 단언 '+n+'개');
