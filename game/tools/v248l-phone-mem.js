// v2.48l 폰 메모리: 잘라 둔 칸 40MB · 안 그린 큰 장 놓기 · 바닥 조각 10장
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const ad=readFile(root+'/js/art_dir.js'),gj=readFile(root+'/js/game.js');
ok(/maxTouchPoints > 0\) \? (?:40|24) : 192/.test(ad),'폰 잘라 둔 칸 상한(v2.48r부터 24MB)');
ok(/function trimIdleAstra\(maxAge\)/.test(ad) && /im\.rpLast = Date\.now\(\)/.test(ad),'안 그린 큰 장 놓기');
ok(/trimIdleAstra\?\.\(navigator\.maxTouchPoints > 0 \? 20000 : 60000\)/.test(gj),'10초마다 정리(폰 20초·PC 60초)');
ok(/CH_MAX = \(typeof navigator !== 'undefined' && navigator\.maxTouchPoints > 0\) \? (?:10|9) : 16/.test(gj),'폰 바닥 조각(v2.48r부터 9장)');
print('v248l-phone-mem 통과 · 단언 '+n+'개');