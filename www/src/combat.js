import {available,parts} from './parts.js'
import { upgrades, save } from './save.js'
import { ObjectPool } from './pool.js'
import { pulse } from './impacts.js'
import { audio } from './audio.js'
import { emit, floatNumber, stampScorch } from './particles.js'
import { ACID, DANGER, ELEC, WARN, NECROTIC } from './constants.js'

// Breach values are fractions of a full meter. Times are seconds.
function move(name,damage,breach,reach,windup,recovery,color,heavy=false) {
  return {name,damage,breach,reach,windup,recovery,color,heavy}
}
const blade = [
  move('Step',18,0,50,.045,.09,'#fff2dc'),
  move('Cross',23,.2,59,.055,.1,'#fff2dc'),
  move('Heavy Cleave',42,.8,73,.14,.22,'#fff2dc',true)
]
const moves = {
  teslaCoilArm:move('Tesla',24,.38,165,.07,.17,ELEC),
  sawbladeArm:move('Shred',11,.16,61,.03,.045,DANGER),
  baseArm:move('Slash',19,.36,48,.045,.1,DANGER),
  fist:move('Crush',29,.58,54,.11,.17,WARN,true),
  stump:move('Stump',7,.1,24,.08,.2,DANGER),
  acidTentacle:move('Reel',14,.4,145,.08,.19,ACID),
  guardArm:move('Baton',24,.56,55,.07,.12,ELEC),
  rifle:move('Burst',10,.17,480,.06,.24,WARN),
  droidArm:move('Piston',42,1.2,64,.16,.26,ELEC,true),
  mutantArm:move('Claw',17,.34,54,.035,.065,NECROTIC)
}
const timers=['counter','chainTime','shock','flush','stall','carapace','rallyWait','comboTime','parry']
const effects=['electric','flame']
const hands = ['leftArm','rightArm']
const actions = ['LEFT_ARM','RIGHT_ARM']
const near = (a,b,r) => Math.hypot(a.x-b.x,a.y-b.y)<=r
const decay = (v,dt) => Math.max(0,v-dt)

export class Combat {
  constructor(player) {
    this.p = player
    this.time = this.kills = this.flush = this.hitstop = this.shake = 0
    this.rally = this.rallyWait = this.rallyLimit = this.carapace = 0
    this.attack = this.block = this.parryHand = null
    this.combo = this.comboTime = this.parry = this.stall = 0
    this.killTimes = []
    this.tracers = new ObjectPool(()=>({x:0,y:0,end:0,life:0}),12)
    this.pose={targets:new Set()}
    this.parries=this.rips=this.genes=this.midBosses=this.lunge=this.cloud=this.cloudTick=0
    this.keys=0
    this.counter=this.chainTime=this.chain=this.shock=0
    this.evaded=false
    this.previousHand=null
    this.interacted=false
    this.direction = 1
  }

  get revving(){return this.attack?.spec===moves.sawbladeArm}
  impact(duration,dir,power) {
    if(duration>=.075 && navigator.maxTouchPoints)navigator.vibrate?.(18)
    this.hitstop = Math.max(this.hitstop,duration)
    this.shake = power
    this.direction = dir
  }

  cancel() { this.attack = null }

  selfDamage(amount,type) {
    if (amount<=0) return
    const p = this.p
    if ((type==='acid'||type==='bleed') && p.limbs.count('guardTorso')) amount *= .6
    p.hp = Math.max(0,p.hp-amount)
    p.flash = .065
    floatNumber(p.x,p.y-36,-Number(amount.toFixed(1)))
  }

  refreshAtAltar() {
    this.carapace = 0
    audio.playUiClick()
  }

