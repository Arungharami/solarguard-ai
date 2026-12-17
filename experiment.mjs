// A small, reproducible synthetic benchmark. Labels never enter the feature vector.
import {defaults, keys, hours, sample} from './model.mjs'
function random(seed) {
  return ()=> ((seed = (Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
}
function days(size,seed) {
  const rng=random(seed), data=[]
  for(let d=0;d<size;d++) {
    const config={...defaults,scenario: keys[d%keys.length],sunlight:650+rng()*400,
      temperature:32+rng()*30, severity:10+rng()*70,start:9+rng()*3,end:13+rng()*3}
    let previous=0
    for(const t of hours) {
      const row=sample(config,t,(rng()-0.5)*0.08)
      if(row.irradiance<100) continue
      const gap=1-row.ratio
      data.push({x:[1,10*gap,10*previous], y:Number(row.affected.length>0)})
      previous=gap
    }
  }
  return data
}
const predict=(w,x)=>1/(1+Math.exp(-(w[0]+x[1]*w[1]+x[2]*w[2])))
export function experiment() {
  const train=days(40,70), test=days(20,97)
  const w=[0,0,0]
  for(let epoch=0;epoch<40;epoch++) {
    for(const {x,y} of train) {
      const error=y-predict(w,x)
      for(let j=0;j<w.length;j++) w[j]+=0.015*error*x[j]
    }
  }
  function evaluate(fn) {
    let tp=0,fp=0,fnCount=0,tn=0
    for(const {x,y} of test) {
      if(fn(x)) {if(y) tp++; else fp++}
      else if(y) fnCount++
      else tn++
    }
    return {tp,fp,fn:fnCount,tn,precision:tp/(tp+fp),recall:tp/(tp+fnCount),f1:2*tp/(2*tp+fp+fnCount)}
  }
  return {weights:w,rule:evaluate(x=>x[1]>=1),model:evaluate(x=>predict(w,x)>=0.5),size:test.length}
}
