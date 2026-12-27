import { settings, persist } from './save.js'
let ctx,master,noise,beat=0,biome=-1
const channels={}, drones=[]
function unlock(event){
  if(event?.type==='pointerdown' && event.pointerType!=='mouse') return
  const Context=window.AudioContext||window.webkitAudioContext
  if(!Context) return
  if(!ctx){
    ctx=new Context()
    master=ctx.createGain()
    master.connect(ctx.destination)
    for(const k of ['sfxVol','ambientVol','heartbeatVol']){
      channels[k]=ctx.createGain()
      channels[k].connect(master)
    }
    audio.sync()
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
    const samples=noise.getChannelData(0)
    for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1
    for(let i=0;i<3;i++){
      const osc=ctx.createOscillator(),gain=ctx.createGain()
      osc.type=i===1?'triangle':'sine'
      gain.gain.value=0
      osc.connect(gain).connect(channels.ambientVol)
      osc.start()
      drones.push({osc,gain})
    }
    audio.updateAmbient(biome)
  }
  if(ctx.state!=='running') ctx.resume().catch(()=>{})
}
for(const type of ['pointerdown','pointerup','keydown','touchend','click']) window.addEventListener(type,unlock,true)
function sound(type,start,end,length,volume,delay=0,filterType='bandpass',mod=0,bus='sfxVol'){
  if(!ctx||settings.muted||ctx.state!=='running') return
  const t=ctx.currentTime+delay, gain=ctx.createGain()
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(volume,t+.004)
  gain.gain.exponentialRampToValueAtTime(.0001,t+length)
  gain.connect(channels[bus])
  let source,frequency
  if(type==='noise'){
    source=ctx.createBufferSource()
    source.buffer=noise
    const filter=ctx.createBiquadFilter()
    filter.type=filterType
    frequency=filter.frequency
    source.connect(filter).connect(gain)
  }else{
    source=ctx.createOscillator()
    source.type=type
    frequency=source.frequency
    source.connect(gain)
  }
  if(mod){
    const lfo=ctx.createOscillator(),depth=ctx.createGain()
    lfo.frequency.value=mod
    depth.gain.setValueAtTime(volume*.35,t)
    depth.gain.exponentialRampToValueAtTime(.0001,t+length)
    lfo.connect(depth).connect(gain.gain)
    lfo.start(t)
    lfo.stop(t+length)
  }
  frequency.setValueAtTime(start,t)
  frequency.exponentialRampToValueAtTime(end,t+length)
  source.start(t)
  source.stop(t+length)
}
const hum=[49,41,31,34,56,29,44,61,38,27,24,65,41,46,54,30]
export const audio={
  unlock,
  sync(){
    if(!ctx)return
    master.gain.value=settings.muted?0:.7
    for(const k in channels) channels[k].gain.value=settings[k]
  },
  get muted(){return settings.muted},
  toggleMute(){settings.muted=!settings.muted;this.sync();persist()},
  playRip(){
    sound('noise',800,180,.34,.8,0,'bandpass',43)
    sound('sine',180,32,.26,.55)
  },
  playCleave(heavy=false){
    sound('noise',4200,160,heavy ? 0.45:.22,.65)
    sound('sawtooth',310,heavy?29:72,.14,.19)
  },
  playParry(){
    for(const f of [1120,1780,2640]) sound('sine',f,f,.46,.2)
  },
  playRifleBurst(){
    for(let i=0;i<3;i++){
      sound('noise',5400,340,.055,.65,i*.085,'highpass')
      sound('triangle',190,35,.14,.5,i*.085)
    }
  },
  playPistonBoom(){sound('sine',140,32,.68,.85);sound('noise',2900,260,.55,.8)},
  playElectricCrackle(){
    for(let i=0;i<10;i++) sound(i%2?'square':'noise',3800,700,.045,.15,Math.random()*.24,'bandpass',95)
  },
  playFlameThrower(){sound('noise',1600,250,.85,.85,0,'lowpass',16)},
  playSawGrind(){sound('sawtooth',85,184,.42,.18);sound('sawtooth',87,193,.42,.16)},
  playFootstep(surface='metal'){sound('noise',surface==='metal'?880:surface==='flesh'?235:470,110,.12,.34)},
  playBreach(){sound('noise',7500,910,.27,.54);this.playPistonBoom()},
  playHit(heavy=false){sound('noise',1700,170,.18,.7);sound('sine',220,42,heavy ? 0.38:.16,.58)},
  playUiClick(){sound('triangle',780,380,.075,.25)},
  playBerserkSting(){sound('sawtooth',55,174,.6,.21);sound('noise',130,3900,.5,.5)},
  playAltarHeal(){sound('sine',150,910,.65,.36)},
  playGeneUnlock(){sound('triangle',380,1800,.28,.31);sound('sine',810,1220,.38,.2,.11)},
  updateAmbient(id){
    biome=id
    if(!ctx)return
    drones.forEach(({osc,gain},i)=>{
      const f=hum[id]||40
      osc.frequency.setTargetAtTime(f*[1,id===11?3:2.01,1.017][i],ctx.currentTime,.25)
      gain.gain.setTargetAtTime(id<0?0:i===1?(id===7 ? 0.13:.055):.105,ctx.currentTime,.3)
    })
  },
  updateHeartbeat(dt,hpRatio,berserkActive,overMutationRatio){
    const stress=Math.min(1,Math.max(0,1-hpRatio+.4*overMutationRatio+(berserkActive ? 0.5:0)))
    const bpm=58+97*stress
    beat-=dt*bpm/60
    if(beat<=0){
      beat+=1
      sound('sine',99,37,.19,.16+.3*stress,0,'bandpass',0,'heartbeatVol')
      sound('sine',82,32,.16,.12+.2*stress,10/bpm,'bandpass',0,'heartbeatVol')
    }
    return bpm
  }
}
