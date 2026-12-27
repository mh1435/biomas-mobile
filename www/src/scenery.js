import {paint} from './art.js'
// Each sector has a sky, haze, far silhouette, near silhouette and light source.
const palettes=[
 ['100f26','27739a','19344f','10172b','8bffff'],
 ['0d1524','338071','154345','0d2226','afff81'],
 ['271126','bd5231','602435','260f21','ffe079'],
 ['250d20','9d203f','4e172b','200e1b','ff8055'],
 ['16132e','7247a8','372450','15132d','f7a5ff'],
 ['1a0d26','833298','3c194c','180e25','f381ff'],
 ['221932','8a6370','503549','231e32','ffb161'],
 ['11112c','2f4dcc','222a67','161637','60ffff'],
 ['121b23','568d4b','2c5339','15202a','eff770'],
 ['290e23','ea5c22','7d2620','2c101c','ffdf65'],
 ['070817','293761','131932','080c1a','bd9fff'],
 ['240c22','c62b4e','6b1536','250e22','ffc2a3'],
 ['0a1326','168280','12434c','071d2c','8dffd4'],
 ['311226','d66b31','692937','291426','fff2a5'],
 ['260f29','b04485','531841','230d2a','ffc0ed'],
 ['0b0c23','474eaa','23264e','0c102e','cdd8ff']
].map(p=>p.map(c=>'#'+c))
const sky=document.createElement('canvas'),near=document.createElement('canvas')
for(const layer of [sky,near]){layer.width=768;layer.height=320}
let last=''
function build(r){
 const b=r.skin??r.biome,[night,haze,far,front,lamp]=palettes[b]
 let seed=(r.variant+1)*1097+b*411
 function random(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
 let c=sky.getContext('2d')
 const box=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(Math.floor(x),Math.floor(y),Math.floor(w),Math.floor(h))}
 function line(x,y,a,d,t,w=1){
  const n=Math.max(Math.abs(x-a),Math.abs(y-d),1)
  for(let i=0;i<=n;i++)box(x+(a-x)*i/n,y+(d-y)*i/n,w,w,t)
 }
 function disc(x,y,r,t){
  for(let i=-r;i<=r;i++){
   const k=Math.round(Math.sqrt(r*r-i*i))
   box(x-k,y+i,k*2+1,1,t)
  }
 }
 function cable(x,y,end,sag,t,w){
  for(let i=0;i<=end;i++)box(x+i,y+Math.sin(Math.PI*i/end)*sag,w,w,t)
 }
 function truss(y,color){
  box(0,y,768,6,color);box(0,y-9,768,1,color)
  for(let x=0;x<768;x+=23){
   box(x,y-9,2,9,color)
   line(x,y+5,x+12,y+15,color,2)
   line(x+12,y+15,x+23,y+5,color,2)
  }
  box(0,y+16,768,2,color)
 }
 const organic=[1,5,8].includes(b),church=b===11,forge=[2,3,6,9].includes(b)
 const air=c.createLinearGradient(0,20,0,295)
 air.addColorStop(0,night);air.addColorStop(.64,haze);air.addColorStop(1,front)
 box(0,0,768,320,air)
 const x=r.altar?384:190+random(380),y=141+random(25)
 const bloom=c.createRadialGradient(x,y,10,x,y,145)
 bloom.addColorStop(0,lamp+'a8');bloom.addColorStop(1,lamp+'00')
 box(0,0,768,320,bloom)
 const rad=church?85:forge?48:62
 if(b===12){
  // The rib cage of a leviathan hangs from the sea wall.
  for(let i=0;i<60;i++){
   const u=random(768),v=random(214)+46
   disc(u,v,random(4)+1,lamp+'2a')
  }
  for(let i=0;i<14;i++){
   const u=x-179+i*23,v=y-40+Math.floor(Math.sin(i*.39)*21)
   line(u,v,u+22,v+Math.cos(i*.39)*8,far,13)
   disc(u,v,9,far);disc(u,v-2,4,haze)
   const len=15+Math.floor(Math.sin(i*.22)*40)
   for(let j=0;j<len;j++){
    const a=j/len*2.35
    const l=u+Math.sin(a)*16
    box(l,v+7+j*1.6,Math.max(1,9-j*.12),3,far)
    box(l+8-j*.12,v+7+j*1.6,1,2,lamp+'79')
   }
   line(u,v,u-10,v-13-random(18),far,4)
  }
  const X=x+150,Y=y-52
  disc(X,Y,39,far);disc(X+29,Y+8,26,far)
  line(X,Y+17,X+62,Y+35,far,16)
  disc(X+10,Y-6,13,night);disc(X+12,Y-4,6,lamp)
  for(let i=0;i<8;i++)line(X+7*i,Y+22,X+7*i-4,Y+37+random(15),far,4)
  for(let i=0;i<24;i++)box(random(730),102+random(118),random(80),1,lamp+'36')
 }else if(b===13){
  // Six vanes pivot around a burning solar furnace.
  disc(x,y,81,lamp+'42');disc(x,y,67,far);disc(x,y,62,lamp);disc(x,y,48,'#ffb438')
  for(let k=0;k<12;k++){
   const a=k*Math.PI/6,dx=Math.cos(a),dy=Math.sin(a)
   line(x+dx*59,y+dy*59,x+dx*116-dy*26,y+dy*116+dx*26,far,11)
   disc(x+dx*63,y+dy*63,8,night)
   disc(x+dx*63,y+dy*63,3,lamp)
   if(!(k%2))line(x+dx*19,y+dy*19,x+dx*52,y+dy*52,far,3)
  }
  disc(x,y,26,far);disc(x,y,22,front);disc(x,y,12,lamp);disc(x,y,9,haze)
  for(let i=0;i<4;i++)line(0,104+i*12,x-63,146+i*9,night,2)
 }else if(b===14){
  for(let i=0;i<14;i++)for(let j=0;j<4;j++){
   const X=61*i,Y=65+j*56+i%2*28
   for(let k=0;k<6;k++){
    const a=k*Math.PI/3
    line(X+36*Math.cos(a),Y+29*Math.sin(a),X+36*Math.cos(a+Math.PI/3),Y+29*Math.sin(a+Math.PI/3),far,5)
   }
   disc(X,Y,random(12)+8,far)
   if(random(5)<2){
    disc(X,Y,10,lamp);disc(X,Y,7,haze);disc(X,Y,4,night)
    box(X-3,Y-7,4,3,lamp)
   }
  }
  for(let j=0;j<6;j++){
   const u=x-48+j*16
   line(u,37,x,y,far,8)
  }
  disc(x,y,56,night);disc(x,y,50,haze);disc(x,y,46,lamp);disc(x,y,37,far)
  for(let i=-16;i<=16;i++)box(x+i,y-32+Math.abs(i),2,64-2*Math.abs(i),night)
  disc(x-12,y-19,9,lamp)
 }else if(b===15){
  for(let i=0;i<350;i++)box(random(768),random(211),1+random(2),1,lamp)
  disc(x,y,93,lamp+'56');disc(x,y,86,lamp);disc(x+20,y-12,79,night)
  for(let i=0;i<110;i++){
   const a=random(628)*.01
   box(x+20+Math.cos(a)*random(76),y-12+Math.sin(a)*random(76),1+random(4),2,far)
  }
  for(let i=0;i<470;i++){
   const a=i/47,u=x+141*Math.cos(a),v=y+33*Math.sin(a)-(u-x)*.27
   box(u,v,4,3,far);box(u,v,4,1,lamp)
  }
  for(let k=0;k<8;k++){
   const u=32+100*k,h=random(50)+112
   box(u,h,6,212,night);line(u-24,h-12,u+16,h+9,far,4)
   line(u,h,u+15,h-20,far,2);disc(u+15,h-20,4,lamp)
  }
 }else if(organic){

  // Membrane around an embryonic silhouette, suspended by paired tendons.
  for(let i=0;i<30;i++){
   const u=70+random(658),v=62+random(189)
   disc(u,v,random(20)+3,lamp+'19')
  }
  for(const d of [-1,1]){
   for(let j=0;j<4;j++)line(x+d*(7+j*12),y,x+d*(70+j*25),26,far,4)
  }
  disc(x,y,62,far);disc(x,y,59,haze);disc(x,y,57,lamp+'66');disc(x+10,y-2,45,haze)
  disc(x+14,y-14,20,far);disc(x-8,y+7,15,far)
  line(x-19,y+6,x-13,y+25,far,12);line(x-8,y+26,x+15,y+20,far,6)
  line(x+13,y+22,x+2,y+7,far,6)
  for(let j=0;j<7;j++)line(x-j*2,y+4+j*3,x-10-j*2,y+j*3,haze,2)
  for(let j=0;j<75;j++)box(x+random(78)-39,y+random(78)-39,2,2,lamp+'99')
 }else if(forge){
  for(let j=-1;j<=1;j++){
   const u=x+j*157,H=80+Math.abs(j)*37
   box(u-47,H,94,172,far);box(u-54,H,108,10,night)
   box(u-47,H+14,94,2,lamp);box(u-38,H+22,76,151,haze)
   box(u-32,H+27,64,142,lamp+'bd')
   for(let k=0;k<6;k++)box(u-33+k*12,H+27,5,142,far)
   for(let k=0;k<18;k++)box(u-51,H+25+k*8,103,2,far)
   for(let k=0;k<6;k++)box(u-40+k*15,H-48,6,48,far)
   line(u-30,H+28,u+30,H+94,far,5)
   line(u+30,H+28,u-30,H+94,far,5)
  }
 }else{
 disc(x,y,rad,lamp+'4a');disc(x,y,rad-2,haze);disc(x,y,rad-8,lamp+'ad')
 disc(x,y,rad-10,far);disc(x,y,rad-18,lamp+'47')
 for(let j=0;j<36;j++){
  const a=j*Math.PI/18
  line(x+Math.cos(a)*(rad-7),y+Math.sin(a)*(rad-7),x+Math.cos(a)*(rad-2),y+Math.sin(a)*(rad-2),night,2)
 }
 if(church||b===10||b===4){
  disc(x,y,rad-23,night)
  for(let k=-1;k<=1;k++)box(x+k*10,y-80,2,186,lamp)
 }else{
  for(let j=-2;j<=2;j++){
   box(x+j*16,y-rad-4,5,rad*2+8,far)
   box(x+j*16,y-rad,1,rad*2,lamp+'80')
  }
 }
 }
 for(let i=0;i<36;i++){
  const a=random(768),w=random(46)+10,h=random(105)+39
  box(a,302-h,w,h,far)
  box(a+3,288-h,w-9,16,far)
  box(a+4,265-h,2,29,far);box(a+4,265-h,2,2,lamp)
  for(let j=0;j<9;j++)box(a+random(w),302-h+random(h),2,3,lamp+'65')
 }
 truss(202,far)
 for(let i=0;i<60;i++){
  const a=random(768),k=10+random(65)
  for(let j=0;j<204;j++)box(a-j*.49,44+j,k,1,lamp+'06')
 }
 c=near.getContext('2d')
 c.clearRect(0,0,768,320)
 truss(258,front)
 for(let x=-28;x<800;x+=b>=12?256:142){
  const w=church?31:21,y=68+random(44)
  box(x,0,w,288,front)
  box(x+w-4,32,3,256,night)
  box(x+1,y,1,100,haze)
  if(church||b===10)for(let k=0;k<6;k++){
   line(x+w,y+70+k,x+76,y+2+k,front,4)
   line(x+76,y+2+k,x+142,y+70+k,front,4)
  }
  for(let j=0;j<5;j++){
   box(x-3,52+j*51,w+5,9,front);box(x-3,52+j*51,w+5,1,far)
   box(x+3,55+j*51,4,2,lamp+'aa')
  }
  for(let j=0;j<4;j++)cable(x,34+j*4,144,random(65)+18,night,j%2+1)
  const u=x+w+20
  if(organic){
   if(b===8){
    for(let i=0;i<5;i++){
     const v=179+random(70),a=u+random(87)
     line(a,v,a-9,270,front,6)
     disc(a,v,16,front);box(a-17,v,34,14,far)
     for(let j=0;j<5;j++)box(a+j*6-13,v-6-j%2*4,2,2,lamp)
    }
   }
   for(let j=0;j<13;j++){
    const L=random(144)+24,U=x+random(100),W=1+random(5)
    for(let i=0;i<L;i++)box(U+Math.sin(i*.07)*5,43+i,W,2,front)
    disc(U,45+L,random(5)+1,haze)
    box(U,45+L,1,2,lamp)
   }
  }else if(forge){
   box(u,160,40,120,front);box(u-4,157,48,8,night)
   for(let j=0;j<5;j++)box(u+5+j*7,180,4,66,haze)
   box(u+9,60,8,100,front);box(u+23,96,5,66,night)
  }else if(b===7){
   const H=123+random(73)
   box(u+15,H,12,270-H,front)
   for(let j=0;j<7;j++){
    box(u,H+7*j,42,6,night);box(u+3,H+7*j,36,1,lamp)
   }
   disc(u+20,H-3,12,front);disc(u+21,H-6,8,haze)
   let a=u+20
   for(let j=H-10;j>35;j-=6){
    const shift=random(21)-10
    line(a,j,a+shift,j-6,lamp+'a8');a+=shift
   }
  }else if(b===12||b===14){
   for(let j=0;j<7;j++){
    const a=u+random(160),l=30+random(85)
    for(let i=0;i<l;i++)box(a+Math.sin(i*.12)*4,43+i,3,2,front)
    disc(a,43+l,6,night);disc(a,43+l,2,lamp)
   }
  }else if(b===13||b===15){
   line(u-20,40,u+39,92,night,7)
   line(u+39,92,u+133,40,night,7)
   line(u+39,92,u+39,120,night,3)
   box(u+29,117,22,7,front);box(u+31,121,18,3,lamp)
  }else if(b===0||b===4){
   const H=125+random(65)
   box(u,H,41,282-H,front)
   box(u+3,H+8,35,267-H,haze+'75')
   box(u+7,H+13,2,248-H,lamp+'77')
   box(u+11,H+13,1,248-H,lamp+'42')
   for(let j=0;j<15;j++)box(u+random(26)+7,H+random(250-H)+10,1,2,lamp+'7a')
   for(const v of [H,259]){
    box(u-4,v,49,10,night);box(u+9,v+3,22,2,lamp+'bb')
   }
   disc(u+23,H+26,6,front)
   line(u+21,H+31,u+13,H+47,front,8)
   line(u+16,H+45,u+22,H+52,front,6)
   for(let j=0;j<4;j++)line(u+21,H+51,u+11+j*5,Math.min(261,H+69+j*3),front,2)
  }else if(church){
   box(u,63,18,89,front);line(u+2,68,u+2,150,haze,2)
   line(u+9,97,u+9,122,lamp,2);line(u+4,106,u+14,106,lamp,2)
  }
 }
 box(0,42,768,10,night)
 for(let i=0;i<38;i++)box(i*21,51,17,random(10),front)
}
export function scenery(c,r,p){
 const key=r.skin+'-'+r.variant+'-'+r.type
 if(key!==last){last=key;build(r)}
 for(const layer of [sky,near]){
  const offset=(64+Math.round(r.cx*(layer===sky ? .19:.46)))%768
  const y=Math.min(39,Math.round(-r.cy*(layer===sky ? .05:.10)))
  c.drawImage(layer,-offset,y)
  if(offset>128)c.drawImage(layer,768-offset,y)
 }
 if(r.skin>=12){
  const k=r.skin,lamp=palettes[k][4]
  c.fillStyle=lamp+'8c'
  for(let i=0;i<43;i++){
   const x=(6400+i*213-r.cx*.18+r.time*(k===15?6:1))%640
   const y=289-(i*63+r.time*(10+3*(i%9)))%241
   c.fillRect(Math.floor(x),Math.floor(y),k===15?6:2,k===13?3:1)
  }
 }
 const shade=c.createLinearGradient(0,160,0,307)
 shade.addColorStop(0,'#09081912');shade.addColorStop(1,'#060611d9')
 c.fillStyle=shade;c.fillRect(0,45,640,278)
 if(r.skin===3||r.skin===6){
  c.globalAlpha=.72
  for(let j=0;j<4;j++){
   const u=22+j*192-Math.floor(p.x*.08)%192,y=81+((r.variant+j*33)%87)
   c.fillStyle='#160f20';c.fillRect(u+34,48,5,y-8)
   paint(c,'fx/sawDisc',r.time*9+j,u,y,76)
  }
  c.globalAlpha=1
 }

}
