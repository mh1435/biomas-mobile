import { BG, ACID, DANGER, ELEC, WARN, STEEL, SLATE, NECROTIC, GOLD, colors } from './constants.js'
export const sprites=Object.create(null)
export const paper='#f4ead9'
export const sizes=[32,32,48,32,24,24,24,32,32,24,48,48,48,48,48,48,72,72,80,80,80]
export const inks=[ELEC,ACID,WARN,NECROTIC,DANGER,'#ffffff']
export const arms=['boneBlade','acidTentacle','chitinShield','guardArm','droidArm','mutantArm','teslaCoilArm','sawbladeArm']
let g
function bake(key,size,count,draw){
  const sheet=document.createElement('canvas')
  sheet.width=size*count
  sheet.height=size
  g=sheet.getContext('2d')
  g.imageSmoothingEnabled=false
  for(let f=0;f<count;f++){
    g.save()
    g.translate(size*f,0)
    g.beginPath()
    g.rect(0,0,size,size)
    g.clip()
    draw(f,size)
    g.restore()
  }
  sprites[key]={sheet,size,count}
}
export function sprite(ctx,key,frame,x,y,flip=false,w=0,h=w){
  const {size,sheet,count}=sprites[key]
  const width=Math.round(w)||size,height=Math.round(h)||size
  x=Math.round(x)
  y=Math.round(y)
  if(flip){ctx.save();ctx.translate(x+width,y);ctx.scale(-1,1);x=y=0}
  ctx.drawImage(sheet,Math.floor(frame)%count*size,0,size,size,x,y,width,height)
  if(flip)ctx.restore()
}
function rect(x,y,w,h,c){
  g.fillStyle=c
  g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
}
function plate(x,y,w,h,c){
  rect(x,y,w,h,c)
  rect(x+1,y+1,w-2,h-1,BG)
  if(w>5&&h>4)rect(x+2,y+2,w-4,2,SLATE)
}
function line(x,y,a,b,c,r=1){
  const n=Math.max(Math.abs(a-x),Math.abs(b-y),1)
  for(let i=0;i<=n;i++)rect(x+(a-x)*i/n,y+(b-y)*i/n,r,r,c)
}
function disk(x,y,r,c){
  for(let i=-r;i<=r;i++){
    const dx=Math.floor(Math.sqrt(r*r-i*i))
    rect(x-dx,y+i,dx*2+1,1,c)
  }
}
function saw(x,y,r,c,f){
  disk(x,y,r,c)
  disk(x,y,r-2,SLATE)
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4+f*.42
    rect(x+Math.cos(a)*r-1,y+Math.sin(a)*r-1,3,3,c)
  }
  rect(x-1,y-1,3,3,WARN)
}
function hero(f){
  const c=f===16?'#fff':DANGER
  const y=[0,1,1,0,1,0,1,0,0,1,0,5,0,1,1,1,0][f]
  const x=f===15?-3:f===14?4:f===10?2:0
  g.translate(x,y)
  if(f===11){disk(16,12,11,c);disk(16,12,10,BG);line(9,8,21,15,c,2)}
  else {
    plate(9,10,13,13,c)
    plate(12,2,11,10,c)
    plate(6,11,6,11,c)
    plate(21,11,5,10,c)
    for(let i=0;i<4;i++)line(11,12+i*2,15,13+i*2,paper)
    for(let i=0;i<4;i++)line(12,5+i,6-i,i,c)
    if(f===10||f===13)line(22,14,26,0,c,3)
    if(f===14)line(20,14,28,12,paper,3)
    if(f===12)line(16,19,16,30,paper,3)
  }
  rect(17,6,7,2,f===16?'#fff':f===12?ACID:ELEC)
}
bake('hero',32,17,hero)
const pieces=[...arms,'baseLegs','mutantLegs','droidLegs','pistonStriderLegs','baseTorso','guardTorso','mutantTorso','sporeCarapaceTorso','stump','baseArm']
for(const [id,key] of pieces.entries())bake(key,32,24,f=>{
  const c=inks[Math.floor(f/4)],pose=f%4
  const x=[22,16,25,20][pose],y=[15,7,12,18][pose]
  if(id<8||id===17){
    line(20,12,x,y,c,4)
    if(id===0)for(let i=0;i<4;i++)line(x,y+i,31,pose===2?10:1,paper)
    if(id===1)for(let i=0;i<15;i++)rect(x+3*Math.sin(i*.48+pose),y+i,3,2,i%3?c:ACID)
    if(id===2){plate(23,5,7,21,c);rect(26,9,2,13,ELEC)}
    if(id===3){plate(x-4,y,14,6,c);rect(x,y+5,3,3,STEEL)}
    if(id===4){plate(x-4,y-2,11,11,c);rect(x+1,y-1,3,8,STEEL)}
    if(id===5)for(let i=0;i<3;i++)line(x+i*2,y,25+i*3,y+10-i,c,2)
    if(id===6)for(let i=0;i<5;i++)rect(x-1,y-8+i*2,7,1,i%2?c:ELEC)
    if(id===7)saw(x,y,6,c,pose)
    if(pose===2)line(30,0,28,10,c)
  }else if(id<12){
    for(const side of [-1,1]){
      const foot=16+side*[5,8,2,7][pose]
      const end=pose===3&&side<0?26:31
      line(15+side*3,20,foot-1,end-3,c,id===10?5:3)
      line(16+side*3,21,foot,end-3,BG,id===10?3:1)
      rect(foot-2,end-1,6,2,c)
      if(id===9)line(foot,26,foot-5,22,ACID)
      if(id===11)rect(foot-2,24,6,3,WARN)
    }
  }else if(id===16)rect(17,15,4,4,c)
  else{
    if(id===13)plate(8,10,16,12,c)
    if(id===15)for(let i=0;i<5;i++)disk(9+i%2*4,10+i*2,3,c)
    for(let i=0;i<3;i++)line(11,12+i*3,19,12+i*3+(id===14?3:0),c)
  }
})
const enemyColors=[ELEC,'#88bdff',WARN,NECROTIC,ELEC,ACID,DANGER,ELEC,'#ff7328',NECROTIC,'#9bffff',ACID,ELEC,DANGER,WARN,ACID,'#ff5b29',ELEC,'#ffe6c1',WARN,DANGER]
for(const [id,size] of sizes.entries())bake('unit'+id,size,8,f=>{
  const c=enemyColors[id],mid=size/2
  const beast=[5,6,9,13].includes(id)
  const hover=id===4||id===16
  const elite=id>=10&&id<16
  const y=Math.round(size*(beast ? 0.43:.12))+(f===1?1:0)+(f===4?Math.floor(size*.25):0)
  if(f===6||f===7){
    plate(2,size-9,size-4,8,f===6?c:STEEL)
    rect(mid,size-11,6,4,DANGER)
    return
  }
  if(elite){
    for(let i=-1;i<=1;i++)rect(mid+i*5,1,3,5,GOLD)
    rect(mid-5,5,13,2,GOLD)
    for(let i=0;i<10;i++)rect((i*17+f)%size,i*9%size,1,2,c)
  }
  const width=Math.floor(size*(beast ? 0.73:id===2||id>=16 ? 0.6:.42))
  const left=mid-width/2, bottom=size-(hover?7:Math.round(size*.25))
  if(!hover)for(const d of [-1,1]){
    const x=mid+d*(width*.31+(f===1?3:0))
    line(mid+d*width*.24,bottom-3,x,size-4,c,3)
    rect(x-2,size-3,size*.2,3,BG)
    rect(x-2,size-3,size*.2,1,c)
  }
  plate(left,y,width,bottom-y,c)
  const head=beast?mid+width*.3:mid
  plate(head-width*.3,y-1,width*.72,Math.max(7,size*.27),c)
  rect(head,y+3,width*.44,2,f===2?'#fff':DANGER)
  for(let i=0;i<3;i++)rect(left+3,y+size*.3+i*3,width-6,1,i===1?c:STEEL)
  const reach=f===3?5:f===2?-4:0
  if([0,7,8,10,18].includes(id))plate(mid+reach,bottom-9,mid,6,c)
  if(id===1||id===12||id===18)plate(size-10,y+3,8,size-y-5,c)
  if(id===2||id===19)for(const x of [1,size-16])plate(x,bottom-18+reach,15,19,c)
  if(id===8||id===11||id===15)for(let i=0;i<3;i++)disk(left-2,y+6+i*7,4,c)
  if(id===4||id===7)line(1,y+6,size-2,y+6,c,2)
  if(id===14||id===16)saw(size-10,bottom-4,9,c,f)
  if(id===17||id===12)for(const x of [1,size-11])for(let i=0;i<7;i++)rect(x,10+i*4,10,2,ELEC)
  if([3,5,6,9,13,20].includes(id))for(let i=0;i<6;i++)line(left+i*3,y+4,i*2,y-9+i%3*3,c,2)
  if(id===20)for(let i=0;i<10;i++)line(mid,bottom-i*3,i%2?0:size-1,i*7,c,2)
  if(id===4){
    for(const x of [1,17]){
      rect(x,1,6,2,paper)
      rect(x+2,3,2,6,c)
      rect(x,12+f%2,5,2,ELEC)
    }
  }
  if(id===5||id===6||id===13){
    for(let i=0;i<4;i++)line(left+i*width/4,bottom-3,left+i*width/4-3+f%2*4,size-2,c,2)
    if(id===5)for(let i=0;i<4;i++)rect(5+i*3,8-i%2,2,5,ACID)
    if(id===13)line(34,24,44,12,DANGER,3)
  }
  if(id===7){
    plate(3,23,26,9,STEEL)
    rect(10,26,12,2,ELEC)
    rect(22,10,9,4,c)
  }
  if(id===9)for(let i=0;i<4;i++)line(8,13+i,2+i,4+i,c,1)
  if(id===10){line(9,11,28,2,c,2);rect(36,20,12,3,ELEC)}
  if(id===15)for(let i=0;i<4;i++)disk(mid-8+i*5,12+i%2*3,4,i%2?c:NECROTIC)
  if(id===16)for(let i=0;i<3;i++)rect(6+i*8,23,5,20,STEEL)
  if(id===18){rect(19,5,46,5,paper);rect(25,1,32,5,STEEL)}
  if(f===5){
    g.globalCompositeOperation='source-atop'
    rect(0,0,size,size,'#fff')
    g.globalCompositeOperation='source-over'
  }
})
export const tileNames=['EMPTY','SOLID','WALL','EDGE','ONE_WAY','BLAST_DOOR','DENT','SHATTER','CRACKED_GRATE','LOCKED_BIO_GATE','HAZARD_SPIKE','WATER','ACID','SLIME','ARC']
for(let b=0;b<12;b++){
  const c=colors[b]
  bake('tile'+b,16,tileNames.length,f=>{
    if(!f)return
    if(f<=3){
      rect(0,0,16,16,BG)
      rect(1,1,14,14,SLATE)
      rect(1,2,14,2,STEEL)
      rect(3,6,10,7,BG)
      for(let i=0;i<2+b%4;i++)rect(4+i*2,8,1,4,STEEL)
      if(f===1)rect(0,0,16,2,c)
      if(f===3)rect(0,0,2,16,c)
    }else if(f===4||f===8){
      rect(0,0,16,6,BG)
      for(let i=0;i<16;i+=4)rect(i,1,2,4,STEEL)
      rect(0,0,16,1,f===8?WARN:c)
      if(f===8)line(5,0,10,6,WARN)
    }else if(f<10){
      plate(0,0,16,16,f===9?DANGER:STEEL)
      for(let i=0;i<3;i++)line(2,3+i*4,12,1+i*4,f===9?DANGER:WARN,2)
      if(f===6||f===7)line(3,0,11,14,BG,3)
      if(f===7)rect(0,1,16,13,'#0a0a0f')
    }else if(f===10){
      for(let i=0;i<7;i++)rect(8-i,2+i*2,1+2*i,2,i%2?DANGER:paper)
    }else if(f<14){
      rect(0,10,16,6,[ELEC,ACID,NECROTIC][f-11])
      rect(2,9,5,2,paper)
    }else{line(0,10,6,4,ELEC);line(6,4,8,12,ELEC);line(8,12,15,6,ELEC)}
  })
  bake('prop'+b,64,10,f=>{
    if(f===0||f===1||f===2){
      const tint=f===0?ACID:f===1?DANGER:c
      plate(10,4,44,60,tint)
      rect(15,9,34,48,SLATE)
      for(let i=0;i<10;i++)rect(20+i*3,12+i*13%42,1,3,tint)
      rect(17,10,2,43,tint)
      rect(14,58,36,3,tint)
      if(f===0){rect(25,31,14,4,ACID);rect(30,26,4,14,ACID)}
      if(f===1)for(let i=0;i<4;i++)line(20+i*6,20,29+i*3,48,DANGER,2)
      if(f===2){disk(34,24,8,BG);plate(25,31,16,20,BG)}
    }
    if(f===3){plate(0,2,53,10,STEEL);plate(47,4,11,22,STEEL);rect(52,30,2,7,c)}
    if(f===4){plate(2,5,60,59,STEEL);for(let i=0;i<10;i++)rect(7+i*5,18+i*9%20,3,24,'#ff7623')}
    if(f===5)for(let j=0;j<4;j++)for(let i=0;i<64;i++)rect(i,12+j*4+Math.sin(i/20)*32,2,2,j?BG:c)
    if(f===6||f===7){plate(10,6,30,13,STEEL);rect(36,9,6,6,f===6?DANGER:BG)}
    if(f===8)for(let i=0;i<24;i++)line(0,i,i*2,0,i%5?DANGER:BG,2)
    if(f===9)for(let i=0;i<20;i++)line(32,60,32+Math.sin(i)*28,i*7%50,c,2)
  })
}
export const icons='slash plasma cryo flame disc tracer brass health tube shield rush drop gene pip room altar elite boss secret current jump roll lock left right rip inspect map mute perf purge blood ichor acid spark bone spore explosion arc pause'.split(' ')
for(const [id,key] of icons.entries())bake('icon_'+key,16,4,f=>{
  const c=[paper,ELEC,'#bdfaff','#ff6b10',WARN,WARN,GOLD,DANGER,NECROTIC,ELEC,WARN,DANGER,ACID,paper,STEEL,ACID,GOLD,DANGER,NECROTIC,paper][id]||paper
  if(id===0){for(let i=0;i<16;i++)rect(8+6*Math.sin(i*.21),i,2,1,c)}
  else if(id===4||id===21)saw(8,8,6,c,f)
  else if(id===5||id===6)rect(2,7,id===5?13:5,2,c)
  else if(id===7||id===8||id===14||id===29)plate(1,3,14,10,c)
  else if(id===9||id===22){plate(4,1,8,9,id===22?DANGER:c);rect(2,7,12,8,id===22?DANGER:c);rect(7,9,2,4,BG)}
  else if(id===12)for(let i=1;i<15;i++)for(const d of [-1,1])rect(7+d*Math.cos(i*.5)*4,i,2,1,c)
  else if(id===15){rect(2,6,12,4,c);rect(6,2,4,12,c)}
  else if(id===20||id===24||id===23){
    g.translate(8,8)
    if(id!==20)g.rotate(id===24?Math.PI/2:-Math.PI/2)
    line(-6,1,0,-5,c,2);line(0,-5,5,0,c,2);rect(-1,-4,3,11,c)
  }else if(id===25||id===30){line(3,13,12,2,c,2);line(3,3,12,12,c,2)}
  else if(id===26){disk(6,6,5,c);disk(6,6,3,BG);line(9,9,13,13,c,2)}
  else if(id===27){for(let i=0;i<3;i++)plate(1+i*5,2+i%2*2,5,11,c)}
  else if(id===28){rect(2,5,5,6,c);rect(6,3,3,10,c);rect(11,5,2,6,c)}
  else if(id===39){rect(4,3,3,10,c);rect(10,3,3,10,c)}
  else if(id===3||id===10||id===11){disk(8,10,5,c);line(7,2+f,5,9,c,3)}
  else if(id===38){line(1,10,8,3,ELEC);line(8,3,14,11,ELEC)}
  else if(id>=31){
    const tint=['#bf1032',NECROTIC,ACID,ELEC,paper,ACID,WARN][id-31]
    if(id===37)disk(8,8,3+f,tint)
    else rect(6,4,4,id===34?9:6,tint)
  }else{
    disk(8,8,5,c)
    if(id===2||id===18||id===19)disk(8,8,3,BG)
    if(id===16||id===17)for(let i=0;i<3;i++)rect(3+4*i,1,2,5,c)
  }
})
export function icon(ctx,key,x,y,size=16,f=0){sprite(ctx,'icon_'+key,f,x,y,false,size)}

