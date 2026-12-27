export const RES_HIGH = { w: 640, h: 360 }, RES_PERF = { w: 480, h: 270 }
export const FIXED_DT = 1/60, MAX_ACCUM_DT = 0.05
export const BG = '#0a0a0f', WHITE_FLASH = '#ffffff', ACID = '#39ff14',
  WARN = '#ffaa00', NECROTIC = '#b026ff', DANGER = '#ff1744', ELEC = '#00f0ff'
export const Action = Object.freeze(Object.fromEntries(
  'LEFT RIGHT UP DOWN JUMP ROLL LEFT_ARM RIGHT_ARM INTERACT MUT1 MUT2 MUT3 PURGE INSPECT MAP GUIDE MUTE PAUSE RESTART FPS PERF'
    .split(' ').map(key => [key,key])
))
export const TILE=16, SLATE='#1c2430', STEEL='#3a4a5e', RUST='#4d2318', MOSS='#132a1a',
  OBSIDIAN='#12101a', RALLY='#ff7b00', BLOOD='#8a0319', GOLD='#ffd700', VOID='#1a0033'
export const GameState=Object.freeze(Object.fromEntries(
  'TITLE PLAYING INSPECTOR WORLD_MAP HARVEST GENOME HEART ARCHIVE PAUSED DEAD VICTORY'.split(' ').map(k=>[k,k])))
export const colors=[ELEC,ACID,WARN,BLOOD,DANGER,NECROTIC,ELEC,ELEC,ACID,RALLY,DANGER,'#ff3157','#27f8c3','#ffbd5b','#fc73ed','#a3acff']
export const ground=288
export const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
