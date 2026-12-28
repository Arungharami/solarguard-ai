import {simulate,presets,impact,initial} from './engine.mjs'
import {clock} from './model.mjs'
import {config,restoreSimulation,preset} from './monitor.mjs'
import {dataset,evaluate,training} from './benchmark.mjs'
import {$,fmt,pc,money,btn,select,link,block,grid,intro,dl,table,sliders,bindSliders,save,mini} from './ui.mjs'
const assumptions={days:120,recover:50,watts:1.5,maintenance:25,clean:15,capital:120,embodied:0,visits:0}
const inputs=[['days','Similar days per year',0,365,1,'days'],['recover','Recoverable share',0,100,1,'%'],['watts','Always-on monitor',0,20,.1,'W'],['maintenance','Annual service',0,300,5,'USD'],['clean','Annual cleaning',0,300,5,'USD'],['capital','Monitor cost',0,1000,10,'USD'],['embodied','Annualized hardware footprint',0,100,1,'kg CO₂'],['visits','Potential avoided trips',0,24,1,'trips']]
const title='When does a second reference improve photovoltaic loss detection?'
const repo='https://github.com/Arungharami/solarguard-ai'
const zen='https://zenodo.org/records/7828879'
const literature=`<p><a href="https://doi.org/10.1016/j.solener.2020.03.015">Leloux et al. (2020)</a> compare production among neighboring systems. <a href="https://www.preprints.org/manuscript/202609.1986">Hu et al. (2026, preprint)</a> combine a control array and environmental measurements. <a href="https://www.sciencedirect.com/science/article/pii/S0038092X25003974">Pyranometer soiling research</a> shows how dirty sensors can distort performance estimates.</p><p>SolarGuard asks when the references themselves become unreliable. Test this under independent sensor error, simultaneous losses and restricted power budgets. Priority and field advantage remain open questions.</p>`
const agenda=[
 ['Robust Photovoltaic Shading Detection Under Irradiance Sensor Bias','Can a second reference reduce false inspections? Test whether disagreement gating improves recall at equal alert burden compared with a weather-only rule.','Pair Réunion inverter readings, inject bias on held-out dates and compare with the peer-plus-weather approach above.','Event recall, false episodes per day, coverage','Synthetic replay complete. Measured replication pending.','Solar Energy'],
 ['Physics-Informed TinyML for Energy-Efficient Photovoltaic Monitoring','Can integer features retain performance while reducing energy per decision?','Extend the peer model with fixed-point residuals. Replay identical labeled traces on one instrumented board against floating-point inference.','Energy per decision, RAM, latency, missed events','Host comparison available. Device profiling pending.','IEEE Internet of Things Journal'],
 ['Explainable Digital Twins for Photovoltaic Energy Loss Assessment','Can showing uncertainty reduce unnecessary inspections?','Compare a residual chart with an interactive display in a counterbalanced operator study, using independently confirmed incidents.','Correct dispositions, time, error in kWh','Interface prototype. Operator access and study review pending.','Applied Energy'],
 ['Predictive Maintenance Using Longitudinal Photovoltaic Degradation Data','Do persistent residuals predict service events beyond equipment age?','Compare a history-based survival model with an age-only baseline using dated faults and repairs. Hold out whole sites and account for censoring.','Lead time, time-dependent recall, calibration','Proposed only. No verified failure histories.','Renewable Energy']
]
function budget(){
 const costs=[['Research personnel',22000],['Instrumentation',12000],['Field services',8000],['Edge prototypes',4000],['Data and dissemination',4000]]
 return dl([...costs,['Total direct costs',costs.reduce((s,v)=>s+v[1],0)]].map(([k,v])=>[k,money(v)]))
}
function grant(){
 const data=dataset(),base=evaluate(data,0),stress=evaluate(data,5)
 return intro('Janke research proposal','2027 discussion draft · Proposed direct costs of $50,000',btn('print','Print summary'))+
 block(title,`<p>Proposed field study. Eligibility, site access, sponsorship and budget terms remain unconfirmed.</p><h3>When should a solar operator trust a power alarm?</h3><p>A small rooftop system could lose power to shading, or its sunlight instrument could overstate expected production. Compare the target inverter with two references and defer when they disagree. The proposed study tests whether that choice reduces unnecessary inspections without hiding real losses.</p>`,link('#methods','Study design'))+
 block('Historical 20-day replay · simulated',table(['Detector','Recall','F1','False positives at +5%'],base.stats.slice(0,3).map((m,i)=>[m.name,pc(m.recall),fmt(m.f1,3),pc(stress.stats[i].fpr)]))+'<p>Twenty simulated test days. Small calibration errors can reverse the ranking. No field savings demonstrated.</p>')+
 grid(block('Twelve-month work plan',`<h3>Months 1–3 · Data audit</h3><p>Verify labels and clocks, reserve later dates, then freeze thresholds against a common inspection budget. Release the protocol.</p>
 <h3>Months 4–8 · Bench validation</h3><p>Compare synchronized measurements under variable sunlight and deliberate sensor offsets. If access is delayed, use recorded replay and disclose the limitation.</p>
 <h3>Months 9–12 · Replication</h3><p>Profile edge inference, seek a second site and publish the benchmark, engineering report and manuscript draft. Disclose missed events and invalid data.</p>
 <h3>Path to use</h3><p>Interview rooftop service teams about dispatch costs and test a retrofit monitor. Compare recovered energy with monitoring demand. Explore <a href="https://www.nsf.gov/funding/initiatives/i-corps/about-teams">NSF I-Corps</a> and future DOE opportunities after eligibility review.</p>`),block('Proposed budget',budget()+'<p>Planning estimates from the Janke discussion draft. Faculty sponsorship, institutional approval, costs, facilities and 2027 call requirements need confirmation. No award or external partner is represented.</p>'))+
 block('Scientific context',literature+`<p>Research and development · Arun Kumar Gharami, Ph.D. student in Computer Engineering at Florida Atlantic University. Independent prototype.</p>`)
}
function calculator(key){
 const energy=key==='energy'
 const rows=simulate(config),day=rows.at(-1),expected=rows.slice(0,-1).reduce((s,r)=>s+(r.expected??0)*config.minutes/60,0)
 const rate=[['tariff','Electricity tariff',0,.6,.01,'$/kWh']]
 $('#main').innerHTML=intro(energy?'Energy & cost':'Sustainability impact',presets[config.scenario]+' · Hypothetical annual scenario',link('#simulator','Change scenario'))+
 block('Simulated day · '+(day.ac?'AC':'DC'),`<div class="strip">${mini('Expected · observed intervals',fmt(expected),'kWh')+mini('Target · whole day',fmt(day.energy),'kWh')+mini('Apparent gap',fmt(day.loss),'kWh')+mini('Physical loss in simulation',fmt(day.potential),'kWh')}</div><p>Reference coverage ${pc(day.covered/12)}. Annual recovery uses the physical loss built into the simulation. A sensor error alone cannot create recoverable power.</p>`)+
 grid(block(energy?'Financial estimate':'Net energy and emissions','<div id="financial"></div><p>Illustrative Florida grid comparison uses <a href="https://www.epa.gov/egrid/summary-data">EPA eGRID 2023, FRCC</a> average CO₂ output of 782.262 lb/MWh. This estimate does not establish marginal emissions avoided. Enter annualized equipment emissions if known. Travel and lifetime effects are excluded pending service records.</p>',btn('assume','Export JSON')),block('Editable assumptions',sliders(rate,config)+sliders(inputs,assumptions)))
 function update(){
   const v=impact(day.potential,config.tariff,assumptions)
   $('#financial').innerHTML=dl([['Daily apparent value',money(day.loss*config.tariff)],['Potential recovery',fmt(v.recovery)+' kWh/yr'],['Monitoring demand',fmt(v.used)+' kWh/yr'],['Net energy',fmt(v.recovery-v.used)+' kWh/yr'],['CO₂ difference',fmt(v.co2)+' kg/yr'],['Assumed trips avoided',assumptions.visits],['Annual net value',money(v.net)],['First-year ROI',pc(v.roi==null?null:v.roi/100)],['Simple payback',v.payback==null?'No positive return':fmt(v.payback)+' years']])+'<p>Annual net value deducts electricity, cleaning and service. ROI includes capital cost once. Repeated days are a sensitivity assumption.</p>'
   $('#assume').onclick=()=>save('SolarGuard-estimate.json',{status:'hypothetical',config,assumptions,result:v})
 }
 bindSliders(inputs,assumptions,update);bindSliders(rate,config,update);update()
}
function hardware(){
 const boards=['ESP32-S3','Arduino Nano 33 BLE Sense','Nordic nRF52840','Raspberry Pi']
 const items=['Latency (µs)','Peak RAM (bytes)','Flash or binary (bytes)','Inference energy (µJ)','Sensor energy (µJ)','Radio energy (µJ)']
 const board=`<svg viewBox="0 0 440 250" role="img" aria-label="Concept board with sensing, processor, power and wireless sections"><rect x="6" y="6" width="428" height="238" rx="16" fill="#09534e"/>${[20,420].flatMap(x=>[20,230].map(y=>`<circle cx="${x}" cy="${y}" r="6" fill="#092d33" stroke="#deb364" stroke-width="3"/>`)).join('')}
 ${Array.from({length:14},(_,i)=>`<path d="M55 ${45+i*11}h65l40 ${i*2-10}h103l42 ${10-i*2}h81" stroke="#59ab93" stroke-width="2" fill="none"/>`).join('')}
 ${[[32,49,'V / I'],[32,145,'POA / T'],[170,96,'MCU'],[315,49,'Radio'],[315,145,'Power']].map(([x,y,s])=>`<rect x="${x}" y="${y}" width="90" height="55" rx="4" fill="#142737" stroke="#d9c88d" stroke-width="2"/><text x="${x+45}" y="${y+33}" font-size="16" text-anchor="middle" fill="white">${s}</text>`).join('')}</svg>`
 $('#main').innerHTML=intro('Embedded systems','Proposed bench hardware · No connected device')+grid(block('PCB concept',board+'<p>Supervised low-voltage prototype only. Concept placement excludes routing and isolation design. Any field installation requires qualified electrical engineering review.</p>'+dl([['Controller','$20–65'],['Light and thermal inputs','$40–150'],['Voltage and current sensing','$20–80'],['PCB and fixtures','$40–120']])+'<p>Illustrative planning ranges in USD, excluding calibration and test instruments.</p>'),block('Device measurement log',select('board','Device',Object.fromEntries(boards.entries()),0)+'<p>Enter measured values from a board run. Empty fields remain unmeasured. Export locally before navigating away.</p><form id="log"><div class="fields">'+items.map((l,i)=>`<label>${l}<input type="number" min="0" step="any" id="v${i}"></label>`).join('')+'</div><p></p>'+btn('device','Export device log')+'</form>'))+
 block('Inference replay','<p>Sample voltage, current, sunlight and temperature together. Check timestamps, compute normalized gaps and store decisions locally. Batch summaries over an authenticated gateway. Use a device ID, UTC time, units, validity flags and sequence number for each message.</p><p id="quant"></p>',btn('compare','Test quantization'))
 $('#board').onchange=()=>$('#log').reset()
 $('#log').onsubmit=e=>{e.preventDefault();save('SolarGuard-device.json',{board:boards[$('#board').value],source:'User-entered, unverified',values:Object.fromEntries(items.map((v,i)=>[v,$('#v'+i).valueAsNumber]))})}
 $('#compare').onclick=()=>{
  const w=training().w,scale=Math.max(...w.map(Math.abs))/127,q=w.map(x=>Math.round(x/scale)*scale)
  let last=-1,prev=0,diff=0
  const data=dataset()
  for(const r of data){
   if(last!==r.day)prev=0
   const g=1-r.ratio,flag=v=>v[0]+10*(v[1]*g+v[2]*prev)>=0
   diff+=Number(flag(w)!==flag(q));prev=g;last=r.day
  }
  $('#quant').textContent=diff+' of '+data.length+' synthetic decisions changed after rounding weights to signed 8-bit values and rescaling. Host simulation only. Board energy, memory and latency require measurement.'
 }
}
function dataPage(){
 $('#main').innerHTML=intro('Datasets & runs','Local files only · No data upload',btn('saveConfig','Export configuration','download'))+
 grid(block('La Réunion · measured source','<p>Download the irradiance and two inverter files. Confirm license, GTI in W/m², Pg in AC watts and the recorded time zone. Run the Python preprocessing tool to align observations and reserve later dates.</p><p>Field validation pending. Missing labels remain unknown. Files stay outside the static build.</p>',link(zen,'Zenodo record')),block('Second-site candidates','<p><a href="https://data.openei.org/submissions/4568">PVDAQ public datasets</a> provide site metadata and power traces. Verify sensor coverage and compatible fault labels before making any transfer claim.</p><p>Use healthy periods for reference error tests if event labels are unavailable.</p>'))+
 block('Restore a simulation','<p>Load an exported configuration to reproduce the selected fault, sampling interval, panel mask and meter noise.</p><input type="file" id="restore" accept=".json" aria-label="Simulation configuration"><p id="restoreStatus" role="status"></p>')+
 block('Review a local audit','<p>Choose a JSON summary from research/prepare.py. Raw telemetry stays on this device.</p><input id="file" type="file" accept=".json" aria-label="Audit summary"><div id="audit" role="status"></div>')+
 block('Reproducible experiment','<p>Run <code>node SolarGuard-Stress-Test.mjs --repeat</code> from the source tree. The AI lab exports thresholds, metrics and all bias levels. The overview exports timestamped module readings.</p>',link('#lab','Run benchmark'))
 $('#saveConfig').onclick=()=>save('SolarGuard-config.json',{version:2,status:'simulated',config})
 $('#restore').onchange=async e=>{
   try{
    const f=e.target.files[0]
    if(!f||f.size>16384)throw Error()
    restoreSimulation(JSON.parse(await f.text()))
    location.hash='simulator'
   }catch{$('#restoreStatus').textContent='Invalid settings. Use a version 2 simulation export under 16 KB.'}
 }
 $('#file').onchange=async e=>{
   try{
    const file=e.target.files[0]
    if(!file||file.size>1e6)throw Error()
    const o=JSON.parse(await file.text()),keys=['rows','missing_weather','missing_peer','unknown_labels','train_days','calibration_days','test_days']
    if(!keys.every(k=>Number.isSafeInteger(o[k])&&o[k]>=0))throw Error()
    $('#audit').innerHTML=dl(keys.map(k=>[k.replaceAll('_',' '),o[k]]))+'<p>User-provided audit · provenance unverified.</p>'
   }catch{$('#audit').textContent='Choose a valid audit JSON file under 1 MB.'}
 }
}
export function resources(key){
 if(['energy','impact'].includes(key))return calculator(key)
 if(key==='hardware')return hardware()
 if(key==='data')return dataPage()
 if(key==='grant')$('#main').innerHTML=grant()
 if(key==='maintenance'){
  const rows=simulate(config),episodes=[]
  for(const r of rows){
   if(r.decision.action===episodes.at(-1)?.[1])continue
   episodes.push([clock(r.t),r.decision.action,fmt(r.actual),fmt(r.expected)])
  }
  $('#main').innerHTML=intro('Maintenance review',presets[config.scenario]+' · Simulated decisions',link('#simulator','Edit scenario'))+block('Changes in recommendation',table(['Solar time','Recommendation','Output kW','Reference kW'],episodes),btn('events','Export log'))+block('Can we forecast failures?','<p>These are present-time recommendations. A forecast study needs dated failure onsets, completed repairs, inspection notes, operating hours and censored equipment histories. Hold out entire sites and compare against age-only and persistence baselines.</p>',btn('template','Event template'))
  $('#events').onclick=()=>save('SolarGuard-actions.json',{config,episodes})
  $('#template').onclick=()=>save('service-template.csv','site_id,asset_id,observed_utc,failure_onset_utc,repair_end_utc,verified_cause,censored,operating_hours,notes\n')
 }
 if(key==='study'){
   $('#main').innerHTML=intro('Decision examples','Illustrative power readings · Matched capacity, orientation and observation time',link('#results/W+5','Study results'))+
   block('Does a 100 W shortfall warrant inspection?',`<p>Keep the weather estimate and target fixed. Change only the neighboring inverter to see why the same 10% weather deficit can call for a different response.</p>
   <fieldset class="peerSwitch"><legend>Neighboring array output</legend>
   <label><input type="radio" name="peerExample" value="1000" checked> 1,000 W</label>
   <label><input type="radio" name="peerExample" value="900"> 900 W</label></fieldset>
   <div id="comparison" role="status" aria-atomic="true"></div>
   <p>This single reading illustrates a decision, without testing persistence. The dashboard uses a 900 W floor and a 4% disagreement check. The paired study’s Both6 uses two consecutive readings with both deficits at least 6%, without those extra checks.</p>`)+
   block('Test a possible explanation','<p>Each control opens a separate simulated day for a 9.6 kWp plant. The diagram shows the configured fault location. The detector uses aggregate power and cannot identify a shaded module.</p><div class="actions">'+btn('caseA','Explore shading')+btn('caseB','Test sensor bias')+'</div>')+
   block('What would count as a useful result?',literature+'<p>Compare event detections at a common false-alarm budget and report unresolved intervals. If a simple threshold performs as well as a combined model, quantify where the additional sensor stops helping.</p>',link('#methods','Study protocol'))
   function comparePeer(){
     const peer=Number($('input[name=peerExample]:checked').value)
     const local=peer===1000
     $('#comparison').innerHTML=[['Weather',1000],['Target',900],['Peer',peer]].map(([label,n])=>
       '<div class="compareRow"><span>'+label+'</span><div class="bar" aria-hidden="true"><i style="width:'+n/10+'%"></i></div><b>'+n.toLocaleString('en-US')+' W</b></div>').join('')+
       '<h3>Peer deficit '+pc(1-900/peer)+' · '+(local?'Check persistence':'Verify references')+'</h3><p>'+
       (local?'Both references exceed the target. A local obstruction or a biased target meter could explain this. If the gap persists, check the meter and inspect the installation.':'The peer agrees with the target. Check the irradiance instrument, cloud conditions and common inverter limits. A loss shared by both arrays is still possible. Defer local attribution.')+'</p>'
   }
   $('.peerSwitch').onchange=comparePeer
   comparePeer()
   $('#caseA').onclick=()=>{preset('shade');location.hash='twin'}
   $('#caseB').onclick=()=>{preset('bias');location.hash='overview'}
 }
 if(key==='methods')$('#main').innerHTML=intro('Research methodology','Interactive simulator · Demonstration settings',btn('print','Print protocol'))+
 block(title,'<p>Can a small photovoltaic monitor distinguish local losses from changes in weather when its reference measurements become unreliable? Compare alerts under an equal false-dispatch budget. Report the times the monitor cannot decide.</p>',link('#guide','400-day study protocol'))+
 grid(block('Physical reference','<p><code>P = 400 × (G / 1000) × [1 + γ(T − 25)] W</code></p><p>G is plane-of-array irradiance in W/m². T is cell temperature in °C. The default coefficient is −0.004 per °C. Sum 24 modules before applying optional 96% conversion and an 8.5 kW AC ceiling. Integrate positive deficits at the selected sampling interval.</p><p>Solar time uses an illustrative sine profile. The camera, support geometry and thermal colors are schematic. Electrical coupling and bypass diodes require separate validation.</p>'),
 block('Dashboard inspection rule','<p>Defer if data are missing, stale or either reference is below 0.9 kW. If peer power differs from the weather estimate by more than 4%, check references. Inspect after two consecutive readings more than 6% below both estimates.</p><p>These are design assumptions. The benchmark includes separate single-reading thresholds. Similar errors on both arrays can evade the comparison.</p>'))+
 block('Related work',literature)+block('Validation sequence','<p>Reserve complete later dates and keep events together. Use earlier training and calibration days. Compare independent offsets, gradual drift, clock errors and simultaneous faults. Report event recall, delay, coverage, day-level uncertainty and resource use. Prefer the simpler rule when performance is comparable.</p>',link('#data','Dataset manager'))
 if(key==='papers')$('#main').innerHTML=intro('Publication roadmap','Private manuscript in preparation · Four future directions',link('#methods','Study context'))+block('Research gap',literature)+agenda.map(([name,q,d,m,s,v],i)=>block('0'+(i+1)+' / '+name,`<p>${q}</p><p>${d}</p>`+dl([['Measures',m],['Progress',s],['Potential venue',v]]))).join('')
 if(key==='team')$('#main').innerHTML=intro('Researcher','Independent research prototype')+block('Arun Kumar Gharami','<h3>Research &amp; Development</h3><p>Ph.D. Student, Computer Engineering<br>Florida Atlantic University</p><p><a href="https://orcid.org/0009-0001-5302-0377">ORCID 0009-0001-5302-0377</a></p><p>Research interests include edge intelligence, sensor drift, explainable monitoring and reliable solar power assessment.</p><p><a href="https://www.arungharami.info/">Contact through personal profile</a> · <a href="'+repo+'">Project repository</a></p>',link('#grant','Project summary'))+block('Collaboration priorities','<p>Seeking feedback from photovoltaic operators on the cost of unnecessary inspections and access to independently labeled shading and service records. Equipment access, faculty participation and funding remain unconfirmed.</p>')
 if($('#print'))$('#print').onclick=()=>window.print()
}
