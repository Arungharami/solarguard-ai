import assert from 'node:assert/strict'
import chromium from '@sparticuz/chromium'
import {chromium as engine} from 'playwright-core'
import {createServer} from 'node:http'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {extname,resolve} from 'node:path'
const server=createServer((req,res)=>{
 const path=resolve('dist',req.url==='/'?'index.html':req.url.slice(1))
 if(!path.startsWith(resolve('dist')+'/'))return res.writeHead(403).end()
 try {
 const content=readFileSync(path)
 res.setHeader('Content-Type',({'.mjs':'text/javascript','.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2'})[extname(path)]||'application/octet-stream')
 res.end(content)
 }catch{res.writeHead(404).end()}
})
await new Promise(done=>server.listen(0,'127.0.0.1',done))
const root='http://127.0.0.1:'+server.address().port+'/'
mkdirSync('dist/qa',{recursive:true})
const log=[]
let browser
try{
 browser=await engine.launch({args:chromium.args,executablePath:await chromium.executablePath(),headless:true})
 const page=await browser.newPage({viewport:{width:1440,height:960}})
 page.setDefaultTimeout(6500)
 page.on('pageerror',e=>log.push(e.stack))
 page.on('console',m=>{if(m.type()==='error')log.push(m.text())})
 page.on('response',r=>{if(r.status()>=400)log.push(r.status()+' '+r.url())})
 const shot=async name=>{
   const bytes=await page.screenshot({type:'jpeg',quality:87,fullPage:true})
   writeFileSync('dist/qa/'+name+'.jpg',bytes)
   const chunks=bytes.toString('base64').match(/.{1,26000}/g)
   chunks.forEach((part,i)=>writeFileSync('dist/qa/'+name+i+'.txt',part))
   console.log(name,chunks.length)
 }
 await page.goto(root)
 await page.waitForSelector('#array [data-id]')
 await shot('desktop')
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:900})
  for(const route of await page.locator('nav a').evaluateAll(items=>items.map(x=>x.hash))){
   await page.goto(root+route)
   await page.waitForSelector('nav a[href="'+route+'"][aria-current]',{state:"attached"})
   assert.ok(await page.locator('main h1').count(),route)
   const size=await page.evaluate(()=>document.body.scrollWidth)
   if(size>width+1)log.push(['overflow',route,size,width])
   if(width===390&&route==='#overview')await shot('mobile')
   if(width===1440&&route==='#sensors')await shot('sensors')
   assert.doesNotMatch(await page.locator('main').innerText(),/NaN|undefined|Infinity/)
  }
 }
 await page.goto(root+'#overview')
 await page.locator('[data-id="8"]').click()
 await page.waitForSelector('#module')
 assert.match(await page.innerText('#module'),/PV-09/)
 await page.click('#flat')
 await page.goto(root+'#simulator')
 await page.selectOption('#scenario','missing')
 assert.match(await page.innerText('#decision'),/Defer/)
 await page.goto(root+'#sensors')
 await page.click('[data-bias="5"]')
 assert.match(await page.innerText('#summary'),/784/)
 await page.click('#demo')
 await page.click('#pause')
 for(let i=1;i<6;i++)await page.click('#next')
 await page.waitForSelector('#financial')
 await page.click('#exit')
 await page.goto(root+'SolarGuard-AI.html')
 await page.waitForSelector('#array [data-id]')
 await page.click('#demo')
 await page.click('#exit')
 if(log.length)throw Error('Check QA log')
 log.push('complete')
}catch(e){log.push(e.stack);if(process.env.TEST_BROWSER==='1')process.exitCode=1}
finally{
 console.log(JSON.stringify(log))
 writeFileSync('dist/qa/result.json',JSON.stringify(log))
 await browser?.close()
 server.close()
}
