import {rect,jewel,stamp,plate,gold,pink,leaf} from './forge.js'
import { ObjectPool } from './pool.js'
import { ground, clamp, ELEC, DANGER, WARN, ACID, GOLD, NECROTIC } from './constants.js'
import { drawUnit } from './art.js'
import { sprite, text, icon } from './sprites.js'
import { emit, stampAcid } from './particles.js'
import { audio } from './audio.js'
import { bossPlan, bossUpdate } from './boss.js'

const sizes=[51,54,61,55,47,45,46,50,53,49,60,61,64,63,64,66,103,109,96,116,128]
export const names=['Lab Guard','Riot Guard','Heavy Security Droid','Mutant Stalker','Hovering Scrap Drone',
  'Acid Beetle','Flesh Crawler','Arc Turret','Hazmat Flamethrower','Void Leech',
  'Cryo-Sniper','Acid Spitter','Shock-Shield Enforcer','Berserk Bio-Hound','Sawblade Executioner','Spore Matriarch',
  'The Butcher Drone','Warden Kael','Director Vane','The Amalgam','The Amalgam']
const loot=['guardArm','guardTorso','droidArm','mutantArm','pistonStriderLegs','mutantLegs','mutantTorso',
  'teslaCoilArm','guardTorso','mutantArm','guardArm','sporeCarapaceTorso','teslaCoilArm','mutantLegs',
  'sawbladeArm','sporeCarapaceTorso','sawbladeArm','teslaCoilArm','guardArm']
const attacks=['rifle','bash','piston','leap','plasma','acid','bite','arc','flame','drain',
  'cryo','acid','shock','lunge','saw','spore']
