import {icon} from './icons.mjs'
import {monitor,stopPlay,preset,rememberView} from './monitor.mjs'
import {research} from './lab.mjs'
import {resources} from './resources.mjs'
import {$,btn} from './ui.mjs'
import {showResearch} from './portal.mjs'
const groups={
 'SolarGuard':{home:'Project home',results:'Study results',robustness:'Robustness',guide:'Research guide'},
 'Plant simulation':{overview:'Plant dashboard',twin:'Digital twin',simulator:'Fault simulator'},
 'Experiments':{sensors:'Sensor reliability',lab:'20-day benchmark',maintenance:'Maintenance',energy:'Energy & cost',impact:'Sustainability',hardware:'Embedded systems'},
 'Research':{study:'Decision examples',data:'Datasets & runs',methods:'Methodology',papers:'Research plans',grant:'Grant proposal',team:'Researcher'}
}
const symbols={home:'sun',results:'lab',robustness:'gauge',guide:'layers',study:'overview',sensors:'gauge',maintenance:'alert',energy:'power',impact:'sun',hardware:'layers',data:'download',methods:'check',papers:'layers',grant:'loss',team:'place'}
$('nav').innerHTML=Object.entries(groups).map(([label,items])=>'<h3>'+label+'</h3>'+Object.entries(items).map(([key,name])=>`<a href="#${key}">${icon(symbols[key]||key)}${name}</a>`).join('')).join('')
function menu(open){
 document.body.classList.toggle('opened',open);$('#menu').setAttribute('aria-expanded',open);$('#menu').setAttribute('aria-label',open?'Close navigation':'Open navigation')
}
$('#menu').onclick=()=>{
 const opening=!document.body.classList.contains('opened')
 menu(opening)
 if(opening)($('nav [aria-current]')||$('nav a')).focus()
}
$('#rail').addEventListener('focusout',e=>{
 if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget)&&e.relatedTarget!==$('#menu'))menu(false)
})
document.addEventListener('click',e=>{if(!e.target.closest('#menu')&&!e.target.closest('#rail')||e.target.closest('#rail a'))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'){
 if(document.body.classList.contains('opened')){menu(false);$('#menu').focus()}
 else if(timer)finish()
}})
function theme(dark){
 document.body.classList.toggle('night',dark);$('#theme').innerHTML=dark?icon('sun'):'<svg viewBox="0 0 24 24" width="18" height="18"><path d="M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
 try{localStorage.setItem('sg-dark',String(dark))}catch{}
}
let dark=false
try{dark=localStorage.getItem('sg-dark')==='true'}catch{}
theme(dark);$('#theme').onclick=()=>theme(!document.body.classList.contains('night'))
const scenes=[
 ['overview','clear','Normal operation','Compare the target with the two estimates. All three follow the daylight curve.'],
 ['overview','cloud','Passing clouds','Both arrays respond to lower sunlight. There is no unexplained deficit.'],
 ['overview','shade','Local shading','The orange panels show the injected loss. The rule sees a persistent array deficit and cannot locate the panels.'],
 ['sensors','bias','Sensor malfunction','A +5% reference error makes healthy readings look faulty. Compare logistic regression with the fixed rule.'],
 ['overview','bias','Check before dispatch','The neighboring array agrees with the target. Check the reference sensor and shared operating limits.'],
 ['impact','shade','What could recovery be worth?','This estimate subtracts monitoring energy. The next steps are a measured shading test and an independent site.']
]
let timer,elapsed=0,paused,stored
function loadPage(route){
 const [rawKey,...parts]=route.split('/')
 let key=rawKey
 const arg=parts.join('/')
 if(!key)key='home'
 const group=Object.keys(groups).find(g=>Object.hasOwn(groups[g],key))||'Plant simulation'
 if(!Object.hasOwn(groups[group],key))key='overview'
 stopPlay();menu(false)
 document.body.classList.toggle('landing',key==='home')
 $('#main').className=group==='SolarGuard'?'portal':''
 for(const a of document.querySelectorAll('nav a'))if(a.hash==='#'+key)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
 $('#crumb').innerHTML=group+' &nbsp; / &nbsp; <b>'+groups[group][key]+'</b>'
 document.title=groups[group][key]+' · SolarGuard AI'
 if(group==='SolarGuard')showResearch(key,arg)
 else if(group==='Plant simulation')monitor(key)
 else if(['sensors','lab'].includes(key))research(key)
 else resources(key)
 window.scrollTo(0,0)
 if(!document.body.classList.contains('demo'))$('#main').focus({preventScroll:true})
}
function slide(){
 const i=Math.floor(elapsed/30),[page,name,title,desc]=scenes[i]
 preset(name);loadPage(page)
 if(i<3||i===4){
  const time=$('#time')
  time.value=84;time.dispatchEvent(new Event('input'))
 }
 if(i===3){$('#zero').click();$('[data-bias="5"]').click()}
 $('#guide').innerHTML=`<div><strong>0${i+1} / 06 &nbsp; ${title}</strong><p>${desc}</p></div><div class="actions">${btn('prev','Previous')+btn('pause',paused?'Resume':'Pause')+btn('next',i===5?'Finish':'Next')+btn('again','Restart')+btn('fs','Full screen')+btn('exit','Exit')}</div><progress max="180" value="${elapsed}" aria-label="Demo elapsed seconds"></progress>`
 $('#pause').onclick=()=>{paused=!paused;$('#pause').textContent=paused?'Resume':'Pause'}
 $('#prev').onclick=()=>{elapsed=Math.max(0,(i-1)*30);slide()}
 $('#next').onclick=()=>{if(i===5)return finish();elapsed=(i+1)*30;slide()}
 $('#again').onclick=()=>{elapsed=0;slide()}
 $('#fs').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
 $('#exit').onclick=finish
}
function finish(){
 clearInterval(timer);timer=null;$('#guide').hidden=true
 if(document.fullscreenElement)document.exitFullscreen()
 document.body.classList.remove('demo')
 stored?.()
 loadPage(location.hash.slice(1))
}
$('#demo').onclick=()=>{
 if(timer)return
 stored=rememberView();elapsed=0;paused=false;$('#guide').hidden=false;document.body.classList.add('demo')
 slide()
 timer=setInterval(()=>{if(paused)return
  elapsed++
  if(elapsed===180)return finish()
  if(elapsed%30===0)slide()
  else $('#guide progress').value=elapsed
 },1000)
}
$('.skip').onclick=e=>{e.preventDefault();$('#main').focus()}
window.addEventListener('hashchange',()=>{if(location.hash==='#main')return;if(timer)finish();else loadPage(location.hash.slice(1))})
loadPage(location.hash.slice(1))
