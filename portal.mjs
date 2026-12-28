import {evidence} from './evidence.mjs'
import {simulate,initial} from './engine.mjs'
import {scene,homeCamera} from './scene.mjs'
import {moduleId} from './model.mjs'
import {icon} from './icons.mjs'
import {preset} from './monitor.mjs'
import {$,fmt,pc,select,link,block,intro,table,save} from './ui.mjs'

export function unpackStudy(name){
 const {fields,rows}=evidence[name]
 return rows.map(a=>Object.fromEntries(fields.map((k,i)=>[k,a[i]])))
}
const studyRows=unpackStudy('metrics')
const caseLabels={clean:'Centered noise',ramp:'Weather drift from 0 to +10%',opposed:'Weather +5%, peer −5%',sharedLoss:'Shared physical loss',cloudLag:'Weather delayed by 5 minutes',correlated:'Duplicate reference',missing:'Missing weather sample block',stale:'Flagged 15-minute delay',frozen:'Flagged freeze',silentFreeze:'Unmarked freeze'}
for(const k of new Set(studyRows.map(r=>r.case)))if(!caseLabels[k])caseLabels[k]=({P:'Peer',W:'Weather',B:'Both references'})[k[0]]+' '+k.slice(1)+'%'
const featured={Weather6:'Weather only · 6%',Both6:'Both references · 6%',Fixed10:'Weather only · 10%'}
const stories={'W+5':'At the same 6% cutoff, adding the peer removes 2,965 false starts. A stricter weather rule matches the detection count with zero false starts. Each rule misses a different set of events.',
 clean:'With centered noise, the stricter weather rule misses 58 events. Requiring a peer also loses nine detections compared with the 6% weather rule.',
 ramp:'As the weather estimate rises from 0 to 10% above its original value each day, corroboration detects 196 events with just one false start. The 10% weather rule triggers 381 false starts.',
 sharedLoss:'Both arrays lose the same fraction of power. Corroboration misses all 205 events. Passing the false-alarm and coverage limits alone cannot establish useful detection.',
 'W+10':'The 6% weather alarm overlaps every event, yet only 16 events get a fresh warning. An alarm already active at event onset can hide a new loss.',
 'B+5':'Both estimates are high. Requiring agreement still produces 1,192 false starts over 400 simulated days.'}
