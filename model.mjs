// Time is decimal local solar hours. Power is kW, energy is kWh.
export const count = 24, rating = 0.4, step = 1 / 12
export const defaults = Object.freeze({
  scenario: 'shade', severity: 65, sunlight: 950, temperature: 44, tariff: 0.15, targets: [8,9,14,15], years: 10, start: 11.5, end: 15,
})
export const scenarios = {
  clear: { name: 'Clear sky', modules: [], advice: 'Use this run as a reference for the same sunlight and temperature.' },
  cloud: { name: 'Passing clouds', modules: [], advice: 'The reference sensor sees the same cloud as the array. Compare both traces before requesting maintenance.' },
  shade: { name: 'Partial shading', modules: [8,9,14,15], advice: 'Review the highlighted modules for nearby obstructions. Compare their output with neighboring modules at the same hour.' },
  dust: { name: 'Surface soiling', modules: Array.from({length: count}, (_,i)=>i), advice: 'Compare a clean reference module with the array before scheduling cleaning. A site-wide loss can have other causes.' },
  outage: { name: 'String outage', modules: [18,19,20,21,22,23], advice: 'Check the inverter event history and refer the affected string to a qualified technician.' },
}
export const keys = Object.keys(scenarios)
const additional = {
 heat:['Hot cells','Each affected module runs up to 30 °C hotter than the reference. Check the temperature sensor and ventilation.'],
 bias:['Sensor bias','Compare the reference sensor against a calibrated instrument before assigning a production loss.'],
 drift:['Sensor drift','The reference reading drifts upward over the event. Compare with an independent sensor.'],
 clip:['Inverter clipping','A simple array cap allocates the shortfall equally. Compare the plateau to inverter specifications.'],
 mismatch:['Module mismatch','Compare selected modules at equal irradiance. Check configuration and sensor accuracy.'],
 age:['Degradation','Compare against historical baselines. This scenario assumes a constant annual loss without repair.'],
 gap:['Telemetry gap','Data is unavailable. Check the logger and timestamps before interpreting the missing interval.']
}
for(const [id,[name,advice]] of Object.entries(additional))scenarios[id]={name,advice,modules:[]}
export const allIds=Array.from({length:count},(_,i)=>i)
export const configurable=['shade','heat','mismatch']
export const assumptions={
 clear:'All 24 modules follow the same sinusoidal solar day.',
 shade:'Selected modules lose the chosen percentage during the event.',
 dust:'All modules lose the chosen percentage during the event.',
 cloud:'A squared sine attenuates sunlight at the modules and reference sensor equally.',
 outage:'One six-module string is disconnected. No cross-string compensation.',
 heat:'Selected cell temperature rises by severity × 30 °C, using the 0.4% per °C coefficient.',
 bias:'The irradiance meter overreads by severity × 20%. Physical output stays unchanged.',
 drift:'The overread grows linearly from zero toward severity × 20% during the event.',
 clip:'Output is capped at nameplate × (1 − severity) during the event. Module shares are inferred.',
 mismatch:'Selected modules lose severity × 20% during the event, with no electrical coupling.',
 age:'Annual degradation is severity × 1%. Remaining power scales as (1 − annual rate) raised to years. Applies all day.',
 gap:'Samples are withheld. Energy, loss and cost include only intervals with telemetry.'
}
export const hours = Array.from({length:145}, (_,i)=>6 + i / 12)
export function clock(t) {
  const m = Math.round(60*t)
  return String(Math.floor(m/60)).padStart(2,'0') + ':' + String(m%60).padStart(2,'0')
}
export const moduleId = i => 'PV-' + String(i+1).padStart(2,'0')
export function reference(g, temp) {
  return rating * g/1000 * (1 - 0.004 * (temp-25))
}
export function sample(config, t, noise=0) {
  const {scenario, severity, sunlight, temperature, start, end} = config
  const sun = Math.max(0, Math.sin((t-6)*Math.PI/12))
  const active = t>=start && t<end
  const cloud = active && scenario==='cloud'
    ? severity/100 * Math.sin(Math.PI*(t-start)/(end-start))**2 : 0
  const fraction = severity/100
  const physical = sunlight * sun * (1-cloud)
  const error = active ? (scenario==='bias'?1:scenario==='drift'?(t-start)/(end-start):0)*fraction*.2 : 0
  const irradiance = physical*(1+error)
  const temp = 25 + (temperature-25)*sun
  const normal = reference(physical,temp), expected=count*reference(irradiance,temp)
  const missing=active && scenario==='gap'
  let affected=active?scenarios[scenario].modules:[]
  let reduction= scenario==='outage'?1:fraction
  if(active && configurable.includes(scenario)) affected=config.targets??defaults.targets
  if(scenario==='heat')reduction=1-reference(1000,temp+30*fraction)/reference(1000,temp)
  if(scenario==='mismatch') reduction=fraction*.2
  if(scenario==='age'){
    affected=allIds
    reduction=1-(1-.01*fraction)**config.years
  }
  if(active && scenario==='clip'){
    affected=allIds
    reduction=normal>0?Math.max(0,1-rating*(1-fraction)/normal):0
  }
  if(!reduction || normal<1e-9)affected=[]
  const modules = allIds.map(i=>missing?null:normal*(1+noise)*(affected.includes(i)?1-reduction:1))
  const actual = missing?null:affected.length ? modules.reduce((sum,p)=>sum+p,0) : count*normal*(1+noise)
  const deficit = missing?null:Math.max(0,expected-actual)
  const ratio = !missing && expected>1e-6 ? actual/expected : null
  return {t, irradiance, temp, modules, actual, expected, deficit, ratio, affected, missing,
    referenceError:error>0, heat:scenario==='heat'?fraction*30:0}
}
export function run(config=defaults) {
  let energy=0, loss=0, gaps=0
  return hours.map(t=>{
    const row = sample(config,t)
    // Each reading describes the following five-minute interval.
    const current = {...row,energy,loss,gaps,cost:loss*config.tariff}
    if(row.missing){gaps++;return current}
    energy += row.actual*step
    loss += row.deficit*step
    return current
  })
}
export function csv(config, rows) {
  const fields=['scenario','time','irradiance_W_m2','cell_C','expected_kW','output_kW','energy_to_time_kWh','loss_to_time_kWh','loss_USD','rate_USD_kWh',...rows[0].modules.map((_,i)=>moduleId(i)+'_kW')]
  return [fields,...rows.map(r=>[config.scenario,clock(r.t),r.irradiance,r.temp,r.expected,r.actual,r.energy,r.loss,r.cost,config.tariff,...r.modules])]
    .map(row=>row.map(x=>typeof x==='number'?x.toFixed(6):x).join(',')).join('\r\n')
}

export function economics(daily,tariff,days,investment,service,recovery){
 const value=daily*tariff, annual=value*days, recovered=annual*recovery/100, net=recovered-service
 return {value,monthly:annual/12,annual,recovered,net,payback:net>0?investment/net:null}
}