  takeHit(world,enemy,damage,projectile=null) {
    const p = this.p
    if(!p.hp)return
    if(p.iframes>0){
      if(p.roll>=.14&&!this.evaded&&!enemy.trap){
        this.counter=1.5
        this.evaded=true
        this.impact(.052,p.face,2)
        pulse('chitinShield','parry',p.x,p.y-17)
        floatNumber(p.x,p.y-52,'PERFECT')
        audio.playParry()
      }
      return
    }
    const dir = projectile ? Math.sign(projectile.vx) : Math.sign(p.x-enemy.x)
    if (!enemy.trap && this.block && p.limbs.slots[this.block].id==='chitinShield' && dir===-p.face) {
      pulse('chitinShield',this.parry?'parry':'block',p.x+16*p.face,p.y-16)
      p.limbs.wear(this.block,2)
      if (this.parry>0 && this.parryHand===this.block) {
        this.cancel()
        this.parry = 0
        this.block = null
        if (projectile) {
          projectile.vx *= -2.2
          projectile.vy *= -2.2
          projectile.damage *= 2.2
          projectile.reflected = true
        }
        this.parries++
        save.totalParries++
        if(p.limbs.synergies.includes('Bio-Fortress'))p.hp=Math.min(p.maxHP,p.hp+6)
        this.breach(enemy)
        this.impact(.11,dir,5)
        audio.playParry()
        emit('spark',p.x,p.y-16,20)
        return
      }
      damage *= .25
    }
    this.chainTime=this.chain=0
    const before = p.hp
    if (damage>=before && before>p.maxHP*.25 && !this.carapace) {
      damage = before-1
      this.carapace = 45-4*upgrades.ohpCarapace
      p.limbs.glitch=.45
      for (const target of world.enemies) {
        if (near(p,target,140)) {
          target.stun = Math.max(target.stun,1+.25*upgrades.ohpCarapace)
          target.cool = 1.4
        }
      }
      pulse(p.limbs.slots.torso.id,'guard',p.x,p.y-15)
      emit('bone',p.x,p.y-15,28)
      audio.playBreach()
    }
    const torso=p.limbs.slots.torso.id
    pulse(torso,'hit',p.x,p.y-15,dir)
    emit(parts[torso][2],p.x,p.y-14,6,dir)
    this.selfDamage(damage,'incoming')
    if(p.limbs.count('sporeCarapaceTorso')){
      this.cloud=2
      this.cloudX=p.x
      this.cloudY=p.y
      this.cloudTick=0
      emit('spore',p.x,p.y-10,32)
    }
    this.rally = Math.min(p.maxHP-p.hp,this.rally+damage*.8)
    this.rallyWait = .3
    this.rallyLimit = damage*.2
    p.iframes = .38
    p.limbs.wear('torso',2)
    if (!p.limbs.berserk && !this.block) {
      p.vx = dir*152*p.limbs.knockback
      p.stun = .12
      this.cancel()
    }
    emit('blood',p.x,p.y-15,12,dir)
    this.impact(.075,dir,4)
    audio.playHit(true)
  }

  breach(enemy) {
    if (enemy.hp<=0 || enemy.dead || enemy.finisher) return
    enemy.breach = 100
    enemy.stun = enemy.rip = 1.4
    enemy.cool = 1.5
    floatNumber(enemy.x,enemy.y-50,100,true)
    audio.playBreach()
    this.impact(.11,this.p.face,5)
  }

  kill(enemy) {
    if (enemy.dead) return
    enemy.dead = true
    enemy.hp = 0
    this.kills++
    enemy.corpse=.55
    save.totalKills++
    const reward=enemy.boss?8:enemy.elite?3:1
    this.p.biomass+=reward*3
    save.geneCells+=reward
    this.genes+=reward
    if(enemy.elite)this.keys++
    if(enemy.boss&&!enemy.final)this.midBosses++
    if(enemy.final)this.victory=true
    this.killTimes.push(this.time)
    while (this.killTimes[0]<this.time-12) this.killTimes.shift()
    if (this.killTimes.length>=8) {
      this.flush = this.p.limbs.synergies.includes('Apex Predator')?12:10
      this.killTimes.shift()
      audio.playBerserkSting()
    }
    const p = this.p
    if(p.genes[2]>=3){
      p.hp=Math.min(p.maxHP,p.hp+3)
      pulse('mutantTorso','heal',p.x,p.y-17)
    }
    if (p.limbs.count('mutantTorso')) {
      p.hp = Math.min(p.maxHP,p.hp+4)
      p.biomass += 8
      pulse('mutantTorso','heal',p.x,p.y-14)
    }
    emit('blood',enemy.x,enemy.y-14,32)
  }

