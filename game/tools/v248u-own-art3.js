// v2.48u 잿빛 멧돼지·사슬 늑대기병 자기 그림, 수문장 셋(무쇠 대족장·잿빛 엄니왕·고대 늪아귀) 자기 그림
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const units=JSON.parse(readFile(root+'/art/px/dir_astra/units.json'));
for(const k of ['fashBoar','fchainRider','fironWarlord','ftuskKing','fswampMaw'])ok(!!(units[k]||units.units?.[k]),'units.json 에 '+k);
const ad=readFile(root+'/js/art_dir.js');
ok(/ashBoar:'fashBoar', chainRider:'fchainRider', ironWarlord:'fironWarlord', tuskKing:'ftuskKing', swampMaw:'fswampMaw'/.test(ad),'다섯을 자기 그림으로');
const gj=readFile(root+'/js/game.js');
ok(/const kind=e\.dungeonBoss\?\.mount \|\| e\.d\.base \|\| e\.kind;/.test(gj),'수문장은 mount 이름으로 그림을 찾는다');
print('v248u 통과 · 단언 '+n+'개');