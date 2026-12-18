// v2.47j 새 화풍 여성 창기사: 묶음·연결 확인
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const units=JSON.parse(readFile(root+'/art/px/dir_astra/units.json'));
const u=units.lancer_female||units.units?.lancer_female;
ok(!!u,'units.json 에 lancer_female');
const meta=readFile(root+'/js/art_dir_astra_file_meta.js');ok(/lancer_female/.test(meta),'메타에 lancer_female');
const ad=readFile(root+'/js/art_dir.js'),gj=readFile(root+'/js/game.js');
ok(/kind === 'lancer_female'/.test(ad) && /knightP' && gender === 'female'/.test(ad),'art_dir 여성 창기사 연결');
ok(/p\.gender==='female' && DIR8\.astraHas\('lancer_female'\)/.test(gj),'game.js 창 든 여성 기사 → lancer_female');
print('v247j-lancer-female 통과 · 단언 '+n+'개');