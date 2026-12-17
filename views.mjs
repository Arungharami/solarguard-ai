import {clock, moduleId} from './model.mjs'
import {icon} from './icons.mjs'
const seq = n=>Array.from({length:n},(_,i)=>i)
const svg=(box,body,desc)=>`<svg viewBox="${box}" aria-label="${desc}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`
function glass(name, colors) {
  return `<linearGradient id="${name}" x2="90%" y2="100%">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
}
export function twin(row,selected,rotation) {
  const defs = `<defs>
    ${glass('blue',['#255cb8','#497fdb','#214597','#192e69','#294e99'])}
    ${glass('hot',['#ffd078','#f89731','#c15510','#ef8727'])}
    <pattern id="cells" width="10" height="8" patternUnits="userSpaceOnUse">
      <path d="M0 8V0H10" fill="none" stroke="white" stroke-width=".85" opacity=".71"/>
      <path d="M0 1 1 0 0-1-1 0Z" fill="white" opacity=".75"/>
      <path d="M3 0V8M7 0V8" stroke="white" stroke-width=".22" opacity=".22"/>
    </pattern>
    <linearGradient id="shine"><stop stop-color="#fff" stop-opacity=".24"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
    <filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
  </defs>`
  let body='', tag=''
  for(let r=0;r<4;r++) {
    for(let c=0;c<6;c++) {
      const slot=r*6+c
      const i=rotation ? 23-slot : slot
      const x=258+c*65-r*61, y=27+c*15+r*62
      const isHot=row.affected.includes(i), active=i===selected
      const id=moduleId(i), watts=Math.round(row.modules[i]*1000)
      const label=id+', '+watts+' watts, '+(isHot?'affected':'normal')
      body+=`<g class="panel" transform="translate(${x} ${y})" tabindex="0" data-id="${i}" role="button" aria-label="${label}" aria-pressed="${active}">
        <title>${label}</title>
        <path d="M-49 69L12 83 74 35 11 21Z" fill="#050c1c" opacity=".54"/>
        <path d="M-43 48v18m48-8v18M6 10v20m46-10v20" stroke="#899eb3" stroke-width="3"/>
        <path d="M-43 66 6 28 5 76l47-37" stroke="#546778" fill="none" stroke-width="2"/>
        <g transform="matrix(1 .231 -.61 .593 0 0)">
          <path d="M60 0l5 6v80H5L0 80" fill="#677d9b"/>
          <path d="M0 80h60l5 6H5Z" fill="#a7bbd2"/>
          ${isHot?'<rect x="-4" y="-4" width="68" height="88" fill="#ff9824" opacity=".62" filter="url(#glow)"/>':''}
          <rect class="face" width="60" height="80" fill="url(#${isHot?'hot':'blue'})" stroke="${isHot?'#ffce77':'#a8cafa'}" stroke-width="1.8"/>
          <rect width="60" height="80" fill="url(#cells)"/>
          <path d="M1 1H59L1 50Z" fill="url(#shine)"/>
          ${active?'<rect width="60" height="80" stroke="#fff" stroke-width="3.5" fill="none"/>':''}
        </g></g>`
      if(active) tag=`<g pointer-events="none" transform="translate(${x+6} ${y+27})">
        <path d="M0 0v-26" stroke="white" stroke-width="2"/><circle r="4" fill="white"/>
        <rect x="-58" y="-52" width="116" height="28" rx="7" fill="#fff"/>
        <text y="-33" fill="#11233a" font-size="14" text-anchor="middle" font-weight="600">${id} · ${watts} W</text></g>`
    }
  }
  return svg('0 0 680 380',defs+body+tag,'Selectable solar modules')
}

export function stats(rows,index) {
  const row=rows[index]
  const data=[
    ['power','Power output',row.actual,'kW','actual','#3379ee',2],
    ['sun','Energy generated',row.energy,'kWh','energy','#ee9411',2],
    ['gauge','Performance',row.ratio==null?null:row.ratio*100,'%','ratio','#0caa88',1],
    ['loss','Energy loss',row.loss,'kWh','loss','#ea6450',2],
  ]
  return data.map(([id,label,value,unit,key,color,digits])=>{
    const points=rows.map(x=>x[key]??1)
    const min=Math.min(...points), range=Math.max(...points)-min||1
    const path=points.map((p,i)=>(i?'L':'M')+(i/1.44).toFixed(2)+' '+(32-26*(p-min)/range).toFixed(2)).join('')
    return `<section class="metric" style="--color:${color}"><div><span>${icon(id)}</span>${label}</div>
      <strong>${value===null?'—':value.toFixed(digits)} <small>${unit}</small></strong>
      ${svg('0 0 100 38',`<defs><linearGradient id="${id}Fill" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".26"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
        <path d="${path}V38H0Z" fill="url(#${id}Fill)"/><path d="${path}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linejoin="round"/>`,label+' full-day trend')}
    </section>`
  }).join('')
}

export function bounds(index,width) {
  const length=width*12
  const first=Math.max(0,Math.min(144-length,index-length/2))
  return [first,first+length]
}
export function chart(rows,index,width) {
  const [first,last]=bounds(index,width), view=rows.slice(first,last+1)
  const x=i=>34+510*i/(last-first), y=k=>216-20*k
  const line=key=>view.map((r,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(r[key]).toFixed(2)).join('')
  const ax=seq(6).map(i=>`<path d="M34 ${y(i*2)}h510" stroke="#e2e7ee" stroke-dasharray="4 4"/>
    <text x="20" y="${y(i*2)+5}" text-anchor="end">${2*i}</text>`).join('')
  const times=seq(7).map(i=>`<text x="${34+i*85}" y="245" text-anchor="middle">${clock(view[i*(last-first)/6].t)}</text>`).join('')
  const row=rows[index], tx=x(index-first), ty=y(row.actual)
  const bx=Math.max(41,Math.min(tx,537))
  return svg('0 0 578 260',`<defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#4388ff" stop-opacity=".27"/><stop offset="1" stop-color="#4388ff" stop-opacity=".015"/></linearGradient></defs>
    <g font-size="13" fill="#697687">${ax}${times}</g>
    <path d="${line('actual')}V216H34Z" fill="url(#wash)"/>
    <path d="${line('actual')}" stroke="#3379f3" fill="none" stroke-width="3.4" stroke-linejoin="round"/>
    <path d="${line('expected')}" stroke="#f09818" stroke-width="2.5" fill="none" stroke-dasharray="6 5"/>
    <path d="M${tx} 15V216" stroke="#8697b1" stroke-dasharray="4 4"/>
    <circle cx="${tx}" cy="${ty}" r="6" stroke="white" stroke-width="3" fill="#226ff2"/>
    <g transform="translate(${bx} ${Math.max(1,ty-46)})"><rect x="-39" width="78" height="26" rx="6" fill="#16263d"/>
    <text y="18" font-size="14" fill="white" text-anchor="middle">${row.actual.toFixed(2)} kW</text></g>`,
    'Power in kW from '+clock(view[0].t)+' to '+clock(view.at(-1).t))
}
