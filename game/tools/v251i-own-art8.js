// v2.51i 풍화 거석지대·구름마루 고원 몹 여섯 자기 그림 + 소금물 사냥개·난파선 거한 새 그림(코덱스 184·185)
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const units=JSON.parse(readFile(root+'/art/px/dir_astra/units.json')),ad=readFile(root+'/js/art_dir.js');
for(const k of ['ruinPanther','stormJavelineer','monolithGolem','bastionWard','starColossus','skyridgeLord','brineHound','wreckBrute'])ok(units['f'+k] && new RegExp(k+":'f"+k+"'").test(ad),k+' 자기 그림');
ok(units.fruinPanther.file==='field57.png' && units.fmonolithGolem.file==='field58.png' && units.fstarColossus.file==='field59.png','묶음 field57~59');
print('v251i-own-art8 통과 · 단언 '+n+'개');
