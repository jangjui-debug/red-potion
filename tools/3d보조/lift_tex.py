"""lift_tex.py in.png out.png : 어둡게 구워진 텍스처를 감마로 밝히고 채도를 조금 올린다. env GAM(0.6) SATK(1.15)"""
import sys, os, subprocess, re, numpy as np
FF = os.path.expanduser('~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg')
src, out = sys.argv[1], sys.argv[2]
e = subprocess.run([FF, '-i', src], capture_output=True, text=True).stderr
w, h = map(int, re.search(r'Video:.*?, (\d{2,5})x(\d{2,5})', e).groups())
raw = subprocess.run([FF, '-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
a = np.frombuffer(raw, np.uint8).reshape(h, w, 3).astype(float) / 255
g = float(os.environ.get('GAM', '0.6')); k = float(os.environ.get('SATK', '1.15'))
mx = a.max(2, keepdims=True)
nv = mx ** g
if os.environ.get('KEEPDARK'):   # 무채색에 가까운 어두운 곳(검은 머리·바지)은 조금만 밝힌다
    mn = a.min(2, keepdims=True); sat = (mx - mn) / np.maximum(mx, 1e-4)
    kd = (sat < float(os.environ['KEEPDARK'])) & (mx < 0.30)
    nv = np.where(kd, np.minimum(mx * 1.35, 1), nv)
o = a * (nv / np.maximum(mx, 1e-4))
gray = o.mean(2, keepdims=True)
o = np.clip(gray + (o - gray) * k, 0, 1)
subprocess.run([FF, '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-i', '-', out], input=(o * 255).astype(np.uint8).tobytes(), check=True)
print('lift', w, h, 'mean %.3f -> %.3f' % (a.mean(), o.mean()))
