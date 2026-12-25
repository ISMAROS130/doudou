// Visual bench. Stages one shot, one reload or one aim with a stepped display
// clock and writes a contact sheet to build/. Usage, for example
//   node tests/stage.mjs kill   node tests/stage.mjs reload   node tests/stage.mjs aim
//   node tests/stage.mjs rest   four bodies at rest, seen from close by
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
const scene=process.argv[2]||'kill',W=+process.env.W||1280,H=+process.env.H||720
const out=resolve(process.env.OUT||'build/stage'),dist=+process.env.DIST||2.6
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:W,height:H}})
 let failed=false
 page.on('pageerror',err=>{failed=true;console.log('ERROR',err.message,err.stack?.slice(0,600))})
 page.on('console',m=>console.log(m.text().slice(0,300)))
 await page.addInitScript(()=>{
  window.requestAnimationFrame=f=>{window.renderFrame=f}
  const real=WebAssembly.instantiate
  WebAssembly.instantiate=async(...args)=>{
   const w=await real(...args),api=w.instance.exports,e={...api}
   e.fps_init=p=>{window.g=new Float32Array(api.memory.buffer,p,5328);api.fps_init(p)}
   e.fps_tick=(p,dt,yaw,pitch,...rest)=>{
    if(window.hook)[yaw,pitch]=hook(yaw,pitch)
    window.look=[yaw,pitch];api.fps_tick(p,dt,yaw,pitch,...rest)
   }
   return {instance:{exports:e}}
  }
 })
 await page.goto(pathToFileURL(resolve(process.env.PAGE||'dist/index.html')).href)
 await page.waitForSelector('#start:enabled',{state:'attached'})
 const shots=await page.evaluate(async({scene,dist,leap})=>{
  const s=document.getElementById('scene'),hud=document.getElementById('hud'),c=document.createElement('canvas'),x=c.getContext('2d')
  c.width=innerWidth;c.height=innerHeight
  let ms=performance.now(),list=[]
  const step=(n=1)=>{for(let i=0;i<n;i++)renderFrame(ms+=1000/60)}
  const snap=name=>{x.drawImage(s,0,0,c.width,c.height);x.drawImage(hud,0,0,c.width,c.height);list.push([name,c.toDataURL('image/jpeg',.93).split(',')[1]])}
  const key=code=>document.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}))
  const mouse=(button,down)=>(down?s:window).dispatchEvent(new MouseEvent(down?'mousedown':'mouseup',{button,bubbles:true}))
  const face=()=>{ // turn towards the bear through ordinary mouse input
   for(let k=0;k<30;k++){
    const dx=g[64]-g[0],dy=g[65]-g[1]-.03,dz=g[66]-g[2],l=look
    s.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,movementX:Math.round((Math.atan2(dx,dz)-l[0])/.0021*.6),movementY:Math.round((l[1]-Math.atan2(dy,Math.hypot(dx,dz)))/.0021*.6)}))
    step()
    g[64]=0;g[66]=g[2]+dist;if(leap){g[65]=1.1;g[75]=.9;g[71]=3}
   }
  }
  document.getElementById('start').click();step(12)
  for(let i=80;i<576;i+=16)g[i+3]=0;g[28]=0
  g[64]=0;g[65]=.23;g[66]=g[2]+dist;g[76]=-.6
  if(scene==='kill'){
   g[74]=1;g[71]=-9;face();g[67]=1
   snap('before');mouse(0,true);step(2);mouse(0,false)
   for(let i=0;i<150;i++){step();if(i%8===0)snap(String(i).padStart(3,'0'))}
   step(200);snap('rest')
  }else if(scene==='reload'){
   g[71]=-99;key('KeyR');step()
   for(let i=0;g[8]>0&&i<200;i++){if(i%4===0)snap(String(i).padStart(3,'0')+'-'+(1-g[8]/1.2).toFixed(2));step()}
   step(6);snap('done')
  }else if(scene==='rest'){
   for(let n=0;n<4;n++){
    g[0]=0;g[2]=-8;g[64]=0;g[65]=.23;g[66]=g[2]+dist;g[67]=3;g[74]=1;g[75]=0;g[71]=-9;g[7]=30;g[12]=4
    face();g[67]=1;mouse(0,true);step(2);mouse(0,false);step(330)
    g[64]=99;g[0]=g[584+198*n]+.25;g[2]=g[586+198*n]-.85
    for(let k=0;k<30;k++){
     const dx=g[584+198*n]-g[0],dy=g[585+198*n]-g[1],dz=g[586+198*n]-g[2],l=look
     s.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,movementX:Math.round((Math.atan2(dx,dz)-l[0])/.0021*.6),movementY:Math.round((l[1]-Math.atan2(dy,Math.hypot(dx,dz)))/.0021*.6)}));step()
    }
    snap('rest'+n)
   }
  }else{
   g[71]=-99;face();snap('hip');mouse(2,true);step(40);snap('aim');mouse(0,true);step(3);snap('fire')
  }
  return list
 },{scene,dist,leap:!!process.env.LEAP})
 for(const [name,data] of shots)fs.writeFileSync(out+'/'+name+'.jpg',Buffer.from(data,'base64'))
 fs.writeFileSync(out+'/list.txt',shots.map(([n])=>`file '${out}/${n}.jpg'`).join('\n'))
 const cols=scene==='aim'||scene==='rest'?2:4
 execFileSync('ffmpeg',['-loglevel','error','-y','-f','concat','-safe','0','-i',out+'/list.txt','-vf',`scale=${cols===2?960:480}:-1,tile=${cols}x${Math.ceil(shots.length/cols)}`,'-frames:v','1',out+'/sheet.jpg'])
 console.log(scene,shots.length,'frames',out+'/sheet.jpg')
 if(failed)process.exitCode=1
}finally{await browser.close()}
