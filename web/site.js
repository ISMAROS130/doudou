// Procedural geometry. Boxes and cylinders use a local orthonormal frame.
const rgb=n=>[(n>>16)/255,(n>>8&255)/255,(n&255)/255]
const concrete=rgb(0xcbbfa6),steel=rgb(0x485152),black=rgb(0x22282a),yellow=rgb(0xf19b2a),white=rgb(0xeceadf),glass=rgb(0x172831)
const iron=rgb(0x14191a),green=rgb(0x173a2c),slate=rgb(0x3b4349),zinc=rgb(0x7b858b),joinery=rgb(0xc9c3b2),brick=rgb(0x9a6a4e)
const walls=[],lights=[],signs=sheet(1024,2048),contact=sheet(1536)
contact.fillStyle='#fff';contact.fillRect(0,0,1536,1536)
function occlude(x,z,w,d){
 for(let f of [1.8,.55,.16]){
  contact.fillStyle='rgba(0,0,0,.24)';contact.filter='blur('+f*9+'px)'
  contact.fillRect(768+16*(x-w*.5)-f*3,640+16*(z-d*.5)-f*3,w*16+6*f,d*16+6*f)
 }
 contact.filter='none'
}
function block(x,y,z,w,h,d,c=concrete,m=1,a=I,face=true){
 let v=[w,h,d].map((s,i)=>mul(a[i],s*.5))
 for(let i=0;i<3;i++)for(let k of [-1,1]){
  if(!face&&i==1&&k<0)continue
  let o=add([x,y,z],mul(v[i],k)),u=v[(i+1)%3],t=v[(i+2)%3]
  quad(sub(sub(o,u),t),sub(add(o,u),t),add(add(o,u),t),add(sub(o,u),t),c,m,mul(a[i],k))
 }
}
function wall(x,y,z,w,h,d){walls.push([x,y,z,w,h,d]);if(y<=h*.5+.5)occlude(x,z,w,d)}
function tube(p,q,r,col,m=2,sides=8,r2=r,caps=true,smooth=true){
 let axis=unit(sub(q,p)),u=unit(cross(axis,abs(axis[1])>.95?Z:Y)),v=cross(axis,u)
 let a=u
 for(let i=1;i<=sides;i++){
  let t=i*TAU/sides,b=add(mul(u,cos(t)),mul(v,sin(t)))
  let A=add(p,mul(a,r)),B=add(p,mul(b,r)),C=add(q,mul(b,r2)),D=add(q,mul(a,r2))
  if(smooth){
   vert(A,a,col,m);vert(B,b,col,m);vert(C,b,col,m);vert(C,b,col,m);vert(D,a,col,m);vert(A,a,col,m)
  }else quad(A,B,C,D,col,m,unit(add(a,b)))
  if(caps){tri(A,B,p,col,m,mul(axis,-1));tri(C,D,q,col,m,axis)}
  a=b
 }
}
function bar(x,y,z,w,h,d,c=steel,m=2){block(x,y,z,w,h,d,c,m)}
// Turned shape around a vertical axis, from a list of [radius, height].
function lathe(x,y,z,path,c,m=2,sides=16){
 for(let i=1;i<path.length;i++){
  const [r0,h0]=path[i-1],[r1,h1]=path[i],slope=unit([h1-h0,r0-r1,0])
  for(let k=0;k<sides;k++){
   const at=(j,r,h)=>{const a=j*TAU/sides;vert([x+r*cos(a),y+h,z+r*sin(a)],[slope[0]*cos(a),slope[1],slope[0]*sin(a)],c,m)}
   at(k,r0,h0);at(k+1,r0,h0);at(k+1,r1,h1);at(k+1,r1,h1);at(k,r1,h1);at(k,r0,h0)
  }
 }
}
// Letters: one row of the sheet per sign. The last four rows hold posters.
;['CAFÉ DE LA TOUR','BOULANGERIE','PHARMACIE','LIBRAIRIE','BRASSERIE','TABAC','FROMAGERIE','HÔTEL','RUE DE L’UNIVERSITÉ','FLEURISTE','POLICE','JOURNAUX'].forEach((s,i)=>{
 signs.fillStyle='white';signs.font=(i===8?'700 84px Helvetica Neue, Arial':'600 100px Didot, "Bodoni 72", Georgia, serif');signs.textBaseline='middle'
 if(i===10)signs.font='1000 110px Helvetica Neue, Arial'
 const k=min(1.35,1000/signs.measureText(s).width)
 if(i===10)signs.textAlign='left',signs.fillText('CRS',745,i*128+70,270)
 signs.save();signs.translate(i===10?348:512,i*128+68);signs.scale(i===10?1.45:k,1);signs.textAlign='center';signs.fillText(s,0,0);signs.restore()
})
;[['#c8362b','#f6dfae','LE GRAND','RETOUR'],['#173f5f','#f2b441','CIRQUE','D’HIVER'],['#e8d9b5','#a3231f','PARIS','LA NUIT'],['#2d5b45','#f3e7c9','BAL DES','PELUCHES']].forEach(([a,b,s,t],i)=>{
 const x=i*256;signs.fillStyle=a;signs.fillRect(x,1536,256,512);signs.fillStyle=b;signs.fillRect(x+14,1550,228,6);signs.fillRect(x+14,2028,228,6)
 signs.beginPath();signs.arc(x+128,1716,66,0,TAU);signs.arc(x+76,1650,27,0,TAU);signs.arc(x+180,1650,27,0,TAU);signs.fill()
 signs.fillStyle=a;for(const k of [-1,1]){signs.beginPath();signs.arc(x+128+k*25,1704,9,0,TAU);signs.fill()}
 signs.beginPath();signs.ellipse(x+128,1738,25,17,0,0,TAU);signs.fill()
 signs.fillStyle=b;signs.textAlign='center';signs.font='800 48px Futura, Helvetica Neue, Arial';signs.fillText(s,x+128,1868,226);signs.fillText(t,x+128,1930,226)
})
// Flat lettering. right is the reader's right.
function decal(p,right,w,h,id,c=white,e=id===10?.68:1){
 const a=mul(right,w/2),b=[0,h/2,0],n=cross(right,Y),y=id/16,P=[add(sub(p,a),b),add(add(p,a),b),sub(add(p,a),b),sub(sub(p,a),b)]
 for(const j of [0,1,2,2,3,0])vert(P[j],n,c,8,j===1||j===2?e:0,j>1?y+1/16:y)
}
// Ironwork in the upper third, two clusters of leaves in the lower half.
function lace(){
 const c=sheet(1024),ink=(g,w)=>{c.strokeStyle='rgb('+g+','+g+','+g+')';c.lineWidth=w}
 c.lineCap='round'
 const curl=(x,y,r,a,b,back)=>{c.beginPath();c.arc(x,y,r,a,b,back);c.stroke()}
 ink(235,15);for(const y of [12,60,300,328]){c.beginPath();c.moveTo(0,y);c.lineTo(1024,y);c.stroke()}
 for(let i=0;i<=8;i++){
  const x=i*128
  ink(240,13);c.beginPath();c.moveTo(x,12);c.lineTo(x,328);c.stroke()
  if(i===8)break
  const o=x+64
  ink(205,10)
  for(const k of [-1,1]){
   curl(o+k*30,128,26,PI/2,PI/2+k*4.4,k<0);curl(o+k*30,232,26,-PI/2,-PI/2-k*4.4,k>0)
   c.beginPath();c.moveTo(o+k*30,154);c.quadraticCurveTo(o-k*22,180,o+k*30,206);c.stroke()
   curl(o+k*18,276,15,0,TAU);curl(o+k*32,36,14,0,TAU)
  }
  ink(255,12);c.beginPath();c.moveTo(o,60);c.lineTo(o,98);c.moveTo(o,262);c.lineTo(o,300);c.stroke()
  c.fillStyle='#fff';c.beginPath();c.arc(o,180,15,0,TAU);c.fill()
 }
 for(let s=0;s<2;s++){
  const X0=256+s*512
  c.save();c.beginPath();c.rect(s*512+4,520,504,500);c.clip()
  ink(70,7);for(let i=0;i<9;i++){const a=rnd()*TAU;c.beginPath();c.moveTo(X0,768);c.quadraticCurveTo(X0+90*cos(a+.5),768+90*sin(a+.5),X0+200*cos(a),768+200*sin(a));c.stroke()}
  for(let i=0;i<250;i++){
   const a=rnd()*TAU,r=225*sqrt(rnd())*(.8+.2*sin(a*3+s)),x=X0+r*cos(a),y=768+r*sin(a),g=rr(70,250)*(.62+.38*i/250)|0,z=rr(13,27)
   c.fillStyle='rgb('+g+','+g+','+g+')';c.save();c.translate(x,y);c.rotate(rnd()*TAU);c.scale(1,rr(.45,1))
   c.beginPath();for(let k=0;k<=10;k++){const b=k/10*TAU,q=z*(k%2?.52:1);c.lineTo(q*cos(b),q*sin(b))}c.fill();c.restore()
  }
  c.restore()
 }
 upload(5,c)
}
lace()

