// v2.47l 새 화풍 장궁수 경장·중갑: 묶음·연결 확인
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const units=JSON.parse(readFile(root+'/art/px/dir_astra/units.json'));
for(const u of ['archer_light','archer_heavy']) ok(!!(units[u]||units.units?.[u]),'units.json 에 '+u);
const ad=readFile(root+'/js/art_dir.js');
ok(/unit === 'archer' && shape > 0 && ASTRA\.mode > 0/.test(ad),'shapeUnit 장궁수 모양(_b·_c)');
ok(/\^archer_\(\[bc\]\)\$/.test(ad) && /'archer_light' : 'archer_heavy'/.test(ad),'astraLook 장궁수 경장·중갑');
print('v247l-archer-looks 통과 · 단언 '+n+'개');