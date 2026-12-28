import assert from 'node:assert/strict'
import chromium from '@sparticuz/chromium'
import {chromium as engine} from 'playwright-core'
import {createServer} from 'node:http'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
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
 const downloadText=async selector=>{
   const waiting=page.waitForEvent('download')
   await page.click(selector)
   const file=await waiting
   return readFileSync(await file.path(),'utf8')
 }
 await page.goto(root)
 await page.waitForSelector('#heroArray [data-id]')
 await shot('desktop')
 await page.locator('#heroArray [data-id="8"]').press('Enter')
 assert.match(await page.innerText('#heroModule'),/PV-09/)
 await page.locator('[data-preview=bias]').press('Space')
 assert.match(await page.innerText('#heroModule'),/Check references/)
 await page.click('[data-preview=shade]')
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
 assert.ok(page.url().endsWith('#results/sharedLoss/reading/hits'))
 await page.reload()
 assert.equal(await page.inputValue('#metricView'),'reading')
 assert.equal(await page.inputValue('#rank'),'hits')
 assert.equal(await page.inputValue('#experiment'),'sharedLoss')
 for(const [button,n] of [['#exportCase',13],['#exportAll',442]]){
   const csv=await downloadText(button)
   assert.equal(csv.trim().split('\n').length,n+1)
   assert.doesNotMatch(csv,/NaN|undefined|Infinity/)
 }
 await page.goto(root+'#robustness')
 for(const [id,n] of [['serialCsv',18],['repeatCsv',10],['differences',34],['gaps',34]]){
   assert.equal((await downloadText('#'+id)).trim().split('\n').length,n+1)
 }
 await page.selectOption('#rho','0.75')
 await page.selectOption('#serialRule','Fixed10')
 await page.goto(root)
 for(const width of [360,390,768,1024,1440]){
  await page.setViewportSize({width,height:900})
  if(width===390){
    await page.locator('#menu').press('Enter')
    assert.ok(await page.locator('nav a:focus').count())
    await page.keyboard.press('Escape')
    assert.ok(await page.locator('#menu:focus').count())
    await page.click('#menu')
    await page.click('a[href="#study"]')
    await page.waitForSelector('#caseB')
    await page.locator('.peerSwitch input:checked').press('ArrowRight')
    assert.match(await page.innerText('#comparison'),/0.0% · Verify references/)
    await page.locator('.peerSwitch input:checked').press('ArrowLeft')
    assert.match(await page.innerText('#comparison'),/10.0% · Check persistence/)
    await page.click('#caseB')
    await page.waitForSelector('#numbers')
    assert.match(await page.innerText('#decision'),/Check references/)
    await page.click('#theme')
    assert.ok(await page.locator('body.night').count())
  }
  if(width===768)await page.click('#theme')
  for(const route of await page.locator('nav a').evaluateAll(items=>items.map(x=>x.hash))){
   await page.goto(root+route)
   await page.waitForSelector('nav a[href="'+route+'"][aria-current]',{state:"attached"})
   assert.equal(await page.locator('main h1').count(),1,route)
   const duplicates=await page.locator('[id]').evaluateAll(nodes=>{
     const ids=nodes.map(n=>n.id)
     return ids.filter((id,i)=>ids.indexOf(id)!==i)
   })
   assert.deepEqual(duplicates,[],route+' duplicate IDs '+duplicates)
   assert.doesNotMatch(await page.locator('main').innerHTML(),/NaN|undefined|Infinity/,route)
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
 await page.locator('input#angle').press('ArrowRight')
 assert.match(await page.innerText('#arrayConditions'),/W.m²/)
 await page.goto(root+'#simulator')
 await page.selectOption('#scenario','missing')
 assert.match(await page.innerText('#decision'),/Defer/)
 await page.selectOption('#minutes','15')
 await page.click('#demo')
 await page.click('#exit')
 assert.equal(await page.inputValue('#minutes'),'15')
 await page.goto(root+'#data')
 const config=await downloadText('#saveConfig')
 assert.equal(JSON.parse(config).config.minutes,15)
 await page.goto(root+'#simulator')
 await page.selectOption('#minutes','5')
 await page.goto(root+'#data')
 await page.setInputFiles('#restore',{name:'settings.json',mimeType:'application/json',buffer:Buffer.from(config)})
 await page.waitForSelector('#minutes')
 assert.equal(await page.inputValue('#minutes'),'15')
 assert.equal(await page.inputValue('#scenario'),'missing')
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
 await page.context().setOffline(true)
 await page.goto(pathToFileURL(resolve('dist/SolarGuard-AI.html')).href+'#results/W+10')
 await page.waitForSelector('#primary [data-rule="Weather6"][data-hits="16"]')
 await page.selectOption('#experiment','sharedLoss')
 await page.waitForSelector('#primary [data-rule="Both6"][data-hits="0"]')
 assert.equal((await downloadText('#exportCase')).trim().split('\n').length,14)
 if(log.length)throw Error('Check QA log')
 log.push('complete')
}catch(e){log.push(e.stack);if(process.env.TEST_BROWSER==='1')process.exitCode=1}
finally{
 console.log(JSON.stringify(log))
 writeFileSync('dist/qa/result.json',JSON.stringify(log))
 await browser?.close()
 server.close()
}
