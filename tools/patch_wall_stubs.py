# usage: patch_wall_stubs.py <game.js>  — patch_dungeon_pillars.py 다음에 돌린다.
# 계단처럼 끊긴 짧은 높은 벽(한쪽 끝은 잘리고 다른 끝은 앞턱과 만나는 3칸 이하 조각)을 낮은 턱으로 그린다(Claude 맵 점검).
import sys,io
p=sys.argv[1]
s=io.open(p,encoding='utf-8').read()
if 'stubWall' in s: print('already'); sys.exit(0)
assert 'dungeonPillar' in s
def rep(a,b):
    global s
    assert a in s, a[:60]
    s=s.replace(a,b,1)
rep("  const pillarTops = new Map();\n", """  function stubWall(open, x, y, side) {
    if (side === 'nw') {
      let a = x, b = x;
      while (x - a < 4 && open(a - 1, y) && !open(a - 1, y - 1)) a--;
      while (b - x < 4 && open(b + 1, y) && !open(b + 1, y - 1)) b++;
      return b - a < 3 && open(a - 1, y) && open(a - 1, y - 1) && !open(b + 1, y);
    }
    let a = y, b = y;
    while (y - a < 4 && open(x, a - 1) && !open(x - 1, a - 1)) a--;
    while (b - y < 4 && open(x, b + 1) && !open(x - 1, b + 1)) b++;
    return b - a < 3 && open(x, a - 1) && open(x - 1, a - 1) && !open(x, b + 1);
  }
  const pillarTops = new Map();
""")
rep("""      if (!open(x, y - 1)) ledges.push([x + 0.5, y, 'nw', 'wall']);
      if (!open(x - 1, y)) ledges.push([x, y + 0.5, 'ne', 'wall']);
      if (!open(x + 1, y)) ledges.push([x + 1, y + 0.5, 'ne', 'ledge']);""",
"""      const lowN = !open(x, y - 1) && stubWall(open, x, y, 'nw'), lowW = !open(x - 1, y) && stubWall(open, x, y, 'ne');
      if (!open(x, y - 1)) ledges.push([x + 0.5, y, 'nw', lowN ? 'ledge' : 'wall']);
      if (!open(x - 1, y)) ledges.push([x, y + 0.5, 'ne', lowW ? 'ledge' : 'wall']);
      if (!open(x + 1, y)) ledges.push([x + 1, y + 0.5, 'ne', 'ledge']);""")
rep("      if (!open(x, y - 1)) {\n        if (open(x - 1, y) && open(x - 1, y - 1))","      if (!open(x, y - 1) && !lowN) {\n        if (open(x - 1, y) && open(x - 1, y - 1))")
rep("      if (!open(x - 1, y)) {\n        if (open(x, y - 1) && open(x - 1, y - 1))","      if (!open(x - 1, y) && !lowW) {\n        if (open(x, y - 1) && open(x - 1, y - 1))")
rep("""        if (!open(x,y-1)) ledges.push([x+.5,y,'nw','wall']);
        if (!open(x-1,y)) ledges.push([x,y+.5,'ne','wall']);""",
"""        if (!open(x,y-1)) ledges.push([x+.5,y,'nw',stubWall(open,x,y,'nw') ? 'ledge' : 'wall']);
        if (!open(x-1,y)) ledges.push([x,y+.5,'ne',stubWall(open,x,y,'ne') ? 'ledge' : 'wall']);""")
io.open(p,'w',encoding='utf-8').write(s); print('patched')
