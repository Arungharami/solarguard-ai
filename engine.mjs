import {defaults, sample, moduleId, clock} from './model.mjs'
export const presets={
 shade:'Partial shading', clear:'Clear sky', cloud:'Passing clouds', full:'Complete shading', dust:'Surface soiling', heat:'Heat stress', outage:'String outage', clip:'Inverter clipping', age:'Degradation ramp', drift:'Reference drift', bias:'Reference offset', temp:'Temperature bias', missing:'Missing data', lag:'Delayed sensor', stuck:'Frozen sensor', peer:'Unreliable peer', mixed:'Shade + sensor drift'
}
export const initial={...defaults,mask:[8,9,14,15],minutes:5,bias:5,tempBias:10,noise:0,seed:97,lag:15,cap:6,extra:'none',ac:false,gamma:-.4}
export function randomStream(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
// Decisions see observations only. Two consecutive disagreements are required for inspection.
export function decide({actual,expected,peer,stale},prior=false){
 if(stale || ![actual,expected,peer].every(Number.isFinite) || Math.min(expected,peer)<.9)
   return {action:'Defer decision',detail:'Low light, missing data or stale telemetry. Check timestamps and obtain another reading.',defer:true}
 const weatherGap=1-actual/expected, peerGap=1-actual/peer, skew=Math.abs(peer/expected-1)
 if(skew>.04+1e-12) return {action:'Check references',detail:'Peer and weather estimates differ by '+(100*skew).toFixed(1)+'%. Check sensor calibration, peer output and shared limits before dispatch.'}
 if(weatherGap>.06+1e-12 && peerGap>.06+1e-12) return {candidate:true,action:prior?'Inspect target array':'Watch next reading',detail:prior?'Output remains below both references. Check for a local obstruction or operating limit. The cause and panel location are unresolved.':'Both estimates exceed target power. Wait for a second reading.'}
 return {action:'Monitor conditions',detail:'No persistent local deficit is evident against both references. Continue observing sunlight and output.'}
}
export function simulate(c){
 const rng=randomStream(c.seed), rows=[], n=720/c.minutes, dt=c.minutes/60
 const base={...c,scenario:c.scenario==='cloud'?'cloud':'clear'}
 let energy=0,loss=0,potential=0,covered=0
 for(let i=0;i<=n;i++){
   const t=6+i*dt, s=sample(base,t), active=t>=c.start && t<c.end
   const has=k=>active && (c.scenario===k||c.extra===k||(c.scenario==='mixed'&&['shade','drift'].includes(k)))
   const ramp=active?(t-c.start)/(c.end-c.start):0
   const gen=(g,T)=>.4*g/1000*(1+c.gamma/100*(T-25))
   const temp=s.temp+(has('heat')?c.severity*.35:0)
   const ideal=gen(s.irradiance,s.temp), unit=gen(s.irradiance,temp)
   const affected=[], modules=Array.from({length:24},(_,id)=>{
     const d=has('full')||(has('outage')&&id>=18)?1:has('age')?ramp*c.severity/100:
       has('dust')||(has('shade')&&c.mask.includes(id))?c.severity/100:0
     if(d>0||temp>s.temp)affected.push(id)
     return unit*(1-d)
   })
   const ac=c.ac||c.scenario==='clip'
   const convert=p=>ac?Math.min(8.5,p*.96):p
   const target=convert(affected.length?modules.reduce((a,b)=>a+b,0):24*unit)
   const actual=Math.min(target,has('clip')?c.cap:Infinity)
   const nominal=convert(24*ideal)
   const stale=has('lag')||has('stuck')
   const delayed=sample(base,Math.max(6,has('lag')?t-c.lag/60:has('stuck')?c.start:t))
   const g=delayed.irradiance*(1+(has('bias')?1:has('drift')?ramp:0)*c.bias/100)
   const expected=has('missing')?null:convert(24*gen(g,temp+(has('temp')?c.tempBias:0)))
   const peer=convert(24*unit)*(1-(has('peer')?c.severity/100:0))
   const observed=actual*(1+(rng()*2-1)*c.noise/100)
   const r={t,actual:observed,truth:actual,nominal,peer,expected,stale,modules,affected,irradiance:s.irradiance,temp,energy,loss,covered,potential,ac,active}
   r.decision=decide(r,rows.at(-1)?.decision.candidate)
   rows.push(r)
   energy+=observed*dt
   if(expected!=null){loss+=Math.max(0,expected-observed)*dt; covered+=dt}
   potential+=Math.max(0,nominal-actual)*dt
 }
 return rows
}
export function telemetry(c,rows){
 const domain=rows[0].ac?'AC':'DC'
 return [['simulation', 'solar_time','G_Wm2','cell_C','expected_'+domain+'_kW','target_'+domain+'_kW','peer_'+domain+'_kW','energy_kWh','gap_kWh','truth_loss_kWh','action',...rows[0].modules.map((_,i)=>moduleId(i)+'_DC_kW')],
 ...rows.map(r=>[c.scenario,clock(r.t),r.irradiance,r.temp,r.expected,r.actual,r.peer,r.energy,r.loss,r.potential,r.decision.action,...r.modules].map(v=>typeof v==='number'?v.toFixed(6):v))].map(a=>a.join(',')).join('\r\n')
}
export function impact(physicalGap,cost,x){
 const recovery=physicalGap*x.days*x.recover/100, used=x.watts*8.76
 const net=(recovery-used)*cost-x.clean-x.maintenance
 return {recovery,used,net,roi:x.capital?100*(net-x.capital)/x.capital:null,payback:net>0?x.capital/net:null,co2:(recovery-used)*782.262*.45359237/1000-x.embodied}
}
