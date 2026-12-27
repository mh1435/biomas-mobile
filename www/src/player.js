import { DANGER, WHITE_FLASH, ELEC, ACID } from './constants.js'
import { pulse } from './impacts.js'
import { input } from './input.js'
import { audio } from './audio.js'
import { sprite } from './sprites.js'
import { upgrades } from './save.js'
import { Limbs, sockets } from './limbs.js'
import { drawHost } from './art.js'
import { Combat } from './combat.js'

const timers=['roll','iframes','drop','stun','flash','coyote','wallLock']
function approach(value,target,step) {
  return value+Math.sign(target-value)*Math.min(step,Math.abs(target-value))
}

// Positions are measured at the center of the feet, in world pixels.
export class Player {
  constructor(x,y) {
    this.safeX = this.x = x
    this.y = this.peak = y
    this.w = 16
    this.h = 28
    this.hp = 100+10*upgrades.startingHp
    this.biomass = 36+6*upgrades.startBiomass
    this.third = false
    this.slow = this.burn = this.toxin = this.dotTick = 0
    this.face = 1
    this.vx = this.vy = this.wall = 0
    this.grounded = this.doubleJump = true
    this.floor = null
    this.coyote = .11
    this.roll = this.iframes = this.drop = this.mantle = 0
    this.stun = this.flash = this.step = this.wallLock = 0
    this.diving = false
    this.samples=[0,0,0]
    this.genes=[0,0,0]
    this.transit=this.rollBuffer=0
    this.airKick=false
    this.limbs = new Limbs(this)
    this.combat = new Combat(this)
    this.scarf = Array.from({length:10},(_,i)=>({x:x-i*3,y:y-21,oldX:x-i*3,oldY:y-21}))
    this.sprite = document.createElement('canvas')
    this.sprite.width = this.sprite.height = 128
    this.g=this.sprite.getContext("2d")
    this.g.imageSmoothingEnabled=false
  }

  get canRoll() { return this.limbs.canRoll }
  get hasWallCling() { return this.limbs.hasWallCling }
  get showTelegraphs() { return this.limbs.showTelegraphs }

  update(dt,world,controls=input) {
    for (const key of timers) {
      this[key] = Math.max(0,this[key]-dt)
    }
    this.transit=Math.max(0,this.transit-dt)
    this.slow=Math.max(0,this.slow-dt)
    this.burn=Math.max(0,this.burn-dt)
    this.toxin=Math.max(0,this.toxin-dt)
    if((this.burn||this.toxin)&&(this.dotTick-=dt)<=0){
      this.dotTick=.5
      this.combat.selfDamage(2,this.toxin?'acid':'fire')
    }
    this.limbs.update(dt,world,controls)
    if(!this.limbs.count('pistonStriderLegs'))this.third=false
    if (!this.hp) return
    if(this.combat.lunge>0){
      this.vx=(this.combat.lungeX-this.x)/Math.max(dt,this.combat.lunge)
      this.combat.lunge=Math.max(0,this.combat.lunge-dt)
      this.collide(dt,world,controls)
      this.vx=0
    }else if (this.mantle) {
      this.mantle = Math.max(0,this.mantle-dt)
      const t = 1-this.mantle/.22
      this.y = this.grabY+(this.ledge.y-this.grabY)*Math.min(1,t*1.5)
      this.x = this.grabX+this.face*18*Math.max(0,t*3-2)
      if (!this.mantle) this.land(this.ledge,world)
    } else {
      this.motion(dt,controls)
      this.collide(dt,world,controls)
    }
    this.combat.update(dt,world,controls)
    this.verlet(dt)
  }

