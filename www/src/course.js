import { ground,clamp,DANGER,WARN,ELEC,ACID,GOLD } from './constants.js'
import { paint } from './art.js'
import { text,icon } from './sprites.js'
import { emit,floatNumber } from './particles.js'
import { audio } from './audio.js'

// Each section has solid land at both edges for the next section and its doors.
export function expand(r){
  const b=r.skin??r.biome,v=r.variant,first=r.type==='START',safe=r.type==='ALTAR'
  const spans=r.abyss?(r.bossRoom?2:r.type==='LONG_CORRIDOR'?12:safe||r.type==='SECTOR_GATE'?4:6+(v+3*b)%4):
    r.bossRoom?2:r.type==='LONG_CORRIDOR'?7:safe||r.type==='SECTOR_GATE'?3:4+(v+b)%3
  r.width=spans*640
  const trials={RELAY_BRIDGE:5,SPINE_WELL:4,LASER_GRID:6,FLOODWAY:7}
  let state=(v*17713+b*79+r.id)>>>0
  let previous=-1
  function section(i){
    if(!r.abyss)return (v+b*3+i*2+Math.floor(i/5))%5
    state=(Math.imul(state,1664525)+1013904223)>>>0
    let pick=(state>>>13)%9
    if(i===1&&first)pick=[5,7,2,6,8,1,4,0,3][b%9]
    if(i%3===1&&trials[r.type]!==undefined)pick=trials[r.type]
    if(pick===previous)pick=(pick+3)%9
    previous=pick
    return pick
  }
  r.platforms=[];r.puddles=[];r.traps=[];r.pads=[];r.gaps=[];r.pickups=[];r.spawns=[]
  r.spike=r.vent=r.vault=false
  r.top=0
  if(r.altar)r.altar.x=first?176:960
  const slab=(x,y,w,kind=4,h=16)=>{
    const s={x,y,w,h,kind,oneWay:kind===4||kind===8,cracked:kind===8,door:kind===5,broken:false}
    r.platforms.push(s)
    r.top=Math.min(r.top,y-138)
    return s
  }
  const floor=(x,w)=>slab(x,ground,w,1,32)
  const pit=(a,z)=>r.gaps.push({a,z})
  const trap=(type,x,y=ground)=>r.traps.push({type,x,y,offset:(v+x%97)*.037})
  const prize=(x,y)=>r.pickups.push({x,y:y-18,taken:false})
  const lift=(x,y,w,dx,dy,phase)=>{
    const s=slab(x,y,w)
    Object.assign(s,{moving:true,x0:x,y0:y,dx,dy,phase})
  }
  const wet=(x,n)=>{
    for(let i=0;i<n;i++)r.puddles.push({x:x+i*16+8,kind:b===5?(i%2?12:13):b===8?12:11,charge:0})
  }
  if(r.bossRoom){
    floor(0,r.width)
    for(let i=0;i<5;i++)slab(96+i*240,i%2?144:208,128)
    wet(544,12)
    return
  }
  const choices=['beam','spikes','crusher','saw','beam','spikes','saw','beam','spikes','crusher','saw','beam']
  for(let i=0;i<spans;i++){
    const x=i*640
    const vault=(r.type==='SECRET_VAULT'||(b===6&&r.type==='COMBAT'))&&i===1
    const tutorial=first&&!i
    const shaft=(r.type==='VERTICAL_SHAFT'||r.type==='SPINE_WELL')&&i===1
    const mode=safe&&i===1?3:shaft?4:section(i)
    const hazard=choices[(b+i)%12]
    if(tutorial){
      floor(x,512);pit(x+512,x+576);floor(x+576,64)
      slab(x+248,212,112);slab(x+380,156,96)
      prize(x+302,212)
      r.spawns.push({x:x+406,forced:0})
      continue
    }
    if(vault){
      floor(x,640)
      slab(x+100,240,96);slab(x+232,188,112)
      slab(x+382,144,192)
      slab(x+464,64,16,5,80)
      r.vault=true;r.cache={x:x+530,y:144}
    }else if(mode===0){
      floor(x,224);pit(x+224,x+416);floor(x+416,224)
      slab(x+128,248,80);slab(x+256,224,64);slab(x+362,207,64)
      lift(x+282,138,84,86,0,i)
      slab(x+96,104,96);prize(x+144,104)
      if(!safe)trap('saw',x+321,ground-6)
    }else if(mode===1){
      // A sealed buttress with stairs on both sides and an upper cache.
      floor(x,640)
      const n=5
      slab(x+272,ground-n*40,96,3,n*40)
      for(let j=1;j<n;j++){
        const d=24+(n-1-j)*53
        slab(x+272-d-64,ground-j*40,64)
        slab(x+368+d,ground-j*40,64)
      }
      slab(x+168,ground-n*40-54,96)
      slab(x+296,ground-n*40-105,80)
      prize(x+336,ground-n*40-105)
      if(!safe)trap('beam',x+320,ground-n*40)
    }else if(mode===2){
      floor(x,144);pit(x+144,x+496);floor(x+496,144)
      slab(x+180,256,58);slab(x+282,232,70);slab(x+403,256,59)
      lift(x+216,162,100,92,0,i)
      slab(x+420,130,104);prize(x+468,130)
      if(!safe)trap('spikes',x+316,232)
    }else if(mode===3){
      floor(x,640)
      slab(x+112,232,104);slab(x+265,176,112,b===2||b===9?8:4)
      slab(x+422,227,96)
      if(!safe){
        trap(hazard,x+240)
        trap(hazard==='crusher'?'beam':'crusher',x+424)
        wet(x+272,7)
      }
      prize(x+315,176)
    }else if(mode===5){
      // Three pressure-sensitive bridges. The highest route is permanent.
      floor(x,154);pit(x+154,x+486);floor(x+486,154)
      for(let j=0;j<3;j++){
        const s=slab(x+182+j*104,246-j%2*37,72)
        if(!safe){s.fragile=true;s.timer=0}
      }
      slab(x+91,209,74);slab(x+469,208,74)
      lift(x+211,142,88,45,0,i)
      slab(x+350,112,96);prize(x+399,112)
      if(!safe)trap('saw',x+320,ground-13)
    }else if(mode===6){
      floor(x,640)
      slab(x+106,236,96);slab(x+218,187,78);slab(x+339,187,78);slab(x+438,236,96)
      lift(x+277,116,88,82,0,i)
      if(!safe){
        trap('beam',x+229);trap('beam',x+411)
        trap('fence',x+320)
      }
      prize(x+320,116)
    }else if(mode===7){
      floor(x,640);wet(x+170,18)
      slab(x+112,240,84);slab(x+232,193,78)
      slab(x+339,193,78);slab(x+450,240,84)
      lift(x+275,ground-28,90,0,-184,i)
      slab(x+190,74,96);slab(x+365,74,96)
      prize(x+235,74);prize(x+418,74)
      if(!safe)trap('coil',x+320)
    }else if(mode===8){
      // Cut through the lower tunnel or climb the split spine for the cache.
      floor(x,640)
      slab(x+279,75,82,3,155)
      for(let j=0;j<4;j++){
        const y=ground-43*(j+1)
        slab(x+85+j*36,y,68)
        slab(x+487-j*36,y,68)
      }
      slab(x+266,19,108);prize(x+317,19)
      if(!safe){trap('spikes',x+320);trap('saw',x+317,75)}
    }else{
      floor(x,640)
      // Alternating shelves, a spring and a counterweight lift create three routes up.
      const count=shaft?(r.abyss?15:11):7
      for(let j=1;j<=count;j++)slab(x+(j%2?216:316),ground-j*48,94)
      const top=ground-count*48
      if(shaft)r.summit={x:x+263,y:top}
      slab(x+114,top,88);slab(x+414,top,96)
      r.pads.push({x:x+158,y:ground,speed:shaft?(r.abyss?1040:865):690})
      lift(x+442,ground-36,80,0,top-ground+36,i)
      prize(x+156,top);prize(x+456,top)
      if(!safe)trap(hazard,x+351)
    }
    if(!safe){
      r.spawns.push({x:x+(i%2?538:122)})
      if((mode===3||mode===4)&&!vault)r.spawns.push({x:x+498})
      if((mode===1||mode===4)&&i%2===0)trap(hazard,x+222)
    }
  }
  // Place a cracked grate in every foundry so seismic legs always have a target.
  if((b===2||b===9)&&!r.platforms.some(s=>s.cracked)){
    const grate=r.platforms.find(s=>s.oneWay&&!s.moving&&s.w>=80)
    if(grate){grate.cracked=true;grate.kind=8}
  }
  if(b===9&&!safe)r.vent=188
  if(b===7||b===5)wet(r.width-128,5)
  r.puddles.sort((a,b)=>a.x-b.x)
}

