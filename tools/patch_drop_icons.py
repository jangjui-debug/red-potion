#!/usr/bin/env python3
"""드랍 구분: 물량 굴 전리품을 종류별 그림으로, 주문서·장비는 반짝이 고리와 이름표로.
바닥 연마석도 뼈 그림 대신 제 그림으로. 여러 번 돌려도 안전."""
import sys, pathlib

root = pathlib.Path(sys.argv[1])
# v1.88부터 코덱스가 이 함수들을 등급 표시로 넓혔다. 이미 있으면 아무것도 하지 않는다(중복 삽입 방지).
if 'function drawCaveMark' in (root/'js/game.js').read_text():
    print('already: v1.88 이후 본체에 포함'); sys.exit(0)
done = 0

def sub(path, old, new, label):
    global done
    f = root / path
    s = f.read_text()
    if new in s:
        print('already:', label); return
    if old not in s:
        print('못 찾음:', label); return
    f.write_text(s.replace(old, new, 1)); done += 1
    print('OK:', label)

# 1. 표식에 종류·태어난 때를 남기고, 좋은 것일수록 오래 보이게
sub('js/horde_cave.js',
    "b.gold+=gold;b.east+=quantity(d.material || 0,w);",
    "const material=quantity(d.material || 0,w);b.gold+=gold;b.east+=material;",
    'cave material count')
sub('js/horde_cave.js',
    "c.marks.push({x:at.x,y:at.y,type,gold,scroll,gear,until:w.t+(type==='boss'?3:gear || scroll?1.4:.5)});",
    "c.marks.push({x:at.x,y:at.y,type,gold,scroll,gear,material,gearKind:gear?b.gear[b.gear.length-1]:null,born:w.t,\n"
    "      until:w.t+(type==='boss'?3:gear?2.8:scroll?2:material?1.3:.7)});",
    'cave mark fields')

# 2. 그리기
OLD = """    for(const m of c.marks){
      if(m.scroll || m.gear){
        prop('maze/cave/loot_pile',m.x,m.y);
        if(m.scroll) glow(m.x,m.y,16,'#fff2a5');
        if(m.gear) glow(m.x,m.y,22,'#a8eaff');
      }
      if(m.type==='boss'){
        const radius=20+60*(1-(m.until-w.t)/3);
        glow(m.x,m.y,radius,'#ffe7a1');
      }
      const [x,y]=toScreen(m.x,m.y);cx.fillStyle='#ffe4a1';cx.fillText('+'+m.gold,x,y-9);
    }
"""
NEW = """    for(const m of c.marks) drawCaveMark(m,w);
"""
sub('js/game.js', OLD, NEW, 'cave mark loop')

