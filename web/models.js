// The rifle is drawn in view space, aligned with the bore in ADS.
const gun=rgb(0x282e31),edge=rgb(0x464e50),rubber=rgb(0x141619),tan=rgb(0x685e48),glove=rgb(0x302f2a)
function casing(x,y,z,w,h,d,r,c,m=6){
 let l=w/2,k=h/2
 let outline=[[-l,-k+r],[-l+r,-k],[l-r,-k],[l,-k+r],[l,k-r],[l-r,k],[-l+r,k],[-l,k-r]]
 for(let i=0;i<8;i++){
  let a=outline[i],b=outline[(i+1)%8]
  let p=[x+a[0],y+a[1],z-d/2],q=[x+b[0],y+b[1],z-d/2]
  let s=add(p,[0,0,d]),t=add(q,[0,0,d])
  quad(p,q,t,s,c,m);tri(p,q,[x,y,z-d/2],c,m,[0,0,-1]);tri(s,t,[x,y,z+d/2],c,m,Z)
 }
}
function part(x,y,z,w,h,d,c=gun,model=I){block(x,y,z,w,h,d,c,6,model)}
function barrel(x,y,z,r,len,c,n=16){tube([x,y,z],[x,y,z+len],r,c,6,n)}
// Adapted CC0 mesh, reduced to the triangles a player can see. See
// tools/rifle.mjs for the layout: heads, then twelve byte streams.
const groups=[[],[],[]]
{
 // tools/rifle.mjs walks the surface through a stack of open edges.
 const raw=window.parts[1],parts=raw[0],word=o=>raw[o]|raw[o+1]<<8,at=Array(12).fill(0);let o=1+4*parts+48
 const streams=at.map((_,i)=>{const n=word(1+4*parts+4*i)|word(3+4*parts+4*i)<<16;return raw.subarray(o,o+=n)}),next=i=>streams[i][at[i]++]
 const palette=[rgb(0x282728),rgb(0x707476),rgb(0x47463f)],zag=v=>v&1?-(v+1)/2:v/2
 for(let i=0;i<parts;i++){
  const list=[],open=[];let last=[0,0,0,0,0,0]
  const corner=g=>{
   const back=next(1)|next(2)<<8;if(back)return list[list.length-back]
   const a=last=g.map((x,k)=>k<3?x+zag(next(3+k)|next(6+k)<<8):k<5?x+zag(next(6+k)):next(11));list.push(a)
   let u=a[3]/31-1,v=a[4]/31-1,w=1-abs(u)-abs(v)
   if(w<0)[u,v]=[(1-abs(v))*(u<0?-1:1),(1-abs(u))*(v<0?-1:1)]
   a.q=[[a[0]/8000-.077,a[1]/8000-.31,a[2]/8000+.014],unit([u,v,w]),palette[a[5]],6];return a
  }
  for(let k=word(3+4*i);k--;){
   const drop=next(0);open.length=drop>254?0:open.length-drop
   let a,b,c
   if(open.length){const e=open.pop();[b,a]=e;c=corner(b.map((x,k)=>k<3?x+a[k]-e[2][k]:x));open.push([c,a,b],[b,c,a])}
   else{a=corner(last);b=corner(last);c=corner(last);open.push([c,a,b],[b,c,a],[a,b,c])}
   for(const v of [a,b,c])vert(...v.q)
  }
  groups[word(1+4*i)].push(mesh())
 }
}
const [receiver,magazine,bolt]=groups
// Compact holographic sight. A clamp on the rail, a low electronics body and
// a thin open hood around one pane. Nothing blocks the view around it.
const viewY=.0135,holoZ=.262
casing(0,-.0315,holoZ,.046,.011,.094,.003,gun)
casing(0,-.0195,holoZ-.004,.049,.019,.090,.004,rubber)
casing(0,-.0125,holoZ-.012,.044,.008,.070,.003,gun)
for(let k of [-1,1]){
 for(let z of [-.031,.026]){
  tube([k*.022,-.0315,holoZ+z],[k*.0265,-.0315,holoZ+z],.0052,edge,6,6,.0052,true,false)
  tube([k*.0265,-.0315,holoZ+z],[k*.0268,-.0315,holoZ+z],.0026,rubber,6,6)
 }
 // Side plates grow into the hood.
 part(k*.0265,-.014,holoZ+.016,.0035,.022,.046,gun)
 for(let i=0;i<4;i++)part(k*.0247,-.0195,holoZ-.040+i*.006,.0008,.012,.0024,gun)
}
// Quick-release lever, brightness keys and a small maker's plate.
part(.0275,-.0315,holoZ-.003,.004,.0075,.034,edge,basis(.05));part(.0292,-.0315,holoZ-.019,.0045,.0095,.008,edge)
for(let k of [-1,1])casing(k*.0085,-.0168,holoZ-.0495,.0125,.0068,.003,.002,edge)
part(-.0085,-.0168,holoZ-.0512,.005,.0009,.0006,white);part(.0085,-.0168,holoZ-.0512,.005,.0009,.0006,white);part(.0085,-.0168,holoZ-.0512,.0009,.005,.0006,white)
part(-.0248,-.0195,holoZ+.012,.0006,.006,.020,rgb(0xb7b09c))
function hood(z,len,w,h,t,round,c,n=7){
 // Rounded rectangular tube centred on the line of sight.
 const path=(w,h,r)=>{const o=[];for(let k=0;k<4;k++)for(let i=0;i<=n;i++){
  const a=(k+i/n)*PI/2,sx=k===0||k===3?1:-1,sy=k<2?1:-1
  o.push([sx*(w-r)+cos(a)*r,viewY+sy*(h-r)+sin(a)*r,cos(a),sin(a)])}return o}
 const A=path(w+t,h+t,round+t),B=path(w,h,round)
 for(let i=0;i<A.length;i++){
  const j=(i+1)%A.length,q=(P,i,z)=>[P[i][0],P[i][1],z],N=(P,s)=>unit([(P[i][2]+P[j][2])*s,(P[i][3]+P[j][3])*s,0])
  quad(q(A,i,z),q(A,j,z),q(A,j,z+len),q(A,i,z+len),c,6,N(A,1))
  quad(q(B,i,z),q(B,j,z),q(B,j,z+len),q(B,i,z+len),rubber,6,N(B,-1))
  for(let k of [0,len])quad(q(A,i,z+k),q(A,j,z+k),q(B,j,z+k),q(B,i,z+k),c,6,[0,0,k?1:-1])
 }
}
hood(holoZ-.006,.040,.0255,.0212,.0028,.0055,gun)
hood(holoZ-.0075,.003,.0255,.0212,.0036,.0055,edge)
for(let k of [-1,1])for(let z of [.002,.026])tube([k*.0282,viewY-.012,holoZ+z],[k*.0290,viewY-.012,holoZ+z],.0022,edge,6,8)
for(let z of [.568,.672])part(-.042,-.073,z,.035,.02,.025,gun)
barrel(-.061,-.074,.527,.019,.182,rubber,24)
for(let i=0;i<6;i++)barrel(-.061,-.074,.53+i*.005,.02,.002,gun)
barrel(-.061,-.074,.689,.024,.048,gun)
barrel(-.061,-.074,.731,.0248,.003,edge)
// Inset serial plate, fire-selector markings and stamped ribs on the left.
const serialInk=rgb(0xd0cec2)
for(let z of [.205,.28,.369,.448]){
 tube([-.017,-.082,z],[-.024,-.082,z],.0058,steel,6,14)
 tube([-.024,-.082,z],[-.0243,-.082,z],.0035,black,6,6)
 part(-.0247,-.082,z,.0009,.001,.005,edge,basis(0,.68))
}
for(let j=0;j<3;j++){
 part(-.022,-.067,.288+j*.005,.002,.006,.003,j?serialInk:yellow,basis(0,.29))
 part(-.021,-.085,.414+j*.008,.002,.025,.004,edge,basis(0,.14))
}
part(-.022,-.095,.237,.002,.018,.052,rubber)
for(let i=0;i<19;i++)part(-.0232,-.092,.217+i*.0022,.0007,.008,i%4?.00075:.0016,serialInk)
for(let i=0;i<9;i++)part(-.0232,-.1,.219+i*.0046,.0007,.002,.003,i===8?yellow:steel)
for(let i=0;i<5;i++)part(-.022,-.096,.454+.013*i,.003,.012,.007,black,basis(0,-.4))
const rifle=mesh()
quad([-.0258,viewY-.0215,holoZ+.012],[.0258,viewY-.0215,holoZ+.012],[.0258,viewY+.0215,holoZ+.018],[-.0258,viewY+.0215,holoZ+.018],glass,11,Z)
const optic=mesh()
barrel(0,0,-.022,.005,.044,rgb(0xc3963b))
barrel(0,0,-.023,.0057,.002,rgb(0xedbc5c))
barrel(0,0,.022,.0045,.001,rubber)
const brass=mesh()