export function followCamera(g,snap=false){
  const {p,r}=g
  const targetX=clamp(p.x-320+clamp(p.vx*.34,-68,68),0,r.width-640)
  const targetY=clamp(p.y-198,r.top||0,0)
  if(snap){g.camX=targetX;g.camY=targetY}
  else{
    g.camX+=(targetX-g.camX)*.12
    g.camY+=(targetY-g.camY)*.18
  }
  r.cx=Math.round(g.camX);r.cy=Math.round(g.camY)
}

export function movePlatforms(r,p){
  if(!r.gaps)return
  for(const s of r.platforms)if(s.fragile){
    if(!s.timer&&p.floor===s&&p.grounded)s.timer=r.time+.52
    if(!s.timer)continue
    if(r.time>=s.timer+1.8){s.timer=0;s.broken=false}
    else if(r.time>=s.timer){
      if(!s.broken)emit('spark',s.x+s.w/2,s.y,6)
      s.broken=true
    }
  }
  for(const s of r.platforms)if(s.moving){
    const t=(1+Math.sin(r.time*(s.dy ? .92 : 1.55)+s.phase))*.5
    const x=s.x0+s.dx*(s.dx===0?0:2*t-1),y=s.y0+s.dy*t
    if(p.grounded&&p.floor===s&&!p.drop){
      p.x+=x-s.x;p.y=p.peak=y
    }
    s.x=x;s.y=y
  }
}
function cycle(a,t){return (a.offset+t)%3.2}
function pressHeight(t){return 12+96*clamp(Math.min((t-1.6)*7,(2.75-t)*2.5),0,1)}
function sawX(a,t){return a.x+Math.sin((t+a.offset)*2.6)*66}
function hurt(p,r,n){
  if(!p.iframes&&p.hp)p.combat.takeHit(r,{x:p.x-1,trap:true},n)
}
export function traps(r,p,dt){
  if(!r.gaps)return
  if(p.y>336){
    hurt(p,r,10)
    p.x=p.safeX;p.y=p.peak=ground
    p.roll=p.stun=p.vx=p.vy=p.mantle=p.drop=0
    p.diving=false;p.grounded=p.doubleJump=true;p.floor=null;p.third=false
    p.combat.stall=0;p.combat.cancel()
    p.combat.lunge=0;p.iframes=.85
    for(const n of p.scarf){n.x=n.oldX=p.x;n.y=n.oldY=p.y-22}
    emit('spark',p.x,p.y-10,16)
    return
  }
  if(p.grounded&&p.floor?.kind===1&&p.y===ground&&p.x>=p.floor.x+22&&p.x<=p.floor.x+p.floor.w-22&&
    r.traps.every(a=>Math.abs(p.x-a.x)>54)&&r.puddles.every(a=>Math.abs(p.x-a.x)>16)){
    p.safeX=p.x
  }
  for(const a of r.pads)if(Math.abs(p.x-a.x)<19&&p.grounded&&p.y===a.y){
    p.vy=-a.speed;p.grounded=false;p.doubleJump=true;p.coyote=0
    emit('spark',a.x,a.y-4,14);audio.playParry()
  }
  for(const q of r.pickups)if(!q.taken&&Math.hypot(q.x-p.x,q.y-p.y+15)<24){
    q.taken=true;p.biomass+=8
    p.hp=Math.min(p.maxHP,p.hp+6)
    emit('spore',q.x,q.y,10);audio.playUiClick()
    floatNumber(q.x,q.y-15,'+8 BIO')
  }
  for(const a of r.traps){
    const t=cycle(a,r.time),x=a.type==='saw'?sawX(a,r.time):a.x
    const dx=Math.abs(p.x-x),dy=a.y-p.y
    if(a.type==='coil'&&t>=1.6&&t<2.55&&dx<150&&dy>=0&&dy<11&&!p.limbs.count('droidArm'))hurt(p,r,14)
    if(a.type==='fence'&&t>=1.6&&t<2.45&&dx<93&&dy>=-4&&dy<32)hurt(p,r,12)
    if(a.type==='beam'&&t>=1.6&&t<2.45&&dx<11&&dy>=-26&&dy<94)hurt(p,r,12)
    if(a.type==='crusher'&&dx<26&&dy<109&&dy+28>108-pressHeight(t))hurt(p,r,16)
    if(a.type==='spikes'&&t>1.6&&t<2.8&&dx<25&&dy>=-24&&dy<18)hurt(p,r,10)
    if(a.type==='saw'&&Math.hypot(Math.max(0,dx-8),Math.max(0,Math.abs(dy+14)-14))<16)hurt(p,r,12)
  }
}
function fill(c,x,y,w,h,t){
  c.fillStyle=t;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
}
export function drawCourse(c,r){
  if(!r.gaps)return
  const time=r.time
  for(const {a,z} of r.gaps){
    if(z<r.cx||a>r.cx+640)continue
    fill(c,a,ground,z-a,40,'#080616')
    for(let x=a;x<z;x+=5){
      const h=4+3*Math.sin(x*.13+time*5)
      fill(c,x,313-h,5,h+8,'#890e31')
      fill(c,x,313-h,5,1,DANGER)
    }
    for(const x of [a-20,z])for(let i=0;i<4;i++)fill(c,x+i*5,ground,3,4,WARN)
  }
  for(const q of r.pickups)if(!q.taken){
    const y=q.y+Math.round(Math.sin(time*4+q.x)*3)
    fill(c,q.x-9,y-9,18,18,'#092131')
    icon(c,'gene',q.x-8,y-8)
    for(let i=0;i<4;i++)fill(c,q.x+Math.cos(i*1.57+time)*12,y+Math.sin(i*1.57+time)*12,2,2,ACID)
  }
  for(const d of r.doors)if(d.y<ground&&r.cy>d.y+20){
    const y=r.cy+65
    fill(c,d.x-40,y-5,80,17,'#080916ed')
    text(c,'UP TO R'+(d.to+1),d.x,y,ELEC,1,.5)
    for(let i=0;i<6;i++)fill(c,d.x-i,y-14+i,2*i+1,1,ELEC)
  }
  for(const a of r.pads){
    fill(c,a.x-20,a.y-5,40,5,ELEC)
    for(let j=0;j<3;j++)for(let i=0;i<8;i++){
      const y=a.y-16-j*7+i-Math.floor(time*24)%7
      fill(c,a.x-i,y,2,2,ELEC);fill(c,a.x+i,y,2,2,ELEC)
    }
  }
  for(const s of r.platforms)if(s.fragile){
    const hot=s.timer&&s.timer>time
    const t=hot?DANGER:s.broken?'#674056':WARN
    for(let j=0;j<8;j++){
      fill(c,s.x+3+j*9,s.y,5,hot?4:2,t)
      if(!s.broken)fill(c,s.x+6+j*9,s.y+3,3,2,t)
    }
    if(hot)fill(c,s.x,s.y-4,s.w*(s.timer-time)/.52,2,DANGER)
  }
  for(const s of r.platforms)if(s.moving){
    if(s.dy)fill(c,s.x+40,s.y0+s.dy,1,-s.dy,'#608c9b')
    fill(c,s.x,s.y,s.w,2,GOLD)
    for(let i=0;i<3;i++)fill(c,s.x+s.w/2-9+i*8,s.y+3,4,3,WARN)
  }
  for(const a of r.traps){
    if(a.x<r.cx-90||a.x>r.cx+730)continue
    const t=cycle(a,time),x=a.x,y=a.y,warn=t>1&&t<1.6
    if(a.type==='saw'){
      fill(c,x-66,y,132,3,'#574258')
      for(let i=-65;i<66;i+=10)fill(c,x+i,y,4,2,WARN)
      paint(c,'fx/sawDisc',time*20,sawX(a,time)-16,y-16,32)
      continue
    }
    const hot=t>=1.6&&t<(a.type==='spikes'?2.8:2.45)
    const col=hot?DANGER:warn?WARN:'#936450'
    if(warn)text(c,'!',x+2,y-35,WARN,2,.5)
    if(a.type==='fence'){
      for(const d of [-1,1]){
        fill(c,x+90*d-4,y-22,9,22,'#1b1a2e')
        fill(c,x+90*d-3,y-21,7,7,col)
      }
      for(let i=0;i<180;i+=6)fill(c,x-90+i,y-18,3,1,col)
      if(hot){
        fill(c,x-90,y-20,180,6,DANGER)
        fill(c,x-90,y-18,180,2,'#ffecdb')
      }
    }else if(a.type==='coil'){
      const charged=t>=1.6&&t<2.55
      for(const d of [-1,1]){
        fill(c,x+148*d-5,y-22,10,22,'#18112d')
        for(let i=0;i<4;i++)fill(c,x+148*d-6,y-21+i*5,12,2,charged?ELEC:col)
      }
      if(charged)for(let i=-146;i<146;i+=2){
        const h=7+Math.sin(i*.22+t*33)*4+Math.sin(i*.7+t*16)*3
        fill(c,x+i,y-h-2,3,4,ELEC)
        fill(c,x+i,y-h,3,1,'#ffffff')
      }
    }else if(a.type==='spikes'){
      fill(c,x-19,y-4,38,4,'#27202d')
      for(let j=-2;j<=2;j++){
        for(let i=0;i<(hot?18:5);i++)fill(c,x+j*7-2+i*.12,y-i-1,5-i*.22,1,col)
        fill(c,x+j*7,y-(hot?18:5),1,3,'#fee6bc')
      }
    }else if(a.type==='beam'){
      fill(c,x-8,y-98,16,8,'#121328');fill(c,x-6,y-91,12,2,col)
      fill(c,x-8,y-4,16,4,col)
      if(hot){
        fill(c,x-7,y-89,15,85,'#ff174433')
        fill(c,x-2,y-89,5,85,DANGER);fill(c,x,y-89,1,86,'#fff')
      }else for(let j=8;j<88;j+=8)fill(c,x,y-j,1,3,col)
    }else{
      const h=pressHeight(t)
      for(const d of [-1,1]){
        fill(c,x+10*d-3,y-108,6,h,'#353047')
        fill(c,x+10*d-1,y-108,2,h,'#8797ad')
      }
      fill(c,x-22,y-112,44,8,'#161525')
      fill(c,x-20,y-123+h,40,15,'#181525')
      for(let j=0;j<5;j++)fill(c,x-18+j*8,y-120+h,5,6,col)
      fill(c,x-20,y-110+h,40,2,col)
    }
  }
}
