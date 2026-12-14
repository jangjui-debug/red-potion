#!/usr/bin/env python3
"""석궁수 전용 시트(작업_픽셀_석궁수_3종) 넣기: 산탄(crossbow)·중석궁(crossbowH)·손석궁+방패(crossbowS).
걷기·달리기 12장, 대기 8장, 피격 4장, 사격 10장. 여러 번 돌려도 안전. usage: install_crossbow_sheets.py <game dir>"""
import sys, json, shutil, pathlib
g = pathlib.Path(sys.argv[1]); src = g.parent / '작업_픽셀_석궁수_3종'; dst = g / 'art/px/dir'
bak = g.parent / 'archive' / 'backups' / '석궁수_옛시트'; bak.mkdir(parents=True, exist_ok=True)
meta = json.load(open(src / 'meta.json', encoding='utf8'))
f = g / 'js/art_dir.js'; s = f.read_text()
i = s.index('const UNITS = ') + 14; j = s.index('\n', i)
units = json.loads(s[i:j].rstrip().rstrip(';'))
for p in sorted(dst.glob('crossbow_*.png')):            # 옛 시트는 처음 한 번만 백업
    if not (bak / p.name).exists(): shutil.copyfile(p, bak / p.name)
old = json.loads(json.dumps(units['crossbow']))
if not (bak / 'units.json').exists(): json.dump(old, open(bak / 'units.json', 'w'), ensure_ascii=False)
else: old = json.load(open(bak / 'units.json'))
for u in ('crossbow', 'crossbowH', 'crossbowS'):
    units[u] = json.loads(json.dumps(old)); units[u]['unit'] = u
    for act in old['acts']:                              # 새 그림이 없는 동작(쓰러짐 등)은 옛 석궁수 시트를 그대로 쓴다
        if u != 'crossbow': shutil.copyfile(bak / f'crossbow_{act}.png', dst / f'{u}_{act}.png')
    for act, a in meta[u].items():
        shutil.copyfile(src / f'{u}_{act}.png', dst / f'{u}_{act}.png')
        units[u]['acts'][act] = {'n': a['frames'], 'ms': a['ms'], **({'imp': a['imp']} if 'imp' in a else {})}
    for alias in ('atkB', 'atkC'):                       # 물량전은 무기 칸에 따라 atkA/atkC/atkB를 고른다 → 세 유닛 모두 자기 사격 그림으로
        shutil.copyfile(src / f'{u}_atkA.png', dst / f'{u}_{alias}.png'); units[u]['acts'][alias] = dict(units[u]['acts']['atkA'])
f.write_text(s[:i] + json.dumps(units, ensure_ascii=False) + ';' + s[j:] if s[i:j].rstrip().endswith(';') else s[:i] + json.dumps(units, ensure_ascii=False) + s[j:])
gp = g / 'js/game.js'; gs = gp.read_text()
A = "  const knightWeaponUnit=(weapon,p)=>{const u=weapon===2?'knightS':weapon===1?'knightP':null;"
B = ("  const knightWeaponUnit=(weapon,p)=>{\n"
     "    if(p.cls==='crossbow'){const b=weapon===1?'crossbowH':weapon===2?'crossbowS':null;return b && DIR8.style==='old' && DIR8.UNITS[b] ? b : null;}   // 석궁 3종 그림(2026-12-08)\n"
     "    const u=weapon===2?'knightS':weapon===1?'knightP':null;")
if 'rangedWeaponUnit' in gs: print('game.js already (v1.95부터 본체가 rangedWeaponUnit으로 고른다)')
elif "p.cls==='crossbow'){const b=" in gs: print('game.js already')
elif A in gs: gp.write_text(gs.replace(A, B, 1)); print('game.js patched')
else: print('못 찾음: knightWeaponUnit')
print('units', [k for k in units if k.startswith('crossbow')])
