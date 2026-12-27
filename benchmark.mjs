import {replay} from './replay.mjs'
import {experiment} from './experiment.mjs'
import {randomStream} from './engine.mjs'
export const detectors=['Fixed 10%','Calibrated','Logistic','Peer only','Dual reference','Physics 0.5 kW']
let fit
export function training(){
 if(!fit)fit={limit:Math.max(...replay(40,2718).filter(r=>!r.loss).map(r=>1-r.ratio))+1e-12,w:experiment().weights}
 return fit
}
export function dataset(seed=97){
 const rand=randomStream(seed+555)
 return replay(20,seed).map(r=>({...r,peer:1+.08*(rand()-.5)}))
}
export function evaluate(data,bias,peerBias=0){
 const {limit,w:[a,b,c]}=training()
 const stats=detectors.map(name=>({name,tp:0,tn:0,fp:0,fn:0,deferred:0,alarms:0,hits:0,delays:[],daily:[],shade:0}))
 let day=-1,prev=0,events=0,start=0,wasLoss=false,ae=0,se=0,gap=0,truth=0
 for(const r of data){
   if(day!==r.day){
     day=r.day; prev=0;wasLoss=false
     for(const m of stats){m.active=false;m.hit=false;m.daily.push({events:0,hits:0})}
   }
   if(r.loss&&!wasLoss){events++;start=r.t;for(const m of stats){m.hit=false;m.daily.at(-1).events++}}
   const ref=1+bias/100,p=r.peer*(1+peerBias/100)
   const g=1-r.ratio/ref,pg=1-r.ratio/p
   const dz=(ref-r.ratio)*r.expected
   if(!r.loss){ae+=Math.abs(dz);se+=dz*dz}
   gap+=Math.max(0,dz)/12
   truth+=Math.max(0,1-r.ratio)*r.expected/12
   const decisions=[g>=.1,g>=limit,a+10*b*g+10*c*prev>=0,pg>=.1,Math.abs(p/ref-1)>.08?null:(g>=.05&&pg>=.05),dz>=.5]
   decisions.forEach((yes,i)=>{
     const m=stats[i]
     if(yes===null)m.deferred++
     else m[r.loss?(yes?'tp':'fn'):(yes?'fp':'tn')]++
     // Match starts only. A flag already active before an event is not a detection.
     if(yes&&!m.active){
       if(!r.loss)m.alarms++
       else if(!m.hit){m.hit=true;m.hits++;m.daily.at(-1).hits++;m.delays.push(Math.round((r.t-start)*60));if(r.scenario==='shade')m.shade++}
     }
     m.active=!!yes
   })
   prev=g;wasLoss=r.loss
 }
 const healthy=data.filter(r=>!r.loss).length
 for(const m of stats){
   const {tp,tn,fp,fn}=m
   const ratio=(x,y)=>y?x/y:null
   Object.assign(m,{precision:ratio(tp,tp+fp),recall:ratio(tp,tp+fn),fpr:ratio(fp,fp+tn),accuracy:ratio(tp+tn,tp+tn+fp+fn),f1:ratio(2*tp,2*tp+fp+fn),coverage:1-m.deferred/data.length,eventRecall:m.hits/events,delay:ratio(m.delays.reduce((x,y)=>x+y,0),m.hits),falseRate:m.alarms/m.daily.length})
 }
 return {stats,events,n:data.length,healthy,mae:ae/healthy,rmse:Math.sqrt(se/healthy),gapError:gap-truth}
}
export function bootstrap(days){
 const rand=randomStream(720), values=[]
 for(let i=0;i<1000;i++){
   let e=0,h=0
   for(let j=0;j<days.length;j++){const d=days[Math.floor(rand()*days.length)];e+=d.events;h+=d.hits}
   if(e)values.push(h/e)
 }
 values.sort((a,b)=>a-b)
 return [.025,.975].map(q=>values[Math.floor(q*values.length)])
}
export function prCurve(data,bias){
 const {w:[a,b,c]}=training()
 let day=-1,previous=0,hit=0,total=data.filter(r=>r.loss).length
 const scored=data.map(r=>{
   if(day!==r.day)previous=0
   day=r.day
   const g=1-r.ratio/(1+bias/100),score=a+10*b*g+10*c*previous
   previous=g
   return {score,positive:r.loss}
 }).sort((x,y)=>y.score-x.score)
 return scored.flatMap((r,i)=>{
   hit+=Number(r.positive)
   return i%10&&i!==scored.length-1?[]:[[hit/total,hit/(i+1)]]
 })
}
