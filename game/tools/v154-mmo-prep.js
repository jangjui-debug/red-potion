// jsc tools/v154-mmo-prep.js -- .
const root=arguments[0] || '.';
load(root+'/tools/v062-engine.js');
const G=GAME;
const now=Date.now();
Date.now=()=>now;
function check(value,label) {
  if (!value) throw Error(label);
  print('PASS '+label);
}

const original=rng(131);
let calls=0;
Math.random=()=>{ calls++; return original(); };
G.newGame('knight');
const state=G.S, hero=state.p, world=state.world;

check(calls===2 * firstFieldCount() && state.mons.length===firstFieldCount() && firstFieldSnapshot(state.mons),'기본 인간 기사 배치');
check(state.players instanceof Map && state.localId==='local' && state.players.get('local')===hero,'플레이어 등록');
const guest={...hero,id:'guest',inv:{...hero.inv}};
state.players.set(guest.id,guest);
state.localId=guest.id;
check(state.p===guest && world.localActor===guest && world.players.includes(hero),'내 캐릭터 호환 게터');
state.localId='local';
const shared=['walls','well','depot','nests','bld'];
check(shared.every(k=>Object.hasOwn(world,k) && !Object.hasOwn(hero,k)),'공유 상태 소유권');
check(G.wallOf()===world.walls[1] && G.nestSt('cave')===world.nests.cave && G.depotOf()===world.depot,'공유 장부 조회');
const send=(type,fields={},actorId='local')=>G.dispatch(JSON.parse(JSON.stringify({type,actorId,...fields})));
const first=state.mons[0];
check(send('attack',{mobId:first.id}) && hero.target===first,'ID로 공격 대상 선택');
check(send('move',{x:101,y:99}) && hero.moveTo.x===101 && hero.moveTo.y===99 && !hero.target,'클릭 이동');
check(send('move',{x:25,y:27},'guest') && guest.moveTo.y===27 && hero.moveTo.y===99,'이동 명령의 캐릭터 분리');
check(!send('attack',{mobId:'missing'}) && !send('drink',{kind:'red'},'missing'),'없는 대상과 발신자 거절');
send('move',{directions:{w:true}}); check(G.padKeys.w,'이동 누르기');
send('move',{directions:{w:false}}); check(!G.padKeys.w,'이동 떼기');
hero.hp=1;
const bottles=hero.inv.red;
check(send('drink',{kind:'red'}) && hero.hp>1 && hero.inv.red===bottles-1 && !send('drink',{kind:'red'}),'음용 및 공통 간격');
G.newGame('peddler',null,{seed:19});
G.dispatch({actorId:'local',type:'skill',slot:1});
check(G.S.p.tech.brew===G.S.p.c.skill.bottles && G.S.p.skillCd>0,'첫 스킬 실제 발동');
check(G.dispatch({actorId:'local',type:'skill',slot:2})===false,'해금 전 두 번째 스킬');
const seeded=GameRandom.seeded(19);
GameRandom.fxRng(); GameRandom.fxRng();
check(G.S.rng()===seeded() && G.S.rng()===seeded(),'화면 추첨과 시드 스트림 분리');

G.newGame('knight');
G.wallOf(); G.nestSt('cave'); G.saveGame();
const old=G.readSave();
old.bld.smithy=1;
old.walls[1].hp=57;
old.depot={red:123,orange:21};
Object.assign(old.nests.cave,{pressure:37,peace:10,next:5});
old.well.rRem=.375;
old.gold=4321;
localStorage.setItem('red-potion-save-v1',JSON.stringify(old));
check(G.loadGame() && G.S.players.size===1 && G.S.p.gold===4321,'v15 개인 장부 복원');
function ledgersMatch() {
  const w=G.S.world;
  return w.walls[1].hp===57 && w.bld.smithy===1 && w.nests.cave.pressure===37 &&
    w.nests.cave.peace===10 && w.depot.red===123 && w.depot.orange===21 && w.well.rRem===.375;
}
check(ledgersMatch(),'옛 저장의 월드 장부 이행');
const backup=G.exportBackup();
G.markBackup(backup.at);
const snapshot=JSON.stringify(G.readSave());
G.S.world.depot.red=0;
G.replaceBackup(backup.code);
check(backup.code.startsWith('RP1:') && JSON.stringify(G.readSave())===snapshot && ledgersMatch(),'RP1 장부 왕복');
check(G.readSave().v===16 && !('players' in G.readSave()) && !('world' in G.readSave()),'v16 저장 형식');

function bossTest(type) {
  const part={type,warn:.05,power:50,radius:4,length:5,width:.6,speed:10,angles:[0],cap:.12};
  const pattern={id:type,rest:1,parts:[part]};
  const m={x:20,y:20,homeX:20,homeY:20,hp:100,max:100,dungeonBoss:{
    phases:[{patterns:[pattern]}],interval:10,first:0,basicScale:1,atk:10
  }};
  const f={m,phase:0,age:0,next:0,recovery:0,basic:100,queue:[],pools:[]};
  BOSS_PARTS.init(f);
  const player=(id,x,y)=>({id,x,y,def:0,hp:100,maxhp:100});
  const players=[player('a',21,20),player('b',23,20),player('outside',26,24),player('dead',21,20)];
  players[3].dead=true;
  const hits=[];
  const api={face(){},walk:()=>true,impact(){},staggered:()=>false,
    hurt(amount,from,periodic,spec,actor){ hits.push([actor.id,amount]); }
  };
  BOSS_PARTS.update(f,[],.05,api);
  check(f.age===0,'빈 방 '+type);
  if (type==='pool') {
    f.down=1; f.poolTick=.05;
    f.pools=[{x:22,y:20,r:2,power:5,life:.8},{x:22,y:20,r:2,power:7,life:.8}];
    BOSS_PARTS.update(f,players,.05,api);
  } else {
    BOSS_PARTS.update(f,players,.05,api);
    for (let i=0;i<30 && f.action;i++) BOSS_PARTS.update(f,players,.05,api);
  }
  const damage=type==='pool'?7:12;
  check(JSON.stringify(hits)===JSON.stringify([['a',damage],['b',damage]]),'두 생존자 각각 한 번 피격 '+type);
}
for (const kind of ['slam','charge','lines','pool']) bossTest(kind);

// The field boss and the dungeon boss share this path. A capped hit on the
// local actor must leave the second survivor's allowance for this tick intact.
const lead=startTrial('fort',7,67,0,63);
const f=G.S.cave.fight;
Object.assign(lead,{x:f.m.x,y:f.m.y,hp:100,maxhp:100,def:0});
const partner={...lead,id:'partner',tech:{...lead.tech}};
G.S.players.set(partner.id,partner);
f.m.steppeNest=true;
f.next=0;
fightTest.updateMon(f.m,.05);
check(f.action?.type==='sweep','실제 보스 예고');
for (let i=0;i<60 && f.action;i++) fightTest.updateMon(f.m,.05);
check(lead.hp===88 && partner.hp===88,'실제 전투에서 두 생존자 각각 12% 상한');
