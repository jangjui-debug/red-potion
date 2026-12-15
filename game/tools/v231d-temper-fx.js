// v2.31d 재련 연출(TemperFX): game/에서 jsc tools/v231d-temper-fx.js -- .
//   결과 등급 판정 · 빨강/진한 주황 없음 · 대장간(ui.js)·본부(guild_hq.js)에서 부름 · 효과음 3종 · index.html에 실림.
function check(ok,msg){if(!ok)throw Error(msg);}
globalThis.window=globalThis;
load('./js/temper_fx.js');
const K=TemperFX.kindOf;
check(K(10,20,21,21)==='top','범위 맨 위 = 최상급');
check(K(10,20,19,21)==='up' && K(20,20,5,9)==='same' && K(20,10,5,9)==='down','상승·비슷·아쉬움');
const src=readFile('./js/temper_fx.js');
check(!/#(f00|ff0000|e0[0-4]|ff3[0-9a-f]|d22|c00|ff4[0-9a-f]|ff5[0-9a-f]|ff6[0-4]|e6[0-4]|e89238|ff8a34)/i.test(src) && !/rgba\(2[0-5][0-9], ?([0-9]|[1-9][0-9]|1[0-2][0-9]),/.test(src),'빨강·진한 주황 없음');
const ui=readFile('./js/ui.js'),hq=readFile('./js/guild_hq.js'),game=readFile('./js/game.js'),html=readFile('./index.html');
check(/temperShow\(p, pt\)/.test(ui) && /function temperShow/.test(ui),'대장간 연출 부름');
check(/temperFx\(st\.hqTemper\)/.test(hq),'본부 연출 부름');
check(/temperHit:/.test(game) && /temperTick:/.test(game) && /temperReveal:/.test(game),'효과음');
check(html.indexOf('js/temper_fx.js')>html.indexOf('js/ui.js'),'index.html');
print('v231d-temper-fx 통과');
