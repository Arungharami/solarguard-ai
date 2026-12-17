import {build} from "esbuild"
import {readFileSync,writeFileSync,rmSync,mkdirSync,copyFileSync,readdirSync,existsSync,cpSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
execFileSync(process.execPath,['--test'],{stdio:'inherit'})
rmSync('dist/qa',{recursive:true,force:true})
mkdirSync('dist',{recursive:true})
for(const path of readdirSync('.').filter(p=>/\.(html|svg|pdf)$/.test(p)&&p!=='SolarGuard-AI.html'))copyFileSync(path,'dist/'+path)
for(const path of ['hardware','assets']) if(existsSync(path))cpSync(path,'dist/'+path,{recursive:true})
// Keep WebGL out of the initial application bundle.
const options={bundle:true,minify:true,format:'esm',target:'es2022',outdir:'dist',outExtension:{'.js':'.mjs'}}
await build({...options,entryPoints:['app.mjs','worker.mjs','style.css'],external:['./scene.mjs','*.woff2']})
await build({...options,entryPoints:['scene.mjs']})
// Avoid a second network round trip for the above-the-fold layout and navigation.
const read=name=>readFileSync('dist/'+name,'utf8')
const entry=read('index.html')
 .replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+read('style.css')+'</style>')
 .replace('<script type="module" src="./app.mjs"></script>',()=>'<script type="module">'+read('app.mjs').replaceAll('</script', '<\\/script')+'</script>')
writeFileSync('dist/index.html',entry)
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