  rip(enemy,right=false,id=available(enemy)?.[0],source='Donor') {
    const p = this.p
    if (!available(enemy)?.includes(id))return false
    if ((!enemy.rip&&!enemy.finisher) || enemy.dead || !near(p,enemy,72)) return false
    this.interacted=true
    this.lunge=p.limbs.synergies.includes('Apex Predator') ? 0.075:.15
    p.face=Math.sign(enemy.x-p.x)||p.face
    this.lungeX=enemy.x-p.face*12
    this.rips++
    save.totalRips++
    this.keys++
    if(enemy.boss&&!enemy.finisher){
      enemy.rip=enemy.breach=0
      this.hit(enemy,56,0,true)
    }else this.kill(enemy)
    this.cancel()
    p.limbs.graft(id,right,source)
    const channel=available(enemy).indexOf(id)
    p.samples[channel]++
    const height=channel===1?6:17
    pulse(id,'rip',enemy.x,enemy.y-height,-p.face,0,'',p.x,p.y-height)
    this.harvest=null
    p.notice=parts[id][0]+'   /   +1 '+['ARM','LEG','TORSO'][channel]+' SAMPLE'
    p.noticeTime=2.2
    emit(parts[id][2],enemy.x,enemy.y-14,18,p.face)
    emit('blood',enemy.x,enemy.y-12,16,-p.face)
    p.iframes = Math.max(p.iframes,.25)
    this.impact(.11,p.face,6)
    audio.playRip()
    return true
  }

  hit(enemy,damage,breach,heavy=false,direct=true) {
    if (enemy.dead || enemy.finisher || !Number.isFinite(damage)) return
    const p = this.p
    if(direct&&p.genes[0])damage*=1.15
    if (direct && p.limbs.berserk) damage *= 1.8*(p.limbs.count('mutantTorso') ? 1.2 : 1)
    // A hit filling the last breach segment opens a rip window even if lethal.
    // Residual burn, poison and bleeding cannot steal that window.
    if(enemy.rip&&!direct)return
    const stagger=breach*100*(enemy.cool<=.5 ? 1.6 : 1)
    const breaking=direct&&!enemy.boss&&!enemy.rip&&stagger>0&&enemy.breach+stagger>=100
    damage = Math.min(breaking?Math.max(0,enemy.hp-1):enemy.hp,damage)
    enemy.hp -= damage
    if(enemy.final && enemy.hp<enemy.maxHP*.1){
      enemy.hp=Math.max(1,enemy.hp)
      enemy.finisher=true
      enemy.rip=enemy.stun=1.4
    }
    enemy.flash = .065
    floatNumber(enemy.x,enemy.y-40,Math.round(damage))
    emit('blood',enemy.x,enemy.y-17,direct ? 12 : 3,p.face)
    if (direct) {
      const heal = Math.min(damage*.12*(1+.15*upgrades.rallyBoost),this.rally,this.rallyLimit,p.maxHP-p.hp)
      if(heal>0)pulse(p.limbs.slots.torso.id,'heal',p.x,p.y-14,p.face,0,'rally')
      p.hp += heal
      this.rally -= heal
      this.rallyLimit -= heal
      if(!p.grounded&&!p.diving){
        this.stall=.16
        if(p.genes[1]>=2&&!p.airKick&&!p.doubleJump){
          p.doubleJump=p.airKick=true
          pulse(p.limbs.slots.legs.id,'jump',p.x,p.y,p.face)
        }
      }
      this.impact(heavy ? .075 : .038,p.face,heavy ? 4 : 2)
      audio.playHit(heavy)
    }
    if (!enemy.hp) return this.kill(enemy)
    if (!enemy.rip && breach) {
      enemy.breach += stagger
      if (enemy.breach>=100) this.breach(enemy)
    }
  }

  slam(world,surface) {
    const p = this.p
    const seismic = p.limbs.count('droidLegs')
    if (surface.cracked && seismic) {
      surface.broken=true
      world.ambush=true
    }
    stampScorch(p.x,p.y,25)
    const legs=p.limbs.slots.legs.id
    pulse(legs,'slam',p.x,p.y,p.face)
    emit(parts[legs][2],p.x,p.y,16)
    audio.playPistonBoom()
    p.limbs.wear('legs',2)
    for (const e of world.enemies) if (near(e,p,p.genes[1]>=3?125:85)){
      if(e.shield&&p.limbs.synergies.includes('Juggernaut')){
        e.shield=false
        e.electric=2
        this.breach(e)
      }
      this.hit(e,seismic ? 50 : 32,.7,true)
    }
    this.impact(.075,0,6)
  }

