import {moduleId,clock} from './model.mjs'
import {initial,presets,simulate,telemetry} from './engine.mjs'
import {homeCamera,scene} from './scene.mjs'
import {icon} from './icons.mjs'
import {$,fmt,pc,btn,select,link,block,grid,intro,dl,sliders,bindSliders,save,mini,plot,legend} from './ui.mjs'
export let config={...initial}
let rows, cursor=90, chosen=null, cam={...homeCamera}, windowHours=12, speed=1, ticking, mode
export const stopPlay=()=>{clearInterval(ticking);ticking=null}
export function preset(name){
 config={...initial,scenario:name}
 cursor=72;chosen=null;cam={...homeCamera};windowHours=12
}
const knobs=[
 ['sunlight','Peak sunlight',400,1050,10,'W/m²'],['temperature','Peak cell temperature',25,70,1,'°C'],
 ['severity','Event severity',0,100,1,'%'],['start','Start',6,17.5,.5,'clock'],['end','End',6.5,18,.5,'clock'],
 ['bias','Irradiance offset',-15,15,1,'%'],['tempBias','Temperature offset',-20,20,1,'°C'],['lag','Delay',5,60,5,'min'],
 ['cap','Clipping limit',2,8,.1,'kW'],['noise','Meter noise ±',0,10,.5,'%'],['gamma','Power coefficient',-.6,-.2,.01,'%/°C'],
 ['tariff','Energy value',0,.6,.01,'$/kWh'],['seed','Noise seed',1,1000,1,'']
]
const options=[['minutes','Sampling interval',{1:'1 minute',5:'5 minutes',15:'15 minutes'}],['extra','Additional disturbance',{none:'None',bias:'Reference offset',drift:'Reference drift',peer:'Peer loss',missing:'Data gap',lag:'Clock delay'}],['ac','Power model',{false:'Baseline DC',true:'AC · 96% efficiency'}]]
function controls(){
 return block('Scenario settings',`<div class="fields">${options.map(([k,l,opt])=>'<label>'+l+select(k,l,opt,config[k])+'</label>').join('')}</div>
 <p>Offsets apply during the corresponding fault. Clipping forces AC. The seed controls output noise.</p>
 <div class="ranges">${sliders(knobs,config)}</div>
 <h3>Partial shade mask</h3><p>Choose panels for the partial and mixed shading scenarios.</p>
 <div class="mask">${Array.from({length:24},(_,i)=>`<button data-mask="${i}" aria-pressed="${config.mask.includes(i)}">${i+1}</button>`).join('')}</div>`,btn('reset','Reset','reset'))
}
function bindControls(){
 $('#reset').onclick=()=>{preset('shade');cursor=90;monitor(mode)}
 for(const [k] of options)$('#'+k).onchange=e=>{
   const t=rows[cursor].t
   config[k]=k==='minutes'?+e.target.value:k==='ac'?e.target.value==='true':e.target.value
   cursor=Math.round((t-6)*60/config.minutes);refresh()
 }
 bindSliders(knobs,config,k=>{
   if(config.start>=config.end){
    if(k==='start')config.end=config.start+.5
    else config.start=config.end-.5
    for(const key of ['start','end']){
     $('#'+key).value=config[key];$('#'+key).previousElementSibling.textContent=clock(config[key])
    }
   }
   refresh()
 })
 for(const b of document.querySelectorAll('[data-mask]'))b.onclick=()=>{
  const i=+b.dataset.mask
  config.mask=config.mask.includes(i)?config.mask.filter(v=>v!==i):[...config.mask,i]
  b.setAttribute('aria-pressed',config.mask.includes(i));refresh()
 }
}
function metric(label,value,u,sym,data,col){
 const top=Math.max(.01,...data),low=Math.min(...data)
 const points=data.map((v,i)=>[+(i*96/(data.length-1)).toFixed(1),+(33-28*(v-low)/(top-low||1)).toFixed(1)]).join(' ')
 return `<section class="metric" style="--accent:${col}"><div><b>${icon(sym)}</b>${label}</div><strong>${value} <small>${u}</small></strong>
 <svg viewBox="0 0 96 37" aria-hidden="true"><defs><linearGradient id="g${sym}" x2="0" y2="1"><stop stop-color="${col}" stop-opacity=".22"/><stop offset="1" stop-color="${col}" stop-opacity=".01"/></linearGradient></defs><polygon points="0,37 ${points} 96,37" fill="url(#g${sym})"/><polyline points="${points}" fill="none" stroke="${col}" stroke-width="2.2"/></svg></section>`
}
const tool=(id,title,sym)=>`<button id="${id}" aria-label="${title}" title="${title}">${icon(sym)}</button>`
export function monitor(page){
 mode=page;stopPlay()
 const wide=mode==='twin',sim=mode==='simulator'
 const twinBlock=block('Array digital twin',`<div class="scene" id="array"></div>
 <div class="key"><span id="counts"></span><span id="arrayConditions"></span></div>`,
 `<div class="actions">${tool('rotate','Rotate camera','rotate')}${tool('expand',wide?'Full screen':'Open digital twin','expand')}</div>`,'dark twin')
 const profile=block('Power profile',`${legend(['Output','Expected','Peer'])}<div id="plot"></div>
 <div class="play">${tool('play','Play simulation','play')}<output id="timeLabel"></output><input type="range" id="time" min="0" aria-label="Solar time">${tool('restart','Restart day','reset')}${select('speed','Playback speed',{1:'1×',2:'2×',4:'4×'},speed)}</div>`,select('window','Chart window',{12:'Full day',6:'6 hours',3:'3 hours'},windowHours),'profile')
 const camera=[['angle','Rotation',-180,180,1,'°'],['tilt','Elevation',15,80,1,'°'],['zoom','Zoom',.65,1.5,.05,'×']]
 const inspector=block('Module inspector','<div id="module"></div><div class="actions">'+btn('flat','2D / 3D')+btn('thermal','Thermal')+btn('camera','Reset view')+'</div>'+sliders(camera,cam))
 $('#main').innerHTML=intro(wide?'Digital twin':sim?'Fault simulator':'Array overview','Boca Raton, FL &nbsp; / &nbsp; 9.6 kWp &nbsp; / &nbsp; 24 modules',select('scenario','Scenario',presets,config.scenario)+btn('export','Export CSV','download'))+
 '<div class="metrics" id="numbers"></div>'+
 (wide?grid(twinBlock,inspector)+profile:grid(twinBlock,profile))+
 '<div id="decision"></div>'+(sim?controls():'')+`<div id="evidence"></div>`
 $('#scenario').onchange=e=>{
  config.scenario=e.target.value
  const t=rows[cursor].t
  if(t<=config.start||t>=config.end)cursor=Math.round(((config.start+config.end)/2-6)*60/config.minutes)
  chosen=null;refresh()
 }
 $('#export').onclick=()=>save('SolarGuard-'+config.scenario+'.csv',telemetry(config,rows))
 $('#window').onchange=e=>{windowHours=+e.target.value;draw()}
 $('#time').oninput=e=>{stopPlay();cursor=+e.target.value;draw()}
 $('#restart').onclick=()=>{stopPlay();cursor=0;draw()}
 $('#speed').onchange=e=>{speed=+e.target.value;if(ticking){stopPlay();$('#play').click()}}
 $('#play').onclick=()=>{
  if(ticking){stopPlay();draw();return}
  if(cursor===rows.length-1)cursor=0
  ticking=setInterval(()=>{cursor++;if(cursor>=rows.length-1)stopPlay();draw()},380/speed);draw()
 }
 $('#plot').onclick=e=>{
   const b=$('#plot svg').getBoundingClientRect(), [first,last]=extent()
   stopPlay();cursor=first+Math.round((last-first)*Math.min(1,Math.max(0,((e.clientX-b.left)/b.width*600-46)/518)));draw()
 }
 $('#rotate').onclick=()=>{cam.angle=(cam.angle+225)%360-180;cam.flat=false;if(wide)monitor(mode);else draw()}
 $('#expand').onclick=()=>{if(wide){if(document.fullscreenElement)document.exitFullscreen();else $('.twin').requestFullscreen?.()}else location.hash='twin'}
 const pick=e=>{
   const p=e.target.closest('[data-id]');if(!p)return
   chosen=+p.dataset.id
   if(!wide)location.hash='twin';else draw()
 }
 $('#array').onclick=pick
 $('#array').onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();pick(e)}}
 if(wide){
  bindSliders(camera,cam,()=>{cam.flat=false;draw()})
  $('#flat').onclick=()=>{cam.flat=!cam.flat;draw()}
  $('#thermal').onclick=()=>{cam.flat=false;cam.thermal=!cam.thermal;draw()}
  $('#camera').onclick=()=>{cam={...homeCamera};monitor(mode)}
 }
 if(sim)bindControls()
 refresh()
}
function extent(){
 const len=windowHours*60/config.minutes,first=Math.max(0,Math.min(rows.length-1-len,cursor-Math.floor(len/2)))
 return [first,first+len]
}
function refresh(){
 stopPlay();rows=simulate(config)
 if(mode==='twin'&&chosen===null)chosen=rows[cursor].affected[0]??0
 $('#time').max=rows.length-1;draw()
}
function draw(){
 const r=rows[cursor],d=rows.at(-1),p=r.decision
 const [a,b]=extent(),values=rows.slice(a,b+1)
 const focus=document.activeElement?.dataset.id
 $('#numbers').innerHTML=metric('Power output',fmt(r.actual),'kW','power',rows.map(v=>v.actual),'#1973ea')+
  metric('Energy generated',fmt(r.energy),'kWh','sun',rows.map(v=>v.energy),'#dd8100')+
  metric('Performance',r.expected?fmt(100*r.actual/r.expected,1):'—','%','gauge',rows.map(v=>v.expected?v.actual/v.expected:1),'#00967a')+
  metric('Estimated gap',fmt(r.loss),'kWh','loss',rows.map(v=>v.loss),'#e55a47')
 $('#play').innerHTML=icon(ticking?'pause':'play')
 $('#play').setAttribute('aria-label',ticking?'Pause simulation':'Play simulation')
 $('#play').title=$('#play').getAttribute('aria-label')
 $('#time').value=cursor;$('#timeLabel').textContent=clock(r.t);$('#time').setAttribute('aria-valuetext',clock(r.t))
 $('#plot').innerHTML=plot(['actual','expected','peer'].map(key=>values.map((v,i)=>[i/(b-a),v[key]])),Array.from({length:7},(_,i)=>clock(rows[a+Math.round(i*(b-a)/6)].t)),Math.max(10,Math.ceil(Math.max(...values.flatMap(v=>[v.expected,v.peer,v.actual])))),[(cursor-a)/(b-a),r.actual,fmt(r.actual)+' kW'],'Power in kW at '+clock(r.t)+', output '+fmt(r.actual)+', expected '+fmt(r.expected)+', peer '+fmt(r.peer),true)
 $('#array').innerHTML=scene(r,chosen,cam,config.scenario)
 if(focus!==undefined)$('#array [data-id="'+focus+'"]')?.focus({preventScroll:true})
 $('#counts').innerHTML=cam.thermal&&!cam.flat?'Uniform cell temperature · '+fmt(r.temp,1)+' °C':`<i></i>${24-r.affected.length} normal &nbsp; <i></i>${r.affected.length} affected`
 $('#arrayConditions').innerHTML=fmt(r.irradiance,0)+' W/m² &nbsp; · &nbsp; '+fmt(r.temp,1)+' °C'
 $('#decision').innerHTML=`<section class="box signal ${p.action==='Monitor conditions'?'green':''}"><b>${icon(p.action==='Monitor conditions'?'check':'alert')}</b><div><h2>${p.action}</h2><p>${p.detail}</p></div>${link(mode==='simulator'?'#sensors':'#simulator',mode==='simulator'?'Sensor lab':'Adjust simulation')}</section>`
 $('#evidence').innerHTML=block('Reference check',`<div class="strip">${mini('Weather estimate',fmt(r.expected),'kW')+mini('Peer estimate',fmt(r.peer),'kW')+mini('Meter output',fmt(r.actual),'kW')+mini('Full-day gap',fmt(d.loss),'kWh')}</div><p>${r.ac?'AC':'DC'} simulation · ${fmt(d.covered,1)} of 12 h with reference data. Metrics accumulate to the selected time. The array shows configured conditions. The inspection rule sees aggregate readings only.</p>`,link('#sensors','Test sensor bias'))
 if(mode==='twin'){
  const watts=r.modules[chosen]*1000,V=r.irradiance>0?40:0
  $('#module').innerHTML='<h3>'+moduleId(chosen)+' · String '+(1+Math.floor(chosen/6))+'</h3>'+dl([['Scenario state',r.affected.includes(chosen)?'Affected':'Normal'],['Module DC',fmt(watts,1)+' W'],['Illustrative V / I',V+' V / '+fmt(V?watts/V:0)+' A'],['Cell temperature',fmt(r.temp,1)+' °C'],['Relative to rating',pc(watts/400)],['Solar elevation proxy',fmt(90-15*Math.abs(r.t-12),1)+'°']])+'<p>Simulated state at '+clock(r.t)+'. Current assumes 40 V in daylight. POA marks the irradiance sensor and INV the inverter.</p>'
  $('#thermal').setAttribute('aria-pressed',cam.thermal&&!cam.flat)
  $('#flat').setAttribute('aria-pressed',cam.flat)
 }
}

