import { pulse } from './impacts.js'
import { category,parts } from './parts.js'
import { upgrades } from './save.js'
import { ACID, WARN, NECROTIC, DANGER } from './constants.js'
import { audio } from './audio.js'
import { emit } from './particles.js'

export const sockets = ['leftArm','rightArm','legs','torso']
const hands=new Set(['rightArm','leftArm'])
const native = ['baseArm','baseArm','baseLegs','baseTorso']
const mutations = ['boneBlade','acidTentacle','chitinShield']
export const grafts = {
  boneBlade:'arm',acidTentacle:'arm',chitinShield:'arm',
  teslaCoilArm:'arm', sawbladeArm:'arm', pistonStriderLegs:'legs', sporeCarapaceTorso:'torso',
  guardArm: 'arm', droidArm: 'arm', mutantArm: 'arm',
  mutantLegs: 'legs', droidLegs: 'legs',
  guardTorso: 'torso', mutantTorso: 'torso'
}
export function rotState(rot) {
  if (rot <= 0) return 'Shattered'
  if (rot < 30) return 'Necrotic'
  return rot <= 60 ? 'Degrading' : 'Fresh'
}
export function rotColor(rot) {
  if (rot <= 0) return DANGER
  if (rot < 30) return NECROTIC
  return rot <= 60 ? WARN : ACID
}

export class Limbs {
  constructor(player) {
    this.player = player
    this.inventory = []
    this.slots = {}
    sockets.forEach((key,i) => {
      this.slots[key] = {id:native[i],rot:100,rate:0}
    })
    this.over = this.berserk = this.inversion = this.wobble = this.glitch = 0
    this.heat = 0
    this.arcTimer = 6
    this.memoryTimer = 9
    this.drainTimer = 2
    this.bleedTimer = 1
    this.synergies=[]
    this.refresh()
  }

  count(id) {
    let n = 0
    for (const key of sockets) if (this.slots[key].id === id) n++
    return n
  }

  refresh() {
    const p = this.player
    const blades = Math.min(2,this.count('boneBlade'))
    this.canRoll = !this.count('chitinShield')
    if (!this.canRoll) p.roll = 0
    this.hasWallCling = !!(this.count('mutantArm') || this.count('mutantLegs'))
    this.showTelegraphs = !!this.count('guardArm')
    this.speed = (1-.18*blades)*(1+.25*this.count('mutantLegs')-.1*this.count('droidLegs'))
    this.jump = 1-.15*blades
    if(p.genes[1])this.speed*=1.15
    this.attackSpeed = (this.count('mutantArm') ? 1.14 : 1)*(p.genes[0]>=2?1.15:1)
    this.knockback = this.count('mutantLegs') ? 1.1 : 1
    this.synergies.length=0
    if(this.count('acidTentacle')&&this.count('teslaCoilArm'))this.synergies.push('Acid Storm')
    if(this.count('droidArm')&&this.count('droidLegs'))this.synergies.push('Juggernaut')
    if(this.count('mutantArm')&&this.count('mutantLegs'))this.synergies.push('Apex Predator')
    if(this.count('chitinShield')&&this.count('guardTorso'))this.synergies.push('Bio-Fortress')
    if(this.count('sawbladeArm')&&this.count('mutantTorso'))this.synergies.push('Butcher Protocol')
    p.maxHP = 100+10*upgrades.startingHp+35*this.count('guardTorso')+(p.genes[2]?25:0)
    p.hp = Math.min(p.hp,p.maxHP)
  }

  arm(right) {
    if (right) return 'rightArm'
    const left = this.slots.leftArm.id
    if (left !== 'baseArm' && left !== 'stump' &&
        ['baseArm','stump'].includes(this.slots.rightArm.id)) return 'rightArm'
    return 'leftArm'
  }

  install(key,next) {
    if(!sockets.includes(key)||!parts[next.id]||!next.rot||next.id==='stump')return false
    const type=category(next.id)
    if(type==='arm'?key!=='leftArm'&&key!=='rightArm':type!==key)return false
    const p=this.player,old=this.slots[key]
    if(old.rate&&old.rot>0)this.inventory.unshift(old)
    this.slots[key]=next
    if(p.combat?.attack?.key===key)p.combat.cancel()
    if(p.combat?.block===key)p.combat.block=null
    if(key==='legs')p.third=false
    this.refresh()
    return true
  }

  equip(key,id,source='Mutation'){
    return this.install(key,{id,source,rot:100,rate:1.2+Math.random()})
  }

  swap(index,key) {
    const item=this.inventory[index]
    if(!item||!sockets.includes(key))return false
    this.inventory.splice(index,1)
    if(this.install(key,item)){audio.playUiClick();return true}
    this.inventory.splice(index,0,item)
    return false
  }

