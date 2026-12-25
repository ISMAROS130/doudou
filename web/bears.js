// Reusable ellipsoids. A second mesh carries actual tapered tufts at the silhouette.
function ball(n){
 let coord=(i,j)=>{
  let h=(j/n-.5)*PI,a=i*PI/n
  return [cos(h)*sin(a),sin(h),cos(h)*cos(a)]
 }
 for(let i=0;i<2*n;i++)for(let j=0;j<n;j++){
  for(let [a,b] of [[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]]){
   let p=coord(a,b);vert(p,p,[1,1,1],12,a/(2*n),b/n)
  }
 }
 return mesh()
}
const plush=ball(19),bead=ball(9),farBall=ball(6)
function hairs(count){
 let save=seed
 for(let i=0;i<count;i++){
  let h=rr(-1,1),t=rr(0,TAU),r=sqrt(1-h*h),n=[r*sin(t),h,r*cos(t)],u=unit(cross(n,[rnd(),rnd(),rnd()]))
  let w=rr(.003,.013),root=mul(n,.991),tip=add(mul(n,rr(1.015,1.049)),mul(cross(n,u),rr(-.025,.04)))
  let f=rr(.68,1.19),col=[f,f,f]
  for(let p of [add(root,mul(u,w)),sub(root,mul(u,w)),tip])vert(p,n,col,13)
 }
 seed=save
 return mesh()
}
const shag=hairs(7000),tuft=hairs(900)
tube([0,-1,0],[0,1,0],.99,[1,1,1],12,9,.048,true,true)
const fang=mesh()
// Everything furry goes through six instanced draws, whatever the number of
// bears. The reflection reuses the same copies with the coarse shapes.
const crowds={big:crowd([plush,farBall]),small:crowd([bead,farBall]),far:crowd([farBall,farBall]),shag:crowd([shag]),tuft:crowd([tuft]),fang:crowd([fang])}
function drawBears(coarse){
 gl.uniform3fv(active.pos,O);gl.uniformMatrix3fv(active.model,false,I.flat())
 for(const k in crowds){
  const c=crowds[k];if(!c.n||coarse&&!c.vaos[1])continue
  const v=c.vaos[coarse?1:0]
  gl.bindVertexArray(v.vao)
  if(!c.sent){gl.bindBuffer(gl.ARRAY_BUFFER,c.bo);gl.bufferData(gl.ARRAY_BUFFER,c.data.subarray(0,c.n*20),gl.DYNAMIC_DRAW);c.sent=true}
  gl.drawArraysInstanced(gl.TRIANGLES,0,v.count,c.n)
 }
}
// Layout of the simulation memory, in floats.
const GI=32,SW=64,BS=16,NB=32,DOLL=576,DOLL_SIZE=198,ND=24,BONE=19,fallen=[]
const candy=[0xff86ac,0x83dbc8,0xffac75,0xc0a1ff,0xffdc70,0x92d9ff,0xf2a4d5,0xf9bd93].map(rgb)
const mix3=(a,b,t)=>add(mul(a,1-t),mul(b,t))
const mm=(a,b)=>b.map(v=>rot(a,v))
const ease=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
const teddySize=.225
const toLocal=(m,v)=>m.map(a=>a[0]*v[0]+a[1]*v[1]+a[2]*v[2])
// Unit frame with Z along a limb. Matches the sewn direction of the pile.
const boneFrame=(axes,a,b)=>{
 const z=unit(sub(b,a)),x=unit(cross(z,X))
 return mm(axes,[x,cross(z,x),z])
}
// The animated pose of a living bear. World-space bones, no drawing. The same
// skeleton seeds the ragdoll, so nothing jumps at the moment of death.
function skeleton(origin,heading,clock,phase,stride,speed,rage,bite,view,drop=-1,size=teddySize,crouch=0){
 const delta=sub(origin,view),evil=ease(rage),strain=sin(rage*PI)
 // Coordinates below are in pattern units. Two units from sole to ear.
 const flight=min(1,max(0,(1.28-bite)/.96)),attack=sin(PI*flight)
 const air=ease(drop*6),land=drop<0?max(0,1+drop*6):0
 const windup=bite>1.28?sin((1.45-bite)*PI/.17):0
 const recover=bite<.38&&bite>.09?sin((.38-bite)*PI/.29):0
 const squat=windup*.19+recover*.16+land*.204+crouch
 const walk=bite>0?ease((bite-1.28)/.17):min(speed/.47,1)
 const run=walk*evil,swing=sin(stride)*walk
 let bob=.019*sin(clock*3.1+phase)-.13*strain-squat
 bob+=walk*(.029+evil*.061)*(-cos(2*(stride-.86)))
 const roll=.078*swing+.28*sin(clock*4.3+phase)*air
 const turn=air*(.48*sin(phase+drop*4.2)+.18)
 const base=basis(heading+turn,air*.26*sin(phase+drop*6.6),roll)
 const root=add(origin,[0,size*(.78+bob),0])
 const body=mm(base,basis(.22*swing,.032+.32*run+.24*strain+.23*attack+.51*squat,-swing*.067))
 // Look up at the player. The chin follows the landing a beat after the torso.
 const look=atan2(view[1]-origin[1]-1.42*size,hypot(delta[0],delta[2]))
 const head=mm(base,basis(strain*.16*sin(24*clock)+.1*sin(clock*1.75+phase)*(1-evil),
   -.84*look+.21*strain+.43*squat+.047*run*sin(2*stride-.63),
   (.15*sin(clock*1.95+phase)+.048)*(1-evil)+.045*evil*sin(12*clock)-.11*swing))
 const place=(axes,v)=>add(root,mul(rot(axes,v),size))
 const hp=place(body,[.019*swing,.664-evil*.025,-.022-.048*strain])
 const bones=[],paws=[]
 const bone=(i,axes,a,b)=>bones[i]={p:place(axes,a),m:boneFrame(axes,a,b),l:hypot(...sub(b,a))*size}
 // Independent hips and knees. The loaded foot travels backwards on the
 // ground. Heel lift and a bent knee carry it forward during recovery.
 for(let k of [-1,1]){
  const n=k>0?1:0
  let f=(stride/TAU+(k>0?.5:0))%1,stance=.5-.174*evil
  let a=min(1,f/stance),b=max(0,(f-stance)/(1-stance))
  let slide=a*2-1-2*ease(b),lift=sin(b*PI)
  let kick=lift*(.12+.241*evil)*walk,tuck=attack*(.5+k*.37)
  let hip=[k*.206,-.172,0]
  let foot=[k*(.229+.136*air+.072*attack),-.566-bob+kick+.27*tuck+.12*air*(1+k*sin(phase+clock*8)),
    -.063+slide*(.38+.175*evil)*walk+.466*tuck-.14*attack+.192*air*k]
  let knee=add(mul(add(hip,foot),.5),[k*(.031+squat*.45),.02+kick*.39,-.071-.19*lift*walk-squat*.82-.14*tuck])
  bone(6+n,base,hip,knee);bone(8+n,base,knee,foot)
  paws[2+n]={p:place(base,foot),m:mm(base,basis(-.1*k,.1+slide*walk*.38+lift*walk*.49-.49*attack+.39*air*k))}
  // Pendulum action opposite to the advancing leg. Extend both forearms
  // on take-off, lead with one paw on the downswing, fold on landing.
  let wave=k===1?(1-evil)*(.5+.5*sin(clock*2.65+phase))**3:0
  let pump=slide*walk,spread=.32+wave*1.84+.29*evil+.94*air+.45*strain
  let reach=attack*(1+.18*k*cos(flight*PI))
  let shoulder=[k*.348,.16,0]
  let arm=mm(basis(0,-.1+.31*evil-pump*(.31+.87*evil)),basis(0,0,k*spread))
  let lower=mm(arm,basis(0,-.25-.77*evil+.18*pump,.28*k*wave*sin(clock*9)))
  let elbow=add(shoulder,rot(arm,[0,-.303,0]))
  let paw=add(elbow,rot(lower,[0,-.275,0]))
  elbow=mix3(elbow,[k*.529,.104+.134*attack,-.295],attack)
  paw=mix3(paw,[k*.381,.219+.32*k*cos(flight*PI),-.695],min(1,reach*1.22))
  bone(2+n,body,shoulder,elbow);bone(4+n,body,elbow,paw)
  paws[n]={p:place(body,paw),m:mm(body,basis(-k*.31,.07+.51*attack,k*.25))}
 }
 return {root,body,hp,head,bones,paws,attack,squat,run,strain,stride,air,flop:0,size}
}
// Ragdolls. The Blood module owns 24 bodies of ten bones. Each bone holds a
// position, a quaternion, two velocities and two joint anchors.
const frameOf=q=>{
 const [x,y,z,w]=q
 return [[1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y)],[2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x)],[2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)]]
}
const quatOf=([a,b,c])=>{
 const t=a[0]+b[1]+c[2]
 let q
 if(t>0){const s=2*sqrt(t+1);q=[(b[2]-c[1])/s,(c[0]-a[2])/s,(a[1]-b[0])/s,s/4]}
 else if(a[0]>b[1]&&a[0]>c[2]){const s=2*sqrt(1+a[0]-b[1]-c[2]);q=[s/4,(b[0]+a[1])/s,(c[0]+a[2])/s,(b[2]-c[1])/s]}
 else if(b[1]>c[2]){const s=2*sqrt(1+b[1]-a[0]-c[2]);q=[(b[0]+a[1])/s,s/4,(c[1]+b[2])/s,(c[0]-a[2])/s]}
 else{const s=2*sqrt(1+c[2]-a[0]-b[1]);q=[(c[0]+a[2])/s,(c[1]+b[2])/s,s/4,(a[1]-b[0])/s]}
 return unit(q)
}
const boneAt=(i,j)=>DOLL+i*DOLL_SIZE+8+j*BONE
const dollLife=i=>g[DOLL+i*DOLL_SIZE]
// Hand the exact drawn pose to the solver, along with details that only the
// display needs, such as the angle of each paw and the torn seam.
function limp(i,s,rage,hit,dir){
 const put=(j,p,m)=>{const o=boneAt(i,j);g.set(p,o);g.set(quatOf(m),o+3);return o}
 put(0,s.root,s.body);put(1,s.hp,s.head)
 for(let j=2;j<10;j++){
  const b=s.bones[j],o=put(j,add(b.p,mul(b.m[2],b.l*.5)),b.m)
  g.set([0,0,-b.l*.5],o+16)
 }
 wasm.fps_pose(address,i)
 const rel=s.paws.map((p,k)=>p.m.map(v=>toLocal(s.bones[k<2?4+k:6+k].m,v)))
 const doll=fallen[i]={rage,rel,flop:0,trail:0,seams:[],stride:s.stride}
 tear(i,hit,dir)
 return doll
}
// Open a seam at the bullet hole and on the far side, on the nearer bone.
function tear(i,hit,dir){
 const doll=fallen[i];if(!doll||doll.seams.length>9)return
 const a=boneAt(i,0),b=boneAt(i,1),near=j=>hypot(hit[0]-g[j],hit[1]-g[j+1],hit[2]-g[j+2])
 const j=near(b)<near(a)?1:0,o=j?b:a,m=frameOf(g.subarray(o+3,o+7)),size=j?[.134,.117,.110]:[.102,.112,.098]
 for(let side of [-1,1]){
  let v=unit(add(mul(toLocal(m,dir),side),[rr(-.25,.25),rr(-.1,.3),rr(-.25,.25)]))
  doll.seams.push({j,p:v.map((q,k)=>q*size[k]),r:side>0?rr(.050,.064):rr(.034,.044),q:unit([rr(-1,1),rr(-1,1),rr(-1,1),rr(-1,1)])})
 }
}
function dollPose(i){
 const at=j=>{const o=boneAt(i,j);return {p:[g[o],g[o+1],g[o+2]],m:frameOf(g.subarray(o+3,o+7)),l:-2*g[o+18]}}
 const doll=fallen[i],torso=at(0),skull=at(1),bones=[],paws=[]
 for(let j=2;j<10;j++){
  const b=at(j);b.p=sub(b.p,mul(b.m[2],b.l*.5));bones[j]=b
  const k=j===4||j===5?j-4:j>7?j-6:-1
  if(k>=0)paws[k]={p:add(b.p,mul(b.m[2],b.l)),m:mm(b.m,doll.rel[k])}
 }
 return {root:torso.p,body:torso.m,hp:skull.p,head:skull.m,bones,paws,attack:0,squat:0,run:0,strain:0,air:0,stride:doll.stride,flop:doll.flop,size:teddySize}
}
// age is negative for a living bear, seconds since death for a body. patch
// draws the giant: one colour per piece, swell 0 to 1, burst in seconds.
function teddy(S,id,clock,phase,rage,injury,view,age=-1,fade=0,patch){
 const {root,body,hp,head,attack,squat,run,strain,air,stride,size}=S,limpBody=age>=0
 const distance=hypot(...sub(root,view))*teddySize/size,close=distance<3.6,lod=distance>(limpBody?6:crowded?6.5:8.5)
 const evil=ease(rage),fur=candy[id%8],blush=rgb(0xff7190),cream=rgb(0xffefd4),ink=rgb(0x26171f)
 const dark=mul(mix3(fur,rgb(0x211d30),.81),.57),lip=mix3(cream,rgb(0x42343e),evil)
 let anchor=root,axes=body.map(v=>mul(v,size)),piece=0,sewn=false
 const use=(p,m)=>{anchor=p;axes=m.map(v=>mul(v,size))}
 const ground=root[1]-size*.78+.436*(1-evil)
 const swell=patch?patch.swell:1,burst=patch?patch.burst:0,open=burst?1-ease(burst/.75):1
 function sphere(p,s,c,kind=1,rotor){
  const m=rotor?mm(axes,rotor):axes,[A,B,C]=axes
  let x=anchor[0]+A[0]*p[0]+B[0]*p[1]+C[0]*p[2],y=anchor[1]+A[1]*p[0]+B[1]*p[1]+C[1]*p[2],z=anchor[2]+A[2]*p[0]+B[2]*p[1]+C[2]*p[2]
  const rad=max(s[0],s[1],s[2]),k=swell*open
  if(burst){ // pieces of the giant part company
   const q=2.2*burst;x+=(x-root[0])*q;y=max(.05,y+(y-root[1]+.5)*q-4.9*burst*burst);z+=(z-root[2])*q
  }
  const put=(b)=>{
   if(b.n>=CROWD)return
   const d=b.data,o=b.n++*20
   for(let i=0;i<3;i++){const v=m[i],w=s[i]*k;d[o+4*i]=v[0]*w;d[o+4*i+1]=v[1]*w;d[o+4*i+2]=v[2]*w}
   d[o+3]=x;d[o+7]=y;d[o+11]=z;d[o+12]=c[0];d[o+13]=c[1];d[o+14]=c[2];d[o+15]=kind===4?0:sewn?5:kind
   d[o+16]=evil;d[o+17]=injury;d[o+18]=ground;d[o+19]=fade
  }
  put(kind===4?crowds.fang:lod?crowds.far:rad>.31||sewn?crowds.big:crowds.small)
  if(kind===1&&!lod&&rad>.14)put(close&&rad>.31?crowds.shag:crowds.tuft)
  sewn=false
 }
 function thread(a,b,d,c){
  const z=unit(sub(b,a)),x=unit(cross(z,abs(z[1])<.95?Y:Z))
  sphere(mul(add(a,b),.5),[d,d,hypot(...sub(b,a))*.56],c,0,[x,cross(z,x),z])
 }
 // The giant wears the colour of whichever bear became each part of it.
 const plain=mix3(fur,dark,evil),skin=()=>{if(!patch)return plain;sewn=true;return mix3(mul(candy[(piece++*3+id)%8],.8),rgb(0x2a2233),.2)}
 // Once it has stood up, everything but the head and paws is in uniform.
 const worn=patch&&patch.wear>.35,cover=()=>worn?navy:skin(),cloth0=worn?0:1
 const coat=patch?mix3(mul(fur,.72),rgb(0x2a2233),.30):plain,pads=mix3(mix3(cream,fur,.35),rgb(0x594355),evil)
 if(!limpBody&&rage>0&&rage<1&&!lod){
  for(let i=0;i<30;i++){
   let a=i*13.783+clock*4.75,r=.49+.29*sin(i*5.31+clock*2)
   let h=((i*.549+rage*1.3)%1)*2.65
   let loc=add([root[0],max(0,root[1]-size*.78),root[2]],mul([r*cos(a),h,r*sin(a)],size))
   glow(loc,size*strain*(.043+.07*(i%3)),[1,.11,.015],viewBasis)
  }
 }
 sphere(O,[.451,.5,.38],cover(),cloth0)
 if(!worn)sphere([0,-.045,-.238],[.335,.363,.17],lip)
 sphere([0,-.185,.378],[.135,.133,.137],coat)
 if(close&&!worn){
  for(let i=0;i<22;i++){
   let point=a=>[.312*cos(a),-.045+.336*sin(a),-.302]
   thread(point(i*TAU/22),point((i+.58)*TAU/22),.008,mul(pads,.45))
  }
 }
 for(let i=2;i<10;i++){
  const b=S.bones[i],r=i<4?.156:i<6?.136:i<8?.16:.137,l=b.l/size*.5
  use(b.p,b.m);sphere([0,0,l],[r,r,l+r*.69],cover(),cloth0)
 }
 for(let i=0;i<4;i++){
  const foot=i>1,z=foot?-.209:-.142
  use(S.paws[i].p,S.paws[i].m)
  sphere(O,foot?[.201,.211,.251]:[.18,.18,.17],skin())
  sphere([0,-.041,z],[foot?.114:.09,foot?.089:.073,.035],pads)
  if(!lod)for(let l=-1;l<=1;l++)sphere([l*.078,.063-.024*abs(l),z+.009],[.034,.041,.028],pads)
  if(!foot&&!lod&&evil>.52)for(let l=-1;l<=1;l++)sphere([l*.079,-.04,-.165],[.024,.107*evil,.022],lip,4,basis(0,1.28,l*.15))
 }
 use(root,body)
 if(patch&&!lod&&!worn)for(let i=0;i<9;i++){ // crude stitches across chest and belly
  const u=(i/8-.5)*1.5,p=[.36*sin(u*1.7)+.05,.38*sin(-u),-.41*cos(u*.8)]
  thread(add(p,[-.055,.03,0]),add(p,[.055,-.03,0]),.009,ink);thread(add(p,[-.055,-.03,0]),add(p,[.055,.03,0]),.009,ink)
 }
 if(!worn){ // satin ribbon and knot
 for(let k of [-1,1]){
  let tail=basis(.04,.13*sin(clock*6+phase),k*(.48+.17*sin(clock*4+phase)+.19*run))
  sphere([k*.093,.154,-.41],[.053,.145,.024],rgb(0xb22a47),0,tail)
 }
 for(let k of [-1,1])sphere([k*.126,.276,-.387],[.151,.105,.065],mix3(rgb(0xcc2546),rgb(0x780818),evil),0,basis(0,0,k*.13))
 sphere([0,.27,-.441],[.082,.071,.058],rgb(0xff4866),0)
 }
 use(hp,head)
 let blink=1-.91*Math.pow(max(0,cos(clock*1.62+phase)),175)*(1-evil)
 for(let k of [-1,1]){
  let flop=.065*sin(2*stride-.89+k*.36)*run+.16*squat+.066*attack*k+.08*air+S.flop
  let ear=[k*.444,.339-.08*evil-flop,flop*.63],em=basis(.32*k,.24-flop*3,-k*.36)
  sphere(ear,[.212,.214,.143],skin(),1,em)
  sphere(add(ear,rot(em,[0,0,-.097])),[.142,.141,.067],pads,1,em)
  if(close)sphere(add(ear,rot(em,[0,-.02,-.148])),[.101,.097,.022],mix3(blush,coat,.62),1,em)
 }
 sphere(O,[.596,.517,.473],skin())
 // The red light stutters, then goes out.
 const spark=limpBody?max(0,1-age*1.35)*(age>.16&&sin(age*71)>.35?.25:1):1
 let e=ease((rage-.22)*1.44)
 for(let k of [-1,1]){
  let eye=[k*.228,.044,-.43]
  let tilt=basis(k*-.22,0,k*.38*e)
  sphere(eye,[.076+.037*e,(.094-.044*e)*blink,.055],ink,2,tilt)
  if(e>.02){
   sphere([k*.225,.043,-.48],[.091*e,.037*e,.022],mix3(rgb(0x2a0b10),[2.65,.018,.009],spark),3,tilt)
   sphere([k*.215,.046,-.497],[.037*e,.021*e,.019],mix3(rgb(0x3c1518),[2.6,.68,.34],spark),3,tilt)
   thread([k*.107,.057,-.49],[k*.377,.213,-.36],.046*e,ink)
   if(spark>.05&&!burst)glow(add(hp,rot(axes,[k*.213,.05,-.534])),.068*e*spark,[1.41,.016,.005],viewBasis)
  }
  if(e<.75&&!lod){
   sphere([k*.223-.018,.075,-.481],[.021,.021*blink,.01],[1.75,1.8,1.9],3)
   sphere([k*.226+.02,.029,-.485],[.009,.009*blink,.008],white,3)
   sphere([k*.346,-.065,-.369],[.087,.041,.02],mix3(fur,blush,.69),0,basis(-k*.59))
  }
 }
 if(!lod)for(let i=0;i<10;i++){
  let a=i*.098+.39
  thread([-.008,sin(a)*.518,-cos(a)*.475],[.008,sin(a+.057)*.518,-cos(a+.057)*.475],.0043,mul(coat,.51))
 }
 sphere([0,-.105,-.431],[.235,.169,.115],lip)
 if(e<.51){
  if(!lod){
   thread([0,-.08,-.548],[0,-.154,-.549],.009,ink)
   for(let k of [-1,1]){
    thread([0,-.148,-.549],[k*.049,-.177,-.543],.009,ink)
    thread([k*.049,-.177,-.543],[k*.106,-.138,-.536],.01,ink)
   }
  }
 }else{
  let gap=e*(.109+attack*.041+.014*sin(clock*18))
  sphere([0,-.21,-.497],[.235,gap,.073],rgb(0x180812),0)
  for(let k of [-1,1])for(let i=-3;i<=3;i++){
   let x=i*.056
   let y=-.207+k*gap*(.65-.029*i*i)
   sphere([x,y,-.556+.003*i*i],[.025,(abs(i)===2?.077:.053)*e,.019],rgb(0xffe6bc),4,basis(0,0,(k>0?PI:0)-k*.085*i))
  }
 }
 sphere([0,-.071,-.542],[.086,.059,.044],ink,2)
 if(close){
  sphere([-.019,-.05,-.582],[.029,.008,.006],mul(cream,.71),0)
  for(let k of [-1,1])for(let n=0;n<3;n++)sphere([k*(.105+n*.022),-.109+.012*(n%2),-.532+.007*n],[.005,.006,.006],mul(lip,.37),0)
 }
}
let viewBasis=I,crowded=false,pose0=null
// Where each bear holds on, from the feet up. Bone index, or 0 for the trunk
// and 1 for the head, then a place and an outward direction in that frame.
const GRIP=[[8,[-.17,0,.16],[-1,0,-.5]],[9,[.17,0,.16],[1,0,-.5]],[6,[-.2,-.06,.14],[-1,-.6,0]],[7,[.2,-.06,.14],[1,-.6,0]],[0,[-.02,-.50,.42],[0,-.3,1]],
 [0,[-.52,-.22,.05],[-1,0,.3]],[0,[.52,-.24,-.05],[1,0,-.2]],[0,[-.45,-.33,-.30],[-.8,-.1,-.8]],[2,[-.1,.12,.13],[-.6,1,0]],[3,[.1,.12,.13],[.6,1,0]],[0,[-.40,-.26,.36],[-.8,0,1]],
 [1,[.03,.62,.10],[.1,.8,1]],[4,[-.1,.1,.16],[-.5,1,0]],[5,[.1,.1,.16],[.5,1,0]],[0,[-.12,-.46,-.38],[-.2,-.3,-1]],[0,[.42,-.28,.34],[.8,0,1]]]