export function scenarioRows(k){
 return studyRows.filter(r=>r.case===k).map(r=>{
  const count=r.TP+r.FP+r.TN+r.FN
  const ratio=(a,b)=>b?a/b:null
  return {...r,false_starts:Math.round(400*r.false_day),coverage:count/57600,event_recall:r.hits/205,
    precision:ratio(r.TP,r.TP+r.FP),recall:ratio(r.TP,r.TP+r.FN),F1:ratio(2*r.TP,2*r.TP+r.FP+r.FN),
    fpr:ratio(r.FP,r.FP+r.TN),accuracy:ratio(r.TP+r.TN,count),limits:count>=.95*57600&&r.false_day<=1/7}
 })
}
function exportStudy(rows,name){
 const fields=Object.keys(rows[0])
 save('SolarGuard-'+name+'.csv',[fields,...rows.map(r=>fields.map(k=>r[k]))].map(r=>r.join(',')).join('\r\n'))
}
const projectSource='https://github.com/Arungharami/solarguard-ai'
const jump=(url,t,id='')=>'<a class="jump" '+(id?'id="'+id+'"':'')+' href="'+url+'">'+t+icon('arrow')+'</a>'
const eyebrow=t=>'<div class="eyebrow">'+t+'</div>'
function front(){
 $('#main').innerHTML=`<section class="mast"><div class="pitch">
 ${eyebrow('Photovoltaic monitoring research')}
 <h1>When should a solar alarm trigger an <em>inspection?</em></h1>
 <p>A drop in power could mean shade, a faulty sensor or a passing cloud. See what a neighboring array can tell us.</p>
 <div class="actions">${jump('#results','Explore results','goResults')}${jump('#simulator','Open simulator')}</div>
 <a class="byline" href="#team">Arun Kumar Gharami <span>· Ph.D. Student, Computer Engineering<br>Florida Atlantic University</span></a></div>
 <div class="diagram"><div class="diagramTop"><span><i></i> Simulated array</span><span>24 modules &nbsp; / &nbsp; 9.6 kWp</span></div>
 <div id="heroArray"></div><small class="arrayNote">Select a module to see its power. Amber marks simulated shade, where applied.</small>
 <div id="heroModule" aria-live="polite"></div>
 <div class="toggle" role="group" aria-label="Illustrative scenario">${[['shade','Local shade'],['bias','Sensor bias'],['cloud','Clouds']].map(([k,v])=>'<button data-preview="'+k+'">'+v+'</button>').join('')}</div>
 </div></section>
 <div class="homebelow">
 <section class="homeEvidence"><div>${eyebrow('01   /   Paired simulation')}<h2>Same detection count, different workload</h2><p>With a 5% high weather estimate, three rules caught 195 of 205 losses. The number of false inspection requests varied sharply.</p></div>
 <div class="starts">${Object.entries(featured).map(([k,v])=>'<div><small>'+v+'</small><b>'+scenarioRows('W+5').find(r=>r.method===k).false_starts.toLocaleString('en-US')+'</b> false starts</div>').join('')}</div>
 </section><div class="homefoot"><span>400 simulated test days &nbsp; · &nbsp; Two consecutive readings required</span>${link('#results/W+5','Compare all 13 policies')}</div>
 <section class="paths">${[['#study','02','Why references matter','Two 900 W readings, two different decisions.'],['#robustness','03','Where the rule fails','Persistent noise, shared losses and 20 repeat trials.'],['#guide','04','How to reproduce it','Protocol, source code and field validation plan.']].map(([u,n,t,d])=>'<a href="'+u+'">'+eyebrow(n+' &nbsp; / &nbsp; Research')+'<h2>'+t+' '+icon('arrow')+'</h2><p>'+d+'</p></a>').join('')}</section></div>`
 let choice='shade'
 function render(){
  const r=simulate({...initial,scenario:choice})[84]
  $('#heroArray').innerHTML=scene(r,null,{...homeCamera,angle:30,tilt:32},choice)
  const text=()=>{ $('#heroModule').textContent='14:00   ·   '+fmt(r.actual)+' kW   /   '+r.decision.action }
  text()
  document.querySelectorAll('[data-preview]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.preview===choice))
  for(const el of document.querySelectorAll('#heroArray [data-id]')){
   const id=+el.dataset.id
   const inspect=()=>{
    for(const cell of document.querySelectorAll('#heroArray [data-id]'))cell.setAttribute('aria-pressed',el===cell)
    $('#heroModule').textContent=moduleId(id)+'   ·   '+Math.round(r.modules[id]*1000)+' W   /   '+(r.affected.includes(id)?'Simulated shade':'No local shade')
   }
   el.onclick=inspect
   el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();inspect()}}
  }
 }
 document.querySelectorAll('[data-preview]').forEach(b=>b.onclick=()=>{choice=b.dataset.preview;render()})
 $('#main .pitch a[href="#simulator"]').onclick=()=>preset(choice)
 render()
}
function featuredRows(k){
 const rows=scenarioRows(k)
 return '<div class="rulegrid" id="primary">'+Object.entries(featured).map(([key,label])=>{
  const v=rows.find(r=>r.method===key)
  return `<article data-rule="${key}" data-hits="${v.hits}"><h3>${label}</h3><strong>${v.hits}<small> / 205</small></strong> detected
  <div class="bar"><i style="width:${v.event_recall*100}%"></i></div><div class="pair"><span>False starts</span><b>${v.false_starts.toLocaleString('en-US')}</b></div>
  <div class="pair"><span>Coverage</span><b>${pc(v.coverage)}</b></div><div class="pair"><span>Mean delay</span><b>${v.delay_min==null?'—':fmt(v.delay_min,1)+' min'}</b></div></article>`
 }).join('')+'</div>'
}
const studies=['W+5','clean','ramp','sharedLoss','W+10','B+5']
const ranks={default:'Original order',hits:'Most hits',false_starts:'Fewest false starts',coverage:'Highest coverage'}
export function parseComparison(path=''){
 const [key,view,order]=path.split('/')
 return {key:Object.hasOwn(caseLabels,key)?key:'W+5',view:view==='reading'?'reading':'event',order:Object.hasOwn(ranks,order)?order:'default'}
}
function resultsView(arg){
 const {key:k,view,order}=parseComparison(arg)
 const rows=scenarioRows(k), c=unpackStudy('contrasts').find(r=>r.case===k)
 const energy=unpackStudy('energy').find(r=>r.case===k)
 const tabs=studies.map(x=>'<button data-case="'+x+'" aria-pressed="'+(x===k)+'">'+({ramp:'Drift',sharedLoss:'Shared loss'}[x]||caseLabels[x])+'</button>').join('')
 $('#main').innerHTML=intro('Study results','Synthetic holdout · 400 days · 57,600 readings · 205 loss events',link('#guide','Read the protocol'))+
 block('Choose a disturbance','<div class="actions shortcuts">'+tabs+'</div>',select('experiment','All 34 study conditions',caseLabels,k))+
 block(caseLabels[k],featuredRows(k)+'<p class="explain">'+(stories[k]||'Compare the number of detected events with coverage and false starts. A low reference can conceal a real loss. A positive bias can trigger extra inspections.')+'</p><p>Both6 minus Weather6 &nbsp; · &nbsp; '+fmt(c.false_diff,4)+' false starts/day (95% paired interval '+fmt(c.false_lo,4)+' to '+fmt(c.false_hi,4)+'). Event recall difference '+fmt(100*c.recall_diff,2)+' percentage points ('+fmt(100*c.recall_lo,2)+' to '+fmt(100*c.recall_hi,2)+').</p>')+
 block('All 13 policies','<div id="policies"></div><p>Event hits require a fresh start. Overlap counts any active flag within a loss. Reading metrics use decided samples. Mean delay includes hits only. A dash means a metric is unavailable. PR AUC uses the continuous score before persistence and was computed for five conditions. The page link retains your condition, view and sort order.</p><p>Proposed limits apply to false starts (at most 1 per 7 days) and coverage (at least 95%). They do not set a minimum recall. Thresholds use fractions, model scores or kW for Residual.</p>',
 '<div class="actions">'+select('metricView','Table view',{event:'Event metrics',reading:'Reading metrics'},view)+select('rank','Sort methods',ranks,order)+'<button id="exportCase">Export CSV</button></div>')+
 block('Apparent energy and injected loss','<div class="energyRow"><div>Positive weather gap<b>'+fmt(energy.apparent,3)+' kWh</b></div><div>Injected physical loss<b>'+fmt(energy.truth,3)+' kWh</b></div><div>Mean daily error<b>'+fmt(energy.bias,3)+' kWh</b></div></div><p>Mean per simulated day over '+pc(energy.coverage)+' of scheduled samples. On healthy days the positive gap averaged '+fmt(energy.healthy_gap,3)+' kWh. A +1 kW error followed by −1 kW cancels in a signed sum. Keeping only the positive five-minute gap adds 0.083 kWh. Verifying a service benefit requires measured performance before and after intervention, adjusted for weather and operating limits.</p>',link('#energy','Scenario calculator'))+
 block('Interpretation','<p>All cases reuse the same generated days. The interval resamples days 5,000 times with thresholds held fixed. These are simulation results, separate from the 20-day replay and the configurable plant dashboard.</p><div class="actions">'+link('#robustness','Check repeat trials')+'<button id="exportAll">Export all 442 comparisons</button></div>')
 function route(v){
  const mode=$('#metricView').value,rank=$('#rank').value
  return v+(mode==='event'&&rank==='default'?'':'/'+mode+'/'+rank)
 }
 function change(v,shortcut=false){
  if(v===k)return
  const path=route(v)
  history.replaceState(null,'','#results/'+path)
  resultsView(path)
  $(shortcut?'[data-case="'+v+'"]':'#experiment').focus({preventScroll:true})
 }
 $('#experiment').onchange=e=>change(e.target.value)
 document.querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>change(b.dataset.case,true))
 function draw(){
  const sort=$('#rank').value,reading=$('#metricView').value==='reading'
  const list=rows.slice()
  if(sort!=='default')list.sort((a,b)=>(a[sort]-b[sort])*(sort==='false_starts'?1:-1))
  $('#policies').innerHTML=reading?table(['Policy','Accuracy','Precision','Recall','F1','False positive','PR AUC'],list.map(r=>[r.method,pc(r.accuracy),pc(r.precision),pc(r.recall),fmt(r.F1,3),pc(r.fpr),fmt(r.PR_AUC,3)])):
   table(['Policy','Cutoff','Hits','Overlap','Delay (min)','False starts','Starts/day','Coverage','Both limits'],list.map(r=>[r.method,fmt(r.threshold,3),r.hits,r.all_hit_overlap,fmt(r.delay_min,1),r.false_starts,fmt(r.false_day,4),pc(r.coverage),r.limits?'Met':'Outside']))
 }
 $('#rank').onchange=$('#metricView').onchange=()=>{
  history.replaceState(null,'','#results/'+route(k))
  draw()
 }
 draw()
 $('#exportCase').onclick=()=>exportStudy(rows,k)
 $('#exportAll').onclick=()=>exportStudy(Object.keys(caseLabels).flatMap(scenarioRows),'all-conditions')
}

