// v2.51c 깊은 밀림 셋 · 백염 소금벌 넷 자기 그림(코덱스 182·183)
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const units=JSON.parse(readFile(root+'/art/px/dir_astra/units.json'));
const ks=['fvineSlime','fbarkShield','fancientTreant','fbrineCrab','fsaltHarpooner','fcrystalCaller','fsaltKingCrab'];
for(const k of ks)ok(!!units[k],'units.json 에 '+k);
ok(units.fvineSlime.file==='field53.png' && units.fcrystalCaller.file==='field54.png' && units.fbrineCrab.file==='field55.png' && units.fsaltKingCrab.file==='field56.png','묶음 field53~56');
ok(/vineSlime:'fvineSlime', barkShield:'fbarkShield', ancientTreant:'fancientTreant', brineCrab:'fbrineCrab', saltHarpooner:'fsaltHarpooner', crystalCaller:'fcrystalCaller', saltKingCrab:'fsaltKingCrab'/.test(readFile(root+'/js/art_dir.js')),'일곱을 자기 그림으로');
print('v251c 통과 · 단언 '+n+'개');
