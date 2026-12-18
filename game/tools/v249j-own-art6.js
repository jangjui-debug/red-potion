// v2.49j 만년 빙원 다섯 자기 그림(살얼음 응집체·빙골 궁수·청빙 돌격기수·영구동토 방패병·청빙 거신)
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const units=JSON.parse(readFile(root+'/art/px/dir_astra/units.json'));
for(const k of ['ficeSlime','ffrostArcher','ffrostRider','fpermafrostShield','fglacierColossus'])ok(!!(units[k]||units.units?.[k]),'units.json 에 '+k);
ok(units.ficeSlime.file==='field50.png' && units.ffrostRider.file==='field51.png' && units.fglacierColossus.file==='field52.png','묶음 field50·51·52');
ok(/iceSlime:'ficeSlime', frostArcher:'ffrostArcher', frostRider:'ffrostRider', permafrostShield:'fpermafrostShield', glacierColossus:'fglacierColossus'/.test(readFile(root+'/js/art_dir.js')),'다섯을 자기 그림으로');
print('v249j 통과 · 단언 '+n+'개');
