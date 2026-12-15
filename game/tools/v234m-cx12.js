// jsc tools/v234m-cx12.js -- .
// v2.34m 코덱스(v2.34i~k) 수정: 함락 뒤 2파 취소 · 구멍 판독 편성표 · 죽은 깃발병 · 북/정찰 알림 저장 · 쇠뇌 고지 사거리
const root=arguments[0] || '.';
const rawRead=readFile;
globalThis.readFile=path=>{
  if(!path.endsWith('/js/game.js'))return rawRead(path);
  return rawRead(path).replace('  window.GAME = {','  window.Q={deployInvasion,planInvasion,fallSanctum,rangedTaken,boltTarget,fieldRecord,frontRules};\n  window.GAME = {');
};
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
let w=enter(2),p=w.localActor;
const camp=side=>w.fieldHorde.camps.filter(c=>c.side===side).sort((a,b)=>b.pop-a.pop)[0];
function invade(side,count,rng){
  for(const s of [...w.sieges])G.endSiege?.('clear',s);
  const c=camp(side);w.rng=()=>rng;
  Q.planInvasion(w,c,'overflow',count,0);c.queuedInvasion.at=w.t;
  Q.deployInvasion(w,c,null);
  return w.sieges.find(s=>s.side===side);
}
// 1 내성 함락 → 보류한 2파 취소, 이후 deployInvasion도 안 함
let sg=invade('east',72,0);
ok(sg.invasion.remaining===40,'2파 보류 40');
sg.mons[0].outerIntruder=true;
Q.fallSanctum(w,{x:0,y:0});
ok(sg.sanctumFallen && sg.invasion.remaining===0 && sg.invasion.wave2.cancelled,'함락 → 2파 취소');
const before=sg.mons.length;
Q.deployInvasion(w,w.strongholds[sg.invasion.source],sg);
ok(sg.mons.length===before,'함락 전선엔 추가 투입 없음');
w.lastStand=null;
// 2 구멍 판독: 서 24기(★1 = 충차1·깃발1) → 땅굴 경고 없음
const gr=G.gapRead('west','orc',24,w);
const cell=G.mixCell('west',24);
ok(!cell.specials.sapper && !/땅굴/.test(gr?.text || ''),'서 ★1 땅굴 경고 없음 '+(gr&&gr.text));
// 3 죽은 깃발병은 감쇄를 안 준다(같은 틱 캐시)
sg=invade('west',48,.99);
const bans=sg.mons.filter(m=>m.special==='banner'),ban=bans[0],foot=sg.mons.find(m=>!m.special);
for(const b of bans.slice(1)){b.x=ban.x+40;b.y=ban.y+40;}   // 다른 깃발병은 멀리
foot.x=ban.x+.5;foot.y=ban.y;
const alive=Q.rangedTaken(foot,'tower');
ban.dead=true;
const after=Q.rangedTaken(foot,'tower');
ok(alive<1 && after===1,'깃발병 사망 즉시 감쇄 해제 '+alive+' → '+after);
// 4 북/정찰 알림 기록 저장
const c=camp('north');c.drumSaid=1;c.scoutSaid=2;
const rec=Q.fieldRecord(w,w.fieldHorde);
const row=rec.holds.find(h=>h.id===c.id);
ok(row.drumSaid===1 && row.scoutSaid===2,'거점 저장에 알림 기록');
// 5 쇠뇌 표적이 넘겨받은 사거리를 쓴다
const R=D.DEFENSE.ballista.range,slot={x:foot.x+R+1,y:foot.y};
for(const m of sg.mons)if(m!==foot)m.dead=true;
foot.elite=true;
ok(!Q.boltTarget(sg.mons,slot,0) && Q.boltTarget(sg.mons,slot,0,R+1.5)===foot,'쇠뇌 고지 사거리 반영');
print('v234m-cx12 통과 · 단언 '+n+'개');
