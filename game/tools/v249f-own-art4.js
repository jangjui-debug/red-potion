// v2.49f 서리 우두머리(frostAlpha) 자기 그림
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const units=JSON.parse(readFile(root+'/art/px/dir_astra/units.json'));
ok(!!(units.ffrostAlpha||units.units?.ffrostAlpha),'units.json 에 ffrostAlpha');
ok(/frostAlpha:'ffrostAlpha'/.test(readFile(root+'/js/art_dir.js')),'frostAlpha를 자기 그림으로');
print('v249f 통과 · 단언 '+n+'개');
