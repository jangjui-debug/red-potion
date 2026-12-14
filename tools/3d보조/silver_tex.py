import sys, os, subprocess, numpy as np
FF = os.path.expanduser('~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg')
src, out = sys.argv[1], sys.argv[2]; N = 2048
raw = subprocess.run([FF, '-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
a = np.frombuffer(raw, np.uint8).reshape(N, N, 3).astype(float)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
mx = a.max(2); mn = a.min(2); sat = (mx - mn) / np.maximum(mx, 1)
# 살색: 밝고 주황빛(r>g>b), 채도 중간
skin = (mx > 135) & (r > g) & (g > b) & (sat > 0.18) & (sat < 0.62) & ((r - b) > 30)
red = (r > 90) & (r > g * 1.8) & (r > b * 1.8)
gold = (mx > 120) & (r > b * 1.5) & (g > b * 1.25) & (sat > 0.4)
prot = skin.copy()
for _ in range(int(os.environ.get('GROW', '26'))):
    n = prot.copy(); n[1:] |= prot[:-1]; n[:-1] |= prot[1:]; n[:, 1:] |= prot[:, :-1]; n[:, :-1] |= prot[:, 1:]; prot = n
m = (mx < float(os.environ.get('VMAX', '135'))) & ((sat < float(os.environ.get("SAT", "0.55"))) | (mx < 60)) & ~prot & ~red & ~gold
v = mx / 135
gr = float(os.environ.get("G0","78")) + 135 * np.clip(v, 0, 1) ** 0.55
o = a.copy()
# 살색 밝게(구울 때 어둡게 박힌 얼굴): 보호 구역 안의 따뜻한 색만
warm = prot & (r > g) & (g >= b) & (mx > 60) & ~red
k = float(os.environ.get('SKIN', '1.38'))
o[warm] = np.clip(a[warm] * k + 8, 0, 255)
o[m] = np.stack([gr * 0.95, gr * 0.98, gr * 1.05], -1)[m]
subprocess.run([FF, '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{N}x{N}', '-i', '-', out], input=np.clip(o, 0, 255).astype(np.uint8).tobytes(), check=True)
print('silver %.1f%% skin %.1f%% prot %.1f%%' % (m.mean() * 100, skin.mean() * 100, prot.mean() * 100))