// Only accept our versioned numeric controls. Never interpolate imported markup.
export function restoreSimulation(saved){
 if(saved.version!==2||saved.status!=='simulated')throw Error('Unknown format')
 const v=saved.config
 if(!Object.hasOwn(presets,v.scenario)||typeof v.scenario!=='string'||typeof v.ac!=='boolean'||![1,5,15].includes(v.minutes))throw Error('Invalid scenario')
 if(typeof v.extra!=='string'||!Object.hasOwn(options[1][2],v.extra))throw Error('Invalid disturbance')
 if(!Array.isArray(v.mask)||!v.mask.every(x=>Number.isInteger(x)&&x>=0&&x<24)||new Set(v.mask).size!==v.mask.length)throw Error('Invalid module mask')
 for(const [k,,lo,hi,increment] of knobs){
   const steps=(v[k]-lo)/increment
   if(!Number.isFinite(v[k])||v[k]<lo||v[k]>hi||Math.abs(steps-Math.round(steps))>1e-7)throw Error('Invalid parameter '+k)
 }
 if(v.start>=v.end)throw Error('Check event times')
 config=Object.fromEntries(Object.keys(initial).map(k=>[k,v[k]]))
 cursor=Math.round(((v.start+v.end)/2-6)*60/v.minutes)
 chosen=null
}
export function rememberView(){
 const state=structuredClone({config,cursor,chosen,cam,windowHours,speed})
 return ()=>{({config,cursor,chosen,cam,windowHours,speed}=state)}
}
