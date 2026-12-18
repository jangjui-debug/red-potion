// v2.48r 서리 침엽수림·안개 늪 몹 차림 B·C + 폰 메모리 한 번 더(잘라 둔 칸 24MB·도장 12MB·바닥 조각 9장)
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const units=JSON.parse(readFile(root+'/art/px/dir_astra/units.json'));
for(const b of ['iceStag','frostTroll','marshJavelineer','carapaceCrab'])for(const s of ['B','C'])ok(!!(units['f'+b+s]||units.units?.['f'+b+s]),'units.json 에 f'+b+s);
const ad=readFile(root+'/js/art_dir.js'),gj=readFile(root+'/js/game.js');
ok(/\? 24 : 192\) \* 1048576 \}/.test(ad),'폰 잘라 둔 칸 24MB');
ok(/navigator\.maxTouchPoints>0\)\?12:96\)\*1048576/.test(gj),'폰 도장 12MB');
ok(/navigator\.maxTouchPoints > 0\) \? 9 : 16;/.test(gj),'폰 바닥 조각 9장');
ok(/if \(chunkPool\.length < 1\) chunkPool\.push\(cv\);/.test(gj),'바닥 조각 예비 1장');
print('v248r 통과 · 단언 '+n+'개');