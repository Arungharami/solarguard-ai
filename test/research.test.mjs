import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults,run,sample,economics,assumptions,scenarios,csv} from '../model.mjs'
import {parseTable,analyze,splitRecords} from '../analysis.mjs'
import {allocations,budget} from '../engineering.mjs'
import {experiment} from '../experiment.mjs'
import {chart} from '../views.mjs'

const cfg=(scenario,extra={})=>({...defaults,scenario,...extra})
test('New scenarios retain conservation and deterministic state',()=>{
 for(const scenario of Object.keys(scenarios)){
  assert.ok(assumptions[scenario])
  for(const severity of [0,50,100]){
   const rows=run(cfg(scenario,{severity}))
   for(const r of rows){
    if(!r.missing){
     assert.ok(Math.abs(r.modules.reduce((a,b)=>a+b,0)-r.actual)<1e-8)
     assert.ok(r.actual>=0 && r.actual<=r.expected+1e-8)
    }
   }
   assert.doesNotMatch(chart(rows,90,12),/NaN|Infinity|undefined/)
  }
 }
})
test('Reference drift and bias affect readings, not generation',()=>{
 const normal=sample(defaults,12).expected
 for(const s of ['bias','drift']){
  const r=sample(cfg(s),12)
  assert.equal(normal,r.actual)
  assert.ok(r.expected>normal)
  assert.equal(r.affected.length,0)
 }
 assert.ok(sample(cfg('drift'),13).ratio<sample(cfg('drift'),12).ratio)
})
test('Heat and mismatch act only on selected module IDs',()=>{
 for(const s of ['heat','mismatch']){
  const r=sample(cfg(s,{targets:[4]}),12)
  assert.deepEqual(r.affected,[4])
  assert.ok(r.modules[4]<r.modules[3])
 }
})
test('Clipping respects the cap, degradation follows compound loss',()=>{
 assert.ok(Math.abs(sample(cfg('clip',{severity:50}),12).actual-4.8)<1e-7)
 assert.ok(Math.abs(sample(cfg('age',{severity:100}),10).ratio-.99**10)<1e-8)
})
test('Telemetry gaps are absent, not charged as lost energy',()=>{
 const c=cfg('gap'),r=run(c)
 assert.equal(r.at(-1).gaps,42)
 assert.equal(r[90].actual,null)
 assert.equal(r.at(-1).cost,0)
 assert.equal(csv(c,r).split('\r\n')[91].split(',')[5],'')
})
test('CSV handles quotes, missing values and malformed tables',()=>{
 const t=parseTable('time,"power, kW",ref\r\n12:00,2,3\r\n12:05,,4')
 assert.equal(t.head[1],'power, kW')
 const a=analyze(t,{time:0,actual:1,expected:2})
 assert.equal(a.invalid,1)
 assert.equal(a.mean,2)
 assert.throws(()=>parseTable('x,x\n1,2'))
 assert.throws(()=>parseTable('x,y\n1'))
})
test('Chronological split uses disjoint days and never carries previous gap overnight',()=>{
 const records=Array.from({length:6},(_,i)=>({day:Math.floor(i/2),minute:i*5,actual:1+i%2,expected:2,y:1-i%2}))
 const sets=splitRecords(records)
 assert.equal(sets[0].at(-1).day,1)
 assert.equal(sets[1][0].day,2)
 assert.equal(sets[1][0].x[2],0)
 assert.equal(experiment({sets}).size,2)
 assert.throws(()=>splitRecords(records.reverse()))
})
test('Default synthetic comparison and current-only ablation are reproducible',()=>{
 const r=experiment()
 assert.equal(r.model.events,12)
 assert.equal(r.model.detected,11)
 assert.equal(r.size,2646)
 assert.equal(experiment({lag:false}).weights[2],0)
})
test('Financial projections include ongoing service and nonpositive returns',()=>{
 assert.equal(economics(5,.2,200,400,20,50).payback,5)
 assert.equal(economics(0,.15,200,40,20,50).payback,null)
 assert.deepEqual(allocations(budget.map(x=>x[1])),{total:50000,remaining:0})
 assert.equal(allocations([40000,10500]).remaining,-500)
})
test('Linear calibration only fits normal training records',()=>{
 const set=[0,1,2,3,4,5].map(i=>({day:Math.floor(i/2),minute:i*5,actual:i%2?1:3,expected:4,y:i%2}))
 const {calibration}=experiment({sets:splitRecords(set)})
 assert.equal(calibration.slope,.75)
 assert.equal(calibration.mae,0)
})
