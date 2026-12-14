// JavaScriptCore has no DOM image decoder. Read the alpha channel of the game's
// non-interlaced 8-bit RGBA PNGs for pixel placement checks.
function pngAlpha(bytes) {
  const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const w=dv.getUint32(16), h=dv.getUint32(20);
  if (bytes[24]!==8 || bytes[25]!==6 || bytes[28]!==0) throw Error('Expected RGBA8 PNG');
  const data=new Uint8Array(bytes.length);
  let size=0;
  for (let i=8;i+12<=bytes.length;) {
    const n=dv.getUint32(i);
    if (dv.getUint32(i+4)===0x49444154) {
      data.set(bytes.subarray(i+8,i+8+n),size); size+=n;
    }
    i+=n+12;
  }
  let bit=16; // zlib header precedes the DEFLATE blocks.
  function bits(n) {
    let v=0;
    for(let i=0;i<n;i++,bit++) v|=((data[bit>>3]>>(bit&7))&1)<<i;
    if (bit>size*8) throw Error('Truncated IDAT');
    return v;
  }
  function tree(lengths) {
    const counts=Array(16).fill(0), next=[0], rows=Array.from({length:16},()=>[]);
    for(const n of lengths) if(n) counts[n]++;
    for(let n=1;n<=15;n++) next[n]=(next[n-1]+counts[n-1])*2;
    lengths.forEach((n,s)=>{if(n) rows[n][next[n]++]=s;});
    return rows;
  }
  function symbol(rows) {
    let code=0;
    for(let n=1;n<=15;n++) {
      code=code*2+bits(1);
      if(rows[n][code]!==undefined) return rows[n][code];
    }
    throw Error('Invalid Huffman code');
  }
  const raw=new Uint8Array((w*4+1)*h);
  let p=0,last;
  do {
    last=bits(1);
    const type=bits(2);
    if(type===0) {
      bit=(bit+7)&~7;
      const len=bits(16);
      if ((len^bits(16))!==65535) throw Error('Invalid stored block');
      for(let i=0;i<len;i++) raw[p++]=bits(8);
      continue;
    }
    let lit,dist;
    if(type===1) {
      lit=tree(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));
      dist=tree(Array(32).fill(5));
    } else if(type===2) {
      const nl=bits(5)+257, nd=bits(5)+1, nc=bits(4)+4;
      const order=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15], alphabet=Array(19).fill(0);
      for(let i=0;i<nc;i++) alphabet[order[i]]=bits(3);
      const codes=tree(alphabet), lens=[];
      while(lens.length<nl+nd) {
        const s=symbol(codes);
        if(s<16) lens.push(s);
        else {
          const count=s===16?3+bits(2):s===17?3+bits(3):11+bits(7);
          lens.push(...Array(count).fill(s===16?lens.at(-1):0));
        }
      }
      lit=tree(lens.slice(0,nl)); dist=tree(lens.slice(nl));
    } else throw Error('Invalid block type');
    for (;;) {
      const s=symbol(lit);
      if(s===256) break;
      if(s<256) {raw[p++]=s;continue;}
      const l=s-257, le=Math.max(0,(l>>2)-1);
      const len=l===28?258:l<8?l+3:3+((4+(l%4))<<le)+bits(le);
      const d=symbol(dist), de=Math.max(0,(d>>1)-1);
      const back=d<4?d+1:1+((2+(d%2))<<de)+bits(de);
      for(let i=0;i<len;i++,p++) raw[p]=raw[p-back];
    }
  } while(!last);
  if(p!==raw.length) throw Error('Invalid PNG scanline length');
  const stride=w*4+1, alpha=new Uint8Array(w*h);
  for(let y=0;y<h;y++) {
    const start=y*stride, filter=raw[start];
    for(let i=4;i<stride;i+=4) {
      const k=start+i, a=i>4?raw[k-4]:0, b=y?raw[k-stride]:0, c=y&&i>4?raw[k-stride-4]:0;
      const q=a+b-c, da=Math.abs(q-a), db=Math.abs(q-b), dc=Math.abs(q-c);
      const paeth=da<=db && da<=dc?a:db<=dc?b:c;
      raw[k]+=[0,a,b,(a+b)>>1,paeth][filter];
      alpha[y*w+(i>>2)-1]=raw[k];
    }
  }
  return {w,h,alpha};
}
