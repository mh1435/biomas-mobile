import { art, roster } from './frames.js'
import { sprite } from './sprites.js'

const atlas = new Image()
atlas.src = new URL('./atlas.png', import.meta.url).href
const flash = document.createElement('canvas')
flash.width = flash.height = 128
const mask = flash.getContext('2d')
mask.imageSmoothingEnabled = false

export function paint(ctx,group,pose,x,y,w,flip=false,flashWhite=false,h=w) {
  if (!atlas.naturalWidth) return false
  const frames = art[group]
  const [u,v,s] = frames[Math.floor(pose)%frames.length]
  x=Math.round(x); y=Math.round(y)
  if (flip) {ctx.save();ctx.translate(x+w,0);ctx.scale(-1,1);x=0}
  if(flashWhite){
    mask.clearRect(0,0,s,s)
    mask.drawImage(atlas,u,v,s,s,0,0,s,s)
    mask.globalCompositeOperation='source-in'
    mask.fillStyle='#fff'
    mask.fillRect(0,0,s,s)
    mask.globalCompositeOperation='source-over'
    ctx.drawImage(flash,0,0,s,s,x,y,w,h)
  }else ctx.drawImage(atlas,u,v,s,s,x,y,w,h)
  if(flip)ctx.restore()
  return true
}
export function drawUnit(c,e,id,pose,size){
  let n=[0,1,2,3,5,4,6,6][pose]
  if(e.boss){
    const rest=e.stun||e.finisher||e.dead
    const action=e.active||e.burst
    if(rest)n=5
    else if(id===16)n=e.y<288?2:action?1:pose===2?4:e.bay?3:0
    else if(id===17)n=action?3:pose===2?1:e.shield?2:0
    else if(id===18)n=action?2:e.shield?1:pose===2?3:0
    else if(id===19)n=action?1+e.cycle%2:pose===2?4:0
    else n=action?2:pose===2?1:e.flash?4:e.step%2<1?0:3
  }
  const x=e.x-size/2,y=e.y-Math.round(size*(e.boss ? .96 : .94))
  if(!e.dead&&e.id!==4&&e.id!==9&&e.y===288){
    c.fillStyle='#0607119e'
    c.fillRect(Math.round(e.x-size*.36),e.y-2,Math.round(size*.72),3)
    c.fillRect(Math.round(e.x-size*.23),e.y-3,Math.round(size*.46),5)
  }
  const walking=!e.boss&&e.moving&&pose<2
  if(walking)n=Math.floor(e.step*1.7)%6
  if(!paint(c,walking?roster[id]+'/cycle':roster[id],n,x,y,size,e.dir<0,e.flash>0))
    sprite(c,'unit'+id,pose,x,y,e.dir<0,size)
}
export function drawHost(c,p,t){
  if(!atlas.naturalWidth)return false
  let group='hero/breath',n=Math.floor(t*6)%6
  if(Math.abs(p.vx)>5){group='hero/sprint';n=Math.floor(t*14)%6}
  if(!p.grounded){group='hero/jump';n=p.wall&&p.hasWallCling?5:p.vy < -55?1:p.vy<55?2:3}
  if(p.roll){group='hero/dodge';n=Math.min(3,Math.floor((.26-p.roll)*15.38))}
  if(p.diving){group='hero/dodge';n=4}
  if(p.mantle){group='hero/action';n=p.mantle>.12?0:1}
  if(p.combat.lunge){group='hero/action';n=2}
  if(p.stun||p.flash){group='hero/action';n=4}
  const a=p.combat.attack,g=p.g
  if(a&&p.grounded&&!p.stun&&!p.roll&&!p.flash){
    group='hero/strike'
    n=a.phase==='anticipation'?Math.min(1,Math.floor(a.age*2/a.spec.windup)):a.phase==='active'?(a.age-a.spec.windup<.04?2:3):a.phase==='overshoot'?4:5
  }
  compose(g,p,group,n,a,p.combat.block,p.roll)
  if(p.flash||p.limbs.berserk){
    g.globalCompositeOperation='source-atop'
    g.fillStyle=p.flash?'#ffffff':'#ff00258a'
    g.fillRect(0,0,128,128);g.globalCompositeOperation='source-over'
  }
  if(p.grounded){
    c.fillStyle='#030713ae'
    c.fillRect(Math.round(p.x)-16,Math.round(p.y)-1,32,3)
    c.fillRect(Math.round(p.x)-11,Math.round(p.y)-2,22,4)
  }
  c.save()
  c.translate(Math.round(p.x),Math.round(p.y))
  c.scale(p.face,1)
  if(p.roll&&p.roll<.24){
    for(let i=3;i>0;i--){
      c.globalAlpha=(4-i)*.095
      c.drawImage(p.sprite,-52-i*8,-74,104,104)
    }
    c.globalAlpha=1
  }
  if(p.iframes&&!p.flash&&Math.floor(t*24)%2)c.globalAlpha=.6
  c.drawImage(p.sprite,-52,-74,104,104)
  if(p.limbs.berserk)paint(c,'fx/arc',t*12,-28,-44,56)
  c.restore()
  return true
}

function compose(g,p,group,n,a,block,rolling){
  const slots=p.limbs.slots
  g.clearRect(0,0,128,128)
  const legs=slots.legs.id,body=slots.torso.id
  const pose=group==='hero/strike'?n:-1
  const offset=pose>=0?[-4,0,6,8,5,2][pose]:group==='hero/sprint'?6:0
  const lift=pose>=0?[3,1,3,3,5,2][pose]:0
  // Each leg set is redrawn on the pose skeleton. The head sits over the
  // chest graft so a large shoulder cannot hide the face or its glowing eye.
  const skin=legs==='baseLegs'||legs==='stump'?group:group+'/'+legs
  const rear=a?.key==='leftArm'||block==='leftArm'?'rightArm':'leftArm'
  if(!rolling){
    const id=slots[rear].id
    if(id!=='baseArm'&&id!=='stump')paint(g,'arms/'+id,0,13+offset,33+lift,50,true)
  }
  paint(g,skin,n,32,32,64)
  if(!rolling){
    if(body!=='baseTorso'&&body!=='stump')paint(g,'torso/'+body,slots.torso.rot>60?0:slots.torso.rot>30?1:2,46+offset,45+lift,38)
    const key=rear==='leftArm'?'rightArm':'leftArm',id=slots[key].id
    if(id==='stump'){g.fillStyle='#ff1744';g.fillRect(72+offset,62+lift,4,8)}
    if(id!=='baseArm'&&id!=='stump'){
      const phase=a?.key===key?({anticipation:1,active:3,overshoot:4,recovery:5})[a.phase]:block===key?3:0
      paint(g,'arms/'+id,phase,60+offset,36+lift,53)
    }
    if(body!=='baseTorso'||id!=='baseArm')paint(g,group+'/visor',n,32,32,64)
  }
}
const portrait=document.createElement('canvas')
portrait.width=portrait.height=128
const pose=portrait.getContext('2d')
pose.imageSmoothingEnabled=false
export function hostPortrait(c,p,x,y,time){
  if(!atlas.naturalWidth)return
  compose(pose,p,'hero/breath',Math.floor(time*6)%6,null,null,false)
  c.drawImage(portrait,16,16,96,96,x,y,128,128)
}
