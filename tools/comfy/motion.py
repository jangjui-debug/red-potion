import json,sys,time,urllib.request,urllib.parse,uuid,os
H=__import__('os').environ.get('COMFY_URL','http://COMFY_HOST:8188')   # set COMFY_URL to your ComfyUI server
img,prompt,out=sys.argv[1],sys.argv[2],sys.argv[3]; length=int(sys.argv[4]) if len(sys.argv)>4 else 33; seed=int(sys.argv[5]) if len(sys.argv)>5 else 5
W=int(sys.argv[6]) if len(sys.argv)>6 else 480; Hh=int(sys.argv[7]) if len(sys.argv)>7 else 480
# upload reference image
b='----'+uuid.uuid4().hex; name='redpotion_ref_'+os.path.basename(img)
body=(('--%s\r\nContent-Disposition: form-data; name="image"; filename="%s"\r\nContent-Type: image/png\r\n\r\n'%(b,name)).encode()+open(img,'rb').read()+('\r\n--%s\r\nContent-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n--%s--\r\n'%(b,b)).encode())
up=json.load(urllib.request.urlopen(urllib.request.Request(H+'/upload/image',data=body,headers={'Content-Type':'multipart/form-data; boundary='+b}),timeout=60)); print('uploaded',up)
neg="blurry, smooth shading, photo, 3d render, extra limbs, deformed, text, watermark, camera movement, zoom, background scenery, multiple characters"
wf={
 "1":{"class_type":"UNETLoader","inputs":{"unet_name":"wan2.1_vace_1.3B_fp16.safetensors","weight_dtype":"default"}},
 "2":{"class_type":"CLIPLoader","inputs":{"clip_name":"umt5_xxl_fp8_e4m3fn_scaled.safetensors","type":"wan"}},
 "3":{"class_type":"VAELoader","inputs":{"vae_name":"wan_2.1_vae.safetensors"}},
 "4":{"class_type":"ModelSamplingSD3","inputs":{"model":["1",0],"shift":8.0}},
 "5":{"class_type":"CLIPTextEncode","inputs":{"clip":["2",0],"text":prompt}},
 "6":{"class_type":"CLIPTextEncode","inputs":{"clip":["2",0],"text":neg}},
 "7":{"class_type":"LoadImage","inputs":{"image":up['name']}},
 "8":{"class_type":"WanVaceToVideo","inputs":{"positive":["5",0],"negative":["6",0],"vae":["3",0],"width":W,"height":Hh,"length":length,"batch_size":1,"strength":1.0,"reference_image":["7",0]}},
 "9":{"class_type":"KSampler","inputs":{"model":["4",0],"positive":["8",0],"negative":["8",1],"latent_image":["8",2],"seed":seed,"steps":25,"cfg":6.0,"sampler_name":"uni_pc","scheduler":"simple","denoise":1.0}},
 "10":{"class_type":"TrimVideoLatent","inputs":{"samples":["9",0],"trim_amount":["8",3]}},
 "11":{"class_type":"VAEDecode","inputs":{"samples":["10",0],"vae":["3",0]}},
 "12":{"class_type":"SaveWEBM","inputs":{"images":["11",0],"filename_prefix":"redpotion_motion","codec":"vp9","fps":16.0,"crf":20.0}}}
try: r=json.load(urllib.request.urlopen(urllib.request.Request(H+'/prompt',data=json.dumps({"prompt":wf}).encode(),headers={'Content-Type':'application/json'}),timeout=30))
except urllib.error.HTTPError as e: print('ERR',e.code,e.read().decode()[:2000]); sys.exit(1)
pid=r['prompt_id']; print('queued',pid,r.get('node_errors')); t=time.time()
while time.time()-t<900:
    time.sleep(5)
    hst=json.load(urllib.request.urlopen(H+'/history/'+pid,timeout=20))
    if pid in hst:
        st=hst[pid].get('status',{}); outs=hst[pid].get('outputs',{})
        if outs:
            o=list(outs.values())[0]; im=(o.get('images') or o.get('gifs') or o.get('videos') or list(o.values())[0])[0]
            q=urllib.parse.urlencode({'filename':im['filename'],'subfolder':im.get('subfolder',''),'type':im.get('type','output')})
            open(out,'wb').write(urllib.request.urlopen(H+'/view?'+q,timeout=120).read()); print('saved',out,round(time.time()-t),'s'); sys.exit(0)
        if st.get('status_str')=='error': print('ERROR',json.dumps(st)[:2500]); sys.exit(2)
print('timeout')
