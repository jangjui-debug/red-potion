#!/usr/bin/env python3
"""물량 시험장 손질(Claude 2026-12-06): 범위 세기 단추, 되받아치기 간격, 기술 이름 외침,
도발 표시, 방패 그림. 사용: python3 patch_arena_aoe_callout.py game  (여러 번 돌려도 같다)"""
import sys,io
root=sys.argv[1]
def patch(path,pairs,mark):
    s=io.open(root+'/'+path,encoding='utf-8').read()
    if mark in s: print('already',path); return
    for a,b in pairs:
        assert s.count(a)==1,(path,a[:50],s.count(a))
        s=s.replace(a,b)
    io.open(root+'/'+path,'w',encoding='utf-8').write(s); print('patched',path)

patch('js/horde.js',[
 ("comboBonus:.3,", "aoe:[1,.7,.5],calloutTime:1.2,allySkillNames:{rain:'화살비',ice:'얼음 고리',meteor:'유성'},comboBonus:.3,"),
 ("counterHits:10,", "counterHits:10,counterGap:4,"),
 ("party:0,weapon:0};", "party:0,weapon:0,aoe:2};"),
 ("party:C.partySizes,weapon:C.weapons};", "party:C.partySizes,weapon:C.weapons,aoe:C.aoe};\n  const aoeScale=w=>w.horde?C.aoe[w.horde.settings.aoe ?? 0]:1;\n  const callout=(a,w,text)=>{a.callout={text,until:w.t+C.calloutTime};};"),
 ("s.weapon===2 && p.shieldHits>=C.shield.counterHits;\n    if(counter) p.shieldHits-=C.shield.counterHits;",
  "s.weapon===2 && p.shieldHits>=C.shield.counterHits && w.t>=(p.counterAt || 0);\n    if(counter) {p.shieldHits=0;p.counterAt=w.t+C.shield.counterGap;callout(p,w,'되받아치기');}"),
 ("const share=attack.counter?C.shield.counterDamage:finish?C.finishDamage:i?(rule?.[2] ?? C.split):1;",
  "const share=attack.counter?C.shield.counterDamage*aoeScale(w):finish?C.finishDamage*aoeScale(w):i?(rule?.[2] ?? C.split):1;"),
 ("value*=C.shield.taken;p.shieldHits=(p.shieldHits || 0)+1;", "value*=C.shield.taken;p.shieldHits=Math.min(C.shield.counterHits,(p.shieldHits || 0)+1);"),
 ("atk*a.role.dmg*(i ? .6 : 1)", "atk*a.role.dmg*(i ? .6*(a.role.area?aoeScale(w):1) : 1)"),
 ("    let total=0;\n    for(const m of foes) {", "    let total=0;share*=aoeScale(w);\n    for(const m of foes) {"),
 ("h.skillReady[slot]=w.t+C.cooldowns[slot];\n    const weapon=h.settings.weapon,", "h.skillReady[slot]=w.t+C.cooldowns[slot];\n    callout(p,w,C.skillNames[h.settings.weapon][slot]);\n    const weapon=h.settings.weapon,"),
 ("a.rainAt=w.t+b.rainCd;", "a.rainAt=w.t+b.rainCd;callout(a,w,C.allySkillNames.rain);"),
 ("a.iceAt=w.t+b.iceCd;", "a.iceAt=w.t+b.iceCd;callout(a,w,C.allySkillNames.ice);"),
 ("a.meteorAt=w.t+b.meteorCd;", "a.meteorAt=w.t+b.meteorCd;callout(a,w,C.allySkillNames.meteor);"),
 ("if(k==='weapon') {p.shieldHits=0;p.rageUntil=0;}", "if(k==='weapon') {p.shieldHits=0;p.rageUntil=0;p.counterAt=0;}"),
],'aoeScale')

