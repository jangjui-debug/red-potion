// Opt-in probes used by the walk and roam runners. Count effective damage at the HP write.
function installRaceSample(teamCount,heroRace=false) {
  const sample={};
  function reset() {
    Object.assign(sample,{bodyHits:0,heroDamage:0,escortDamage:0,partyPots:0,beastPots:0,injuries:0,beastInjuries:0});
  }
  function prepare(p) {
    reset();
    if (heroRace) p.race='beastfolk';
    const team=GAME.escortParty() ? GAME.guildMembers(GAME.escortParty()) : [];
    // Keep classes and order fixed. The first replacement is the front-line knight.
    const order=[team[1],team[0],team[2]].filter(Boolean);
    for (const a of order.slice(0,teamCount)) {
      a.race='beastfolk';
      const excess=Math.max(0,a.escortRed-GAME.escortPocket(a));
      a.escortRed-=excess; GAME.depotOf().red+=excess;
    }
  }
  function instrument(source) {
    return source.replaceAll('m.hp -= amount;',`
      if (src?.adventurer?.escortRed!=null) raceSample.values.escortDamage+=Math.min(m.hp,amount);
      else if (src?.ref===S.p || src?.skel) raceSample.values.heroDamage+=Math.min(m.hp,amount);
      m.hp -= amount;`)
      .replace('p.hp -= amount;', 'if (amount>0) raceSample.values.bodyHits++; p.hp -= amount;')
      .replace('a[kind==="orange" ? "escortOrange" : "escortRed"]--;','raceSample.values.partyPots++; if (a.race==="beastfolk") raceSample.values.beastPots++; a[kind==="orange" ? "escortOrange" : "escortRed"]--;')
      .replace('function guildInjure(a, visible) {',`function guildInjure(a, visible) {
        if (a.escortRed!=null) {
          raceSample.values.injuries++;
          if (a.race==='beastfolk') raceSample.values.beastInjuries++;
        }`);
  }
  reset();
  return {prepare,instrument,values:sample};
}
