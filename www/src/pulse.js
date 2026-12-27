import { ELEC, DANGER, GOLD, ACID, WARN, BG, clamp } from './constants.js'
import { text, paper } from './sprites.js'
import { backdrop, stamp, command, plate, specimen, shine, jewel, sky, light, gold, rail } from './forge.js'
import { audio } from './audio.js'
import { emit } from './particles.js'
import { pulse } from './impacts.js'

const dim='#a8b1c2',ink='#080914',line='#34354e'
const colors=[DANGER,ELEC,GOLD]
const names=['ARM','LEGS','TORSO']
const emblems=['boneBlade','pistonStriderLegs','baseTorso']
const traits=[
  [['Razor sinew','+15% direct damage'],['Quick splice','+15% attack speed'],['Rupture','+30 pulse damage']],
  [['Long stride','+15% run speed'],['Kickback','Air hit restores jump'],['Fault line','+40 slam radius']],
  [['Second heart','+25 max HP and heal 25'],['Slow decay','-30% passive rot'],['Scavenger','Heal 3 HP per kill']]
]
const spare=['Replenish','Heal 15 and gain 12 BIO']
function box(c,x,y,w,h,t){
  c.fillStyle=t
  c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
}
function frame(c,x,y,w,h,edge,bg=ink){
  box(c,x,y,w,h,edge);box(c,x+1,y+1,w-2,h-2,bg)
}
function thread(c,x,y,u,v,col,size=1){
  const n=Math.max(Math.abs(x-u),Math.abs(y-v),1)
  for(let i=0;i<=n;i++)box(c,x+(u-x)*i/n,y+(v-y)*i/n,size,size,col)
}
function disc(c,x,y,rx,ry,col){
  for(let i=-ry;i<=ry;i++){
    const dx=Math.round(rx*Math.sqrt(1-i*i/(ry*ry)))
    box(c,x-dx,y+i,2*dx+1,1,col)
  }
}
// The pair lives on fixed catwalks. Both ends are usable, even on a return visit.
export function seedHearts(r){
  if(!r.abyss||r.bossRoom||r.type==='SECTOR_GATE')return
  const ends=[]
  for(const u of [430,r.width-820]){
    let best=Infinity,at=null
    for(const s of r.platforms){
      if(!s.oneWay||s.moving||s.cracked||s.fragile||s.w<60)continue
      const x=Math.round(s.x+s.w/2)
      if(r.doors.some(d=>Math.abs(d.x-x)<60&&Math.abs(d.y-s.y)<60))continue
      if(r.traps.some(t=>Math.abs(t.x-x)<90&&Math.abs(t.y-s.y)<60))continue
      if(r.platforms.some(w=>!w.oneWay&&w.y<s.y&&w.y+w.h>s.y-48&&w.x<x+24&&w.x+w.w>x-24))continue
      const score=Math.abs(x-u)+Math.abs(s.y-170)*.72
      if(score<best){at={x,y:s.y};best=score}
    }
    if(!at)return
    ends.push(at)
  }
  if(ends[1].x-ends[0].x<560)return
  r.hearts=ends
  r.linked=false
}
export function heartAt(r,p){
  if(!r.hearts||!p.grounded)return -1
  for(let i=0;i<2;i++){
    const z=r.hearts[i]
    if(Math.abs(z.x-p.x)<34&&Math.abs(z.y-p.y)<8)return i
  }
  return -1
}
export function useHeart(g,index){
  const {p,r}=g
  if(r.linked){
    const from=r.hearts[index],to=r.hearts[1-index]
    p.combat.cancel()
    p.combat.stall=p.combat.lunge=0
    p.roll=p.stun=p.vx=p.vy=p.drop=p.mantle=0
    p.diving=false
    p.face=to.x>from.x?1:-1
    p.x=to.x;p.y=p.peak=to.y
    p.floor=r.platforms.find(s=>!s.broken&&s.y===to.y&&s.x<=p.x&&s.x+s.w>=p.x)
    p.doubleJump=p.grounded=true
    p.iframes=1
    p.transit=.42
    for(const n of p.scarf){n.x=n.oldX=p.x;n.y=n.oldY=p.y-20}
    emit('spark',p.x,p.y-22,22)
    pulse('guardTorso','guard',p.x,p.y-15)
    audio.playElectricCrackle()
    return
  }
  g.go('HEART')
  g.cursor=Math.max(0,p.samples.findIndex(v=>v>0))
}
export function openGenome(g){
  g.go('GENOME')
}
function leave(g){
  g.go(g.state==='GENOME'?'INSPECTOR':'PLAYING')
}
function learn(g){
  const {p,r,cursor:i}=g
  if(g.state!=='HEART'||r.linked||!p.samples[i]||heartAt(r,p)<0)return
  p.samples[i]--
  const perk=traits[i][p.genes[i]]
  if(perk){
    p.genes[i]++
    p.limbs.refresh()
    if(i===2&&p.genes[i]===1)p.hp=Math.min(p.maxHP,p.hp+25)
  }else{
    p.biomass+=12;p.hp=Math.min(p.maxHP,p.hp+15)
  }
  r.linked=true
  p.iframes=Math.max(p.iframes,.65)
  p.notice=(perk||spare)[0]+'    /    VEIN OPEN'
  p.noticeTime=2.3
  emit(['blood','spark','bone'][i],p.x,p.y-16,24)
  audio.playGeneUnlock()
  g.go('PLAYING')
  g.checkpoint()
}
export function heartInput(g,k){
  if(k.PAUSE||k.INSPECT||k.MAP){leave(g);return}
  if(k.RIGHT||k.DOWN)g.cursor=(g.cursor+1)%3
  if(k.LEFT||k.UP)g.cursor=(g.cursor+2)%3
  for(let i=0;i<3;i++)if(k['MUT'+(i+1)])g.cursor=i
  if(k.INTERACT||k.JUMP)g.state==='GENOME'?leave(g):learn(g)
}
export function heartTap(g,x,y){
  if(y>301&&x<176)leave(g)
  else if(y>=301&&x>360)g.state==='GENOME'?leave(g):learn(g)
  else if(y>=75&&y<278&&x>=17&&x<623)g.cursor=Math.floor((x-17)/202)
}

