// Project only slots that were empty in the recorded version back to their original definitions.
function historicalSkillRow(cls,version) {
  const job=DATA.skills[cls], slots={...job.slots};
  function pending(key,level) {
    slots[key]={name:'준비 중',text:'아직 준비 중인 기술',tags:['미구현'],level,implemented:false};
  }
  if (['crossbow','thrower','mage','peddler'].includes(cls) || version<=85 && ['dual','archer'].includes(cls)) {
    pending('button2',7); pending('ultimate',18);
    if (cls==='crossbow' || cls==='peddler' || cls==='archer') pending('passive2',12);
  }
  return [cls,DATA.CLASSES[cls],{...job,slots},DATA.GUILD.classes[cls]];
}

// Restore the armor used for the v0.84–87 walk recordings at their fixed level.
// Use fixed v0.89 differences so future stat changes still fail the recordings.
function historicalWalkDefense(cls, level) {
  const growthLost = {archer: 0.125, thrower: 0.125, mage: 0.0625};
  return String((growthLost[cls] || 0) * (level - 1));
}
