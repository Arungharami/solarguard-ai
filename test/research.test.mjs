import {test} from 'node:test'
import assert from 'node:assert/strict'
import {simulate,initial,presets,telemetry,impact} from '../engine.mjs'
import {run} from '../model.mjs'
import {scene,homeCamera} from '../scene.mjs'
import {evaluate,dataset,bootstrap,prCurve} from '../benchmark.mjs'

test('Historical benchmark counts agree with the brief',()=>{
 const data=dataset()
 const base=evaluate(data,0), biased=evaluate(data,5)
 assert.deepEqual([base.healthy,base.events,base.n],[2010,12,2646])
 assert.deepEqual(base.stats.slice(0,3).map(s=>[s.tp,s.fp,s.hits]),[[476,0,10],[581,0,12],[556,0,11]])
 assert.deepEqual(biased.stats.slice(0,3).map(s=>s.fp),[0,1201,784])
 assert.equal(evaluate(data,-5).stats[0].shade,1)
 assert.deepEqual(bootstrap(base.stats[2].daily),bootstrap(base.stats[2].daily))
 assert.equal(prCurve(data,0).at(-1)[0],1)
})
test('A continuing alarm cannot claim credit for a later event',()=>{
 const sample={day:0,scenario:'shade',ratio:.8,peer:1,expected:4}
 const r=evaluate([{...sample,t:10,loss:false},{...sample,t:11,loss:true}],0)
 assert.equal(r.stats[0].hits,0);assert.equal(r.stats[0].alarms,1)
})
test('Deferrals remain part of coverage and event recall',()=>{
 const dual=evaluate(dataset(),10,-15).stats[4]
 assert.equal(dual.coverage,0);assert.equal(dual.eventRecall,0)
 assert.equal(dual.accuracy,null)
})
test('Baseline compatibility and energy integration',()=>{
 for(const scenario of ['clear','cloud','shade','outage','dust']){
   const c={...initial,scenario}
   const old=run(c)
   for(const [i,r] of simulate(c).entries()){
    for(const k of ['energy','loss','actual'])assert.ok(Math.abs(r[k]-old[i][k])<1e-9)
   }
 }
})
test('Finite truth for all scenes, reproducible seeds and consistent telemetry CSV',()=>{
 for(const scenario of Object.keys(presets))for(const minutes of [1,5,15]){
   const c={...initial,scenario,minutes,noise:2,ac:true}
   const rows=simulate(c)
   assert.equal(rows.length,720/minutes+1)
   assert.ok(rows.every(r=>Number.isFinite(r.truth)&&r.truth>=0&&r.truth<=8.5))
   assert.equal(rows[11].actual,simulate(c)[11].actual)
   const csv=telemetry(c,rows)
   assert.doesNotMatch(csv,/NaN|Infinity|undefined/)
   assert.ok(csv.split('\r\n').every(s=>s.split(',').length===35))
 }
})
test('Sensor problems change estimates, never physical yield',()=>{
 for(const scenario of ['bias','drift','stuck','missing','lag','peer']){
   const rows=simulate({...initial,scenario})
   assert.equal(rows.at(-1).potential,0)
   if(scenario==='missing'){
    assert.equal(rows[90].expected,null)
    assert.equal(rows[90].decision.defer,true)
    assert.ok(Math.abs(rows.at(-1).covered-8.5)<1e-9)
   }
 }
 assert.equal(simulate(initial)[90].decision.action,'Inspect target array')
 assert.equal(simulate({...initial,scenario:'bias'})[90].decision.action,'Check references')
})
test('All camera angles retain 24 unique modules',()=>{
 for(const angle of [-180,-90,0,45,90,180]){
  const s=scene(simulate(initial)[90],8,{...homeCamera,angle},'shade')
  assert.equal(new Set(s.match(/data-id="\d+"/g)).size,24)
  assert.doesNotMatch(s,/NaN|Infinity|undefined/)
 }
})
test('Monitoring consumes energy even without recoverable loss',()=>{
 const v=impact(0,.15,{days:365,recover:100,watts:1,clean:0,maintenance:0,capital:100,embodied:0})
 assert.equal(v.used,8.76);assert.equal(v.payback,null);assert.ok(v.co2<0)
})
