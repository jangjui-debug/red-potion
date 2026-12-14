#!/usr/bin/env python3
"""타일 무늬를 이음새 없게: 가장자리를 잘라내고 맞은편 가장자리와 겹쳐 섞는다(뒤집지 않으므로 무늬가 거울처럼 되지 않는다).
쓰기: seamless.py <in.png> <out.png> [출력 크기 256] [겹침 72]"""
import sys, subprocess, os, numpy as np
FF=os.path.expanduser('~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg')
src,dst=sys.argv[1],sys.argv[2]; size=int(sys.argv[3]) if len(sys.argv)>3 else 256; o=int(sys.argv[4]) if len(sys.argv)>4 else 72
raw=subprocess.run([FF,'-loglevel','error','-i',src,'-vf','crop=448:448:32:32','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
a=np.frombuffer(raw,np.uint8).reshape(448,448,3).astype(np.float64); W=448
t=np.linspace(0,1,o)[None,:,None]
h=np.concatenate([a[:,W-o:]*(1-t)+a[:,:o]*t, a[:,o:W-o]],axis=1)
t=np.linspace(0,1,o)[:,None,None]
v=np.concatenate([h[W-o:]*(1-t)+h[:o]*t, h[o:W-o]],axis=0)
out=np.clip(v+.5,0,255).astype(np.uint8); n=out.shape[0]
subprocess.run([FF,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{n}x{n}','-i','-','-vf',f'scale={size}:{size}:flags=area','-frames:v','1',dst],input=out.tobytes(),check=True)
