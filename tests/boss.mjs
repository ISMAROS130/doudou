// Contact sheet of the giant: gathering, rise, fight, wounds, collapse.
// Needs build/probe.html (PROBE=1 node pack.mjs). WAVE picks the wave.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
const out=resolve('build/boss'),W=1120,H=640
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist']})
try{
 const page=await browser.newPage({viewport:{width:W,height:H}})
 page.on('pageerror',e=>console.log('ERROR',e.message,e.stack?.slice(0,400)));page.on('console',m=>console.log(m.text().slice(0,300)))
 await page.addInitScript(()=>{window.requestAnimationFrame=f=>{window.renderFrame=f}})
 await page.goto(pathToFileURL(resolve('build/probe.html')).href)
 await page.waitForSelector('#start:enabled',{state:'attached'})
 const shots=await page.evaluate(async wave=>{
  document.getElementById('start').click()
  let ms=performance.now(),list=[]
  const s=document.getElementById('scene'),hud=document.getElementById('hud'),c=document.createElement('canvas'),x=c.getContext('2d');c.width=innerWidth;c.height=innerHeight
  const step=(n=1)=>{for(let i=0;i<n;i++)renderFrame(ms+=1000/60)}
  const snap=name=>{x.drawImage(s,0,0,c.width,c.height);x.drawImage(hud,0,0,c.width,c.height);list.push([name,c.toDataURL('image/jpeg',.92).split(',')[1]])}
  step(5)
  window.G=dev('g')
  dev('for(let i=0;i<NB;i++)g[SW+BS*i+3]=0;g[11]='+(wave-1)+';g[12]=0;g[28]=0;g[14]=.02');step(3)
  const look=(h=.9)=>{G[3]=100;dev('{const x=g[GI]-g[0],z=g[GI+2]-g[2];yaw+=(((atan2(x,z)-yaw+PI)%TAU+TAU)%TAU-PI)*.3;pitch+=(atan2(g[GI+1]+'+h+'-g[1],hypot(x,z))-pitch)*.3}')}
  const run=(n,every,name)=>{for(let i=0;i<n;i++){look();step();if(i%every===0)snap(name+String(i).padStart(3,'0'))}}
  for(let i=0;i<900&&G[40]===1;i++){look();step();if(i>100&&i%26===0)snap('a'+String(i).padStart(3,'0'))}
  run(100,25,'b')
  for(let i=0;i<360;i++){look();step();if(G[42]>0&&i%14===0)snap('c'+String(i).padStart(3,'0'))}
  dev('pressed|=1');let n=0
  for(let i=0;i<900&&G[40]===3;i++){look(1.3);step();if(i%30===0)snap('d'+String(i).padStart(3,'0'))}
  dev('pressed=0');run(110,10,'e')
  if(false)0
  return list
 },+process.env.WAVE||3)
 for(const [name,data] of shots)fs.writeFileSync(out+'/'+name+'.jpg',Buffer.from(data,'base64'))
 fs.writeFileSync(out+'/list.txt',shots.map(([n])=>`file '${out}/${n}.jpg'`).join('\n'))
 execFileSync('ffmpeg',['-loglevel','error','-y','-f','concat','-safe','0','-i',out+'/list.txt','-vf',`scale=480:-1,tile=5x${Math.ceil(shots.length/5)}`,'-frames:v','1',out+'/sheet.jpg'])
 console.log(shots.length,'frames')
}finally{await browser.close()}
