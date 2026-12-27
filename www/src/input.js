import { Action } from './constants.js'

const keys = {
  KeyA:'LEFT',ArrowLeft:'LEFT',KeyD:'RIGHT',ArrowRight:'RIGHT',
  ArrowUp:'UP',ArrowDown:'DOWN',KeyS:'DOWN',KeyW:'JUMP',Space:'JUMP',
  ShiftLeft:'ROLL',ShiftRight:'ROLL',KeyK:'ROLL',KeyJ:'LEFT_ARM',KeyL:'RIGHT_ARM',
  KeyE:'INTERACT',Enter:'INTERACT',Digit1:'MUT1',Digit2:'MUT2',Digit3:'MUT3',
  KeyV:'MAP',KeyC:'GUIDE',KeyR:'RESTART',KeyF:'FPS',KeyH:'PERF',KeyQ:'PURGE',KeyI:'INSPECT',Tab:'INSPECT',KeyM:'MUTE',Escape:'PAUSE',KeyP:'PAUSE'
}
const buttons = ['JUMP','ROLL','LEFT_ARM','RIGHT_ARM','PURGE','INTERACT','MUT1',
  'MUT2','INSPECT','PAUSE','MUT3','MAP','UP','DOWN','LEFT','RIGHT','MUTE']
const actions = Object.keys(Action)
const sources = new Map()
const pending = new Set()
const lifted = new Set()
const held = new Set()
export const down = {}, pressed = {}, released = {}
export let jumpBuffer = 0, attackBuffer = 0, attackAction = null

function setSource(id,action) {
  const old = sources.get(id)
  if(old === action) return
  if(action) sources.set(id,action)
  else sources.delete(id)
  if(old) lifted.add(old)
  if(action) pending.add(action)
}

export function setTouch(id,action) { setSource('touch'+id,action) }

export function bindInput(canvas) {
  for(const type of ['keydown','keyup']) window.addEventListener(type,e => {
    const action = keys[e.code]
    if(!action || ((e.ctrlKey || e.metaKey || e.altKey) && type==='keydown')) return
    e.preventDefault()
    if(!e.repeat) setSource(e.code,type==='keydown'?action:null)
  })
  canvas.oncontextmenu = e => e.preventDefault()
  window.addEventListener('blur',() => {
    sources.clear()
    pending.clear()
    clearBuffers()
  })
}

export function clearBuffers() { jumpBuffer = attackBuffer = 0 }

const empty=[]
let gamepadAllowed=true
function controllers(){
  if(!gamepadAllowed)return empty
  try{return navigator.getGamepads?.()||empty}
  catch{gamepadAllowed=false;return empty}
}
let time = 0
export class InputManager {
  down=down
  pressed=pressed
  released=released
  invertHorizontal=false
  controlWobble=0
  setAction(action,isDown,id=action){setSource(id,isDown?action:null)}
  get jumpBuffer(){return jumpBuffer}
  get attackBuffer(){return attackBuffer}
  consumeJump() {
    if(!jumpBuffer) return false
    jumpBuffer = 0
    return true
  }
  consumeAttack() {
    if(!attackBuffer) return null
    attackBuffer = 0
    return attackAction
  }
  update(dt) {
    time += dt
    held.clear()
    for(const action of sources.values()) held.add(action)
    for(const pad of controllers()) {
      if(!pad?.connected) continue
      for(let i=0;i<buttons.length;i++) if(pad.buttons[i]?.pressed) held.add(buttons[i])
      if(pad.axes[0]<-.35) held.add('LEFT')
      if(pad.axes[0]>.35) held.add('RIGHT')
      if(pad.axes[1]<-.35) held.add('UP')
      if(pad.axes[1]>.35) held.add('DOWN')
    }
    for(const action of actions) {
      const next = held.has(action)
      pressed[action] = !down[action] && (next || pending.has(action))
      released[action] = !next && !!(down[action] || lifted.has(action))
      down[action] = next
    }
    pending.clear()
    lifted.clear()
    jumpBuffer = pressed.JUMP ? .12 : Math.max(0,jumpBuffer-dt)
    attackBuffer = Math.max(0,attackBuffer-dt)
    if(pressed.LEFT_ARM || pressed.RIGHT_ARM) {
      attackBuffer = .14
      attackAction = pressed.RIGHT_ARM?'RIGHT_ARM':'LEFT_ARM'
    }
    const direction = Number(down.RIGHT)-Number(down.LEFT)
    this.horizontal = direction*(this.invertHorizontal?-1:1)*
      (1-Math.min(1,Math.abs(this.controlWobble))*(.5+.5*Math.sin(time*17)))
  }
  horizontal=0
}

export const input=new InputManager()
