import {test} from 'node:test'
import assert from 'node:assert/strict'
import {scenarioRows,unpackStudy,parseComparison} from '../portal.mjs'
import {readFileSync} from 'node:fs'

const get=(c,k)=>scenarioRows(c).find(r=>r.method===k)
test('Each of 34 paired cases represents 13 distinct methods on the same schedule',()=>{
 const data=unpackStudy('metrics')
 const cases=new Set(data.map(r=>r.case))
 assert.equal(data.length,442)
 assert.equal(cases.size,34)
 for (const c of cases){
  const rows=scenarioRows(c)
  assert.equal(new Set(rows.map(r=>r.method)).size,13)
  for(const r of rows){
   assert.ok(0<=r.hits&&r.hits<=r.all_hit_overlap&&r.all_hit_overlap<=205)
   assert.ok(0<=r.coverage&&r.coverage<=1)
   assert.ok(Math.abs(r.false_day-r.false_starts/400)<1e-8)
   assert.equal(r.limits,r.false_starts<=57&&r.coverage>=.95)
  }
 }
})
test('Study separates false starts from overlap and confirms primary contrast',()=>{
 for(const [key,n] of [['Weather6',2967],['Both6',2],['Fixed10',0]]){
   const r=get('W+5',key)
   assert.equal(r.false_starts,n)
   assert.equal(r.hits,195)
 }
 const v=get('W+10','Weather6')
 assert.equal(v.hits,16);assert.equal(v.all_hit_overlap,205)
 const c=unpackStudy('contrasts').find(r=>r.case==='W+5')
 assert.deepEqual([c.false_diff,c.false_lo,c.false_hi],[-7.4125,-7.65,-7.175])
 assert.equal(get('ramp','Both6').false_starts,1)
 assert.equal(get('ramp','Fixed10').false_starts,381)
})
test('Empty delays stay missing and the budget does not imply adequate recall',()=>{
 const shared=get('sharedLoss','Both6')
 assert.equal(shared.hits,0);assert.equal(shared.delay_min,null);assert.equal(shared.limits,true)
 assert.equal(get('missing','Both6').limits,false)
 assert.equal(get('missing','Peer').coverage,1)
})
test('Exploratory replay boundaries and repeat comparison remain explicit',()=>{
 assert.equal(unpackStudy('serial').find(r=>r.method==='Both6'&&r.rho===.75).false_day*400,67)
 assert.equal(unpackStudy('replication').find(r=>r.case==='W+5'&&r.rho===0).fixed_wins,17)
 assert.equal(unpackStudy('energy').find(r=>r.case==='clean').healthy_gap.toFixed(3),'0.471')
})
test('Public results module contains only the allowlisted aggregate data',()=>{
 const source=readFileSync(new URL('../evidence.mjs',import.meta.url),'utf8')
 const data=JSON.parse(source.split('export const evidence=')[1])
 assert.deepEqual(Object.keys(data),['metrics','contrasts','serial','replication','energy'])
 assert.doesNotMatch(source,/manuscript|data:|\.docx|\.pdf|\.pptx|\.zip/i)
})

test('Deep links preserve valid cases and restrict view and order to known options',()=>{
 for(const c of new Set(unpackStudy('metrics').map(r=>r.case))){
  assert.deepEqual(parseComparison(c+'/reading/false_starts'),{key:c,view:'reading',order:'false_starts'})
 }
 assert.deepEqual(parseComparison('__proto__/bad/constructor'),{key:'W+5',view:'event',order:'default'})
})
test('Drift, dependence and missing scores retain their study definitions',()=>{
 assert.equal(get('ramp','Both6').hits,196)
 assert.equal(get('sharedLoss','Both6').PR_AUC,null)
 const reps=unpackStudy('replication').filter(r=>r.case==='W+5').sort((a,b)=>a.rho-b.rho)
 assert.deepEqual(reps.map(r=>[r.rho,r.Both6,r.Fixed10]),[[0,20,20],[.75,0,19]])
})
