// jsc tools/v136-siege-bench.js -- .  단위 검사만 실행한다.
const root = arguments[0] || '.', originalLoad = load;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  (0,eval)(readFile(path).replace('  window.GAME = {', `
  window.siegeTest136 = {siegeMonster,applySortieTier,applyFloodStats,setFloodRoleStats,smithyAtk,
    guildStrike,facilityHit,areaFacilityHit,spikeHit,targetable};
  window.GAME = {`));
};
load(root+'/tools/headless-engine.js');
globalThis.load = originalLoad;
const F = siegeTest136;
function check(ok, label) { if (!ok) throw Error(label); }
for (const [side,nest] of Object.entries({east:'cave',south:'watch',west:'mine',north:'spire'})) {
  const base = DATA.FRONT.floodBench[side];
  for (const tier of ['none','best']) {
    GAME.newGame('knight');
    const p = GAME.S.p;
    p.lv = base.lv;
    GAME.applyGearBench(tier);
    const sg = {side, mons:[], outbreak:{reinforced:true}};
    for (const role of ['grunt','guard','subBoss','captain']) {
      function spawn() {
        const m=F.siegeMonster(sg,DATA.NESTS[nest].captain,112,96);
        Object.assign(m,{nest,flood:true,floodRole:role});
        F.applySortieTier(m,side);
        return m;
      }
      const before=spawn(), m=spawn();
      F.setFloodRoleStats(before,1,false);
      F.applyFloodStats(m,1);
      const heal=Math.max(0,GAME.potHeal('red')/base.heal-1), def=GAME.gearDef();
      const atk=def || heal ? Math.round(base.def+Math.max(2,before.d.atk-base.def)*(1+.65*heal)+.65*def) : before.d.atk;
      check(m.max===Math.ceil(before.max*Math.min(1.40,1+.65*F.smithyAtk()/base.atk)) &&
        m.hp===m.max && m.d.atk===atk && m.guardAtk===before.guardAtk && m.tierAtk===before.tierAtk,side+' '+tier+' '+role);
      if (role==='subBoss' || role==='captain') {
        for (const hit of [F.facilityHit,F.areaFacilityHit,F.spikeHit,
          (m,d)=>F.guildStrike({x:m.x,y:m.y},m,d,false)]) {
          m.hp=5; hit(m,1000); hit(m,1000);
          check(m.hp===1 && !m.dead && !F.targetable(m),role+' 아군 마무리 제한');
        }
      }
    }
  }
}
print('v1.36 네 방위·네 역할 장비 추종, 아군 공격력과 보스 하한 통과');
