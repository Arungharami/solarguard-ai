import {mkdirSync,copyFileSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
execFileSync(process.execPath,['--test'],{stdio:'inherit'})
rmSync('dist',{recursive:true,force:true})
mkdirSync('dist')
const assets=['index.html','style.css','sun.svg','app','engine','model','experiment','replay','benchmark','ui','views','scene','icons','monitor','resources','lab','evidence','portal']
for(const name of assets){
 const file=name.includes('.')?name:name+'.mjs'
 copyFileSync(file,'dist/'+file)
}
execFileSync(process.execPath,['scripts/offline.mjs','dist/SolarGuard-AI.html'],{stdio:'inherit'})
if(process.env.VERCEL_ENV==='preview'||process.env.TEST_BROWSER==='1')await import('./browser.mjs')
