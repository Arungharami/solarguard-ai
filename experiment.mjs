// A small, reproducible synthetic benchmark. Labels never enter the feature vector.
import {defaults, keys, hours, sample} from './model.mjs'
function random(seed) {
  return ()=> ((seed = (Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
}
function days(size,seed,noise) {
  const rng=random(seed), data=[]
  for(let d=0;d<size;d++) {
    const config={...defaults,scenario: keys[d%keys.length],sunlight:650+rng()*400,
      temperature:32+rng()*30, severity:10+rng()*70,start:9+rng()*3,end:13+rng()*3}
    let previous=0
    for(const t of hours) {
      const row=sample(config,t,(rng()-0.5)*noise/50)
      if(row.irradiance<100) continue
      const gap=1-row.ratio
      data.push({day:d,minute:Math.round(t*60),actual:row.actual,expected:row.expected,x:[1,10*gap,10*previous], y:Number(row.affected.length>0)})
      previous=gap
    }
  }
  return data
}
const predict=(w,x)=>1/(1+Math.exp(-(w[0]+x[1]*w[1]+x[2]*w[2])))
export function experiment({seed=70,epochs=40,lag=true,noise=4,sets}={},progress=()=>{}){
 const [train,test]=sets??[days(40,seed,noise),days(20,seed+27,noise)]
 const w=[0,0,0]
 for(let k=0;k<epochs;k++){
  for(const {x,y} of train){
   const error=y-predict(w,x)
   for(let j=0;j<(lag?3:2);j++)w[j]+=0.015*error*Math.max(-10,Math.min(10,x[j]))
  }
  if(k%5===0)progress(Math.round(100*k/epochs))
 }
 const divide=(a,b)=>b?a/b:null
 function evaluate(fn){
  let tp=0,fp=0,fnCount=0,tn=0,events=0,alarms=0,prior,start,detected=false,lastAlert=false
  const delays=[], unique=new Set()
  let absolute=0,squared=0
  for(const r of test){
   const {x,y,day,minute}=r, flag=fn(x)
   unique.add(day)
   const continuous=prior&&prior.day===day&&minute-prior.minute===5
   if(y&&(!continuous||!prior.y)){start=minute;detected=false;events++}
   if(y&&flag&&!detected){delays.push(minute-start);detected=true}
   if(!y&&flag&&(!continuous||!lastAlert||prior.y))alarms++
   if(flag){if(y)tp++;else fp++}
   else if(y)fnCount++
   else tn++
   if(!y){absolute+=Math.abs(r.actual-r.expected);squared+=(r.actual-r.expected)**2}
   prior=r;lastAlert=flag
  }
  return {tp,fp,fn:fnCount,tn,precision:divide(tp,tp+fp),recall:divide(tp,tp+fnCount),f1:divide(2*tp,2*tp+fp+fnCount),
   alarms:alarms/unique.size,events,detected:delays.length,delay:divide(delays.reduce((a,b)=>a+b,0),delays.length),
   mae:divide(absolute,tn+fp),rmse:tn+fp?Math.sqrt(squared/(tn+fp)):null}
 }
 progress(100)
 // Fit a zero-intercept power calibration on normal training rows only.
 const healthy=train.filter(r=>!r.y)
 const slope=healthy.reduce((sum,r)=>sum+r.actual*r.expected,0)/healthy.reduce((sum,r)=>sum+r.expected**2,0)
 const held=test.filter(r=>!r.y)
 const errors=held.map(r=>r.actual-r.expected*slope)
 const calibration={slope,mae:errors.reduce((s,v)=>s+Math.abs(v),0)/held.length,rmse:Math.sqrt(errors.reduce((s,v)=>s+v*v,0)/held.length)}
 const example=test.find(r=>r.y)??test[0]
 return {calibration,weights:w,rule:evaluate(x=>x[1]>=1),model:evaluate(x=>predict(w,x)>=.5),size:test.length,training:train.length,
  example:{x:example.x,logOdds:w.map((b,i)=>b*example.x[i]),probability:predict(w,example.x)},seed:sets?null:seed,lag,epochs,noise:sets?null:noise}
}
export function benchmark(opts,progress){
 const result=experiment(opts,progress)
 const t=performance.now()
 let total=0
 for(let i=0;i<100000;i++)total+=predict(result.weights,[1,i%30/10,(i+2)%30/10])
 return {...result,latencyUs:(performance.now()-t)*.01,checksum:total}
}