// Architecture is a kit of repeated pieces. Each has a detailed and a distant
// version and a list of copies. Pieces face +Z, the reader's left is +X.
const BAY=2.9,kit=[]
function piece(near,far,r=2.4,up=1.7,reach=30){
 const held=buf;buf=[] // the street around it is still being collected
 near();const a=flock(mesh());let b=a
 if(far){far();b=flock(mesh())}
 buf=held
 const k={a,b,list:[],r,up,reach};kit.push(k);return k
}
// tint is added to the painted colours, lit switches the rooms on.
function stand(k,x,y,z,yaw=0,tint=O,lit=0){k.list.push(x,y,z,1,0,sin(yaw/2),0,cos(yaw/2),...tint,lit)}
const face=(x0,x1,y0,y1,z,c=concrete,m=1,v=0,h=1)=>quad([x1,y1,z],[x0,y1,z],[x0,y0,z],[x1,y0,z],c,m,Z,v,h)
// A box without its hidden back.
function rib(x,y,z,w,h,d,c=concrete,m=1){
 const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2,f=z+d/2,k=z-d/2
 face(a,b,l,t,f,c,m)
 quad([b,t,k],[b,t,f],[b,l,f],[b,l,k],c,m,X);quad([a,t,f],[a,t,k],[a,l,k],[a,l,f],c,m,[-1,0,0])
 quad([a,t,k],[a,t,f],[b,t,f],[b,t,k],c,m,Y);quad([a,l,f],[a,l,k],[b,l,k],[b,l,f],c,m,[0,-1,0])
}
function hole(H,w,sill,top,d=-.24,c=concrete){
 const x=BAY/2
 if(sill>0)face(-x,x,0,sill,0,c)
 face(-x,x,top,H,0,c);face(-x,-w/2,sill,top,0,c);face(w/2,x,sill,top,0,c)
 for(const k of [-1,1])quad([k*w/2,top,0],[k*w/2,top,d],[k*w/2,sill,d],[k*w/2,sill,0],c,1,[-k,0,0])
 quad([-w/2,top,0],[-w/2,top,d],[w/2,top,d],[w/2,top,0],c,1,[0,-1,0]);quad([-w/2,sill,0],[-w/2,sill,d],[w/2,sill,d],[w/2,sill,0],c,1,Y)
}
function balcony(near){
 const x=BAY/2
 rib(0,-.05,.37,BAY,.17,.74);if(near)rib(0,-.17,.3,BAY,.09,.6)
 if(near)for(const k of [-1,1]){rib(k*.92,-.42,.2,.2,.42,.4);rib(k*.92,-.66,.1,.16,.16,.2)}
 face(-x,x,.03,1.01,.69,iron,10,0,.325)
 rib(0,1.03,.69,BAY,.05,.075,iron,2)
}
function floorBay(H,w,h,sill,style){
 const top=sill+h,mid=sill+h/2,d=-.24
 return piece(()=>{
  hole(H,w,sill,top)
  face(-w/2,w/2,sill,top,d,O,3)
  for(const k of [-1,1]){rib(k*(w/2-.04),mid,d+.03,.08,h,.06,joinery,2);rib(k*(w/2+.1),mid-.02,.03,.2,h+.12,.07)}
  rib(0,mid,d+.05,.1,h,.08,joinery,2);rib(0,sill+.13,d+.03,w,.26,.06,joinery,2);rib(0,top-.04,d+.03,w,.08,.06,joinery,2)
  for(const f of [.40,.70])rib(0,sill+h*f,d+.02,w,.04,.04,joinery,2)
  rib(0,top+.13,.05,w+.42,.24,.11);rib(0,top+.16,.09,.24,.36,.18)
  rib(0,.05,.05,BAY,.15,.11)
  if(style===2){rib(0,top+.40,.17,w+.74,.13,.36);for(const k of [-1,1])rib(k*(w/2+.16),top+.22,.11,.15,.26,.24)}
  if(style)balcony(true)
  else{face(-w/2-.05,w/2+.05,sill+.02,sill+.92,.1,iron,10,0,.325);rib(0,sill+.94,.1,w+.12,.045,.06,iron,2);rib(0,sill-.04,.1,w+.34,.1,.24)}
 },()=>{
  face(-BAY/2,BAY/2,0,H,0);face(-w/2,w/2,sill,top,.02,O,3);rib(0,top+.14,.05,w+.42,.26,.12);rib(0,sill+h/2,.03,.1,h,.02,joinery,2)
  if(style)balcony();else face(-w/2,w/2,sill,sill+.9,.09,iron,10,0,.325)
 })
}
const low=floorBay(3.3,1.18,2.2,.5,0),noble=floorBay(3.55,1.24,2.65,.02,2),plain=floorBay(3.2,1.18,2.2,.42,0),fifth=floorBay(2.95,1.14,2.15,.02,1)
// Ground floor. Shop fronts in varnished wood, tinted per shop.
const stone=mul(concrete,-1)
function shop(door){
 const x=BAY/2,near=()=>{
  for(const k of [-1,1]){rib(k*(x-.14),1.66,.09,.28,3.32,.22,O,17);rib(k*(x-.14),1.75,.21,.13,2.3,.03,O,17);rib(k*(x-.14),.2,.12,.33,.4,.28,O,17)}
  rib(0,3.36,.12,BAY,.62,.3,O,17);rib(0,3.72,.2,BAY,.12,.5,O,17);rib(0,3.03,.17,BAY-.5,.05,.36,O,17)
  face(-x,x,3.78,4.2,0,stone);rib(0,4.06,.09,BAY,.2,.2,stone)
  face(-x+.28,x-.28,door?0:.55,3.04,-.12,O,3)
  if(door){
   for(const k of [-1,1])rib(k*.56,1.5,-.06,.1,3.04,.14,O,17)
   rib(0,2.3,-.06,1.1,.1,.12,O,17);rib(0,.22,-.07,1.02,.44,.08,O,17);tube([.4,.95,.03],[.4,1.35,.03],.017,rgb(0xb08d4a),2,6)
   for(const k of [-1,1])rib(k*.88,.3,-.04,.6,.6,.12,O,17)
  }else{rib(0,.28,.0,BAY-.5,.56,.2,O,17);rib(0,1.8,-.07,.05,2.5,.09,O,17);rib(0,2.45,-.07,BAY-.5,.05,.08,O,17)}
 }
 return piece(near,()=>{
  face(-x,x,3.05,3.78,.2,O,17);face(-x,x,3.78,4.2,.05,stone);face(-x+.28,x-.28,.55,3.04,0,O,3);face(-x,x,0,.55,.08,O,17)
  for(const k of [-1,1])rib(k*(x-.14),1.6,.08,.28,3.2,.2,O,17)
 })
}
const shopfront=shop(false),shopdoor=shop(true)
const gate=piece(()=>{
 hole(4.2,1.9,0,3.35,-.34,stone);rib(0,.05,.04,BAY,.12,.1,stone);rib(0,3.52,.07,2.5,.34,.16,stone);rib(0,3.5,.14,.36,.62,.2,stone);rib(0,4.06,.09,BAY,.2,.2,stone)
 for(const k of [-1,1]){
  rib(k*1.12,1.7,.05,.3,3.4,.12,stone);face(k>0?0:-.95,k>0?.95:0,0,3.35,-.3,O,17)
  for(const [y,h] of [[.55,.8],[1.55,.9],[2.65,.95]]){rib(k*.49,y,-.27,.66,h,.07,O,17);rib(k*.49,y,-.23,.44,h-.24,.05,O,17)}
  tube([k*.1,1.2,-.2],[k*.1,1.2,-.14],.05,rgb(0xb08d4a),2,10)
 }
 rib(0,1.7,-.24,.07,3.35,.1,O,17)
},()=>{face(-BAY/2,BAY/2,0,4.2,0,stone);face(-.95,.95,0,3.35,.02,O,17)})
const awning=piece(()=>{
 const x=BAY/2-.12,a=3.02,b=2.42,z=1.42
 quad([x,a,.26],[-x,a,.26],[-x,b,z],[x,b,z],O,20,unit([0,1,.5]));quad([x,b,z],[-x,b,z],[-x,b-.24,z],[x,b-.24,z],O,20,Z)
 for(const k of [-1,1]){tri([k*x,a,.26],[k*x,b,z],[k*x,b,.26],O,20);tube([k*x,b,.2],[k*x,b,z],.015,iron,2,5)}
},null,2,2.6)
// Mansard: cornice, slate slope, dormer, then a shallow zinc roof.
function roof(dormer){
 const x=BAY/2,slope=()=>{
  quad([x,2.75,-1.25],[-x,2.75,-1.25],[-x,.1,-.1],[x,.1,-.1],slate,2,unit([0,.4,1]));quad([x,3.6,-5],[-x,3.6,-5],[-x,2.75,-1.25],[x,2.75,-1.25],zinc,2,unit([0,1,.2]))
  rib(0,-.02,.3,BAY,.3,.86);rib(0,2.76,-1.22,BAY,.12,.14,zinc,2)
 }
 return piece(()=>{
  slope();rib(0,-.24,.16,BAY,.14,.5);for(let i=0;i<5;i++)rib(-1.16+i*.58,-.36,.12,.17,.2,.36)
  for(let i=-2;i<=2;i++)rib(i*.58,3.17,-3.1,.05,.06,3.9,zinc,2)
  if(!dormer)return
  face(-.62,.62,.35,2.12,-.12);for(const k of [-1,1]){quad([k*.62,2.12,-.12],[k*.62,2.12,-1.2],[k*.62,.35,-.4],[k*.62,.35,-.12],zinc,2,[k,0,0]);rib(k*.54,1.2,-.06,.17,1.75,.14)}
  face(-.44,.44,.5,1.95,-.1,O,3);rib(0,1.22,-.07,.07,1.45,.06,joinery,2);rib(0,1.4,-.07,.88,.045,.05,joinery,2)
  rib(0,2.16,-.5,1.5,.13,1.06);tri([.74,2.22,0],[-.74,2.22,0],[0,2.62,0],concrete,1,Z)
  for(const k of [-1,1])quad([0,2.62,.02],[k*.76,2.2,.02],[k*.76,2.2,-1.3],[0,2.62,-1.3],zinc,2,unit([k*.5,1,0]))
 },()=>{
  slope();if(dormer){face(-.62,.62,.35,2.12,-.1);face(-.44,.44,.5,1.95,-.08,O,3);rib(0,2.2,-.5,1.5,.2,1.06)}
 })
}
const attic=roof(true),blind=roof(false)
const paint=[0x16352a,0x5b1518,0x14263f,0x2b2420,0x0f3b43,0x6a4a1c,0x1d1d20,0x3b1a33].map(rgb),cloth=[0x8c1d1f,0x1f4a38,0x22365c,0x7a2030].map(rgb)
// A front of n bays starting at a corner and running along [dx,dz].
function row(x,z,dx,dz,n,yaw,trade=0){
 let left=0,tint=O,wood=paint[0],store=0,cloths=null
 for(let i=0;i<n;i++){
  const px=x+dx*BAY*(i+.5),pz=z+dz*BAY*(i+.5),at=(k,y,t=tint,l=0)=>stand(k,px,y,pz,yaw,t,l)
  if(!left){
   left=3+floor(rnd()*3);const f=rr(-.07,.045);tint=[f+rr(-.012,.012),f,f+rr(-.02,.012)]
   if(i){ // chimney stack on the party wall
    const cx=px-dx*BAY/2-sin(yaw)*2.6,cz=pz-dz*BAY/2-cos(yaw)*2.6,w=abs(dx)*.55+abs(dz)*2.2,d=abs(dz)*.55+abs(dx)*2.2
    bar(cx,20.2,cz,w,3.4,d,brick,1);bar(cx,21.95,cz,w+.16,.16,d+.16,concrete,1)
    for(let k=-1.5;k<2;k++)tube([cx+dz*k*.5,22,cz+dx*k*.5],[cx+dz*k*.5,22.6,cz+dx*k*.5],.13,brick,1,7,.1)
   }
  }
  left--
  const unlit=()=>rnd()<.24?rr(.35,.95):0
  if((i*7+trade)%9===4)at(gate,0,paint[floor(rnd()*8)])
  else{
   if(!(i%2)){wood=paint[(trade+store*3)%8];cloths=rnd()<.6?cloth[floor(rnd()*4)]:null}
   const lum=rr(.55,.95);at(i%2?shopdoor:shopfront,0,wood,lum)
   if(!(i%2)&&i<14){ // name painted on the band
    const id=(trade+store)%10,right=[-cos(yaw),0,sin(yaw)]
    decal([px+sin(yaw)*.285,3.37,pz+cos(yaw)*.285],right,2.5,.36,id===8?3:id,rgb(0xe9cf8d))
   }
   if(!(i%2))store++
   if(cloths)at(awning,0,cloths)
  }
  at(low,4.2,tint,unlit());at(noble,7.5,tint,unlit());at(plain,11.05,tint,unlit());at(fifth,14.25,tint,unlit());at((i+trade)%3?attic:blind,17.2,tint,unlit())
 }
}
// Corner bay set at 45 degrees under a slate dome.
function corner(x,z,sx,sz,trade){
 const px=x+sx*1.025,pz=z+sz*1.025,yaw=atan2(-sx,-sz)
 stand(shopdoor,px,0,pz,yaw,paint[trade%8],.9);stand(low,px,4.2,pz,yaw);stand(noble,px,7.5,pz,yaw,O,.6);stand(plain,px,11.05,pz,yaw);stand(fifth,px,14.25,pz,yaw,O,.5);stand(attic,px,17.2,pz,yaw)
 const cx=x+sx*2.7,cz=z+sz*2.7
 lathe(cx,17.2,cz,[[2.2,0],[2.2,2.5],[2.35,2.6],[2.35,2.8],[2.15,2.85],[2.1,3.6],[1.85,4.4],[1.35,5.1],[.7,5.55],[.42,5.7],[.42,6.4],[.55,6.45],[.3,6.9],[.05,7.2],[.03,8.4],[0,8.4]],slate,2,20)
 decal([px-sx*.22,3.37,pz-sz*.22],[-cos(yaw),0,sin(yaw)],2.4,.36,trade%10,rgb(0xe9cf8d))
}
row(10,1.95,0,-1,26,-PI/2,0);row(12.05,4,1,0,10,0,3);corner(10,4,1,-1,0)
row(10,18.05,0,1,27,-PI/2,4);row(12.05,16,1,0,10,PI,6);corner(10,16,1,1,4)
row(-10,1.95,0,-1,26,PI/2,5);row(-12.05,4,-1,0,10,0,1);corner(-10,4,-1,-1,7)
row(-39.6,1,0,1,21,PI/2,2);row(39.6,-1,0,1,8,-PI/2,1);row(-10,-74,1,0,7,0,2)
wall(-24.5,10,-36,29,20,80);wall(24.5,10,-36,29,20,80);wall(24.5,10,56,29,20,80);wall(-41,10,30,2.8,20,70);wall(41,10,10,2.8,20,20)
// Blue enamel street names.
for(const [p,r] of [[[9.97,3.98,-.9],[0,0,-1]],[[-9.97,3.98,-.9],[0,0,1]],[[9.97,3.98,20.6],[0,0,-1]]]){
 const s=-Math.sign(p[0]);bar(p[0]+s*.03,3.98,p[2],.04,.46,1.5,rgb(0x1b7a4d),17);bar(p[0]+s*.045,3.98,p[2],.04,.38,1.42,rgb(0x12357e),17);decal([p[0]+s*.07,3.98,p[2]],r,1.36,.24,8)
}
// Pharmacy cross.
for(const [w,h] of [[.74,.24],[.24,.74]])bar(9.5,3.3,-9.2,.12,h,w,[.12,1.25,.42],7)