function robustness(){
 const serial=unpackStudy('serial'), batches=unpackStudy('replication')
 $('#main').innerHTML=intro('Robustness checks','Exploratory tests · Fixed thresholds · Synthetic data',link('#results','Study results'))+
 block('What if measurement errors persist?','<p>Weather +5% · Each row shows false starts over 400 days as the correlation between consecutive errors increases. The dashed line marks 57 starts, the highest integer allowed by one per seven days. All three policies have full coverage in this sweep, exceeding the proposed 95% minimum.</p><div id="serialPlot" aria-live="polite"></div><p>Persistent errors can cross a threshold twice in succession. Long runs can also merge, decreasing the number of starts while a warning stays active.</p>',select('serialRule','Policy for serial stress',featured,'Both6'))+
 block('Twenty new batches of 400 days','<p>Counts below show how many batches met both operating limits. The last two columns compare event recall, regardless of whether a rule met the limits. All rules within each batch use the same days.</p><div id="batchTable"></div><p>Seeds 5401–5420. Correlation is applied to all three relative error streams. Each batch is replayed across conditions, so repeated cases do not add independent days.</p>',select('rho','Lag-one correlation',{'0':'Independent over time','0.75':'Correlation 0.75'},'0'))+
 block('How a rule can pass while missing every event','<p>The peer shares the target’s loss. A rule that requires both references to show a deficit can stay quiet throughout an actual intervention. Operators also need a minimum event recall and a policy for checking shared failures.</p>',link('#results/sharedLoss','Inspect the failure'))+
 block('Export aggregate evidence','<div class="actions"><button id="serialCsv">Correlation sweep</button><button id="repeatCsv">Repeat summaries</button><button id="differences">Paired intervals</button><button id="gaps">Weather energy</button></div>')
 function update(){
  const rows=serial.filter(r=>r.method===$('#serialRule').value)
  const max=Math.max(100,...rows.map(r=>400*r.false_day))
  $('#serialPlot').innerHTML=rows.map(r=>{const count=Math.round(400*r.false_day)
   return '<div class="serialRow"><b>ρ '+fmt(r.rho,2)+'</b><div class="bar" aria-hidden="true"><i style="width:'+count*100/max+'%"></i><u style="left:'+5700/max+'%"></u></div><span>'+count+' starts · '+(count<=57?'met':'over')+'</span><span>'+r.hits+' hits</span></div>'
  }).join('')
  const selection=batches.filter(r=>r.rho===Number($('#rho').value))
  $('#batchTable').innerHTML=table(['Condition','Weather6','Both6','Fixed10','Fixed10 beats Both6','Equal hits'],selection.map(r=>[caseLabels[r.case],r.Weather6,r.Both6,r.Fixed10,r.fixed_wins,r.ties]))
 }
 $('#rho').onchange=$('#serialRule').onchange=update;update()
 for(const [key,id] of Object.entries({serial:'serialCsv',replication:'repeatCsv',contrasts:'differences',energy:'gaps'}))$('#'+id).onclick=()=>exportStudy(unpackStudy(key),key)
}
function researchGuide(){
 $('#main').innerHTML=intro('Research guide','Arun Kumar Gharami · Computer Engineering · Florida Atlantic University',link('#team','Researcher'))+
 block('When is a second reference worth using?',`<p>A forecast and a meter can disagree because of a power loss, an instrument error or a constraint shared by both arrays. The study tests whether a second reference reduces false inspection requests while preserving new detections. It does not assign a physical cause.</p>
 <h3>Three experiments, three different decisions</h3>
 ${table(['Experiment','Inputs and timing','What gets counted'],[['Historical replay','20 days, uniform meter noise','Any flag in a loss window'],['Plant dashboard','One adjustable day, 900 W floor','Two deficits over 6%, within 4% reference agreement'],['Paired challenge','400 test days, 5-minute intervals','A fresh alarm start within each event']])}
 <p>The interactive 20-day benchmark also offers onset scoring. Its 5% dual rule uses an 8% disagreement gate. The historical command-line test gives overlap credit. Results from these protocols are not interchangeable.</p>`,link('#study','Try two examples'))+
 block('The paired challenge',`<h3>01 &nbsp; Estimate healthy power</h3><code>H = 9.6 × (G / 1000) × [1 − 0.004 × (T − 25)] kW</code><p>G is plane-of-array irradiance in W/m² and T is cell temperature in °C. Both arrays have the same nominal response. A daily solar curve with three cloud transients drives the simulation. On half of days in expectation, one loss reduces power by 3–20% for 15–120 minutes.</p>
 <h3>02 &nbsp; Separate fitting from evaluation</h3><p>Use 120 training days (seed 1401), 200 calibration days (2401) and 400 held-out days (3401). Apply scale, timing and availability changes to references only. Weather and peer errors share an innovation. The target meter has independent noise in the main challenge. The held-out set has 205 events and 195 healthy days.</p>
 <h3>03 &nbsp; Compare policies</h3><p>Subtract the target-to-reference power ratio from one. Weather6 and Fixed10 use the weather deficit at 6% and 10%. Both6 requires the smaller of two deficits to reach 6%. Weighted uses a weather weight of 0.718 fitted against the simulated healthy witness. Gated also rejects disagreement over 8%.</p>
 <p>Weather, Peer and Both use calibrated cutoffs. Residual uses a kW difference. Logit, Forest and Boost fit labeled examples. Isolation uses healthy examples alone. Models use both deficits and the peer-to-weather ratio minus one. Choose the lowest passing calibration cutoff on the unperturbed days.</p>
 <h3>04 &nbsp; Count actions</h3><p>Two consecutive high readings start an alarm. A missing required reading clears the run. Each day starts afresh. Score a loss only once and keep missed or deferred events in the denominator. The primary comparison is Both6 minus Weather6 under a 5% high weather estimate, using paired day resampling with seed 4401.</p>`,link('#results','Compare methods'))+
 block('Reproduce the results',`<p>Use Python 3.12 in a clean virtual environment from the repository root. The scripts regenerate synthetic data and public aggregate values. The interactive explorer reads the saved aggregates without running model training on your device.</p>
 <pre>cd research/challenge
python -m pip install -r requirements.txt
python study.py
python serial.py
python replicate.py
python export.py</pre>
 <p>Study snapshot <code>95b0fd5</code> · <a href="${projectSource}/blob/95b0fd54b10a31b91a9da17395e8093e131c3ce0/evidence.mjs">Aggregate data</a> · <a href="${projectSource}/tree/95b0fd54b10a31b91a9da17395e8093e131c3ce0/research/challenge">Source and dependencies</a> · <a href="#data">Datasets &amp; runs</a></p>`)+
 block('Field validation remains open',`<p>The next test needs matched inverters, an independent calibrated instrument, blinded intervention logs, an external season or site, and measured monitoring power. No field performance, board energy savings or funding award is claimed. The manuscript remains private.</p>
 <p>Check irradiance calibration, time alignment, comparable inverter operation and independently labeled event windows before using measured traces. Missing service records cannot certify a healthy interval.</p><p>Candidate data include <a href="https://zenodo.org/records/7828879">La Réunion v3</a>, its <a href="https://doi.org/10.1016/j.dib.2022.108723">data article</a> and <a href="https://doi.org/10.25984/1846021">PVDAQ</a>. These sources did not supply the plotted challenge data.</p>
 <p>Prior work includes <a href="https://doi.org/10.1016/j.solener.2020.03.015">Performance to Peers</a>, <a href="https://doi.org/10.1002/pip.3558">Nikam et al.</a>, <a href="https://doi.org/10.1016/j.solener.2025.113633">Harrou et al.</a> and the <a href="https://www.preprints.org/manuscript/202609.1986">Hu et al. preprint</a>. No head-to-head field comparison has been made.</p>`,link('#hardware','Bench plan'))
}
export function showResearch(key,arg){
 if(key==='home')front()
 if(key==='results')resultsView(arg)
 if(key==='robustness')robustness()
 if(key==='guide')researchGuide()
}
