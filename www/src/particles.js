import { drawImpacts,tickImpacts,clearImpacts } from './impacts.js'
import { icon, text } from './sprites.js'
import { ObjectPool } from './pool.js'
import { RES_HIGH, ACID, ELEC, DANGER, WARN, WHITE_FLASH } from './constants.js'

export const decalCanvas = document.createElement('canvas')
decalCanvas.width = RES_HIGH.w
decalCanvas.height = RES_HIGH.h
const decals = decalCanvas.getContext('2d')
export function clearDecals() { decals.clearRect(0,360-decalCanvas.height,decalCanvas.width,decalCanvas.height) }
export function stampBlood(x,y,radius,color='#8b0d27') {
  decals.fillStyle = color
  for(let i=0;i<radius*3;i++) {
    const w = 1+Math.floor(Math.random()*radius)
    decals.fillRect(Math.round(x+(Math.random()-.7)*radius*2),Math.round(y+Math.random()*radius*.6),w,2)
  }
}
export function stampScorch(x,y,radius) {
  stampBlood(x,y,radius,'#07050ac0')
  stampBlood(x,y,radius*.6,'#160d12')
}

export function stampAcid(x,y,radius){stampBlood(x,y,radius,'#39ff1477')}
const pool = new ObjectPool(512,()=>({x:0,y:0,vx:0,vy:0,life:0,kind:'',color:'',label:'',bounces:0}))
const colors = {blood:'#bf1032',ichor:'#a73bc7',acid:ACID,spark:ELEC,bone:'#ffe4bf',brass:'#e4a449'}
export function emit(kind,x,y,count=1,direction=0) {
  for(let i=0;i<count;i++) {
    const p = pool.acquire()
    if(!p) return
    p.kind = kind
    p.color = colors[kind] || DANGER
    p.x = x
    p.y = y
    p.vx = (Math.random()-.5)*145+direction*74
    p.vy = -30-Math.random()*130
    p.life = kind==='spark'||kind==='arc'||kind==='explosion' ? 0.25:1.6
    p.bounces = kind==='brass'?4:kind==='bone'?2:0
    p.label = ''
  }
}
export function floatNumber(x,y,value,breach=false) {
  const p = pool.acquire()
  if(!p) return
  p.kind = 'number'
  p.x = x
  p.y = y
  p.life = .8
  p.label = (breach?'BREACH ':'')+value
  p.color = breach ? WARN : WHITE_FLASH
}
let delta, floorY, context, platforms
function advance(p) {
  p.life -= delta
  if(p.life<=0) return pool.release(p)
  if(p.kind==='number') {
    p.y -= delta*33
    return
  }
  p.vy += (p.kind==='spore'||p.kind==='flame'?65:420)*delta
  p.x += p.vx*delta
  const previousY=p.y
  p.y += p.vy*delta
  if(p.vy<=0)return
  let surface=floorY
  if(platforms){
    surface=Infinity
    for(const s of platforms){
      if(s.broken||p.x<s.x||p.x>s.x+s.w||previousY>s.y||p.y<s.y)continue
      surface=Math.min(surface,s.y)
    }
    if(surface===Infinity&&p.y>floorY+36)return pool.release(p)
  }
  if(p.y<surface)return
  if(p.bounces>0) {
    p.y = surface-1
    p.vy *= -.49
    p.vx *= .61
    p.bounces--
    return
  }
  if(p.kind==='blood'||p.kind==='ichor'||p.kind==='acid') stampBlood(p.x,surface,3,p.color)
  pool.release(p)
}
function paint(p) {
  const x = Math.round(p.x), y = Math.round(p.y)
  context.fillStyle = p.color
  if(p.kind==='number') {
    context.globalAlpha = Math.min(1,p.life*5)
    text(context,p.label,x,y,p.color,1,.5)
    context.globalAlpha = 1
  } else {
    const size=p.kind==='explosion'?22:p.kind==='spore'?8:10
    icon(context,p.kind,x-size/2,y-size/2,size,Math.floor(p.life*18))
  }
}
export function updateParticles(dt,floor=288,room=null) {
  platforms=room?.platforms
  tickImpacts(dt)
  delta = dt
  floorY = floor
  pool.forEachActive(advance)
}
export function drawParticles(ctx) {
  context = ctx
  ctx.save()
  drawImpacts(ctx)
  ctx.font = 'bold 11px monospace'
  ctx.textAlign = 'center'
  pool.forEachActive(paint)
  ctx.restore()
}
export function resetParticles(width=640,top=0) {
  decalCanvas.width=width
  decalCanvas.height=360-top
  decals.translate(0,-top)
  platforms=null
  clearImpacts()
  pool.reset()
  clearDecals()
}