// Pre-render the pulsing organ, enamel ribs and vessels on the pixel grid.
function organ(active,n){
  const sheet=document.createElement('canvas')
  sheet.width=86;sheet.height=76
  const c=sheet.getContext('2d')
  const k=[0,1,3,1,0,2,0,0][n],color=active?ELEC:'#ff3158'
  const light=active?'#b4ffff':'#ffd0a5',mid=active?'#147584':'#a11140'
  for(let i=-4;i<=4;i++){
    const x=42+i*9,u=42+i*3,h=i%2?70:65
    thread(c,x,72,x+2,h,'#612040',3)
    thread(c,x+2,h,u,54,mid,3);thread(c,x+2,h,u,54,color)
    thread(c,u,22,x+6,10,mid,2);thread(c,x+6,10,x+6,3,color)
  }
  disc(c,43,38,23,26,'#210f25')
  for(const d of [-1,1]){
    for(let i=0;i<4;i++){
      const a=43+d*(23-i*2),y=30+i*8
      thread(c,a,y,43+d*(30-i*2),y-13,'#442d46',5)
      thread(c,a,y,43+d*(29-i*2),y-13,'#dbc5b9',2)
      thread(c,a,y,43+d*13,y+7,'#ba8190',3)
    }
  }
  for(const d of [-1,1]){
    const x=43+d*7
    disc(c,x,33,10+k,13+k,mid);disc(c,x-1,31,8+k,10+k,color)
    disc(c,x-3,26,3,3,light)
    thread(c,x,39,44,55,mid,9)
    thread(c,x,37,44,52,color,6)
    thread(c,x+2,37,43+d*14,42,mid,2)
  }
  disc(c,43,38,8,11,'#3a102c');disc(c,43,38,6,9,ink)
  disc(c,43,38,2+k,7,light);box(c,43,31,1,14,paper)
  for(const d of [-1,1]){
    thread(c,43+d*19,28,43+d*11,16,'#a9a0aa',4)
    thread(c,43+d*11,16,43+d*10,8,paper,2)
    thread(c,43+d*20,48,43+d*6,59,'#ddbeae',3)
  }
  return sheet
}
const hearts=Array.from({length:16},(_,i)=>organ(i>7,i%8))
export function drawHearts(c,r,p,touch=false){
  if(!r.hearts)return
  const t=r.time,ready=p.samples.some(v=>v>0)
  for(const h of r.hearts){
    const x=h.x,y=h.y
    if(x<r.cx-60||x>r.cx+700||y<r.cy||y>r.cy+434)continue
    const col=r.linked?ELEC:DANGER
    for(let i=4;i>0;i--)disc(c,x,y-28,15+i*7,12+i*7,col+'11')
    c.drawImage(hearts[(r.linked?8:0)+Math.floor(t*9)%8],x-34,y-59,68,60)
    for(let i=0;i<9;i++){
      const a=i*4.5+t*2
      box(c,x+Math.sin(a)*31,y-6-(i*11+t*18)%58,2,2,i%3?col:paper)
    }
    const near=heartAt(r,p)===r.hearts.indexOf(h)
    const label=near?(touch?'TAP ':'[E] ')+(r.linked?'RIDE':'SPLICE'):r.linked?'VEIN':ready?'SPLICE':'HEART'
    const w=near?76:46
    frame(c,x-w/2,y-73,w,12,col)
    text(c,label,x,y-70,near?gold:ready||r.linked?paper:dim,1,.5)
  }
}
export function drawGenome(c,g,t){
  const {p,cursor}=g,reading=g.state==='GENOME'
  backdrop(c,t)
  for(let i=0;i<42;i++){
    const x=(i*89)%640
    thread(c,x,0,x+Math.sin(i)*75,128,'#241326',2)
    thread(c,x,360,x+Math.sin(i)*75,268,'#21152b',2)
  }
  box(c,0,0,640,2,DANGER)
  c.drawImage(hearts[Math.floor(t*10)%8],8,-2,86,76)
  stamp(c,reading?'GENETIC MEMORY':'THE HEART',99,17,paper)
  text(c,reading?'TRAITS LAST UNTIL THIS RUN ENDS':'SPEND ONE SAMPLE TO OPEN A VEIN',99,42,dim)
  text(c,'SAMPLES  '+p.samples.reduce((a,b)=>a+b,0),612,21,ELEC,1,1)
  text(c,'TRAITS  '+p.genes.reduce((a,b)=>a+b,0)+' / 9',612,41,GOLD,1,1)
  for(let i=0;i<3;i++){
    const x=17+i*202,tint=shine(colors[i]),active=i===cursor,rank=p.genes[i]
    plate(c,x,76,196,197,tint,active,'#0d101e')
    stamp(c,(i+1)+' '+names[i],x+12,89,tint,0,true)
    text(c,p.samples[i]+(p.samples[i]===1?' SAMPLE':' SAMPLES'),x+184,90,p.samples[i]?paper:dim,1,1)
    specimen(c,emblems[i],x+98,118,tint,active,t,54)
    rail(c,x+15,158,166,active?tint:line)
    box(c,x+16,172,1,66,line)
    for(let j=0;j<3;j++){
      const obtained=rank>j,next=rank===j,y=165+j*33
      jewel(c,x+16,y+7,5,obtained||next?tint:line)
      jewel(c,x+16,y+7,3,obtained?tint:BG)
      stamp(c,traits[i][j][0],x+28,y+1,obtained?tint:next?paper:'#7e94b4',0,true)
      text(c,traits[i][j][1],x+28,y+15,obtained||next?light:dim)
    }
  }
  const eligible=p.samples[cursor]>0
  text(c,reading?'FILLED DIAMONDS MARK YOUR LEARNED TRAITS':eligible?
    (p.genes[cursor]===3?spare[1]:g.touch?'KEEP YOUR LIMB  /  THEN TAP RIDE AT THE HEART':'KEEP YOUR LIMB   /   E AGAIN TO RIDE THE VEIN'):
    'RIP '+(cursor===0?'AN ARM':cursor===1?'LEGS':'A TORSO')+' TO EARN THIS SAMPLE',320,287,eligible||reading?ACID:WARN,1,.5)
  command(c,17,307,142,36,'[P] BACK')
  text(c,g.touch?'TAP TO SELECT':'1 / 2 / 3  SELECT',262,321,dim,1,.5)
  const tint=reading?ELEC:eligible?colors[cursor]:line
  command(c,366,307,251,36,reading?'[E] INVENTORY':eligible?'[E] '+(traits[cursor][p.genes[cursor]]||spare)[0]:'NO SAMPLE',reading||eligible,tint)
}
export function drawTransit(c,p){
  if(!p.transit)return
  const u=p.transit/.42
  for(let i=0;i<38;i++){
    const y=i*10,x=(i*53-(1-u)*960*p.face+1280)%840-100
    box(c,x,y,Math.round(150*u),2,i%3?ELEC:paper)
  }
  c.globalAlpha=u*.53;box(c,0,0,640,360,'#002537');c.globalAlpha=1
}
