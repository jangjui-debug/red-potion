// jsc tools/v096-zoom.js -- .
// v0.96 화면 거리: 기본은 한 단계 멀리, 가까이는 예전 그대로, 글자는 덜 줄어든다.
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');
const page=readFile(root+'/index.html'), game=readFile(root+'/js/game.js'), gfx=readFile(root+'/js/gfx.js');
for (const n of [0,1,2]) check(page.includes('data-view-dist="'+n+'"'),'화면 거리 단추 '+n);
check(page.includes('aria-label="화면 거리"'),'화면 거리 묶음 이름');
check(gfx.includes("if (!quality && !flag) continue;"),'연출 창이 화면 거리 단추를 건드리지 않음');
check(game.includes("Math.max(2, Math.min(4, Math.round(Math.min(w / 380, h / 260))))"),'예전 줌 계산식 유지');

// 줌 규칙 자체를 떼어 내 셈한다(화면 크기와 상관없이).
const body=game.slice(game.indexOf('function distZoom(natural) {'), game.indexOf('const viewDistButtons'));
const rule=dist=>(0,eval)('(function(viewDist){'+body+'return distZoom;})')(dist);
const want={0:{2:2,3:3,4:4}, 1:{2:1.5,3:2,4:3}, 2:{2:1,3:1.5,4:2}};
for (const d of [0,1,2]) for (const n of [2,3,4]) check(rule(d)(n)===want[d][n],'줌 '+d+' '+n+' → '+rule(d)(n));
for (const d of [1,2]) for (const n of [2,3,4]) check(rule(d)(n)<n && rule(d)(n)>=1,'멀어질수록 작게, 1 미만은 없음');

// 실제 게임 객체: 기본값, 바꾸기, 잘못된 값, 글자 배율.
window.innerWidth=800; window.innerHeight=360; // 폰 가로 화면
check(G.viewDist===1,'기본은 보통(한 단계 멀리)');
check(G.setViewDist(0)===0 && G.textScale===1,'가까이는 글자 배율 1');
const near=G.viewZoom;
check(near>=2,'가까이는 예전 줌 '+near);
check(G.setViewDist(1)===1 && G.viewZoom<near,'보통은 가까이보다 멀다');
check(G.textScale>1 && G.textScale<=1.5,'보통에서 글자는 덜 줄어든다 '+G.textScale);
check(Math.abs(G.viewZoom*G.textScale-near)<1e-9 || G.textScale===1.5,'글자 크기 유지 또는 한도 1.5');
G.setViewDist(2); const far=G.viewZoom; G.setViewDist(1);
check(far<G.viewZoom && far>=1,'멀리 < 보통, 1 이상');
check(G.setViewDist(7)===1 && G.setViewDist('x')===1 && G.viewDist===1,'잘못된 값은 무시');
check(localStorage.getItem('redpotion.viewDist')==='1','설정 저장');
print('v0.96 통과 · 화면 거리 3단계·기본 보통·가까이는 예전 그대로·글자 배율·저장');
