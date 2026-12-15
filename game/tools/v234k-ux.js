// jsc tools/v234k-ux.js -- .
// v2.34k 안티 플레이어 눈 점검 TOP 8: 적 경보 색 · 정찰 줄 길이 · 70% 북 알림 1번 · 기믹 경보 간격 · 기동대 문구 · 0단 판독 · 가마 이름
const root=arguments[0] || '.';
const rawRead=readFile;
globalThis.readFile=path=>{
  if(!path.endsWith('/js/game.js'))return rawRead(path);
  return rawRead(path).replace('  window.GAME = {','  window.Q={tickScout,frontRules,kitSay,invasionDisplay};\n  window.GAME = {');
};
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
const warm=h=>{const v=parseInt(h.slice(1,7),16),r=v>>16,g=(v>>8)&255,b=v&255;return r>200 && g<175 && b<120;};
const src=readFile(root+'/js/game.js');
// 1 적 경보 색: 빨강·진한 주황 없음
ok(!/'#ff9b38',beacon|color='#ff9b38'|fillStyle="#ff9b38"/.test(src),'침공 띠·정산·미니맵 화살표 주황 제거');
ok(!/붕괴 · 마을로 진입한다!`, 'bad'\)|범람!`, 'bad'\)|돌격!`, 'bad'\)/.test(src),'성문 붕괴·범람·대군 돌격은 bad(빨강) 아님');
ok(!warm(D.COMMANDER?.colors?.danger || '#c77dff') && Object.values(D.SIEGE_UNITS.colors).every(c=>!warm(c)),'기동대 위험·공성 기믹 색');
ok(!/위기\(D\$\{/.test(src),'D74 같은 내부 수치 노출 없음');
// 2 정찰 줄 폰 한 줄(망루+수비 2단, 85% 확정에도 40자 이하)
let w=enter(2),p=w.localActor;p.gold=50000;
const camps=side=>w.fieldHorde.camps.filter(c=>c.side===side);
const capOf=c=>Q.frontRules.tiers[c.tier].cap;
const setRatio=(side,r)=>{for(const c of camps(side))c.pop=capOf(c)*(c===camps(side)[0]?r:.1);};
for(const side of ['east','west','north','south'])setRatio(side,.3);
G.dispatch({type:'fortify',actorId:p.id,side:'east',target:'roadPost',key:'watchpost'});
setRatio('east',.9);
let rep=G.scoutReports(w).find(r=>r.side==='east');
ok(rep.stage===2 && rep.text.length<=40 && /★\d/.test(rep.text) && /^동문 집결 \d+%/.test(rep.text),'정찰 줄 '+rep.text.length+'자 '+rep.text);
// 3 70% 북 알림은 한 번
setRatio('west',.72);
Q.tickScout(w);Q.tickScout(w);Q.tickScout(w);
const c0=camps('west')[0];
ok(c0.drumSaid===1,'북 알림 표시 1');
// 4 0단(망루·수비 없음)이어도 85%면 주력 판독
setRatio('south',.9);
rep=G.scoutReports(w).find(r=>r.side==='south');
ok(rep.level===0 && rep.gap && /예상 구멍|상성 충분/.test(rep.gap.text),'0단 85% 판독 '+(rep.gap&&rep.gap.text));
// 5 기믹 경보 간격: 같은 방면 사다리 20초 안 두 번째는 안 뜸, 다른 방면은 뜸, 20초 뒤 다시
ok(Q.kitSay('ladder','east','a')===true && Q.kitSay('ladder','east','b')===false && Q.kitSay('ladder','west','c')===true,'사다리 경보 간격');
G.S.t+=20.1;ok(Q.kitSay('ladder','east','d')===true,'20초 뒤 다시');
// 6 가마 이름
ok(D.DEFENSE.oil.short==='기름 가마','가마 이름 통일');
print('v234k-ux 통과 · 단언 '+n+'개');
