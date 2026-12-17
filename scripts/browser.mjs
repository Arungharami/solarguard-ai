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
   const b64=bytes.toString('base64')
   for(let i=0;i<b64.length;i+=30000)writeFileSync('dist/qa/'+name+i+'.txt',b64.slice(i,i+30000))
   log.push([name,b64.length])
 }
 await page.goto(root)
 await page.waitForTimeout(900)
 await shot('desktop')
 await page.setViewportSize({width:390,height:844})
 await shot('mobile')
 log.push('complete')
}catch(e){log.push(e.stack)}
finally{
 console.log(JSON.stringify(log))
 writeFileSync('dist/qa/result.json',JSON.stringify(log))
 await browser?.close()
 server.close()
}
