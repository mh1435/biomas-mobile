import {plate, command, stamp, backdrop, sky} from './forge.js'
import {text,paper} from './sprites.js'
import {ELEC,ACID,GOLD,DANGER,WARN,ground} from './constants.js'
import {sectorName,getMinimap} from './level.js'
const fog='#515e79',dim='#26334b',deep='#0b101e',light='#a8b1c2'
const code=n=>String(n).padStart(2,'0')
function box(c,x,y,w,h,t){
  c.fillStyle=t
  c.fillRect(Math.round(x),Math.round(y),w,h)
}
function frame(c,x,y,w,h,t,b){
  box(c,x,y,w,h,t);box(c,x+1,y+1,w-2,h-2,b)
}
function mark(c,x,y,type,t){
  if(type==='ALTAR'||type==='START'){
    box(c,x-4,y-1,9,3,t);box(c,x-1,y-4,3,9,t)
  }else if(type==='ELITE'||type.includes('BOSS')){
    box(c,x-4,y-3,9,6,t);box(c,x-2,y+2,5,3,t)
    box(c,x-3,y-1,2,2,deep);box(c,x+1,y-1,2,2,deep)
    if(type!=='ELITE'){box(c,x-5,y-5,2,4,t);box(c,x+4,y-5,2,4,t)}
  }else if(type==='SECTOR_GATE'){
    frame(c,x-4,y-4,9,9,t,deep);text(c,'>',x+1,y-3,t,1,.5)
  }else if(type==='SECRET_VAULT')text(c,'?',x+1,y-3,t,1,.5)
}
function ink(r){
  return r.bossRoom?DANGER:r.altar?ACID:r.type==='ELITE'?GOLD:r.type==='SECRET_VAULT'?WARN:r.type==='SECTOR_GATE'?ELEC:null
}
function links(c,rooms,b,x,y,sx,sy,mini=false){
  for(const r of rooms){
    if(r.biome!==b)continue
    for(const id of r.neighbors){
      const o=rooms[id]
      if(o.biome!==b||r.id>id)continue
      const u=x+Math.min(o.x,r.x)*sx,v=y+Math.min(o.y,r.y)*sy
      const color=r.visited&&o.visited?ELEC:r.visited||o.visited?light:fog
      box(c,u,v,Math.abs(o.x-r.x)*sx|| (mini?1:2),Math.abs(o.y-r.y)*sy||(mini?1:2),color)
    }
  }
}
function chart(c,g,b,x,y,sx,sy){
  links(c,g.rooms,b,x,y,sx,sy,true)
  for(const n of g.rooms){
    if(n.biome!==b)continue
    const px=x+n.x*sx,py=y+n.y*sy
    if(n===g.r){
      frame(c,px-6,py-4,13,9,ELEC,'#0e6479')
      box(c,px-4+g.p.x/n.width*8,py-3+(g.p.y-(n.top||0))/(320-(n.top||0))*5,2,2,paper)
    }else{
      frame(c,px-5,py-3,11,7,n.visited?ELEC:fog,n.visited?'#1d5564':deep)
      const t=ink(n)
      if(t){
        box(c,px-1,py-1,3,3,t)
        if(n.altar){box(c,px-2,py,5,1,t);box(c,px,py-2,1,5,t)}
      }
    }
  }
}
// Cache the breadth-first route until the room, seed or destination changes.
export function itinerary(g){
  const r=g.r
  if(g.nav?.room===r&&g.nav.pin===g.pin)return g.nav
  const destination=g.rooms[g.pin]||g.rooms.find(n=>n.biome===r.biome&&(n.type==='SECTOR_GATE'||n.type==='FINAL_BOSS'))
  let goal=destination?.id??r.id
  if(!g.rooms[g.pin]&&goal===r.id&&r.type==='SECTOR_GATE')goal=r.doors.find(d=>d.gate)?.to??r.id
  const parent=new Int32Array(g.rooms.length).fill(-1),q=[r.id]
  parent[r.id]=r.id
  for(let i=0;i<q.length&&parent[goal]<0;i++){
    for(const n of g.rooms[q[i]].neighbors)if(parent[n]===-1){
      parent[n]=q[i];q.push(n)
    }
  }
  const route=new Set()
  for(let at=goal;at!==r.id&&at>=0;at=parent[at])route.add(at)
  route.add(r.id)
  const door=r.doors.find(d=>route.has(d.to))
  return g.nav={room:r,pin:g.pin,route,door,goal}
}
function diamond(c,x,y,d,color){
  for(let i=-d;i<=d;i++){
    const a=d-Math.abs(i)
    box(c,x-a,y+i,a*2+1,1,color)
  }
}
function heartMark(c,x,y,linked){
  const t=linked?ELEC:'#ff6497'
  box(c,x-4,y-3,9,7,deep)
  box(c,x-3,y-2,3,3,t);box(c,x+1,y-2,3,3,t)
  for(let i=0;i<4;i++)box(c,x-3+i,y+i,7-2*i,1,t)
}
function playerMarker(c,x,y){
  diamond(c,x,y,5,deep);diamond(c,x,y,4,ELEC);diamond(c,x,y,2,paper)
  box(c,x-1,y-7,3,2,paper)
}
function arrow(c,x,y,dx,dy,t){
  if(Math.abs(dx)>=Math.abs(dy)){
    for(let i=0;i<=4;i++)box(c,x-Math.sign(dx)*i,y-i,1,1+i*2,t)
  }else for(let i=0;i<=4;i++)box(c,x-i,y-Math.sign(dy)*i,1+i*2,1,t)
}
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
export function minimap(c,g){
  const {p,r,touch}=g,{door}=itinerary(g)
  const x=touch?502:464,w=638-x,h=74
  plate(c,x,2,w,h,sky,false,'#080c18ef')
  box(c,x+4,4,w-8,12,'#152438')
  const dx=door?door.x-p.x:0,dy=door?door.y-p.y:0
  text(c,'R'+code(r.id+1),x+6,7,ELEC)
  if(door){
    const dist=Math.round(Math.hypot(dx,dy)),name=door.gate?'GATE':'R'+(door.to+1)
    text(c,name+'  '+dist+' PX',621,7,GOLD,1,1)
    arrow(c,629,10,Math.abs(dx)<64&&Math.abs(dy)>36?0:dx,dy,GOLD)
  }else text(c,r.bossRoom?'BOSS':'EXIT',631,7,DANGER,1,1)
  const u=x+4,v=18,W=w-8,H=47
  const span=Math.min(r.width,touch?1170:1350),height=414
  const left=clamp(p.x-span/2,0,r.width-span)
  const top=clamp(p.y-251,Math.min(320-height,r.top||0),320-height)
  const X=a=>u+(a-left)*W/span,Y=a=>v+(a-top)*H/height
  c.save();c.beginPath();c.rect(u,v,W,H);c.clip()
  for(let i=0;i<W;i+=9)for(let j=0;j<H;j+=9)box(c,i+u,j+v,1,1,dim)
  const camW=Math.round(640*W/span)
  frame(c,X(r.cx),Y(r.cy+45),camW,Math.round(275*H/height),'#1c5162','#0c2333')
  for(const s of r.platforms){
    if(s.broken||s.x+s.w<left||s.x>left+span)continue
    const a=X(s.x),b=Y(s.y),w=Math.ceil(s.w*W/span)
    box(c,a,b,w,s.oneWay?2:Math.ceil(s.h*H/height),s.moving?GOLD:s.fragile?WARN:s.oneWay?'#86a9c5':'#3e5a72')
    if(!s.oneWay)box(c,a,b,w,1,light)
  }
  for(const k of r.gaps||[])box(c,X(k.a),Y(310),Math.round((k.z-k.a)*W/span),2,'#cb2852')
  for(const o of r.pickups||[])if(!o.taken)diamond(c,X(o.x),Y(o.y)-1,1,ACID)
  for(const o of r.pads||[])arrow(c,X(o.x),Y(o.y)-5,0,-1,ELEC)
  for(const a of r.traps||[]){
    const m=X(a.type==='saw'?a.x+Math.sin((r.time+a.offset)*2.6)*66:a.x),b=Y(a.y)
    if(a.type==='coil'||a.type==='fence'){
      const d=(a.type==='coil'?150:90)*W/span
      box(c,m-d,b-2,Math.ceil(d*2),1,WARN)
    }
    box(c,m-2,b-2,5,2,WARN);box(c,m,b-4,1,2,WARN)
  }
  if(r.altar)mark(c,X(r.altar.x),Y(ground)-5,'ALTAR',ACID)
  for(const d of r.doors){
    const t=d===door?GOLD:d.secret?WARN:'#abbad6'
    frame(c,X(d.x)-2,Y(d.y)-7,5,7,t,deep)
    if(d===door)arrow(c,X(d.x),Y(d.y)-9,0,1,GOLD)
  }
  for(const e of r.enemies)if(!e.dead){
    const a=X(e.x),b=Y(e.y)-3
    if(e.boss||e.elite)mark(c,a,b-2,e.boss?'MID_BOSS':'ELITE',e.boss?DANGER:GOLD)
    else diamond(c,a,b,2,e.rip?ACID:DANGER)
  }
  if(r.vault&&!r.claimed)diamond(c,X(r.cache?.x??555),Y(r.cache?.y??208)-3,2,GOLD)
  for(const z of r.hearts||[])heartMark(c,X(z.x),Y(z.y)-5,r.linked)
  playerMarker(c,X(p.x),Y(p.y)-5)
  c.restore()
  // The lower strip shows absolute position and distant doors across the entire room.
  box(c,u,70,W,2,dim)
  box(c,u+W*left/r.width,69,Math.ceil(W*span/r.width),4,'#286077')
  for(const d of r.doors)box(c,u+W*d.x/r.width-1,68,2,5,d===door?GOLD:light)
  box(c,u+W*p.x/r.width-1,68,3,5,ELEC)
}
export function toggleMap(g){
  g.localMap=false
  g.overview=!g.overview;g.sector=g.r.biome;g.mapCursor=g.r.biome
  g.zoom=1;g.panX=g.panY=0;g.focus=g.r.id
}
function button(c,x,y,w,label,on=false){
  command(c,x,y,w,23,label,on,sky)
}
const gridPos=b=>[18+b%4*153,51+Math.floor(b/4)*63]
export function selectSector(g,k){
  const pos=g.mapCursor,count=g.r.sectors
  if(k.JUMP){toggleMap(g);g.sector=pos;g.focus=getMinimap({biome:pos})[0].id;return}
  if(k.UP||k.DOWN)g.mapCursor=(pos+(k.UP?-4:4)+count)%count
  if(k.LEFT||k.RIGHT)g.mapCursor=pos-pos%4+(pos+(k.LEFT?3:1))%4
}
function pin(g,n){
  g.pin=n===g.r.id||n===g.pin?null:n
  g.focus=n
  g.checkpoint()
}
const origin=rooms=>-Math.max(...rooms.map(n=>n.y))*26
export function focusRoom(g,k){
  const list=getMinimap({biome:g.sector}),now=g.rooms[g.focus]||list[0]
  if(k.PURGE){pin(g,now.id);return}
  const dx=k.LEFT?-1:k.RIGHT?1:0,dy=k.UP?-1:k.DOWN?1:0
  if(!dx&&!dy)return
  let best=Infinity,chosen=now
  for(const r of list){
    const a=r.x-now.x,b=r.y-now.y
    if(a*dx+b*dy<=0)continue
    const score=Math.abs(a*dy+b*dx)*3+Math.abs(a)+Math.abs(b)
    if(score<best){best=score;chosen=r}
  }
  g.focus=chosen.id
  if(g.zoom>1){
    g.panX=clamp((3-chosen.x)*86*g.zoom,-310*(g.zoom-1),310*(g.zoom-1))
    g.panY=clamp(-(origin(list)+52*chosen.y)*g.zoom,-136*(g.zoom-1),136*(g.zoom-1))
  }
}
export function mapTap(g,x,y){
  if(y>=304&&y<=332&&x>=16&&x<159){toggleMap(g);return true}
  if(y>=304&&y<=332&&x>=162&&x<295&&!g.overview){
    g.localMap=!g.localMap
    return true
  }
  if(g.localMap)return true
  if(g.overview){
    for(let i=0;i<g.r.sectors;i++){
      const [a,b]=gridPos(i)
      if(x>=a&&x<a+144&&y>=b&&y<b+59){
        toggleMap(g);g.sector=i;g.focus=getMinimap({biome:i})[0].id;break
      }
    }
    return true
  }
  if(y>45&&y<264){
    const rooms=getMinimap({biome:g.sector}),top=origin(rooms)
    for(const r of rooms){
      const u=320+g.panX+g.zoom*(r.x-3)*86,v=154+g.panY+g.zoom*(top+52*r.y)
      if(Math.abs(x-u)<=37*g.zoom&&Math.abs(y-v)<=21*g.zoom){pin(g,r.id);break}
    }
    return true
  }
  if(y>=304&&y<=332&&x>=302&&x<470){pin(g,g.focus);return true}
  return false
}
function world(c,g){
  for(let b=0;b<g.r.sectors;b++){
    const [x,y]=gridPos(b),active=b===g.r.biome
    const rooms=getMinimap({biome:b}),seen=rooms.filter(n=>n.visited).length
    const t=rooms[0].color
    plate(c,x,y,144,59,g.mapCursor===b?paper:sky,g.mapCursor===b||active,active?'#0c2131':deep)
    box(c,x+2,y+9,2,41,t)
    text(c,code(b+1),x+10,y+6,seen?t:light)
    text(c,sectorName(rooms[0]).split(/[- ]/).slice(0,2).join(' ').slice(0,17),x+27,y+6,seen?paper:light)
    chart(c,g,b,x+20,y+19,17,8)
    text(c,seen+'/'+rooms.length,x+10,y+47,light)
    text(c,active?'HERE':seen?'OPEN':'LOCKED',x+134,y+47,active?ELEC:seen?ACID:light,1,1)
  }
}
export function mapView(c,g){
  const b=g.localMap?g.r.biome:g.sector??g.r.biome,rooms=getMinimap({biome:b})
  const seen=rooms.filter(n=>n.visited).length,nav=itinerary(g)
  backdrop(c);box(c,0,0,640,360,'#070d1bd8')
  box(c,0,0,640,45,deep);box(c,0,44,640,1,dim)
  stamp(c,g.overview?'FACILITY':'SECTOR '+code(b+1),19,15,sky)
  text(c,g.overview?'BIOMAS  /  '+g.r.sectors+' SECTORS':sectorName(rooms[0]),150,13,paper)
  text(c,g.overview?'ARROWS + SPACE OR TAP TO INSPECT':seen+' / '+rooms.length+' EXPLORED',150,27,light)
  text(c,'R'+(g.r.id+1)+'   '+g.r.type.replaceAll('_',' '),619,13,ELEC,1,1)
  text(c,'KEYS '+g.p.combat.keys,619,27,GOLD,1,1)
  if(g.localMap){
    const r=g.r
    frame(c,15,62,610,191,dim,deep)
    if(nav.door)text(c,'NEXT  R'+(nav.door.to+1)+'    /    '+Math.round(Math.hypot(nav.door.x-g.p.x,nav.door.y-g.p.y))+' PX',604,70,GOLD,1,1)
    for(let j=25;j<615;j+=12)for(let k=70;k<246;k+=12)box(c,j,k,1,1,dim)
    route(c,g,26,81,588,159,false)
    for(const [x,t,label] of [[30,ELEC,'VIEW'],[122,paper,'HOST'],[215,DANGER,'ENEMY'],[300,WARN,'TRAP'],[385,ACID,'CACHE'],[477,GOLD,'LIFT'],[547,light,'DOOR']]){
      box(c,x,273,5,5,t);text(c,label,x+10,272,paper)
    }
  }else if(g.overview)world(c,g)
  else{
    c.save()
    c.beginPath();c.rect(0,46,640,218);c.clip()
    c.translate(320+g.panX,154+g.panY)
    c.scale(g.zoom,g.zoom)
    for(let i=-320;i<320;i+=12)for(let j=-112;j<115;j+=12)box(c,i,j,1,1,dim)
    const left=-258,top=origin(rooms)
    links(c,g.rooms,b,left,top,86,52)
    for(const r of rooms)if(nav.route.has(r.id)){
      for(const id of r.neighbors){
        const o=g.rooms[id]
        if(o.biome!==b||r.id>=id||!nav.route.has(id))continue
        const u=left+Math.min(o.x,r.x)*86,v=top+Math.min(o.y,r.y)*52
        box(c,u-1,v-1,Math.abs(o.x-r.x)*86||3,Math.abs(o.y-r.y)*52||3,GOLD)
      }
    }
    for(const r of rooms){
      const x=left+r.x*86,y=top+r.y*52,active=r===g.r
      const t=active?ELEC:nav.route.has(r.id)?GOLD:r.visited?light:fog
      if(g.focus===r.id)frame(c,x-38,y-23,77,47,paper,deep)
      if(active)frame(c,x-37,y-22,75,45,ELEC,deep)
      plate(c,x-34,y-19,69,39,t,active||nav.route.has(r.id),active?'#123448':r.visited?'#182738':deep)
      text(c,code(r.id+1),x-30,y-15,active?ELEC:r.visited?paper:light)
      if(r.id===g.pin)diamond(c,x-2,y-11,4,GOLD)
      if(ink(r))mark(c,x+25,y-11,r.type,ink(r))
      if(r.cleared&&!r.altar&&r.visited&&r.id!==g.pin)box(c,x-6,y-14,11,2,ACID)
      const sx=62/r.width,sy=22/(320-(r.top||0))
      for(const s of r.platforms){
        if(!s.broken)box(c,x-31+s.x*sx,y-5+(s.y-(r.top||0))*sy,Math.max(1,Math.round(s.w*sx)),s.door?7:2,s.door?WARN:t)
      }
      if(active){
        const px=x-31+g.p.x*sx,py=y-5+(g.p.y-(r.top||0))*sy
        box(c,px-2,py-7,5,6,ELEC);box(c,px-1,py-6,3,3,paper)
        for(const e of r.enemies)if(!e.dead)box(c,x-32+e.x*sx,y-9+(e.y-(r.top||0))*sy,3,3,DANGER)
      }
    }
    c.restore()
    const f=g.rooms[g.focus]||g.r
    text(c,'R'+code(f.id+1)+'  '+f.type.replaceAll('_',' ')+'  /  '+f.width+' PX',20,267,paper)
    text(c,(g.pin!=null?'PIN R':'EXIT R')+(nav.goal+1)+'  /  TAP ROOM TO PIN',620,267,GOLD,1,1)
    for(const [x,k,label,t] of [[24,'','YOU',ELEC],[96,'START','ALTAR',ACID],[187,'ELITE','ELITE',GOLD],[272,'MID_BOSS','BOSS',DANGER],[355,'SECRET_VAULT','VAULT',WARN],[442,'SECTOR_GATE','EXIT',ELEC],[535,'','CLEARED',ACID]]){
      if(k)mark(c,x,286,k,t)
      else box(c,x-3,283,7,k===''&&x>500?2:7,t)
      text(c,label,x+10,283,paper)
    }
  }
  button(c,18,308,139,g.overview?'[E] CURRENT':'[E] FACILITY',true)
  if(!g.overview){
    button(c,164,308,130,g.localMap?'[SPACE] SECTOR':'[SPACE] ROOM',true)
    if(g.localMap){text(c,'ROOM '+(g.r.id+1)+'   /   '+g.r.width+' PX',614,316,light,1,1);return}
    button(c,302,308,168,g.pin===g.focus||g.focus===g.r.id?'[Q] CLEAR PIN':'[Q] PIN ROOM')
    button(c,486,308,58,'J -');button(c,551,308,58,'L +')
  }
}