  store(key){
    if(!this.slots[key]?.rate)return false
    return this.install(key,{id:native[sockets.indexOf(key)],rot:100,rate:0})
  }

  mutate(index,right=false,key=this.arm(right)) {
    const p = this.player
    if (!mutations[index]||!hands.has(key)) return false
    if (p.biomass >= 12) p.biomass -= 12
    else if (p.hp > 8) p.hp -= 8
    else return false
    this.equip(key,mutations[index])
    audio.playRip()
    return true
  }

  graft(id,right=false,source='Donor') {
    if(!parts[id]||id==='stump'||id.startsWith('base'))return false
    const type=category(id)
    const key=type==='arm'?(right?'rightArm':'leftArm'):type
    const gain = (32+Math.random()*10)*(this.count('mutantTorso') ? 1.15 : 1)
    if(!this.equip(key,id,source))return false
    this.over = Math.min(100,this.over+gain)
    if (this.over >= 100 && !this.berserk) {
      this.berserk = 8
      this.invertTimer = 2.2
      audio.playBerserkSting()
    }
    return true
  }

  wear(key,amount) {
    const slot = this.slots[key]
    if (!slot.rate) return
    slot.rot = Math.max(0,slot.rot-amount*(this.count("sporeCarapaceTorso")?1.15:1)*(this.berserk ? 2 : 1))
    if (slot.rot === 0) {
      pulse(slot.id,'break',this.player.x,this.player.y-(key==='legs'?5:15))
      slot.source=''
      slot.id = 'stump'
      slot.rate = 0
      emit('bone',this.player.x,this.player.y-15,9)
      emit('blood',this.player.x,this.player.y-15,14)
      audio.playRip()
      if (this.player.combat.attack?.key === key) this.player.combat.cancel()
      this.refresh()
    }
  }

  purge() {
    let lowest
    for (const key of sockets) {
      const slot = this.slots[key]
      if (slot.rate && (!lowest || slot.rot < this.slots[lowest].rot)) lowest = key
    }
    if (!lowest) return
    this.wear(lowest,100)
    this.player.combat.selfDamage(4)
    this.over = Math.max(0,this.over-28)
    return true
  }

  update(dt,world,controls) {
    const p = this.player
    const {pressed,down} = controls
    for (let i=0;i<3;i++) if (pressed['MUT'+(i+1)]) this.mutate(i,down.DOWN)
    if (pressed.PURGE) this.purge()
    this.over = Math.max(0,this.over-dt*3.5)
    this.heat = Math.max(0,this.heat-dt*.42)
    this.glitch = Math.max(0,this.glitch-dt)
    this.wobble = Math.max(0,this.wobble-dt)
    this.inversion = Math.max(0,this.inversion-dt)
    if (this.berserk) {
      this.berserk = Math.max(0,this.berserk-dt)
      this.invertTimer -= dt
      if (this.invertTimer <= 0) {
        this.inversion = .4
        this.invertTimer += 2.2
      }
      if (!this.berserk) this.over = this.inversion = 0
    }
    for (const key of sockets) {
      const slot = this.slots[key]
      if (!slot.rate) continue
      this.wear(key,slot.rate*dt*(1-.08*upgrades.rotResist)*(p.genes[2]>=2 ? .7 : 1))
      if(slot.rot&&slot.rot<30&&Math.random()<dt*6){
        const side=key==='leftArm'?-1:key==='rightArm'?1:0
        emit('ichor',p.x+side*p.face*15,p.y-(key==='legs'?5:15))
      }
    }
    if (this.count('acidTentacle') && (this.drainTimer-=dt)<=0) {
      this.drainTimer += 2
      p.combat.selfDamage(Math.min(p.hp-1,this.count('acidTentacle')),'acid')
    }
    if (this.count('stump') && (this.bleedTimer-=dt)<=0) {
      this.bleedTimer += 1
      for(const key of sockets)if(this.slots[key].id==='stump'){
        const side=key==='leftArm'?-1:key==='rightArm'?1:0
        emit('blood',p.x+side*p.face*12,p.y-(key==='legs'?5:16),3)
      }
      p.combat.selfDamage(this.count('stump'),'bleed')
    }
    if (this.count('droidArm') && (this.arcTimer-=dt)<=0) {
      this.arcTimer += 6
      this.glitch = .45
      p.combat.selfDamage(2)
      pulse('droidArm','chain',p.x-22,p.y-16,1,0,'',p.x+30,p.y-6)
      emit('spark',p.x,p.y-15,18)
      audio.playElectricCrackle()
      world.electrify(p.x,160)
    }
    if (this.count('mutantArm') && (this.memoryTimer-=dt)<=0) {
      this.memoryTimer += 9
      this.wobble = .8
    }
    controls.invertHorizontal = this.inversion>0
    controls.controlWobble = this.wobble ? .85 : 0
  }
}
