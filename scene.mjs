import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'

// Coordinates in metres. Columns run across X and row numbers increase toward +Z.
export function mount(host,pick,hero=false){
 const scene=new T.Scene(), camera=new T.OrthographicCamera(-7,7,6,-6,.1,100)
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power',preserveDrawingBuffer:true})
 renderer.setPixelRatio(Math.min(1.75,devicePixelRatio))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const canvas=renderer.domElement
 host.append(canvas)
 const controls=new OrbitControls(camera,canvas)
 controls.minZoom=.6;controls.maxZoom=4;controls.maxPolarAngle=Math.PI*.497
 controls.enabled=!hero
 const sun=new T.DirectionalLight(0xffeed8,2.2)
 sun.castShadow=true
 sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-10,right:10,bottom:-10,top:10,near:1,far:55})
 sun.shadow.normalBias=.012
 scene.add(sun,new T.HemisphereLight(0xf2f8ff,0x73899a,1.95))
 const cube=new T.BoxGeometry(), materials=new Map(), modules=[], wires=new T.Group()
 scene.add(wires)
 const mat=c=>{
  if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,metalness:.28,roughness:.48}))
  return materials.get(c)
 }
 function box(p,c,x,y,z,w,h,d){
  const m=new T.Mesh(cube,typeof c==='string'?mat(c):c)
  m.position.set(x,y,z);m.scale.set(w,h,d)
  m.receiveShadow=true;m.castShadow=true;p.add(m);return m
 }
 function wire(p,color,pts,width=.018){
  const curve=new T.CatmullRomCurve3(pts.map(x=>new T.Vector3(...x)))
  p.add(new T.Mesh(new T.TubeGeometry(curve,16,width,5,false),mat(color)))
 }
 function surface(){
  const t=document.createElement('canvas');t.width=384;t.height=768
  const g=t.getContext('2d')
  g.fillStyle='#b2c9ea';g.fillRect(0,0,384,768)
  for(let y=0;y<12;y++)for(let x=0;x<6;x++){
   g.fillStyle=['#243e70','#233d71','#1f396c','#203566'][(x*7+y*3)%4]
   g.beginPath();g.roundRect(64*x+1,64*y+1,62,62,5);g.fill()
  }
  g.fillStyle='#b7cbea68'
  for(let i=8;i<384;i+=16)g.fillRect(i,0,1.1,768)
  const sheen=g.createLinearGradient(0,0,384,768)
  sheen.addColorStop(0,'#a0c7ff55');sheen.addColorStop(.57,'#5782c809');sheen.addColorStop(1,'#07173322')
  g.fillStyle=sheen;g.fillRect(0,0,384,768)
  const texture=new T.CanvasTexture(t);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  return texture
 }
 const texture=surface(), metal='#91a5b5'
 const shadow=new T.Mesh(new T.PlaneGeometry(50,50),new T.ShadowMaterial({opacity:.32}))
 shadow.rotation.x=-Math.PI/2;scene.add(shadow)
 for(let r=0;r<4;r++){
  const row=new T.Group()
  row.position.set(0,1,(r-1.5)*2.44)
  row.rotation.x=.38;scene.add(row)
  for(const z of [-.6,.6]){
   box(row,metal,0,-.108,z,6.96,.09,.09)
   for(let c=-1;c<=1;c++){
    const x=2.8*c, h=.92-Math.sin(.38)*z, zz=row.position.z+z*Math.cos(.38)
    box(scene,metal,x,h/2,zz,.085,h,.085)
    box(scene,'#63707c',x,.055,zz,.36,.11,.32)
   }
  }
  for(let col=0;col<6;col++){
   const id=r*6+col,x=(col-2.5)*1.16
   const frame=box(row,'#c1d0da',x,-.016,0,1.13,.064,2.12)
   const glass=box(row,new T.MeshStandardMaterial({map:texture,roughness:.24,metalness:.12}),x,.024,0,1.097,.018,2.08)
   const junction=box(row,'#18232d',x,-.078,-.2,.24,.08,.15)
   const border=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.13,.065,2.12)),new T.LineBasicMaterial({color:0xffffff}))
   border.position.copy(frame.position);row.add(border)
   const flag=box(row,'#ff8424',x,.055,.87,.32,.025,.06)
   wire(row,'#202631',[[x,-.08,-.2],[x+.32,-.26,-.26],[x+.54,-.12,-.6]])
   modules.push({glass,frame,junction,border,flag,id})
   for(const piece of [glass,frame,flag])piece.userData.id=id
  }
  const z=row.position.z
  wire(wires,'#f98a29',[[-3.24,1.56,z-1],[3.4,1.56,z-1],[3.85,.27,z],[4,.25,1],[4,1,2]],.035)
 }
 // Inverter, edge enclosure and weather mast
 for(const z of [2,-2]){
  box(scene,metal,4,1.22,z,.085,2.44,.085)
  box(scene,metal,4,.08,z,.4,.16,.4)
 }
 box(scene,'#e5e8e9',4,1.56,2,.7,1.04,.36)
 box(scene,'#243755',4,1.76,2.19,.48,.23,.03)
 box(scene,'#06bc96',4,1.76,2.21,.2,.045,.012)
 box(scene,'#dee6ec',4,1.47,-2,.51,.54,.36)
 box(scene,'#e6edf4',4,2.44,-2,1,.065,.085)
 for(let j=0;j<5;j++)box(scene,'#eff6ff',4.38,2.56+j*.058,-2,.24,.03,.22)
 box(scene,'#235796',3.67,2.56,-2,.33,.06,.32).rotation.x=.38
 wire(scene,'#263543',[[4,1.1,2],[4,.12,1.6],[4,.12,-1.6],[4,1.36,-2]])
 const ray=new T.Raycaster()
 let frameId,disposed=false,last,motion
 const draw=()=>{
   if(!disposed&&!frameId)frameId=requestAnimationFrame(()=>{frameId=0;renderer.render(scene,camera)})
 }
 const resize=()=>{
  const w=host.clientWidth,h=host.clientHeight
  if(!w||!h)return
  const a=w/h,b=Math.max(hero?4.36:(camera.position.y>16?5.8:4.68),(hero?6.4:6.12)/a)
  Object.assign(camera,{left:-a*b,right:a*b,top:b,bottom:-b})
  camera.updateProjectionMatrix();renderer.setSize(w,h,false);draw()
 }
 const observer=new ResizeObserver(resize)
 observer.observe(host)
 controls.addEventListener('change',draw)
 function orient(view){
  const positions={iso:hero?[8,6.3,12]:[8,8.2,12],top:[0,18,.01],front:[0,2,17],side:[17,2,0]}
  cancelAnimationFrame(motion)
  const end=new T.Vector3(...positions[view]), start=camera.position.clone()
  const origin=controls.target.clone(),target=new T.Vector3(.2,.8,0)
  const zoom=camera.zoom, now=performance.now()
  const duration=!start.length() || matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 245
  function animate(time){
    const t=duration?Math.max(0,Math.min(1,(time-now)/duration)):1
    const f=t*t*(3-2*t)
    camera.position.lerpVectors(start,end,f)
    controls.target.lerpVectors(origin,target,f);camera.zoom=zoom+(1-zoom)*f
    controls.update();resize()
    if(t<1)motion=requestAnimationFrame(animate)
  }
  animate(now)
 }
 orient('iso')
 function hit(e){
  const b=canvas.getBoundingClientRect()
  ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},camera)
  return ray.intersectObjects(modules.flatMap(m=>[m.glass,m.frame,m.flag]),false)[0]?.object.userData.id
 }
 canvas.onpointerdown=e=>{last=[e.clientX,e.clientY]}
 canvas.onpointerup=e=>{
  if(last&&Math.hypot(last[0]-e.clientX,last[1]-e.clientY)<5){const id=hit(e);if(id!=null)pick(id)}
 }
 canvas.onpointermove=e=>{canvas.style.cursor=hit(e)!=null?'pointer':hero?'default':'grab'}
 canvas.addEventListener('webglcontextlost',()=>host.dispatchEvent(new Event('fallback')),{once:true})
 return {orient,update(row,selected,layer,explode,angle){
  const a=(angle??(row.t-6)*15)*Math.PI/180
  sun.position.set(-14*Math.cos(a),Math.max(.5,16*Math.sin(a)),7)
  sun.intensity=1.1+1.5*Math.sin(a)
  wires.visible=layer==='connections'
  for(const {id,glass,frame,border,junction,flag} of modules){
   const active=row.affected.includes(id),chosen=selected===id
   const v=glass.material
   const level=row.expected>1e-7?row.modules[id]*24/row.expected:0
   v.color.set(row.missing?'#797f86':active&&layer==='faults'?'#ff9c31':'#ffffff')
   v.emissive.set('#000000')
   if(layer==='faults' && active)v.emissive.set('#da7610')
   if(layer==='power'&&!row.missing)v.emissive.setHSL(.055+.45*Math.max(0,Math.min(1,level)),.85,.23)
   if(chosen)v.emissive.add(new T.Color('#45494f'))
   frame.material=mat(chosen?'#36deff':active&&layer==='faults'?'#ffac35':'#c1d0da')
   glass.position.y=explode?.54:.024
   junction.position.y=explode?-.48:-.078
   flag.position.y=glass.position.y+.03
   flag.visible=active && layer==='faults'
   border.position.y=glass.position.y; border.visible=chosen
  }
  draw()
 },dispose(){
  disposed=true;cancelAnimationFrame(motion);cancelAnimationFrame(frameId);observer.disconnect();controls.dispose()
  scene.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})
  texture.dispose();sun.shadow.dispose();renderer.dispose();canvas.remove()
 }}
}
