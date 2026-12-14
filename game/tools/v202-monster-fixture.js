// v2.02의 18종을 원래 등록 순서대로 추린다. 새 종 추가와 무관하게 기존 해시를 검증한다.
function originalMonsterDefinitions(monsters) {
  const ids = ['slime','wolf','boar','goblin','gobChief','rockGob','orc','orcSpear','ogre',
    'skelSoldier','wolfrider','bomber','wilddog','bigbear','orcrider','ramcrew','ghoul','skelarcher'];
  return Object.fromEntries(Object.entries(monsters).filter(([id]) => ids.includes(id)));
}
