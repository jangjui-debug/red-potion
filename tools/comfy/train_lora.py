#!/usr/bin/env python3
"""ComfyUI 기본 학습 노드로 캐릭터 전용 LoRA를 만든다.
쓰기: train_lora.py <이미지 폴더(512 정사각 PNG)> <이름> "<캡션>" [steps 400] [rank 16] [lr 0.0004]"""
import sys, os, json, time, uuid, urllib.request, glob
H=__import__('os').environ.get('COMFY_URL','http://COMFY_HOST:8188')   # set COMFY_URL to your ComfyUI server
d,name,cap=sys.argv[1],sys.argv[2],sys.argv[3]; steps=int(sys.argv[4]) if len(sys.argv)>4 else 400; rank=int(sys.argv[5]) if len(sys.argv)>5 else 16; lr=float(sys.argv[6]) if len(sys.argv)>6 else 4e-4
sub='rp_'+name
for p in sorted(glob.glob(d+'/*.png')):
    b='----'+uuid.uuid4().hex; fn=os.path.basename(p)
    body=(f'--{b}\r\nContent-Disposition: form-data; name="image"; filename="{fn}"\r\nContent-Type: image/png\r\n\r\n').encode()+open(p,'rb').read()+(f'\r\n--{b}\r\nContent-Disposition: form-data; name="subfolder"\r\n\r\n{sub}\r\n--{b}\r\nContent-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n--{b}--\r\n').encode()
    urllib.request.urlopen(urllib.request.Request(H+'/upload/image',data=body,headers={'Content-Type':'multipart/form-data; boundary='+b}),timeout=60).read()
print('uploaded', len(glob.glob(d+'/*.png')))
wf={
 "1":{"class_type":"UNETLoader","inputs":{"unet_name":"flux1-dev.safetensors","weight_dtype":os.environ.get("WD","fp8_e4m3fn")}},
 "2":{"class_type":"DualCLIPLoader","inputs":{"clip_name1":"clip_l.safetensors","clip_name2":"t5xxl_fp8_e4m3fn_scaled.safetensors","type":"flux"}},
 "3":{"class_type":"VAELoader","inputs":{"vae_name":"ae.safetensors"}},
 "4":{"class_type":"LoadImageDataSetFromFolder","inputs":{"folder":sub}},
 "5":{"class_type":"PrimitiveString","inputs":{"value":cap}},
 "6":{"class_type":"MakeTrainingDataset","inputs":{"images":["4",0],"vae":["3",0],"clip":["2",0],"texts":["5",0]}},
 "7":{"class_type":"TrainLoraNode","inputs":{"model":["1",0],"latents":["6",0],"positive":["6",1],"batch_size":1,"grad_accumulation_steps":1,"steps":steps,"learning_rate":lr,"rank":rank,"optimizer":"AdamW","loss_function":"MSE","seed":int(os.environ.get("SEED","7")),"training_dtype":os.environ.get("TD","none"),"lora_dtype":"bf16","quantized_backward":os.environ.get("QB","1")=="1","algorithm":"LoRA","gradient_checkpointing":os.environ.get("GC","1")=="1","checkpoint_depth":1,"offloading":os.environ.get("OFFLOAD","1")=="1","existing_lora":"[None]","bucket_mode":False,"bypass_mode":os.environ.get("BP","1")=="1"}},
 "8":{"class_type":"SaveLoRA","inputs":{"lora":["7",0],"prefix":"loras/"+name,"steps":["7",2]}}}
try: r=json.load(urllib.request.urlopen(urllib.request.Request(H+'/prompt',data=json.dumps({"prompt":wf}).encode(),headers={'Content-Type':'application/json'}),timeout=30))
except urllib.error.HTTPError as e: print('ERR',e.code,e.read().decode()[:3000]); sys.exit(1)
pid=r['prompt_id']; print('queued',pid,r.get('node_errors')); t=time.time()
while time.time()-t<7200:
    time.sleep(20)
    h=json.load(urllib.request.urlopen(H+'/history/'+pid,timeout=20))
    if pid in h:
        st=h[pid].get('status',{}); print('status',st.get('status_str'),round(time.time()-t),'s')
        if st.get('status_str')=='error': print(json.dumps(st)[:3000]); sys.exit(2)
        print(json.dumps(h[pid].get('outputs',{}))[:800]); sys.exit(0)
print('timeout')
