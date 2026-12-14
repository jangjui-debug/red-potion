import json,sys,time,urllib.request,urllib.parse
H=__import__('os').environ.get('COMFY_URL','http://COMFY_HOST:8188')   # set COMFY_URL to your ComfyUI server
src=sys.argv[1]; prompt=sys.argv[2]; out=sys.argv[3]; den=float(sys.argv[4]) if len(sys.argv)>4 else 0.5; sys.argv=sys.argv[:1]+sys.argv[5:]+['','','','']; seed=int(sys.argv[1]) if sys.argv[1] else 7
import uuid,os
b='----'+uuid.uuid4().hex; name='rp_i2i_'+uuid.uuid4().hex[:8]+'.png'
body=(('--%s\r\nContent-Disposition: form-data; name="image"; filename="%s"\r\nContent-Type: image/png\r\n\r\n'%(b,name)).encode()+open(src,'rb').read()+('\r\n--%s\r\nContent-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n--%s--\r\n'%(b,b)).encode())
up=json.load(urllib.request.urlopen(urllib.request.Request(H+'/upload/image',data=body,headers={'Content-Type':'multipart/form-data; boundary='+b}),timeout=60))
wf={
 "1":{"class_type":"UNETLoader","inputs":{"unet_name":"flux1-dev.safetensors","weight_dtype":"fp8_e4m3fn"}},
 "2":{"class_type":"DualCLIPLoader","inputs":{"clip_name1":"clip_l.safetensors","clip_name2":"t5xxl_fp8_e4m3fn_scaled.safetensors","type":"flux"}},
 "3":{"class_type":"VAELoader","inputs":{"vae_name":"ae.safetensors"}},
 "4":{"class_type":"LoraLoaderModelOnly","inputs":{"model":["1",0],"lora_name":"Retro-Pixel.safetensors","strength_model":0.9}},
 "5":{"class_type":"CLIPTextEncode","inputs":{"clip":["2",0],"text":prompt}},
 "6":{"class_type":"FluxGuidance","inputs":{"conditioning":["5",0],"guidance":3.5}},
 "7":{"class_type":"CLIPTextEncode","inputs":{"clip":["2",0],"text":""}},
 "20":{"class_type":"LoadImage","inputs":{"image":up["name"]}},
 "8":{"class_type":"VAEEncode","inputs":{"pixels":["20",0],"vae":["3",0]}},
 "9":{"class_type":"KSampler","inputs":{"model":["4",0],"positive":["6",0],"negative":["7",0],"latent_image":["8",0],"seed":seed,"steps":22,"cfg":1.0,"sampler_name":"euler","scheduler":"simple","denoise":den}},
 "10":{"class_type":"VAEDecode","inputs":{"samples":["9",0],"vae":["3",0]}},
 "11":{"class_type":"SaveImage","inputs":{"images":["10",0],"filename_prefix":"redpotion_test"}}}
req=urllib.request.Request(H+'/prompt',data=json.dumps({"prompt":wf}).encode(),headers={'Content-Type':'application/json'})
try: r=json.load(urllib.request.urlopen(req,timeout=30))
except urllib.error.HTTPError as e: print('ERR',e.code,e.read().decode()[:1500]); sys.exit(1)
pid=r['prompt_id']; print('queued',pid, r.get('node_errors'))
t=time.time()
while time.time()-t<420:
    time.sleep(4)
    hst=json.load(urllib.request.urlopen(H+'/history/'+pid,timeout=20))
    if pid in hst:
        st=hst[pid].get('status',{}); outs=hst[pid].get('outputs',{})
        if outs:
            im=list(outs.values())[0]['images'][0]
            q=urllib.parse.urlencode({'filename':im['filename'],'subfolder':im['subfolder'],'type':im['type']})
            open(out,'wb').write(urllib.request.urlopen(H+'/view?'+q,timeout=60).read()); print('saved',out,round(time.time()-t),'s'); sys.exit(0)
        if st.get('status_str')=='error': print('ERROR',json.dumps(st)[:1500]); sys.exit(2)
print('timeout')
