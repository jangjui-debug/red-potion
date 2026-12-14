#!/usr/bin/env python3
"""깃털 모자 석궁수 쓰러짐·누운 자세·날아감 시트 + 중석궁 달리기 교정본 넣기(작업_픽셀_석궁수_깃털모자_쓰러짐).
install_crossbow_feather.py 뒤에 돌린다(임시로 넣은 피격 시트를 덮는다). 여러 번 돌려도 안전.
usage: install_crossbow_feather_fall.py <game dir>"""
import sys, json, shutil, pathlib
g = pathlib.Path(sys.argv[1]); src = g.parent / '작업_픽셀_석궁수_깃털모자_쓰러짐'; dst = g / 'art/px/dir'
bak = g.parent / 'archive' / 'backups' / '석궁수_깃털모자_쓰러짐전'
meta = json.load(open(src / 'meta.json', encoding='utf8'))
f = g / 'js/art_dir.js'; s = f.read_text()
i = s.index('const UNITS = ') + 14; j = s.index('\n', i)
semi = s[i:j].rstrip().endswith(';')
units = json.loads(s[i:j].rstrip().rstrip(';'))
if not bak.exists():
    bak.mkdir(parents=True)
    for u in meta:
        for act in meta[u]: shutil.copyfile(dst / f'{u}_{act}.png', bak / f'{u}_{act}.png')
    json.dump({u: units[u] for u in meta}, open(bak / 'units.json', 'w'), ensure_ascii=False)
for u in meta:
    for act, a in meta[u].items():
        shutil.copyfile(src / f'{u}_{act}.png', dst / f'{u}_{act}.png')
        units[u]['acts'][act] = {'n': a['frames'], 'ms': a['ms']}
f.write_text(s[:i] + json.dumps(units, ensure_ascii=False) + (';' if semi else '') + s[j:])
print('installed', {u: {a: units[u]['acts'][a] for a in meta[u]} for u in meta})
