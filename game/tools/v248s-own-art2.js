// v2.48s 눈늑대·설원 큰곰·거대 늪슬라임·등껍질 방패병 자기 그림 + 블랙박스 처음 30초 1초마다
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const units=JSON.parse(readFile(root+'/art/px/dir_astra/units.json'));
for(const k of ['fsnowWolf','ffrostBear','fgiantMireSlime','fshellGuard'])ok(!!(units[k]||units.units?.[k]),'units.json 에 '+k);
const ad=readFile(root+'/js/art_dir.js'),mt=readFile(root+'/js/map_tour.js');
ok(/snowWolf:'fsnowWolf', frostBear:'ffrostBear', giantMireSlime:'fgiantMireSlime', shellGuard:'fshellGuard'/.test(ad),'네 종을 자기 그림으로');
ok(/id = setTimeout\(tick, k < 30 \? 1000 : 5000\)/.test(mt),'블랙박스 처음 30초 1초마다');
print('v248s 통과 · 단언 '+n+'개');