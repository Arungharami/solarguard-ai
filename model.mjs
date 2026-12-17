// Time is decimal local solar hours. Power is kW, energy is kWh.
export const count = 24, rating = 0.4, step = 1 / 12
export const defaults = Object.freeze({
  scenario: 'shade', severity: 65, sunlight: 950, temperature: 44, tariff: 0.15, start: 11.5, end: 15,
})
export const scenarios = {
  clear: { name: 'Clear sky', modules: [], advice: 'Use this run as a reference for the same sunlight and temperature.' },
  cloud: { name: 'Passing clouds', modules: [], advice: 'The reference sensor sees the same cloud as the array. Compare both traces before requesting maintenance.' },
  shade: { name: 'Partial shading', modules: [8,9,14,15], advice: 'Review the highlighted modules for nearby obstructions. Compare their output with neighboring modules at the same hour.' },
  dust: { name: 'Surface soiling', modules: Array.from({length: count}, (_,i)=>i), advice: 'Compare a clean reference module with the array before scheduling cleaning. A site-wide loss can have other causes.' },
  outage: { name: 'String outage', modules: [18,19,20,21,22,23], advice: 'Check the inverter event history and refer the affected string to a qualified technician.' },
}
export const keys = Object.keys(scenarios)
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
  const irradiance = sunlight * sun * (1-cloud)
  const temp = 25 + (temperature-25)*sun
  const normal = reference(irradiance,temp)
  const affected = active ? scenarios[scenario].modules : []
  const fraction = scenario==='outage' ? 1 : severity/100
  const modules = Array.from({length:count}, (_,i)=>normal*(1+noise)*(affected.includes(i) ? 1-fraction : 1))
  const expected = count*normal
  const actual = affected.length && fraction>0 ? modules.reduce((sum,p)=>sum+p,0) : expected*(1+noise)
  const deficit = Math.max(0,expected-actual)
  const ratio = expected>1e-6 ? actual/expected : null
  return {t, irradiance, temp, modules, actual, expected, deficit, ratio, affected: fraction>0 ? affected : []}
}
export function run(config=defaults) {
  let energy=0, loss=0
  return hours.map(t=>{
    const row = sample(config,t)
    // Each reading describes the following five-minute interval.
    const current = {...row,energy,loss,cost:loss*config.tariff}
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
