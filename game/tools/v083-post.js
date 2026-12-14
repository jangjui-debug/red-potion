// game/에서 jsc tools/v083-post.js -- .
const root = arguments[0] || '.';
load(root+'/tools/gfx-engine.js');
function check(ok,message) { if (!ok) throw Error(message); }

function engine(quality,touch=false) {
  const e=boot(quality,touch);
  e.eval('('+installGL.toString()+')()');
  return e;
}
const fresh = "Math.random=rng(83); GAME.newGame('knight'); GAME.resize();";
// 화면 거리 '가까이'에서 연출을 끈 그리기 기록을 비교한다.
const near = env => { env.eval('GAME.setViewDist(0)'); return env; };
const off = near(engine('off'));
const trace = offTrace(off);
check(trace===offTrace(near(boot('absent'))), '품질 끔의 2D 그리기 명령');
off.eval('GAME.setViewDist(1)');
// v1.01 갈무리 적용 뒤 다시 잰 값. 세 장면 모두 글꼴 명령 두 개만 바뀌었다.
// v1.06: 광산 장면의 적 표시 점 44개가 빨강(#ee4b55)→황동(#f4c74e)으로 바뀌어(적에게 빨강 금지) 광산 값만 다시 잼. 명령 수·위치는 그대로.
// v1.12 성벽·목책 도트. v1.12 보정: 목책 자리(문밖 2.6칸·좌우 2.25칸)로 들판 명령 3330→3318, 광산은 명령 수 같고 객체 번호만 바뀜.
// 광산은 선행 장면에서 붙인 캔버스 객체 번호 두 개만 달라진다.
// v1.51 본성 재배치가 보이는 광장·성 밖, 그 뒤 생성된 광산 캔버스 객체 번호.
// 두툼한 성벽(Claude, 2026-12-03, 도구/patch_walls_v2.py): 성벽 단계별 높이가 커져 마을·들판 값만 다시 잼. 명령 수는 그대로.
// v1.55 내성 담장·두 갈래 성문·급수전 및 통합 깊이 정렬.
// v1.56 지역 석탑 배율과 성벽 가림. 마을·들판 명령 수 및 광산 장면 보존.
// 맵 점검 2026-12-08(Claude): 잠긴 들판 경계 울타리 가로대를 비스듬히 이어 그려 들판 값만 다시 잼(명령 3561→4649).
// v2.16 분지 384→512칸: 명령 수는 그대로, 마을·들판 좌표만 옮겨져 값만 다시 잼.
// v2.19 맵 점검: 이름표 겹침 피하기가 글자 폭을 재서(measureText) 명령이 몇 개 늘어 값만 다시 잼.
const reference = [[670,4019638655],[1182,1864478024],[909,1129177083]];
for (const [i,frame] of JSON.parse(trace).entries()) {
  let hash=2166136261;
  for (const ch of JSON.stringify(frame)) hash=Math.imul(hash ^ ch.codePointAt(0),16777619);
  check(frame.length===reference[i][0] && (hash>>>0)===reference[i][1], 'v1.01 품질 끔 그리기 '+['마을','들판','광산'][i]);
}
check(off.eval("postLog.requests===0 && GAME.gfx.stats().post==='off'"), '끔에서 WebGL 요청');
const mobile = engine(null,true);
check(mobile.eval("GAME.gfx.stats().quality==='low' && !GAME.gfx.stats().bloom && !GAME.gfx.stats().tilt"),'휴대폰 낮음 기본값');
mobile.eval("RedPotionGfx.beginPost(document.getElementById('view'));");
check(mobile.eval('postLog.created===0 && postLog.draws.length===0'),'꺼진 두 스위치의 캔버스·그리기 0회');
mobile.eval(fresh+" GAME.gfx.set({tilt:true}); GAME.draw();");
check(mobile.eval("GAME.gfx.stats().post==='on' && postLog.draws.length===1 && postLog.draws[0].values.gain===0"),'낮음에서 흐림만 켬');

const e=engine('high');
const run=src=>e.eval(src);
run(fresh+`window.innerWidth=1440; window.innerHeight=810; window.devicePixelRatio=4; GAME.resize();
  GAME.S.mons.length=0; GAME.draw();`);
check(run("GAME.gfx.stats().post==='on' && postLog.uploads===1 && postLog.draws.length===3"),'높음 기본값과 추출·흐림·합성');
check(run('postLog.post.width===1600 && postLog.post.height===900 && postLog.layer.width===2880'), '긴 변 상한·원본 해상도 표시층');
check(run("postLog.draws.map(d=>d.viewport.join('x')).join() === '400x225,400x225,1600x900'"),'1/4 버퍼');
check(run("postLog.programs.every(p=>p.uniforms.size===p.lookups.size && p.uniforms.size===p.writes.size && [...p.uniforms.keys()].every(k=>p.writes.has(k) && p.lookups.has(k)))"),'각 프로그램의 셰이더 선언·조회·전송 이름');
check(run('postLog.draws.at(-1).values.topScale===1'),'비교전 위쪽 반경');
run(`const hero=startTrial('cave',1,1,0,DUNGEON.version); fightTest.camera();
  var mob=fightTest.dungeonSpawn('goblin',[hero.x+.5,hero.y+.5],{hp:10,atk:1},false,0);
  mob.state='mazeFuse'; mob.fuseLeft=.5; hero.target=mob; mob.target=hero;
  fightTest.hurtMon(mob,1,{ref:hero}); postLog.ink.length=0; GAME.draw();`);
