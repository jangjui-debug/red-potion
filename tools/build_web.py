import argparse, os, base64, json, shutil, glob
from pathlib import Path
from tempfile import TemporaryDirectory

parser = argparse.ArgumentParser(description="붉은 물약 웹 묶음 생성")
parser.add_argument("game")
parser.add_argument("output")
parser.add_argument("--dev", action="store_true")
args = parser.parse_args()
G, OUT = args.game, args.output
source, target = Path(G).resolve(), Path(OUT).resolve()
if source == target or target in source.parents:
    parser.error("출력 폴더가 원본 게임을 포함합니다")
if target.exists() and any(target.iterdir()) and not (target / "_files.json").is_file():
    parser.error("출력은 빈 폴더 또는 기존 웹 묶음이어야 합니다")


def runtime_png(name):
    return name.endswith(".png") and not name.endswith("_x4.png")


def png_bytes(path, sheet=False):
    data = Path(path).read_bytes()
    # The smallest real sprite is 110 bytes. Direction sheets contain five rows.
    minimum = 1024 if sheet else 67
    if (len(data) < minimum or data[:16] != bytes.fromhex("89504e470d0a1a0a0000000d49484452")
            or data[-8:] != bytes.fromhex("49454e44ae426082")):
        raise ValueError(f"PNG 크기 또는 형식 오류 ({len(data)} bytes): {path}")
    return data

