// English by default, French on request, and never a word of the other language.
// PROBE=1 node pack.mjs, then node tests/languages.mjs [folder for the pictures]
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const out=process.argv[2]||'build',html=readFileSync('build/probe.html'),browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
const FR=/manche|nounours|recharg|jouer|reprendre|santé|durée|crédit|pouce|glisser|clic |regroupent|commandes|sensibilité|tirer|viser|courir|sauter|déplacer|nouveau|précision|vaincus|restant|chargement|échap|espace|plein écran|son$/i
const EN=/wave|bears?\b|reload|\bplay\b|resume|health|\btime\b|credit|thumb|slide|click|teaming|controls|sensitivity|\bfire\b|\baim\b|\brun\b|\bjump\b|\bmove\b|new record|accuracy|beaten|loading|\besc\b|\bspace\b|full screen|sound|mute/i
const sizes={desktop:{viewport:{width:1280,height:800}},portrait:{viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true},landscape:{viewport:{width:844,height:390},deviceScaleFactor:2,hasTouch:true,isMobile:true}}
let ko=0
await Promise.all(Object.entries(sizes).map(async([name,opt])=>{try{
 const c=await browser.newContext(opt),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.route('http://doudou.test/',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}))
 await p.addInitScript(()=>{window.drawn=new Set;const f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(s,...a){drawn.add(String(s));return f.call(this,s,...a)}})
 const load=async()=>{await p.goto('http://doudou.test/');await p.waitForFunction(()=>document.getElementById('start')?.disabled===false&&document.getElementById('action').textContent.length<9,null,{timeout:30000})}
 // Everything that can be read, including what a screen reader says.
 const words=()=>p.evaluate(()=>[document.getElementById('menu').innerText.replace(/English|Français/g,''),...[...document.querySelectorAll('[data-l]')].map(b=>b.ariaLabel+'|'+b.title),...[...document.querySelectorAll('#keys *')].map(b=>b.textContent)].join('\n'))
 const check=async(l,where)=>{const t=await words()+'\n'+(await p.evaluate(()=>[...drawn].join('\n'))),bad=t.split('\n').filter(x=>(l==='en'?FR:EN).test(x)&&!/^(CRS|POLICE|DOUDOU)$/.test(x));assert.deepEqual(bad,[],name+' '+l+' '+where);assert.equal(await p.evaluate(()=>document.documentElement.lang),l)}
 // Goes through every announcement: wave, countdown, giant, reload, low ammunition.
 const play=async l=>{
  await p.evaluate(()=>drawn.clear());await p.locator('#start').click();await p.waitForFunction(()=>dev('state')===1&&dev('g[10]')>.1)
  for(const s of ["g[14]=2.4","g[14]=0;announce=2;banner=W.JOIN","announce=2;banner=W.GIANT","g[11]=2;g[14]=2.4","g[14]=0;g[7]=3","g[7]=3;g[8]=.8"]){await p.evaluate(s=>dev(s),s);await p.waitForTimeout(90)}
  await check(l,'playing');await p.screenshot({path:`${out}/l-${name}-${l}-play.png`})
  await p.evaluate(()=>dev('pause()'));await check(l,'paused');await p.screenshot({path:`${out}/l-${name}-${l}-pause.png`})
  await p.evaluate(()=>dev('state=1;end()'));await check(l,'end');await p.screenshot({path:`${out}/l-${name}-${l}-end.png`})
 }
 await load();await check('en','menu');assert.equal(await p.locator('#action').textContent(),'Play');await p.waitForTimeout(500);await p.screenshot({path:`${out}/l-${name}-en.png`})
 await play('en')
 // Changing the language on the final screen changes its figures too.
 await p.locator('[data-lang=fr]').click();await p.evaluate(()=>drawn.clear());await check('fr','end, after the change');assert.equal(await p.locator('#action').textContent(),'Rejouer')
 await load();await check('fr','reloaded');assert.equal(await p.locator('#action').textContent(),'Jouer');await p.waitForTimeout(500);await p.screenshot({path:`${out}/l-${name}-fr.png`})
 await play('fr')
 await p.locator('[data-lang=en]').click();await load();await check('en','back to English')
 // Nothing overflows, and each language is easy to tap.
 const over=await p.evaluate(()=>['band','start','say'].map(i=>document.getElementById(i)).filter(b=>b.scrollWidth>b.clientWidth+1||b.getBoundingClientRect().right>innerWidth+1).map(b=>b.id));assert.deepEqual(over,[])
 for(const b of await p.locator('[data-lang]').all())assert.ok((await b.boundingBox()).height>=40)
 assert.deepEqual(errors,[]);console.log('OK ',name);await c.close()
}catch(e){ko++;console.log('KO ',name,e.message.split('\n').slice(0,12).join(' '))}}))
await browser.close();process.exit(ko?1:0)
