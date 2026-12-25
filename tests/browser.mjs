import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {inject,FLOATS} from './bot.mjs'
const headed=!!process.env.WINDOW
const file=resolve(process.env.PREVIEW?'build/preview.html':'dist/index.html')
assert.ok(fs.statSync(file).size<11e4,'The whole game must stay under 110 KB')
const browser=await chromium.launchPersistentContext('',{viewport:{width:1280,height:800},channel:'chrome',headless:!headed,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
const page=browser.pages()[0];await page.bringToFront()
let errors=[],requests=[]
page.on('pageerror',err=>{errors.push(err.message);console.log('ERROR',err.message,err.stack)})
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());console.log(m.text().slice(0,300))})
page.on('request',req=>requests.push(req.url()))
await page.addInitScript(inject)
// Every number on the screen is a whole one, whatever the damage was.
await page.addInitScript(()=>{
 window.ragged=new Set();window.shown=new Set()
 const real=CanvasRenderingContext2D.prototype.fillText
 CanvasRenderingContext2D.prototype.fillText=function(s,...a){shown.add(String(s));if(/\d[.,]\d/.test(s))ragged.add(String(s));return real.call(this,s,...a)}
})
await page.addInitScript(FLOATS=>{
 let lock=Element.prototype.requestPointerLock
 Element.prototype.requestPointerLock=function(...a){
    console.log("attempt lock",navigator.userActivation.isActive)
    return lock.apply(this,a)?.then(()=>console.log('locked')).catch(e=>console.log('denied',e.message))
 }
 let real=WebAssembly.instantiate
 WebAssembly.instantiate=async(...args)=>{
  let w=await real(...args)
  window.api=w.instance.exports
  let e={...api}
  e.fps_init=p=>{window.game=new Float32Array(api.memory.buffer,p,FLOATS);window.walls=[];api.fps_init(p)}
  e.fps_wall=(p,...box)=>{walls.push(box);api.fps_wall(p,...box)}
  // Supply test input only. Movement, timers and collision stay in the actual game module.
  e.fps_tick=(p,...args)=>{
   if(!window.scenario)return api.fps_tick(p,...args)
   for(let k=0;k<6&&!game[15];k++){
    const [yaw,pitch,fire]=scenario==='fight'?aimbot(game):[0,0,0]
    if(scenario==='fight')game[3]=100
    api.fps_tick(p,1/120,yaw,pitch,0,0,fire)
   }
  }
  return {instance:{exports:e}}
 }
},FLOATS)
await page.goto(pathToFileURL(file).href)
await page.waitForFunction(()=>window.game&&document.getElementById('start')?.disabled===false)
const snap=async name=>page.screenshot({path:'build/'+name+'.png'})
const read=()=>page.evaluate(()=>Array.from(window.game.slice(0,64)))
let box=await page.evaluate(()=>window.walls)
fs.writeFileSync('build/walls.json',JSON.stringify(box))
console.log('colliders',box.length,'requests',requests.length)
await snap('home')
assert.match(await page.title(),/^DOUDOU/)
assert.ok(await page.locator('#credit a').isVisible());assert.equal(await page.locator('#credit a').getAttribute('href'),'https://x.com/ISM4ROS')
// The poster shows the commands by itself on a computer.
assert.ok(await page.locator('#help').isVisible());assert.ok(!await page.locator('#controls').isVisible())
await page.locator('#start').click()
await page.waitForFunction(()=>window.game[10]>.21)
if(headed)assert.equal(await page.evaluate(()=>document.pointerLockElement?.id),'scene')
await snap('play')
const key=async(code,down)=>page.evaluate(([code,down])=>document.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true})),[code,down])
await key('KeyW',true)
const t0=(await read())[10]
await page.waitForFunction(t=>game[10]>t+.32,t0)
await key('KeyW',false)
assert.ok((await read())[2]>-7.1)
await page.mouse.down({button:'right'})
const t=(await read())[10]
await page.waitForFunction(t=>game[10]>t+.34,t)
await snap('ads')
await page.mouse.down()
await page.waitForFunction(()=>game[7]<=26)
await page.mouse.up()
await page.mouse.up({button:'right'})
console.log('shots',(await read())[22])
await key('KeyR',true)
await page.waitForFunction(()=>game[8]>0)
await key('KeyR',false)
await page.waitForFunction(()=>game[7]===30)
await key('KeyP',true);await key('KeyP',false)
await page.waitForFunction(()=>document.getElementById('action').textContent==='Resume')
const paused=(await read())[10]
assert.ok(await page.locator('#help').isVisible());await snap('pause')
await page.waitForTimeout(300)
assert.equal((await read())[10],paused)
await page.locator('#start').click()
await page.waitForFunction(t=>game[10]>t,paused)
console.log('pause and resume OK')
// Four waves in the real page: more bears each time, a giant in the third.
await page.evaluate(()=>window.scenario='fight')
await page.waitForFunction(()=>game[40]===3,null,{timeout:120000})
assert.equal((await read())[11],3)
await snap('giant')
await page.waitForFunction(()=>game[11]===4,null,{timeout:120000})
const kills=(await read())[13]
assert.ok(kills>=4+6+12,'kills '+kills)
console.log('waves 1 to 4 and the giant OK,',kills,'bears')
await page.evaluate(()=>window.scenario='lose')
await page.waitForFunction(()=>/^WAVE \d+$/.test(document.getElementById('title').textContent)&&document.getElementById('action').textContent==='Play again',null,{timeout:120000})
assert.match(await page.locator('#copy').textContent(),/New record/)
await snap('loss')
assert.deepEqual(await page.evaluate(()=>[...ragged].slice(0,5)),[],'numbers with decimals on the screen')
assert.doesNotMatch(await page.locator('#best').textContent(),/\d[.,]\d/)
console.log('whole numbers only, health seen at',await page.evaluate(()=>[...shown].filter(s=>/^\d+$/.test(s)&&+s>30&&+s<100).join(' ')))
await page.evaluate(()=>window.scenario='')
await page.locator('#start').click()
await page.waitForFunction(()=>game[10]>.12)
assert.equal((await read())[13],0)
assert.equal((await read())[11],1)
console.log('defeat, record and replay OK')
assert.equal(requests.length,1)
assert.deepEqual(errors,[])
}finally{await browser.close()}
