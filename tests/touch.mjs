// Real fingers through the browser's own touch input, several at once.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
async function session(width,height){
 const name=width<height?'portrait':'landscape',context=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,isMobile:true,hasTouch:true}),page=await context.newPage(),errors=[]
 page.on('pageerror',err=>{errors.push(err.message);console.log(err.message)})
 await page.goto(pathToFileURL(resolve('build/probe.html')).href)
 await page.waitForSelector('#start:enabled');await page.waitForTimeout(400)
 await page.screenshot({path:`build/${name}.png`})
 const cdp=await context.newCDPSession(page),down=new Map
 let clock=Date.now()/1000
 const dev=s=>page.evaluate(s=>window.dev(s),s),wait=ms=>page.waitForTimeout(ms)
 const send=type=>cdp.send('Input.dispatchTouchEvent',{type,timestamp:clock+=.016,touchPoints:[...down].map(([id,[x,y]])=>({id,x,y}))})
 const put=(id,x,y)=>{down.set(id,[x,y]);return send('touchStart')},off=id=>{const [x,y]=down.get(id);down.delete(id);return cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',timestamp:clock+=.016,touchPoints:[{id,x,y}]})}
 const slide=async(moves,steps=12)=>{const from=new Map(down);for(let i=1;i<=steps;i++){for(const [id,[dx,dy]] of Object.entries(moves)){const [x,y]=from.get(+id);down.set(+id,[x+dx*i/steps,y+dy*i/steps])}await send('touchMove');await wait(16)}}
 const centre=async id=>{const b=await page.locator(id).boundingBox();return [b.x+b.width/2,b.y+b.height/2]}
 const now=()=>dev('[yaw,pitch,g[7],g[0],g[2],hypot(g[4],g[6]),pressed,g[22]]').then(([yaw,pitch,ammo,x,z,speed,pressed,shots])=>({yaw,pitch,ammo,x,z,speed,pressed,shots}))
 // Nobody around: the aim assist has its own check below.
 const alone=()=>dev('for(let i=SW;i<SW+NB*BS;i++)g[i]=0;g[7]=30;g[8]=0;g[3]=100;0')
 await page.locator('#start').tap();await wait(300);await alone()
 // Every control is on the screen and none covers another.
 const boxes=await page.evaluate(()=>['fire','fire2','jump','load','aim','pause','stick'].filter(id=>document.getElementById(id).offsetWidth).map(id=>{const r=document.getElementById(id).getBoundingClientRect();return [id,r.left+r.width/2,r.top+r.height/2,r.width/2]}))
 for(const [id,x,y,r] of boxes){assert.ok(x-r>=0&&x+r<=width&&y-r>=0&&y+r<=height,id+' leaves the screen');for(const [o,a,b,q] of boxes)assert.ok(o===id||Math.hypot(x-a,y-b)>=r+q,`${id} touches ${o}`)}
 // A tap on Fire shoots without moving the sight.
 const fire=await centre('#fire');let a=await now();await put(1,...fire);await slide({1:[3,2]},3);await off(1);await wait(60)
 let b=await now();assert.ok(b.shots>a.shots,'a tap shoots');assert.equal(b.yaw,a.yaw)
 // One thumb holds Fire and turns the camera.
 await put(1,...fire);a=await now();await slide({1:[-70,-20]});b=await now()
 assert.ok(b.yaw<a.yaw-.1,'the camera turns under a firing thumb');assert.ok(b.pitch>a.pitch+.015);assert.ok(b.shots>a.shots+1,'and the rifle keeps firing')
 // The other thumb walks at the same time, from wherever it lands.
 const left=[width*.24,height*.62];await put(2,...left);await wait(80);assert.ok((await now()).speed<.3,'the stick starts neutral')
 a=await now();await slide({1:[60,0],2:[0,-50]},16);await page.screenshot({path:`build/touch-${name}-${height}.png`});b=await now()
 assert.ok(b.speed>4&&b.speed<5.6,'walks at '+b.speed);assert.ok(b.yaw>a.yaw+.1);assert.ok(b.shots>a.shots+1)
 // Pushed all the way it runs, and it answers at once when pulled back.
 await slide({2:[0,-110]});await wait(250);assert.ok((await now()).speed>7,'runs');await slide({2:[0,80]},4);await wait(60);assert.ok((await dev('stickY'))<0,'turns back at once');await slide({2:[0,45]},4)
 // Letting go of Fire stops the rifle, not the legs.
 await off(1);await wait(60);a=await now();await wait(260);b=await now();assert.equal(b.shots,a.shots);assert.ok(b.speed>3)
 // The left Fire button with a free thumb on the camera, stick still held.
 await alone();const second=width>height;if(second){
 await put(3,...await centre('#fire2'));await put(1,width*.7,height*.4);a=await now();await slide({1:[-60,0]});b=await now()
 assert.ok(b.yaw<a.yaw-.1);assert.ok(b.shots>a.shots+1)
 // Both Fire buttons: releasing one keeps the other.
 await put(4,...fire);await off(3);await wait(60);assert.equal((await now()).pressed&1,1);await off(4);assert.equal((await now()).pressed&1,0);await off(1)}
 await off(2);await wait(300);b=await now();assert.ok(b.speed<.3,'stops');assert.equal(await dev('fingers.size'),0)
 // A quick swipe turns further than a slow one of the same length.
 await alone();const swipe=async steps=>{await put(1,width*.9,height*.4);const s=(await now()).yaw;await slide({1:[-90,0]},steps);const t=(await now()).yaw;await off(1);return s-t}
 const slow=await swipe(40),quick=await swipe(4);assert.ok(quick>slow*1.25,`${quick} ${slow}`)
 // Aim toggles and shows it, jump jumps, reload reloads.
 await put(1,...await centre('#aim'));await off(1);await wait(80);assert.equal(await page.locator('#aim').getAttribute('class'),'on');await page.locator('#aim').tap()
 await put(1,...await centre('#jump'));await wait(120);assert.ok(await dev('g[1]')>1.7);await off(1)
 await dev('g[7]=5;0');await wait(60);assert.equal(await page.locator('#load').getAttribute('class'),'on');await page.locator('#load').tap();await wait(60);assert.ok(await dev('g[8]')>0)
 // Aim assist: it leans toward a bear in sight, only while firing, and never through a wall.
 const bear=(x,z)=>dev(`for(let i=SW;i<SW+NB*BS;i++)g[i]=0;g[0]=0;g[2]=-2;yaw=0;pitch=-.12;kick=0;g[7]=30;g[8]=0;g[SW]=${x};g[SW+1]=.3;g[SW+2]=${z};g[SW+3]=90;g[SW+7]=-1;0`)
 const lean=async held=>{await wait(700);await bear(.75,8);if(held)await put(1,...fire);else await put(1,width*.8,height*.35);let s=0;for(let i=0;i<8;i++){await wait(40);s=await dev('yaw')}await off(1);return s}
 const idle=await lean(false),firing=await lean(true);assert.equal(idle,0);assert.ok(firing>.02&&firing<.12,'leans by '+firing)
 await bear(.75,8);assert.ok(await dev('assist(0),calm')<.95);await dev('walls.push([.4,1,3,6,3,.4]);0');assert.equal(await dev('assist(0),calm'),1);await dev('walls.pop();0')
 // Pausing with fingers down leaves nothing stuck.
 await put(1,...fire);await put(2,...left);await slide({2:[0,-50]},4);await dev('pause()');await wait(80);await off(1);await off(2)
 assert.equal(await page.locator('#action').textContent(),'Resume');assert.equal(await dev('pressed+stickX+stickY+fingers.size'),0)
 await page.locator('#controls').tap();await wait(100);await page.screenshot({path:`build/controls-${name}.png`})
 assert.deepEqual(errors,[]);console.log(name,'OK: slow swipe',slow.toFixed(2),'quick',quick.toFixed(2),'assist',firing.toFixed(3));await context.close()
}
try{await Promise.all([session(390,844),session(844,390),session(667,375),session(740,271)]);console.log('Touch test passed')}finally{await browser.close()}
