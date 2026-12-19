// v2.51g 마왕성 맵 점검: 침공·마왕성 판엔 동굴 나무 문 없음, 외성 벽은 흑회색, 야영지 정문 원경은 흑요석 문, 인간 성 침공은 새 성 그림
const src = readFile('js/game.js'), hc = readFile('js/horde_cave.js');
let n = 0; const ok = (c, m) => { if (!c) throw new Error('FAIL ' + m); n++; };
ok(/\(!c\.map\.freeRoam \|\| s\.kind==='boss'\) && CaveRooms\.config\[c\.dungeon\]\?\.kind!=='siege'\)/.test(src), '공성 판 나무 문 생략');
const outer = hc.slice(hc.indexOf('    demon_outer:{'), hc.indexOf('    demon_outer:{') + 600);
ok(/tile:'wwest'/.test(outer) && !/tile:'fort'/.test(outer), '외성 벽 흑회색');
ok(src.includes("PX.astraBox?.('siege/outer_gate_0')?'siege/outer_gate_0':'props/grave_arch',...SIEGE_SCOUT_AT"), '야영지 정문 원경');
ok(src.includes("key=o.gate==='keep'?'castle/inner_gate_east':'castle/gate_'"), '인간 성 성문 그림');
ok(src.includes("prop(o.hp>0?'castle/tower_bolt_t2':'castle/post_watchpost_ruined'"), '인간 성 포대 그림');
print('v251g-castle-map-audit 통과 · 단언 ' + n + '개');
