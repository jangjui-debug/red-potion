window.__errs=window.__errs||[];const S=GAME.S;const lvT={};let shopCd=0,pots5=null,deaths=0,trips=0,dry=0,shopping=false,minRed=1e9;
for(let i=0;i<18000;i++){const p=S.p;
 if(!shopping&&S.t>shopCd&&p.gold>=60&&(p.inv.red<15||(p.cls==='archer'&&p.arrows<40))){shopping=true;trips++;}
 if(shopping){p.target=null;p.moveTo={x:4.5,y:4.5};
  if(GAME.inTown(p.x,p.y)){GAME.sellLoot();if(p.cls==='archer')for(let k=0;k<5;k++)GAME.buy('arrows',100);for(let k=0;k<6;k++)if(p.gold>400||p.inv.red<60)GAME.buy('red',Math.min(50,Math.floor(p.gold/4)));for(let k=0;k<2;k++)GAME.buy('orange',10);if(p.cls==='mage')GAME.buy('blue',10);shopping=false;p.moveTo=null;shopCd=S.t+60;}}
 else if(!p.target){let b=null,bd=1e9;for(const m of S.mons){if(m.dead)continue;const d=Math.hypot(m.x-p.x,m.y-p.y);if(d<bd){bd=d;b=m;}}p.target=b;}
 const h=p.hp/p.maxhp;if(h<0.3){if(!GAME.drink('orange'))GAME.drink('red');}else if(h<0.5)GAME.drink('red');
 if(p.inv.red===0&&p.inv.orange===0)dry++;
 if(!shopping&&p.cls!=='knight'&&(p.cls!=='mage'||S.skels.length<2))GAME.useSkill();
 if(p.cls==='mage'&&p.mp<24&&S.skels.length<2)GAME.drink('blue');
 if(p.dead){deaths++;GAME.respawn();shopping=false;}
 GAME.update(0.05);if(!lvT[p.lv])lvT[p.lv]=(S.t/60).toFixed(1);if(i==6000)pots5=p.potsUsed;}
const p=S.p;window.__errs.push({cls:p.cls,lvT,kills:p.kills,pots5,potsAll:p.potsUsed,deaths,trips,drySec:(dry*0.05)|0,gold:p.gold,red:p.inv.red,wt:+GAME.weight().toFixed(1)})
