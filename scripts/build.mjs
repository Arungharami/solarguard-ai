import {mkdirSync,copyFileSync,readdirSync,existsSync,cpSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
execFileSync(process.execPath,['--test'],{stdio:'inherit'})
mkdirSync('dist',{recursive:true})
for(const path of readdirSync('.').filter(p=>/\.(mjs|html|css|svg|pdf)$/.test(p)&&p!=='SolarGuard-AI.html'))copyFileSync(path,'dist/'+path)
for(const path of ['hardware','assets']) if(existsSync(path))cpSync(path,'dist/'+path,{recursive:true})
for(const file of ['three.module.js','three.core.js'])copyFileSync('node_modules/three/build/'+file,'dist/'+file)
copyFileSync('node_modules/three/examples/jsm/controls/OrbitControls.js','dist/OrbitControls.js')
copyFileSync('node_modules/three/LICENSE','dist/three-LICENSE.txt')
for(const [kind,type] of [['sans','Geist'],['mono','GeistMono']]){
  const dir='node_modules/geist/dist/fonts/'+kind+'/'
  if(!existsSync(dir)){console.log('font dir',readdirSync('node_modules/geist'));continue}
  const file=readdirSync(dir).find(f=>f.endsWith('.woff2')&&f.includes('Variable'))
  if(file)copyFileSync(dir+file,'dist/'+type+'.woff2')
  else console.log(readdirSync(dir))
}
execFileSync(process.execPath,['scripts/offline.mjs','dist/SolarGuard-AI.html'],{stdio:'inherit'})
if(process.env.VERCEL_ENV==='preview'||process.env.TEST_BROWSER==='1')await import('./browser.mjs')
