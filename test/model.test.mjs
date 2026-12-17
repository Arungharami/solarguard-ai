import {test} from 'node:test'
import assert from 'node:assert/strict'
import {defaults, sample, run, keys, reference, csv, clock} from '../model.mjs'
import {experiment} from '../experiment.mjs'
import {chart, bounds, twin, stats} from '../views.mjs'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9, a+' differs from '+b)

test('Reference power uses kW and temperature derating',()=>{
  near(reference(1000,25),0.4)
  near(reference(500,50),0.18)
})
test('Clear sky and clouds differ in output but neither causes an artificial deficit',()=>{
  const clear=run({...defaults,scenario:'clear'})
  const cloudy=run({...defaults,scenario:'cloud'})
  assert.ok(clear[90].actual>cloudy[90].actual)
  for(const row of [...clear,...cloudy]) assert.equal(row.deficit,0)
})
test('Events include the start but exclude the end',()=>{
  near(sample(defaults,11.5).ratio,1-4*0.65/24)
  near(sample(defaults,15).ratio,1)
  near(sample({...defaults,scenario:'outage'},12).ratio,0.75)
  near(sample({...defaults,scenario:'dust'},12).ratio,0.35)
  near(sample({...defaults,severity:0},12).ratio,1)
})
test('Daily energy balances module totals and five-minute intervals for every scenario',()=>{
  for(const scenario of keys){
    const rows=run({...defaults,scenario})
    let total=0
    for(const r of rows){
      near(r.modules.reduce((s,p)=>s+p,0),r.actual)
      near(r.energy+r.loss,total)
      near(r.cost,r.loss*0.15)
      total+=r.expected/12
    }
    assert.equal(rows[0].ratio,null)
    assert.equal(rows.at(-1).ratio,null)
  }
})
test('Export has 24 module columns and 145 readings spanning 06:00 to 18:00',()=>{
  const rows=run(), lines=csv(defaults,rows).split('\r\n')
  assert.equal(lines.length,146)
  assert.ok(lines.every(line=>line.split(',').length===34))
  assert.equal(lines[1].split(',')[1],'06:00')
  assert.equal(lines.at(-1).split(',')[1],'18:00')
  near(Number(lines[91].split(',')[5]),Number(rows[90].actual.toFixed(6)))
  assert.equal(clock(rows[90].t),'13:30')
})
test('Array identity, bounded zoom windows and finite SVG coordinates',()=>{
  for(const scenario of keys) {
    const rows=run({...defaults,scenario})
    for(const i of [0,90,144]){
      for(const w of [3,6,12]){
        const [a,b]=bounds(i,w)
        assert.ok(a>=0 && a<=i && b>=i && b<=144 && b-a===w*12)
        assert.doesNotMatch(chart(rows,i,w)+stats(rows,i),/NaN|Infinity/)
      }
      for(const rotated of [true,false]){
        const svg=twin(rows[i],8,rotated)
        assert.equal(new Set(svg.match(/data-id="\d+"/g)).size,24)
        assert.equal(svg.match(/aria-pressed="true"/g).length,1)
      }
    }
  }
})
test('Experiment is reproducible and accounts for every held-out reading',()=>{
  const result=experiment()
  assert.deepEqual(experiment(),result)
  for(const method of [result.rule,result.model]){
    assert.equal(method.tp+method.tn+method.fp+method.fn,result.size)
    assert.ok(method.f1>=0 && method.f1<=1)
  }
})
