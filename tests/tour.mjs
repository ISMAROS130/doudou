// Pictures of the map from fixed places, on the page built with PROBE=1.
//   node tests/tour.mjs            every view, contact sheet in build/tour
//   node tests/tour.mjs 3 5        only those views, full size
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
const views=[[0,1.64,-8,0,.04],[0,1.64,-26,0,.1],[0,1.64,10,-1.57,.08],[0,1.64,10,1.57,.08],[-12,1.64,12,-.55,.1],[-33,1.64,42,2.4,.03],[0,1.64,38,3.14,.06],[0,1.64,40,0,.15],[-8,1.64,-20,.6,.3],[4,1.64,-4,-.5,-.25],[-1,1.64,14,.75,.25],[8,1.64,8,-2.4,.1]]
const pick=process.argv.slice(2).map(Number),list=pick.length?pick:views.map((_,i)=>i),out=resolve('build/tour')
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 page.on('pageerror',e=>console.log('ERROR',e.message));page.on('console',m=>console.log(m.text().slice(0,300)))
 await page.addInitScript(()=>{window.requestAnimationFrame=f=>{window.renderFrame=f}})
 await page.goto(pathToFileURL(resolve('build/probe.html')).href)
 await page.waitForSelector('#start:enabled',{state:'attached'})
 for(const i of list){
  const data=await page.evaluate(v=>{
   document.getElementById('menu').hidden=true
   dev(`{state=1;for(let i=0;i<NB;i++)g[SW+BS*i+3]=0;g[14]=0;g[12]=1;announce=0;[g[0],g[1],g[2]]=${JSON.stringify(v.slice(0,3))};yaw=${v[3]};pitch=${v[4]};state=2;frame=0;last=0}`)
   dev('loop(16)');dev('frame=0;loop(32)')
   return document.getElementById('scene').toDataURL('image/jpeg',.92).split(',')[1]
  },views[i])
  fs.writeFileSync(`${out}/${String(i).padStart(2,'0')}.jpg`,Buffer.from(data,'base64'))
 }
 if(!pick.length)execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','1','-i',out+'/%02d.jpg','-vf','scale=660:-1,tile=3x4','-frames:v','1',out+'/sheet.jpg'])
}finally{await browser.close()}
