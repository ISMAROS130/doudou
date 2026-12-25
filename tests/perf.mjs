// Time per image, CPU and GPU together, in the heaviest situations. Needs
// build/probe.html (PROBE=1 node pack.mjs). Alone on the machine, please.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {inject} from './bot.mjs'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist']})
try{
 const page=await browser.newPage({viewport:{width:1512,height:900},deviceScaleFactor:2})
 page.on('pageerror',e=>console.log('ERROR',e.message,e.stack?.slice(0,300)))
 await page.addInitScript(()=>{window.requestAnimationFrame=f=>{window.renderFrame=f}})
 await page.addInitScript(inject)
 await page.goto(pathToFileURL(resolve('build/probe.html')).href)
 await page.waitForSelector('#start:enabled',{state:'attached'})
 console.log(await page.evaluate(()=>{const s=document.getElementById('scene');const x=dev('gl').getExtension('WEBGL_debug_renderer_info');return dev('gl').getParameter(x.UNMASKED_RENDERER_WEBGL)}))
 const rows=await page.evaluate(()=>{
  document.getElementById('start').click();let ms=performance.now(),rows=[]
  const gl=dev('gl'),px=new Uint8Array(4),g=dev('g'),s=document.getElementById('scene')
  const step=()=>{const t=performance.now();renderFrame(ms+=1000/60);const c=performance.now();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return [performance.now()-t,c-t]}
  const run=(name,n,play)=>{
   const all=[],cpu=[];let most=0
   for(let i=0;i<n;i++){
    g[3]=100;if(play){const a=aimbot(g);dev(`yaw=${a[0]};pitch=${a[1]};pressed=pressed&~1|${a[2]&&i%3?1:0}`)}
    const r=step();if(i>20){all.push(r[0]);cpu.push(r[1])}
    let k=0;for(let j=0;j<32;j++)if(g[67+16*j]>0)k++;most=Math.max(most,k)
   }
   dev('pressed=0');all.sort((a,b)=>a-b);cpu.sort((a,b)=>a-b)
   rows.push([name,'median '+all[all.length>>1].toFixed(1)+' ms','95% '+all[Math.floor(all.length*.95)].toFixed(1)+' ms','worst '+all.at(-1).toFixed(1)+' ms','cpu '+cpu[cpu.length>>1].toFixed(1)+' ms',most+' bears'].join('  '))
  }
  const wave=n=>{dev(`for(let i=0;i<NB;i++)g[SW+BS*i+3]=0;g[11]=${n-1};g[12]=0;g[28]=0;g[14]=.02`);step();step();step()}
  rows.push(s.width+'×'+s.height)
  run('street, wave 1',150,false)
  wave(18);run('giant and guards, wave 18',500,true)
  wave(17);run('crowd, no shots, wave 17',300,false)
  run('crowd, firing, wave 17',600,true)
  return rows
 })
 console.log(rows.join('\n'))
}finally{await browser.close()}