// Street furniture.
const lamp=piece(()=>{
 lathe(0,0,0,[[.26,0],[.26,.12],[.17,.2],[.15,.75],[.19,.8],[.09,.95],[.06,1.3],[.05,3.5],[.09,3.55],[.05,3.62],[.06,3.8],[.17,3.86]],iron,2,10)
 for(const k of [-1,1])tube([k*.05,3.4,0],[k*.36,3.52,0],.022,iron,2,5)
 lathe(0,3.86,0,[[.13,0],[.23,.5]],[1.55,.92,.44],7,6);lathe(0,4.36,0,[[.28,0],[.24,.06],[.12,.2],[.07,.24],[.05,.36],[0,.4]],iron,2,8)
},null,1,2,99)
for(let i=0;i<6;i++)for(const k of [-1,1]){
 const z=-26+14*i;if(k<0&&i===3||i===2&&k>0)continue
 stand(lamp,k*5.2,0,z);lights.push([k*5.2,4.12,z]);if(z<46&&z>-30)wall(k*5.2,1.5,z,.3,3,.3)
}
for(const [x,z] of [[-14,20],[-14,43],[-35,20],[-35,43],[-24,14.6],[24,14.6],[33,5.4],[-33,5.4],[14.6,5.4],[-5.2,16.8]]){stand(lamp,x,0,z);lights.push([x,4.12,z]);wall(x,1.5,z,.3,3,.3)}
const post=piece(()=>lathe(0,0,0,[[.055,0],[.05,.82],[.07,.84],[.07,.88],[.045,.94],[0,.97]],iron,2,8),null,.4,.5,99)
for(let z=-28;z<46;z+=2.4)for(const k of [-1,1])if((z<-1||z>20.6)&&abs((z+26)%14)>1)stand(post,k*4.62,0,z)
/*TERRACE*/
// Small hatchback: a grid of cross sections, glazed between belt and roof.
const car=piece(()=>{
 const S=[[-1.98,.52,.93],[-1.94,.80,.97],[-1.78,.96,.98],[-1.42,1.36,1],[-.9,1.44,1],[0,1.46,1],[.42,1.40,1],[1.02,.98,1],[1.55,.89,.98],[1.88,.76,.94],[1.99,.52,.88]]
 const ring=([z,t,w])=>{w*=.84;const cabin=t>1,r=cabin?.66:w*.9;return [[w*.92,.24],[w,.42],[w*1.01,.66],[w*.97,min(.88,t-.06)],[r,t-.06],[r*.72,t],[0,t+.025]].map(([x,y])=>[x,y,z])}
 const G=S.map(ring)
 for(const k of [-1,1]){
  const P=G.map(r=>r.map(p=>[p[0]*k,p[1],p[2]]))
  const N=P.map((r,i)=>r.map((p,j)=>{const a=sub(P[min(P.length-1,i+1)][j],P[max(0,i-1)][j]),b=sub(r[min(6,j+1)],r[max(0,j-1)]);let n=mul(unit(cross(a,b)),-k);if(j===6)n=unit([0,n[1],n[2]]);return n}))
  for(let i=0;i<P.length-1;i++)for(let j=0;j<6;j++){
   const pane=j===3&&i>2&&i<7||j>3&&(i===2||i===6)
   const q=[[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]]
   if(pane){const n=unit(add(N[i][j],N[i+1][j+1]));for(const [a,b] of q)vert(P[a][b],n,[-.02,-.024,-.03],17)}
   else for(const [a,b] of q)vert(P[a][b],N[a][b],O,17)
  }
  for(const z of [-1.02,.0,.62])tube([k*.835,.86,z],[k*.675,z>.5?1.3:1.4,z>.5?z-.15:z],.026,O,17,5)
  for(const z of [-1.24,1.24]){
   tube([k*.60,.31,z],[k*.865,.31,z],.37,mul(rgb(0x101214),-1),2,20);tube([k*.62,.31,z],[k*.875,.31,z],.31,mul(rgb(0x1a1c1e),-1),2,20);tube([k*.8,.31,z],[k*.885,.31,z],.2,mul(rgb(0x9aa1a5),-1),17,14)
  }
  bar(k*.6,.66,1.93,.3,.15,.12,[-1.1,-1.02,-.85],7);bar(k*.66,.7,-1.95,.16,.24,.1,[-.62,-.05,-.03],7);bar(k*.92,.93,.7,.16,.1,.1,O,17)
  bar(k*.846,.55,-.1,.03,.05,2.0,mul(rgb(0x24282a),-1),2)
 }
 for(const z of [-1.98,2])bar(0,.42,z,1.5,.17,.12,mul(rgb(0x24282a),-1),2)
 bar(0,.62,2.01,.42,.1,.03,mul(rgb(0xe8e6dc),-1),17);bar(0,.62,-2.0,.42,.1,.03,mul(rgb(0xe8e6dc),-1),17)
},null,2.6,.7,99)
function park(x,z,yaw,c){stand(car,x,0,z,yaw,rgb(c));const s=abs(sin(yaw)),k=abs(cos(yaw));wall(x,.72,z,1.72*k+4*s,1.44,4*k+1.72*s)}
park(-3.25,-14.2,0,0x8f1c1c);park(-3.25,-19.4,0,0xb9bfc0);park(3.25,-17,PI,0x23394f);park(3.25,-22.4,PI,0xd8cfae);park(3.25,24.2,PI,0x2d4a3d);park(3.25,29.6,PI,0x8d9499);park(-3.25,27,0,0xc9a227);park(23,12.2,PI/2,0x6d1f2a);park(29,12.2,PI/2,0x32373c);park(-20.5,7.8,-PI/2,0x3d5a73)
// The roadblock: police cars across the street and crowd barriers.
const vauban=piece(()=>{
 for(const y of [.18,1.06])tube([-1.1,y,0],[1.1,y,0],.022,zinc,2,6);for(let i=0;i<=14;i++)tube([-1.1+i*.157,.18,0],[-1.1+i*.157,1.06,0],i%14?.009:.022,zinc,2,5)
 for(const k of [-1,1])bar(k*.8,.02,0,.05,.04,.62,zinc)
},null,1.4,.6,99)
const beacons=[]
for(const [x,z,yaw] of [[-2.2,44.2,PI/2-.25],[2.9,43.4,PI/2+.3],[1.6,-28.6,PI/2+.18]]){
 stand(car,x,0,z,yaw,rgb(0xe9ebec));wall(x,.72,z,4,1.44,2)
 const m=basis(yaw),o=v=>add([x,0,z],rot(m,v))
 for(const k of [-1,1]){
  block(...o([k*.3,1.53,-.2]),.42,.12,.24,k<0?[.1,.3,1.6]:[.12,.42,1.7],7,m);beacons.push([...o([k*.32,1.58,-.2]),k])
  decal(o([k*.862,.6,-.2]),mul(m[2],k),1.5,.3,10,rgb(0x14357c));block(...o([k*.852,.6,-.2]),.012,.36,2.3,rgb(0xd5dadd),17,m)
 }
}
for(const [z,s] of [[45.6,1],[-29.6,-1]])for(let x=-8.4;x<9;x+=2.3)stand(vauban,x,0,z,rr(-.08,.08))
wall(0,.6,46.1,20,1.2,.3);wall(0,.6,-30.1,20,1.2,.3)
for(let x=-37;x<-9;x+=2.3)stand(vauban,x,0,45.7,rr(-.05,.05))
wall(-24.5,.6,46.1,29,1.2,.3)
// Advertising column and newspaper kiosk on the corners of the junction.
{
 const x=7.1,z=1.1
 lathe(x,0,z,[[.78,0],[.78,.32],[.7,.36],[.7,.5]],green,17,22);lathe(x,3.05,z,[[.7,0],[.86,.06],[.9,.2],[.84,.26],[.8,.3],[.62,.72],[.3,1.0],[.16,1.06],[.12,1.3],[.05,1.42],[0,1.7]],green,17,22)
 for(let i=0;i<24;i++){
  const a=i*TAU/24,b=a+TAU/24,p=(t,y)=>[x+.7*cos(t),y,z+.7*sin(t)],n=t=>[cos(t),0,sin(t)],u=(i%6)/6,k=floor(i/6)
  const v=(t,y,e)=>vert(p(t,y),n(t),mul(white,.95),8,(k+min(.995,max(.005,e)))/4,y>1?.7505:.9995)
  v(a,3.05,u);v(b,3.05,u+1/6);v(b,.5,u+1/6);v(b,.5,u+1/6);v(a,.5,u);v(a,3.05,u)
 }
 wall(x,1.6,z,1.4,3.2,1.4)
}
{
 const x=-7.3,z=.4
 tube([x,0,z],[x,2.5,z],1.25,green,17,6,1.25,true,false);tube([x,2.5,z],[x,2.72,z],1.75,green,17,6,1.75,true,false);lathe(x,2.72,z,[[1.6,0],[1.2,.35],[.5,.7],[.42,.78],[.4,1.0],[.16,1.25],[0,1.7]],green,17,18)
 for(let i=0;i<6;i++){
  const a=(i+.5)*PI/3,n=[cos(a),0,sin(a)],r=[-sin(a),0,cos(a)],c=add([x,0,z],mul(n,1.09))
  quad(...[[-1,2.3],[1,2.3],[1,1],[-1,1]].map(([s,y])=>add(add(c,mul(r,s*.55)),[0,y,0])),[.55,.36,.16],i%2?3:7,n)
  decal(add(add([x,0,z],mul(n,1.53)),[0,2.61,0]),r,1.3,.17,11,rgb(0xe9cf8d))
 }
 // Magazines on the shutters, printed with the posters of the column.
 for(let i=0;i<27;i++){
  const a=(floor(i/9)*2-1.5)*PI/3,n=[cos(a),0,sin(a)],r=mul([-sin(a),0,cos(a)],1),c=add(add([x,0,z],mul(n,1.12)),add(mul(r,(i%3-1)*.34),[0,1.2+floor(i%9/3)*.36,0])),w=mul(r,.12),k=floor(rnd()*4)
  const P=[sub(c,w),add(c,w)].map(p=>[add(p,[0,.155,0]),add(p,[0,-.155,0])])
  for(const [j,v,u] of [[0,0,0],[1,0,1],[1,1,1],[1,1,1],[0,1,0],[0,0,0]])vert(P[j][v],n,mul(white,.8),8,(k+.02+.96*u)/4,.752+.24*v)
 }
 wall(x,1.4,z,2.3,2.8,2.3)
}
// The square: carousel, drinking fountain, benches and plane trees.
{
 const x=-24,z=31
 tube([x,0,z],[x,.3,z],4.5,rgb(0x7a1f22),17,40);tube([x,.3,z],[x,.33,z],4.4,rgb(0xb9935a),2,40);lathe(x,.33,z,[[1.25,0],[1.25,3.2]],mul(rgb(0xcdb98a),.8),2,16)
 for(let i=0;i<20;i++){
  const a=i*PI/10,b=a+PI/10,p=(t,r,y)=>[x+r*cos(t),y,z+r*sin(t)],c=i%2?rgb(0xb3262a):rgb(0xf0e2bf),n=unit([cos(a+.15),2.2,sin(a+.15)])
  tri(p(a,4.8,3.75),p(b,4.8,3.75),p(0,0,5.7),c,20,n);quad(p(a,4.8,3.75),p(b,4.8,3.75),p(b,4.8,3.25),p(a,4.8,3.25),i%2?rgb(0xe9c46a):rgb(0x7c1d22),17,[cos(a+.15),0,sin(a+.15)])
  bar(...p(a,4.86,3.5),.1,.1,.1,[1.7,1.2,.55],7);bar(...p(a,4.7,3.22),.06,.06,.06,[1.7,1.2,.55],7)
  tri(p(a,4.78,3.24),p(b,4.78,3.24),p(0,0,3.6),rgb(0xc79b5a),2,[0,-1,0])
 }
 tube([x,5.6,z],[x,6.7,z],.05,yellow,2,6);tri([x,6.7,z],[x,6.3,z],[x+.8,6.5,z],rgb(0xb3262a),2)
 for(let i=0;i<12;i++){
  const a=i*PI/6,r=i%2?3.7:2.5,h=.95+.28*sin(i*2.1),q=[x+r*cos(a),0,z+r*sin(a)],f=[-sin(a),0,cos(a)],at=(u,y)=>add(q,add(mul(f,u),[0,h+y,0])),c=[rgb(0xf3e9d5),rgb(0xc99a76),rgb(0x51403a),rgb(0xb9c3cf)][i%4]
  tube([q[0],.33,q[2]],[q[0],3.5,q[2]],.03,rgb(0xd8ae55),17,7)
  tube(at(-.42,0),at(.36,.03),.17,c,17,9,.15);tube(at(.3,.06),at(.56,.44),.13,c,17,8,.075);tube(at(.52,.44),at(.76,.3),.085,c,17,8,.05)
  tube(at(-.42,.06),at(-.66,-.22),.05,mul(c,.5),17,6,.02);tube(at(-.08,.1),at(.1,.12),.185,[rgb(0xb3262a),rgb(0x1f4d8f),rgb(0x2f7a4f)][i%3],17,9)
  for(const [u,w,l] of [[-.36,-.6,.3],[-.32,-.2,.42],[.26,.52,.26],[.3,.2,.44]])tube(at(u,-.06),at(w,-l),.055,c,17,6,.035)
 }
 for(const [w,d] of [[8.8,3.4],[3.4,8.8],[6.6,6.6]])wall(x,1.8,z,w,3.6,d)
}
{
 const x=-15.6,z=24;lathe(x,0,z,[[.6,0],[.6,.16],[.42,.2],[.36,.6],[.5,.7],[.56,.86],[.5,.9]],green,17,12);lathe(x,2.05,z,[[.46,0],[.5,.06],[.34,.34],[.12,.5],[.08,.7],[0,.8]],green,17,12)
 for(let i=0;i<4;i++){const a=i*PI/2+PI/4;lathe(x+.3*cos(a),.86,z+.3*sin(a),[[.08,0],[.055,.3],[.1,.62],[.05,.86],[.075,.98],[.06,1.2]],green,17,8)}
 wall(x,1.2,z,1.1,2.4,1.1)
}
const bench=piece(()=>{
 for(let i=0;i<4;i++)bar(0,.46,-.2+i*.12,1.9,.035,.09,rgb(0x2f5a3c));for(let i=0;i<3;i++)bar(0,.62+i*.13,-.3-i*.03,1.9,.09,.03,rgb(0x2f5a3c));for(const k of [-1,1]){bar(k*.8,.23,-.05,.06,.46,.4,iron);bar(k*.8,.68,-.31,.05,.5,.05,iron)}
},null,1.1,.5,99)
for(const [x,z,r] of [[-17,38.5,-PI/2],[-31.5,38.5,PI/2],[-31.5,24,PI/2],[-20,43.8,PI],[-28,43.8,PI],[-20,19.8,0],[-29,19.8,0],[7.6,35,-PI/2],[-8.6,-22,PI/2]]){stand(bench,x,0,z,r);wall(x,.45,z,abs(cos(r))*1.9+.3,.9,abs(sin(r))*1.9+.3)}
function plane3(seedling){return ()=>{
 const save=seed;seed=seedling
 const bark=rgb(0x8d8468);tube([0,0,0],[.06,2.6,.03],.21,bark,1,9,.16);const tips=[]
 for(let i=0;i<6;i++){
  const a=i*TAU/6+rr(-.3,.3),h=rr(2.3,3),p=[.05,h,.03],q=add(p,[rr(.7,1.3)*cos(a),rr(1.3,2.2),rr(.7,1.3)*sin(a)]),e=add(q,[rr(.4,1.1)*cos(a),rr(.8,1.7),rr(.4,1.1)*sin(a)])
  tube(p,q,.1,bark,1,6,.06);tube(q,e,.06,bark,1,5,.025);tips.push(q,e,mix2(q,e,.5))
 }
 // Crossed sprays of leaves in a rounded crown, shaded from its centre.
 for(let i=0;i<50;i++){
  const h=rr(-1,1),a=i*2.399,r=sqrt(1-h*h)*(i%4?1:.5),o=[1.75*r*cos(a),4.75+1.45*h,1.75*r*sin(a)],c=i%3?o:mix2(o,tips[i%tips.length],.7)
  const n=unit(add(sub(c,[0,4.1,0]),[rr(-.3,.3),.2,rr(-.3,.3)])),t=rr(0,1),col=[.25+.24*t,.29+.07*t,.07],z=rr(.74,1.08),turn=basis(rnd()*TAU,rr(-.6,.6),rnd()*TAU)
  for(const f of [turn[0],turn[1]]){
   const s=i%2/2,u=mul(f,z),w=mul(turn[2],z),P=[sub(sub(c,u),w),sub(add(c,u),w),add(add(c,u),w),add(sub(c,u),w)],U=[[s+.01,.51],[s+.49,.51],[s+.49,.99],[s+.01,.99]]
   for(const j of [0,1,2,2,3,0])vert(P[j],n,col,10,...U[j])
  }
 }
 seed=save
}}
const mix2=(a,b,t)=>add(mul(a,1-t),mul(b,t))
const trees=[piece(plane3(77),null,3.6,4,999),piece(plane3(2024),null,3.6,4,999)]
for(const [x,z] of [[-13.4,22.5],[-13.4,29],[-13.4,35.5],[-13.4,42],[-19.5,21],[-29,21],[-35.5,24],[-35.5,31],[-35.5,38],[-18,42.5],[-24.5,42],[-31,42.5]]){stand(trees[floor(rnd()*2)],x,0,z,rnd()*TAU,[rr(-.04,.12),rr(-.03,.05),0]);wall(x,1.3,z,.42,2.6,.42)}
// Past the barriers: the avenue narrows to a line of trees along the river.
for(let i=0;i<30;i++)stand(trees[i%2],rr(-36,-11),0,rr(49,96),rnd()*TAU,[rr(-.05,.14),rr(-.04,.05),0])
for(let i=0;i<64;i++)stand(trees[i%2],rr(-84,46),rr(-.6,1.4),rr(100,146),rnd()*TAU,[rr(-.05,.08),rr(-.04,.03),0])
// Wet leaves and grit on the ground.
for(let k=0;k<2600;k++){
 const leafy=k%3>0,x=leafy?rr(-37,-9)+(k%7===0?rr(0,16):0):rr(-10,10),z=leafy?rr(17,46)-(k%7===0?rr(0,40):0):rr(-30,46),s=leafy?rr(.03,.075):rr(.006,.03),a=rnd()*TAU,c=leafy?[rr(.35,.62),rr(.22,.36),.06]:mul(rgb(0x6f6a60),rr(.4,1))
 const p=t=>[x+s*cos(a+t),.008+rr(0,.02),z+s*sin(a+t)]
 tri(p(0),p(1.9),p(3.8),c,0,Y)
}
upload(2,signs);const floorMap=upload(3,contact)
const site=mesh()
quad([-62,0,-92],[62,0,-92],[62,0,170],[-62,0,170],O,4,Y)
const road=mesh()

