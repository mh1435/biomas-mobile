import { heartAt,useHeart,drawTransit } from './pulse.js'
import {openBag} from './inventory.js'
import { RES_HIGH,RES_PERF,FIXED_DT,MAX_ACCUM_DT,ground,BG,clamp } from './constants.js'
import { input,bindInput,clearBuffers } from './input.js'
import { settings,save,persist,saveRunState,loadRunState,clearRunState } from './save.js'
import { audio } from './audio.js'
import { movePlatforms,followCamera } from './course.js'
import { Player } from './player.js'
import { sockets } from './limbs.js'
import { decalCanvas,resetParticles,drawParticles,updateParticles } from './particles.js'
import { generate,hazards,drawLevel,prompt } from './level.js'
import { enterRoom,updateEnemies,drawEnemies,bullets } from './enemies.js'
import { atmosphere,post } from './fx.js'
import { hud } from './hud.js'
import { itinerary } from './maps.js'
import { screenInput,drawScreen } from './ui_screens.js'
import { attachTouch,drawTouch } from './touch.js'

const canvas=document.querySelector('#game')
const c=canvas.getContext('2d',{alpha:false})
export const game={
  input,state:'TITLE',cursor:0,zoom:1,panX:0,panY:0,fps:0,fpsOn:false,time:0,
  restart:restartRun,go,finish,checkpoint,
  perf(){settings.perfMode=!settings.perfMode;resize();persist()}
}
function resize(){
  const size=settings.perfMode?RES_PERF:RES_HIGH
  canvas.width=size.w
  canvas.height=size.h
  c.imageSmoothingEnabled=false
  c.setTransform(size.w/640,0,0,size.h/360,0,0)
}
resize()
bindInput(canvas)
attachTouch(canvas,game)
const native=window.Capacitor?.Plugins
native?.StatusBar?.hide?.().catch(()=>{})
native?.ScreenOrientation?.lock?.({orientation:'landscape'}).catch(()=>{})

const combatKeys=['time','rips','kills','parries','midBosses','genes','keys','carapace','flush','rally','rallyWait','rallyLimit','killTimes']
const limbKeys=['over','berserk','heat','arcTimer','memoryTimer','drainTimer','bleedTimer','invertTimer','inversion','wobble','glitch']
function copyKeys(src,keys){
  const out={}
  for(const key of keys)if(src[key]!==undefined)out[key]=src[key]
  return out
}
function checkpoint(){
  const {p,r,rooms,seed,time,state}=game
  if(!p||!p.hp||p.combat.victory||!['PLAYING','PAUSED','WORLD_MAP','INSPECTOR','HARVEST','HEART','GENOME'].includes(state))return
  const snapshot={version:r.abyss?6:r.gaps?5:r.legacy?3:4,room:r.id,seed,time,pin:game.pin,
    hero:{genes:p.genes,samples:p.samples,hp:p.hp,biomass:p.biomass,x:p.x,y:p.y,face:p.face,slots:p.limbs.slots,safeX:p.safeX,inventory:p.limbs.inventory,
      combat:copyKeys(p.combat,combatKeys),limbs:copyKeys(p.limbs,limbKeys)},
    rooms:rooms.map(room=>({
      linked:room.linked,visited:room.visited,alert:room.alert,open:room.open,started:room.started,cleared:room.cleared,
      ambushed:room.ambushed,claimed:room.claimed,time:room.time,enemies:room.enemies,
      taken:room.pickups?.map(q=>q.taken),broken:room.platforms.map(s=>s.fragile?s.timer:s.broken),charge:room.puddles.map(s=>s.charge)
    }))}
  saveRunState(JSON.parse(JSON.stringify(snapshot)))
}
function restore(snapshot){
  const {rooms,p}=game,h=snapshot.hero
  if(snapshot.rooms.length!==rooms.length||!Number.isFinite(h.x+h.y+h.hp+snapshot.time))throw Error('Invalid run')
  for(const key of sockets){
    const s=h.slots[key]
    if(!s||!Number.isFinite(s.rot+s.rate)||!Object.hasOwn(limbTypes,key)||!limbTypes[key].includes(s.id))throw Error('Invalid socket')
    Object.assign(p.limbs.slots[key],s)
  }
  for(const room of rooms){
    const data=snapshot.rooms[room.id]
    for(const key of ['visited','alert','open','started','cleared','ambushed','claimed','time'])room[key]=data[key]
    room.linked=!!(room.hearts&&data.linked)
    room.locked=!snapshot.rooms.some((other,i)=>other.visited&&rooms[i].biome===room.biome)
    room.enemies=JSON.parse(JSON.stringify(data.enemies))
    for(const e of room.enemies)if(!Number.isFinite(e.hp+e.x+e.y+e.cool)||!Number.isInteger(e.id)||e.id<0||e.id>18)throw Error('Invalid enemy')
    room.pickups?.forEach((q,i)=>q.taken=!!data.taken?.[i])
    room.platforms.forEach((s,i)=>{
      if(s.fragile){s.timer=data.broken[i]||0;s.broken=!!s.timer&&room.time>=s.timer}
      else s.broken=!!data.broken[i]
    })
    room.puddles.forEach((s,i)=>s.charge=data.charge[i]||0)
  }
  Object.assign(p.limbs,copyKeys(h.limbs,limbKeys))
  Object.assign(p.combat,copyKeys(h.combat,combatKeys))
  const current=rooms[snapshot.room]
  if(Array.isArray(h.inventory))p.limbs.inventory=h.inventory.filter(s=>s&&Object.values(limbTypes).some(list=>list.includes(s.id))&&s.rate>0&&s.rot>0&&s.rot<=100)
  for(let i=0;i<3;i++){
    p.genes[i]=clamp(h.genes?.[i]|0,0,3)
    p.samples[i]=clamp(h.samples?.[i]|0,0,9999)
  }
  p.limbs.refresh()
  p.x=clamp(h.x,8,current.width-8)
  p.safeX=clamp(h.safeX||92,8,current.width-8)
  p.y=p.peak=clamp(h.y,(current.top||0)+76,ground)
  movePlatforms(current,p)
  p.floor=current.platforms.find(s=>!s.broken&&p.x+8>s.x&&p.x-8<s.x+s.w&&Math.abs(s.y-p.y)<4)
  if(p.floor)p.y=p.peak=p.floor.y
  p.grounded=!!p.floor
  p.face=h.face<0?-1:1
  p.hp=Math.min(p.maxHP,h.hp)
  p.biomass=h.biomass
  game.pin=Number.isInteger(snapshot.pin)&&rooms[snapshot.pin]?snapshot.pin:null
  game.time=snapshot.time
}
const armTypes=['baseArm','boneBlade','acidTentacle','chitinShield','guardArm','droidArm','mutantArm','teslaCoilArm','sawbladeArm','stump']
const limbTypes={leftArm:armTypes,rightArm:armTypes,legs:['baseLegs','mutantLegs','droidLegs','pistonStriderLegs','stump'],
  torso:['baseTorso','guardTorso','mutantTorso','sporeCarapaceTorso','stump']}
