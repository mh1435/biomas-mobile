import { ObjectPool } from './pool.js'
import { paint } from './art.js'
import { parts, artKey } from './parts.js'
import { ACID, DANGER, ELEC, WARN, NECROTIC, RALLY } from './constants.js'

// World-space effects share the combat clock so hitstop freezes the impact frame.
const trails=new ObjectPool(96,()=>({}))
const motes=new ObjectPool(384,()=>({}))
const life={strike:.21,Burst:.105,chain:.2,parry:.32,block:.17,hit:.23,step:.16,
  roll:.27,jump:.26,land:.22,slam:.39,guard:.34,heal:.41,rip:.48,cloud:.56,break:.3}
const accents={
  baseArm:'#ff6979',baseLegs:'#9de7ef',baseTorso:'#ff3258',boneBlade:'#ffe9ca',
  mutantLegs:'#ce49ff',guardTorso:'#87ebff',mutantTorso:'#ff2956',droidLegs:'#ffac37'
}
const white='#fff6ea'
function flecks(id,x,y,dir,n,color,speed,up){
  for(let i=0;i<n;i++){
    const m=motes.acquire()
    if(!m)return
    const a=Math.random()*6.283,v=(.35+Math.random()*.7)*speed
    m.x=x;m.y=y
    m.vx=v*(Math.cos(a)+dir*.65);m.vy=v*(Math.sin(a)-up)
    m.life=m.span=.13+Math.random()*.29
    m.tint=i%4?color:white
    m.gravity=id==='sporeCarapaceTorso'?-96:id==='mutantLegs'||id==='mutantArm'?-24:340
    m.shape=id==='sporeCarapaceTorso'||id==='acidTentacle'?1:id==='boneBlade'||id==='droidLegs'?2:0
  }
}
// For a chain or a rip, tx/ty is the end of the tether. For strikes, reach
// has already been shortened by any solid obstacle in the attack path.
export function pulse(id,event,x,y,dir=1,reach=0,mode='',tx=0,ty=0){
  const a=trails.acquire()
  if(!a)return
  a.id=id;a.event=event;a.x=x;a.y=y;a.dir=dir||1;a.reach=reach;a.mode=mode
  a.tx=tx;a.ty=ty
  a.life=a.span=life[mode]||life[event]
  a.tint=event==='heal'&&mode==='rally'?RALLY:accents[id]||parts[id][1]
  const foot=event==='step'||event==='jump'||event==='land'||event==='roll'
  const strike=event==='strike',small=event==='step',big=event==='rip'||event==='slam'||event==='parry'
  const dx=strike?Math.min(mode==='Burst'?30:50,reach*.72)*dir:0
  flecks(id,x+dx,y,foot?-dir:strike?dir:0,small?3:big?23:foot?6:9,a.tint,small?34:big?110:74,(foot||big) ? .94 : .43)
}
export function tickImpacts(dt){
  for(let i=trails.count-1;i>=0;i--){
    const a=trails.items[i]
    if((a.life-=dt)<=0)trails.release(a)
  }
  for(let i=motes.count-1;i>=0;i--){
    const m=motes.items[i]
    if((m.life-=dt)<=0){motes.release(m);continue}
    m.x+=dt*m.vx;m.y+=dt*m.vy;m.vy+=m.gravity*dt
  }
}
export function clearImpacts(){trails.reset();motes.reset()}

