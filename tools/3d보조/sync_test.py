"""sync_test.py : 본판 game/ 을 3D 시험 사본에 맞춰 넣고 웹용 묶음을 다시 만든다.
시험 사본만의 것(art_dir.js, dev.js, dir_3d 그림, 3D 단추, dev 줄)은 지킨다."""
import os, re, shutil, subprocess, sys
R = '/Volumes/Workspace/게임작업/rpg/붉은물약'
M, T = R + '/game', R + '/작업_Claude_v145_3D그림/game'
S = '/private/tmp/claude-501/-Users-jangjui-Desktop-Workspace/0d0bb741-dde1-42dc-ad25-2b0dbbb339d4/scratchpad'

# 1) js : art_dir.js, dev.js 빼고 복사. game.js 에는 dev 줄을 다시 붙인다.
old = open(T + '/js/game.js', encoding='utf-8').read()
m = re.findall(r'^.*window\.GAME\.dev = \{.*$', old, re.M)
assert len(m) == 1, len(m)
devline = m[0]
for f in os.listdir(M + '/js'):
    if f.endswith('.js') and f not in ('art_dir.js', 'dev.js'):
        shutil.copy2(M + '/js/' + f, T + '/js/' + f)
g = open(T + '/js/game.js', encoding='utf-8').read()
assert 'window.GAME.dev = {' not in g
i = g.rindex('})();')
g = g[:i] + devline + '\n' + g[i:]
open(T + '/js/game.js', 'w', encoding='utf-8').write(g)

# 2) index.html : 본판 것에 3D 단추와 dev.js 를 넣는다(옛 시험 사본에서 그 줄을 찾아온다).
oi = open(T + '/index.html', encoding='utf-8').read()
ni = open(M + '/index.html', encoding='utf-8').read()
ol = oi.split('\n')
b3 = [k for k, l in enumerate(ol) if "'3d'" in l or '"3d"' in l or 'data-style="3d"' in l]
dv = [l for l in ol if 'js/dev.js' in l]
assert b3 and len(dv) == 1, (b3, dv)
btn = ol[b3[0]]
prev = ol[b3[0] - 1]            # 새 그림 단추 줄
assert ni.count(prev) == 1, prev
ni = ni.replace(prev, prev + '\n' + btn)
pad = [l for l in ni.split('\n') if 'js/pad.js' in l]
assert len(pad) == 1
ni = ni.replace(pad[0], pad[0] + '\n' + dv[0])
open(T + '/index.html', 'w', encoding='utf-8').write(ni)

# 3) css, tools, art
for f in os.listdir(M):
    if f.endswith('.css'):
        c = open(M + '/' + f, encoding='utf-8').read().replace('repeat(2,1fr)', 'repeat(3,1fr)')
        open(T + '/' + f, 'w', encoding='utf-8').write(c)
if os.path.isdir(M + '/css'):
    for f in os.listdir(M + '/css'):
        c = open(M + '/css/' + f, encoding='utf-8').read().replace('repeat(2,1fr)', 'repeat(3,1fr)')
        open(T + '/css/' + f, 'w', encoding='utf-8').write(c)
subprocess.run(['rsync', '-a', M + '/tools/', T + '/tools/'], check=True)
subprocess.run(['rsync', '-a', '--exclude', 'dir_3d', M + '/art/', T + '/art/'], check=True)
for f in os.listdir(M):
    if f.endswith('_변경내역.md'):
        shutil.copy2(M + '/' + f, T + '/' + f)
print('SYNC OK', btn.strip()[:80])
