import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {inject,FLOATS} from './bot.mjs'

// Use the real clock and physics. The harness controls the display clock and
// supplies perfect aim. It only keeps the player alive.
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:420,height:260},hasTouch:true})
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 await page.addInitScript(inject)
 await page.addInitScript(FLOATS=>{
  window.requestAnimationFrame=f=>{window.renderFrame=f}
  const real=WebAssembly.instantiate
  WebAssembly.instantiate=async(...args)=>{
   const w=await real(...args),api=w.instance.exports,e={...api}
   e.fps_init=p=>{window.g=new Float32Array(api.memory.buffer,p,FLOATS);api.fps_init(p)}
   e.fps_tick=(p,dt,...input)=>{
    if(!window.play)return api.fps_tick(p,dt,...input)
    const [yaw,pitch,fire]=aimbot(g);g[3]=100
    api.fps_tick(p,dt,yaw,pitch,0,0,fire|input[4]&2)
   }
   return {instance:{exports:e}}
  }
 },FLOATS)
 await page.goto(pathToFileURL(resolve(process.argv[2]||'dist/index.html')).href)
 await page.waitForSelector('#start:enabled')
 const result=await page.evaluate(()=>{
  document.getElementById('start').click()
  let ms=performance.now(),reload=0,frames=0
  const step=()=>{const t=g[10];renderFrame(ms+=1000/60);return (g[10]-t)*60}
  const key=(repeat=false)=>document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR',bubbles:true,repeat}))
  key();step()
  const full=g[8]>1.1
  for(let i=0;i<80;i++){key(true);step()}
  const complete=g[8]===0
  window.play=true
  // Speed of the world on every image of three waves and the giant.
  const speed=[],kills=[],throws=[];let count=0,mode=0,ends=[],held=0,torn=0,fight=[]
  while(g[11]<4&&frames++<9000){
   speed.push(step())
   if(g[40]===3)fight.push(speed.at(-1))
   if(g[40]!==mode){mode=g[40];if(mode===4)ends.push(speed.length-1)}
   if(count!==g[13]){
    count=g[13];if((g[40]===2||g[40]===3)&&g[45]<held)torn++;else kills.push(speed.length-1)
    let body=0;for(let i=0;i<24;i++)if(g[576+i*198]>g[576+body*198])body=i
    const o=576+body*198+8,from=[g[o],g[o+2]]
    if(mode!==4)throws.push({o,from,shot:Math.atan2(from[0]-g[0],from[1]-g[2]),at:g[10],life:g[576+body*198]})
    if(count===5){key();while(g[8]===0)speed.push(step());while(g[8]>0&&reload<200){speed.push(step());reload++}}
   }
   held=g[45]
   for(const t of throws)if(t.back===undefined&&g[10]-t.at>1.1)t.back=(g[t.o]-t.from[0])*Math.sin(t.shot)+(g[t.o+2]-t.from[1])*Math.cos(t.shot)
  }
  return {full,complete,reload:reload/60,speed,kills,ends,torn,fight,wave:g[11],throws:throws.map(t=>t.back).filter(x=>x!==undefined)}
 })
 assert.deepEqual(errors,[])
 assert.ok(result.full&&result.complete)
 assert.equal(result.wave,4)
 const {speed,kills}=result
 // Every kill slows the world down. Bears torn off the giant do so only now
 // and then, or the whole fight would crawl.
 const lows=kills.map(k=>Math.min(...speed.slice(k,k+30)))
 console.log(kills.length,'kills. Slowest moment after each:',Math.min(...lows).toFixed(3),'to',Math.max(...lows).toFixed(3))
 assert.ok(lows.every(x=>x>.06&&x<.42))
 const share=result.fight.filter(x=>x<.6).length/result.fight.length
 console.log(result.torn,'bears torn off the giant,',Math.round(100*share)+' % of the fight in slow motion')
 assert.ok(result.torn>5&&share>.1&&share<.7)
 // Fluid: from one image to the next the speed changes by a bounded share,
 // on the way in, on the way out, and when kills follow each other.
 let into=0,out=0;for(let i=1;i<speed.length;i++){const r=Math.log2(speed[i]/speed[i-1]);into=Math.max(into,-r);out=Math.max(out,r)}
 console.log('Largest change between two images: ÷'+(2**into).toFixed(3),'going in, ×'+(2**out).toFixed(3),'coming out')
 assert.ok(2**into<1.18&&2**out<1.09)
 // Full speed comes back between waves.
 assert.ok(speed.filter(x=>x>.985).length>200)
 assert.equal(result.ends.length,1)
 const fall=speed.slice(result.ends[0],result.ends[0]+200),slow=fall.filter(x=>x<.5).length/60
 console.log('The giant falls for',slow.toFixed(1),'s of slow motion')
 assert.ok(slow>2)
 assert.ok(result.reload>1&&result.reload<1.4,'reload took '+result.reload)
 const thrown=[...result.throws].sort((a,b)=>a-b)
 console.log('Thrown back, metres:',thrown.map(x=>x.toFixed(1)).join(' '),'· reload in slow motion',result.reload.toFixed(2),'s')
 assert.ok(thrown[thrown.length>>1]>2)
}finally{await browser.close()}