def build(G, OUT):
    os.makedirs(OUT + '/js'); os.makedirs(OUT + '/css')
    for f in glob.glob(G + '/js/*.js'): shutil.copy(f, OUT + '/js/')
    shutil.copy(G + '/css/style.css', OUT + '/css/')
    PACK_DIRS = ['art/px/maze/common', 'art/px/maze/cave', 'art/px/maze/lookout', 'art/px/maze/den', 'art/px/maze/watch', 'art/px/maze/mine', 'art/px/maze/fort', 'art/px/maze/crypt', 'art/px/maze/spire', 'art/px/class', 'art/px/mob', 'art/px/tiles', 'art/px/props', 'art/px/props_astra', 'art/px/dungeon', 'art/px/castle', 'art/px/npc', 'art/px/town', 'art/tiles', 'art/px/entrances', 'art/px/siege']   # entrances: 48KB짜리 8장 — 파일 자리 8개를 내려고 묶음 안으로(v2.38s)
    FILE_DIRS = ['art/px/dir_astra', 'art/px/fx', 'art/atlas', 'art/room']   # art/atlas_clean(옛 청소 그림)은 웹판에서 뺌(v2.39)
    # 옛 영상 기사·고블린 그림(🎚 '옛 그림'에서만 쓰는 약 47MB)은 웹판에 싣지 않는다 — 한 판 256MB 한도(v2.39, 주인 확인 12-16). 지금 쓰는 픽셀 그림(meta.px)만 싣는다.
    _anim = open(G + '/js/art_anim.js', encoding='utf8').read(); _m0 = _anim.index('meta: {') + 6
    ATLAS_PX = {k for k, v in json.JSONDecoder().raw_decode(_anim[_m0:])[0].items() if v.get('px')}
    assert len(ATLAS_PX) > 50, 'art_anim.js meta 읽기 실패'
    pack = {}
    for d in PACK_DIRS:
        for r, _, fs in os.walk(os.path.join(G, d)):
            for n in sorted(fs):
                if runtime_png(n):
                    p = os.path.join(r, n); pack[os.path.relpath(p, G)] = 'data:image/png;base64,' + base64.b64encode(png_bytes(p)).decode()
    files = []
    for d in FILE_DIRS:
        for r, _, fs in os.walk(os.path.join(G, d)):
            for n in sorted(fs):
                if runtime_png(n) and not (d == 'art/atlas' and n[:-4] not in ATLAS_PX and not n.startswith('px')):   # px*: 투창 등 직접 쓰는 작은 그림
                    p = os.path.join(r, n); rel = os.path.relpath(p, G)
                    png_bytes(p)
                    os.makedirs(os.path.dirname(os.path.join(OUT, rel)), exist_ok=True); shutil.copy(p, os.path.join(OUT, rel)); files.append(rel)
    # v2.41l 새 화풍 그림(art/px/dir_astra)은 웹판에서 가로세로 절반으로 줄여 싣는다 — 폰이 한 장(풀면 약 55MB)을 여러 장 풀다 페이지를 닫음(주인 폰 12-17).
    #   게임은 window.ASTRA_HALF 를 보고 절반 좌표로 잘라 원래 칸 크기로 펼친다(art_dir.js astraSlice, castle_lab.js). 성 건물 조각(castle_parts.png)은 좌표가 따로라 그대로.
    if not args.dev:
        from PIL import Image
        for rel in files:
            if rel.startswith('art/px/dir_astra/') and rel.endswith('.png') and not rel.endswith('castle_parts.png'):
                p = os.path.join(OUT, rel); im = Image.open(p); im.load()
                assert im.width % 2 == 0 and im.height % 2 == 0, rel
                im.convert('RGBA').resize((im.width // 2, im.height // 2), Image.BOX).save(p, optimize=True)
    # v1.01: 글꼴 폴더(woff2와 라이선스 글)도 함께 싣는다.
    if os.path.isdir(G + '/fonts'):
        os.makedirs(OUT + '/fonts', exist_ok=True)
        for n in sorted(os.listdir(G + '/fonts')):
            if n.endswith('_x4.png'):
                continue
            shutil.copy(G + '/fonts/' + n, OUT + '/fonts/' + n); files.append('fonts/' + n)
    png_bytes(os.path.join(G, 'art/px/field_tiles.png'))
    rel = 'art/px/field_tiles.png'; os.makedirs(OUT + '/art/px', exist_ok=True); shutil.copy(G + '/' + rel, OUT + '/' + rel); files.append(rel)
    rel = 'art/px/lava_tiles.png'; shutil.copy(G + '/' + rel, OUT + '/' + rel); files.append(rel)   # v2.18 화산 용암
    shim = '''// 자동 생성 (build_web.py) — 웹 묶음 전용. 자잘한 그림을 data URI로 품고 Image.src 경로를 바꿔 준다.
    (function () {
      var PACK = %s;
      window.ART_PACK = PACK;
      var d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
      Object.defineProperty(HTMLImageElement.prototype, 'src', {
        configurable: true, enumerable: d.enumerable, get: d.get,
        set: function (v) { d.set.call(this, typeof v === 'string' && PACK[v] ? PACK[v] : v); }
      });
    })();
    ''' % json.dumps(pack, separators=(',', ':'))
    open(OUT + '/js/art_pack.js', 'w').write(shim + ('' if args.dev else 'window.ASTRA_HALF = 1;   // v2.41l 새 화풍 그림 절반 크기\n'))
    # 한 유닛의 동작을 한 파일에 담고 로더가 선택한 유닛만 실행한다.
    def pack_sheets(folder, prefix, registered=None, skip=None):
        units = {}
        for name in sorted(os.listdir(os.path.join(G, folder))):
            if runtime_png(name):
                unit, _, act = name[:-4].rpartition('_')
                if not unit or not act:
                    continue
                if skip and skip(unit):
                    continue
                if registered is not None and (unit not in registered or
                        ('acts' in registered[unit] and act not in registered[unit]['acts'])):
                    continue
                units.setdefault(unit, []).append(name)
        for unit, meta in (registered or {}).items():
            names = units.get(unit, [])
            if not names or any(f"{unit}_{act}.png" not in names for act in meta.get("acts", [])):
                raise ValueError(f"등록된 시트 누락: {unit}")
        scripts = []
        for unit, names in units.items():
            sheets = {}
            for name in names:
                path = folder + '/' + name
                data = png_bytes(os.path.join(G, path), sheet=True)
                if registered is not None:
                    cell = registered[unit]['cell']
                    width = int.from_bytes(data[16:20], 'big')
                    height = int.from_bytes(data[20:24], 'big')
                    if cell <= 0 or height != 5*cell or not width or width % cell:
                        raise ValueError(f"등록표와 PNG 칸 크기 불일치: {path}")
                sheets[path] = 'data:image/png;base64,' + base64.b64encode(data).decode()
            script = 'js/' + prefix + unit + '.js'
            with open(os.path.join(OUT, script), 'w') as out:
                out.write('if (!document.currentScript?.rpDiscard) Object.assign(window.ART_PACK,' + json.dumps(sheets, separators=(',', ':')) + ');\n')
            scripts.append(script)
        return scripts

    # v2.39v 새 화풍 그림이 있는 종의 옛 색 변형(B~D, 약 60MB)은 웹판에 싣지 않는다 — 256MB 한도(주인 확인 12-17). 옛 화풍에서는 바탕 종 그림으로 대신한다(art_dir.js ensureOldSheet).
    import re
    _ad = open(G + '/js/art_dir.js', encoding='utf8').read()
    ASTRA_BASE = set(re.findall(r"(\w+):'f\w+'", _ad[_ad.index('const FIELD2 = {'):_ad.index('}', _ad.index('const FIELD2 = {'))])) | {'goblin', 'slime', 'wolf', 'boar', 'skeleton', 'skelSoldier'}
    assert len(ASTRA_BASE) > 20, 'art_dir.js FIELD2 읽기 실패'
    old_scripts = pack_sheets('art/px/dir', 'dir_', skip=lambda u: u[-1] in 'BCD' and u[:-1] in ASTRA_BASE)
    old_units = [Path(script).stem[len('dir_'):] for script in old_scripts]
    with open(OUT + '/js/art_pack.js', 'a') as out:
        out.write('window.DIR_OLD_PACKS = ' + json.dumps(old_units) + ';\n')
    pack_sheets('art/px/dir_new', 'dirnew_')
    meta3 = 'art/px/dir_3d/units.json'
    with open(os.path.join(G, meta3), encoding='utf8') as src:
        scripts3d = pack_sheets('art/px/dir_3d', 'dir3d_', json.load(src))
    # 보류한 3D 유닛(js/art_dir3d_hold.js)은 게임이 묶음을 부르지 않는다. 파일 수 한도(512)를 아끼려고 싣지 않는다.
    hold_src = open(G + '/js/art_dir3d_hold.js', encoding='utf8').read()
    held = set(json.loads(hold_src[hold_src.index('['):hold_src.rindex(']') + 1]))
    for script in scripts3d:
        if Path(script).stem[len('dir3d_'):] in held:
            os.remove(os.path.join(OUT, script))
    # v2.38h units.json 두 개는 웹에 싣지 않는다(파일 수 한도). 게임은 같은 내용의 js 사본(art_dir*_file_meta.js)으로 읽는다.
    with open(os.path.join(G, meta3), encoding='utf8') as src, open(OUT + '/js/art_dir3d_file_meta.js', 'w') as out:
        out.write('window.DIR_3D_FILE_META = ' + json.dumps(json.load(src)) + ';\n')
    meta = 'art/px/dir_new/units.json'
    with open(os.path.join(G, meta), encoding='utf8') as src, open(OUT + '/js/art_dir_file_meta.js', 'w') as out:
        out.write('window.DIR_NEW_FILE_META = ' + json.dumps(json.load(src)) + ';\n')
    s = open(G + '/index.html', encoding='utf8').read()
    body = s[s.index('<body>') + 6:s.index('</body>')]
    body = body.replace('<script src="js/sprites.js"></script>', '<script src="js/art_pack.js"></script>\n' + '<script src="js/sprites.js"></script>', 1)
    assert 'art_pack.js' in body
    head = s[s.index('<title>'):s.index('</title>') + len('</title>')] + '\n<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">\n<link rel="stylesheet" href="css/style.css">\n<style>html,body{background:#0e0b10;color:#f0e6d0}</style>\n'
    if args.dev:
        head = head.replace('</title>', '</title>\n<meta name="rp-dev" content="1">', 1)
    open(OUT + '/index.html', 'w', encoding='utf8').write(head + body)
    allf = sorted(files + ['js/' + os.path.basename(f) for f in glob.glob(OUT + '/js/*.js')] + ['css/style.css'])
    json.dump(allf, open(OUT + '/_files.json', 'w'))
    delivered = [p for p in Path(OUT).rglob('*') if p.is_file()]
    if len(delivered) >= 512:
        raise ValueError(f"웹 묶음 파일 한도 초과: {len(delivered)}개")
    minimum_size = {'.js':64, '.css':64, '.html':128, '.woff2':48}
    for path in delivered:
        if path.stat().st_size < minimum_size.get(path.suffix, 2):
            raise ValueError(f"비정상적으로 작은 출력 파일: {path.name}")
    print('묶음', len(pack), '개', os.path.getsize(OUT + '/js/art_pack.js') // 1024, 'KB · 파일', len(allf), '개 (+index)')

target.parent.mkdir(parents=True, exist_ok=True)
with TemporaryDirectory(prefix=".rp-web-", dir=target.parent) as stage:
    ready = Path(stage) / "web"
    backup = Path(stage) / "previous"
    build(G, str(ready))
    if target.exists():
        target.rename(backup)
    try:
        ready.rename(target)
    except OSError:
        if backup.exists():
            backup.rename(target)
        raise