  motion(dt,c) {
    const combat = this.combat
    const direction = c.horizontal
    if (this.grounded) this.coyote = .11
    if (direction && !this.roll && !this.wallLock && !this.stun) this.face = Math.sign(direction)
    this.rollBuffer=c.pressed.ROLL&&this.canRoll ? .13 : Math.max(0,this.rollBuffer-dt)
    if(this.rollBuffer&&this.canRoll&&!this.roll&&!this.stun&&
        (!combat.attack||combat.attack.phase==='recovery'||combat.attack.phase==='overshoot'||combat.attack.confirmed)){
      this.rollBuffer=0
      combat.evaded=false
      this.roll = .26
      this.iframes = Math.max(.22,this.iframes)
      this.diving = false
      this.vy = combat.stall = 0
      combat.cancel()
      pulse(this.limbs.slots.legs.id,'roll',this.x,this.y,this.face)
      this.limbs.wear('legs',1)
      audio.playParry()
    }
    if (!this.stun && c.jumpBuffer && this.roll<=.18) {
      if (c.down.DOWN && this.grounded && this.floor?.oneWay) {
        this.drop = .22
        this.grounded = false
        this.roll = this.coyote = 0
        this.vy = 50
        c.consumeJump()
      } else if (c.down.DOWN && !this.grounded) {
        this.diving = true
        this.roll = combat.stall = 0
        combat.cancel()
        c.consumeJump()
      } else if (this.coyote || this.doubleJump || this.third || (this.wall && this.hasWallCling)) {
        this.roll = combat.stall = 0
        if (!this.grounded && this.wall && this.hasWallCling) {
          this.vx = -this.wall*205
          this.face = -this.wall
          this.vy = -315
          this.wallLock = .115
          this.doubleJump = true
        } else {
          if (!this.coyote) {
            if(this.doubleJump)this.doubleJump=false
            else this.third=false
          }
          if(combat.attack?.phase==='recovery')combat.cancel()
          this.vy = -330*this.limbs.jump
        }
        pulse(this.limbs.slots.legs.id,'jump',this.x,this.y,this.face)
        this.diving = this.grounded = false
        this.coyote = 0
        c.consumeJump()
      }
    }
    if (c.released.JUMP && this.vy<0) this.vy *= .5
    if (this.roll) {
      this.vx = this.face*285*(this.limbs.count('pistonStriderLegs') ? 0.85:1)*(combat.flush ? 1.12 : 1)
      this.vy = 0
      return
    }
    const max = 185*this.limbs.speed*(this.slow ? 0.58:1)*(combat.revving ? 0.75:1)*(this.limbs.berserk ? 1.35 : 1)*(combat.flush ? 1.4 : 1)
    if (!this.wallLock && !this.stun) {
      const rate = max/(direction ? .08 : .06)*(this.grounded ? 1 : .85)
      this.vx = approach(this.vx,direction*max,rate*dt)
    }
    if (this.diving) this.vy = 520
    else if (combat.stall) this.vy = 0
    else {
      this.vy = Math.min(420,this.vy+920*dt)
      if (this.hasWallCling && this.wall && direction*this.wall>0 && !this.grounded) {
        this.vy = c.down.UP ? -85*(combat.flush ? 1.5 : 1) : Math.min(65,this.vy)
        this.peak = this.y
      }
    }
    if (this.grounded && direction && (this.step-=dt)<=0) {
      this.step = .22
      pulse(this.limbs.slots.legs.id,'step',this.x,this.y,this.face)
      audio.playFootstep(this.surface)
    }
  }

  collide(dt,world,c) {
    const oldX = this.x
    this.x += this.vx*dt
    this.wall = 0
    if (this.x<=8 || this.x>=world.width-8) {
      this.wall = this.x<=8 ? -1 : 1
      this.x = this.wall<0 ? 8 : world.width-8
      this.vx = 0
    }
    for (const s of world.platforms) {
      if (s.broken || s.oneWay || this.y<=s.y || this.y-28>=s.y+s.h) continue
      let side = 0
      if (oldX+8<=s.x && this.x+8>=s.x) side = 1
      if (oldX-8>=s.x+s.w && this.x-8<=s.x+s.w) side = -1
      if (!side) continue
      this.x = side===1 ? s.x-8 : s.x+s.w+8
      this.wall = side
      this.vx = 0
      const gap = this.y-28-s.y
      if (gap>=0 && gap<=10 && this.vy>=0 && !this.grounded && !this.diving &&
          !this.roll && !c.down.DOWN && c.horizontal*side>0) {
        this.ledge = s
        this.face = side
        this.grabY = this.y
        this.grabX = this.x
        this.mantle = .22
        this.iframes = Math.max(this.iframes,.22)
        this.vy = 0
        this.combat.cancel()
        return
      }
    }
    this.peak = Math.min(this.peak,this.y)
    let next = this.y+this.vy*dt
    let floor = null
    for (const s of world.platforms) {
      if (s.broken || this.x+8<=s.x || this.x-8>=s.x+s.w || (s.oneWay && this.drop)) continue
      if (this.y<=s.y && next>=s.y) {
        next = s.y
        floor = s
      } else if (!s.oneWay && this.y-28>=s.y+s.h && next-28<s.y+s.h) {
        next = s.y+s.h+28
        this.vy = 0
      }
    }
    this.y = next
    if (floor) this.land(floor,world)
    else this.grounded = false
  }