const speeds=[39,44,31,104,69,55,94,0,43,78,26,38,53,112,68,33]
const distances=[155,42,66,79,115,105,24,280,84,38,280,170,57,96,63,117]
const roster=[[0,1,3],[3,5,6],[2,4,8],[6,2,4],[0,7,10],[5,9,6],[2,4,7],[7,2,1],[5,6,9],[8,2,4],[9,3,7],[1,2,3],[9,1,6],[8,2,7],[5,6,3],[4,7,9]]
export const bullets=new ObjectPool(()=>({}),160)
export function makeEnemy(id,x,index=0){
  const elite=id>=10&&id<16,boss=id>=16
  const hp=boss?[370,480,780][id-16]:elite?148:id===2?124:88
  return {id,x,y:ground,hp,maxHP:hp,elite,boss,final:id===18,loot:loot[id],phase:1,
    shield:[1,12,17,18].includes(id),cool:1.4+index*.47,dir:-1,stun:0,rip:0,breach:0,
    attack:'',flash:0,electric:0,flame:0,acid:0,bleed:0,cycle:0,active:0,step:0,
    burst:0,delay:0,dead:false,finisher:false}
}
export function enterRoom(r){
  bullets.reset()
  if(r.started)return
  r.started=true
  if(r.bossRoom)r.enemies.push(makeEnemy(r.skin===3?16:r.skin===7?17:18,r.width/2))
  else if(r.spawns){
    for(let i=0;i<r.spawns.length;i++){
      const point=r.spawns[i]
      const elite=(r.type==='ELITE'||r.type==='SECRET_VAULT'||r.skin===10)&&i===1
      const id=point.forced??(elite?10+(r.biome+r.variant)%6:roster[r.skin][(i+r.variant)%3])
      const e=makeEnemy(id,point.x,i%2)
      if(id!==4&&id!==9){
        e.left=16;e.right=r.width-16
        for(const gap of r.gaps){
          if(gap.z<=e.x)e.left=Math.max(e.left,gap.z+12)
          if(gap.a>=e.x)e.right=Math.min(e.right,gap.a-12)
        }
        for(const s of r.platforms)if(s.kind===3&&s.y+s.h===ground){
          if(s.x+s.w<=e.x)e.left=Math.max(e.left,s.x+s.w+14)
          if(s.x>=e.x)e.right=Math.min(e.right,s.x-14)
        }
      }
      r.enemies.push(e)
    }
  }else if(!r.altar&&r.type!=='SECTOR_GATE'){
    const elite=r.type==='ELITE'||r.type==='SECRET_VAULT'||r.skin===10
    const count=r.skin===10?2:elite?1:r.type==='LONG_CORRIDOR'?3:2
    for(let i=0;i<count;i++){
      const id=elite?10+(r.biome+r.variant+i)%6:roster[r.skin][(i+r.variant)%3]
      r.enemies.push(makeEnemy(id,300+i*112,i))
    }
  }
  if(r.alert)for(const e of r.enemies)e.cool=.76
}
const reach={bash:56,piston:82,leap:104,bite:38,flame:120,drain:52,shock:82,lunge:128,saw:98,sweep:142,slam:96,twin:144}
const velocity={rifle:255,plasma:160,acid:136,arc:206,cryo:380,spore:96,wave:196,coil:220}
function plan(e,p){
  e.dir=Math.sign(p.x-e.x)||-1
  e.attack=e.boss?bossPlan(e,p):attacks[e.id]
  if(e.id===0&&Math.abs(p.x-e.x)<48)e.attack='bash'
  e.range=reach[e.attack]||0
  e.height=e.attack==='slam'?65:e.attack==='flame'?44:31
  e.origin=e.y-(e.boss?26:14)
  const speed=velocity[e.attack]||0
  e.vx=e.dir*speed
  e.vy=e.attack==='wave'?0:clamp((p.y-14-e.origin)*speed/Math.max(32,Math.abs(p.x-e.x)),-speed,speed)
}
function trajectory(c,r,e,vy){
  const slope=vy/Math.abs(e.vx)
  for(let j=0;j<640;j+=4){
    const y=e.origin+j*slope,x=e.x+j*e.dir
    if(y>=ground||y<(r.top||0)||x<0||x>r.width)break
    for(const s of r.platforms)if(!s.oneWay&&!s.broken&&x>=s.x&&x<=s.x+s.w&&y>=s.y&&y<s.y+s.h)return
    c.fillRect(Math.round(x),Math.round(y),3,2)
  }
}
function shoot(e,vy=e.vy){
  const b=bullets.acquire()
  if(!b)return
  b.x=e.x
  b.y=e.origin
  b.owner=e
  b.vx=e.vx
  b.vy=vy
  b.kind=e.attack
  b.damage=e.boss?19:e.elite?16:10
  b.reflected=false
  b.life=6
}
function fire(e,r,p){
  const k=e.attack
  e.active=.19
  if(e.range){
    const dx=(p.x-e.x)*e.dir
    if(dx>=-9&&dx<=e.range+8&&p.y>e.y-e.height&&p.y-28<e.y+2){
      const before=p.hp
      p.combat.takeHit(r,e,e.boss?24:e.elite?17:13)
      if(before>p.hp){
        if(k==='flame')p.burn=2
        if(k==='shock')p.slow=1.5
        if(k==='drain'){p.biomass=Math.max(0,p.biomass-5);e.hp=Math.min(e.maxHP,e.hp+9)}
      }
    }
    if(k==='flame'){
      audio.playFlameThrower()
      for(let i=0;i<14;i++)emit('flame',e.x+i*8*e.dir,e.y-16)
    }else if(k==='piston'||k==='twin'||k==='slam'){
      audio.playPistonBoom()
      emit('explosion',e.x,e.y-5,8)
      if(k==='twin'){r.electrify(e.x,320);e.burst=1;e.delay=.16;e.attack='wave';e.vx=e.dir*196;e.vy=0;e.origin=ground-10}
    }else if(k==='sweep'||k==='saw')audio.playSawGrind()
    else audio.playCleave()
    if(k==='leap'||k==='lunge')e.x=clamp(e.x+e.dir*62,e.left??16,e.right??r.width-16)
  }else{
    shoot(e)
    if(k==='rifle'){
      audio.playRifleBurst()
      emit('brass',e.x,e.origin,3,-e.dir)
      e.burst=2
      e.delay=.09
    }
    if(k==='coil'||k==='arc'){
      r.electrify(e.x,320)
      audio.playElectricCrackle()
      if(k==='coil')shoot(e,e.vy+40)
    }
    if(k==='spore'||k==='acid'&&e.elite){shoot(e,e.vy-42);shoot(e,e.vy+42)}
  }
  e.cycle++
  e.cool=e.boss?(e.phase===3 ? 0.9:1.38):e.elite?1.55:1.9
}
function projectiles(r,p,dt){
  for(let i=bullets.count-1;i>=0;i--){
    const b=bullets.items[i]
    const steps=Math.max(1,Math.ceil(Math.max(Math.abs(b.vx),Math.abs(b.vy))*dt/5))
    let spent=(b.life-=dt)<=0
    for(let j=0;j<steps&&!spent;j++){
      b.x+=b.vx*dt/steps
      b.y+=b.vy*dt/steps
      spent=b.x<0||b.x>r.width||b.y<(r.top||0)||b.y>=ground
      for(const s of r.platforms)if(!s.oneWay&&!s.broken&&b.x>=s.x&&b.x<=s.x+s.w&&b.y>=s.y&&b.y<s.y+s.h)spent=true
      if(spent)break
      if(b.reflected){
        for(const e of r.enemies)if(!e.dead&&Math.abs(e.x-b.x)<=13&&b.y>=e.y-sizes[e.id]&&b.y<=e.y){
          p.combat.hit(e,b.damage,.6,true)
          spent=true
          break
        }
      }else if(Math.abs(p.x-b.x)<=10&&b.y>=p.y-29&&b.y<=p.y+1){
        const hp=p.hp
        p.combat.takeHit(r,b.owner,b.damage,b)
        spent=!b.reflected
        if(p.hp<hp){
          if(b.kind==='cryo')p.slow=2
          if(b.kind==='acid'||b.kind==='spore')p.toxin=2
          if(b.kind==='arc'||b.kind==='coil')p.limbs.glitch=.45
        }
      }
    }
    if(spent){
      if(b.kind==='acid'){stampAcid(b.x,b.y,6);emit('acid',b.x,b.y,7)}
      bullets.release(b)
    }
  }
}
export function updateEnemies(r,p,dt){
  if(r.ambush&&!r.ambushed){
    r.ambushed=true
    r.enemies.push(makeEnemy(6,Math.max(16,p.x-132)),makeEnemy(6,Math.min(r.width-16,p.x+132),1))
  }
  let alive=0
  for(const e of r.enemies){
    e.moving=false
    if(e.dead){e.corpse=Math.max(0,e.corpse-dt);continue}
    alive++
    if(!e.boss&&((r.id===0&&p.x<145&&e.hp===e.maxHP&&!r.alert)||
       Math.abs(e.x-p.x)>402||Math.abs(e.y-p.y)>280)){
      e.cool=Math.max(e.cool,.85);e.active=e.burst=0;continue
    }
    if(e.boss)bossUpdate(e,r,p,dt,makeEnemy)
    if(e.stun||e.finisher||e.reel){e.burst=0;continue}
    e.active=Math.max(0,e.active-dt)
    if(e.burst&&(e.delay-=dt)<=0){shoot(e);e.delay=.09;e.burst--}
    if(e.cool>.5&&!e.active&&!e.burst){
      const dx=p.x-e.x
      e.dir=Math.sign(dx)||1
      const speed=e.boss?e.phase===3?128:53:speeds[e.id]
      const desired=e.boss?75:distances[e.id]
      if(Math.abs(dx)>desired){
        e.x=clamp(e.x+e.dir*speed*dt*(r.alert?1.32:1),e.left??16,e.right??r.width-16)
        e.step+=dt*8
        e.moving=speed>0
      }
      if(e.id===4)e.y=ground-22+Math.sin(r.time*3)*12
    }
    if(e.cool>.5&&e.cool-dt<=.5)plan(e,p)
    e.cool-=dt
    if(e.cool<=0){
      if(!e.attack)plan(e,p)
      fire(e,r,p)
    }
  }
  r.cleared=alive===0
  projectiles(r,p,dt)
}
export function drawEnemies(c,r,p,touch=false){
  for(const e of r.enemies){
    if(e.x<r.cx-165||e.x>r.cx+805||e.dead&&!e.corpse)continue
    const id=e.final?17+e.phase:e.id,size=sizes[id]
    const wind=e.cool<=.5&&!e.stun&&!e.dead&&!e.finisher
    const f=e.dead?e.corpse>.38?6:7:e.flash?5:e.stun||e.finisher?4:e.active?3:wind?2:Math.floor(e.step)%2
    drawUnit(c,e,id,f,size)
    if(e.dead)continue
    if(e.elite&&!wind&&!e.rip)text(c,names[id],clamp(e.x,r.cx+72,r.cx+568),e.y-size-18,GOLD,1,.5)
    if(e.shield)icon(c,'shield',e.x+e.dir*13-8,e.y-26)
    if(e.id===17)icon(c,'arc',e.x-40,e.y-75,80)
    if(e.active&&e.range){
      const key=e.attack==='flame'?'flame':e.attack==='saw'||e.attack==='sweep'?'disc':'slash'
      sprite(c,'icon_'+key,Math.floor(r.time*24),e.x+(e.dir<0?-e.range:0),e.y-e.height,e.dir<0,e.range,e.height)
    }
    if(wind){
      const hot=e.cool<.17,col=hot?pink:gold,y=e.y-size-20
      jewel(c,e.x,y,9,'#0b0a15')
      jewel(c,e.x,y,8,col)
      jewel(c,e.x,y,6,'#160d20')
      text(c,'!',e.x,y-3,col,1,.5)
      const n=Math.max(0,Math.ceil(25*e.cool))
      for(const d of [-1,1])rect(c,e.x+d*(10+n)-2,y,4,2,col)
      if(p.showTelegraphs){
        c.fillStyle=DANGER
        c.globalAlpha=.5
        if(e.range)c.fillRect(Math.round(e.x),Math.round(e.y-e.height),e.dir*e.range,e.height)
        else{
          trajectory(c,r,e,e.vy)
          if(e.attack==='coil')trajectory(c,r,e,e.vy+40)
          if(e.attack==='spore'||e.attack==='acid'&&e.elite){
            trajectory(c,r,e,e.vy-42)
            trajectory(c,r,e,e.vy+42)
          }
        }
        c.globalAlpha=1
      }
    }
    if(!e.boss){
      const x=Math.round(e.x)-18,y=Math.round(e.y)-size-8
      rect(c,x-1,y-1,38,7,'#090819')
      rect(c,x,y,36,2,'#432338')
      const w=Math.ceil(36*e.hp/e.maxHP)
      rect(c,x,y,w,2,e.acid?ACID:e.elite?GOLD:ELEC)
      rect(c,x,y,w,1,'#ffffff68')
      rect(c,x,y+3,36,2,'#342331')
      rect(c,x,y+3,Math.ceil(.36*e.breach),2,WARN)
      for(let j=1;j<=3;j++)rect(c,x+9*j,y+3,1,2,'#221426bb')
    }
    if(e.rip||e.finisher){
      c.globalAlpha=.76+.24*Math.cos(r.time*16)
      const close=Math.hypot(e.x-p.x,e.y-p.y)<=72
      const label=close?(touch?'TAP ':'[E] ')+(e.finisher?'RIP FINISHER':'RIP'):'MOVE CLOSER'
      const x=clamp(e.x,r.cx+84,r.cx+556),y=Math.max(r.cy+79,e.y-size-33)
      const w=24+label.length*8,col=close?leaf:gold
      plate(c,x-w/2,y,w,22,col,true)
      stamp(c,label,x,y+6,col,.5,true)
      c.globalAlpha=1
    }
  }
  for(let i=0;i<bullets.count;i++){
    const b=bullets.items[i]
    const key=b.kind==='cryo'?'cryo':b.kind==='acid'?'acid':b.kind==='spore'?'spore':b.kind==='rifle'?'tracer':b.kind==='wave'?'slash':'plasma'
    icon(c,key,b.x-8,b.y-8)
  }
}