check(run('postLog.draws.at(-1).values.topScale===.5 && postLog.alloc.length===3 && postLog.uploads===2'), '교전 위쪽 반경 절반·텍스처 재사용');
check(run("postLog.ink.some(c=>c[1]==='#3a1820') && postLog.ink.some(c=>c[0]==='fillText' && c[2]===ART.P.ink && c[3]==='1') && postLog.ink.some(c=>c[0]==='fillText' && c[3]===mob.d.name) && postLog.ink.some(c=>c[2]==='#ffd9aa')"),'별도 층의 체력·피해·이름·자폭 예고');
check(run("!document.getElementById('dungeon-floor').hidden && document.getElementById('floor-title').textContent.includes('지하 1/') && document.getElementById('floor-progress').textContent.includes('필수 홀')"),'실제 층 이름과 진행도');
run("GAME.gfx.set({tilt:false}); GAME.draw();");
check(run('postLog.draws.at(-1).values.tiltMix===0 && postLog.draws.at(-1).values.gain>0'),'빛 번짐만 켬');
run(`postLog.post.trigger('webglcontextlost');
  var raf=0; globalThis.requestAnimationFrame=()=>raf++;
  var lostTime=GAME.S.t, lostUploads=postLog.uploads, lostDraws=postLog.draws.length;
  GAME.frameOnce(50); GAME.frameOnce(100);`);
check(run("postLog.prevented && postLog.post.hidden && postLog.layer.hidden && GAME.gfx.stats().post==='lost' && GAME.S.t>lostTime && raf===2 && postLog.uploads===lostUploads && postLog.draws.length===lostDraws"),'컨텍스트 소실 뒤 2D와 게임 루프');
run("postLog.post.trigger('webglcontextrestored'); GAME.draw();");
check(run("GAME.gfx.stats().post==='on' && postLog.requests===2 && postLog.uploads===lostUploads+1"),'복구 후 다시 구성');
run("GAME.gfx.set({quality:'low'}); GAME.draw();");
check(run("GAME.gfx.stats().post==='off' && postLog.post.hidden && postLog.layer.hidden && postLog.uploads===lostUploads+1"),'품질 전환 시 이전 화면 숨김');

for (const [mode,state] of [['absent','unsupported'],['null','unsupported'],['compile','error:compile line 2'],['upload','error:upload failed']]) {
  const env=engine('high');
  env.eval(fresh+'postLog.mode="'+mode+'";'+(mode==='absent'?'delete window.WebGLRenderingContext;':'')+
    (mode==='upload'?'postLog.uploadError=true;':'')+'GAME.draw(); GAME.draw();');
  check(env.eval('GAME.gfx.stats().post')===state && env.eval('postLog.post?.hidden!==false'),mode+' 2D 복귀');
  check(env.eval('postLog.warnings.length')===(state.startsWith('error:')?1:0),mode+' 한 줄 진단');
}

const walking=engine('high');
walking.eval('GAME.resize();');
const walking2D=engine('high');
walking2D.eval('GAME.resize(); GAME.gfx.set({bloom:false,tilt:false});');
check(renderedWalk('high','knight',walking)===renderedWalk('high','knight',walking2D) &&
  walking.eval('postLog.uploads>0'), '후처리 켬·끔 걷기 전투 출력과 다음 난수');

const preview=engine('high');
preview.eval("window.gfxPreview=true; PIXEL_ENV.whenReady=()=>Promise.resolve(); Math.random=rng(83);");
for (const name of ['torchRoom','bossTell','town','fieldFight','cart','cartWalk']) {
  preview.eval("var ready=false, problem=''; GAME.gfx.set({quality:'high',bloom:true,tilt:true}); GAME.gfx.demo('"+name+"').then(()=>ready=true,e=>problem=String(e))");
  drainMicrotasks();
  check(preview.eval("ready && GAME.gfx.stats().post==='on'"), name+' 데모 켬 '+preview.eval('problem'));
  preview.eval("GAME.gfx.set({bloom:false,tilt:false})");
  check(preview.eval("GAME.gfx.stats().post==='off' && postLog.post.hidden && postLog.layer.hidden"), name+' 데모 끔');
}
const html=readFile(root+'/index.html'), css=readFile(root+'/css/style.css');
const hud=html.slice(html.indexOf('<div id="hud"'),html.indexOf('<div id="info"'));
check(/id="hud-actions">([\s\S]+?)<\/div>/.exec(hud)?.[1].match(/id="s-(escort|sharp|cart|behavior)"/g)?.length===4 &&
  /id="st-row"[\s\S]+?<div id="dungeon-floor"[^\n]+\n  <\/div>/.test(hud),'층 띠와 버튼의 HUD 소속');
check(/#hud-actions\s*\{[^}]*display:\s*flex;[^}]*flex-wrap:\s*wrap/.test(css) &&
  /#dungeon-floor\s*\{[^}]*position:\s*absolute;[^}]*top:\s*calc\(100% \+ 6px\)/.test(css),'0~4개·두 줄 모두 실제 HUD 아래 6px');
check((html.match(/data-flag=/g)||[]).length===8 && /\.gfx-options\s*\{[^}]*grid-template-columns:\s*repeat\(2,/.test(css) &&
  /max-height: calc\(100dvh - 16px\); overflow-y: auto/.test(css),'가로 360 높이 설정 2열·스크롤');
print('v0.83 통과 · 꺼짐 0회 · 낮음 직접 켬 · 원본 최근접 · 1600×900 / 400×225 · 교전 반경 절반 · 표시층 · 유니폼 3조 · 소실·오류 복귀 · 데모 6곳 · HUD 배치 규칙');
