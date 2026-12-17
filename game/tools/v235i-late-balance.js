// game/에서 jsc tools/v235i-late-balance.js -- .
// v2.35i 코덱스 신규 3지역 밸런스 측정 반영: 후반 땅 마리당 경험치·처치 골드, 후반 보스·던전 보스 체력, 만렙 자동 보스 도전.
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
const W=D.WORLD_REGIONS,base=W.basin.wideHorde;
ok(W.saltflat.outerHorde.xp===6.7 && W.monolith.outerHorde.xp===8.9 && W.skyridge.outerHorde.xp===11.1,'후반 땅 경험치');
ok(W.saltflat.outerHorde.loop.killGold===4 && W.monolith.outerHorde.loop.killGold===4.6 && W.skyridge.outerHorde.loop.killGold===5.4,'후반 땅 처치 골드');
ok(W.jungle.outerHorde.xp===base.xp && W.ice.outerHorde.loop===base.loop && base.loop.killGold===3.4,'다른 땅은 그대로·공유 loop 안 바뀜');
ok(W.saltflat.outerHorde.loop!==base.loop && W.saltflat.outerHorde.loop.killGold!==base.loop.killGold,'후반 loop는 복사본');
ok(D.MONOLITH_BOSS.hp===29500 && D.SKYRIDGE_BOSS.hp===36000,'후반 보스 체력');
ok(CaveRooms.config.saltflat_mine.bossHp===2.3 && CaveRooms.config.skyridge_bastion.bossHp===2.75 && CaveRooms.config.monolith_vault.bossHp===2.25,'던전 보스 체력');
const src=readFile(root+'/js/auto_hunt.js');
ok(/p\.lv >= Math\.min\(DATA\.MAX_LV, b\.level \+ AIM\.bossLv\)/.test(src) && D.SKYRIDGE_BOSS.level+D.AUTO_HUNT.aims.boss.bossLv<=D.MAX_LV,'폭풍군주 자동 도전 레벨이 상한 안(v2.41m 상한 60: 54+3=57)');
print('v235i-late-balance 통과 · 단언 '+n+'개');
