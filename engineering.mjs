import {$,on,money,download} from './ui.mjs'
export const budget=[
 ['Graduate research personnel',22000,'Prototype, labeling and validation effort'],
 ['Solar experimental setup',6000,'Bench modules, mounts and reference loads'],
 ['Monitoring sensors',4000,'Irradiance and temperature references'],
 ['Thermal imaging',4000,'Independent inspection of atypical cells'],
 ['PCB development',3000,'Board revisions and test fixtures'],
 ['Computing and hardware',4000,'Embedded targets and profiling tools'],
 ['Experimental validation',3000,'Calibration and controlled repeat tests'],
 ['Conference travel',2500,'Present research findings'],
 ['Publication',1500,'Manuscript publication charges']
]
export function allocations(values){
 const total=values.reduce((a,b)=>a+b,0)
 return {total,remaining:50000-total}
}
const proposalUrl='Janke-SolarGuard-2027.pdf'
const pdfLink=()=>location.protocol==='file:'?'<p>Proposal and fabrication files are available in the online project.</p>':`<a class="button primary" download href="./${proposalUrl}">Download proposal draft · PDF</a>`
function hardware(){
 const nets=['3V3','GND','SDA','SCL']
 $('#content').innerHTML=`<h1>Hardware studio</h1><p>SG Bridge R1 · Educational 3.3 V sensor adapter · 40 × 22 mm · Two copper layers</p>
 <div class="grid"><section class="card">
 <div class="actions" id="layers">${['Components','Top copper','Bottom copper','Silkscreen','Outline','3D'].map((n,i)=>`<button data-layer="${i}" aria-pressed="${i!==5}">${n}</button>`).join('')}</div>
 <div class="pcb"><svg viewBox="0 0 480 320" role="img" aria-label="Carrier with two four-pin headers. Power and ground on top, data and clock on bottom.">
 <g transform="translate(40 50)"><rect width="400" height="220" rx="1" fill="#07665c"/>
 <g data-plane="4"><rect width="400" height="220" fill="none" stroke="#f3d79d" stroke-width="3"/></g>
 ${nets.map((n,i)=>`<g transform="translate(0 ${61.9+25.4*i})">
 <path data-plane="${i<2?1:2}" d="M50 0H350" stroke="${i<2?'#ffb755':'#74cdff'}" stroke-width="4.5"/>
 <text data-plane="3" x="85" y="-4" fill="white" font-size="11">${n}</text></g>`).join('')}
 <g data-plane="3" fill="white" text-anchor="middle" font-size="11"><text x="200" y="24">SG BRIDGE / R1</text><text x="200" y="204">3V3 ONLY</text><text x="50" y="38">J1</text><text x="350" y="38">J2</text></g>
 ${[50,350].map((x,i)=>`<g transform="translate(${x} 0)" data-pin="${i}" role="button" tabindex="0" aria-label="Inspect J${i+1}">
 <rect data-plane="0" x="-14" y="48" width="28" height="104" fill="#132637" stroke="#cadbdf"/>
 ${nets.map((n,j)=>`<g transform="translate(0 ${61.9+25.4*j})"><rect x="-9" y="-9" width="18" height="18" rx="${j?9:0}" fill="#efbb5c"/><circle r="5" fill="#002320"/><path class="pin" d="M0 0l-7 -32" stroke="#ffdc8e" stroke-width="6"/></g>`).join('')}</g>`).join('')}</g></svg></div>
 <p id="connector">Select J1 or J2. Amber tracks are on top, blue tracks underneath. The angled view illustrates connector placement.</p></section>
 <section class="card"><h2>Signal path</h2><h3>01 · External sensor → J1</h3><p>Target 3.3 V I²C temperature breakout. Select a range covering 0–80 °C with a target uncertainty of ±0.5 °C. Use a calibrated irradiance reference for light intensity.</p>
 <h3>02 · Passive bridge → J2</h3><p>Pin order 1–4 is 3V3, ground, data, clock. No isolation, conversion, pull-ups or power regulation. Verify pin order and external pull-ups before use.</p>
 <h3>03 · Controller → local log</h3><p>Compare an ESP32-S3 for Wi-Fi with an nRF52840 for BLE. Profile memory, latency and energy per inference on held-out sequences.</p>
 <p><b>Bench concept only.</b> No connection to PV strings, inverters or mains. Board layout checked with KiCad 10. Physical behavior is unverified.</p></section></div>
 <section class="card"><h2>Proposed bench kit</h2><div class="table"><table><tr><th>Item</th><th>Quantity</th><th>Allowance</th></tr>
 ${[['Adapter PCB',1,8],['1 × 4 headers, 2.54 mm',2,2],['Controller development kit',1,25],['Temperature breakout',1,12],['Optical proxy for classroom use',1,15],['Enclosure and jumpers',1,13]].map(([k,v,p])=>`<tr><td>${k}</td><td>${v}</td><td>${money(p)}</td></tr>`).join('')}</table></div>
 <p>$75 planning allowance, excluding calibrated instruments. Illustrative 3.3 V power budget at 80 mA controller average and 5 mA for sensors is 281 mW. Verify radio peaks separately. The passive adapter has no active loads.</p>
 ${location.protocol==='file:'?'':`<div class="actions"><a class="button primary" download href="./hardware/SG-Bridge.kicad_pcb">KiCad board</a><a class="button" href="./hardware/drc.txt">DRC report</a><a class="textLink" href="https://github.com/Arungharami/solarguard-ai/tree/feat/solar-research-studio/hardware">Footprint library ↗</a></div>`}</section>`
 on('layers','click',e=>{
  const n=e.target.dataset.layer
  if(n==null)return
  const yes=e.target.getAttribute('aria-pressed')!=='true'
  e.target.setAttribute('aria-pressed',yes)
  if(n==='5')$('.pcb').classList.toggle('tilted',yes)
  else document.querySelectorAll('[data-plane="'+n+'"]').forEach(el=>el.style.display=yes?'':'none')
 })
 document.querySelectorAll('[data-pin]').forEach(el=>{
  el.onclick=()=>$('#connector').textContent=(el.dataset.pin==='0'?'J1 · Sensor side':'J2 · Controller side')+' · 2.54 mm pitch · 1 mm drill · Square pad marks 3V3. Pin mapping is identical on both headers.'
  el.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();el.onclick()}}
 })
}
function budgetPage(){
 $('#content').innerHTML=`<h1>Proposed research budget</h1><p>2027 Janke initiative · Planning estimates subject to quotations and FAU review. Changes here do not alter the fixed PDF draft.</p>
 <section class="card"><div class="spread"><h2 id="total"></h2><div class="actions"><button id="resetBudget">Restore</button><button id="saveBudget" class="primary">Download JSON</button></div></div>
 <div id="budgetList">${budget.map(([k,v,n],i)=>`<label><span>${k}<small>${n}</small></span><meter min="0" max="50000" value="${v}"></meter><input aria-label="${k} USD" type="number" required min="0" max="50000" value="${v}"></label>`).join('')}</div><p>No indirect costs requested. Budget ceiling $50,000.</p></section>`
 const inputs=[...document.querySelectorAll('#budgetList input')]
 const refresh=()=>{
  const values=inputs.map(i=>+i.value),{total,remaining}=allocations(values)
  document.querySelectorAll('meter').forEach((m,i)=>m.value=values[i])
  const valid=inputs.every(i=>i.validity.valid)
  $('#total').textContent=valid?money(total)+' · '+(remaining<0?'Over by '+money(-remaining):remaining===0?'Fully allocated':money(remaining)+' available'):'Enter whole dollars from 0 to 50,000'
  $('#saveBudget').disabled=!valid||remaining<0
 }
 on('budgetList','input',refresh);on('resetBudget','click',budgetPage)
 on('saveBudget','click',()=>download('proposed-budget.json',JSON.stringify(budget.map(([item,,reason],i)=>({item,reason,USD:+inputs[i].value})),null,2)))
 refresh()
}
export function engineeringPage(page){
 if(page==='engineering')return hardware()
 if(page==='budget')return budgetPage()
 const proposal=page==='proposal'
 $('#content').innerHTML=`<div class="eyebrow">${proposal?'2027 Janke initiative · Discussion draft':'Study protocol · Photovoltaics'}</div>
 <h1>${proposal?'SolarGuard AI research proposal':'Detecting losses under changing sunlight'}</h1>
 <p>${proposal?'Walter & Lalita Janke Foundation Innovations in Sustainability Science Research Fund · Pre-proposal due February 14, 2027. No funding or faculty commitments are confirmed.':'Can a small classifier recognize local power losses without triggering alarms during ordinary cloud cover?'}</p>
 <div class="actions">${pdfLink()}<a class="button" href="#budget">Explore budget</a><a class="button" href="#lab">Run benchmark</a></div>
 <div class="cols">
 <section class="card"><h2>Research problem</h2><p>Cloud cover and obstruction can reduce generation by similar amounts. We propose comparing expected output with individual module readings to decide when an inspection would be useful.</p>
 <h3>Hypothesis</h3><p>Adding the previous power gap will improve event recall at a comparable false alarm rate over a fixed 10% rule. Sensor bias and uneven cloud cover could invalidate that assumption.</p>
 <h3>Reference model</h3><code>P = 400 W × G / 1000 × [1 − 0.004 × (T − 25)]</code><p>G is plane-of-array irradiance in W/m² and T is cell temperature in °C. The simulator uses local solar time, fixed modules, no bypass diode coupling, and five-minute left-endpoint integration. Performance means output divided by reference. The apparent gap is the positive part of reference minus output.</p></section>
 <section class="card"><h2>Evidence and validation</h2><p>The synthetic benchmark generates 60 days for reproducibility. See the model lab for computed results. No local field study has been completed.</p>
 <h3>Months 1–3 · Reproduce</h3><p>Audit label definitions, timestamps and missing intervals. Lock training and evaluation days before fitting models.</p>
 <h3>Months 4–8 · Measure</h3><p>Test blinded shading events. Count alarms per day, missed events, detection delay and Wh consumed by the monitor.</p>
 <h3>Months 9–12 · Translate</h3><p>Seek operator feedback on alert burden, evaluate installation costs and prepare a paper. Explore NSF I-Corps eligibility for customer discovery.</p></section>
 <section class="card"><h2>Proposed team</h2><h3>Dr. María Mercedes Larrondo-Petrie</h3><p>Proposed principal investigator</p><h3>Dr. Yufei Tang</h3><p>Potential research collaborator</p><h3>Arun Kumar Gharami</h3><p>Computer Engineering PhD student · Proposed graduate researcher and technical lead</p></section>
 <section class="card"><h2>References and documentation</h2><p>Planned manuscript on weather-aware module loss detection. No published SolarGuard field findings.</p>
 <p><a href="https://doi.org/10.1016/j.dib.2022.108723">Graillet et al. · Data in Brief ↗</a></p><p><a href="#data">Dataset catalog →</a></p><p><a href="https://www.nsf.gov/funding/initiatives/i-corps/about-teams">NSF I-Corps Teams ↗</a></p><p><a href="https://www.fau.edu/programs/ecos/research-funding-opportunities/">FAU research funding ↗</a></p><p><a href="https://github.com/Arungharami/solarguard-ai/tree/feat/solar-research-studio">Source and methods ↗</a></p></section></div>`
}
