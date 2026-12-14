// jsc tools/v210i-default.js -- .
// v2.10i 콤보가 기본: 새 게임·옛 저장은 콤보로 열리고, 끈 사람만 꺼진 채 저장된다. 탈출 튜토리얼 8장면을 콤보로 끝까지, 파란 물약 없이.
const root=arguments[0]||'.';
load(root+'/tools/headless-engine.js');
const G=GAME,H=HordeTrial,CB=DATA.TWO_BUTTON.combo,send=(type,fields)=>G.dispatch({type,...fields});
let assertions=0;
function check(ok,msg){if(!ok)throw Error('FAIL: '+msg);assertions++;}
check(CB.defaultOn===true,'기본값 표');
for(const cls of ['knight','crossbow','wizard']){
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');
  engineStart(cls,'male',{race:'human',selection:true,skipPrologue:false,seed:210});
  let finishers=0,potions=0,blueSeen=0,hints=new Set();
  for(let scene=1;scene<=8;scene++){
    let w=G.S.world,h=w.horde,p=w.localActor;
    check(h.escape.scene===scene && H.twoActive(p,w) && H.comboOn(p),cls+' 장면 '+scene+' 콤보로 진행');
    hints.add(G.escapeGoal(h));
    if(scene===2){
      const hp=p.hp=Math.max(1,Math.round(p.maxhp*.4)),red=p.inv.red;
      send('twoPress',{color:'red',phase:'tap'});
      check(p.hp<=hp && p.inv.red===red,'기본 공격은 회복도 물약도 없음');
      check(send('twoPress',{color:'red',phase:'potion'}) && p.hp>hp && p.inv.red===red-1,'가운데 물약 단추로 회복');
    }
    for(let step=0;w.horde===h && step<8000;step++){
      if(!h.building){
        const target=G.escapeTarget(p,w);
        if(target)send('twoPoint',{x:target.x,y:target.y});
        if(scene===4 && h.escape.rack && cls!=='knight' && step%50===0)send('fieldSkill',{key:'weapon'});
        if(h.active){
          const s=p.twoFight,blue=scene>=3 && (s?.comboN||0)>=2;
          if(send('twoPress',{color:blue?'blue':'red',phase:'tap'}) && blue && s.lastFinisher)finishers++;
          if(p.hp<p.maxhp*.5 && send('twoPress',{color:'red',phase:'potion'}))potions++;
        }
      }
      G.update(.1);
      if(step%20===19 && w.horde===h && h.active){H.twoState?.(p,w);blueSeen=Math.max(blueSeen,p.inv.blue||0);}
    }
    check(w.horde!==h,cls+' 진행 멈춤 '+JSON.stringify([scene,p.x|0,p.y|0,h.waveIndex,h.active,p.hp,p.inv.red]));
  }
  let p=G.S.p;
  check(G.mapRegion==='home:spring_hollow' && p.twoOptions.combo===true,cls+' 고향 도착, 콤보 유지');
  check(blueSeen<=6,cls+' 싸우는 동안 파란 물약이 쌓이지 않음 '+blueSeen);
  check(finishers>3,cls+' 마무리를 실제로 씀 '+finishers);
  check([...hints].some(t=>t.includes('⚔ 기본')) && [...hints].some(t=>t.includes('💥 특수')) && ![...hints].some(t=>/빨강|파랑/.test(t)),cls+' 안내 글이 콤보 말로 '+[...hints].join(' | '));
  send('tidy');
  check(p.inv.blue===0 && p.inv.red===50,cls+' 한 번에 정리는 빨간 물약만 '+[p.inv.red,p.inv.blue]);
  // 저장 모양
  G.saveGame();
  const key=[...localStorage.data.keys()].find(k=>(localStorage.getItem(k)||'').includes('"twoOptions"'));
  const saved=JSON.parse(localStorage.getItem(key));
  const strip=(o,fn)=>{if(o&&typeof o==='object'){if(o.twoOptions)fn(o.twoOptions,o);for(const k in o)strip(o[k],fn);}};
  // 옛 저장: combo 칸이 없고 파란 물약을 들고 있음 → 콤보로 열리고 빨간 물약으로 바뀜
  const old=JSON.parse(JSON.stringify(saved));let reds=0;
  strip(old,(t,o)=>{delete t.combo;if(o.inv){o.inv.blue=9;reds=o.inv.red;}});
  localStorage.setItem(key,JSON.stringify(old));check(G.loadGame(),'옛 저장 불러오기');p=G.S.p;
  check(p.twoOptions.combo===true,cls+' 옛 저장은 콤보로 열림');
  // 건너뛰기 → 들판
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');
  engineStart(cls,'male',{race:'human',selection:true,skipPrologue:false,seed:210});
  check(send('escapeSkip'),'건너뛰기');p=G.S.p;let w=G.S.world;
  check(H.comboOn(p) && H.twoActive(p,w) && p.inv.blue===0 && p.inv.red===50,cls+' 건너뛰기 뒤 콤보·빨간 물약만 '+[p.inv.red,p.inv.blue]);
  p.inv.blue=9;const r0=p.inv.red;send('twoPress',{color:'red',phase:'tap'});G.update(.1);
  check(p.inv.blue===0 && p.inv.red===r0+9,cls+' 들고 있던 파란 물약은 빨간 물약으로 1:1');
  // v2.11b 파란 물약은 못 사고, 가마솥도 파랑으로 못 바꾸고, 번갈아 누르기 피버도 없다
  {const town=DATA.FIELD1.town,ox=p.x,oy=p.y,g=p.gold=5000;G.buy('blue',10);check(p.inv.blue===0 && p.gold===g,cls+' 콤보는 파란 물약을 못 삼');
   const s=p.twoFight;s.red=30;s.blue=CB.bluePer*3;
   for(let i=0;i<8;i++){send('twoPress',{color:i%2?'blue':'red',phase:'tap'});G.update(.3);}
   check(!(s.fever>w.t),cls+' 콤보에는 번갈아 누르기 피버 없음');}
  check(send('twoOption',{key:'combo'}) && p.twoOptions.combo===false,'콤보 끄기');
  G.saveGame();check(G.loadGame() && G.S.p.twoOptions.combo===false && !H.comboOn(G.S.p),cls+' 끈 것은 저장돼 유지');
  check(send('twoOption',{key:'combo'}) && G.S.p.twoOptions.combo===true,'다시 켜기');
  print(cls+' 통과 · 마무리 '+finishers+'회 · 물약 '+potions+'병');
}
print('PASS v2.10i 콤보 기본 전환 검사 통과 (단언 '+assertions+'개)');
