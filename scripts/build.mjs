import {mkdirSync,copyFileSync,readdirSync,existsSync,cpSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
execFileSync(process.execPath,['--test'],{stdio:'inherit'})
mkdirSync('dist',{recursive:true})
for(const path of readdirSync('.').filter(p=>/\.(mjs|html|css|svg|pdf)$/.test(p)&&p!=='SolarGuard-AI.html'))copyFileSync(path,'dist/'+path)
for(const path of ['hardware','assets']) if(existsSync(path))cpSync(path,'dist/'+path,{recursive:true})
for(const file of ['three.module.js','three.core.js'])copyFileSync('node_modules/three/build/'+file,'dist/'+file)
copyFileSync('node_modules/three/examples/jsm/controls/OrbitControls.js','dist/OrbitControls.js')
copyFileSync('node_modules/three/LICENSE','dist/three-LICENSE.txt')
const fontRoot='node_modules/geist/'
const fonts=readdirSync(fontRoot,{recursive:true}).filter(f=>f.endsWith('.woff2'))
for (const type of ['Geist','GeistMono']){
 const file=fonts.find(f=>f.split('/').pop().startsWith(type+'-') && /Variable|wght/.test(f))
 if(file)copyFileSync(fontRoot+file,'dist/'+type+'.woff2')
 else console.log(fonts)
}
copyFileSync(fontRoot+'LICENSE.TXT','dist/geist-LICENSE.txt')
execFileSync(process.execPath,['scripts/offline.mjs','dist/SolarGuard-AI.html'],{stdio:'inherit'})
if(process.env.VERCEL_ENV==='preview'||process.env.TEST_BROWSER==='1')await import('./browser.mjs')