// The tower, 330 m of riveted iron. Four curved legs, three platforms, then
// one tapering spire. Heights follow the real monument.
{
 const tx=-36,tz=520,c=rgb(0x6d5238),wide=y=>y>276?4.6*max(.2,1-(y-276)/60):62.5*Math.exp(-y/103)+(y>200?(y-200)*.006:0),slim=y=>y<57?25-10.5*y/57:y<115?14.5-4.2*(y-57)/58:10.3-3.4*(y-115)/60
 const beam3=(a,b,w)=>tube([tx+a[0],a[1],tz+a[2]],[tx+b[0],b[1],tz+b[2]],w,c,5,4,w,false,false)
 const leg=(y,sx,sz)=>{const o=wide(y),i=max(0,o-slim(y));return [[sx*o,y,sz*o],[sx*i,y,sz*o],[sx*i,y,sz*i],[sx*o,y,sz*i]]}
 const levels=[0,9,19,29,40,52,61,70,79,88,97,107,117,126,135,145,156,167]
 for(const sx of [-1,1])for(const sz of [-1,1])for(let i=1;i<levels.length;i++){
  const A=leg(levels[i-1],sx,sz),B=leg(levels[i],sx,sz),w=i<6?.62:.46
  for(let k=0;k<4;k++){const n=(k+1)%4;beam3(A[k],B[k],w*1.35);beam3(A[k],B[n],w*.6);beam3(A[n],B[k],w*.6);beam3(B[k],B[n],w*.7)}
 }
 for(let y=167;y<272;){
  const h=max(5,wide(y)*.95),n=min(274,y+h),a=wide(y),b=wide(n),P=[[1,1],[-1,1],[-1,-1],[1,-1]]
  for(let k=0;k<4;k++){const [p,q]=[P[k],P[(k+1)%4]],v=([s,t],r,y)=>[s*r,y,t*r];beam3(v(p,a,y),v(p,b,n),.55);beam3(v(p,a,y),v(q,b,n),.32);beam3(v(q,a,y),v(p,b,n),.32);beam3(v(p,b,n),v(q,b,n),.3)}
  y=n
 }
 const deck=(y,r,h)=>block(tx,y,tz,r*2,h,r*2,c,5)
 deck(57.5,37.5,3);deck(61,35.5,2.6);deck(54,36,1.6);deck(115.5,21.5,2.6);deck(119,20,2.4);deck(276,8.6,2.4);deck(279.5,6.6,4);deck(284,4,5);deck(291,2.2,9)
 tube([tx,294,tz],[tx,330,tz],.9,c,5,6,.3)
 // Great arches under the first platform.
 for(const s of [-1,1])for(const side of [0,1])for(let i=0;i<22;i++){
  const at=(t,r)=>{const a=PI*t,u=-cos(a)*r,y=8+sin(a)*(r+3.5),e=s*(wide(y)-1.5);return side?[e,y,u]:[u,y,e]}
  const a=i/22,b=(i+1)/22;beam3(at(a,38),at(b,38),.8);beam3(at(a,34.5),at(b,34.5),.6);beam3(at(a,38),at(b,34.5),.35);beam3(at(b,38),at(b,34.5),.35)
 }
}
// Hazy roofline of the other bank.
for(let i=0;i<90;i++){
 const a=rr(-1.25,1.25),d=rr(190,340),x=d*sin(a),z=20+d*cos(a);if(abs(x+20)<34&&z>150)continue
 const h=rr(17,25),w=rr(16,34),c=mul(concrete,rr(.6,.85)),r=basis(-a*.3)
 block(x,h/2,z,w,h,14,c,5,r);block(x,h+1.6,z,w-1.6,3.6,11,mul(slate,1.2),5,r);for(let k=0;k<4;k++)block(x+rr(-w/2,w/2),h+4.2,z,1.1,2.4,2,mul(brick,.8),5)
}
// Clipped hedges along the quay close the view under the trees.
for(let i=0;i<24;i++)block(-150+i*12,1.6,150+rr(-3,3),12.4,rr(5,8),4,[.13,.17,.09],5)
const scenery=mesh()
quad([-.5,0,.32],[.5,0,.32],[.5,0,-.68],[-.5,0,-.68],O,18,Y)
const shade0=flock(mesh())
for(const k of kit){k.data=new Float32Array(k.list);k.total=k.data.length/12;k.outA=new Float32Array(k.data.length);k.outB=k.b===k.a?k.outA:new Float32Array(k.data.length)}
// Copies in view, sorted into the two levels of detail.
function drawKit(eye,cam,lens,mirrored){
 const [x,y,z]=eye,[r,u,f]=cam,kx=hypot(1,lens[0]),ky=hypot(1,lens[1])
 for(const k of kit){
  let a=0,b=0;const d=k.data,reach=mirrored?k.a===k.b?26:0:k.reach
  for(let i=0;i<d.length;i+=12){
   const px=d[i]-x,py=d[i+1]+k.up-y,pz=d[i+2]-z,w=px*f[0]+py*f[1]+pz*f[2]
   if(w<-k.r||mirrored&&w>70)continue
   if(abs(px*r[0]+py*r[1]+pz*r[2])-max(0,w)*lens[0]>k.r*kx||abs(px*u[0]+py*u[1]+pz*u[2])-max(0,w)*lens[1]>k.r*ky)continue
   const near=w<reach;if(k.a===k.b&&mirrored&&!near)continue
   const o=near||k.a===k.b?k.outA:k.outB,n=(near||k.a===k.b?a++:b++)*12
   for(let j=0;j<12;j++)o[n+j]=d[i+j]
  }
  drawMany(k.a,k.outA,a);if(k.b!==k.a)drawMany(k.b,k.outB,b)
 }
}
gl.vertexAttrib4f(6,0,0,0,0)
gl.bindFramebuffer(F,shadow);gl.viewport(0,0,S,S);gl.clear(gl.DEPTH_BUFFER_BIT)
camera(depth,1);draw(site);for(const k of kit)if(!k.loose)drawMany(k.a,k.data,k.total);gl.bindFramebuffer(F,null)
