const key='biomas_save_v1'
export const caps={startBiomass:5,ohpCarapace:4,rotResist:5,rallyBoost:4,startingHp:5}
const defaults={bestTime:0,highestSector:0,totalKills:0,totalRips:0,totalParries:0,
  runsCompleted:0,geneCells:0,settings:{sfxVol:.8,ambientVol:.4,heartbeatVol:.65,muted:false,perfMode:false},
  upgrades:{startBiomass:0,ohpCarapace:0,rotResist:0,rallyBoost:0,startingHp:0}}
function merge(target,data) {
  for (const k in target) {
    const v=data?.[k]
    if (typeof target[k]==='object') merge(target[k],v)
    else if (typeof v===typeof target[k] && (typeof v==='boolean'||Number.isFinite(v)&&v>=0)) target[k]=v
  }
  return target
}
let stored
try { stored=JSON.parse(localStorage.getItem(key)) } catch {}
export const save=merge(defaults,stored)
export const settings=save.settings, upgrades=save.upgrades
for(const k in caps) upgrades[k]=Math.min(caps[k],Math.floor(upgrades[k]))
for(const k in settings) if(k.endsWith('Vol')) settings[k]=Math.min(1,settings[k])
let run=stored?.run
export let storageOK=true
export function persist(){
  try {
    localStorage.setItem(key,JSON.stringify({...save,run}))
    storageOK=true
  } catch { storageOK=false }
}
export function saveRunState(snapshot){run=snapshot;persist()}
export function clearRunState(){run=null;persist()}
export function loadRunState(){
  return [3,4,5,6].includes(run?.version) && Number.isInteger(run.room) && Array.isArray(run.rooms) &&
    run.rooms[run.room] && run.hero?.hp>0 && run.hero.slots ? run : null
}
export function cost(k){return 5*(upgrades[k]+1)}
export function buy(k){
  if (!(k in caps)||upgrades[k]>=caps[k]||save.geneCells<cost(k)) return false
  save.geneCells-=cost(k)
  upgrades[k]++
  persist()
  return true
}
