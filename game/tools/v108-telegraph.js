// jsc tools/v108-telegraph.js -- . [--csv]
// The WebKit capture writes actual sRGB pairs from point-matched exposures.
// Recompute all ratios in JSC, including the two 100% color-vision simulations.
const root=arguments[0] || '.';
const directory=root+'/검사화면/';
const inventory=JSON.parse(readFile(directory+'v108_검사목록.json'));
const modes=['high','off'];
const visions=['일반','적색형','녹색형'];
const matrices=[null,
  [.152286,1.052583,-.204868,.114503,.786281,.099216,-.003882,-.048116,1.051998],
  [.367322,.860646,-.227968,.280085,.672501,.047413,-.011820,.042940,.968881]];
function check(ok,message) { if(!ok)throw Error(message); }
function luminance(rgb,matrix) {
  const linear=rgb.map(byte=>{
    check(Number.isInteger(byte) && byte>=0 && byte<=255,'RGB 범위');
    const n=byte/255;
    return n<=.04045?n/12.92:((n+.055)/1.055)**2.4;
  });
  const channels=matrix?[0,3,6].map(i=>Math.min(1,Math.max(0,
    matrix[i]*linear[0]+matrix[i+1]*linear[1]+matrix[i+2]*linear[2]))):linear;
  return .2126*channels[0]+.7152*channels[1]+.0722*channels[2];
}
function reading(pair,k) {
  if(!pair.length)return 1; // No exposed outline at any sampled location.
  const bg=luminance(pair.slice(1,4),matrices[k])+.05, ink=luminance(pair.slice(4,7),matrices[k])+.05;
  const ratio=Math.max(bg,ink)/Math.min(bg,ink);
  check(pair.length===9 && Number.isInteger(pair[7]) && Number.isInteger(pair[8]) &&
    Math.abs(ratio-pair[0])<1e-7,'픽셀과 기록된 대비가 다름');
  return ratio;
}
let signature=2166136261;
for (const name of ['js/game.js','js/gfx.js','js/post.js','js/dungeon.js','js/boss_parts.js','js/data.js','tools/v108-scenes.js','tools/v108-capture.js']) {
  for(const c of readFile(root+'/'+name))signature=Math.imul(signature^c.codePointAt(0),16777619);
}
// Do not reuse evidence after a floor texture, procedural tile or palette is edited.
const crcTable=Array.from({length:256},(_,n)=>{
  for(let bit=0;bit<8;bit++)n=n&1?(n>>>1)^0xedb88320:n>>>1;
  return n;
});
for(const [path,expected] of Object.entries(inventory.terrain)){
  let crc=-1;
  for(const byte of readFile(root+'/'+path,'binary'))crc=crcTable[(crc^byte)&255]^(crc>>>8);
  check((~crc>>>0)===expected,path+' 바닥 그림 변경. 다시 촬영하고 검사목록을 갱신하세요.');
}
const exportCsv=Array.from(arguments).includes('--csv');
const rows=['바닥,연출,경고,시야,전 대비,전 바탕,전 경고,전 x,전 y,후 대비,후 바탕,후 경고,후 x,후 y,전 보인 지점,후 보인 지점,후 검사 지점'];
const hex=rgb=>'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('');
const csvPair=(pair,ratio)=>pair.length?[ratio.toFixed(3),hex(pair.slice(1,4)),hex(pair.slice(4,7)),pair[7],pair[8]]:['가림','','','',''];
let lowest=Infinity,count=0;
check(new Set(inventory.places).size===inventory.places.length && new Set(inventory.cases).size===inventory.cases.length,'중복된 검사 목록');
for (const place of inventory.places) for(const mode of modes){
  const id=place+'_'+mode;
  const [before,after]=['전','후'].map(phase=>{
    const dir=directory+'v108_'+phase+'/';
    const png=readFile(dir+id+'.png','binary');
    check(png.length>1000 && png[0]===137 && png[1]===80 && png[2]===78 && png[3]===71,'캡처 누락 '+id);
    const d=JSON.parse(readFile(dir+'측정/'+id+'.json'));
    check(d.mode===mode && d.place.id===place && d.rows.length===inventory.cases.length &&
      JSON.stringify(d.cases)===JSON.stringify(inventory.cases),'장면 누락 '+id);
    return d;
  });
  check(after.sig===(signature>>>0),id+' 렌더러 변경. osascript -l JavaScript tools/v108-capture.js 후 로 다시 촬영하세요.');
  check(before.place.x===after.place.x && before.place.y===after.place.y,'비교 위치 '+id);
  after.rows.forEach((row,i)=>{
    const label=id+' / '+inventory.cases[i], old=before.rows[i];
    check(row.probes>=2 && row.n>=Math.ceil(row.probes*.75) && row.n<=row.probes,'윤곽 가림 '+label);
    check(row.worst.length===3 && row.worst.every(p=>p.length===9),'픽셀 누락 '+label);
    for(let k=0;k<3;k++){
      const prior=reading(old.worst[k],k), ratio=reading(row.worst[k],k);
      check(ratio>=3,label+' '+visions[k]+' '+ratio.toFixed(4)+':1');
      lowest=Math.min(lowest,ratio);
      if(exportCsv)rows.push([place,mode==='high'?'켬':'끔',inventory.cases[i],visions[k],...csvPair(old.worst[k],prior),
        ...csvPair(row.worst[k],ratio),old.n,row.n,row.probes].join(','));
    }
    count++;
  });
}
if(exportCsv)writeFile(directory+'v108_대비표.csv','\ufeff'+rows.join('\n')+'\n');
print('v1.08 통과 · '+inventory.places.length+'곳 × 2설정 × '+inventory.cases.length+'경고 · '+count+'장면 · 3시야 최저 '+lowest.toFixed(3)+':1');
