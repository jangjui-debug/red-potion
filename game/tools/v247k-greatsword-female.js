// v2.47k 새 화풍 여성 대검 기사: 묶음·연결 확인
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const units=JSON.parse(readFile(root+'/art/px/dir_astra/units.json'));
ok(!!(units.greatsword_female||units.units?.greatsword_female),'units.json 에 greatsword_female');
ok(/greatsword_female/.test(readFile(root+'/js/art_dir_astra_file_meta.js')),'메타에 greatsword_female');
const ad=readFile(root+'/js/art_dir.js'),gj=readFile(root+'/js/game.js');
ok(/kind === 'berserker_female' && astraMeta\('greatsword_female'\)/.test(ad),'art_dir 여성 대검 기사 연결');
ok(/DIR8\.astraHas\('berserker_female'\) \? 'berserker_female'/.test(gj),'game.js 대검 든 여성 기사 → berserker_female');
print('v247k-greatsword-female 통과 · 단언 '+n+'개');