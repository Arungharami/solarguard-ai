import {icon} from './icons.mjs'
import {clock} from './model.mjs'
export const $=q=>document.querySelector(q)
export const fmt=(n,d=2)=>Number.isFinite(n)?n.toFixed(d):'—'
export const pc=n=>Number.isFinite(n)?fmt(n*100,1)+'%':'—'
export const money=n=>Number.isFinite(n)?n.toLocaleString('en-US',{style:'currency',currency:'USD'}):'—'
export const btn=(id,label,symbol='',cls='')=>`<button id="${id}" class="${cls}">${symbol?icon(symbol):''}${label}</button>`
export const select=(id,label,options,val)=>`<select id="${id}" aria-label="${label}">${Object.entries(options).map(([k,v])=>`<option value="${k}" ${String(val)===k?'selected':''}>${v}</option>`).join('')}</select>`
export const link=(href,label)=>`<a class="link" href="${href}">${label} ${icon('arrow')}</a>`
export const block=(title,body,tools='',cls='')=>`<section class="box ${cls}"><div class="head"><h2>${title}</h2>${tools}</div>${body}</section>`
export const grid=(...content)=>'<div class="split">'+content.join('')+'</div>'
export const intro=(title,sub,actions='')=>`<div class="intro"><div><h1>${title}</h1><p>${sub}</p></div><div class="actions">${actions}</div></div>`
export const dl=items=>'<dl>'+items.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')+'</dl>'
export const table=(headers,body)=>`<div class="table" tabindex="0"><table><thead><tr>${headers.map(v=>'<th>'+v+'</th>').join('')}</tr></thead><tbody>${body.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
export const sliders=(params,obj)=>params.map(([k,label,min,max,step,unit])=>`<label class="slide">${label}<output for="${k}">${unit==='clock'?clock(obj[k]):obj[k]+' '+unit}</output><input type="range" id="${k}" min="${min}" max="${max}" step="${step}" value="${obj[k]}"></label>`).join('')
export function bindSliders(params,obj,fn){
 for(const [k,,,,,unit] of params)$('#'+k).oninput=e=>{
  obj[k]=+e.target.value
  e.target.previousElementSibling.textContent=unit==='clock'?clock(obj[k]):obj[k]+' '+unit
  fn(k)
 }
}
export function save(name,s){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([typeof s==='string'?s:JSON.stringify(s,null,2)],{type:typeof s==='string'?'text/csv':'application/json'}))
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
export const mini=(label,value,unit='',kind='')=>`<div class="mini ${kind}"><span>${label}</span><strong>${value} <small>${unit}</small></strong></div>`
export const palette=['#1474ed','#ec8a11','#00a185','#a76bdb','#d34a65','#8599aa']
export function plot(series,xLabels,yMax,at=null,desc='Performance chart',area=false){
 const x=i=>46+518*i,y=v=>244-222*v/yMax
 let svg=area?`<defs><linearGradient id="fill" x2="0" y2="1"><stop stop-color="#2486fa" stop-opacity=".23"/><stop offset="1" stop-color="#2486fa" stop-opacity=".015"/></linearGradient></defs>`:''
 for(let i=0;i<=5;i++){
  const h=y(i*yMax/5)
  svg+=`<path d="M46 ${h}H564" stroke="var(--line)" stroke-dasharray="4 4"/><text x="34" text-anchor="end" y="${h+5}">${+(i*yMax/5).toFixed(1)}</text>`
 }
 xLabels.forEach((v,i)=>svg+=`<text x="${x(i/(xLabels.length-1))}" text-anchor="middle" y="271">${v}</text>`)
 series.forEach((line,j)=>{
   let pen=false,d=''
   for(const [u,v] of line){
    if(!Number.isFinite(v)){pen=false;continue}
    d+=(pen?'L':'M')+x(u).toFixed(2)+' '+y(v).toFixed(2)
    pen=true
   }
   if(!d)return
   if(area&&!j)svg+=`<path d="${d}V244H46Z" fill="url(#fill)"/>`
   svg+=`<path d="${d}" stroke="${palette[j]}" stroke-linejoin="round" stroke-width="${j?2.7:3.4}" fill="none" ${j%2?'stroke-dasharray="7 5"':''}/>`
 })
 if(at){
   let X=x(at[0]),Y=y(at[1]),center=Math.min(530,Math.max(57,X))
   svg+=`<path d="M${X} 18V244" stroke="var(--muted)" stroke-dasharray="3 3"/><circle cx="${X}" cy="${Y}" r="6" fill="#1474ed" stroke="white" stroke-width="2"/><g transform="translate(${center} ${Math.max(0,Y-46)})"><rect x="-47" width="94" height="30" rx="7" fill="#112b4a"/><text y="21" text-anchor="middle" font-weight="700" fill="white">${at[2]}</text></g>`
 }
 return `<svg viewBox="0 0 600 286" role="img" aria-label="${desc}" class="plot">${svg}</svg>`
}
export const legend=names=>'<div class="legend">'+names.map((v,i)=>`<span><i style="border-color:${palette[i]}"></i>${v}</span>`).join('')+'</div>'
