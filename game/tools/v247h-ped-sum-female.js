// game/에서 jsc tools/v247h-ped-sum-female.js -- .
// v2.47h 새 화풍 여성 행상·여성 소환 법사: 여성이면 heroUnit 이 peddlerW·mageW 를 돌려주고, astraLook 이 peddler_female·summoner_female 로.
const root=arguments[0] || '.';
let n=0,fails=0;const ok=(c,m)=>{n++;if(!c){fails++;print('FAIL '+m);}};
globalThis.window=globalThis;load(root+'/js/art_dir_astra_file_meta.js');
const M=window.DIR_ASTRA_META;
for(const u of ['peddler_female','summoner_female','archer_female']){ok(M[u] && M[u].file===u+'.png','시트 '+u);ok(M[u] && ['idle','walk','run','atkA','hitM','die'].every(a=>M[u].acts[a]),'동작 6개 '+u);}
const src=readFile(root+'/js/art_dir.js');
ok(/cls === 'peddler' \|\| cls === 'mage' \|\| cls === 'archer'\) && ASTRA.mode > 0/.test(src),'여성이면 peddlerW·mageW·archerW');
ok(/\^\(\?:peddler\|mage\|archer\)W\$/.test(src),'peddlerW·mageW·archerW → _female');
ok(/unit === 'peddler' \|\| unit === 'summoner' \|\| unit === 'archer'\)\) \{ const look = astraLook/.test(src),'행상·소환 법사·장궁수도 차림 고르기');
print(fails?'v247h-ped-sum-female 실패 '+fails:'v247h-ped-sum-female 통과 · 단언 '+n+'개');
if(fails)throw Error('fail');
