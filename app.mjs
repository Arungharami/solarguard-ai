import {defaults, run, scenarios, keys, count, moduleId, csv, clock} from './model.mjs'
import {experiment} from './experiment.mjs'
import {icon} from './icons.mjs'
import {stats, chart, bounds, twin} from './views.mjs'

const $ = selector=>document.querySelector(selector)
const pages = {overview:'Overview',twin:'Digital twin',simulator:'Fault simulator',lab:'Research lab'}
let config={...defaults}, rows=run(config), index=90, selected=null, rotation=false, timer, page
$('nav').innerHTML=Object.entries(pages).map(([key,name])=>`<a href="#${key}">${icon(key)}${name}</a>`).join('')
document.querySelectorAll('[data-icon]').forEach(element=>element.innerHTML=icon(element.dataset.icon))
$('#site').innerHTML=icon('place')+'Boca Raton, FL <b>·</b> 9.6 kWp <b>·</b> 24 modules'
$('#scenario').innerHTML=keys.map(k=>`<option value="${k}">${scenarios[k].name}</option>`).join('')
const params=[
  ['sunlight','Peak irradiance',400,1000,10,'W/m²'],
  ['temperature','Peak cell temperature',25,70,1,'°C'],
  ['severity','Loss on affected modules',0,100,1,'%'],
  ['tariff','Energy value',0,0.6,0.01,'$/kWh'],
  ['start','Event start',6,17.5,0.5,''],
  ['end','Event end',6.5,18,0.5,''],
]
$('#controls').innerHTML=params.map(([k,label,min,max,step])=>`<label id="field-${k}"><span>${label}</span><output for="${k}"></output>
<input type="range" id="${k}" min="${min}" max="${max}" step="${step}"></label>`).join('')
function update() {
  rows=run(config)
  $('#scenario').value=config.scenario
  for(const [key,,,,,unit] of params) {
    const value=config[key]
    $('#'+key).value=value
    $('#field-'+key+' output').textContent=unit ? value+' '+unit : clock(value)
  }
  $('#field-severity span').textContent=config.scenario==='cloud'?'Cloud attenuation':'Loss on affected modules'
  $('#field-severity').hidden=['clear','outage'].includes(config.scenario)
  $('#field-start').hidden=$('#field-end').hidden=config.scenario==='clear'
  render()
}
function render() {
  const row=rows[index], fullDay=rows.at(-1), scenario=scenarios[config.scenario]
  const focus=document.activeElement?.dataset.id
  $('#stats').innerHTML=stats(rows,index)
  $('#time').value=index
  $('#timeLabel').textContent=clock(row.t)
  $('#time').setAttribute('aria-valuetext',clock(row.t))
  $('#plot').innerHTML=chart(rows,index,Number($('#window').value))
  $('#array').innerHTML=twin(row,selected,rotation)
  if(focus!==undefined) $('#array [data-id="'+focus+'"]').focus({preventScroll:true})
  $('#affected').textContent=row.affected.length
  $('#normal').textContent=count-row.affected.length
  $('#hint').textContent=row.irradiance.toFixed(0)+' W/m²  ·  '+row.temp.toFixed(1)+' °C'
  const flagged=row.affected.length>0 && row.expected>0.001
  const cloud=config.scenario==='cloud' && row.t>config.start && row.t<config.end && config.severity>0
  const message=flagged ? scenario.name+' · '+row.affected.length+' modules affected'
    : row.expected<0.001 ? 'No solar input' : cloud ? 'Cloud cover · output tracks sunlight' : 'Output matches expected power'
  const detail=flagged ? `Power is ${(100*(1-row.ratio)).toFixed(1)}% below the ${row.expected.toFixed(2)} kW reference. ${scenario.advice}`
    :config.scenario==='clear'||cloud ? scenario.advice : 'The simulated event runs from '+clock(config.start)+' to '+clock(config.end)+'. Move the time slider to inspect it.'
  $('#insight').className=flagged?'alert':'ok'
  $('#insight').innerHTML=`<span class="badge">${icon(flagged?'alert':'check')}</span><div><h3>${message}</h3><p>${detail}</p></div>
  <a href="${page==='simulator'?'#overview':'#simulator'}">${page==='simulator'?'View overview':'Adjust simulation'} ${icon('arrow')}</a>`
  $('#conditions').textContent='Full-day loss: '+fullDay.loss.toFixed(2)+' kWh ($'+fullDay.cost.toFixed(2)+'). Adjustments apply to the whole simulated day.'
  if(page==='twin') {
    const i=selected??0, watts=row.modules[i]*1000, expected=row.expected*1000/count
    $('#module').innerHTML=`<div class="heading"><h2>Module inspector</h2><strong>${moduleId(i)}</strong></div>
    <p>Select any panel in the array to examine its output at ${clock(row.t)}.</p>
    <dl>${[['Array position','Row '+(1+Math.floor(i/6))+' · Column '+(1+i%6)],['Scenario status',row.affected.includes(i)?scenario.name:'Normal'],['Rated power','400 W'],['Expected power',expected.toFixed(1)+' W'],['Simulated output',watts.toFixed(1)+' W'],['Power deficit',Math.max(0,expected-watts).toFixed(1)+' W']].map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <p>Current time <b>${clock(row.t)}</b> · <a href="#overview">Change time in overview</a></p>`
  }
}
function showPage() {
  page=location.hash.slice(1)
  if(!Object.hasOwn(pages,page)) page='overview'
  stop()
  document.body.dataset.page=page
  for(const a of document.querySelectorAll('nav a')) {
    if(a.hash==='#'+page) a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
  $('h1').textContent=page==='overview'?'System overview':pages[page]
  $('#expand').innerHTML=icon(page==='twin'?'collapse':'expand')
  $('#expand').title=page==='twin'?'Return to overview':'Inspect modules'
  $('#expand').setAttribute('aria-label',$('#expand').title)
  if(page==='twin' && selected===null) selected=rows[index].affected[0]??0
  if(page==='lab' && !$('#lab').children.length) research()
  update()
  window.scrollTo(0,0)
}
function stop() {
  clearInterval(timer)
  timer=null
  $('#play').innerHTML=icon('play')
  $('#play').setAttribute('aria-label','Play simulation')
}
$('#play').onclick=()=>{
  if(timer) return stop()
  if(index===144) index=0
  $('#play').innerHTML=icon('pause')
  $('#play').setAttribute('aria-label','Pause simulation')
  timer=setInterval(()=>{
    index++
    render()
    if(index===144) stop()
  },300)
}
$('#time').oninput=e=>{stop();index=Number(e.target.value);render()}
$('#window').onchange=render
$('#plot').onclick=e=>{
  const rect=$('#plot svg').getBoundingClientRect()
  const ratio=Math.min(1,Math.max(0,((e.clientX-rect.left)/rect.width*578-34)/510))
  const [a,b]=bounds(index,Number($('#window').value))
  stop()
  index=Math.round(a+ratio*(b-a))
  render()
}
$('#restart').onclick=()=>{stop();index=0;render()}
$('#scenario').onchange=e=>{
  stop()
  config.scenario=e.target.value
  if(config.scenario!=='clear' && (rows[index].t<=config.start || rows[index].t>=config.end)) index=Math.round(((config.start+config.end)/2-6)*12)
  update()
}
$('#reset').onclick=()=>{stop();config={...defaults};index=90;selected=null;rotation=false;$('#window').value='12';update()}
$('#controls').oninput=e=>{
  const key=e.target.id
  config[key]=Number(e.target.value)
  if(config.start>=config.end) {
    if(key==='start') config.end=config.start+0.5
    else config.start=config.end-0.5
  }
  update()
}
$('#rotate').onclick=()=>{rotation=!rotation;render()}
$('#expand').onclick=()=>{location.hash=page==='twin'?'overview':'twin'}
function selectPanel(e) {
  const panel=e.target.closest('[data-id]')
  if(!panel) return
  e.preventDefault()
  selected=Number(panel.dataset.id)
  if(page!=='twin') location.hash='twin'
  else render()
}
$('#array').onclick=selectPanel
$('#array').onkeydown=e=>{if(['Enter',' '].includes(e.key)) selectPanel(e)}
$('#export').onclick=()=>{
  const url=URL.createObjectURL(new Blob([csv(config,rows)],{type:'text/csv'}))
  const a=document.createElement('a')
  a.download='solarguard-simulated-'+config.scenario+'.csv'
  a.href=url
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function research() {
  $('#lab').innerHTML=`<section class="detail">
    <h2>Can a small classifier detect hidden losses?</h2>
    <p>Compare a 10% power deficit rule with logistic regression using the present and previous five-minute deficit fractions. A positive example is a module loss from shading, soiling or an outage. Passing clouds also reduce sunlight at the reference sensor and count as normal.</p>
    <p>The experiment generates 40 training days and 20 separate test days with variable temperatures, sunlight and ±4% output noise. It skips readings below 100 W/m². Fixed seeds make reruns reproducible. Dashboard controls affect the CSV only, independent of this benchmark.</p>
    <button id="train" class="primary">${icon('lab')} Run experiment</button><div id="results" aria-live="polite"></div>
    <p>These scores describe this synthetic generator only. They cannot establish field accuracy or predict future equipment failure.</p>
  </section>
  <section class="detail">
    <h2>Model and validation plan</h2>
    <p>Each 400 W module uses the same irradiance G and cell temperature T. The reference power is a simplified DC approximation with an assumed temperature coefficient.</p>
    <code>P = 400 W × (G / 1000) × [1 − 0.004 × (T − 25)]</code>
    <p>Performance is simulated output divided by expected output. Energy and estimated loss accumulate from 06:00 using five-minute intervals. Costs use the selected flat rate. This model omits inverter clipping, electrical coupling and bypass diode effects.</p>
    <h3>Next study</h3>
    <p>Use <a href="https://zenodo.org/records/7828879">Réunion rooftop measurements</a> for a held-out shading test. Reserve entire later days and report event recall, false alarms per day and detection delay. A 24-hour prediction study requires independent, time-stamped fault and repair records.</p>
  </section>`
  $('#train').onclick=()=>{
    const result=experiment()
    $('#results').innerHTML=`<p>${result.size} held-out five-minute readings</p>
    <table><thead><tr><th>Method</th><th>Precision</th><th>Recall</th><th>F1</th></tr></thead>
    <tbody>${[result.rule,result.model].map((m,i)=>`<tr><td>${i?'Logistic':'Fixed rule'}</td>${[m.precision,m.recall,m.f1].map(v=>'<td>'+v.toFixed(3)+'</td>').join('')}</tr>`).join('')}</tbody></table>
    <p>Classifier errors include ${result.model.fp} false positives and ${result.model.fn} missed readings.</p>`
    $('#train').textContent='Run again'
  }
}
window.addEventListener('hashchange',showPage)
showPage()
