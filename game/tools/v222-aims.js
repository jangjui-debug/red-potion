globalThis.RP_OLD_DUNGEONS=true;   // v2.53a 40부 전 작은 판(3층·옛 모양)을 그대로 검사한다 — 새 판은 v252a~v253b
// v2.22f 자동 사냥 목적: 돈·희귀템·주문서는 분지 던전 끝까지(채비 뒤 둥지 입구로 걸어가 들어감 · v2.29g), 성 방어는 침공·넘침 몹부터,
//   다른 땅에서 분지 전용 목적이면 레벨업으로. 넘침(둥지 홍수) 몹도 두 단추 대상.
var keepFieldFeel=true;const root='.',dt=1/30;load('./tools/party-engine.js');
function fresh2(cls,land,lv){localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(331);
  G.newGame(cls,'male',{race:'human',twoPrologue:true,skipPrologue:true});const p=G.S.p;if(p.prologue)p.prologue.done=true;
  p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true,auto:false};p.lv=lv;G.applyGearBench('normal',lv,p);p._statDirty=true;F.refreshStats(p);p.hp=p.maxhp;p.gold=3000;p.inv.red=60;
  if(land!=='basin'){Object.assign(p.regions[land],{open:true,arrived:true,campFound:true});G.dev.moveRegion(land,false,true,D.WORLD_REGIONS[land].camp);}
  else if(p.regions.basin)p.regions.basin.campFound=true;
  for(let i=0;i<10;i++)G.update(dt);return p;}
function scrolls(p){let n=(p.mats.weapon|0)+(p.mats.armor|0);for(const e of p.vault.slots||[])if(e.id==='matWeapon'||e.id==='matArmor')n+=e.n|0;return n;}
const go=(p,aim,sec)=>{check(G.dispatch({type:'autoHunt',op:'start',route:'sweep',homeRed:5,aim}),aim+' 시작');for(let i=0;i<30*sec;i++){G.update(dt);p.gearEvents&&p.gearEvents.splice(0);}};

let p=fresh2('knight','basin',14);go(p,'gold',90);   // v2.29g 둥지 입구까지 걸어가서 들어감
check(p.autoHunt.aim==='gold' && p.autoHunt.route==='cave3' && !!G.S.world.horde?.cave,'돈: 분지 던전으로');
for(let i=0;i<30*60*5;i++){G.update(dt);p.gearEvents&&p.gearEvents.splice(0);}
const s1=G.autoHuntSummary(p);check(s1.trips>=1 && s1.gold>800,'돈: 던전 돌고 채비 '+s1.text);

// v2.29g 분지 던전도 둥지 입구로 걸어간다: 심층은 북쪽 묘지 입구, '자동'은 동쪽 동굴 입구
{const q=fresh2('knight','basin',14),E=k=>D.FIELD1.entrances.find(e=>e.key===k).approach;
 check(G.dispatch({type:'autoHunt',op:'start',route:'sweep',homeRed:5,aim:'deep'}) && q.autoHunt.cave.entry.x===E('crypt')[0] && q.autoHunt.cave.entry.y===E('crypt')[1],'심층: 묘지 입구로 '+JSON.stringify(q.autoHunt.cave.entry));
 const x0=q.x,y0=q.y;for(let i=0;i<30*5;i++)G.update(dt);check(!G.S.world.horde?.cave && Math.hypot(q.x-x0,q.y-y0)>3,'심층: 바로 안 들어가고 걸어감');}
p=fresh2('knight','basin',14);const sc0=scrolls(p);go(p,'scroll',60*5);
const s2=G.autoHuntSummary(p);check(s2.made>0 && scrolls(p)-sc0===s2.scrolls && s2.scrolls>s2.made,'주문서: 연성·구매 + 던전 드랍 '+s2.text);
check(p.gold<=D.AUTO_HUNT.scrollKeep+200,'주문서: 남길 골드 위로는 주문서로 '+Math.round(p.gold));

