// v2.22 쓰러진 뒤: 깨어난 곳에서 루팅템 맡기고 창고 골드 꺼내 물약 채운 뒤 다시 사냥(들판 야영지 상인)
var keepFieldFeel=true;const root='.',dt=1/60;load('./tools/party-engine.js');
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(5);
G.newGame('knight','male',{race:'human',twoPrologue:true,skipPrologue:true});const p=G.S.p;
for(let i=0;i<30;i++)G.update(dt);
p.lv=20;p.gold=5000;
for(const r of ['steppe'])Object.assign(p.regions[r],{open:true,arrived:true,campFound:true});
G.dev.moveRegion('steppe',false,true,D.WORLD_REGIONS.steppe.camp);for(let i=0;i<30;i++)G.update(dt);
print('land',D.worldRegion(G.S.region).id);
check(G.dispatch({type:'autoHunt',op:'start',route:'sweep',homeRed:5}),'start');
for(let i=0;i<60*20;i++)G.update(dt);
p.inv.jelly=(p.inv.jelly||0)+5;
F.hurtPlayer?F.hurtPlayer(99999):(p.hp=0);
let wasDead=false;for(let i=0;i<60*60;i++){G.update(dt);if(p.dead)wasDead=true;if(wasDead&&p.autoHunt.phase==='hunt'&&!p.dead)break;}
check(wasDead && p.autoHunt.on && p.autoHunt.phase==='hunt' && D.worldRegion(G.S.region).id==='steppe','쓰러진 뒤 다시 사냥');
check(p.vault.slots.some(e=>e.id==='jelly') && p.inv.red>=100 && p.autoHunt.stats.bought>50,'루팅템 맡기고 물약 채움 '+p.inv.red);
check(p.gold<=D.AUTO_HUNT.keepGold+1 && p.vault.gold>0,'남은 골드는 창고');
print('wasDead',wasDead,'land',D.worldRegion(G.S.region).id,'phase',p.autoHunt.phase,'on',p.autoHunt.on,'why',p.autoHunt.why||'', 'deaths',p.autoHunt.stats.deaths,'coach',p.autoHunt.stats.coach,'vault',JSON.stringify(p.vault.slots).slice(0,120),'red',p.inv.red,'bought',p.autoHunt.stats.bought,'trips',p.autoHunt.stats.trips,'gold',p.gold,'vaultGold',p.vault.gold,'spent',p.autoHunt.stats.spent,'stored',p.autoHunt.stats.stored);
print('v2.22 쓰러진 뒤 채비 통과');
