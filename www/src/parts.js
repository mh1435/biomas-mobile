import { ELEC,ACID,GOLD,DANGER,WARN,NECROTIC } from './constants.js'

// Name, accent, particle, technique, benefit, cost and synergy.
export const parts={
  baseArm:['Host fist',DANGER,'blood','J slash 19 / L punch 29','36 / 58 breach per hit','Native tissue. No rot.',''],
  baseLegs:['Host legs',ELEC,'spark','Double jump + dive slam','185 px/s / 32 slam damage','Native tissue. No rot.',''],
  baseTorso:['Host core',DANGER,'blood','Rally + emergency shell','Strike to regain orange HP','Native tissue. No rot.',''],
  boneBlade:['Bone blade',GOLD,'bone','Step 18 / cross 23 / chop 42','Chain hits for 100 breach','-18% speed / -15% jump each',''],
  acidTentacle:['Acid tentacle',ACID,'acid','Reel 14 / 145 px reach','Interrupt + 4 DPS for 4s','-1 HP per 2s down to 1 HP','Tesla coil / Acid Storm'],
  chitinShield:['Chitin shield',ELEC,'spark','Hold for 75% frontal block','Tap to parry and breach','Disables the dodge roll','Guard torso / Bio-Fortress'],
  guardArm:['Guard rifle',WARN,'brass','Burst 3 x 10 / baton 24','See attacks 0.5s early','Shots alert adjacent rooms',''],
  droidArm:['Droid piston',ELEC,'spark','42 punch / 120 breach','Breaks doors and shields','-2 HP arc every 6s','Droid legs / Juggernaut'],
  mutantArm:['Mutant claw',NECROTIC,'ichor','17 slash + 3s bleed','Wall grip / +14% attack speed','Wobble every 9s','Mutant legs / Apex Predator'],
  teslaCoilArm:['Tesla coil',ELEC,'arc','Chain 24 to three targets','Charges pools for 3s','Overheat costs 5% max HP','Acid whip / Acid Storm'],
  sawbladeArm:['Rotary saw',DANGER,'blood','Hold to shred for 11 per cut','Inflicts bleed and knockback','-25% speed while revving','Mutant torso / Butcher Protocol'],
  mutantLegs:['Mutant legs',NECROTIC,'ichor','Wall jump and climb','+25% running speed','Take 10% more knockback','Mutant claw / Apex Predator'],
  droidLegs:['Droid legs',WARN,'bone','Seismic slam / 50 damage','Breaks cracked grates','-10% running speed','Droid piston / Juggernaut'],
  pistonStriderLegs:['Strider legs',ELEC,'spark','Triple jump + landing shock','Auto slam on hard landings','-15% roll speed',''],
  guardTorso:['Guard torso',ELEC,'spark','Ballistic plating / +35 HP','-40% acid and bleed loss','Max HP drops on removal','Chitin shield / Bio-Fortress'],
  mutantTorso:['Mutant torso',DANGER,'blood','Kill for +4 HP and +8 BIO','+20% damage in Berserk','+15% over-mutation gain','Rotary saw / Butcher Protocol'],
  sporeCarapaceTorso:['Spore shell',ACID,'spore','Release spores when hit','5 damage per pulse / 2s','+15% rot on all grafts',''],
  stump:['Bloody stump',DANGER,'blood','Shattered socket','Graft or heal at an altar','-1 HP every second','']
}
const soldier=['guardArm','droidLegs','guardTorso']
const machine=['droidArm','droidLegs','guardTorso']
const beast=['mutantArm','mutantLegs','mutantTorso']
const shock=['teslaCoilArm','pistonStriderLegs','guardTorso']
const venom=['acidTentacle','mutantLegs','sporeCarapaceTorso']
const butcher=['sawbladeArm','droidLegs','mutantTorso']
const samples=[
  soldier,['chitinShield','droidLegs','guardTorso'],machine,beast,shock,
  venom,['boneBlade','mutantLegs','mutantTorso'],shock,soldier,
  ['mutantArm','mutantLegs','sporeCarapaceTorso'],
  ['guardArm','pistonStriderLegs','guardTorso'],venom,shock,beast,butcher,
  ['chitinShield','mutantLegs','sporeCarapaceTorso'],butcher,shock,soldier
]
export function available(e){
  if(e.final&&e.phase>1)return e.phase===2?machine:beast
  return samples[e.id]
}
export const slotNames=['Left arm','Right arm','Legs','Torso']
export function category(id){
  if(id.endsWith('Torso'))return 'torso'
  if(id.endsWith('Legs'))return 'legs'
  return 'arm'
}
export function artKey(id){
  if(id==='stump')return 'fx/blood'
  if(id==='baseArm')return 'android'
  const type=category(id)
  return (type==='arm'?'arms':type)+'/'+id
}
