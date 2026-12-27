import { openGenome } from './pulse.js'
import {upgrades} from './save.js'
import { DANGER } from './constants.js'
import { paper,text } from './sprites.js'
import { paint } from './art.js'
import { roster } from './frames.js'
import { relic } from './relics.js'
import { rect, jewel, plate, specimen, command as button, stamp, backdrop, shine, rail, sky, dusk, pink, gold, light, leaf } from './forge.js'
import { audio } from './audio.js'
import { sockets,rotState,rotColor } from './limbs.js'
import { available,category,parts,slotNames } from './parts.js'
import { names } from './enemies.js'
const mutations=['boneBlade','acidTentacle','chitinShield']
function header(c,title,subtitle,t){
  backdrop(c,t)
  rect(c,0,0,640,40,'#080818ee')
  rect(c,0,39,640,1,'#6b304a')
  for(let i=0;i<5;i++){
    rect(c,2+i*2,4+i*3,2,32-i*6,i%2?DANGER:'#96304a')
    rect(c,636-i*2,4+i*3,2,32-i*6,i%2?DANGER:'#96304a')
  }
  stamp(c,title,18,13)
  text(c,subtitle,616,17,light,1,1)
}
function donor(e){return names[e.final?17+e.phase:e.id]}
function dest(g,id){return category(id)==='arm'?Number(g.right):sockets.indexOf(category(id))}
function reset(g){
  g.cursor=0
  g.right=g.p.limbs.arm(g.input.down.DOWN)==='rightArm'
  g.invMessage=''
}
export function openBag(g){
  reset(g)
  g.page=0
  g.indexFocus=-1
  if(g.state==='HARVEST'){
    const e=g.p.combat.harvest
    g.cursor=Math.max(0,available(e).indexOf(e.loot))
  }
}
function drawHarvest(c,g,t){
  const e=g.p.combat.harvest,l=g.p.limbs,offers=available(e)
  header(c,'RIP GRAFT',donor(e)+'   /   BREACHED',t)
  text(c,'CHOOSE A GRAFT  /  GAIN A MATCHING SAMPLE',18,52,gold)
  text(c,'TIME FROZEN',620,52,sky,1,1)
  for(let i=0;i<3;i++){
    const id=offers[i],[name,color,,a,b,cost]=parts[id],x=16+i*205,sel=g.cursor===i,tint=shine(color)
    plate(c,x,67,197,182,color,sel,sel?'#17152a':'#0b0c1a')
    text(c,(i+1)+'  '+['ARM','LEGS','TORSO'][i],x+13,80,tint)
    if(sel){
      text(c,'SELECTED',x+182,80,tint,1,1)
      jewel(c,x+99,68,6,tint);jewel(c,x+99,68,3,'#151326');jewel(c,x+99,68,1,paper)
    }
    specimen(c,id,x+98,118,tint,sel,t)
    stamp(c,name,x+99,160,sel?tint:paper,.5)
    rail(c,x+16,182,165,sel?tint:'#383453')
    text(c,a,x+99,191,paper,1,.5)
    text(c,b,x+99,208,leaf,1,.5)
    text(c,cost,x+99,225,'#ffbb6c',1,.5)
  }
  const id=offers[g.cursor],i=dest(g,id),prev=l.slots[sockets[i]]
  plate(c,16,254,338,51)
  relic(c,prev.id,24,261,36)
  text(c,'REPLACE  '+slotNames[i]+'  /  '+parts[prev.id][0],66,262,paper)
  text(c,prev.rate?'OLD GRAFT MOVES TO STORAGE':'NEW GRAFT STARTS AT 100%',66,276,dusk)
  text(c,'OVER-MUTATION  '+Math.round(l.over)+'%   +'+(l.count('mutantTorso')?'37-48':'32-42')+'%',66,289,pink)
  if(g.cursor===0){
    button(c,365,254,124,30,'[J] LEFT ARM',!g.right)
    button(c,494,254,128,30,'[L] RIGHT ARM',g.right)
  }else{
    plate(c,365,254,257,31)
    text(c,'+1  '+['ARM','LEG','TORSO'][g.cursor]+' SAMPLE  /  USE AT A HEART',493,266,gold,1,.5)
  }
  button(c,16,311,147,34,'[P] CANCEL')
  button(c,365,293,257,52,'',true,DANGER)
  stamp(c,'[E] RIP + EQUIP',493,312,paper,.5)
  text(c,g.touch?'TAP A GRAFT':'ARROWS OR 1 / 2 / 3',260,324,light,1,.5)
}

