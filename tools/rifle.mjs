// Compact rifle. Draws the weapon with triangle numbers instead of colours in
// every stance of the game, keeps the triangles that ever reach the screen,
// then stores them quantised and delta coded in assets/light/rifle.bin.
// Run it again whenever a pose of the weapon changes:
//   FULL=1 node tools/rifle.mjs && PROBE=1 node pack.mjs && node tools/rifle.mjs
const FULL=!!process.env.FULL
import fs from 'node:fs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {deflateRawSync} from 'node:zlib'
const src=fs.readFileSync('assets/rifle.bin'),d=new DataView(src.buffer,src.byteOffset,src.length),parts=[]
for(let o=0;o<src.length;){
 const n=d.getUint16(o,true),f=d.getUint16(o+2,true),id=d.getUint16(o+4,true),v=[],t=[]
 for(let i=0;i<n;i++){const k=o+6+10*i;v.push([0,2,4].map(a=>d.getInt16(k+a,true)/32000).concat([6,7,8].map(a=>d.getInt8(k+a)/127),d.getUint8(k+9)))}
 const idx=i=>d.getUint16(o+6+10*n+2*i,true)
 for(let i=0;i<f;i+=3){
  const tri=[idx(i),idx(i+1),idx(i+2)]
  if(!tri.some(j=>{const y=v[j][1]-.31,z=v[j][2]+.474;return y>-.0325&&(z>.19&&z<.3||z>.67&&z<.77)}))t.push(tri)
 }
 parts.push({id,v,t});o+=6+10*n+2*f
}
const browser=FULL?null:await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist']})
const page=await browser?.newPage({viewport:{width:900,height:600}})
page?.on('pageerror',e=>console.log('ERROR',e.message))
await page?.addInitScript(()=>{window.requestAnimationFrame=()=>{}})
await page?.goto(pathToFileURL(resolve(process.argv[2]||'build/probe.html')).href)
await page?.waitForSelector('#start:enabled',{state:'attached',timeout:8000})
const seen=FULL?[]:await page.evaluate(()=>dev(`(()=>{
 const pv=gl.createShader(gl.VERTEX_SHADER);gl.shaderSource(pv,'#version 300 es\\nlayout(location=0)in vec3 p;uniform mat3 m;uniform vec3 o;uniform float a;uniform int base;flat out int id;void main(){vec3 v=m*p+o;gl_Position=vec4(v.x*1.72/a,v.y*1.72,v.z*1.00035-.085,v.z);id=base+gl_VertexID/3;}');gl.compileShader(pv)
 const pf=gl.createShader(gl.FRAGMENT_SHADER);gl.shaderSource(pf,'#version 300 es\\nprecision highp float;flat in int id;out vec4 c;void main(){c=vec4(float(id&255),float(id>>8&255),float(id>>16),255)/255.;}');gl.compileShader(pf)
 const pr=gl.createProgram();gl.attachShader(pr,pv);gl.attachShader(pr,pf);gl.linkProgram(pr)
 const U=k=>gl.getUniformLocation(pr,k),bases=new Map();let total=1
 for(const a of [...receiver,...magazine,...bolt]){bases.set(a,total);total+=a.count/3}
 const W=1800,H=1100,fb=gl.createFramebuffer(),r1=gl.createRenderbuffer(),r2=gl.createRenderbuffer()
 gl.bindFramebuffer(F,fb);gl.bindRenderbuffer(gl.RENDERBUFFER,r1);gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,W,H);gl.framebufferRenderbuffer(F,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,r1)
 gl.bindRenderbuffer(gl.RENDERBUFFER,r2);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,W,H);gl.framebufferRenderbuffer(F,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r2)
 gl.viewport(0,0,W,H);gl.disable(gl.BLEND)
 let ratio=1.6
 camera=()=>{gl.useProgram(pr);gl.uniform1f(U('a'),ratio);gl.disable(gl.BLEND)}
 draw=(o,p=O,m=I)=>{const b=bases.get(o);if(!b)return;gl.uniform3fv(U('o'),p);gl.uniformMatrix3fv(U('m'),false,m.flat());gl.uniform1i(U('base'),b);gl.bindVertexArray(o.vao);gl.drawArrays(gl.TRIANGLES,0,o.count)}
 gl.uniform1f=(f=>function(...a){try{f.apply(gl,a)}catch{}})(gl.uniform1f)
 const flags=new Uint32Array(total),px=new Uint8Array(W*H*4)
 const look=(aim,reload,recoil,bob,sway,tilt)=>{
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);weapon(0,aim,reload,recoil,bob,sway,tilt,0)
  gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,px)
  for(let i=0;i<px.length;i+=4)flags[px[i]|px[i+1]<<8|px[i+2]<<16]++
 }
 const poses=()=>{
  for(const r of [2.4,1.6,.6]){
   ratio=r
   for(let a=0;a<=1.001;a+=.125)for(const rc of [0,.67])look(a,0,rc,0,0,0)
   for(let q=0;q<8;q++){step=q*PI/4;for(const [sx,sy] of [[5.3,0],[8.3,0]]){g[4]=sx;g[6]=0;look(0,0,.2,(q%3-1)*.007,(q%2?1:-1)*.026,(q%3-1)*.05)}}
   g[4]=g[6]=0
   for(let t=.004;t<1;t+=.0125){look(0,1-t,0,0,0,0);if(r===1.6)look(.5,1-t,0,0,0,-.034)}
  }
 }
 state=1;for(arrive of [.3,.6,.85])for(ratio of [.6,1.6,2.4])look(0,0,0,0,0,0)
 arrive=1;poses();magCount=1;poses()
 gl.bindFramebuffer(F,null)
 return Array.from(flags)
})()`))
await browser?.close()
// Same order as the page: receiver, magazine, bolt.
const kind=id=>id===1||id===3?1:id===7||id===9?2:0
// The page numbers triangles in the order they were stored, so keep that order.
const rank=FULL?[]:JSON.parse(fs.readFileSync('build/rifle-order.json')),place=[];rank.forEach((id,i)=>place[id]=i+1)
let at=0,all=0,kept=0
const streams=Array.from({length:12},()=>[]),head=[]
const zig=v=>v<0?-2*v-1:2*v
const push16=(k,v)=>{streams[k].push(v&255);streams[k+1].push(v>>8)}
for(const group of [0,1,2])for(const part of parts.filter(p=>kind(p.id)===group)){
 const map=new Map(),verts=[],tris=[],names=[]
 for(const t of part.t){
  all++;const id=at++;if(!FULL&&!(seen[place[id]]>3))continue
  const ids=t.map(j=>{
   const v=part.v[j],q=[Math.round((v[0]+.08)*8000),Math.round(v[1]*8000),Math.round((v[2]+.46)*8000)]
   // Octahedral normal, one byte per axis.
   const s=Math.abs(v[3])+Math.abs(v[4])+Math.abs(v[5])||1;let a=v[3]/s,b=v[4]/s
   if(v[5]<0)[a,b]=[(1-Math.abs(b))*(a<0?-1:1),(1-Math.abs(a))*(b<0?-1:1)]
   const n=[Math.round((a*.5+.5)*62),Math.round((b*.5+.5)*62)],key=[q,n,v[6]].join()
   if(!map.has(key)){map.set(key,verts.length);verts.push([...q,...n,v[6]])}
   return map.get(key)
  })
  if(ids[0]!==ids[1]&&ids[1]!==ids[2]&&ids[0]!==ids[2]){tris.push(ids);names.push(id);kept++}
 }
 // Walk the surface from triangle to triangle through a stack of open edges.
 // Stream 0 counts the dead edges to drop (255: all), 1 and 2 say how old the far corner
 // is (0 for a new one), the rest are its differences from a parallelogram.
 const near=new Map(),done=new Uint8Array(tris.length),used=new Map(),open=[];let left=tris.length,scan=0,last=[0,0,0,0,0,0]
 tris.forEach((t,i)=>{for(let k=0;k<3;k++){const q=t[k]+','+t[(k+1)%3];near.has(q)?near.get(q).push(i):near.set(q,[i])}})
 head.push(group,tris.length)
 const corner=(v,g)=>{
  if(used.has(v))return push16(1,used.size-used.get(v))
  push16(1,0);used.set(v,used.size);const a=last=verts[v]
  for(let k=0;k<3;k++){const d=zig(a[k]-g[k]);streams[3+k].push(d&255);streams[6+k].push(d>>8)}
  streams[9].push(zig(a[3]-g[3])&255);streams[10].push(zig(a[4]-g[4])&255);streams[11].push(a[5])
 }
 while(left--){
  let drop=0,hit
  while(open.length&&!hit){
   const [a,b,c]=open.pop(),i=(near.get(b+','+a)||[]).find(i=>!done[i])
   if(i!=null)hit=[a,b,c,i];else if(++drop===255)open.length=0
  }
  streams[0].push(drop)
  if(hit){
   const [a,b,c,i]=hit,[A,B,C]=[a,b,c].map(v=>verts[v]),d=tris[i].find(v=>v!==a&&v!==b);done[i]=1;if(FULL)rank.push(names[i])
   corner(d,A.map((x,k)=>k<3?x+B[k]-C[k]:x));open.push([d,b,a],[a,d,b])
  }else{
   while(done[scan])scan++
   const [a,b,c]=tris[scan];done[scan]=1;if(FULL)rank.push(names[scan]);corner(a,last);corner(b,last);corner(c,last);open.push([c,a,b],[b,c,a],[a,b,c])
  }
 }
}
if(FULL)fs.writeFileSync('build/rifle-order.json',JSON.stringify(rank))
const out=Buffer.concat([Buffer.from([head.length/2]),Buffer.from(new Uint16Array(head).buffer),Buffer.from(new Uint32Array(streams.map(s=>s.length)).buffer),...streams.map(s=>Buffer.from(s))])
fs.writeFileSync('assets/light/rifle.bin',out)
console.log('triangles',all,'->',kept,'| raw',out.length,'deflate',deflateRawSync(out,{level:9}).length,'| streams',streams.map(s=>deflateRawSync(Buffer.from(s),{level:9}).length).join(' '))