SHIELD = r'''  // 시험장 방패(Claude 2026-12-06): 방패 그림이 따로 없어 주인공 위에 방패를 그려 얹는다. 보는 쪽 앞에 든다.
  function trialShieldAim(a) {
    const sx=a.aimX-a.aimY,sy=(a.aimX+a.aimY)/2,d=Math.hypot(sx,sy)||1;
    return [sx/d,sy/d];
  }
  function drawTrialShield(x,y,ux,uy) {
    const wide=Math.abs(ux)<.75,half=wide?[4,5,5,5,5,5,5,5,4,4,3,2,1]:[2,3,3,3,3,3,3,3,3,2,2,1,1];
    const cxs=Math.round(x+ux*(wide?6:8)),top=Math.round(y-24+uy*4);
    cx.fillStyle='#17203a';
    for(let i=-1;i<=half.length;i++) {const hw=half[Math.max(0,Math.min(half.length-1,i))]+1;cx.fillRect(cxs-hw,top+i,hw*2+1,1);}
    half.forEach((hw,i)=>{cx.fillStyle=i<1?'#e9f1fb':'#5b82d6';cx.fillRect(cxs-hw,top+i,hw*2+1,1);cx.fillStyle='#e9f1fb';cx.fillRect(cxs-hw,top+i,1,1);cx.fillStyle='#3b5aa8';cx.fillRect(cxs+hw,top+i,1,1);});
    cx.fillStyle='#f3cf63';cx.fillRect(cxs,top+2,1,8);cx.fillRect(cxs-(wide?3:1),top+4,wide?7:3,1);
  }
'''
patch('js/game.js',[
 ("  function drawHordeMob(m,p,w,x,y,heroX,heroY) {", SHIELD+"  function drawHordeMob(m,p,w,x,y,heroX,heroY) {"),
 ("    if(m.elite) {\n      cx.fillStyle='#26332d';cx.fillRect(x-16,y-55,32,5);",
  "    if(w.horde && !m.dead && m.tauntUntil>w.t) {\n      // 도발당함: 머리 위 주황 느낌표(빨강은 쓰지 않는다).\n      const ty=y-(m.elite?70:34);\n      cx.fillStyle='#2a1c0c';cx.fillRect(x-3,ty-1,5,11);cx.fillStyle='#ffb04a';cx.fillRect(x-2,ty,3,5);cx.fillRect(x-2,ty+7,3,2);\n    }\n    if(m.elite) {\n      cx.fillStyle='#26332d';cx.fillRect(x-16,y-55,32,5);"),
 ("    const visible=[p];\n    for(const m of w.monsters) {\n      const [x,y]=toScreen(m.x,m.y);",
  "    if(p.tauntingUntil>w.t) {\n      // 도발이 도는 동안 범위를 주황 고리로 보여 준다.\n      const [sx,sy]=toScreen(p.x,p.y),radius=C.shield.tauntRadius*32*Math.SQRT2*(1-.04*(Math.floor(w.t*6)%2));\n      pixelRing(sx,sy,radius,radius/2,'#ffb04a');pixelRing(sx,sy,14,7,'#ffb04a');\n    }\n    const visible=[p];\n    for(const m of w.monsters) {\n      const [x,y]=toScreen(m.x,m.y);"),
 ("        const pose=heroSpritePose(model,w.t,false),key=model.c.sprite;\n        const finish=p.trialFinisher && p.attackT>0;",
  "        const shieldAim=p.cls==='knight' && h.settings.weapon===2 && trialShieldAim(p);\n        if(shieldAim && shieldAim[1]<-.3) drawTrialShield(x,y,...shieldAim);\n        const pose=heroSpritePose(model,w.t,false),key=model.c.sprite;\n        const finish=p.trialFinisher && p.attackT>0;"),
 ("          cx.fillStyle='#9bddff';cx.beginPath();cx.moveTo(x+7,y-6);cx.lineTo(x+16,y-6);\n          cx.lineTo(x+15,y);cx.lineTo(x+11,y+4);cx.lineTo(x+7,y);cx.closePath();cx.fill();",
  "          if(shieldAim[1]>=-.3) drawTrialShield(x,y,...shieldAim);"),
 ("    if(h.comboUntil>w.t) label(p.x,p.y,76,'연계!','#ffe69b');",
  "    if(h.comboUntil>w.t) label(p.x,p.y,76,'연계!','#ffe69b');\n    for(const a of [p,...h.party]) if(a.callout?.until>w.t) label(a.x,a.y,62,a.callout.text+'!',a.ally?'#bfe6ff':'#fff1a8');"),
],'drawTrialShield')
patch('index.html',[
 ('<button data-key="front"></button></div>','<button data-key="front"></button><button data-key="aoe"></button></div>'),
],'data-key="aoe"')
patch('js/horde_ui.js',[
 ("front:'동시 공격 '+C.front[s.front],","front:'동시 공격 '+C.front[s.front],aoe:'범위 세기 '+Math.round(C.aoe[s.aoe ?? 0]*100)+'%',"),
],"aoe:'범위")