  // Confirm only once per swing. Pellets, multiple victims and damage over time
  // cannot advance the rhythm more than once.
  connect(world,a,e,damage){
    if(e.dead||e.finisher)return
    let stagger=a.spec.breach
    if(!a.confirmed){
      a.confirmed=true
      const p=this.p
      if(this.counter){
        this.counter=0
        damage*=1.6
        stagger=Math.max(1,stagger)
        floatNumber(e.x,e.y-73,'COUNTER')
        pulse('chitinShield','parry',e.x,e.y-16)
      }
      this.chain=this.chainTime&&this.previousHand!==a.key?this.chain+1:1
      this.previousHand=a.key
      this.chainTime=.9
      if(this.chain===3){
        this.shock=.32
        this.shockX=e.x;this.shockY=e.y-16
        this.chain=this.chainTime=0
        const extra=p.genes[0]>=3?48:18
        damage+=extra
        stagger+=.32
        pulse('mutantTorso','hit',e.x,e.y-16)
        this.impact(.082,p.face,6)
        audio.playPistonBoom()
        for(const target of world.enemies){
          if(target===e||target.dead||!near(e,target,96))continue
          this.hit(target,extra,.28,false,false)
          emit('ichor',target.x,target.y-16,6)
        }
      }
    }
    this.hit(e,damage,stagger,a.spec.heavy)
  }

  begin(key,world,aim=0) {
    const p = this.p
    const id = p.limbs.slots[key].id
    if (id==='chitinShield') return
    let spec = moves[id]
    if (id==='boneBlade') {
      if (!this.comboTime) this.combo = 0
      spec = blade[this.combo]
      this.combo = (this.combo+1)%3
      this.comboTime = .75
    }
    if (id==='baseArm' && key==='rightArm') spec = moves.fist
    if (id==='guardArm' && !world.enemies.some(e=>!e.dead && near(e,p,55))) spec = moves.rifle
    const a=this.pose
    a.targets.clear()
    a.id=id
    a.key=key
    a.spec=spec
    // With no directional input, turn toward a close attacker behind the host.
    if(!aim){
      let nearest=67,face=p.face
      for(const e of world.enemies){
        if(e.dead||Math.abs(e.y-p.y)>31)continue
        const delta=e.x-p.x
        const distance=Math.abs(delta)+(delta*p.face<0?8:0)
        if(distance<nearest){nearest=distance;face=Math.sign(delta)||face}
      }
      p.face=face
    }
    a.confirmed=false
    a.swung=false
    a.age=a.shots=0
    a.dir=p.face
    a.phase='anticipation'
    this.attack=a
    if (spec===blade[0]) p.vx = p.face*185
    p.limbs.wear(key,1.3)
  }

