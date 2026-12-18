// v2.47m 새 화풍 행상·소환 법사 경장·중갑: 묶음·연결 확인
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const units=JSON.parse(readFile(root+'/art/px/dir_astra/units.json'));
for(const u of ['peddler_light','peddler_heavy','summoner_light','summoner_heavy']) ok(!!(units[u]||units.units?.[u]),'units.json 에 '+u);
const ad=readFile(root+'/js/art_dir.js');
ok(/\(unit === 'peddler' \|\| unit === 'mage'\) && shape > 0/.test(ad),'shapeUnit 행상·소환 법사 모양(_b·_c)');
ok(/\^\(\?:archer\|peddler\|mage\)_\(\[bc\]\)\$/.test(ad),'astraLook 행상·소환 법사 경장·중갑');
print('v247m-peddler-summoner-looks 통과 · 단언 '+n+'개');