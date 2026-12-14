import json,sys,time,os,urllib.request,urllib.parse
H=__import__('os').environ.get('COMFY_URL','http://COMFY_HOST:8188')   # set COMFY_URL to your ComfyUI server
prompt=sys.argv[1]; out=sys.argv[2]; w=int(sys.argv[3]) if len(sys.argv)>3 else 768; h=int(sys.argv[4]) if len(sys.argv)>4 else 768; seed=int(sys.argv[5]) if len(sys.argv)>5 else 7
wf={
 "1":{"class_type":"UNETLoader","inputs":{"unet_name":"flux1-dev.safetensors","weight_dtype":"fp8_e4m3fn"}},
 "2":{"class_type":"DualCLIPLoader","inputs":{"clip_name1":"clip_l.safetensors","clip_name2":"t5xxl_fp8_e4m3fn_scaled.safetensors","type":"flux"}},
 "3":{"class_type":"VAELoader","inputs":{"vae_name":"ae.safetensors"}},
 "4":{"class_type":"LoraLoaderModelOnly","inputs":{"model":["1",0],"lora_name":"Retro-Pixel.safetensors","strength_model":float(os.environ.get("LORA","0.9"))}},
 "5":{"class_type":"CLIPTextEncode","inputs":{"clip":["2",0],"text":prompt}},
 "6":{"class_type":"FluxGuidance","inputs":{"conditioning":["5",0],"guidance":3.5}},
 "7":{"class_type":"CLIPTextEncode","inputs":{"clip":["2",0],"text":""}},
 "8":{"class_type":"EmptySD3LatentImage","inputs":{"width":w,"height":h,"batch_size":1}},
 "9":{"class_type":"KSampler","inputs":{"model":["4",0],"positive":["6",0],"negative":["7",0],"latent_image":["8",0],"seed":seed,"steps":22,"cfg":1.0,"sampler_name":"euler","scheduler":"simple","denoise":1.0}},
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
