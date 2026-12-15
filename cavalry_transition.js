// One continuous formation on the incoming scene. No second outbound pass.
const key='expedition.crossing'
const sheet=new Image()
sheet.src=new URL('./concepts/command/godot/cavalry_blue.png',import.meta.url).href
const quiet=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
let leaving=false
addEventListener('pageshow',()=>{leaving=false})
export function triggerCavalryNavigate(targetUrl){
 if(leaving)return
 leaving=true
 try{sessionStorage.setItem(key,JSON.stringify([new URL(targetUrl,location.href).href,Date.now()]))}catch{}
 location.assign(targetUrl)
}
export function playCavalryRevealIfPending({hostEl=document.body}={}){
 try{
  const [url,ts]=JSON.parse(sessionStorage.getItem(key)||'[]')
  sessionStorage.removeItem(key)
  if(url!==location.href||Date.now()-ts>10000||quiet())return false
 }catch{return false}
 ride(hostEl)
 return true
}
function ride(host){
 const canvas=document.createElement('canvas')
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:999;view-transition-name:horsemen'
 const w=host.clientWidth,h=host.clientHeight,d=Math.min(devicePixelRatio,2)
 canvas.width=w*d;canvas.height=h*d
 const ctx=canvas.getContext('2d')
 ctx.scale(d,d)
 host.append(canvas)
 const riders=Array.from({length:16},(_,i)=>{
   const row=Math.floor(i/4)
   return [.46+row*.036,(i%4)*.148+Math.abs(row-1)*.062,.153+row*.006]
 })
 let start
 function frame(t){
  start??=t
  const p=(t-start)/1300
  if(p>=1||!sheet.naturalWidth){canvas.remove();return}
  ctx.clearRect(0,0,w,h)
  for(const [i,[y,lag,size]] of riders.entries()){
   const x=w*(1.86*p-.16-lag),s=w*size,foot=h*y
   const col=Math.floor(p*25+i*2.7)%8
   ctx.fillStyle='#321f1944'
   ctx.beginPath();ctx.ellipse(x,foot,s*.31,s*.044,0,0,Math.PI*2);ctx.fill()
   ctx.drawImage(sheet,col*160,160,160,160,x-s*.5,foot-s*.89,s,s)
  }
  requestAnimationFrame(frame)
 }
 sheet.decode().then(()=>requestAnimationFrame(frame),()=>canvas.remove())
}
export function playCavalryInPageWipe({hostEl=document.body,onMidpoint}={}){
 if(!quiet())ride(hostEl)
 if(!quiet()&&document.startViewTransition)document.startViewTransition(onMidpoint)
 else onMidpoint?.()
}
