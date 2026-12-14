"""nored.py <시트 폴더> : 적 그림의 붉은 픽셀을 호박색으로 바꾼다(빨강은 주인공·물약 전용). _x4 미리보기는 건너뜀."""
import sys, os, glob, subprocess, re, numpy as np
FF = os.path.expanduser('~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg')
tot = 0
for p in sorted(glob.glob(os.path.join(sys.argv[1], '*.png'))):
    if p.endswith('_x4.png'): continue
    e = subprocess.run([FF, '-i', p], capture_output=True, text=True).stderr
    w, h = map(int, re.search(r'Video:.*?, (\d{1,5})x(\d{1,5})', e).groups())
    raw = subprocess.run([FF, '-v', 'error', '-i', p, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], capture_output=True).stdout
    a = np.frombuffer(raw, np.uint8).reshape(h, w, 4).astype(float).copy()
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = (a[..., 3] > 0) & (r > 110) & (r > g * 1.7) & (r > b * 1.5)
    if m.any():
        v = r[m]
        a[m, 0] = np.clip(v * 1.02, 0, 255); a[m, 1] = np.clip(v * 0.66, 0, 255); a[m, 2] = np.clip(v * 0.18, 0, 255)
        subprocess.run([FF, '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{w}x{h}', '-i', '-', p], input=a.astype(np.uint8).tobytes(), check=True)
        tot += int(m.sum())
print('nored px', tot)
