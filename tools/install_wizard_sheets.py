#!/usr/bin/env python3
"""광역 법사 전용 시트(작업_픽셀_법사_3종) 넣기: 파동 지팡이(wizard)·소용돌이 마법서(wizardB)·벼락 마법봉+방패(wizardS).
새 그림이 없는 동작(쓰러짐 등)은 소환 법사 시트의 붉은 로브를 호박색으로 바꿔 만든다. 여러 번 돌려도 안전.
usage: install_wizard_sheets.py <game dir>"""
import sys, os, re, json, shutil, pathlib, subprocess, colorsys
import numpy as np
FF = os.path.expanduser('~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg')
g = pathlib.Path(sys.argv[1]); src = g.parent / '작업_픽셀_법사_3종'; dst = g / 'art/px/dir'
meta = json.load(open(src / 'meta.json', encoding='utf8'))
def read(p):
    e = subprocess.run([FF, '-i', str(p)], capture_output=True, text=True).stderr
    w, h = map(int, re.search(r'Video:.*?, (\d+)x(\d+)', e).groups())
    return np.frombuffer(subprocess.run([FF, '-v', 'error', '-i', str(p), '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], capture_output=True).stdout, np.uint8).reshape(h, w, 4).copy()
def write(a, p):
    h, w = a.shape[:2]
    subprocess.run([FF, '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{w}x{h}', '-i', '-', str(p)], input=a.tobytes(), check=True)
def amber(a):                                    # 붉은 로브·모자(색상 약 330°~14°) → 호박색(약 42°)
    out = a.copy(); cache = {}
    for y, x in zip(*np.nonzero(a[..., 3] > 0)):
        c = tuple(int(v) for v in a[y, x, :3])
        if c not in cache:
            hh, s, v = colorsys.rgb_to_hsv(c[0] / 255, c[1] / 255, c[2] / 255)
            if s > .25 and (hh > 330 / 360 or hh < 14 / 360):
                r, gg, b = colorsys.hsv_to_rgb(42 / 360, min(1, s * .95), min(1, v * 1.12 + .04))
                cache[c] = (round(r * 255), round(gg * 255), round(b * 255))
            else: cache[c] = c
        out[y, x, :3] = cache[c]
    return out
f = g / 'js/art_dir.js'; s = f.read_text()
i = s.index('const UNITS = ') + 14; j = s.index('\n', i)
units = json.loads(s[i:j].rstrip().rstrip(';')); mage = units['mage']
for u in ('wizard', 'wizardB', 'wizardS'):
    units[u] = json.loads(json.dumps(mage)); units[u]['unit'] = u
    for act in mage['acts']:
        if act in meta[u] or act in ('atkB', 'atkC'): continue
        out = dst / f'{u}_{act}.png'
        if u == 'wizard':
            if not out.exists(): write(amber(read(dst / f'mage_{act}.png')), out)
        else: shutil.copyfile(dst / f'wizard_{act}.png', out)
    for act, a in meta[u].items():
        shutil.copyfile(src / f'{u}_{act}.png', dst / f'{u}_{act}.png')
        units[u]['acts'][act] = {'n': a['frames'], 'ms': a['ms'], **({'imp': a['imp']} if 'imp' in a else {})}
    for alias in ('atkB', 'atkC'):               # 물량전은 무기 칸에 따라 atkA/atkC/atkB를 고른다
        shutil.copyfile(src / f'{u}_atkA.png', dst / f'{u}_{alias}.png'); units[u]['acts'][alias] = dict(units[u]['acts']['atkA'])
tail = ';' if s[i:j].rstrip().endswith(';') else ''
s = s[:i] + json.dumps(units, ensure_ascii=False) + tail + s[j:]
HOOK = "  if (window.NO_OWN_WIZARD) for (const k of ['wizard','wizardB','wizardS']) delete UNITS[k];   // 검사용: 전용 시트 없이 옛 물들이기 경로 확인\n"
if 'NO_OWN_WIZARD' not in s:
    k = s.index('\n', s.index('const UNITS = ')) + 1; s = s[:k] + HOOK + s[k:]
for a, b, label in [
    ("  UNITS.wizard = UNITS.mage;", "  UNITS.wizard ||= UNITS.mage;   // 전용 시트가 등록돼 있으면 그대로 쓴다(2026-12-08)", 'unit alias'),
    ("    if (kind === 'wizard' || kind === 'peddler') {\n      if (!images[key]) {",
     "    if (kind === 'wizard' && UNITS.wizard.unit === 'wizard') return ensureOldSheet(kind,act);   // 광역 법사 전용 시트\n    if (kind === 'wizard' || kind === 'peddler') {\n      if (!images[key]) {", 'own sheet'),
    ("  function bakeWizard(im, act) {\n", "  function bakeWizard(im, act) {\n    if (UNITS.wizard?.unit === 'wizard') return;   // 전용 시트가 있으면 소환 법사 그림을 물들이지 않는다\n", 'bake guard')]:
    if b in s: print('already:', label)
    elif a in s: s = s.replace(a, b, 1); print('OK:', label)
    else: print('못 찾음:', label)
f.write_text(s)
gp = g / 'js/game.js'; gs = gp.read_text()
A = "    const u=weapon===2?'knightS':weapon===1?'knightP':null;return u && p.cls==='knight'"
B = "    if(p.cls==='wizard'){const b=weapon===1?'wizardB':weapon===2?'wizardS':null;return b && DIR8.style==='old' && DIR8.UNITS[b] ? b : null;}   // 법사 무기 3종 그림(2026-12-08)\n" + A
if 'rangedWeaponUnit' in gs: print('game.js already (v1.95부터 본체가 rangedWeaponUnit으로 고른다)')
elif "p.cls==='wizard'){const b=" in gs: print('game.js already')
elif A in gs: gp.write_text(gs.replace(A, B, 1)); print('game.js patched')
else: print('못 찾음: knightWeaponUnit')
