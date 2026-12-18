// v2.48n 폰 꺼짐: 버린 캔버스 바로 비우기 · 바닥 조각 다시 쓰기 · 순회 4개씩
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const gj=readFile(root+'/js/game.js'),mt=readFile(root+'/js/map_tour.js'),gh=readFile(root+'/js/guild_hq.js');
ok(/Math\.round\(DPR\*\(zoomFrom\?stageZoom\(\):ZOOM\)\*4\)\/4/.test(gj),'몹 도장 배율 1/4 단위');
ok(/for\(const c of h\.spriteCvs\|\|\[\]\)c\.width=c\.height=0/.test(gj),'옛 도장 바로 비우기');
ok(/var chunkPool = \[\]/.test(gj) && /function freeChunks\(\)/.test(gj),'바닥 조각 다시 쓰기');
ok(!/chunkCache\.clear\(\), groundWarmJob = null/.test(gj),'조각 비울 때 모두 freeChunks');
ok(/opts\.range/.test(mt) && /landCount/.test(mt),'순회 범위');
ok(/data-hq-tour="demon"/.test(gh) && /a \+= 4/.test(gh),'4개씩 단추');
// 바닥 조각 풀 동작(가짜 캔버스)
let made=0;const fakeDoc={createElement:()=>({width:0,height:0,id:++made})};
const pool=[];function freeChunkCv(cv){if(!cv||pool.includes(cv)||!cv.width)return;if(pool.length<3)pool.push(cv);else cv.width=cv.height=0;}
const a=fakeDoc.createElement();a.width=10;freeChunkCv(a);freeChunkCv(a);ok(pool.length===1,'두 번 버려도 한 번만');
print('v248n-canvas-free 통과 · 단언 '+n+'개');