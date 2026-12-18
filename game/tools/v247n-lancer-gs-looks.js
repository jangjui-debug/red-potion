// v2.47n 새 화풍 창기사·대검 기사 경장·중갑: 묶음·연결 확인
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const units=JSON.parse(readFile(root+'/art/px/dir_astra/units.json'));
for(const u of ['lancer_light','lancer_heavy','greatsword_light','greatsword_heavy']) ok(!!(units[u]||units.units?.[u]),'units.json 에 '+u);
const ad=readFile(root+'/js/art_dir.js');
ok(/\(unit === 'lancer' \|\| unit === 'berserker'\) && shape > 0/.test(ad),'shapeUnit 창·대검 모양(_b·_c)');
ok(/\^\(\?:lancer\|berserker\|knightP\)_\(\[bc\]\)\$/.test(ad),'astraUnit 창·대검 경장·중갑');
print('v247n-lancer-gs-looks 통과 · 단언 '+n+'개');