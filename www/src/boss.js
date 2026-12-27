import { ground, clamp } from './constants.js'
import { emit } from './particles.js'
import { audio } from './audio.js'
export function bossPlan(e,p){
  if(e.id===16)return e.cycle%3===1?'slam':'sweep'
  if(e.id===17)return 'coil'
  if(e.phase===1)return 'rifle'
  if(e.phase===2)return 'twin'
  return Math.abs(e.x-p.x)<110&&e.cycle%2?'sweep':'wave'
}
export function bossUpdate(e,r,p,dt,create){
  if(e.finisher||e.stun)return
  if(e.id===16){
    if(e.cycle%3===1 && e.cool>.5){
      const t=clamp((1.38-e.cool)/.88,0,1)
      e.y=ground-96*Math.sin(t*Math.PI)
      if(e.cool-dt<=.5)e.y=ground
    }
    if(e.cycle>=2&&!e.bay){
      e.bay=true
      r.enemies.push(create(4,130),create(4,r.width-130,1))
    }
  }else if(e.id===17){
    e.shield=r.time%5<2.1
    if(r.time%3<dt)r.electrify(r.width/2,r.width/2)
    if(Math.abs(e.x-p.x)<38&&p.y>ground-45&&r.time%1.3<dt)p.combat.takeHit(r,e,9)
  }else{
    const phase=e.hp>e.maxHP*2/3?1:e.hp>e.maxHP/3?2:3
    if(phase!==e.phase){
      e.phase=phase
      e.shield=false
      e.cool=1
      e.burst=0
      emit('explosion',e.x,e.y-32,24)
      audio.playBerserkSting()
      if(phase===2){
        r.electrify(r.width/2,r.width/2)
        r.enemies.push(create(0,128),create(3,r.width-128,1))
      }
    }
    if(phase===3)emit('arc',e.x+Math.random()*40-20,e.y-22)
  }
}
