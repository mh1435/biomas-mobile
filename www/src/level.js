import { seedHearts,heartAt,drawHearts } from './pulse.js'
import { expand,traps,drawCourse } from './course.js'
import { scenery } from './scenery.js'
import { paint } from './art.js'
import { colors, ground, DANGER, WARN, ELEC, ACID, GOLD, clamp } from './constants.js'
import { sprite, text, tileNames } from './sprites.js'
import { emit } from './particles.js'
export const Tile=Object.freeze(Object.fromEntries(tileNames.map((name,i)=>[name,i])))
export const biomes=['Cryo-Containment Cells','Hydroponic Flesh-Gardens','Bioweapon Foundry',
  "Butcher's Conveyor",'Neural Splicing Wing','Necrotic Drainage Pit','Cyber-Droid Scrapyard',
  'High-Voltage Conduit','Toxic Spore Greenhouse','Incinerator Core','Abyssal Quarantine Vault','The Amalgam Cathedral',
  'Drowned Ossuary','Solar Crucible','Vesicle Hive','Lunar Observatory']
const order=[0,12,1,2,3,13,4,5,6,14,7,8,9,15,10,11]
export function sectorName(room){return biomes[room.skin??room.biome]}
let graph=[]
export function getWorldMap(){return graph}
export function getMinimap(room){return graph.filter(r=>r.biome===room.biome)}
function link(a,b){
  if(!a||!b||a.neighbors.includes(b.id))return
  a.neighbors.push(b.id)
  b.neighbors.push(a.id)
}
function alertNeighbors(){
  for(const id of this.neighbors) graph[id].alert=true
}
function electrify(x,r){
  for(const pool of this.puddles)if(Math.abs(pool.x-x)<=r+16){
    pool.charge=3
    // Ordered tiles form a horizontal flood fill, separated by dry gaps.
    const index=this.puddles.indexOf(pool)
    for(let i=index-1;i>=0&&this.puddles[i+1].x-this.puddles[i].x<=16;i--)this.puddles[i].charge=3
    for(let i=index+1;i<this.puddles.length&&this.puddles[i].x-this.puddles[i-1].x<=16;i++)this.puddles[i].charge=3
  }
}
function layout(room){
  const {type,variant}=room,b=room.skin??room.biome
  const grid=room.tiles=new Uint8Array(40*20)
  function bar(x,y,w,h,kind){
    const s={x:x*16,y:y*16,w:w*16,h:h*16,kind,oneWay:kind===4||kind===8,
      cracked:kind===8,door:kind===5,broken:false}
    room.platforms.push(s)
    for(let row=y;row<y+h;row++)grid.fill(kind,row*40+x,row*40+x+w)
  }
  bar(0,18,40,2,1)
  if(!room.legacy){
    // Catwalks are one way. The lower transit lane remains walkable between every pair of doors.
    const profiles=[
      [[3,14,7],[12,11,5],[18,8,6],[24,12,5],[30,15,7]],
      [[2,12,5],[7,15,6],[15,11,4],[22,14,6],[30,9,7]],
      [[5,15,7],[10,10,5],[16,13,9],[26,10,7],[32,15,4]],
      [[3,14,8],[12,14,8],[21,10,6],[29,14,8]],
      [[4,15,5],[10,12,6],[16,9,7],[22,12,6],[29,15,7]],
      [[2,11,6],[9,14,5],[15,10,6],[20,15,9],[30,12,6]],
      [[5,12,4],[11,15,6],[15,10,4],[22,13,4],[28,10,7]],
      [[4,14,6],[9,10,5],[17,13,6],[23,9,6],[30,14,6]],
      [[3,15,5],[7,11,5],[14,14,6],[20,9,5],[25,13,6],[32,10,5]],
      [[2,12,7],[10,15,5],[16,12,7],[25,15,5],[32,12,5]],
      [[3,10,4],[7,14,4],[14,11,4],[21,15,5],[26,10,5],[32,14,4]],
      [[4,13,8],[15,10,10],[28,13,8]]
    ]
    const place=(x,y,w,kind=4)=>bar(x,y,w,1,kind)
    if(room.bossRoom){
      place(4,13,8);place(16,9,8);place(28,13,8)
    }else if(type==='VERTICAL_SHAFT'){
      bar(8,8,2,6,3);bar(30,8,2,6,3)
      for(let j=0;j<4;j++)place((j+variant)%2?11:21,15-j*3,8)
    }else if(type==='SECRET_VAULT'||(b===6&&type==='COMBAT')){
      place(4,14,7);place(14,10,8);place(23,14,5);place(29,13,8)
      bar(32,8,1,5,5)
      room.vault=true
    }else if(room.type==='START'||room.type==='ALTAR'){
      place(4,13,7);place(29,13,7)
      if(type==='ALTAR')place(16,9,8)
    }else if(type==='SECTOR_GATE'){
      place(8,14,7);place(24,11,8)
    }else{
      const flip=variant%2
      for(const [x,y,w] of profiles[b%12]){
        const ty=Math.min(15,y+variant%3-1)
        place(flip?40-x-w:x,ty,w,(b===2||b===9)&&x===16?8:4)
      }
    }
  }else if(type==='FINAL_BOSS'){
    bar(2,11,2,7,3)
    bar(36,11,2,7,3)
    bar(6,13,7,1,4)
    bar(16,9,8,1,4)
    bar(27,13,7,1,4)
  }else if(type==='VERTICAL_SHAFT'){
    bar(8,9,2,9,3)
    bar(30,8,2,10,3)
    for(let i=0;i<4;i++)bar(12+i%2*7,15-i*3,9,1,4)
    // Open passages underneath both walls.
    for(const s of room.platforms)if(s.kind===3){
      s.h-=64
      for(let y=14;y<18;y++)grid.fill(0,y*40+s.x/16,y*40+s.x/16+2)
    }
  }else if(type==='LONG_CORRIDOR'){
    for(let i=0;i<3;i++)bar(5+i*12,14-i%2*3,5,1,4)
  }else{
    bar(3+variant%4,13+variant%2,7,1,4)
    bar(15,9+variant%3,10,1,b===2||b===9?8:4)
    bar(29,13,7,1,4)
    if(b===6||type==='SECRET_VAULT'){
      bar(32,8,1,5,5)
      room.vault=true
    }
  }
  if(type==='START'||type==='ALTAR')room.altar={x:320,y:ground}
  if(!room.altar&&type!=='SECTOR_GATE'){
    const count=b===5?13:b===11||b===7?8:3
    for(let i=0;i<count;i++){
      const tx=20-Math.floor(count/2)+i
      const kind=b===5?(i%2?12:13):b===8?12:11
      grid[17*40+tx]=kind
      room.puddles.push({x:tx*16+8,kind,charge:0,group:0})
    }
    if(!room.bossRoom&&variant%3===0){
      room.spike=144+variant%2*320
      grid[17*40+room.spike/16]=10
    }
    if(b===9)room.vent=352
  }
  if(room.legacy&&b===2&&!room.altar&&type!=='SECTOR_GATE'&&!room.platforms.some(s=>s.cracked))bar(12,11,8,1,8)
  if(type==='SECTOR_GATE')grid[17*40+37]=9
}
// The six horizontal advances always end at a guarded exit. Vertical offsets
// reserve space above or below the main path for treasure and combat loops.
const routes=['RURRDRRR','URRDRURRR','RRDRRURR','RDRRURRR','URRRDDRRR','RDRURRDRR',
  'RRURDRURR','URRDRRDRR','RURRDRURR','RRDRURDRR','URRDRURDRR','RURDRURDRR','URRDRDRURR','RDRDRURURR','RRURRDRDRU','DRRURURRDR']
