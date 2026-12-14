# 8방향(5줄) 시트 등록: python3 tools/build_dir8.py <game 폴더> <그림폴더>:<unit>=<게임 kind>[,...] [...]
# 예) python3 tools/build_dir8.py game 작업_픽셀_8방향시범2:wolf=wolf
# 그림을 game/art/px/dir/ 로 복사하고 game/js/art_dir.js 의 표를 다시 만든다 (이미 등록된 것은 유지).
import sys, os, json, re, shutil, struct
GAME = sys.argv[1]; out = os.path.join(GAME, 'js', 'art_dir.js'); dst = os.path.join(GAME, 'art', 'px', 'dir')
os.makedirs(dst, exist_ok=True)
table = {}
if os.path.exists(out):
    m = re.search(r'const UNITS = (\{.*?\});\n', open(out, encoding='utf8').read(), re.S)
    if m: table = json.loads(m.group(1))
for spec in sys.argv[2:]:
    folder, pairs = spec.split(':')
    meta = json.load(open(os.path.join(folder, 'meta.json'), encoding='utf8'))
    for pair in pairs.split(','):
        unit, kind = pair.split('=')
        acts = {}
        for act, a in meta[unit].items():
            src = os.path.join(folder, f'{unit}_{act}.png')
            if not os.path.exists(src): print('없음', src); continue
            w, h = struct.unpack('>II', open(src, 'rb').read(24)[16:24])
            cell = h // 5
            assert w == cell * a['frames'], (src, w, cell, a)
            shutil.copyfile(src, os.path.join(dst, f'{unit}_{act}.png'))
            acts[act] = {'n': a['frames'], 'ms': a['ms'], **({'imp': a['impact']} if 'impact' in a else {})}
        if kind in table and table[kind]['unit'] == unit: acts = {**table[kind]['acts'], **acts}   # 같은 캐릭터의 추가 동작은 합친다
        table[kind] = {'unit': unit, 'cell': cell, 'ax': cell // 2, 'ay': cell - 4, 'acts': acts}
        print('등록', kind, '←', unit, list(acts))
js = '''// v0.53 8방향 시트 (5줄: S, SW, W, NW, N — 오른쪽 세 방향은 좌우 반전). 자동 생성: tools/build_dir8.py
// 가로 = 프레임, 세로 = 방향. 바닥 기준점 (ax, ay). imp = 임팩트 장(0부터), ms = 한 장 기본 시간.
window.DIR8 = (() => {
  'use strict';
  const UNITS = %s;
  const images = {};
  for (const kind in UNITS) for (const act in UNITS[kind].acts) {
    const im = new Image(); im.src = 'art/px/dir/' + UNITS[kind].unit + '_' + act + '.png';
    images[kind + '/' + act] = im;
  }
  // 화면 방향(픽셀 벡터) → [줄, 좌우 반전]. 줄: 0 S(아래) · 1 SW · 2 W · 3 NW · 4 N(위)
  const ROWS = [[2, true], [1, true], [0, false], [1, false], [2, false], [3, false], [4, false], [3, true]];   // E, SE, S, SW, W, NW, N, NE
  function sector(sx, sy) { return ((Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) %% 8) + 8) %% 8; }
  function has(kind, act) { const im = images[kind + '/' + (act || 'idle')]; return !!(im && im.naturalWidth); }
  function draw(ctx, kind, act, sec, frame, x, y) {
    const U = UNITS[kind], A = U && U.acts[act], im = images[kind + '/' + act];
    if (!A || !im || !im.naturalWidth) return false;
    const [row, flip] = ROWS[sec], c = U.cell, f = Math.max(0, Math.min(A.n - 1, frame | 0));
    ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(im, f * c, row * c, c, c, -U.ax, -U.ay, c, c);
    ctx.restore();
    return true;
  }
  return { UNITS, sector, has, draw };
})();
''' % json.dumps(table, ensure_ascii=False)
open(out, 'w', encoding='utf8').write(js)
