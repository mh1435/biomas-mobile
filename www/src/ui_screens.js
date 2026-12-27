import {rect,jewel,plate,command,stamp,backdrop,crest,rail,sky,light,dusk,gold,pink,leaf} from './forge.js'
import {relic} from './relics.js'
import {sockets} from './limbs.js'
import {parts} from './parts.js'
import { drawGenome,heartInput,heartTap } from './pulse.js'
import { BG,STEEL,ACID,ELEC,WARN,GOLD,DANGER,clamp } from './constants.js'
import { title,text,paper,icon,sprite } from './sprites.js'
import { paint,hostPortrait } from './art.js'
import { glow } from './fx.js'
import { bar,duration } from './hud.js'
import { save,settings,upgrades,caps,cost,buy,loadRunState,persist } from './save.js'
import { drawBag,bagPointer,bagInput } from './inventory.js'
import { mapView,toggleMap,mapTap,selectSector,focusRoom } from './maps.js'
import { audio } from './audio.js'
const keys=Object.keys(caps)
const benefits=['+6 STARTING BIOMASS','OHP +0.25S STUN / -4S CD','-8% PASSIVE ROT','+15% RALLY / SLOWER DRAIN','+10 STARTING MAX HP']
const sliders=['sfxVol','ambientVol','heartbeatVol']
const paused=['RESUME','SFX','AMBIENT','HEARTBEAT','RESOLUTION','FPS','RESTART','TITLE']
const main=['START RUN','GENETIC ARCHIVE','RESOLUTION']
const resume=['CONTINUE RUN',...main]
const menu=()=>loadRunState()?resume:main
const res=()=>settings.perfMode?'480X270':'640X360'
function button(c,x,y,w,h,label,active){
  command(c,x,y,w,h,label,active,pink,0)
}
function pointers(c,x,y,dir,t){
  for(let i=0;i<6;i++)rect(c,x+dir*i,y-6+i,2,13-i*2,t)
}
function cover(c,g,t){
  c.drawImage(title,0,-28)
  c.fillStyle=BG
  c.fillRect(0,332,640,28)
  for(let i=0;i<70;i++){
    const x=(i*173+t*5)%640,y=353-(i*47+t*(6+i%9))%353
    if(x>317||y<35){
      c.fillStyle=i%3?'#ae1a30':'#ff623e'
      c.fillRect(Math.floor(x),Math.floor(y),i%3+1,1)
    }
  }
  glow(c,411,122,19+Math.round(Math.sin(t*3)*6),DANGER)
  rail(c,42,36,32,pink);rail(c,256,36,39,pink)
  text(c,'M E G A   E D I T I O N',96,33,pink)
  stamp(c,'NO STEEL. NO MERCY.',40,139,pink,0,true)
  text(c,'ONLY FLESH THAT REMEMBERS.',40,155)
  const rows=menu()
  for(let i=0;i<rows.length;i++){
    let label=rows[i]
    if(label==='RESOLUTION')label+=' '+res()
    if(label==='START RUN')label+=' / PULSE'
    if(label==='CONTINUE RUN'&&loadRunState().version<6)label=loadRunState().version===5?'CONTINUE  /  DEPTHS':'CONTINUE  /  CLASSIC'
    const y=180+i*31,active=i===g.cursor
    command(c,39,y,186,28,label,active,pink)
    if(active){
      const offset=Math.round(2*Math.sin(t*7))
      pointers(c,25+offset,y+14,1,gold)
      pointers(c,237-offset,y+14,-1,gold)
    }
  }
  const bob=Math.round(Math.sin(t*3)*2)
  glow(c,334,280,71,DANGER)
  for(let j=0;j<4;j++)for(let i=0;i<75;i++){
    c.fillStyle=j%2?DANGER:'#872036'
    c.fillRect(335-i,Math.round(269+bob+Math.sin(i*.08+t*3+j)*i*.18+i*.34+j*3),2,2)
  }
  paint(c,'hero/breath',t*6,276,192+bob,128)
  paint(c,'arms/boneBlade',0,332,200+bob,96)
  glow(c,348,257+bob,12,ELEC)
  rail(c,16,324,608,'#72213c')
  text(c,g.touch?'TAP A MENU ITEM':'UP / DOWN  SELECT     ENTER  CONFIRM     M  AUDIO',40,335,'#a8b1c2')
  text(c,settings.muted?'MUTED':'SOUND ON',600,335,paper,1,1)
  icon(c,'mute',605,330)
}
export function drawScreen(c,g,t){
  const state=g.state
  if(state==='HEART'||state==='GENOME')return drawGenome(c,g,t)
  if(state==='INSPECTOR'||state==='HARVEST')return drawBag(c,g,t)
  if(state==='TITLE')return cover(c,g,t)
  if(state==='WORLD_MAP'){
    mapView(c,g)
    text(c,'[P] BACK',320,342,paper,1,.5)
    return
  }
  backdrop(c,t)
  const name=state==='ARCHIVE'?'GENETIC ARCHIVE':state==='DEAD'?'HOST LOST':state==='VICTORY'?'THE AMALGAM FALLS':state
  crest(c,name,18,state==='VICTORY'?gold:pink)
  if(state==='ARCHIVE'){
    const symbols=['acidTentacle','chitinShield','sporeCarapaceTorso','baseArm','baseTorso']
    text(c,'PERMANENT UPGRADES',113,54,light)
    text(c,save.geneCells+' GENE CELLS',526,54,gold,1,1)
    for(let i=0;i<5;i++){
      const k=keys[i],id=symbols[i],y=73+i*43,sel=g.cursor===i,tint=parts[id][1]
      plate(c,108,y,424,41,tint,sel)
      relic(c,id,118,y+3,34)
      stamp(c,benefits[i],163,y+10,sel?paper:light,0,true)
      for(let j=0;j<caps[k];j++){
        jewel(c,168+13*j,y+28,4,'#625474')
        jewel(c,168+13*j,y+28,3,j<upgrades[k]?gold:BG)
      }
      text(c,upgrades[k]+'/'+caps[k],256,y+25,dusk)
      const full=upgrades[k]===caps[k],price=cost(k)
      stamp(c,full?'MAX':price+' GC',513,y+16,full?sky:price>save.geneCells?pink:gold,1,true)
    }
    button(c,108,291,424,28,'BACK',g.cursor===5)
  }else if(state==='PAUSED'){
    const p=g.p
    plate(c,10,57,139,220,sky,false,'#0e0e1e')
    plate(c,491,57,139,220,sky,false,'#0e0e1e')
    stamp(c,'HOST',79,73,sky,.5,true)
    stamp(c,'GRAFTS',560,73,sky,.5,true)
    glow(c,79,148,65,DANGER)
    hostPortrait(c,p,16,84,t)
    text(c,'HP '+Math.ceil(p.hp)+' / '+p.maxHP,79,216,paper,1,.5)
    bar(c,26,231,108,7,p.hp/p.maxHP,pink)
    text(c,'BIO '+p.biomass,79,249,leaf,1,.5)
    for(let i=0;i<4;i++){
      const s=p.limbs.slots[sockets[i]],y=93+i*42
      relic(c,s.id,500,y,32)
      text(c,['LEFT','RIGHT','LEGS','TORSO'][i],538,y+7,dusk)
      text(c,s.rate||!s.rot?Math.ceil(s.rot)+'%':'NATIVE',538,y+20,paper)
    }
    for(let i=0;i<paused.length;i++){
      const y=49+i*32
      button(c,162,y,316,28,paused[i],i===g.cursor)
      if(i>=1&&i<=3){
        const v=settings[sliders[i-1]]
        bar(c,301,y+10,138,8,v,sky)
        jewel(c,302+Math.round(v*135),y+14,5,paper)
      }
      if(i===4||i===5)text(c,i===4?res():g.fpsOn?'ON':'OFF',370,y+10,g.cursor===i?gold:paper)
    }
    text(c,g.touch?'DRAG TO ADJUST VOLUME':'LEFT / RIGHT ADJUST   F FPS   H RESOLUTION',320,314,gold,1,.5)
  }else{
    const a=g.p.combat
    const rows=[['SECTOR',(g.r.biome+1)+' / '+g.r.sectors],['KILLS',a.kills],['RIPS',a.rips],['PARRIES',a.parries],
      ['MID BOSSES',a.midBosses+'/2'],['RUN TIME',duration(g.time)],['BEST',save.bestTime?duration(save.bestTime):'--'],['GENE CELLS','+'+a.genes]]
    plate(c,120,58,400,192,state==='VICTORY'?gold:pink,true)
    glow(c,204,154,80,state==='VICTORY'?ELEC:DANGER)
    if(state==='VICTORY')hostPortrait(c,g.p,137,88,t)
    else paint(c,'hero/action',5,137,88,128)
    for(let i=0;i<rows.length;i++){
      const y=79+i*21
      text(c,rows[i][0],298,y,i===7?gold:light)
      stamp(c,rows[i][1],486,y-1,i===7?gold:paper,1,true)
    }
    command(c,216,267,208,34,'[R] RESTART',true,pink)
  }
  rail(c,100,331,440,'#63324e')
  text(c,state==='DEAD'||state==='VICTORY'?'[P] TITLE':'[P] BACK',320,341,paper,1,.5)
}
function zoom(g,d){g.zoom=clamp(g.zoom+d,1,3)}
export function pan(g,x,y){
  g.panX=clamp(g.panX+x,-310*(g.zoom-1),310*(g.zoom-1))
  g.panY=clamp(g.panY+y,-136*(g.zoom-1),136*(g.zoom-1))
}
function adjust(g,dir){
  if(g.state==='WORLD_MAP'){zoom(g,dir*.25);pan(g,0,0);return}
  const k=sliders[g.cursor-1]
  if(k){settings[k]=clamp(settings[k]+dir*.1,0,1);audio.sync();persist()}
}
function activate(g){
  audio.playUiClick()
  const i=g.cursor
  if(g.state==='TITLE'){
    const option=menu()[i]
    if(option==='RESOLUTION')g.perf()
    else if(option==='GENETIC ARCHIVE')g.go('ARCHIVE')
    else g.restart(option==='CONTINUE RUN')
  }else if(g.state==='ARCHIVE'){
    if(i===5)g.go('TITLE')
    else if(buy(keys[i]))audio.playGeneUnlock()
  }else if(g.state==='PAUSED'){
    if(i===0)g.go('PLAYING')
    if(i===4)g.perf()
    if(i===5)g.fpsOn=!g.fpsOn
    if(i===6)g.restart()
    if(i===7)g.go('TITLE')
  }
  else if(g.state==='DEAD'||g.state==='VICTORY')g.restart()
}
export function screenInput(g,dt){
  const {pressed:k,down}=g.input,s=g.state
  if(s==='HEART'||s==='GENOME')return heartInput(g,k)
  if(s==='INSPECTOR'||s==='HARVEST')return bagInput(g,k)
  if(k.PAUSE||k.MAP&&s==='WORLD_MAP'){
    if(s!=='TITLE')g.go(s==='ARCHIVE'||s==='DEAD'||s==='VICTORY'?'TITLE':'PLAYING')
    return
  }
  if(s==='WORLD_MAP'){
    if(k.INTERACT){toggleMap(g);return}
    if(g.overview){selectSector(g,k);return}
    if(k.JUMP)g.localMap=!g.localMap
    if(g.localMap)return
    focusRoom(g,k)
    if(k.LEFT_ARM||k.RIGHT_ARM)adjust(g,k.LEFT_ARM?-1:1)
    return
  }
  const n=s==='TITLE'?menu().length:s==='PAUSED'?8:s==='ARCHIVE'?6:1
  if(s!=='INSPECTOR'&&(k.UP||k.DOWN))g.cursor=(g.cursor+(k.DOWN?1:n-1))%n
  if(s==='PAUSED'&&(k.LEFT||k.RIGHT))adjust(g,k.RIGHT?1:-1)
  if(k.JUMP||k.INTERACT)activate(g)
}
export function screenPointer(g,x,y,drag=false){
  const s=g.state
  if(s==='HEART'||s==='GENOME')return heartTap(g,x,y)
  if(s==='INSPECTOR'||s==='HARVEST')return bagPointer(g,x,y)
  if(y>332&&s!=='TITLE'){
    if(!drag)g.go(s==='ARCHIVE'||s==='DEAD'||s==='VICTORY'?'TITLE':'PLAYING')
    return
  }
  if(s==='TITLE'&&x>555&&y>306&&!drag){audio.toggleMute();return}
  if(s==='WORLD_MAP'){
    if(!drag&&mapTap(g,x,y))return
    if(!drag&&y>306&&x>478)adjust(g,x<548?-1:1)
    return
  }
  let i=-1
  if(s==='TITLE'&&x>=40&&x<223&&y>=180&&y<180+31*menu().length)i=Math.floor((y-180)/31)
  if(s==='ARCHIVE'&&x>=108&&x<532&&y>=73&&y<319)i=Math.floor((y-73)/43)
  if(s==='PAUSED'&&x>=162&&x<478&&y>=49&&y<305){
    i=Math.floor((y-49)/32)
    if(i>=1&&i<=3){
      settings[sliders[i-1]]=clamp((x-301)/138,0,1)
      audio.sync()
      persist()
    }
  }
  if((s==='DEAD'||s==='VICTORY')&&x>=210&&x<=430&&y>=262&&y<=306)i=0
  if(i>=0&&!drag){g.cursor=i;activate(g)}
}