  strike(world,a) {
    const {spec,dir} = a
    const p = this.p
    const rifle = spec===moves.rifle
    const piston = spec===moves.droidArm
    let range = Math.min(spec.reach,dir>0 ? world.width-p.x : p.x)
    for (const s of world.platforms) {
      if (s.oneWay || s.broken || p.y<=s.y || p.y-24>=s.y+s.h) continue
      const d = (s.x+(dir<0?s.w:0)-p.x)*dir
      if (d>=0 && d<=range) {
        if (piston && s.door){
          s.broken=true
          emit('explosion',s.x,s.y+32,9)
        }else{
          if(s.door)s.dented=true
          range=d
        }
      }
    }
    if(!a.swung||rifle){
      pulse(a.id,'strike',p.x,p.y-16,dir,range,spec.name)
      a.swung=true
    }
    if (rifle) {
      if (!a.shots) {
        world.alertNeighbors()
        audio.playRifleBurst()
      }
      a.shots++
      emit('brass',p.x,p.y-18,1,-dir)
      const shot=this.tracers.acquire()
      if(shot){
        shot.x=p.x
        shot.y=p.y-16
        shot.end=p.x+range*dir
        shot.life=.07
      }
    }
    if(spec===moves.teslaCoilArm){
      if(a.shots++)return
      p.limbs.heat+=.42
      if(p.limbs.heat>=1){
        p.limbs.heat=0
        this.selfDamage(p.maxHP*.05)
        p.limbs.glitch=.45
      }
      audio.playElectricCrackle()
      let from=p
      world.electrify(p.x,range)
      for(let j=0;j<3;j++){
        let target=null, best=range
        for(const e of world.enemies){
          const d=Math.hypot(e.x-from.x,e.y-from.y)
          if(!e.dead&&!a.targets.has(e)&&d<=best&&(j||dir*(e.x-p.x)>=-10)){
            target=e
            best=d
          }
        }
        if(!target){
          if(!j)pulse(a.id,'chain',p.x,p.y-16,dir,0,'',p.x+dir*range,p.y-16)
          break
        }
        a.targets.add(target)
        pulse(a.id,'chain',from.x,from.y-14,dir,0,'',target.x,target.y-14)
        emit('arc',target.x,target.y-14,5)
        target.electric=1.5
        world.electrify(target.x,46)
        if(target.acid&&p.limbs.synergies.includes('Acid Storm')){
          for(const other of world.enemies)if(near(other,target,80))this.hit(other,spec.damage*.6,0,false,false)
        }
        this.connect(world,a,target,spec.damage)
        from=target
      }
      return
    }
    for (const e of world.enemies) {
      const distance = (e.x-p.x)*dir
      if (e.dead || distance < -10 || distance>range || Math.abs(e.y-p.y)> (rifle?16:30)) continue
      if (a.targets.has(e)&&(!rifle||e.rip))continue
      if (e.rip&&spec===moves.sawbladeArm)continue
      a.targets.add(e)
      if(!rifle)emit(parts[a.id][2],e.x,e.y-16,spec.heavy?10:4,dir)
      if (e.shield && !piston) {
        emit('spark',e.x,e.y-16,6)
        this.connect(world,a,e,spec.damage*.15)
        continue
      }
      let damage = spec.damage
      if(spec===moves.sawbladeArm){
        if(e.bleed&&p.limbs.synergies.includes('Butcher Protocol'))p.hp=Math.min(p.maxHP,p.hp+1)
        e.bleed=3
        e.x=Math.max(e.left??12,Math.min(e.right??world.width-12,e.x+dir*25))
      }
      if (piston) {
        e.shield = false
        const destination = Math.max(e.left??12,Math.min(e.right??world.width-12,e.x+dir*78))
        if (Math.abs(destination-e.x)<78) damage *= 1.5
        e.x = destination
      }
      this.connect(world,a,e,damage)
      if (spec===moves.acidTentacle) {
        e.burst=0
        e.reel = .24
        e.cool = 1.35
        e.acid = 4
        e.acidTick = 1
        emit('acid',e.x,e.y-14,10)
      }
      if (spec===moves.mutantArm) e.bleed = 3
      p.limbs.wear(a.key,.8)
    }
  }

  advanceAttack(dt,world) {
    const a = this.attack
    const spec = a.spec
    a.age += dt*this.p.limbs.attackSpeed
    const t = a.age-spec.windup
    if (t<0) return
    const rifle = spec===moves.rifle
    const active = rifle ? .22 : .08
    if (t<active) {
      if (a.phase==='anticipation' && !rifle) {
        if(spec===moves.sawbladeArm)audio.playSawGrind()
        else if (spec===moves.droidArm) audio.playPistonBoom()
        else audio.playCleave(spec.heavy)
      }
      a.phase = 'active'
      if (!rifle || (a.shots<3 && t>=a.shots*.075)) this.strike(world,a)
    } else if (t<active+.05) a.phase = 'overshoot'
    else if (t<active+.05+spec.recovery) a.phase = 'recovery'
    else this.cancel()
  }

