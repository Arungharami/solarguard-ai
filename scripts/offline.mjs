// Assemble this dependency-free module graph as one self-contained local demo.
import {readFileSync, writeFileSync} from 'node:fs'
import {Script} from 'node:vm'
const read = name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
const logo='data:image/svg+xml;base64,'+Buffer.from(read('sun.svg')).toString('base64')
const modules=['model','icons','views','experiment','engine','replay','benchmark','scene','ui','monitor','lab','resources','evidence','portal','app'].map(name=>read(name+'.mjs')
  .replace(/^import .*$/gm,'').replace(/^export /gm,''))
const script=`(function(){'use strict';\n${modules.join('\n')}\n})();`
new Script(script)
const html=read('index.html')
  .replaceAll('./sun.svg',logo)
  .replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+read('style.css')+'</style>')
  .replace('<script type="module" src="./app.mjs"></script>',()=>'<script>'+script+'</script>')
writeFileSync(process.argv[2]??'SolarGuard-AI.html',html)
