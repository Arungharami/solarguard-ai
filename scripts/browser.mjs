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
 }
 await page.goto(root)
 await page.waitForSelector('#heroArray [data-id]')
 await shot('desktop')
 await page.click('#heroArray [data-id="8"]')
 assert.match(await page.innerText('#heroModule'),/PV-09/)
 await page.click('#goResults')
 await page.waitForSelector('#experiment')
 assert.match(await page.innerText('#primary'),/2,967/)
 for(const code of await page.locator('#experiment option').evaluateAll(opts=>opts.map(o=>o.value))){
   await page.selectOption('#experiment',code)
   assert.equal(await page.locator('#policies tbody tr').count(),13)
   assert.doesNotMatch(await page.locator('main').innerText(),/NaN|undefined|Infinity/)
 }
 await page.selectOption('#experiment','sharedLoss')
 await page.waitForSelector('#primary [data-rule="Both6"][data-hits="0"]')
 await page.selectOption('#metricView','reading')
 await page.selectOption('#rank','hits')
 for(const [button,n] of [['#exportCase',13],['#exportAll',442]]){
   const waiting=page.waitForEvent('download')
   await page.click(button)
   const download=await waiting
   assert.equal(readFileSync(await download.path(),'utf8').trim().split('\n').length,n+1)
 }
 await page.goto(root+'#robustness')
 await page.selectOption('#rho','0.75')
 await page.selectOption('#serialRule','Fixed10')
 await page.goto(root)
 for(const width of [360,390,768,1024,1440]){
  await page.setViewportSize({width,height:900})
  if(width===390){
    await page.click('#menu')
    await page.click('a[href="#study"]')
    await page.waitForSelector('#caseB')
    await page.click('#caseB')
    await page.waitForSelector('#numbers')
    assert.match(await page.innerText('#decision'),/Check references/)
    await page.click('#theme')
  }
  if(width===768)await page.click('#theme')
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
 await page.waitForSelector('#scenario')
 await page.selectOption('#scenario','shade')
 await page.locator('[data-id="8"]').click()
 await page.waitForSelector('#module')
 assert.match(await page.innerText('#module'),/PV-09/)
 await page.click('#flat')
 await page.goto(root+'#simulator')
 await page.selectOption('#scenario','missing')
 assert.match(await page.innerText('#decision'),/Defer/)
 await page.selectOption('#minutes','15')
 await page.click('#demo')
 await page.click('#exit')
 assert.equal(await page.inputValue('#minutes'),'15')
 await page.goto(root+'#sensors')
 await page.click('[data-bias="5"]')
 assert.match(await page.innerText('#summary'),/784/)
 await page.click('#demo')
 await page.click('#pause')
 for(let i=1;i<6;i++)await page.click('#next')
 await page.waitForSelector('#financial')
 await page.click('#exit')
 await page.goto(root+'#hardware')
 await page.click('#compare')
 assert.match(await page.innerText('#quant'),/2646/)
 await page.goto(root+'#lab')
 await page.click('#repeat')
 await page.waitForSelector('#repeat:enabled')
 assert.match(await page.innerText('#repeats'),/percentile/)
 await page.goto(root+'SolarGuard-AI.html')
 await page.waitForSelector('#heroArray [data-id]')
 await page.click('#demo')
 await page.click('#exit')
 await page.goto(root+'SolarGuard-AI.html#study')
 await page.waitForSelector('#caseA')
 await page.click('#caseA')
 await page.waitForSelector('#module')
 if(log.length)throw Error('Check QA log')
 log.push('complete')
}catch(e){log.push(e.stack);if(process.env.TEST_BROWSER==='1')process.exitCode=1}
finally{
 console.log(JSON.stringify(log))
 writeFileSync('dist/qa/result.json',JSON.stringify(log))
 await browser?.close()
 server.close()
}
