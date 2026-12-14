# usage: patch_dungeon_pillars.py <game.js path>  — 던전 벽 끝 모퉁이에 돌기둥을 세운다(Claude 맵 점검)
import sys,io
p=sys.argv[1]
s=io.open(p,encoding='utf-8').read()
if 'dungeonPillar' in s: print('already'); sys.exit(0)
a="""      if (!open(x, y + 1)) ledges.push([x + 0.5, y + 1, 'nw', 'ledge']);
    }
"""
b="""      if (!open(x, y + 1)) ledges.push([x + 0.5, y + 1, 'nw', 'ledge']);
      // 높은 벽이 잘린 채 끝나는 모퉁이(숨은 면 쪽 볼록 모서리, 낮은 앞턱과 만나는 자리)에 기둥을 세워 이음매를 가린다.
      if (!open(x, y - 1)) {
        if (open(x - 1, y) && open(x - 1, y - 1)) posts.add(x + ',' + y);
        if (!open(x + 1, y)) posts.add((x + 1) + ',' + y);
      }
      if (!open(x - 1, y)) {
        if (open(x, y - 1) && open(x - 1, y - 1)) posts.add(x + ',' + y);
        if (!open(x, y + 1)) posts.add(x + ',' + (y + 1));
      }
    }
    for (const key of posts) { const [x, y] = key.split(',').map(Number); ledges.push([x, y + 0.01, 'post', 'post']); }
"""
assert a in s; s=s.replace(a,b,1)
a="    for (const [x, y, direction, type] of ledges) drawEdge(x, y, type, direction);\n"
b="    for (const [x, y, direction, type] of ledges) type === 'post' ? dungeonPillar(g, theme, x, Math.round(y)) : drawEdge(x, y, type, direction);\n"
assert a in s; s=s.replace(a,b,1)
a="    const ledges = [];\n    const drawEdge = (x, y, type, direction) => {"
b="    const ledges = [], posts = new Set();\n    const drawEdge = (x, y, type, direction) => {"
assert a in s; s=s.replace(a,b,1)
a="  function paintPixelDungeon(g, layout, theme) {"
b="""  const pillarTops = new Map();
  function dungeonPillar(g, theme, x, y) {
    const nw = PX.lookup('dungeon/' + theme + '_wall_nw'), ne = PX.lookup('dungeon/' + theme + '_wall_ne');
    if (!nw || !ne) return;
    if (!pillarTops.has(theme)) {
      let top = 16, cap = '#6d6152', rim = '#8a7c68';
      try {
        const cv = document.createElement('canvas'); cv.width = nw.image.naturalWidth; cv.height = nw.image.naturalHeight;
        const c = cv.getContext('2d'); c.drawImage(nw.image, 0, 0);
        const d = c.getImageData(nw.ax, 0, 1, cv.height).data;
        for (let r = 0; r < cv.height; r++) if (d[r * 4 + 3] > 200) { top = r; break; }
        const hex = r => '#' + [0, 1, 2].map(i => d[r * 4 + i].toString(16).padStart(2, '0')).join('');
        rim = hex(top + 1); cap = hex(top + 4);
      } catch {}
      pillarTops.set(theme, { top, cap, rim });
    }
    const { top, cap, rim } = pillarTops.get(theme), W = 9, lift = 8;
    const sx = (x - y) * 32 + MAP * 32, sy = (x + y) * 16 + 1, h = nw.image.naturalHeight;
    g.save(); g.imageSmoothingEnabled = false;
    for (const up of [lift, 0]) {
      g.drawImage(nw.image, nw.ax - 4, 0, W, h, sx - W, sy + W / 4 - nw.ay - up, W, h);
      g.drawImage(ne.image, ne.ax - 4, 0, W, h, sx, sy + W / 4 - ne.ay - up, W, h);
    }
    const T = Math.round(sy + top - nw.ay - lift) + 1;
    g.fillStyle = rim; g.beginPath(); g.moveTo(sx - W - 1, T); g.lineTo(sx, T - W / 2 - 1); g.lineTo(sx + W + 1, T); g.lineTo(sx, T + W / 2 + 1); g.fill();
    g.fillStyle = cap; g.beginPath(); g.moveTo(sx - W + 1, T); g.lineTo(sx, T - W / 2 + 1); g.lineTo(sx + W - 1, T); g.lineTo(sx, T + W / 2 - 1); g.fill();
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(sx, T + 1, 1, nw.ay - top + lift - 3);
    g.restore();
  }
  function paintPixelDungeon(g, layout, theme) {"""
assert a in s; s=s.replace(a,b,1)
io.open(p,'w',encoding='utf-8').write(s); print('patched')
