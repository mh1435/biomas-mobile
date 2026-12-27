// Inventory illustrations drawn on a 64-pixel grid. The same plates feed the
// small socket thumbnails and the large, animated specimen displays.
import { parts } from './parts.js'
const ink='#070815',marrow='#fff3c9',ice='#edffff'
const bone=['#402439','#824648','#cb8469','#f4bd87','#fff0bc','#ffffff']
const steel=['#201933','#37304e','#535070','#7581a3','#96bbce','#eaffff']
const red=['#340c27','#66102e','#b2163a','#f42b40','#ff7155','#ffdfa0']
const jam=['#251433','#471d57','#7e2a99','#b450d9','#f380ec','#fff2ff']
const blue=['#132039','#133d61','#13618b','#16aaca','#26fbff','#f0ffff']
const moss=['#182039','#114a49','#287e53','#5dcc46','#b0ff52','#ffffda']
const brass=['#32192a','#713030','#ba4d28','#fa8b30','#ffcf4c','#fffca4']
const cache=new Map()
function illustrate(id){
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=64
  const c=sheet.getContext('2d')
  function rect(t,x,y,w,h){c.fillStyle=t;c.fillRect(Math.round(x),Math.round(y),w,h)}
  function line(t,x,y,u,v,s=1){
    const n=Math.max(Math.abs(x-u),Math.abs(y-v),1)
    for(let i=0;i<=n;i++)rect(t,x+(u-x)*i/n,y+(v-y)*i/n,s,s)
  }
  function poly(t,...pts){
    const xs=[]
    for(let y=0;y<64;y++){
      xs.length=0
      for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2){
        const a=pts[i+1],b=pts[j+1]
        if((a<=y)!==(b<=y))xs.push(Math.round(pts[i]+(pts[j]-pts[i])*(y-a)/(b-a)))
      }
      xs.sort((a,b)=>a-b)
      for(let i=0;i<xs.length;i+=2)rect(t,xs[i],y,xs[i+1]-xs[i]+1,1)
    }
  }
  function oval(t,x,y,w,h=w){
    for(let i=-h;i<=h;i++){
      const n=Math.round(w*Math.sqrt(1-i*i/(h*h)))
      rect(t,x-n,y+i,n*2+1,1)
    }
  }
  function gem(p,x,y,r){
    oval(ink,x,y,r+1);oval(p[1],x,y,r)
    oval(p[3],x,y-1,r-1);oval(p[4],x-1,y-1,Math.floor(r*.6))
    rect(p[5],x-1,y-2,2,2)
  }
  function plate(p,x,y,w,h,d=3){
    poly(ink,x-1,y+d,x+d,y-1,x+w-d,y-1,x+w+1,y+d,x+w+1,y+h-1,x+w-d,y+h+1,x+2,y+h+1,x-1,y+h-d)
    poly(p[1],x,y+d,x+d,y,x+w-d,y,x+w,y+d,x+w,y+h-2,x+w-2,y+h,x+d,y+h,x,y+h-d)
    poly(p[2],x,y+d,x+d,y,x+w-d,y,x+w,y+d,x+w-d,y+h-3,x+d,y+h-2,x,y+h-d)
    poly(p[3],x,y+d,x+d,y,x+w-d,y,x+w-2,y+d,x+d,y+h-4,x,y+h-d)
    line(p[4],x,y+d,x+d,y,2);rect(p[4],x+d,y,w-d*2,2)
    rect(p[5],x+d,y,Math.ceil(w/3),1)
    rect(p[0],x+w-3,y+h-3,2,2)
  }
  function horn(p,x,y,u,v,a,b){
    poly(p[1],x,y,x+8,y+5,u+2,v+2,a,b,u-5,v-1)
    poly(p[3],x,y,x+5,y+2,u,v,a,b,u-4,v-1)
    line(p[4],x,y,u-4,v-1,2);line(p[5],u-4,v-1,a,b)
  }
  // Weapons are designed horizontally, then rotated on the pixel grid.
  function weapon(){
    if(id==='boneBlade'){
      line(ink,4,30,31,30,8)
      for(let i=5;i<23;i+=4)line(i%8===1?red[3]:red[1],i,31,i-2,36,3)
      poly(bone[1],16,30,12,17,23,24,28,12,30,20,47,19,60,14,55,31,49,39,45,34,41,43,37,40,31,44,25,40,19,49,19,37)
      poly(bone[3],18,31,14,20,24,26,28,16,30,23,50,20,60,14,54,30,48,36,45,31,40,41,38,38,31,42,26,37,19,46)
      poly(bone[4],16,21,24,26,36,24,49,21,60,14,51,28,34,30,26,35,20,30)
      poly(ice,25,27,42,22,54,19,49,23,34,26,23,31)
      poly(bone[2],26,34,31,31,49,26,39,30,38,35,35,31)
      line(bone[4],21,41,24,35,2);line(red[3],29,39,30,43,2)
      line(red[4],46,28,49,35);gem(red,22,32,5)
      for(let i=0;i<4;i++)rect(bone[1],30+i*4,25-i,2,2)
    }else if(id==='guardArm'){
      poly(steel[1],2,28,19,24,22,34,5,43,2,43)
      poly(steel[3],3,28,17,25,18,29,3,33)
      line(brass[3],3,27,17,24,2);line(ink,2,27,2,42,3)
      poly(steel[2],16,33,27,35,19,50,13,48)
      poly(ink,19,38,23,38,17,49,14,48)
      poly(steel[1],28,35,36,34,41,47,33,49)
      line(brass[3],31,38,35,46,2);line(steel[4],36,39,39,45)
      rect(ink,31,25,30,8);rect(steel[3],32,26,29,3)
      plate(steel,14,23,27,13);plate(steel,37,23,12,9,2)
      for(let x=39;x<49;x+=3)rect(ink,x,26,2,5)
      plate(steel,21,15,14,6,2);rect(red[3],34,16,2,5);rect(red[5],34,17,2,2)
      rect(ink,17,27,16,6);rect(brass[4],20,28,9,2);rect(red[3],30,28,2,2)
      rect(steel[1],53,24,6,10);rect(steel[4],53,24,6,2);rect(red[4],60,27,4,2)
    }else if(id==='sawbladeArm'){
      plate(steel,3,26,29,14);plate(red,7,23,12,20)
      for(let i=0;i<14;i++){
        const a=i*Math.PI/7,x=39,y=30
        const tip=(r,k)=>[x+Math.round(r*Math.cos(a+k)),y+Math.round(r*Math.sin(a+k))]
        poly(steel[2],...tip(14,0),...tip(22,.24),...tip(19,.55),...tip(12,.6))
        poly(i%3?steel[5]:red[4],...tip(18,.17),...tip(22,.24),...tip(19,.55))
      }
      oval(ink,39,30,17);oval(steel[3],39,30,16);oval(red[2],39,30,14)
      oval(ink,39,30,11);oval(steel[2],39,30,8)
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4
        rect(red[4],38+Math.cos(a)*13,29+Math.sin(a)*13,3,2)
      }
      line(ink,10,31,37,28,6);line(red[3],10,31,37,28,3);gem(brass,39,30,6)
    }else if(id==='teslaCoilArm'){
      line(ink,3,30,54,30,8);plate(steel,4,25,19,16);gem(blue,14,33,6)
      rect(blue[4],23,29,29,7);rect(ice,26,30,26,2)
      for(let x=22;x<44;x+=6){
        const h=Math.floor((50-x)/5)
        oval(ink,x,32,4,9+h);oval(brass[2],x,32,3,8+h)
        rect(brass[4],x-2,24-h,4,7);rect(brass[5],x-1,24-h,3,3)
        rect(brass[3],x,35,2,4+h)
      }
      plate(blue,44,24,6,16,2);gem(blue,53,32,5)
      for(const path of [[12,23,20,14,23,18,35,9,31,16,41,14,47,23],[36,43,43,50,45,44,58,50,53,42,60,32]]){
        for(let i=2;i<path.length;i+=2){
          line(blue[3],path[i-2],path[i-1],path[i],path[i+1],2)
          line(ice,path[i-2],path[i-1],path[i],path[i+1])
        }
      }
    }else{
      const metal=id==='droidArm',p=metal?steel:red,q=metal?blue:bone
      plate(p,4,22,25,21)
      for(let y=24;y<=39;y+=7){
        rect(ink,9,y-1,16,6);rect(q[3],11,y,16,3);rect(q[5],11,y,15,1)
      }
      plate(p,24,16,23,30);plate(metal?brass:steel,20,16,6,30,2)
      for(let i=0;i<4;i++){
        const x=41+(i===0?-3:i===3?-4:0)
        plate(p,x,13+i*9,13,8,2)
        rect(q[4],x+10,15+i*9,3,5)
      }
      plate(p,30,34,14,14);gem(q,33,26,6)
      line(p[5],33,37,39,38,2);rect(p[0],36,41,6,2)
      if(metal){rect(steel[3],55,19,4,20);rect(blue[4],58,19,2,21)}
    }
  }
  if(id.endsWith('Torso')){
    const mutant=id==='mutantTorso',guard=id==='guardTorso',spore=id==='sporeCarapaceTorso'
    const p=mutant?red:spore?moss:guard?steel:bone
    const q=mutant?jam:guard?blue:spore?moss:red
    for(const mirror of [0,1]){
      c.save()
      if(mirror){c.translate(64,0);c.scale(-1,1)}
      poly(p[0],5,23,13,13,24,11,26,19,32,21,32,58,20,51,17,32,9,35)
      poly(p[2],9,20,20,15,24,19,32,24,32,51,23,47,18,28,8,31)
      if(guard){
        plate(p,4,12,19,17);plate(steel,14,21,16,12)
        line(blue[4],5,21,10,14,2);rect(ink,10,24,5,2)
      }else{
        horn(p,18,26,11,18,4,6);horn(q,21,21,22,14,19,5)
        if(spore)for(const [x,y,r] of [[11,16,7],[20,12,5],[16,23,5],[7,26,4]])gem(moss,x,y,r)
      }
      for(let j=0;j<4;j++){
        const x=15+j*2,y=27+j*7
        poly(ink,x-1,y-3,x+8,y,x+16,y+4,x+14,y+11,x+4,y+6)
        poly(p[3],x,y-2,x+8,y+1,31,y+4,30,y+9,x+5,y+6)
        line(p[4],x,y-2,28,y+4,2);line(p[5],x,y-2,x+3,y)
        rect(p[1],x+5,y+4,3,2)
      }
      c.restore()
    }
    poly(ink,22,21,32,18,42,21,36,33,32,55,28,33)
    gem(q,32,25,7)
    for(let j=0;j<4;j++)rect(q[4],30,35+j*4,4,2)
  }else if(id.endsWith('Legs')){
    const mutant=id==='mutantLegs',droid=id==='droidLegs',jets=id==='pistonStriderLegs'
    const p=mutant?jam:id==='baseLegs'?red:steel,q=droid?brass:mutant?jam:jets?blue:bone
    // Bent knee, shin, articulated toe. Feet trail the sprint direction.
    poly(ink,12,14,27,5,48,18,43,31,31,43,35,55,26,60,12,46,23,27)
    poly(p[2],13,14,26,6,43,17,36,26,24,28)
    line(p[4],14,14,25,7,2);line(q[4],18,15,31,18,3)
    line(ink,19,17,30,20,2)
    if(mutant){
      horn(p,23,22,16,20,7,6);horn(q,26,35,19,30,7,27)
      for(let j=0;j<3;j++)horn(bone,34+j*5,49,39+j*5,51,46+j*5,57)
    }else{
      plate(p,12,7,16,11);rect(q[4],15,11,10,2)
      if(jets)for(let i=0;i<3;i++){
        poly(blue[3],17,25+i*6,2+i*3,23+i*7,19,32+i*5)
        line(ice,14,28+i*6,7+i*2,26+i*7,2)
      }
    }
    line(ink,29,22,13,39,10);line(p[3],30,23,14,41,6)
    line(q[4],31,24,16,40,3);line(p[5],31,24,16,40)
    poly(p[2],27,26,42,25,31,44,42,49,50,50,53,56,25,56,16,46)
    line(p[4],27,29,20,41,2);line(p[1],36,32,27,42,4)
    line(q[3],20,44,32,27,2)
    plate(p,30,15,17,15);gem(q,37,22,5)
    plate(p,20,41,12,12);gem(q,26,47,3)
    if(!mutant)plate(p,37,46,14,9)
    line(q[4],25,56,51,56,2);rect(ink,34,54,3,4)
    if(id==='baseLegs'){
      for(let j=0;j<4;j++){
        line(bone[1],22+j*3,45-j*4,32+j*3,45-j*4,3)
        line(bone[4],21+j*3,43-j*4,32+j*3,45-j*4,2)
      }
      poly(red[3],16,39,11,45,2,43,9,50,16,47)
      line(red[4],5,45,12,46)
    }
    if(droid){
      for(let i=0;i<3;i++)line(brass[3],20+i*3,23,17+i*3,32,2)
      plate(steel,13,34,11,12);rect(brass[4],16,37,5,3)
      plate(steel,21,51,34,8);rect(brass[4],36,53,13,2)
    }
  }else if(id==='acidTentacle'){
    const path=[[13,50],[8,43],[10,32],[17,25],[27,23],[39,27],[45,35],[43,42],[34,44],[29,40],[31,34],[42,27],[50,19],[49,13],[42,9],[32,11]]
    for(let i=0;i<path.length;i++){
      const [x,y]=path[i],r=10-Math.round(i*.49)
      oval(ink,x,y,r+1);oval(jam[2],x,y,r);oval(jam[3],x,y-2,r-2)
      line(jam[4],x-r+2,y-2,x,y-r,2)
      if(i<11)gem(moss,x+1,y+Math.floor(r*.55),Math.max(2,r-4))
      if(i%2)rect(moss[4],x-2,y+5,2,5)
    }
    horn(moss,29,9,26,11,16,18)
    for(const [x,y] of [[25,56],[47,51],[54,29]]){oval(moss[3],x,y,3);line(moss[5],x-1,y,x,y-6)}
  }else if(id==='mutantArm'){
    plate(red,7,34,19,19);line(jam[4],9,41,23,47,2)
    poly(jam[2],11,34,14,18,17,24,25,13,37,11,47,17,45,30,28,45,17,46)
    for(let j=0;j<4;j++){
      const x=19+j*6,y=19+j*6
      poly(jam[1],x-6,y+5,x-3,y-9,x+12,y-11,x+21,y-6,x+22,y+4,x+8,y-2,x-3,y+10)
      horn(jam,x-5,y+4,x+7,y-7,x+15,y-7)
      poly(jam[4],x+4,y-8,x+13,y-10,x+20,y-5,x+21,y+6,x+16,y-1)
      line(ice,x+7,y-9,x+15,y-8,2);line(red[4],x+20,y,x+21,y+7,2)
      gem(jam,x-1,y+1,4)
    }
    gem(red,18,38,6)
  }else if(id==='chitinShield'){
    for(let m=0;m<2;m++){
      c.save()
      if(m){c.translate(64,0);c.scale(-1,1)}
      poly(steel[2],6,13,14,15,32,4,32,60,14,46,10,35)
      line(blue[4],7,14,14,17,2);line(blue[5],14,17,31,5,2)
      poly(ink,10,18,15,21,32,11,32,57,16,43)
      for(let j=0;j<3;j++){
        const x=12+j*3,y=20+j*9
        poly(blue[1],x,y,32,y-8,32,y+12,x+3,y+7)
        line(blue[3],x,y,29,y+9,2);rect(ice,x+1,y,3,2)
      }
      horn(steel,21,31,15,24,9,16);c.restore()
    }
    poly(steel[4],29,12,32,6,35,12,32,52);gem(blue,32,29,9)
    line(ice,32,23,32,35,2)
  }else if(id==='stump'){
    for(let i=0;i<6;i++)line(red[i%3+1],11+i*7,31,15+i*6,47+i%3*5,3)
    oval(red[1],32,30,23,12);oval(red[3],32,27,22,11);oval(red[0],32,26,15,7)
    rect(bone[2],26,12,12,17);rect(marrow,27,12,6,16);oval(bone[4],32,12,6,4)
    line(red[4],18,22,21,28,2);gem(red,43,30,5)
  }else{
    weapon()
    // Inverse mapping keeps every metallic highlight on the indexed palette.
    const src=c.getImageData(0,0,64,64).data,dst=c.createImageData(64,64)
    const cos=Math.cos(Math.PI/5),sin=Math.sin(Math.PI/5)
    for(let i=0;i<4096;i++){
      const x=i%64-31.5,y=Math.floor(i/64)-(id==='boneBlade'?34.5:31.5)
      const u=Math.floor(x*cos-y*sin+32),v=Math.floor(x*sin+y*cos+32)
      if(u<0||u>=64||v<0||v>=64)continue
      const k=(u+64*v)*4
      for(let j=0;j<4;j++)dst.data[i*4+j]=src[k+j]
    }
    c.putImageData(dst,0,0)
  }
  const pixels=c.getImageData(0,0,64,64),data=pixels.data
  for(let i=3;i<data.length;i+=4)data[i]=data[i]>96?255:0
  for(let i=1;i<4095;i++){
    const k=4*i
    if(!data[k+3]&&[i-64,i+1,i+64,i-1].some(j=>data[j*4+3]===255)){
      data[k]=7;data[k+1]=6;data[k+2]=20;data[k+3]=254
    }
  }
  for(let i=3;i<data.length;i+=4)if(data[i])data[i]=255
  c.putImageData(pixels,0,0)
  return sheet
}
export function relic(c,id,x,y,size=64){
  if(!cache.has(id))cache.set(id,illustrate(id))
  c.drawImage(cache.get(id),Math.round(x),Math.round(y),size,size)
}
export function relicAtlas(){
  const out=document.createElement('canvas')
  out.width=384;out.height=192
  Object.keys(parts).forEach((id,i)=>relic(out.getContext('2d'),id,(i%6)*64,Math.floor(i/6)*64))
  return out
}
