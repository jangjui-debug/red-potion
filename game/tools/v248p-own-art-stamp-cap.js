// v2.48p 고원 투석꾼·무쇠 오크·화약통 돌격병 자기 그림 + 들판 도장 용량 상한 + 블랙박스 캔버스 출처
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const units=JSON.parse(readFile(root+'/art/px/dir_astra/units.json'));
for(const k of ['fashSlinger','fironOrc','fpowderRunner'])ok(!!(units[k]||units.units?.[k]),'units.json 에 '+k);
const ad=readFile(root+'/js/art_dir.js'),gj=readFile(root+'/js/game.js'),mt=readFile(root+'/js/map_tour.js');
ok(/ashSlinger:'fashSlinger', ironOrc:'fironOrc', powderRunner:'fpowderRunner'/.test(ad),'세 종을 자기 그림으로');
ok(/const STAMP_CAP=\(\(typeof navigator!=='undefined'&&navigator.maxTouchPoints>0\)\?(?:24|12):96\)\*1048576/.test(gj),'폰 도장 용량 상한(v2.48r부터 12MB)');
ok(/\(h\.spriteBytes\|0\)>STAMP_CAP/.test(gj) && /h\.spriteBytes=\(h\.spriteBytes\|0\)\+cv\.width\*cv\.height\*4/.test(gj),'만든 도장 용량을 세고 넘치면 비움');
ok(/e\.__st =/.test(mt) && /캔버스 많은 곳: /.test(mt),'블랙박스가 캔버스를 만든 곳을 적음');
print('v248p 통과 · 단언 '+n+'개');