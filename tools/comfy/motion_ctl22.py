import json,sys,time,urllib.request,urllib.parse,uuid,os
H=__import__('os').environ.get('COMFY_URL','http://COMFY_HOST:8188')   # set COMFY_URL to your ComfyUI server
img,ctl,prompt,out=sys.argv[1],sys.argv[2],sys.argv[3],sys.argv[4]; length=int(os.environ.get("LEN","33")); seed=int(sys.argv[5]) if len(sys.argv)>5 else 5; strength=float(sys.argv[8]) if len(sys.argv)>8 else 1.0
W=int(sys.argv[6]) if len(sys.argv)>6 else 480; Hh=int(sys.argv[7]) if len(sys.argv)>7 else 480
# upload reference image
b='----'+uuid.uuid4().hex; name='redpotion_ref_'+os.path.basename(img)
body=(('--%s\r\nContent-Disposition: form-data; name="image"; filename="%s"\r\nContent-Type: image/png\r\n\r\n'%(b,name)).encode()+open(img,'rb').read()+('\r\n--%s\r\nContent-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n--%s--\r\n'%(b,b)).encode())
up=json.load(urllib.request.urlopen(urllib.request.Request(H+'/upload/image',data=body,headers={'Content-Type':'multipart/form-data; boundary='+b}),timeout=60)); print('uploaded',up)
cname='redpotion_ctl_'+os.path.basename(ctl)
body=(('--%s\r\nContent-Disposition: form-data; name="image"; filename="%s"\r\nContent-Type: video/mp4\r\n\r\n'%(b,cname)).encode()+open(ctl,'rb').read()+('\r\n--%s\r\nContent-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n--%s--\r\n'%(b,b)).encode())
upc=json.load(urllib.request.urlopen(urllib.request.Request(H+'/upload/image',data=body,headers={'Content-Type':'multipart/form-data; boundary='+b}),timeout=60)); print('uploaded',upc)
STEPS=int(os.environ.get('STEPS','20')); CFG=float(os.environ.get('CFG','3.5'))
mk=os.environ.get('MASK')
if mk:
    mname='redpotion_mask_'+os.path.basename(mk)
    body=(('--%s\r\nContent-Disposition: form-data; name="image"; filename="%s"\r\nContent-Type: video/mp4\r\n\r\n'%(b,mname)).encode()+open(mk,'rb').read()+('\r\n--%s\r\nContent-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n--%s--\r\n'%(b,b)).encode())
    upm=json.load(urllib.request.urlopen(urllib.request.Request(H+'/upload/image',data=body,headers={'Content-Type':'multipart/form-data; boundary='+b}),timeout=60)); print('uploaded',upm)
neg="blurry, smooth shading, photo, 3d render, extra limbs, deformed, text, watermark, camera movement, zoom, background scenery, multiple characters"
wf={
 "1":{"class_type":"UNETLoader","inputs":{"unet_name":"wan2.2_fun_vace_high_noise_14B_fp8_scaled.safetensors","weight_dtype":"default"}},
 "21":{"class_type":"UNETLoader","inputs":{"unet_name":"wan2.2_fun_vace_low_noise_14B_fp8_scaled.safetensors","weight_dtype":"default"}},
 "24":{"class_type":"ModelSamplingSD3","inputs":{"model":["21",0],"shift":8.0}},
 "2":{"class_type":"CLIPLoader","inputs":{"clip_name":"umt5_xxl_fp8_e4m3fn_scaled.safetensors","type":"wan"}},
 "3":{"class_type":"VAELoader","inputs":{"vae_name":"wan_2.1_vae.safetensors"}},
 "4":{"class_type":"ModelSamplingSD3","inputs":{"model":["1",0],"shift":8.0}},
 "5":{"class_type":"CLIPTextEncode","inputs":{"clip":["2",0],"text":prompt}},
 "6":{"class_type":"CLIPTextEncode","inputs":{"clip":["2",0],"text":neg}},
 "7":{"class_type":"LoadImage","inputs":{"image":up['name']}},
 "8":{"class_type":"WanVaceToVideo","inputs":{"positive":["5",0],"negative":["6",0],"vae":["3",0],"width":W,"height":Hh,"length":length,"batch_size":1,"strength":strength,"reference_image":["7",0],"control_video":["14",0]}},
 "13":{"class_type":"LoadVideo","inputs":{"file":upc['name']}},
 "14":{"class_type":"GetVideoComponents","inputs":{"video":["13",0]}},
 "29":{"class_type":"KSamplerAdvanced","inputs":{"model":["4",0],"add_noise":"enable","noise_seed":seed,"steps":STEPS,"cfg":CFG,"sampler_name":"euler","scheduler":"simple","positive":["8",0],"negative":["8",1],"latent_image":["8",2],"start_at_step":0,"end_at_step":STEPS//2,"return_with_leftover_noise":"enable"}},
 "9":{"class_type":"KSamplerAdvanced","inputs":{"model":["24",0],"add_noise":"disable","noise_seed":seed,"steps":STEPS,"cfg":CFG,"sampler_name":"euler","scheduler":"simple","positive":["8",0],"negative":["8",1],"latent_image":["29",0],"start_at_step":STEPS//2,"end_at_step":10000,"return_with_leftover_noise":"disable"}},
 "10":{"class_type":"TrimVideoLatent","inputs":{"samples":["9",0],"trim_amount":["8",3]}},
 "11":{"class_type":"VAEDecode","inputs":{"samples":["10",0],"vae":["3",0]}},
 "12":{"class_type":"SaveWEBM","inputs":{"images":["11",0],"filename_prefix":"redpotion_motion22","codec":"vp9","fps":16.0,"crf":20.0}}}
if mk:
    wf["15"]={"class_type":"LoadVideo","inputs":{"file":upm['name']}}
    wf["16"]={"class_type":"GetVideoComponents","inputs":{"video":["15",0]}}
    wf["17"]={"class_type":"ImageToMask","inputs":{"image":["16",0],"channel":"red"}}
    wf["8"]["inputs"]["control_masks"]=["17",0]
if os.environ.get('NOREF'): wf["8"]["inputs"].pop("reference_image")
try: r=json.load(urllib.request.urlopen(urllib.request.Request(H+'/prompt',data=json.dumps({"prompt":wf}).encode(),headers={'Content-Type':'application/json'}),timeout=30))
except urllib.error.HTTPError as e: print('ERR',e.code,e.read().decode()[:2000]); sys.exit(1)
pid=r['prompt_id']; print('queued',pid,r.get('node_errors')); t=time.time()
while time.time()-t<3600:
    time.sleep(5)
    hst=json.load(urllib.request.urlopen(H+'/history/'+pid,timeout=20))
    if pid in hst:
        st=hst[pid].get('status',{}); outs=hst[pid].get('outputs',{})
        if '12' in outs:
            o=outs['12']; im=(o.get('images') or o.get('gifs') or o.get('videos') or list(o.values())[0])[0]
            q=urllib.parse.urlencode({'filename':im['filename'],'subfolder':im.get('subfolder',''),'type':im.get('type','output')})
            open(out,'wb').write(urllib.request.urlopen(H+'/view?'+q,timeout=120).read()); print('saved',out,round(time.time()-t),'s'); sys.exit(0)
        if st.get('status_str')=='error': print('ERROR',json.dumps(st)[:2500]); sys.exit(2)
print('timeout')
