// jsc tools/v234p-siege-art.js -- .
// v2.34p 컴피 그림: 공성 소품 5종 등록·파일, 피라미드·밀림 던전 바닥 타일 연결, 소품을 병사 위에 그리는 순서
const root=arguments[0] || '.';
let n=0,bad=[];const ok=(c,m)=>{n++;if(!c)bad.push(m);};
const read=f=>readFile(root+'/'+f);
const px=read('js/art_px.js'),game=read('js/game.js'),cave=read('js/horde_cave.js');
const png=f=>{try{return readFile(root+'/art/px/'+f,'binary').length>100;}catch(e){return false;}};
for(const k of ['ram','catapult','banner','ladder','mound']){ok(png('siege/'+k+'.png'),'파일 siege/'+k);ok(new RegExp("addGroup\\('siege'[^\\n]*\\b"+k+":").test(px),'등록 '+k);}
for(const k of ['sand','jungle'])for(let i=0;i<3;i++)ok(png('tiles/'+k+'_floor_'+i+'.png'),'타일 '+k+i);
ok(/crypt_floor sand_floor jungle_floor/.test(px),'타일 목록');
for(const [d,f] of [['desert_pyramid','sand'],['jungle_temple','jungle'],['jungle_altar','jungle']])ok(new RegExp('    '+d+":\\{[^]*?floor:'"+f+"'").test(cave),d+' 바닥 '+f);
ok(/function paintPixelDungeon\(g, layout, theme, view, floor = theme\)/.test(game),'바닥 인자');
ok(/PX\.tile\(g, floor \+ '_floor'[^\n]*\|\| PX\.tile\(g, theme \+ '_floor'/.test(game),'없으면 theme 바닥');
const props=game.indexOf('function drawSiegeProps'),kit=game.indexOf('function drawSiegeKit');
ok(props>0 && kit>0,'두 함수');
const body=game.slice(kit,game.indexOf('\n  function ',kit+10));
ok(!/siege\/(ram|banner|catapult)/.test(body),'병사 소품은 drawSiegeKit(병사 아래)에 없음');
const d=game.indexOf("    drawSiegeProps(frontSet);   // v2.34p"),sh=game.lastIndexOf('    if (shade) cx.restore();',d),out=game.lastIndexOf('    if (outpostItems) {',d);
ok(d>0 && out>0 && out<d && d-sh<160,'병사 그리기(고정물 흐름) 뒤에 호출');
if(bad.length)throw Error('v234p-siege-art 실패: '+bad.join(' / '));
print('v234p-siege-art 통과 · 단언 '+n+'개');
