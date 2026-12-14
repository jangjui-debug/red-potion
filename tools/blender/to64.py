#!/usr/bin/env python3
"""to64.py <in256_dir> <out.png> <palette_ref.png> [S SW W NW N]
256px 렌더 → 64px: 프리멀티 4×4 평균 + 알파 0.45 임계, 고정 팔레트(참조 그림 색, #00ff00 제외), 1px 색 외곽선, 반투명 0.
결과: 세로 5줄(방향) × 1장 시트(64×320) + 확대 미리보기(_x4)."""
import sys, os, subprocess, numpy as np
FF = os.path.expanduser('~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg')
def load(p):
    wh = subprocess.run([FF, '-i', p], capture_output=True, text=True).stderr
    import re; w, h = map(int, re.search(r'Video:.*?, (\d{1,5})x(\d{1,5})', wh).groups())
    raw = subprocess.run([FF, '-v', 'error', '-i', p, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(h, w, 4).astype(float)
def save(a, p, scale=1):
    h, w = a.shape[:2]
    cmd = [FF, '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{w}x{h}', '-i', '-']
    if scale > 1: cmd += ['-vf', f'scale={w*scale}:{h*scale}:flags=neighbor']
    subprocess.run(cmd + [p], input=a.astype(np.uint8).tobytes(), check=True)
src, out, pref = sys.argv[1], sys.argv[2], sys.argv[3]
dirs = sys.argv[4:] or ['S', 'SW', 'W', 'NW', 'N']
import glob as _g
if pref.startswith('auto'):
    # 렌더 결과에서 직접 색을 뽑음(k-평균 N색): auto 또는 auto24
    K = int(pref[4:] or 24)
    smp = []
    for fp in sorted(_g.glob(os.path.join(src, '*.png')))[::3]:
        a0 = load(fp).reshape(-1, 4); a0 = a0[a0[:, 3] > 200][:, :3]
        if len(a0): smp.append(a0[::7])
    X = np.concatenate(smp)
    rng = np.random.default_rng(1); C = X[rng.choice(len(X), K, replace=False)]
    for _ in range(12):
        lab = ((X[:, None, :] - C[None]) ** 2).sum(-1).argmin(1)
        C = np.array([X[lab == k].mean(0) if (lab == k).any() else C[k] for k in range(K)])
    P = np.hstack([C, np.full((K, 1), 255.0)])
else:
    P = load(pref).reshape(-1, 4)
P = P[(P[:, 3] > 200) & ~((P[:, 0] < 10) & (P[:, 1] > 245) & (P[:, 2] < 10))][:, :3]
pal = np.unique(P.astype(int), axis=0).astype(float)
if len(pal) > 48:   # 원화면 색이 많음 → 빈도 상위 28색
    u, c = np.unique(P.astype(int), axis=0, return_counts=True); pal = u[np.argsort(-c)[:28]].astype(float)
dark = pal[np.argsort(pal.sum(1))]
import glob
nfr = len(glob.glob(os.path.join(src, 'S_*.png')))
names = [[f'{d}_{k:02d}.png' for k in range(nfr)] for d in dirs] if nfr else [[d + '.png'] for d in dirs]
def cell64(path):
    a = load(path)
    al = a[..., 3:4] / 255
    C = int(os.environ.get('CELL', '64')); k = a.shape[0] // C   # CELL=128 이면 512 렌더 → 128칸
    pm = (a[..., :3] * al).reshape(C, k, C, k, 3).mean((1, 3))
    am = al.reshape(C, k, C, k, 1).mean((1, 3))
    rgb = np.where(am > 0, pm / np.maximum(am, 1e-6), 0)
    mask = am[..., 0] > 0.45
    idx = ((rgb[:, :, None, :] - pal[None, None]) ** 2).sum(-1).argmin(-1)
    col = pal[idx]
    # 외곽선 두께: 128칸 이상은 2칸(게임에서 절반으로 줄여 그리면 화면 1칸). OL 환경변수로 바꿀 수 있다.
    er = mask.copy()
    for _ in range(int(os.environ.get('OL', '2' if C >= 128 else '1'))):
        e2 = er.copy(); e2[1:] &= er[:-1]; e2[:-1] &= er[1:]; e2[:, 1:] &= er[:, :-1]; e2[:, :-1] &= er[:, 1:]
        e2[0] = e2[-1] = False; e2[:, 0] = e2[:, -1] = False; er = e2
    edge = mask & ~er
    redish = col[..., 0] > col[..., 2] + 25
    ol_red = dark[0] if True else None
    # 외곽선: 붉은 계열은 팔레트 중 가장 어두운 붉은색, 나머지는 가장 어두운 색
    reds = pal[pal[:, 0] > pal[:, 2] + 25]
    dr = reds[np.argsort(reds.sum(1))[0]] * 0.6 if len(reds) else dark[0]
    col[edge & redish] = dr; col[edge & ~redish] = dark[0]
    return np.dstack([col, np.where(mask, 255, 0)])
sheet = np.concatenate([np.concatenate([cell64(os.path.join(src, n)) for n in row], 1) for row in names], 0)
save(sheet, out); save(sheet, os.path.splitext(out)[0] + '_x4.png', 4)
print('palette', len(pal), 'saved', out)
