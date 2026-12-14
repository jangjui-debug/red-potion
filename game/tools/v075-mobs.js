// game/에서 jsc tools/v075-mobs.js -- .
// 세대 75의 던전별 미로 평타 배율과, 옛 세대 복원 시 옛 배율을 본다.
const root = arguments[0] || '.';
load(root+'/tools/v202-monster-fixture.js');
load(root+'/tools/v062-engine.js');
const DG = DUNGEON;
function check(ok, label) { if (!ok) throw Error(label); }
function hash(v,h=2166136261) {
  for (const ch of JSON.stringify(v)) h=Math.imul(h^ch.charCodeAt(0),16777619);
  return h>>>0;
}
const now75 = {cave:1.03, lookout:1.06, den:1.12, watch:.98, mine:.98, fort:1.08, crypt:1.05, spire:1.04};
const old72 = {cave:.90, lookout:.90, den:.90, watch:.85, mine:.85, fort:.90, crypt:.90, spire:.88};
check(DG.version===76 && DG.generate('fort',17,1,75).version===75,'현재 세대와 75세대 복원');
check(hash(originalMonsterDefinitions(DATA.MONSTERS))===3540689066,'종 정의 불변');
for (const [key,def] of Object.entries(DG.definitions)) {
  for (const seed of [1,2,3,'fixed']) for (let f=1; f<=def.floors; f++) {
    const layout = gen => seed==='fixed' ? DG.fixed(key,f,gen) : DG.generate(key,seed,f,gen);
    const L=layout(75);
    if (!L.maze) continue;
    check(L.version===75 && L.rules.basicHitScale===now75[key], key+' 세대 75 배율');
    for (const gen of [72,73]) check(layout(gen).rules.basicHitScale===old72[key], key+' 세대 '+gen+' 배율');
    const g74=layout(74);
    check(g74.rules.basicHitScale===(key==='den'?1:old72[key]), key+' 세대 74 배율');
    // 배율 말고는 세대 74와 같은 배치·행동이어야 한다.
    const a=JSON.parse(JSON.stringify(L)), b=JSON.parse(JSON.stringify(g74));
    a.rules.basicHitScale=b.rules.basicHitScale=0; a.version=b.version=0;
    check(JSON.stringify(a)===JSON.stringify(b), key+' '+f+'층 배율 외 불변');
    check(layout(71).rules?.basicHitScale===undefined || layout(71).rules.basicHitScale===1, key+' 세대 71 배율 없음');
  }
}
print('v075-mobs 통과');