const perPage=6
const pages=l=>Math.max(1,Math.ceil(l.inventory.length/perPage))
const chosen=(g,l)=>g.cursor<4?l.slots[sockets[g.cursor]]:l.inventory[g.page*perPage+g.cursor-4]
function drawInventory(c,g,time){
  const p=g.p,l=p.limbs
  header(c,'INVENTORY','HP '+Math.ceil(p.hp)+' / '+p.maxHP+'    BIO '+p.biomass+'    OVER '+Math.floor(l.over)+'%',time)
  button(c,163,6,118,27,'[V] GENES '+p.samples.reduce((a,b)=>a+b,0),true)
  button(c,288,6,97,27,'[C] GUIDE')
  text(c,'EQUIPPED',15,49,sky)
  text(c,'ROT',272,49,dusk,1,1)
  rail(c,75,52,162)
  for(let i=0;i<4;i++){
    const key=sockets[i],s=l.slots[key],color=s.rate||!s.rot?shine(rotColor(s.rot)):sky,y=62+i*37
    const on=g.cursor===i,t=shine(parts[s.id][1])
    plate(c,14,y,262,36,t,on,on?'#181529':'#101226')
    if(on)jewel(c,14,y+18,4,t)
    relic(c,s.id,22,y+2,32)
    text(c,slotNames[i],60,y+7,on?t:dusk)
    stamp(c,parts[s.id][0],60,y+19,paper,0,true)
    text(c,s.rate||!s.rot?Math.ceil(s.rot)+'%':'NATIVE',264,y+8,color,1,1)
    rect(c,184,y+22,80,5,'#030612')
    rect(c,185,y+23,Math.ceil(.78*s.rot),3,color)
    for(let n=1;n<5;n++)rect(c,185+n*16,y+23,1,3,'#060915')
  }
  text(c,'STORED  '+l.inventory.length,15,222,sky)
  rail(c,94,225,104)
  text(c,'PAGE '+(g.page+1)+'/'+pages(l),275,222,light,1,1)
  for(let j=0;j<perPage;j++){
    const s=l.inventory[g.page*perPage+j],x=14+j*44
    plate(c,x,235,42,42,s?parts[s.id][1]:sky,g.cursor===4+j,s?'#1a162f':'#090b18')
    if(s){
      relic(c,s.id,x+4,237,34)
      rect(c,x+5,271,Math.ceil(s.rot*.32),2,rotColor(s.rot))
    }else{
      jewel(c,x+21,256,5,'#29253f');jewel(c,x+21,256,3,'#090b18')
    }
  }
  button(c,14,282,62,27,'<')
  text(c,'ROT PAUSED IN STORAGE',145,292,light,1,.5)
  button(c,214,282,62,27,'>')
  const item=chosen(g,l)
  const {id,rate,rot}=item
  const [name,color,,move,benefit,cost,combo]=parts[id],t=shine(color)
  plate(c,288,48,338,230,t,true,'#090918')
  rect(c,292,148,330,124,'#090b18cf')
  specimen(c,id,350,99,t,true,time,72)
  text(c,g.cursor<4?'EQUIPPED / '+slotNames[g.cursor]:'STORED / '+category(id),411,69,t)
  stamp(c,name,411,88,paper)
  text(c,item.source||(!rot?'SHATTERED':rate?'GRAFT':'NATIVE TISSUE'),411,120,light)
  rail(c,305,147,304,t)
  for(const [j,label,value,tint] of [[0,'MOVE',move,paper],[1,'GAIN',benefit,leaf],[2,'COST',cost,'#ffbb6c']]){
    text(c,label,305,157+j*15,dusk)
    text(c,value,354,157+j*15,tint)
  }
  const decay=rate*(p.genes[2]>=2 ? .7 : 1)*(1-.08*upgrades.rotResist)*(l.count('sporeCarapaceTorso')?1.15:1)*(l.berserk?2:1)
  text(c,'ROT',305,202,dusk)
  text(c,!rot?'BLEEDING':!rate?'STABLE':rotState(rot)+'  /  '+Math.ceil(rot)+'%   '+(g.cursor>=4?'PRESERVED':decay.toFixed(2)+'% PER SEC'),354,202,rate||!rot?shine(rotColor(rot)):sky)
  text(c,'PAIR',305,217,dusk);text(c,combo||'NONE',354,217,light)
  text(c,'ACTIVE',305,232,dusk);text(c,l.synergies.join(' + ')||'NONE',354,232,gold)
  rail(c,305,247,304)
  text(c,g.invMessage||'RUN '+Math.round(l.speed*185)+' PX/S   JUMP '+Math.round(l.jump*100)+'%   ROLL '+(l.canRoll?'READY':'LOCKED'),305,256,sky)
  if(g.cursor>=4&&category(id)==='arm'){
    button(c,288,282,86,27,'[J] LEFT',!g.right)
    button(c,379,282,86,27,'[L] RIGHT',g.right)
  }else button(c,288,282,177,27,'[Q] PURGE  /  -4 HP')
  const label=g.cursor>=4?'[E] EQUIP':rate?'[E] STORE':'FIXED'
  button(c,470,282,156,27,label,g.cursor>=4||!!rate)
  button(c,14,318,114,31,'[I] CLOSE')
  for(let j=0;j<3;j++){
    const x=134+j*122,id=mutations[j]
    plate(c,x,318,117,31)
    relic(c,id,x+8,320,26)
    stamp(c,['1 BLADE','2 ACID','3 SHIELD'][j],x+39,329,shine(parts[id][1]),0,true)
  }
  text(c,'12 BIO / 8 HP',560,323,paper,1,.5)
  text(c,g.cursor<2?slotNames[g.cursor]:'SELECT ARM FIRST',560,336,dusk,1,.5)
}
// Populate the guide from the actual harvest table, including boss phases.
const catalogue=Object.keys(parts)
const donors=Object.fromEntries(catalogue.map(id=>[id,[]]))
for(let n=0;n<names.length;n++){
  const enemy={id:Math.min(18,n),final:n>=18,phase:n>=18?n-17:1}
  for(const id of available(enemy))donors[id].push(n)
}
function browse(g,n){
  g.indexFocus=(n+catalogue.length)%catalogue.length
  g.donorIndex=0
  audio.playUiClick()
}
function showIndex(g){
  browse(g,catalogue.indexOf(chosen(g,g.p.limbs).id))
}
function nextDonor(g,d){
  const n=donors[catalogue[g.indexFocus]].length
  if(n>1){
    g.donorIndex=(g.donorIndex+n+d)%n
    audio.playUiClick()
  }
}
function drawIndex(c,g,time){
  const n=g.indexFocus,id=catalogue[n],l=g.p.limbs
  const [name,color,,move,benefit,cost,combo]=parts[id],t=shine(color)
  const donorIds=donors[id],d=donorIds[g.donorIndex]
  const worn=l.count(id),stored=l.inventory.filter(item=>item.id===id).length
  header(c,'GRAFT INDEX','',time)
  button(c,492,5,131,29,'[I] BACK',true)
  text(c,'FIELD GUIDE  /  '+String(n+1).padStart(2,'0')+' OF '+catalogue.length,243,17,gold)
  text(c,'ALL PARTS',17,53,light)
  jewel(c,166,56,3,sky);text(c,'EQUIPPED',176,53,sky)
  jewel(c,271,56,3,gold);text(c,'IN STORAGE',281,53,gold)
  for(let i=0;i<catalogue.length;i++){
    const x=16+i%6*58,y=70+Math.floor(i/6)*58,key=catalogue[i]
    const col=shine(parts[key][1])
    plate(c,x,y,56,56,col,n===i,n===i?'#322138':'#0d0e1e')
    relic(c,key,x+5,y+5,46)
    if(l.count(key))jewel(c,x+8,y+46,3,sky)
    if(l.inventory.some(s=>s.id===key))jewel(c,x+46,y+46,3,gold)
    if(i===n){jewel(c,x+28,y,4,col);jewel(c,x+28,y,1,paper)}
  }
  plate(c,16,251,346,90)
  if(d!==undefined){
    const multi=donorIds.length>1
    rect(c,27,263,65,66,'#080a15')
    paint(c,roster[d],Math.floor(time*2)%2,27,263,64)
    text(c,'RIP FROM  '+(g.donorIndex+1)+' / '+donorIds.length,103,265,light)
    stamp(c,names[d],103,282,paper,0,true)
    if(multi){
      button(c,103,302,63,29,'<')
      button(c,173,302,173,29,g.touch?'NEXT DONOR >':'[E] NEXT DONOR >')
    }else text(c,'BREACH AND RIP TO EQUIP',103,307,gold)
  }else{
    stamp(c,id==='stump'?'SHATTERED SOCKET':'NATIVE TISSUE',35,272,paper,0,true)
    text(c,id==='stump'?'HEAL AT A GREEN ALTAR OR EQUIP A GRAFT':'STORE A GRAFT TO RESTORE THE NATIVE PART',35,296,light)
    text(c,id==='stump'?'BLEEDING CONTINUES UNTIL REPAIRED':'NATIVE PARTS NEVER DECAY',35,313,gold)
  }
  plate(c,372,45,252,297,t,true,'#090919')
  text(c,id==='stump'?'ANY':category(id),385,59,t)
  text(c,worn?'WORN':stored?'STORED':'',610,59,sky,1,1)
  specimen(c,id,498,126,t,true,time,128)
  stamp(c,name,498,205,paper,.5)
  rail(c,390,227,216,t)
  text(c,move,498,239,paper,1,.5)
  text(c,benefit,498,257,leaf,1,.5)
  text(c,cost,498,275,'#ffbb6c',1,.5)
  text(c,'PAIRING',498,299,dusk,1,.5)
  text(c,combo||'NONE',498,316,combo?gold:light,1,.5)
}
function indexInput(g,k){
  if(k.PAUSE||k.INSPECT||k.GUIDE||k.ROLL){g.indexFocus=-1;return}
  if(k.UP||k.DOWN)browse(g,g.indexFocus+(k.DOWN?6:-6))
  if(k.LEFT||k.RIGHT)browse(g,g.indexFocus+(k.RIGHT?1:-1))
  if(k.INTERACT||k.JUMP||k.RIGHT_ARM||k.LEFT_ARM)nextDonor(g,k.LEFT_ARM?-1:1)
}
function indexPointer(g,x,y){
  if(y<42&&x>=478)g.indexFocus=-1
  else if(x>=16&&x<364&&y>=70&&y<244)browse(g,Math.floor((x-16)/58)+Math.floor((y-70)/58)*6)
  else if(x>=100&&x<360&&y>=299&&y<=340)nextDonor(g,x<170?-1:1)
}
export function drawBag(c,g,t){
  if(g.indexFocus>=0)return drawIndex(c,g,t)
  if(g.state==='HARVEST')drawHarvest(c,g,t)
  else drawInventory(c,g,t)
}
function close(g){
  g.p.combat.harvest=null
  g.go('PLAYING')
  g.checkpoint()
}
function page(g,dir){
  const l=g.p.limbs
  g.page=(g.page+dir+pages(l))%pages(l)
  if(l.inventory.length)select(g,4)
}
function mutate(g,i){
  const l=g.p.limbs
  const key=g.cursor<2?sockets[g.cursor]:l.arm(g.input.down.DOWN)
  if(l.mutate(i,key==='rightArm',key)){
    g.cursor=sockets.indexOf(key);g.page=0;g.invMessage='MUTATED  '+parts[mutations[i]][0]
  }else g.invMessage='NEED 12 BIO OR MORE THAN 8 HP'
}
function activate(g){
  const l=g.p.limbs
  if(g.state==='HARVEST'){
    const e=g.p.combat.harvest
    g.p.combat.rip(e,g.right,available(e)[g.cursor],donor(e))
    close(g)
    return
  }
  if(g.cursor<4){
    if(l.store(sockets[g.cursor])){
      g.page=0;g.cursor=4;g.invMessage='STORED  /  NATIVE SLOT RESTORED'
      audio.playUiClick()
    }else g.invMessage='NATIVE OR SHATTERED SLOT'
  }else{
    const id=chosen(g,l).id,i=dest(g,id)
    if(l.swap(g.page*perPage+g.cursor-4,sockets[i])){
      g.cursor=i;g.page=0;g.invMessage='EQUIPPED  '+parts[id][0]
    }
  }
}
function select(g,i){
  g.cursor=i;g.invMessage=''
}
export function bagInput(g,k){
  if(g.indexFocus>=0)return indexInput(g,k)
  if(g.state==='INSPECTOR'&&(k.GUIDE||k.ROLL)){showIndex(g);return}
  if(g.state==='INSPECTOR'&&k.MAP){openGenome(g);return}
  if(k.PAUSE||k.INSPECT){close(g);return}
  const l=g.p.limbs,harvest=g.state==='HARVEST'
  if(k.LEFT_ARM||k.RIGHT_ARM)g.right=!!k.RIGHT_ARM
  if(harvest){
    if(k.LEFT||k.UP)select(g,(g.cursor+2)%3)
    if(k.RIGHT||k.DOWN)select(g,(g.cursor+1)%3)
  }else{
    const n=4+l.inventory.length
    if(k.UP||k.DOWN||k.LEFT||k.RIGHT){
      const abs=g.cursor+(g.cursor>=4?g.page*perPage:0)
      const idx=(abs+(k.DOWN||k.RIGHT?1:-1)+n)%n
      g.page=idx<4?0:Math.floor((idx-4)/perPage)
      select(g,idx<4?idx:4+(idx-4)%perPage)
    }
    if(k.PURGE){
      g.invMessage=l.purge()?'PURGED WEAKEST  /  -4 HP':'NO EQUIPPED GRAFT'
      if(!g.p.hp){g.finish(false);return}
    }
  }
  for(let i=0;i<3;i++)if(k['MUT'+(i+1)])harvest?select(g,i):mutate(g,i)
  if(k.INTERACT||k.JUMP)activate(g)
}
export function bagPointer(g,x,y){
  if(g.indexFocus>=0)return indexPointer(g,x,y)
  if(g.state==='HARVEST'){
    if(y>=72&&y<246&&x>=16&&x<631)select(g,Math.floor((x-16)/205))
    else if(y>=250&&y<290&&x>=365)g.right=x>=494
    else if(y>=296&&x>=365)activate(g)
    else if(y>=307&&x<=166)close(g)
    return
  }
  if(y<39&&x>=288&&x<=390){showIndex(g);return}
  if(y<39&&x>=154&&x<=288){openGenome(g);return}
  if(y>=314){
    if(x<131)close(g)
    else if(x<498)mutate(g,Math.floor((x-131)/122.5))
  }else if(y>279){
    if(x<80||x>=210&&x<280)page(g,x<80?-1:1)
    else if(x>=470)activate(g)
    else if(x>=288){
      if(g.cursor>=4&&category(chosen(g,g.p.limbs).id)==='arm')g.right=x>=377
      else bagInput(g,{PURGE:true})
    }
  }else if(y>=63&&y<211&&x<277)select(g,Math.floor((y-63)/37))
  else if(y>=232&&y<279&&x>=14&&x<278){
    const j=Math.floor((x-14)/44)
    if(g.p.limbs.inventory[g.page*perPage+j])select(g,4+j)
  }
}
