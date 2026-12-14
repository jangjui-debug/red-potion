// game/에서 jsc tools/v126-save-backup.js -- .
const root = arguments[0] || '.', key = 'red-potion-save-v1', day = 86400000;
let now = new Date(2026,11,2,12).getTime();
function session() {
  const env = createGlobalObject();
  env.root = root;
  env.load(root + '/tools/headless-engine.js');
  env.localStorage.removeItem = k => env.localStorage.data.delete(k);
  env.Date.now = () => now;
  return env;
}
function check(ok, label) { if (!ok) throw Error(label); }
function rejected(fn, label) {
  try { fn(); } catch (e) { check(e.message.length > 5, label + ' 안내'); return; }
  throw Error(label);
}
const source = session(), A = source.GAME;
A.newGame('knight','female');
A.S.p.originTown = '붉은샘 🌱';
A.S.p.gold = 789;
source.localStorage.setItem('red-potion-unlocks-v1',JSON.stringify({races:{dwarf:true}}));
const saved = A.exportBackup();
now += 50; // 복사 완료를 기다리는 동안에도 원래 저장 시각은 유지된다.
A.markBackup(saved.at);
const snapshot = JSON.stringify(A.readSave());
check(A.readSave().backupAt === saved.at && +source.localStorage.getItem(key+'_backupAt') === saved.at, '백업 시각 두 곳 기록');
source.localStorage.data.clear();
const target = session(), G = target.GAME, store = target.localStorage;
store.setItem('red-potion-unlocks-v1',JSON.stringify({races:{beastfolk:true}}));
G.replaceBackup(saved.code);
check(G.startRaceUnlocked('dwarf') && G.startRaceUnlocked('beastfolk'),'타 기기 종족 해금 병합');
check(JSON.stringify(G.readSave()) === snapshot && G.S.p.originTown === '붉은샘 🌱' && G.S.p.gold === 789, '빈 브라우저 왕복 일치');
check(+store.getItem(key+'_backupAt') === saved.at && !G.hasPreviousBackup(), '빈 저장 복구');
G.S.p.gold = 153;
G.replaceBackup(saved.code);
check(JSON.parse(store.getItem(key+'_prev')).gold === 153 && G.S.p.gold === 789, '현재 진행 자동 보관');
const unchanged = JSON.stringify([...store.data]);
for (const bad of ['', 'OTHER:'+saved.code, saved.code.slice(0,-1), saved.code.replace('RP1:e','RP1:f')]) {
  rejected(() => G.replaceBackup(bad), '잘못된 코드');
  check(JSON.stringify([...store.data]) === unchanged && G.S.p.gold === 789, '거절 후 저장 보존');
}
const write = store.setItem;
let refused = false;
store.setItem = function(k,value) {
  if (!refused && k === key+'_backupAt') { refused = true; throw Error('quota'); }
  write.call(this,k,value);
};
rejected(() => G.replaceBackup(saved.code),'저장 도중 쓰기 차단');
store.setItem = write;
check(refused && G.S.p.gold === 789 && JSON.parse(store.getItem(key+'_prev')).gold === 153,'실패 뒤 현재·이전 저장 보존');
G.replaceBackup('',true);
check(G.S.p.gold === 153 && !G.hasPreviousBackup(), '되돌리기 한 번');
rejected(() => G.replaceBackup('',true), '되돌릴 저장 없음');

const legacy = session(), old = A.readSave() || JSON.parse(snapshot);
old.v = 3;
delete old.backupAt;
delete old.well;
legacy.localStorage.setItem(key,JSON.stringify(old));
G.replaceBackup(legacy.GAME.exportBackup().code);
check(G.readSave().v === 16 && G.S.p.well.lv === 1 && G.S.p.gold === old.gold, '옛 저장 이행');
legacy.localStorage.setItem(key,JSON.stringify({...old,inv:null}));
rejected(() => G.replaceBackup(legacy.GAME.exportBackup().code), '검증합이 맞는 잘못된 저장');
const p = G.S.p;
const home = [p.x,p.y];
check(G.inTown(...home),'마을 시작');
function enter() {
  [p.x,p.y] = [0,0]; G.update(.01);
  [p.x,p.y] = home; G.update(.01);
}
const notices = () => G.S.log.filter(row => row.msg === '저장 백업 3일 지남 · 설정에서 복사').length;
now += 3*day-1;
enter(); check(notices() === 0,'3일 전');
now++; enter(); check(notices() === 1,'3일 경계');
enter(); check(notices() === 1,'같은 날 재입장');
G.loadGame(); G.update(.01); check(notices() === 0,'같은 날 재시작');
now += day;
const reloaded = G.S.p;
[reloaded.x,reloaded.y] = [0,0]; G.update(.01);
[reloaded.x,reloaded.y] = home; G.update(.01);
check(notices() === 1,'다음 날 재입장');
print('v1.26 백업 왕복·손상 거절·되돌리기·옛 저장·마을 안내 통과');
