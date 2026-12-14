"""install_prop.py <원본 raw.png> <게임 그림.png> <W> <H> <가운데 x> <바닥 y> <최대 폭> <최대 높이>
원본에서 바탕을 지우고(cut_prop.py, 환경변수 STRICT·NOGREEN 그대로 전달) 게임 그림의 원래 캔버스(W×H)에
가운데 x·바닥 y 를 맞춰 얹는다. 기존 그림은 백업/맵점검_원본/ 에 한 번만 복사한다."""
import sys, os, subprocess, re, shutil, numpy as np
FF = os.path.expanduser('~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg')
R = '/Volumes/Workspace/게임작업/rpg/붉은물약/'
src, dst, W, H, cx, bottom, TW, TH = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:9])
bk = R + '백업/맵점검_원본/' + os.path.basename(dst)
if os.path.exists(dst) and not os.path.exists(bk): shutil.copy(dst, bk)
tmp = '/tmp/_prop_cut.png' if False else os.path.join(os.path.dirname(os.path.abspath(src)), '_cut_tmp.png')
subprocess.run(['python3', R + 'tools/3d보조/cut_prop.py', src, tmp], env={**os.environ, 'TW': str(TW), 'TH': str(TH)}, check=True, capture_output=True)
e = subprocess.run([FF, '-i', tmp], capture_output=True, text=True).stderr
w, h = map(int, re.search(r'Video:.*?, (\d+)x(\d+)', e).groups())
a = np.frombuffer(subprocess.run([FF, '-v', 'error', '-i', tmp, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], capture_output=True).stdout, np.uint8).reshape(h, w, 4)
if os.environ.get('KEEPBIG'):   # 받침을 지우고 남은 부스러기 제거: 가장 큰 덩어리의 KEEPBIG(비율) 미만 조각은 버린다
    from collections import deque
    a = a.copy(); m = a[..., 3] > 0; lab = np.zeros((h, w), int); sizes = [0]; n = 0
    for yy0, xx0 in zip(*np.nonzero(m)):
        if lab[yy0, xx0]: continue
        n += 1; lab[yy0, xx0] = n; q = deque([(yy0, xx0)]); c = 0
        while q:
            y, x = q.popleft(); c += 1
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < h and 0 <= xx < w and m[yy, xx] and not lab[yy, xx]: lab[yy, xx] = n; q.append((yy, xx))
        sizes.append(c)
    keep = np.array([c >= max(sizes) * float(os.environ['KEEPBIG']) for c in sizes]); a[~keep[lab], 3] = 0
    ys, xs = np.nonzero(a[..., 3]); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; h, w = a.shape[:2]
out = np.zeros((H, W, 4), np.uint8); x0 = int(cx - w / 2); y0 = bottom - h
sx, sy = max(0, -x0), max(0, -y0); ex, ey = min(W, x0 + w), min(H, y0 + h)
out[max(0, y0):ey, max(0, x0):ex] = a[sy:sy + ey - max(0, y0), sx:sx + ex - max(0, x0)]
subprocess.run([FF, '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{W}x{H}', '-i', '-', dst], input=out.tobytes(), check=True)
os.remove(tmp); print(os.path.basename(dst), w, h)
