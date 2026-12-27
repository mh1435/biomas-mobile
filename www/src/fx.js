import { ACID,ELEC,NECROTIC,DANGER,colors,ground } from './constants.js'
import { icon, text } from './sprites.js'
const halos=new Map()
for(const color of [...colors,ACID,ELEC,NECROTIC,DANGER]){
  if(halos.has(color))continue
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=64
  const c=sheet.getContext('2d')
  c.fillStyle=color
  for(let x=0;x<64;x++)for(let y=0;y<64;y++){
    c.globalAlpha=Math.max(0,1-Math.hypot(x-32,y-32)/32)**2*.74
    c.fillRect(x,y,1,1)
  }
  halos.set(color,sheet)
}
export function glow(c,x,y,r,color){
  c.drawImage(halos.get(color),Math.round(x-r),Math.round(y-r),r*2,r*2)
}
export function atmosphere(c,r,p){
  const t=r.time
  c.save();c.translate(r.cx,r.cy)
  if(r.skin!==10){
    c.globalAlpha=.35
    for(let i=0;i<5;i++)glow(c,((i*190+1900+t*9-p.x*.2)%950)-140,160+55*Math.sin(i+t*.5),159,r.color)
    c.globalAlpha=1
  }
  c.fillStyle=r.color
  for(let i=0;i<38;i++)c.fillRect(Math.floor((i*173+t*7)%640),Math.floor(290-(i*43+t*9)%246),i%3+1,1)
  c.restore()
  for(const pool of r.puddles)if(pool.charge)glow(c,pool.x,ground,32,ELEC)
  if(r.altar)glow(c,r.altar.x,ground-32,68,ACID)
  if(p.showTelegraphs)for(const e of r.enemies)if(e.cool<.5&&!e.dead)glow(c,e.x,e.y-16,40,DANGER)
  glow(c,p.x+p.face*5,p.y-25,12,ELEC)
  if(p.limbs.count('acidTentacle'))glow(c,p.x,p.y-14,22,ACID)
  for(const k in p.limbs.slots){
    const s=p.limbs.slots[k]
    if(s.rot&&s.rot<30)glow(c,p.x,p.y-15,28,NECROTIC)
  }
}
const split=document.createElement('canvas')
split.width=640
split.height=360
const layer=split.getContext('2d')
layer.imageSmoothingEnabled=false
export function post(c,p,t){
  const l=p.limbs
  if(l.glitch||l.inversion){
    layer.drawImage(c.canvas,0,0,640,360)
    c.save()
    c.globalCompositeOperation='lighter'
    c.globalAlpha=.24
    for(let dir=-1;dir<=1;dir+=2){
      layer.globalCompositeOperation='source-over'
      layer.drawImage(c.canvas,0,0,640,360)
      layer.globalCompositeOperation='multiply'
      layer.fillStyle=dir<0?'#ff0000':'#00ffff'
      layer.fillRect(0,0,640,360)
      c.drawImage(split,dir*4,0)
    }
    c.restore()
    c.fillStyle='#07031155'
    for(let y=0;y<360;y+=3)c.fillRect(0,y,640,1)
  }
  if(l.wobble||l.berserk){
    const color=l.wobble?NECROTIC:DANGER
    c.globalAlpha=l.wobble ? 0.8:.45+.2*Math.sin(t*9)
    for(let i=0;i<4;i++){
      glow(c,0,i*110,142,color)
      glow(c,640,i*110,142,color)
    }
    if(l.wobble)for(let i=0;i<8;i++)for(let x=0;x<66;x++){
      c.fillStyle=color
      c.fillRect(i%2?639-x:x,Math.round(45*i+9*Math.sin(x*.09+t*11)),1,2)
    }
    c.globalAlpha=1
    if(l.inversion||l.berserk&&l.invertTimer<.36){
      icon(c,'right',258,66,22)
      icon(c,'left',360,66,22)
      text(c,l.inversion?'REVERSED':'INVERT',320,74,DANGER,1,.5)
    }
  }
}
