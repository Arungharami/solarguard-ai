import {defaults, run, scenarios, count, moduleId, csv, clock, assumptions, configurable, economics} from './model.mjs'
import {icon} from './icons.mjs'
import {stats, chart, bounds, twin} from './views.mjs'
import {labPage} from './lab.mjs'
import {engineeringPage} from './engineering.mjs'
import {download, notify, money, num, $, on, option, esc} from './ui.mjs'

const nav=[['explore','Explore','sun'],['overview','Monitor','overview'],['simulator','Experiment','lab'],['engineering','Engineering & research','chip']]
const sections=[
 [['explore','Overview'],['compare','Cloud or fault?']],
 [['overview','Dashboard'],['twin','Digital twin'],['finance','Economics']],
 [['simulator','Simulator'],['lab','Model lab'],['data','Dataset explorer']],
 [['engineering','Hardware'],['research','Methodology'],['budget','Budget'],['proposal','Janke proposal']]
]
let config={...defaults}, rows=run(config), index=90, selected=8, timer, scene, page, generation=0, release, fallback=false
let site='Boca Raton', tour=0, layer='faults', exploded=false, angle, rate=300
const stage=()=>`<div id="scene"><div id="fallback"></div></div>`
const rowAt=()=>rows[index]
const storage=(key,value)=>{try{if(value!==undefined)localStorage.setItem('sg-'+key,value);return localStorage.getItem('sg-'+key)}catch{return null}}
const setTheme=dark=>{
 document.documentElement.dataset.theme=dark?'dark':'light'
 $('#theme').innerHTML=icon(dark?'sun':'moon')
}
setTheme(storage('theme')==='dark')
on('theme','click',()=>{const dark=document.documentElement.dataset.theme!=='dark';setTheme(dark);storage('theme',dark?'dark':'light')})
$('nav').innerHTML=nav.map(([key,label,symbol])=>`<a href="#${key}">${icon(symbol)}${label}</a>`).join('')
function stop(){
 clearInterval(timer);timer=null
 if($('#play')){$('#play').innerHTML=icon('play');$('#play').setAttribute('aria-label','Play simulation')}
}
function choose(id){
 selected=id
 if(page==='explore'){location.hash='twin';return}
 renderMonitor()
 if($('#inspect'))$('#inspect').open=true
}
function setupScene(hero=false){
 const id=++generation, host=$('#scene')
 paintScene(hero)
 if($('#webTools'))$('#webTools').hidden=true
 function fail(){
  if(id!==generation)return
  scene?.dispose();scene=null
  $('#fallback').hidden=false
  if($('#webTools'))$('#webTools').hidden=true
  if($('#switchView'))$('#switchView').textContent='Try 3D'
  paintScene(hero)
 }
 host.addEventListener('fallback',fail)
 if(fallback || location.protocol==='file:'||location.pathname.endsWith('SolarGuard-AI.html') || navigator.connection?.saveData)return fail()
 import('./scene.mjs').then(({mount})=>{
  if(id!==generation)return
  scene=mount(host,choose,hero)
  $('#fallback').hidden=true
  if($('#webTools'))$('#webTools').hidden=false
  paintScene(hero)
 }).catch(fail)
}
function paintScene(hero){
 const row=rowAt()
 if(scene)scene.update(row,hero?null:selected,hero?'faults':layer,hero?false:exploded,hero?135:angle)
 else {
  const old=document.activeElement?.dataset.id
  $('#fallback').innerHTML=twin(row,hero?null:selected,false)
  if(old!=null)$('#fallback [data-id="'+old+'"]')?.focus({preventScroll:true})
 }
}
function landscape(){
 function ridge(y,amp,color,seed){
  let d='M0 600'
  for(let i=0;i<=1600;i+=4){
   const x=i+seed
   d+='L'+i+' '+(y+amp*(Math.sin(x*.012)+.65*Math.sin(x*.029)+.35*Math.cos(x*.055)+.16*Math.sin(x*.724))).toFixed(1)
  }
  return `<path d="${d}L1600 600Z" fill="${color}"/>`
 }
 return `<svg class="hills" viewBox="0 0 1600 600" preserveAspectRatio="none" aria-hidden="true">${ridge(238,19,'#bca58966',12)}${ridge(265,15,'#827c7370',70)}${ridge(286,9,'#4e5f66',180)}
 <rect y="290" width="1600" height="310" fill="url(#soil)"/>
 <defs><linearGradient id="soil" x2="0" y2="1"><stop stop-color="#536260"/><stop offset="1" stop-color="#172e39"/></linearGradient><filter id="grain"><feTurbulence baseFrequency=".72" numOctaves="2" stitchTiles="stitch"/></filter></defs>
 <rect y="290" width="1600" height="310" filter="url(#grain)" opacity=".14"/></svg>`
}
function home(){
 $('#content').innerHTML=`<section class="hero">
  ${landscape()}${stage()}
  <div class="intro"><div class="eyebrow"><i></i> Photovoltaic research studio</div>
  <h1>See where solar<br>energy is <em>being lost.</em></h1>
  <p>Explore photovoltaic performance, investigate unexpected energy losses and evaluate intelligent monitoring through an interactive solar digital twin.</p>
  <div class="actions"><a class="button orange" href="#simulator">Launch Interactive Lab ${icon('arrow')}</a><a class="ghost" href="#research">Explore Research</a></div></div>
  <a class="annotation" href="#twin"><span></span>${rowAt().missing?'No readings':rowAt().affected.length?rowAt().affected.length+' affected':'Inspect array'} ↗</a>
 <div class="heroTag">${icon('place')} ${site} &nbsp; / &nbsp; 24 modules &nbsp; / &nbsp; 9.6 kWp</div>
  <button class="tour" id="tour">${icon('play')} Guided demo · 60 s</button>
 </section>
 <section class="metrics" id="stats">${stats(rows,index)}</section>
 <section class="feature"><div><div class="eyebrow">01 &nbsp; / &nbsp; Guided experiment</div><h2>Cloud or fault?</h2><p>Two drops in power can look alike. Compare the sunlight sensor with each panel to see which change deserves a closer look.</p>
 <a href="#compare" class="textLink">Compare the scenarios ${icon('arrow')}</a></div>
 <div class="graph"><div class="spread"><b>${scenarios[config.scenario].name}</b><small>${clock(rowAt().t)} · ${num(rowAt().irradiance,0)} W/m² · ${num(rowAt().temp,1)} °C</small></div>
 ${legend()}${chart(rows,index,12)}</div></section>
 <div class="callout"><b>${rowAt().affected.length} modules affected at ${clock(rowAt().t)}</b><p>${scenarios[config.scenario].advice}</p></div>
 <section class="road"><h2>From simulation to field evidence</h2><div class="cols">${[['01','Simulate','Compare an irradiance-aware reference with a fixed loss rule and logistic regression.','lab'],['02','Validate','Plan a held-out study with real shading events, then check the cost of false alarms.','research'],['03','Prototype','Explore a low-voltage sensor carrier and the measurements needed for an edge deployment.','engineering']].map(([n,h,p,l])=>`<a class="card" href="#${l}"><small>${n}</small><h3>${h} ${icon('arrow')}</h3><p>${p}</p></a>`).join('')}</div></section>`
 setupScene(true)
 on('tour','click',()=>{tour=1;location.hash='compare'})
}
function legend(){return '<div class="legend"><span>Simulated</span><span>Expected</span><small>kW</small></div>'}
function timeline(){
 return `<div class="timeline"><button id="play" aria-label="Play simulation">${icon('play')}</button><output id="clock"></output>
 <input id="time" type="range" min="0" max="144" aria-label="Solar time"><select aria-label="Playback speed" id="speed">${[[600,'½×'],[300,'1×'],[150,'2×'],[75,'4×']].map(([k,v])=>option(k,v,k===rate)).join('')}</select><button aria-label="Restart day" id="restart">${icon('reset')}</button></div>`
}
function tick(){
 $('#time').value=index
 $('#time').setAttribute('aria-valuetext',clock(rowAt().t))
 $('#clock').textContent=clock(rowAt().t)
}
function bindTime(render){
 function play(){
  if(timer){stop();return}
  if(index===144)index=0
  $('#play').innerHTML=icon('pause');$('#play').setAttribute('aria-label','Pause simulation')
  timer=setInterval(()=>{index++;render();if(index===144)stop()},rate)
 }
 on('time','input',e=>{stop();index=+e.target.value;render()})
 on('play','click',play)
 on('restart','click',()=>{stop();index=0;render()})
 on('speed','change',e=>{rate=+e.target.value;if(timer){stop();play()}})
}
function compare(){
 const previous=index
 
 const sets=['cloud','shade'].map(scenario=>run({...defaults,scenario}))
 $('#content').innerHTML=`<div class="spread"><div><h1>Cloud or fault?</h1><p>Same array, same clock. Follow the reference sensor as the output changes.</p></div><button id="replay" class="primary">${icon('play')} Replay 60 s</button></div>
 <div id="caption" class="callout"></div>
 <div class="card"><div class="spread"><b>A · Passing cloud</b><b>B · Local shade</b></div><div id="wipe"></div>
 <label>Compare arrays<input id="split" type="range" aria-label="Comparison split" value="50"></label>${timeline()}</div>
 <div class="cols" id="pair"></div><p>Both cases use the reference settings. Drag the comparison divider or play the day. A cloud moves across the sensor and panels together. Shade falls on PV-09, 10, 15 and 16 only.</p>`
 let elapsed=0
 function show(){
  tick()
  $('#caption').textContent=['Start with a clear reference. Both arrays respond to the same morning light.','At 11:30 four shaded modules diverge from their neighbors. The reference sensor stays exposed.','As the cloud passes, expected and simulated power fall together on the left.','The shaded array keeps a power gap even in strong sunlight. Compare the orange modules.','After 15:00 the arrays recover. The energy gap accumulated during shading remains.'][index<66?0:index<75?1:index<87?2:index<108?3:4]
  $('#wipe').innerHTML=sets.map((set,i)=>{
   const r=set[index]
   return `<div aria-hidden="true" inert style="filter:brightness(${i?1:.4+.6*r.irradiance/950})">${twin(r,null,false).replace(/id="([^"]+)"/g,(s,id)=>'id="'+i+'-'+id+'"').replaceAll('url(#','url(#'+i+'-')}</div>`
  }).join('')
  $('#pair').innerHTML=sets.map((set,i)=>{
   const r=set[index]
   return `<div class="card"><h2>${i?'B · Local shade':'A · Passing cloud'}</h2><p>${num(r.irradiance,0)} W/m² · ${num(r.actual)} / ${num(r.expected)} kW</p>${legend()}${chart(set,index,12)}
    <b>${num(r.deficit)} kW gap · ${num(r.loss)} kWh lost so far</b><p>${i?'Compare the four shaded modules with their neighbors.':'Output follows irradiance. No unexplained loss.'}</p></div>`
  }).join('')
 }
 on('split','input',e=>$('#wipe').style.setProperty('--split',e.target.value+'%'))
 function start(){
  stop();index=48;elapsed=0;show()
  $('#play').innerHTML=icon('pause');$('#play').setAttribute('aria-label','Pause simulation')
  timer=setInterval(()=>{elapsed++;index=48+elapsed;show();if(elapsed>=72)stop()},60000/72)
 }
 bindTime(show);on('replay','click',start)
 if(tour){tour=0;start()}else show()
 release=()=>{index=previous}
}
const params=[
 ['sunlight','Peak irradiance',400,1000,10,'W/m²'],['temperature','Peak cell temperature',25,70,1,'°C'],
 ['severity','Severity',0,100,1,'%'],['tariff','Energy value',0,.6,.01,'$/kWh'],
 ['start','Event start',6,17.5,.5,''],['end','Event end',6.5,18,.5,''],['years','Exposure',1,30,1,'years']
]
function allOptions(){return Array.from({length:24},(_,i)=>option(i,moduleId(i),i===selected)).join('')}
function monitor(){
 $('#content').innerHTML=`<div class="spread"><h1>${page==='simulator'?'Fault simulator':page==='twin'?'Digital twin':page==='finance'?'Loss economics':'Array monitor'}</h1>
 <div class="actions"><select id="site" aria-label="Site preset">${['Boca Raton','Hot rooftop','Cool test bed'].map(n=>option(n,n,n===site)).join('')}</select><select id="scenario" aria-label="Scenario">${Object.entries(scenarios).map(([k,v])=>option(k,v.name,k===config.scenario)).join('')}</select>
 <button id="export" class="primary">${icon('download')} CSV</button></div></div>
 <section class="metrics" id="stats"></section>
 <div class="grid"><section class="arrayCard" id="arrayCard">
 <div class="spread"><h2>Array twin</h2><div class="actions"><button id="switchView">2D</button><button id="expand" aria-label="Expand array">${icon('expand')}</button></div></div>
 ${stage()}
 <div id="webTools"><div class="actions"><select id="camera" aria-label="Camera"><option value="iso">Isometric</option><option value="top">Top</option><option value="front">Front</option><option value="side">Side</option></select>
 <select id="layer" aria-label="Module overlay">${[['faults','Faults'],['power','Performance'],['connections','Connections'],['glass','Glass']].map(([k,n])=>option(k,n,k===layer)).join('')}</select>
 <button id="explode" aria-pressed="${exploded}">Explode</button><button id="resetView" aria-label="Reset camera and lighting">${icon('reset')}</button></div>
 <label>Sun angle<input id="angle" aria-label="Visual sun angle" type="range" min="0" max="180"></label></div>
 <div class="spread"><div id="conditions"></div><strong id="moduleLabel"></strong></div></section>
 <section class="card graph"><div class="spread"><h2>Power profile</h2>
 <select id="window" aria-label="Chart range"><option value="12">Full day</option><option value="6">6 hours</option><option value="3">3 hours</option></select></div>
 ${legend()}<div id="plot"></div>${timeline()}<div id="difference"></div></section></div>
 <div class="callout" id="diagnosis"></div>
 <div class="cols"><details class="card" id="inspect" open><summary>Module inspector</summary><select id="selector" aria-label="Module">${allOptions()}</select><div id="readout"></div></details>
 <details id="parameters" class="card" open><summary>Scenario settings</summary>
 <div id="controls">${params.map(([k,n,min,max,step])=>`<label id="field-${k}">${n}<output for="${k}"></output><input id="${k}" type="range" min="${min}" max="${max}" step="${step}"></label>`).join('')}</div>
 <details id="targets"><summary>Affected modules</summary><div class="moduleGrid">${Array.from({length:24},(_,i)=>`<button data-idx="${i}">${moduleId(i)}</button>`).join('')}</div></details>
 <p id="formula"></p><div class="actions"><button id="reset">Reset</button><button id="save">Save</button><button id="restore">Load</button><button id="json">Export JSON</button></div></details></div>
 <section class="card"><h2>Estimated financial impact</h2><p>Illustrative projections repeat the simulated daily energy gap on the selected number of days.</p>
 <div class="numbers">${[['days','Days per year',240,365],['investment','Upfront cost ($)',120,1000000],['service','Annual service ($)',20,1000000],['recover','Recovery (%)',75,100]].map(([id,label,v,max])=>`<label>${label}<input type="number" id="${id}" min="0" max="${max}" value="${v}"></label>`).join('')}</div>
 <div id="finance"></div><button id="print">Print report / Save PDF</button></section>`
 bindTime(renderMonitor)
 on('scenario','change',e=>{
  stop();config.scenario=e.target.value
  if(index/12+6<=config.start||index/12+6>=config.end)index=Math.round(6*(config.start+config.end-12))
  update()
 })
 on('site','change',e=>{
  site=e.target.value
  const [sunlight,temperature]=({'Boca Raton':[950,44],'Hot rooftop':[1000,64],'Cool test bed':[760,32]})[site]
  Object.assign(config,{sunlight,temperature});update()
 })
 on('selector','change',e=>choose(+e.target.value))
 on('controls','input',e=>{
  const k=e.target.id;config[k]=+e.target.value
  if(config.start>=config.end){if(k==='start')config.end=config.start+.5;else config.start=config.end-.5}
  update()
 })
 on('targets','click',e=>{
  if(e.target.dataset.idx==null)return
  const i=+e.target.dataset.idx,a=config.targets
  config.targets=a.includes(i)?a.filter(x=>x!==i):[...a,i]
  update()
 })
 on('reset','click',()=>{stop();site='Boca Raton';selected=8;config={...defaults};index=90;$('#window').value='12';rate=300;$('#speed').value='300';angle=undefined;exploded=false;layer='faults';$('#layer').value=layer;$('#camera').value='iso';$('#explode').setAttribute('aria-pressed',false);scene?.orient('iso');update()})
 const state=()=>JSON.stringify({config,site,index,selected},null,2)
 on('save','click',()=>notify(storage('case',state())?'Saved on this device':'Local storage is unavailable'))
 on('restore','click',()=>{
  try{
   const data=JSON.parse(storage('case'))
   if(!data||typeof data.config.scenario!=='string'||!Object.hasOwn(scenarios,data.config.scenario)||data.config.end<=data.config.start||params.some(([k,,lo,hi])=>!Number.isFinite(data.config[k])||data.config[k]<lo||data.config[k]>hi)||!Array.isArray(data.config.targets)||data.config.targets.some(i=>!Number.isInteger(i)||i<0||i>23)||![data.index,data.selected].every(Number.isInteger)||data.index<0||data.index>144||data.selected<0||data.selected>23||!['Boca Raton','Hot rooftop','Cool test bed'].includes(data.site))throw Error()
   stop();({config,site,index,selected}=data);update();notify('Scenario restored')
  }catch{notify('Save a valid scenario first')}
 })
 on('export','click',()=>download('solarguard-simulated-'+config.scenario+'.csv',csv(config,rows),'text/csv'))
 on('json','click',()=>download('simulation.json',state()))
 on('print','click',()=>{stop();window.print()})
 on('camera','change',e=>scene?.orient(e.target.value))
 on('layer','change',e=>{layer=e.target.value;renderMonitor()})
 on('angle','input',e=>{angle=+e.target.value;paintScene(false)})
 on('explode','click',()=>{exploded=!exploded;$('#explode').setAttribute('aria-pressed',exploded);paintScene(false)})
 on('resetView','click',()=>{angle=undefined;$('#camera').value='iso';scene?.orient('iso');renderMonitor()})
 on('switchView','click',()=>{
  fallback=!!scene;scene?.dispose();scene=null
  $('#switchView').textContent=fallback?'Try 3D':'2D'
  setupScene(false)
 })
 on('expand','click',async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await $('#arrayCard').requestFullscreen()}catch{notify('Fullscreen unavailable on this browser')}
 })
 on('window','change',renderMonitor)
 on('plot','click',e=>{
  stop();const b=$('#plot svg').getBoundingClientRect(),[a,z]=bounds(index,+$('#window').value)
  index=Math.round(a+Math.max(0,Math.min(1,((e.clientX-b.left)*578/b.width-34)/510))*(z-a));renderMonitor()
 })
 $('.numbers').oninput=costs
 setupScene(false);update()
 if(page==='finance')$('#finance').parentElement.scrollIntoView()
}
function update(){
 rows=run(config)
 $('#scenario').value=config.scenario;$('#site').value=site
 for(const [key,,,,,unit] of params){
  const x=config[key]
  $('#'+key).value=x;$('#field-'+key+' output').textContent=unit?x+' '+unit:clock(x)
 }
 const id=config.scenario
 $('#field-start').hidden=$('#field-end').hidden=['clear','age'].includes(id)
 $('#field-severity').hidden=['clear','gap','outage'].includes(id)
 $('#field-years').hidden=id!=='age'
 $('#targets').hidden=!configurable.includes(id)
 document.querySelectorAll('[data-idx]').forEach(b=>b.setAttribute('aria-pressed',config.targets.includes(+b.dataset.idx)))
 $('#formula').textContent=assumptions[id]
 costs();renderMonitor()
}
function costs(){
 const inputs=[...document.querySelectorAll('.numbers input')]
 const area=$('#finance')
 if(inputs.some(i=>!i.checkValidity()||!i.value)){area.textContent='Enter values within the ranges shown.';return}
 const d=rows.at(-1), args=inputs.map(i=>+i.value)
 if(['bias','drift','gap'].includes(config.scenario)){
  area.textContent='Financial projections withheld because the reference or telemetry is unreliable.';return
 }
 const f=economics(d.loss,config.tariff,...args)
 area.innerHTML=`<p>Full day · ${num(d.loss)} kWh × ${money(config.tariff)}/kWh = ${money(f.value)}. Monthly average ${money(f.monthly)} · Annual ${money(f.annual)}.</p>
 <h3>${money(f.net)} annual net value · ${f.payback===null?'No positive payback':num(f.payback,1)+' years to payback'}</h3>
 <p>Recovered value ${money(f.recovered)} less annual service. Payback divides upfront cost by net value. At ±20% tariff the net range is ${money(.8*f.recovered-args[2])} to ${money(1.2*f.recovered-args[2])}.</p>`
}
function renderMonitor(){
 tick()
 const r=rowAt(),s=config.scenario,i=selected,a=r.modules[i],e=r.expected/24,h=r.affected.includes(i)
 $('#stats').innerHTML=stats(rows,index)
 $('#plot').innerHTML=chart(rows,index,+$('#window').value)
 $('#angle').value=angle??(r.t-6)*15
 $('#selector').value=i
 $('#moduleLabel').textContent=moduleId(i)+' · '+(a==null?'No data':num(a*1000,1)+' W')
 $('#conditions').textContent=(r.missing?'No data':r.affected.length+' affected')+' · '+num(r.irradiance,0)+' W/m² · '+num(r.temp,1)+' °C'+(scene&&layer==='power'?' · Orange low / teal high':'')
 $('#difference').textContent='Power gap '+num(r.deficit)+' kW · '+num(r.ratio==null?null:100*r.ratio,1)+'% of expected'
 $('#diagnosis').innerHTML=`<b>Scenario · ${scenarios[s].name} &nbsp; / &nbsp; ${r.missing?'No reading':r.referenceError?'Apparent gap only':r.affected.length?r.affected.map(moduleId).join(', '):'No modules flagged'}</b>
 <p>${r.gaps?r.gaps+' intervals excluded from totals. ':''}${scenarios[s].advice} ${r.deficit>.001?'A calibration error or inaccurate temperature assumption could also explain a gap.':''}</p>`
 const deficit=rows.slice(0,index).reduce((v,x)=>v+(x.missing?0:Math.max(0,x.expected/24-x.modules[i])/12),0)
 $('#readout').innerHTML=`<dl>${[['Position','Row '+(1+Math.floor(i/6))+' · Column '+(1+i%6)],['Nameplate','400 W'],['Expected',num(e*1000,1)+' W'],['Simulated',num(a==null?null:a*1000,1)+' W'],['Performance',num(a==null||!r.ratio&&e<1e-6?null:100*a/e,1)+'%'],['Accumulated gap',num(deficit,3)+' kWh'],['Cell temperature',num(r.temp+(h?r.heat:0),1)+' °C'],['State',r.missing?'Missing':h?scenarios[s].name:r.referenceError?'Sensor error':'Normal']].map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
 <small>Simulation labels come from your configuration. They are independent of the classifier.</small>`
 paintScene(false)
}
function route(){
 if(location.hash==='#main'){$('#main').focus();return}
 stop();generation++;release?.();release=null;scene?.dispose();scene=null
 page=location.hash.slice(1)||'explore'
 let group=sections.findIndex(arr=>arr.some(([k])=>k===page))
 if(group<0){page='explore';group=0}
 document.querySelectorAll('nav a').forEach((a,i)=>i===group?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))
 $('#main').innerHTML=page==='explore'?'':`<div class="sub"><small>${nav[group][1]} &nbsp; /</small>${sections[group].map(([key,label])=>`<a ${page===key?'aria-current="page"':''} href="#${key}">${label}</a>`).join('')}</div>`
 const content=document.createElement('div');content.id='content';$('#main').append(content)
 window.scrollTo(0,0)
 if(page==='explore')home()
 else if(page==='compare')compare()
 else if(group===3)engineeringPage(page)
 else if(['data','lab'].includes(page))release=labPage(page)
 else monitor()
}
function safeRoute(){
 try{route()}catch(e){
  console.error(e);$('#main').innerHTML='<h1>Workspace unavailable</h1><p>Reload the page to restore default settings.</p><a href="#explore">Return home</a>'
 }
}
window.addEventListener('hashchange',safeRoute)
safeRoute()
