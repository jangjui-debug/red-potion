// v2.48t 막혀서 찾은 길은 끝까지 따라간다: 철벽령 성벽 띠 앞 막힘 8곳에서 주인공이 돌아서 도착하는지
const root=arguments[0]||'.';
load(root + '/tools/headless-engine.js'); globalThis.location = { search: '' }; load(root + '/js/dev.js');
Math.random = rng(7); GAME.newGame('knight');
const gj=readFile(root+'/js/game.js'); if(!/const heldRoute = e === world\.localActor && e\.path\?\.length && e\.pathKey === tk/.test(gj)) throw Error('heldRoute 없음');
const pts=[[29,135,9,153],[145,25,131,9],[114,149,99,135],[60,135,81,153],[91,345,63,369],[217,412,225,405],[284,241,279,239],[347,223,333,207]];
DEV_PANEL.goRegion('iron_ridge'); for(let i=0;i<5;i++) GAME.update(1/30);
const S=GAME.S; S.mons.length=0; let n=0;
for (const [ax,ay,bx,by] of pts) {
  const p=S.world.localActor; p.x=ax+.5;p.y=ay+.5;p.path=null;p.target=null;p.hp=p.maxHp=1e6; p.moveTo={x:bx+.5,y:by+.5};
  let t=0; for(;t<40*30;t++){ GAME.update(1/30); S.mons.length=0; if(Math.hypot(p.x-bx-.5,p.y-by-.5)<1.2) break; if(!p.moveTo&&!p.path) p.moveTo={x:bx+.5,y:by+.5}; }
  if (t>=1200) throw Error('('+ax+','+ay+')->('+bx+','+by+') 40초 안에 못 닿음, 지금 ('+p.x.toFixed(1)+','+p.y.toFixed(1)+')'); n++;
}
print('v248t 통과 · 8곳 모두 도착('+n+')');