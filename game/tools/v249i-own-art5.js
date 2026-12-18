// v2.49i 불씨 화산지대 넷 자기 그림(잿불 망자·청염 화산술사·흑요석 방패지기·백열의 불씨거인)
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const units=JSON.parse(readFile(root+'/art/px/dir_astra/units.json'));
for(const k of ['femberGhoul','fcinderCaster','fobsidianShield','fcinderGiant'])ok(!!(units[k]||units.units?.[k]),'units.json 에 '+k);
ok(units.femberGhoul.file==='field48.png' && units.fcinderGiant.file==='field49.png','묶음 field48·49');
ok(/emberGhoul:'femberGhoul', cinderCaster:'fcinderCaster', obsidianShield:'fobsidianShield', cinderGiant:'fcinderGiant'/.test(readFile(root+'/js/art_dir.js')),'넷을 자기 그림으로');
print('v249i 통과 · 단언 '+n+'개');
