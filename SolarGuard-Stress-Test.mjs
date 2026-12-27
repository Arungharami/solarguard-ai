// SolarGuard AI | synthetic reference-bias experiment, 27 December 2026.
// Copy beside model.mjs and experiment.mjs in Arungharami/solarguard-ai.
// Run with Node 20+ using node SolarGuard-Stress-Test.mjs
// No packages, network requests, writes or instrument access. Outputs CSV on stdout.
// Test labels are used for scoring only. Replay replicates the project's generator.
// A fixed bias in expected power represents an irradiance scale error at fixed temperature.
// Test eligibility always uses the unperturbed irradiance, isolating the detector response.
import assert from 'node:assert/strict'
import {replay} from './replay.mjs'
import {experiment} from './experiment.mjs'
const base=experiment(), [a,b,c]=base.weights
const cal=replay(40,2718), test=replay(20,97)
// With classification gap >= threshold, the smallest threshold above all
// calibration negatives maximizes recall among thresholds with zero calibration FPs.
const calibrated=Math.max(...cal.filter(r=>!r.loss).map(r=>1-r.ratio))+1e-12
const methods={
  rule10: gap=>gap>=.1,
  calibrated: gap=>gap>=calibrated,
  logistic: (gap,prev)=>a+10*b*gap+10*c*prev>=0
}
function score(data,percent,decide) {
  let tp=0,fp=0,fn=0,tn=0,previous=0,lastDay=-1
  const events=new Set(), detected=new Set(), falseDays=new Set(), shades=new Set(), shadeHits=new Set()
  for (const {day,ratio,loss,scenario} of data) {
    // One configured continuous loss window at most per day in this simulator.
    if (day!==lastDay) previous=0
    const gap=1-ratio/(1+percent/100)
    const alert=decide(gap,previous)
    if (loss) {
      events.add(day)
      if (scenario==='shade') shades.add(day)
      if (alert) {
        tp++; detected.add(day)
        if (scenario==='shade') shadeHits.add(day)
      } else fn++
    } else if (alert) {fp++; falseDays.add(day)}
    else tn++
    previous=gap
    lastDay=day
  }
  return {tp,fp,fn,tn,recall:tp/(tp+fn),fpr:fp/(fp+tn),f1:2*tp/(2*tp+fp+fn),
    hitEvents:detected.size,events:events.size,shadeHits:shadeHits.size,shades:shades.size,
    daysWithFalseReading:falseDays.size}
}
assert.equal(test.length,base.size)
for (const [label,reference] of [['rule10',base.rule],['logistic',base.model]]) {
  const s=score(test,0,methods[label])
  for (const k of ['tp','fp','fn','tn']) assert.equal(s[k],reference[k],'Check repository version and generator')
}
console.error('Fixed calibrated threshold (%)',100*calibrated,'Steady logistic boundary (%)',-10*a/(b+c))
console.log(['biasPct','method',...Object.keys(score(test,0,methods.logistic))].join(','))
for (const bias of [-10,-5,-3,0,1,2,3,4,5,6,7,8,9,10]) {
  for (const [name,fn] of Object.entries(methods)) console.log([bias,name,...Object.values(score(test,bias,fn))].join(','))
}
// Optional sensitivity check. Keep training and calibration frozen, vary only the test seed.
// Percentiles describe generator variation. They are not confidence limits for field performance.
if (process.argv.includes('--repeat')) {
  const runs=Array.from({length:100},(_,i)=>replay(20,1001+i))
  for (const bias of [-5,0,5]) {
    for (const [name,fn] of Object.entries(methods)) {
      const estimates=runs.map(data=>score(data,bias,fn))
      const summary={}
      for (const metric of ['recall','fpr','f1','hitEvents','shadeHits']) {
        const sorted=estimates.map(s=>s[metric]).sort((x,y)=>x-y)
        summary[metric]=[4,49,94].map(i=>Number(sorted[i].toFixed(5)))
      }
      console.error(bias,name,JSON.stringify(summary))
    }
  }
}
