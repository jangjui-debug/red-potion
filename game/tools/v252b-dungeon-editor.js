// v2.52b 40부 던전 에디터: 파일 연결·저장 덮어쓰기·층 틀 강제 미리 보기
const root=(typeof scriptArgs!=='undefined'&&scriptArgs[1])||'.',dt=1/30;
function check(ok,msg){if(!ok)throw Error(msg);}
const html=read(root+'/index.html'),hq=read(root+'/js/guild_hq.js'),ed=read(root+'/js/dungeon_editor.js'),dm=read(root+'/js/dungeon_maps.js');
check(html.includes('js/dungeon_editor.js'),'index.html에 에디터');
check(hq.includes('data-dg-editor'),'본부 시험 줄 단추');
check(ed.includes("'rp_dungeon_edits'")&&dm.includes("'rp_dungeon_edits'"),'저장 열쇠 같음');
check(/min-height:48px/.test(ed),'단추 48px');
check(!/\b(alert|confirm|prompt)\(/.test(ed),'모달 창 없음');
check(ed.includes('[hidden]{display:none!important}'),'숨김 칸');
// 저장해 둔 편집이 데이터에 덮어 쓰이는지: 엔진 읽기 전에 localStorage에 넣어 둔다
load(root+'/tools/party-engine.js');
localStorage.data.clear();
localStorage.setItem('rp_dungeon_edits',JSON.stringify({pieces:{pyramid:{zz_test:{tags:['room'],rows:['#####','#...#','#.g.#','#...#','#####']}}},plans:{zz_plan:{rows:['E-R-R','| . |','R-R-R','| . |','R-S-R']}},dungeons:{desert_pyramid:{plans:['desert_pyramid_a','zz_plan']}}}));
load(root+'/js/dungeon_maps.js');
check(DUNGEON_MAPS.pieces.pyramid.zz_test&&DUNGEON_MAPS.pieces.pyramid.pillar_hall,'조각 덮어쓰기(기존 유지)');
check(DUNGEON_MAPS.plans.zz_plan&&DUNGEON_MAPS.dungeons.desert_pyramid.plans.includes('zz_plan')&&DUNGEON_MAPS.dungeons.desert_pyramid.theme==='pyramid','층 틀·던전 덮어쓰기');
// 층 틀 강제(에디터 미리 보기)
const c={dungeon:'desert_pyramid',seed:99,floor:1,depth:1};
const m=DungeonBuild.layout(c,{built:64},{plan:'zz_plan',depth:1});
check(m.width===3*DUNGEON_MAPS.slot+4,'강제 층 틀 크기 '+m.width);
const m2=DungeonBuild.layout(c,{built:64},{plan:{rows:['S-R-E']},depth:1});
check(m2.height===DUNGEON_MAPS.slot+4,'글자 층 틀');
let threw=false;try{DungeonBuild.layout(c,{built:64},{plan:{rows:['R-R-R']},depth:1});}catch(e){threw=/입구/.test(e.message);}
check(threw,'입구·계단 없는 층 틀은 막음');
localStorage.data.clear();
print('v252b-dungeon-editor 통과');
