// Café furniture. Nothing here is a wall: tables, chairs and planters slide,
// spin and tip over when a player, a bear or a bullet runs into them.
const props=[]
// r footprint, m weight, e distance from the centre to the edge it tips over.
function loose(k,x,z,yaw,r,m,e){k.loose=true;props.push({k,i:k.list.length,home:[x,z,yaw],r,m,e});stand(k,x,0,z,yaw,m>2?paint[floor(rnd()*3)]:O)}
const table=piece(()=>{
 tube([0,.7,0],[0,.73,0],.34,rgb(0x5a1f1c),17,18);tube([0,0,0],[0,.7,0],.03,iron,2,6);for(let i=0;i<3;i++){const a=i*TAU/3;tube([0,.12,0],[.28*cos(a),.01,.28*sin(a)],.018,iron,2,5)}
 tube([.08,.73,.05],[.08,.84,.05],.034,white,17,9,.045);tube([-.1,.73,-.06],[-.1,.94,-.06],.028,rgb(0x33502f),17,8,.012)
},null,1,.5,99),chair=piece(()=>{
 const c=rgb(0xa8743c),b=rgb(0xc9b48c)
 bar(0,.45,0,.4,.04,.4,b,2);for(const u of [-.17,.17])for(const v of [-.17,.17])tube([u,0,v],[u,.45,v],.014,c,2,5)
 for(const v of [-.18,.18])tube([.18,.45,v],[.25,.9,v],.015,c,2,5)
 bar(.23,.76,0,.03,.24,.36,b,2)
},null,1,.5,99),planter=piece(()=>{
 bar(0,.26,0,.5,.52,.5,O,17);for(let i=0;i<9;i++){const a=rnd()*TAU,h=rr(.5,.85),c=[-.13,-.24,-.07],l=[.36*cos(a),0,.36*sin(a)];quad(add(mul(l,-1),[0,h+.4,0]),add(l,[0,h+.4,0]),add(l,[0,h-.36,0]),add(mul(l,-1),[0,h-.36,0]),c,10,unit([rr(-1,1),1,rr(-1,1)]),.51,.48)}
},null,.7,.6,99)
for(const [x,z] of [[8.2,-2.2],[8.2,-4.3],[8.2,-6.4],[6.9,-3.2],[6.9,-5.4],[-8.2,-15],[-8.2,-17.2],[-6.9,-16.1],[7.9,23],[7.9,25.3],[7.9,27.6]]){
 const a=rr(-.3,.3)+PI/2;loose(table,x,z,a,.32,1.3,.27)
 for(const k of [0,PI])loose(chair,x+.66*cos(a+k),z-.66*sin(a+k),a+k+rr(-.2,.2),.25,.6,.19)
}
for(const [x,z] of [[6.2,-1],[6.2,-7.6],[9.3,-7.8],[-6.2,-13.6],[-6.2,-18.6],[6.2,21.6],[6.2,29],[-9.3,-7],[-9.3,-9.6]])loose(planter,x,z,0,.3,4,.25)
const quatMul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]]
function placeProp(p){
 const s=sin(p.tilt/2),o=p.e*(1-cos(p.tilt)),d=p.k.data
 d.set([p.x+p.dx*o,p.e*sin(p.tilt),p.z+p.dz*o,1,...quatMul([p.dz*s,0,-p.dx*s,cos(p.tilt/2)],[0,sin(p.yaw/2),0,cos(p.yaw/2)])],p.i)
}
function resetProps(){
 for(const p of props){[p.x,p.z,p.yaw]=p.home;p.vx=p.vz=p.spin=p.tilt=p.fall=p.dx=0;p.dz=1;p.quiet=0;p.live=false;placeProp(p)}
}
// n is the direction of the blow, v its speed in metres per second.
function knock(p,nx,nz,v,weight){
 const k=v*min(1,weight/p.m)
 p.vx+=nx*k;p.vz+=nz*k;p.spin+=(random()-.5)*k*2.4;p.live=true
 if(k>1&&!p.fall&&p.tilt<.1){p.dx=nx;p.dz=nz;p.fall=1.1+k*.95}
 if(v>.9&&!p.quiet){p.quiet=.3;clatter(min(1,v*.22),p.m>2,panOf([p.x,0,p.z]))}
}
function stepProps(dt){
 const crowd=[]
 if(g[1]<2.35)crowd.push([g[0],g[2],.34,g[4],g[6],2])
 for(let o=SW;o<SW+NB*BS;o+=BS)if(g[o+3]>0&&g[o+1]<.8&&!(g[o+14]>0))crowd.push([g[o],g[o+2],.2,g[o+4],g[o+6],.7])
 if(g[GI+8]>1&&g[GI+8]<4)crowd.push([g[GI],g[GI+2],.62,g[GI+16],g[GI+17],9])
 for(let i=0;i<ND;i++){const b=boneAt(i,0);if(dollLife(i)>0&&g[b+1]<.8&&hypot(g[b+7],g[b+9])>.8)crowd.push([g[b],g[b+2],.18,g[b+7],g[b+9],.5])}
 for(const p of props){
  p.quiet=max(0,p.quiet-dt)
  for(const [x,z,r,vx,vz,weight] of crowd){
   const ax=p.x-x,az=p.z-z,d=hypot(ax,az)||.01,gap=p.r+r-d;if(gap<=0)continue
   const nx=ax/d,nz=az/d,v=(vx-p.vx)*nx+(vz-p.vz)*nz
   p.x+=nx*gap*min(1,dt*12);p.z+=nz*gap*min(1,dt*12);p.live=true
   if(v>.05)knock(p,nx,nz,v*1.08,weight)
  }
  if(!p.live)continue
  p.x+=p.vx*dt;p.z+=p.vz*dt;p.yaw+=p.spin*dt
  const speed=hypot(p.vx,p.vz),k=max(0,1-dt*(3.6+1.6/max(.2,speed)));p.vx*=k;p.vz*=k;p.spin*=k
  for(const [x,,z,w,,d] of walls){
   const ax=p.x-x,az=p.z-z,px=w/2+p.r*.8-abs(ax),pz=d/2+p.r*.8-abs(az);if(px<=0||pz<=0)continue
   if(px<pz){p.x+=ax<0?-px:px;p.vx*=-.3}else{p.z+=az<0?-pz:pz;p.vz*=-.3}
  }
  if(p.fall||p.tilt){ // past the edge gravity takes it down, short of it back up
   p.fall+=(p.tilt-.42)*13*dt;p.tilt+=p.fall*dt
   if(p.tilt<=0)p.tilt=p.fall=0
   if(p.tilt>=PI/2){p.tilt=PI/2;if(p.fall>1.2)clatter(min(1,p.fall*.16),p.m>2,panOf([p.x,0,p.z]));p.fall=p.fall>1?-.24*p.fall:0}
  }
  if(speed<.02&&(!p.fall||p.tilt===PI/2))p.live=false
  placeProp(p)
 }
}
// A bullet goes through the wood and takes the chair with it.
function shootProps(eye,dir,range){
 for(const p of props){
  const t=(p.x-eye[0])*dir[0]+(p.z-eye[2])*dir[2],f=dir[0]**2+dir[2]**2,s=t/f;if(s<0||s>range)continue
  const y=eye[1]+dir[1]*s,off=hypot(eye[0]+dir[0]*s-p.x,eye[2]+dir[2]*s-p.z)
  if(off<p.r*.9&&y>0&&y<(p.tilt?.45:p.m<1?.92:.78))knock(p,dir[0]/sqrt(f),dir[2]/sqrt(f),2.6,1)
 }
}
