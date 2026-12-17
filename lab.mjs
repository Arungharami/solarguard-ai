import {parseTable,analyze,splitRecords} from './analysis.mjs'
import {benchmark} from './experiment.mjs'
import {$,on,esc,option,download,num} from './ui.mjs'
let localSets
function dataPage(){
 $('#content').innerHTML=`<h1>Dataset explorer</h1><p>Local analysis only. Your files stay in browser memory until you clear or reload this tab.</p>
 <section class="card"><h2>Inspect a CSV</h2><p>Up to 5 MB, comma separated. Use kW, a UTC timestamp with timezone or HH:MM for one day, and optional 0 / 1 event labels. Use only data you can process.</p>
 <div class="actions"><input type="file" id="file" accept=".csv,text/csv"><button id="clear">Clear data</button></div>
 <div id="mapping"></div><div id="analysis" role="status"></div></section>
 <h2>Candidate public sources</h2><p>Catalog references only. Check file availability, timestamps, label definitions and license conditions at the source before reuse. No third-party measurements are bundled.</p>
 <div class="cols">${[
 ['Réunion · Rooftop PV','Graillet et al. · Zenodo v3','4 kW system with shading labels and solar measurements. Confirm license and file schema before import.','https://zenodo.org/records/7828879'],
 ['Module mismatch','Restrepo-Cuestas et al. · CC BY 4.0','Electrical curves and thermal images. Requires conversion and sample-level alignment.','https://data.mendeley.com/datasets/xjs42j8dtf/1'],
 ['Inverter SCADA','Rostamipour & Ghayeni · CC BY 4.0','Half-hourly inverter data. Status codes require review before labeling events.','https://data.mendeley.com/datasets/9fdvyjrf67/2']
 ].map(([title,cite,info,url])=>`<a class="card" href="${url}"><h3>${title} ↗</h3><p>${info}</p><small>${cite}</small></a>`).join('')}</div>`
 on('clear','click',()=>{localSets=null;dataPage()})
 on('file','change',async e=>{
  localSets=null
  const file=e.target.files[0],target=$('#analysis')
  if(!file)return
  $('#mapping').innerHTML=''
  try{
   if(file.size>5000000)throw Error('File exceeds 5 MB.')
   const table=parseTable(await file.text())
   if(!target.isConnected || e.target.files[0]!==file)return
   const columns=[['time','Time',/time|date/i],['actual','Output kW',/output|actual/i],['expected','Reference kW',/expected|reference/i],['label','Fault label',/label|fault/i]]
   $('#mapping').innerHTML='<div class="numbers">'+columns.map(([id,title,re])=>`<label>${title}<select id="col-${id}"><option value="-1">Unmapped</option>${table.head.map((col,i)=>option(i,col,i===table.head.findIndex(x=>re.test(x)))).join('')}</select></label>`).join('')+'</div>'
   function display(){
    localSets=null
    const map=Object.fromEntries(columns.map(([id])=>[id,+$('#col-'+id).value]))
    const a=analyze(table,map)
    const n=table.rows.length, missing=table.rows.reduce((sum,r)=>sum+r.filter(v=>!v).length,0)
    let reason='Map distinct time, power, reference and binary label columns to train.'
    try{
     if(new Set(Object.values(map)).size===4&&Math.min(...Object.values(map))>=0){
      if(a.invalid||a.breaks||a.order)throw Error('Training requires a clean, increasing 5-minute series within each UTC day and positive references.')
      localSets=splitRecords(a.records)
     }
    }catch(e){reason=e.message}
    const pts=a.values.filter((_,i)=>i%Math.ceil(a.values.length/400)===0)
    target.innerHTML=`<p>${n} rows · ${missing} empty cells · ${a.invalid} invalid or incomplete readings · ${a.order} time reversals or duplicates · ${a.breaks} irregular intervals</p>
     <div class="table"><table><thead><tr>${table.head.map(k=>'<th>'+esc(k)+'</th>').join('')}</tr></thead><tbody>${table.rows.slice(0,5).map(r=>'<tr>'+r.map(v=>'<td>'+esc(v.slice(0,60))+'</td>').join('')+'</tr>').join('')}</tbody></table></div>
     ${a.values.length?`<h3>Mean ${num(a.mean)} kW · Peak ${num(a.max)} kW</h3>
     <div class="cols"><div>Output in file order<svg viewBox="0 0 400 120" role="img" aria-label="Sampled output trend"><polyline points="${pts.map((v,i)=>[i*399/Math.max(1,pts.length-1),115-110*v/(a.max||1)].join(',')).join(' ')}" fill="none" stroke="#2563eb" stroke-width="2"/></svg>
     <input type="range" id="sample" min="0" max="${a.values.length-1}" value="0" aria-label="Inspect valid output reading"><output id="value"></output></div>
     <div>Output distribution · 0 to ${num(a.max)} kW<div class="hist">${a.bins.map((v,i)=>`<span title="${num(i*a.max/10)}–${num((i+1)*a.max/10)} kW" style="height:${Math.max(2,100*v/Math.max(...a.bins))}%"><b>${v}</b></span>`).join('')}</div></div></div>`:''}
     <p>${localSets?'<a class="textLink" href="#lab">Train with mapped data →</a>':reason}</p>`
    const show=()=>{const i=+$('#sample').value;$('#value').textContent='Reading '+(i+1)+' · '+num(a.values[i])+' kW'}
    on('sample','input',show);if(a.values.length)show()
   }
   on('mapping','change',display);display()
  }catch(e){target.textContent=e.message}
 })
}
export function labPage(page){
 if(page==='data')return dataPage()
 $('#content').innerHTML=`<h1>Model laboratory</h1><p>Can an on-device classifier distinguish a weather-driven drop from a production gap?</p>
 <section class="card"><h2>Fault detection benchmark</h2>
 <div class="numbers">
 <label>Dataset<select id="dataset">${localSets?'<option value="local">Local CSV · labeled</option>':''}<option value="synthetic">Synthetic · 60 days</option></select></label>
 <label>Features<select id="features"><option value="lag">Current + previous gap</option><option value="now">Current gap only</option></select></label>
 <label>Epochs<input id="epochs" type="number" value="40" min="1" max="100" required></label>
 <label>Random seed<input id="seed" type="number" value="70" min="0" max="999999" required></label>
 <label>Noise ± %<input id="noise" type="number" value="4" min="0" max="25" required></label></div>
 <div class="actions"><button id="train" class="primary">Run experiment</button><progress id="progress" value="0" max="100"></progress><a href="#data" class="textLink">Map a CSV →</a></div>
 <p id="protocol"></p></section><div id="results" role="status"></div>
 <div class="callout"><b>Scope of evidence</b><p>The benchmark classifies a loss at the current reading. Predicting a failure tomorrow requires time-stamped events and maintenance records. Synthetic accuracy cannot establish field performance.</p></div>`
 let worker
 const prep=()=>{
  const local=$('#dataset').value==='local'
  $('#noise').disabled=$('#seed').disabled=local
  $('#protocol').textContent=local?'First two thirds of UTC days for training, later days for testing. No synthetic noise.':'40 generated training days and 20 independent test days. Five scenario types, uniform meter noise and a 100 W/m² cutoff. The dashboard scenario does not change this benchmark.'
 }
 on('dataset','change',prep);prep()
 on('train','click',()=>{
  if([...document.querySelectorAll('.numbers input')].some(i=>!i.reportValidity()))return
  const opts={seed:+$('#seed').value,noise:+$('#noise').value,epochs:+$('#epochs').value,lag:$('#features').value==='lag',sets:$('#dataset').value==='local'?localSets:null}
  const output=$('#results')
  output.textContent='Training…';$('#train').disabled=true
  function done(r){
   if(!output.isConnected)return
   worker?.terminate()
   $('#progress').value=100;$('#train').disabled=false
   const m=r.model
   output.innerHTML=`<section class="card"><div class="spread"><h2>${opts.sets?'Local CSV':'Synthetic'} · ${r.size} test readings</h2><button id="metrics">Download results</button></div>
    <p>${r.training} training readings · ${r.epochs} epochs · ${r.lag?'Current and prior gaps':'Current gap'} · ${opts.sets?'Chronological holdout':'Seed '+r.seed+' · ±'+r.noise+'% noise'}</p>
    <div class="table"><table><thead><tr><th>Method</th><th>Precision</th><th>Recall</th><th>F1</th><th>False alarms / day</th><th>Events found</th><th>Mean delay (min)</th></tr></thead><tbody>
    ${[r.rule,m].map((v,i)=>`<tr><td>${i?'Logistic regression':'10% rule'}</td>${[v.precision,v.recall,v.f1,v.alarms].map(x=>'<td>'+num(x,3)+'</td>').join('')}<td>${v.detected} / ${v.events}</td><td>${num(v.delay)}</td></tr>`).join('')}</tbody></table></div>
    <p>Mean delay covers detected events only. Consecutive false positives form one alarm. Reference error on normal samples · MAE ${num(m.mae,3)} kW · RMSE ${num(m.rmse,3)} kW.</p>
    <p>Linear calibration trained on normal samples · output = ${num(r.calibration.slope,4)} × reference. Held-out normal MAE ${num(r.calibration.mae,3)} kW · RMSE ${num(r.calibration.rmse,3)} kW.</p>
    <div class="cols"><div><h3>Confusion matrix</h3><table><tr><th>Actual</th><th>Flagged</th><th>Clear</th></tr><tr><td>Affected</td><td>${m.tp}</td><td>${m.fn}</td></tr><tr><td>Normal</td><td>${m.fp}</td><td>${m.tn}</td></tr></table></div>
    <div><h3>Why this score?</h3><p>First positive test example · ${num(r.example.probability*100,1)}% model score. Contributions in log odds from intercept, current and previous gap respectively are ${r.example.logOdds.map(x=>num(x)).join(', ')}.</p><small>Browser microbenchmark · ${num(r.latencyUs,4)} µs per score across 100,000 calls. No embedded timing claim.</small></div></div></section>`
   on('metrics','click',()=>download('detection-results.json',JSON.stringify({...r,source:opts.sets?'local':'synthetic'},null,2)))
  }
  if(location.protocol==='file:'||location.pathname.endsWith('SolarGuard-AI.html')||!window.Worker)return done(benchmark(opts))
  worker=new Worker('./worker.mjs',{type:'module'})
  worker.onmessage=e=>e.data.result?done(e.data.result):$('#progress').value=e.data.progress
  worker.onerror=()=>done(benchmark(opts))
  worker.postMessage(opts)
 })
 return ()=>worker?.terminate()
}
