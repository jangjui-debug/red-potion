// v2.48m 순회 블랙박스: 5초마다 메모리 기록, 꺼진 뒤 보고서에 싣기
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const mt=readFile(root+'/js/map_tour.js');
ok(/const RBOX = 'rp_tour_box'/.test(mt),'블랙박스 자리');
ok(/function hookMem\(\)/.test(mt) && /(?:setInterval\(snap, 5000\)|setTimeout\(tick, k < 30 \? 1000 : 5000\))/.test(mt),'5초마다 기록(v2.48s부터 처음 30초는 1초마다)');
ok(/note\('꺼지기 직전', boxLine\(bx\)/.test(mt),'꺼진 뒤 보고서에 싣기');
ok(/unhookM = hookMem\(\)/.test(mt),'순회 시작 때 켜고 끝나면 끄기');
ok(/VER = 'v2\.(?:4[89][m-z]|5\d[a-z])'/.test(mt),'보고서 판 표시(v2.48m 이후)');
print('v248m-tour-box 통과 · 단언 '+n+'개');