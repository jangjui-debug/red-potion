// v2.53e 남은 바깥 땅 몹 아홉 자기 그림(코덱스 186 디자인 · 187 동작)
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const units=JSON.parse(readFile(root+'/art/px/dir_astra/units.json')),ad=readFile(root+'/js/art_dir.js');
for(const k of ['duneJackal','canyonBoar','cliffQuill','faultGiant','iceShard','vineSprout','marshSpawn','strandSkeleton','strandArcher'])ok(units['f'+k] && new RegExp(k+":'f"+k+"'").test(ad),k+' 자기 그림');
ok(units.fduneJackal.file==='field60.png' && units.fcliffQuill.file==='field61.png' && units.fvineSprout.file==='field62.png' && units.fstrandSkeleton.file==='field63.png','묶음 field60~63');
print('v253e-own-art9 통과 · 단언 '+n+'개');
