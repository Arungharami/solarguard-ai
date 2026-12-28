import {training,detectors,evaluate,dataset,prCurve,bootstrap} from './benchmark.mjs'
import {$,fmt,pc,btn,select,link,block,grid,intro,table,sliders,bindSliders,save,mini,plot,legend} from './ui.mjs'
const stress={offset:5,peerBias:0}
let measure='fpr',method=2,randomSeed=97,runId=0
const metricLabels={fpr:'False positive rate',recall:'Recall',precision:'Precision',f1:'F1',coverage:'Decision coverage'}
export function research(page){
 const sensor=page==='sensors'
 if(!sensor)Object.assign(stress,{offset:0,peerBias:0})
 const data=dataset(randomSeed)
 const params=[['offset','Weather reference',-10,10,1,'%'],['peerBias','Peer reference',-15,15,1,'%']]
 $('#main').innerHTML=intro(sensor?'Sensor reliability':'AI research lab','Synthetic benchmark &nbsp; / &nbsp; 20 test days &nbsp; / &nbsp; Seed '+randomSeed,btn('rerun','Run experiment','lab')+btn('json','Export JSON','download'))+
 grid(block('Sensitivity to reference error','<div id="response"></div>'+legend(detectors)+'<p>Horizontal axis shows weather bias. Vertical axis shows the selected metric in percent. Gaps mean no eligible decisions.</p>',select('measure','Metric',metricLabels,measure)),
 block('Stress controls',sliders(params,stress)+'<div class="actions">'+[-10,-5,-3,-1,0,1,3,5,10].map(v=>`<button data-bias="${v}">${v>0?'+':''}${v}</button>`).join('')+'</div><div id="summary" aria-live="polite"></div><p>Frozen models, unchanged output and labels. Only reference levels change. Adjust the peer separately to challenge the combined rule.</p>',btn('zero','Reset')))+
 block('Detector comparison','<div id="result"></div><p>Reading metrics exclude deferred samples. Event recall counts all events, including those missed during deferral. A new inspection episode must begin during the event. Repeated positive readings count once.</p>')+
 grid(block('Detector details','<div id="detail"></div>',select('method','Inspect a detector',Object.fromEntries(detectors.entries()),method)),block('Logistic precision vs recall','<div id="curve"></div><p>Horizontal axis shows recall from 0 to 100%. Vertical axis shows precision in percent. The classifier uses the current and preceding gaps.</p>'))+
 block('Repeatability','<p>Test 100 additional 20-day samples, seeds 1001–1100. The interval describes generator variation. Field validation remains pending.</p><div id="repeats" role="status"></div>',btn('repeat','Run 100 trials'))+
 block('Study boundaries','<p>The training seed is 70 and calibration seed is 2718. Baseline output has ±4% uniform noise. The calibrated threshold sits just above the largest healthy calibration gap. A low threshold catches smaller deficits but also flags more sensor errors. The simulated peer adds separate ±4% noise to healthy power. The dual rule defers above 8% reference disagreement and requires a 5% gap to both. This exploratory rule differs from the dashboard’s persistent inspection policy.</p><p>Compare all methods against a proposed target of ≤1 false episode per seven observed days with ≥95% coverage. This descriptive benchmark uses fixed operating points. A matched-budget comparison requires separate calibration.</p>',link('#methods','Methodology'))
 let result,sweep
 function update(recalc=true){
   runId++
   $('#repeat').disabled=false;$('#repeats').textContent=''
   if(recalc)sweep=Array.from({length:21},(_,i)=>evaluate(data,i-10,stress.peerBias))
   result=sweep[stress.offset+10]
   const {stats,events,healthy,mae,rmse,gapError}=result,m=stats[method]
   $('#response').innerHTML=plot(stats.map((_,i)=>sweep.map((v,j)=>[j/20,v.stats[i][measure]==null?null:v.stats[i][measure]*100])),['−10%','−5%','0%','+5%','+10%'],100,null,metricLabels[measure]+' over reference error')+
    '<details><summary>Show all bias readings</summary>'+table(['Weather bias',...detectors],sweep.map((v,j)=>[(j-10)+'%',...v.stats.map(s=>pc(s[measure]))]))+'</details>'
   $('#summary').innerHTML=mini('Logistic false positives',stats[2].fp+' / '+healthy,pc(stats[2].fpr))
   for(const b of document.querySelectorAll('[data-bias]'))b.setAttribute('aria-pressed',+b.dataset.bias===stress.offset)
   $('#result').innerHTML=table(['Method','Precision','Recall','F1','False positive','Event hits','False / day','Coverage'],stats.map(x=>[x.name,pc(x.precision),pc(x.recall),fmt(x.f1,3),pc(x.fpr),x.hits+' / '+events,fmt(x.falseRate),pc(x.coverage)]))
   $('#detail').innerHTML=table(['Actual','Flag','Clear'],[['Loss',m.tp,m.fn],['Healthy',m.fp,m.tn]])+`<p>${m.deferred} deferred · ${pc(m.accuracy)} accuracy · ${fmt(m.delay,1)} min mean delay among detections.</p><p>Event recall ${pc(m.eventRecall)}. Day bootstrap 95% interval ${bootstrap(m.daily).map(pc).join(' to ')}. Operating target ${m.coverage>=.95&&m.falseRate<=1/7?'met on this run':'missed'}.</p><p>Reference versus healthy output across all methods · MAE ${fmt(mae)} kW · RMSE ${fmt(rmse)} kW. Positive energy gap changes by ${fmt(gapError)} kWh versus the unbiased reference.</p>`
   const curve=prCurve(data,stress.offset)
   $('#curve').innerHTML=plot([curve.map(([x,y])=>[x,y*100])],['0','25','50','75','100'],100,null,'Precision versus recall')+
    '<details><summary>Show plotted precision and recall</summary>'+table(['Recall','Precision'],curve.map(pair=>pair.map(pc)))+'</details>'
 }
 bindSliders(params,stress,k=>update(k==='peerBias'))
 $('#measure').onchange=e=>{measure=e.target.value;update(false)}
 $('#method').onchange=e=>{method=+e.target.value;update(false)}
 $('#zero').onclick=()=>{stress.peerBias=0;stress.offset=0;research(page)}
 for(const b of document.querySelectorAll('[data-bias]'))b.onclick=()=>{$('#offset').value=b.dataset.bias;$('#offset').dispatchEvent(new Event('input'))}
 $('#json').onclick=()=>save('SolarGuard-benchmark.json',{source:'simulated',seed:randomSeed,stress,training:training(),result,sweep})
 $('#rerun').onclick=()=>{update();$('#rerun').textContent='Recomputed · '+result.n+' readings'}
 $('#repeat').onclick=async e=>{
   const id=++runId, target=$('#repeats'),values=[]
   e.target.disabled=true
   for(let i=0;i<100;i++){
    if(id!==runId||!target.isConnected)return
    values.push(evaluate(dataset(1001+i),stress.offset,stress.peerBias).stats[2].fpr)
    if(i%5===0){target.textContent='Testing seed '+(1001+i);await new Promise(done=>setTimeout(done,0))}
   }
   values.sort((a,b)=>a-b)
   target.textContent='Logistic false-positive rate · 5th to 95th percentile '+pc(values[4])+' to '+pc(values[94])
   $('#repeat').disabled=false
 }
 update()
}