function transport(S,R,c){
 const o=S.root,f=p=>add(c,rot(R,sub(p,o)))
 return {...S,root:c,body:mm(R,S.body),hp:f(S.hp),head:mm(R,S.head),bones:S.bones.map(b=>({...b,p:f(b.p),m:mm(R,b.m)})),paws:S.paws.map(p=>({p:f(p.p),m:mm(R,p.m)}))}
}
const giantSize=teddySize*3.9
// The giant's own skeleton: same pattern as the small bears, four times taller.
function giantPose(eye){
 const mode=g[GI+8],attack=g[GI+10],move=g[GI+11],t=g[GI+9],k=g[GI+13]/max(1,g[GI+14])
 let bite=0
 if(attack>0)bite=move===2?attack>1.2?1.28+(attack-1.2)*.17/.55:attack>.4?.32+(attack-.4)*1.2:attack*.8:1.45-1.36*(1-attack/(move===1?1.05:1.2))
 const crouch=mode===1?.62*(1-ease(k)):mode===2?.30*sin(PI*min(1,t/.5))*(t<.5):0
 const p=[g[GI],g[GI+2]>-90?g[GI+1]:0,g[GI+2]]
 if(mode===2){const q=max(0,1-t/1.6)*.03;p[0]+=q*sin(t*71);p[2]+=q*sin(t*83)}
 const S=skeleton(p,g[GI+5],g[10],1.7,g[GI+6],g[GI+7]*.3,1,bite,eye,-1,giantSize,crouch)
 if(mode===2){ // chest out, head back: the roar
  const r=ease(t/.55)*(1-ease((t-1.25)/.4));S.head=mm(S.head,basis(.12*sin(t*38)*r,.55*r));S.attack=r*2.2
 }
 return S
}
function gripPose(i,G,eye){
 const o=SW+BS*i,slot=max(1,min(16,g[o+13])),[b,at,out]=GRIP[slot-1],m=b===0?G.body:b===1?G.head:G.bones[b].m,p=b===0?G.root:b===1?G.hp:G.bones[b].p
 const c=add(p,mul(rot(m,at),giantSize)),z=mul(unit(rot(m,out)),-1),lean=[.5*sin(slot*4.1),1,.3*cos(slot*2.3)],x=unit(cross(lean,z)),R1=[x,cross(z,x),z]
 const S=skeleton(O,0,g[10]*1.4,g[o+8],0,0,1,0,eye,.3+.04*sin(slot*7)),k=min(1,max(0,g[o+14]))
 S.root=[...S.root]
 if(k>=1)return transport(S,R1,c)
 const e=ease(k),from=[g[o],.2,g[o+2]],a=quatOf(basis(atan2(g[o]-g[GI],g[o+2]-g[GI+2]))),q=quatOf(R1),s=a.reduce((n,v,j)=>n+v*q[j],0)<0?-1:1
 return transport(S,frameOf(unit(a.map((v,j)=>v*(1-e)+q[j]*e*s))),add(mix3(from,c,e),[0,.55*sin(PI*k),0]))
}
// The living pose of one bear, from the simulation state.
function livePose(i,eye){
 const o=SW+BS*i,x=g[o],z=g[o+2],vx=g[o+4],vz=g[o+6],speed=hypot(vx,vz)
 if(g[o+14]>0)return gripPose(i,pose0||(pose0=giantPose(eye)),eye)
 let angle=atan2(x-eye[0],z-eye[2])
 if(speed>.7&&hypot(x-eye[0],z-eye[2])>2.6||g[o+13]>0)angle=atan2(-vx,-vz)
 return skeleton([x,max(0,g[o+1]-.23),z],angle,g[10],g[o+8],g[o+5],speed,g[o+10],g[o+11],eye,g[o+14]<0?.3:g[o+12])
}
const shadeData=new Float32Array(160*12);let shades=0
function shadow0(x,y,z,size,k=1){
 if(shades>159)return
 shadeData.set([x,.006+shades*.00004,z,size,0,0,0,1,0,0,0,k*Math.exp(-max(0,y)*1.5)],shades++*12)
}
function pack(eye,cam,preview){
 viewBasis=cam;shades=0;pose0=null
 for(const k in crowds){crowds[k].n=0;crowds[k].sent=false}
 if(preview){
  crowded=false;gear=[];panes=[];pose(eye)
  return
 }
 const f=cam[2],behind=(x,y,z,r)=>(x-eye[0])*f[0]+(y-eye[1])*f[1]+(z-eye[2])*f[2]<-r
 for(const p of props)if(hypot(p.x-eye[0],p.z-eye[2])<18&&!behind(p.x,0,p.z,1))shadow0(p.x,0,p.z,p.m>2?1.5:1.15,p.m>2?1:.75)
 let alive=0;for(let i=0;i<NB;i++)if(g[SW+BS*i+3]>0)alive++
 crowded=alive>9
 const mode=g[GI+8];gear=[];panes=[];if(blown<.95)pose(eye)
 if(mode){
  const G=pose0=giantPose(eye),k=g[GI+13]/max(1,g[GI+14]),dead=mode===4
  if(!behind(G.root[0],G.root[1],G.root[2],2)&&(!dead||g[GI+9]<.75)&&(mode>1||k>.1))
   teddy(G,floor(g[11]),g[10],1.7,mode===1?.99:1,g[GI+12]*2.2,eye,-1,0,{swell:mode===1?ease(k)*.86:mode===2?.86+.14*ease(g[GI+9]/.6):1,burst:dead?max(.001,g[GI+9]):0,wear:mode===2?g[GI+9]/.9:+(mode>2)})
  if(mode>1&&!behind(G.root[0],G.root[1],G.root[2],3.5))dress(G,mode===2?max(.001,g[GI+9]/.9):1,dead?g[GI+9]:0)
  if(!dead)shadow0(g[GI],g[GI+1],g[GI+2],mode===1?1+2.2*k:3.4)
 }
 for(let i=0;i<NB;i++){
  const o=SW+BS*i
  if(g[o+3]<=0)continue
  if(!(g[o+14]>=1))shadow0(g[o],g[o+1]-.23,g[o+2],.95)
  if(!behind(g[o],g[o+1],g[o+2],1.2))teddy(livePose(i,eye),i+2*(g[11]-1),g[10],g[o+8],g[o+10],g[o+9]*8,eye)
 }
 for(let i=0;i<ND;i++){
  const life=dollLife(i),b=boneAt(i,0)
  if(life<=0||!fallen[i])continue
  const age=g[DOLL+i*DOLL_SIZE+3]
  shadow0(g[b],g[b+1]-.15,g[b+2],.95,min(1,life*2))
  // The curse leaves with the last breath. The toy underneath comes back.
  if(!behind(g[b],g[b+1],g[b+2],.5))teddy(dollPose(i),g[DOLL+i*DOLL_SIZE+2],0,0,fallen[i].rage*(1-ease((age-.07)/.42)),max(0,.5-age*9),eye,age,ease(1-life/.9))
 }
}
