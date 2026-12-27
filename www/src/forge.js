import { glyphs, text, paper } from './sprites.js'
import { relic } from './relics.js'
import { ELEC, DANGER, GOLD, ACID, NECROTIC, WARN } from './constants.js'
export const dusk='#7e94b4', light='#d4e5ed', gold='#ffdf94', pink='#ff5670',sky='#5de4f0',leaf='#94f46e',violet='#d587ff'
export function shine(t){
  return t===DANGER?pink:t===ELEC?sky:t===GOLD?gold:t===ACID?leaf:t===NECROTIC?violet:t===WARN?'#ffbb6c':t
}
export function rect(c,x,y,w,h,t){
  c.fillStyle=t
  c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
}
function canvas(w,h){
  const sheet=document.createElement('canvas')
  sheet.width=w;sheet.height=h
  return sheet.getContext('2d')
}
export function jewel(c,x,y,n,t){
  for(let i=-n;i<=n;i++)rect(c,x-n+Math.abs(i),y+i,(n-Math.abs(i))*2+1,1,t)
}
function star(c,x,y,t,n=3){
  rect(c,x-n,y,n*2+1,1,t);rect(c,x,y-n,1,n*2+1,t)
  rect(c,x-1,y-1,3,3,paper)
}
function line(c,x,y,u,v,t,s=1){
  const n=Math.max(Math.abs(x-u),Math.abs(y-v),1)
  for(let i=0;i<=n;i++)rect(c,x+(u-x)*i/n,y+(v-y)*i/n,s,s,t)
}
// A heavier, high-contrast cut of the bitmap alphabet for names and actions.
const headings=new Map()
function lettering(col,small){
  const w=small?8:11,h=small?9:14
  const c=canvas(w*96,h+2)
  for(const [key,rows] of Object.entries(glyphs)){
    const x=(key.charCodeAt(0)-32)*w
    for(let i=0;i<7;i++)for(let j=0;j<5;j++){
      if(!(parseInt(rows.slice(i*2,i*2+2),16)&(16>>j)))continue
      const u=x+(small?[0,2,3,4,5]:[0,2,4,6,7])[j],v=small?[0,1,2,4,5,6,8][i]:2*i
      rect(c,u,v+2,small?2:3,2,'#030510')
    }
    for(let i=0;i<7;i++)for(let j=0;j<5;j++){
      if(!(parseInt(rows.slice(i*2,i*2+2),16)&(16>>j)))continue
      const u=x+(small?[0,2,3,4,5]:[0,2,4,6,7])[j],v=small?[0,1,2,4,5,6,8][i]:2*i
      const dh=small&&[0,1,3,4,6].includes(i)?1:2
      rect(c,u,v,small?2:3,dh,col)
      if(!i)rect(c,u,v,small?2:3,1,'#ffffff95')
      if(i>=4)rect(c,u,v,small?2:3,dh,'#240c3530')
    }
  }
  return c.canvas
}
export function stamp(c,str,x,y,col=paper,align=0,small=false){
  if(small&&c.canvas.width===480)return text(c,str,x,y,col,4/3,align)
  const key=col+small
  if(!headings.has(key))headings.set(key,lettering(col,small))
  const src=headings.get(key),w=small?8:11
  str=String(str).toUpperCase()
  x=Math.round(x-str.length*w*align)
  for(let i=0;i<str.length;i++){
    const n=str.charCodeAt(i)-32
    if(n>0&&n<96)c.drawImage(src,n*w,0,w,src.height,x+w*i,y,w,src.height)
  }
}
function bevel(c,x,y,w,h,t,d=3){
  rect(c,x,y+d,w,h-2*d,t)
  for(let i=0;i<d;i++){
    rect(c,x+d-i,y+i,w-2*(d-i),1,t)
    rect(c,x+d-i,y+h-1-i,w-2*(d-i),1,t)
  }
}
const plates=new Map()
function face(w,h,col,active,fill){
  const c=canvas(w,h),t=active?shine(col):'#47536c'
  bevel(c,0,0,w,h,'#030511',4)
  bevel(c,1,1,w-2,h-2,t,3)
  bevel(c,2,2,w-4,h-4,fill,3)
  if(active)bevel(c,2,2,w-4,h-4,col+'18',3)
  rect(c,5,3,w-10,1,active?col+'80':'#333452')
  rect(c,4,h-4,w-8,2,'#040412aa')
  rect(c,4,4,w-8,Math.min(11,Math.floor(h/2)-5),'#d0e3ff06')
  for(let i=0;i<(h>65?24:6);i++){
    const y=5+((i*19+3)%(h-10))
    rect(c,5+((i*51+4)%(w-14)),y,i%4+1,1,'#ede5f508')
  }
  for(const u of [-1,1])for(const v of [-1,1]){
    const x=u===1?1:w-2,y=v===1?1:h-2
    const a=active?paper:v===1?'#abb9c5':'#68718c'
    const wide=w>70&&h>55
    line(c,x+u*3,y,x+u*(wide?12:5),y,a)
    line(c,x,y+v*3,x,y+v*(wide?9:4),t)
    line(c,x,y+v*3,x+u*3,y,a)
    if(wide){
      rect(c,x+4*u,y+4*v,2,2,t)
      line(c,x+u*7,y+v*2,x+u*2,y+v*7,t)
      rect(c,x+u*15,y,3,1,t)
    }
  }
  return c.canvas
}
export function plate(c,x,y,w,h,col=sky,active=false,fill='#111326'){
  const key=w+'-'+h+col+active+fill
  if(!plates.has(key))plates.set(key,face(w,h,col,active,fill))
  c.drawImage(plates.get(key),Math.round(x),Math.round(y))
}
export function command(c,x,y,w,h,label,sel=false,col=sky,align=.5){
  const t=shine(col)
  plate(c,x,y,w,h,t,sel,sel?'#201526':'#121426')
  if(sel){
    rect(c,x+4,y+6,3,h-12,t)
    rect(c,x+w-7,y+6,3,h-12,t)
    if(w>115){
      jewel(c,x+14,y+Math.floor(h/2),3,t)
      jewel(c,x+w-15,y+Math.floor(h/2),3,t)
    }
  }
  const short=label.length*8<w-(sel&&w>115?42:16)&&h>=24
  const tx=x+(align?w*align:sel&&w>115?26:14),ty=y+Math.floor((h-(short?9:7))/2)
  if(short)stamp(c,label,tx,ty,sel?t:light,align,true)
  else text(c,label,tx,ty,sel?t:paper,1,align)
}
export function rail(c,x,y,w,t='#454568'){
  rect(c,x,y,w,1,t)
  jewel(c,x,y,2,t);jewel(c,x+w,y,2,t)
}
const frames=new Map()
function halo(t){
  const c=canvas(128,128)
  for(let y=-63;y<64;y++)for(let x=-63;x<64;x++){
    const d=Math.round(Math.sqrt(x*x+y*y))
    if(d>=63)continue
    let a=(1-d/63)**2*.62
    if(d===52||d===48)a=.25
    if(d===56||d===42)a=.1
    if((x+y)%3===0)a*=.65
    c.globalAlpha=a
    rect(c,x+64,y+64,1,1,t)
  }
  c.globalAlpha=1
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12
    const x=64+Math.round(Math.cos(a)*51),y=64+Math.round(Math.sin(a)*51)
    if(i%6===0){
      jewel(c,x,y,5,t);jewel(c,x,y,3,'#151326');jewel(c,x,y,1,paper)
    }else rect(c,x,y,i%3?1:2,2,t)
  }
  return c.canvas
}
export function specimen(c,id,x,y,t,active,time=0,size=64){
  const col=shine(t)
  if(!frames.has(col))frames.set(col,halo(col))
  const r=size===128?83:Math.round(size*.76)
  c.globalAlpha=active?1:.6
  c.drawImage(frames.get(col),x-r,y-r,2*r,2*r)
  c.globalAlpha=1
  const bob=active?Math.round(2*Math.sin(time*3)):0
  relic(c,id,x-size/2,y-size/2+bob,size)
  if(active){
    for(let i=0;i<9;i++){
      const u=x+Math.sin(i*12.23)*r*.83,v=y+r*.66-(time*13+i*19)%(r*1.35)
      rect(c,u,v,i%2+1,i%2+1,i%2?col:paper)
    }
    star(c,x+Math.round(r*.55),y-23+bob,col,Math.round(3+2*Math.cos(time*4)))
  }
}
// Render the abandoned growth chamber once for full-screen menus.
function chamber(){
  const c=canvas(640,360)
  rect(c,0,0,640,360,'#0a0a18')
  for(let i=0;i<18;i++)rect(c,0,14+i*10,640,332-i*20,'#60407209')
  for(let s=0;s<2;s++){
    c.save()
    if(s){c.translate(640,0);c.scale(-1,1)}
    for(let j=0;j<3;j++){
      const x=22+111*j,y=54+j*16
      rect(c,x-21,0,94,360,'#0b0a19')
      for(let i=0;i<22;i++)rect(c,x-13+i,y+i,76-2*i,205-2*i,'#35529009')
      for(let i=0;i<30;i++){
        const d=Math.floor(Math.sqrt(900-i*i))
        rect(c,x+25-d,y-i,2*d,1,'#161835')
      }
      for(let i=0;i<13;i++){
        const y0=y+4+(i*79)%150
        rect(c,x+(i*23)%49,y0,1,1+i%3,'#9fb5fb33')
      }
      for(let i=0;i<3;i++){
        rect(c,x-18+i*5,0,3,360,i===0?'#42314b':'#1f233d')
        rect(c,x-19+i*5,0,1,360,'#111122')
      }
      rect(c,x-14,32,89,6,'#34172d');rect(c,x-14,38,89,2,'#862341')
      rect(c,x-13,241,86,13,'#0e1020')
      rect(c,x-10,243,79,2,'#2a2a46')
      for(let i=0;i<8;i++){
        rect(c,x-12+i*11,250,6,5,'#3f1e36')
        line(c,x-14+i*11,269,x-7+i*11,261,'#1d1930',3)
      }
    }
    for(let j=0;j<18;j++){
      const x=9+j*16,y=(j*31)%80
      for(let i=0;i<120;i++){
        const v=Math.floor(Math.sin(i*Math.PI/119)*y)-2
        rect(c,x+i,v,j%3+2,3,'#070917')
        if(j%5===0)rect(c,x+i,v+2,1,1,'#79213c')
      }
      const u=16+j*18,h=24+(j*33)%103
      rect(c,u,0,2,h,'#080919')
      if(j%3===0){
        rect(c,u-1,h,4,13,'#862341');rect(c,u,h+1,2,9,'#fe4a64')
      }
    }
    for(let i=0;i<32;i++){
      const x=i*10,y=335-(i*73)%48
      rect(c,x,y,12,360-y,'#080714')
      line(c,x,y,x-17,y-14,'#110e23',3)
    }
    c.restore()
  }
  return c.canvas
}
const room=chamber()
export function backdrop(c,t=0){
  c.drawImage(room,0,0)
  for(let j=0;j<90;j++){
    const x=(j*79+Math.sin(t+j)*8)%640,y=350-(j*41+t*(7+j%6))%350
    rect(c,x,y,j%2+1,1,j%4?'#5c3555':'#d33755')
  }
}
export function crest(c,title,y=19,t=pink){
  const w=title.length*5.5+23
  for(let s of [-1,1]){
    const x=320+s*w
    for(let i=0;i<3;i++){
      const n=86-i*19
      rect(c,x+(s===1?8:-n-8),y+4+i*3,n,1,i===1?t:'#914064')
    }
    jewel(c,x,y+7,5,t);jewel(c,x,y+7,3,'#21152b');jewel(c,x,y+7,1,paper)
  }
  stamp(c,title,320,y,paper,.5)
}