FUNC = """  // 드랍 구분: 골드·재료·주문서·장비를 서로 다른 그림으로. 붉은색은 쓰지 않는다.
  function dropIcon(kind,x,y) {
    const r=(c,a,b,w,h)=>{cx.fillStyle=c;cx.fillRect(Math.round(x+a),Math.round(y+b),w,h);};
    if(kind==='gold') { r('#8a5a1c',-4,-3,8,4); r('#f2c04a',-3,-5,7,4); r('#fff3b0',-2,-5,3,1); }
    else if(kind==='material') { r('#2d6f68',-1,-9,3,9); r('#8fe0cf',-3,-7,6,5); r('#e4fff6',-1,-8,2,5); r('#2d6f68',0,-1,1,3); }
    else if(kind==='scroll') { r('#7a5a2c',-6,-7,12,8); r('#f6e7b8',-5,-6,10,6); r('#b98a4a',-6,-7,2,8); r('#b98a4a',4,-7,2,8); r('#5fa8ff',-1,-5,3,4); r('#d6ecff',0,-4,1,1); }
    else if(kind==='stone') { r('#3d5a78',-4,-6,8,6); r('#9fd0f2',-3,-7,6,6); r('#eaf8ff',-2,-6,2,2); }
    else if(kind==='shield') { r('#2c5d78',-6,-12,12,11); r('#9bdcff',-5,-11,10,8); r('#9bdcff',-3,-3,6,2); r('#eefaff',-4,-10,3,4); r('#d8b25a',-1,-9,2,7); }
    else if(kind==='armor') { r('#2c5d78',-7,-12,14,12); r('#9bdcff',-6,-11,4,4); r('#9bdcff',2,-11,4,4); r('#9bdcff',-4,-9,8,8); r('#eefaff',-3,-8,2,5); r('#d8b25a',-4,-3,8,1); }
    else { // 무기: 비스듬한 날 + 금빛 손잡이
      const long=kind==='greatsword'?13:kind==='spear'?15:10;
      for(let i=0;i<long;i++) { r('#2c5d78',i-5,-2-i,3,3); }
      for(let i=0;i<long;i++) { r(kind==='spear' && i<long-4?'#c9a86a':'#dff6ff',i-4,-2-i,2,2); }
      if(kind!=='spear') { r('#d8b25a',-7,-3,5,2); r('#d8b25a',-6,-1,2,3); }
    }
  }
  function dropTwinkle(x,y,size,color) {
    cx.fillStyle=color; cx.fillRect(Math.round(x-size),Math.round(y),size*2+1,1); cx.fillRect(Math.round(x),Math.round(y-size),1,size*2+1);
    cx.fillStyle='#ffffff'; cx.fillRect(Math.round(x),Math.round(y),1,1);
  }
  function dropLabel(text,x,y,color) {
    cx.fillStyle='rgba(20,18,26,.85)';
    for(const [a,b] of [[-1,0],[1,0],[0,-1],[0,1]]) cx.fillText(text,x+a,y+b);
    cx.fillStyle=color; cx.fillText(text,x,y);
  }
  function drawCaveMark(m,w) {
    const [x,y]=toScreen(m.x,m.y), age=w.t-(m.born ?? w.t-1), left=m.until-w.t;
    const hop=age<.3?Math.sin(age/.3*Math.PI)*10:0, fade=Math.min(1,left/.3);
    if(m.type==='boss') pixelRing(x,y,20+60*(1-left/3),(20+60*(1-left/3))/2,'#ffe7a1');
    const items=[];
    if(m.gold) items.push('gold');
    if(m.material) items.push('material');
    if(m.scroll) items.push('scroll');
    if(m.gear) items.push(m.gearKind || 'sword');
    cx.save(); cx.globalAlpha=Math.max(0,fade); cx.font=canvasFont(9); cx.textAlign='center';
    items.forEach((kind,i)=>{
      const ix=x+(i-(items.length-1)/2)*15, iy=y-hop, rare=kind==='scroll', best=kind!=='gold' && kind!=='material' && !rare;
      if(rare || best) {
        const pulse=1+Math.sin(w.t*9+i)*.14, rx=(best?17:12)*pulse, color=best?'#a8eaff':'#fff2a5';
        cx.fillStyle=best?'rgba(168,234,255,.20)':'rgba(255,242,165,.16)';
        cx.beginPath(); cx.ellipse(ix,y,rx,rx/2,0,0,Math.PI*2); cx.fill();
        pixelRing(ix,y,rx,rx/2,color);
        if(best) { // 빛기둥 대신 짧은 빛줄기
          const beam=cx.createLinearGradient(0,iy-34,0,iy-6);
          beam.addColorStop(0,'rgba(168,234,255,0)'); beam.addColorStop(1,'rgba(200,244,255,.55)');
          cx.fillStyle=beam; cx.fillRect(Math.round(ix-3),Math.round(iy-34),6,28);
        }
        const count=best?4:2;
        for(let n=0;n<count;n++) {
          const a=w.t*(best?3.2:2.4)+n*Math.PI*2/count+i;
          dropTwinkle(ix+Math.cos(a)*(rx+2),iy-9+Math.sin(a)*(best?9:6),best && n%2===0?2:1,color);
        }
      }
      dropIcon(kind,ix,iy);
    });
    let line=y-hop-(m.gear?24:m.scroll?18:16);
    if(m.gear) { dropLabel(D.KNIGHT_GEAR.names[m.gearKind] || '장비',x,line,'#bff0ff'); line-=10; }
    if(m.scroll) { dropLabel('강화 주문서'+(m.scroll>1?' ×'+m.scroll:''),x,line,'#fff2a5'); line-=10; }
    if(m.material) { dropLabel(D.KNIGHT_GEAR.materials.east+' +'+m.material,x,line,'#a9f0df'); line-=10; }
    if(m.gold) dropLabel('+'+m.gold,x,line,'#ffe4a1');
    cx.restore();
  }
  function drawCaveStrip(p,w){"""
sub('js/game.js', "  function drawCaveStrip(p,w){", FUNC, 'drop icon functions')

# 3. 바닥 연마석이 뼈 그림으로 나오던 것
sub('js/game.js',
    "      } else {\n        cx.fillStyle = P.boneSh; cx.fillRect(sx - 1, sy - 6 - hop, 3, 6);",
    "      } else if (it.kind === 'stoneW' || it.kind === 'stoneA') {\n"
    "        pixelRing(sx, sy, 9 + Math.sin(tt * 8) * 1.2, 4.5, '#bfe6ff'); dropIcon('stone', sx, sy - hop);\n"
    "      } else {\n        cx.fillStyle = P.boneSh; cx.fillRect(sx - 1, sy - 6 - hop, 3, 6);",
    'floor stone icon')
print('바꾼 곳', done)
