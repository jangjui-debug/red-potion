#!/usr/bin/env python3
"""석궁수 새 생김새(깃털 모자, 작업_픽셀_석궁수_깃털모자_3종) 넣기. install_crossbow_sheets.py 뒤에 돌린다(그 결과를 덮는다).
새 그림이 없는 동작: atkB/atkC/atkD = 사격, hitM/hitH/die/down/fly = 피격 시트(임시 — 쓰러짐 전용 그림은 아직 없다).
여러 번 돌려도 안전. usage: install_crossbow_feather.py <game dir>"""
import sys, json, shutil, pathlib
g = pathlib.Path(sys.argv[1]); src = g.parent / '작업_픽셀_석궁수_깃털모자_3종'; dst = g / 'art/px/dir'
bak = g.parent / 'archive' / 'backups' / '석궁수_갈색모자_시트'
if not bak.exists():
    bak.mkdir(parents=True)
    for p in sorted(dst.glob('crossbow*_*.png')): shutil.copyfile(p, bak / p.name)
meta = json.load(open(src / 'meta.json', encoding='utf8'))
f = g / 'js/art_dir.js'; s = f.read_text()
i = s.index('const UNITS = ') + 14; j = s.index('\n', i)
semi = s[i:j].rstrip().endswith(';')
units = json.loads(s[i:j].rstrip().rstrip(';'))
if not (bak / 'units.json').exists(): json.dump({u: units[u] for u in ('crossbow', 'crossbowH', 'crossbowS')}, open(bak / 'units.json', 'w'), ensure_ascii=False)
for u in ('crossbow', 'crossbowH', 'crossbowS'):
    acts = units[u]['acts']
    def put(act, frm):
        a = meta[u][frm]; shutil.copyfile(src / f'{u}_{frm}.png', dst / f'{u}_{act}.png')
        acts[act] = {'n': a['frames'], 'ms': a['ms'], **({'imp': a['imp']} if 'imp' in a else {})}
    for act in meta[u]: put(act, act)
    for act in ('atkB', 'atkC', 'atkD'): put(act, 'atkA')
    for act in ('hitM', 'hitH', 'die', 'down', 'fly'): put(act, 'hitL')
    acts['die']['ms'] = 110
f.write_text(s[:i] + json.dumps(units, ensure_ascii=False) + (';' if semi else '') + s[j:])
print('feather crossbow installed', [k for k in units if k.startswith('crossbow')])
