export const $=s=>document.querySelector(s)
export const on=(id,event,f)=>document.getElementById(id)?.addEventListener(event,f)
export const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const option=(k,label,selected=false)=>`<option value="${esc(k)}" ${selected?'selected':''}>${esc(label)}</option>`
export const num=(n,d=2)=>n==null||!Number.isFinite(n)?'—':n.toFixed(d)
export const money=n=>n==null?'—':n.toLocaleString('en-US',{style:'currency',currency:'USD'})
let toastTimer
export function notify(msg){
 clearTimeout(toastTimer);$('#toast').textContent=msg
 toastTimer=setTimeout(()=>$('#toast').textContent='',3200)
}
export function download(name,content,type='application/json'){
 const url=URL.createObjectURL(new Blob([content],{type}))
 const a=document.createElement('a');a.href=url;a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(url),2000)
}