p=fresh2('knight','basin',14);go(p,'rare',60*8);
const s3=G.autoHuntSummary(p);check(s3.kept>0 && p.vault.slots.some(e=>e.k==='gear' && e.item?.grade),'희귀템: 좋은 장비는 금고에 '+s3.text);
check(p.gearBag.length<D.KNIGHT_GEAR.capacity,'희귀템: 장비 가방이 넘치지 않음 '+p.gearBag.length);

p=fresh2('wizard','basin',14);go(p,'rare',90);check(!!G.S.world.horde?.cave,'마법사도 던전 목적');

p=fresh2('knight','steppe',15);check(G.dispatch({type:'autoHunt',op:'start',route:'sweep',homeRed:5,aim:'gold'}),'대초원 돈 시작');
check(p.autoHunt.aim==='xp' && p.autoHunt.route==='sweep','분지 밖: 레벨업으로');

p=fresh2('knight','basin',16);go(p,'defend',60*8);
check(p.autoHunt.aim==='defend' && p.kills>150,'성 방어: 침공·넘침 몹 처치 '+p.kills);
// v2.22g 안전 장치: 10분에 3번 쓰러지면 한 단계 쉽게
p=fresh2('knight','taiga',17);for(const r of ['steppe','canyon'])Object.assign(p.regions[r],{open:true,arrived:true,campFound:true});
check(G.dispatch({type:'autoHunt',op:'start',route:'village',homeRed:5,aim:'xp'}),'타이가 시작');
for(let down=0;down<D.AUTO_HUNT.safety.deaths;down++){
  F.hurtPlayer(1e7);
  check(p.dead,'안전 장치용 쓰러짐 '+down);
  for(let i=0;i<30*20;i++)G.update(dt);
}
check(p.autoHunt.on && (p.autoHunt.stats.fallbacks||[]).length>=1 && p.autoHunt.route==='sweep','안전 장치: 내려감 '+(p.autoHunt.stats.fallbacks||[]).join(' → '));
check(G.autoHuntSummary(p).fallback && G.autoHuntSummary(p).text.includes('⚠'),'요약에 안전 장치 표시');
// v2.22g 재료 모으기: 가장 모자란 방향 무리
p=fresh2('knight','basin',14);p.inv.east=30;p.inv.west=30;p.inv.south=30;go(p,'mats',60*4);
check(p.autoHunt.side==='north' && (p.inv.north|0)+((p.vault.slots.find(e=>e.id==='north')||{}).n|0)>0,'재료: 북쪽(뼛조각) 무리 '+p.autoHunt.side+' '+(p.inv.north|0));
// v2.22g 땅 보스는 두 단추로 맞고 쓰러진다(전에는 피해 0)
p=fresh2('knight','steppe',20);p.inv.red=150;p.twoOptions.auto=true;const B=D.STEPPE_CHIEF;p.x=B.gate[0]+.3;p.y=B.gate[1];
let started=false,ended=false;for(let i=0;i<30*120;i++){G.update(dt);if(G.S.steppeFight)started=true;else if(started){ended=true;break;}}
check(started && ended && !p.dead && p.regions.steppe.bossFirst,'두 단추로 대초원 족장 처치');
// v2.22g 정예·보스: 보스 관문으로 간다
p=fresh2('knight','steppe',22);p.inv.red=150;check(G.dispatch({type:'autoHunt',op:'start',route:'sweep',homeRed:5,aim:'boss'}),'정예·보스 시작');
for(let i=0;i<30*20;i++)G.update(dt);check(p.autoHunt.bossTrip===true,'보스 관문으로 출발');
// v2.22j 남쪽 굴(둥지 미로): 둥지부터 부수고 2층으로
p=fresh2('knight','basin',14);G.dispatch({type:'caveEnter',dungeon:'den'});G.dispatch({type:'autoHunt',op:'start',route:'cave3',homeRed:5});
let denFloor=1;for(let i=0;i<30*150&&denFloor<2;i++){G.update(dt);denFloor=G.S.world.horde?.cave?.floor||denFloor;}
check(denFloor>=2,'남쪽 굴 1층 둥지 부수고 2층');
print('v2.22f 자동 사냥 목적 통과');
