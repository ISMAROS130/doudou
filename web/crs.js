// The giant's riot gear, modelled in the units of the bear pattern: the head
// is at the origin of the helmet, the chest at the origin of the vest.
const navy=rgb(0x172036),plate=rgb(0x0e1118),stripe=rgb(0xf6c61c)
// Part of an ellipsoid between two heights that may depend on the azimuth.
// Azimuth 0 faces the player. rows gives the colour of each ring of facets.
function shell(c,r,from,to,lo,hi,rows,m,n=36){
 const at=(a,f)=>{
  const l=Math.asin(lo(a)/r[1]),h=l+(Math.asin(hi/r[1])-l)*f,d=[cos(h)*sin(a),sin(h),-cos(h)*cos(a)]
  return [add(c,d.map((v,i)=>v*r[i])),unit(d.map((v,i)=>v/r[i]))]
 }
 rows.forEach((col,j)=>{for(let i=0;i<n;i++){
  const a=from+(to-from)*i/n,b=from+(to-from)*(i+1)/n,f=j/rows.length,g=(j+1)/rows.length
  for(const [p,q] of [[a,f],[b,f],[b,g],[a,f],[b,g],[a,g]])vert(...at(p,q),col,m,(p-from)/(to-from),1-q)
 }})
 return at
}
// Words from the sheet, wrapped on an ellipsoid. s is 1 on the chest, -1 on
// the back.
function wrapped(r,s,y0,y1,w,u0,u1){
 for(let i=0;i<10;i++)for(const [k,h] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
  const u=(i+k)/10,a=(u-.5)*w,y=h?y0:y1,c=sqrt(1-(y/r[1])**2),d=[c*sin(a)*s,y/r[1],-c*cos(a)*s]
  vert(d.map((v,j)=>v*r[j]),unit(d.map((v,j)=>v/r[j])),white,8,u0+(u1-u0)*u,(10+h)/16)
 }
}
const front=a=>max(0,cos(a)),smooth=(a,b,t)=>ease0((t-a)/(b-a))
const brow=a=>cos(a)>0?-.10+.33*smooth(.12,.62,cos(a)):-.10-.27*smooth(0,.8,-cos(a))
const domeR=[.665,.622,.565]
{
 const rim=shell([0,.02,.02],domeR,0,TAU,brow,.6219,Array.from({length:22},(_,i)=>i===8||i===10?stripe:i?navy:plate),2,44)
 for(let i=0;i<44;i++)tube(rim(i*TAU/44,0)[0],rim((i+1)*TAU/44,0)[0],.021,plate,2,6,.021,false)
 for(const k of [-1,1])tube([k*.60,.10,-.08],[k*.70,.10,-.09],.085,plate,2,12) // visor hinges
 for(const k of [-1,1])tube([k*.60,-.08,-.10],[k*.30,-.44,-.24],.022,plate,2,5);tube([-.30,-.44,-.24],[.30,-.44,-.24],.026,plate,2,6)
}
const helmet=mesh()
shell([0,.06,-.07],[.70,.63,.63],-1.12,1.12,a=>.24-.03*cos(a),.53,Array(5).fill([.1,.12,.15]),19,24)
for(let i=0;i<12;i++){const p=a=>[.70*.88*sin(a),.36,-.07-.63*.88*cos(a)],a=(i/6-1)*1.12;tube(p(a),p(a+.187),.016,plate,2,5,.016,false)}
const visor=mesh()
{
 const side=a=>-.30,R=[.505,.56,.44]
 shell(O,R,0,TAU,side,.47,[plate,...Array(5).fill(navy),plate],0,40)
 shell(O,[.535,.60,.475],-.86,.86,()=>-.20,.40,Array(5).fill(plate),0,16);shell(O,[.535,.60,.475],PI-.95,PI+.95,()=>-.24,.42,Array(5).fill(plate),0,16)
 for(const k of [-1,1])for(let i=0;i<6;i++){const p=t=>[k*(.27+.02*t),.38+.17*sin(PI*t),-.36+.76*t];tube(p(i/6),p((i+1)/6),.055,plate,0,6,.055,false)}
 wrapped([.55,.615,.49],1,.11,.31,.98,.72,1);wrapped([.55,.615,.49],-1,.10,.27,1.5,0,.68);wrapped([.55,.615,.49],-1,-.16,.09,.9,.72,1)
 // Belt, magazine pouches, two gas canisters.
 shell([0,0,0],[.515,.60,.46],0,TAU,()=>-.36,-.28,[plate],2,32)
 for(let i=-1;i<2;i++){const a=i*.42,m=basis(-a);block(.57*sin(a),-.10,-.50*cos(a),.17,.19,.09,mul(plate,1.25),0,m);block(.57*sin(a),-.03,-.51*cos(a),.18,.06,.10,plate,0,m)}
 for(const k of [-1,1])tube([k*.46,-.45,-.24],[k*.46,-.23,-.26],.05,rgb(0x9aa3a8),17,10)
 for(const k of [-1,1])tube([k*.46,-.23,-.26],[k*.46,-.20,-.26],.036,stripe,17,8)
 block(-.36,.27,-.46,.07,.17,.06,plate,2);tube([-.36,.33,-.46],[-.36,.52,-.44],.010,plate,2,5) // radio
}
const vest=mesh()
// Hard cap for shoulders and elbows, and a shin guard. Outwards is +Y.
shell(O,[.2,.13,.22],0,TAU,()=>0,.1299,[plate,navy,navy,navy],17,18)
const cap=mesh()
for(let i=0;i<8;i++)for(let j=0;j<6;j++){
 const p=(i,j)=>{const a=(i/8-.5)*2.7,z=j/6*.42;return [[.205*sin(a),.19*cos(a)+.02*sin(PI*j/6),z],[sin(a),cos(a),0]]}
 for(const [a,b] of [[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]])vert(...p(a,b),j%2?navy:plate,17)
}
const shin=mesh()
tube([0,-.30,0],[0,.78,0],.040,plate,2,10,.034);tube([0,-.02,0],[0,-.02,-.17],.034,plate,2,8);tube([0,-.02,-.17],[0,-.02,-.20],.044,plate,2,8)
const baton=mesh()
// Clear shield, slightly rolled, in a black frame.
const SHW=.36,SHH=.62,roll=x=>.55*x*x
{
 const p=(x,y)=>[x,y,roll(x)-.02],e=[]
 for(let i=0;i<24;i++){const a=(i+.5)*TAU/24,c=cos(a),s=sin(a),q=v=>Math.sign(v)*abs(v)**.28;e.push(p(SHW*q(c),SHH*q(s)))}
 e.forEach((a,i)=>tube(a,e[(i+1)%24],.019,plate,2,6,.019,false))
 bar(0,-.02,.09,.10,.30,.07,plate,2)
 for(let i=0;i<8;i++)for(const [k,h] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){const u=(i+k)/8,x=(u-.5)*.62;vert(add(p(x,.42-.17*h),[0,0,-.012]),[0,0,-1],white,8,.68*u,(10+h)/16)}
}
const shield=mesh()
for(let i=0;i<8;i++){
 const a=(i/8-.5)*2*SHW,b=((i+1)/8-.5)*2*SHW,k=x=>SHH*(abs(x)>SHW*.97?.93:1)
 quad([a,-k(a),roll(a)-.02],[b,-k(b),roll(b)-.02],[b,k(b),roll(b)-.02],[a,k(a),roll(a)-.02],[.55,.68,.8],19,unit([(a+b)*.55,0,-1]))
}
const pane=mesh()
let gear=[],panes=[]
// Places every piece on the skeleton. on runs from 0 to 1 as it stands up,
// off counts the seconds since it burst.
function dress(S,on,off){
 gear=[];panes=[]
 if(!on)return
 const s=S.size,own=(o,p,m,k=1,glass)=>{
  let q=p,r=m
  if(off){ // each piece flies off, bounces on the setts and stays there
   const n=gear.length+panes.length+1,a=atan2(S.body[2][0],S.body[2][2])+2.1*sin(n*2.4),far=(1-Math.exp(-2.1*off))/2.1*(2.2+n%3*.8)
   let y=p[1],v=2.2+n%4*.9,t=off
   while(t>0){const hit=(v+sqrt(v*v+19.6*max(0,y-.09)))/9.8;if(t<hit){y+=v*t-4.9*t*t;break}t-=hit;y=.09;v=.38*(9.8*hit-v);if(v<.35){v=0;break}}
   q=[p[0]+sin(a)*far,max(.09,y),p[2]+cos(a)*far];r=mm(basis(n*1.3*min(1,off),(3+n%3*2)*(1-Math.exp(-1.6*off))),m)
  }
  (glass?panes:gear).push([o,q,r.map(v=>mul(v,s*k))])
 }
 const at=(p,m,v)=>add(p,mul(rot(m,v),s)),pop=k=>ease((on-k)/.3)*(1+.18*sin(PI*min(1,max(0,(on-k)/.3))))
 const drop=1-ease(on/.55)
 const hat=at(S.hp,S.head,[0,1.5*drop,0]);own(helmet,hat,S.head);own(visor,hat,S.head,1,true)
 if(on>.02)own(vest,S.root,S.body,max(.02,pop(.05)))
 for(const k of [0,1]){
  const u=S.bones[2+k],l=S.bones[8+k],t=S.bones[6+k],out=k?-1:1,turn=[mul(u.m[0],out),mul(u.m[1],out),u.m[2]],shell1=[mul(l.m[1],-1),mul(l.m[0],-1),l.m[2]]
  own(cap,add(u.p,mul(u.m[2],.07*s)),turn.map((v,i)=>i===1?mul(v,1.55):v),max(.02,pop(.2)*1.08))
  own(cap,add(add(l.p,mul(l.m[2],-.0*s)),mul(shell1[1],.10*s)),shell1,max(.02,pop(.3)*.95))
  own(shin,add(l.p,mul(l.m[2],.03*s)),shell1,max(.02,pop(.35)*(l.l/s/.42)))
 }
 const R=S.paws[0],L=S.paws[1]
 own(baton,at(R.p,R.m,[0,.02,-.12]),mm(R.m,basis(0,-.72+.5*S.attack,-.12)),max(.02,pop(.5)))
 const m=mm(S.body,basis(.30-.3*S.attack,.04,0)),c=at(L.p,S.body,[.22,.17,-.30])
 own(shield,c,m,max(.02,pop(.4)));own(pane,c,m,max(.02,pop(.4)),true)
}
function drawGear(glass){
 if(!glass){for(const a of gear)draw(...a);return}
 if(!panes.length)return
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);for(const a of panes)draw(...a);gl.depthMask(true);gl.disable(gl.BLEND)
}
