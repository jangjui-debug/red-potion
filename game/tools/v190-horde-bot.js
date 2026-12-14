// jsc tools/v190-horde-bot.js -- . [cave|mine|crypt] [weapon 0..2] [runs]
const root=arguments[0]||'.',dungeons=arguments[1]?[arguments[1]]:['cave','mine','crypt'];
const weapons=arguments[2]==null?[0,1,2]:[Number(arguments[2])],runs=Number(arguments[3]||10);
load(root+'/tools/party-engine.js');
const cmd=(type,opts={})=>G.dispatch({type,...opts});
function setup(seed,weapon,dungeon){
  G.newGame('knight',null,{seed});const w=G.S.world,p=w.localActor;
  Object.assign(p,{lv:5,autoPot:false,autoSwing:true,fieldWeapon:weapon,haul:{cart:{red:250,capacity:250}}});p.inv.red=150;
  p.gear.weapon=KnightGear.item(p,D.KNIGHT_GEAR.weaponKinds[weapon]);
  p.gear.shield=weapon===2?KnightGear.item(p,'shield'):null;F.refreshStats(p);
  p.hp=p.maxhp=G.dev.statsFor('knight',5).hp;
  const speed=G.speedTier('knight',5);p.aspd=speed.aspd;p.speedTier=speed.tier;
  check(cmd('caveEnter',{forceShape:'strip',seed,shuffle:true,dungeon}),'enter');return {w,p,c:w.horde.cave};
}
load(root+'/tools/horde-expedition-bot.js');
for(const dungeon of dungeons)for(const weapon of weapons)for(let i=0;i<runs;i++)
  print(JSON.stringify(driveHordeExpedition(setup(18900+i,weapon,dungeon),18900+i,weapon,dungeon)));
