// game/에서 osascript -l JavaScript tools/v108-overview.js
ObjC.import('Cocoa');
ObjC.import('WebKit');
function run() {
  const root=$.NSFileManager.defaultManager.currentDirectoryPath.js+'/검사화면/';
  const cases=[
    ['늑대 돌진 · 숲 가장자리','field-forest_edge_off_확대','연출 끔'],
    ['광산 오우거 · 다섯 갈래 균열','mine-arena_high_확대','연출 켬'],
    ['대초원 족장 · 쌍돌진','steppe-grass_high_확대','연출 켬'],
    ['오크 족장의 고리 · 물약과 법사 불덩이','field-dirt_high_물약과불덩이','일반 시야'],
    ['같은 장면 · 적색맹 모의 화면','field-dirt_high_물약과불덩이','적색형'],
    ['같은 장면 · 녹색맹 모의 화면','field-dirt_high_물약과불덩이','녹색형']
  ];
  const html='<meta charset="utf-8">'+cases.flatMap((r,i)=>['전','후'].map((p,j)=>'<img id="i'+i+j+'" src="v108_'+p+'/'+r[1]+'.png">')).join('');
  const view=$.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,800,600),'','v108-review');
  view.mainFrame.loadHTMLStringBaseURL(html,$.NSURL.fileURLWithPath(root+'overview.html'));
  const evaluate=(fn,...args)=>JSON.parse(view.stringByEvaluatingJavaScriptFromString('JSON.stringify(('+fn+')('+args.map(a=>JSON.stringify(a)).join(',')+'))').js);
  let ready=false;
  for(let i=0;i<100 && !ready;i++){
    $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(.1));
    ready=evaluate(()=>document.images.length===12 && [...document.images].every(im=>im.complete && im.naturalWidth>0));
  }
  if(!ready)throw Error('원본 확대 캡처 누락');
  const rendered=evaluate(function(rows){
    const out=document.createElement('canvas');out.width=1160;out.height=140+rows.length*262+18;
    const g=out.getContext('2d');
    const label=(s,x,y,size,color,bold=false)=>{g.font=(bold?'bold ':'')+size+'px sans-serif';g.fillStyle=color;g.fillText(s,x,y);};
    g.fillStyle='#171822';g.fillRect(0,0,out.width,out.height);
    label('붉은 물약   /   적의 공격 예고',26,43,31,'#ffebbd',true);
    label('같은 자리에서 멈춘 게임 화면  ·  땅과 맞닿는 선, 돌진 방향, 고리 안의 안전지대를 비교하세요.',26,73,17,'#d1cbd5');
    label('v1.07   수정 전',26,119,23,'#d5cbd7',true);label('v1.08   수정 후',590,119,23,'#ffdf9d',true);
    // Machado et al., severity 1.0, linear sRGB; clamp before re-encoding.
    const matrices=[[.152286,1.052583,-.204868,.114503,.786281,.099216,-.003882,-.048116,1.051998],
      [.367322,.860646,-.227968,.280085,.672501,.047413,-.01182,.04294,.968881]];
    const linear=Array.from({length:256},(_,i)=>{const n=i/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4;});
    for(const [i,[name,,mode]] of rows.entries()){
      const y=140+i*262;
      label(name,26,y+19,21,'#f4efe8',true);label(mode,1009,y+19,16,'#c9b6dc');
      for(let j=0;j<2;j++){
        const im=document.getElementById('i'+i+j), x=26+j*564;
        g.drawImage(im,26,76,628,253,x,y+29,544,219);
        if(i<4)continue;
        const img=g.getImageData(x,y+29,544,219), pix=img.data,M=matrices[i-4];
        for(let n=0;n<pix.length;n+=4){
          const rgb=[linear[pix[n]],linear[pix[n+1]],linear[pix[n+2]]];
          for(let c=0;c<3;c++){
            const v=Math.max(0,Math.min(1,M[c*3]*rgb[0]+M[c*3+1]*rgb[1]+M[c*3+2]*rgb[2]));
            pix[n+c]=Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055));
          }
        }
        g.putImageData(img,x,y+29);
      }
    }
    const pixels=g.getImageData(0,0,out.width,out.height).data,rgb=new Uint8Array(out.width*out.height*3);
    for(let i=0,j=0;i<pixels.length;i+=4){rgb[j++]=pixels[i];rgb[j++]=pixels[i+1];rgb[j++]=pixels[i+2];}
    let bytes='';for(let i=0;i<rgb.length;i+=16384)bytes+=String.fromCharCode(...rgb.subarray(i,i+16384));
    return [out.width,out.height,btoa(bytes)];
  },cases);
  const [w,h,data]=rendered, path=root+'_모음_v108';
  if(!$.NSData.alloc.initWithBase64EncodedStringOptions(data,0).writeToFileAtomically(path+'.rgb',true))throw Error('모음 저장');
  const proc=$.NSTask.alloc.init;proc.launchPath='/usr/bin/python3';proc.arguments=['tools/v108-images.py',path+'.png',String(w),String(h)];proc.launch;proc.waitUntilExit;
  if(proc.terminationStatus)throw Error('PNG 출력 실패');
}