let ctx
function box(x,y,w,h,color) {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
}
// Flatten the cover's quadratic and cubic curves before integer scan conversion.
function path(d,color,width=0){
  const tokens=d.match(/[MLlVCQqZ]|-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/g)
  const points=[]
  let index=0,mode,x=0,y=0
  function read(){return Number(tokens[index++])}
  while(index<tokens.length){
    if(/[A-Za-z]/.test(tokens[index][0]))mode=tokens[index++]
    if(mode==='Z')break
    const relative=mode==='q'||mode==='l'
    const dx=relative?x:0,dy=relative?y:0
    if(mode==='Q'||mode==='q'||mode==='C'){
      const ax=read()+dx,ay=read()+dy,bx=read()+dx,by=read()+dy
      const cubic=mode==='C'
      const endX=cubic?read():bx,endY=cubic?read():by
      for(let j=1;j<=48;j++){
        const t=j/48,u=1-t
        const a=cubic?u*u*u:u*u,b=cubic?3*u*u*t:2*u*t
        const h=cubic?3*u*t*t:0,k=cubic?t*t*t:t*t
        points.push([a*x+b*ax+h*bx+k*endX,a*y+b*ay+h*by+k*endY])
      }
      x=endX
      y=endY
    }else{
      if(mode!=='V')x=read()+dx
      y=read()+dy
      points.push([x,y])
    }
  }
  ctx.fillStyle=color
  if(width){
    const size=Math.max(1,Math.round(width))
    for(let i=1;i<points.length;i++){
      const [x0,y0]=points[i-1],[x1,y1]=points[i]
      const n=Math.ceil(Math.max(1,Math.abs(x1-x0),Math.abs(y1-y0)))
      for(let j=0;j<=n;j++)ctx.fillRect(Math.round(x0+(x1-x0)*j/n-size/2),Math.round(y0+(y1-y0)*j/n-size/2),size,size)
    }
    return
  }
  const crossings=[]
  for(let row=0;row<360;row++){
    crossings.length=0
    let a=points[points.length-1]
    for(const b of points){
      if((a[1]<=row)!==(b[1]<=row))crossings.push(Math.round(a[0]+(row-a[1])*(b[0]-a[0])/(b[1]-a[1])))
      a=b
    }
    crossings.sort((left,right)=>left-right)
    for(let i=1;i<crossings.length;i+=2)ctx.fillRect(crossings[i-1],row,crossings[i]-crossings[i-1],1)
  }
}
function glow(x,y,r,color) {
  const gradient = ctx.createRadialGradient(x,y,0,x,y,r)
  gradient.addColorStop(0,color)
  gradient.addColorStop(1,'transparent')
  box(x-r,y-r,r*2,r*2,gradient)
}
function layer(draw) {
  const surface = document.createElement('canvas')
  surface.width = 640
  surface.height = 360
  ctx = surface.getContext('2d')
  ctx.imageSmoothingEnabled=false
  draw()
  ctx = null
  return surface
}
let seed = 87
function random() {
  seed = (Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
}

// Build the title illustration once at native pixel resolution.
export const title = layer(()=>{
  box(0,0,640,360,BG)
  glow(503,168,288,'#ab071d')
  for(let y=-139;y<=139;y++) {
    const span = Math.sqrt(139*139-y*y)
    box(487-span,166+y,Math.ceil(span*2),1,'rgb('+(210-y*.35)+',17,39)')
  }
  for(let i=0;i<8500;i++) {
    const x = random()*640, y = random()*360
    box(x,y,random()*7+1,1,random()<.5?'#09061028':'#ff20320c')
  }
  const dark = '#090911'
  function tendon(d,w,edge='#8b1729') {
    path(d,edge,w+2)
    path(d,dark,w)
    ctx.save()
    ctx.translate(0,Math.round(-w*.22))
    path(d,'#421323',w*.23)
    ctx.restore()
  }
  for(let i=0;i<25;i++) {
    const x = 440+random()*150
    tendon('M'+x+' 166 C'+(x+random()*230)+' '+(-160*random())+' 588 '+(random()*230)+' 682 '+(random()*267-68),2+random()*12)
  }
  for(let i=0;i<23;i++) {
    tendon('M540 162 C'+(390+random()*230)+' 277 '+(350+random()*360)+' 236 '+(290+random()*420)+' 390',4+random()*21)
  }
  path('M467 358 Q485 261 554 180 L660 164 V370Z',dark)
  for(let i=0;i<12;i++) {
    const y = 160+i*13
    tendon('M505 '+y+' Q571 '+(y+45)+' 662 '+(y-53),11,'#5b1324')
  }
  // Split mandible, sinews and exposed teeth.
  path('M515 145 L469 226 411 245 389 222 397 277 445 265 525 210 558 132Z','#430718')
  path('M496 159 L467 218 409 244 391 228 402 267 473 243 529 179Z','#090610')
  for(let i=0;i<13;i++) {
    const x=402+i*6, y=252-i*2.7
    path('M'+x+' '+y+' l'+(-9+random()*6)+' '+(-15-random()*23)+' l12 31Z',i%3?'#dabca9':'#95565b')
  }
  tendon('M390 218 Q385 249 400 272 Q483 256 531 181',10,'#ed3340')
  for(let i=0;i<6;i++) tendon('M'+(461+i*5)+' 172 l'+(10+i*3)+' '+(72-i*5),2,'#ac1b2b')
  path('M370 173 Q389 85 485 67 Q598 37 613 119 L553 163 498 202 459 180 401 199 373 191Z',dark)
  for(let i=0;i<15;i++) {
    const x=377+i*6, y=186+Math.sin(i*.32)*7
    path('M'+x+' '+y+' l'+(2+random()*5)+' '+(12+random()*25)+' l3 -37Z',i%4?'#efd7bc':'#b26a69')
    box(x,y,5,4,'#891428')
  }
  // Layered cranial plates.
  for(let i=9;i>=0;i--) {
    const x=369+i*12,y=161-i*5
    const d='M'+x+' '+y+' q'+(17+i*2)+' -86 '+(108+i*3)+' -91 l-28 15 64 -4 q-61 16 -83 60 l-24 5Z'
    path(d,'#190f1c')
    path(d,'#93202f',2)
    ctx.save()
    ctx.translate(4,4)
    path(d,dark)
    ctx.restore()
    tendon('M'+(x+7)+' '+y+' q22 -68 92 -86',3,'#56202c')
  }
  path('M363 170 L381 125 410 99 453 88 423 104 478 91 432 121 416 124 403 149 382 159 376 183Z','#430f21')
  path('M363 170 L381 125 410 99 453 88 411 105 384 129Z','#ff514b')
  path('M371 171 L392 128 451 102 421 129 491 109 433 158 389 181 366 178Z',dark)
  path('M382 159 L409 133 457 120 415 144 402 160Z','#731029')
  glow(413,149,48,'#ec0626')
  path('M389 162 L400 147 445 134 417 154Z','#ff2337')
  path('M397 157 L407 147 432 140 415 151Z','#fff2c9')
  box(355,150,108,1,'#ff334860')
  for(let i=0;i<7;i++) {
    tendon('M'+(427+i*10)+' '+(178+i*3)+' q23 -46 101 -65',5,'#531524')
  }
  for(let i=0;i<8;i++) {
    const x=378+random()*56
    box(x,203,1,random()*92,'#af0f25')
  }
  for(let i=0;i<10;i++) tendon('M'+(680-i*13)+' 379 Q'+(530-i*3)+' '+(190+i*16)+' '+(494-i*23)+' 377',13,'#591329')
  for(let i=0;i<4400;i++) {
    const x=random()*640,y=random()*360
    box(x,y,1+Math.floor(random()*3),1,random()<.6?'#00000045':'#ff674613')
  }
  const shade=ctx.createLinearGradient(0,280,0,360)
  shade.addColorStop(0,'transparent')
  shade.addColorStop(1,BG)
  box(0,280,640,80,shade)
  const letters = [
    ['1111110','1100011','1100011','1100011','1111110','1100011','1100011','1100011','1111110'],
    Array(9).fill('11'),
    ['0111110',...Array(7).fill('1100011'),'0111110'],
    ['110000011','111000111','111101111','110111011','110010011',...Array(4).fill('110000011')],
    ['0111110','1100011','1100011','1100011','1111111',...Array(4).fill('1100011')],
    ['0111111','1100000','1100000','1100000','0111110','0000011','0000011','0000011','1111110']
  ]
  let offset=39
  for(const rows of letters) {
    rows.forEach((row,y)=>{
      for(let x=0;x<row.length;x++) if(row[x]==='1') {
        box(offset+x*6,85+y*7,6,7,paper)
        if(y===8) box(offset+x*6,148,1+Math.floor(random()*4),Math.floor(random()*9),'#bc3140')
      }
    })
    offset+=6*(rows[0].length+1)
  }
  for(let i=0;i<480;i++) box(39+random()*264,85+random()*65,1+Math.floor(random()*3),1,'#100d17aa')
})
// Rebuild the cover on a discrete color grid, with opaque 1px runs.
const cover=title.getContext('2d')
const pixels=cover.getImageData(0,0,640,360)
for(let i=0;i<pixels.data.length;i+=4){
  for(let j=0;j<3;j++)pixels.data[i+j]=Math.round(pixels.data[i+j]/8)*8
}
cover.putImageData(pixels,0,0)
export const glyphs={
 A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',
 E:'1f10101e10101f',F:'1f10101e101010',G:'0f10101711110f',H:'1111111f111111',
 I:'0e04040404040e',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',
 M:'111b1515111111',N:'11191513111111',O:'0e11111111110e',P:'1e11111e101010',
 Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',
 U:'1111111111110e',V:'11111111110a04',W:'1111111515150a',X:'11110a040a1111',
 Y:'11110a04040404',Z:'1f01020408101f',
 0:'0e11131519110e',1:'040c040404040e',2:'0e11010204081f',3:'1e01010e01011e',
 4:'02060a121f0202',5:'1f10101e01011e',6:'0e10101e11110e',7:'1f010204080808',
 8:'0e11110e11110e',9:'0e11110f01010e',
 '.':'00000000000c0c',':':'00040400040400','-':'0000001f000000','+':'0004041f040400',
 '/':'01010204081010','%':'19190204081313','>':'10080402040810','<':'01020408040201',
 '[':'0e08080808080e',']':'0e02020202020e','!':'04040404040004',"'":'04040000000000',
 '?':'0e110102040004','|':'04040404040404','=':'00001f001f0000'
}
const compact={
 A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',H:'55755',
 I:'72227',J:'71152',K:'55655',L:'44447',M:'57755',N:'57555',O:'25552',P:'65644',
 Q:'25573',R:'65655',S:'74217',T:'72222',U:'55557',V:'55552',W:'55775',X:'55255',
 Y:'55222',Z:'71247',0:'75557',1:'26227',2:'71247',3:'71217',4:'55711',5:'74617',
 6:'34757',7:'71222',8:'75757',9:'75716','+':'02720','-':'00700','.':'00002',
 '/':'11244','%':'51245',':':'02020','>':'42124','<':'12421','!':'22202','?':'61202',
 '[':'64446',']':'31113',"'":'22000','|':'22222','=':'07070'
}
const fonts=new Map()
for(const color of ['#ffbb6c','#ff5670','#5de4f0','#7e94b4','#d4e5ed','#ffdf94','#b4a1db','#d587ff','#94f46e',paper,BG,DANGER,ELEC,WARN,GOLD,NECROTIC,ACID,STEEL,'#a8b1c2','#ff7b00','#ffffff','#8a0319']){
  const sheet=document.createElement('canvas')
  sheet.width=96*6
  sheet.height=12
  g=sheet.getContext('2d')
  for(const [letter,rows] of Object.entries(glyphs)){
    for(let y=0;y<7;y++)for(let x=0;x<5;x++){
      if(parseInt(rows.slice(y*2,y*2+2),16)&(16>>x))rect((letter.charCodeAt(0)-32)*6+x,y,1,1,color)
    }
  }
  for(const [letter,rows] of Object.entries(compact)){
    for(let y=0;y<5;y++)for(let x=0;x<3;x++){
      if(Number(rows[y])&(4>>x))rect((letter.charCodeAt(0)-32)*6+x,y+7,1,1,color)
    }
  }
  fonts.set(color,sheet)
}
export function text(c,str,x,y,color=paper,scale=1,align=0){
  str=String(str).toUpperCase()
  const src=fonts.get(color)||fonts.get(paper)
  x=Math.round(x-str.length*6*scale*align)
  if(c.canvas.width===480 && scale===1){
    const top=Math.round(y*.75)/.75
    for(let i=0;i<str.length;i++){
      const n=str.charCodeAt(i)-32
      if(n>0&&n<96)c.drawImage(src,n*6,7,3,5,Math.round((x+i*6)*.75)/.75,top,4,5/.75)
    }
    return
  }
  for(let i=0;i<str.length;i++){
    const n=str.charCodeAt(i)-32
    if(n>0&&n<96)c.drawImage(src,n*6,0,5,7,Math.round(x+i*6*scale),Math.round(y),5*scale,7*scale)
  }
}
