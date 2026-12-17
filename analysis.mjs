// Records are chronological. Gaps break continuity and cannot be used as negative examples.
export function parseTable(text){
 if(text.length>5000000)throw Error('Use a CSV smaller than 5 MB.')
 const rows=[]
 let field='',quoted=false,row=[]
 text=text.replace(/^\uFEFF/,'')+'\n'
 for(let i=0;i<text.length;i++){
  const c=text[i]
  if(c==='"'){
   if(quoted&&text[i+1]==='"'){field+='"';i++}
   else quoted=!quoted
  }else if(!quoted&&(c===','||c==='\n')){
   row.push(field.trim());field=''
   if(row.length>120)throw Error('Limit the file to 120 columns.')
   if(c==='\n'){if(row.some(Boolean))rows.push(row);row=[]}
  }else field+=c
 }
 if(quoted||rows.length<2)throw Error('Check CSV quotes, column names and rows.')
 const head=rows.shift()
 if(head.includes('')||new Set(head).size!==head.length||rows.some(r=>r.length!==head.length))throw Error('Use unique headers and equal column counts.')
 return {head,rows}
}
export function analyze({rows},map){
 const records=[],values=[]
 let invalid=0,order=0,prior=-Infinity,breaks=0
 const read=x=>x===''?NaN:Number(x)
 for(const r of rows){
  const time=r[map.time]
  const ts=/^\d\d:\d\d$/.test(time)?Date.parse('2000-01-01T'+time+'Z'):/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(time)?Date.parse(time):NaN
  const actual=read(r[map.actual]),expected=read(r[map.expected]),label=read(r[map.label])
  if(Number.isFinite(actual)&&actual>=0)values.push(actual)
  if(Number.isFinite(ts)&&ts<=prior)order++
  if(!Number.isFinite(ts)||!Number.isFinite(actual)||!Number.isFinite(expected)||actual<0||expected<=0){invalid++;continue}
  if(prior>-Infinity && ts-prior!==300000 && Math.floor(prior/86400000)===Math.floor(ts/86400000))breaks++
  prior=ts
  records.push({day:Math.floor(ts/86400000),minute:ts/60000,actual,expected,y:label})
 }
 const bins=Array(10).fill(0)
 const max=values.reduce((a,b)=>Math.max(a,b),0)
 for(const x of values)bins[Math.min(9,Math.floor(10*x/(max||1)))]++
 return {values,records,order,invalid,breaks,bins,max,mean:values.reduce((a,b)=>a+b,0)/values.length}
}
export function features(records){
 return records.map(({day,minute,actual,expected,y},i)=>{
  const prev=records[i-1]
  const lag=prev&&prev.day===day&&minute-prev.minute===5?1-prev.actual/prev.expected:0
  return {day,minute,x:[1,10*(1-actual/expected),10*lag],actual,expected,y}
 })
}
export function splitRecords(rows){
 const days=[...new Set(rows.map(x=>x.day))]
 if(days.length<3||rows.some((x,i)=>![0,1].includes(x.y)||(i&&x.minute<=rows[i-1].minute)))throw Error('Training requires increasing UTC timestamps, at least three days, and binary labels.')
 const cut=days[Math.floor(days.length*2/3)]
 const sets=[rows.filter(x=>x.day<cut),rows.filter(x=>x.day>=cut)]
 if(sets.some(set=>new Set(set.map(x=>x.y)).size<2))throw Error('Both periods need normal and affected examples.')
 return sets.map(features)
}
