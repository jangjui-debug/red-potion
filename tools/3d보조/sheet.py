"""sheet.py out.png cols cell img1 img2 ... : contact sheet with labels via ffmpeg"""
import sys, os, subprocess
FF = os.path.expanduser('~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg')
out, cols, cell = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
imgs = sys.argv[4:]
n = len(imgs)
args = [FF, '-y', '-loglevel', 'error']
for f in imgs:
    args += ['-i', f]
fc = ''
for i, f in enumerate(imgs):
    label = os.path.basename(f)[:-4]
    fc += "[%d:v]scale=%d:%d,drawtext=text='%s':x=6:y=6:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.6[v%d];" % (i, cell, cell, label, i)
fc += ''.join('[v%d]' % i for i in range(n))
layout = '|'.join('%d_%d' % (i % cols * cell, i // cols * cell) for i in range(n))
fc += 'xstack=inputs=%d:layout=%s:fill=black[o]' % (n, layout)
args += ['-filter_complex', fc, '-map', '[o]', out]
subprocess.run(args, check=True)
print(out)
