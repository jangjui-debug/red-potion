#!/usr/bin/env python3
"""노트 39(사용자 결정 2026-12-07): 가방 속 여분 장비에 무게 + 마을 상점 '한 번에 정리' 단추. 사용: python3 patch_bag_tidy.py game (여러 번 돌려도 같다)"""
import sys,pathlib
g=pathlib.Path(sys.argv[1])
# v1.85에서 코덱스가 이 주변을 다시 썼다(기능은 유지, 값은 patch_gear_tune가 바꿈). 이미 들어가 있으면 통째로 건너뛴다.
if 'bagWeights' in (g/'js/data.js').read_text() and 'tidyTarget' in (g/'js/ui.js').read_text() and 'function tidyUp' in (g/'js/game.js').read_text(): print('bag_tidy already');sys.exit()
def sub(path,pairs):
    s=path.read_text();n=0
    for a,b in pairs:
        if b in s: continue
        if a not in s: sys.exit('못 찾음: '+path.name+' :: '+a[:60])
        s=s.replace(a,b,1);n+=1
    path.write_text(s);print(path.name,'patched' if n else 'already')
sub(g/'js/data.js',[
 ("  weaponKinds:['greatsword','spear','sword'],",
  "  weaponKinds:['greatsword','spear','sword'],\n  // 가방 속 여분 장비의 무게(착용한 것은 0). 노트 39\n  bagWeights:{greatsword:4,spear:3.5,sword:2.5,shield:3,armor:5,belt:.5}, tidyRed:{base:50,step:10,min:10,max:300},"),
])
sub(g/'js/game.js',[
 ("    for (const k in D.LOOT) w += p.inv[k] * D.LOOT[k].w;\n    return w;\n  }",
  "    for (const k in D.LOOT) w += p.inv[k] * D.LOOT[k].w;\n    if (Array.isArray(p.gearBag)) for (const it of p.gearBag) w += D.KNIGHT_GEAR.bagWeights[it.kind] || 0; // 여분 장비 무게(노트 39)\n    return w;\n  }"),
 ("  function sellLoot() {",
  "  // 한 번에 정리(노트 39): 전리품을 팔고 빨간 물약을 정해 둔 수까지 채운다. 목표 병수는 기기에 기억한다.\n  function tidyTarget(delta=0) {\n    const R=D.KNIGHT_GEAR.tidyRed;let n=R.base;\n    try {const v=Number(localStorage.getItem('redpotion.tidyRed'));if(v) n=v;} catch {}\n    n=Math.max(R.min,Math.min(R.max,n+delta*R.step));\n    if(delta) try {localStorage.setItem('redpotion.tidyRed',n);} catch {}\n    return n;\n  }\n  function tidyUp() {\n    if (!facilityOpen('shop', false) && !facilityOpen('stall')) return;\n    const p = S.p;\n    if (!inTown(p.x, p.y)) { say('상점은 마을 안에서만 열린다.', 'bad'); return; }\n    const before=p.gold,had=p.inv.red;\n    const keep = { jelly: 0, fang: 0 };\n    for (const k in D.ALCHEMY) { const c = D.ALCHEMY[k].cost[p.up[k]]; if (c) for (const m in keep) keep[m] += c[m] || 0; }\n    let sold = 0;\n    for (const k in D.LOOT) { const n = Math.max(0, p.inv[k] - (keep[k] || 0)); sold += n * D.LOOT[k].price; p.inv[k] -= n; }\n    p.gold += sold;\n    let need=tidyTarget()-p.inv.red;\n    while(need>0) {\n      const n=need>=50?50:need,price=potPrice('red',n);\n      if(p.gold<price || weight()+D.POTIONS.red.w*n>carryMax()) break;\n      p.gold-=price;p.inv.red+=n;need-=n;\n    }\n    const bought=p.inv.red-had;\n    if(!sold && !bought) say(need>0?'골드나 가방 자리가 모자라 물약을 채우지 못했다.':'정리할 것이 없다.','dim');\n    else say(`정리 끝: 전리품 ${sold}골드 · 빨간 물약 +${bought}병`+(need>0?` (${need}병은 못 채움)`:''),'gold');\n    if(sold || bought) SFX.coin();\n    UI.dirty = true;\n  }\n  function sellLoot() {"),
 ("    buy, sellLoot, weight,","    buy, sellLoot, tidyUp, tidyTarget, weight,"),
])
sub(g/'index.html',[
 ('          <button id="sell" class="sell-btn"><span>전리품 팔기 (강화 재료는 남김)</span></button>',
  '          <button id="sell" class="sell-btn"><span>전리품 팔기 (강화 재료는 남김)</span></button>\n          <div id="tidy-row" style="display:flex;gap:4px;margin-top:4px"><button id="tidy" class="sell-btn" style="flex:1;min-height:44px"><span>한 번에 정리 (전리품 팔고 빨간 물약 50병까지)</span></button><button id="tidy-less" class="sell-btn" style="width:44px;min-height:44px" aria-label="채울 물약 줄이기"><span>−</span></button><button id="tidy-more" class="sell-btn" style="width:44px;min-height:44px" aria-label="채울 물약 늘리기"><span>+</span></button></div>'),
])
sub(g/'js/ui.js',[
 ("      if (e.target.closest('#sell')) G.sellLoot();",
  "      if (e.target.closest('#sell')) G.sellLoot();\n      // 한 번에 정리(노트 39)\n      const tidyLabel=n=>{const b=document.querySelector('#tidy span');if(b) b.textContent='한 번에 정리 (전리품 팔고 빨간 물약 '+n+'병까지)';};\n      if (e.target.closest('#tidy')) {G.tidyUp();tidyLabel(G.tidyTarget());}\n      else if (e.target.closest('#tidy-less')) tidyLabel(G.tidyTarget(-1));\n      else if (e.target.closest('#tidy-more')) tidyLabel(G.tidyTarget(1));"),
])
