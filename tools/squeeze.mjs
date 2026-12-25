// A small context-mixing compressor, about 18 % denser than deflate on this
// game. `model` predicts every bit from eight contexts; the same source runs
// here and, minified, in the page. It only uses + - * / and tables built from
// them, so every browser finds exactly the same numbers.
import {transform} from 'esbuild'

// sections: [length, kind, ...]. Kinds: 0 text, 1 program, 2 rifle stream.
export function model(sections,coder,out){
 const bits=20,N=8,M=9,half=2**31,rate=Float32Array.from({length:16},(_,n)=>1/(n+1.5))
 const squash=x=>{let e=1-x/4096;for(let i=12;i--;)e*=e;return 1/(1+e)}
 const hash=(a,b)=>Math.imul(Math.imul(a,0x2F0B4C47)^b+0x3C6EF372,0x9E3779B1)
 const logit=new Float32Array(4096),P=new Uint32Array(N<<bits).fill(half),W=new Float32Array(M*6144).fill(.3),fix=new Float32Array(33*65536)
 const x=new Float32Array(M),h=new Int32Array(N),at=new Int32Array(N),line=new Int32Array(N),seen=new Int32Array(65536)
 for(let i=2049;i<4096;i++){const p=(i-.5)/4096;logit[i]=logit[i-1]+1/p/(1-p)/4096;logit[4096-i]=-logit[i]}
 logit[0]=logit[1]
 for(let i=0;i<fix.length;i++)fix[i]=squash((i%33-16)/2)
 let i=0,word=0,match=0,run=0
 for(let s=0;s<sections.length;s+=2){
  const size=sections[s],kind=sections[s+1],B=k=>i<k?0:out[i-k]
  for(let end=i+size;i<end;i++){
   const a=B(1),b=B(2),c=B(3),d=B(4),e=B(5),ab=a|b<<8,abc=ab|c<<16,five=hash(abc|d<<24,e)
   word=a>47&&a<58||a>64&&a<91||a>96&&a<123||a==95||a==36?hash(word,a):0
   const u=B(size),v=B(2*size),w=B(3*size)
   ;[[0,ab,hash(b,c<<8),abc,a,hash(word,a),five,hash(a,d<<8|c<<16)],
     [a,ab,hash(a&240,b&240|c<<8&61440),0,hash(a,c<<8),hash(five,B(6)),b,hash(b,d<<8|c<<16)],
     [abc,a>>4|b>>4<<4|c>>4<<8,ab,u|v<<8,u|a<<8,w,b,u>>3|v>>3<<8|a>>3<<16]][kind].forEach((q,k)=>h[k]=hash(q,k+N*(kind>1?s+3:kind)+1))
   if(run&&out[match]===a){run++;match++}else run=0
   const m=five>>>16
   if(!run&&i>5){match=seen[m];while(run<20&&match>run&&out[match-1-run]===out[i-1-run])run++}
   seen[m]=i
   for(let c0=1,near=1,bit=7;bit>=0;bit--){
    // Sixteen neighbours in memory serve four bits: far fewer cache misses.
    if(bit===7||bit===3){near=1;for(let k=0;k<N;k++)line[k]=(Math.imul(h[k]+Math.imul(c0,0x2545F491),0x5BD1E995)>>>36-bits<<4)+(k<<bits)}
    const guess=run&&(out[match]|256)>>bit+1===c0?(out[match]>>bit&1?.25:-.25)*(run<20?run:20):0,w0=((guess?run<15?run:15:0)*8+bit+kind*128)*M
    let dot=(x[N]=guess)*W[w0+N]
    for(let k=0;k<N;k++){const v=P[at[k]=line[k]+near],n=v&15;dot+=(x[k]=n?logit[v>>>20]*(n<5?.6+n*.13:1.25):0)*W[w0+k]}
    dot=dot<-7.99?-7.99:dot>7.99?7.99:dot
    const p0=squash(dot),q=(dot+8)*2,z=(c0|a<<8)*33+(q|0),f=q%1,p=(p0+fix[z]*(1-f)+fix[z+1]*f)/2
    const y=coder(p<1/4096?1/4096:p>4095/4096?4095/4096:p,i,bit)
    for(let k=0;k<M;k++)W[w0+k]+=(y-p0)*.005*x[k]
    fix[z]+=(y-fix[z])*.03;fix[z+1]+=(y-fix[z+1])*.03
    for(let k=0;k<N;k++){const o=at[k],v=P[o],n=v&15,p=v>>>4;P[o]=(p+(y*268435455-p)*rate[n]|0)*16+(n<10?n+1:n)}
    c0=c0*2+y;near=near*2+y
   }
   out[i]=out[i]
  }
 }
}
function unsqueeze(data,sections){
 let length=0,lo=0,hi=-1>>>0,at=4,value=(data[0]<<24|data[1]<<16|data[2]<<8|data[3])>>>0
 for(let i=0;i<sections.length;i+=2)length+=sections[i]
 const out=new Uint8Array(length)
 model(sections,(p,i,bit)=>{
  const mid=lo+Math.floor((hi-lo)*p),y=value<=mid?1:0
  if(y)hi=mid;else lo=mid+1
  while((lo^hi)>>>0<16777216){lo=lo<<8>>>0;hi=(hi<<8|255)>>>0;value=(value<<8|data[at++])>>>0}
  out[i]|=y<<bit
  return y
 },out)
 return out
}
export function squeeze(input,sections){
 const bytes=[];let lo=0,hi=-1>>>0
 model(sections,(p,i,bit)=>{
  const mid=lo+Math.floor((hi-lo)*p),y=input[i]>>bit&1
  if(y)hi=mid;else lo=mid+1
  while((lo^hi)>>>0<16777216){bytes.push(hi>>>24);lo=lo<<8>>>0;hi=(hi<<8|255)>>>0}
  return y
 },input.slice())
 bytes.push(lo>>>24,lo>>>16&255,lo>>>8&255,lo&255)
 const packed=Uint8Array.from(bytes)
 if(!Buffer.from(unsqueeze(packed,sections)).equals(Buffer.from(input)))throw Error('Compression failed')
 return packed
}
export const reader=async()=>(await transform(`globalThis.x=(()=>{${model}\n${unsqueeze}\nreturn unsqueeze})()`,{minify:true,target:'es2022'})).code.trim().replace(/^globalThis.x=|;$/g,'')

// Seven bits per byte of UTF-8. The six characters a template string or the
// HTML parser would alter travel inside a two-byte character with the next
// seven bits, so they cost nothing.
const taboo=[0,13,36,60,92,96]
export function text(bytes){
 const sevens=[];let v=0,n=0,s=''
 for(const b of bytes){v=v<<8|b;n+=8;while(n>6){n-=7;sevens.push(v>>n&127)}}
 if(n)sevens.push(v<<7-n&127)
 for(let i=0;i<sevens.length;i++){const k=taboo.indexOf(sevens[i]);s+=String.fromCharCode(k<0?sevens[i]:k+1<<7|(sevens[++i]||0))}
 return s
}
export const plain=`(s,n)=>{let b=new Uint8Array(n+2),j=0,v=0,k=0,f=x=>{v=v<<7|x;k+=7;if(k>7)b[j++]=v>>(k-=8)};for(let i=0;i<s.length;i++){let c=s.charCodeAt(i);if(c>127)f([${taboo}][(c>>7)-1]);f(c&127)}return b}`
