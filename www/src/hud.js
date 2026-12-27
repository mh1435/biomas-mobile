import { parts } from './parts.js'
import { minimap } from './maps.js'
import { ACID,ELEC,WARN,GOLD,DANGER,RALLY,BG,STEEL,clamp } from './constants.js'
import { text, icon, paper } from './sprites.js'
import { relic } from './relics.js'
import { jewel, plate, rect, stamp, shine, sky, light, dusk, gold, pink, leaf, violet } from './forge.js'
import { sockets,rotColor } from './limbs.js'
import { settings,save,storageOK } from './save.js'
import { sectorName,prompt } from './level.js'
import { names } from './enemies.js'
const tags=['L','R','LG','TR']
const short={
  baseArm:'FIST',baseTorso:'CORE',baseLegs:'HOST',boneBlade:'BLADE',acidTentacle:'TENTACLE',
  chitinShield:'SHIELD',guardArm:'RIFLE',droidArm:'PISTON',mutantArm:'CLAW',teslaCoilArm:'TESLA',
  sawbladeArm:'SAW',mutantLegs:'MUTANT',droidLegs:'DROID',pistonStriderLegs:'STRIDER',
  guardTorso:'GUARD',mutantTorso:'MUTANT',sporeCarapaceTorso:'SPORE',stump:'STUMP'
}
export function bar(c,x,y,w,h,ratio,color){
  rect(c,x,y,w,h,STEEL)
  rect(c,x+1,y+1,w-2,h-2,BG)
  const n=Math.round((w-2)*clamp(ratio,0,1))
  rect(c,x+1,y+1,n,h-2,color)
  if(h>5){
    rect(c,x+1,y+1,n,1,'#ffffff6b')
    rect(c,x+1,y+h-2,n,1,'#19012a77')
  }
}
export function duration(sec){
  return Math.floor(sec/60)+':'+String(Math.floor(sec%60)).padStart(2,'0')
}
function vitals(c,p){
  const a=p.combat,l=p.limbs
  relic(c,'baseTorso',1,0,28)
  bar(c,30,6,104,11,(p.hp+a.rally)/p.maxHP,RALLY)
  const w=Math.round(102*p.hp/p.maxHP)
  rect(c,31,7,w,9,'#92183c')
  rect(c,31,8,w,5,DANGER)
  rect(c,31,7,w,1,'#ffb189')
  rect(c,31,8,w,1,'#ff5565')
  for(let i=1;i<5;i++)rect(c,31+i*20,7,1,9,'#401431aa')
  text(c,Math.ceil(p.hp)+'/'+p.maxHP,140,8,paper)
  bar(c,30,19,104,6,l.berserk?l.berserk/8:l.over/100,l.berserk?DANGER:'#be42f6')
  text(c,l.berserk?'RAGE '+l.berserk.toFixed(1):Math.floor(l.over)+'%',140,19,l.berserk?pink:violet)
  icon(c,'gene',6,27)
  text(c,save.geneCells,24,32,gold)
  text(c,'BIO '+p.biomass,54,32,leaf)
  icon(c,'shield',107,27)
  text(c,a.carapace?Math.ceil(a.carapace)+'S':'OK',124,32,sky)
  if(a.carapace)for(let i=0;i<24*a.carapace/45;i++)rect(c,115+Math.cos(i*.262)*8,35+Math.sin(i*.262)*8,2,2,WARN)
  icon(c,'rush',146,27)
  text(c,a.flush?Math.ceil(a.flush)+'S':a.killTimes.length+'/8',164,32,a.flush?leaf:paper)
  if(l.heat>0){
    bar(c,24,46,111,4,l.heat,l.heat>.58?DANGER:ELEC)
    text(c,'HEAT',140,46,WARN)
  }
}
function socketsBar(c,g){
  const {p,touch,r}=g,l=p.limbs
  for(let i=0;i<4;i++){
    const slot=l.slots[sockets[i]],x=2+i*93
    const decays=slot.rate||!slot.rot
    const color=decays?shine(rotColor(slot.rot)):sky
    const active=p.combat.attack?.key===sockets[i]||p.combat.block===sockets[i]||i===2&&(p.diving||p.roll)||i===3&&p.flash
    plate(c,x,322,92,37,parts[slot.id][1],!!active,'#101020')
    relic(c,slot.id,x+3,325,30)
    text(c,tags[i],x+36,327,shine(parts[slot.id][1]))
    text(c,decays?Math.ceil(slot.rot)+'%':'--',x+85,327,decays?color:dusk,1,1)
    text(c,short[slot.id],x+36,338,paper)
    rect(c,x+36,349,48,3,'#313146')
    rect(c,x+36,349,Math.ceil(.48*slot.rot),3,color)
  }
  const msg=l.synergies.join(' + ')||sectorName(r)
  text(c,msg,385,328,l.synergies.length?gold:sky)
  if(touch){
    text(c,'S'+(r.biome+1)+' / R'+(r.id+1),385,343,light)
    text(c,r.type.replaceAll('_',' '),467,343,paper)
    text(c,settings.muted?'MUTED':duration(g.time),630,343,settings.muted?pink:paper,1,1)
  }else{
    text(c,'I / TAB INVENTORY   V MAP   P PAUSE',385,339,light)
    text(c,'1 BLADE   2 ACID   3 SHIELD   Q PURGE',385,350,gold)
  }
}
function status(c,g){
  const {p,r,touch}=g,a=p.combat,action=prompt(r,p)
  const first=r.id===0&&!a.rips&&g.time<14&&r.enemies[0]&&!r.enemies[0].dead&&!r.enemies[0].rip
  const ready=r.id===0&&r.hearts&&!r.linked&&p.samples.some(v=>v>0)&&p.x<800
  const heart=action==='HEART'||action==='VEIN'
  if(action&&!action.startsWith('RIP')&&!heart&&!touch){
    const x=clamp(p.x-r.cx,85,555),y=clamp(p.y-r.cy-57,80,293)
    const w=action.length*6+36
    rect(c,x-w/2,y-4,w,15,'#070711ed')
    text(c,'[E] '+action,x,y,gold,1,.5)
  }
  if(a.counter||a.shock||a.chainTime&&!a.harvest&&!action.startsWith('RIP')&&!p.noticeTime){
    const col=a.counter?gold:a.shock?pink:sky
    const ratio=a.counter?a.counter/1.5:a.shock?a.shock/.32:a.chainTime/.9
    const hand=a.previousHand==='leftArm'?(touch?'RIGHT':'L'):(touch?'LEFT':'J')
    const label=a.counter?'COUNTER   /   STRIKE NOW':a.shock?'PULSE   /   RUPTURE':'PULSE   /   NEXT  '+hand
    plate(c,201,49,222,25,col,true)
    for(let i=0;i<3;i++){
      jewel(c,218+12*i,60,4,col)
      if(!a.shock&&!a.counter&&i>=a.chain)jewel(c,218+12*i,60,3,BG)
    }
    text(c,label,259,57,paper)
    rect(c,215,68,Math.ceil(ratio*193),1,col)
  }else{
    let msg='',t=gold
    if(!storageOK){msg='STORAGE UNAVAILABLE';t=pink}
    else if(p.noticeTime>0){msg=p.notice;t=leaf}
    else if(first)msg=touch?'FILL THE GOLD BAR  /  GET CLOSE  /  TAP RIP':'FILL THE GOLD BAR  /  GET CLOSE  /  E TO RIP'
    else if(ready&&!heart){msg=touch?'CLIMB TO THE HEART AND TAP SPLICE':'CLIMB TO THE HEART AND PRESS E';t=pink}
    if(msg){
      const w=Math.max(184,msg.length*6+32)
      plate(c,313-w/2,50,w,21,t,false,'#0c0b19f2')
      text(c,msg,313,57,t,1,.5)
    }
  }
}
export function hud(c,game){
  const {p,r,touch}=game
  rect(c,0,0,640,45,'#080911f2');rect(c,0,44,640,1,'#343551')
  rect(c,0,321,640,39,'#080911f5');rect(c,0,320,640,1,'#525171')
  vitals(c,p)
  minimap(c,game)
  socketsBar(c,game)
  status(c,game)
  if(!touch){
    text(c,'J / L ARMS   SHIFT ROLL   SPACE JUMP   E USE',326,9,light,1,.5)
    text(c,'S'+(r.biome+1)+' / R'+(r.id+1),198,28,sky)
    stamp(c,r.type.replaceAll('_',' '),326,26,paper,.5,true)
    text(c,settings.muted?'MUTED':duration(game.time),451,28,settings.muted?pink:gold,1,1)
  }
  if(game.fpsOn)text(c,game.fps+' FPS',8,52,ELEC)
  for(const e of r.enemies)if(e.boss&&!e.dead){
    plate(c,172,286,296,34,pink,true)
    text(c,names[e.final?17+e.phase:e.id]+' / '+e.phase,320,292,paper,1,.5)
    bar(c,188,302,264,8,e.hp/e.maxHP,DANGER)
    bar(c,188,311,264,4,e.breach/100,WARN)
    if(e.final)for(let i=1;i<=2;i++)rect(c,188+i*88,302,1,8,paper)
  }
}