export function generate(seed,legacy=false,wide=!legacy,abyss=wide){
  graph=[]
  let state=seed>>>0
  function rand(n){
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return Math.floor(state*n/4294967296)
  }
  let previous=null
  const sectors=abyss?16:12
  for(let b=0;b<sectors;b++){
    const skin=abyss?order[b]:b
    const cells=[]
    function room(x,y,type){
      const r={legacy,abyss,skin,sectors,id:graph.length,x,y,type,biome:b,color:colors[skin],neighbors:[],doors:[],width:640,
        variant:rand(100),platforms:[],puddles:[],enemies:[],alertNeighbors,electrify,
        visited:false,locked:b!==0,alert:false,cleared:false,started:false,
        bossRoom:type==='MID_BOSS'||type==='FINAL_BOSS',time:0}
      graph.push(r)
      cells[y*7+x]=r
      layout(r)
      r.cx=r.cy=0
      if(wide)expand(r)
      return r
    }
    if(!legacy){
      let x=0,y=1
      const path=routes[skin]
      // Mirror paths vertically across the four-row grid without changing their order.
      const flip=abyss&&rand(2)
      if(flip)y=2
      for(let j=0;j<=path.length;j++){
        const step=path[j-1]
        if(step==='R')x++
        if(step==='U')y+=flip?1:-1
        if(step==='D')y+=flip?-1:1
        const end=path.length-j
        const type=!j?'START':!end?skin===11?'FINAL_BOSS':'SECTOR_GATE':
          end===1?skin===3||skin===7?'MID_BOSS':'LONG_CORRIDOR':end===2?'ELITE':end===3?'ALTAR':
          step==='U'||step==='D'?'VERTICAL_SHAFT':'COMBAT'
        const r=room(x,y,type)
        link(previous,r)
        previous=r
      }
      const sides=[]
      for(let j=0;j<4;j++)for(let i=0;i<5;i++){
        if(cells[j*7+i])continue
        const adj=[]
        for(const [u,v] of [[i-1,j],[i+1,j],[i,j-1],[i,j+1]]){
          const n=u>=0&&u<5&&cells[v*7+u]
          if(n&&n.type!=='ELITE'&&n.type!=='LONG_CORRIDOR'&&!n.bossRoom)adj.push(n)
        }
        if(adj.length)sides.push({i,j,adj})
      }
      const count=Math.min(sides.length,(abyss?7:4)+rand(4))
      for(let i=0;i<count;i++){
        const pick=sides.splice(rand(sides.length),1)[0]
        const challenge=abyss&&i>=2&&i<=5?['RELAY_BRIDGE','SPINE_WELL','LASER_GRID','FLOODWAY'][i-2]:null
        const side=room(pick.i,pick.j,!i?'SECRET_VAULT':i===1?'ELITE':challenge||(rand(2)?'COMBAT':'VERTICAL_SHAFT'))
        for(const n of pick.adj)link(side,n)
      }
      continue
    }
    const route=['START',b===1?'VERTICAL_SHAFT':'COMBAT',b===4?'LONG_CORRIDOR':'VERTICAL_SHAFT',
      'ALTAR','ELITE',b===3||b===7?'MID_BOSS':'LONG_CORRIDOR',b===11?'FINAL_BOSS':'SECTOR_GATE']
    for(let x=0;x<7;x++){
      const r=room(x,1,route[x])
      link(previous,r)
      previous=r
    }
    // Grow optional loops along the spine. Boss vestibules always dominate their exit.
    const extra=3+rand(7),upper=3+rand(Math.min(3,extra-2))
    for(let i=0;i<extra;i++){
      const y=i<upper?0:2
      const x=i<upper?i:i-upper
      const side=room(x,y,i===0?'SECRET_VAULT':i===1?'ELITE':rand(2)?'COMBAT':'VERTICAL_SHAFT')
      if(x)link(cells[y*7+x-1],side)
      if(x<=4 && (x===0||x===2||x===4||rand(3)===0))link(cells[7+x],side)
    }
  }
  for(const r of graph){
    for(const id of r.neighbors){
      const next=graph[id]
      const vertical=r.biome===next.biome?Math.sign(next.y-r.y):0
      const x=vertical<0?(wide?688:208):vertical>0?(wide?r.width-688:432):
        (next.biome-r.biome||next.x-r.x)<0?32:r.width-32
      const pad=vertical<0&&r.summit?r.summit:{x,y:ground}
      r.doors.push({x:pad.x,vertical,y:pad.y,to:id,gate:next.biome>r.biome,secret:next.type==='SECRET_VAULT'})
    }
    seedHearts(r)
  }
  return graph
}
export function prompt(room,p){
  for(const e of room.enemies)if(!e.dead&&(e.rip||e.finisher)&&Math.hypot(e.x-p.x,e.y-p.y)<=72)return e.finisher?'RIP FINISHER':'RIP'
  if(heartAt(room,p)>=0)return room.linked?'VEIN':'HEART'
  if(room.vault&&!room.claimed&&Math.abs(p.x-(room.cache?.x??555))<28&&Math.abs(p.y-(room.cache?.y??208))<24&&room.platforms.some(s=>s.door&&s.broken))return 'CACHE'
  if(room.altar&&Math.abs(p.y-ground)<=26&&Math.abs(room.altar.x-p.x)<=32)return 'ALTAR'
  for(const door of room.doors)if(Math.abs(door.x-p.x)<=30&&Math.abs(door.y-p.y)<=26){
    if(room.bossRoom&&!room.cleared&&door.x===room.width-32)return 'BOSS LOCK'
    if(door.gate&&!room.open&&!p.combat.keys)return 'ELITE KEY OR RIP'
    return door.secret?'VAULT':'DOOR'
  }
  return ''
}
export function hazards(r,p,dt){
  r.time+=dt
  traps(r,p,dt)
  p.surface=(r.skin===1||r.skin===14)?'flesh':'metal'
  let hurt=false
  for(const pool of r.puddles){
    pool.charge=Math.max(0,pool.charge-dt)
    if(pool.charge){
      for(const e of r.enemies)if(!e.dead&&Math.abs(e.x-pool.x)<12&&e.y>=ground-4)e.electric=Math.max(e.electric,1.1)
    }
    if(Math.abs(p.x-pool.x)>8||p.y<ground-4)continue
    p.surface='wet'
    if(pool.kind===13)p.slow=.3
    if(pool.kind===12)p.toxin=1
    if(pool.charge&&!p.limbs.count('droidArm'))hurt=true
  }
  if(r.spike&&Math.abs(p.x-r.spike-8)<4.8+8&&p.y>ground-10)hurt=true
  if(r.skin===8&&!r.altar){
    const x=320+180*Math.sin(r.time*.5)
    if(Math.random()<.25)emit('spore',x,ground-16)
    if(Math.abs(p.x-x)<23 && p.y>ground-52)p.toxin=1
  }
  if(r.vent){
    if(r.time%3<.8){
      emit('flame',r.vent,ground,3)
      if(Math.abs(p.x-r.vent)<17&&p.y>ground-58)p.burn=1.6
      for(const e of r.enemies)if(Math.abs(e.x-r.vent)<22)e.flame=1
    }
    const slag=96+Math.floor(r.time/2)%5*96
    if(Math.abs(p.x-slag)<16&&Math.abs(p.y-14-r.time%2*160)<14)hurt=true
  }
  if(hurt&&!p.iframes){
    p.combat.selfDamage(8,'incoming')
    p.iframes=.55
  }
  if(!Number.isFinite(p.x+p.y+p.vx+p.vy)||p.y>360){
    p.x=96
    p.y=p.peak=ground
    p.vx=p.vy=p.mantle=0
  }
  p.x=clamp(p.x,8,r.width-8)
  p.y=Math.max((r.top||0)+76,p.y)
}
const tilesets=['cryo','hydroponic','foundry','butcher','neural','necrotic','scrapyard','conduit','greenhouse','incinerator','abyssal','cathedral']
export function drawLevel(c,r,p,nextDoor=null,touch=false){
  const b=r.skin??r.biome,tile='tile'+b%12,prop='prop'+b%12
  c.fillStyle=b===10?'#040407':'#10101b'
  c.save()
  c.translate(r.cx,r.cy)
  c.fillRect(0,0,640,360)
  scenery(c,r,p)
  c.restore()
  if(r.altar)paint(c,'env/spliceAltar',r.time*3,r.altar.x-38,214,76)
  if(b===3)for(let j=0;j<19;j++)sprite(c,tile,4,(j*36+Math.floor(r.time*32))%672-16,311,false,30,10)
  if(b===1||b===5||b===11)sprite(c,prop,8,0,48)
  for(const s of r.platforms){
    if(s.x+s.w<r.cx-8||s.x>r.cx+648)continue
    if(s.broken){
      if(s.door)sprite(c,tile,7,s.x,s.y+s.h-16)
      continue
    }
    for(let x=0;x<s.w;x+=16)for(let y=0;y<s.h;y+=16){
      if(s.kind===1&&b>=12){
        const X=s.x+x,Y=s.y+y
        c.fillStyle=['#113039','#402130','#291835','#151730'][b-12];c.fillRect(X,Y,16,16)
        c.fillStyle='#080916';c.fillRect(X+1,Y+3,14,13)
        c.fillStyle=r.color+'80';c.fillRect(X+2,Y+4,12,1)
        for(let i=0;i<8;i++){
          const a=b===12?Math.abs(4-i):b===13?i:b===14?Math.abs(4-i)*2:3
          c.fillRect(X+3+i,Y+6+a,2,b===15?3:1)
        }
        continue
      }
      if(s.kind===1&&paint(c,'tile/'+tilesets[b],y?1:x%80===0?4:0,s.x+x,s.y+y,16))continue
      sprite(c,tile,s.dented?6:s.kind,s.x+x,s.y+y)
    }
    if(!s.door){
      c.fillStyle=r.color
      c.fillRect(s.x,s.y,s.w,1)
      c.fillStyle='#efe4d9'
      for(let i=0;i<s.w;i+=32)c.fillRect(s.x+i,s.y,5,1)
    }
    if(s.door)text(c,'PISTON',s.x+8,s.y-10,WARN,1,.5)
    if(s.cracked)text(c,'SLAM',s.x+80,s.y+8,WARN,1,.5)
  }
  for(const pool of r.puddles){
    sprite(c,tile,pool.kind,pool.x-8,ground-16)
    if(pool.charge)sprite(c,tile,14,pool.x-8,ground-20)
  }
  drawCourse(c,r)
  drawHearts(c,r,p,touch)
  if(r.vault&&!r.claimed){
    const x=r.cache?.x??555,y=r.cache?.y??208
    sprite(c,'icon_gene',0,x-9,y-20,false,18)
    if(r.platforms.some(s=>s.door&&!s.broken))sprite(c,'icon_lock',0,x-7,y-35)
  }
  if(r.spike)sprite(c,tile,10,r.spike,ground-16)
  if(r.vent){
    sprite(c,'icon_flame',Math.floor(r.time*8),r.vent-8,ground-18)
    sprite(c,tile,8,88+Math.floor(r.time/2)%5*96,r.time%2*160)
  }
  if(r.skin===10){
    c.fillStyle='#00000099'
    c.fillRect(r.cx,r.cy+46,640,242)
  }

  for(const d of r.doors){
    const dest=graph[d.to]
    if(dest.bossRoom)paint(c,'env/bossGate',r.time*2,d.x-32,d.y-64,64)
    else{
      c.fillStyle='#0a0a0f'
      c.fillRect(d.x-16,d.y-48,32,48)
      const color=d.secret||dest.type==='ELITE'?WARN:b===10?DANGER:r.color
      c.fillStyle=color
      c.fillRect(d.x-16,d.y-48,32,2)
      c.fillRect(d.x-16,d.y-48,2,48)
      c.fillRect(d.x+14,d.y-48,2,48)
      for(const dir of [-1,1]){
        c.fillStyle='#213249'
        c.fillRect(d.x+dir*18-1,d.y-43,3,43)
        for(let i=0;i<3;i++){
          c.fillStyle=color
          c.fillRect(d.x+dir*18-1,d.y-10-i*7,3,3)
        }
      }
      if(d.gate&&!r.open)sprite(c,tile,9,d.x-8,d.y-29)
      else if(d.vertical){
        const sign=d.vertical
        c.fillStyle=ELEC
        c.fillRect(d.x-1,d.y-32,3,14)
        for(let i=0;i<7;i++)c.fillRect(d.x-i,d.y-25+sign*(7-i),2*i+1,2)
      }else text(c,d.x<r.width/2?'<':'>',d.x,d.y-31,color,2,.5)
    }
    const label=d.secret?'?':dest.bossRoom?'BOSS':d.gate?'GATE':String(dest.id+1).padStart(2,'0')
    if(d===nextDoor){
      const h=d.y-70-Math.round(Math.sin(r.time*5)*2)
      c.fillStyle=GOLD
      for(let i=0;i<5;i++)c.fillRect(d.x-i,h-i,2*i+1,1)
      for(const side of [-1,1]){
        c.fillRect(d.x+side*21,d.y-51,2,12)
        c.fillRect(d.x+side*21,d.y-13,2,12)
      }
    }
    const y=d.y-60
    c.fillStyle='#080916'
    c.fillRect(d.x-15,y-2,30,11)
    text(c,label,d.x,y,d===nextDoor?GOLD:d.secret||dest.type==='ELITE'?WARN:dest.bossRoom?DANGER:ELEC,1,.5)
  }
}