function route(c,g,x,y,w,h,mini){
  const r=g.r,top=r.top||0,sx=w/r.width,sy=h/(320-top)
  const X=u=>x+u*sx,Y=v=>y+(v-top)*sy
  const vx=X(r.cx),vy=Y(r.cy+45),vw=Math.max(2,Math.round(640*sx)),vh=Math.round(275*sy)
  frame(c,vx,vy,vw,vh,mini?'#237287':'#197688','#0c2234')
  for(const s of r.platforms)if(!s.broken){
    box(c,X(s.x),Y(s.y),Math.max(1,Math.round(s.w*sx)),s.oneWay?(mini?1:2):Math.max(2,Math.round(s.h*sy)),s.moving?GOLD:s.door?WARN:s.oneWay?'#7b9ab2':'#48637e')
  }
  for(const pit of r.gaps||[])box(c,X(pit.a),Y(314),Math.round((pit.z-pit.a)*sx),2,'#b52e4e')
  for(const q of r.pickups||[])if(!q.taken)box(c,X(q.x)-1,Y(q.y)-2,mini?2:4,mini?2:4,ACID)
  for(const a of r.traps||[]){
    const m=a.type==='saw'?a.x+Math.sin((r.time+a.offset)*2.6)*66:a.x
    box(c,X(m)-1,Y(a.y)-4,4,5,WARN)
  }
  if(r.vault&&!r.claimed)diamond(c,X(r.cache?.x??555),Y(r.cache?.y??208)-3,3,GOLD)
  for(const a of r.pads||[])box(c,X(a.x)-2,Y(a.y)-2,4,2,ELEC)
  for(const d of r.doors){
    const t=d===itinerary(g).door?GOLD:d.gate||d.secret?WARN:light
    box(c,X(d.x)-1,Y(d.y)-7,mini?2:4,7,t)
    if(!mini)text(c,d.secret?'?':String(d.to+1),Math.max(31,Math.min(609,X(d.x))),Y(d.y)-17,t,1,.5)
  }
  if(r.altar)mark(c,X(r.altar.x),Y(ground)-8,'ALTAR',ACID)
  for(const e of r.enemies)if(!e.dead)box(c,X(e.x)-1,Y(e.y)-4,mini?2:4,mini?3:5,DANGER)
  if(r.hearts){
    const [a,b]=r.hearts
    for(let i=0;i<=80;i++){
      const u=i/80
      box(c,X(a.x+(b.x-a.x)*u),Y(a.y+(b.y-a.y)*u)-8-Math.sin(u*Math.PI)*12,2,1,r.linked?ELEC:'#903559')
    }
    for(const z of r.hearts)heartMark(c,X(z.x),Y(z.y)-8,r.linked)
    text(c,r.linked?'VEIN ONLINE':'HEART  /  OFFER A SAMPLE',28,70,r.linked?ELEC:paper)
  }
  const u=X(g.p.x),v=Y(g.p.y)
  playerMarker(c,u,v-5)
}
