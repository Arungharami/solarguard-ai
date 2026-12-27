import {moduleId} from './model.mjs'
import {twin} from './views.mjs'
export const homeCamera={angle:26,tilt:35,zoom:1,flat:false,thermal:false}
const round=n=>Math.round(n*100)/100
// Orthographic camera. Coordinates in metres, +y away from the viewer, +z up.
export function scene(r,selection,cam,scenario){
 if(cam.flat)return twin(r,selection,false)
 const a=cam.angle*Math.PI/180, t=cam.tilt*Math.PI/180
 const ca=Math.cos(a),sa=Math.sin(a),ct=Math.cos(t),st=Math.sin(t)
 const k=cam.zoom* Math.min(55,710/(10*Math.abs(ca)+9*Math.abs(sa)),360/((10*Math.abs(sa)+9*Math.abs(ca))*st+1.35*ct))
 const sun=(r.t-6)*Math.PI/12
 const pt=(x,y,z=0)=>[round(389+k*(x*ca+y*sa)),round(190+k*((x*sa-y*ca)*st-(z-.65)*ct))]
 const path=(pts,attrs)=>`<path d="M${pts.map(p=>pt(...p)).join('L')}" ${attrs}/>`
 const strip=(pts,col,w=1,more='')=>path(pts,`stroke="${col}" stroke-width="${w}" fill="none" ${more}`)
 const quad=(pts,col,edge='none')=>path([...pts,pts[0]],`fill="${col}" stroke="${edge}" stroke-width=".9"`)
 let ground='',structure='',faces=[],tag=''
 for(let i=-18;i<=18;i++)ground+=strip([[-22,i],[22,i]],'#80caed',.6)+strip([[i,-22],[i,22]],'#80caed',.6)
 const inverter=[5.38,-1.8,.38]
 for(let j=0;j<4;j++){
   const y=3.24-j*2.16
   const circuit=[[4.13,y,.21],[4.83,y,.21],[4.83,-1.8,.21],inverter]
   structure+=strip(circuit,'#387393',2.5)+strip(circuit,'#46e2d2',1.6,'class="flow" stroke-dasharray="5 11"')
   for(let u of [-1,1]){
    const h=.69+u*.24
    for(let x of [-4,-2,0,2,4]){
     structure+=strip([[x,y+u*.66,0],[x,y+u*.66,h]],'#809bb2',2.7)
     structure+=strip([[x,y+u*.66,0],[x,y-u*.66,1.38-h]],'#557998',1.45)
    }
    structure+=strip([[-4.25,y+u*.66,h],[4.25,y+u*.66,h]],'#b3cddd',2.6)
   }
   for(let i=0;i<6;i++){
     const id=6*j+i,x=(i-2.5)*1.45,hot=r.affected.includes(id),picked=id===selection
     const corners=[[x-.69,y+.92,1.12],[x+.69,y+.92,1.12],[x+.69,y-.92,.44],[x-.69,y-.92,.44]]
     const [A,B,C,D]=corners, [ax,ay]=pt(...A),[bx,by]=pt(...B),[dx,dy]=pt(...D)
     const shadow=corners.map(([X,Y,Z])=>[X-Z*Math.cos(sun)*.85,Y+.38*Z,0])
     ground+=quad(shadow,'#030f22')
     const fill=cam.thermal?'hsl('+Math.max(0,220-(r.temp-25)*5)+',75%,46%)':hot?'url(#shadeCell)':'url(#blueCell)'
     const label=moduleId(id)+' · '+Math.round(r.modules[id]*1000)+' W'
     let panel=`<g data-id="${id}" role="button" tabindex="0" aria-pressed="${picked}" aria-label="${label}, ${hot?'affected':'normal'}"><title>${label}</title>`
     for(let f=0;f<4;f++){
      const p=corners[f],q=corners[(f+1)%4]
      panel+=quad([p,q,[q[0],q[1],q[2]-.09],[p[0],p[1],p[2]-.09]],f%2?'#647da0':'#a9bbcf')
     }
     panel+=`<g transform="matrix(${(bx-ax)/84} ${(by-ay)/84} ${(dx-ax)/120} ${(dy-ay)/120} ${ax} ${ay})">
       <rect width="84" height="120" fill="${fill}"/><rect width="84" height="120" fill="url(#wafer)"/>
       <rect width="84" height="120" fill="url(#reflection)"/>
       ${scenario==='dust'&&hot?'<rect width="84" height="120" fill="url(#dust)"/>':''}
       <rect class="rim" width="84" height="120" fill="none" stroke="${picked?'#fff':hot?'#ffd291':'#bcd6fa'}" stroke-width="${picked?4:1.55}"/>
       </g></g>`
     faces.push([x*sa-y*ca,panel])
     if(picked){
       const [X,Y]=pt(x,y,.82),v=Y<84?1:-1
       tag=`<g pointer-events="none" transform="translate(${X} ${Y})"><path d="M0 0v${v*48}" stroke="white" stroke-width="1.5"/><circle r="5" fill="#ffaf36" stroke="white" stroke-width="2"/>
       <rect x="-74" y="${v*48-16}" width="148" height="32" rx="7" fill="white"/><text text-anchor="middle" y="${v*48+5}" font-weight="700" font-size="15" fill="#102444">${label}</text></g>`
     }
   }
 }
 const [ix,iy]=pt(...inverter),[sx,sy]=pt(-4.96,1,1.45)
 const solarX=40+690*(r.t-6)/12,solarY=64-43*Math.sin(sun)
 const solar=`<g aria-label="Illustrative sun path"><circle cx="${solarX}" cy="${solarY}" r="17" fill="#ffb94c" opacity=".14"/><circle cx="${solarX}" cy="${solarY}" r="8" fill="#ffcb66"/></g>`
 const clouds=scenario==='cloud'&&r.active?`<g transform="translate(${70+(r.t-6)*43} 60)" fill="#bce8ff" opacity=".48"><ellipse rx="55" ry="13"/><circle cx="-15" cy="-10" r="21"/><circle cx="12" cy="-7" r="16"/></g>`:''
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 778 384" aria-label="Simulated array. Choose a module to inspect.">
 <defs>
 <linearGradient id="blueCell" x2="1" y2=".85"><stop stop-color="#2463b5"/><stop offset=".52" stop-color="#153787"/><stop offset="1" stop-color="#246ed1"/></linearGradient>
 <linearGradient id="shadeCell" x2=".5" y2="1"><stop stop-color="#ffbe53"/><stop offset="1" stop-color="#d86518"/></linearGradient>
 <linearGradient id="reflection" x2=".82" y2="1"><stop stop-color="#fff" stop-opacity=".19"/><stop offset=".53" stop-color="#fff" stop-opacity="0"/><stop offset=".54" stop-color="white" stop-opacity=".08"/><stop offset="1" stop-color="#040c2e" stop-opacity=".06"/></linearGradient>
 <pattern id="wafer" width="14" height="12" patternUnits="userSpaceOnUse"><path d="M0 12V0H14" stroke="#e5f5ff" stroke-width="1.25" opacity=".84" fill="none"/><path d="M4 0v12m5-12v12" stroke="#e1f4fe" opacity=".42" stroke-width=".5"/><path d="M0 2L2 0H0Z" fill="white"/></pattern>
 <pattern id="dust" width="11" height="13" patternUnits="userSpaceOnUse"><circle r="2" cx="4" cy="5" fill="#754316"/></pattern>
 </defs><g opacity=".27">${ground}</g>${structure}
 ${strip([[-4.96,1,0],[-4.96,1,1.45]],'#bcdaef',3)}
 <g transform="translate(${sx} ${sy})"><ellipse rx="11" ry="6" fill="#9fc6df"/><circle cy="-5" r="6" fill="#55ead5"/><text text-anchor="middle" y="-19" fill="#bffef9" font-size="14">POA</text></g>
 <g transform="translate(${ix} ${iy})"><rect x="-13" y="-20" width="26" height="35" rx="4" fill="#d2e3f9"/><path d="M-7 -10H7" stroke="#154574" stroke-width="6"/><circle cy="5" r="3" fill="#008974"/><text y="35" fill="#ccedff" font-size="14" text-anchor="middle">INV</text></g>
 ${faces.sort((x,y)=>x[0]-y[0]).map(x=>x[1]).join('')}${solar}${clouds}${tag}</svg>`
}
