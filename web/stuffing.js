// Filling. One pool of tufts and torn cloth, drawn as instances. Each piece
// bursts out dense, blooms, sheds its speed in the air, then drifts down.
function cotton(shape,rings,curls,segments){
 const save=seed
 // Torn clumps. A few soft lobes strung along a crooked line, then a haze of
 // crimped fibres that breaks the outline and catches the back light.
 const [length,girth,knots]=shape,line=[]
 let p=[-length*.5,0,0],dir=[1,rr(-.5,.5),rr(-.5,.5)]
 for(let i=0;i<knots;i++){
  line.push([p,girth*rr(.62,1.12)*(i===0||i===knots-1?.62:1)])
  p=add(p,mul(unit(dir),length/max(1,knots-1)));dir=add(dir,[0,rr(-1.1,1.1),rr(-1.1,1.1)])
 }
 const at=(i,j)=>{const h=(j/rings-.5)*PI,a=i*PI/rings;return [cos(h)*sin(a),sin(h),cos(h)*cos(a)]}
 for(let [c,r] of line){
  const u=unit([rnd()-.5,rnd()-.5,rnd()-.5]),w=unit([rnd()-.5,rnd()-.5,rnd()-.5])
  const lump=v=>add(c,mul(v,r*(.84+.27*sin(3.1*(v[0]*u[0]+v[1]*u[1]+v[2]*u[2])+c[0]*7)+.13*sin(6.7*(v[0]*w[0]+v[1]*w[1]+v[2]*w[2])))))
  for(let i=0;i<2*rings;i++)for(let j=0;j<rings;j++)for(let [a,b] of [[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]]){
   const v=at(a,b);vert(lump(v),v,O,16)
  }
 }
 for(let i=0;i<curls;i++){
  const [c,r]=line[floor(rnd()*line.length)],v=unit([rr(-1,1)+(c[0]>0?.4:-.4)*(knots>2),rr(-1,1),rr(-1,1)]),bend=unit(cross(v,[rnd()-.5,rnd()-.5,rnd()-.5])),w=rr(.010,.026)
  let p=add(c,mul(v,r*.86)),dir=add(v,mul(bend,rr(-1.3,1.3))),lum=rr(-.10,.05),k0=[lum,lum,lum]
  const reach=rr(.075,.175)*(rnd()<.12?1.7:1)
  for(let k=0;k<segments;k++){
   const q=add(p,mul(unit(dir),reach)),side=unit(cross(sub(q,p),v)),u=mul(side,w*(1-k/segments)),t=mul(side,w*(1-(k+1)/segments)),n=unit(add(v,mul(bend,.5)))
   for(let x of k<segments-1?[sub(p,u),add(p,u),add(q,t),sub(p,u),add(q,t),sub(q,t)]:[sub(p,u),add(p,u),q])vert(x,n,k0,16)
   dir=add(mul(unit(dir),.45),add(mul(bend,rr(-1,1)),mul(cross(v,bend),rr(-1,1))));p=q
  }
 }
 seed=save
 return mesh()
}
// Three cuts of filling, each with a detailed and a distant version.
const cuts=[[.95,.47,5],[1.65,.25,6],[.50,.52,3]]
const flocks=cuts.flatMap(c=>[flock(cotton(c,5,230,3)),flock(cotton(c,3,42,2))])
// A frayed, curled scrap of plush fabric.
for(let i=0;i<5;i++)for(let j=0;j<5;j++){
 const at=(a,b)=>{const x=a/2.5-1,z=b/2.5-1,r=1+.22*sin(a*7.1+b*3.3);return [x*r,.34*x*x-.28*z*z+.16*x*z,z*r*.8]}
 quad(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),O,16)
}
flocks.push(flock(mesh()))
const FLUFF=2000,FS=24,fluff=new Float32Array(FLUFF*FS),fluffOut=flocks.map(()=>new Float32Array(FLUFF*12))
let fluffNext=0,fluffTime=0
// 0 position, 3 velocity, 6 orientation, 10 spin, 13 size, 14 life, 15 age,
// 16 colour, 19 cloth, 20 resting, 21 looseness, 22 cut.
function shed(p,v,size,tone,cloth=0,life=rr(11,17)){
 const o=fluffNext*FS;fluffNext=(fluffNext+1)%FLUFF
 fluff.set(p,o);fluff.set(v,o+3)
 fluff.set(unit([rnd()-.5,rnd()-.5,rnd()-.5,rnd()-.5]),o+6)
 for(let k=0;k<3;k++)fluff[o+10+k]=(random()-.5)*(cloth?34:17)
 fluff[o+13]=size;fluff[o+14]=life;fluff[o+15]=0
 fluff.set(tone,o+16);fluff[o+19]=cloth;fluff[o+20]=0;fluff[o+21]=.7+random()*.6;fluff[o+22]=floor(random()*2.999)
}
const creamy=()=>{const f=.86+random()*.12;return [f,f*(.955+random()*.02),f*(.88+random()*.05)]}
const ballDir=()=>{const h=random()*2-1,a=random()*TAU,r=sqrt(1-h*h);return [r*cos(a),h,r*sin(a)]}
function puff(p,n,speed,dir=O,size=1,lift=.6){
 for(let i=0;i<n;i++){
  const b=ballDir(),s=speed*(.25+random()*.95)
  shed(add(p,mul(b,.03)),[b[0]*s+dir[0]*s*1.5,b[1]*s*.8+dir[1]*s+lift*random(),b[2]*s+dir[2]*s*1.5],size*(.011+.025*random()**2),creamy())
 }
}
// The killing round. A jet leaves through the back, a ring opens around the
// bear, and a few tufts come back towards the lens.
function eruption(p,dir,tint,share=1){
 const plenty=(mobile?.5:1)*share*(crowded?.75:1)
 // Directions around the line of fire keep the flying body in clear view.
 const across=unit(cross(Y,dir)),above=cross(dir,across)
 const around=()=>{const a=random()*TAU,r=.62+.38*random();return add(mul(across,cos(a)*r),mul(above,sin(a)*r))}
 const flat=unit([dir[0],0,dir[2]]),out=add(p,mul(dir,.11)),size=()=>.013+.034*random()**2.2
 for(let i=0;i<120*plenty;i++){
  const b=around(),s=2.2+9.5*random()**1.5,c=.30+.42*random()
  shed(add(out,mul(b,.07)),[(flat[0]+b[0]*c)*s,(.20+b[1]*c)*s+.9,(flat[2]+b[2]*c)*s],size(),creamy())
 }
 for(let i=0;i<110*plenty;i++){
  const b=around(),s=1.7+5.2*random(),c=(random()-.35)*1.5
  shed(add(p,mul(b,.09)),[b[0]*s+flat[0]*c,b[1]*s*(b[1]>0?1:.45)+.5,b[2]*s+flat[2]*c],size(),creamy())
 }
 for(let i=0;i<34*plenty;i++){
  const b=around(),s=.9+3.1*random(),c=1.1+1.5*random()
  shed(p,[-flat[0]*s+b[0]*c,1+1.4*random()+b[1]*.7,-flat[2]*s+b[2]*c],size()*.8,creamy())
 }
 for(let i=0;i<13;i++){
  const b=around(),s=1.8+3.8*random()
  shed(p,[flat[0]*s*.7+b[0]*s,1.2+abs(b[1])*s,flat[2]*s*.7+b[2]*s],.045+.030*random(),creamy())
 }
 for(let i=0;i<20;i++){
  const b=ballDir(),s=2+4.5*random()
  shed(p,[flat[0]*s*.5+b[0]*s,1.1+abs(b[1])*s,flat[2]*s*.5+b[2]*s],.007+.012*random(),mul(tint,.7+random()*.3),1)
 }
}
function stepFluff(dt){
 fluffTime+=dt
 const T1=fluffTime
 for(let i=0,o=0;i<FLUFF;i++,o+=FS){
  if(fluff[o+14]<=0)continue
  fluff[o+14]-=dt;fluff[o+15]+=dt
  if(fluff[o+20])continue
  const cloth=fluff[o+19],age=fluff[o+15],x=fluff[o],y=fluff[o+1],z=fluff[o+2]
  // Air catches the tuft as it opens. Slow eddies keep it wandering.
  const bloom=ease((age-.10)/.75),k=(cloth?1.3+2.6*bloom:1.9+7.4*bloom)*fluff[o+21]
  const wx=.42*sin(2.1*y+.9*T1+1.7*z)+.21*sin(3.7*z-1.6*T1),wy=.30*sin(2.6*x+1.2*T1+1.1*z),wz=.38*sin(1.9*x-1.1*T1+2.4*y)-.06
  const f=1-Math.exp(-k*dt)
  fluff[o+3]+=(wx-fluff[o+3])*f;fluff[o+4]+=(wy-9.81/k-fluff[o+4])*f;fluff[o+5]+=(wz-fluff[o+5])*f
  let nx=x+fluff[o+3]*dt,ny=y+fluff[o+4]*dt,nz=z+fluff[o+5]*dt
  const r=fluff[o+13]*(cloth?.3:.45)
  if(ny<r){
   ny=r
   const v=hypot(fluff[o+3],fluff[o+5])
   fluff[o+4]*=-.18;fluff[o+3]*=.90;fluff[o+5]*=.90
   if(v<.16){fluff[o+20]=1;ny=r*(.62+.3*random())}
  }
  if(abs(fluff[o+3])+abs(fluff[o+5])>.25||fluff[o+4]<0)for(let w of walls){
   const ax=nx-w[0],az=nz-w[2];if(abs(ax)>w[3]*.5+r||abs(az)>w[5]*.5+r)continue
   const ay=ny-w[1];if(abs(ay)>w[4]*.5+r)continue
   const px=w[3]*.5+r-abs(ax),py=w[4]*.5+r-abs(ay),pz=w[5]*.5+r-abs(az)
   if(py<px&&py<pz){ny+=ay<0?-py:py;fluff[o+4]=0;if(ay>0&&hypot(fluff[o+3],fluff[o+5])<.6)fluff[o+20]=1;fluff[o+3]*=.8;fluff[o+5]*=.8}
   else if(px<pz){nx+=ax<0?-px:px;fluff[o+3]*=-.3}
   else{nz+=az<0?-pz:pz;fluff[o+5]*=-.3}
  }
  fluff[o]=nx;fluff[o+1]=ny;fluff[o+2]=nz
  const damp=1-.9*dt*(1+bloom),qx=fluff[o+6],qy=fluff[o+7],qz=fluff[o+8],qw=fluff[o+9]
  const a=fluff[o+10]*dt*.5,b=fluff[o+11]*dt*.5,c=fluff[o+12]*dt*.5
  let A=qx+a*qw+b*qz-c*qy,B=qy+b*qw+c*qx-a*qz,C=qz+c*qw+a*qy-b*qx,D=qw-a*qx-b*qy-c*qz,L=1/hypot(A,B,C,D)
  fluff[o+6]=A*L;fluff[o+7]=B*L;fluff[o+8]=C*L;fluff[o+9]=D*L
  fluff[o+10]*=damp;fluff[o+11]*=damp;fluff[o+12]*=damp
 }
}
// Bodies in flight leave a trail from their open seams. Hard contacts knock
// more filling out, with a soft thud.
function stepDolls(dt){
 for(let i=0;i<ND;i++){
  if(dollLife(i)<=0||!fallen[i])continue
  const o=DOLL+i*DOLL_SIZE,doll=fallen[i],age=g[o+3],a=boneAt(i,0),h=boneAt(i,1),speed=hypot(g[a+7],g[a+8],g[a+9])
  const spin=toLocal(frameOf(g.subarray(h+3,h+7)),[g[h+10],g[h+11],g[h+12]])
  doll.flop+=(max(-.24,min(.24,spin[0]*.022))-doll.flop)*min(1,dt*16)
  doll.trail+=speed*dt*(age<1.5?15:0)
  while(doll.trail>1){
   doll.trail--
   const s=doll.seams[floor(random()*doll.seams.length)],e=boneAt(i,s.j),p=add([g[e],g[e+1],g[e+2]],rot(frameOf(g.subarray(e+3,e+7)),s.p)),b=ballDir()
   shed(p,[g[a+7]*.52+b[0]*.8,g[a+8]*.5+b[1]*.8+.3,g[a+9]*.52+b[2]*.8],.012+.027*random()**2,creamy())
  }
  doll.quiet=max(0,(doll.quiet||0)-dt)
  const knock=g[o+4]
  if(knock>1.5&&!doll.quiet){
   doll.quiet=.11
   const p=[g[o+5],max(.03,g[o+6]-.06),g[o+7]],k=min(1,knock/6)
   puff(p,floor(5+20*k),.7+1.9*k,O,1,.9)
   bodyThud(k,panOf(p))
   if(p[1]<.2)for(let j=0;j<16*k;j++){
    const t=random()*TAU,r=.5+random()*1.3*k
    particles.push({p:[p[0],.023,p[2]],v:[r*sin(t),.4+random()*1.9*k,r*cos(t)],sz:.005,life:.46,water:true})
   }
  }
 }
}
function put(out,n,p,size,q,c){
 const a=fluffOut[out],k=n*12
 a[k]=p[0];a[k+1]=p[1];a[k+2]=p[2];a[k+3]=size
 a[k+4]=q[0];a[k+5]=q[1];a[k+6]=q[2];a[k+7]=q[3];a[k+8]=c[0];a[k+9]=c[1];a[k+10]=c[2];a[k+11]=1
}
function drawFluff(eye,cam,reflect){
 const n=flocks.map(()=>0),f=cam[2]
 for(let i=0,o=0;i<FLUFF;i++,o+=FS){
  const life=fluff[o+14];if(life<=0)continue
  const x=fluff[o]-eye[0],y=fluff[o+1]-eye[1],z=fluff[o+2]-eye[2]
  if(!reflect&&x*f[0]+y*f[1]+z*f[2]<-.1)continue
  const d=hypot(x,y,z);if(reflect&&d>11)continue
  const cloth=fluff[o+19],kind=cloth?6:fluff[o+22]*2+(reflect||d>4.4),k=n[kind]++*12,a=fluffOut[kind]
  a[k]=fluff[o];a[k+1]=fluff[o+1];a[k+2]=fluff[o+2]
  // Compressed filling expands as it leaves. Pieces never fill the lens.
  a[k+3]=fluff[o+13]*(cloth?1:.42+.72*ease(fluff[o+15]*7))*min(1,life*1.3)*ease((d-.10)/.34)
  for(let j=0;j<4;j++)a[k+4+j]=fluff[o+6+j]
  a[k+8]=fluff[o+16];a[k+9]=fluff[o+17];a[k+10]=fluff[o+18];a[k+11]=1
 }
 for(let i=0;i<ND;i++){
  const life=dollLife(i),doll=fallen[i];if(life<=0||!doll)continue
  const grow=ease(g[DOLL+i*DOLL_SIZE+3]*9+.2)*min(1,life)
  for(let s of doll.seams){
   const e=boneAt(i,s.j),q=g.subarray(e+3,e+7),kind=reflect?1:0
   if(n[kind]>=FLUFF)break
   put(kind,n[kind]++,add([g[e],g[e+1],g[e+2]],rot(frameOf(q),s.p)),s.r*grow,quatMul(q,s.q),[.95,.91,.84])
  }
 }
 flocks.forEach((o,i)=>drawMany(o,fluffOut[i],n[i]))
}