function dot(c,x,y,w,h,t){
  c.fillStyle=t
  c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
}
function ring(c,rx,ry,t,w=2){
  for(let i=0;i<60;i++){
    const a=i*Math.PI/30
    dot(c,Math.cos(a)*rx,Math.sin(a)*ry,w,2,t)
  }
}
function bolt(c,x,y,f){
  const len=Math.max(2,Math.ceil(Math.hypot(x,y)))
  for(let i=0;i<=len;i++){
    const u=i/len,v=Math.sin(u*Math.PI)
    const jitter=(Math.sin(i*.37+f*7)*4+Math.sin(i*.95+f)*2)*v
    const dx=u*x-y/len*jitter,dy=u*y+x/len*jitter
    dot(c,dx-1,dy-1,3,4,ELEC)
    dot(c,dx,dy,2,2,white)
  }
}
function strike(c,a,t,f){
  const {id,reach:r,mode,tint}=a
  if(r<2)return
  if(id==='acidTentacle'){
    const len=r*(1-Math.max(0,t-.45)*1.62)
    for(let i=0;i<len;i+=2){
      const y=Math.sin(i*.086+8*t)*Math.sin(i/len*Math.PI)*9
      dot(c,i,y-2,4,6,'#420f66');dot(c,i,y-1,3,2,ACID)
      if(i%14===0)dot(c,i,y-5,2,5,'#e3ff70')
    }
    paint(c,'fx/acidDrop',f,len-12,-12,24)
  }else if(id==='mutantArm'){
    for(let k=-1;k<=1;k++)for(let i=0;i<r;i+=2){
      const u=i/r,y=k*8+(u*u-.42)*28-9*t
      dot(c,i,y-2,3,5,NECROTIC)
      dot(c,i,y,2,1,white)
    }
  }else if(id==='guardArm'&&mode==='Burst'){
    paint(c,'fx/muzzleFlash',f,19,-18,42,false,false,34)
    dot(c,26,-2,19*(1-t),3,'#ffec92')
  }else if(id==='droidArm'){
    const w=r*(1-t*.27)
    for(let i=-1;i<2;i++)dot(c,7,i*6,w-9,2,i?ELEC:white)
    paint(c,'fx/shockRing',f,w-24,-38,46,false,false,76)
    paint(c,'fx/steam',f,4,-35,39)
  }else if(id==='teslaCoilArm'){
    paint(c,'fx/plasmaBolt',f,4,-22,54,false,false,44)
  }else if(id==='sawbladeArm'){
    const w=Math.min(r,46)
    paint(c,'fx/sawDisc',f,r-w,-w/2,w)
    paint(c,'fx/crimson_vortex',f,r-w-9,-w/2-9,w+18)
  }else{
    const key=id==='boneBlade'?mode==='Step'?'white_light':mode==='Cross'?'white_wide':'white_heavy':
      id==='guardArm'?'cyan_wide':mode==='Crush'?'crimson_heavy':'crimson_light'
    const h=mode==='Heavy Cleave'?86:56
    paint(c,'fx/'+key,f,-4,-h*.55,r+12,false,false,h)
    for(let i=0;i<20;i++){
      const u=i*.1-1
      dot(c,r*(1-.48*u*u)-t*9,u*h*.4*(mode==='Cross'?-1:1),3+4*(1-u*u),2,i%5?tint:white)
    }
  }
}
function feet(c,a,t,f){
  const {id,tint,event}=a,slam=event==='slam',step=event==='step'
  const w=(slam?166:step?21:event==='roll'?62:42)*(.37+t*.63)
  if(slam)paint(c,'fx/crater',f,-49,-14,98,false,false,27)
  if(id==='mutantLegs'){
    for(let j=0;j<7;j++){
      const h=(slam?38:step?6:18)*(1-t)*(1+(j%2)*.4)
      for(let i=0;i<h;i++)dot(c,w*(j-3)/6-i*.32,-i,1+4*(1-i/h),2,i>h*.7?'#ffcfff':tint)
    }
  }else if(id==='droidLegs'){
    paint(c,'fx/dustRing',f,-w/2,-w*.22,w,false,false,w*.34)
    if(!step)for(const d of [-1,1])paint(c,'fx/steam',f,d*w*.34-15,-31,30)
    dot(c,-w/2,-2,w,2,WARN)
  }else if(id==='pistonStriderLegs'){
    ring(c,w/2,w*.1,ELEC)
    if(!step)for(const d of [-1,1])bolt(c,d*w*.5,-12,f)
  }else{
    paint(c,'fx/dustRing',f,-w/2,-w*.17,w,false,false,w*.27)
    if(slam)paint(c,'fx/cyan_slam',f,-60,-66,120,false,false,86)
  }
  if(event==='roll')for(let i=0;i<3;i++)dot(c,-7,-9-i*5,w*.8,1,tint)
}
function effect(c,a){
  const t=1-a.life/a.span,f=Math.min(5,Math.floor(t*6))
  const {x,y,id,event,tint,dir}=a
  c.save()
  c.translate(Math.round(x),Math.round(y))
  c.globalAlpha=Math.min(1,(1-t)*2.4)
  if(event==='chain')bolt(c,a.tx-x,a.ty-y,f)
  else if(event==='rip'){
    const u=t*(2-t),dx=(a.tx-x)*u,dy=(a.ty-y)*u-Math.sin(Math.PI*t)*42
    for(let j=0;j<18;j++)dot(c,dx*j/18,dy*j/18,2,2,j%2?DANGER:tint)
    c.translate(Math.round(dx),Math.round(dy))
    ring(c,19,19,tint)
    paint(c,artKey(id),0,-20,-20,40)
  }else if(event==='strike'){
    c.scale(dir,1)
    strike(c,a,t,f)
  }else if(event==='parry'||event==='block'){
    const w=event==='parry'?100:45
    paint(c,'fx/shockRing',f,-w/2,-w/2,w)
    paint(c,'fx/hitFlash',f,-23,-23,46)
  }else if(event==='heal'){
    for(let j=0;j<5;j++){
      const a=j*1.257+4*t,rx=Math.cos(a)*24*(1-t),ry=Math.sin(a)*18-14*t
      dot(c,rx-2,ry,5,1,tint);dot(c,rx,ry-2,1,5,tint)
    }
  }else if(event==='guard'||event==='hit'||event==='cloud'||event==='break'){
    if(id==='guardTorso'||event==='guard'){
      ring(c,22+10*t,25+14*t,tint,3)
      paint(c,'fx/shockRing',f,-31,-32,62)
    }else if(id==='sporeCarapaceTorso'){
      paint(c,'fx/spores',f,-66,-58,132,false,false,94)
      ring(c,65*t,38*t,ACID)
    }else if(id==='mutantTorso'){
      paint(c,'fx/crimson_vortex',f,-38,-38,76)
    }else paint(c,'fx/blood',f,-25,-23,50)
  }else{
    c.scale(dir,1)
    feet(c,a,t,f)
  }
  c.restore()
}
export function drawImpacts(c){
  for(let i=0;i<trails.count;i++)effect(c,trails.items[i])
  for(let i=0;i<motes.count;i++){
    const m=motes.items[i]
    c.globalAlpha=Math.min(1,m.life*7)
    if(m.shape===1){
      dot(c,m.x-1,m.y-1,4,4,m.tint);dot(c,m.x,m.y,2,2,'#142124')
    }else if(m.shape===2)dot(c,m.x,m.y,3,2,m.tint)
    else for(let j=0;j<3;j++)dot(c,m.x-j*m.vx*.014,m.y-j*m.vy*.014,j?1:2,2,m.tint)
  }
  c.globalAlpha=1
}
