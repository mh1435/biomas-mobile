import {plate,jewel,rect,pink,sky,light,gold} from './forge.js'
import {relic} from './relics.js'
import {settings} from './save.js'
const quickParts=['boneBlade','acidTentacle','chitinShield']
import { paint } from './art.js'
import { icon,text } from './sprites.js'
import { DANGER,ACID,ELEC } from './constants.js'
import { screenPointer,pan } from './ui_screens.js'
import { prompt } from './level.js'
const buttons=[
  [605,271,'JUMP','jump'],[552,294,'ROLL','roll'],[544,234,'LEFT_ARM','left'],
  [595,207,'RIGHT_ARM','right'],[489,270,'INTERACT','rip'],
  [207,22,'MUT1','1'],[241,22,'MUT2','2'],[275,22,'MUT3','3'],[309,22,'PURGE','purge'],
  [343,22,'INSPECT','inspect'],[377,22,'MAP','map'],[411,22,'MUTE','mute'],
  [445,22,'PERF','perf'],[479,22,'PAUSE','pause']
]
const pointers=new Map()
function release(g,id){
  g.input.setAction('',false,'x'+id)
  g.input.setAction('',false,'y'+id)
  g.input.setAction('',false,'b'+id)
  pointers.delete(id)
}
function handle(g,id,p,x,y){
  if(p.menu){
    if(g.state===p.menu){
      if(p.menu==='WORLD_MAP'){
        if(p.pick&&Math.hypot(x-p.pick.x,y-p.pick.y)>5)p.pick=null
        if(!p.pick)pan(g,x-p.x,y-p.y)
      }
      else if(p.menu==='PAUSED'&&p.slider)screenPointer(g,x,p.y,true)
    }
  }else if(p.stick){
    const dx=x-79,dy=y-260
    g.input.setAction(dx<0?'LEFT':'RIGHT',Math.abs(dx)>12,'x'+id)
    g.input.setAction(dy<0?'UP':'DOWN',Math.abs(dy)>13,'y'+id)
  }else{
    let key=''
    for(const [bx,by,action] of buttons){
      if(Math.hypot(x-bx,y-by)<(by<50?17:26)){key=action;break}
    }
    g.input.setAction(key,!!key,'b'+id)
  }
  p.x=x
  p.y=y
}
export function attachTouch(canvas,g){
  g.touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
  window.addEventListener('touchstart',()=>{g.touch=true},{once:true,passive:true})
  function pointer(e){
    const rect=canvas.getBoundingClientRect()
    const x=(e.clientX-rect.left)*640/rect.width,y=(e.clientY-rect.top)*360/rect.height
    const id=e.pointerId
    if(e.pointerType!=='mouse')g.touch=true
    if(e.type==='pointerdown'){
      canvas.setPointerCapture(id)
      const p={x,y,menu:g.state!=='PLAYING'?g.state:null,stick:x<165&&y>178,slider:y>=81&&y<177}
      pointers.set(id,p)
      if(!p.menu&&y>320&&x<380){g.go('INSPECTOR');p.menu='INSPECTOR';g.cursor=Math.min(3,Math.floor(x/93));return}
      if(!p.menu&&x>=(g.touch?501:464)&&y<=76){g.go('WORLD_MAP');p.menu='WORLD_MAP';return}
      if(p.menu==='WORLD_MAP'&&!g.localMap&&!g.overview&&y>45&&y<264){p.pick={x,y};return}
      if(p.menu){screenPointer(g,x,y);return}
      if(e.pointerType==='mouse'&&!g.touch){
        p.mouse=true
        g.input.setAction(e.button===2?'RIGHT_ARM':'LEFT_ARM',true,'b'+id)
        return
      }
    }
    const p=pointers.get(id)
    if(p&&!p.mouse)handle(g,id,p,x,y)
  }
  canvas.onpointerdown=canvas.onpointermove=pointer
  canvas.onpointerup=e=>{
    const pick=pointers.get(e.pointerId)?.pick
    if(pick&&g.state==='WORLD_MAP')screenPointer(g,pick.x,pick.y)
    release(g,e.pointerId)
  }
  canvas.onpointercancel=canvas.onlostpointercapture=e=>release(g,e.pointerId)
  window.addEventListener('blur',()=>pointers.clear())
  canvas.addEventListener('wheel',e=>{
    if(g.state==='WORLD_MAP'){
      e.preventDefault()
      screenPointer(g,e.deltaY>0?510:570,320)
    }
  },{passive:false})
}
export function drawTouch(c,g){
  const contextual=prompt(g.r,g.p)
  for(const [x,y,key,symbol] of buttons){
    const top=y<50,r=top?15:21,locked=key==='ROLL'&&!g.p.canRoll
    const active=key==='INTERACT'&&contextual
    if(top){
      plate(c,x-16,y-16,32,32,sky,!!g.input.down[key])
      if(symbol.length===1){
        relic(c,quickParts[Number(symbol)-1],x-12,y-12,24)
        rect(c,x-13,y+3,9,10,'#050411ef')
        text(c,symbol,x-11,y+4,gold)
      }else if(key==='INSPECT'){
        text(c,'INV',x,y-3,sky,1,.5)
        if(g.p.samples.some(n=>n>0))jewel(c,x+10,y-10,3,pink)
      }else{
        icon(c,symbol,x-9,y-9,18)
        if(key==='MUTE'&&settings.muted)for(let j=-9;j<=9;j++)rect(c,x+j,y-j,2,2,pink)
      }
      continue
    }else{
      c.globalAlpha=active||g.input.down[key]?1:.73
      const group=locked?4:key==='JUMP'?2:key==='ROLL'?3:key==='LEFT_ARM'?5:key==='RIGHT_ARM'?6:7+Math.floor(g.time*6)%3
      if(paint(c,'android',group,x-24,y-24,48)){
        if(key==='LEFT_ARM'||key==='RIGHT_ARM')text(c,key==='LEFT_ARM'?'L':'R',x+14,y+11,'#ffffff',1,.5)
        if(key==='INTERACT'&&contextual){
          const label=contextual==='VEIN'?'RIDE':contextual==='HEART'?'SPLICE':contextual
          rect(c,x-label.length*3-5,y-37,label.length*6+10,14,'#090819ed')
          text(c,label,x,y-34,gold,1,.5)
        }
        c.globalAlpha=1
        continue
      }
    }
    c.globalAlpha=active ? 0.84:.58
    c.fillStyle=locked?DANGER:active?ACID:g.input.down[key]?ELEC:'#65768b'
    c.fillRect(x-r,y-r,2*r,1)
    c.fillRect(x-r,y+r-1,2*r,1)
    c.fillRect(x-r,y-r,1,2*r)
    c.fillRect(x+r-1,y-r,1,2*r)
    c.fillStyle='#10101ba0'
    c.fillRect(x-r+1,y-r+1,2*r-2,2*r-2)
    c.globalAlpha=locked?1:.86
    if(active)c.globalAlpha=.72+.28*Math.sin(g.time*12)
    if(!locked&&symbol!=='jump'&&symbol!=='roll'){
      text(c,symbol==='left'?'L ARM':symbol==='right'?'R ARM':contextual==='RIP'?'RIP':'E',x,y-4,active?ACID:ELEC,1,.5)
    }else icon(c,locked?'lock':symbol,x-9,y-9,18)
    c.globalAlpha=1
  }
  c.globalAlpha=.7
  c.fillStyle='#1b263d33'
  c.fillRect(22,241,114,38)
  c.fillRect(60,203,38,114)
  icon(c,'left',28,252)
  icon(c,'right',113,252)
  icon(c,'jump',71,211)
  text(c,'V',79,294,ELEC,2,.5)
  c.fillStyle=ELEC
  const d=g.input.down
  c.fillRect(74+(d.RIGHT-d.LEFT)*27,255+(d.DOWN-d.UP)*27,10,10)
  c.globalAlpha=1
}