  update(dt,world,controls) {
    this.time += dt
    this.p.noticeTime=decay(this.p.noticeTime||0,dt)
    this.interacted=false
    while(this.killTimes[0]<this.time-12)this.killTimes.shift()
    if(this.cloud>0){
      this.cloud-=dt
      emit('spore',this.cloudX+Math.random()*110-55,this.cloudY-8)
      if((this.cloudTick-=dt)<=0){
        this.cloudTick=.4
        pulse('sporeCarapaceTorso','cloud',this.cloudX,this.cloudY-14)
        for(const e of world.enemies)if(Math.hypot(e.x-this.cloudX,e.y-this.cloudY)<68)this.hit(e,5,0,false,false)
      }
    }
    for (const key of timers) this[key] = decay(this[key],dt)
    if(!this.chainTime)this.chain=0
    this.shake = decay(this.shake,dt*38)
    if (!this.rallyWait) this.rally = decay(this.rally,dt*this.p.maxHP*.08/(1+upgrades.rallyBoost*.15))
    for (let i=this.tracers.count-1;i>=0;i--) {
      if ((this.tracers.items[i].life-=dt)<=0) this.tracers.release(this.tracers.items[i])
    }
    for (const e of world.enemies) {
      e.flash = decay(e.flash,dt)
      if (e.dead || e.finisher) continue
      e.stun = decay(e.stun,dt)
      if (e.rip) {
        e.rip = decay(e.rip,dt)
        if (!e.rip) e.breach = 0
      } else e.breach = decay(e.breach,20*dt)
      if (e.reel) {
        const target = Math.max(e.left??12,Math.min(e.right??world.width-12,this.p.x+this.p.face*24))
        e.x += (target-e.x)*Math.min(1,dt/e.reel)
        e.reel = decay(e.reel,dt)
      }
      if (e.acid && (e.acidTick-=dt)<=0) {
        e.acid--
        e.acidTick += 1
        this.hit(e,4,0,false,false)
        emit('acid',e.x,e.y-17,4)
      }
      for(const effect of effects){
        if(e[effect]>0){
          const was=Math.ceil(e[effect]*2)
          e[effect]=decay(e[effect],dt)
          if(Math.ceil(e[effect]*2)<was)this.hit(e,4,0,false,false)
        }
      }
      if (e.bleed) {
        const previous = Math.ceil(e.bleed)
        e.bleed = decay(e.bleed,dt)
        if (Math.ceil(e.bleed)<previous) this.hit(e,3,0,false,false)
      }
    }
    const p = this.p
    this.block = null
    if (p.stun || p.roll || p.diving || p.mantle || this.lunge) return
    if (controls.pressed.INTERACT) {
      let target=null,dist=73
      for(const e of world.enemies){
        if(e.dead||(!e.rip&&!e.finisher))continue
        const d=Math.hypot(p.x-e.x,p.y-e.y)
        if(d<=72&&d<dist){dist=d;target=e}
      }
      if(target){
        this.interacted=true
        if(target.finisher)this.rip(target,false,available(target)[0])
        else this.harvest=target
        return
      }

    }
    for (let i=0;i<2;i++) {
      const action = actions[i]
      if (p.limbs.slots[hands[i]].id!=='chitinShield') continue
      if (controls.pressed[action]) {
        this.parry = .18
        this.parryHand = hands[i]
      }
      if (controls.down[action] || (this.parry && this.parryHand===hands[i])) {
        this.block = hands[i]
      }
    }
    if (this.block) {
      this.cancel()
      controls.consumeAttack()
      return
    }
    const link=this.attack?.confirmed&&this.attack.phase==='overshoot'
    if (controls.attackBuffer && (!this.attack || this.attack.phase==='recovery'||link)) {
      this.begin(controls.consumeAttack()==='LEFT_ARM'?'leftArm':'rightArm',world,controls.horizontal)
    }
    if(!this.attack)for(let i=0;i<2;i++){
      if(controls.down[actions[i]]&&p.limbs.slots[hands[i]].id==='sawbladeArm'){
        this.begin(hands[i],world,controls.horizontal)
        break
      }
    }
    if (this.attack) this.advanceAttack(dt,world)
  }

  draw(ctx) {
    if(this.shock){
      const f=1-this.shock/.32,r=12+84*Math.sqrt(f)
      ctx.globalAlpha=1-f
      for(let i=0;i<96;i++){
        const a=i*Math.PI/48,x=Math.cos(a),y=Math.sin(a)
        ctx.fillStyle=i%4?'#ff376b':'#fff2b0'
        ctx.fillRect(Math.round(this.shockX+x*r),Math.round(this.shockY+y*r*.68),3,3)
        if(i%3===0)ctx.fillRect(Math.round(this.shockX+x*(r-8)),Math.round(this.shockY+y*(r-8)*.68),2,2)
      }
    }
    ctx.globalAlpha=1
    ctx.fillStyle = WARN
    for(let i=0;i<this.tracers.count;i++){
      const shot=this.tracers.items[i]
      ctx.fillRect(Math.round(shot.x),Math.round(shot.y),Math.round(shot.end-shot.x),1)
    }
    const p = this.p
    ctx.save()
    ctx.translate(Math.round(p.x),Math.round(p.y-15))
    ctx.scale(this.attack?.dir || p.face,1)
    if (this.block) {
      ctx.fillStyle = this.parry ? '#ffffff' : ELEC
      ctx.fillRect(12,-15,4,30)
      ctx.fillRect(16,-10,3,20)
    }
    const a = this.attack
    if(a?.phase==='anticipation'){
      ctx.fillStyle=parts[a.id][1]
      const k=Math.round(a.age/a.spec.windup*8)
      ctx.fillRect(12-k,-12,2,2+k)
      ctx.fillRect(9-k,-9,8,2)
    }
    ctx.restore()
  }
}
