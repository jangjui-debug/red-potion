// v2.48q 36부 6절 노획 설비 소품(코덱스 145): 새 성에 세운 설비만 보인다
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const meta=readFile(root+'/js/art_props_astra_meta.js'),gj=readFile(root+'/js/game.js');
for(const k of ['trophy/monument','trophy/abyss_cauldron_0','trophy/abyss_cauldron_boil','trophy/ally_turret_r','trophy/ally_turret_l'])ok(meta.includes('"'+k+'"'),'소품 묶음에 '+k);
ok(/const ncTrophyItems = \(\) => \{/.test(gj),'노획 설비 소품 목록');
ok(/if \(!NC\.on \|\| !t \|\| !\(t\.monument \|\| t\.furnace \|\| t\.turret\)\) return \[\]/.test(gj),'안 세웠으면 없음');
ok(/\.\.\.ncGuardItems\(\), \.\.\.ncTrophyItems\(\)\]/.test(gj),'새 성 그리기 목록에 들어감');
ok(/NC\.BX \+ 28\.5, NC\.BY \+ 7\.5/.test(gj),'기념비는 블록 C 북쪽 빈 마당(길을 막지 않음)');
ok(/NC\.def\?\.gates\?\.\[g\]\?\.turrets/.test(gj),'노획 포대는 성문 주포대 자리에');
print('v248q 통과 · 단언 '+n+'개');