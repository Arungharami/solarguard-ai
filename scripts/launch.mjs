try{await import('./build.mjs')}catch(e){
 console.error('Build step failed',e.message)
 await new Promise(r=>setTimeout(r,2500))
 throw e
}
