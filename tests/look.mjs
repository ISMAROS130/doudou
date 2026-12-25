import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
let browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
let page=await browser.newPage({viewport:{width:+process.env.W||1376,height:+process.env.H||840}})
page.on('pageerror',err=>console.log('ERROR',err.message,err.stack))
page.on('console',m=>console.log(m.text().slice(0,350)))
await page.goto(pathToFileURL(resolve(process.argv[2]||'dist/index.html')).href)
await page.waitForTimeout(1400)
await page.screenshot({path:'build/view.png'})
await browser.close()