  land(surface,world) {
    this.y = surface.y
    this.airKick=false
    this.third=!!this.limbs.count('pistonStriderLegs')
    if (this.diving||(!this.grounded&&this.third&&this.y-this.peak>18))this.combat.slam(world,surface)
    else if(!this.grounded){
      if(this.y-this.peak>10)pulse(this.limbs.slots.legs.id,'land',this.x,this.y,this.face)
      if(this.y-this.peak>210&&!this.limbs.berserk)this.stun=.38
    }
    this.peak = this.y
    this.vy = this.combat.stall = 0
    this.diving = false
    this.grounded = this.doubleJump = true
    this.floor = surface
    this.coyote = .11
  }

  verlet(dt) {
    const chain = this.scarf
    chain[0].x = this.x-this.face*5
    chain[0].y = this.y-27
    for (let i=1;i<chain.length;i++) {
      const node = chain[i]
      const x = node.x, y = node.y
      node.x += (x-node.oldX)*.91-this.face*600*dt*dt
      node.y += (y-node.oldY)*.91+380*dt*dt
      node.oldX = x
      node.oldY = y
      const prev = chain[i-1]
      const dx = node.x-prev.x, dy = node.y-prev.y
      const ratio = 3.2/(Math.hypot(dx,dy)||1)
      node.x = prev.x+dx*ratio
      node.y = prev.y+dy*ratio
    }
  }

  draw(ctx,time) {
    for (let i=1;i<this.scarf.length;i++) {
      const n = this.scarf[i]
      ctx.fillStyle = i%2 ? DANGER : '#a92145'
      ctx.fillRect(Math.round(n.x)-2,Math.round(n.y),4,i<6?3:2)
    }
    if(drawHost(ctx,this,time)){this.combat.draw(ctx);return}
    const g=this.g
    const a=this.combat.attack
    const stride=Math.floor(time*10)%4
    let frame=Math.abs(this.vx)>5?4+stride:Math.floor(time*4)%4
    if(!this.grounded)frame=this.wall&&this.hasWallCling?10:this.vy<0?8:9
    if(this.roll)frame=11
    if(this.diving)frame=12
    if(this.mantle)frame=13
    if(this.combat.lunge)frame=14
    if(this.stun||this.flash)frame=15
    g.clearRect(0,0,32,32)
    sprite(g,'hero',frame,0,0)
    if(!this.roll)for(const key of sockets){
      const slot=this.limbs.slots[key]
      const tint=!slot.rot?4:!slot.rate?0:slot.rot>60?1:slot.rot>=30?2:3
      let pose=0
      if(a?.key===key)pose=a.phase==='anticipation'?1:a.phase==='active'?2:3
      if(key==='legs')pose=!this.grounded?3:frame>=4?1+stride%2:0
      sprite(g,slot.id,tint*4+pose,0,0,key==='leftArm'&&a?.key!==key)
    }
    if(this.flash||this.limbs.berserk){
      g.globalCompositeOperation='source-atop'
      g.fillStyle=this.flash?WHITE_FLASH:'#ff00258a'
      g.fillRect(0,0,32,32)
      g.globalCompositeOperation='source-over'
    }
    ctx.save()
    ctx.translate(Math.round(this.x),Math.round(this.y)-16)
    ctx.scale(this.face,1)
    if(this.iframes&&!this.flash&&Math.floor(time*24)%2)ctx.globalAlpha=.6
    ctx.drawImage(this.sprite,0,0,32,32,-16,-16,32,32)
    if(this.limbs.berserk)sprite(ctx,'icon_arc',0,-25,-19,false,38)
    ctx.restore()
    this.combat.draw(ctx)
  }
}