function enter(id,from=-1){
  const r=game.r=game.rooms[id],p=game.p
  enterRoom(r)
  resetParticles(r.width,r.top||0)
  p.combat.cancel()
  p.combat.tracers.reset()
  p.combat.harvest=null
  p.combat.cloud=p.combat.lunge=p.combat.stall=0
  p.combat.shock=p.combat.counter=p.combat.chainTime=p.combat.chain=p.rollBuffer=0
  p.combat.block=null
  p.iframes=.55
  if(from>=0){
    const back=r.doors.find(d=>d.to===from)
    p.x=back.x+(back.y<ground?33:back.x<r.width/2?48:-48)
    p.y=p.peak=back.y
    p.roll=p.stun=p.vx=p.vy=p.mantle=0
    p.face=back.x<r.width/2?1:-1
    p.grounded=p.doubleJump=true
    p.safeX=back.y<ground?688:p.x
    p.floor=r.platforms.find(s=>!s.broken&&s.y===p.y&&s.x<=p.x&&s.x+s.w>=p.x)
    p.drop=0
    p.diving=false
  }
  for(const point of p.scarf){point.x=point.oldX=p.x;point.y=point.oldY=p.y-20}
  followCamera(game,true)
  if(game.pin===id)game.pin=null
  r.visited=true
  for(const room of game.rooms)if(room.biome===r.biome)room.locked=false
  save.highestSector=Math.max(save.highestSector,r.biome+1)
  audio.updateAmbient(r.skin)
  clearBuffers()
  checkpoint()
}
export function restartRun(resume=false){
  const data=resume?loadRunState():null
  game.seed=data?.seed??Math.floor(Math.random()*4294967296)
  game.pin=null
  game.rooms=generate(game.seed,data?.version===3,!data||data.version>=5,!data||data.version===6)
  game.p=new Player(92,ground)
  game.time=0
  game.zoom=1
  game.panX=game.panY=0
  input.invertHorizontal=false
  input.controlWobble=0
  if(data){
    try{restore(data)}catch{clearRunState();restartRun(false);return}
  }
  go('PLAYING')
  enter(data?.room??0)
  audio.playBreach()
}
function go(state){
  if(state==='TITLE'||state==='PAUSED')checkpoint()
  if(state==='WORLD_MAP'){game.focus=game.r.id;game.localMap=false;game.overview=false;game.sector=game.r.biome;game.zoom=1;game.panX=game.panY=0}
  game.state=state
  game.cursor=0
  if(state==='INSPECTOR'||state==='HARVEST')openBag(game)
  clearBuffers()
  if(state==='TITLE')audio.updateAmbient(-1)
}
function finish(victory){
  if(victory){
    save.runsCompleted++
    if(!save.bestTime||game.time<save.bestTime)save.bestTime=game.time
    audio.playGeneUnlock()
  }else audio.playPistonBoom()
  clearRunState()
  bullets.reset()
  go(victory?'VICTORY':'DEAD')
  audio.updateAmbient(-1)
}
function interact(){
  const {p,r}=game
  const action=prompt(r,p)
  if(action==='HEART'||action==='VEIN'){
    const index=heartAt(r,p)
    if(index>=0){
      useHeart(game,index)
      if(r.linked){followCamera(game,true);checkpoint()}
    }
    return
  }
  if(action==='CACHE'){
    r.claimed=true
    p.biomass+=24
    save.geneCells+=5
    p.combat.genes+=5
    audio.playGeneUnlock()
    checkpoint()
  }
  if(action==='ALTAR'){
    p.hp=p.maxHP
    p.combat.refreshAtAltar()
    p.combat.rally=p.burn=p.toxin=p.slow=0
    p.limbs.over=Math.max(0,p.limbs.over-50)
    for(const k of sockets){
      const slot=p.limbs.slots[k]
      if(slot.rate)slot.rot=100
      if(slot.id==='stump'){
        slot.id=k==='legs'?'baseLegs':k==='torso'?'baseTorso':'baseArm'
        slot.source=''
        slot.rot=100
      }
    }
    p.limbs.refresh()
    audio.playAltarHeal()
    checkpoint()
  }
  if(action!=='DOOR'&&action!=='VAULT')return
  for(const d of r.doors)if(Math.abs(d.x-p.x)<=30&&Math.abs(d.y-p.y)<=26){
    if(d.gate&&!r.open){r.open=true;p.combat.keys--}
    enter(d.to,r.id)
    return
  }
}
function tick(dt){
  input.update(dt)
  const k=input.pressed
  if(k.MUTE){audio.toggleMute();checkpoint()}
  if(k.FPS)game.fpsOn=!game.fpsOn
  if(k.PERF)game.perf()
  if(k.RESTART){restartRun();return}
  if(game.state!=='PLAYING'){screenInput(game,dt);return}
  if(k.PAUSE||k.INSPECT||k.MAP){go(k.PAUSE?'PAUSED':k.MAP?'WORLD_MAP':'INSPECTOR');return}
  const {p,r}=game
  game.time+=dt
  movePlatforms(r,p)
  p.update(dt,r)
  if(p.combat.harvest&&p.hp){go('HARVEST');return}
  if(p.combat.victory){finish(true);return}
  if(p.hp)hazards(r,p,dt)
  followCamera(game)
  if(p.hp)updateEnemies(r,p,dt)
  if(!p.hp){finish(false);return}
  if(k.INTERACT&&!p.combat.interacted&&!p.stun)interact()
  updateParticles(dt,ground,game.r)
  audio.updateHeartbeat(dt,p.hp/p.maxHP,p.limbs.berserk>0,p.limbs.over/100)
}
function render(t){
  c.fillStyle=BG
  c.fillRect(0,0,640,360)
  const {p,r,state}=game
  if(p&&state!=='TITLE'&&state!=='ARCHIVE'){
    const a=p.combat
    const shake=Math.round(a.shake*Math.cos(t*95))
    c.save()
    c.translate(a.direction*shake-r.cx,Math.round(shake*(a.direction ? .45 : 1))-r.cy)
    drawLevel(c,r,p,itinerary(game).door,game.touch)
    atmosphere(c,r,p)
    c.drawImage(decalCanvas,r.cx,r.cy-(r.top||0),640,360,r.cx,r.cy,640,360)
    drawEnemies(c,r,p,game.touch)
    p.draw(c,r.time)
    drawParticles(c)
    c.restore()
    post(c,p,r.time)
    drawTransit(c,p)
    hud(c,game)
    if(game.touch&&state==='PLAYING')drawTouch(c,game)
  }
  if(state!=='PLAYING')drawScreen(c,game,t)
}
let last=performance.now(),accumulator=0,frames=0,sample=last
function frame(now){
  accumulator+=clamp((now-last)/1000,0,MAX_ACCUM_DT)
  last=now
  frames++
  if(now-sample>=500){
    game.fps=Math.round(1000*frames/(now-sample))
    frames=0
    sample=now
  }
  while(accumulator>0){
    const p=game.p
    if(game.state==='PLAYING'&&p.combat.hitstop>0){
      const pause=Math.min(accumulator,p.combat.hitstop)
      p.combat.hitstop-=pause
      p.flash=Math.max(0,p.flash-pause)
      for(const e of game.r.enemies)e.flash=Math.max(0,e.flash-pause)
      accumulator-=pause
    }else{
      if(accumulator<FIXED_DT)break
      tick(FIXED_DT)
      accumulator-=FIXED_DT
    }
  }
  render(now/1000)
  requestAnimationFrame(frame)
}
function suspend(){
  if(game.state==='PLAYING')go('PAUSED')
  else checkpoint()
}
window.addEventListener('blur',suspend)
window.addEventListener('pagehide',checkpoint)
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
requestAnimationFrame(frame)
