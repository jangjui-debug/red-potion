"""gen_kontext.py <기준그림> <장면그림|-> "<지시>" <out.png> [denoise=0.75] [seed=7]
Flux Kontext: 기준 그림을 ReferenceLatent로 고정하고, 장면 그림(VACE 프레임)을 img2img로 다시 칠한다. 장면이 '-'이면 기준 그림 크기의 빈 바탕에서 새로 그린다.
환경변수: LORA(픽셀 LoRA 강도, 기본 0.5, 0이면 안 씀), GUID(기본 2.5), STEPS(기본 22)"""
import json,sys,time,urllib.request,urllib.parse,uuid,os
H=__import__('os').environ.get('COMFY_URL','http://COMFY_HOST:8188')   # set COMFY_URL to your ComfyUI server
ref,scene,prompt,out=sys.argv[1:5]; den=float(sys.argv[5]) if len(sys.argv)>5 else 0.75; seed=int(sys.argv[6]) if len(sys.argv)>6 else 7
LORA=float(os.environ.get('LORA','0.5')); GUID=float(os.environ.get('GUID','2.5')); STEPS=int(os.environ.get('STEPS','22'))
def up(p):
    b='----'+uuid.uuid4().hex; name='rp_k_'+uuid.uuid4().hex[:8]+'.png'
    body=(('--%s\r\nContent-Disposition: form-data; name="image"; filename="%s"\r\nContent-Type: image/png\r\n\r\n'%(b,name)).encode()+open(p,'rb').read()+('\r\n--%s\r\nContent-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n--%s--\r\n'%(b,b)).encode())
    return json.load(urllib.request.urlopen(urllib.request.Request(H+'/upload/image',data=body,headers={'Content-Type':'multipart/form-data; boundary='+b}),timeout=60))['name']
wf={
 "1":{"class_type":"UNETLoader","inputs":{"unet_name":"flux1-dev-kontext_fp8_scaled.safetensors","weight_dtype":"default"}},
 "2":{"class_type":"DualCLIPLoader","inputs":{"clip_name1":"clip_l.safetensors","clip_name2":"t5xxl_fp8_e4m3fn_scaled.safetensors","type":"flux"}},
 "3":{"class_type":"VAELoader","inputs":{"vae_name":"ae.safetensors"}},
 "5":{"class_type":"CLIPTextEncode","inputs":{"clip":["2",0],"text":prompt}},
 "20":{"class_type":"LoadImage","inputs":{"image":up(ref)}},
 "21":{"class_type":"FluxKontextImageScale","inputs":{"image":["20",0]}},
 "22":{"class_type":"VAEEncode","inputs":{"pixels":["21",0],"vae":["3",0]}},
 "23":{"class_type":"ReferenceLatent","inputs":{"conditioning":["5",0],"latent":["22",0]}},
 "6":{"class_type":"FluxGuidance","inputs":{"conditioning":["23",0],"guidance":GUID}},
 "7":{"class_type":"ConditioningZeroOut","inputs":{"conditioning":["5",0]}},
 "10":{"class_type":"VAEDecode","inputs":{"samples":["9",0],"vae":["3",0]}},
 "11":{"class_type":"SaveImage","inputs":{"images":["10",0],"filename_prefix":"redpotion_kontext"}}}
model=["1",0]
if LORA>0:
    wf["4"]={"class_type":"LoraLoaderModelOnly","inputs":{"model":["1",0],"lora_name":"Retro-Pixel.safetensors","strength_model":LORA}}; model=["4",0]
if scene=='-':
    lat=["22",0]; den=1.0
elif os.environ.get('STITCH')=='1':
    wf["30"]={"class_type":"LoadImage","inputs":{"image":up(scene)}}
    wf["33"]={"class_type":"ImageStitch","inputs":{"image1":["20",0],"image2":["30",0],"direction":"right","match_image_size":True,"spacing_width":0,"spacing_color":"white"}}
    wf["21"]["inputs"]["image"]=["33",0]
    wf["34"]={"class_type":"FluxKontextImageScale","inputs":{"image":["20",0]}}
    wf["35"]={"class_type":"VAEEncode","inputs":{"pixels":["34",0],"vae":["3",0]}}
    lat=["35",0]; den=1.0
else:
    wf["30"]={"class_type":"LoadImage","inputs":{"image":up(scene)}}
    wf["31"]={"class_type":"FluxKontextImageScale","inputs":{"image":["30",0]}}
    wf["32"]={"class_type":"VAEEncode","inputs":{"pixels":["31",0],"vae":["3",0]}}
    lat=["32",0]
wf["9"]={"class_type":"KSampler","inputs":{"model":model,"positive":["6",0],"negative":["7",0],"latent_image":lat,"seed":seed,"steps":STEPS,"cfg":1.0,"sampler_name":"euler","scheduler":"simple","denoise":den}}
try: r=json.load(urllib.request.urlopen(urllib.request.Request(H+'/prompt',data=json.dumps({"prompt":wf}).encode(),headers={'Content-Type':'application/json'}),timeout=30))
except urllib.error.HTTPError as e: print('ERR',e.code,e.read().decode()[:1500]); sys.exit(1)
pid=r['prompt_id']; t=time.time()
while time.time()-t<900:
    time.sleep(3)
    h=json.load(urllib.request.urlopen(H+'/history/'+pid,timeout=20))
    if pid in h:
        st=h[pid].get('status',{}); outs=h[pid].get('outputs',{})
        if outs:
            im=list(outs.values())[0]['images'][0]
            q=urllib.parse.urlencode({'filename':im['filename'],'subfolder':im['subfolder'],'type':im['type']})
            open(out,'wb').write(urllib.request.urlopen(H+'/view?'+q,timeout=60).read()); print('saved',out,round(time.time()-t),'s'); sys.exit(0)
        if st.get('status_str')=='error': print('ERROR',json.dumps(st)[:1500]); sys.exit(2)
print('timeout')
