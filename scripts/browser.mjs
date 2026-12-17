import {gzipSync} from 'node:zlib'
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
 if(/gzip/.test(req.headers['accept-encoding']??'') && /\.(css|mjs|html|svg)$/.test(path)){
   res.setHeader('Content-Encoding','gzip')
   res.end(gzipSync(content))
 }else res.end(content)
 }catch{res.writeHead(404).end()}
})
await new Promise(done=>server.listen(0,'127.0.0.1',done))
const root='http://127.0.0.1:'+server.address().port+'/'
mkdirSync('dist/qa',{recursive:true})
const log=[]
let browser
try{
 browser=await engine.launch({args:[...chromium.args,'--remote-debugging-port=9234','--remote-debugging-address=127.0.0.1'],executablePath:await chromium.executablePath(),headless:true})
 const page=await browser.newPage({viewport:{width:1440,height:960}})
 page.setDefaultTimeout(6500)
 page.on('pageerror',e=>log.push(e.stack))
 page.on('console',m=>{if(m.type()==='error')log.push(m.text())})
 page.on('response',r=>{if(r.status()>=400)log.push(r.status()+' '+r.url())})
 const shot=async name=>{
   const bytes=await page.screenshot({type:'jpeg',quality:78,fullPage:true})
   writeFileSync('dist/qa/'+name+'.jpg',bytes)
   const b64=bytes.toString('base64')
   for(let i=0;i<b64.length;i+=30000)writeFileSync('dist/qa/'+name+i+'.txt',b64.slice(i,i+30000))
   log.push([name,b64.length])
 }
 const expect=(ok,msg)=>{if(!ok)throw Error(msg)}
 await page.goto(root)
 await page.evaluate(()=>document.fonts.ready)
 log.push({geists:await page.evaluate(()=>[...document.fonts].map(x=>[x.family,x.status]))})
 const go=async route=>{
  await page.goto(root+'#'+route)
  await page.waitForSelector('#content h1')
  await page.waitForTimeout(90)
 }
 await page.waitForTimeout(1800)
 log.push({webgl:await page.locator('canvas').count(),font:await page.evaluate(()=>document.fonts.check('16px Geist'))})
 await shot('desktop')
 await page.setViewportSize({width:390,height:844})
 await shot('mobile')
 await page.setViewportSize({width:1440,height:960})
 await go('simulator')
 await page.waitForTimeout(900)
 await shot('monitor')
 const pick=(id,value)=>page.selectOption('#'+id,value)
 await pick('scenario','outage')
 expect((await page.innerText('#conditions')).includes('6 affected'),'outage')
 await pick('scenario','gap')
 expect((await page.innerText('#conditions')).includes('No data'),'gap')
 await page.click('#reset')
 await pick('selector','9')
 expect((await page.innerText('#readout')).includes('Column 4'),'inspector')
 if(await page.isVisible('#webTools')){
  await pick('camera','top');await pick('layer','power')
  await page.click('#explode');await page.click('#resetView')
 }
 const downloading=page.waitForEvent('download')
 await page.click('#export')
 expect((await downloading).suggestedFilename().endsWith('.csv'),'download')
 await page.click('#save')
 await pick('scenario','bias')
 await page.click('#restore')
 expect(await page.inputValue('#scenario')==='shade','restore')
 await page.click('#play');await page.waitForTimeout(900);await page.click('#play')
 expect((await page.inputValue('#time'))!=='90','playback')
 await page.click('#theme')
 await page.click('#switchView')
 await page.locator('[data-id="8"]').press('Enter')
 await page.click('#theme')
 await go('compare')
 await page.click('#replay');await page.click('#play');await page.locator('#split').press('ArrowLeft')
 await go('lab');await page.click('#train')
 await page.waitForSelector('#metrics')
 expect((await page.innerText('#results')).includes('0.933'),'benchmark')
 await go('data')
 await page.setInputFiles('#file',{name:'sample.csv',mimeType:'text/csv',buffer:Buffer.from('time,actual,expected\n10:00,3,4\n10:05,2,4')})
 await page.waitForSelector('#sample')
 expect((await page.innerText('#analysis')).includes('2.50'),'file')
 const csv=['time,actual,expected,label']
 for(let d=1;d<=3;d++) for(let i=0;i<6;i++)csv.push('2025-01-0'+d+'T11:'+String(i*5).padStart(2,'0')+':00Z,'+(i%2?2:4)+',4,'+(i%2))
 await page.setInputFiles('#file',{name:'labeled.csv',mimeType:'text/csv',buffer:Buffer.from(csv.join('\n'))})
 await page.waitForSelector('#analysis a')
 await go('lab');await page.click('#train');await page.waitForSelector('#metrics')
 expect((await page.innerText('#results')).includes('Local CSV'),'local training')
 await go('engineering');await page.click('[data-layer="5"]')
 await go('proposal')
 const pdf=await page.request.get(root+'Janke-SolarGuard-2027.pdf')
 expect(pdf.ok()&&(await pdf.body()).subarray(0,4).toString()==='%PDF','PDF')
 await go('budget');await page.locator('#budgetList input').first().fill('25000')
 expect(await page.isDisabled('#saveBudget'),'limit')
 log.push('controls passed')
 await page.emulateMedia({reducedMotion:'reduce'})
 for(const route of ['explore','overview','twin','finance','simulator','compare','lab','data','engineering','research','budget','proposal']){
  await go(route)
  if(route==='lab'){await page.click('#train');await page.waitForSelector('#metrics')}
  for(const width of [320,375,390,430,768,1024,1280,1440,1920]){
   await page.setViewportSize({width,height:900})
   const size=await page.evaluate(()=>document.documentElement.scrollWidth)
   if(size>width)log.push(['overflow',route,width,size])
  }
 }
 log.push('108 viewport checks')
 await page.goto(root+'SolarGuard-AI.html')
 await page.waitForSelector('#fallback svg')
 await page.click('nav a[href="#overview"]')
 await page.waitForSelector('#fallback [data-id="8"]')
 log.push('complete')
 try {
   const lighthouse=(await import('lighthouse')).default
   const {lhr}=await lighthouse(root,{port:9234,logLevel:'error',onlyCategories:['performance','accessibility','best-practices'],maxWaitForLoad:15000,throttlingMethod:'simulate',formFactor:'mobile'})
   log.push({shifts:lhr.audits['layout-shifts']?.details?.items?.slice(0,2).map(i=>i.node?.snippet),issues:Object.values(lhr.audits).filter(a=>a.errorMessage).map(a=>[a.id,a.errorMessage]).slice(0,6),contrast:lhr.audits['color-contrast'].details?.items?.map(i=>i.node?.snippet).slice(0,5),scores:Object.fromEntries(Object.entries(lhr.categories).map(([k,v])=>[k,v.score])),lcp:lhr.audits['largest-contentful-paint'].numericValue,cls:lhr.audits['cumulative-layout-shift'].numericValue,failures:Object.values(lhr.audits).filter(a=>a.score===0).map(a=>a.id).slice(0,15)})
 }catch(e){log.push('Audit unavailable '+e.message.slice(0,160))}
}catch(e){log.push(e.stack)}
finally{
 console.log(JSON.stringify(log))
 writeFileSync('dist/qa/result.json',JSON.stringify(log))
 await browser?.close()
 server.close()
}
