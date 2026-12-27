import {defaults,keys,hours,sample} from './model.mjs'
export function replay(n, seed) {
  const rng = () => (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const rows=[]
  for (let day=0;day<n;day++) {
    const config={...defaults,scenario:keys[day%keys.length],sunlight:650+rng()*400,
      temperature:32+rng()*30,severity:10+rng()*70,start:9+rng()*3,end:13+rng()*3}
    for (const t of hours) {
      const row=sample(config,t,(rng()-.5)*.08)
      if (row.irradiance>=100) rows.push({day,t,expected:row.expected,ratio:row.ratio,loss:row.affected.length>0,scenario:config.scenario})
    }
  }
  return rows
}
